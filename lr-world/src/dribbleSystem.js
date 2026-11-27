// ============================================================================
// 带球跑与「球不粘脚 · 追球变向」物理控制系统 (Dribble & Loose Ball-Chase System)
// 支持按键（Space / B）或右下角手绘足球贴纸一键切换：
// - 开启后：角色切换高步频前倾带球跑姿态，脚触球会将球往前踢出一定提前量与轻微偏角；
// - 球滚出后不会死粘在脚尖，玩家操控方向时小人会边追球边绕位把下一脚踢向目标方向；
// - 再次按键：足球Q弹收起，恢复松弛散步姿态。
// ============================================================================
import * as THREE from 'three';
import { blobShadowTexture, canvasTexture } from './textures.js';
import { sfx } from './audio.js';

function makeDribbleBallTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FAF7F0';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#35383F';
  const pts = [
    [64, 72], [192, 72], [320, 72], [448, 72],
    [128, 184], [256, 184], [384, 184], [0, 184], [512, 184],
    [256, 18], [128, 242],
  ];
  pts.forEach(([x, y]) => {
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = ((k * 72 - 90) * Math.PI) / 180;
      const px = x + 29 * Math.cos(a);
      const py = y + 29 * Math.sin(a);
      k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  });
  return canvasTexture(c);
}

export class DribbleSystem {
  constructor(scene) {
    this.scene = scene;
    this.active = false;
    this.hiding = false;
    this.ballRadius = 0.21;

    this.pos = new THREE.Vector3(0, this.ballRadius, 0);
    this.vel = new THREE.Vector3(0, 0, 0);
    this.vy = 0;
    this.curveSpin = 0;
    this.scaleAnim = 0;
    this.kickCooldown = 0;
    this.companionCooldown = 0;
    this.coastTimer = 0;
    this.touchCount = 0;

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
    this.hiding = false;
    const fwdX = Math.sin(char.heading);
    const fwdZ = Math.cos(char.heading);
    this.pos.set(char.position.x + fwdX * 0.62, this.ballRadius, char.position.z + fwdZ * 0.62);
    this.vel.set(fwdX * 1.35, 0, fwdZ * 1.35);
    this.vy = 2.05;
    this.curveSpin = 0;
    this.scaleAnim = 0.05;
    this.kickCooldown = 0.12;
    this.ballGroup.visible = true;
    this.ballGroup.position.set(this.pos.x, 0, this.pos.z);
    this.spawnFootPuffs(this.pos.x, this.pos.z, -fwdX, -fwdZ);
    sfx.boing(2);
  }

  disable() {
    if (!this.active) return;
    this.active = false;
    this.hiding = true;
    this.vel.set(0, 0, 0);
    this.coastTimer = 0;
    sfx.pop(1);
  }

  toggle(char) {
    if (this.active) this.disable();
    else this.enable(char);
    return this.active;
  }

  // 在带球跑开启时接管角色追球位移与足球物理
  step({
    dt,
    char,
    companion,
    world,
    wantDir,
    hasInput,
    distToFinalTarget = 99,
    mapLimitX,
    mapLimitZ,
  }) {
    // 更新烟尘粒子
    for (const p of this.puffs) {
      if (!p.m.visible) continue;
      p.age += dt;
      const u = p.age / p.dur;
      if (u >= 1) {
        p.m.visible = false;
      } else {
        p.m.position.x += p.vx * dt;
        p.m.position.y += p.vy * dt;
        p.m.position.z += p.vz * dt;
        p.vy -= 1.2 * dt;
        const s = 0.55 + u * 1.05;
        p.m.scale.setScalar(s);
        p.m.material.opacity = (1 - u) * 0.68;
      }
    }

    if (!this.active) {
      if (this.hiding) {
        this.scaleAnim = Math.max(0, this.scaleAnim - dt * 6.5);
        this.ballMesh.scale.setScalar(Math.max(0.001, this.scaleAnim));
        this.shadowMesh.scale.setScalar(Math.max(0.001, this.scaleAnim));
        this.ballGroup.position.lerp(new THREE.Vector3(char.position.x, 0, char.position.z), Math.min(1, dt * 14));
        if (this.scaleAnim <= 0.01) {
          this.hiding = false;
          this.ballGroup.visible = false;
        }
      }
      return { handled: false, moving: false, speedNorm: 0 };
    }

    // 弹出弹性缩放
    if (this.scaleAnim < 1) {
      this.scaleAnim = Math.min(1, this.scaleAnim + dt * 5.8);
      const os = this.scaleAnim < 1 ? (1 + Math.sin(this.scaleAnim * Math.PI) * 0.22) * this.scaleAnim : 1;
      this.ballMesh.scale.setScalar(os);
    } else {
      this.ballMesh.scale.setScalar(1);
    }

    this.kickCooldown = Math.max(0, this.kickCooldown - dt);
    this.companionCooldown = Math.max(0, this.companionCooldown - dt);

    // 1. 足球物理推进（重力弹跳 + 弧线微旋 + 草纸阻尼 + 场景碰撞反弹）
    this.vy -= 13.5 * dt;
    this.pos.y += this.vy * dt;
    if (this.pos.y <= this.ballRadius) {
      this.pos.y = this.ballRadius;
      if (Math.abs(this.vy) > 0.68) {
        this.vy = -this.vy * 0.45;
      } else {
        this.vy = 0;
      }
    }

    if (Math.abs(this.curveSpin) > 0.01) {
      const perpX = -this.vel.z;
      const perpZ = this.vel.x;
      this.vel.x += perpX * this.curveSpin * dt * 0.35;
      this.vel.z += perpZ * this.curveSpin * dt * 0.35;
      this.curveSpin *= Math.exp(-2.8 * dt);
    }

    const drag = Math.exp(-1.58 * dt);
    this.vel.x *= drag;
    this.vel.z *= drag;
    if (Math.hypot(this.vel.x, this.vel.z) < 0.04) {
      this.vel.set(0, 0, 0);
    }

    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;

    // 软边界反弹
    const bLimX = mapLimitX - 0.35;
    const bLimZ = mapLimitZ - 0.35;
    if (this.pos.x < -bLimX) { this.pos.x = -bLimX; this.vel.x = Math.abs(this.vel.x) * 0.65; }
    if (this.pos.x > bLimX)  { this.pos.x = bLimX;  this.vel.x = -Math.abs(this.vel.x) * 0.65; }
    if (this.pos.z < -bLimZ) { this.pos.z = -bLimZ; this.vel.z = Math.abs(this.vel.z) * 0.65; }
    if (this.pos.z > bLimZ)  { this.pos.z = bLimZ;  this.vel.z = -Math.abs(this.vel.z) * 0.65; }

    // 与世界障碍物碰撞反弹
    const preBx = this.pos.x, preBz = this.pos.z;
    world.resolve(this.pos, this.ballRadius + 0.05);
    const pushX = this.pos.x - preBx;
    const pushZ = this.pos.z - preBz;
    const pushLen = Math.hypot(pushX, pushZ);
    if (pushLen > 1e-4) {
      const nx = pushX / pushLen, nz = pushZ / pushLen;
      const vn = this.vel.x * nx + this.vel.z * nz;
      if (vn < 0) {
        this.vel.x = (this.vel.x - 2 * vn * nx) * 0.68;
        this.vel.z = (this.vel.z - 2 * vn * nz) * 0.68;
        sfx.tick();
      }
    }

    // 彩蛋互动：如果球滚到场上另一位伙伴脚边，伙伴会开心地把球回传给你！
    if (companion && companion.root.visible && this.companionCooldown <= 0) {
      const cdx = this.pos.x - companion.position.x;
      const cdz = this.pos.z - companion.position.z;
      const cDist = Math.hypot(cdx, cdz);
      if (cDist < 0.58) {
        const toMainX = char.position.x - companion.position.x;
        const toMainZ = char.position.z - companion.position.z;
        const mLen = Math.max(0.01, Math.hypot(toMainX, toMainZ));
        const px = toMainX / mLen, pz = toMainZ / mLen;
        companion.faceTowards(px, pz);
        companion.playDribbleFlick(1);
        companion.playGesture('wave', 1.2);
        this.vel.set(px * 6.4, 0, pz * 6.4);
        this.vy = 1.65;
        this.pos.x = companion.position.x + px * 0.58;
        this.pos.z = companion.position.z + pz * 0.58;
        this.companionCooldown = 0.85;
        this.spawnFootPuffs(this.pos.x, this.pos.z, px, pz);
        sfx.dribbleTap(3);
      }
    }

    // 足球真实滚动自转
    const bSpd = Math.hypot(this.vel.x, this.vel.z);
    if (bSpd > 0.03) {
      const rollAxis = new THREE.Vector3(this.vel.z, 0, -this.vel.x).normalize();
      this.ballMesh.rotateOnWorldAxis(rollAxis, (bSpd * dt) / this.ballRadius);
    }

    // 同步球体渲染位置与阴影
    this.ballGroup.position.set(this.pos.x, 0, this.pos.z);
    this.ballMesh.position.y = this.pos.y;
    const airRatio = Math.max(0.48, 1 - (this.pos.y - this.ballRadius) * 0.85);
    this.shadowMesh.scale.setScalar(airRatio);
    this.shadowMesh.material.opacity = 0.48 * airRatio;

    // 2. 角色「追球 + 绕位趟球」移动计算
    const runMaxSpd = 4.95;
    let moving = false;
    let speedNorm = 0;

    const toBallX = this.pos.x - char.position.x;
    const toBallZ = this.pos.z - char.position.z;
    const distToBall = Math.hypot(toBallX, toBallZ);

    if (hasInput && wantDir) {
      this.coastTimer = 0.24;

      // 若已追到触球半径内：大力/轻巧一脚把球往操控方向踢出去（带真实不跟脚偏角与提前量！）
      if (distToBall <= 0.54 && this.kickCooldown <= 0) {
        this.touchCount++;
        const baseAng = Math.atan2(wantDir.x, wantDir.z);
        // 不粘脚核心：每脚带 ±18° 左右的自然趟球偏差，球会明显滚出 1.4~2.5 米外，必须迈步追球修正！
        const waveBias = Math.sin(this.touchCount * 2.15) * 0.26 + (Math.random() - 0.5) * 0.16;
        const kickAng = baseAng + waveBias;
        const isBigKnock = this.touchCount % 3 === 0;
        const nearStop = distToFinalTarget < 1.8 ? 0.68 : 1.0;
        const kickSpd = (isBigKnock ? 9.25 : 7.95) * nearStop;

        const kx = Math.sin(kickAng);
        const kz = Math.cos(kickAng);
        this.vel.set(kx * kickSpd, 0, kz * kickSpd);
        this.vy = isBigKnock ? 2.05 : 1.35;
        this.curveSpin = (Math.random() - 0.5) * 2.8;

        // 防止同帧二次重叠
        this.pos.x = THREE.MathUtils.clamp(char.position.x + kx * 0.56, -bLimX, bLimX);
        this.pos.z = THREE.MathUtils.clamp(char.position.z + kz * 0.56, -bLimZ, bLimZ);
        this.ballGroup.position.set(this.pos.x, 0, this.pos.z);

        char.playDribbleFlick(this.touchCount % 2 === 0 ? 1 : -1);
        this.spawnFootPuffs(char.position.x + kx * 0.25, char.position.z + kz * 0.25, kx, kz);
        sfx.dribbleTap(this.touchCount % 4);
        this.kickCooldown = 0.34;
      }

      // 追球接应点：球后方偏操控反方向 0.18 处，让小人自然跑出弧线追球并调整下一脚角度！
      const leadX = this.pos.x + this.vel.x * 0.07 - wantDir.x * 0.18;
      const leadZ = this.pos.z + this.vel.z * 0.07 - wantDir.z * 0.18;
      let icX = leadX - char.position.x;
      let icZ = leadZ - char.position.z;
      const icLen = Math.hypot(icX, icZ);
      if (icLen > 1e-4) {
        icX /= icLen;
        icZ /= icLen;
      } else {
        icX = wantDir.x;
        icZ = wantDir.z;
      }

      // 球离脚越远，追球权重越高（0.64 ~ 0.95），真正呈现“球不跟脚、人去追球”的生动操控感
      const chaseW = THREE.MathUtils.clamp((distToBall - 0.30) / 0.72, 0.64, 0.95);
      let moveX = wantDir.x * (1 - chaseW) + icX * chaseW;
      let moveZ = wantDir.z * (1 - chaseW) + icZ * chaseW;
      const mLen = Math.hypot(moveX, moveZ) || 1;
      moveX /= mLen;
      moveZ /= mLen;

      const prevX = char.position.x;
      const prevZ = char.position.z;
      char.position.x = THREE.MathUtils.clamp(prevX + moveX * runMaxSpd * dt, -mapLimitX, mapLimitX);
      char.position.z = THREE.MathUtils.clamp(prevZ + moveZ * runMaxSpd * dt, -mapLimitZ, mapLimitZ);
      world.resolve(char.position, 0.32);

      const moved = Math.hypot(char.position.x - prevX, char.position.z - prevZ);
      if (moved > 0.0008) {
        moving = true;
        speedNorm = Math.min(1.2, moved / (runMaxSpd * dt));
        char.faceTowards(moveX, moveZ);
        if (world.stepFootprints(char.position, char.heading, moved, char.footprintKind, 0.30)) {
          sfx.step();
        }
      }
    } else if (this.coastTimer > 0 && distToBall > 0.55) {
      // 松开按键后的自然惯性跟跑两小步
      this.coastTimer = Math.max(0, this.coastTimer - dt);
      const ratio = this.coastTimer / 0.24;
      const cx = toBallX / Math.max(0.01, distToBall);
      const cz = toBallZ / Math.max(0.01, distToBall);
      const prevX = char.position.x;
      const prevZ = char.position.z;
      char.position.x = THREE.MathUtils.clamp(prevX + cx * runMaxSpd * 0.55 * ratio * dt, -mapLimitX, mapLimitX);
      char.position.z = THREE.MathUtils.clamp(prevZ + cz * runMaxSpd * 0.55 * ratio * dt, -mapLimitZ, mapLimitZ);
      world.resolve(char.position, 0.32);
      const moved = Math.hypot(char.position.x - prevX, char.position.z - prevZ);
      if (moved > 0.0008) {
        moving = true;
        speedNorm = ratio * 0.75;
        char.faceTowards(cx, cz);
        world.stepFootprints(char.position, char.heading, moved, char.footprintKind, 0.30);
      }
    }

    return { handled: true, moving, speedNorm };
  }
}
