// ============================================================================
// 全园防穿模、铁轨净距、边界与视觉红线自动化门禁脚本（scripts/validate-layout.mjs）
// 门禁项：
//   1. 任意两板块旋转 OBB 净距（XL-XL >= 3.0u，其余 >= 1.5u）
//   2. 任意板块（除 expedition 铁轨自身）距铁轨中心线 >= bedHalfWidth + 2.0u
//   3. 全部板块 OBB 四角位于 walkRadius 之内
//   4. 静态扫描场景代码：禁止宽、深均 > 8u 的实体方形底板 Mesh
//   5. 静态扫描 lr-world/src 与 index.html：禁止残留 九周年 / 9周年 / 9TH / 9th / 九年 / 9年
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_MANIFEST } from '../src/config/bookManifest.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const errors = [];
const warnings = [];

// ---------- 2D 旋转 OBB 精确几何运算 ----------
function obbCorners(item) {
  const hw = (item.footprint.w || 0) * 0.5;
  const hd = (item.footprint.d || 0) * 0.5;
  // Three.js 中 rotY = -degToRad(rotDeg)，水平平面 (x, z) 旋转变换：
  // x' = x*cos(rotY) + z*sin(rotY), z' = -x*sin(rotY) + z*cos(rotY)
  const ry = -((item.rotDeg || 0) * Math.PI) / 180;
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  const local = [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ];
  return local.map(([lx, lz]) => [
    item.x + lx * c + lz * s,
    item.z - lx * s + lz * c,
  ]);
}

function dot(ax, az, bx, bz) {
  return ax * bx + az * bz;
}

function projectPoly(corners, ax, az) {
  let min = Infinity;
  let max = -Infinity;
  for (const [x, z] of corners) {
    const p = dot(x, z, ax, az);
    if (p < min) min = p;
    if (p > max) max = p;
  }
  return [min, max];
}

function pointToSegDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const len2 = vx * vx + vz * vz;
  let t = len2 > 1e-9 ? (wx * vx + wz * vz) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

function pointInConvexPoly(px, pz, poly) {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[(i + 1) % poly.length];
    const cross = (bx - ax) * (pz - az) - (bz - az) * (px - ax);
    if (Math.abs(cross) < 1e-9) continue;
    const cur = cross > 0 ? 1 : -1;
    if (sign === 0) sign = cur;
    else if (sign !== cur) return false;
  }
  return true;
}

function obbNetDistance(polyA, polyB) {
  // SAT 重叠检测
  const axes = [];
  for (const poly of [polyA, polyB]) {
    for (let i = 0; i < 2; i++) {
      const [ax, az] = poly[i];
      const [bx, bz] = poly[(i + 1) % 4];
      const ex = bx - ax;
      const ez = bz - az;
      const len = Math.hypot(ex, ez) || 1;
      axes.push([-ez / len, ex / len]);
    }
  }
  let separated = false;
  let minPenetration = Infinity;
  for (const [ax, az] of axes) {
    const [minA, maxA] = projectPoly(polyA, ax, az);
    const [minB, maxB] = projectPoly(polyB, ax, az);
    const overlap = Math.min(maxA, maxB) - Math.max(minA, minB);
    if (overlap <= 0) {
      separated = true;
    } else if (overlap < minPenetration) {
      minPenetration = overlap;
    }
  }
  if (!separated) return -minPenetration;

  // 精确欧氏最小净距（两凸多边形顶点到对边最小距离）
  let minDist = Infinity;
  for (const [px, pz] of polyA) {
    for (let i = 0; i < 4; i++) {
      const [ax, az] = polyB[i];
      const [bx, bz] = polyB[(i + 1) % 4];
      const d = pointToSegDist(px, pz, ax, az, bx, bz);
      if (d < minDist) minDist = d;
    }
  }
  for (const [px, pz] of polyB) {
    for (let i = 0; i < 4; i++) {
      const [ax, az] = polyA[i];
      const [bx, bz] = polyA[(i + 1) % 4];
      const d = pointToSegDist(px, pz, ax, az, bx, bz);
      if (d < minDist) minDist = d;
    }
  }
  return minDist;
}

function pointToPolyDist(px, pz, poly) {
  if (pointInConvexPoly(px, pz, poly)) return 0;
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[(i + 1) % poly.length];
    const d = pointToSegDist(px, pz, ax, az, bx, bz);
    if (d < best) best = d;
  }
  return best;
}

// ---------- 1. 收集所有板块并验证数据契约 ----------
const blocks = [];
for (const s of DEFAULT_MANIFEST.stages || []) {
  if (!s.footprint || typeof s.footprint.w !== 'number' || typeof s.footprint.d !== 'number') {
    errors.push(`[CONTRACT] stage "${s.id}" missing footprint { w, d }`);
    continue;
  }
  if (!['S', 'M', 'L', 'XL'].includes(s.tier)) {
    errors.push(`[CONTRACT] stage "${s.id}" invalid tier "${s.tier}"`);
  }
  if (s.id === 'expedition') continue; // 环园铁轨本体不参与内部板块互斥
  blocks.push({ ...s, kind: 'stage', corners: obbCorners(s) });
}
for (const o of DEFAULT_MANIFEST.outfitStations || []) {
  if (!o.footprint || typeof o.footprint.w !== 'number' || typeof o.footprint.d !== 'number') {
    errors.push(`[CONTRACT] outfitStation "${o.id}" missing footprint { w, d }`);
    continue;
  }
  if (!['S', 'M', 'L', 'XL'].includes(o.tier)) {
    errors.push(`[CONTRACT] outfitStation "${o.id}" invalid tier "${o.tier}"`);
  }
  blocks.push({ ...o, kind: 'outfit', corners: obbCorners(o) });
}

// ---------- Check ①: 任意两板块旋转 OBB 净距 ----------
let minPairGap = Infinity;
let minPairLabel = '';
for (let i = 0; i < blocks.length; i++) {
  for (let j = i + 1; j < blocks.length; j++) {
    const a = blocks[i];
    const b = blocks[j];
    const req = (a.tier === 'XL' && b.tier === 'XL') ? 3.0 : 1.5;
    const dist = obbNetDistance(a.corners, b.corners);
    if (dist < minPairGap) {
      minPairGap = dist;
      minPairLabel = `${a.id} <-> ${b.id}`;
    }
    if (dist < req) {
      errors.push(
        `[OBB_CLEARANCE] ${a.id}(${a.tier}) <-> ${b.id}(${b.tier}) net gap = ${dist.toFixed(2)}u < required ${req.toFixed(1)}u`
      );
    }
  }
}

// ---------- Check ② & ⑥: 若保留铁轨则校验铁轨净距；无论是否有铁轨始终校验东南海湾与所有展区净距 ----------
const rail = DEFAULT_MANIFEST.railway;
const sea = DEFAULT_MANIFEST.seaBay;
const baySDF = sea
  ? (wx, wz) => {
      const dx = wx - sea.cx;
      const dz = wz - sea.cz;
      const a = Math.atan2(dz, dx);
      const wob = Math.sin(a * 3.0 + 0.6) * 1.15 + Math.cos(a * 5.0 - 0.9) * 0.55 + Math.sin(a * 2.0 - 0.8) * 1.25;
      return Math.hypot(dx, dz) - (sea.bayRadius + wob);
    }
  : null;

if (rail) {
  if (typeof rail.rx !== 'number' || typeof rail.rz !== 'number') {
    errors.push('[CONTRACT] DEFAULT_MANIFEST.railway missing rx/rz/bedHalfWidth');
  } else {
    if (rail.flat !== true) {
      errors.push('[RAILWAY] DEFAULT_MANIFEST.railway.flat must be true');
    }
    const minRailReq = (rail.bedHalfWidth ?? 1.05) + 2.0;
    const railPts = [];
    const N = 720;
    for (let i = 0; i < N; i++) {
      const th = -Math.PI + (i / N) * Math.PI * 2;
      const wave = 1 + (rail.wave ?? 0.025) * Math.sin(3 * th);
      railPts.push([rail.rx * Math.cos(th) * wave, rail.rz * Math.sin(th) * wave]);
    }
    for (const blk of blocks) {
      let minD = Infinity;
      for (const [rx, rz] of railPts) {
        const d = pointToPolyDist(rx, rz, blk.corners);
        if (d < minD) minD = d;
      }
      if (minD < minRailReq) {
        errors.push(
          `[RAIL_CLEARANCE] ${blk.id} dist to railway center = ${minD.toFixed(2)}u < required ${minRailReq.toFixed(2)}u`
        );
      }
    }
    if (sea && baySDF) {
      const seaReq = (rail.bedHalfWidth ?? 1.05) + 1.8;
      let minSeaRailSDF = Infinity;
      for (const [rx, rz] of railPts) {
        const d = baySDF(rx, rz);
        if (d < minSeaRailSDF) minSeaRailSDF = d;
      }
      if (minSeaRailSDF < seaReq) {
        errors.push(`[SEA_RAIL_CLEARANCE] seaBay shoreline min SDF to rail = ${minSeaRailSDF.toFixed(2)}u < required ${seaReq.toFixed(2)}u`);
      }
    }
  }
}

if (sea && baySDF) {
  for (const blk of blocks) {
    for (const [cx, cz] of blk.corners) {
      const d = baySDF(cx, cz);
      if (d < 2.0) {
        errors.push(`[SEA_BLOCK_CLEARANCE] ${blk.id} corner SDF to seaBay = ${d.toFixed(2)}u < 2.0u`);
      }
    }
  }
}

// ---------- Check ③: 全部板块位于 walkRadius 内 ----------
const walkRadius = DEFAULT_MANIFEST.worldBounds?.walkRadius ?? 44.0;
for (const blk of blocks) {
  let maxR = 0;
  for (const [cx, cz] of blk.corners) {
    const r = Math.hypot(cx, cz);
    if (r > maxR) maxR = r;
  }
  if (maxR > walkRadius) {
    errors.push(
      `[WALK_BOUNDS] ${blk.id} corner radius ${maxR.toFixed(2)}u > walkRadius ${walkRadius.toFixed(2)}u`
    );
  }
}

// ---------- Check ④: 静态扫描禁止宽深均 > 8u 的实体方形底板 ----------
function walkFiles(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walkFiles(full, exts, out);
    else if (exts.some((ext) => name.endsWith(ext))) out.push(full);
  }
  return out;
}

const sceneFiles = [
  ...walkFiles(path.join(ROOT, 'src', 'scenes'), ['.js']),
  ...fs.readdirSync(path.join(ROOT, 'src'))
    .filter((f) => f.endsWith('Scene.js'))
    .map((f) => path.join(ROOT, 'src', f)),
];

const padFuncRe = /createRoundedPad\s*\(\s*([\d.]+)\s*,\s*([\d.]+)/g;
const boxGeoRe = /(?:new\s+THREE\.BoxGeometry|roundedBoxGeo)\s*\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/g;

for (const file of sceneFiles) {
  const rel = path.relative(ROOT, file);
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split(/\r?\n/);
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('//')) return;
    let m;
    padFuncRe.lastIndex = 0;
    while ((m = padFuncRe.exec(line))) {
      const w = parseFloat(m[1]);
      const d = parseFloat(m[2]);
      if (w > 8.0 && d > 8.0) {
        errors.push(`[NO_SQUARE_PAD] ${rel}:${idx + 1} createRoundedPad(${w}, ${d}) exceeds 8u x 8u`);
      }
    }
    boxGeoRe.lastIndex = 0;
    while ((m = boxGeoRe.exec(line))) {
      const w = parseFloat(m[1]);
      const h = parseFloat(m[2]);
      const d = parseFloat(m[3]);
      // 跳过纯透明点击碰撞盒 visible: false
      if (line.includes('visible: false') || line.includes('visible:false')) continue;
      if (w > 8.0 && d > 8.0) {
        errors.push(`[NO_SQUARE_PAD] ${rel}:${idx + 1} Box/RoundedBox(${w}, ${h}, ${d}) has both w>8u and d>8u`);
      }
    }
  });
}

// ---------- Check ⑤: 静态扫描禁止残留 9 周年文案 ----------
const textFiles = [
  path.join(ROOT, 'index.html'),
  ...walkFiles(path.join(ROOT, 'src'), ['.js', '.mjs', '.css', '.html']),
];
const anniv9Re = /九周年|(?<!\d)9周年|(?<!\d)9TH|(?<!\d)9th|九年|(?<!\d)9年/;

for (const file of textFiles) {
  const rel = path.relative(ROOT, file);
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (anniv9Re.test(line)) {
      errors.push(`[ANNIV_LEFTOVER] ${rel}:${idx + 1}: ${line.trim()}`);
    }
  });
}

// ---------- 输出报告 ----------
console.log('=== lr-world Layout & Quality Gate ===');
console.log(`Checked ${blocks.length} blocks (stages + outfitStations), ${sceneFiles.length} scene files, ${textFiles.length} source files.`);
console.log(`Closest OBB pair: ${minPairLabel} (${minPairGap.toFixed(2)}u)`);
if (warnings.length) {
  console.log(`\nWARNINGS (${warnings.length}):`);
  warnings.forEach((w) => console.log('  WARN:', w));
}
if (errors.length) {
  console.error(`\nERRORS (${errors.length}):`);
  errors.forEach((e) => console.error('  ERROR:', e));
  process.exit(1);
} else {
  console.log('\nPASS: 0 ERROR');
  process.exit(0);
}
