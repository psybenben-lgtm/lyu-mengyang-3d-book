// ============================================================================
// 全域森林围合 + 游乐园亭台长椅/刀旗花坛/小推车（parkScenery.js）
// 视觉准则：
//   - 废除 R=48 蛋糕圆盘硬边界与底裙，全园铺满体育场草坪，用连绵外圈密林自然收边
//   - 各展区交界缝隙布置 4~9 棵高矮胖瘦错落的成团树林与花坛
//   - 清华园（2018·12）周边配金黄银杏树团，入园与广场点缀淡粉樱花春树
//   - 增添休闲凉亭、零食补给推车、彩旗刀旗、指示路标与成对路灯，消除空旷感
// ============================================================================
import * as THREE from 'three';
import { blobShadowTexture, rng, FONT } from '../textures.js';
import { getMainRoadCurves } from './districtGrounds.js';
import { roundedBoxGeo, makeSignTex } from './clayHelpers.js';

function matte(hex, roughness = 0.85) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness, metalness: 0.0 });
}

function createBoutiqueTree(kind = 'round', scale = 1.0, seed = 1) {
  const rand = rng(seed);
  const g = new THREE.Group();

  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.45),
    new THREE.MeshBasicMaterial({
      map: blobShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.36,
      toneMapped: false,
    })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.014;
  sh.renderOrder = 3;
  g.add(sh);

  const trunkColor = kind === 'blossom' ? 0x8F6B56 : 0xA47B56;
  const trunkMat = matte(trunkColor, 0.88);
  const rootFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 0.22, 10), trunkMat);
  rootFlare.position.y = 0.11;
  g.add(rootFlare);

  const trunkH = kind === 'pine' ? 0.68 : 0.90;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, trunkH, 10), trunkMat);
  trunk.position.y = trunkH * 0.5 + 0.11;
  g.add(trunk);

  if (kind === 'ginkgo') {
    const goldA = matte(0xE8C664, 0.83);
    const goldB = matte(0xF1D57E, 0.83);
    const main = new THREE.Mesh(new THREE.SphereGeometry(0.74, 14, 12), goldA);
    main.scale.set(1.06, 0.94, 1.02);
    main.position.set(0, 1.46, 0);
    g.add(main);
    [
      [0.36, 1.84, 0.16, 0.46],
      [-0.38, 1.64, -0.18, 0.42],
      [0.06, 2.04, -0.12, 0.34],
    ].forEach(([px, py, pz, r], idx) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), idx % 2 === 0 ? goldB : goldA);
      puff.position.set(px, py, pz);
      g.add(puff);
    });
  } else if (kind === 'blossom') {
    const pinkA = matte(0xE8B8C2, 0.84);
    const pinkB = matte(0xF2CFD7, 0.84);
    [
      [0, 1.44, 0, 0.66, pinkA],
      [0.34, 1.70, 0.16, 0.46, pinkB],
      [-0.34, 1.62, -0.14, 0.42, pinkA],
      [0.04, 1.94, -0.06, 0.36, pinkB],
    ].forEach(([px, py, pz, r, m]) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), m);
      s.position.set(px, py, pz);
      g.add(s);
    });
  } else {
    const leafColors = [0x85A572, 0x96B584, 0xA9C495];
    const mA = matte(leafColors[Math.floor(rand() * leafColors.length)], 0.84);
    const mB = matte(0xA9C495, 0.84);
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 12), mA);
    base.scale.set(1.06, 0.92, 1.02);
    base.position.set(0, 1.38, 0);
    g.add(base);

    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), mB);
    p2.position.set(0.30 * (rand() > 0.5 ? 1 : -1), 1.76, 0.12);
    g.add(p2);

    const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.40, 12, 10), mA);
    p3.position.set(-0.26 * (rand() > 0.5 ? 1 : -1), 1.64, -0.18);
    g.add(p3);
  }

  g.scale.setScalar(scale);
  return g;
}

export function buildParkScenery(scene, railCurve) {
  const root = new THREE.Group();
  root.name = 'ParkScenery';
  const rand = rng(7749);

  // =========================================================================
  // 1. 严格避让表（所有展区、九站轨线、手绘主路网均不得长树）
  // =========================================================================
  const exclusions = [
    [0, 0, 10.8],        // 星光广场
    [-10.2, 22.8, 7.2],  // 入园站
    [-10.8, 27.6, 7.6],  // 入园站与入园大道
    [17.4, -11.4, 7.6],  // 意大利夺冠
    [27.4, -14.8, 5.6],  // 2026·06 拉玛西亚
    [29.8, -7.6, 6.2],   // 2026·08 杭州选拔
    [19.2, -2.5, 7.6],   // Brava 球场
    [30.0, 3.8, 5.8],    // 2026·09 西班牙人
    [24.8, 10.6, 7.4],   // 2026·10 日本两冠
    [10.0, -12.8, 4.8],  // 2026 荣耀区地面标题净空
    [20.4, -18.2, 4.4],  // 2025 黄潜地面标题净空
    [11.8, -22.4, 4.2],  // 2024 荷兰地面标题净空
    [-11.5, -3.2, 4.6],  // 更衣室（缩小）
    [-21.2, 4.5, 13.5],  // 2034 成长看台
    [-29.0, -9.5, 6.2],  // 2017·08 一纸招募
    [-22.6, -18.8, 6.8], // 2018·12 清华签约
    [-12.6, -24.8, 6.6], // 2018·08 德国星空杯
    [-0.5, -28.6, 6.0],  // 2023·04 达姆首站
    [12.6, -26.8, 5.8],  // 2024 荷兰战绩区
    [24.4, -21.2, 5.8],  // 2025 黄潜启航站
    [17.5, 18.0, 9.6],   // 同行者大道·品牌VI
    [3.5, 25.5, 9.6],    // 造梦空间
  ];

  const railSamples = railCurve ? railCurve.getSpacedPoints(220) : [];
  const roadCurves = getMainRoadCurves();
  const roadSamples = roadCurves.flatMap((rc) => rc.curve.getSpacedPoints(48));

  function isClearForInnerCluster(x, z, extraMargin = 0) {
    if (Math.hypot(x, z) > 49.0) return false;
    if (exclusions.some(([ex, ez, r]) => Math.hypot(x - ex, z - ez) < r + extraMargin)) return false;
    if (railSamples.some((p) => Math.hypot(x - p.x, z - p.z) < 2.6 + extraMargin)) return false;
    if (roadSamples.some((p) => Math.hypot(x - p.x, z - p.z) < 2.2 + extraMargin)) return false;
    return true;
  }

  // =========================================================================
  // 2. InstancedMesh 批次生成：全域森林围合（替代圆盘边界）+ 内部成团树木群落
  // =========================================================================
  const hedgeRecords = [];
  const trunkRecords = [];
  const crownRecords = [];

  const hedgePalette = [0x85A572, 0x96B584, 0xA9C495];
  const isEntryGap = (angDeg) => angDeg >= 100 && angDeg <= 122;

  // (A) 铁轨外缘连续起伏的软胶绿篱与林缘第一排（R ≈ 41.2..43.4）
  for (let i = 0; i < 136; i++) {
    const angDeg = (i / 136) * 360;
    if (isEntryGap(angDeg)) continue;
    const rad = THREE.MathUtils.degToRad(angDeg);
    const rr = 42.0 + Math.sin(i * 1.7) * 0.8 + (rand() - 0.5) * 0.6;
    const x = Math.cos(rad) * rr;
    const z = Math.sin(rad) * rr * 0.94;
    if (exclusions.some(([ex, ez, r]) => Math.hypot(x - ex, z - ez) < r)) continue;
    hedgeRecords.push({
      x,
      z,
      sx: 1.15 + rand() * 0.65,
      sy: 0.78 + rand() * 0.45,
      sz: 1.15 + rand() * 0.65,
      col: hedgePalette[i % hedgePalette.length],
    });
  }

  // (B) 外圈双层林带（R ≈ 44..56，在体育场四周形成自然起伏的游乐园森林背景）
  for (let layer = 0; layer < 2; layer++) {
    const count = layer === 0 ? 104 : 92;
    const baseR = layer === 0 ? 45.4 : 50.5;
    for (let i = 0; i < count; i++) {
      const angDeg = (i / count) * 360 + layer * 2.1;
      if (isEntryGap(angDeg)) continue;
      const rad = THREE.MathUtils.degToRad(angDeg);
      const rr = baseR + Math.sin(i * 2.3 + layer) * 1.4 + (rand() - 0.5) * 1.1;
      const x = Math.cos(rad) * rr;
      const z = Math.sin(rad) * rr * 0.93;
      if (exclusions.some(([ex, ez, r]) => Math.hypot(x - ex, z - ez) < r)) continue;
      const sc = (layer === 0 ? 0.92 : 1.08) + rand() * 0.52;
      trunkRecords.push({ x, z, h: 1.08 * sc, r: 0.14 * sc });
      const c1 = hedgePalette[(i + layer + Math.floor(rand() * 2)) % hedgePalette.length];
      crownRecords.push({ x, y: 1.42 * sc, z, rx: 0.82 * sc, ry: 0.76 * sc, rz: 0.80 * sc, col: c1 });
      crownRecords.push({
        x: x + (rand() - 0.5) * 0.38 * sc,
        y: 1.84 * sc,
        z: z + (rand() - 0.5) * 0.38 * sc,
        rx: 0.55 * sc,
        ry: 0.50 * sc,
        rz: 0.55 * sc,
        col: 0xA9C495,
      });
      hedgeRecords.push({
        x: x - Math.cos(rad) * 1.2,
        z: z - Math.sin(rad) * 1.2,
        sx: 1.0 + rand() * 0.45,
        sy: 0.68 + rand() * 0.28,
        sz: 1.0 + rand() * 0.45,
        col: hedgePalette[(i + 1) % hedgePalette.length],
      });
    }
  }

  // (C) 各大展区交界缝隙「4~9 棵成团树木群落软隔离」（严禁单棵乱撒）
  const clusterSpecs = [
    { cx: -10.8, cz: -12.6, count: 5, spread: 2.6 }, // 广场与清华/北站西北角缝隙
    { cx: 12.2,  cz: 11.4,  count: 5, spread: 2.4 }, // 荣耀区与同行者大道缝隙
    { cx: 31.8,  cz: 15.2,  count: 5, spread: 2.8 }, // 日本两冠东南侧与铁路之间
    { cx: 11.8,  cz: 23.6,  count: 5, spread: 2.5 }, // 同行者大道与造梦空间之间
    { cx: -18.8, cz: 23.2,  count: 5, spread: 2.8 }, // 入园站西翼群落
    { cx: -3.2,  cz: 20.6,  count: 4, spread: 2.2 }, // 入园站东侧与造梦空间缓冲
    { cx: -27.2, cz: -7.4,  count: 5, spread: 2.5 }, // 2034 看台北翼密林
    { cx: -25.8, cz: 16.4,  count: 5, spread: 2.6 }, // 2034 看台南翼密林
    { cx: -7.8,  cz: 36.2,  count: 5, spread: 2.8 }, // 南入口东旁缓冲林团
    { cx: -21.8, cz: 30.5,  count: 5, spread: 2.8 }, // 西南草坡与铁路之间
  ];

  clusterSpecs.forEach((cl, ci) => {
    let placed = 0;
    for (let k = 0; k < cl.count * 3 && placed < cl.count; k++) {
      const ang = (k / (cl.count * 1.4)) * Math.PI * 2 + ci * 0.9 + (rand() - 0.5) * 0.7;
      const dist = (0.35 + rand() * 0.65) * cl.spread;
      const x = cl.cx + Math.cos(ang) * dist;
      const z = cl.cz + Math.sin(ang) * dist;
      if (!isClearForInnerCluster(x, z)) continue;

      const sc = 0.72 + rand() * 0.48;
      trunkRecords.push({ x, z, h: 0.96 * sc, r: 0.115 * sc });
      const colMain = hedgePalette[(placed + ci) % hedgePalette.length];
      crownRecords.push({ x, y: 1.32 * sc, z, rx: 0.70 * sc, ry: 0.66 * sc, rz: 0.68 * sc, col: colMain });
      crownRecords.push({
        x: x + (rand() - 0.5) * 0.34 * sc,
        y: 1.68 * sc,
        z: z + (rand() - 0.5) * 0.34 * sc,
        rx: 0.46 * sc,
        ry: 0.44 * sc,
        rz: 0.46 * sc,
        col: 0xA9C495,
      });
      // 树团底层灌木丛，把几棵树缝合成一团绿洲
      hedgeRecords.push({
        x: x + (rand() - 0.5) * 0.45,
        z: z + (rand() - 0.5) * 0.45,
        sx: 0.78 + rand() * 0.38,
        sy: 0.52 + rand() * 0.22,
        sz: 0.78 + rand() * 0.38,
        col: hedgePalette[(placed + 2) % hedgePalette.length],
      });
      placed++;
    }
  });

  // 合并渲染绿篱、树干与树冠 InstancedMesh
  const dummy = new THREE.Object3D();
  const colorObj = new THREE.Color();

  const hedgeGeo = new THREE.SphereGeometry(0.68, 12, 10);
  const hedgeMat = matte(0xffffff, 0.87);
  const hedgeMesh = new THREE.InstancedMesh(hedgeGeo, hedgeMat, hedgeRecords.length);
  hedgeRecords.forEach((h, i) => {
    dummy.position.set(h.x, 0.34 * h.sy, h.z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.set(h.sx, h.sy, h.sz);
    dummy.updateMatrix();
    hedgeMesh.setMatrixAt(i, dummy.matrix);
    hedgeMesh.setColorAt(i, colorObj.setHex(h.col));
  });
  hedgeMesh.instanceMatrix.needsUpdate = true;
  if (hedgeMesh.instanceColor) hedgeMesh.instanceColor.needsUpdate = true;
  root.add(hedgeMesh);

  const trunkGeo = new THREE.CylinderGeometry(0.85, 1.18, 1.0, 9);
  const trunkMat = matte(0xA47B56, 0.88);
  const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, trunkRecords.length);
  trunkRecords.forEach((t, i) => {
    dummy.position.set(t.x, t.h * 0.5, t.z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.set(t.r, t.h, t.r);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);
  });
  trunkMesh.instanceMatrix.needsUpdate = true;
  root.add(trunkMesh);

  const crownGeo = new THREE.SphereGeometry(1.0, 14, 12);
  const crownMat = matte(0xffffff, 0.84);
  const crownMesh = new THREE.InstancedMesh(crownGeo, crownMat, crownRecords.length);
  crownRecords.forEach((c, i) => {
    dummy.position.set(c.x, c.y, c.z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.set(c.rx, c.ry, c.rz);
    dummy.updateMatrix();
    crownMesh.setMatrixAt(i, dummy.matrix);
    crownMesh.setColorAt(i, colorObj.setHex(c.col));
  });
  crownMesh.instanceMatrix.needsUpdate = true;
  if (crownMesh.instanceColor) crownMesh.instanceColor.needsUpdate = true;
  root.add(crownMesh);

  // =========================================================================
  // 4. 主题精品树团：清华园金黄银杏团（#E8C664）+ 入园/广场淡粉樱花树（#E8B8C2）
  //    全部经过场景避让检测，杜绝与任何展区模型穿模！
  // =========================================================================
  const ginkgoPositions = [
    [-27.8, -16.8, 0.92],
    [-26.2, -24.0, 0.98],
    [-19.2, -27.2, 0.90],
    [-16.4, -14.8, 0.86],
    [-19.6, -12.6, 0.82],
  ];
  ginkgoPositions.forEach(([x, z, s], i) => {
    if (!isClearForInnerCluster(x, z)) return;
    const t = createBoutiqueTree('ginkgo', s, 210 + i);
    t.position.set(x, 0, z);
    t.rotation.y = rand() * Math.PI * 2;
    root.add(t);
  });

  const sakuraPositions = [
    [-15.6, 29.2, 0.92], // 入园站左侧淡粉春树
    [-6.2,  29.2, 0.86], // 入园站右侧淡粉春树
    [8.2,   8.8,  0.84], // 中央广场东南缘点缀
    [-8.6,  7.4,  0.82], // 中央广场西南缘点缀
  ];
  sakuraPositions.forEach(([x, z, s], i) => {
    if (!isClearForInnerCluster(x, z)) return;
    const t = createBoutiqueTree('blossom', s, 320 + i);
    t.position.set(x, 0, z);
    t.rotation.y = rand() * Math.PI * 2;
    root.add(t);
  });

  // =========================================================================
  // 5. 沿主路的暖光小路灯与木长椅（路灯与刀旗支持按导览分区依次从地面伸长展开）
  // =========================================================================
  const growableProps = [];
  const registerGrowProp = (group, zone, delay = 0) => {
    group.scale.set(1, 0.001, 1);
    group.visible = false;
    growableProps.push({ group, zone, delay, age: 0, active: false, done: false });
  };

  // 按每条道路的实际曲线与法线方向，将路灯整齐排在道路两侧路缘外，长椅平行贴边面朝道路摆放！
  const roadByName = new Map(roadCurves.map((rc) => [rc.name, rc]));
  const lampRoadPlan = [
    { road: 'entrance_blvd', us: [0.62, 0.84], sides: [-1, 1], zone: 'entrance' },
    { road: 'stadium_2034_west', us: [0.35, 0.72], sides: [-1, 1], zone: 'stadium_2034' },
    { road: 'dream_branch', us: [0.38, 0.72], sides: [-1, 1], zone: 'dream' },
    { road: 'brand_branch', us: [0.38, 0.72], sides: [-1, 1], zone: 'brand' },
    { road: 'blue_north_east_arc', us: [0.16, 0.34, 0.52, 0.70, 0.86], sides: [-1, 1], zone: 'glory' },
  ];
  const poleMat = matte(0x6D635A, 0.72);
  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xFFF3D1,
    emissive: 0xF5B954,
    emissiveIntensity: 0.72,
    roughness: 0.45,
  });
  const capMat = matte(0x5B5149, 0.75);
  const poleGeo = new THREE.CylinderGeometry(0.04, 0.055, 1.45, 8);
  const globeGeo = new THREE.SphereGeometry(0.14, 10, 8);
  const capGeo = new THREE.ConeGeometry(0.20, 0.14, 10);

  let lampIdx = 0;
  lampRoadPlan.forEach(({ road, us, sides, zone }) => {
    const rc = roadByName.get(road);
    if (!rc) return;
    const edgeOff = rc.width * 0.5 + 0.62;
    us.forEach((u) => {
      const p = rc.curve.getPointAt(u);
      const t = rc.curve.getTangentAt(u).normalize();
      const nx = -t.z, nz = t.x;
      sides.forEach((s) => {
        const lx = p.x + nx * edgeOff * s;
        const lz = p.z + nz * edgeOff * s;
        if (exclusions.some(([ex, ez, r]) => Math.hypot(lx - ex, lz - ez) < Math.min(r, 4.4))) return;
        const g = new THREE.Group();
        g.position.set(lx, 0, lz);
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.y = 0.72;
        const globe = new THREE.Mesh(globeGeo, globeMat);
        globe.position.y = 1.48;
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.y = 1.60;
        g.add(pole, globe, cap);
        root.add(g);
        registerGrowProp(g, zone, (lampIdx % 4) * 0.10);
        lampIdx++;
      });
    });
  });

  const benchRoadPlan = [
    { road: 'entrance_blvd', u: 0.73, side: -1 },
    { road: 'stadium_2034_west', u: 0.52, side: 1 },
    { road: 'dream_branch', u: 0.55, side: 1 },
    { road: 'brand_branch', u: 0.55, side: -1 },
    { road: 'blue_north_east_arc', u: 0.25, side: 1 },
    { road: 'blue_north_east_arc', u: 0.62, side: 1 },
  ];
  const woodMat = matte(0xC29463, 0.84);
  const legMat = matte(0x6A6158, 0.75);
  benchRoadPlan.forEach(({ road, u, side }) => {
    const rc = roadByName.get(road);
    if (!rc) return;
    const p = rc.curve.getPointAt(u);
    const t = rc.curve.getTangentAt(u).normalize();
    const nx = -t.z, nz = t.x;
    const edgeOff = rc.width * 0.5 + 0.95;
    const bx = p.x + nx * edgeOff * side;
    const bz = p.z + nz * edgeOff * side;
    // 长椅沿道路切线平行摆放，且椅背朝外、座位面朝道路中心
    const ry = Math.atan2(-nx * side, -nz * side);
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = ry;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 0.42), woodMat);
    seat.position.y = 0.30;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.28, 0.07), woodMat);
    back.position.set(0, 0.46, -0.17);
    back.rotation.x = -0.14;
    const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.30, 0.34), legMat);
    l1.position.set(-0.44, 0.15, 0);
    const l2 = l1.clone();
    l2.position.x = 0.44;
    bg.add(seat, back, l1, l2);
    root.add(bg);
  });

  // =========================================================================
  // 6. 游乐园小亭子 / 零食补给推车 / 路标指示柱 / 花坛（充实园区微景观氛围）
  // =========================================================================
  const pavilions = [
    { x: -11.6, z: 12.6, roofHex: 0xE0675A, trimHex: 0xFAF3E6, rot: 0.32 },
    { x: 11.4,  z: 11.2, roofHex: 0x3554A8, trimHex: 0xF2C866, rot: -0.45 },
    { x: -6.4,  z: -14.2, roofHex: 0x7FB7A8, trimHex: 0xFAF3E6, rot: 0.18 },
  ];
  pavilions.forEach((pv) => {
    const g = new THREE.Group();
    g.position.set(pv.x, 0, pv.z);
    g.rotation.y = pv.rot;
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.56, 0.16, 18), matte(0xF5ECD8, 0.88));
    plinth.position.y = 0.08;
    const benchRing = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.26, 14), woodMat);
    benchRing.position.y = 0.28;
    const postGeo = new THREE.CylinderGeometry(0.06, 0.075, 1.75, 8);
    [[-0.92, -0.92], [0.92, -0.92], [-0.92, 0.92], [0.92, 0.92]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(postGeo, matte(0xFAF3E6, 0.85));
      p.position.set(px, 0.96, pz);
      g.add(p);
    });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.95, 8), matte(pv.roofHex, 0.82));
    roof.position.y = 2.28;
    roof.rotation.y = Math.PI / 8;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.78, 0.12, 8), matte(pv.trimHex, 0.84));
    rim.position.y = 1.82;
    rim.rotation.y = Math.PI / 8;
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), globeMat);
    lantern.position.y = 1.66;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), matte(0xF2C866, 0.72));
    finial.position.y = 2.80;
    g.add(plinth, benchRing, roof, rim, lantern, finial);
    root.add(g);
  });

  // 2 座零食补给小推车
  const carts = [
    { x: -13.6, z: 18.6, rot: 0.42, col: 0xE0675A },
    { x: 13.8,  z: 4.8,  rot: -0.78, col: 0xF2C866 },
  ];
  carts.forEach((ct) => {
    const g = new THREE.Group();
    g.position.set(ct.x, 0, ct.z);
    g.rotation.y = ct.rot;
    const box = new THREE.Mesh(roundedBoxGeo(1.15, 0.62, 0.72, 0.08), matte(0xFAF3E6, 0.85));
    box.position.y = 0.50;
    const stripe = new THREE.Mesh(roundedBoxGeo(1.18, 0.16, 0.74, 0.04), matte(ct.col, 0.82));
    stripe.position.y = 0.56;
    [-0.42, 0.42].forEach((wx) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12), matte(0x463E38, 0.84));
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.18, 0.36);
      g.add(w);
    });
    [-0.48, 0.48].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 8), woodMat);
      p.position.set(px, 1.25, -0.26);
      g.add(p);
    });
    const awning = new THREE.Mesh(roundedBoxGeo(1.36, 0.12, 0.96, 0.05), matte(ct.col, 0.82));
    awning.position.set(0, 1.76, 0);
    awning.rotation.x = 0.14;
    g.add(box, stripe, awning);
    root.add(g);
  });

  // 多组沿路花坛与指示路标
  const flowerSpecs = [
    [-6.6, 19.8, 0xF2B6C6], [-13.6, 20.4, 0xF2C866],
    [13.4, -8.8, 0x9DC3E0], [21.6, 8.8, 0xE0675A],
    [-16.4, 6.8, 0xF2C866], [8.8, 13.8, 0x7FB7A8],
  ];
  flowerSpecs.forEach(([fx, fz, fCol]) => {
    const fg = new THREE.Group();
    fg.position.set(fx, 0, fz);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.54, 0.28, 14), matte(0xE8DCC4, 0.88));
    pot.position.y = 0.14;
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 10), matte(0x85A572, 0.86));
    bush.scale.set(1.05, 0.65, 1.05);
    bush.position.y = 0.36;
    fg.add(pot, bush);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), matte(fCol, 0.80));
      fl.position.set(Math.cos(a) * 0.28, 0.54, Math.sin(a) * 0.28);
      fg.add(fl);
    }
    root.add(fg);
  });

  // 关键路口方向路标与成对刀旗（组织整齐、贴合路网方向）
  const signposts = [
    { x: -7.8, z: 12.2, lines: ['← 2034赛场', '2026荣耀 →'], rot: 0.25 },
    { x: 10.6, z: -7.2, lines: ['2026·今年荣耀', '六大事件 ↓'], rot: -0.65 },
  ];
  signposts.forEach((sp) => {
    const sg = new THREE.Group();
    sg.position.set(sp.x, 0, sp.z);
    sg.rotation.y = sp.rot;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 1.65, 8), woodMat);
    post.position.y = 0.82;
    const panel = new THREE.Mesh(roundedBoxGeo(1.42, 0.56, 0.10, 0.04), matte(0xFAF3E6, 0.85));
    panel.position.y = 1.44;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.30, 0.46),
      new THREE.MeshBasicMaterial({
        map: makeSignTex(sp.lines, { w: 320, h: 120, bg: '#FFF9EA', fg: '#3554A8', fg2: '#C95D48', border: '#E8C664', fs: 28, fs2: 24 }),
        toneMapped: false,
      })
    );
    face.position.set(0, 1.44, 0.06);
    sg.add(post, panel, face);
    root.add(sg);
  });

  // 退让外缘仪仗刀旗（绝不遮挡任何展板或地面标题，随区域导览依次向上伸长）
  const bannerPairs = [
    [13.4, 15.8, 0xF2C866, 'brand'], [15.4, 13.8, 0xE0675A, 'brand'],
    [14.2, -19.2, 0x3554A8, 'glory'], [16.8, -19.8, 0xE0675A, 'glory'],
  ];
  bannerPairs.forEach(([bx, bz, bCol, zone], idx) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 10), matte(0xFAF3E6, 0.86));
    base.position.y = 0.07;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 2.25, 8), matte(0x7A7068, 0.82));
    pole.position.y = 1.12;
    const cloth = new THREE.Mesh(roundedBoxGeo(0.44, 1.18, 0.03, 0.02), matte(bCol, 0.84));
    cloth.position.set(0.24, 1.50, 0);
    bg.add(base, pole, cloth);
    root.add(bg);
    registerGrowProp(bg, zone, 0.14 + (idx % 2) * 0.18);
  });

  root.revealZoneProps = (zoneId) => {
    growableProps.forEach((p) => {
      if (!zoneId || p.zone === zoneId) {
        p.active = true;
        p.group.visible = true;
      }
    });
  };
  root.revealAllProps = (instant = true) => {
    growableProps.forEach((p) => {
      p.active = true;
      p.group.visible = true;
      if (instant) {
        p.done = true;
        p.age = 1.0;
        p.group.scale.set(1, 1, 1);
      }
    });
  };
  root.resetGrowProps = () => {
    growableProps.forEach((p) => {
      p.active = false;
      p.done = false;
      p.age = 0;
      p.group.visible = false;
      p.group.scale.set(1, 0.001, 1);
    });
  };
  root.updateProps = (dt) => {
    growableProps.forEach((p) => {
      if (!p.active || p.done) return;
      p.age += dt;
      const u = THREE.MathUtils.clamp((p.age - p.delay) / 0.48, 0, 1);
      if (u <= 0) return;
      const c1 = 1.70158, c3 = c1 + 1;
      const ease = u >= 1 ? 1 : 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
      p.group.scale.set(1, Math.max(0.001, ease), 1);
      if (u >= 1) p.done = true;
    });
  };

  scene.add(root);
  return root;
}
