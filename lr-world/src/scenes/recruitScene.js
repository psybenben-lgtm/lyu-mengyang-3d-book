// ============================================================================
// 2017·08 · 一纸招募（中国足球小将 创队起点）— Scene Cartridge
// 展陈档案：XJ-001 ｜ 董路组建首批 2009 级中国足球小将
// 叙事内核：线上发布招募 → 各地孩子跨城奔赴集结 → 项目正式起步
// Slogan：一纸招募，汇聚天南地北足球少年
//
// 本轮升级（2026.12）：
//   ① 主角由「线上招募电脑」改回「一纸招募」本体 —— 一张平铺纸面、字朝天空的
//      厚实纸质招募令，「招募」二字从 52° 正交鸟瞰镜头里一眼可读；
//   ② 走近/点击招募令 → 6 枚小动物纸片气泡从四面八方向招募令汇聚（前 5 位是
//      2009 级小熊 / 小兔 / 小狐 / 小虎 / 小狗，最后一位是主角猫猫）；
//      2026.12.17：气泡去掉姓名条/年龄编号角标，改为 gacha 动物卡同款粗描边大眼画风，
//      并从招募令四周六个方向飞入汇聚。
//   ③ 迷你行李箱支持拖动、轻戳、弹性回弹与细碎星光；拖动或戳一下都会计入体验；
//   ④ 两个可互动摆件只给一层微微起伏的暖金外发光，联动全部完成后自动熄光、
//      在招募令右下角盖下「已集结」纪念印，并通过 playerStore.collectItem() 入包；
//   ⑤ 入场镜头：踩入后整组摆件同步柔和上浮、由暗渐亮，纸片缓缓漂浮；
//      镜头只做平稳推近（Pitch 52→46 / Yaw -32→-30 / Zoom 1.00→1.35）。
//
// ── 卡槽契约（AGENTS.md §二.2）──────────────────────────────────────────────
//   属性：cx, cz, rotY, scale, buildSpeed, state('dormant'|'building'|'ready'|'collapsing'),
//        standSpot, focusTarget, clickables
//   方法：async init(), triggerBuild(), triggerCollapse(), replayBuild(speed), forceBuilt(),
//        update(dt, lyu) → 需要专属运镜时返回 { target, pitchDeg, yawDeg, zoom, damp }，否则 null
//        handleClick(mesh) / pointerDown|Move|Up(ndc, camera)（纸张点击、行李箱拖拽）
//
// ── 依赖约定 ────────────────────────────────────────────────────────────────
//   只 import：three / ../audio.js / ../services/playerStore.js
//   所有贴图运行时 canvas 程序化生成，无需新增 public 素材；外部替换槽位见文件末尾。
//   材质全部 MeshStandardMaterial(roughness 0.80~0.86, metalness 0) + 圆角几何 / 2D 纸片。
// ============================================================================
import * as THREE from 'three';
import { sfx } from '../audio.js';
import { playerStore } from '../services/playerStore.js';
import { FONT } from '../textures.js';
import { ACTIVE_FONT_PRESET } from '../config/fontTheme.js';

// ---------------------------------------------------------------------------
// 0. 藏品定义（id 沿用 XJ-001，旧存档不重复发、也不丢）
// ---------------------------------------------------------------------------
export const RECRUIT_COLLECTIBLE = {
  id: 'souvenir_recruit_call_2017',
  name: '一纸招募 · 纪念帖纸',
  category: 'souvenir',
  meta: {
    year: '2017',
    month: '08',
    code: 'XJ-001',
    tier: 'S · 创立与培养',
    spot: '中央广场 入口·创队档案',
    slogan: '一纸招募，汇聚天南地北足球少年',
    stage: 'recruit_origin',
  },
};

// 前 5 位是不同的小动物；第 6 位固定是主角猫猫。
// 画风对齐主工程 gacha 动物卡：粗描边、圆脸、大眼、腮红、少量毛色细节。
const AVATAR_SPECS = [
  { kind: 'bear',   bg: '#F8E4C4', fur: '#C98F5B', light: '#F4DAB7', dark: '#3F2D23', cheek: '#ED9A8D', outline: '#4A2E1D' },
  { kind: 'rabbit', bg: '#F9E7E3', fur: '#F4EDE1', light: '#FFF9EF', dark: '#40322B', cheek: '#F1A3A6', outline: '#2E4165' },
  { kind: 'fox',    bg: '#FBEAD0', fur: '#E79652', light: '#FFF0D9', dark: '#483024', cheek: '#ED9780', outline: '#492C1D' },
  { kind: 'tiger',  bg: '#E9F1E3', fur: '#F0C15B', light: '#FFF4D9', dark: '#45362B', cheek: '#EB9884', outline: '#4A2C1E' },
  { kind: 'puppy',  bg: '#E8EFF5', fur: '#D8AC80', light: '#F8E8D1', dark: '#453327', cheek: '#EB978B', outline: '#4A2D1F' },
  { kind: 'cat',    bg: '#ECF0EA', fur: '#BFC4C9', light: '#F8F4EA', dark: '#3D3A37', cheek: '#E9A2A1', outline: '#2F4164' },
];

// 漂浮纸片的文案碎片（像散落的手写招募便签）
const SLIP_TEXTS = [
  ['招募令', '2009 年龄段', '全国招募'],
  ['中国足球小将', '线上发布', '即刻响应'],
  ['一纸招募', '汇聚天南地北', '足球少年'],
  ['跨城集结', '从这里出发', '报到'],
  ['2009 级', '来自天南地北', '等你来'],
  ['线上发布', '全国招募', '一起出发'],
  ['一纸招募', '少年启程', '2017.08'],
];

// 纸面朝向：始终转到默认正交镜头可读的方向（“招募”二字法线朝天空）
const CAMERA_ALIGN_YAW = THREE.MathUtils.degToRad(-31);

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutBack = (x) => {
  const c1 = 1.85, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

function rng(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// three 双方言兼容（工程内 ^0.187 / 独立预览也可用本文件）
function toSRGB(tex) {
  if ('colorSpace' in tex && THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
  else if ('encoding' in tex) tex.encoding = 3001; // r128 THREE.sRGBEncoding
  tex.anisotropy = 8;
  return tex;
}
function canvasTexture(c) { return toSRGB(new THREE.CanvasTexture(c)); }

// 圆角倒角软胶几何
function roundedBoxGeo(w, h, d, r = 0.05) {
  const rad = Math.min(r, w * 0.42, h * 0.42, d * 0.42);
  const shape = new THREE.Shape();
  const x = -w / 2 + rad, y = -h / 2 + rad;
  const iw = w - rad * 2, ih = h - rad * 2;
  shape.moveTo(x, y - rad);
  shape.lineTo(x + iw, y - rad);
  shape.quadraticCurveTo(x + iw + rad, y - rad, x + iw + rad, y);
  shape.lineTo(x + iw + rad, y + ih);
  shape.quadraticCurveTo(x + iw + rad, y + ih + rad, x + iw, y + ih + rad);
  shape.lineTo(x, y + ih + rad);
  shape.quadraticCurveTo(x - rad, y + ih + rad, x - rad, y + ih);
  shape.lineTo(x - rad, y);
  shape.quadraticCurveTo(x - rad, y - rad, x, y - rad);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, d - rad * 2),
    bevelEnabled: true,
    bevelThickness: rad * 0.9,
    bevelSize: rad * 0.9,
    bevelSegments: 5,
    curveSegments: 8,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

// ---------------------------------------------------------------------------
// 1. 蜡笔 / 彩铅 canvas 工具（FONT 统一由 config/fontTheme.js 控制）
// ---------------------------------------------------------------------------

function crayonGrain(ctx, w, h, amount = 0.3, seed = 7) {
  const r = rng(seed);
  let img;
  try { img = ctx.getImageData(0, 0, w, h); } catch (_) { return; }
  const d = img.data;
  for (let y = 0; y < h; y++) {
    const band = 0.75 + 0.5 * Math.sin(y * 0.9 + Math.sin(y * 0.13) * 3);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4 + 3;
      if (d[i] === 0) continue;
      const n = r();
      if (n < amount * 0.32 * band) d[i] = 0;
      else if (n < amount * band) d[i] = d[i] * (0.4 + r() * 0.5);
    }
  }
  ctx.putImageData(img, 0, 0);
}

function roughLine(ctx, pts, { color = '#3b3632', width = 6, passes = 3, jitter = 1.6, seed = 3, alpha = 0.85 } = {}) {
  const r = rng(seed);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  for (let p = 0; p < passes; p++) {
    ctx.globalAlpha = alpha * (0.55 + r() * 0.45);
    ctx.lineWidth = width * (0.7 + r() * 0.5);
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const jx = x + (r() - 0.5) * jitter * 2;
      const jy = y + (r() - 0.5) * jitter * 2;
      i ? ctx.lineTo(jx, jy) : ctx.moveTo(jx, jy);
    });
    ctx.stroke();
  }
  ctx.restore();
}

function crayonText(ctx, text, x, y, { size = 44, color = '#2f2b28', align = 'center', alpha = 0.9, seed = 5, weight = '400' } = {}) {
  const r = rng(seed);
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  for (let p = 0; p < 4; p++) {
    ctx.globalAlpha = alpha * (0.45 + r() * 0.3);
    ctx.fillStyle = color;
    ctx.fillText(text, x + (r() - 0.5) * size * 0.045, y + (r() - 0.5) * size * 0.045);
  }
  ctx.globalAlpha = alpha * 0.4;
  ctx.lineWidth = Math.max(1, size * 0.018);
  ctx.strokeStyle = color;
  ctx.strokeText(text, x, y);
  ctx.restore();
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

// 不规则纸边（手撕纸感），同时用于贴图剪裁与轮廓线
function deckledRectPoints(x, y, w, h, r, rand, amp = 0.8, step = 15) {
  const pts = [];
  const j = (v) => v + (rand() - 0.5) * amp * 2;
  const push = (px, py) => pts.push([j(px), j(py)]);
  const edgeLen = (len) => Math.max(3, Math.round(len / step));
  const nTop = edgeLen(w - r * 2);
  for (let i = 0; i <= nTop; i++) push(x + r + (w - r * 2) * i / nTop, y);
  const corners = 6;
  for (let i = 1; i <= corners; i++) {
    const a = -Math.PI / 2 + (Math.PI / 2) * (i / corners);
    push(x + w - r + Math.cos(a) * r, y + r + Math.sin(a) * r);
  }
  const nRight = edgeLen(h - r * 2);
  for (let i = 1; i <= nRight; i++) push(x + w, y + r + (h - r * 2) * i / nRight);
  for (let i = 1; i <= corners; i++) {
    const a = 0 + (Math.PI / 2) * (i / corners);
    push(x + w - r + Math.cos(a) * r, y + h - r + Math.sin(a) * r);
  }
  const nBottom = edgeLen(w - r * 2);
  for (let i = 1; i <= nBottom; i++) push(x + w - r - (w - r * 2) * i / nBottom, y + h);
  for (let i = 1; i <= corners; i++) {
    const a = Math.PI / 2 + (Math.PI / 2) * (i / corners);
    push(x + r + Math.cos(a) * r, y + h - r + Math.sin(a) * r);
  }
  const nLeft = edgeLen(h - r * 2);
  for (let i = 1; i <= nLeft; i++) push(x, y + h - r - (h - r * 2) * i / nLeft);
  for (let i = 1; i <= corners; i++) {
    const a = Math.PI + (Math.PI / 2) * (i / corners);
    push(x + r + Math.cos(a) * r, y + r + Math.sin(a) * r);
  }
  return pts;
}

function tracePolygon(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

// ---------------------------------------------------------------------------
// 2. 程序化贴图工厂
// ---------------------------------------------------------------------------

// 2.1 未触发态蜡笔底垫（粗糙、不规则、带干刷空隙）
function makeCrayonPadTexture(seed = 12) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const r = rng(seed);
  const cx = S / 2, cy = S / 2, rx = S * 0.36, ry = S * 0.27;
  const cols = ['#CDDFC0', '#DCE9D1', '#C6D8B6', '#EBDCBB', '#E4D4B5', '#F0E4CB'];
  // 一层很软的底色，让远端也能一眼看到“这里可以踩进去”
  const base = ctx.createRadialGradient(cx, cy, 12, cx, cy, S * 0.45);
  base.addColorStop(0, 'rgba(213,228,198,0.38)');
  base.addColorStop(0.55, 'rgba(229,222,200,0.24)');
  base.addColorStop(1, 'rgba(239,231,213,0)');
  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 1.1, ry * 1.12, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 280; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.pow(r(), 0.55);
    const x = cx + Math.cos(a) * rx * d * (0.92 + r() * 0.24);
    const y = cy + Math.sin(a) * ry * d * (0.92 + r() * 0.24);
    ctx.fillStyle = cols[(r() * cols.length) | 0];
    ctx.globalAlpha = 0.095 + r() * 0.065;
    ctx.beginPath();
    ctx.ellipse(x, y, 14 + r() * 28, 10 + r() * 22, r() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI * 2;
    const x = cx + Math.cos(a) * rx * (0.88 + r() * 0.12);
    const y = cy + Math.sin(a) * ry * (0.88 + r() * 0.12);
    ctx.strokeStyle = cols[(r() * cols.length) | 0];
    ctx.globalAlpha = 0.10 + r() * 0.09;
    ctx.lineWidth = 5 + r() * 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 13, y + 7);
    ctx.lineTo(x + 13, y - 7);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  crayonGrain(ctx, S, S, 0.065, seed + 3);
  return canvasTexture(c);
}

// 2.2 手绘向下箭头 ⇩
function makeDownArrowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 140;
  const ctx = c.getContext('2d');
  const pts = [[44, 12], [84, 12], [84, 66], [110, 66], [64, 124], [18, 66], [44, 66], [44, 12]];
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.fill();
  roughLine(ctx, pts, { color: '#2F2B28', width: 7, passes: 3, jitter: 1.1, seed: 8, alpha: 0.95 });
  return canvasTexture(c);
}

// 2.3 柔和地面接触影
function makeGroundShadowTexture() {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S * 0.5);
  g.addColorStop(0, 'rgba(122,98,72,0.34)');
  g.addColorStop(0.42, 'rgba(132,106,78,0.19)');
  g.addColorStop(0.75, 'rgba(144,116,86,0.07)');
  g.addColorStop(1, 'rgba(148,120,90,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(S / 2, S / 2, S * 0.49, S * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  return canvasTexture(c);
}

// 2.4 纸质招募令（1024×728）：平铺，字朝天空，俯视一眼可读
function makePaperTexture() {
  const W = 1024, H = 728;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const r = rng(20260817);
  const pts = deckledRectPoints(20, 18, W - 40, H - 36, 30, r, 1.1, 16);

  // 厚纸底 + 轻微暖色斜切
  tracePolygon(ctx, pts);
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FFFCF3');
  bg.addColorStop(0.52, '#FCF6E7');
  bg.addColorStop(1, '#F6ECD8');
  ctx.fillStyle = bg;
  ctx.fill();

  // 纸纤维 / 小纸屑
  ctx.save();
  tracePolygon(ctx, pts);
  ctx.clip();
  for (let i = 0; i < 220; i++) {
    const x = 30 + r() * (W - 60);
    const y = 30 + r() * (H - 60);
    const len = 4 + r() * 16;
    ctx.strokeStyle = r() > 0.5 ? 'rgba(182,150,112,0.10)' : 'rgba(255,255,255,0.24)';
    ctx.lineWidth = 0.7 + r() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (r() - 0.5) * 2.2);
    ctx.stroke();
  }
  // 折痕（很轻）
  ctx.strokeStyle = 'rgba(176,146,106,0.13)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W * 0.5 + 2, 20);
  ctx.lineTo(W * 0.5 - 2, H - 20);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.50)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W * 0.5 + 6, 20);
  ctx.lineTo(W * 0.5 + 2, H - 20);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(176,146,106,0.10)';
  ctx.beginPath();
  ctx.moveTo(20, H * 0.52);
  ctx.lineTo(W - 20, H * 0.52);
  ctx.stroke();
  ctx.restore();

  // 手绘纸边
  roughLine(ctx, [...pts, pts[0]], { color: '#C7B08C', width: 2.6, passes: 2, jitter: 0.9, seed: 302, alpha: 0.72 });

  // 双线内框
  const frame = () => roundedRectPath(ctx, 54, 54, W - 108, H - 108, 18);
  frame();
  ctx.strokeStyle = 'rgba(180,78,60,0.58)';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  frame();
  ctx.strokeStyle = 'rgba(198,170,126,0.68)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([8, 7]);
  ctx.stroke();
  ctx.setLineDash([]);

  // 顶部：线上发布 / 2009 级 / 2017.08
  ctx.fillStyle = '#B64C38';
  roundedRectPath(ctx, W / 2 - 106, 61, 212, 48, 24);
  ctx.fill();
  roughLine(ctx, [[W / 2 - 102, 65], [W / 2 + 102, 65], [W / 2 + 104, 106], [W / 2 - 104, 106], [W / 2 - 102, 65]], {
    color: '#8E392A', width: 2.2, passes: 2, jitter: 0.8, seed: 8, alpha: 0.55,
  });
  crayonText(ctx, '2009 级 · 首批招募', W / 2, 86, { size: 25, color: '#FFF7E6', alpha: 0.98, seed: 11 });
  crayonText(ctx, '线上发布', 112, 86, { size: 24, color: '#8C6A4D', align: 'left', alpha: 0.86, seed: 12 });
  crayonText(ctx, '2017.08', W - 112, 86, { size: 24, color: '#B24B37', align: 'right', alpha: 0.9, seed: 13 });

  // 项目名
  crayonText(ctx, '中国足球小将', W / 2, 158, { size: 46, color: '#33445B', alpha: 0.96, seed: 21 });
  roughLine(ctx, [[W / 2 - 186, 187], [W / 2 - 80, 184], [W / 2 + 18, 186], [W / 2 + 138, 183]], {
    color: '#B99A6E', width: 2.4, passes: 2, jitter: 1.1, seed: 22, alpha: 0.55,
  });

  // 巨大的「招募」：核心视觉
  crayonText(ctx, '招募', W / 2, 340, { size: 270, color: '#B44431', alpha: 0.97, seed: 31, weight: '400' });

  // 手绘波浪下划线
  const wave = [];
  for (let i = 0; i <= 22; i++) {
    const x = 274 + (474 * i / 22);
    wave.push([x, 492 + Math.sin(i * 0.92) * 5.4]);
  }
  roughLine(ctx, wave, { color: '#C8755C', width: 6, passes: 3, jitter: 1.0, seed: 41, alpha: 0.7 });

  // Slogan
  crayonText(ctx, '一纸招募，汇聚天南地北足球少年', W / 2, 553, { size: 38, color: '#4A4858', alpha: 0.92, seed: 42 });

  // 底部小字与涂鸦
  crayonText(ctx, '全国招募 · 即刻出发', W / 2, 630, { size: 27, color: '#8B6B4F', alpha: 0.82, seed: 43 });
  // 小星星
  const star = (x, y, s, col) => {
    const q = [];
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const rr = i % 2 === 0 ? s : s * 0.35;
      q.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    ctx.fillStyle = col;
    ctx.beginPath();
    q.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fill();
  };
  star(838, 231, 17, '#EDB54A');
  star(188, 243, 13, '#E7A64F');
  star(872, 416, 12, '#CF8C77');
  // 底部左右小纸角装饰
  ctx.strokeStyle = 'rgba(177,145,105,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(92, 676);
  ctx.lineTo(262, 676);
  ctx.moveTo(762, 676);
  ctx.lineTo(932, 676);
  ctx.stroke();

  // 干刷颗粒
  crayonGrain(ctx, W, H, 0.045, 52);
  return canvasTexture(c);
}

// 2.5 纸片气泡：前 5 个小动物，最后 1 个是主角猫猫
function makeAvatarBubbleTexture(index) {
  const spec = AVATAR_SPECS[index % AVATAR_SPECS.length];
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  const cx = 128, cy = 110, rr = 92;

  // 气泡尾巴 + 阴影
  const drawTail = () => {
    ctx.beginPath();
    ctx.moveTo(105, 188);
    ctx.quadraticCurveTo(90, 222, 67, 242);
    ctx.quadraticCurveTo(108, 231, 143, 204);
    ctx.closePath();
  };
  ctx.save();
  ctx.shadowColor = 'rgba(116,88,58,0.26)';
  ctx.shadowBlur = 15;
  ctx.shadowOffsetY = 7;
  ctx.fillStyle = '#FFFDF5';
  drawTail();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, rr, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 气泡描边（粗糙两遍）
  const tailLine = [[106, 190], [92, 221], [70, 240], [107, 228], [140, 206]];
  roughLine(ctx, tailLine, { color: '#5B4E43', width: 4.2, passes: 2, jitter: 0.7, seed: 11 + index, alpha: 0.82 });
  for (let p = 0; p < 2; p++) {
    ctx.save();
    ctx.strokeStyle = '#5B4E43';
    ctx.globalAlpha = p === 0 ? 0.72 : 0.35;
    ctx.lineWidth = p === 0 ? 4.2 : 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, rr - 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 内部彩色圆底
  const bgGrad = ctx.createRadialGradient(100, 77, 8, 128, 110, 95);
  bgGrad.addColorStop(0, '#FFFDF7');
  bgGrad.addColorStop(0.24, spec.bg);
  bgGrad.addColorStop(1, spec.bg);
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 80, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 77.5, 0, Math.PI * 2);
  ctx.stroke();

  drawAnimalHead(ctx, spec.kind, spec);

  // 极轻微纸纹（透明区域自动跳过）
  crayonGrain(ctx, S, S, 0.045, 500 + index);
  return canvasTexture(c);
}

// 只画小动物头像（不画身体），不同物种靠耳朵、毛色、花纹区分
function drawAnimalHead(ctx, kind, spec) {
  const fur = spec.fur, light = spec.light, dark = spec.dark;
  const outline = spec.outline || dark;
  const lw = 7.4;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const shape = (pathFn, fill, stroked = false, strokeCol = outline, strokeW = lw) => {
    ctx.beginPath();
    pathFn();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroked) {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = strokeW;
      ctx.stroke();
    }
  };
  const ellipse = (x, y, rx, ry, rot = 0, fill = fur, stroked = false) =>
    shape(() => ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2), fill, stroked);
  const circle = (x, y, r, fill = fur, stroked = false) =>
    shape(() => ctx.arc(x, y, r, 0, Math.PI * 2), fill, stroked);
  const triangle = (pts, fill, stroked = false) =>
    shape(() => {
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
    }, fill, stroked);

  // ---- 耳朵（在头后面；统一粗描边，和 gacha 动物卡一致）----
  if (kind === 'bear' || kind === 'tiger') {
    circle(82, 69, 22, fur, true);
    circle(174, 69, 22, fur, true);
    circle(82, 70, 11.5, light);
    circle(174, 70, 11.5, light);
  } else if (kind === 'rabbit') {
    ellipse(104, 59, 14, 32, -0.14, fur, true);
    ellipse(152, 59, 14, 32, 0.14, fur, true);
    ellipse(105, 62, 6.6, 22, -0.14, '#F2AAB0');
    ellipse(151, 62, 6.6, 22, 0.14, '#F2AAB0');
  } else if (kind === 'fox' || kind === 'cat') {
    triangle([[82, 82], [68, 35], [121, 64]], fur, true);
    triangle([[174, 82], [188, 35], [135, 64]], fur, true);
    triangle([[89, 72], [79, 46], [111, 64]], kind === 'fox' ? '#F9E8CE' : '#EDB4B6');
    triangle([[167, 72], [177, 46], [145, 64]], kind === 'fox' ? '#F9E8CE' : '#EDB4B6');
  } else if (kind === 'puppy') {
    ellipse(68, 117, 17, 36, 0.30, fur, true);
    ellipse(188, 117, 17, 36, -0.30, fur, true);
    ellipse(72, 124, 7, 21, 0.30, spec.cheek);
    ellipse(184, 124, 7, 21, -0.30, spec.cheek);
  }

  // ---- 头 ----
  ellipse(128, 112, 58, 54, 0, fur, true);
  ctx.save();
  ctx.globalAlpha = 0.28;
  ellipse(109, 88, 22, 12, -0.28, light);
  ctx.restore();

  // ---- 物种毛色 / 花纹 ----
  if (kind === 'tiger') {
    ctx.save();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 5.2;
    ctx.lineCap = 'round';
    for (const [x1, y1, x2, y2] of [
      [119, 63, 121, 79], [128, 57, 128, 81], [137, 63, 135, 79],
      [82, 108, 99, 112], [75, 119, 94, 122], [174, 108, 157, 112], [181, 119, 162, 122],
    ]) {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.restore();
  }
  if (kind === 'cat') {
    ctx.save();
    ctx.strokeStyle = 'rgba(126,131,138,0.72)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const [x1, y1, x2, y2] of [[116, 64, 118, 82], [128, 58, 128, 82], [140, 64, 138, 82]]) {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.restore();
  }

  // ---- 浅色口鼻区 ----
  if (kind === 'fox') {
    ellipse(103, 127, 24, 18, -0.20, light);
    ellipse(153, 127, 24, 18, 0.20, light);
    ellipse(128, 137, 22, 15, 0, light);
  } else if (kind === 'bear' || kind === 'tiger' || kind === 'puppy' || kind === 'cat') {
    ellipse(128, 131, 30, 20, 0, light);
  } else if (kind === 'rabbit') {
    ellipse(128, 131, 28, 19, 0, light);
  }

  // ---- 腮红 ----
  ctx.save();
  ctx.globalAlpha = 0.58;
  ellipse(85, 124, 10.8, 6.6, -0.12, spec.cheek);
  ellipse(171, 124, 10.8, 6.6, 0.12, spec.cheek);
  ctx.restore();

  // ---- 眼睛 ----
  const drawEye = (x, y, scale = 1, lash = false) => {
    shape(() => ctx.ellipse(x, y, 8.2 * scale, 9.4 * scale, 0, 0, Math.PI * 2), '#332921');
    circle(x - 2.7 * scale, y - 3.3 * scale, 2.5 * scale, '#FFFDF5');
    ctx.save();
    ctx.globalAlpha = 0.75;
    circle(x + 2.2 * scale, y + 2.8 * scale, 1.15 * scale, '#FFFDF5');
    ctx.restore();
    if (lash) {
      ctx.strokeStyle = 'rgba(62,45,34,0.85)';
      ctx.lineWidth = 2.6;
      const dir = x < 128 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(x + dir * 5.0, y - 7.0);
      ctx.lineTo(x + dir * 8.2, y - 10.8);
      ctx.stroke();
    }
  };
  if (kind === 'puppy') {
    ellipse(153, 101, 17, 14, 0, light);
  }
  if (kind === 'fox') {
    drawEye(105, 105, 0.94);
    drawEye(151, 105, 0.94);
  } else if (kind === 'rabbit') {
    drawEye(105, 105, 0.98, true);
    drawEye(151, 105, 0.98, true);
  } else {
    drawEye(105, 105, kind === 'cat' ? 1.02 : 0.98);
    drawEye(151, 105, kind === 'cat' ? 1.02 : 0.98);
  }

  // ---- 鼻子 ----
  if (kind === 'rabbit') {
    shape(() => {
      ctx.moveTo(121, 119);
      ctx.quadraticCurveTo(128, 114, 135, 119);
      ctx.quadraticCurveTo(134, 127, 128, 128);
      ctx.quadraticCurveTo(122, 127, 121, 119);
      ctx.closePath();
    }, '#D77D85');
  } else if (kind === 'puppy' || kind === 'cat') {
    ellipse(128, 121, 8.2, 5.6, 0, kind === 'puppy' ? '#4A3428' : '#CE8088');
  } else {
    shape(() => ctx.ellipse(128, 121, 8.6, 5.8, 0, 0, Math.PI * 2), kind === 'fox' ? '#3D2D25' : dark);
  }

  // ---- 嘴 ----
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3.0;
  ctx.lineCap = 'round';
  if (kind === 'puppy') {
    ctx.beginPath();
    ctx.arc(128, 127, 12, 0.10 * Math.PI, 0.90 * Math.PI);
    ctx.stroke();
    shape(() => ctx.ellipse(128, 139, 6.2, 5.4, 0, 0, Math.PI * 2), '#E58C8B');
  } else if (kind === 'rabbit') {
    ctx.beginPath();
    ctx.moveTo(128, 128); ctx.lineTo(128, 131);
    ctx.moveTo(128, 131); ctx.quadraticCurveTo(120, 138, 113, 132);
    ctx.moveTo(128, 131); ctx.quadraticCurveTo(136, 138, 143, 132);
    ctx.stroke();
    // 小门牙
    shape(() => roundedRectPath(ctx, 119, 134, 18, 9, 3), '#FFFDF7', true, 'rgba(94,76,60,0.55)', 1.2);
    ctx.strokeStyle = 'rgba(94,76,60,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(128, 134); ctx.lineTo(128, 143); ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(128, 127); ctx.lineTo(128, 130);
    ctx.moveTo(128, 130); ctx.quadraticCurveTo(120, 138, 113, 130);
    ctx.moveTo(128, 130); ctx.quadraticCurveTo(136, 138, 143, 130);
    ctx.stroke();
  }

  // ---- 猫的吕孟洋式黄色刘海 ----
  if (kind === 'cat') {
    const lock = (pts) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
      ctx.quadraticCurveTo(pts[3][0], pts[3][1], pts[0][0], pts[0][1]);
      ctx.closePath();
      ctx.fillStyle = '#F1D174';
      ctx.fill();
      ctx.strokeStyle = '#4B3728';
      ctx.lineWidth = 3.4;
      ctx.stroke();
    };
    lock([[116, 61], [108, 71], [117, 85], [126, 71]]);
    lock([[128, 57], [121, 71], [128, 88], [135, 71]]);
    lock([[140, 61], [148, 71], [139, 85], [130, 71]]);
  }

  // ---- 胡须（猫/狐）----
  if (kind === 'cat' || kind === 'fox') {
    ctx.save();
    ctx.strokeStyle = 'rgba(79,68,60,0.52)';
    ctx.lineWidth = 2.2;
    for (const sx of [-1, 1]) {
      for (const dy of [-4, 4]) {
        ctx.beginPath();
        ctx.moveTo(128 + sx * 38, 124 + dy * 0.55);
        ctx.lineTo(128 + sx * 67, 117 + dy * 2.0);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

// 2.6 招募帖漂浮纸片
function makeSlipTexture(lines, variant = 0) {
  const W = 256, H = 340;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const r = rng(610 + variant * 7);
  const tints = ['#FBF4E2', '#F8EFD9', '#FAF3E4', '#F6EDD8', '#FCF6E6', '#F5ECD6', '#F9F0DF'];
  const pts = [];
  const step = 13;
  const jag = () => (r() - 0.5) * 5;
  for (let x = 8; x < W - 8; x += step) pts.push([x + jag(), 10 + jag()]);
  for (let y = 10; y < H - 10; y += step) pts.push([W - 8 + jag(), y + jag()]);
  for (let x = W - 8; x > 8; x -= step) pts.push([x + jag(), H - 10 + jag()]);
  for (let y = H - 10; y > 10; y -= step) pts.push([8 + jag(), y + jag()]);

  tracePolygon(ctx, pts);
  ctx.fillStyle = tints[variant % tints.length];
  ctx.fill();
  roughLine(ctx, [...pts, pts[0]], { color: '#B6A58A', width: 2.1, passes: 2, jitter: 0.8, seed: 310 + variant, alpha: 0.7 });

  // 淡横线
  ctx.save();
  ctx.globalAlpha = 0.34;
  ctx.strokeStyle = '#B9C4D2';
  ctx.lineWidth = 1.3;
  for (let y = 102; y < H - 26; y += 34) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(W - 24, y);
    ctx.stroke();
  }
  ctx.restore();

  // 暖色小胶带 / 折角
  ctx.save();
  ctx.translate(48, 36);
  ctx.rotate(-0.22);
  ctx.fillStyle = 'rgba(237,181,74,0.42)';
  ctx.fillRect(-26, -9, 52, 18);
  ctx.restore();
  ctx.strokeStyle = 'rgba(182,150,112,0.35)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(W - 44, H - 44);
  ctx.lineTo(W - 10, H - 44);
  ctx.lineTo(W - 44, H - 80);
  ctx.stroke();

  crayonText(ctx, lines[0], W / 2, 75, { size: 36, color: '#33435A', alpha: 0.92, seed: 70 + variant });
  lines.slice(1).forEach((t, i) => {
    const size = i === 0 ? 25 : 22;
    crayonText(ctx, t, 32, 142 + i * 40, { size, color: '#566178', align: 'left', alpha: 0.86, seed: 90 + variant * 5 + i });
  });

  ctx.save();
  ctx.translate(W - 64, H - 70);
  ctx.rotate(-0.12);
  ctx.strokeStyle = '#C76A58';
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(-22, -22, 44, 44);
  crayonText(ctx, '募', 0, 1, { size: 28, color: '#C76A58', alpha: 0.78, seed: 120 + variant });
  ctx.restore();

  crayonGrain(ctx, W, H, 0.05, 200 + variant);
  return canvasTexture(c);
}

// 2.7 行李牌
function makeTagTexture() {
  const W = 192, H = 128;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FBF3E2';
  ctx.fillRect(0, 0, W, H);
  roughLine(ctx, [[8, 8], [W - 8, 8], [W - 8, H - 8], [8, H - 8], [8, 8]], { color: '#9A8264', width: 3, passes: 2, seed: 60 });
  crayonText(ctx, '2009 级', 96, 44, { size: 24, color: '#6B5B45', seed: 61 });
  crayonText(ctx, '集结', 96, 78, { size: 25, color: '#B4703A', seed: 62 });
  crayonText(ctx, 'XJ-001', 96, 105, { size: 15, color: '#7F705C', seed: 63 });
  crayonGrain(ctx, W, H, 0.1, 64);
  return canvasTexture(c);
}

// 2.8 完成纪念印（不烘焙在纸面上，完成后才盖下去）
function makeStampTexture() {
  const S = 384;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const r = rng(731);
  ctx.clearRect(0, 0, S, S);
  ctx.save();
  ctx.translate(S / 2, S / 2);
  ctx.rotate(-0.14);
  ctx.translate(-S / 2, -S / 2);
  for (let k = 0; k < 2; k++) {
    const rad = k === 0 ? 148 : 134;
    const pts = Array.from({ length: 64 }, (_, i) => {
      const a = i / 64 * Math.PI * 2;
      return [S / 2 + Math.cos(a) * rad, S / 2 + Math.sin(a) * rad];
    });
    roughLine(ctx, [...pts, pts[0]], { color: k === 0 ? '#B34735' : '#C45B45', width: k === 0 ? 7 : 3, passes: 3, jitter: 2.1, seed: 740 + k, alpha: 0.82 });
  }
  crayonText(ctx, '已集结', S / 2, 160, { size: 68, color: '#B34735', seed: 750, alpha: 0.92 });
  crayonText(ctx, '2017.08', S / 2, 226, { size: 29, color: '#B85A45', seed: 760, alpha: 0.86 });
  // 两组小星
  for (const [x, y] of [[128, 267], [256, 267]]) {
    ctx.fillStyle = '#BD5742';
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      const rr = k % 2 === 0 ? 9 : 3.2;
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // 印泥缺墨孔（让印章像真实盖上去的）
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 220; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 148;
    ctx.globalAlpha = 0.18 + r() * 0.35;
    ctx.beginPath();
    ctx.arc(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, 1 + r() * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  return canvasTexture(c);
}

// 2.9 暖金外发光贴图：招募令描边光晕 / 行李箱椭圆光晕
function makePaperAuraTexture() {
  const W = 512, H = 384;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  // 只保留一层柔焦光晕，不要亮黄描边
  const rr = (blur, alpha, lw) => {
    ctx.save();
    ctx.shadowColor = `rgba(244,178,86,${alpha})`;
    ctx.shadowBlur = blur;
    ctx.strokeStyle = `rgba(255,211,132,${alpha * 0.72})`;
    ctx.lineWidth = lw;
    roundedRectPath(ctx, 46, 36, W - 92, H - 72, 42);
    ctx.stroke();
    ctx.restore();
  };
  rr(42, 0.76, 20);
  rr(24, 0.48, 10);
  return canvasTexture(c);
}
function makeSuitcaseAuraTexture() {
  const S = 320;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  // 只做一层柔软的暖金光团，不做“黄线圈住箱子”的按钮感
  ctx.clearRect(0, 0, S, S);
  ctx.save();
  ctx.shadowColor = 'rgba(246,176,82,0.66)';
  ctx.shadowBlur = 48;
  ctx.fillStyle = 'rgba(255,224,155,0.22)';
  ctx.beginPath();
  ctx.ellipse(S / 2, S / 2 + 8, S * 0.30, S * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.shadowColor = 'rgba(246,176,82,0.72)';
  ctx.shadowBlur = 38;
  ctx.strokeStyle = 'rgba(255,211,132,0.56)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(S / 2, S / 2, S * 0.27, S * 0.215, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  return canvasTexture(c);
}

// 2.10 星光粒子
function makeSparkTexture() {
  const S = 64;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 26);
  g.addColorStop(0, 'rgba(255,250,232,1)');
  g.addColorStop(0.35, 'rgba(255,236,180,0.85)');
  g.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(32, 32, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,250,235,0.95)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(32, 6); ctx.lineTo(32, 58);
  ctx.moveTo(6, 32); ctx.lineTo(58, 32);
  ctx.stroke();
  return canvasTexture(c);
}

// ---------------------------------------------------------------------------
// 3. Scene Cartridge
// ---------------------------------------------------------------------------
export class RecruitScene {
  constructor(scene, world, cx = 0, cz = 0, options = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = options.rotY || 0;
    this.scale = options.scale ?? 0.86;
    this.buildSpeed = options.buildSpeed ?? 1.0;

    this.options = options;
    this.store = options.playerStore || options.store || playerStore;
    this.audio = options.sfx || sfx;
    this.stageId = options.stageId || 'recruit_origin';

    this.state = 'dormant';
    this.buildTime = 0;
    this.buildDuration = 1.45; // 0→1 主节拍（0.8~1.6s 呼吸感）
    this.entryT = 0;
    this.time = 0;
    this.charNear = false;
    this.charDist = 999;

    this.paperDone = false;
    this.suitcaseDone = false;
    this.unlocked = false;
    this.collected = false;

    this.groups = [];
    this.slips = [];
    this.bubbles = [];
    this.bubbleQueue = 0;
    this.bubbleSpawnIndex = 0;
    this.bubbleTimer = 0;
    this.sparks = [];
    this.sparkCursor = 0;
    this.shadows = [];
    this.dimMaterials = [];
    this.clickables = [];
    this.colliders = [];

    this.paperPulse = 0;
    this.stampT = 0;
    this.dragMaxDist = 0;
    this.dragging = false;
    this.suitcaseVel = new THREE.Vector3();
    this.caseTiltX = 0;
    this.caseTiltZ = 0;

    this.playerSerial = null;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    scene.add(this.root);

    this.house = new THREE.Group();
    this.house.scale.setScalar(this.scale);
    this.root.add(this.house);

    // 内部按 1.0 ≈ 1m 建模，再放大到与其它板块等量级
    this.designScale = options.designScale ?? 1.32;
    this.design = new THREE.Group();
    this.design.scale.setScalar(this.designScale);
    this.house.add(this.design);
  }

  get worldScale() { return this.scale * this.designScale; }

  toWorld(lx, ly, lz) {
    const S = this.worldScale;
    const cos = Math.cos(this.rotY), sin = Math.sin(this.rotY);
    const wx = this.cx + (lx * cos + lz * sin) * S;
    const wz = this.cz + (-lx * sin + lz * cos) * S;
    return new THREE.Vector3(wx, ly * S, wz);
  }

  worldToLocal(p) {
    const S = this.worldScale;
    const cos = Math.cos(this.rotY), sin = Math.sin(this.rotY);
    const dx = p.x - this.cx, dz = p.z - this.cz;
    return { x: (dx * cos - dz * sin) / S, z: (dx * sin + dz * cos) / S };
  }

  get standSpot() { return this.toWorld(0.42, 0, 2.02); }
  get focusTarget() { return this.toWorld(0.12, 0.62, 0.02); }
  get suitcaseWorldPos() { return this.toWorld(this.suitcaseHome.x, 0, this.suitcaseHome.z); }

  syncFromManifest(cfg = {}) {
    if (typeof cfg.x === 'number') this.cx = cfg.x;
    if (typeof cfg.z === 'number') this.cz = cfg.z;
    if (typeof cfg.rotDeg === 'number') this.rotY = THREE.MathUtils.degToRad(-cfg.rotDeg);
    if (typeof cfg.scale === 'number') this.scale = cfg.scale;
    if (typeof cfg.buildSpeed === 'number') this.buildSpeed = cfg.buildSpeed;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    this.refreshColliders();
  }

  // -------------------------------------------------------------------------
  // 契约：async init()
  // -------------------------------------------------------------------------
  async init() {
    // 仅在启用站酷快乐体时等待字体就绪；系统黑体无需阻塞加载
    if (ACTIVE_FONT_PRESET === 'zcool' && typeof document !== 'undefined' && document.fonts?.load) {
      try {
        await Promise.race([
          document.fonts.load('400 72px "ZCOOL KuaiLe"', '中国足球小将一纸招募汇聚天南地北足球少年2009级'),
          new Promise((resolve) => setTimeout(resolve, 1600)),
        ]);
      } catch (_) {}
    }

    this.clay = (hex, rough = 0.84, metal = 0.0) =>
      new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal });
    const M = {
      paperSide: this.clay(0xF3E7D1, 0.86),
      paperLayer: this.clay(0xE9D9BC, 0.86),
      mint: this.clay(0x8FD0BC, 0.83),
      mintDeep: this.clay(0x71BAA5, 0.85),
      coral: this.clay(0xD76C5B, 0.84),
      cream: this.clay(0xFBF4E6, 0.84),
      woodHoney: this.clay(0xDAA36F, 0.84),
      woodDark: this.clay(0xB98252, 0.86),
      ink: this.clay(0x5E5750, 0.88),
      gold: this.clay(0xE6BE70, 0.82),
      tape: new THREE.MeshBasicMaterial({ color: 0xE8D7AC, transparent: true, opacity: 0.65, toneMapped: false }),
    };
    this.M = M;

    this.texPad = makeCrayonPadTexture(12);
    this.texArrow = makeDownArrowTexture();
    this.texShadow = makeGroundShadowTexture();
    this.texPaper = makePaperTexture();
    this.texStamp = makeStampTexture();
    this.texSpark = makeSparkTexture();
    this.texPaperAura = makePaperAuraTexture();
    this.texCaseAura = makeSuitcaseAuraTexture();

    this.addM = (parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos);
      m.rotation.set(...rot);
      m.scale.set(...scl);
      parent.add(m);
      return m;
    };

    this.buildPad();
    this.buildPaper();
    this.buildSuitcase();
    this.buildSlips();
    this.buildBubbles();
    this.buildSparks();
    this.buildStamp();
    this.buildColliders();

    this.collectDimMaterials();
    this.applyTimeline(0, false);
    this.restoreCollectedState();
    if (typeof window !== 'undefined') window.__recruit = this; // QA 调试钩子

    // 主角编号仍写入 store / 场景状态；本轮按需求不再显示在气泡上。
    Promise.resolve()
      .then(() => this.store?.ensureSerialNumber?.())
      .then((serial) => { if (serial) this.setPlayerSerial(serial); })
      .catch(() => {});

    return this;
  }

  buildPad() {
    this.padMat = new THREE.MeshBasicMaterial({
      map: this.texPad,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.pad = new THREE.Mesh(new THREE.PlaneGeometry(4.20, 3.20), this.padMat);
    this.pad.rotation.x = -Math.PI / 2;
    this.pad.position.set(0, 0.003, 0.10);
    this.pad.renderOrder = 3;
    this.design.add(this.pad);

    this.arrow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.texArrow,
      transparent: true,
      depthTest: false,
      toneMapped: false,
    }));
    this.arrow.scale.set(0.48, 0.52, 1);
    this.arrow.position.set(0.10, 1.38, 0.10);
    this.arrow.renderOrder = 45;
    this.design.add(this.arrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.0, 2.0, 1.7, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.set(0.06, 0.85, 0.10);
    this.design.add(this.portalHit);

    this.warmLight = new THREE.PointLight(0xFFDFB1, 0, 6.2, 1.7);
    this.warmLight.position.set(0.35, 2.05, 1.0);
    this.design.add(this.warmLight);
  }

  regGroup(id, pivot, effect = 'rise') {
    const g = new THREE.Group();
    g.position.set(...pivot);
    this.design.add(g);
    const item = {
      id,
      group: g,
      basePos: new THREE.Vector3(...pivot),
      baseRot: [0, 0, 0],
      sfxPlayed: false,
      effect,
    };
    this.groups.push(item);
    return g;
  }

  regShadow(x, z, w, d, maxOpacity = 0.28, delay = 0, y = 0.006) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        map: this.texShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.renderOrder = 4;
    this.design.add(m);
    this.shadows.push({ mesh: m, maxOpacity, delay });
    return m;
  }

  buildPaper() {
    const M = this.M;
    // 纸面：「招募」二字法线朝天空；世界朝向转到默认镜头可读方向
    const paperYaw = CAMERA_ALIGN_YAW - this.rotY;
    const g = this.regGroup('paper', [-0.08, 0.024, -0.06], 'rise');
    this.paperGroup = g;
    g.rotation.y = paperYaw;
    this.paperBaseYaw = paperYaw;

    const P_W = 2.28, P_D = 1.62;

    // 底层旧纸，错开一点点，像一叠招募令
    const under = this.addM(
      g,
      roundedBoxGeo(P_W + 0.07, P_D + 0.06, 0.028, 0.045),
      M.paperLayer,
      [-0.045, 0.0, 0.025],
      [-Math.PI / 2, 0, 0.014]
    );
    under.castShadow = false;
    under.receiveShadow = false;

    // 顶层厚纸板，承托手绘纸面
    this.addM(
      g,
      roundedBoxGeo(P_W + 0.015, P_D + 0.005, 0.036, 0.045),
      M.paperSide,
      [0, 0.021, 0],
      [-Math.PI / 2, 0, 0]
    );

    // 手绘纸面（double side，避免从低角度看到背面透明）
    const topMat = new THREE.MeshBasicMaterial({
      map: this.texPaper,
      transparent: true,
      toneMapped: false,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.paperTopMat = topMat;
    this.paperPlane = this.addM(
      g,
      new THREE.PlaneGeometry(P_W, P_D),
      topMat,
      [0, 0.042, 0],
      [-Math.PI / 2, 0, 0]
    );
    this.paperPlane.renderOrder = 8;

    // 两小段纸胶带（纸质手账感，不做成 UI）
    const tapeL = this.addM(g, new THREE.BoxGeometry(0.28, 0.006, 0.095), M.tape, [-0.94, 0.056, -0.63], [0, 0, -0.38]);
    tapeL.renderOrder = 9;
    const tapeR = this.addM(g, new THREE.BoxGeometry(0.24, 0.006, 0.085), M.tape, [0.89, 0.056, 0.58], [0, 0, -0.34]);
    tapeR.renderOrder = 9;

    // 互动外发光：只在纸张外沿泛一层暖金细晕
    this.paperAura = new THREE.Mesh(
      new THREE.PlaneGeometry(P_W + 0.72, P_D + 0.62),
      new THREE.MeshBasicMaterial({
        map: this.texPaperAura,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
        blending: THREE.NormalBlending,
        polygonOffset: true,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -5,
      })
    );
    this.paperAura.rotation.x = -Math.PI / 2;
    this.paperAura.position.set(0.0, -0.012, 0.0);
    this.paperAura.renderOrder = 5;
    g.add(this.paperAura);

    // 纸张地面接触影
    this.regShadow(-0.06, -0.04, 3.15, 2.38, 0.95, 0.0, 0.006);

    // 互动命中标记
    g.traverse((ch) => {
      if (ch.isMesh) {
        ch.userData.recruitAction = 'paper';
        this.clickables.push(ch);
      }
    });
  }

  buildSuitcase() {
    const M = this.M;
    this.suitcaseHome = new THREE.Vector3(1.48, 0, 0.64);
    const g = this.regGroup('suitcase', [this.suitcaseHome.x, 0, this.suitcaseHome.z], 'rise');
    g.rotation.y = -0.22;
    this.suitcaseGroup = g;
    this.suitcaseHomeRotY = -0.22;

    const cw = 0.66, ch = 0.44, cd = 0.26;

    // 箱体
    this.addM(g, roundedBoxGeo(cw, ch, cd, 0.068), M.mint, [0, 0.30, 0]);
    // 四角护角
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      this.addM(g, roundedBoxGeo(0.09, 0.09, 0.05, 0.026), M.mintDeep,
        [sx * (cw / 2 - 0.045), 0.30 + sz * (ch / 2 - 0.045), 0.13]);
      this.addM(g, roundedBoxGeo(0.09, 0.09, 0.05, 0.026), M.mintDeep,
        [sx * (cw / 2 - 0.045), 0.30 + sz * (ch / 2 - 0.045), -0.13]);
    });
    // 奶油束带
    [-0.20, 0.20].forEach((bx) => {
      this.addM(g, roundedBoxGeo(0.06, ch + 0.012, 0.012, 0.016), M.cream, [bx, 0.30, 0.132]);
      this.addM(g, roundedBoxGeo(0.06, ch + 0.012, 0.012, 0.016), M.cream, [bx, 0.30, -0.132]);
    });
    // 拉链 + 拉头
    this.addM(g, roundedBoxGeo(0.64, 0.014, 0.014, 0.006), M.mintDeep, [0, 0.345, 0.134]);
    this.addM(g, new THREE.SphereGeometry(0.018, 10, 8), M.ink, [0.245, 0.345, 0.146]);
    this.addM(g, roundedBoxGeo(0.035, 0.075, 0.025, 0.01), M.gold, [0.245, 0.372, 0.150]);
    // 提手
    this.addM(g, roundedBoxGeo(0.18, 0.044, 0.044, 0.022), M.coral, [0, 0.57, 0]);
    this.addM(g, roundedBoxGeo(0.032, 0.08, 0.045, 0.015), M.coral, [-0.10, 0.53, 0]);
    this.addM(g, roundedBoxGeo(0.032, 0.08, 0.045, 0.015), M.coral, [0.10, 0.53, 0]);
    // 轮子
    [[-0.26, -0.10], [0.26, -0.10], [-0.26, 0.10], [0.26, 0.10]].forEach(([wx, wz]) => {
      this.addM(g, new THREE.CylinderGeometry(0.055, 0.055, 0.05, 16), M.ink, [wx, 0.058, wz], [0, 0, Math.PI / 2]);
      this.addM(g, new THREE.CylinderGeometry(0.024, 0.024, 0.056, 12), M.mintDeep, [wx, 0.058, wz], [0, 0, Math.PI / 2]);
    });
    // 行李牌
    const tagMat = new THREE.MeshBasicMaterial({ map: makeTagTexture(), transparent: true, toneMapped: false, side: THREE.DoubleSide });
    this.addM(g, new THREE.PlaneGeometry(0.22, 0.145), tagMat, [-0.25, 0.23, 0.137], [0, -0.28, 0.1]);
    // 箱面招募贴
    const stickerMat = new THREE.MeshBasicMaterial({ map: makeSlipTexture(['招募', '2009 级'], 5), transparent: true, toneMapped: false, side: THREE.DoubleSide });
    this.addM(g, new THREE.PlaneGeometry(0.21, 0.275), stickerMat, [0.06, 0.31, 0.137], [0, 0, 0.04]);

    // 这个箱子只给一层非常轻的暖金外发光
    this.suitcaseAura = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.texCaseAura,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
      blending: THREE.NormalBlending,
    }));
    this.suitcaseAura.scale.set(1.70, 1.70, 1);
    this.suitcaseAura.position.set(0, 0.28, 0);
    this.suitcaseAura.renderOrder = 2;
    g.add(this.suitcaseAura);

    // 箱子阴影单独管理（拖动/弹跳时更新）
    this.suitcaseShadow = this.regShadow(this.suitcaseHome.x, this.suitcaseHome.z, 0.96, 0.72, 0.88, 0.0, 0.007);
    this.shadows = this.shadows.filter((s) => s.mesh !== this.suitcaseShadow);

    // 拖拽 / 点击热区
    g.traverse((ch) => {
      if (ch.isMesh) {
        ch.userData.recruitAction = 'suitcase';
        this.clickables.push(ch);
      }
    });
  }

  buildSlips() {
    const M = this.M;
    this.slips = [];
    const defs = [
      { p: [0.20, 1.48, -1.06], r: [-0.22, -0.60, 0.14], w: 0.27 },
      { p: [-1.03, 1.02, -0.75], r: [-0.12, -0.86, -0.14], w: 0.30 },
      { p: [1.22, 1.03, -0.72], r: [-0.10, -0.38, 0.18], w: 0.25 },
      { p: [-1.56, 0.72, 0.35], r: [0.05, -0.95, -0.18], w: 0.26 },
      { p: [1.78, 0.66, 0.24], r: [0.06, -0.32, 0.17], w: 0.25 },
      { p: [-0.62, 1.72, -0.18], r: [-0.28, -0.70, 0.10], w: 0.23 },
      { p: [0.93, 1.48, 0.20], r: [-0.18, -0.46, -0.08], w: 0.23 },
    ];
    defs.forEach((d, i) => {
      const g = this.regGroup(`slip_${i}`, d.p, 'rise');
      g.rotation.set(d.r[0], d.r[1], d.r[2]);
      const geo = new THREE.PlaneGeometry(d.w, d.w * 1.33, 5, 7);
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const x = pos.getX(v);
        const y = pos.getY(v);
        const k = y / (d.w * 1.33) + 0.5;
        pos.setZ(v, Math.sin(k * Math.PI) * 0.012 + x * x * 0.12);
      }
      geo.computeVertexNormals();
      const mat = new THREE.MeshBasicMaterial({
        map: makeSlipTexture(SLIP_TEXTS[i % SLIP_TEXTS.length], i),
        transparent: true,
        toneMapped: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 10;
      g.add(mesh);
      this.slips.push({ group: g, mesh, baseP: new THREE.Vector3(...d.p), phase: i * 1.21, baseRot: [...d.r] });
      this.regShadow(d.p[0], d.p[2], d.w * 1.8, d.w * 1.5, 0.55, 0.0, 0.005);
    });
  }

  buildBubbles() {
    // 气泡最终在招募令上方排开；起飞点从其四周的六个方向进入，
    // 统一向招募令汇聚后再散成这一排（“从四面八方汇聚到一纸招募”）。
    const a = CAMERA_ALIGN_YAW - this.rotY;
    const paperX = -0.08, paperZ = -0.06;
    const baseZ = -0.80;
    const baseX = paperX + (baseZ - paperZ) * Math.tan(a);
    const startAngles = [210, 150, 270, 90, 30, 330];
    for (let i = 0; i < AVATAR_SPECS.length; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeAvatarBubbleTexture(i),
        transparent: true,
        depthTest: false,
        toneMapped: false,
        opacity: 0,
      }));
      sp.scale.set(0.001, 0.001, 1);
      sp.visible = false;
      sp.renderOrder = 60;
      this.design.add(sp);
      const k = i - (AVATAR_SPECS.length - 1) / 2;
      const bx = baseX + k * 0.44 * Math.cos(a);
      const by = 0.88 + (1 - Math.abs(k) / 2.7) * 0.14 + (i % 2 === 0 ? 0.05 : -0.02);
      const bz = baseZ - k * 0.44 * Math.sin(a);
      const home = new THREE.Vector3(bx, by, bz);

      // 相机平面里的“右/上”两个基向量；六枚气泡分别从六个方向起飞。
      const theta = THREE.MathUtils.degToRad(startAngles[i % startAngles.length]);
      const rightX = Math.cos(a), rightZ = -Math.sin(a);
      const upX = -Math.sin(a), upZ = -Math.cos(a);
      const dx = Math.cos(theta) * rightX + Math.sin(theta) * upX;
      const dz = Math.cos(theta) * rightZ + Math.sin(theta) * upZ;
      const from = new THREE.Vector3(paperX + dx * 4.8, by, paperZ + dz * 4.8);
      const control = new THREE.Vector3(
        paperX + (home.x - paperX) * 0.12,
        by + 0.46,
        paperZ + (home.z - paperZ) * 0.12
      );
      this.bubbles.push({ sprite: sp, active: false, t: -1, home, from, control, seed: i });
    }
  }

  buildSparks() {
    const geo = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < 48; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        map: this.texSpark,
        transparent: true,
        depthWrite: false,
        opacity: 0,
        toneMapped: false,
      }));
      m.visible = false;
      m.renderOrder = 55;
      this.design.add(m);
      this.sparks.push({
        mesh: m,
        life: 0,
        maxLife: 1,
        vel: new THREE.Vector3(),
        spin: 0,
        size: 0.1,
      });
    }
  }

  buildStamp() {
    this.stampGroup = new THREE.Group();
    this.stampGroup.position.set(0.93, 0.060, 0.61);
    this.stampGroup.rotation.x = -Math.PI / 2;
    this.stampGroup.rotation.z = -0.10;
    this.stampGroup.visible = false;
    const mat = new THREE.MeshBasicMaterial({
      map: this.texStamp,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    this.stampMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), mat);
    this.stampMesh.renderOrder = 12;
    this.stampGroup.add(this.stampMesh);
    this.stampGroup.position.y = 0.064;
    this.paperGroup.add(this.stampGroup);
  }

  buildColliders() {
    const S = this.worldScale;
    const sp = this.toWorld(this.suitcaseHome.x, 0, this.suitcaseHome.z);
    this.cirSuit = { x: sp.x, z: sp.z, r: 0.36 * S, enabled: false };
    if (this.world?.circles) this.world.circles.push(this.cirSuit);
    this.colliders = [this.cirSuit];
  }

  refreshColliders() {
    if (!this.cirSuit) return;
    const S = this.worldScale;
    const g = this.suitcaseGroup;
    const wp = this.toWorld(g ? g.position.x : this.suitcaseHome.x, 0, g ? g.position.z : this.suitcaseHome.z);
    this.cirSuit.x = wp.x;
    this.cirSuit.z = wp.z;
    this.cirSuit.r = 0.36 * S;
  }

  enableColliders(flag = true) {
    this.colliders.forEach((c) => { c.enabled = flag; });
  }

  // 材质统一做入场「渐亮」，退出时也可自然回暗
  collectDimMaterials() {
    const seen = new Set();
    const add = (mat) => {
      if (!mat || !mat.color || seen.has(mat)) return;
      // 不把光晕/粒子/印章/气泡洗暗
      if (mat === this.paperAura?.material || mat === this.suitcaseAura?.material) return;
      if (mat === this.stampMesh?.material) return;
      seen.add(mat);
      this.dimMaterials.push({ mat, base: mat.color.clone() });
    };
    [this.paperGroup, this.suitcaseGroup, ...this.slips.map((s) => s.group)].forEach((g) => {
      if (!g) return;
      g.traverse((ch) => {
        if (!ch.isMesh) return;
        if (Array.isArray(ch.material)) ch.material.forEach(add);
        else add(ch.material);
      });
    });
  }

  setBrightness(v) {
    for (const { mat, base } of this.dimMaterials) {
      mat.color.copy(base).multiplyScalar(v);
    }
  }

  // -------------------------------------------------------------------------
  // 契约：生命周期
  // -------------------------------------------------------------------------
  triggerBuild() {
    if (this.state === 'building' || this.state === 'ready') return;
    this.state = 'building';
    this.buildTime = 0;
    this.entryT = 0;
    this.clearBubbles();
    this.clearSparks();
    if (this.stampGroup) this.stampGroup.visible = false;
    this.stampT = 0;
    this.arrow.visible = false;
    this.enableColliders(false);
    this.safeSfx('rise');
  }

  triggerCollapse() {
    if (this.state !== 'ready' && this.state !== 'building') return;
    this.state = 'collapsing';
    this.enableColliders(false);
    this.clearBubbles();
    this.safeSfx('whoosh');
  }

  replayBuild(speed = 1.0, { resetCollected = false } = {}) {
    this.buildSpeed = speed;
    this.state = 'building';
    this.buildTime = 0;
    this.entryT = 0;
    this.clearBubbles();
    this.clearSparks();
    this.paperDone = false;
    this.suitcaseDone = false;
    this.unlocked = false;
    if (resetCollected) {
      this.collected = false;
    }
    if (this.stampGroup) this.stampGroup.visible = false;
    this.stampT = 0;
    if (this.suitcaseGroup) {
      this.suitcaseGroup.position.set(this.suitcaseHome.x, 0, this.suitcaseHome.z);
      this.suitcaseGroup.rotation.set(0, this.suitcaseHomeRotY, 0);
    }
    this.suitcaseVel.set(0, 0, 0);
    this.dragging = false;
    this.arrow.visible = false;
    this.enableColliders(false);
    this.applyTimeline(0, false);
  }

  forceBuilt() {
    this.state = 'ready';
    this.buildTime = this.buildDuration;
    this.entryT = 5;
    this.arrow.visible = false;
    this.enableColliders(true);
    this.applyTimeline(this.buildDuration, false);
    if (this.collected && this.unlocked) this.showStamp(false);
    if (this.suitcaseGroup) this.suitcaseGroup.position.set(this.suitcaseHome.x, 0, this.suitcaseHome.z);
  }

  safeSfx(name, ...args) {
    const a = this.audio || sfx;
    const fn = a && a[name];
    if (typeof fn === 'function') {
      try { fn.call(a, ...args); } catch (_) {}
    }
  }

  // -------------------------------------------------------------------------
  // 入场时间轴：同步上浮 + 渐亮，不做硬邦邦的逐件掉落
  // -------------------------------------------------------------------------
  applyTimeline(t, triggerSfx = false) {
    const p = clamp01(t / this.buildDuration);
    const e = easeOutCubic(p);
    const lift = (1 - e) * 0.32;
    const s = 0.95 + 0.05 * e;
    const visible = p > 0.001;

    // 底垫淡出
    if (this.pad) {
      this.pad.visible = true;
      this.padMat.opacity = 1 - clamp01((t - 0.05) / (this.buildDuration * 0.62));
    }

    // 纸、箱、纸片同步上浮
    for (const it of this.groups) {
      const g = it.group;
      g.visible = visible;
      if (!visible) continue;
      g.position.copy(it.basePos);
      g.position.y -= lift;
      g.scale.setScalar(s);
      if (it.id === 'paper') {
        g.rotation.set(0, this.paperBaseYaw, 0);
      } else if (it.id === 'suitcase') {
        g.rotation.set(0, this.suitcaseHomeRotY, 0);
      } else {
        g.rotation.set(...it.baseRot);
      }
    }

    // 材质渐亮 + 暖光
    this.setBrightness(0.58 + 0.42 * e);
    if (this.warmLight) this.warmLight.intensity = 0.50 * e;

    // 接触影淡入
    for (const sh of this.shadows) {
      const q = clamp01((t - sh.delay) / (this.buildDuration * 0.92));
      sh.mesh.material.opacity = q * sh.maxOpacity;
      sh.mesh.visible = q > 0.001;
    }
    this.shadowFade = e;
    this.updateSuitcaseShadow();

    // 印章只在真正完成且重建好之后出现
    if (this.stampGroup) {
      const shouldShow = this.collected && this.unlocked && p >= 1;
      if (shouldShow) {
        this.stampGroup.visible = true;
        if (this.stampT <= 0) {
          this.stampGroup.scale.setScalar(0.001);
        }
      } else {
        this.stampGroup.visible = false;
      }
    }

    // 轻微音效：只在纸张/箱子材质亮起时各响一次，安静的感觉
    if (triggerSfx && visible) {
      const paperItem = this.groups.find((g) => g.id === 'paper');
      if (paperItem && !paperItem.sfxPlayed && p >= 0.12) {
        paperItem.sfxPlayed = true;
        this.safeSfx('pencil');
      }
    }
  }

  // -------------------------------------------------------------------------
  // 交互 ①：纸质招募令 → 小动物头像从四面八方向招募令汇聚
  // -------------------------------------------------------------------------
  activatePaper() {
    if (this.state !== 'ready') return 'locked';
    this.paperDone = true;
    this.clearBubbles();
    this.bubbleQueue = this.bubbles.length;
    this.bubbleSpawnIndex = 0;
    this.bubbleTimer = 0.03;
    this.paperPulse = 1;
    this.safeSfx('pop', 2);
    this.checkUnlock();
    return 'paper';
  }

  clearBubbles() {
    this.bubbleQueue = 0;
    this.bubbleSpawnIndex = 0;
    this.bubbles.forEach((b) => {
      b.active = false;
      b.t = -1;
      b.sprite.visible = false;
      b.sprite.material.opacity = 0;
    });
  }

  updateBubbles(dt) {
    if (this.bubbleQueue > 0) {
      this.bubbleTimer -= dt;
      if (this.bubbleTimer <= 0 && this.bubbleSpawnIndex < this.bubbles.length) {
        const b = this.bubbles[this.bubbleSpawnIndex++];
        b.active = true;
        b.t = 0;
        b.sprite.visible = true;
        b.sprite.position.copy(b.from);
        b.sprite.scale.set(0.35, 0.35, 1);
        b.sprite.material.opacity = 0;
        this.bubbleQueue -= 1;
        this.bubbleTimer = 0.07;
        this.safeSfx('tick');
      }
    }
    for (const b of this.bubbles) {
      if (!b.active) continue;
      b.t += dt;
      const T = b.t;
      const FLIGHT = 1.08;
      if (T < FLIGHT) {
        const f = T / FLIGHT;
        const e = easeOutCubic(f);
        const inv = 1 - e;
        const x = inv * inv * b.from.x + 2 * inv * e * b.control.x + e * e * b.home.x;
        const y = inv * inv * b.from.y + 2 * inv * e * b.control.y + e * e * b.home.y;
        const z = inv * inv * b.from.z + 2 * inv * e * b.control.z + e * e * b.home.z;
        b.sprite.position.set(x, y, z);
        const sc = 0.35 + 0.19 * easeOutCubic(Math.min(1, T / 0.9));
        b.sprite.scale.set(sc, sc, 1);
        b.sprite.material.opacity = Math.min(1, T / 0.10);
      } else {
        b.sprite.scale.set(0.54, 0.54, 1);
        b.sprite.material.opacity = 1;
        b.sprite.position.x = b.home.x + Math.sin(T * 1.2 + b.seed) * 0.02;
        b.sprite.position.z = b.home.z;
        b.sprite.position.y = b.home.y + Math.sin(T * 1.45 + b.seed * 1.7) * 0.025;
        if (T > 3.8) {
          const f = clamp01((T - 3.8) / 0.55);
          b.sprite.material.opacity = 1 - f;
          b.sprite.position.y = b.home.y + f * 0.10;
          if (f >= 1) {
            b.active = false;
            b.sprite.visible = false;
          }
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // 交互 ②：拖拽 / 轻戳迷你行李箱
  // -------------------------------------------------------------------------
  beginDrag(worldPoint) {
    if (this.state !== 'ready') return false;
    this.dragging = true;
    this.dragMaxDist = 0;
    this.suitcaseVel.set(0, 0, 0);
    const lp = this.worldToLocal(worldPoint);
    const g = this.suitcaseGroup;
    this.dragOffsetX = g.position.x - lp.x;
    this.dragOffsetZ = g.position.z - lp.z;
    return true;
  }

  moveDrag(worldPoint) {
    if (!this.dragging) return;
    const lp = this.worldToLocal(worldPoint);
    const g = this.suitcaseGroup;
    const home = this.suitcaseHome;
    let nx = lp.x + this.dragOffsetX;
    let nz = lp.z + this.dragOffsetZ;
    const rx = nx - home.x, rz = nz - home.z;
    const dist = Math.hypot(rx, rz);
    const MAXR = 1.18;
    if (dist > MAXR) {
      nx = home.x + rx * (MAXR / dist);
      nz = home.z + rz * (MAXR / dist);
    }
    const dx = nx - g.position.x;
    const dz = nz - g.position.z;
    this.suitcaseVel.set(dx / 0.016, 0, dz / 0.016);
    g.position.x = nx;
    g.position.z = nz;
    g.position.y = 0;
    this.dragMaxDist = Math.max(this.dragMaxDist, Math.hypot(nx - home.x, nz - home.z));
    this.caseTiltZ = THREE.MathUtils.clamp(-this.suitcaseVel.x * 0.018, -0.20, 0.20);
    this.caseTiltX = THREE.MathUtils.clamp(this.suitcaseVel.z * 0.018, -0.20, 0.20);
    g.rotation.z = this.caseTiltZ;
    g.rotation.x = this.caseTiltX;
    // 细碎星光
    if (Math.random() < 0.78) {
      this.spawnSpark(nx + (Math.random() - 0.5) * 0.4, 0.16 + Math.random() * 0.25, nz + (Math.random() - 0.5) * 0.3, {
        spread: 0.24, up: 0.45 + Math.random() * 0.35, life: 0.85, size: 0.11 + Math.random() * 0.05,
      });
    }
    this.updateSuitcaseShadow();
  }

  endDrag() {
    if (!this.dragging) return;
    this.dragging = false;
    const g = this.suitcaseGroup;
    const moved = this.dragMaxDist > 0.16 || Math.hypot(g.position.x - this.suitcaseHome.x, g.position.z - this.suitcaseHome.z) > 0.16;
    if (moved) {
      this.suitcaseDone = true;
      this.caseTiltX = 0;
      this.caseTiltZ = 0;
      this.spawnCaseBurst();
      this.safeSfx('sparkle');
      this.safeSfx('boing', 1);
    } else {
      this.pokeSuitcase(false);
    }
    this.checkUnlock();
  }

  pokeSuitcase(withSound = true) {
    if (this.state !== 'ready') return false;
    this.suitcaseDone = true;
    // 轻戳：直接给一个向上的速度，其余交给弹簧
    this.suitcaseVel.y = 3.0;
    this.suitcaseVel.x = 0;
    this.suitcaseVel.z = 0;
    this.spawnCaseBurst();
    if (withSound) {
      this.safeSfx('boing', 2);
      this.safeSfx('sparkle');
    }
    this.checkUnlock();
    return true;
  }

  spawnCaseBurst(count = 14) {
    const g = this.suitcaseGroup;
    const x = g.position.x, z = g.position.z;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.18 + Math.random() * 0.35;
      this.spawnSpark(x + Math.cos(a) * r * 0.55, 0.30 + Math.random() * 0.25, z + Math.sin(a) * r * 0.45, {
        spread: 0.58, up: 0.65 + Math.random() * 0.55, life: 0.9 + Math.random() * 0.4, size: 0.10 + Math.random() * 0.06,
      });
    }
  }

  updateSuitcasePhysics(dt) {
    if (!this.suitcaseGroup || this.state !== 'ready') return;
    const g = this.suitcaseGroup;
    const home = this.suitcaseHome;

    if (!this.dragging) {
      // 水平方向：欠阻尼弹簧，弹性回位
      const kxz = 54, cxz = 6.4;
      this.suitcaseVel.x += (-(g.position.x - home.x) * kxz - this.suitcaseVel.x * cxz) * dt;
      this.suitcaseVel.z += (-(g.position.z - home.z) * kxz - this.suitcaseVel.z * cxz) * dt;
      // 竖直方向：更轻的弹簧，戳一下弹跳
      const ky = 178, cy = 7.2;
      this.suitcaseVel.y += (-g.position.y * ky - this.suitcaseVel.y * cy) * dt;
      g.position.x += this.suitcaseVel.x * dt;
      g.position.z += this.suitcaseVel.z * dt;
      g.position.y += this.suitcaseVel.y * dt;
      if (g.position.y < 0) {
        g.position.y = 0;
        if (this.suitcaseVel.y < 0) this.suitcaseVel.y = 0;
      }
      // 让箱子小幅摆头，回弹停止
      this.caseTiltZ = THREE.MathUtils.clamp(-this.suitcaseVel.x * 0.022, -0.18, 0.18);
      this.caseTiltX = THREE.MathUtils.clamp(this.suitcaseVel.z * 0.022, -0.18, 0.18);
      g.rotation.z = this.caseTiltZ;
      g.rotation.x = this.caseTiltX;
      // 能量耗尽后归位，防止微抖
      if (
        Math.abs(g.position.x - home.x) < 0.001 &&
        Math.abs(g.position.z - home.z) < 0.001 &&
        Math.abs(g.position.y) < 0.001 &&
        this.suitcaseVel.lengthSq() < 0.0004
      ) {
        g.position.copy(home);
        this.suitcaseVel.set(0, 0, 0);
        g.rotation.x = 0;
        g.rotation.z = 0;
      }
    }
    if (this.cirSuit) {
      const wp = this.toWorld(g.position.x, 0, g.position.z);
      this.cirSuit.x = wp.x;
      this.cirSuit.z = wp.z;
    }
    this.updateSuitcaseShadow();
  }

  updateSuitcaseShadow() {
    if (!this.suitcaseShadow || !this.suitcaseGroup) return;
    const g = this.suitcaseGroup;
    this.suitcaseShadow.position.x = g.position.x;
    this.suitcaseShadow.position.z = g.position.z;
    const fade = (this.shadowFade ?? 1);
    const height = clamp01(g.position.y * 0.85);
    this.suitcaseShadow.material.opacity = fade * 0.88 * (1 - height * 0.45);
    const scale = 1 + height * 0.18;
    this.suitcaseShadow.scale.set(scale, scale, 1);
  }

  // 星光粒子池
  spawnSpark(x, y, z, { spread = 0.4, up = 0.8, life = 1.0, size = 0.08 } = {}) {
    const s = this.sparks[this.sparkCursor];
    this.sparkCursor = (this.sparkCursor + 1) % this.sparks.length;
    s.mesh.visible = true;
    s.mesh.position.set(x, y, z);
    s.mesh.scale.setScalar(size);
    s.mesh.material.opacity = 1;
    s.life = life;
    s.maxLife = life;
    s.size = size;
    s.vel.set((Math.random() - 0.5) * spread * 2, up * (0.5 + Math.random() * 0.7), (Math.random() - 0.5) * spread * 2);
    s.spin = (Math.random() - 0.5) * 5;
  }

  clearSparks() {
    this.sparks.forEach((s) => {
      s.mesh.visible = false;
      s.life = 0;
      s.mesh.material.opacity = 0;
    });
  }

  updateSparks(dt) {
    for (const s of this.sparks) {
      if (!s.mesh.visible) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.mesh.visible = false;
        continue;
      }
      const k = s.life / s.maxLife;
      s.vel.y -= dt * 0.95;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.material.opacity = Math.pow(k, 0.75);
      s.mesh.scale.setScalar(s.size * (0.55 + 0.7 * k));
      s.mesh.rotation.z += s.spin * dt;
    }
  }

  // -------------------------------------------------------------------------
  // 完成：两个互动都体验 → 盖章 + 解锁藏品
  // -------------------------------------------------------------------------
  checkUnlock() {
    if (this.unlocked) return;
    if (!this.paperDone || !this.suitcaseDone) return;
    this.unlocked = true;
    this.stampT = 0.0001;
    if (this.stampGroup) {
      this.stampGroup.visible = true;
      this.stampGroup.scale.setScalar(0.001);
    }
    // 完成时在纸面附近再撒一圈小星光
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      this.spawnSpark(Math.cos(a) * (0.5 + Math.random() * 0.6), 0.35 + Math.random() * 0.45, Math.sin(a) * (0.35 + Math.random() * 0.45), {
        spread: 0.5, up: 0.55 + Math.random() * 0.4, life: 1.0, size: 0.11,
      });
    }
    this.safeSfx('treasure');
    setTimeout(() => this.safeSfx('fanfare'), 260);

    if (!this.collected) {
      this.collected = true;
      const worldPos = this.toWorld(this.suitcaseHome.x, 1.0, this.suitcaseHome.z);
      if (typeof this.options.onCollected === 'function') {
        try { this.options.onCollected(RECRUIT_COLLECTIBLE, worldPos); } catch (_) {}
      }
      Promise.resolve()
        .then(() => this.store?.collectItem?.(RECRUIT_COLLECTIBLE))
        .then(() => this.store?.markStageVisited?.(this.stageId))
        .catch(() => {});
    }
  }

  showStamp(withPop = true) {
    if (!this.stampGroup) return;
    this.stampGroup.visible = true;
    this.stampT = withPop ? 0.0001 : 2.0;
    if (!withPop) this.stampGroup.scale.setScalar(1);
  }

  restoreCollectedState() {
    const inv = this.store?.profile?.inventory || [];
    if (inv.some((x) => x.id === RECRUIT_COLLECTIBLE.id)) {
      this.collected = true;
      this.paperDone = true;
      this.suitcaseDone = true;
      this.unlocked = true;
    }
  }

  updateStamp(dt) {
    if (!this.stampGroup || !this.stampGroup.visible) return;
    this.stampT += dt;
    const p = clamp01(this.stampT / 0.34);
    const e = easeOutBack(p);
    this.stampGroup.scale.setScalar(Math.max(0.001, e));
  }

  // 主角专属编号（仅内部状态；气泡不再显示编号）
  setPlayerSerial(serial) {
    if (!serial) return;
    this.playerSerial = serial;
  }

  getProgress() {
    return {
      paperDone: this.paperDone,
      suitcaseDone: this.suitcaseDone,
      unlocked: this.unlocked,
      collected: this.collected,
    };
  }

  // -------------------------------------------------------------------------
  // 命中测试 / 指针交互
  // -------------------------------------------------------------------------
  hitTest(ndc, camera) {
    if (!this._raycaster) this._raycaster = new THREE.Raycaster();
    const ray = this._raycaster;
    ray.setFromCamera({ x: ndc.x, y: ndc.y }, camera);
    if (this.state === 'dormant') {
      if (ray.intersectObject(this.portalHit, false).length) return 'portal';
      return null;
    }
    if (this.state !== 'ready') return null;
    if (this.suitcaseGroup && ray.intersectObject(this.suitcaseGroup, true).length) return 'suitcase';
    if (this.paperGroup && ray.intersectObject(this.paperGroup, true).length) return 'paper';
    return null;
  }

  groundPointFromNDC(ndc, camera) {
    if (!this._raycaster) this._raycaster = new THREE.Raycaster();
    const ray = this._raycaster;
    ray.setFromCamera({ x: ndc.x, y: ndc.y }, camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const out = new THREE.Vector3();
    return ray.ray.intersectPlane(plane, out) ? out : null;
  }

  getClickAction(hitMesh) {
    if (this.state !== 'ready' || !hitMesh) return null;
    return hitMesh.userData?.recruitAction || null;
  }

  handleClick(hitMesh) {
    if (this.state !== 'ready' || !hitMesh) return false;
    const act = hitMesh.userData?.recruitAction;
    if (act === 'paper') { this.activatePaper(); return true; }
    if (act === 'suitcase') { this.pokeSuitcase(true); return true; }
    return false;
  }

  pointerDown(ndc, camera) {
    const what = this.hitTest(ndc, camera);
    if (!what) return false;
    if (what === 'portal') {
      this.triggerBuild();
      return true;
    }
    if (what === 'paper') {
      this.activatePaper();
      return true;
    }
    if (what === 'suitcase' && this.state === 'ready') {
      const gp = this.groundPointFromNDC(ndc, camera);
      if (!gp) return false;
      this.beginDrag(gp);
      return true;
    }
    return false;
  }

  pointerMove(ndc, camera) {
    if (!this.dragging) return false;
    const gp = this.groundPointFromNDC(ndc, camera);
    if (gp) this.moveDrag(gp);
    return true;
  }

  pointerUp() {
    if (!this.dragging) return false;
    this.endDrag();
    return true;
  }

  // -------------------------------------------------------------------------
  // 每帧
  // -------------------------------------------------------------------------
  update(dt, lyu = null) {
    const step = Math.min(0.05, Math.max(0, dt || 0));
    this.time += step;

    // 主角靠近判定（主循环可能传 activeChar 或 null）
    const ch = (lyu && lyu.position) ? lyu : null;
    if (ch) {
      this.charDist = Math.hypot(ch.position.x - this.cx, ch.position.z - this.cz);
      this.charNear = this.charDist < (this.options.focusRadius || 5.8);
    }

    if (this.state === 'dormant') {
      this.arrow.visible = true;
      this.arrow.position.y = 1.38 + Math.sin(this.time * 2.35 + 1.2) * 0.085;
      this.arrow.material.opacity = 0.86 + 0.14 * Math.sin(this.time * 2.0);
      this.pad.visible = true;
      this.padMat.opacity = 1;
      this.setBrightness(1);
      if (this.warmLight) this.warmLight.intensity = 0;
      // 纸片不显示
      this.groups.forEach((g) => { g.group.visible = false; });
      if (this.paperAura) this.paperAura.material.opacity = 0;
      if (this.suitcaseAura) this.suitcaseAura.material.opacity = 0;
      return null;
    }

    if (this.arrow.visible) {
      const s = Math.max(0, this.arrow.scale.x - step * 2.2);
      this.arrow.scale.set(s, s * 1.09, 1);
      this.arrow.material.opacity = Math.max(0, s / 0.42);
      if (s <= 0.01) this.arrow.visible = false;
    }

    if (this.state === 'building') {
      this.buildTime += step * (this.buildSpeed || 1.0);
      this.entryT += step;
      this.applyTimeline(this.buildTime, true);
      if (this.buildTime >= this.buildDuration) {
        this.state = 'ready';
        this.applyTimeline(this.buildDuration, false);
        this.enableColliders(true);
        this.safeSfx('chime', 2);
        if (this.collected && this.unlocked) this.showStamp(false);
      }
    } else if (this.state === 'collapsing') {
      this.buildTime -= step * (this.buildSpeed || 1.0) * 1.7;
      if (this.buildTime <= 0) {
        this.buildTime = 0;
        this.state = 'dormant';
        this.applyTimeline(0, false);
        this.arrow.visible = true;
        this.arrow.scale.set(0.48, 0.52, 1);
        this.arrow.material.opacity = 1;
        this.enableColliders(false);
        this.pad.visible = true;
        this.padMat.opacity = 1;
        this.groups.forEach((g) => { g.group.visible = false; });
        return null;
      }
      this.applyTimeline(this.buildTime, false);
    } else if (this.state === 'ready') {
      this.entryT += step;

      // 招募纸片缓慢漂浮、轻转，安静的开篇气
      for (const s of this.slips) {
        const g = s.group;
        g.position.y = s.baseP.y + Math.sin(this.time * 0.68 + s.phase) * 0.075;
        g.rotation.y = s.baseRot[1] + Math.sin(this.time * 0.38 + s.phase * 1.3) * 0.14;
        g.rotation.z = s.baseRot[2] + Math.sin(this.time * 0.52 + s.phase * 1.7) * 0.045;
        g.rotation.x = s.baseRot[0] + Math.sin(this.time * 0.34 + s.phase) * 0.035;
      }

      // 纸张点击的小弹性
      if (this.paperPulse > 0) {
        this.paperPulse = Math.max(0, this.paperPulse - step * 2.8);
        const sc = 1 + this.paperPulse * 0.018;
        this.paperPlane.scale.set(sc, sc, 1);
      } else {
        this.paperPlane.scale.set(1, 1, 1);
      }
      this.updateStamp(step);
    }

    // 行李箱：物理回弹 + 影
    if (this.state === 'ready') {
      this.updateSuitcasePhysics(step);
    } else {
      this.updateSuitcaseShadow();
    }

    // 星光 / 气泡
    this.updateSparks(step);
    this.updateBubbles(step);

    // 外发光：只亮可互动的物件，完成一项就熄一项；全部完成后只剩印章
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.0);
    if (this.paperAura) {
      const on = this.state === 'ready' && !this.paperDone ? 1 : 0;
      const target = on * (0.48 + 0.16 * pulse);
      this.paperAura.material.opacity = THREE.MathUtils.damp(this.paperAura.material.opacity, target, 5.5, step);
    }
    if (this.suitcaseAura) {
      const on = this.state === 'ready' && !this.suitcaseDone ? 1 : 0;
      const target = on * (0.44 + 0.16 * (1 - pulse));
      this.suitcaseAura.material.opacity = THREE.MathUtils.damp(this.suitcaseAura.material.opacity, target, 5.5, step);
    }
    if (this.warmLight && this.state === 'ready') {
      this.warmLight.intensity = 0.46 + 0.04 * Math.sin(this.time * 1.3);
    }

    // 专属运镜：踩入后平稳推近；离开或无角色时交还默认漫游镜头
    if (!ch || !this.charNear || this.state === 'dormant' || this.state === 'collapsing') return null;
    const p = clamp01(this.entryT / 1.25);
    const e = easeOutCubic(p);
    return {
      target: this.focusTarget.clone(),
      pitchDeg: lerp(52, 46, e),
      yawDeg: lerp(-32, -30, e),
      zoom: lerp(1.00, 1.35, e),
      damp: 3.1,
    };
  }
}

// ============================================================================
// 可替换槽位（给主程 / 美术）
// ----------------------------------------------------------------------------
// 1) 真实小球员头像：当前为程序化小动物气泡（makeAvatarBubbleTexture）。
//    如需换成真实照片，改 AVATAR_SPECS 与 makeAvatarBubbleTexture 的底图绘制即可。
// 2) 纸片文字：改顶部 SLIP_TEXTS。
// 3) 藏品：改 RECRUIT_COLLECTIBLE（id 必须稳定且唯一）。
// 4) 节拍：buildDuration 与 update() 内运镜 lerp 值。
// 5) 外部 GLB：行李箱目前为圆角软胶几何；若需 .glb，只需替换 buildSuitcase() 中箱体
//    （保留 suitcaseGroup、suitcaseHome、suitcaseAura 与 pointer 方法即可）。
// ============================================================================
