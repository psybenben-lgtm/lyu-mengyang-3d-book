// ============================================================================
// 同行者大道 · 十周年品牌 VI 展区（brandPlazaScene.js）
// 拆件融合自 12.7 品牌区域参考：
//   - 彻底去除 11.8×11.8 方形大底板与面向主路的封闭硬围栏！自然落于 districtGrounds 暖沙软垫
//   - 4 座可交互快闪品牌摊位（能量水站 / 营养加油箱 / 科技拍照框 / 绿茵装备亭）
//   - 2017–2026 踩亮音阶陪伴石步道（踩踏或点击奏响音阶并联动摊位弹跳！）
//   - 后侧原木露台（5.4×2.0u）+ 十周年画师木画架（3 张 VI 手稿翻页）+ 正红/青绿软胶双狮雕塑
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignTex,
  makeCrayonPadSprite, makePortalArrow, CartridgeAnimator, registerGrowSteps,
} from './clayHelpers.js';
import {
  buildEnergyWaterCartProp, buildNutritionSupplyBoxProp,
  buildTechPhotoFrameBoothProp, buildGearPopUpKioskProp,
  buildArtistEaselProp, buildLionMascotProp,
} from './brand/brandProps.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

const YEARS_META = [
  { y: '2017', col: 0xF0A091 },
  { y: '2018', col: 0xF5DD9D },
  { y: '2019', col: 0xF5DD9D },
  { y: '2020', col: 0xF5DD9D },
  { y: '2021', col: 0xF5DD9D },
  { y: '2022', col: 0xF5DD9D },
  { y: '2023', col: 0xE9B49A },
  { y: '2024', col: 0xE9B49A },
  { y: '2025', col: 0xF2C866 },
  { y: '2026', col: 0x9DC3E0 },
];

export class BrandPlazaScene {
  constructor(scene, world, cx = 16.4, cz = 16.8, { rotDeg = -38, scale = 1.0, buildSpeed = 1.0 } = {}) {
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
    this.tiles = [];
    this.booths = {};
    this.easel = null;
    this.lions = [];
    this.clickables = [];
    this.portalArrow = null;
    this.portalHit = null;

    this.colliders = [
      { x: cx, z: cz, r: 1.55 * scale, enabled: false, lx: 0, lz: -2.45 },
      { x: cx, z: cz, r: 0.95 * scale, enabled: false, lx: -2.95, lz: 1.85 },
      { x: cx, z: cz, r: 0.95 * scale, enabled: false, lx: 2.95, lz: 1.75 },
    ];
    this.colliders.forEach((c) => world?.circles?.push(c));
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, 4.4).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.3 * this.scale, this.cz);
  }

  syncColliders(enabled) {
    this.colliders.forEach((c, idx) => {
      const wp = new THREE.Vector3(c.lx * this.scale, 0, c.lz * this.scale)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
      c.x = this.cx + wp.x;
      c.z = this.cz + wp.z;
      c.r = (idx === 0 ? 1.55 : 0.95) * this.scale;
      c.enabled = enabled;
    });
  }

  async init() {
    // 柔边暖沙蜡笔软垫（非实体方底板，自动融入 districtGrounds）
    this.root.add(makeCrayonPadSprite(5.2, '#EFE6D2', 505));

    this.portalArrow = makePortalArrow(1.25);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 2.2, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.0;
    this.root.add(this.portalHit);

    // 1. 后侧紧凑木露台（5.4 × 2.0u，绝无 >8u 大方底板！）+ 十周年 VI 画架 + 软胶双狮
    const deckGroup = new THREE.Group();
    deckGroup.position.set(0, 0, -2.45);
    deckGroup.userData.growStep = 0;
    const deckPad = new THREE.Mesh(roundedBoxGeo(5.45, 0.14, 2.05, 0.06), clayMat(0xC59B6D, 0.86));
    deckPad.position.y = 0.07;
    const deckStep = new THREE.Mesh(roundedBoxGeo(1.85, 0.08, 0.34, 0.03), clayMat(0xB88E61, 0.86));
    deckStep.position.set(0, 0.04, 1.15);
    deckGroup.add(deckPad, deckStep);
    this.house.add(deckGroup);

    this.easel = buildArtistEaselProp();
    this.easel.position.set(0, 0.14, -2.62);
    this.easel.userData.growStep = 1;
    this.house.add(this.easel);
    this.clickables.push(this.easel.userData.hitMesh);

    const lionA = buildLionMascotProp('A');
    lionA.position.set(-1.82, 0.14, -2.35);
    lionA.rotation.y = 0.28;
    lionA.userData.growStep = 1;
    const lionB = buildLionMascotProp('B');
    lionB.position.set(1.82, 0.14, -2.35);
    lionB.rotation.y = -0.28;
    lionB.userData.growStep = 1;
    this.lions.push(lionA, lionB);
    this.house.add(lionA, lionB);
    this.clickables.push(lionA.userData.hitMesh, lionB.userData.hitMesh);

    // 2. 中轴 2017–2026 陪伴石音阶踏石步道（10 块圆润暖石，从正面 +Z 延伸至木露台前）
    const pathGrp = new THREE.Group();
    pathGrp.userData.growStep = 2;
    YEARS_META.forEach((meta, i) => {
      const x = (i % 2 === 0 ? -0.46 : 0.46);
      const z = 3.18 - i * 0.47;
      const mat = new THREE.MeshStandardMaterial({
        color: meta.col, emissive: 0x000000, roughness: 0.82, metalness: 0.0,
      });
      const stone = new THREE.Mesh(roundedBoxGeo(0.76, 0.10, 0.42, 0.045), mat);
      stone.position.set(x, 0.05, z);
      const tex = makeSignTex([meta.y], {
        w: 160, h: 96, bg: '#FFF9EC', fg: '#3A2E24', border: '#D9C39E', fs: 44, radius: 14,
      });
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(0.64, 0.32),
        new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 })
      );
      face.rotation.x = -Math.PI / 2;
      face.position.y = 0.058;
      face.userData.brandAction = 'stepping_stone';
      face.userData.stoneIdx = i;
      stone.add(face);
      pathGrp.add(stone);
      this.clickables.push(face);
      this.tiles.push({ mesh: stone, mat, lit: false, litCol: meta.col, lx: x, lz: z, idx: i, year: meta.y });
    });
    this.house.add(pathGrp);

    // 3. 四座同行者快闪品牌摊位（左右对称敞开迎客，绝无前方封闭围栏）
    const waterCart = buildEnergyWaterCartProp();
    waterCart.position.set(-2.90, 0, 1.90);
    waterCart.rotation.y = 0.48;
    waterCart.userData.growStep = 3;

    const nutritionBox = buildNutritionSupplyBoxProp();
    nutritionBox.position.set(2.90, 0, 1.80);
    nutritionBox.rotation.y = -0.48;
    nutritionBox.userData.growStep = 3;

    const photoBooth = buildTechPhotoFrameBoothProp();
    photoBooth.position.set(-3.05, 0, -0.35);
    photoBooth.rotation.y = 0.34;
    photoBooth.userData.growStep = 4;

    const gearKiosk = buildGearPopUpKioskProp();
    gearKiosk.position.set(3.05, 0, -0.35);
    gearKiosk.rotation.y = -0.40;
    gearKiosk.userData.growStep = 4;

    this.booths = { waterCart, nutritionBox, photoBooth, gearKiosk };
    this.house.add(waterCart, nutritionBox, photoBooth, gearKiosk);
    this.clickables.push(
      waterCart.userData.hitMesh,
      nutritionBox.userData.hitMesh,
      photoBooth.userData.hitMesh,
      gearKiosk.userData.hitMesh
    );

    // 4. 仅在后方两角点缀两只低矮圆角木花箱作自然背衬（绝不遮挡正面视线）
    const planters = new THREE.Group();
    planters.userData.growStep = 5;
    [-3.15, 3.15].forEach((px, idx) => {
      const pg = new THREE.Group();
      pg.position.set(px, 0, -3.05);
      pg.rotation.y = idx === 0 ? 0.35 : -0.35;
      const box = new THREE.Mesh(roundedBoxGeo(1.18, 0.34, 0.46, 0.06), clayMat(0xDDBF98, 0.86));
      box.position.y = 0.17;
      pg.add(box);
      [-0.32, 0, 0.32].forEach((bx, bi) => {
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), clayMat(bi % 2 ? 0x8DB07A : 0xA4BE8E, 0.86));
        bush.position.set(bx, 0.42, 0);
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), clayMat(bi === 1 ? 0xF2C866 : 0xF2B6C6, 0.80));
        fl.position.set(bx, 0.62, 0.04);
        pg.add(bush, fl);
      });
      planters.add(pg);
    });
    this.house.add(planters);

    registerGrowSteps(this.anim, this.house, { stepInterval: 0.08, landmarkMaxStep: 1 });
  }

  lightStone(idx) {
    const t = this.tiles[idx];
    if (!t) return;
    t.lit = true;
    t.mat.color.setHex(t.litCol);
    t.mat.emissive.setHex(t.litCol);
    t.mat.emissiveIntensity = 0.32;
    t.mesh.position.y = 0.08;
    sfx.tileNote?.(idx);
    if (idx <= 2) this.booths.waterCart?.userData?.trigger?.();
    else if (idx <= 5) this.booths.nutritionBox?.userData?.trigger?.();
    else if (idx <= 7) this.booths.photoBooth?.userData?.trigger?.();
    else this.booths.gearKiosk?.userData?.trigger?.();
  }

  lightAllTiles() {
    this.tiles.forEach((t, i) => {
      setTimeout(() => this.lightStone(i), i * 85);
    });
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

  handleClick(hitObj) {
    if (this.state === 'dormant') {
      this.triggerBuild();
      return true;
    }
    const act = hitObj?.userData?.brandAction;
    if (act === 'easel') {
      const title = this.easel?.userData?.nextSketch?.() || '十周年 VI 手稿';
      sfx.pop?.(2);
      getStoryDialogueUI().showDialogue({
        speaker: '十周年画师木画架',
        speakerColor: '#C88928',
        html: `已翻至 <b>${title}</b>！点击木画架可循环翻阅 3 套十周年视觉探索手稿。`,
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    if (act === 'lion_a' || act === 'lion_b') {
      const lion = act === 'lion_a' ? this.lions[0] : this.lions[1];
      lion?.userData?.triggerHappy?.();
      sfx.cheer?.();
      getStoryDialogueUI().showDialogue({
        speaker: act === 'lion_a' ? '醒狮款 A · 正红吉祥物' : '潮玩款 B · 青绿吉祥物',
        speakerColor: act === 'lion_a' ? '#D95343' : '#548C7E',
        html: '小狮子开心地朝你点头摇尾巴！十周年吉祥物双款原型都在同行者大道等你打卡合影。',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    if (act === 'booth_water') {
      this.booths.waterCart?.userData?.trigger?.();
      sfx.pop?.(1);
      getStoryDialogueUI().showDialogue({
        speaker: '运动能量补给水站车 · 品牌位 A',
        speakerColor: '#5B8FAE',
        html: '为绿茵奔跑的小将送上清凉能量！同行者大道四座快闪摊位已为十周年品牌合作伙伴预留专属展陈空间。',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    if (act === 'booth_nutrition') {
      this.booths.nutritionBox?.userData?.trigger?.();
      sfx.pop?.(2);
      getStoryDialogueUI().showDialogue({
        speaker: '青训营养加油箱 · 品牌位 B',
        speakerColor: '#C88928',
        html: '牛奶、鲜果与满满元气——守护中国足球小将从 2017 到 2027 茁壮成长！',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    if (act === 'booth_photo') {
      this.booths.photoBooth?.userData?.trigger?.();
      sfx.clack?.(3);
      getStoryDialogueUI().showDialogue({
        speaker: '科技影像打卡框 · 品牌位 C',
        speakerColor: '#4A6B94',
        html: '咔嚓！三脚架迷你相机闪光定格你在十周年探索乐园的精彩瞬间！',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    if (act === 'booth_gear') {
      this.booths.gearKiosk?.userData?.trigger?.();
      sfx.pop?.(3);
      getStoryDialogueUI().showDialogue({
        speaker: '绿茵装备纪念亭 · 品牌位 D',
        speakerColor: '#638F5A',
        html: '橱窗里的软胶金靴轻轻旋转——致敬每一位在绿茵场挥洒汗水的小将！',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    if (act === 'stepping_stone') {
      this.lightStone(hitObj.userData.stoneIdx ?? 0);
      return true;
    }

    this.lightAllTiles();
    this.lions.forEach((l) => l.userData?.triggerHappy?.());
    getStoryDialogueUI().showDialogue({
      speaker: '同行者大道 · 十周年品牌 VI 展区',
      speakerColor: '#B88435',
      html: '踩过 <b>2017–2026 陪伴石音阶步道</b>，点亮四座同行者快闪小摊；后方原木露台还有可翻页的 <b>十周年画师木画架</b> 与会摇尾巴的 <b>软胶双狮雕塑</b>！',
      hint: '点击继续漫步 ▼',
    });
    return true;
  }

  update(dt, activeChar) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    this.syncColliders(this.state === 'building' || this.state === 'ready');
    this.anim.step(dt, (i) => sfx.pop?.(i));

    Object.values(this.booths).forEach((b) => b?.userData?.update?.(dt, this.time));
    this.easel?.userData?.update?.(dt, this.time);
    this.lions.forEach((l) => l?.userData?.update?.(dt, this.time));

    if (activeChar && this.state === 'ready') {
      const localPos = this.root.worldToLocal(activeChar.position.clone());
      this.tiles.forEach((t) => {
        if (!t.lit && Math.hypot(localPos.x - t.lx, localPos.z - t.lz) < 0.65) {
          this.lightStone(t.idx);
        }
      });
    }
    return null;
  }
}
