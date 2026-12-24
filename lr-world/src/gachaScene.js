// ============================================================================
// 中央星光广场 · 十周年星光射门扭蛋塔（gachaScene.js）
// 融合 12.7 星光卡包工坊塔与主工程真实业务：
//   1. 奶油圆砖广场（R=5.15u，严格贴合 10.6×10.6 footprint）+ 五角星马赛克
//   2. 星光射门扭蛋塔：5 大主题卡包橱窗 + 星星灯环 + 正面红白小球门 + 射门靶心踏板
//      + 磨砂扭蛋舱 + 旋转摇柄 + 塔顶 3D brava-lion.glb 狮子与环绕金星
//   3. 半圆 5 位真实小将透明立卡 + 2017 创队初心长凳石碑 + 十周年票夹打印亭
//   4. 100% 保留 gachaOverlay.js 真实抽卡拆包、playerStore 编号存档与 dribbleSystem 射门回调
// ============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { downArrowTexture, blobShadowTexture, canvasTexture, FONT } from './textures.js';
import {
  SCALE_SPEC, clayMat, roundedBoxGeo, makeCrayonPadSprite,
  CartridgeAnimator, registerGrowSteps,
} from './scenes/clayHelpers.js';
import {
  GACHA_PAL, makeStarExtrudeGeo, makePackWindowTex,
  buildTargetPedalProp, buildFoundersCornerProp, buildTicketKioskProp,
} from './scenes/gacha/gachaProps.js';
import { sfx } from './audio.js';
import { playerStore } from './services/playerStore.js';
import { getStoryDialogueUI } from './ui/dialogueBox.js';

const STANDEE_CHARACTERS = [
  { id: 'lyumengyang', name: '吕孟洋', grade: '2009级', img: './assets/gacha/characters/char_lyumengyang.png', color: 0x3554A8 },
  { id: 'kuangzhaolei', name: '邝兆镭', grade: '2009级', img: './assets/gacha/characters/char_kuangzhaolei.png', color: 0xE0675A },
  { id: 'lihaoyan', name: '李昊炎', grade: '2012级', img: './assets/gacha/characters/char_lihaoyan.png', color: 0xE8A838 },
  { id: 'mengxinyi', name: '孟新艺', grade: '2014级', img: './assets/gacha/characters/char_mengxinyi.png', color: 0xB84A3E },
  { id: 'jinmingyu', name: '金岷骏', grade: '2014级', img: './assets/gacha/characters/char_jinmingyu.png', color: 0xF2C866 },
];

export class GachaScene {
  constructor(scene, world, cx = 0, cz = 0, { onInspectMachine = null, onShootDraw = null } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = 0;
    this.scale = 1.0;
    this.buildSpeed = 1.0;
    this.state = 'dormant';
    this.onInspectMachine = onInspectMachine;
    this.onShootDraw = onShootDraw;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.house = new THREE.Group();
    this.house.scale.setScalar(this.scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.anim = new CartridgeAnimator(this);
    this.capsules = [];
    this.standees = [];
    this.starBulbs = [];
    this.clickables = [];
    this.towerFaceYaw = THREE.MathUtils.degToRad(-32);
    this.towerGroup = null;
    this.orbitStars = null;
    this.crankGroup = null;
    this.lionGroup = null;
    this.lionFallback = null;
    this.pedalProp = null;
    this.foundersProp = null;
    this.kioskProp = null;

    this.crankSpinTime = 0;
    this.lionCheerTime = 0;
    this.hoverBounce = 0;
    this.buildTime = 0;
    this.time = 0;

    this.portalArrow = null;
    this.portalHit = null;
    this.bodyHit = null;
    this.studioSubProps = [];

    this.colliders = [
      { x: cx, z: cz, r: 2.0 * this.scale, baseR: 2.0, enabled: false, lx: 0, lz: 0 },
      { x: cx - 3.6, z: cz + 2.5, r: 1.05 * this.scale, baseR: 1.05, enabled: false, lx: -3.6, lz: 2.5 },
    ];
    this.colliders.forEach((c) => world?.circles?.push(c));
  }

  get standSpot() {
    const local = new THREE.Vector3(-2.3, 0, 3.8).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 3.25 * this.scale, this.cz);
  }

  getGoalTargetWorld() {
    const g = new THREE.Vector3(
      Math.sin(this.towerFaceYaw) * 2.45,
      0,
      Math.cos(this.towerFaceYaw) * 2.45
    ).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return {
      x: this.cx + g.x * this.scale,
      z: this.cz + g.z * this.scale,
      r: 1.45 * this.scale,
    };
  }

  spinBy(delta = 0) {
    if (this.towerGroup) this.towerGroup.rotation.y += delta;
  }

  syncColliders(enabled) {
    this.colliders.forEach((c) => {
      const wp = new THREE.Vector3(c.lx * this.scale, 0, c.lz * this.scale)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
      c.x = this.cx + wp.x;
      c.z = this.cz + wp.z;
      c.r = (c.baseR ?? (c.lx === 0 ? 2.0 : 1.05)) * this.scale;
      c.enabled = enabled;
    });
  }

  async init() {
    // 1. 精致二阶奶油石台基（匹配中心广场的舒朗体量，无超大硬圆盘）
    const plazaGroup = new THREE.Group();
    plazaGroup.userData.growStep = 0;
    const step1 = new THREE.Mesh(
      new THREE.CylinderGeometry(2.72, 2.92, 0.14, 36),
      clayMat(0xEFE6D2, 0.88)
    );
    step1.position.y = 0.07;
    step1.castShadow = true;
    step1.receiveShadow = true;
    plazaGroup.add(step1);

    const step2 = new THREE.Mesh(
      new THREE.CylinderGeometry(2.38, 2.52, 0.12, 36),
      clayMat(0xE5D9C2, 0.86)
    );
    step2.position.y = 0.18;
    step2.castShadow = true;
    step2.receiveShadow = true;
    plazaGroup.add(step2);

    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? 0.85 : 1.95;
      const x = Math.cos(a) * rr;
      const y = Math.sin(a) * rr;
      i === 0 ? starShape.moveTo(x, y) : starShape.lineTo(x, y);
    }
    starShape.closePath();
    const starMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(starShape),
      new THREE.MeshStandardMaterial({ color: 0xF5D47A, roughness: 0.88, side: THREE.DoubleSide })
    );
    starMesh.rotation.x = -Math.PI / 2;
    starMesh.position.y = 0.244;
    plazaGroup.add(starMesh);
    this.house.add(plazaGroup);

    // 未唤醒浮动箭头
    this.portalArrow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: downArrowTexture(),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }));
    this.portalArrow.scale.set(0.78, 0.86, 1);
    this.portalArrow.position.set(0, 1.25, 0);
    this.portalArrow.renderOrder = 24;
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5, 2.5, 2.4, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.1;
    this.root.add(this.portalHit);

    // 2. 十周年星光射门扭蛋塔（融合 12.7 主题卡包橱窗 + 星星灯环 + 正面红白小球门 + 3D 狮子顶饰）
    const tower = new THREE.Group();
    tower.position.y = 0.08;
    tower.rotation.y = this.towerFaceYaw;
    tower.userData.growStep = 1;
    this.towerGroup = tower;

    // 阶梯圆形塔座 + 20 颗金色饰钉
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.98, 0.26, 36), clayMat(GACHA_PAL.cream, 0.86));
    tier1.position.y = 0.13;
    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.66, 1.78, 0.20, 36), clayMat(GACHA_PAL.sand, 0.86));
    tier2.position.y = 0.35;
    tower.add(tier1, tier2);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), clayMat(GACHA_PAL.gold, 0.72));
      bead.position.set(Math.sin(a) * 1.84, 0.27, Math.cos(a) * 1.84);
      tower.add(bead);
    }

    // 蓝调音乐盒主鼓身 + 奶油腰带
    const baseDrum = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.56, 1.46, 36), clayMat(GACHA_PAL.navySoft, 0.84));
    baseDrum.position.y = 1.18;
    const rimTop = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.10, 10, 36), clayMat(GACHA_PAL.cream, 0.84));
    rimTop.rotation.x = Math.PI / 2;
    rimTop.position.y = 1.92;
    tower.add(baseDrum, rimTop);

    // 4 个背面与侧翼主题卡包陈列橱窗（留出正面 0° 给红白小球门！）
    [72, 144, 216, 288].forEach((deg, idx) => {
      const th = THREE.MathUtils.degToRad(deg);
      const win = new THREE.Group();
      win.position.set(Math.sin(th) * 1.44, 1.18, Math.cos(th) * 1.44);
      win.rotation.y = th;
      const frame = new THREE.Mesh(roundedBoxGeo(0.76, 0.96, 0.16, 0.07), clayMat(GACHA_PAL.cream, 0.85));
      const poster = new THREE.Mesh(
        new THREE.PlaneGeometry(0.56, 0.76),
        new THREE.MeshBasicMaterial({ map: makePackWindowTex(idx), toneMapped: false })
      );
      poster.position.z = 0.088;
      const wStar = new THREE.Mesh(makeStarExtrudeGeo(0.09, 0.04, 0.025), clayMat(GACHA_PAL.gold, 0.72));
      wStar.position.set(0, 0.56, 0.04);
      win.add(frame, poster, wStar);
      tower.add(win);
    });

    // 星星灯环 + 扇贝红白圆檐
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const bm = new THREE.MeshStandardMaterial({
        color: 0xFFF3D6, emissive: 0xFFC870, emissiveIntensity: 0.35, roughness: 0.65,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), bm);
      bulb.position.set(Math.sin(a) * 1.62, 1.92, Math.cos(a) * 1.62);
      tower.add(bulb);
      this.starBulbs.push(bm);

      const sc = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
        clayMat(i % 2 ? GACHA_PAL.cream : GACHA_PAL.red, 0.84)
      );
      sc.position.set(Math.sin(a + 0.19) * 1.66, 2.02, Math.cos(a + 0.19) * 1.66);
      tower.add(sc);
    }

    // 正面嵌入式红白小球门（带球射门进门即可触发拆包抽卡！）
    const goalBack = new THREE.Mesh(roundedBoxGeo(1.36, 0.94, 0.34, 0.08), clayMat(GACHA_PAL.navyDeep, 0.86));
    goalBack.position.set(0, 0.78, 1.54);
    tower.add(goalBack);
    [-0.66, 0.66].forEach((gx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 1.04, 10), clayMat(0xFFFFFF, 0.8));
      post.position.set(gx, 0.80, 1.72);
      tower.add(post);
    });
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 1.40, 10), clayMat(0xFFFFFF, 0.8));
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, 1.32, 1.72);
    tower.add(crossbar);
    [-0.42, 0, 0.42].forEach((sx) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.18, 10), clayMat(GACHA_PAL.red, 0.82));
      st.rotation.z = Math.PI / 2;
      st.position.set(sx, 1.32, 1.72);
      tower.add(st);
    });

    // 左侧粉色出卡滑道
    const chute = new THREE.Mesh(roundedBoxGeo(0.68, 0.12, 0.68, 0.04), clayMat(GACHA_PAL.pink, 0.84));
    chute.position.set(-1.32, 0.62, 1.32);
    chute.rotation.set(0.28, -0.62, 0);
    tower.add(chute);

    // 右侧金色机械摇柄
    this.crankGroup = new THREE.Group();
    this.crankGroup.position.set(1.56, 1.18, 0.36);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 10), clayMat(GACHA_PAL.gold, 0.76));
    axle.rotation.z = Math.PI / 2;
    axle.position.x = 0.14;
    const arm = new THREE.Mesh(roundedBoxGeo(0.12, 0.66, 0.12, 0.04), clayMat(GACHA_PAL.gold, 0.76));
    arm.position.set(0.28, 0.28, 0);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), clayMat(GACHA_PAL.red, 0.80));
    knob.position.set(0.28, 0.62, 0);
    this.crankGroup.add(axle, arm, knob);
    tower.add(this.crankGroup);

    // 磨砂半透明扭蛋舱 + 18 个柔和低对比马卡龙色锯齿卡包在透明舱内自由飘飞翻滚
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.42, 26, 20),
      new THREE.MeshStandardMaterial({
        color: 0xFFF7EA, roughness: 0.90, metalness: 0.0,
        transparent: true, opacity: 0.44, depthWrite: false,
      })
    );
    dome.position.y = 3.12;
    tower.add(dome);

    const packPalette = [
      { hex: 0xF3D4C8, css: '#F3D4C8', accent: '#C87E6B', tag: 'STAR' },
      { hex: 0xD5E4F2, css: '#D5E4F2', accent: '#5D7CA3', tag: '10TH' },
      { hex: 0xD6E8DB, css: '#D6E8DB', accent: '#5C8A6D', tag: 'TEAM' },
      { hex: 0xF6E9C0, css: '#F6E9C0', accent: '#B88D3E', tag: 'GOLD' },
      { hex: 0xE3DAF0, css: '#E3DAF0', accent: '#7D68A1', tag: 'DREAM' },
      { hex: 0xF4D5DC, css: '#F4D5DC', accent: '#B86A7D', tag: 'HOPE' },
    ];
    const packBodyGeo = roundedBoxGeo(0.28, 0.35, 0.078, 0.028);
    const packFaceGeo = new THREE.PlaneGeometry(0.23, 0.30);
    // 单体锯齿封边几何体（7 齿连续波浪三角锯齿，复用至全部 18 包）
    const crimpShape = new THREE.Shape();
    const teeth = 7;
    const cw = 0.27;
    crimpShape.moveTo(-cw / 2, 0);
    for (let t = 0; t < teeth; t++) {
      const xMid = -cw / 2 + ((t + 0.5) / teeth) * cw;
      const xEnd = -cw / 2 + ((t + 1) / teeth) * cw;
      crimpShape.lineTo(xMid, 0.045);
      crimpShape.lineTo(xEnd, 0);
    }
    crimpShape.lineTo(-cw / 2, 0);
    const packCrimpGeo = new THREE.ExtrudeGeometry(crimpShape, { depth: 0.022, bevelEnabled: false });
    packCrimpGeo.translate(0, 0, -0.011);

    const crimpWhiteMat = clayMat(0xFAF4E8, 0.86);
    const packFaceMats = packPalette.map((p) => {
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 208;
      const ctx = c.getContext('2d');
      ctx.fillStyle = p.css;
      ctx.fillRect(0, 0, 160, 208);
      // 柔和微格纹与外框
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, 140, 188);
      // 底部小系列条
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.fillRect(14, 154, 132, 34);
      // 中心温柔小卡贴 / 小徽章图案
      ctx.save();
      ctx.translate(80, 90);
      ctx.rotate(-0.14);
      ctx.fillStyle = '#FFFDF7';
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-42, -52, 84, 104, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.arc(0, -8, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFDF7';
      ctx.font = `bold 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('10', 0, -7);
      ctx.restore();
      ctx.fillStyle = p.accent;
      ctx.font = `bold 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`中国足球小将·${p.tag}`, 80, 176);
      return new THREE.MeshStandardMaterial({
        map: canvasTexture(c),
        roughness: 0.84,
        metalness: 0.0,
      });
    });

    for (let i = 0; i < 18; i++) {
      const pal = packPalette[i % packPalette.length];
      const pg = new THREE.Group();
      const body = new THREE.Mesh(packBodyGeo, clayMat(pal.hex, 0.84));
      const front = new THREE.Mesh(packFaceGeo, packFaceMats[i % packFaceMats.length]);
      front.position.z = 0.041;
      const back = new THREE.Mesh(packFaceGeo, packFaceMats[i % packFaceMats.length]);
      back.position.z = -0.041;
      back.rotation.y = Math.PI;
      const topCrimp = new THREE.Mesh(packCrimpGeo, crimpWhiteMat);
      topCrimp.position.y = 0.168;
      const botCrimp = new THREE.Mesh(packCrimpGeo, crimpWhiteMat);
      botCrimp.position.y = -0.168;
      botCrimp.rotation.z = Math.PI;
      pg.add(body, front, back, topCrimp, botCrimp);

      const ang = (i / 18) * Math.PI * 2 * 1.9 + (i % 3) * 0.4;
      const rad = 0.34 + (i % 4) * 0.19;
      const baseY = 2.46 + (i % 5) * 0.30;
      pg.position.set(Math.cos(ang) * rad, baseY, Math.sin(ang) * rad);
      pg.rotation.set((i % 5 - 2) * 0.28, ang + 0.6, (i % 3 - 1) * 0.32);
      pg.userData.base = pg.position.clone();
      pg.userData.orbitR = rad;
      pg.userData.baseY = baseY;
      pg.userData.orbitAngle = ang;
      pg.userData.orbitSpd = (i % 2 === 0 ? 1 : -1) * (0.42 + (i % 4) * 0.12);
      pg.userData.phase = i * 0.85;
      tower.add(pg);
      this.capsules.push(pg);
    }

    // 塔顶红金皇冠底座 + 环绕金星 + 3D 真实 brava-lion.glb 狮子顶饰
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.86, 0.32, 24), clayMat(GACHA_PAL.red, 0.82));
    crown.position.y = 4.46;
    const crownGold = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.07, 10, 26), clayMat(GACHA_PAL.gold, 0.72));
    crownGold.rotation.x = Math.PI / 2;
    crownGold.position.y = 4.62;
    tower.add(crown, crownGold);

    this.orbitStars = new THREE.Group();
    this.orbitStars.position.y = 5.10;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const st = new THREE.Mesh(makeStarExtrudeGeo(0.14, 0.06, 0.04), clayMat(i === 1 ? GACHA_PAL.redSoft : GACHA_PAL.gold, 0.72));
      st.position.set(Math.cos(a) * 0.96, 0, Math.sin(a) * 0.96);
      this.orbitStars.add(st);
    }
    tower.add(this.orbitStars);

    this.lionGroup = new THREE.Group();
    this.lionGroup.position.set(0, 4.62, 0);
    tower.add(this.lionGroup);
    this.lionFallback = new THREE.Group();
    const lHead = new THREE.Mesh(new THREE.SphereGeometry(0.40, 16, 14), clayMat(0xF2C56B, 0.84));
    lHead.position.y = 0.48;
    const lMane = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.12, 10, 18), clayMat(0xC9704C, 0.86));
    lMane.position.y = 0.48;
    this.lionFallback.add(lMane, lHead);
    this.lionGroup.add(this.lionFallback);
    this.loadLionTopper();
    this.house.add(tower);

    // 3. 正前方射门靶心踏板（沿 towerFaceYaw 放置于距离塔心 2.62u 处）
    this.pedalProp = buildTargetPedalProp();
    this.pedalProp.position.set(Math.sin(this.towerFaceYaw) * 2.62, 0.08, Math.cos(this.towerFaceYaw) * 2.62);
    this.pedalProp.userData.growStep = 2;
    this.house.add(this.pedalProp);
    this.clickables.push(this.pedalProp.userData.hitMesh);

    // 4. 半圆环抱 5 位真实小将透明立卡（吕孟洋/邝兆镭/李昊炎/孟新艺/金岷宇）
    const texLoader = new THREE.TextureLoader();
    const backAngle = Math.atan2(-0.85, 0.53);
    STANDEE_CHARACTERS.forEach((ch, i) => {
      const a = backAngle + THREE.MathUtils.degToRad(-64 + i * 32);
      const standGrp = new THREE.Group();
      standGrp.position.set(Math.cos(a) * 3.45, 0.08, Math.sin(a) * 3.45);
      standGrp.rotation.y = this.towerFaceYaw + (a - backAngle) * 0.35;
      standGrp.userData.growStep = 2 + Math.floor(i / 2);

      const base = new THREE.Mesh(roundedBoxGeo(0.72, 0.13, 0.38, 0.05), clayMat(0xFAF3E6, 0.85));
      base.position.y = 0.065;
      const badge = new THREE.Mesh(roundedBoxGeo(0.64, 0.10, 0.05, 0.02), clayMat(ch.color, 0.82));
      badge.position.set(0, 0.09, 0.18);
      standGrp.add(base, badge);

      const t = texLoader.load(ch.img);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      const cardMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.92, 1.06),
        new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.15, side: THREE.DoubleSide, toneMapped: false })
      );
      cardMesh.position.set(0, 0.68, 0);
      cardMesh.rotation.x = -0.10;
      cardMesh.userData.standeeChar = ch;
      standGrp.add(cardMesh);

      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.86, 0.44),
        new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.40 })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.012;
      standGrp.add(sh);

      standGrp.userData.phase = i * 1.2;
      this.standees.push(standGrp);
      this.clickables.push(cardMesh);
      this.house.add(standGrp);
    });

    // 5. 西北角：2017 创队初心长凳 + 红白围巾 + 石碑
    this.foundersProp = buildFoundersCornerProp();
    this.foundersProp.position.set(-2.95, 0.08, -2.75);
    this.foundersProp.rotation.y = 0.46;
    this.foundersProp.userData.growStep = 4;
    this.house.add(this.foundersProp);
    this.clickables.push(this.foundersProp.userData.hitMesh);

    // 6. 西南角：十周年球迷票夹打印亭 + 迷你闪卡展示架
    const serialTxt = playerStore?.profile?.serialNo || '点此领编号';
    this.kioskProp = buildTicketKioskProp(serialTxt);
    this.kioskProp.position.set(-3.45, 0.08, 2.35);
    this.kioskProp.rotation.y = 0.62;
    this.kioskProp.userData.growStep = 4;
    this.house.add(this.kioskProp);
    this.clickables.push(this.kioskProp.userData.hitMesh);

    // 7. 东侧庆典礼品盒簇
    const gifts = new THREE.Group();
    gifts.userData.growStep = 5;
    [
      { x: 3.15, z: 1.95, s: 0.92, col: 0xDC6B56, rib: 0xF2C866 },
      { x: 3.72, z: 1.32, s: 0.70, col: 0x9DC3E0, rib: 0xFAF3E6 },
      { x: 3.25, z: -2.05, s: 0.84, col: 0xF2C866, rib: 0xDC6B56 },
    ].forEach((gf, gi) => {
      const gg = new THREE.Group();
      gg.position.set(gf.x, 0.08, gf.z);
      gg.rotation.y = gi * 0.65;
      const box = new THREE.Mesh(roundedBoxGeo(0.62 * gf.s, 0.50 * gf.s, 0.62 * gf.s, 0.06), clayMat(gf.col, 0.82));
      box.position.y = 0.25 * gf.s;
      const lid = new THREE.Mesh(roundedBoxGeo(0.68 * gf.s, 0.13 * gf.s, 0.68 * gf.s, 0.04), clayMat(gf.col, 0.80));
      lid.position.y = 0.52 * gf.s;
      const r1 = new THREE.Mesh(roundedBoxGeo(0.70 * gf.s, 0.58 * gf.s, 0.11 * gf.s, 0.02), clayMat(gf.rib, 0.76));
      r1.position.y = 0.30 * gf.s;
      const r2 = new THREE.Mesh(roundedBoxGeo(0.11 * gf.s, 0.58 * gf.s, 0.70 * gf.s, 0.02), clayMat(gf.rib, 0.76));
      r2.position.y = 0.30 * gf.s;
      gg.add(box, lid, r1, r2);
      gifts.add(gg);
    });
    this.giftsGroup = gifts;
    this.house.add(gifts);

    // 统一注册 0→1 生长序列
    registerGrowSteps(this.anim, this.house, { stepInterval: 0.08, landmarkMaxStep: 1 });

    // 注册子部件供 F2 调试移动（必须从 animPart.restPos / restScale 读取，避免 registerGrowSteps 后捕获到 0.001 缩放！）
    const exposeSub = (id, title, grp, colliderIndices = []) => {
      if (!grp) return;
      const animPart = this.anim?.parts?.find((p) => p.obj === grp);
      this.root.updateMatrixWorld(true);
      const wp = new THREE.Vector3();
      grp.getWorldPosition(wp);
      const initX = Math.round(wp.x * 100) / 100;
      const initZ = Math.round(wp.z * 100) / 100;
      const initRotDeg = Math.round(-THREE.MathUtils.radToDeg(this.rotY + grp.rotation.y) * 10) / 10;
      const basePos = animPart ? animPart.restPos.clone() : grp.position.clone();
      const baseScale = animPart ? animPart.restScale.clone() : grp.scale.clone();
      const baseRotY = grp.rotation.y;
      const linkedColliders = colliderIndices
        .map((idx) => this.colliders[idx])
        .filter(Boolean)
        .map((col) => ({
          col,
          offLx: col.lx - basePos.x,
          offLz: col.lz - basePos.z,
          baseR: col.baseR ?? col.r,
        }));
      const ref = { cat: 'sceneryProps', id };
      grp.traverse((o) => { o.userData.studioRef = ref; });
      this.studioSubProps.push({
        id, title, group: grp, initX, initZ, initRotDeg, initScale: 1.0,
        syncTransform: (item) => {
          const s = Math.max(0.05, this.scale || 1);
          const dx = (item.x ?? initX) - this.cx;
          const dz = (item.z ?? initZ) - this.cz;
          const cosParent = Math.cos(-this.rotY);
          const sinParent = Math.sin(-this.rotY);
          const lx = (dx * cosParent + dz * sinParent) / s;
          const lz = (-dx * sinParent + dz * cosParent) / s;
          const targetRotY = THREE.MathUtils.degToRad(-(item.rotDeg ?? initRotDeg)) - this.rotY;
          const scMul = item.scale ?? 1.0;

          grp.position.set(lx, basePos.y, lz);
          grp.rotation.y = targetRotY;
          grp.userData.studioHidden = Boolean(item.hidden);
          if (animPart) {
            animPart.restPos.set(lx, basePos.y, lz);
            animPart.restScale.copy(baseScale).multiplyScalar(scMul);
          }
          if (this.state !== 'dormant' || !animPart || animPart.isLandmark) {
            grp.scale.copy(baseScale).multiplyScalar(scMul);
            grp.visible = !item.hidden;
          } else if (item.hidden) {
            grp.visible = false;
          }
          if (linkedColliders.length > 0) {
            const dRot = targetRotY - baseRotY;
            const cosR = Math.cos(dRot);
            const sinR = Math.sin(dRot);
            linkedColliders.forEach(({ col, offLx, offLz, baseR }) => {
              col.lx = lx + (offLx * cosR + offLz * sinR) * scMul;
              col.lz = lz + (-offLx * sinR + offLz * cosR) * scMul;
              col.baseR = baseR * scMul;
            });
            this.syncColliders(this.state === 'building' || this.state === 'ready');
          }
        },
      });
    };
    exposeSub('gacha_founders', '抽卡广场 · 初心长凳石碑', this.foundersProp);
    exposeSub('gacha_kiosk', '抽卡广场 · 票夹打印亭', this.kioskProp, [1]);
    exposeSub('gacha_gifts', '抽卡广场 · 礼品盒簇', this.giftsGroup);
    this.standees.forEach((sg, si) => exposeSub(`gacha_standee_${si}`, `抽卡广场 · 小将立牌 ${si + 1}`, sg));

    // 整座扭蛋塔隐形点击热区
    this.bodyHit = new THREE.Mesh(
      new THREE.CylinderGeometry(1.95, 1.95, 5.1, 18),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.bodyHit.position.set(0, 2.6, 0);
    this.bodyHit.userData.plazaAction = 'open_gacha';
    this.house.add(this.bodyHit);
    this.clickables.unshift(this.bodyHit);
  }

  async loadLionTopper() {
    try {
      const gltf = await new GLTFLoader().loadAsync('./models/brava-lion.glb');
      const model = gltf.scene;
      model.traverse((obj) => {
        if (obj.isMesh) {
          const old = obj.material;
          if (old?.map) {
            old.map.colorSpace = THREE.SRGBColorSpace;
            old.map.anisotropy = 8;
          }
          obj.material = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: old?.map || null,
            roughness: 0.84,
            metalness: 0.0,
            emissive: new THREE.Color(0xfffcf6),
            emissiveMap: old?.map || null,
            emissiveIntensity: 0.34,
          });
          obj.frustumCulled = false;
        }
      });

      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const sc = 1.48 / maxDim;
      model.scale.setScalar(sc);
      model.position.set(-center.x * sc, -box.min.y * sc - 0.03, -center.z * sc);

      if (this.lionFallback) this.lionFallback.visible = false;
      this.lionGroup.add(model);
    } catch (_) {
      // 保留占位小狮子模型
    }
  }

  triggerShootSpin() {
    this.crankSpinTime = 1.1;
    this.lionCheerTime = 1.4;
    this.hoverBounce = 0.9;
    this.pedalProp?.userData?.press?.();
    sfx.cheer?.();
    if (this.onShootDraw) {
      setTimeout(() => this.onShootDraw(), 420);
    } else if (this.onInspectMachine) {
      setTimeout(() => this.onInspectMachine(), 420);
    }
  }

  triggerBuild() {
    this.syncColliders(true);
    this.anim.triggerBuild(() => sfx.rise?.());
  }

  triggerCollapse() {}

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.state = 'dormant';
    this.triggerBuild();
  }

  forceBuilt() {
    this.syncColliders(true);
    this.anim.forceBuilt();
  }

  handleClick(hitObj) {
    if (this.state === 'dormant') {
      this.triggerBuild();
      return true;
    }

    const standeeChar = hitObj?.userData?.standeeChar;
    if (standeeChar) {
      sfx.pop?.(2);
      getStoryDialogueUI().showDialogue({
        speaker: `小将立卡 · ${standeeChar.name}`,
        speakerColor: '#3554A8',
        html: `<b>${standeeChar.name}</b> · ${standeeChar.grade}，已收录进星光广场十周年卡池。踩上靶心踏板或带球射门，即可开包抽取纪念球星卡。`,
        hint: '点击继续漫步 ▼',
      });
      return true;
    }

    const act = hitObj?.userData?.plazaAction;
    if (act === 'pedal_shoot') {
      this.triggerShootSpin();
      return true;
    }

    if (act === 'ticket_booth') {
      sfx.treasure?.();
      playerStore.ensureSerialNumber().then(async (serial) => {
        const bonus = this.onExploreReward
          ? await this.onExploreReward('ticket_booth_claim', this.focusTarget)
          : await playerStore.grantMilestoneTicket('ticket_booth_claim', 1);
        this.kioskProp?.userData?.triggerPrint?.(serial);
        getStoryDialogueUI().showDialogue({
          speaker: '十周年纪念票亭',
          speakerColor: '#C94D40',
          html: `已领取十周年纪念编号 <b>${serial}</b>。${bonus ? '<br/>获赠 1 张抽卡券，去中央球门射门抽卡吧。' : '<br/>身份卡已存入右下角背包。'}`,
          hint: '点击继续漫步 ▼',
        });
      });
      return true;
    }

    if (act === 'origin_bench') {
      sfx.pop?.(1);
      this.foundersProp?.userData?.pulse?.();
      this.onExploreReward?.('exp_gacha_origin', this.focusTarget);
      getStoryDialogueUI().showDialogue({
        speaker: '2017.08 · 创队初心长凳',
        speakerColor: '#8A6A52',
        html: '一切从这里开始：2017 年 8 月首批 2009 级小将集结上海，同年 9 月武磊个人出资 5 万元接力支持，开启十年走南闯北的梦想征程。',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }

    // 默认点击扭蛋塔：进入特写并打开真实混池抽卡
    this.hoverBounce = 1.0;
    this.crankSpinTime = 0.8;
    sfx.boing?.(2);
    if (this.onInspectMachine) this.onInspectMachine();
    return true;
  }

  getCloseupCamera({ zoomMul = 1.0, pitchOffsetDeg = 0 } = {}) {
    return {
      target: new THREE.Vector3(this.cx, 3.25 * this.scale, this.cz),
      pitchDeg: THREE.MathUtils.clamp(20 + pitchOffsetDeg, 14, 36),
      yawDeg: -28,
      zoom: THREE.MathUtils.clamp(0.84 * zoomMul, 0.66, 1.55),
      damp: 6.5,
    };
  }

  update(dt, activeChar) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.syncColliders(this.state === 'building' || this.state === 'ready');
    this.anim.step(dt, (i) => (i % 2 === 0 ? sfx.pop?.(i) : sfx.clack?.(i)));

    if (this.hoverBounce > 0) {
      this.hoverBounce = Math.max(0, this.hoverBounce - dt * 3.2);
      const sq = Math.sin((1 - this.hoverBounce) * Math.PI * 2.5) * this.hoverBounce * 0.06;
      this.house.scale.set(this.scale * (1 + sq), this.scale * (1 - sq), this.scale * (1 + sq));
    } else {
      this.house.scale.setScalar(this.scale);
    }

    if (this.crankGroup) {
      if (this.crankSpinTime > 0) {
        this.crankSpinTime = Math.max(0, this.crankSpinTime - dt);
        this.crankGroup.rotation.x += dt * 11.5;
      } else {
        this.crankGroup.rotation.x += dt * 0.35;
      }
    }

    // 星星灯环跑马灯
    const spinning = this.crankSpinTime > 0;
    this.starBulbs.forEach((bm, i) => {
      bm.emissiveIntensity = spinning
        ? 0.95 + 0.55 * Math.sin(this.time * 14 + i)
        : 0.28 + 0.22 * Math.max(0, Math.sin(this.time * 2.4 - i * 0.6));
    });

    if (this.orbitStars) {
      this.orbitStars.rotation.y -= dt * (spinning ? 2.6 : 0.7);
      this.orbitStars.children.forEach((s, i) => {
        s.rotation.y += dt * 1.8;
        s.position.y = Math.sin(this.time * 2.2 + i * 2) * 0.10;
      });
    }

    const swirlMul = spinning ? 4.2 : 1.0;
    const floatAmp = spinning ? 0.16 : 0.075;
    this.capsules.forEach((pg) => {
      const u = pg.userData;
      u.orbitAngle += dt * u.orbitSpd * swirlMul;
      const rad = u.orbitR + Math.sin(this.time * 1.6 + u.phase) * 0.08;
      pg.position.set(
        Math.cos(u.orbitAngle) * rad,
        u.baseY + Math.sin(this.time * 2.1 * swirlMul * 0.55 + u.phase) * floatAmp,
        Math.sin(u.orbitAngle) * rad
      );
      pg.rotation.x += dt * (spinning ? 3.2 : 0.48);
      pg.rotation.y += dt * (spinning ? 2.6 : 0.62);
      pg.rotation.z += dt * (spinning ? 1.8 : 0.34);
    });

    if (this.lionGroup) {
      if (activeChar) {
        const dx = activeChar.position.x - this.cx;
        const dz = activeChar.position.z - this.cz;
        const targetAng = Math.atan2(dx, dz) - (this.towerGroup?.rotation.y ?? this.towerFaceYaw);
        this.lionGroup.rotation.y = Math.sin(targetAng) * 0.42;
      }
      if (this.lionCheerTime > 0) {
        this.lionCheerTime = Math.max(0, this.lionCheerTime - dt);
        this.lionGroup.position.y = 4.62 + Math.abs(Math.sin(this.time * 12)) * 0.22;
      } else {
        this.lionGroup.position.y = 4.62 + Math.sin(this.time * 2.2) * 0.032;
      }
    }

    this.standees.forEach((st) => {
      st.rotation.z = Math.sin(this.time * 1.4 + st.userData.phase) * 0.032;
    });

    this.pedalProp?.userData?.update?.(dt, this.time);
    this.foundersProp?.userData?.update?.(dt, this.time);
    this.kioskProp?.userData?.update?.(dt, this.time);

    return null;
  }

  setDetailLevel(factor = 1) {
    const f = THREE.MathUtils.clamp(factor, 0, 1);
    const show = f > 0.25;
    if (this.giftsGroup) this.giftsGroup.visible = !this.giftsGroup.userData?.studioHidden;
    if (this.pedalProp) this.pedalProp.visible = show && !this.pedalProp.userData?.studioHidden;
    if (this.foundersProp) this.foundersProp.visible = show && !this.foundersProp.userData?.studioHidden;
    if (this.kioskProp) this.kioskProp.visible = show && !this.kioskProp.userData?.studioHidden;
    if (this.orbitStars) this.orbitStars.visible = show;
    this.capsules.forEach((pg) => { pg.visible = true; });
    this.standees.forEach((st) => { st.visible = show && !st.userData?.studioHidden; });
  }
}
