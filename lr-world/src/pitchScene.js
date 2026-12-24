// 西班牙 Brava 杯 · 乔治主罚，庆祝结束后留场合影。
import * as THREE from 'three';
import {
  blobShadowTexture, crayonShadowTexture, downArrowTexture,
  canvasTexture
} from './textures.js';
import { makePenaltyPitchDecal } from './turfArt.js';
import { sfx } from './audio.js';
import { BravaCelebration, GOAL_TIME, KICK_CONTACT_TIME, PHOTO_TIME } from './scenes/bravaCelebration.js';
import { bravaStory } from './scenes/bravaStory.js';
import { ExhibitStory } from './ui/exhibitStory.js';
import { bravaAlbum } from './ui/bravaAlbum.js';

const PITCH_READY_TIME = 1.77;
const BALL_START = new THREE.Vector3(0, .20, .58);
const BALL_END = new THREE.Vector3(.68, 1.08, -2.32);
const REPLAY_START = -.46, REPLAY_RETURN = -.20;
const { smoothstep, clamp, lerp } = THREE.MathUtils;

function easeOutBack(x) {
  const c1 = 1.9, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}
function easeOutBounce(x) {
  const n1 = 7.5625, d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}

// 哑光软胶材质工厂（无塑料高光、无粗黑描边）
function matte(hex, rough = 0.84, emissive = 0x000000, emissiveIntensity = 0) {
  return new THREE.MeshStandardMaterial({
    color: hex, roughness: rough, metalness: 0.0,
    emissive, emissiveIntensity,
  });
}

// 手绘感五边形足球纹理
function makeSoccerTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FAF8F2';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#363940';
  const pts = [[64, 72], [192, 72], [320, 72], [448, 72], [128, 184], [256, 184], [384, 184], [0, 184], [512, 184], [256, 18], [128, 242]];
  pts.forEach(([x, y]) => {
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k * 72 - 90) * Math.PI / 180;
      const px = x + 28 * Math.cos(a), py = y + 28 * Math.sin(a);
      k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  });
  return canvasTexture(c);
}

export class PitchScene {
  constructor(scene, world, cx = 10.5, cz = -5.5, groundArt) {
    this.scene = scene;
    this.world = world;
    this.groundArt = groundArt;
    this.cx = cx;
    this.cz = cz;
    this.scale = 1;
    this.focusRadius = 5.2;
    this.rotY = 0.12; // 轻微手账自然歪角

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    scene.add(this.root);

    this.state = 'dormant'; // dormant | building | ready | shooting
    this.buildTime = 0;
    this.buildSpeed = 1.0;
    this.shootTime = 0;
    this.time = 0;
    this.completed = this.near = false;
    this.story = new ExhibitStory(bravaStory);
    this.hitCenter = new THREE.Vector3();
    this.netImpact = { active: false, t: 0, hitLocal: new THREE.Vector3(0.55, 1.05, -0.45) };
    this.sfxFlags = {};

  }

  // 局部坐标 → 世界坐标
  toWorld(lx, ly, lz) {
    return this.root.localToWorld(new THREE.Vector3(lx, ly, lz));
  }

  get standSpot() { return this.toWorld(-1.36, 0, 3.36); }
  get focusTarget() { return this.toWorld(0, this.completed ? 1.37 : 1.06, -.36); }
  get isAlbumOpen() { return this.album.isOpen(); }
  get available() {
    return this.near && this.state === 'ready' && !this.story.busy && !this.isAlbumOpen;
  }
  get clickables() {
    if (!this.available) return [];
    return this.completed ? this.afterGoalHits : this.beforeGoalHits;
  }

  interact(action) {
    if (!this.available) return false;
    if (action === 'george') return this.triggerShoot();
    if (action === 'mail') this.story.open();
    else if (action === 'camera' && this.completed) {
      sfx.pressShutter(0);
      this.album.open();
    } else return false;
    return true;
  }

  drawExhibit(camera, visible) {
    const show = visible && this.available;
    if (show) {
      this.show.strikerHit.getWorldPosition(this.hitCenter);
      if (this.completed) this.hitCenter.y -= .47 * this.scale;
    }
    this.story.draw(camera, show, this.hitCenter, (this.completed ? 1.13 : .69) * this.scale, this.completed);
  }

  async init() {
    // 1. 与中央广场使用相同蜡笔笔触的禁区线，保留触发前的草地底垫。
    const fieldW = 7.4, fieldZ = -.15;
    const fieldDecal = makePenaltyPitchDecal(this.groundArt, (BALL_START.z - fieldZ) / fieldW);
    const fieldMat = new THREE.MeshBasicMaterial({
      map: fieldDecal.tex, transparent: true, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const fieldMesh = new THREE.Mesh(new THREE.PlaneGeometry(fieldW, fieldW / fieldDecal.aspect), fieldMat);
    fieldMesh.rotation.x = -Math.PI / 2;
    fieldMesh.position.set(0, 0.003, fieldZ);
    fieldMesh.renderOrder = 3;
    this.root.add(fieldMesh);

    // 2. 未触发前轻轻上下浮动的手绘小箭头 ⇩（严格对齐 ref_06 / ref_07）
    this.portalArrow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: downArrowTexture(), transparent: true, depthTest: false, toneMapped: false,
    }));
    this.portalArrow.scale.set(0.56, 0.62, 1);
    this.portalArrow.position.set(0, 1.35, -0.35);
    this.portalArrow.renderOrder = 45;
    this.root.add(this.portalArrow);

    // 箭头点击热区
    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 1.6, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.set(0, 0.8, 0.1);
    this.root.add(this.portalHit);

    // 3. 生长出来的蜡笔深灰阴影垫（对齐 ref_07 巴士底下的蜡笔阴影）
    this.crayonShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 2.2),
      new THREE.MeshBasicMaterial({
        map: crayonShadowTexture(12), transparent: true, depthWrite: false, opacity: 0, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      })
    );
    this.crayonShadow.rotation.x = -Math.PI / 2;
    this.crayonShadow.position.set(-0.1, 0.005, -2.05);
    this.crayonShadow.renderOrder = 4;
    this.root.add(this.crayonShadow);

    // 4. 构建 3D 圆润哑光球门 + 三维弹性球网
    this.buildGoal();

    this.show = new BravaCelebration(this.root);
    await this.show.init();
    this.album = bravaAlbum(bravaStory.pages);
    this.stand = new THREE.Group();
    this.stand.position.set(-3.28, 0, .34);
    this.root.add(this.stand);
    this.reader = this.story.mountAlbum(this.stand);
    this.beforeGoalHits = [this.show.strikerHit, this.reader.hit];
    this.afterGoalHits = [...this.beforeGoalHits, this.show.albumHit];
    this.buildBall();

    // 初始全部隐藏 3D 舞台元素
    this.applyBuildProgress(0, false);

    // 球门柱碰撞体（仅在生长后启用）
    const pL = this.toWorld(-1.62, 0, -1.85);
    const pR = this.toWorld(1.62, 0, -1.85);
    this.colPostL = { x: pL.x, z: pL.z, r: 0.25, enabled: false };
    this.colPostR = { x: pR.x, z: pR.z, r: 0.25, enabled: false };
    const obstacle = (point, radius) => {
      const local = point.clone();
      const { x, z } = this.root.localToWorld(local.clone());
      return { x, z, r: radius * this.scale, baseR: radius, local, enabled: false };
    };
    this.colBook = obstacle(this.stand.position, this.reader.radius);
    this.colCamera = obstacle(this.show.camera.base.position, .33);
    this.colStriker = obstacle(this.show.rabbit.root.position, .42);
    this.colPair = obstacle(new THREE.Vector3(0, 0, -.7), .47);
    this.world.circles.push(this.colPostL, this.colPostR, this.colBook,
      this.colCamera, this.colStriker, this.colPair);
  }

  syncColliders(enabled) {
    if (!this.colPostL) return;
    this.root.updateMatrixWorld(true);
    const pL = this.toWorld(-1.62, 0, -1.85);
    const pR = this.toWorld(1.62, 0, -1.85);
    this.colPostL.x = pL.x;
    this.colPostL.z = pL.z;
    this.colPostL.r = 0.25 * this.scale;
    this.colPostR.x = pR.x;
    this.colPostR.z = pR.z;
    this.colPostR.r = 0.25 * this.scale;
    for (const col of [this.colBook, this.colCamera, this.colStriker, this.colPair]) {
      if (!col?.local) continue;
      const w = this.root.localToWorld(col.local.clone());
      col.x = w.x;
      col.z = w.z;
      col.r = (col.baseR ?? col.r) * this.scale;
    }
    if (typeof enabled === 'boolean') {
      for (const col of [this.colPostL, this.colPostR, this.colBook, this.colCamera, this.colStriker, this.colPair]) {
        col.enabled = enabled;
      }
    }
  }

  buildGoal() {
    this.goalGroup = new THREE.Group();
    this.goalBasePos = new THREE.Vector3(0, 0, -1.85);
    this.goalGroup.position.copy(this.goalBasePos);
    this.root.add(this.goalGroup);

    const postMat = matte(0xFBF8F1, 0.80);
    const supportMat = matte(0xDCE4EC, 0.84);
    const W = 3.24, H = 1.68, D = 1.05, R = 0.075;

    const addCyl = (r, len, mat, pos, rot = [0, 0, 0]) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 18), mat);
      m.position.set(...pos); m.rotation.set(...rot);
      this.goalGroup.add(m);
      return m;
    };
    const addJoint = (r, mat, pos) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), mat);
      m.position.set(...pos);
      this.goalGroup.add(m);
    };

    // 左右立柱 + 顶横梁 + 圆润球形转角
    addCyl(R, H, postMat, [-W / 2, H / 2, 0]);
    addCyl(R, H, postMat, [W / 2, H / 2, 0]);
    addCyl(R, W, postMat, [0, H, 0], [0, 0, Math.PI / 2]);
    addJoint(R * 1.04, postMat, [-W / 2, H, 0]);
    addJoint(R * 1.04, postMat, [W / 2, H, 0]);
    // 软萌底座胶套
    const padMat = matte(0xd64938, 0.82);
    addCyl(R * 1.025, 0.52, padMat, [0, H, 0], [0, 0, Math.PI / 2]);
    addCyl(R * 1.45, 0.10, padMat, [-W / 2, 0.05, 0]);
    addCyl(R * 1.45, 0.10, padMat, [W / 2, 0.05, 0]);

    // 后底框与两侧圆弧背杆
    const r2 = 0.045;
    addCyl(r2, W, supportMat, [0, r2, -D], [0, 0, Math.PI / 2]);
    addCyl(r2, D, supportMat, [-W / 2, r2, -D / 2], [Math.PI / 2, 0, 0]);
    addCyl(r2, D, supportMat, [W / 2, r2, -D / 2], [Math.PI / 2, 0, 0]);
    const diagLen = Math.hypot(H, D * 0.78);
    const diagAng = Math.atan2(D * 0.78, H);
    addCyl(r2, diagLen, supportMat, [-W / 2, H / 2, -D * 0.61], [diagAng, 0, 0]);
    addCyl(r2, diagLen, supportMat, [W / 2, H / 2, -D * 0.61], [diagAng, 0, 0]);
    addCyl(r2, D * 0.22, supportMat, [-W / 2, H, -D * 0.11], [Math.PI / 2, 0, 0]);
    addCyl(r2, D * 0.22, supportMat, [W / 2, H, -D * 0.11], [Math.PI / 2, 0, 0]);
    addCyl(r2, W, supportMat, [0, H, -D * 0.22], [0, 0, Math.PI / 2]);

    // 三维柔性网格球网（LineSegments，记录初始顶点以便撞网物理鼓包回弹！）
    const verts = [];
    const nx = 16, ny = 9, nz = 6;
    const zAtY = (v) => -D * (1 - 0.78 * v); // v=0 在底 -D，v=1 在顶 -0.22D

    // 后网横线与竖线
    for (let j = 0; j <= ny; j++) {
      const v = j / ny, y = v * H, z = zAtY(v);
      for (let i = 0; i < nx; i++) {
        const x0 = -W / 2 + (i / nx) * W, x1 = -W / 2 + ((i + 1) / nx) * W;
        verts.push(x0, y, z, x1, y, z);
      }
    }
    for (let i = 0; i <= nx; i++) {
      const x = -W / 2 + (i / nx) * W;
      for (let j = 0; j < ny; j++) {
        const v0 = j / ny, v1 = (j + 1) / ny;
        verts.push(x, v0 * H, zAtY(v0), x, v1 * H, zAtY(v1));
      }
    }
    // 顶网小窄带（0 → -0.22D）
    for (let i = 0; i <= nx; i++) {
      const x = -W / 2 + (i / nx) * W;
      verts.push(x, H, 0, x, H, -D * 0.22);
    }
    // 左右侧网
    for (const sx of [-W / 2, W / 2]) {
      for (let j = 1; j < ny; j++) {
        const v = j / ny, y = v * H, zEnd = zAtY(v);
        for (let k = 0; k < nz; k++) {
          verts.push(sx, y, (k / nz) * zEnd, sx, y, ((k + 1) / nz) * zEnd);
        }
      }
      for (let k = 1; k < nz; k++) {
        const u = k / nz;
        for (let j = 0; j < ny; j++) {
          const v0 = j / ny, v1 = (j + 1) / ny;
          verts.push(sx, v0 * H, u * zAtY(v0), sx, v1 * H, u * zAtY(v1));
        }
      }
    }

    const netGeo = new THREE.BufferGeometry();
    this.netBaseVerts = new Float32Array(verts);
    this.netWorkVerts = new Float32Array(verts);
    netGeo.setAttribute('position', new THREE.BufferAttribute(this.netWorkVerts, 3));
    const netMat = new THREE.LineBasicMaterial({ color: 0x7facbd, transparent: true, opacity: 0.78 });
    this.netLines = new THREE.LineSegments(netGeo, netMat);
    this.goalGroup.add(this.netLines);
  }

  buildBall() {
    this.ballWrap = new THREE.Group();
    this.root.add(this.ballWrap);

    this.ballShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.42),
      new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.5, toneMapped: false })
    );
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.set(0, 0.01, BALL_START.z);
    this.root.add(this.ballShadow);

    this.ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.20, 24, 20),
      new THREE.MeshStandardMaterial({ map: makeSoccerTexture(), roughness: 0.72, metalness: 0 })
    );
    this.ballWrap.position.copy(BALL_START);
    this.ballWrap.add(this.ballMesh);
  }

  setDisplayBuilt(built) {
    this.colPostL.enabled = this.colPostR.enabled = this.colBook.enabled = built;
    this.colStriker.enabled = built && !this.completed;
    this.colCamera.enabled = this.colPair.enabled = built && this.completed;
  }

  resetDisplay() {
    this.completed = false;
    this.story.reset();
    this.album.close();
    this.show.reset();
    this.setDisplayBuilt(true);
  }

  // 启动 0→1 生长动画
  triggerBuild() {
    if (this.state === 'building' || this.state === 'ready' || this.state === 'shooting') return;
    const wasCollapsing = this.state === 'collapsing';
    this.state = 'building';
    if (!wasCollapsing) {
      this.buildTime = 0;
      this.sfxFlags = {};
    }
    this.resetDisplay();
  }

  triggerCollapse() {
    if (this.state !== 'ready' && this.state !== 'building') return;
    this.state = 'collapsing';
    this.resetDisplay();
    this.setDisplayBuilt(false);
    sfx.collapse();
  }

  // 创作者控制台专用：随时重播 0→1 生长节奏
  replayBuild(speed = 1.0) {
    this.resetDisplay();
    this.buildSpeed = speed;
    this.state = 'building';
    this.buildTime = 0;
    this.sfxFlags = {};
    this.applyBuildProgress(0, false);
  }

  // 直接跳到已生长完成态（供 QA 测试钩子使用）
  forceBuilt() {
    this.state = 'ready';
    this.buildTime = PITCH_READY_TIME;
    this.portalArrow.visible = false;
    this.resetDisplay();
    this.applyBuildProgress(PITCH_READY_TIME, false);
  }

  triggerShoot() {
    if (this.state !== 'ready' || this.isAlbumOpen || !this.story.beginPerformance()) return false;
    this.state = 'shooting';
    this.album.preload();
    this.shootTime = this.completed ? REPLAY_START : 0;
    this.completed = false;
    this.show.glowCamera(this.time, false);
    return true;
  }

  applyBuildProgress(t, playSfx = true) {
    const once = (key, fn) => {
      if (playSfx && !this.sfxFlags[key]) { this.sfxFlags[key] = true; fn(); }
    };

    // 0.00 ~ 0.55s: 蜡笔涂抹灰影淡入
    const shP = THREE.MathUtils.clamp(t / 0.55, 0, 1);
    this.crayonShadow.visible = shP > 0;
    this.crayonShadow.material.opacity = shP * 0.68;

    // 0.35 ~ 1.15s: 3D 球门从纸面弹性升起
    const gP = THREE.MathUtils.clamp((t - 0.35) / 0.80, 0, 1);
    this.goalGroup.visible = gP > 0;
    if (gP > 0) {
      once('goal', () => sfx.rise());
      if (gP > 0.72) once('goalLand', () => sfx.clack(0));
      const e = easeOutBack(gP);
      this.goalGroup.position.set(this.goalBasePos.x, (e - 1) * 1.45, this.goalBasePos.z);
      const sy = Math.max(0.05, e);
      const sxz = 1 - (sy - 1) * 0.25;
      this.goalGroup.scale.set(sxz, sy, sxz);
    }

    // 1.03 ~ 1.55s: 3D 足球弹跳滚落到点球点
    const bP = THREE.MathUtils.clamp((t - 1.03) / 0.52, 0, 1);
    this.ballWrap.visible = bP > 0;
    this.ballWrap.scale.setScalar(1);
    this.ballShadow.visible = bP > 0;
    if (bP > 0) {
      once('ball', () => sfx.clack(2));
      const b = easeOutBounce(bP);
      const y = 0.20 + (1 - b) * 1.85;
      this.ballWrap.position.set(0, y, BALL_START.z + (1 - bP) * 0.45);
      this.ballMesh.rotation.set(-bP * 4.2, 0, 0);
      const hs = 1 - Math.min(0.55, (y - 0.2) * 0.35);
      this.ballShadow.scale.set(hs, hs, 1);
      this.ballShadow.position.set(0, 0.01, this.ballWrap.position.z);
    }

    this.show.buildSidelines(t);
    const standP = clamp((t - .63) / .59, 0, 1);
    this.stand.visible = standP > 0;
    this.stand.scale.setScalar(.89 * easeOutBack(standP));
    this.show.poseStriker(this.time, 0, easeOutBack(clamp((t - 1.13) / .60, 0, 1)));
  }

  // 更新三维球网物理回弹鼓包
  updateNetPhysics(dt) {
    if (!this.netImpact.active) return;
    this.netImpact.t += dt;
    const t = this.netImpact.t;
    const env = Math.exp(-t * 3.8) * Math.sin(t * 22);
    const hit = this.netImpact.hitLocal;
    const src = this.netBaseVerts;
    const dst = this.netWorkVerts;
    for (let i = 0; i < src.length; i += 3) {
      const x = src[i], y = src[i + 1], z = src[i + 2];
      // 门框前沿 y=H, z=0 处钉死不动，越往网肚深处弹性越大
      const pin = Math.min(1, Math.abs(z) / 0.22);
      const d = Math.hypot(x - hit.x, y - hit.y, z - hit.z);
      const inf = Math.exp(-d * d * 1.65) * pin;
      dst[i] = x + (x - hit.x) * 0.12 * inf * env;
      dst[i + 1] = y + 0.08 * inf * env;
      dst[i + 2] = z - 0.52 * inf * env; // 往 -Z（球门后方）鼓包并回弹
    }
    this.netLines.geometry.attributes.position.needsUpdate = true;
    // 门框极轻微震颤
    this.goalGroup.rotation.x = -env * 0.035;
    if (t > 1.5) {
      this.netImpact.active = false;
      dst.set(src);
      this.netLines.geometry.attributes.position.needsUpdate = true;
      this.goalGroup.rotation.x = 0;
    }
  }

  // 每帧更新，若处于 shooting 状态则返回场边摄影机追拍参数 { target, pitchDeg, yawDeg, zoom }
  update(dt, player) {
    this.time += dt;
    this.near = !!player && Math.hypot(player.position.x - this.cx, player.position.z - this.cz) < this.focusRadius;
    this.story.update(dt, this.state === 'shooting' || (this.near && !this.isAlbumOpen));

    // 未触发前：浮动 ⇩ 箭头
    if (this.state === 'dormant') {
      this.portalArrow.visible = true;
      this.portalArrow.position.y = 1.32 + Math.sin(this.time * 3.4) * 0.12;
      return null;
    }

    // 生长动画中：箭头快速弹缩退场
    if (this.portalArrow.visible) {
      const s = Math.max(0, this.portalArrow.scale.x - dt * 2.5);
      this.portalArrow.scale.set(s, s * 1.1, 1);
      if (s <= 0.01) this.portalArrow.visible = false;
    }

    if (this.state === 'building') {
      this.buildTime += dt * (this.buildSpeed || 1.0);
      this.applyBuildProgress(this.buildTime, true);
      if (this.buildTime >= PITCH_READY_TIME) {
        this.state = 'ready';
        this.applyBuildProgress(PITCH_READY_TIME, false);
      }
    } else if (this.state === 'collapsing') {
      this.buildTime -= dt * (this.buildSpeed || 1.0) * 1.85;
      if (this.buildTime <= 0) {
        this.buildTime = 0;
        this.state = 'dormant';
        this.applyBuildProgress(0, false);
        this.portalArrow.visible = true;
        this.portalArrow.scale.set(0.68, 0.74, 1);
        return null;
      }
      this.applyBuildProgress(this.buildTime, false);
    }

    this.updateNetPhysics(dt);
    if (this.state === 'shooting') return this.updateShot(dt);
    if (this.state === 'ready') {
      if (this.completed) {
        this.show.advance(dt);
        this.show.glowCamera(this.time, this.available);
      } else {
        this.show.poseStriker(this.time);
      }
    }
    return null;
  }

  updateShot(dt) {
    const previous = this.shootTime;
    const t = this.shootTime = Math.min(PHOTO_TIME, previous + dt);
    // Replaying returns the same rabbit to the ball. The player stays where they stood.
    if (t < REPLAY_RETURN) {
      this.show.advance(dt);
      this.show.fadeMascots(1 - smoothstep(t, REPLAY_START, REPLAY_RETURN));
    } else if (t < GOAL_TIME) {
      if (previous < REPLAY_RETURN) {
        this.show.lion.root.visible = false;
        this.show.fadeMascots(1);
      }
      const appear = smoothstep(t, REPLAY_RETURN, 0);
      this.show.poseStriker(this.time, Math.max(0, t), appear);
      if (previous < KICK_CONTACT_TIME && t >= KICK_CONTACT_TIME) {
        sfx.kick();
        sfx.whoosh();
      }
      const p = clamp((t - KICK_CONTACT_TIME) / (GOAL_TIME - KICK_CONTACT_TIME), 0, 1);
      const arc = Math.sin(Math.PI * p);
      const ball = this.ballWrap.position.lerpVectors(BALL_START, BALL_END, p);
      ball.x -= .28 * arc;
      ball.y += .52 * arc;
      this.ballWrap.scale.setScalar(appear);
      this.ballMesh.rotation.set(-4.2 - 9.72 * p, 0, 6.48 * p);
      this.updateBallShadow(appear);
    } else {
      if (previous < GOAL_TIME) {
        this.show.poseStriker(this.time, GOAL_TIME);
        this.show.start(t);
        sfx.net();
        sfx.championshipLanding();
        this.netImpact = { active: true, t: 0, hitLocal: BALL_END.clone().sub(this.goalBasePos) };
      } else this.show.advance(t - previous);
      this.show.sound(previous, t);
      const drop = clamp((t - 1.52) / .62, 0, 1);
      this.ballWrap.position.set(
        BALL_END.x * (1 - drop * .22),
        lerp(BALL_END.y, .20, easeOutBounce(drop)),
        lerp(BALL_END.z, -2.12, drop)
      );
      this.updateBallShadow(1);
      if (t >= PHOTO_TIME) {
        this.completed = true;
        this.state = 'ready';
        this.setDisplayBuilt(true);
        this.story.completePerformance();
        this.story.update(0, true);
        this.onComplete?.(this.toWorld(0, 1.2, -0.3));
      }
    }
    const goal = smoothstep(t, .84, 1.85);
    const side = this.show.reduced.matches ? 0 : smoothstep(t, 0, .48) * (1 - goal);
    const pose = smoothstep(t, 4.55, 6.05);
    return {
      target: this.toWorld(.08, 1.06 + .26 * goal + .21 * pose, -.34 - .31 * goal),
      pitchDeg: 37 - 4 * goal - 5 * pose,
      yawDeg: -17 - 27 * side + goal + 4 * pose,
      zoom: window.innerWidth < window.innerHeight ? .91 : 1.13 + .13 * pose,
      damp: 5.6,
    };
  }

  updateBallShadow(appear) {
    const { x, y, z } = this.ballWrap.position;
    this.ballShadow.position.set(x, .01, z);
    const size = appear * Math.max(.30, 1 - (y - .20) * .36);
    this.ballShadow.scale.set(size, size, 1);
  }
}
