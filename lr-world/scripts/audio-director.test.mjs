import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudioDirector, resolveZoneBgm } from '../src/audioDirector.js';

test('zone mapping groups all districts into 3 cohesive BGM tracks', () => {
  for (const id of ['entrance', 'gacha', 'brand_reserved', 'dream_space', 'home', 'overview']) {
    assert.equal(resolveZoneBgm(id), 'morning', `${id} -> morning`);
  }
  for (const id of ['recruit', 'star_cup', 'italy_flip', 'lamasia_2026', 'pitch', 'espanyol_2026', 'porta_festa', 'surf_cup', 'locker', 'trophy_gallery']) {
    assert.equal(resolveZoneBgm(id), 'memoir', `${id} -> memoir`);
  }
  for (const id of ['stadium_2034', 'cup2034', 'sea_bay']) {
    assert.equal(resolveZoneBgm(id), 'meadow', `${id} -> meadow`);
  }
  assert.equal(resolveZoneBgm('unknown_zone'), 'morning');
});

test('tutorial / tour lock always isolates BGM to morning immediately', () => {
  const d = createAudioDirector({ dwellMs: 1500 });
  // Settle in memoir first
  d.evaluate({ zoneId: 'recruit', locked: false, now: 0 });
  const settled = d.evaluate({ zoneId: 'recruit', locked: false, now: 1600 });
  assert.equal(settled.track, 'memoir');
  assert.equal(settled.changed, true);

  // Opening firstTour/tourLens locks back to morning immediately without flickering
  const locked = d.evaluate({ zoneId: 'sea_bay', locked: true, now: 2000 });
  assert.equal(locked.track, 'morning');
  assert.equal(locked.changed, true);
  assert.equal(locked.locked, true);

  // Rapid camera jumps during tour never change track
  for (const [i, z] of ['stadium_2034', 'recruit', 'trophy_gallery', 'sea_bay'].entries()) {
    const r = d.evaluate({ zoneId: z, locked: true, now: 2100 + i * 2000 });
    assert.equal(r.track, 'morning');
    assert.equal(r.changed, false);
  }
});

test('normal roaming requires 1.5s dwell and cancels if player passes through', () => {
  const d = createAudioDirector({ dwellMs: 1500 });
  // Pass through memoir for 800ms
  let r = d.evaluate({ zoneId: 'recruit', locked: false, now: 1000 });
  assert.equal(r.track, 'morning');
  assert.equal(r.pendingTrack, 'memoir');
  r = d.evaluate({ zoneId: 'recruit', locked: false, now: 1800 });
  assert.equal(r.track, 'morning');
  assert.equal(r.changed, false);

  // Back to morning cancels pending switch
  r = d.evaluate({ zoneId: 'gacha', locked: false, now: 2000 });
  assert.equal(r.track, 'morning');
  assert.equal(r.pendingTrack, null);

  // Stay in sea_bay >= 1500ms switches cleanly
  r = d.evaluate({ zoneId: 'sea_bay', locked: false, now: 3000 });
  assert.equal(r.track, 'morning');
  r = d.evaluate({ zoneId: 'sea_bay', locked: false, now: 4499 });
  assert.equal(r.track, 'morning');
  r = d.evaluate({ zoneId: 'sea_bay', locked: false, now: 4500 });
  assert.equal(r.track, 'meadow');
  assert.equal(r.changed, true);
});

test('same emotional group transitions never re-trigger switch', () => {
  const d = createAudioDirector({ dwellMs: 1500 });
  d.evaluate({ zoneId: 'recruit', locked: false, now: 0 });
  const r1 = d.evaluate({ zoneId: 'recruit', locked: false, now: 1600 });
  assert.equal(r1.track, 'memoir');
  assert.equal(r1.changed, true);

  for (const z of ['star_cup', 'italy_flip', 'lamasia_2026', 'pitch', 'espanyol_2026', 'porta_festa', 'surf_cup', 'locker', 'trophy_gallery']) {
    const r = d.evaluate({ zoneId: z, locked: false, now: 5000 });
    assert.equal(r.track, 'memoir');
    assert.equal(r.changed, false);
  }
});

test('immediate curtain switch bypasses dwell cleanly', () => {
  const d = createAudioDirector({ dwellMs: 1500 });
  d.evaluate({ zoneId: 'sea_bay', locked: false, now: 0 });
  d.evaluate({ zoneId: 'sea_bay', locked: false, now: 2000 });
  assert.equal(d.getCurrentTrack(), 'meadow');

  const r = d.evaluate({ zoneId: 'home', locked: false, immediate: true, now: 2100 });
  assert.equal(r.track, 'morning');
  assert.equal(r.changed, true);
});

test('ducking chooses strictest factor and auto-releases when cheer/stinger ends', () => {
  const d = createAudioDirector({ modalDuck: 0.55, cheerDuck: 0.26, stingerDuck: 0.45 });
  assert.equal(d.evaluate({ zoneId: 'entrance', modalOpen: false, now: 1000 }).duckFactor, 1);
  assert.equal(d.evaluate({ zoneId: 'entrance', modalOpen: true, now: 1000 }).duckFactor, 0.55);

  d.setAmbience(true, 0.8);
  assert.equal(d.evaluate({ zoneId: 'surf_cup', modalOpen: true, now: 1000 }).duckFactor, 0.28);

  d.triggerCheer(1000, 2000);
  const duringCheer = d.evaluate({ zoneId: 'surf_cup', modalOpen: true, now: 1500 });
  assert.equal(duringCheer.duckFactor, 0.26);
  assert.equal(duringCheer.nextDuckAt, 3000);

  d.triggerStinger(1000, 1200);
  // After cheer clears and ambience off, modal remains
  d.setAmbience(false, 0);
  const afterAll = d.evaluate({ zoneId: 'surf_cup', modalOpen: true, now: 3500 });
  assert.equal(afterAll.duckFactor, 0.55);
  assert.equal(afterAll.nextDuckAt, null);

  // Close modal -> full volume restored
  assert.equal(d.evaluate({ zoneId: 'surf_cup', modalOpen: false, now: 3600 }).duckFactor, 1);
});
