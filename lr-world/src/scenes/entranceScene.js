// ============================================================================
// 入园站 · 欢迎拱门与门票小径（entranceScene.js）
// 玩家从封面醒来后的第一印象：小将红充气拱门、足球灯罩小路灯与五大片区预告小牌
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignTex, makeSignBoard,
  makeCrayonPadSprite, makePortalArrow, CartridgeAnimator,
} from './clayHelpers.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

export class EntranceScene {
  constructor(scene, world, cx = -10.5, cz = 25.5, { rotDeg = 22, scale = 1.0, buildSpeed = 1.0 } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.state = 'dormant';
    this.time = 0;
    this.buildTime = 0;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.anim = new CartridgeAnimator(this);
    this.clickables = [];
    this.portalArrow = null;
    this.portalHit = null;
    this.colliders = [
      { x: cx, z: cz, r: 0.55, lx: -2.2, lz: 0 },
      { x: cx, z: cz, r: 0.55, lx: 2.2, lz: 0 },
    ];
    this.colliders.forEach((c) => world?.circles?.push(c));
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, 3.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.3 * this.scale, this.cz);
  }

  syncColliders(enabled) {
    this.colliders.forEach((c) => {
      const wp = new THREE.Vector3(c.lx * this.scale, 0, c.lz * this.scale)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
      c.x = this.cx + wp.x;
      c.z = this.cz + wp.z;
      c.r = 0.55 * this.scale;
      c.enabled = enabled;
    });
  }

  async init() {
    this.root.add(makeCrayonPadSprite(4.4, '#E0675A', 121, '入园站 · 欢迎拱门'));
    this.portalArrow = makePortalArrow(1.25);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.4, 2.2, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.0;
    this.root.add(this.portalHit);

    // 1. 小将红圆润充气欢迎拱门（与意大利蓝拱门呼应）
    const archGrp = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.15, 0, 0),
      new THREE.Vector3(-2.15, 1.9, 0),
      new THREE.Vector3(-1.55, 2.85, 0),
      new THREE.Vector3(0, 3.15, 0),
      new THREE.Vector3(1.55, 2.85, 0),
      new THREE.Vector3(2.15, 1.9, 0),
      new THREE.Vector3(2.15, 0, 0),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.42, 14), clayMat(0xE0675A, 0.82));
    archGrp.add(tube);

    [-2.15, 2.15].forEach((px) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.54, 0.28, 18), clayMat(0xC64D40, 0.85));
      base.position.set(px, 0.14, 0);
      archGrp.add(base);
    });

    const bannerBox = new THREE.Mesh(roundedBoxGeo(2.55, 0.62, 0.28, 0.08), clayMat(0xFAF3E6, 0.84));
    bannerBox.position.set(0, 2.95, 0.36);
    archGrp.add(bannerBox);

    const bTex = makeSignTex(['欢迎来到足球小星球', '带球踢一脚 · 世界就长出来'], {
      w: 512, h: 140, bg: '#FAF3E6', fg: '#C94D40', fg2: '#6A5B4E', border: '#E0675A', fs: 42, fs2: 22, radius: 18,
    });
    const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 0.54), new THREE.MeshBasicMaterial({ map: bTex, toneMapped: false }));
    frontSign.position.set(0, 2.95, 0.51);
    const backSign = frontSign.clone();
    backSign.position.z = 0.21;
    backSign.rotation.y = Math.PI;
    archGrp.add(frontSign, backSign);

    this.house.add(this.anim.reg(archGrp, 0.02, 0.48, 'pop'));

    // 2. 路边四盏对称星光足球路灯 + 迎宾仪仗刀旗与花坛（远离高架桥与拱门柱脚，干净对称）
    const lampSpots = [[-2.8, -3.4], [2.8, -3.4], [-3.2, -0.6], [3.2, -0.6]];
    lampSpots.forEach(([lx, lz], i) => {
      const lGrp = new THREE.Group();
      lGrp.position.set(lx, 0, lz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.65, 10), clayMat(0x4A433D, 0.85));
      pole.position.y = 0.82;
      const shade = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0xFFF2C8, emissive: 0xF5D27A, emissiveIntensity: 0.45, roughness: 0.55 })
      );
      shade.position.y = 1.72;
      const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.22, 12), clayMat(0xFAF3E6, 0.86));
      planter.position.y = 0.11;
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), clayMat(i % 2 ? 0x85A572 : 0xE8B8C2, 0.84));
      bush.scale.set(1.1, 0.65, 1.1);
      bush.position.y = 0.28;
      lGrp.add(pole, shade, planter, bush);
      this.house.add(this.anim.reg(lGrp, 0.10 + i * 0.05, 0.36, 'rise'));
    });

    // 两侧远处退让位迎宾刀旗 + 气球簇（完全避开正面视角与右侧展板，导览时从地面伸长展开）
    const flagCols = [0xE0675A, 0xF2C866];
    [[-4.4, -0.8], [4.6, -1.2]].forEach(([fx, fz], i) => {
      const fg = new THREE.Group();
      fg.position.set(fx, 0, fz);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 12), clayMat(0xFAF3E6, 0.86));
      base.position.y = 0.07;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 2.25, 8), clayMat(0x7A7068, 0.82));
      pole.position.y = 1.12;
      const cloth = new THREE.Mesh(roundedBoxGeo(0.46, 1.18, 0.03, 0.02), clayMat(flagCols[i % flagCols.length], 0.84));
      cloth.position.set(fx < 0 ? 0.26 : -0.26, 1.56, 0);
      fg.add(base, pole, cloth);
      [[-0.10, 2.42, 0.08, 0xF2B6C6], [0.12, 2.55, -0.06, 0xF2C866]].forEach(([bx, by, bz, bc]) => {
        const bal = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), clayMat(bc, 0.72));
        bal.scale.set(0.95, 1.15, 0.95);
        bal.position.set(bx, by, bz);
        fg.add(bal);
      });
      this.house.add(this.anim.reg(fg, 0.42 + i * 0.14, 0.42, 'rise'));
    });

    // 3. 游园导览预告牌（点击弹出游玩指南）
    const infoBoard = makeSignBoard(['入园导览 · 游玩秘诀', '点右上俯瞰全景 · 踢球进扭蛋塔'], {
      w: 2.0, h: 0.85, postH: 0.62, frame: '#E0675A', border: '#E0675A', fs: 32, fs2: 22,
    });
    infoBoard.position.set(3.2, 0, 0.8);
    infoBoard.rotation.y = -0.45;
    this.house.add(this.anim.reg(infoBoard, 0.36, 0.42, 'pop'));

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.8, 1.2),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.set(3.2, 0.9, 0.8);
    hit.userData.entranceAction = 'guide';
    this.house.add(hit);
    this.clickables.push(hit);
  }

  triggerBuild() {
    this.anim.triggerBuild(() => sfx.rise?.());
  }

  triggerCollapse() {}

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.state = 'dormant';
    this.triggerBuild();
  }

  forceBuilt() {
    this.anim.forceBuilt();
  }

  handleClick(obj) {
    if (this.state === 'dormant') {
      this.triggerBuild();
      return true;
    }
    if (obj?.userData?.entranceAction === 'guide') {
      sfx.pop?.(2);
      getStoryDialogueUI().showDialogue({
        speaker: '入园导览员 · 小将驿站',
        speakerColor: '#D95448',
        html: '欢迎来到<b>中国足球小将九周年小星球</b>！<br/>沿踏石走进<b>星光广场</b>可对扭蛋塔射门抽卡；乘坐北环<b>远征小火车</b>巡礼九年队史并点亮各站展区！',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    return false;
  }

  update(dt) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    this.syncColliders(this.state === 'building' || this.state === 'ready');
    this.anim.step(dt, (i) => sfx.pop?.(i));
    return null;
  }
}
