// ============================================================================
// 游乐园手绘线条路网、柔和暖沙展区垫、2026荣耀围合线与地面短标题（districtGrounds.js）
// 视觉准则：
//   - 废除碎石斑点路纹理与黑白方格，改用柔和手绘双边粉笔/彩铅路网（连贯如绘本插画线稿）
//   - 全园铺满修剪条纹体育场绿茵，展区底部配温和浅暖沙米色铺装垫（#EFE6D2）
//   - 为「2026 小将的今年荣耀」绘制独立柔和边界线与区块地面抬头，杜绝与 2024/2025 混杂
//   - 每个车站与活动场景之间铺设手绘引导箭头线 + 清晰艺术手绘地面短标题（绝不遮挡黑板！）
// ============================================================================
import * as THREE from 'three';
import { canvasTexture, crayonGrain, roughLine, rng, FONT } from '../textures.js';

function makeSoftSandPadTex({ rgbA = '239, 230, 210', rgbB = '229, 222, 201', borderRgb = '196, 178, 144', seed = 101 }) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const rand = rng(seed);
  const cx = S / 2;
  const cy = S / 2;

  const pts = [];
  const N = 56;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const wob =
      1 +
      Math.sin(a * 3 + seed) * 0.055 +
      Math.cos(a * 5 - seed * 0.7) * 0.035 +
      Math.sin(a * 7 + 1.3) * 0.018;
    pts.push([cx + Math.cos(a) * 206 * wob, cy + Math.sin(a) * 194 * wob]);
  }

  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip();

  const grad = ctx.createRadialGradient(cx, cy, 32, cx, cy, 224);
  grad.addColorStop(0, `rgba(${rgbA}, 0.88)`);
  grad.addColorStop(0.75, `rgba(${rgbB}, 0.72)`);
  grad.addColorStop(1, 'rgba(239,230,210,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // 细腻暖沙肌理
  for (let i = 0; i < 420; i++) {
    const x = 32 + rand() * (S - 64);
    const y = 32 + rand() * (S - 64);
    const r = 0.9 + rand() * 2.1;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(205, 186, 152, 0.22)' : 'rgba(255, 250, 240, 0.26)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const feather = ctx.createRadialGradient(cx, cy, 152, cx, cy, 238);
  feather.addColorStop(0, 'rgba(0,0,0,0)');
  feather.addColorStop(0.68, 'rgba(0,0,0,0.28)');
  feather.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = feather;
  ctx.fillRect(0, 0, S, S);
  ctx.restore();

  if (borderRgb) {
    for (let i = 0; i < N; i += 3) {
      const a = pts[i];
      const b = pts[(i + 1) % N];
      roughLine(ctx, [a, b], {
        color: `rgba(${borderRgb}, 0.34)`,
        width: 2.6,
        passes: 2,
        jitter: 1.1,
        seed: seed + i,
      });
    }
  }

  crayonGrain(ctx, S, S, 0.1, seed + 17);
  return canvasTexture(c);
}

function makeHandDrawnPathTex(isEntrance = false) {
  const W = 128;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // 饱和温暖的奶米色手绘大道底色（清晰连贯，具有游乐园主干道导向感）
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0.0, 'rgba(244, 231, 204, 0.0)');
  g.addColorStop(0.08, 'rgba(242, 228, 200, 0.94)');
  g.addColorStop(0.50, 'rgba(249, 239, 218, 0.98)');
  g.addColorStop(0.92, 'rgba(242, 228, 200, 0.94)');
  g.addColorStop(1.0, 'rgba(244, 231, 204, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // 两侧手绘彩铅双边线
  [12, 116].forEach((lx, idx) => {
    const pts = [];
    for (let y = 0; y <= H; y += 16) {
      const wob = Math.sin((y / H) * Math.PI * 2 + idx * 1.4) * 1.8;
      pts.push([lx + wob, y]);
    }
    roughLine(ctx, pts, {
      color: 'rgba(176, 148, 108, 0.85)',
      width: 3.2,
      passes: 2,
      jitter: 0.8,
      seed: 901 + idx * 17,
    });
  });

  // 入园主大道加醒目红陶色手绘中线虚线，普通主路加暖金虚线
  ctx.save();
  ctx.strokeStyle = isEntrance ? 'rgba(218, 102, 82, 0.78)' : 'rgba(204, 172, 118, 0.48)';
  ctx.lineWidth = isEntrance ? 6.5 : 3.5;
  ctx.setLineDash(isEntrance ? [26, 22] : [18, 22]);
  ctx.beginPath();
  ctx.moveTo(W / 2, 0);
  ctx.lineTo(W / 2, H);
  ctx.stroke();
  ctx.restore();

  crayonGrain(ctx, W, H, 0.08, 977);
  const tex = canvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeGuideArrowTex(color = '#D96B52') {
  const W = 96;
  const H = 192;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.setLineDash([14, 14]);
  ctx.beginPath();
  ctx.moveTo(W / 2, H - 14);
  ctx.lineTo(W / 2, 34);
  ctx.stroke();
  ctx.setLineDash([]);
  roughLine(ctx, [[W / 2 - 20, 56], [W / 2, 24], [W / 2 + 20, 56]], {
    color,
    width: 6.5,
    passes: 2,
    jitter: 1.2,
    seed: 612,
  });
  return canvasTexture(c);
}

function makeGroundTitleTex(yearTag, shortTitle, accent = '#C95D48') {
  const W = 512;
  const H = 176;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // 极淡暖奶油底晕，绝无硬方框
  const grad = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 236);
  grad.addColorStop(0, 'rgba(255, 251, 240, 0.88)');
  grad.addColorStop(0.72, 'rgba(250, 243, 224, 0.56)');
  grad.addColorStop(1, 'rgba(250, 243, 224, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (yearTag) {
    ctx.font = `800 28px ${FONT}`;
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#FFFDF7';
    ctx.strokeText(yearTag, W / 2, 46, W - 48);
    ctx.fillStyle = accent;
    ctx.fillText(yearTag, W / 2, 46, W - 48);
  }

  ctx.font = `900 44px ${FONT}`;
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#FFFDF7';
  ctx.strokeText(shortTitle, W / 2, yearTag ? 104 : 88, W - 40);
  ctx.fillStyle = '#3D3127';
  ctx.fillText(shortTitle, W / 2, yearTag ? 104 : 88, W - 40);

  // 手绘下划线与两端小星
  roughLine(ctx, [[106, 146], [256, 143], [406, 146]], {
    color: accent,
    width: 4.5,
    passes: 2,
    jitter: 1.4,
    seed: 318,
    alpha: 0.78,
  });

  crayonGrain(ctx, W, H, 0.08, 412);
  return canvasTexture(c);
}

function buildRibbonMesh(curve, width, segments, tex, y = 0.008, renderOrder = 4) {
  const pts = curve.getSpacedPoints(segments);
  const len = curve.getLength();
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const uvs = new Float32Array((segments + 1) * 2 * 2);
  const indices = [];
  const half = width * 0.5;
  const up = new THREE.Vector3(0, 1, 0);
  const tan = new THREE.Vector3();
  const right = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const p = pts[i];
    curve.getTangentAt(Math.min(1, Math.max(0, u)), tan);
    right.crossVectors(tan, up).normalize();
    // 首尾轻微收敛避免切头感
    const capTaper = Math.min(1, u * 16) * Math.min(1, (1 - u) * 16);
    const wNow = half * (0.76 + 0.24 * capTaper);

    const idxV = i * 6;
    positions[idxV + 0] = p.x - right.x * wNow;
    positions[idxV + 1] = y;
    positions[idxV + 2] = p.z - right.z * wNow;
    positions[idxV + 3] = p.x + right.x * wNow;
    positions[idxV + 4] = y;
    positions[idxV + 5] = p.z + right.z * wNow;

    const idxU = i * 4;
    const vCoord = (u * len) / 3.8;
    uvs[idxU + 0] = 0;
    uvs[idxU + 1] = vCoord;
    uvs[idxU + 2] = 1;
    uvs[idxU + 3] = vCoord;

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.94,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.renderOrder = renderOrder;
  return mesh;
}

function makeGiantPitchLinesTex(chalkColor = '#F3E8C9') {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2;
  const cy = S / 2;

  ctx.save();
  ctx.strokeStyle = chalkColor;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';

  const ring = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const r = 186 + Math.sin(a * 9) * 1.8;
    ring.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  roughLine(ctx, ring, { color: chalkColor, width: 5.5, passes: 2, jitter: 1.6, seed: 501, alpha: 0.30 });

  ctx.setLineDash([22, 18]);
  ctx.beginPath();
  ctx.moveTo(cx, 54);
  ctx.lineTo(cx, cy - 186);
  ctx.moveTo(cx, cy + 186);
  ctx.lineTo(cx, S - 54);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(64, cy, 196, -0.75, 0.75);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(S - 64, cy, 196, Math.PI - 0.75, Math.PI + 0.75);
  ctx.stroke();
  ctx.restore();

  crayonGrain(ctx, S, S, 0.12, 509);
  return canvasTexture(c);
}

// 导出公园主路曲线采样点，供 parkScenery 做树簇避让与路灯摆放（对齐 V10 紧凑布局 + 平铺道口）
export const MAIN_ROAD_SPECS = [
  // 中央 R=9.8 外环路（闭环）
  {
    name: 'central_ring',
    closed: true,
    width: 2.30,
    pts: Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      return [Math.cos(a) * 9.8, Math.sin(a) * 9.8];
    }),
  },
  // 入园主大道：西南外口 (-13.0, 36.4) -> 平铺木板道口 (-10.9, 30.2) -> 选人广场 (-10.4, 25.4) -> 南门 (-8.8, 21.8) -> 中央环路 (-4.2, 8.8)
  {
    name: 'entrance_blvd',
    closed: false,
    width: 3.45,
    isEntrance: true,
    pts: [[-13.0, 36.4], [-10.9, 30.2], [-10.4, 25.4], [-8.8, 21.8], [-6.5, 15.2], [-4.2, 8.8]],
  },
  // 西侧压轴通道：中央环路 (-9.6, 1.4) -> (-14.2, 2.5) -> 2034杯东侧入口 (-18.6, 3.6)
  {
    name: 'stadium_2034_west',
    closed: false,
    width: 2.50,
    pts: [[-9.6, 1.4], [-12.6, 2.1], [-15.8, 3.0], [-18.6, 3.6]],
  },
  // 正南分支：中央环路 (1.6, 9.6) -> 造梦空间 (3.4, 20.6)
  {
    name: 'dream_branch',
    closed: false,
    width: 2.15,
    pts: [[1.6, 9.6], [2.2, 13.6], [2.9, 17.2], [3.4, 20.6]],
  },
  // 东南分支：中央环路 (6.8, 7.0) -> 同行者大道/VI工坊 (15.6, 16.0)
  {
    name: 'brand_branch',
    closed: false,
    width: 2.15,
    pts: [[6.8, 7.0], [9.8, 10.0], [12.8, 13.0], [15.6, 16.0]],
  },
  // 紧凑北东游览闭环弧
  {
    name: 'blue_north_east_arc',
    closed: false,
    width: 2.10,
    pts: [
      [-7.2, -6.8],
      [-11.6, -12.6],
      [-4.8, -16.8],
      [5.2, -17.6],
      [14.2, -14.8],
      [20.4, -8.6],
      [22.2, -1.6],
      [19.8, 4.8],
      [14.2, 7.4],
      [9.4, 4.6],
    ],
  },
];

export function getMainRoadCurves() {
  return MAIN_ROAD_SPECS.map((spec) => ({
    name: spec.name,
    width: spec.width,
    closed: spec.closed,
    isEntrance: !!spec.isEntrance,
    curve: new THREE.CatmullRomCurve3(
      spec.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      spec.closed,
      'centripetal'
    ),
  }));
}

export function buildDistrictGrounds(scene, manifest) {
  const root = new THREE.Group();
  root.name = 'DistrictGrounds';

  // 1. 巨型球场极淡奶油粉笔母题线（y = 0.002，紧贴修剪草坪）
  const chalkMat = new THREE.MeshBasicMaterial({
    map: makeGiantPitchLinesTex(manifest?.groundArt?.chalkColor || '#F3E8C9'),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const chalkMesh = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), chalkMat);
  chalkMesh.rotation.x = -Math.PI / 2;
  chalkMesh.position.y = 0.002;
  chalkMesh.renderOrder = 1;
  root.add(chalkMesh);

  // 2. 温和浅暖沙米色有机曲线铺装垫（#EFE6D2，彻底替代一切生硬方底板）
  const sandPads = [
    { x: 0.0,   z: 0.0,   w: 18.8, h: 18.0, rot: 0.08, seed: 11 }, // 星光广场中心圆台
    { x: -9.6,  z: 23.6,  w: 14.8, h: 12.6, rot: 0.42, seed: 12 }, // 入园站 + 6u×4.5u 选人广场
    { x: -19.2, z: 3.6,   w: 22.8, h: 20.8, rot: -0.05, seed: 13 }, // 2034 成长看台压轴大场域
    { x: -8.8,  z: -9.6,  w: 6.8,  h: 6.0,  rot: 0.15, seed: 14 }, // 更衣室小院
    { x: -25.8, z: -10.2, w: 9.8,  h: 8.8,  rot: 0.45, seed: 15 }, // 2017·08 一纸招募
    { x: -19.8, z: -18.2, w: 10.8, h: 9.6,  rot: 0.28, seed: 16 }, // 2018·12 清华签约银杏坪
    { x: -11.2, z: -23.0, w: 10.8, h: 9.2,  rot: 0.12, seed: 17 }, // 2018·08 德国星空杯
    { x: -0.6,  z: -25.6, w: 9.4,  h: 8.2,  rot: 0.0,  seed: 18 }, // 2023·04 达姆首站
    { x: 9.8,   z: -24.2, w: 9.0,  h: 8.0,  rot: -0.22, seed: 22 }, // 2024 荷兰风车战绩区
    { x: 19.6,  z: -17.6, w: 9.0,  h: 8.0,  rot: -0.34, seed: 23 }, // 2025 黄潜启航站
    // 2026「小将的今年荣耀」共享庆典铺装大庭院
    { x: 20.4,  z: -2.2,  w: 20.5, h: 23.0, rot: -0.10, seed: 19 },
    // 东南品牌 VI 展区有机曲线暖沙地垫（彻底替代 11.8×11.8 方底板）
    { x: 16.4,  z: 16.8,  w: 14.5, h: 13.0, rot: -0.62, seed: 20 },
    // 正南全民共创军工造梦区有机曲线暖沙地垫（彻底替代 11.8×11.8 方底板）
    { x: 3.4,   z: 21.4,  w: 14.2, h: 12.6, rot: 0.06,  seed: 21 },
  ];

  sandPads.forEach((p, idx) => {
    const tex = makeSoftSandPadTex({ seed: p.seed });
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      opacity: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = p.rot;
    m.position.set(p.x, 0.003 + idx * 0.0001, p.z);
    m.renderOrder = 2;
    root.add(m);
  });

  // 3. 连续手绘线条主路网（入口红陶虚线大道 + 中央辐射主路）
  const pathTex = makeHandDrawnPathTex(false);
  const entrancePathTex = makeHandDrawnPathTex(true);
  const roadCurves = getMainRoadCurves();
  roadCurves.forEach((rc, i) => {
    const segs = rc.closed ? 72 : 36;
    const tex = rc.isEntrance ? entrancePathTex : pathTex;
    const mesh = buildRibbonMesh(rc.curve, rc.width, segs, tex, 0.014 + i * 0.0002, 4);
    root.add(mesh);
  });

  // 3.5 2026「小将的今年荣耀」专属柔和虚线围合框（对齐 V10 紧凑布局）
  const gloryLoopPts = [
    new THREE.Vector3(11.6, 0, -13.0),
    new THREE.Vector3(22.2, 0, -14.2),
    new THREE.Vector3(29.2, 0, -8.8),
    new THREE.Vector3(30.2, 0, 1.8),
    new THREE.Vector3(27.4, 0, 10.4),
    new THREE.Vector3(17.4, 0, 10.2),
    new THREE.Vector3(13.2, 0, 3.2),
    new THREE.Vector3(11.8, 0, -6.2),
  ];
  const gloryLoopCurve = new THREE.CatmullRomCurve3(gloryLoopPts, true, 'centripetal');
  const gloryDashGeo = new THREE.BoxGeometry(0.18, 0.025, 0.78);
  const gloryDashMat = new THREE.MeshBasicMaterial({ color: 0x3554A8, transparent: true, opacity: 0.58, toneMapped: false });
  const gloryDashCount = 58;
  const gloryDashInst = new THREE.InstancedMesh(gloryDashGeo, gloryDashMat, gloryDashCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < gloryDashCount; i++) {
    const u = i / gloryDashCount;
    const p = gloryLoopCurve.getPointAt(u);
    const t = gloryLoopCurve.getTangentAt(u);
    dummy.position.set(p.x, 0.02, p.z);
    dummy.rotation.set(0, Math.atan2(t.x, t.z), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    gloryDashInst.setMatrixAt(i, dummy.matrix);
  }
  gloryDashInst.instanceMatrix.needsUpdate = true;
  gloryDashInst.renderOrder = 6;
  root.add(gloryDashInst);

  // 3.6 车站到各事件展区的手绘地面引导虚线箭头 + 2026 六大事件时间线串联箭头（对齐 V10 紧凑布局）
  const guidePairs = [
    [[-30.8, -11.0], [-27.6, -10.4], '#D95448'], // 2017站 -> 一纸招募
    [[-23.6, -20.6], [-21.2, -19.0], '#74508C'], // 2018-12站 -> 清华签约
    [[-13.4, -27.0], [-11.8, -24.4], '#28478A'], // 2018-08站 -> 德国星空杯
    [[-0.6, -29.2], [-0.6, -26.2], '#D95448'],   // 2023站 -> 达姆U14
    [[11.4, -27.8], [10.4, -25.4], '#3B7A69'],   // 2024站 -> 荷兰风车
    [[22.6, -21.6], [20.8, -19.0], '#C99532'],   // 2025站 -> 黄潜启航
    [[31.8, -7.8], [28.4, -7.2], '#3554A8'],     // 2026站 -> 今年荣耀区
    [[15.0, -7.8], [16.0, -4.4], '#3554A8'],     // 4月 意大利 -> 4月 Brava
    [[18.4, -5.2], [23.0, -10.8], '#A8324C'],    // 4月 Brava -> 6月 拉玛西亚
    [[25.4, -10.6], [26.0, -8.2], '#C95D48'],    // 6月 拉玛西亚 -> 8月 杭州女足
    [[26.6, -3.4], [27.0, -0.2], '#2E6CB8'],     // 8月 杭州女足 -> 9月 西班牙人
    [[26.2, 3.6], [24.4, 6.2], '#C95D48'],       // 9月 西班牙人 -> 10月 日本两冠
  ];
  guidePairs.forEach(([fromPt, toPt, colHex]) => {
    const dx = toPt[0] - fromPt[0];
    const dz = toPt[1] - fromPt[1];
    const dist = Math.hypot(dx, dz);
    const tex = makeGuideArrowTex(colHex);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, Math.max(2.2, dist)),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.78, toneMapped: false })
    );
    m.rotation.order = 'YXZ';
    m.rotation.y = Math.atan2(dx, dz) + Math.PI;
    m.rotation.x = -Math.PI / 2;
    m.position.set((fromPt[0] + toPt[0]) * 0.5, 0.018, (fromPt[1] + toPt[1]) * 0.5);
    m.renderOrder = 7;
    root.add(m);
  });

  // 3.7 全园交互展区手绘艺术地面短标题（对齐 V10 紧凑布局，入口选人广场保持地面清爽）
  const groundTitles = [
    { x: -7.4,  z: 17.6, y: '入园欢迎站', t: '十周年足球乐园 · 欢迎归来', col: '#D95448', w: 4.8, rot: -0.45 },
    { x: 0.0,   z: 7.2,  y: 'CENTRAL HUB', t: '星光抽卡广场', col: '#C96D3B', w: 5.0, rot: -0.45 },
    { x: -25.8, z: -6.4, y: '2017·08 始发', t: '一纸招募令', col: '#D95448', w: 4.1, rot: -0.45 },
    { x: -19.6, z: -14.2, y: '2018·12 体教融合', t: '清华附中签约', col: '#74508C', w: 4.3, rot: -0.45 },
    { x: -11.2, z: -19.2, y: '2018·08 欧洲首冠', t: '德国星空杯', col: '#28478A', w: 4.2, rot: -0.45 },
    { x: -0.6,  z: -21.0, y: '2023·04 留洋启程', t: '达姆 U14 · 变身', col: '#D95448', w: 4.2, rot: -0.48 },
    { x: 9.8,   z: -20.6, y: '2024·05 荷兰', t: 'Marveld 战绩风车', col: '#3B7A69', w: 4.3, rot: -0.48 },
    { x: 18.0,  z: -14.8, y: '2025 西甲', t: '黄潜启航 · 变身', col: '#C8922A', w: 4.2, rot: -0.48 },
    { x: 9.2,   z: -11.6, y: '★ 2026 六大高光 ★', t: '小将的今年荣耀区', col: '#2C4B98', w: 4.6, rot: -0.48 },
    { x: 14.2,  z: -6.2,  y: '2026·04 意大利', t: '夺冠空翻庆典', col: '#2C4B98', w: 4.2, rot: -0.48 },
    { x: 24.4,  z: -10.2, y: '2026·06 西班牙', t: '拉玛西亚 · 变身', col: '#A8324C', w: 4.1, rot: -0.45 },
    { x: 26.2,  z: -3.2,  y: '2026·08 杭州', t: '女足首批选拔', col: '#C95D48', w: 4.1, rot: -0.45 },
    { x: 16.0,  z: 1.8,   y: '2026·04 西班牙', t: 'Brava 点球舞台', col: '#4B8258', w: 4.2, rot: -0.45 },
    { x: 27.0,  z: 4.6,   y: '2026·09 西甲', t: '西班牙人 · 变身', col: '#2E6CB8', w: 4.1, rot: -0.45 },
    { x: 22.8,  z: 12.2,  y: '2026·10 日本', t: '两天两冠双奖杯', col: '#C95D48', w: 4.3, rot: -0.45 },
    { x: -8.6,  z: 7.8,   y: '压轴终点站', t: '2034杯 · 成长看台', col: '#C9704C', w: 4.8, rot: -0.45 },
    { x: 18.2,  z: 20.6,  y: 'PARTNERS', t: '同行者大道', col: '#C88D2E', w: 4.4, rot: -0.45 },
    { x: 3.4,   z: 25.4,  y: 'CO-CREATE', t: '全民造梦空间', col: '#3B7BA8', w: 4.4, rot: -0.45 },
  ];
  groundTitles.forEach((gt, i) => {
    const tex = makeGroundTitleTex(gt.y, gt.t, gt.col);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(gt.w, gt.w * (176 / 512)),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    m.rotation.order = 'YXZ';
    m.rotation.y = gt.rot;
    m.rotation.x = -Math.PI / 2;
    m.position.set(gt.x, 0.022 + i * 0.0001, gt.z);
    m.renderOrder = 8;
    root.add(m);
  });

  // 4. 小巧 0.56u 踏石彩蛋路径（仅连至更衣室与清华园西北捷径）
  const stonePaths = [
    [[-10.2, 0.2], [-11.5, -1.2], [-12.8, -2.5]],
    [[-14.2, -5.2], [-15.8, -9.5], [-16.8, -14.2], [-17.4, -18.2]],
  ];
  const stonePts = [];
  const rand = rng(202612);
  stonePaths.forEach((ctrl) => {
    const curve = new THREE.CatmullRomCurve3(
      ctrl.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      false,
      'centripetal'
    );
    const len = curve.getLength();
    const count = Math.max(4, Math.floor(len / 1.15));
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      const lat = (i % 2 === 0 ? 1 : -1) * (0.14 + rand() * 0.14);
      stonePts.push({
        x: p.x - t.z * lat,
        z: p.z + t.x * lat,
        sx: 0.44 + rand() * 0.14,
        sz: 0.36 + rand() * 0.12,
        ry: Math.atan2(t.x, t.z) + (rand() - 0.5) * 0.45,
        col: rand() > 0.35 ? 0xEFE4CE : 0xE6D6B2,
      });
    }
  });

  const stoneGeo = new THREE.CylinderGeometry(0.46, 0.50, 0.04, 12);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  const stones = new THREE.InstancedMesh(stoneGeo, stoneMat, stonePts.length);
  const col = new THREE.Color();
  stonePts.forEach((s, i) => {
    dummy.position.set(s.x, 0.018, s.z);
    dummy.rotation.set(0, s.ry, 0);
    dummy.scale.set(s.sx, 1, s.sz);
    dummy.updateMatrix();
    stones.setMatrixAt(i, dummy.matrix);
    stones.setColorAt(i, col.setHex(s.col));
  });
  stones.instanceMatrix.needsUpdate = true;
  if (stones.instanceColor) stones.instanceColor.needsUpdate = true;
  root.add(stones);

  // 5. 奖杯护送金线（#F2B544 顺时针弧形虚线，贴合 V10 铁轨内缘）
  const escortPts = [];
  const rx = (manifest?.railway?.rx ?? 35.8) - 3.6;
  const rz = (manifest?.railway?.rz ?? 32.2) - 3.4;
  // 顺时针角度：从 +8°(东 2026荣耀站旁) 递增至 +174°(西 2034终点站)
  for (let i = 0; i <= 36; i++) {
    const deg = 8 + (i / 36) * 166;
    const rad = THREE.MathUtils.degToRad(deg);
    escortPts.push(new THREE.Vector3(Math.cos(rad) * rx, 0, Math.sin(rad) * rz));
  }
  const escortCurve = new THREE.CatmullRomCurve3(escortPts, false, 'centripetal');
  const dashCount = 46;
  const dashGeo = new THREE.BoxGeometry(0.32, 0.035, 1.05);
  const dashMat = new THREE.MeshBasicMaterial({
    color: 0xF2B544,
    transparent: true,
    opacity: 0.88,
    toneMapped: false,
  });
  const dashInst = new THREE.InstancedMesh(dashGeo, dashMat, dashCount);
  for (let i = 0; i < dashCount; i++) {
    const u = (i + 0.5) / dashCount;
    const p = escortCurve.getPointAt(u);
    const t = escortCurve.getTangentAt(u);
    dummy.position.set(p.x, 0.022, p.z);
    dummy.rotation.set(0, Math.atan2(t.x, t.z), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dashInst.setMatrixAt(i, dummy.matrix);
  }
  dashInst.instanceMatrix.needsUpdate = true;
  dashInst.renderOrder = 6;
  root.add(dashInst);

  // 6. 2034 大看台外圈西侧木桩装饰护栏
  const postGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.52, 10);
  const postMat = new THREE.MeshStandardMaterial({ color: 0xC69A6B, roughness: 0.88, metalness: 0 });
  for (let i = 0; i < 9; i++) {
    const a = 2.15 + i * 0.24;
    const m = new THREE.Mesh(postGeo, postMat);
    m.position.set(-28.4 + Math.cos(a) * 14.5, 0.26, 3.6 + Math.sin(a) * 13.5);
    root.add(m);
  }

  scene.add(root);
  return root;
}
