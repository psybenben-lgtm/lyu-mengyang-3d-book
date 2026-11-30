// 漫游足球：交替轻触、蓄力起脚与脚边弹出下一颗球。
import * as THREE from 'three';
import { blobShadowTexture, canvasTexture } from './textures.js';
import { sfx } from './audio.js';

const MIN_CHARGE = 0.22;
const FULL_CHARGE = 0.95;
const CHARGE_SEGMENTS = 48;
const RESPAWN_DELAY = 0.25;
const RESPAWN_BOUNCE = 0.28;
const SHOT_FADE_START = 1.65;
const SHOT_END = 2.05;

function makeDribbleBallTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FEF6DD';
  ctx.fillRect(0, 0, 512, 256);
  const pts = [
    [64, 72], [192, 72], [320, 72], [448, 72],
    [128, 184], [256, 184], [384, 184], [0, 184], [512, 184],
    [256, 18], [128, 242],
  ];
  pts.forEach(([x, y], index) => {
    ctx.fillStyle = index % 3 === 1 ? '#6E8BAB' : '#35465B';
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = ((k * 72 - 90) * Math.PI) / 180;
      const px = x + 29 * Math.cos(a);
      const py = y + 29 * Math.sin(a);
      k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#CFB782';
    ctx.lineWidth = 3;
    ctx.stroke();
  });
  return canvasTexture(c);
}

export class DribbleSystem {
  constructor(scene) {
    this.active = false;
    this.ballRadius = 0.21;

    this.pos = new THREE.Vector3();
    this.target = new THREE.Vector3();
    this.normal = new THREE.Vector3();
    this.touchCount = 0;
    this.chargeTime = null;

    // 1. 哑光黏土质感 3D 足球
    this.ballGroup = new THREE.Group();
    this.ballGroup.visible = false;
    scene.add(this.ballGroup);

    this.ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(this.ballRadius, 26, 20),
      new THREE.MeshStandardMaterial({
        map: makeDribbleBallTexture(),
        roughness: 0.76,
        metalness: 0.0,
        emissive: new THREE.Color(0xfffcf5),
        emissiveIntensity: 0.14,
      })
    );
    this.ballMesh.position.y = this.ballRadius;
    this.ballGroup.add(this.ballMesh);

    // 地面柔和接触影
    this.shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.48),
      new THREE.MeshBasicMaterial({
        map: blobShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.48,
        toneMapped: false,
      })
    );
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.008;
    this.shadowMesh.renderOrder = 8;
    this.ballGroup.add(this.shadowMesh);

    // 发射球独立飞行，新球可在第一颗仍在画面里时从脚边弹出。
    this.projectiles = Array.from({ length: 3 }, () => {
      const group = this.ballGroup.clone();
      const [mesh, shadow] = group.children;
      mesh.material = mesh.material.clone();
      mesh.material.transparent = true;
      mesh.material.depthWrite = false;
      shadow.material = shadow.material.clone();
      scene.add(group);
      return { group, mesh, shadow, pos: new THREE.Vector3(), vel: new THREE.Vector3(), vy: 0, age: 0 };
    });

    this.chargeRing = new THREE.Group();
    this.chargeRing.visible = false;
    this.ballGroup.add(this.chargeRing);
    const chargeGeo = new THREE.RingGeometry(0.34, 0.43, CHARGE_SEGMENTS, 1, Math.PI / 2);
    chargeGeo.rotateX(-Math.PI / 2);
    const chargeTrack = new THREE.Mesh(chargeGeo, new THREE.MeshBasicMaterial({
      color: 0x51653e, opacity: 0.48, transparent: true, depthWrite: false, toneMapped: false,
    }));
    chargeTrack.position.y = 0.016;
    chargeTrack.renderOrder = 19;
    this.chargeRing.add(chargeTrack);
    this.chargeFill = new THREE.Mesh(chargeGeo.clone(), new THREE.MeshBasicMaterial({
      color: 0xf3bf57, transparent: true, depthWrite: false, toneMapped: false,
    }));
    this.chargeFill.position.y = 0.019;
    this.chargeFill.renderOrder = 20;
    this.chargeRing.add(this.chargeFill);

    // 2. 踢球瞬间的手绘奶油小烟尘池
    this.puffs = [];
    const puffGeo = new THREE.SphereGeometry(0.08, 10, 8);
    const puffMat = new THREE.MeshBasicMaterial({ color: 0xf3eadc, transparent: true, opacity: 0, depthWrite: false });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(puffGeo, puffMat.clone());
      m.visible = false;
      scene.add(m);
      this.puffs.push({ m, vx: 0, vy: 0, vz: 0, age: 99, dur: 0.4 });
    }
    this.puffIdx = 0;
  }

  spawnFootPuffs(x, z, dirX, dirZ) {
    for (let k = 0; k < 3; k++) {
      const p = this.puffs[this.puffIdx++ % this.puffs.length];
      const spread = (k - 1) * 0.45;
      p.m.position.set(x + (Math.random() - 0.5) * 0.12, 0.07, z + (Math.random() - 0.5) * 0.12);
      p.vx = (-dirX * 0.7 + spread * dirZ) * (0.8 + Math.random() * 0.5);
      p.vz = (-dirZ * 0.7 - spread * dirX) * (0.8 + Math.random() * 0.5);
      p.vy = 0.55 + Math.random() * 0.45;
      p.age = 0;
      p.dur = 0.34 + Math.random() * 0.12;
      p.m.visible = true;
    }
  }

  enable(char) {
    if (this.active) return;
    this.active = true;
    this.action = 'carry';
    this.actionTime = 0;
    this.tapTime = 0;
    this.carryHeading = char.heading;
    this.ballGroup.visible = true;
    this.ballMesh.scale.setScalar(1);
    this.ballMesh.rotation.set(0.2, 0.4, 0);
    this.pos.copy(this.footTarget(char, char.heading, 0.52, 0.20));
    this.renderBall();
  }

  disable() {
    this.active = false;
    this.cancelCharge();
    this.ballGroup.visible = false;
    for (const { group } of this.projectiles) group.visible = false;
    for (const { m } of this.puffs) m.visible = false;
  }

  get charging() { return this.chargeTime !== null; }

  beginCharge() {
    if (!this.active || this.charging || this.action !== 'carry') return false;
    this.chargeTime = 0;
    this.chargeRing.visible = true;
    this.chargeFill.geometry.setDrawRange(0, 0);
    return true;
  }

  cancelCharge() {
    this.chargeTime = null;
    this.chargeRing.visible = false;
  }

  releaseCharge(char) {
    const time = this.chargeTime;
    if (!this.charging) return false;
    this.cancelCharge();
    if (time < MIN_CHARGE) return false;
    this.kickPower = THREE.MathUtils.smoothstep(time, MIN_CHARGE, FULL_CHARGE);
    this.kickHeading = char.targetHeading;
    this.action = 'windup';
    this.actionTime = 0;
    char.playDribbleFlick(1, 1.6 + 0.3 * this.kickPower);
    return true;
  }

  footTarget(char, heading, lead, side) {
    const x = Math.sin(heading);
    const z = Math.cos(heading);
    return this.target.set(char.position.x + x * lead + z * side, this.ballRadius, char.position.z + z * lead - x * side);
  }

  renderBall(group = this.ballGroup, mesh = this.ballMesh, shadow = this.shadowMesh, pos = this.pos, opacity = 1) {
    group.position.set(pos.x, 0, pos.z);
    mesh.position.y = pos.y;
    const shadowSize = Math.max(0.36, 1 - (pos.y - this.ballRadius) * 0.56);
    shadow.scale.setScalar(shadowSize * mesh.scale.x);
    shadow.material.opacity = 0.48 * shadowSize * opacity * Math.min(1, mesh.scale.x);
  }

  rollBall(mesh, dx, dz) {
    const distance = Math.hypot(dx, dz);
    if (distance <= 0.0008) return;
    this.normal.set(dz / distance, 0, -dx / distance);
    mesh.rotateOnWorldAxis(this.normal, Math.min(distance, 0.43) / this.ballRadius);
  }

  updatePuffs(dt) {
    for (const p of this.puffs) {
      if (!p.m.visible) continue;
      p.age += dt;
      const progress = p.age / p.dur;
      if (progress >= 1) {
        p.m.visible = false;
        continue;
      }
      p.m.position.x += p.vx * dt;
      p.m.position.y += p.vy * dt;
      p.m.position.z += p.vz * dt;
      p.vy -= 1.2 * dt;
      p.m.scale.setScalar(0.55 + progress * 1.05);
      p.m.material.opacity = (1 - progress) * 0.68;
    }
  }

  followFoot(char, moving, pace, dt) {
    const headingDelta = char.targetHeading - this.carryHeading;
    const turn = Math.atan2(Math.sin(headingDelta), Math.cos(headingDelta));
    this.carryHeading += turn * (1 - Math.exp(-14 * dt));

    if (this.charging || this.action === 'windup') {
      this.tapTime = 0;
      const aim = this.action === 'windup' ? this.kickHeading : this.carryHeading;
      this.pos.lerp(this.footTarget(char, aim, 0.57, 0.13), 1 - Math.exp(-23 * dt));
      return;
    }

    const stride = (0.32 - pace * 0.09) + Math.min(0.07, Math.abs(turn) * 0.035);
    if (moving) {
      this.tapTime -= dt;
      if (this.tapTime <= 0) {
        this.tapTime = stride;
        this.touchCount++;
        const side = this.touchCount % 2 ? 1 : -1;
        char.playDribbleFlick(side, 0.47 + pace * 0.22);
        sfx.dribbleTap(this.touchCount % 4);
      }
    } else {
      this.tapTime = 0;
    }

    const phase = moving ? THREE.MathUtils.clamp(1 - this.tapTime / stride, 0, 1) : 0;
    const touch = Math.sin(Math.PI * phase) ** 0.8;
    const quarterTurn = Math.min(1, Math.abs(turn) / 1.3);
    const reach = (0.27 + pace * 0.38) * (1 - quarterTurn * 0.64);
    const footSide = this.touchCount % 2 ? 1 : -1;
    const sideOffset = moving ? footSide * (0.13 - 0.06 * touch) : 0.20;
    const target = this.footTarget(char, this.carryHeading, 0.51 + reach * touch, sideOffset);
    if (this.pos.distanceToSquared(target) > 4) this.pos.copy(target);
    else this.pos.lerp(target, 1 - Math.exp(-(moving ? 23 : 11) * dt));
  }

  launch() {
    this.action = 'respawn';
    this.actionTime = 0;
    const x = Math.sin(this.kickHeading);
    const z = Math.cos(this.kickHeading);
    const shot = this.projectiles.find(({ group }) => !group.visible)
      ?? this.projectiles.reduce((oldest, next) => oldest.age > next.age ? oldest : next);
    shot.age = 0;
    shot.pos.copy(this.pos);
    shot.vel.set(x, 0, z).multiplyScalar(THREE.MathUtils.lerp(7.0, 12.8, this.kickPower));
    shot.vy = THREE.MathUtils.lerp(3.6, 7.2, this.kickPower);
    shot.mesh.quaternion.copy(this.ballMesh.quaternion);
    shot.mesh.material.opacity = 1;
    shot.group.visible = true;
    this.renderBall(shot.group, shot.mesh, shot.shadow, shot.pos);
    this.ballGroup.visible = false;
    this.spawnFootPuffs(this.pos.x, this.pos.z, x, z);
    sfx.kick();
  }

  advanceFreeBall(shot, dt, world, limitX, limitZ) {
    const { group, mesh, shadow, pos, vel } = shot;
    shot.age += dt;
    if (shot.age >= SHOT_END) {
      group.visible = false;
      return;
    }

    const airborne = pos.y > this.ballRadius + 0.02 || shot.vy > 0;
    vel.multiplyScalar(Math.exp(-(airborne ? 0.32 : 3.7) * dt));
    shot.vy -= 14.8 * dt;
    pos.y += shot.vy * dt;
    if (pos.y <= this.ballRadius) {
      pos.y = this.ballRadius;
      shot.vy = shot.vy < -0.85 ? -shot.vy * 0.36 : 0;
      if (shot.vy > 0) vel.multiplyScalar(0.73);
    }

    const lastX = pos.x, lastZ = pos.z;
    pos.x += vel.x * dt;
    pos.z += vel.z * dt;
    if (Math.abs(pos.x) > limitX || Math.abs(pos.z) > limitZ) {
      group.visible = false;
      return;
    }

    if (pos.y < 0.78) {
      const beforeX = pos.x, beforeZ = pos.z;
      world.resolve(pos, this.ballRadius + 0.05);
      const dx = pos.x - beforeX, dz = pos.z - beforeZ;
      const push = Math.hypot(dx, dz);
      if (push > 1e-4) {
        this.normal.set(dx / push, 0, dz / push);
        if (vel.dot(this.normal) < 0) vel.reflect(this.normal).multiplyScalar(0.36);
      }
    }

    const opacity = 1 - THREE.MathUtils.smoothstep(shot.age, SHOT_FADE_START, SHOT_END);
    mesh.material.opacity = opacity;
    this.rollBall(mesh, pos.x - lastX, pos.z - lastZ);
    this.renderBall(group, mesh, shadow, pos, opacity);
  }

  step({ dt, char, world, wantDir, hasInput, distToFinalTarget = 99, mapLimitX, mapLimitZ }) {
    if (!this.active) return { handled: false, moving: false, speedNorm: 0 };
    this.updatePuffs(dt);
    this.actionTime += dt;

    let speedNorm = 0;
    const canMove = !this.charging && this.action !== 'windup';
    if (canMove && hasInput && wantDir) {
      const runSpeed = 4.28;
      const pace = Math.min(1, distToFinalTarget / 1.55);
      const step = Math.min(distToFinalTarget, runSpeed * (0.37 + 0.63 * pace) * dt);
      const x = char.position.x;
      const z = char.position.z;
      char.position.x = THREE.MathUtils.clamp(x + wantDir.x * step, -mapLimitX, mapLimitX);
      char.position.z = THREE.MathUtils.clamp(z + wantDir.z * step, -mapLimitZ, mapLimitZ);
      world.resolve(char.position, 0.32);
      const moved = Math.hypot(char.position.x - x, char.position.z - z);
      if (moved > 0.0008) {
        speedNorm = Math.min(1, moved / (runSpeed * dt));
        char.faceTowards(wantDir.x, wantDir.z);
        if (world.stepFootprints(char.position, char.heading, moved, char.footprintKind, 0.31)) sfx.step();
      }
    }

    if (this.charging) {
      this.chargeTime = Math.min(FULL_CHARGE, this.chargeTime + dt);
      const ratio = this.chargeTime / FULL_CHARGE;
      this.chargeFill.geometry.setDrawRange(0, 6 * Math.floor(ratio * CHARGE_SEGMENTS));
      this.chargeFill.material.color.setHex(ratio >= 1 ? 0xffdc81 : 0xf3bf57);
    }

    const lastX = this.pos.x;
    const lastZ = this.pos.z;
    const limitX = mapLimitX - this.ballRadius;
    const limitZ = mapLimitZ - this.ballRadius;
    for (const shot of this.projectiles) {
      if (shot.group.visible) this.advanceFreeBall(shot, dt, world, limitX, limitZ);
    }

    if (this.action === 'respawn') {
      const progress = THREE.MathUtils.clamp((this.actionTime - RESPAWN_DELAY) / RESPAWN_BOUNCE, 0, 1);
      this.carryHeading = char.targetHeading;
      this.pos.copy(this.footTarget(char, this.carryHeading, 0.53, 0.20));
      this.pos.y += Math.sin(Math.PI * progress) * 0.34;
      this.ballGroup.visible = progress > 0;
      this.ballMesh.scale.setScalar(progress * (1 + Math.sin(Math.PI * progress) * 0.75));
      if (progress >= 1) this.action = 'carry';
    } else {
      this.followFoot(char, speedNorm > 0, speedNorm, dt);
      world.resolve(this.pos, this.ballRadius);
      if (this.action === 'windup' && this.actionTime >= 0.11) {
        this.launch();
      }
    }

    this.pos.x = THREE.MathUtils.clamp(this.pos.x, -limitX, limitX);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, -limitZ, limitZ);
    this.rollBall(this.ballMesh, this.pos.x - lastX, this.pos.z - lastZ);
    this.renderBall();
    return { handled: true, moving: speedNorm > 0, speedNorm };
  }
}
