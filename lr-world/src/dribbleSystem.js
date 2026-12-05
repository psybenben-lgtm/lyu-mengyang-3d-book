// 漫游足球：交替轻触、蓄力起脚与脚边弹出下一颗球。
import * as THREE from 'three';
import { blobShadowTexture, createSoccerBallGeometry, canvasTexture } from './textures.js';

export function makeDribbleBallTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#2F2C2A';
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 6; col++) {
      const cx = (col + (row % 2) * 0.5) * 86;
      const cy = 44 + row * 84;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const px = cx + Math.cos(a) * 20;
        const py = cy + Math.sin(a) * 20;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  return canvasTexture(c);
}
import { sfx } from './audio.js';

const MIN_CHARGE = 0.22;
const FULL_CHARGE = 0.95;
const CHARGE_SEGMENTS = 48;
const RESPAWN_DELAY = 0.25;
const RESPAWN_BOUNCE = 0.28;
const SHOT_FADE_START = 1.65;
const SHOT_END = 2.05;
const CONTROL_MIN_FWD = 0.46;
const CONTROL_MAX_FWD = 1.16;
const CONTROL_MAX_LAT = 0.34;
const BODY_CLEARANCE = 0.42;

export class DribbleSystem {
  constructor(scene) {
    this.active = false;
    this.ballRadius = 0.21;

    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.target = new THREE.Vector3();
    this.normal = new THREE.Vector3();
    this.touchCount = 0;
    this.chargeTime = null;
    this.cutCooldown = 0;

    // 1. 标准 32 面体圆润哑光软胶 3D 足球（零极点贴图畸变）
    this.ballGroup = new THREE.Group();
    this.ballGroup.visible = false;
    scene.add(this.ballGroup);

    this.ballMesh = new THREE.Mesh(
      createSoccerBallGeometry(this.ballRadius),
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.76,
        metalness: 0.0,
        emissive: new THREE.Color(0xfffcf5),
        emissiveIntensity: 0.10,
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
    this.cutCooldown = 0;
    this.carryHeading = char.heading;
    this.ballGroup.visible = true;
    this.ballMesh.scale.setScalar(1);
    this.ballMesh.rotation.set(0.2, 0.4, 0);
    this.pos.copy(this.footTarget(char, char.heading, 0.52, 0.20));
    this.vel.set(0, 0, 0);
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
    if (distance <= 0.0004) return;
    this.normal.set(dz / distance, 0, -dx / distance);
    mesh.rotateOnWorldAxis(this.normal, distance / this.ballRadius);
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

  followFoot(char, moving, pace, dt, charVelX = 0, charVelZ = 0) {
    const headingDelta = char.targetHeading - this.carryHeading;
    const turn = Math.atan2(Math.sin(headingDelta), Math.cos(headingDelta));
    this.carryHeading += turn * (1 - Math.exp(-14 * dt));
    this.cutCooldown = Math.max(0, this.cutCooldown - dt);

    // 1. 蓄力 / 起脚前摇：用平滑滚动速度把球带到踢球脚前（不再瞬移坐标）
    if (this.charging || this.action === 'windup') {
      this.tapTime = 0;
      const aim = this.action === 'windup' ? this.kickHeading : this.carryHeading;
      const tee = this.footTarget(char, aim, 0.57, 0.13);
      const dx = tee.x - this.pos.x;
      const dz = tee.z - this.pos.z;
      this.vel.x += (dx * 22 - this.vel.x * 11) * dt;
      this.vel.z += (dz * 22 - this.vel.z * 11) * dt;
      this.pos.x += this.vel.x * dt;
      this.pos.z += this.vel.z * dt;
      this.pos.y = this.ballRadius;
      return;
    }

    // 2. 草地真实滚动摩擦（粘滞阻力 + 滚动库仑减速），让足球具备自然惯性
    const curSpeed = Math.hypot(this.vel.x, this.vel.z);
    if (curSpeed > 1e-4) {
      const drag = Math.exp(-(moving ? 2.05 : 3.4) * dt);
      const coulomb = (moving ? 1.55 : 2.65) * dt;
      const nextSpeed = Math.max(0, curSpeed * drag - coulomb);
      this.vel.multiplyScalar(nextSpeed / curSpeed);
    } else {
      this.vel.set(0, 0, 0);
    }

    // 3. 脚触拨球冲量与身前控制空间：直跑时向前趟球滚动，变向时顺势扣球切线绕脚回身前
    const quarterTurn = Math.min(1, Math.abs(turn) / 1.25);
    const stride = (0.31 - pace * 0.08) + Math.min(0.06, Math.abs(turn) * 0.03);
    const fx = Math.sin(char.targetHeading);
    const fz = Math.cos(char.targetHeading);
    const rx = fz;
    const rz = -fx;

    if (moving) {
      const relX = this.pos.x - char.position.x;
      const relZ = this.pos.z - char.position.z;
      const fwdProj = relX * fx + relZ * fz;
      const latProj = relX * rx + relZ * rz;
      const charFwdSpeed = charVelX * fx + charVelZ * fz;
      const charLatSpeed = charVelX * rx + charVelZ * rz;
      let velFwd = this.vel.x * fx + this.vel.z * fz;
      let velLat = this.vel.x * rx + this.vel.z * rz;

      const wrapSide = Math.abs(latProj) > 0.08 ? Math.sign(latProj) : (turn >= 0 ? -1 : 1);
      const needsCut = this.cutCooldown <= 0
        && (fwdProj < 0.34 || (quarterTurn > 0.42 && (velFwd < charFwdSpeed + 0.2 || Math.abs(latProj) > CONTROL_MAX_LAT + 0.10)));

      this.tapTime -= dt;
      if (this.tapTime <= 0 || needsCut) {
        this.tapTime = needsCut ? Math.max(stride * 0.72, 0.16) : stride;
        if (needsCut) this.cutCooldown = 0.16;
        this.touchCount++;
        const side = this.touchCount % 2 ? 1 : -1;
        char.playDribbleFlick(side, 0.47 + pace * 0.22);
        sfx.dribbleTap(this.touchCount % 4);

        if (fwdProj < CONTROL_MIN_FWD) {
          // 球落到身后或侧面时，用脚内侧扣球快速绕回身前控制区
          const knockFwd = charFwdSpeed + THREE.MathUtils.clamp((0.76 - fwdProj) * 7.8, 2.6, 7.2);
          const knockLat = fwdProj < 0.28
            ? charLatSpeed + (wrapSide * 0.38 - latProj) * 5.2
            : charLatSpeed + side * 0.28 - latProj * 2.8;
          const blend = 0.90;
          velFwd = THREE.MathUtils.lerp(velFwd, knockFwd, blend);
          velLat = THREE.MathUtils.lerp(velLat, knockLat, blend);
        } else {
          // 球在身前安全区内：保留自然草地趟球滚动（直跑趟远、变向收短）
          const farScale = THREE.MathUtils.clamp(1 - (fwdProj - 0.82) * 1.4, 0.35, 1.0);
          const knockFwd = charFwdSpeed * (1.44 - quarterTurn * 0.26) + (1.42 - quarterTurn * 0.55) * farScale;
          const knockLat = charLatSpeed + side * (0.28 - quarterTurn * 0.10) - latProj * 2.8;
          const blend = 0.74 + quarterTurn * 0.16;
          velFwd = THREE.MathUtils.lerp(velFwd, knockFwd, blend);
          velLat = THREE.MathUtils.lerp(velLat, knockLat, blend);
        }
      }

      // 足球身前控制空间约束（仅对出界倾向施加连续速度引导，保持区内自由滚动）
      const minFwd = CONTROL_MIN_FWD - quarterTurn * 0.04;
      const maxFwd = CONTROL_MAX_FWD - quarterTurn * 0.32;
      const maxLat = CONTROL_MAX_LAT + (fwdProj < 0.30 ? 0.14 : 0);
      const desiredSide = (this.touchCount % 2 ? 1 : -1) * 0.11;

      if (fwdProj < minFwd) {
        const targetFwd = charFwdSpeed + THREE.MathUtils.clamp((minFwd + 0.20 - fwdProj) * 13.0, 1.1, 7.2);
        const rate = fwdProj < 0.30 ? 25 : 15;
        velFwd += (targetFwd - velFwd) * (1 - Math.exp(-rate * dt));
      } else if (fwdProj > maxFwd) {
        const targetFwd = charFwdSpeed - (fwdProj - maxFwd) * 5.0;
        velFwd += (targetFwd - velFwd) * (1 - Math.exp(-9 * dt));
      }

      if (fwdProj < 0.28) {
        const targetLat = charLatSpeed + (wrapSide * 0.38 - latProj) * 4.8;
        velLat += (targetLat - velLat) * (1 - Math.exp(-16 * dt));
      } else if (Math.abs(latProj) > maxLat) {
        const targetLat = charLatSpeed + (desiredSide - latProj) * 7.5;
        velLat += (targetLat - velLat) * (1 - Math.exp(-18 * dt));
      } else {
        velLat += ((desiredSide - latProj) * 10.5 - (velLat - charLatSpeed) * 3.0) * dt;
      }

      this.vel.set(fx * velFwd + rx * velLat, 0, fz * velFwd + rz * velLat);
    } else {
      // 停步时顺势轻踩停球：柔和减速滚回脚边，不瞬移
      this.tapTime = 0;
      const rest = this.footTarget(char, this.carryHeading, 0.48, 0.16);
      const dx = rest.x - this.pos.x;
      const dz = rest.z - this.pos.z;
      this.vel.x += (dx * 78.0 - this.vel.x * 11.0) * dt;
      this.vel.z += (dz * 78.0 - this.vel.z * 11.0) * dt;
    }

    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    this.pos.y = this.ballRadius;

    // 身体净空防穿模与控球半径软拉（保证球绕脚滑转而不穿体或脱离控球区）
    const postX = this.pos.x - char.position.x;
    const postZ = this.pos.z - char.position.z;
    const postDist = Math.hypot(postX, postZ);
    if (postDist < BODY_CLEARANCE) {
      const nx = postDist > 1e-4 ? postX / postDist : fx;
      const nz = postDist > 1e-4 ? postZ / postDist : fz;
      this.pos.x = char.position.x + nx * BODY_CLEARANCE;
      this.pos.z = char.position.z + nz * BODY_CLEARANCE;
      const radialVel = this.vel.x * nx + this.vel.z * nz;
      if (radialVel < 0) {
        this.vel.x -= radialVel * nx;
        this.vel.z -= radialVel * nz;
      }
    } else if (moving) {
      const postFwd = postX * fx + postZ * fz;
      const maxArcR = (quarterTurn > 0.25 || postFwd < 0.30) ? 0.92 : 1.32;
      if (postDist > maxArcR) {
        const pull = Math.min(postDist - maxArcR, 5.5 * dt);
        const nx = postX / postDist;
        const nz = postZ / postDist;
        this.pos.x -= nx * pull;
        this.pos.z -= nz * pull;
      }
    }

    // 防止极端卡墙导致丢球
    const distSq = (this.pos.x - char.position.x) ** 2 + (this.pos.z - char.position.z) ** 2;
    if (distSq > 4.4) {
      const fallback = this.footTarget(char, this.carryHeading, 0.56, 0.16);
      this.pos.lerp(fallback, 0.35);
      this.vel.multiplyScalar(0.5);
    }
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
    shot.spinAxis = new THREE.Vector3(z, 0, -x);
    shot.spinRate = THREE.MathUtils.lerp(10, 22, this.kickPower);
    shot.mesh.quaternion.copy(this.ballMesh.quaternion);
    shot.mesh.material.opacity = 1;
    shot.group.visible = true;
    this.renderBall(shot.group, shot.mesh, shot.shadow, shot.pos);
    this.ballGroup.visible = false;
    this.vel.set(0, 0, 0);
    this.spawnFootPuffs(this.pos.x, this.pos.z, x, z);
    sfx.kick();
  }

  advanceFreeBall(shot, dt, world, limitX, limitZ, limitRadius = Infinity) {
    const { group, mesh, shadow, pos, vel } = shot;
    shot.age += dt;
    if (shot.age >= SHOT_END) {
      group.visible = false;
      return;
    }

    const airborne = pos.y > this.ballRadius + 0.02 || shot.vy > 0;
    if (airborne) {
      vel.multiplyScalar(Math.exp(-0.28 * dt));
    } else {
      const sp = Math.hypot(vel.x, vel.z);
      if (sp > 1e-4) {
        const nextSp = Math.max(0, sp * Math.exp(-2.6 * dt) - 2.1 * dt);
        vel.multiplyScalar(nextSp / sp);
      } else {
        vel.set(0, 0, 0);
      }
    }

    shot.vy -= 14.8 * dt;
    pos.y += shot.vy * dt;
    if (pos.y <= this.ballRadius) {
      pos.y = this.ballRadius;
      if (shot.vy < -0.85) {
        if (shot.vy < -2.4) this.spawnFootPuffs(pos.x, pos.z, vel.x * 0.08, vel.z * 0.08);
        shot.vy = -shot.vy * 0.44;
        vel.multiplyScalar(0.78);
      } else {
        shot.vy = 0;
      }
    }

    const lastX = pos.x, lastZ = pos.z;
    pos.x += vel.x * dt;
    pos.z += vel.z * dt;
    if (Math.abs(pos.x) > limitX || Math.abs(pos.z) > limitZ || Math.hypot(pos.x, pos.z) > limitRadius) {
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
        if (vel.dot(this.normal) < 0) vel.reflect(this.normal).multiplyScalar(0.45);
      }
    }

    const opacity = 1 - THREE.MathUtils.smoothstep(shot.age, SHOT_FADE_START, SHOT_END);
    mesh.material.opacity = opacity;
    if (airborne && shot.spinAxis) {
      mesh.rotateOnWorldAxis(shot.spinAxis, shot.spinRate * dt);
      shot.spinRate *= Math.exp(-0.7 * dt);
    } else {
      this.rollBall(mesh, pos.x - lastX, pos.z - lastZ);
    }
    this.renderBall(group, mesh, shadow, pos, opacity);
  }

  step({ dt, char, world, wantDir, hasInput, distToFinalTarget = 99, mapLimitX, mapLimitZ, mapRadius = Infinity }) {
    if (!this.active) return { handled: false, moving: false, speedNorm: 0 };
    this.updatePuffs(dt);
    this.actionTime += dt;

    let speedNorm = 0;
    let charVelX = 0;
    let charVelZ = 0;
    const canMove = !this.charging && this.action !== 'windup';
    if (canMove && hasInput && wantDir) {
      const runSpeed = 4.28;
      const pace = Math.min(1, distToFinalTarget / 1.55);
      const steerFwd = (this.pos.x - char.position.x) * wantDir.x + (this.pos.z - char.position.z) * wantDir.z;
      const turnPivotScale = (this.action === 'carry' && steerFwd < 0.32)
        ? THREE.MathUtils.clamp(0.46 + (steerFwd + 0.35) * 0.80, 0.46, 1.0)
        : 1.0;
      const step = Math.min(distToFinalTarget, runSpeed * (0.37 + 0.63 * pace) * turnPivotScale * dt);
      const x = char.position.x;
      const z = char.position.z;
      char.position.x = THREE.MathUtils.clamp(x + wantDir.x * step, -mapLimitX, mapLimitX);
      char.position.z = THREE.MathUtils.clamp(z + wantDir.z * step, -mapLimitZ, mapLimitZ);
      world.resolve(char.position, 0.32);
      const charRadius = Math.hypot(char.position.x, char.position.z);
      if (charRadius > mapRadius) {
        const scale = mapRadius / charRadius;
        char.position.x *= scale;
        char.position.z *= scale;
      }
      const moved = Math.hypot(char.position.x - x, char.position.z - z);
      if (dt > 1e-5) {
        charVelX = (char.position.x - x) / dt;
        charVelZ = (char.position.z - z) / dt;
      }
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
    const limitRadius = mapRadius - this.ballRadius;
    for (const shot of this.projectiles) {
      if (shot.group.visible) this.advanceFreeBall(shot, dt, world, limitX, limitZ, limitRadius);
    }

    if (this.action === 'respawn') {
      const progress = THREE.MathUtils.clamp((this.actionTime - RESPAWN_DELAY) / RESPAWN_BOUNCE, 0, 1);
      this.carryHeading = char.targetHeading;
      this.pos.copy(this.footTarget(char, this.carryHeading, 0.53, 0.20));
      this.vel.set(0, 0, 0);
      this.pos.y += Math.sin(Math.PI * progress) * 0.34;
      this.ballGroup.visible = progress > 0;
      this.ballMesh.scale.setScalar(progress * (1 + Math.sin(Math.PI * progress) * 0.75));
      if (progress >= 1) this.action = 'carry';
    } else {
      this.followFoot(char, speedNorm > 0, speedNorm, dt, charVelX, charVelZ);
      const bx = this.pos.x, bz = this.pos.z;
      world.resolve(this.pos, this.ballRadius);
      const pdx = this.pos.x - bx, pdz = this.pos.z - bz;
      const push = Math.hypot(pdx, pdz);
      if (push > 1e-4) {
        this.normal.set(pdx / push, 0, pdz / push);
        if (this.vel.dot(this.normal) < 0) this.vel.reflect(this.normal).multiplyScalar(0.5);
      }
      if (this.action === 'windup' && this.actionTime >= 0.11) {
        this.launch();
      }
    }

    this.pos.x = THREE.MathUtils.clamp(this.pos.x, -limitX, limitX);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, -limitZ, limitZ);
    const ballDistance = Math.hypot(this.pos.x, this.pos.z);
    if (ballDistance > limitRadius) {
      const scale = limitRadius / ballDistance;
      this.pos.x *= scale;
      this.pos.z *= scale;
    }
    this.rollBall(this.ballMesh, this.pos.x - lastX, this.pos.z - lastZ);
    this.renderBall();
    return { handled: true, moving: speedNorm > 0, speedNorm };
  }
}
