// ============================================================================
// 精致手账黏土风游园树景与自然点缀（parkScenery.js）
// 四种手工层次树冠：圆润多球草坡树 / 粉樱花树 / 金色银杏树 / 软胶小杉树
// 自动避让所有 11 大功能展区、环园铁路与漫步踏石区，确保 0 穿模 0 屏闪
// ============================================================================
import * as THREE from 'three';
import { blobShadowTexture, rng } from '../textures.js';

function matte(hex, roughness = 0.85) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness, metalness: 0.0 });
}

function createTree(kind = 'round', scale = 1.0, seed = 1) {
  const rand = rng(seed);
  const g = new THREE.Group();

  // 柔和地面投影
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.45),
    new THREE.MeshBasicMaterial({
      map: blobShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
      toneMapped: false,
    })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.012;
  sh.renderOrder = 3;
  g.add(sh);

  // 微微上收的原木树干 + 树根底座
  const trunkColor = kind === 'blossom' ? 0x8F6B56 : 0xA87F5B;
  const trunkMat = matte(trunkColor, 0.88);
  const rootFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.24, 12), trunkMat);
  rootFlare.position.y = 0.12;
  g.add(rootFlare);

  const trunkH = kind === 'pine' ? 0.72 : 0.92;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, trunkH, 12), trunkMat);
  trunk.position.y = trunkH * 0.5 + 0.12;
  g.add(trunk);

  if (kind === 'ginkgo') {
    const goldA = matte(0xF0C95A, 0.83);
    const goldB = matte(0xF5D97B, 0.83);
    const main = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 14), goldA);
    main.scale.set(1.06, 0.95, 1.02);
    main.position.set(0, 1.48, 0);
    g.add(main);
    [
      [0.38, 1.88, 0.16, 0.48],
      [-0.42, 1.66, -0.18, 0.44],
      [0.06, 2.08, -0.12, 0.36],
    ].forEach(([px, py, pz, r], idx) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), idx % 2 === 0 ? goldB : goldA);
      puff.position.set(px, py, pz);
      g.add(puff);
    });
  } else if (kind === 'blossom') {
    const pinkA = matte(0xF3BCC8, 0.84);
    const pinkB = matte(0xF8D3DC, 0.84);
    const puffs = [
      [0, 1.46, 0, 0.68, pinkA],
      [0.36, 1.72, 0.18, 0.48, pinkB],
      [-0.36, 1.64, -0.16, 0.44, pinkA],
      [0.04, 1.98, -0.08, 0.38, pinkB],
    ];
    puffs.forEach(([px, py, pz, r, m]) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), m);
      s.position.set(px, py, pz);
      g.add(s);
    });
  } else if (kind === 'pine') {
    const pineA = matte(0x7FA67C, 0.85);
    const pineB = matte(0x95BA8F, 0.85);
    const tiers = [
      { y: 1.15, r: 0.72, h: 0.85, m: pineA },
      { y: 1.65, r: 0.56, h: 0.76, m: pineB },
      { y: 2.08, r: 0.38, h: 0.64, m: pineA },
    ];
    tiers.forEach((t) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 14), t.m);
      cone.position.y = t.y;
      g.add(cone);
    });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), pineB);
    cap.position.y = 2.40;
    g.add(cap);
  } else {
    // 层次感圆润草坡树（3 球叠簇 + 小果子点缀）
    const leafColors = [0x8FB788, 0x9FC495, 0x7FA779];
    const mA = matte(leafColors[Math.floor(rand() * leafColors.length)], 0.84);
    const mB = matte(0xB4D2A7, 0.84);
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.70, 16, 14), mA);
    base.scale.set(1.08, 0.92, 1.02);
    base.position.set(0, 1.42, 0);
    g.add(base);

    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), mB);
    p2.position.set(0.32 * (rand() > 0.5 ? 1 : -1), 1.82, 0.14);
    g.add(p2);

    const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), mA);
    p3.position.set(-0.28 * (rand() > 0.5 ? 1 : -1), 1.68, -0.22);
    g.add(p3);

    // 2 颗小奶油果子/花苞点缀
    const berryMat = matte(rand() > 0.5 ? 0xF5D478 : 0xF09B8A, 0.80);
    for (let k = 0; k < 2; k++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), berryMat);
      b.position.set((k ? 0.34 : -0.30), 1.48 + k * 0.25, 0.45);
      g.add(b);
    }
  }

  g.scale.setScalar(scale);
  return g;
}

export function buildParkScenery(scene, railCurve) {
  const root = new THREE.Group();
  root.name = 'ParkScenery';
  const rand = rng(7749);

  // 需要严格留白的区域中心与半径（保证不遮挡任何展区和道路）
  const exclusions = [
    [0, 0, 11.2],       // 星光广场
    [-10.5, 25.5, 9.2], // 入园站
    [-13.2, 31.0, 5.2], // 出生点
    [18.5, -14.5, 9.8], // 意大利夺冠
    [28.5, -6.5, 7.2],  // 罗马中餐馆
    [25.5, 4.5, 9.0],   // Brava 球场
    [-12.8, -2.5, 6.2], // 更衣室
    [-25.5, 4.5, 13.5], // 2034 看台
    [-21.0, -15.5, 8.2],// 清华园（内部自带银杏林）
    [17.5, 16.5, 10.5], // 品牌预留区
    [3.5, 25.5, 11.0],  // 造梦空间
    [-10.0, 17.0, 4.0], // 入园路
    [0, -30.5, 7.5],    // 远征列车北中段站台
    [-14, -27.5, 6.5],
    [14, -26.5, 6.5],
  ];

  const railSamples = railCurve ? railCurve.getSpacedPoints(180) : [];

  function isClear(x, z) {
    if (exclusions.some(([ex, ez, r]) => Math.hypot(x - ex, z - ez) < r)) return false;
    if (railSamples.some((p) => Math.hypot(x - p.x, z - p.z) < 3.0)) return false;
    return true;
  }

  // 1. 游园内部精品点缀树（樱花树、圆润草坡树、柔绿小杉树）
  const curatedTrees = [
    { x: -16.5, z: 22.0, kind: 'blossom', s: 1.05 },
    { x: -5.2,  z: 20.5, kind: 'round',   s: 0.92 },
    { x: 10.2,  z: -16.5,kind: 'round',   s: 1.02 },
    { x: 11.2,  z: 10.8, kind: 'blossom', s: 0.88 },
    { x: -10.8, z: -13.8,kind: 'ginkgo',  s: 0.98 },
    { x: -12.5, z: -17.0,kind: 'ginkgo',  s: 0.86 },
    { x: 18.8,  z: -24.5,kind: 'round',   s: 1.08 },
    { x: 34.5,  z: -13.2,kind: 'pine',    s: 1.05 },
    { x: 35.5,  z: 12.0, kind: 'round',   s: 1.12 },
    { x: -24.5, z: 22.0, kind: 'round',   s: 1.06 },
  ];
  curatedTrees.forEach((t, i) => {
    if (!isClear(t.x, t.z)) return;
    const tree = createTree(t.kind, t.s, 100 + i);
    tree.position.set(t.x, 0, t.z);
    tree.rotation.y = rand() * Math.PI * 2;
    root.add(tree);
  });

  // 2. 外围绿地远景生态林（r = 35..47m，营造被绿茵森林环抱的游乐园）
  let placed = 0;
  let tries = 0;
  while (placed < 52 && tries < 1200) {
    tries++;
    const ang = rand() * Math.PI * 2;
    const rad = 35.5 + rand() * 11.5;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (!isClear(x, z)) continue;
    const kind = rand() < 0.32 ? 'pine' : rand() < 0.5 ? 'blossom' : 'round';
    const tree = createTree(kind, 0.88 + rand() * 0.42, 400 + placed);
    tree.position.set(x, 0, z);
    tree.rotation.y = rand() * Math.PI * 2;
    root.add(tree);
    placed++;
  }

  // 3. 零星野花小灌木点缀（InstancedMesh 合批零开销）
  const flowerCount = 60;
  const flGeo = new THREE.SphereGeometry(0.14, 8, 6);
  const flMat = matte(0xffffff, 0.85);
  const flInst = new THREE.InstancedMesh(flGeo, flMat, flowerCount);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const flColors = [0xF5D26B, 0xF09B8E, 0xFFFDF6, 0xA8CDE4, 0xE6B0C4];
  let fi = 0;
  for (let t = 0; t < 400 && fi < flowerCount; t++) {
    const x = (rand() - 0.5) * 76;
    const z = (rand() - 0.5) * 72;
    if (!isClear(x, z)) continue;
    dummy.position.set(x, 0.11, z);
    dummy.scale.set(1 + rand() * 0.6, 0.75, 1 + rand() * 0.6);
    dummy.updateMatrix();
    flInst.setMatrixAt(fi, dummy.matrix);
    flInst.setColorAt(fi, col.setHex(flColors[fi % flColors.length]));
    fi++;
  }
  flInst.count = fi;
  flInst.instanceMatrix.needsUpdate = true;
  if (flInst.instanceColor) flInst.instanceColor.needsUpdate = true;
  root.add(flInst);

  scene.add(root);
  return root;
}
