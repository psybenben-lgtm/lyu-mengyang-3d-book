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

function makeBrickTilePadTex(seed = 211) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const rand = rng(seed);
  const cx = S / 2;
  const cy = S / 2;

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const wob = 1 + Math.sin(a * 4 + seed) * 0.045 + Math.cos(a * 3 - seed * 0.5) * 0.03;
    const x = cx + Math.cos(a) * 218 * wob;
    const y = cy + Math.sin(a) * 212 * wob;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = '#EFE6D2';
  ctx.fillRect(0, 0, S, S);

  // 柔和圆角小砖拼花（低对比暖米色，不刺眼）
  const step = 46;
  for (let gx = 12; gx < S - 12; gx += step) {
    for (let gy = 12; gy < S - 12; gy += step) {
      const jitter = (rand() - 0.5) * 4;
      ctx.fillStyle = rand() > 0.45 ? '#E6DAC2' : '#E2D5BA';
      ctx.beginPath();
      ctx.roundRect(gx + 3, gy + 3, step - 7, step - 7, 10);
      ctx.fill();
      ctx.fillStyle = rand() > 0.5 ? '#F4ECD9' : '#EFE5D0';
      ctx.beginPath();
      ctx.roundRect(gx + 5 + jitter * 0.2, gy + 5, step - 11, step - 11, 8);
      ctx.fill();
    }
  }
  ctx.restore();

  // 柔和边缘羽化，自然融入草坪与路网
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const feather = ctx.createRadialGradient(cx, cy, 150, cx, cy, 240);
  feather.addColorStop(0, 'rgba(0,0,0,0)');
  feather.addColorStop(0.65, 'rgba(0,0,0,0.35)');
  feather.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = feather;
  ctx.fillRect(0, 0, S, S);
  ctx.restore();

  crayonGrain(ctx, S, S, 0.09, seed + 13);
  return canvasTexture(c);
}

function makeTimelineRingTex() {
  const W = 256;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const rand = rng(719);

  // 从外缘草坪平滑过渡至暖米石板时光带，再过渡回内圈绿茵（头尾同色统一）
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0.00, 'rgba(241, 229, 204, 0.0)');
  g.addColorStop(0.06, 'rgba(241, 229, 204, 0.86)');
  g.addColorStop(0.50, 'rgba(247, 238, 217, 0.92)');
  g.addColorStop(0.94, 'rgba(241, 229, 204, 0.86)');
  g.addColorStop(1.00, 'rgba(241, 229, 204, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // 柔和微圆石砖与彩铅点缀纹理（一致地纹串联全部 16 站与内环 16 事件）
  for (let i = 0; i < 65; i++) {
    const x = 22 + rand() * (W - 44);
    const y = 8 + rand() * (H - 16);
    const rw = 8 + rand() * 14;
    const rh = 6 + rand() * 10;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(225, 209, 178, 0.22)' : 'rgba(255, 250, 238, 0.25)';
    ctx.beginPath();
    ctx.roundRect(x, y, rw, rh, 4);
    ctx.fill();
  }

  // 双侧彩铅虚线镶边，清晰划分外环十年时光带与内圈中庭
  [20, W - 20].forEach((bx, bi) => {
    const pts = [];
    for (let y = 0; y <= H; y += 16) {
      pts.push([bx + Math.sin((y / H) * Math.PI * 2 + bi * 1.3) * 1.8, y]);
    }
    roughLine(ctx, pts, { color: 'rgba(182, 152, 110, 0.72)', width: 3.0, passes: 2, jitter: 0.7, seed: 820 + bi });
  });

  crayonGrain(ctx, W, H, 0.08, 833);
  const tex = canvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// 导出公园主路曲线采样点（缩圈 V10.2 全连通无断头路网 + 对齐 16 站内侧环道与东南跨海栈桥）
export const MAIN_ROAD_SPECS = [
  // 1. 中央 R=7.8 外环路（闭环）
  {
    name: 'central_ring',
    closed: true,
    width: 2.10,
    pts: Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2;
      const wob = 1 + 0.02 * Math.sin(a * 3);
      return [Math.cos(a) * 7.8 * wob, Math.sin(a) * 7.8 * wob];
    }),
  },
  // 2. 全园 16 站内侧漫步环道（rx=21.8, rz=19.6 闭环，串联全部 16 块平行铁轨事件区）
  {
    name: 'inner_stroll_ring',
    closed: true,
    width: 2.05,
    pts: Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      const wave = 1 + 0.02 * Math.sin(3 * a);
      return [Math.cos(a) * 21.8 * wave, Math.sin(a) * 19.6 * wave];
    }),
  },
  // 3. 入园主大道：西南外口 -> 南口平交道口 -> 选人广场 -> 南门 -> 汇入 central_ring
  {
    name: 'entrance_blvd',
    closed: false,
    width: 3.35,
    isEntrance: true,
    pts: [[-11.8, 34.5], [-10.0, 28.4], [-8.6, 24.8], [-7.2, 21.4], [-4.6, 13.5], [-2.8, 7.6]],
  },
  // 4. 西侧通道：central_ring -> 2034杯东侧主入口
  {
    name: 'stadium_2034_west',
    closed: false,
    width: 2.30,
    pts: [[-7.6, 1.0], [-11.5, 1.4], [-15.6, 1.4]],
  },
  // 5. 东北放射大道：central_ring -> 同行者奖杯大道 (11.8, -8.6) -> 汇入 inner_stroll_ring
  {
    name: 'brand_ne_spoke',
    closed: false,
    width: 2.15,
    pts: [[5.6, -5.2], [11.8, -8.6], [17.4, -12.6]],
  },
  // 6. 东南放射大道：central_ring -> 军工造梦大营地 (11.6, 10.6) -> 衔接跨海木栈桥起点 (16.2, 16.8)
  {
    name: 'dream_pier_spoke',
    closed: false,
    width: 2.25,
    pts: [[5.6, 5.2], [11.6, 10.6], [16.2, 16.8]],
  },
  // 7. 正北连接线：central_ring -> 北环留学区 -> 汇入 inner_stroll_ring
  {
    name: 'north_spoke',
    closed: false,
    width: 1.95,
    pts: [[0.0, -7.8], [-1.2, -14.2], [-1.6, -19.8]],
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

  // 1.5 外环十年事件统一时光地纹带（从南门左侧 01 始发站顺时针一脉贯穿至 16 终点站）
  const railCfg = manifest?.railway || { rx: 32.8, rz: 30.2, wave: 0.02 };
  const ringPts = [];
  for (let d = 123; d <= 433; d += 3) {
    const th = THREE.MathUtils.degToRad(d);
    const wave = 1 + (railCfg.wave ?? 0.02) * Math.sin(3 * th);
    ringPts.push(new THREE.Vector3(
      railCfg.rx * 0.905 * Math.cos(th) * wave,
      0,
      railCfg.rz * 0.905 * Math.sin(th) * wave
    ));
  }
  const ringBandCurve = new THREE.CatmullRomCurve3(ringPts, false, 'centripetal');
  const ringBandMesh = buildRibbonMesh(ringBandCurve, 13.8, 160, makeTimelineRingTex(), 0.004, 1);
  ringBandMesh.material.opacity = 0.88;
  root.add(ringBandMesh);

  // 2. 温和浅暖沙米色有机曲线铺装垫（#EFE6D2，聚焦内区核心板块，与外环一致时光带自然衔接）
  const sandPads = [
    { x: 0.0,   z: 0.0,   w: 15.8, h: 15.0, rot: 0.08,  seed: 11 }, // 星光广场中心圆台
    { x: -7.2,  z: 21.4,  w: 13.8, h: 11.4, rot: 0.35,  seed: 12 }, // 入园站 + 选人广场
    { x: -15.6, z: 1.4,   w: 18.2, h: 16.8, rot: 0.10,  seed: 13 }, // 2034 成长看台压轴大场域
    { x: -10.8, z: -12.8, w: 6.4,  h: 5.8,  rot: 0.15,  seed: 14 }, // 更衣室小院
    { x: 11.8,  z: -8.6,  w: 15.2, h: 12.8, rot: -0.55, seed: 20 }, // 扩建：同行者奖杯大道
    { x: 11.6,  z: 10.6,  w: 15.8, h: 13.4, rot: -0.64, seed: 21 }, // 扩建：军工造梦大营地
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

  // 2.5 柔和圆角小砖地垫（参考图 1 质感：羽化有机边缘，铺设在南门院落与中央广场外圈 4 个休闲角）
  const brickTex = makeBrickTilePadTex(211);
  const brickPads = [
    { x: -7.2, z: 21.4, w: 11.2, h: 9.2, rot: -0.35 }, // 南门欢迎院落小砖地
    { x: -5.2, z: -5.2, w: 4.4,  h: 4.4, rot: 0.22 },  // 中央广场西北休闲角
    { x: 5.2,  z: -5.2, w: 4.4,  h: 4.4, rot: -0.18 }, // 中央广场东北休闲角
    { x: -5.2, z: 5.2,  w: 4.4,  h: 4.4, rot: -0.25 }, // 中央广场西南休闲角
    { x: 5.2,  z: 5.2,  w: 4.4,  h: 4.4, rot: 0.30 },  // 中央广场东南休闲角
  ];
  brickPads.forEach((bp, idx) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(bp.w, bp.h),
      new THREE.MeshBasicMaterial({
        map: brickTex,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        opacity: 0.86,
        polygonOffset: true,
        polygonOffsetFactor: -1.5,
        polygonOffsetUnits: -1.5,
      })
    );
    m.rotation.order = 'YXZ';
    m.rotation.y = bp.rot;
    m.rotation.x = -Math.PI / 2;
    m.position.set(bp.x, 0.009 + idx * 0.0001, bp.z);
    m.renderOrder = 3;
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

  // 3.5 外环 16 站至内侧对应平行事件区的手绘地面引导箭头（外站台 → 内事件一一呼应）
  const guidePairs = [
    [[-21.2, 20.8], [-19.4, 19.2], '#D95448'], // 01 站 -> 一纸招募
    [[-27.8, 13.6], [-25.4, 12.4], '#28478A'], // 02 站 -> 德国星空杯
    [[-30.8, 4.4],  [-28.2, 4.1],  '#74508C'], // 03 站 -> 清华签约
    [[-12.2, -26.2],[-11.0, -23.8],'#D95448'], // 07 站 -> 达姆U14
    [[7.9, -27.8],  [7.2, -25.0],  '#3B7A69'], // 09 站 -> 荷兰风车
    [[17.2, -23.4], [15.6, -21.2], '#C99532'], // 10 站 -> 黄潜启航
    [[24.0, -16.8], [21.8, -15.2], '#3554A8'], // 11 站 -> 意大利夺冠
    [[29.0, -8.8],  [26.2, -8.0],  '#A8324C'], // 12 站 -> 拉玛西亚
    [[30.8, 0.5],   [27.8, 0.4],   '#C95D48'], // 13 站 -> 杭州女足
    [[29.4, 9.8],   [26.6, 8.9],   '#3554A8'], // 14 站 -> Brava点球
    [[25.2, 17.6],  [23.0, 16.0],  '#2E6CB8'], // 15 站 -> 西班牙人
    [[12.2, 25.4],  [11.2, 23.0],  '#C95D48'], // 16 站 -> 日本PORTA两冠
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

  // 3.7 全园交互展区手绘艺术地面短标题（外环 15 站顺时针 + 中庭扩大板块）
  const groundTitles = [
    { x: 0.0,   z: 6.2,   y: 'CENTRAL HUB', t: '星光抽卡广场', col: '#C96D3B', w: 4.8, rot: -0.45 },
    { x: -16.8, z: 15.6,  y: '01 · 2017·08', t: '一纸招募', col: '#D95448', w: 3.6, rot: -0.45 },
    { x: -21.8, z: 9.6,   y: '02 · 2018·08', t: '德国星空杯', col: '#28478A', w: 3.8, rot: -0.45 },
    { x: -24.1, z: 2.6,   y: '03 · 2018·12', t: '清华附中签约', col: '#74508C', w: 3.9, rot: -0.45 },
    { x: -22.5, z: -4.4,  y: '04 · 2019·06', t: '维也纳世冠杯', col: '#D9483B', w: 3.8, rot: -0.48 },
    { x: -18.9, z: -11.2, y: '05 · 2020·10', t: '科勒总冠军', col: '#2E7D4A', w: 3.8, rot: -0.48 },
    { x: -14.2, z: -17.6, y: '06 · 2021·10', t: '陶都杯点球', col: '#B85D3B', w: 3.8, rot: -0.48 },
    { x: -6.0,  z: -21.0, y: '07 · 2023·04', t: '达姆U14 · 变身', col: '#D95448', w: 3.8, rot: -0.48 },
    { x: 3.0,   z: -21.5, y: '08 · 2024·05', t: '荷兰风车', col: '#3B7A69', w: 3.8, rot: -0.48 },
    { x: 11.7,  z: -19.0, y: '09 · 2025',    t: '黄潜启航 · 变身', col: '#C8922A', w: 3.9, rot: -0.48 },
    { x: 18.6,  z: -14.0, y: '10 · 2026·04', t: '意大利夺冠', col: '#2C4B98', w: 3.8, rot: -0.48 },
    { x: 22.8,  z: -7.6,  y: '11 · 2026·05', t: '拉玛西亚 · 变身', col: '#A8324C', w: 3.8, rot: -0.45 },
    { x: 24.3,  z: -0.4,  y: '12 · 2026·06', t: '杭州女足选拔', col: '#C95D48', w: 3.8, rot: -0.45 },
    { x: 23.1,  z: 6.9,   y: '13 · 2026·07', t: 'Brava 点球舞台', col: '#4B8258', w: 3.9, rot: -0.45 },
    { x: 19.6,  z: 12.8,  y: '14 · 2026·08', t: '西班牙人 · 变身', col: '#2E6CB8', w: 3.8, rot: -0.45 },
    { x: 10.1,  z: 19.7,  y: '15 · 2026·10', t: '日本 PORTA 双冠', col: '#C95D48', w: 4.0, rot: -0.45 },
    { x: -12.0, z: 7.2,   y: '压轴终点站', t: '2034杯 · 成长看台', col: '#C9704C', w: 4.5, rot: -0.45 },
    { x: 11.4,  z: -3.8,  y: 'PARTNERS · 10TH', t: '同行者 · 奖杯打卡廊', col: '#C88D2E', w: 4.8, rot: -0.45 },
    { x: 11.2,  z: 15.4,  y: 'CO-CREATE', t: '造梦大营地 × 出海码头', col: '#3B7BA8', w: 5.0, rot: -0.45 },
  ];
  root.groundTitleItems = [];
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
    const tid = `title_${String(i + 1).padStart(2, '0')}`;
    const rotDeg = Math.round(-THREE.MathUtils.radToDeg(gt.rot));
    m.userData.studioRef = { cat: 'groundTitles', id: tid };
    root.groundTitleItems.push({
      id: tid,
      title: `${tid} · ${gt.t}`,
      mesh: m,
      x: gt.x,
      z: gt.z,
      rotDeg,
      scale: 1.0,
      hidden: false,
      initX: gt.x,
      initZ: gt.z,
      initRotDeg: rotDeg,
      initScale: 1.0,
    });
    root.add(m);
  });

  // 4. 小巧 0.56u 踏石彩蛋路径（连至更衣室西北捷径）
  const stonePaths = [
    [[-9.2, -1.8], [-10.0, -6.2], [-10.6, -10.2]],
  ];
  const stonePts = [];
  const dummy = new THREE.Object3D();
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
