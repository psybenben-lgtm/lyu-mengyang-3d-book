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

export function buildParkScenery(scene, railCurve, manifest = null) {
  const root = new THREE.Group();
  root.name = 'ParkScenery';
  const rand = rng(7749);

  // =========================================================================
  // 1. 严格避让表（动态吸收 manifest 全部展区 + 南口西南侧镜头视线锥清空！）
  // =========================================================================
  const exclusions = [
    [0, 0, 10.2],        // 星光广场
    [-9.6, 23.6, 8.2],   // 南门与 6u×4.5u 选人广场
    [-10.9, 30.2, 6.2],  // 南口平铺木板平交道口
    [9.2, -11.6, 4.4],   // 2026 荣耀区地面标题净空
  ];
  if (manifest?.stages) {
    for (const st of manifest.stages) {
      if (st.id === 'expedition') continue;
      const r = st.footprint
        ? Math.hypot(st.footprint.w * 0.5, st.footprint.d * 0.5) + 1.8
        : 6.2;
      exclusions.push([st.x, st.z, r]);
    }
  }
  if (manifest?.outfitStations) {
    for (const os of manifest.outfitStations) {
      exclusions.push([os.x, os.z, 4.4]);
    }
  }

  // 西南跟拍镜头（Pitch 52° / Yaw -32°）从 (-0.530, +0.848) 方向俯瞰南门选人广场：
  // 彻底清理落在此视线锥内的一切树木、绿篱、灯杆与旗杆，确保入口跟拍 100% 清透零遮挡！
  const entCfg = manifest?.stages?.find((s) => s.id === 'entrance');
  const sightOriginX = entCfg?.x ?? -8.8;
  const sightOriginZ = entCfg?.z ?? 21.8;
  const camDirX = -0.530;
  const camDirZ = 0.848;
  function isInEntranceSightCone(x, z, extraPad = 0) {
    const dx = x - sightOriginX;
    const dz = z - sightOriginZ;
    const along = dx * camDirX + dz * camDirZ; // > 0 表示位于南门西南镜头方向前侧
    if (along < -1.5 || along > 34.0) return false;
    const perp = Math.abs(dx * camDirZ - dz * camDirX);
    const halfWidth = 6.2 + Math.max(0, along) * 0.34 + extraPad;
    return perp < halfWidth;
  }

  const railSamples = railCurve ? railCurve.getSpacedPoints(220) : [];
  const roadCurves = getMainRoadCurves();
  const roadSamples = roadCurves.flatMap((rc) => rc.curve.getSpacedPoints(48));

  function isClearForInnerCluster(x, z, extraMargin = 0) {
    if (Math.hypot(x, z) > 44.5) return false;
    if (isInEntranceSightCone(x, z, extraMargin)) return false;
    if (exclusions.some(([ex, ez, r]) => Math.hypot(x - ex, z - ez) < r + extraMargin)) return false;
    if (railSamples.some((p) => Math.hypot(x - p.x, z - p.z) < 2.5 + extraMargin)) return false;
    if (roadSamples.some((p) => Math.hypot(x - p.x, z - p.z) < 2.1 + extraMargin)) return false;
    return true;
  }

  // =========================================================================
  // 2. InstancedMesh 批次生成：全域森林围合 + 内部成团树木群落（收紧贴合 V10 铁轨）
  // =========================================================================
  const hedgeRecords = [];
  const trunkRecords = [];
  const crownRecords = [];

  const hedgePalette = [0x85A572, 0x96B584, 0xA9C495];
  // 扩大西南入口开口，杜绝任何外圈大树遮挡南门跟拍镜头
  const isEntryGap = (angDeg) => angDeg >= 92 && angDeg <= 138;

  const railRx = manifest?.railway?.rx ?? 35.8;
  const railRz = manifest?.railway?.rz ?? 32.2;

  // (A) 铁轨外缘连续起伏的软胶绿篱与林缘第一排
  for (let i = 0; i < 128; i++) {
    const angDeg = (i / 128) * 360;
    if (isEntryGap(angDeg)) continue;
    const rad = THREE.MathUtils.degToRad(angDeg);
    const rrOff = 3.0 + Math.sin(i * 1.7) * 0.7 + (rand() - 0.5) * 0.5;
    const x = Math.cos(rad) * (railRx + rrOff);
    const z = Math.sin(rad) * (railRz + rrOff);
    if (isInEntranceSightCone(x, z, 1.0)) continue;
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

  // (B) 外圈双层林带（紧贴 V10 铁轨外缘收边）
  for (let layer = 0; layer < 2; layer++) {
    const count = layer === 0 ? 96 : 86;
    const offR = layer === 0 ? 6.2 : 10.6;
    for (let i = 0; i < count; i++) {
      const angDeg = (i / count) * 360 + layer * 2.1;
      if (isEntryGap(angDeg)) continue;
      const rad = THREE.MathUtils.degToRad(angDeg);
      const jitter = Math.sin(i * 2.3 + layer) * 1.2 + (rand() - 0.5) * 1.0;
      const x = Math.cos(rad) * (railRx + offR + jitter);
      const z = Math.sin(rad) * (railRz + offR + jitter);
      if (isInEntranceSightCone(x, z, 1.2)) continue;
      if (exclusions.some(([ex, ez, r]) => Math.hypot(x - ex, z - ez) < r)) continue;
      const sc = (layer === 0 ? 0.92 : 1.08) + rand() * 0.50;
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

  // (C) 各大展区交界缝隙与背侧自然收边树团（含品牌区/军工造梦区背侧收边树簇）
  const clusterSpecs = [
    { cx: -11.4, cz: -14.2, count: 5, spread: 2.3 }, // 广场与清华/北站西北角缝隙
    { cx: 11.4,  cz: 10.6,  count: 5, spread: 2.2 }, // 荣耀区与同行者大道缝隙
    { cx: 28.6,  cz: 14.2,  count: 5, spread: 2.4 }, // 日本两冠东南侧与铁路之间
    { cx: 10.6,  cz: 20.6,  count: 5, spread: 2.2 }, // 同行者大道与造梦空间之间
    { cx: 21.8,  cz: 20.8,  count: 5, spread: 2.3 }, // 品牌区东南背侧自然收边树簇
    { cx: 4.8,   cz: 27.6,  count: 5, spread: 2.2 }, // 造梦区南侧背侧自然收边树簇
    { cx: -24.2, cz: -4.8,  count: 4, spread: 2.1 }, // 2034 看台北翼密林
    { cx: -24.0, cz: 14.8,  count: 5, spread: 2.4 }, // 2034 看台南翼密林
    { cx: -2.2,  cz: 16.4,  count: 4, spread: 1.9 }, // 入园东侧与造梦空间缓冲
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
    [-24.2, -16.2, 0.90],
    [-22.8, -22.2, 0.94],
    [-16.4, -23.8, 0.88],
    [-14.6, -14.6, 0.84],
  ];
  ginkgoPositions.forEach(([x, z, s], i) => {
    if (!isClearForInnerCluster(x, z)) return;
    const t = createBoutiqueTree('ginkgo', s, 210 + i);
    t.position.set(x, 0, z);
    t.rotation.y = rand() * Math.PI * 2;
    root.add(t);
  });

  // 樱花树严禁落在西南入口视线锥内，仅在南门北侧与中央广场两翼点缀
  const sakuraPositions = [
    [-13.8, 17.8, 0.88], // 南门西北侧背衬樱花
    [-3.6,  19.2, 0.86], // 南门东北侧背衬樱花
    [7.8,   8.2,  0.84], // 中央广场东南缘点缀
    [-8.0,  7.0,  0.82], // 中央广场西南缘点缀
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
  const poleMat = matte(0x6D7E6E, 0.76);
  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xFFF3D1,
    emissive: 0xF5B954,
    emissiveIntensity: 0.72,
    roughness: 0.45,
  });
  const capMat = matte(0x5B5149, 0.75);
  const goldMat = matte(0xF3D58C, 0.74);
  const bannerTex10 = makeSignTex(['10TH'], {
    w: 96, h: 160, bg: '#E59482', fg: '#FFFDF7', border: '#F3D58C', fs: 32, radius: 14,
  });
  const bannerFaceMat = new THREE.MeshBasicMaterial({ map: bannerTex10, side: THREE.DoubleSide, toneMapped: false });
  const poleGeo = new THREE.CylinderGeometry(0.04, 0.055, 1.50, 8);
  const globeGeo = new THREE.SphereGeometry(0.145, 10, 8);
  const capGeo = new THREE.ConeGeometry(0.20, 0.14, 10);
  const lampBaseGeo = roundedBoxGeo(0.28, 0.10, 0.28, 0.04);
  const collarGeo = new THREE.TorusGeometry(0.06, 0.018, 6, 12);
  const bannerArmGeo = roundedBoxGeo(0.24, 0.025, 0.025, 0.01);
  const bannerPlaneGeo = new THREE.PlaneGeometry(0.18, 0.30);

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
        if (isInEntranceSightCone(lx, lz, 0.5)) return;
        if (exclusions.some(([ex, ez, r]) => Math.hypot(lx - ex, lz - ez) < Math.min(r, 4.4))) return;
        const g = new THREE.Group();
        g.position.set(lx, 0, lz);
        g.rotation.y = Math.atan2(nx * s, nz * s);
        const lBase = new THREE.Mesh(lampBaseGeo, poleMat);
        lBase.position.y = 0.05;
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.y = 0.78;
        const collar = new THREE.Mesh(collarGeo, goldMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 0.56;
        const globe = new THREE.Mesh(globeGeo, globeMat);
        globe.position.y = 1.56;
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.y = 1.68;
        const arm = new THREE.Mesh(bannerArmGeo, poleMat);
        arm.position.set(0.12, 1.30, 0);
        const flag = new THREE.Mesh(bannerPlaneGeo, bannerFaceMat);
        flag.position.set(0.16, 1.12, 0);
        g.add(lBase, pole, collar, globe, cap, arm, flag);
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
  // 6. 游乐园小亭子 / 零食补给推车 / 路标指示柱 / 花坛（全部避开入口视线锥与展区）
  // =========================================================================
  const pavilions = [
    { x: -10.8, z: 12.2, roofHex: 0xE0675A, trimHex: 0xFAF3E6, rot: 0.32 },
    { x: 10.6,  z: 10.2, roofHex: 0x3554A8, trimHex: 0xF2C866, rot: -0.45 },
    { x: -5.4,  z: -14.0, roofHex: 0x7FB7A8, trimHex: 0xFAF3E6, rot: 0.18 },
  ];
  pavilions.forEach((pv) => {
    if (isInEntranceSightCone(pv.x, pv.z, 0.6)) return;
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

  // 2 座零食补给小推车（严格避开入口视线）
  const carts = [
    { x: -12.2, z: 15.6, rot: 0.42, col: 0xE0675A },
    { x: 12.4,  z: 4.8,  rot: -0.78, col: 0xF2C866 },
  ];
  carts.forEach((ct) => {
    if (isInEntranceSightCone(ct.x, ct.z, 0.6)) return;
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

  // 多组沿路花坛与指示路标（避开入口视线锥）
  const flowerSpecs = [
    [-4.6, 16.8, 0xF2B6C6], [-11.8, 16.4, 0xF2C866],
    [11.8, -7.8, 0x9DC3E0], [20.2, 7.6, 0xE0675A],
    [-14.6, 6.2, 0xF2C866], [8.2, 12.6, 0x7FB7A8],
  ];
  flowerSpecs.forEach(([fx, fz, fCol]) => {
    if (isInEntranceSightCone(fx, fz, 0.4)) return;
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

  // 退让外缘仪仗刀旗（绝不遮挡任何展板、地面标题或品牌区雕塑，随区域导览依次向上伸长）
  const bannerPairs = [
    [10.8, 14.4, 0xF2C866, 'brand'], [12.4, 12.2, 0xE0675A, 'brand'],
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

  // 街景小件升级（源自 StreetscapeKit）：三角彩旗拉绳 + 路边 3 颗彩色迷你足球簇（严格避让南门视线锥）
  const buntingFlagShape = new THREE.Shape();
  buntingFlagShape.moveTo(-0.13, 0);
  buntingFlagShape.lineTo(0.13, 0);
  buntingFlagShape.lineTo(0, -0.26);
  buntingFlagShape.closePath();
  const buntingFlagGeo = new THREE.ExtrudeGeometry(buntingFlagShape, { depth: 0.012, bevelEnabled: false });
  const buntingPalette = [0xE59482, 0xF3D58C, 0x8AA5CF, 0xA9D2C1, 0xF2BCB2, 0xFBF5E9];
  const buntingSpecs = [
    { x: 9.2,  z: 14.8, len: 3.8, rot: -0.58, zone: 'brand' },
    { x: -3.2, z: 12.6, len: 3.6, rot: 0.36,  zone: 'dream' },
    { x: 7.4,  z: -8.6, len: 3.8, rot: -0.45, zone: 'glory' },
  ];
  buntingSpecs.forEach((bs, bi) => {
    if (isInEntranceSightCone(bs.x, bs.z, 1.0)) return;
    const g = new THREE.Group();
    g.position.set(bs.x, 0, bs.z);
    g.rotation.y = bs.rot;
    const half = bs.len * 0.5;
    const postH = 2.05;
    [-1, 1].forEach((s) => {
      const pBase = new THREE.Mesh(roundedBoxGeo(0.28, 0.10, 0.28, 0.04), matte(0xA98260, 0.86));
      pBase.position.set(s * half, 0.05, 0);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, postH, 10), woodMat);
      post.position.set(s * half, postH * 0.5, 0);
      const topBall = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), goldMat);
      topBall.position.set(s * half, postH + 0.05, 0);
      g.add(pBase, post, topBall);
    });
    const y0 = postH - 0.12;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-half, y0, 0),
      new THREE.Vector3(0, y0 - 0.68, 0),
      new THREE.Vector3(half, y0, 0)
    );
    const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.015, 6, false), matte(0xE6DBC4, 0.88));
    g.add(rope);
    const nFlags = 8;
    for (let i = 0; i < nFlags; i++) {
      const u = (i + 0.5) / nFlags;
      const pt = curve.getPoint(u);
      const tan = curve.getTangent(u);
      const fl = new THREE.Mesh(buntingFlagGeo, matte(buntingPalette[(i + bi) % buntingPalette.length], 0.84));
      fl.position.copy(pt);
      fl.rotation.z = Math.atan2(tan.y, tan.x);
      g.add(fl);
    }
    root.add(g);
    registerGrowProp(g, bs.zone, 0.18 + bi * 0.08);
  });

  // 路边彩色迷你小足球草簇（避开南门视线与道路中心）
  const ballClusters = [
    { x: 6.2,  z: 8.6 },
    { x: -8.6, z: 10.6 },
    { x: 9.8,  z: 18.8 },
  ];
  const miniBallGeo = new THREE.SphereGeometry(0.16, 12, 10);
  const miniTuftGeo = new THREE.SphereGeometry(0.11, 8, 6);
  ballClusters.forEach(({ x, z }) => {
    if (isInEntranceSightCone(x, z, 0.8)) return;
    if (exclusions.some(([ex, ez, r]) => Math.hypot(x - ex, z - ez) < Math.min(r, 4.0))) return;
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    [[-0.22, 0.18], [0.46, -0.08], [0.16, -0.32]].forEach(([tx, tz], ti) => {
      const tuft = new THREE.Mesh(miniTuftGeo, matte(ti % 2 ? 0x8DB07A : 0xA4BE8E, 0.86));
      tuft.scale.set(1.1, 0.65, 1.1);
      tuft.position.set(tx, 0.04, tz);
      cg.add(tuft);
    });
    [[0, 0, 0xFAF3E6, 0x5A73A2], [0.38, 0.14, 0xFAF3E6, 0xDC6B56], [0.15, -0.30, 0xF3D58C, 0x8AA5CF]].forEach(([bx, bz, cMain, cBelt]) => {
      const b = new THREE.Mesh(miniBallGeo, matte(cMain, 0.82));
      b.position.set(bx, 0.16, bz);
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.025, 6, 14), matte(cBelt, 0.82));
      belt.position.set(bx, 0.16, bz);
      belt.rotation.set(0.6, 0.4, 0);
      cg.add(b, belt);
    });
    root.add(cg);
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
