// ============================================================================
// 奖杯同行展示区（trophyGalleryScene.js）
// 加载 `trophy_gallery_yougeng.glb` 并在运行时完成布局重塑：
//   - 移除左右两侧旧展台（Yougeng_MiniCourt_Zone 与 Yougeng_CoCreation_Salon）
//   - 按人物比例适度放大主殿堂、主奖杯与六座侧翼奖杯，并重新拉开弧形间距
//   - 前场补充圆润粘土风喷泉（含水波涟漪与水珠动画）、对称花坛、灌木与小花团、双长椅
// ============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { makePortalArrow } from './clayHelpers.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

const TROPHY_GLB_URL = './models/trophy_gallery_yougeng.glb';

const OVERVIEW_KEEP_PREFIXES = [
  'Terrain_Base',
  'Museum_GalleryWall',
  'Hero_WorldCup_2034',
  'Walkway_CentralAxis',
  'Honor_FountainPlaza',
  'OliveTree_',
  'Cypress_',
  'Planter_',
];

const REMOVED_NODE_NAMES = new Set([
  'Yougeng_MiniCourt_Zone',
  'Yougeng_CoCreation_Salon',
]);

function makeGoldenGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 126);
  g.addColorStop(0.0, 'rgba(255, 236, 148, 0.92)');
  g.addColorStop(0.28, 'rgba(255, 206, 84, 0.56)');
  g.addColorStop(0.60, 'rgba(255, 190, 56, 0.16)');
  g.addColorStop(1.0, 'rgba(255, 190, 56, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const CLICK_CLIPS = [
  {
    match: /^Hero_WorldCup_2034/,
    clip: 'celebrate',
    title: '2034 奖杯同行 · 荣耀主杯',
    text: '历年荣耀在此汇聚，致敬所有并肩前行的同行伙伴与热爱足球的你。',
  },
];

// 手工微缩粘土风小花团构造器
function makeFlowerCluster(count = 7, spread = 0.42, seed = 1, matCache) {
  const g = new THREE.Group();
  let s = seed * 16807;
  const rand = () => { s = (s * 48271) % 2147483647; return (s - 1) / 2147483646; };

  const petalPalette = [0xFFF4D6, 0xF5B5BC, 0xA8CFE8, 0xF4D57A, 0xEFA08B];
  const stemGeo = new THREE.CylinderGeometry(0.022, 0.032, 0.24, 6);
  const leafGeo = new THREE.SphereGeometry(0.095, 8, 6);
  leafGeo.scale(1.2, 0.42, 0.85);
  const petalGeo = new THREE.SphereGeometry(0.072, 8, 6);
  petalGeo.scale(1, 0.52, 1);
  const centerGeo = new THREE.SphereGeometry(0.056, 8, 6);

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rand() * 0.6;
    const r = rand() * spread;
    const fx = Math.cos(a) * r;
    const fz = Math.sin(a) * r;
    const h = 0.16 + rand() * 0.18;

    const fg = new THREE.Group();
    fg.position.set(fx, 0, fz);
    fg.rotation.y = rand() * Math.PI * 2;

    const stem = new THREE.Mesh(stemGeo, matCache.stem);
    stem.scale.y = h / 0.24;
    stem.position.y = h * 0.5;
    fg.add(stem);

    const leaf = new THREE.Mesh(leafGeo, matCache.leafLight);
    leaf.position.set(0.06, 0.05, 0);
    leaf.rotation.z = -0.35;
    fg.add(leaf);

    const pMat = matCache.petals[Math.floor(rand() * matCache.petals.length)];
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      const pm = new THREE.Mesh(petalGeo, pMat);
      pm.position.set(Math.cos(pa) * 0.078, h + 0.015, Math.sin(pa) * 0.078);
      fg.add(pm);
    }
    const ctr = new THREE.Mesh(centerGeo, matCache.flowerCenter);
    ctr.position.y = h + 0.032;
    fg.add(ctr);

    fg.castShadow = true;
    fg.userData = { baseRotZ: (rand() - 0.5) * 0.06, phase: rand() * Math.PI * 2 };
    g.add(fg);
  }
  // 回填外层材质表方便复用
  void petalPalette;
  return g;
}

// 圆润层叠灌木团
function makeShrubGroup(blobs, matCache) {
  const g = new THREE.Group();
  blobs.forEach(([x, y, z, rx, ry, rz, shade]) => {
    const geo = new THREE.SphereGeometry(1, 14, 12);
    const mat = shade === 0 ? matCache.leafLight : shade === 1 ? matCache.leafMid : matCache.leafDeep;
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });
  return g;
}

// 构建前场喷泉与对称花坛灌木小花团（置于 GLB raw 局部坐标，y = 0.28 为砂地表面）
function buildForecourtDecor() {
  const root = new THREE.Group();
  root.name = 'Honor_FountainPlaza';
  root.position.set(0, 0.28, 0);

  const clay = (hex, rough = 0.88, metal = 0.0, extra = {}) => new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness: rough,
    metalness: metal,
    ...extra,
  });

  const matCache = {
    cream: clay(0xF5ECDA, 0.86),
    sand: clay(0xE6D5B4, 0.90),
    slateBlue: clay(0x6D95B5, 0.78),
    gold: clay(0xF3C24A, 0.36, 0.42, { emissive: new THREE.Color(0xE8A628), emissiveIntensity: 0.14 }),
    water: clay(0x6EB7D4, 0.20, 0.04, { transparent: true, opacity: 0.90, emissive: new THREE.Color(0x5CA9C7), emissiveIntensity: 0.14 }),
    waterFoam: new THREE.MeshBasicMaterial({ color: 0xF2FCFF, transparent: true, opacity: 0.88, depthWrite: false }),
    turf: clay(0xB8CE9B, 0.93),
    stem: clay(0x7DA36B, 0.90),
    leafLight: clay(0xB7CFA0, 0.90),
    leafMid: clay(0x98B884, 0.91),
    leafDeep: clay(0x80A36E, 0.92),
    flowerCenter: clay(0xF2BD54, 0.84),
    petals: [
      clay(0xFFF6DE, 0.84),
      clay(0xF5B5BE, 0.84),
      clay(0xA8CFE8, 0.84),
      clay(0xF4D47A, 0.84),
      clay(0xEFA08B, 0.84),
    ],
  };

  const flowerClusters = [];
  const ripples = [];
  const droplets = [];

  // ---- 1. 中轴圆形层叠喷泉 (x = 0, z = 4.35) ----
  const fountain = new THREE.Group();
  fountain.name = 'Courtyard_Fountain';
  fountain.position.set(0, 0, 4.35);

  const apron = new THREE.Mesh(new THREE.CylinderGeometry(2.12, 2.20, 0.07, 40), matCache.sand);
  apron.position.y = 0.035;
  apron.receiveShadow = true;
  fountain.add(apron);

  const outerWall = new THREE.Mesh(new THREE.CylinderGeometry(1.74, 1.82, 0.38, 40), matCache.cream);
  outerWall.position.y = 0.22;
  outerWall.castShadow = true;
  outerWall.receiveShadow = true;
  fountain.add(outerWall);

  const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.14, 14, 44), matCache.cream);
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = 0.45;
  rimTorus.castShadow = true;
  rimTorus.receiveShadow = true;
  fountain.add(rimTorus);

  const blueBand = new THREE.Mesh(new THREE.TorusGeometry(1.77, 0.048, 10, 44), matCache.slateBlue);
  blueBand.rotation.x = Math.PI / 2;
  blueBand.position.y = 0.30;
  fountain.add(blueBand);

  const waterPool = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.56, 0.04, 36), matCache.water);
  waterPool.position.y = 0.43;
  waterPool.receiveShadow = true;
  fountain.add(waterPool);

  // 2 圈扩散水波涟漪
  for (let i = 0; i < 2; i++) {
    const rm = new THREE.Mesh(new THREE.RingGeometry(0.40, 0.47, 36), matCache.waterFoam.clone());
    rm.rotation.x = -Math.PI / 2;
    rm.position.y = 0.46;
    rm.userData = { phase: i * 0.5 };
    fountain.add(rm);
    ripples.push(rm);
  }

  // 中心立柱 + 上层水钵 + 金色小足球顶饰
  const stemPed = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.38, 0.58, 24), matCache.cream);
  stemPed.position.y = 0.64;
  stemPed.castShadow = true;
  stemPed.receiveShadow = true;
  fountain.add(stemPed);

  const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.40, 0.24, 30), matCache.cream);
  upperBowl.position.y = 0.96;
  upperBowl.castShadow = true;
  upperBowl.receiveShadow = true;
  fountain.add(upperBowl);

  const upperRim = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.068, 12, 32), matCache.slateBlue);
  upperRim.rotation.x = Math.PI / 2;
  upperRim.position.y = 1.07;
  fountain.add(upperRim);

  const upperWater = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.04, 28), matCache.water);
  upperWater.position.y = 1.085;
  fountain.add(upperWater);

  const finialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.26, 18), matCache.cream);
  finialBase.position.y = 1.15;
  fountain.add(finialBase);

  const finialBall = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14), matCache.gold);
  finialBall.position.y = 1.38;
  finialBall.castShadow = true;
  fountain.add(finialBall);

  // 8 颗柔美抛物水珠（从上层水钵落向下池）
  const dropGeo = new THREE.SphereGeometry(0.055, 8, 6);
  for (let i = 0; i < 8; i++) {
    const dm = new THREE.Mesh(dropGeo, matCache.waterFoam);
    dm.userData = { angle: (i / 8) * Math.PI * 2, phase: i * 0.125 };
    fountain.add(dm);
    droplets.push(dm);
  }
  root.add(fountain);

  // ---- 2. 左右对称弧形花坛（灌木 + 丰富小花团） ----
  for (const side of [-1, 1]) {
    const bed = new THREE.Group();
    bed.position.set(side * 4.85, 0, 4.15);
    bed.rotation.y = side * 0.16;

    const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.88, 0.14, 28), matCache.cream);
    stoneBase.scale.set(1.22, 1, 0.80);
    stoneBase.position.y = 0.07;
    stoneBase.castShadow = true;
    stoneBase.receiveShadow = true;
    bed.add(stoneBase);

    const turfTop = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.68, 0.08, 28), matCache.turf);
    turfTop.scale.set(1.22, 1, 0.80);
    turfTop.position.y = 0.15;
    turfTop.receiveShadow = true;
    bed.add(turfTop);

    // 后缘高低错落的圆润灌木
    const shrub = makeShrubGroup([
      [-0.85 * side, 0.44, -0.58, 0.56, 0.44, 0.50, 1],
      [-0.18 * side, 0.54, -0.68, 0.66, 0.54, 0.56, 2],
      [0.56 * side, 0.42, -0.52, 0.50, 0.40, 0.46, 0],
      [1.18 * side, 0.34, -0.18, 0.38, 0.30, 0.36, 1],
    ], matCache);
    bed.add(shrub);

    // 3 簇小花团填满前景
    const fc1 = makeFlowerCluster(8, 0.54, side > 0 ? 11 : 23, matCache);
    fc1.position.set(-0.92 * side, 0.17, 0.28);
    bed.add(fc1);

    const fc2 = makeFlowerCluster(9, 0.58, side > 0 ? 37 : 41, matCache);
    fc2.position.set(0.08 * side, 0.17, 0.36);
    bed.add(fc2);

    const fc3 = makeFlowerCluster(7, 0.46, side > 0 ? 53 : 61, matCache);
    fc3.position.set(1.06 * side, 0.17, 0.24);
    bed.add(fc3);

    flowerClusters.push(fc1, fc2, fc3);
    root.add(bed);
  }

  // ---- 3. 喷泉四角点缀迷你灌木花簇 ----
  const cornerSpots = [
    [-2.25, 5.55, 71],
    [2.25, 5.55, 79],
    [-2.35, 2.85, 83],
    [2.35, 2.85, 89],
  ];
  for (const [cx, cz, seed] of cornerSpots) {
    const tuft = new THREE.Group();
    tuft.position.set(cx, 0, cz);
    const bush = makeShrubGroup([
      [0, 0.26, 0, 0.36, 0.28, 0.34, 1],
      [0.24, 0.20, 0.14, 0.24, 0.20, 0.24, 0],
    ], matCache);
    tuft.add(bush);
    const fc = makeFlowerCluster(5, 0.32, seed, matCache);
    fc.position.set(-0.18, 0.02, 0.24);
    tuft.add(fc);
    flowerClusters.push(fc);
    root.add(tuft);
  }

  return { root, ripples, droplets, flowerClusters };
}

export class TrophyGalleryScene {
  constructor(scene, world, cx = 11.2, cz = -2.4, { rotDeg = 6, scale = 1.0, buildSpeed = 1.0 } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.state = 'ready';
    this.time = 0;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.detailFactor = 1;
    this.detailNodes = [];
    this.clickables = [];
    this.studioSubProps = [];
    this.mixer = null;
    this.clipsByName = new Map();
    this.idleAction = null;
    this.currentOneShot = null;
    this.portalArrow = null;
    this.trophyGlowSprite = null;
    this.trophyLight = null;
    this.trophySparkles = [];
    this.goldMats = [];
    this.forecourt = null;

    // 碰撞体：主殿堂奖杯台 + 前场圆形喷泉
    this.colliders = [
      { x: cx, z: cz - 0.85 * scale, r: 1.05 * scale, enabled: true, lx: 0, lz: -0.85, lr: 1.05 },
      { x: cx, z: cz + 1.56 * scale, r: 0.80 * scale, enabled: true, lx: 0, lz: 1.56, lr: 0.80 },
    ];
    this.colliders.forEach((c) => world?.circles?.push(c));
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, 4.9 * this.scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.25 * this.scale, this.cz + 0.15);
  }

  syncColliders(enabled) {
    const cY = Math.cos(this.rotY);
    const sY = Math.sin(this.rotY);
    this.colliders.forEach((c) => {
      const rx = c.lx * this.scale;
      const rz = c.lz * this.scale;
      c.x = this.cx + rx * cY + rz * sY;
      c.z = this.cz - rx * sY + rz * cY;
      c.r = (c.lr ?? 1.9) * this.scale;
      c.enabled = enabled;
    });
  }

  async init() {
    this.portalArrow = makePortalArrow(1.2);
    this.portalArrow.visible = false;
    this.root.add(this.portalArrow);

    try {
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.loadAsync(TROPHY_GLB_URL);
      const raw = gltf.scene;

      // 移除「轻运动体验角」与「有梗的体育共创沙龙」两个旧展台
      for (const rmName of REMOVED_NODE_NAMES) {
        const node = raw.getObjectByName(rmName);
        if (node && node.parent) node.parent.remove(node);
      }

      raw.traverse((obj) => {
        if (!obj.isMesh) return;
        const old = obj.material;
        const mats = Array.isArray(old) ? old : [old];
        const nextMats = mats.map((m) => {
          if (!m) return m;
          const mName = (m.name || '').toLowerCase();
          if (m.map) {
            m.map.colorSpace = THREE.SRGBColorSpace;
            m.map.anisotropy = 8;
          }
          if (mName === 't_lawn') {
            return new THREE.MeshStandardMaterial({
              color: new THREE.Color(0xEDD79E),
              roughness: 0.96,
              metalness: 0.0,
              emissive: new THREE.Color(0x000000),
              emissiveIntensity: 0.0,
              side: m.side ?? THREE.FrontSide,
            });
          }
          if (mName === 't_cream' || mName === 'wc_cream' || mName === 'b_stone' || mName === 'flagstone_walkway_centralaxis') {
            return new THREE.MeshStandardMaterial({
              color: new THREE.Color(0xE2D0A4),
              roughness: 0.95,
              metalness: 0.0,
              emissive: new THREE.Color(0x000000),
              emissiveIntensity: 0.0,
              side: m.side ?? THREE.FrontSide,
            });
          }
          const isHeroGold = mName === 'wc_gold' || mName === 'wc_gold_hi';
          const isGold = isHeroGold || mName.includes('gold');
          const hasVC = Boolean(m.vertexColors || obj.geometry?.attributes?.color);
          const nextM = new THREE.MeshStandardMaterial({
            color: isHeroGold ? new THREE.Color(0xFFCD4C) : (m.color ? m.color.clone() : new THREE.Color(0xffffff)),
            map: m.map || null,
            vertexColors: hasVC,
            roughness: isHeroGold ? 0.28 : (isGold ? 0.38 : THREE.MathUtils.clamp(m.roughness ?? 0.84, 0.56, 0.90)),
            metalness: isHeroGold ? 0.48 : (isGold ? 0.38 : (m.metalness ? Math.min(m.metalness, 0.30) : 0.0)),
            emissive: isHeroGold
              ? new THREE.Color(0xFFB624)
              : (isGold ? new THREE.Color(0xE8A628) : (m.emissive ? m.emissive.clone() : new THREE.Color(0xfffaf0))),
            emissiveMap: m.map || null,
            emissiveIntensity: m.map ? 0.14 : (isHeroGold ? 0.40 : (isGold ? 0.16 : 0.03)),
            transparent: Boolean(m.transparent),
            opacity: m.opacity ?? 1,
            side: m.side ?? THREE.FrontSide,
          });
          if (isHeroGold) this.goldMats.push(nextM);
          return nextM;
        });
        obj.material = Array.isArray(old) ? nextMats : nextMats[0];
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;
      });

      // ---- 按人物比例与空间层次重排殿堂布局（非简单等比放大） ----
      const wall = raw.getObjectByName('Museum_GalleryWall');
      if (wall) {
        wall.scale.set(1.18, 1.30, 1.14);
        wall.position.set(0, 0.78 - 0.78 * 1.30, 0.78);
      }

      const heroCup = raw.getObjectByName('Hero_WorldCup_2034');
      if (heroCup) {
        heroCup.position.set(0, 0.78, -2.25);
        heroCup.scale.setScalar(1.42);
      }

      const placeTrophyPair = (plinthName, trophyName, x, z, plinthH, pScale, tScale) => {
        const pl = raw.getObjectByName(plinthName);
        if (pl) {
          pl.position.set(x, 0.78, z);
          pl.scale.setScalar(pScale);
        }
        const tr = raw.getObjectByName(trophyName);
        if (tr) {
          tr.position.set(x, 0.78 + plinthH * pScale, z);
          tr.scale.setScalar(tScale);
        }
      };
      placeTrophyPair('Plinth_CupL', 'HeroCup_L', -4.15, -2.05, 0.46, 1.15, 1.17);
      placeTrophyPair('Plinth_CupR', 'HeroCup_R', 4.15, -2.05, 0.46, 1.15, 1.17);
      placeTrophyPair('Plinth_Shield_L', 'Shield_L', -2.70, -4.10, 0.58, 1.12, 1.18);
      placeTrophyPair('Plinth_Shield_R', 'Shield_R', 2.70, -4.10, 0.58, 1.12, 1.18);
      placeTrophyPair('Plinth_Ball_L', 'Ball_L', -5.95, -3.50, 0.56, 1.12, 1.18);
      placeTrophyPair('Plinth_Ball_R', 'Ball_R', 5.95, -3.50, 0.56, 1.12, 1.18);
      placeTrophyPair('Plinth_Boot_L', 'Boot_L', -7.25, -1.75, 0.42, 1.15, 1.20);
      placeTrophyPair('Plinth_Boot_R', 'Boot_R', 7.25, -1.75, 0.42, 1.15, 1.20);

      const moveNode = (name, x, y, z, sx, sy = sx, sz = sx, ry = null) => {
        const n = raw.getObjectByName(name);
        if (!n) return null;
        n.position.set(x, y, z);
        if (sx != null) n.scale.set(sx, sy, sz);
        if (ry != null) n.rotation.y = ry;
        return n;
      };
      moveNode('Lamp_GalL', -5.80, 0.78, -0.35, 1.10);
      moveNode('Lamp_GalR', 5.80, 0.78, -0.35, 1.10);
      moveNode('Cypress_0', -6.35, 0.28, -6.35, 1.18);
      moveNode('Cypress_1', 6.35, 0.28, -6.35, 1.18);
      moveNode('Cypress_2', 0.0, 0.28, -7.65, 1.22);
      moveNode('OliveTree_0', -9.85, 0.28, -2.45, 1.18);
      moveNode('OliveTree_1', 9.85, 0.28, -2.45, 1.18);
      moveNode('OliveTree_2', -9.45, 0.28, 4.75, 1.04);
      moveNode('OliveTree_3', 9.45, 0.28, 4.75, 1.04);
      moveNode('Planter_0', -8.35, 0.28, 0.35, 1.05);
      moveNode('Planter_1', 8.35, 0.28, 0.35, 1.05);
      moveNode('Planter_2', -2.45, 0.28, 7.25, 1.00);
      moveNode('Planter_3', 2.45, 0.28, 7.25, 1.00);

      // 双侧对称休憩长椅面向喷泉花坛
      const benchR = moveNode('Bench_SalonR', 7.45, 0.28, 2.85, 1.12, 1.12, 1.12, -0.58);
      if (benchR) {
        const benchL = benchR.clone();
        benchL.name = 'Bench_SalonL';
        benchL.position.set(-7.45, 0.28, 2.85);
        benchL.rotation.y = 0.58;
        raw.add(benchL);
      }

      // 在腾出的前场空间补充喷泉、花坛、灌木与小花团
      this.forecourt = buildForecourtDecor();
      raw.add(this.forecourt.root);

      const fitScale = 0.36;
      const wrap = new THREE.Group();
      raw.scale.setScalar(fitScale);
      raw.position.set(0, 0.01, 0);
      wrap.add(raw);
      this.house.add(wrap);

      // 大鸟瞰保留主杯、墙体、步道、喷泉与乔木；细节节点近景展开
      for (const ch of raw.children) {
        const name = ch.name || '';
        const keep = OVERVIEW_KEEP_PREFIXES.some((p) => name.startsWith(p));
        if (!keep) {
          this.detailNodes.push(ch);
        }
      }

      raw.traverse((obj) => {
        const name = obj.name || '';
        const bind = CLICK_CLIPS.find((b) => b.match.test(name));
        if (bind) {
          obj.traverse((m) => {
            if (m.isMesh) {
              m.userData.trophyAction = bind;
              this.clickables.push(m);
            }
          });
        }
      });

      if (gltf.animations && gltf.animations.length > 0) {
        this.mixer = new THREE.AnimationMixer(raw);
        gltf.animations.forEach((c) => this.clipsByName.set(c.name, c));
        const idleClip = this.clipsByName.get('idle') || gltf.animations[0];
        if (idleClip) {
          this.idleAction = this.mixer.clipAction(idleClip);
          this.idleAction.setLoop(THREE.LoopRepeat, Infinity);
          this.idleAction.play();
        }
        this.mixer.addEventListener('finished', (ev) => {
          if (ev.action === this.currentOneShot && this.idleAction) {
            ev.action.fadeOut(0.24);
            this.idleAction.reset().fadeIn(0.24).play();
            this.currentOneShot = null;
          }
        });
      }

      // 为放大后的荣耀主杯添加金色柔光、点光与漂浮星芒
      if (heroCup) {
        this.house.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(heroCup);
        const center = new THREE.Vector3();
        box.getCenter(center);
        this.house.worldToLocal(center);
        const glowMat = new THREE.SpriteMaterial({
          map: makeGoldenGlowTexture(),
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const glow = new THREE.Sprite(glowMat);
        glow.position.set(center.x, center.y + 0.42, center.z);
        glow.scale.set(3.8, 3.8, 1);
        this.house.add(glow);
        this.trophyGlowSprite = glow;

        const pt = new THREE.PointLight(0xFFD166, 1.7, 7.2, 1.6);
        pt.position.set(center.x, center.y + 0.9, center.z + 0.7);
        this.house.add(pt);
        this.trophyLight = pt;

        const sparkGeo = new THREE.OctahedronGeometry(0.095, 0);
        const sparkMat = new THREE.MeshBasicMaterial({
          color: 0xFFF2A6,
          transparent: true,
          opacity: 0.92,
        });
        for (let i = 0; i < 6; i++) {
          const sp = new THREE.Mesh(sparkGeo, sparkMat.clone());
          const ang = (i / 6) * Math.PI * 2;
          const r = 0.86 + (i % 2) * 0.28;
          sp.userData = { ang, r, baseY: center.y + 0.12 + (i % 3) * 0.42, phase: i * 1.1 };
          sp.position.set(center.x + Math.cos(ang) * r, sp.userData.baseY, center.z + Math.sin(ang) * r);
          this.house.add(sp);
          this.trophySparkles.push(sp);
        }
      }

      const mainHit = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 2.1, 3.2, 12),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      mainHit.position.set(0, 1.6, -0.85);
      mainHit.userData.trophyAction = CLICK_CLIPS[0];
      this.house.add(mainHit);
      this.clickables.push(mainHit);

      this.setDetailLevel(this.detailFactor);
    } catch (err) {
      console.warn('TrophyGallery GLB load error:', err);
    }
    this.syncColliders(true);
    return this;
  }

  _playClip(clipName) {
    if (!this.mixer) return;
    const clip = this.clipsByName.get(clipName);
    if (!clip) return;
    if (this.currentOneShot) this.currentOneShot.stop();
    const act = this.mixer.clipAction(clip);
    act.reset().setLoop(THREE.LoopOnce, 1);
    act.clampWhenFinished = false;
    act.fadeIn(0.14).play();
    this.currentOneShot = act;
  }

  handleClick(hitObj) {
    const info = hitObj?.userData?.trophyAction;
    if (!info) return false;
    sfx.cheer?.();
    this._playClip(info.clip);
    getStoryDialogueUI().showDialogue({
      speaker: info.title,
      speakerColor: '#C28A32',
      html: info.text,
      hint: '点击继续漫步 ▼',
    });
    return true;
  }

  triggerBuild() { this.state = 'ready'; this.syncColliders(true); }
  triggerCollapse() {}
  forceBuilt() { this.state = 'ready'; this.syncColliders(true); }

  update(dt) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    if (this.mixer) this.mixer.update(dt);
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.4);
    if (this.trophyGlowSprite) {
      const s = 3.5 + pulse * 0.6;
      this.trophyGlowSprite.scale.set(s, s, 1);
      this.trophyGlowSprite.material.opacity = 0.58 + pulse * 0.26;
    }
    if (this.trophyLight) {
      this.trophyLight.intensity = 1.45 + pulse * 0.65;
    }
    for (const m of this.goldMats) {
      m.emissiveIntensity = 0.30 + pulse * 0.16;
    }
    for (const sp of this.trophySparkles) {
      const ud = sp.userData;
      const a = ud.ang + this.time * 0.55;
      const tw = 0.45 + 0.55 * Math.sin(this.time * 3.4 + ud.phase);
      sp.position.x = (this.trophyGlowSprite?.position.x || 0) + Math.cos(a) * ud.r;
      sp.position.z = (this.trophyGlowSprite?.position.z || 0) + Math.sin(a) * ud.r;
      sp.position.y = ud.baseY + Math.sin(this.time * 2.0 + ud.phase) * 0.14;
      sp.rotation.y += dt * 1.8;
      sp.scale.setScalar(0.6 + tw * 0.65);
      sp.material.opacity = 0.35 + tw * 0.6;
    }
    if (this.forecourt) {
      for (const rm of this.forecourt.ripples) {
        const p = (this.time * 0.42 + rm.userData.phase) % 1;
        rm.scale.setScalar(1.0 + p * 2.1);
        rm.material.opacity = (1 - p) * 0.68;
      }
      for (const dm of this.forecourt.droplets) {
        const t = (this.time * 1.1 + dm.userData.phase) % 1;
        const r = 0.22 + t * 0.88;
        const y = 1.24 - 0.88 * t * t + Math.sin(t * Math.PI) * 0.28;
        dm.position.set(Math.cos(dm.userData.angle) * r, y, Math.sin(dm.userData.angle) * r);
        dm.scale.setScalar(0.75 + Math.sin(t * Math.PI) * 0.45);
      }
      for (const fc of this.forecourt.flowerClusters) {
        for (const fg of fc.children) {
          fg.rotation.z = fg.userData.baseRotZ + Math.sin(this.time * 1.9 + fg.userData.phase) * 0.045;
        }
      }
    }
    return null;
  }

  setDetailLevel(factor = 1) {
    const f = THREE.MathUtils.clamp(factor, 0, 1);
    this.detailFactor = f;
    const showDetails = f > 0.25;
    for (const node of this.detailNodes) {
      if (node) node.visible = showDetails;
    }
  }
}
