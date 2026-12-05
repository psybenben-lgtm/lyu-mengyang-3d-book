// ============================================================================
// 中央星光广场 · 射门扭蛋塔（gachaScene.js）
// 核心元素：
//   1. 奶油圆砖广场 + 五角星马赛克 + 向外渐隐踏砖（融入绿茵场地，无悬浮底盘）
//   2. 射门扭蛋塔：底座正面嵌红白小球门 + 磨砂扭蛋舱 + 旋转摇柄 + 顶部 3D 狮子头皇冠顶饰
//   3. 半圆环抱的 5 位小将透明立卡（吕孟洋/邝兆镭/李昊炎/孟新艺/金岷宇）
//   4. 票根亭（领 NO.00xxxx 专属编号+抽卡券）与 2017 初心长凳
// ============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { downArrowTexture, blobShadowTexture, roughLine, crayonGrain, canvasTexture, FONT } from './textures.js';
import { clayMat, roundedBoxGeo, makeSignTex, makeSignBoard, makeCrayonPadSprite } from './scenes/clayHelpers.js';
import { sfx } from './audio.js';
import { playerStore } from './services/playerStore.js';
import { getStoryDialogueUI } from './ui/dialogueBox.js';

const STANDEE_CHARACTERS = [
  { id: 'lyumengyang', name: '吕孟洋', grade: '2009级', img: './assets/gacha/characters/char_lyumengyang.png', color: 0x3554A8 },
  { id: 'kuangzhaolei', name: '邝兆镭', grade: '2009级', img: './assets/gacha/characters/char_kuangzhaolei.png', color: 0xE0675A },
  { id: 'lihaoyan', name: '李昊炎', grade: '2012级', img: './assets/gacha/characters/char_lihaoyan.png', color: 0xE8A838 },
  { id: 'mengxinyi', name: '孟新艺', grade: '2014级', img: './assets/gacha/characters/char_mengxinyi.png', color: 0xB84A3E },
  { id: 'jinmingyu', name: '金岷宇', grade: '2014级', img: './assets/gacha/characters/char_jinmingyu.png', color: 0xF2C866 },
];

function easeOutBack(x) {
  const c1 = 1.78, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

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

    this.buildParts = [];
    this.capsules = [];
    this.standees = [];
    this.clickables = [];
    this.towerFaceYaw = THREE.MathUtils.degToRad(-32); // 小球门正对主视角方向
    this.crankGroup = null;
    this.lionGroup = null;
    this.lionFallback = null;
    this.ticketBoardFace = null;

    this.crankSpinTime = 0;
    this.lionCheerTime = 0;
    this.hoverBounce = 0;
    this.buildTime = 0;
    this.time = 0;

    this.portalArrow = null;
    this.portalHit = null;
    this.bodyHit = null;

    this.colliders = [
      { x: cx, z: cz, r: 2.05 * this.scale, enabled: false, lx: 0, lz: 0 },
      { x: cx - 5.1, z: cz + 3.8, r: 1.15 * this.scale, enabled: false, lx: -5.1, lz: 3.8 },
    ];
    this.colliders.forEach((c) => world?.circles?.push(c));
  }

  get standSpot() {
    const local = new THREE.Vector3(-2.6, 0, 4.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.9 * this.scale, this.cz);
  }

  getGoalTargetWorld() {
    const g = new THREE.Vector3(
      Math.sin(this.towerFaceYaw) * 2.15,
      0,
      Math.cos(this.towerFaceYaw) * 2.15
    ).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return {
      x: this.cx + g.x * this.scale,
      z: this.cz + g.z * this.scale,
      r: 1.35 * this.scale,
    };
  }

  syncColliders(enabled) {
    this.colliders.forEach((c) => {
      const wp = new THREE.Vector3(c.lx * this.scale, 0, c.lz * this.scale)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
      c.x = this.cx + wp.x;
      c.z = this.cz + wp.z;
      c.r = (c.lx === 0 ? 2.05 : 1.15) * this.scale;
      c.enabled = enabled;
    });
  }

  regPart(obj, delay, duration, mode = 'pop') {
    const restPos = obj.position.clone();
    const restScale = obj.scale.clone();
    obj.scale.set(0.001, 0.001, 0.001);
    obj.visible = false;
    this.buildParts.push({ obj, delay, duration, mode, restPos, restScale, played: false });
    return obj;
  }

  async init() {
    // 1. 地面奶油砖广场底垫（贴地 y = 0.009，与绿茵条纹自然融合）
    this.root.add(makeCrayonPadSprite(7.2, '#F4EBDD', 101, '星光广场 · 射门扭蛋塔'));

    const plazaGroup = new THREE.Group();
    const plazaDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(6.4, 6.5, 0.06, 48),
      clayMat(0xF6EEDF, 0.90)
    );
    plazaDisc.position.y = 0.03;
    plazaGroup.add(plazaDisc);

    [[5.2, 5.45], [3.6, 3.82]].forEach(([a, b]) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(a, b, 48),
        new THREE.MeshStandardMaterial({ color: 0xE7D6B8, roughness: 0.92, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.065;
      ring.receiveShadow = true;
      plazaGroup.add(ring);
    });

    // 中心金色五角星马赛克
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? 0.92 : 2.15;
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      i === 0 ? starShape.moveTo(x, y) : starShape.lineTo(x, y);
    }
    starShape.closePath();
    const starMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(starShape),
      new THREE.MeshStandardMaterial({ color: 0xF5D47A, roughness: 0.88, side: THREE.DoubleSide })
    );
    starMesh.rotation.x = -Math.PI / 2;
    starMesh.position.y = 0.068;
    starMesh.receiveShadow = true;
    plazaGroup.add(starMesh);
    this.house.add(this.regPart(plazaGroup, 0.0, 0.36, 'pop'));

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
      new THREE.CylinderGeometry(2.6, 2.6, 2.4, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.1;
    this.root.add(this.portalHit);

    // 2. 射门扭蛋塔（正对 -32° 镜头朝向）
    const tower = new THREE.Group();
    tower.rotation.y = this.towerFaceYaw;

    const baseDrum = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.92, 1.65, 36), clayMat(0xE0675A, 0.84));
    baseDrum.position.y = 0.86;
    tower.add(baseDrum);

    const rimBottom = new THREE.Mesh(new THREE.TorusGeometry(1.86, 0.11, 12, 40), clayMat(0xFAF3E6, 0.84));
    rimBottom.rotation.x = Math.PI / 2;
    rimBottom.position.y = 0.16;
    const rimTop = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.13, 12, 40), clayMat(0xFAF3E6, 0.84));
    rimTop.rotation.x = Math.PI / 2;
    rimTop.position.y = 1.68;
    tower.add(rimBottom, rimTop);

    // 正面嵌入式红白小球门（踢球进门即可触发扭蛋出卡！）
    const goalBack = new THREE.Mesh(roundedBoxGeo(1.42, 0.96, 0.36, 0.08), clayMat(0x2E3B5A, 0.86));
    goalBack.position.set(0, 0.56, 1.68);
    tower.add(goalBack);

    [-0.70, 0.70].forEach((gx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.08, 10), clayMat(0xFFFFFF, 0.8));
      post.position.set(gx, 0.58, 1.88);
      tower.add(post);
    });
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.48, 10), clayMat(0xFFFFFF, 0.8));
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, 1.12, 1.88);
    tower.add(crossbar);
    [-0.45, 0, 0.45].forEach((sx) => {
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.20, 10), clayMat(0xE0675A, 0.82));
      stripe.rotation.z = Math.PI / 2;
      stripe.position.set(sx, 1.12, 1.88);
      tower.add(stripe);
    });

    // 出卡吐舌口
    const chute = new THREE.Mesh(roundedBoxGeo(0.75, 0.14, 0.62, 0.05), clayMat(0xF2B6C6, 0.84));
    chute.position.set(-1.42, 0.36, 1.50);
    chute.rotation.y = -0.58;
    tower.add(chute);

    // 右侧金色摇柄
    this.crankGroup = new THREE.Group();
    this.crankGroup.position.set(1.86, 0.95, 0);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.38, 12), clayMat(0xF2C866, 0.76));
    axle.rotation.z = Math.PI / 2;
    axle.position.x = 0.15;
    const arm = new THREE.Mesh(roundedBoxGeo(0.14, 0.74, 0.14, 0.05), clayMat(0xF2C866, 0.76));
    arm.position.set(0.32, 0.30, 0);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), clayMat(0xE0675A, 0.80));
    knob.position.set(0.32, 0.68, 0);
    this.crankGroup.add(axle, arm, knob);
    tower.add(this.crankGroup);

    // 磨砂半透明扭蛋舱 + 16 颗翻滚双色胶囊
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.62, 28, 22),
      new THREE.MeshStandardMaterial({
        color: 0xFFF7EA,
        roughness: 0.92,
        metalness: 0.0,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
      })
    );
    dome.position.y = 3.16;
    tower.add(dome);

    const capCols = [0xE0675A, 0x3554A8, 0xF2C866, 0x7FB7A8, 0xF2B6C6, 0x9DC3E0];
    const capTopGeo = new THREE.SphereGeometry(0.30, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const capBotGeo = new THREE.SphereGeometry(0.30, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const whiteMat = clayMat(0xFAF3E6, 0.82);

    for (let i = 0; i < 16; i++) {
      const cg = new THREE.Group();
      const ang = (i / 16) * Math.PI * 2 * 1.7;
      const rad = 0.35 + (i % 3) * 0.32;
      cg.position.set(Math.cos(ang) * rad, 2.25 + (i % 4) * 0.46, Math.sin(ang) * rad);
      const top = new THREE.Mesh(capTopGeo, clayMat(capCols[i % capCols.length], 0.80));
      const bot = new THREE.Mesh(capBotGeo, whiteMat);
      cg.add(top, bot);
      cg.userData.base = cg.position.clone();
      cg.userData.phase = i * 0.9;
      tower.add(cg);
      this.capsules.push(cg);
    }

    // 塔顶红金皇冠底座 + 3D 狮子模型（异步加载 brava-lion.glb 替换熊头！）
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.96, 0.38, 24), clayMat(0xE0675A, 0.82));
    crown.position.y = 4.78;
    const crownGold = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.08, 10, 28), clayMat(0xF2C866, 0.72));
    crownGold.rotation.x = Math.PI / 2;
    crownGold.position.y = 4.96;
    tower.add(crown, crownGold);

    this.lionGroup = new THREE.Group();
    this.lionGroup.position.set(0, 4.96, 0);
    tower.add(this.lionGroup);

    // 加载前占位小狮子（待 brava-lion.glb 加载完成自动切换）
    this.lionFallback = new THREE.Group();
    const lHead = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), clayMat(0xF2C56B, 0.84));
    lHead.position.y = 0.56;
    const lMane = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.14, 10, 18), clayMat(0xC9704C, 0.86));
    lMane.position.y = 0.56;
    this.lionFallback.add(lMane, lHead);
    this.lionGroup.add(this.lionFallback);

    this.loadLionTopper();

    this.house.add(this.regPart(tower, 0.08, 0.52, 'rise'));

    // 3. 半圆环抱的 5 位小将独立透明立卡（吕孟洋/邝兆镭/李昊炎/孟新艺/金岷宇）
    const texLoader = new THREE.TextureLoader();
    const backAngle = Math.atan2(-0.85, 0.53);
    STANDEE_CHARACTERS.forEach((ch, i) => {
      const a = backAngle + THREE.MathUtils.degToRad(-66 + i * 33);
      const sx = Math.cos(a) * 3.85;
      const sz = Math.sin(a) * 3.85;
      const standGrp = new THREE.Group();
      standGrp.position.set(sx, 0, sz);
      standGrp.rotation.y = this.towerFaceYaw + (a - backAngle) * 0.35;

      const base = new THREE.Mesh(roundedBoxGeo(0.76, 0.14, 0.40, 0.05), clayMat(0xFAF3E6, 0.85));
      base.position.y = 0.07;
      const badge = new THREE.Mesh(roundedBoxGeo(0.68, 0.11, 0.06, 0.025), clayMat(ch.color, 0.82));
      badge.position.set(0, 0.10, 0.19);
      standGrp.add(base, badge);

      const t = texLoader.load(ch.img);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      const cardMat = new THREE.MeshBasicMaterial({
        map: t,
        transparent: true,
        alphaTest: 0.15,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      const cardMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.10), cardMat);
      cardMesh.position.set(0, 0.72, 0);
      cardMesh.rotation.x = -0.12;
      cardMesh.userData.standeeChar = ch;
      standGrp.add(cardMesh);

      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.92, 0.48),
        new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.42 })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.012;
      standGrp.add(sh);

      standGrp.userData.phase = i * 1.2;
      this.standees.push(standGrp);
      this.clickables.push(cardMesh);
      this.house.add(this.regPart(standGrp, 0.26 + i * 0.07, 0.42, 'pop'));
    });

    // 3.5 星光广场庆典礼品盒簇与漂浮彩色气球花坛（让中心广场热闹丰富、拒绝空旷）
    const giftSpecs = [
      { x: 2.8, z: 2.2, s: 1.0, col: 0xE0675A, rib: 0xF2C866 },
      { x: 3.5, z: 1.5, s: 0.75, col: 0x9DC3E0, rib: 0xFAF3E6 },
      { x: -3.4, z: -2.4, s: 0.92, col: 0xF2C866, rib: 0xE0675A },
    ];
    giftSpecs.forEach((gf, gi) => {
      const gg = new THREE.Group();
      gg.position.set(gf.x, 0, gf.z);
      gg.rotation.y = gi * 0.65;
      const box = new THREE.Mesh(roundedBoxGeo(0.68 * gf.s, 0.56 * gf.s, 0.68 * gf.s, 0.07), clayMat(gf.col, 0.82));
      box.position.y = 0.28 * gf.s;
      const lid = new THREE.Mesh(roundedBoxGeo(0.74 * gf.s, 0.14 * gf.s, 0.74 * gf.s, 0.05), clayMat(gf.col, 0.80));
      lid.position.y = 0.58 * gf.s;
      const r1 = new THREE.Mesh(roundedBoxGeo(0.76 * gf.s, 0.64 * gf.s, 0.12 * gf.s, 0.02), clayMat(gf.rib, 0.76));
      r1.position.y = 0.34 * gf.s;
      const r2 = new THREE.Mesh(roundedBoxGeo(0.12 * gf.s, 0.64 * gf.s, 0.76 * gf.s, 0.02), clayMat(gf.rib, 0.76));
      r2.position.y = 0.34 * gf.s;
      gg.add(box, lid, r1, r2);
      this.house.add(this.regPart(gg, 0.34 + gi * 0.06, 0.36, 'pop'));
    });

    const balloonSpots = [[4.4, -2.2], [-4.5, 1.4], [2.4, 4.4]];
    const bCols = [0xF2B6C6, 0xF2C866, 0x9DC3E0, 0x7FB7A8];
    balloonSpots.forEach(([bx, bz], bi) => {
      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.24, 12), clayMat(0xFAF3E6, 0.86));
      pot.position.y = 0.12;
      bg.add(pot);
      for (let k = 0; k < 3; k++) {
        const ang = (k / 3) * Math.PI * 2 + bi;
        const h = 1.45 + k * 0.26;
        const ox = Math.cos(ang) * 0.22;
        const oz = Math.sin(ang) * 0.22;
        const str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, h, 6), clayMat(0xD8CFC2, 0.9));
        str.position.set(ox * 0.5, h * 0.5, oz * 0.5);
        const bal = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), clayMat(bCols[(bi + k) % bCols.length], 0.72));
        bal.scale.set(0.92, 1.15, 0.92);
        bal.position.set(ox, h + 0.12, oz);
        bg.add(str, bal);
      }
      this.house.add(this.regPart(bg, 0.38 + bi * 0.05, 0.40, 'rise'));
    });

    // 4. 西南角票根亭（领取 NO.00xxxx 专属编号 + 抽卡券）
    const booth = new THREE.Group();
    booth.position.set(-5.1, 0, 3.8);
    booth.rotation.y = 0.45;
    const bBody = new THREE.Mesh(roundedBoxGeo(1.75, 1.45, 1.25, 0.14), clayMat(0xFAF3E6, 0.86));
    bBody.position.y = 0.72;
    const bRoof = new THREE.Mesh(roundedBoxGeo(2.05, 0.20, 1.50, 0.06), clayMat(0xE0675A, 0.84));
    bRoof.position.y = 1.50;
    const serialTxt = this.playerStore?.profile?.serialNo || '点此领编号';
    const bTex = makeSignTex([serialTxt, '九周年纪念票根亭'], {
      w: 400, h: 170, bg: '#FFF8EA', fg: '#C94D40', border: '#E0675A', fs: 42, fs2: 24, radius: 14,
    });
    const bSign = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.60), new THREE.MeshBasicMaterial({ map: bTex, toneMapped: false }));
    bSign.position.set(0, 0.88, 0.65);
    bSign.userData.plazaAction = 'ticket_booth';
    this.ticketBoardFace = bSign;
    booth.add(bBody, bRoof, bSign);
    this.clickables.push(bSign);
    this.house.add(this.regPart(booth, 0.42, 0.44, 'pop'));

    // 5. 北侧 2017 初心长凳
    const bench = new THREE.Group();
    bench.position.set(0, 0, -5.8);
    const seat = new THREE.Mesh(roundedBoxGeo(1.85, 0.12, 0.54, 0.05), clayMat(0xC99A6B, 0.86));
    seat.position.y = 0.44;
    const back = new THREE.Mesh(roundedBoxGeo(1.85, 0.42, 0.10, 0.04), clayMat(0xC99A6B, 0.86));
    back.position.set(0, 0.68, -0.22);
    [-0.72, 0.72].forEach((lx) => {
      const leg = new THREE.Mesh(roundedBoxGeo(0.12, 0.42, 0.46, 0.04), clayMat(0x8A6A52, 0.88));
      leg.position.set(lx, 0.21, 0);
      bench.add(leg);
    });
    const benchBoard = makeSignBoard(['2017.08', '上海集结 · 初心长凳'], {
      w: 1.35, h: 0.56, postH: 0.44, fs: 30, fs2: 20,
    });
    benchBoard.position.set(1.45, 0, 0.2);
    benchBoard.rotation.y = -0.22;
    const benchHit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 1.2), new THREE.MeshBasicMaterial({ visible: false }));
    benchHit.position.y = 0.7;
    benchHit.userData.plazaAction = 'origin_bench';
    bench.add(seat, back, benchBoard, benchHit);
    this.clickables.push(benchHit);
    this.house.add(this.regPart(bench, 0.48, 0.42, 'pop'));

    // 整座扭蛋塔隐形大点击热区
    this.bodyHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.05, 2.05, 5.4, 18),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.bodyHit.position.set(0, 2.7, 0);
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
      const targetH = 1.68;
      const sc = targetH / maxDim;
      model.scale.setScalar(sc);
      model.position.set(-center.x * sc, -box.min.y * sc - 0.04, -center.z * sc);

      if (this.lionFallback) {
        this.lionFallback.visible = false;
      }
      this.lionGroup.add(model);
    } catch (_) {
      // 保留占位小狮子模型
    }
  }

  triggerShootSpin() {
    this.crankSpinTime = 1.1;
    this.lionCheerTime = 1.4;
    this.hoverBounce = 0.9;
    sfx.cheer?.();
    if (this.onShootDraw) {
      setTimeout(() => this.onShootDraw(), 420);
    } else if (this.onInspectMachine) {
      setTimeout(() => this.onInspectMachine(), 420);
    }
  }

  triggerBuild() {
    if (this.state === 'building' || this.state === 'ready') return;
    this.state = 'building';
    this.buildTime = 0;
    this.syncColliders(true);
    if (this.portalArrow) this.portalArrow.visible = false;
    this.buildParts.forEach((p) => {
      p.obj.visible = true;
      p.obj.scale.set(0.001, 0.001, 0.001);
      p.played = false;
    });
    sfx.rise?.();
  }

  triggerCollapse() {}

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.state = 'dormant';
    this.triggerBuild();
  }

  forceBuilt() {
    this.state = 'ready';
    this.syncColliders(true);
    if (this.portalArrow) this.portalArrow.visible = false;
    this.buildParts.forEach((p) => {
      p.obj.visible = true;
      p.obj.scale.copy(p.restScale);
      p.obj.position.copy(p.restPos);
      p.played = true;
    });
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
        html: `<b>${standeeChar.name}（${standeeChar.grade}）</b>已收录至中央星光广场混池扭蛋机！点击扭蛋机或对着底座小球门踢出一脚，即可体验 <b>盲盒拆包 + 伪3D 视差卡片</b>！`,
        hint: '点击继续漫步 ▼',
      });
      return true;
    }

    const act = hitObj?.userData?.plazaAction;
    if (act === 'ticket_booth') {
      sfx.treasure?.();
      playerStore.ensureSerialNumber().then(async (serial) => {
        const bonus = await playerStore.grantMilestoneTicket('ticket_booth_claim', 1);
        if (this.ticketBoardFace) {
          this.ticketBoardFace.material.map = makeSignTex([serial, '九周年纪念票根已领 ✓'], {
            w: 400, h: 170, bg: '#FFF8EA', fg: '#C94D40', border: '#E0675A', fs: 42, fs2: 22, radius: 14,
          });
          this.ticketBoardFace.material.needsUpdate = true;
        }
        getStoryDialogueUI().showDialogue({
          speaker: '星光广场 · 票根亭',
          speakerColor: '#C94D40',
          html: `恭喜领取你的全球唯一九周年纪念编号 <b>${serial}</b>！${bonus ? '<br/>同时获赠 <b>+1 张抽卡券</b>，快去对着扭蛋塔小球门射门抽卡吧！' : '<br/>专属身份卡已妥善保存在右下角小背包中。'}`,
          hint: '点击继续漫步 ▼',
        });
      });
      return true;
    }

    if (act === 'origin_bench') {
      sfx.pop?.(1);
      getStoryDialogueUI().showDialogue({
        speaker: '2017.08 · 初心长凳',
        speakerColor: '#8A6A52',
        html: '一切从这里开始：2017 年 8 月首批 2009 级小将集结上海，同年 9 月武磊个人出资 5 万元接力支持，开启九年走南闯北的梦想征程。',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }

    // 默认点击扭蛋塔：进入特写或直接打开混池抽卡
    this.hoverBounce = 1.0;
    this.crankSpinTime = 0.8;
    sfx.boing?.(2);
    if (this.onInspectMachine) this.onInspectMachine();
    return true;
  }

  getCloseupCamera({ zoomMul = 1.0, pitchOffsetDeg = 0 } = {}) {
    return {
      target: new THREE.Vector3(this.cx, 2.35 * this.scale, this.cz),
      pitchDeg: THREE.MathUtils.clamp(24 + pitchOffsetDeg, 14, 42),
      yawDeg: -32,
      zoom: THREE.MathUtils.clamp(1.38 * zoomMul, 1.05, 2.0),
      damp: 6.5,
    };
  }

  update(dt, activeChar) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.syncColliders(this.state === 'building' || this.state === 'ready');

    if (this.portalArrow && this.state === 'dormant') {
      this.portalArrow.visible = true;
      this.portalArrow.position.y = 1.25 + Math.sin(this.time * 3.2) * 0.14;
    }

    if (this.state === 'building') {
      this.buildTime += dt * this.buildSpeed;
      let allDone = true;
      this.buildParts.forEach((p, idx) => {
        const local = (this.buildTime - p.delay) / p.duration;
        if (local <= 0) {
          allDone = false;
          p.obj.scale.set(0.001, 0.001, 0.001);
        } else if (local < 1) {
          allDone = false;
          if (!p.played) {
            p.played = true;
            if (idx % 2 === 0) sfx.pop?.(idx);
            else sfx.clack?.(idx);
          }
          const e = easeOutBack(local);
          if (p.mode === 'rise') {
            p.obj.scale.set(p.restScale.x, Math.max(0.01, p.restScale.y * e), p.restScale.z);
            p.obj.position.y = p.restPos.y - (1 - Math.min(1, local)) * 0.42;
          } else {
            const s = Math.max(0.01, e);
            p.obj.scale.set(p.restScale.x * s, p.restScale.y * s, p.restScale.z * s);
          }
        } else {
          p.obj.scale.copy(p.restScale);
          p.obj.position.copy(p.restPos);
        }
      });
      if (allDone) this.state = 'ready';
    }

    if (this.hoverBounce > 0) {
      this.hoverBounce = Math.max(0, this.hoverBounce - dt * 3.2);
      const sq = Math.sin((1 - this.hoverBounce) * Math.PI * 2.5) * this.hoverBounce * 0.065;
      this.house.scale.set(this.scale * (1 + sq), this.scale * (1 - sq), this.scale * (1 + sq));
    } else {
      this.house.scale.setScalar(this.scale);
    }

    // 摇柄转动与胶囊舱内轻微翻滚
    if (this.crankGroup) {
      if (this.crankSpinTime > 0) {
        this.crankSpinTime = Math.max(0, this.crankSpinTime - dt);
        this.crankGroup.rotation.x += dt * 11.5;
      } else {
        this.crankGroup.rotation.x += dt * 0.35;
      }
    }

    const shake = this.crankSpinTime > 0 ? 0.14 : 0.035;
    this.capsules.forEach((cg) => {
      const b = cg.userData.base;
      const ph = cg.userData.phase;
      cg.position.set(
        b.x + Math.sin(this.time * 2.4 + ph) * shake,
        b.y + Math.cos(this.time * 2.9 + ph) * shake,
        b.z + Math.sin(this.time * 2.1 + ph * 1.3) * shake
      );
      cg.rotation.x += dt * (this.crankSpinTime > 0 ? 4.5 : 0.45);
      cg.rotation.y += dt * (this.crankSpinTime > 0 ? 3.8 : 0.35);
    });

    // 塔顶 3D 狮子微微转头看向玩家，射门时上下欢呼点头！
    if (this.lionGroup) {
      if (activeChar) {
        const dx = activeChar.position.x - this.cx;
        const dz = activeChar.position.z - this.cz;
        const targetAng = Math.atan2(dx, dz) - this.towerFaceYaw;
        this.lionGroup.rotation.y = Math.sin(targetAng) * 0.42;
      }
      if (this.lionCheerTime > 0) {
        this.lionCheerTime = Math.max(0, this.lionCheerTime - dt);
        this.lionGroup.position.y = 4.96 + Math.abs(Math.sin(this.time * 12)) * 0.24;
      } else {
        this.lionGroup.position.y = 4.96 + Math.sin(this.time * 2.2) * 0.035;
      }
    }

    // 立卡微摇呼吸
    this.standees.forEach((st) => {
      st.rotation.z = Math.sin(this.time * 1.4 + st.userData.phase) * 0.035;
    });

    return null;
  }
}
