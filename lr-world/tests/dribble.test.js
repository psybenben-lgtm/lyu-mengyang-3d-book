import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene, Vector3 } from 'three';
import { DribbleSystem } from '../src/dribbleSystem.js';
import { createGroundPressInput } from '../src/groundPressInput.js';

const point = (clientX = 0, clientY = 0, pointerId = 2) => ({ pointerId, clientX, clientY });

function pressFixture(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const events = [];
  const input = createGroundPressInput({
    onTap: () => events.push('tap'),
    onDrag: () => events.push('drag'),
    onChargeStart: () => { events.push('charge'); return true; },
    onChargeRelease: () => events.push('release'),
    onChargeCancel: () => events.push('cancel'),
  });
  return { events, input, waitForHold: () => t.mock.timers.tick(200) };
}

test('a tap walks, and a drag never charges even if it pauses', (t) => {
  const { input, events, waitForHold } = pressFixture(t);
  input.down(point());
  input.up(point(3));
  input.down(point());
  input.move(point(15));
  waitForHold();
  input.up(point(17));
  assert.deepEqual(events, ['tap', 'drag', 'drag']);
});

test('holding still charges once, and changing to a drag cancels the kick', (t) => {
  const { input, events, waitForHold } = pressFixture(t);
  input.down(point());
  input.move(point(4, 4));
  waitForHold();
  input.up(point(4, 4));
  input.up(point(4, 4));
  input.down(point());
  waitForHold();
  input.move(point(14));
  input.up(point(21));
  assert.deepEqual(events, ['charge', 'release', 'charge', 'cancel', 'drag', 'drag']);
});

test('canceling a press clears the timer and cannot fire a charged shot', (t) => {
  const { input, events, waitForHold } = pressFixture(t);
  input.down(point());
  input.cancel();
  waitForHold();
  assert.deepEqual(events, []);
  input.down(point());
  waitForHold();
  assert.equal(input.up(point(0, 0, 3)), false);
  input.cancel();
  assert.equal(input.up(point()), false);
  assert.deepEqual(events, ['charge', 'cancel']);
});

function dribbleFixture(t) {
  const noop = () => {};
  const ctx = {
    fillRect: noop, beginPath: noop, moveTo: noop, lineTo: noop, closePath: noop,
    fill: noop, stroke: noop, clearRect: noop,
    createRadialGradient: () => ({ addColorStop: noop }),
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => { delete globalThis.document; });

  const char = {
    position: new Vector3(),
    heading: 0,
    targetHeading: 0,
    faceTowards(x, z) { this.targetHeading = Math.atan2(x, z); },
    tapSides: [],
    playDribbleFlick(side) { this.tapSides.push(side); },
  };
  const system = new DribbleSystem(new Scene());
  const world = { resolve: noop, stepFootprints: noop };
  system.enable(char);
  const step = (seconds, direction = null) => {
    for (let elapsed = 0; elapsed < seconds - 1e-8; elapsed += 0.01) {
      system.step({
        dt: 0.01, char, world, wantDir: direction, hasInput: Boolean(direction),
        mapLimitX: 32, mapLimitZ: 31,
      });
    }
  };
  return { system, char, step };
}

test('dribbling pushes farther in a straight line and collects the ball for stops', (t) => {
  const { system, char, step } = dribbleFixture(t);
  const forward = new Vector3(0, 0, 1);
  let farthest = 0;
  for (let i = 0; i < 90; i++) {
    step(0.01, forward);
    farthest = Math.max(farthest, system.pos.z - char.position.z);
  }
  assert.ok(farthest > 0.9 && farthest < 1.3, `straight-line dribble reached ${farthest}`);
  step(0.55, new Vector3(1, 0, 0));
  assert.deepEqual(char.tapSides.slice(0, 4), [1, -1, 1, -1]);
  const stoppedAt = char.position.clone();
  step(0.45);
  assert.deepEqual(char.position.toArray(), stoppedAt.toArray());
  assert.ok(system.pos.distanceTo(char.position) < 0.67);
});

test('longer charges shoot farther while the next ball pops up at the moving player', (t) => {
  const { system, char, step } = dribbleFixture(t);
  const shoot = (seconds) => {
    assert.equal(system.beginCharge(), true);
    step(seconds);
    const fired = system.releaseCharge(char);
    step(0.35);
    return fired;
  };

  assert.equal(shoot(0.15), false);
  assert.equal(system.action, 'carry');
  assert.equal(shoot(0.36), true);
  assert.equal(system.action, 'respawn');
  assert.equal(system.ballGroup.visible, false);
  const first = system.projectiles.find(({ group }) => group.visible);
  const softHeight = first.pos.y;
  const softDistance = first.pos.z;

  step(0.18, new Vector3(1, 0, 0));
  assert.equal(system.ballGroup.visible, true);
  assert.ok(system.pos.y > 0.38);
  assert.ok(system.pos.distanceTo(char.position) < 0.88);
  assert.ok(first.pos.z > softDistance && first.group.visible);
  step(0.28);
  assert.equal(system.action, 'carry');

  assert.equal(shoot(1), true);
  const second = system.projectiles.find((shot) => shot !== first && shot.group.visible);
  assert.ok(second.pos.y > softHeight + 0.6);
  assert.ok(second.pos.x - char.position.x > softDistance + 0.7);
  step(3);
  assert.equal(system.action, 'carry');
  assert.ok(system.pos.distanceTo(char.position) < 0.67);
  assert.ok(system.projectiles.every(({ group }) => !group.visible));
});

function ballInCharFrame(system, char) {
  const fx = Math.sin(char.targetHeading);
  const fz = Math.cos(char.targetHeading);
  const rx = fz;
  const rz = -fx;
  const dx = system.pos.x - char.position.x;
  const dz = system.pos.z - char.position.z;
  return {
    fwd: dx * fx + dz * fz,
    lat: dx * rx + dz * rz,
    dist: Math.hypot(dx, dz),
  };
}

test('90-degree turn keeps the ball smoothly controlled in front of the body', (t) => {
  const { system, char, step } = dribbleFixture(t);
  step(0.8, new Vector3(0, 0, 1));

  const right = new Vector3(1, 0, 0);
  let minFwd = Infinity;
  let maxStepJump = 0;
  let recoveredAt = null;
  const prev = system.pos.clone();

  for (let i = 1; i <= 40; i++) {
    step(0.01, right);
    maxStepJump = Math.max(maxStepJump, system.pos.distanceTo(prev));
    prev.copy(system.pos);
    const { fwd } = ballInCharFrame(system, char);
    minFwd = Math.min(minFwd, fwd);
    if (recoveredAt === null && fwd >= 0.42) recoveredAt = i * 0.01;
  }

  const endFrame = ballInCharFrame(system, char);
  assert.ok(minFwd > -0.15, `expected ball not to lag deeply behind during 90 turn, got ${minFwd}`);
  assert.ok(recoveredAt !== null && recoveredAt <= 0.22, `expected forward recovery <= 0.22s, got ${recoveredAt}`);
  assert.ok(Math.abs(endFrame.lat) <= 0.35, `expected tight lateral control after turn, got ${endFrame.lat}`);
  assert.ok(maxStepJump < 0.25, `expected smooth ball motion without teleportation, got ${maxStepJump}`);
});

test('180-degree reversal wraps around the feet to the front without lagging behind', (t) => {
  const { system, char, step } = dribbleFixture(t);
  step(0.8, new Vector3(1, 0, 0));
  const initialFlip = ballInCharFrame(system, char);

  const reverse = new Vector3(-1, 0, 0);
  let minDist = Infinity;
  let maxStepJump = 0;
  let recoveredAt = null;
  let prevFwd = -initialFlip.fwd;
  const prev = system.pos.clone();

  for (let i = 1; i <= 45; i++) {
    step(0.01, reverse);
    maxStepJump = Math.max(maxStepJump, system.pos.distanceTo(prev));
    prev.copy(system.pos);
    const { fwd, dist } = ballInCharFrame(system, char);
    minDist = Math.min(minDist, dist);
    assert.ok(fwd >= prevFwd - 0.02, `ball slipped further backward after reversal: ${prevFwd} -> ${fwd}`);
    prevFwd = fwd;
    if (recoveredAt === null && fwd >= 0.42) recoveredAt = i * 0.01;
  }

  assert.ok(minDist >= 0.39, `expected body clearance around feet, got minDist ${minDist}`);
  assert.ok(recoveredAt !== null && recoveredAt <= 0.30, `expected front recovery <= 0.30s, got ${recoveredAt}`);
  assert.ok(maxStepJump < 0.25, `expected smooth wrap without teleportation, got ${maxStepJump}`);
});

test('continuous curved steering keeps the ball in front of the player', (t) => {
  const { system, char, step } = dribbleFixture(t);
  step(0.5, new Vector3(0, 0, 1));

  let minFwd = Infinity;
  for (let i = 1; i <= 100; i++) {
    const angle = i * 0.025;
    const dir = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    step(0.01, dir);
    const { fwd } = ballInCharFrame(system, char);
    minFwd = Math.min(minFwd, fwd);
  }

  assert.ok(minFwd > 0.30, `expected ball to remain in front along curve, got minFwd ${minFwd}`);
});
