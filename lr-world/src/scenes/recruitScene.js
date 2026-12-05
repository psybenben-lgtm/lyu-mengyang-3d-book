// ============================================================================
// 2017·08 · 一纸招募（中国足球小将 创队起点）— Scene Cartridge
// 展陈档案：XJ-001 ｜ 董路组建首批 2009 级中国足球小将 ｜ 中央广场 入口·创队档案
// 叙事内核：线上发布招募 → 各地孩子跨城奔赴集结 → 项目正式起步
// Slogan：一纸招募，汇聚天南地北足球少年
//
// ── 卡槽契约（AGENTS.md §二.2）──────────────────────────────────────────────
//   属性：cx, cz, rotY, scale, buildSpeed, state('dormant'|'building'|'ready'|'collapsing'),
//        standSpot, focusTarget, portalHit, clickables
//   方法：async init(), triggerBuild(), triggerCollapse(), replayBuild(speed), forceBuilt(),
//        update(dt, lyu) → 需要专属运镜时返回 { target, pitchDeg, yawDeg, zoom, damp }，否则 null
//        handleClick(mesh) / pointerDown|Move|Up(ndc, camera)（拖拽用）
//
// ── 与「可操作主角」的联动（本版新增）─────────────────────────────────────
//   ① 主角走近时，电脑的眼睛会跟着主角转；走进桌边，屏幕切到「欢迎 NO.00xxxx」欢迎态
//   ② 头像气泡扇形最后一张是「主角本人」（吕孟洋猫猫脸 + 你的专属编号）
//   ③ 藏品解锁时主角会挥手致意（onCollected → main.js 里 playGesture('wave')）
//
// ── 本卡槽的零依赖约定 ────────────────────────────────────────────────────
//   只 import：three / ./audio.js / ./services/playerStore.js
//   所有贴图均为运行时 canvas 程序化生成 → 无需新增任何 public/stickers 素材文件
//   材质全部 MeshStandardMaterial(roughness 0.80~0.86, metalness 0, 圆角倒角)，与工程其它场景同源
// ============================================================================
import * as THREE from 'three';
import { sfx } from '../audio.js';
import { playerStore } from '../services/playerStore.js';

// ---------------------------------------------------------------------------
// 0. 藏品定义（唯一 id，防止重复收集）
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

// 头像气泡文案（前 5 位可替换成真实小球员；第 6 位固定是「主角本人」）
const AVATAR_LABELS = [
  { tag: '2009级', no: '01' },
  { tag: '2009级', no: '02' },
  { tag: '2009级', no: '03' },
  { tag: '2009级', no: '04' },
  { tag: '2009级', no: '05' },
];
const SELF_AVATAR_INDEX = 5;

// 招募帖纸片文案碎片（slogan 拆成分镜，读起来像散落的手写便签）
const SLIP_TEXTS = [
  ['招募令', '2009 年龄段', '全国招募'],
  ['中国足球小将', '第一批集结', '跨城奔赴'],
  ['一纸招募', '汇聚天南地北', '足球少年'],
  ['练为战', '不抛弃', '不放弃'],
  ['2009级', '报到', '启程'],
  ['线上发布', '即刻响应', '等你来'],
];

// ---------------------------------------------------------------------------
// 1. 缓动与工具
// ---------------------------------------------------------------------------
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeOutBack = (x) => { const c1 = 1.85, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const easeOutElastic = (x) => {
  if (x <= 0) return 0; if (x >= 1) return 1;
  return Math.pow(2, -9 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
};
const easeOutBounce = (x) => {
  const n1 = 7.5625, d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
};
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, t) => a + (b - a) * t;

function rng(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// three 双方言兼容（工程内 ^0.187 / 独立预览 CDN r128）
function toSRGB(tex) {
  if ('colorSpace' in tex && THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
  else tex.encoding = 3001;   // === THREE.sRGBEncoding（r128 旧版字段，r152+ 已移除）
  tex.anisotropy = 8;
  return tex;
}
function canvasTexture(c) { return toSRGB(new THREE.CanvasTexture(c)); }

// 圆角倒角几何：抬高分段数，让边缘像工程里其它软胶物件一样顺滑（不再有折面)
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
    bevelSegments: 6,
    curveSegments: 10,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

// ---------------------------------------------------------------------------
// 2. 蜡笔 / 彩铅 canvas 工具
// ---------------------------------------------------------------------------
const FONT = '"ZCOOL KuaiLe","YouYuan","Microsoft YaHei UI","PingFang SC","Noto Sans SC",sans-serif';

function crayonGrain(ctx, w, h, amount = 0.3, seed = 7) {
  const r = rng(seed);
  const img = ctx.getImageData(0, 0, w, h);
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
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  for (let p = 0; p < passes; p++) {
    ctx.globalAlpha = alpha * (0.55 + r() * 0.45);
    ctx.lineWidth = width * (0.7 + r() * 0.5);
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const jx = x + (r() - 0.5) * jitter * 2, jy = y + (r() - 0.5) * jitter * 2;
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
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  for (let p = 0; p < 4; p++) {
    ctx.globalAlpha = alpha * (0.45 + r() * 0.3);
    ctx.fillStyle = color;
    ctx.fillText(text, x + (r() - 0.5) * size * 0.05, y + (r() - 0.5) * size * 0.05);
  }
  ctx.globalAlpha = alpha * 0.5;
  ctx.lineWidth = size * 0.022; ctx.strokeStyle = color;
  ctx.strokeText(text, x, y);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 3. 程序化贴图工厂
// ---------------------------------------------------------------------------
// 3.1 未触发态蜡笔色块底垫（不规则椭圆涂抹，对齐 ref_06 的地面入口）
function makeCrayonPadTexture(seed = 12) {
  const S = 512;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  const r = rng(seed);
  const cx = S / 2, cy = S / 2, rx = S * 0.30, ry = S * 0.235;
  const cols = ['#E2DAC2', '#EEE5CE', '#DCD2B4', '#E8DFC8', '#D8CEB0'];
  for (let i = 0; i < 210; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.pow(r(), 0.55);
    const x = cx + Math.cos(a) * rx * d * (0.92 + r() * 0.22);
    const y = cy + Math.sin(a) * ry * d * (0.92 + r() * 0.22);
    ctx.fillStyle = cols[(r() * cols.length) | 0];
    ctx.globalAlpha = 0.075 + r() * 0.055;
    ctx.beginPath();
    ctx.ellipse(x, y, 14 + r() * 26, 10 + r() * 20, r() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2;
    const x = cx + Math.cos(a) * rx * (0.86 + r() * 0.12);
    const y = cy + Math.sin(a) * ry * (0.86 + r() * 0.12);
    ctx.strokeStyle = cols[(r() * cols.length) | 0];
    ctx.globalAlpha = 0.10 + r() * 0.09;
    ctx.lineWidth = 5 + r() * 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 7); ctx.lineTo(x + 12, y - 7);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'destination-out';
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx * 0.62);
  g.addColorStop(0, 'rgba(0,0,0,0.26)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  crayonGrain(ctx, S, S, 0.07, seed + 3);
  return canvasTexture(c);
}

// 3.2 手绘向下箭头 ⇩
function makeDownArrowTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 140;
  const ctx = c.getContext('2d');
  const pts = [[44, 12], [84, 12], [84, 66], [110, 66], [64, 124], [18, 66], [44, 66], [44, 12]];
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.fill();
  roughLine(ctx, pts, { color: '#2b2826', width: 7, passes: 3, jitter: 1.1, seed: 8, alpha: 0.95 });
  return canvasTexture(c);
}

// 3.3 接触阴影：外圈柔和径向 + 内层轻蜡笔涂抹（比纯蜡笔团更干净，接近主工程地影）
function makeGroundShadowTexture() {
  const S = 256;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S * 0.5);
  g.addColorStop(0, 'rgba(146,116,84,0.34)');
  g.addColorStop(0.42, 'rgba(150,120,88,0.20)');
  g.addColorStop(0.75, 'rgba(156,126,94,0.07)');
  g.addColorStop(1, 'rgba(158,130,98,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(S / 2, S / 2, S * 0.49, S * 0.45, 0, 0, Math.PI * 2); ctx.fill();
  return canvasTexture(c);
}

// 3.4 屏幕（recruit：招募窗口 / welcome：欢迎主角报到）
function makeScreenTexture(serial) {
  const W = 512, H = 320;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const welcome = !!serial;
  ctx.fillStyle = welcome ? '#C8DCBF' : '#BCD4B6'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(84,114,84,0.14)'; ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // 顶栏
  ctx.fillStyle = '#6E9468'; ctx.fillRect(0, 0, W, 34);
  ctx.fillStyle = '#F7FBF2';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(22 + i * 20, 17, 5.5, 0, Math.PI * 2); ctx.fill(); }
  // 窗口
  ctx.fillStyle = '#FDFBF2';
  ctx.fillRect(40, 62, W - 80, H - 108);
  ctx.fillStyle = '#5F8A5A'; ctx.fillRect(40, 62, W - 80, 34);
  crayonText(ctx, welcome ? '报到成功 · 欢迎加入' : '中国足球小将 · 线上招募', W / 2, 79,
    { size: 20, color: '#F7FBF2', alpha: 0.98, seed: 4 });
  ctx.strokeStyle = '#3F5C3D'; ctx.lineWidth = 2.6;
  ctx.strokeRect(40, 62, W - 80, H - 108);

  if (welcome) {
    crayonText(ctx, serial, W / 2, 150, { size: 52, color: '#2F4430', seed: 40 });
    crayonText(ctx, '你就是被这一纸招募唤来的人', W / 2, 200, { size: 19, color: '#4A6B48', seed: 41 });
    crayonText(ctx, '2017 · 08 ｜ XJ-001', W / 2, 236, { size: 18, color: '#6E8A66', seed: 42 });
    // 一只挥手的小爪印
    ctx.fillStyle = '#5F8A5A';
    [[420, 246, 7], [436, 236, 6], [452, 232, 6], [468, 238, 6]].forEach(([x, y, rr]) => {
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
    });
    ctx.beginPath(); ctx.ellipse(444, 258, 15, 12, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    const lines = ['招募对象：2009 年龄段', '集结方式：跨城集结 · 实战影像', '状态：招募中 ▍'];
    lines.forEach((t, i) => {
      crayonText(ctx, t, 66, 132 + i * 46, { size: 21, color: '#2F4430', align: 'left', alpha: 0.95, seed: 30 + i });
    });
    ctx.strokeStyle = '#3F5C3D'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(430, 250, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#3F5C3D';
    ctx.beginPath();
    for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; ctx.lineTo(430 + Math.cos(a) * 9, 250 + Math.sin(a) * 9); }
    ctx.fill();
  }
  crayonGrain(ctx, W, H, 0.13, 9);
  return canvasTexture(c);
}

// 3.5 桌面木纹（与更衣室木地板同一套配色）
function makeWoodTexture() {
  const S = 512;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  const planks = 7, pw = S / planks;
  const cols = ['#E9C083', '#E3B776', '#EDC68B', '#DFB06C'];
  const r = rng(77);
  for (let i = 0; i < planks; i++) {
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(i * pw, 0, pw + 1, S);
    // 木纹丝缕
    ctx.strokeStyle = 'rgba(166,114,64,0.16)';
    for (let g = 0; g < 16; g++) {
      ctx.lineWidth = 0.7 + r() * 1.6;
      ctx.beginPath();
      const bx = i * pw + r() * pw;
      ctx.moveTo(bx, 0);
      for (let y = 0; y < S; y += 24) ctx.lineTo(bx + Math.sin(y * 0.02 + g) * 2.4, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(160,110,62,0.30)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(i * pw, 0); ctx.lineTo(i * pw, S); ctx.stroke();
  }
  crayonGrain(ctx, S, S, 0.10, 81);
  return canvasTexture(c);
}

// 3.6 键盘顶面
function makeKeyboardTexture() {
  const W = 512, H = 180;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#EFE8D6'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#C6B79B';
  const cols = 14, rows = 5;
  const kw = (W - 32) / cols, kh = (H - 28) / rows;
  const rr = (x, y, w, h, r) => {
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); } else { ctx.beginPath(); ctx.rect(x, y, w, h); }
    ctx.fill();
  };
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) rr(16 + x * kw + 2, 14 + y * kh + 2, kw - 4, kh - 4, 4);
  }
  rr(16 + kw * 3, 14 + kh * 4 + 2, kw * 6, kh - 4, 4);
  crayonGrain(ctx, W, H, 0.1, 14);
  return canvasTexture(c);
}

// 3.7 招募帖纸片
function makeSlipTexture(lines, variant = 0) {
  const W = 256, H = 340;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const r = rng(60 + variant * 7);
  const tints = ['#FBF4E2', '#F8EFD9', '#FAF3E4', '#F6EDD8', '#FCF6E6', '#F5ECD6'];
  ctx.fillStyle = tints[variant % tints.length];
  const pts = [];
  const step = 12;
  const jag = () => (r() - 0.5) * 5;
  for (let x = 8; x < W - 8; x += step) pts.push([x + jag(), 10 + jag()]);
  for (let y = 10; y < H - 10; y += step) pts.push([W - 8 + jag(), y + jag()]);
  for (let x = W - 8; x > 8; x -= step) pts.push([x + jag(), H - 10 + jag()]);
  for (let y = H - 10; y > 10; y -= step) pts.push([8 + jag(), y + jag()]);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  // 手绘纸边：让纸片在暖白纸面上立得住
  roughLine(ctx, pts, { color: '#B3A78E', width: 2.2, passes: 2, jitter: 0.8, seed: 300 + variant, alpha: 0.72 });
  ctx.save(); ctx.globalAlpha = 0.45;
  ctx.strokeStyle = '#B9C4D2'; ctx.lineWidth = 1.3;
  for (let y = 92; y < H - 20; y += 34) {
    ctx.beginPath(); ctx.moveTo(18, y); ctx.lineTo(W - 18, y); ctx.stroke();
  }
  ctx.restore();
  crayonText(ctx, lines[0], W / 2, 56, { size: 38, color: '#33405A', seed: 70 + variant });
  lines.slice(1).forEach((t, i) => {
    const size = i === 0 ? 27 : 23;
    crayonText(ctx, t, 30, 132 + i * 40, { size, color: '#4E5A72', align: 'left', alpha: 0.85, seed: 90 + variant * 5 + i });
  });
  ctx.save();
  ctx.translate(W - 62, H - 62); ctx.rotate(-0.12);
  ctx.strokeStyle = '#D9534A'; ctx.lineWidth = 3.2; ctx.globalAlpha = 0.8;
  ctx.beginPath(); ctx.rect(-24, -24, 48, 48); ctx.stroke();
  crayonText(ctx, '募', 0, 1, { size: 34, color: '#D9534A', alpha: 0.8, seed: 120 + variant });
  ctx.restore();
  crayonGrain(ctx, W, H, 0.05, 200 + variant);
  return canvasTexture(c);
}

// 3.8 球员头像气泡（前 5 位 = Q 版小球将；第 6 位 = 主角本人猫猫脸 + 专属编号）
function makeAvatarTexture(i, serial) {
  const S = 256;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  const isSelf = i === SELF_AVATAR_INDEX;
  // 纸卡
  ctx.fillStyle = isSelf ? '#FFFBF0' : '#FDF9EF';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(14, 14, S - 28, S - 28, 26); else ctx.rect(14, 14, S - 28, S - 28);
  ctx.fill();
  if (isSelf) {
    // 主角卡加一圈鼠尾草描边，一眼认出来
    roughLine(ctx, [[24, 40], [24, 24], [40, 24]], { color: '#6E9468', width: 4, passes: 2, seed: 91 });
    roughLine(ctx, [[S - 40, S - 24], [S - 24, S - 24], [S - 24, S - 40]], { color: '#6E9468', width: 4, passes: 2, seed: 92 });
  } else {
    roughLine(ctx, [[14, 26], [14, 14], [26, 14]], { color: '#4A443E', width: 3, passes: 2, seed: 1 });
    roughLine(ctx, [[S - 26, S - 14], [S - 14, S - 14], [S - 14, S - 26]], { color: '#4A443E', width: 3, passes: 2, seed: 2 });
  }
  const cx = S / 2, cy = 118;

  if (isSelf) {
    // —— 主角本人：吕孟洋同款灰白猫猫脸
    ctx.fillStyle = '#F3EFE7';
    ctx.beginPath(); ctx.arc(cx, cy, 60, 0, Math.PI * 2); ctx.fill();
    // 耳朵
    ctx.fillStyle = '#F3EFE7';
    [[-38, -40], [38, -40]].forEach(([ox, oy]) => {
      ctx.beginPath();
      ctx.moveTo(cx + ox - 16, cy + oy + 22);
      ctx.lineTo(cx + ox, cy + oy - 24);
      ctx.lineTo(cx + ox + 16, cy + oy + 22);
      ctx.closePath(); ctx.fill();
    });
    ctx.fillStyle = '#F0B9BE';
    [[-38, -40], [38, -40]].forEach(([ox, oy]) => {
      ctx.beginPath();
      ctx.moveTo(cx + ox - 7, cy + oy + 15);
      ctx.lineTo(cx + ox, cy + oy - 12);
      ctx.lineTo(cx + ox + 7, cy + oy + 15);
      ctx.closePath(); ctx.fill();
    });
    // 条纹
    ctx.strokeStyle = 'rgba(150,150,158,0.55)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(cx + k * 13, cy - 52);
      ctx.lineTo(cx + k * 9, cy - 28);
      ctx.stroke();
    }
    // 眼睛 + 腮红 + 嘴
    ctx.fillStyle = '#3B322C';
    ctx.beginPath(); ctx.arc(cx - 20, cy + 2, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 20, cy + 2, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(233,132,110,0.42)';
    ctx.beginPath(); ctx.ellipse(cx - 32, cy + 20, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 32, cy + 20, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3B322C'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(cx, cy + 16, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    // 胡须
    ctx.strokeStyle = 'rgba(90,84,78,0.6)'; ctx.lineWidth = 2.2;
    [[-1, -1], [-1, 0], [1, -1], [1, 0]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(cx + sx * 30, cy + 18 + sy * 8);
      ctx.lineTo(cx + sx * 58, cy + 14 + sy * 14);
      ctx.stroke();
    });
    // 蓝色围兜
    ctx.fillStyle = '#7EB2E4';
    ctx.beginPath();
    ctx.moveTo(cx - 40, S - 34);
    ctx.quadraticCurveTo(cx, S - 62, cx + 40, S - 34);
    ctx.lineTo(cx + 40, S - 14); ctx.lineTo(cx - 40, S - 14);
    ctx.closePath(); ctx.fill();
    crayonText(ctx, serial || 'NO.______', S / 2, S - 46, { size: 17, color: '#FCF8EE', alpha: 0.98, seed: 411 });
  } else {
    // —— 招募来的小球将
    const skins = ['#F6D9BE', '#F3D2B3', '#F8DFC6', '#EFCFAF', '#F5D6BC'];
    const hairs = ['#3B322C', '#4A3A2C', '#2E2A28', '#5A4630', '#3A3230'];
    ctx.fillStyle = skins[i % skins.length];
    ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.fill();
    const hy = cy - 26 - (i % 3) * 3;
    ctx.fillStyle = hairs[i % hairs.length];
    ctx.beginPath();
    ctx.arc(cx, hy, 60, Math.PI * 1.04, Math.PI * 1.96);
    ctx.lineTo(cx + 44, cy + 6);
    ctx.quadraticCurveTo(cx, cy - 14, cx - 44, cy + 6);
    ctx.closePath(); ctx.fill();
    if (i % 2 === 0) {
      ctx.strokeStyle = hairs[i % hairs.length]; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + 6, hy - 52); ctx.quadraticCurveTo(cx + 26, hy - 84, cx + 2, hy - 78); ctx.stroke();
    }
    ctx.fillStyle = '#3B322C';
    ctx.beginPath(); ctx.arc(cx - 22, cy + 2, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 22, cy + 2, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3B322C'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy + 22, 15, 0.22 * Math.PI, 0.78 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(233,132,110,0.4)';
    ctx.beginPath(); ctx.ellipse(cx - 34, cy + 22, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 34, cy + 22, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7EB2E4';
    ctx.beginPath();
    ctx.moveTo(cx - 40, S - 34);
    ctx.quadraticCurveTo(cx, S - 62, cx + 40, S - 34);
    ctx.lineTo(cx + 40, S - 14); ctx.lineTo(cx - 40, S - 14);
    ctx.closePath(); ctx.fill();
    const L = AVATAR_LABELS[i % AVATAR_LABELS.length];
    crayonText(ctx, `${L.tag} · ${L.no}`, S / 2, S - 46, { size: 19, color: '#FCF8EE', alpha: 0.98, seed: 400 + i });
  }
  crayonGrain(ctx, S, S, 0.1, 500 + i);
  return canvasTexture(c);
}

// 3.9 藏品纪念章
function makeBadgeTexture() {
  const S = 384;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = '#FCF7EA';
  ctx.beginPath(); ctx.arc(S / 2, S / 2, 168, 0, Math.PI * 2); ctx.fill();
  for (let k = 0; k < 3; k++) {
    const pts = Array.from({ length: 40 }, (_, i) => {
      const a = i / 40 * Math.PI * 2;
      const rr = 168 - k * 7;
      return [S / 2 + Math.cos(a) * rr, S / 2 + Math.sin(a) * rr];
    });
    roughLine(ctx, pts, { color: k === 0 ? '#C9873F' : '#D9A24F', width: k === 0 ? 6 : 3, passes: 2, jitter: 2.2, seed: 700 + k, alpha: 0.8 });
  }
  crayonText(ctx, '2017 · 08', S / 2, 108, { size: 40, color: '#B4703A', seed: 710 });
  crayonText(ctx, '一纸招募', S / 2, 176, { size: 62, color: '#33405A', seed: 720 });
  crayonText(ctx, '汇聚天南地北足球少年', S / 2, 226, { size: 21, color: '#5C6B84', seed: 730 });
  crayonText(ctx, 'XJ-001', S / 2, 268, { size: 30, color: '#7A6A55', seed: 740 });
  ctx.strokeStyle = '#7BA76F'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(S / 2, 306, 20, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#7BA76F';
  ctx.beginPath();
  for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; ctx.lineTo(S / 2 + Math.cos(a) * 7, 306 + Math.sin(a) * 7); }
  ctx.fill();
  crayonGrain(ctx, S, S, 0.07, 750);
  return canvasTexture(c);
}

// 3.10 桌面档案小标签
function makeLabelTexture() {
  const W = 384, H = 160;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FDF8EC'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#C9A87C'; ctx.lineWidth = 3;
  ctx.strokeRect(9, 9, W - 18, H - 18);
  crayonText(ctx, '创队档案', W / 2, 46, { size: 30, color: '#8A6A45', seed: 800 });
  crayonText(ctx, '2017.08 · XJ-001', W / 2, 92, { size: 24, color: '#5C6B84', seed: 810 });
  crayonText(ctx, '2009 级 · 首批招募', W / 2, 126, { size: 20, color: '#7A6A55', seed: 820 });
  crayonGrain(ctx, W, H, 0.05, 830);
  return canvasTexture(c);
}

// 3.11 星光粒子
function makeSparkTexture() {
  const S = 64;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 26);
  g.addColorStop(0, 'rgba(255,250,232,1)');
  g.addColorStop(0.35, 'rgba(255,236,180,0.85)');
  g.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(32, 32, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,250,235,0.95)';
  ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(32, 6); ctx.lineTo(32, 58); ctx.moveTo(6, 32); ctx.lineTo(58, 32); ctx.stroke();
  return canvasTexture(c);
}

// 3.12 行李牌
function makeTagTexture() {
  const W = 192, H = 128;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FBF3E2'; ctx.fillRect(0, 0, W, H);
  roughLine(ctx, [[8, 8], [W - 8, 8], [W - 8, H - 8], [8, H - 8], [8, 8]], { color: '#9A8264', width: 3, passes: 2, seed: 60 });
  crayonText(ctx, '北京', 48, 44, { size: 22, color: '#6B5B45', seed: 61 });
  crayonText(ctx, '→ 上海', 128, 76, { size: 20, color: '#6B5B45', seed: 62 });
  crayonText(ctx, '首站', 96, 106, { size: 16, color: '#B4703A', seed: 63 });
  crayonGrain(ctx, W, H, 0.12, 64);
  return canvasTexture(c);
}

// ===========================================================================
// 4. Scene Cartridge
// ===========================================================================
export class RecruitScene {
  constructor(scene, world, cx = 0, cz = 0, options = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = options.rotY || 0;
    this.scale = options.scale ?? 0.92;
    this.buildSpeed = options.buildSpeed ?? 1.0;

    this.options = options;
    this.store = options.playerStore || playerStore;
    this.audio = options.sfx || sfx;
    this.stageId = options.stageId || 'recruit_origin';

    this.state = 'dormant';
    this.buildTime = 0;
    this.time = 0;
    this.buildDuration = 1.62;      // 0→1 主节拍

    this.computerDone = false;
    this.suitcaseDone = false;
    this.unlocked = false;
    this.collected = false;
    this.entryT = 0;

    this.groups = [];
    this.shadows = [];
    this.clickables = [];
    this.colliders = [];

    this.dragging = false;
    this.dragOffset = new THREE.Vector3();
    this.dragMaxDist = 0;
    this.returning = null;
    this.suitcaseVel = 0;
    this.suitcaseTilt = 0;

    this.bubbles = [];
    this.bubbleQueue = 0;
    this.bubbleTimer = 0;
    this.screenLocal = new THREE.Vector3(0, 0.94, 0.30);

    this.sparks = [];
    this.sparkCursor = 0;

    // 主角联动状态
    this.playerSerial = null;
    this.screenMode = 'recruit';
    this.screenPop = 0;
    this.charNear = false;
    this.charDist = 999;
    this.lookX = 0;
    this.lookY = 0;
    this.blinkAt = 3.0;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    scene.add(this.root);

    this.house = new THREE.Group();
    this.house.scale.setScalar(this.scale);
    this.root.add(this.house);

    // 设计尺度：内部按「1.0 ≈ 1 米」建模，再统一放大到与地图其它板块等量级
    this.designScale = options.designScale ?? 1.45;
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

  // 站位：桌前偏右，正对电脑屏幕（主角 1.25m，桌沿距 ~1.9m）
  get standSpot() { return this.toWorld(0.16, 0, 1.42); }
  get focusTarget() { return this.toWorld(0.02, 0.88, 0.04); }
  get suitcaseWorldPos() { return this.toWorld(this.suitcaseHome.x, 0, this.suitcaseHome.z); }

  worldToLocalHouse(p) {
    const S = this.worldScale;
    const cos = Math.cos(this.rotY), sin = Math.sin(this.rotY);
    const dx = p.x - this.cx, dz = p.z - this.cz;
    return { x: (dx * cos - dz * sin) / S, z: (dx * sin + dz * cos) / S };
  }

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

  // ---- 主角专属编号（供 main.js 在解锁后回填）---------------------------
  setPlayerSerial(serial) {
    if (!serial) return;
    this.playerSerial = serial;
    if (this.bubbles && this.bubbles[SELF_AVATAR_INDEX]) {
      const b = this.bubbles[SELF_AVATAR_INDEX];
      const old = b.sprite.material.map;
      b.sprite.material.map = makeAvatarTexture(SELF_AVATAR_INDEX, serial);
      b.sprite.material.needsUpdate = true;
      if (old && old.dispose) old.dispose();
    }
    if (this.screenMode === 'welcome') this.applyScreenMode('welcome', true);
  }

  applyScreenMode(mode, instant = false) {
    const want = mode === 'welcome' && this.playerSerial ? 'welcome' : 'recruit';
    if (want === this.screenMode && !instant) return;
    this.screenMode = want;
    const old = this.screenMat.map;
    this.screenMat.map = makeScreenTexture(want === 'welcome' ? this.playerSerial : null);
    this.screenMat.needsUpdate = true;
    if (old && old.dispose) old.dispose();
    this.screenPop = instant ? 0.35 : 0;
    if (!instant) this.safeSfx('chime', 1);
  }

  // ---- init -------------------------------------------------------------
  async init() {
    const clay = (hex, rough = 0.84) => new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: 0.0 });
    const M = {
      cream: clay(0xFBF4E6, 0.83),
      creamDeep: clay(0xEFE6D2, 0.85),
      shell: clay(0xF6EDDC, 0.82),
      mint: clay(0x8FD4BF, 0.82),
      mintDeep: clay(0x74BFA9, 0.84),
      sage: clay(0xB6CDB0, 0.84),
      wood: new THREE.MeshStandardMaterial({ map: makeWoodTexture(), roughness: 0.84, metalness: 0.0 }),
      woodHoney: clay(0xE1B57E, 0.84),
      woodDark: clay(0xC7955C, 0.85),
      coral: clay(0xDC6C5C, 0.82),
      ink: clay(0x5A5248, 0.86),
      cable: clay(0xB7A48C, 0.86),
      gold: clay(0xE8C070, 0.83),
      led: new THREE.MeshStandardMaterial({ color: 0x9BE08A, emissive: 0x7FD46A, emissiveIntensity: 0.9, roughness: 0.6 }),
      paper: (map) => new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, side: THREE.DoubleSide }),
    };
    this.M = M;

    this.texPad = makeCrayonPadTexture(12);
    this.texArrow = makeDownArrowTexture();
    this.texShadow = makeGroundShadowTexture(4);
    this.texKeyboard = makeKeyboardTexture();
    this.texSpark = makeSparkTexture();
    this.texBadge = makeBadgeTexture();
    this.texLabel = makeLabelTexture();

    this.addM = (parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...scl);
      parent.add(m);
      return m;
    };

    this.buildPad();
    this.buildContent();
    this.buildBubbles();
    this.buildSparks();
    this.buildBadge();
    this.buildColliders();

    // 提前取一次主角编号，让屏幕/头像随时可切欢迎态
    Promise.resolve()
      .then(() => this.store && this.store.ensureSerialNumber && this.store.ensureSerialNumber())
      .then((serial) => { if (serial) this.setPlayerSerial(serial); })
      .catch(() => {});

    this.applyTimeline(0, false);
    if (typeof window !== 'undefined') window.__recruit = this;  // QA 调试钩子
    return this;
  }

  buildPad() {
    const padMat = new THREE.MeshBasicMaterial({
      map: this.texPad, transparent: true, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    this.pad = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), padMat);
    this.pad.rotation.x = -Math.PI / 2;
    this.pad.position.set(0, 0.004, 0.14);
    this.pad.renderOrder = 3;
    this.design.add(this.pad);

    this.arrow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.texArrow, transparent: true, depthTest: false, toneMapped: false,
    }));
    this.arrow.scale.set(0.42, 0.46, 1);
    this.arrow.position.set(0, 1.16, 0.18);
    this.arrow.renderOrder = 45;
    this.design.add(this.arrow);

    // 未触发态隐形热区（main.js 点 ⇩ 让角色自动走过来）
    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.1, 1.8, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.set(0, 0.9, 0.18);
    this.design.add(this.portalHit);

    // 场景暖光（主角靠近时会再亮一点）
    this.warmLight = new THREE.PointLight(0xFFE0B4, 0.0, 6.5, 1.7);
    this.warmLight.position.set(0.3, 2.0, 1.1);
    this.design.add(this.warmLight);
  }

  regGroup(id, pivot, delay, duration, effect, opts = {}) {
    const g = new THREE.Group();
    g.position.set(...pivot);
    this.design.add(g);
    const item = {
      id, group: g,
      basePos: new THREE.Vector3(...pivot),
      baseRot: opts.baseRot || [0, 0, 0],
      delay, duration, effect,
      sfxPlayed: false,
    };
    this.groups.push(item);
    return g;
  }

  regShadow(x, z, w, d, rot = 0, maxOpacity = 0.30, delay = 0, y = 0.006) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        map: this.texShadow, transparent: true, depthWrite: false, opacity: 0,
        toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = rot;
    m.position.set(x, y, z);
    m.renderOrder = 4;
    this.design.add(m);
    this.shadows.push({ mesh: m, maxOpacity, delay });
    return m;
  }

  // ---- 全部 3D 摆件 -----------------------------------------------------
  buildContent() {
    const M = this.M;
    this.suitcaseHome = new THREE.Vector3(-1.52, 0, 0.56);

    // 0) 整组大蜡笔地影（对齐更衣室那种"整块纸面压影"）
    this.regShadow(0.00, 0.16, 3.85, 3.05, 0, 0.95, 0.0);

    // 1) 桌面蜡笔垫布
    const gBlotter = this.regGroup('blotter', [0, 0, 0], 0.00, 0.50, 'rise');
    const blotterMat = new THREE.MeshBasicMaterial({
      map: this.texPad, transparent: true, opacity: 0.40, depthWrite: false,
      toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    });
    const blotter = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.40), blotterMat);
    blotter.rotation.x = -Math.PI / 2;
    blotter.position.set(0, 0.573, 0.06);
    gBlotter.add(blotter);
    this.blotter = blotter;

    // 2) 小木桌（木纹桌面 + 圆角桌腿 + 胶囊脚垫 + 抽屉）
    const gDesk = this.regGroup('desk', [0, 0, 0], 0.10, 0.48, 'rise');
    const DESK_W = 2.12, DESK_D = 1.18, DESK_T = 0.12;
    this.addM(gDesk, roundedBoxGeo(DESK_W, DESK_T, DESK_D, 0.045), M.woodHoney, [0, 0.50, 0]);
    // 桌面木纹板（薄薄一层，单独贴图）
    const topPlate = new THREE.Mesh(new THREE.PlaneGeometry(DESK_W - 0.10, DESK_D - 0.10), M.wood);
    topPlate.rotation.x = -Math.PI / 2;
    topPlate.position.set(0, 0.5622, 0);
    gDesk.add(topPlate);
    [[-0.90, -0.42], [0.90, -0.42], [-0.90, 0.42], [0.90, 0.42]].forEach(([lx, lz]) => {
      this.addM(gDesk, roundedBoxGeo(0.13, 0.40, 0.13, 0.05), M.woodDark, [lx, 0.22, lz]);
      // 桌脚小软垫
      this.addM(gDesk, new THREE.SphereGeometry(0.075, 16, 12), M.woodDark, [lx, 0.026, lz], [0, 0, 0], [1.15, 0.42, 1.15]);
    });
    // 抽屉 + 拉手
    this.addM(gDesk, roundedBoxGeo(0.62, 0.17, 0.06, 0.03), M.woodDark, [-0.42, 0.39, 0.60]);
    this.addM(gDesk, new THREE.CylinderGeometry(0.024, 0.024, 0.10, 12), M.creamDeep, [-0.42, 0.39, 0.645], [0, 0, Math.PI / 2]);
    this.regShadow(0.02, 0.02, 2.60, 1.62, 0, 0.85, 0.10);

    // 3) 桌面档案小纸牌（微立面，带纸脚阴影）
    const gLabel = this.regGroup('label', [-0.80, 0.56, -0.44], 0.22, 0.46, 'pop', { baseRot: [-0.10, -0.54, 0] });
    this.labelMesh = this.addM(gLabel, new THREE.PlaneGeometry(0.52, 0.22), M.paper(this.texLabel), [0, 0.11, 0]);
    this.regShadow(-0.80, -0.38, 0.68, 0.32, 0, 0.72, 0.22, 0.578);

    // 4) Q 版黏土电脑（机身 + 内嵌屏框 + 眼睛 + 电源灯 + 脚座 + 数据线）
    const gMonitor = this.regGroup('monitor', [0, 0, 0], 0.26, 0.52, 'pop');
    const bodyY = 0.56 + 0.35;
    this.addM(gMonitor, roundedBoxGeo(1.06, 0.70, 0.34, 0.09), M.shell, [0, bodyY, -0.02]);
    // 内嵌屏框（让屏幕像"嵌进去"而不是贴上去）
    this.addM(gMonitor, roundedBoxGeo(0.96, 0.60, 0.05, 0.05), M.creamDeep, [0, bodyY + 0.005, 0.150]);
    // 底部装饰条
    this.addM(gMonitor, roundedBoxGeo(0.98, 0.055, 0.30, 0.022), M.creamDeep, [0, bodyY - 0.318, -0.02]);
    // 脚座 + 颈部
    this.addM(gMonitor, roundedBoxGeo(0.50, 0.05, 0.30, 0.02), M.creamDeep, [0, 0.585, 0.05]);
    this.addM(gMonitor, roundedBoxGeo(0.17, 0.10, 0.17, 0.035), M.creamDeep, [0, 0.632, 0.03]);
    // 两只圆点眼（会跟着主角看）
    this.eyeL = this.addM(gMonitor, new THREE.SphereGeometry(0.023, 14, 12), M.ink, [-0.15, bodyY + 0.245, 0.178]);
    this.eyeR = this.addM(gMonitor, new THREE.SphereGeometry(0.023, 14, 12), M.ink, [0.15, bodyY + 0.245, 0.178]);
    this.eyeLBaseX = -0.15;
    this.eyeRBaseX = 0.15;
    // 电源灯
    this.led = this.addM(gMonitor, new THREE.SphereGeometry(0.014, 10, 8), M.led, [0, bodyY - 0.318, 0.152]);
    // 屏幕转轴组（flip：从平摊 → 立起）
    const gScreen = this.regGroup('screen', [0, 0.56, 0.176], 0.56, 0.36, 'flip');
    this.screenGroup = gScreen;
    this.screenMat = new THREE.MeshBasicMaterial({ map: makeScreenTexture(null), toneMapped: false, side: THREE.DoubleSide });
    this.addM(gScreen, new THREE.PlaneGeometry(0.86, 0.50), this.screenMat, [0, 0.30, 0.001]);
    this.screenLight = new THREE.PointLight(0xCFE6C6, 0.0, 2.4, 2.0);
    this.screenLight.position.set(0, 0.32, 0.30);
    gScreen.add(this.screenLight);
    this.regShadow(0.02, 0.06, 1.30, 0.54, 0, 0.85, 0.26, 0.578);

    // 数据线：从机身背后绕过桌面右侧垂下（CatmullRom 管道）
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.20, bodyY - 0.30, -0.20),
      new THREE.Vector3(0.34, 0.575, -0.42),
      new THREE.Vector3(0.62, 0.572, -0.46),
      new THREE.Vector3(0.92, 0.560, -0.40),
      new THREE.Vector3(1.02, 0.500, -0.30),
      new THREE.Vector3(1.05, 0.360, -0.26),
    ]);
    const cableMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.014, 6, false), M.cable);
    gMonitor.add(cableMesh);

    // 5) 键盘（单盒六面材质）+ 键帽倾斜感 + 鼠标 + 鼠标垫
    const gKeys = this.regGroup('keys', [0, 0, 0], 0.62, 0.42, 'pop');
    const keyTop = new THREE.MeshStandardMaterial({ map: this.texKeyboard, roughness: 0.86, metalness: 0.0 });
    const kbMats = [M.creamDeep, M.creamDeep, keyTop, M.creamDeep, M.creamDeep, M.creamDeep];
    const kbMesh = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.085, 0.30), kbMats);
    kbMesh.position.set(0, 0.6045, 0.40);
    kbMesh.rotation.x = 0.035;
    gKeys.add(kbMesh);
    this.addM(gKeys, roundedBoxGeo(0.10, 0.012, 0.24, 0.02), M.creamDeep, [-0.44, 0.565, 0.40]);  // 掌托
    const mouse = this.addM(gKeys, new THREE.SphereGeometry(0.070, 18, 14), M.cream, [0.58, 0.602, 0.38], [0, 0, 0], [1, 0.62, 1.32]);
    mouse.renderOrder = 2;
    this.addM(gKeys, roundedBoxGeo(0.34, 0.006, 0.26, 0.05), M.sage, [0.58, 0.5655, 0.38]);       // 鼠标垫

    // 6) 迷你行李箱（可拖拽；四角护角 + 拉链 + 轮毂 + 提手）
    const gCase = this.regGroup('suitcase', [this.suitcaseHome.x, 0, this.suitcaseHome.z], 0.78, 0.50, 'clatter');
    this.suitcaseGroup = gCase;
    const cw = 0.66, ch = 0.44, cd = 0.26;
    this.addM(gCase, roundedBoxGeo(cw, ch, cd, 0.068), M.mint, [0, 0.30, 0]);
    // 四角护角
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      this.addM(gCase, roundedBoxGeo(0.09, 0.09, 0.05, 0.026), M.mintDeep,
        [sx * (cw / 2 - 0.045), 0.30 + sz * (ch / 2 - 0.045), 0.13]);
      this.addM(gCase, roundedBoxGeo(0.09, 0.09, 0.05, 0.026), M.mintDeep,
        [sx * (cw / 2 - 0.045), 0.30 + sz * (ch / 2 - 0.045), -0.13]);
    });
    // 束带
    [-0.15, 0.15].forEach((bz) => {
      this.addM(gCase, roundedBoxGeo(0.05, ch + 0.008, 0.012, 0.016), M.mintDeep, [-0.17, 0.30, bz]);
      this.addM(gCase, roundedBoxGeo(0.05, ch + 0.008, 0.012, 0.016), M.mintDeep, [0.17, 0.30, bz]);
    });
    // 拉链（横向一道浅槽 + 拉头）
    this.addM(gCase, roundedBoxGeo(0.64, 0.014, 0.014, 0.006), M.mintDeep, [0, 0.345, 0.132]);
    this.addM(gCase, new THREE.SphereGeometry(0.018, 10, 8), M.ink, [0.24, 0.345, 0.144]);
    // 提手（胶囊握把）
    this.addM(gCase, roundedBoxGeo(0.17, 0.042, 0.042, 0.021), M.coral, [0, 0.552, 0]);
    this.addM(gCase, roundedBoxGeo(0.03, 0.075, 0.045, 0.014), M.coral, [-0.098, 0.515, 0]);
    this.addM(gCase, roundedBoxGeo(0.03, 0.075, 0.045, 0.014), M.coral, [0.098, 0.515, 0]);
    // 四轮（轮毂 + 轮皮）
    [[-0.26, -0.10], [0.26, -0.10], [-0.26, 0.10], [0.26, 0.10]].forEach(([wx, wz]) => {
      this.addM(gCase, new THREE.CylinderGeometry(0.055, 0.055, 0.05, 16), M.ink, [wx, 0.058, wz], [0, 0, Math.PI / 2]);
      this.addM(gCase, new THREE.CylinderGeometry(0.024, 0.024, 0.056, 12), M.mintDeep, [wx, 0.058, wz], [0, 0, Math.PI / 2]);
    });
    // 行李牌 + 箱面招募贴
    this.addM(gCase, new THREE.PlaneGeometry(0.20, 0.135), M.paper(makeTagTexture()), [-0.26, 0.24, 0.135], [0, -0.3, 0.1]);
    this.addM(gCase, new THREE.PlaneGeometry(0.22, 0.29), M.paper(makeSlipTexture(['招募', '2009'], 5)), [0.06, 0.31, 0.133], [0, 0, 0.04]);
    this.suitcaseShadow = this.regShadow(this.suitcaseHome.x, this.suitcaseHome.z, 0.90, 0.66, 0, 1.0, 0.78);

    // 7) 散落漂浮的招募帖纸片（带轻微卷边）
    this.slips = [];
    const slipDefs = [
      { p: [0.94, 1.04, -0.50], r: [-0.10, -0.30, 0.10], w: 0.30 },
      { p: [-0.96, 1.20, -0.28], r: [0.06, -0.86, -0.14], w: 0.28 },
      { p: [1.24, 0.78, 0.32], r: [-0.18, -0.44, 0.22], w: 0.26 },
      { p: [-0.66, 1.42, 0.50], r: [0.12, -0.72, -0.06], w: 0.27 },
      { p: [0.20, 1.58, -0.70], r: [-0.22, -0.60, 0.16], w: 0.25 },
      { p: [-1.46, 0.84, 0.28], r: [0.04, -0.94, -0.18], w: 0.26 },
    ];
    slipDefs.forEach((d, i) => {
      const g = this.regGroup(`slip_${i}`, d.p, 0.92 + i * 0.055, 0.36, 'unfold', { baseRot: d.r });
      const geo = new THREE.PlaneGeometry(d.w, d.w * 1.33, 6, 8);
      // 轻微卷边：按 uv 位置给 z 一点弯曲
      const pos = geo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const x = pos.getX(v), y = pos.getY(v);
        const k = (y / (d.w * 1.33) + 0.5);
        pos.setZ(v, Math.sin(k * Math.PI) * 0.012 + x * x * 0.10);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, M.paper(makeSlipTexture(SLIP_TEXTS[i], i)));
      g.add(mesh);
      this.slips.push({ group: g, mesh, baseP: new THREE.Vector3(...d.p), phase: i * 1.21, spin: 0.16 + i * 0.03 });
      this.regShadow(d.p[0], d.p[2], d.w * 1.7, d.w * 1.35, 0, 0.62, 0.92 + i * 0.055);
    });

    const markAction = (group, kind) => {
      group.traverse((ch) => {
        if (ch.isMesh) { ch.userData.recruitAction = kind; this.clickables.push(ch); }
      });
    };
    this.groups.forEach((it) => {
      if (['monitor', 'screen', 'keys'].includes(it.id)) markAction(it.group, 'computer');
      if (it.id === 'suitcase') markAction(it.group, 'suitcase');
    });
  }

  buildBubbles() {
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeAvatarTexture(i, null), transparent: true, depthTest: false, toneMapped: false, opacity: 0,
      }));
      sp.scale.set(0.001, 0.001, 1);
      sp.position.set(0, 1.2, 0.2);
      sp.renderOrder = 60;
      sp.visible = false;
      this.design.add(sp);
      this.bubbles.push({ sprite: sp, t: -1, delay: 0, active: false, fx: 0, fy: 0, seed: i });
    }
  }

  buildSparks() {
    const geo = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < 44; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        map: this.texSpark, transparent: true, depthWrite: false, opacity: 0,
        toneMapped: false, blending: THREE.NormalBlending,
      }));
      m.visible = false;
      m.renderOrder = 55;
      this.design.add(m);
      this.sparks.push({ mesh: m, life: 0, maxLife: 1, vel: new THREE.Vector3(), spin: 0, size: 0.1 });
    }
  }

  buildBadge() {
    this.badgeGroup = new THREE.Group();
    this.badgeGroup.position.set(0.02, 0.9, 0.85);
    this.badgeGroup.visible = false;
    this.design.add(this.badgeGroup);
    const badgeTex = this.texBadge;
    this.badgeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.78, 0.78),
      new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true, toneMapped: false, side: THREE.DoubleSide })
    );
    this.badgeMesh.rotation.y = -0.56;
    this.badgeGroup.add(this.badgeMesh);
    this.badgeT = -1;
    this.badgePhase = 'idle';
  }

  buildColliders() {
    const S = this.worldScale;
    const boxDesk = {
      minX: this.cx - 1.12 * S, maxX: this.cx + 1.12 * S,
      minZ: this.cz - 0.65 * S, maxZ: this.cz + 0.65 * S,
      enabled: false,
    };
    const sp = this.toWorld(this.suitcaseHome.x, 0, this.suitcaseHome.z);
    const cirSuit = { x: sp.x, z: sp.z, r: 0.46 * S, enabled: false };
    if (this.world) {
      if (this.world.boxes) this.world.boxes.push(boxDesk);
      if (this.world.circles) this.world.circles.push(cirSuit);
    }
    this.colliders = [boxDesk, cirSuit];
    this.boxDesk = boxDesk;
    this.cirSuit = cirSuit;
  }

  refreshColliders() {
    if (!this.boxDesk) return;
    const S = this.worldScale;
    this.boxDesk.minX = this.cx - 1.12 * S;
    this.boxDesk.maxX = this.cx + 1.12 * S;
    this.boxDesk.minZ = this.cz - 0.65 * S;
    this.boxDesk.maxZ = this.cz + 0.65 * S;
  }

  enableColliders(flag = true) { this.colliders.forEach((c) => { c.enabled = flag; }); }

  // ---- 契约方法 ---------------------------------------------------------
  triggerBuild() {
    if (this.state === 'building' || this.state === 'ready') return;
    this.state = 'building';
    this.buildTime = 0;
    this.entryT = 0;
    this.groups.forEach((g) => { g.sfxPlayed = false; });
    this.enableColliders(false);
    this.safeSfx('rise');
  }

  triggerCollapse() {
    if (this.state !== 'ready' && this.state !== 'building') return;
    this.state = 'collapsing';
    this.enableColliders(false);
    this.safeSfx('whoosh');
  }

  replayBuild(speed = 1.0) {
    this.buildSpeed = speed;
    this.state = 'building';
    this.buildTime = 0;
    this.entryT = 0;
    this.groups.forEach((g) => { g.sfxPlayed = false; });
    this.clearBubbles();
    this.clearSparks();
    this.badgeGroup.visible = false;
    this.badgePhase = 'idle';
    this.badgeT = -1;
    this.resetExperience({ keepCollected: true });
    this.applyTimeline(0, false);
  }

  forceBuilt() {
    this.state = 'ready';
    this.buildTime = this.buildDuration;
    this.entryT = 5;
    this.arrow.visible = false;
    this.enableColliders(true);
    this.applyTimeline(this.buildDuration, false);
    this.screenMat.color.setScalar(1);
    this.screenLight.intensity = 0.34;
    this.warmLight.intensity = 0.26;
  }

  safeSfx(name, ...args) {
    const a = this.audio || sfx;
    const fn = a && a[name];
    if (typeof fn === 'function') fn.call(a, ...args);
  }

  // ---- 时间轴 -----------------------------------------------------------
  applyTimeline(t, triggerSfx = false) {
    const swellP = Math.min(1, t / this.buildDuration);
    const swell = Math.sin(swellP * Math.PI) * 0.085;

    this.shadows.forEach((s) => {
      const p = clamp01((t - s.delay) / 0.42);
      s.mesh.material.opacity = p * s.maxOpacity;
      s.mesh.visible = p > 0.001;
    });

    // 底垫：未触发时是主角，长出来后自动淡下去
    if (this.pad) {
      const fade = 1 - clamp01((t - 0.05) / 0.80);
      this.pad.material.opacity = fade;
    }

    const bright = clamp01((t - 0.18) / 1.05);
    this.warmLight.intensity = (this.charNear ? 0.34 : 0.26) * easeOutCubic(bright);

    this.groups.forEach((it, idx) => {
      const g = it.group;
      const p = (t - it.delay) / Math.max(0.1, it.duration);
      if (p <= 0) { g.visible = false; return; }
      g.visible = true;
      const cl = clamp01(p);

      if (triggerSfx && !it.sfxPlayed) {
        const hitAt = (it.effect === 'clatter') ? 0.34 : 0.05;
        if (cl >= hitAt) {
          it.sfxPlayed = true;
          if (it.effect === 'clatter') this.safeSfx('clack', idx % 5);
          else if (it.effect === 'pop') this.safeSfx('pop', idx % 5);
          else if (it.effect === 'flip') this.safeSfx('chime', 1);
          else if (it.effect === 'unfold') this.safeSfx('pencil');
          else this.safeSfx('rise');
        }
      }

      g.position.copy(it.basePos);
      g.rotation.set(it.baseRot[0], it.baseRot[1], it.baseRot[2]);
      g.scale.set(1, 1, 1);

      if (cl < 1) {
        if (it.effect === 'rise') {
          const e = easeOutBack(cl);
          g.position.y = it.basePos.y - (1 - e) * 1.05;
          g.scale.set(1, Math.max(0.04, Math.min(1.06, e)), 1);
        } else if (it.effect === 'pop') {
          const s = Math.max(0.001, easeOutElastic(cl));
          const wob = Math.sin(cl * Math.PI * 3) * (1 - cl) * 0.14;
          g.scale.set(s * (1 + wob), s * (1 - wob * 0.8), s * (1 + wob));
        } else if (it.effect === 'clatter') {
          const b = easeOutBounce(cl);
          g.position.y = it.basePos.y + (1 - b) * 2.4;
          const imp = cl > 0.34 && cl < 0.56 ? Math.sin(((cl - 0.34) / 0.22) * Math.PI) : 0;
          g.scale.set(1 + imp * 0.12, 1 - imp * 0.16, 1 + imp * 0.12);
          g.rotation.z = (cl > 0.34 ? Math.sin((cl - 0.34) * 22) * (1 - cl) * 0.10 : (1 - cl) * 0.08);
        } else if (it.effect === 'flip') {
          const e = easeOutBack(cl);
          g.rotation.x = it.baseRot[0] + (1 - e) * Math.PI * 0.5;
          g.scale.set(0.35 + 0.65 * Math.min(1, cl * 1.5), 1, 1);
        } else if (it.effect === 'unfold') {
          const e = easeOutBack(cl);
          g.rotation.x = it.baseRot[0] - (1 - e) * Math.PI * 0.9;
          g.rotation.y = it.baseRot[1] + (1 - e) * Math.PI * 1.05;
          const s = Math.max(0.001, 0.34 + 0.66 * e);
          g.scale.setScalar(s);
          g.position.y = it.basePos.y - (1 - e) * 0.6;
        }
      }
      g.position.y += swell;
    });

    const scr = clamp01((t - 0.72) / 0.45);
    if (this.screenMat) this.screenMat.color.setScalar(0.42 + 0.58 * scr);
    if (this.screenLight) this.screenLight.intensity = 0.34 * scr;
  }

  // ---- 交互 ① 电脑 → 头像气泡 -------------------------------------------
  activateComputer() {
    if (this.state !== 'ready' && this.state !== 'building') return 'locked';
    this.computerDone = true;
    this.bubbleQueue = this.bubbles.length;
    this.bubbleTimer = 0;
    this.bubbles.forEach((b) => { b.active = false; b.t = -1; b.sprite.visible = false; b.sprite.material.opacity = 0; });
    this.safeSfx('pop', 2);
    this.checkUnlock();
    return 'computer';
  }

  clearBubbles() {
    this.bubbleQueue = 0;
    this.bubbles.forEach((b) => { b.active = false; b.t = -1; b.sprite.visible = false; });
  }

  // ---- 交互 ② 拖拽行李箱 ------------------------------------------------
  beginDrag(worldPoint) {
    if (this.state !== 'ready' && this.state !== 'building') return false;
    this.dragging = true;
    this.returning = null;
    this.dragMaxDist = 0;
    const lp = this.worldToLocalHouse(worldPoint);
    const g = this.suitcaseGroup;
    this.dragOffset.set(g.position.x - lp.x, 0, g.position.z - lp.z);
    return true;
  }

  moveDrag(worldPoint) {
    if (!this.dragging) return;
    const lp = this.worldToLocalHouse(worldPoint);
    const lx0 = lp.x + this.dragOffset.x;
    const lz0 = lp.z + this.dragOffset.z;
    const home = this.suitcaseHome;
    const rx = lx0 - home.x, rz = lz0 - home.z;
    const dist = Math.hypot(rx, rz);
    const MAXR = 1.35;
    const k = dist > MAXR ? MAXR / dist : 1;
    const nx = home.x + rx * k, nz = home.z + rz * k;
    const g = this.suitcaseGroup;
    this.suitcaseVel = (nx - g.position.x) / Math.max(0.008, 0.016);
    g.position.x = nx;
    g.position.z = nz;
    this.suitcaseTilt = Math.max(-0.22, Math.min(0.22, -this.suitcaseVel * 0.05));
    g.rotation.z = this.suitcaseTilt;
    g.rotation.x = -Math.abs(this.suitcaseTilt) * 0.5;
    g.position.y = 0.045 + Math.abs(this.suitcaseTilt) * 0.10;
    this.dragMaxDist = Math.max(this.dragMaxDist, Math.hypot(nx - home.x, nz - home.z));
    if (Math.random() < 0.9) {
      this.spawnSpark(nx, 0.20, nz, { spread: 0.26, up: 0.55, life: 0.85, size: 0.13 });
      this.spawnSpark(nx, 0.26, nz, { spread: 0.30, up: 0.70, life: 0.75, size: 0.10 });
    }
    if (this.cirSuit) {
      const wp = this.toWorld(nx, 0, nz);
      this.cirSuit.x = wp.x; this.cirSuit.z = wp.z;
    }
    if (this.suitcaseShadow) {
      this.suitcaseShadow.position.x = nx;
      this.suitcaseShadow.position.z = nz;
      this.suitcaseShadow.material.opacity = 1.0 * (1 - Math.min(0.45, Math.hypot(nx - home.x, nz - home.z) * 0.3));
    }
  }

  endDrag() {
    if (!this.dragging) return;
    this.dragging = false;
    const g = this.suitcaseGroup;
    this.returning = { from: new THREE.Vector3(g.position.x, g.position.y, g.position.z), t: 0, dur: 0.95 };
    for (let i = 0; i < 22; i++) {
      this.spawnSpark(g.position.x, 0.22, g.position.z, { spread: 0.60, up: 1.05, life: 1.05, size: 0.15 });
    }
    this.safeSfx('sparkle');
    this.safeSfx('boing', 1);
    if (this.dragMaxDist > 0.42) this.suitcaseDone = true;
    this.checkUnlock();
  }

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
    s.spin = (Math.random() - 0.5) * 6;
  }

  clearSparks() { this.sparks.forEach((s) => { s.mesh.visible = false; s.life = 0; }); }

  updateSparks(dt) {
    this.sparks.forEach((s) => {
      if (!s.mesh.visible) return;
      s.life -= dt;
      if (s.life <= 0) { s.mesh.visible = false; return; }
      const k = s.life / s.maxLife;
      s.vel.y -= dt * 1.15;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.material.opacity = Math.pow(k, 0.8);
      s.mesh.scale.setScalar(s.size * (0.55 + 0.75 * k));
      s.mesh.rotation.z += s.spin * dt;
    });
  }

  updateBubbles(dt) {
    if (this.bubbleQueue > 0) {
      this.bubbleTimer -= dt;
      if (this.bubbleTimer <= 0) {
        const idx = this.bubbles.findIndex((b) => !b.active);
        if (idx >= 0) {
          const b = this.bubbles[idx];
          const k = idx - 2.5;
          b.active = true;
          b.t = 0;
          b.fx = k * 0.20;
          b.fy = 0.06 + (1 - Math.abs(k) / 2.5) * 0.26;
          b.sprite.visible = true;
          b.sprite.position.set(this.screenLocal.x + b.fx, this.screenLocal.y + b.fy, this.screenLocal.z + 0.06);
          b.sprite.scale.set(0.001, 0.001, 1);
          b.sprite.material.opacity = 0;
          this.safeSfx('tick');
        }
        this.bubbleQueue -= 1;
        this.bubbleTimer = 0.20;
      }
    }
    this.bubbles.forEach((b) => {
      if (!b.active) return;
      b.t += dt;
      const T = b.t;
      if (T < 0.34) {
        const e = easeOutBack(T / 0.34);
        const sc = 0.001 + 0.42 * e;
        b.sprite.scale.set(sc, sc, 1);
        b.sprite.material.opacity = Math.min(1, T / 0.16);
      } else {
        const drift = (T - 0.34);
        b.sprite.scale.set(0.42, 0.42, 1);
        b.sprite.position.y = this.screenLocal.y + b.fy + drift * 0.10;
        b.sprite.position.x = this.screenLocal.x + b.fx + Math.sin(drift * 1.6 + b.seed) * 0.035;
        if (T > 2.4) {
          const f = clamp01((T - 2.4) / 0.6);
          b.sprite.material.opacity = 1 - f;
          if (f >= 1) { b.active = false; b.sprite.visible = false; }
        }
      }
    });
  }

  // ---- 藏品解锁 ---------------------------------------------------------
  checkUnlock() {
    if (this.unlocked) return;
    if (!this.computerDone || !this.suitcaseDone) return;
    this.unlocked = true;
    this.collected = true;
    this.badgeT = 0;
    this.badgePhase = 'pop';
    this.badgeGroup.visible = true;
    this.safeSfx('treasure');
    setTimeout(() => this.safeSfx('fanfare'), 260);

    const worldPos = this.toWorld(this.suitcaseHome.x, 1.0, this.suitcaseHome.z);
    if (typeof this.options.onCollected === 'function') this.options.onCollected(RECRUIT_COLLECTIBLE, worldPos);
    Promise.resolve()
      .then(() => this.store && this.store.collectItem && this.store.collectItem(RECRUIT_COLLECTIBLE))
      .then(() => this.store && this.store.markStageVisited && this.store.markStageVisited(this.stageId))
      .catch(() => {});
  }

  setCollected(flag) {
    this.collected = !!flag;
    this.unlocked = !!flag;
    if (flag) {
      this.badgeGroup.visible = true;
      this.badgePhase = 'stuck';
      this.badgeT = 3;
      this.badgeGroup.position.set(1.28, 0.02, 1.05);
      this.badgeGroup.rotation.set(-Math.PI / 2, 0, 0.18);
      this.badgeMesh.rotation.set(0, 0, 0);
      this.badgeMesh.scale.setScalar(0.62);
      this.badgeMesh.material.opacity = 1;
    } else {
      this.badgeGroup.visible = false;
      this.badgePhase = 'idle';
      this.badgeT = -1;
    }
  }

  resetExperience({ keepCollected = true } = {}) {
    this.computerDone = false;
    this.suitcaseDone = false;
    this.unlocked = false;
    this.clearBubbles();
    this.clearSparks();
    if (!keepCollected) this.setCollected(false);
    else if (this.badgePhase !== 'stuck') { this.badgeGroup.visible = false; this.badgePhase = 'idle'; this.badgeT = -1; }
    this.dragging = false;
    this.returning = null;
    if (this.suitcaseGroup) {
      this.suitcaseGroup.position.set(this.suitcaseHome.x, 0, this.suitcaseHome.z);
      this.suitcaseGroup.rotation.set(0, 0, 0);
    }
    if (this.suitcaseShadow) {
      this.suitcaseShadow.position.x = this.suitcaseHome.x;
      this.suitcaseShadow.position.z = this.suitcaseHome.z;
      this.suitcaseShadow.material.opacity = 1.0;
    }
  }

  getProgress() {
    return { computerDone: this.computerDone, suitcaseDone: this.suitcaseDone, unlocked: this.unlocked, collected: this.collected };
  }

  // ---- 命中测试 ---------------------------------------------------------
  hitTest(ndc, camera) {
    if (!this._raycaster) this._raycaster = new THREE.Raycaster();
    const ray = this._raycaster;
    ray.setFromCamera({ x: ndc.x, y: ndc.y }, camera);
    if (this.suitcaseGroup) {
      const hit = ray.intersectObject(this.suitcaseGroup, true);
      if (hit.length) return 'suitcase';
    }
    const targets = [];
    this.groups.forEach((g) => {
      if (['monitor', 'screen', 'keys'].includes(g.id)) targets.push(g.group);
    });
    if (targets.length) {
      const hit2 = ray.intersectObjects(targets, true);
      if (hit2.length) return 'computer';
    }
    return null;
  }

  groundPointFromNDC(ndc, camera) {
    if (!this._raycaster) this._raycaster = new THREE.Raycaster();
    this._raycaster.setFromCamera({ x: ndc.x, y: ndc.y }, camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const out = new THREE.Vector3();
    const ok = this._raycaster.ray.intersectPlane(plane, out);
    return ok ? out : null;
  }

  getClickAction(hitMesh) {
    if (this.state !== 'ready') return null;
    if (!hitMesh) return null;
    return hitMesh.userData?.recruitAction || null;
  }

  handleClick(hitMesh) {
    if (this.state !== 'ready' || !hitMesh) return false;
    const act = hitMesh.userData?.recruitAction;
    if (act === 'computer') { this.activateComputer(); return true; }
    return false;
  }

  pointerDown(ndc, camera) {
    const what = this.hitTest(ndc, camera);
    if (!what) return false;
    const gp = this.groundPointFromNDC(ndc, camera);
    if (!gp) return false;
    if (what === 'suitcase' && this.state === 'ready') { this.beginDrag(gp); return true; }
    if (what === 'computer') { this.activateComputer(); return true; }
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

  // ---- 每帧 -------------------------------------------------------------
  update(dt, lyu = null) {
    this.time += dt;

    // 主角联动：距离 / 视线
    const ch = (lyu && lyu.position) ? lyu : null;
    if (ch) {
      this.charDist = Math.hypot(ch.position.x - this.cx, ch.position.z - this.cz);
      const near = this.charDist < 3.0;
      if (near !== this.charNear) {
        this.charNear = near;
        if (near && this.state === 'ready') this.applyScreenMode('welcome');
        else if (!near && this.state === 'ready') this.applyScreenMode('recruit');
      }
      // 眼睛看向主角（局部坐标 → 偏移量）
      const lp = this.worldToLocalHouse(ch.position);
      const tx = Math.max(-1, Math.min(1, lp.x / 3.2));
      const ty = Math.max(-1, Math.min(1, (1.2 - ch.position.y) / 2.0));
      this.lookX = lerp(this.lookX, tx, Math.min(1, dt * 4));
      this.lookY = lerp(this.lookY, ty, Math.min(1, dt * 4));
    }
    if (this.eyeL && this.eyeR) {
      const ox = this.lookX * 0.035;
      const oy = this.lookY * 0.018;
      this.eyeL.position.x = this.eyeLBaseX + ox;
      this.eyeR.position.x = this.eyeRBaseX + ox;
      this.eyeL.position.y = 0.9255 + oy;
      this.eyeR.position.y = 0.9255 + oy;
    }

    // dormant
    if (this.state === 'dormant') {
      this.arrow.visible = true;
      this.arrow.position.y = 1.02 + Math.sin(this.time * 3.0 + 1.2) * 0.10;
      this.arrow.material.opacity = 0.86 + 0.14 * Math.sin(this.time * 2.2);
      return null;
    }

    if (this.arrow.visible) {
      const s = Math.max(0, this.arrow.scale.x - dt * 2.2);
      this.arrow.scale.set(s, s * 1.09, 1);
      this.arrow.material.opacity = Math.max(0, s / 0.42);
      if (s <= 0.01) this.arrow.visible = false;
    }

    if (this.state === 'building') {
      this.buildTime += dt * (this.buildSpeed || 1.0);
      this.applyTimeline(this.buildTime, true);
      this.entryT += dt;
      if (this.buildTime >= this.buildDuration) {
        this.state = 'ready';
        this.applyTimeline(this.buildDuration, false);
        this.enableColliders(true);
        this.safeSfx('chime', 2);
        if (this.charNear) this.applyScreenMode('welcome');
      }
    } else if (this.state === 'collapsing') {
      this.buildTime -= dt * (this.buildSpeed || 1.0) * 1.7;
      if (this.buildTime <= 0) {
        this.buildTime = 0;
        this.state = 'dormant';
        this.applyTimeline(0, false);
        this.arrow.visible = true;
        this.arrow.scale.set(0.42, 0.46, 1);
        this.enableColliders(false);
        return null;
      }
      this.applyTimeline(this.buildTime, false);
    } else if (this.state === 'ready') {
      this.applyTimeline(this.buildDuration, false);
      this.slips.forEach((s) => {
        const g = s.group;
        g.position.y = s.baseP.y + Math.sin(this.time * 0.72 + s.phase) * 0.085;
        g.rotation.y += dt * s.spin * 0.35;
        g.rotation.z = Math.sin(this.time * 0.55 + s.phase * 1.7) * 0.05;
      });
      // 眨眼：靠得更近时眨得更勤
      const period = this.charNear ? 2.6 : 4.4;
      const blinkT = this.time % period;
      const blink = blinkT < 0.11 ? Math.max(0.08, Math.abs(Math.sin((blinkT / 0.11) * Math.PI))) : 1;
      if (this.eyeL) { this.eyeL.scale.y = blink; this.eyeR.scale.y = blink; }
      if (this.screenLight) this.screenLight.intensity = 0.32 + Math.sin(this.time * 1.4) * 0.035;
      if (this.led) this.led.material.emissiveIntensity = 0.7 + 0.3 * (0.5 + 0.5 * Math.sin(this.time * 2.2));
      // 屏幕切换的小弹跳
      if (this.screenPop > 0) {
        this.screenPop = Math.max(0, this.screenPop - dt * 2.6);
        const sc = 1 + this.screenPop * 0.22;
        this.screenGroup.scale.set(sc, sc, 1);
      } else if (this.screenGroup) {
        this.screenGroup.scale.set(1, 1, 1);
      }
    }

    // 行李箱弹性归位
    if (this.returning) {
      const r = this.returning;
      r.t += dt;
      const p = clamp01(r.t / r.dur);
      const e = easeOutElastic(p);
      const g = this.suitcaseGroup;
      g.position.x = lerp(r.from.x, this.suitcaseHome.x, e);
      g.position.z = lerp(r.from.z, this.suitcaseHome.z, e);
      g.position.y = Math.max(0, Math.sin(p * Math.PI * 2.6) * (1 - p) * 0.20);
      g.rotation.z = (1 - p) * this.suitcaseTilt * 0.5;
      g.rotation.x = 0;
      if (this.suitcaseShadow) {
        this.suitcaseShadow.position.x = g.position.x;
        this.suitcaseShadow.position.z = g.position.z;
      }
      if (p >= 1) {
        g.position.set(this.suitcaseHome.x, 0, this.suitcaseHome.z);
        g.rotation.set(0, 0, 0);
        this.suitcaseTilt = 0;
        this.returning = null;
        if (this.suitcaseShadow) {
          this.suitcaseShadow.position.x = this.suitcaseHome.x;
          this.suitcaseShadow.position.z = this.suitcaseHome.z;
          this.suitcaseShadow.material.opacity = 1.0;
        }
      }
    }

    this.updateBubbles(dt);
    this.updateSparks(dt);
    this.updateBadge(dt);

    // 专属运镜：主角走到附近时平稳推近
    if (!ch || this.charDist > (this.options.focusRadius || 5.2) || this.state === 'dormant' || this.state === 'collapsing') return null;
    const p = clamp01(this.entryT / 1.15);
    const e = easeOutCubic(p);
    return {
      target: this.focusTarget.clone(),
      pitchDeg: lerp(49, 45, e),
      yawDeg: lerp(-33, -30, e),
      zoom: lerp(1.40, 1.60, e),
      damp: 3.4,
    };
  }

  updateBadge(dt) {
    if (this.badgePhase === 'idle' || this.badgePhase === 'stuck') return;
    this.badgeT += dt;
    const T = this.badgeT;
    const g = this.badgeGroup;
    if (this.badgePhase === 'pop') {
      const e = easeOutBack(clamp01(T / 0.55));
      g.visible = true;
      g.position.set(0.02, lerp(0.72, 1.22, e), 0.85);
      g.rotation.set(0, -0.56 + T * 1.6, 0);
      this.badgeMesh.scale.setScalar(Math.max(0.001, e));
      this.badgeMesh.material.opacity = Math.min(1, T / 0.2);
      if (T > 0.55) this.badgePhase = 'hold';
    } else if (this.badgePhase === 'hold') {
      g.position.y = 1.22 + Math.sin(this.time * 2.4) * 0.04;
      g.rotation.y = -0.56 + Math.sin(this.time * 1.1) * 0.25;
      if (T > 1.9) {
        this.badgePhase = 'fly';
        this.badgeFlyFrom = g.position.clone();
        if (typeof this.options.onCollectShowcase === 'function') {
          const wp = this.toWorld(0.02, 1.22, 0.85);
          this.options.onCollectShowcase({ worldPos: wp, collectible: RECRUIT_COLLECTIBLE });
        }
      }
    } else if (this.badgePhase === 'fly') {
      const p = clamp01((T - 1.9) / 0.75);
      const e = easeOutCubic(p);
      const to = new THREE.Vector3(1.28, 0.02, 1.05);
      g.position.lerpVectors(this.badgeFlyFrom, to, e);
      g.rotation.y = lerp(-0.56, 0, e);
      g.rotation.x = lerp(0, -Math.PI / 2, e);
      g.rotation.z = lerp(0, 0.18, e);
      this.badgeMesh.scale.setScalar(lerp(1, 0.62, e));
      if (p >= 1) {
        this.badgePhase = 'stuck';
        this.badgeMesh.rotation.set(0, 0, 0);
      }
    }
  }
}

// ============================================================================
// SLOT 说明（给主程/美术的替换点）
// ----------------------------------------------------------------------------
// 1) 真实小球员头像：改 AVATAR_LABELS，并在 makeAvatarTexture 里改用 TextureLoader 载入照片
//    （第 6 张固定是主角本人，由 setPlayerSerial(serial) 自动生成，不用动）
// 2) 招募帖文案：改顶部 SLIP_TEXTS
// 3) 藏品：改 RECRUIT_COLLECTIBLE（id 必须唯一且稳定）
// 4) 节奏：buildDuration 与 buildContent() 里各组 delay/duration
// ============================================================================
