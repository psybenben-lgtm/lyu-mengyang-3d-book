// 绿茵点球舞台：射门撞网、场边吉祥物庆祝和 Brava 杯赛事相册。
import * as THREE from 'three';
import {
  blobShadowTexture, crayonShadowTexture, downArrowTexture,
  shootIconTexture, createSoccerBallGeometry
} from './textures.js';
import { makePenaltyPitchDecal } from './turfArt.js';
import { sfx } from './audio.js';
import { BravaCelebration, GOAL_TIME, PHOTO_TIME } from './scenes/bravaCelebration.js';
import { bravaAlbum } from './ui/bravaAlbum.js';
import { makeSignBoard } from './scenes/clayHelpers.js';
import { getStoryDialogueUI } from './ui/dialogueBox.js';

const PITCH_READY_TIME = 1.77;
const KICK_CONTACT_TIME = .78;
const REPLAY_FADE_END = 1.24;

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

export class PitchScene {
  constructor(scene, world, cx = 10.5, cz = -5.5, groundArt) {
    this.scene = scene;
    this.world = world;
    this.groundArt = groundArt;
    this.cx = cx;
    this.cz = cz;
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
    this.netImpact = { active: false, t: 0, hitLocal: new THREE.Vector3(0.55, 1.05, -0.45) };
    this.sfxFlags = {};

  }

  // 局部坐标 → 世界坐标
  toWorld(lx, ly, lz) {
    return this.root.localToWorld(new THREE.Vector3(lx, ly, lz));
  }

  get standSpot() { return this.toWorld(0, 0, 2.25); }
  get kickerWalking() {
    return this.shootTime < .62 || (this.shootTime > 1.74 && this.shootTime < 2.78);
  }
  get ballRestLocal() { return new THREE.Vector3(0, 0.20, 0.58); }
  get focusTarget() {
    return this.show?.root.visible ? this.toWorld(.08, 1.36, -.89) : this.toWorld(0, .45, -.25);
  }
  get clickables() { return this.show.root.visible ? this.show.clickables : []; }
  get isAlbumOpen() { return this.album.isOpen(); }

  openAlbum() {
    this.album.open();
  }

  openStoryDialogue() {
    sfx.pop?.(2);
    getStoryDialogueUI().showDialogue({
      speaker: '2026·04 · 西班牙 Brava 国际杯点球舞台',
      speakerColor: '#4B8258',
      html: '<b>中国足球小将 2014 级</b>在西班牙 Brava 国际杯决赛点球大战一锤定音夺冠！<br/>👉 点击球门前方的<b>⚽ 射门图标</b>可亲身主罚点球、触发球网震颤与场边吉祥物欢呼，结束后还能翻阅冠军相册！',
      hint: '点击任意空白处关闭 ▼',
    });
  }

  async init() {
    // 1. 与中央广场使用相同蜡笔笔触的禁区线，保留触发前的草地底垫。
    const fieldDecal = makePenaltyPitchDecal(this.groundArt);
    const fieldW = 7.4;
    const fieldMat = new THREE.MeshBasicMaterial({
      map: fieldDecal.tex, transparent: true, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const fieldMesh = new THREE.Mesh(new THREE.PlaneGeometry(fieldW, fieldW / fieldDecal.aspect), fieldMat);
    fieldMesh.rotation.x = -Math.PI / 2;
    fieldMesh.position.set(0, 0.003, -0.15);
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
    this.album = bravaAlbum(() => this.finishShot());
    this.buildBall();

    // Brava 点球舞台解说提示立牌（引导玩家点击足球射门或相册留念）
    this.storyBoard = makeSignBoard(['2026 Brava 点球决胜', '点足球主罚 · 点立牌看故事'], {
      w: 2.05, h: 0.78, postH: 0.56, bg: '#FFF8EA', border: '#4B8258', fg: '#2C5C3E', fs: 28, fs2: 20,
    });
    this.storyBoard.position.set(2.45, 0, 1.35);
    this.storyBoard.rotation.y = -0.52;
    this.storyHit = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 1.2), new THREE.MeshBasicMaterial({ visible: false }));
    this.storyHit.position.set(2.45, 0.9, 1.35);
    this.storyHit.userData.pitchStory = true;
    this.root.add(this.storyBoard, this.storyHit);
    this.show.clickables.push(this.storyHit);

    // 初始全部隐藏 3D 舞台元素
    this.applyBuildProgress(0, false);

    // 球门柱碰撞体（仅在生长后启用）
    const pL = this.toWorld(-1.62, 0, -1.85);
    const pR = this.toWorld(1.62, 0, -1.85);
    this.colPostL = { x: pL.x, z: pL.z, r: 0.25, enabled: false };
    this.colPostR = { x: pR.x, z: pR.z, r: 0.25, enabled: false };
    this.world.circles.push(this.colPostL, this.colPostR);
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
    this.ballShadow.position.set(0, 0.01, 0.58);
    this.root.add(this.ballShadow);

    this.ballMesh = new THREE.Mesh(
      createSoccerBallGeometry(0.20),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0, emissive: new THREE.Color(0xfffcf5), emissiveIntensity: 0.08 })
    );
    this.ballWrap.position.copy(this.ballRestLocal);
    this.ballWrap.add(this.ballMesh);

    // 极简手绘射门圆图标（浮在足球上方，不写任何文字）
    this.shootSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: shootIconTexture(), transparent: true, depthTest: false, toneMapped: false,
    }));
    this.shootSprite.scale.set(0.68, 0.68, 1);
    this.shootSprite.position.set(0, 0.88, 0.58);
    this.shootSprite.renderOrder = 48;
    this.root.add(this.shootSprite);

    // 射门点击热区
    this.shootHit = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 12, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.shootHit.position.set(0, 0.55, 0.58);
    this.root.add(this.shootHit);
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
    this.colPostL.enabled = true;
    this.colPostR.enabled = true;
  }

  triggerCollapse() {
    if (this.state !== 'ready' && this.state !== 'building') return;
    this.state = 'collapsing';
    this.colPostL.enabled = false;
    this.colPostR.enabled = false;
    this.shootSprite.visible = false;
    sfx.collapse();
  }

  // 创作者控制台专用：随时重播 0→1 生长节奏
  replayBuild(speed = 1.0) {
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
    this.colPostL.enabled = true;
    this.colPostR.enabled = true;
    this.applyBuildProgress(PITCH_READY_TIME, false);
  }

  triggerShoot(lyu) {
    if (this.state !== 'ready') return false;
    this.state = 'shooting';
    this.album.preload();
    this.kicker = lyu;
    this.shootTime = 0;
    this.sfxFlags = {};
    this.shootSprite.visible = false;
    // 把吕孟洋放到禁区弧外助跑起点
    const startW = this.toWorld(-0.25, 0, 2.35);
    lyu.setPosition(startW.x, startW.z);
    const goalW = this.toWorld(0.35, 0, -1.85);
    lyu.faceTowards(goalW.x - startW.x, goalW.z - startW.z);
    return true;
  }

  finishShot() {
    if (this.state !== 'shooting') return;
    this.kicker.forced = null;
    this.kicker = null;
    this.state = 'ready';
    this.shootTime = 0;
    this.show.moveAside();
    this.ballWrap.position.copy(this.ballRestLocal);
    this.ballShadow.position.set(0, 0.01, this.ballRestLocal.z);
    this.ballShadow.scale.set(1, 1, 1);
    this.shootSprite.visible = true;
    this.shootSprite.material.opacity = 1;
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
    this.ballShadow.visible = bP > 0;
    if (bP > 0) {
      once('ball', () => sfx.clack(2));
      const b = easeOutBounce(bP);
      const y = 0.20 + (1 - b) * 1.85;
      this.ballWrap.position.set(0, y, 0.58 + (1 - bP) * 0.45);
      this.ballMesh.rotation.x = -bP * 4.2;
      const hs = 1 - Math.min(0.55, (y - 0.2) * 0.35);
      this.ballShadow.scale.set(hs, hs, 1);
      this.ballShadow.position.set(0, 0.01, this.ballWrap.position.z);
    }

    const iconP = THREE.MathUtils.clamp((t - 1.52) / 0.25, 0, 1);
    this.shootSprite.visible = iconP > 0 && this.state !== 'shooting';
    this.shootSprite.material.opacity = iconP;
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
  update(dt, lyu) {
    this.time += dt;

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

    // 射门图标呼吸动效
    if (this.state === 'ready' && this.shootSprite.visible) {
      const pulse = 0.66 + Math.sin(this.time * 4.2) * 0.05;
      this.shootSprite.scale.set(pulse, pulse, 1);
      this.shootSprite.position.y = 0.88 + Math.sin(this.time * 3.5) * 0.05;
    }

    // 球网回弹
    this.updateNetPhysics(dt);
    // ==================== 场边摄影机追拍射门状态机 ====================
    if (this.state === 'shooting') {
      const previous = this.shootTime;
      this.shootTime = Math.min(PHOTO_TIME, previous + dt);
      const t = this.shootTime;
      if (previous < GOAL_TIME && t >= GOAL_TIME) this.show.start(t);
      else this.show.advance(dt);
      if (previous < PHOTO_TIME) {
        this.show.sound(previous, t);
      }
      const once = (k, fn) => { if (!this.sfxFlags[k]) { this.sfxFlags[k] = true; fn(); } };

      const runStart = this.toWorld(-0.25, 0, 2.35);
      const kickSpot = this.toWorld(-0.06, 0, 0.92);
      const ballStart = new THREE.Vector3(0, 0.20, 0.58);
      const ballEnd = new THREE.Vector3(0.68, 1.08, -2.32); // 右上死角入网！

      if (t < 0.62) {
        // 阶段 1：吕孟洋小步助跑，场边低机位推近跟拍
        const p = t / 0.62;
        const cur = new THREE.Vector3().lerpVectors(runStart, kickSpot, p);
        lyu.setPosition(cur.x, cur.z);
        const goalW = this.toWorld(0.55, 0, -1.85);
        lyu.faceTowards(goalW.x - cur.x, goalW.z - cur.z);
        lyu.forced = null;
        return {
          target: new THREE.Vector3(cur.x, 0.58, cur.z - 0.35),
          pitchDeg: 21,
          yawDeg: -56,
          zoom: 1.64,
          damp: 7.0,
        };
      } else if (t < GOAL_TIME) {
        // 阶段 2：跃起腾空抽射 + 足球弧线飞向死角 + 摄影机摇镜追球！
        once('kickAnim', () => {
          lyu.forced = { type: 'kick', t: 0 };
        });
        if (t > KICK_CONTACT_TIME) {
          once('kickHit', () => { sfx.kick(); sfx.whoosh(); });
          if (this.show.root.visible) {
            this.show.fadeMascots(1 - THREE.MathUtils.smoothstep(t, KICK_CONTACT_TIME, REPLAY_FADE_END));
          }
          const bp = THREE.MathUtils.clamp((t - KICK_CONTACT_TIME) / (GOAL_TIME - KICK_CONTACT_TIME), 0, 1);
          const bx = THREE.MathUtils.lerp(ballStart.x, ballEnd.x, bp) - Math.sin(bp * Math.PI) * 0.28;
          const by = THREE.MathUtils.lerp(ballStart.y, ballEnd.y, bp) + Math.sin(bp * Math.PI) * 0.52;
          const bz = THREE.MathUtils.lerp(ballStart.z, ballEnd.z, bp);
          this.ballWrap.position.set(bx, by, bz);
          this.ballMesh.rotation.x -= dt * 18;
          this.ballMesh.rotation.z += dt * 12;
          this.ballShadow.position.set(bx, 0.01, bz);
          const hs = Math.max(0.3, 1 - by * 0.35);
          this.ballShadow.scale.set(hs, hs, 1);
        }
        const ballW = this.toWorld(this.ballWrap.position.x * 0.6, 0.75, this.ballWrap.position.z * 0.55 - 0.4);
        return {
          target: ballW,
          pitchDeg: 20,
          yawDeg: -48,
          zoom: 1.62,
          damp: 8.5,
        };
      } else {
        // 撞网后由场边礼花机、吉祥物和摄影机接棒。
        once('goalHit', () => {
          sfx.net();
          sfx.championshipLanding();
          this.netImpact = { active: true, t: 0, hitLocal: ballEnd.clone().sub(this.goalBasePos) };
          lyu.forced = null;
          lyu.faceTowards(-0.72, 0.68);
        });
        // 足球在球网内高光停留 0.25s 再顺网滑落，保证撞网瞬间极具视觉张力
        const dropP = THREE.MathUtils.clamp((t - 1.52) / 0.62, 0, 1);
        const by = dropP <= 0 ? ballEnd.y : 0.20 + (1 - easeOutBounce(dropP)) * (ballEnd.y - 0.20);
        const bz = THREE.MathUtils.lerp(ballEnd.z, -2.12, dropP);
        this.ballWrap.position.set(ballEnd.x * (1 - dropP * 0.22), by, bz);
        this.ballShadow.position.set(this.ballWrap.position.x, 0.01, bz);
        this.ballShadow.scale.set(0.85, 0.85, 1);

        // Let the shooter walk clear of the camera's view of the two mascots.
        const retreat = THREE.MathUtils.smoothstep(t, 1.74, 2.78);
        const spectator = this.toWorld(-1.58, 0, .85);
        const watcher = kickSpot.clone().lerp(spectator, retreat);
        lyu.setPosition(watcher.x, watcher.z);
        const duo = this.toWorld(0, .75, -.66);
        if (retreat > 0 && retreat < 1) {
          lyu.faceTowards(spectator.x-kickSpot.x, spectator.z-kickSpot.z);
        } else {
          lyu.faceTowards(duo.x-watcher.x, duo.z-watcher.z);
        }
        if (retreat === 1) once('watch', () => { lyu.forced = { type: 'cheer', t: 0 }; });
        if (t >= PHOTO_TIME) once('photo', () => this.openAlbum());
        const portrait = window.innerWidth < window.innerHeight;
        const pose = THREE.MathUtils.smoothstep(t, 4.88, 6.23);
        return {
          target: this.toWorld(.12, 1.38 + pose * .06, -.74),
          pitchDeg: 31 - pose * 7,
          yawDeg: -17 + pose * 5,
          zoom: portrait ? .90 + pose * .10 : 1.55 + pose * .14,
          damp: 5.2,
        };
      }
    }

    this.show.advance(dt);
    return null;
  }
}
