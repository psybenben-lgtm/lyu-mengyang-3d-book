// 蜡笔 / 彩铅质感的 Canvas 绘制工具：手写字、粗糙线条、猫爪印、勾选框、箭头、软阴影
import * as THREE from 'three';

export const FONT = '"ZCOOL KuaiLe", "YouYuan", "Microsoft YaHei UI", sans-serif';
// 对话框专用免费可商用粗圆体（975Maru SC Bold，SIL OFL 1.1），配合水平缩放 90% 还原文艺粗圆质感
export const DIALOGUE_FONT = '"975Maru SC", "ZCOOL KuaiLe", "YouYuan", "Microsoft YaHei UI", sans-serif';

// 可复现随机
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// 纸张齿纹：随机擦掉像素，模拟蜡笔在纸面的颗粒感
export function crayonGrain(ctx, w, h, amount = 0.32, seed = 7) {
  const r = rng(seed);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    // 横向纤维带，让颗粒有方向感
    const band = 0.75 + 0.5 * Math.sin(y * 0.9 + Math.sin(y * 0.13) * 3);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4 + 3;
      if (d[i] === 0) continue;
      const n = r();
      if (n < amount * 0.35 * band) d[i] = 0;
      else if (n < amount * band) d[i] = d[i] * (0.35 + r() * 0.5);
    }
  }
  ctx.putImageData(img, 0, 0);
}

// 粗糙彩铅线：多次抖动叠描
export function roughLine(ctx, pts, { color = '#3b3632', width = 6, passes = 3, jitter = 1.6, seed = 3, alpha = 0.85 } = {}) {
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

// 把一条折线细分，便于抖动后更像手绘
export function subdivide(pts, step = 10) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 0; k < n; k++) out.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// 蜡笔手写字：多次偏移叠印 + 颗粒
export function crayonText(lines, { size = 96, color = '#2f2b28', lineGap = 1.18, padding = 30, align = 'center', grain = 0.3, weight = '400' } = {}) {
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = `${weight} ${size}px ${FONT}`;
  const widths = lines.map(l => meas.measureText(l).width);
  const W = Math.ceil(Math.max(...widths) + padding * 2);
  const H = Math.ceil(lines.length * size * lineGap + padding * 2);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = align;
  const r = rng(11);
  lines.forEach((l, i) => {
    const y = padding + size * lineGap * (i + 0.5);
    const x = align === 'center' ? W / 2 : padding;
    for (let p = 0; p < 4; p++) {
      ctx.globalAlpha = 0.45 + r() * 0.3;
      ctx.fillStyle = color;
      ctx.fillText(l, x + (r() - 0.5) * size * 0.03, y + (r() - 0.5) * size * 0.03);
    }
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = size * 0.02; ctx.strokeStyle = color;
    ctx.strokeText(l, x, y);
  });
  ctx.globalAlpha = 1;
  crayonGrain(ctx, W, H, grain, 5);
  return c;
}

// 手绘勾选框（checked 进度 0~1 控制红勾描画）
export function drawCheckbox(ctx, x, y, s, checked = 0) {
  roughLine(ctx, subdivide([[x, y], [x + s, y + 2], [x + s - 1, y + s], [x + 1, y + s - 1], [x, y - 3]], 8),
    { color: '#2f2b28', width: s * 0.09, passes: 3, jitter: s * 0.025, seed: 21 });
  if (checked > 0) {
    const pts = [[x + s * 0.12, y + s * 0.5], [x + s * 0.42, y + s * 0.85], [x + s * 1.15, y - s * 0.25]];
    // 按进度截断
    const seg = subdivide(pts, 4);
    const n = Math.max(2, Math.floor(seg.length * Math.min(1, checked)));
    roughLine(ctx, seg.slice(0, n), { color: '#E5483A', width: s * 0.16, passes: 4, jitter: s * 0.02, seed: 33, alpha: 0.9 });
  }
}

// 猫爪印纹理
export function pawTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8A7162';
  const blob = (x, y, rx, ry, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); };
  blob(64, 80, 28, 23);
  blob(28, 49, 11.5, 13.5, -0.4); blob(50, 33, 11.5, 14.5, -0.1); blob(78, 33, 11.5, 14.5, 0.1); blob(100, 49, 11.5, 13.5, 0.4);
  crayonGrain(ctx, 128, 128, 0.18, 9);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Q版圆头小球鞋脚印纹理（供红衣小将角色漫游留痕）
export function shoeprintTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8C7465';
  // 前脚掌圆印 + 后脚跟小圆印（留一道手绘防滑横槽）
  ctx.beginPath(); ctx.ellipse(64, 46, 23, 27, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(64, 92, 18, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(38, 69); ctx.lineTo(90, 69); ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
  crayonGrain(ctx, 128, 128, 0.18, 17);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 柔和接触阴影
export function blobShadowTexture(inner = 0.0, color = '60,52,46') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, inner * 64, 64, 64, 64);
  g.addColorStop(0, `rgba(${color},0.55)`);
  g.addColorStop(0.55, `rgba(${color},0.25)`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 蜡笔涂抹阴影（不规则边缘的深灰团）
export function crayonShadowTexture(seed = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const r = rng(seed);
  ctx.strokeStyle = 'rgba(70,64,60,1)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 100;
    const x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.8;
    ctx.globalAlpha = 0.05 + r() * 0.07;
    ctx.lineWidth = 6 + r() * 10;
    ctx.beginPath(); ctx.moveTo(x - 14, y + 8); ctx.lineTo(x + 14, y - 8); ctx.stroke();
  }
  crayonGrain(ctx, 256, 256, 0.3, 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 黑色描边的手绘向下箭头（对齐原站 ⇩）
export function downArrowTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 140;
  const ctx = c.getContext('2d');
  const pts = [[44, 12], [84, 12], [84, 66], [110, 66], [64, 124], [18, 66], [44, 66], [44, 12]];
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.fill();
  roughLine(ctx, subdivide(pts, 9), { color: '#2b2826', width: 7, passes: 3, jitter: 1.1, seed: 8, alpha: 0.95 });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 角色头顶红色小倒三角
export function redMarkerTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#EE4B36';
  ctx.beginPath(); ctx.moveTo(10, 14); ctx.lineTo(54, 14); ctx.lineTo(32, 52); ctx.closePath(); ctx.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 蜡笔涂鸦小箭头（地面引导）
export function crayonArrowTexture(color = '#E9744F') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  roughLine(ctx, subdivide([[20, 70], [90, 58], [170, 62], [226, 64]], 8), { color, width: 12, passes: 4, jitter: 1.6, seed: 4 });
  roughLine(ctx, subdivide([[186, 28], [228, 64], [184, 102]], 8), { color, width: 12, passes: 4, jitter: 1.6, seed: 5 });
  crayonGrain(ctx, 256, 128, 0.35, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 小图形气泡（爱心 / 星星），给球迷用，不写字
export function bubbleTexture(kind = 'heart', color = '#F27A86') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(64, 58, 46, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(52, 98); ctx.lineTo(64, 120); ctx.lineTo(76, 98); ctx.fill();
  roughLine(ctx, subdivide(Array.from({ length: 25 }, (_, i) => [64 + Math.cos(i / 24 * 6.283) * 46, 58 + Math.sin(i / 24 * 6.283) * 46]), 6),
    { color: '#4a4440', width: 4, passes: 2, jitter: 0.8, seed: 2 });
  ctx.fillStyle = color;
  if (kind === 'heart') {
    ctx.beginPath();
    ctx.moveTo(64, 80);
    ctx.bezierCurveTo(30, 58, 40, 30, 64, 46);
    ctx.bezierCurveTo(88, 30, 98, 58, 64, 80);
    ctx.fill();
  } else {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 12 : 28;
      ctx.lineTo(64 + Math.cos(a) * rr, 58 + Math.sin(a) * rr);
    }
    ctx.fill();
  }
  crayonGrain(ctx, 128, 128, 0.22, 6);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// 射门图标：白圆 + 球鞋踢球的简笔
export function shootIconTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFDF6';
  ctx.beginPath(); ctx.arc(80, 80, 66, 0, Math.PI * 2); ctx.fill();
  roughLine(ctx, subdivide(Array.from({ length: 33 }, (_, i) => [80 + Math.cos(i / 32 * 6.283) * 66, 80 + Math.sin(i / 32 * 6.283) * 66]), 6),
    { color: '#2b2826', width: 6, passes: 3, jitter: 1.0, seed: 12 });
  // 足球
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(102, 92, 20, 0, Math.PI * 2); ctx.fill();
  roughLine(ctx, subdivide(Array.from({ length: 21 }, (_, i) => [102 + Math.cos(i / 20 * 6.283) * 20, 92 + Math.sin(i / 20 * 6.283) * 20]), 5), { color: '#2b2826', width: 4, passes: 2, seed: 13 });
  ctx.fillStyle = '#2b2826';
  ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; ctx.lineTo(102 + Math.cos(a) * 7, 92 + Math.sin(a) * 7); } ctx.fill();
  // 球鞋
  ctx.fillStyle = '#7FB3E6';
  ctx.beginPath(); ctx.ellipse(56, 76, 26, 13, -0.5, 0, Math.PI * 2); ctx.fill();
  roughLine(ctx, [[34, 92], [44, 98], [70, 86], [80, 68]], { color: '#2b2826', width: 4, passes: 2, seed: 14 });
  // 动作线
  roughLine(ctx, [[30, 48], [46, 54]], { color: '#E5483A', width: 5, seed: 15 });
  roughLine(ctx, [[26, 64], [38, 66]], { color: '#E5483A', width: 5, seed: 16 });
  crayonGrain(ctx, 160, 160, 0.18, 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function canvasTexture(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
