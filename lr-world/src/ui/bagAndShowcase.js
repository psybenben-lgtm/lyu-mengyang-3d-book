// ============================================================================
// 手账绘本风「宝物中央闪光展示 + 右下角手绘贴纸背包」系统
// 严格对齐水彩铅笔 / 蜡笔手账质感（roughLine + 蜡笔涂抹 + 逐帧手绘闪光抖动）
// ============================================================================

import { roughLine, subdivide, crayonGrain, rng, FONT } from '../textures.js';
import { sfx } from '../audio.js';
import { surfMedalArt } from '../scenes/surfCupStory.js';

// 绘制手绘水彩铅笔/蜡笔风「9号蓝白条纹球衣」贴纸画布
export function makeHandDrawnJerseyCanvas(size = 320) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const s = size / 320;
  ctx.save();
  ctx.scale(s, s);

  // 球衣外轮廓顶点（圆润可爱的 T 恤战袍）
  const outline = [
    [118, 62], [92, 68], [46, 108], [68, 148], [96, 130],
    [94, 248], [226, 248], [224, 130], [252, 148], [274, 108],
    [228, 68], [202, 62],
  ];

  // 1. 白色手绘剪纸贴纸衬底边
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  outline.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 24;
  ctx.stroke();
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();
  ctx.restore();

  // 2. 裁剪在球衣内部画浅蓝白蜡笔竖条纹
  ctx.save();
  ctx.beginPath();
  outline.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = '#F7FAFD';
  ctx.fillRect(40, 55, 240, 205);

  // 蜡笔斜排线涂抹浅天蓝竖条纹
  const r = rng(209);
  const stripes = [52, 104, 150, 196, 242];
  stripes.forEach((sx) => {
    ctx.fillStyle = 'rgba(126, 178, 230, 0.82)';
    ctx.fillRect(sx, 56, 24, 200);
    ctx.strokeStyle = 'rgba(104, 158, 216, 0.55)';
    ctx.lineWidth = 4;
    for (let k = 0; k < 28; k++) {
      const yy = 60 + k * 7;
      ctx.beginPath();
      ctx.moveTo(sx - 2 + (r() - 0.5) * 4, yy);
      ctx.lineTo(sx + 25 + (r() - 0.5) * 4, yy + 3);
      ctx.stroke();
    }
  });

  // 袖口与下摆暖黄/深蓝彩铅细装饰带
  ctx.fillStyle = 'rgba(246, 202, 92, 0.85)';
  ctx.fillRect(44, 134, 52, 10);
  ctx.fillRect(224, 134, 52, 10);
  ctx.restore();

  // 3. 圆润白蓝领口
  ctx.fillStyle = '#FFFDF9';
  ctx.beginPath();
  ctx.ellipse(160, 68, 42, 18, 0, 0, Math.PI);
  ctx.fill();
  roughLine(ctx, subdivide([[118, 62], [135, 82], [160, 86], [185, 82], [202, 62]], 8), {
    color: '#485A70', width: 5.5, passes: 3, jitter: 1.1, seed: 31,
  });

  // 4. 球衣彩铅手抖外轮廓线
  roughLine(ctx, subdivide([...outline, outline[0]], 12), {
    color: '#3F4B59', width: 5.5, passes: 3, jitter: 1.3, seed: 32, alpha: 0.92,
  });

  // 5. 胸口圆润手绘号码「9」+ 左胸口迷你小金星徽章（不用快乐体缺辨识度的 9，改用圆润粗手绘字体）
  ctx.save();
  ctx.fillStyle = '#FFFDF9';
  ctx.beginPath(); ctx.arc(160, 160, 33, 0, Math.PI * 2); ctx.fill();
  ctx.font = '800 66px "Arial Rounded MT Bold", "Microsoft YaHei UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#33537A';
  ctx.fillText('9', 160, 163);
  // 小星星队徽
  ctx.fillStyle = '#F4BD46';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? 6 : 13;
    const px = 194 + Math.cos(a) * rad, py = 108 + Math.sin(a) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();
  return c;
}

export const ITALY_SCARF_IMAGE_URL = './stickers/sigismondi_scarf_white.png';
const _imgCache = new Map();
function loadCachedImage(url) {
  if (!url) return Promise.resolve(null);
  if (_imgCache.has(url)) return _imgCache.get(url);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
  _imgCache.set(url, p);
  return p;
}

// 保留原围巾的长宽比例和白底印花。
export function makeHandDrawnScarfCanvas(size = 360, realImg = null) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const s = size / 360;
  ctx.save();
  ctx.scale(s, s);

  if (realImg) {
    // 手账贴纸上的纪念标签
    ctx.save();
    ctx.translate(180, 108);
    ctx.rotate(0.05);
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.roundRect(-92, -24, 184, 42, 21);
    ctx.fill();
    ctx.fillStyle = '#F5C44E';
    ctx.beginPath();
    ctx.roundRect(-84, -18, 168, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#332C26';
    ctx.font = `700 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ 2014 冠军围巾 ★', 0, -2);
    ctx.restore();

    // 横向白边贴纸
    ctx.save();
    ctx.translate(180, 198);
    ctx.rotate(-0.088);

    const w = 316;
    const h = w * realImg.height / realImg.width;
    const pad = 12;

    // 白色剪纸贴纸衬边
    ctx.shadowColor = 'rgba(30, 26, 22, 0.22)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.roundRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2, 16);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // 以奶油白承托原图的透明区域
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 8);
    ctx.clip();
    ctx.fillStyle = '#F9F5EB';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.drawImage(realImg, -w / 2, -h / 2, w, h);
    ctx.restore();

    // 细手绘彩铅外框
    roughLine(ctx, subdivide([
      [-w / 2 - 2, -h / 2 - 2],
      [w / 2 + 2, -h / 2 - 2],
      [w / 2 + 2, h / 2 + 2],
      [-w / 2 - 2, h / 2 + 2],
      [-w / 2 - 2, -h / 2 - 2],
    ], 14), { color: '#2E3B52', width: 3.4, passes: 2, jitter: 0.9, seed: 530, alpha: 0.82 });

    ctx.restore();
    ctx.restore();
    return c;
  }

  // 兜底：原手绘折巾形态（仅在真实图片尚未就绪时短暂占位）
  ctx.scale(360 / 320, 360 / 320);
  ctx.fillStyle = '#FFFDF9';
  ctx.beginPath();
  ctx.roundRect(42, 68, 236, 186, 32);
  ctx.fill();
  ctx.fillStyle = '#1E386A';
  ctx.beginPath();
  ctx.roundRect(64, 88, 192, 62, 22);
  ctx.fill();
  ctx.fillRect(68, 128, 62, 92);
  ctx.fillRect(190, 128, 62, 92);
  ctx.fillStyle = '#F7FAFD';
  ctx.fillRect(72, 102, 176, 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 30px "Arial Rounded MT Bold", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('2014', 160, 130);
  ctx.restore();
  return c;
}

// 绘制背包里的围巾缩略图。
function makeScarfSlotThumbDataURL(realImg) {
  if (!realImg) return makeHandDrawnScarfCanvas(240, null).toDataURL('image/png');
  const c = document.createElement('canvas');
  c.width = 240;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.translate(120, 48);
  ctx.rotate(-0.045);
  const w = 212;
  const h = w * realImg.height / realImg.width;
  ctx.fillStyle = '#FFFDF9';
  ctx.beginPath();
  ctx.roundRect(-w / 2 - 7, -h / 2 - 7, w + 14, h + 14, 11);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 6);
  ctx.clip();
  ctx.drawImage(realImg, -w / 2, -h / 2, w, h);
  ctx.restore();
  ctx.strokeStyle = 'rgba(46, 59, 82, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 6);
  ctx.stroke();
  ctx.restore();
  return c.toDataURL('image/png');
}

function makeTrophyStickerCanvas(size = 360) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.scale(size / 360, size / 360);
  ctx.lineJoin = 'round';

  // 先画垂下的绶带，在杯身两侧留出轮廓。
  ctx.fillStyle = '#6496BD';
  ctx.beginPath();
  ctx.moveTo(107, 117);
  ctx.bezierCurveTo(99, 162, 90, 194, 67, 214);
  ctx.lineTo(88, 216);
  ctx.lineTo(90, 234);
  ctx.bezierCurveTo(121, 211, 128, 155, 126, 114);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#C65544';
  ctx.beginPath();
  ctx.moveTo(235, 111);
  ctx.bezierCurveTo(253, 140, 251, 191, 273, 213);
  ctx.lineTo(254, 211);
  ctx.lineTo(244, 227);
  ctx.bezierCurveTo(225, 199, 233, 149, 222, 124);
  ctx.closePath();
  ctx.fill();

  // 双耳用深色边缘和银白内线表现厚度。
  const handles = new Path2D();
  handles.moveTo(128, 109);
  handles.bezierCurveTo(86, 59, 66, 117, 117, 167);
  handles.moveTo(232, 109);
  handles.bezierCurveTo(274, 59, 294, 117, 243, 167);
  ctx.lineCap = 'round';
  ctx.lineWidth = 13;
  ctx.strokeStyle = '#526682';
  ctx.stroke(handles);
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#E1EAF0';
  ctx.stroke(handles);

  const silver = ctx.createLinearGradient(106, 0, 251, 0);
  silver.addColorStop(0, '#9EACBC');
  silver.addColorStop(0.38, '#F9FAF6');
  silver.addColorStop(0.68, '#B6C6D0');
  silver.addColorStop(1, '#748A9F');
  ctx.beginPath();
  ctx.moveTo(109, 104);
  ctx.lineTo(251, 104);
  ctx.bezierCurveTo(247, 166, 224, 202, 190, 213);
  ctx.bezierCurveTo(186, 231, 193, 239, 216, 247);
  ctx.lineTo(216, 260);
  ctx.lineTo(144, 260);
  ctx.lineTo(144, 247);
  ctx.bezierCurveTo(167, 239, 174, 231, 170, 213);
  ctx.bezierCurveTo(136, 202, 113, 166, 109, 104);
  ctx.closePath();
  ctx.fillStyle = silver;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#526682';
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(180, 104, 72, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#8799AA';
  ctx.fill();
  ctx.strokeStyle = '#E5EDF0';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#2D3D55';
  ctx.beginPath();
  ctx.roundRect(127, 257, 106, 34, 6);
  ctx.fill();
  ctx.fillStyle = '#E9BD70';
  ctx.beginPath();
  ctx.roundRect(155, 268, 50, 12, 3);
  ctx.fill();
  return canvas;
}

// 绘制手绘蜡笔风「十周年大事记纪念星章」贴纸画布
export function makeHandDrawnStarCanvas(yearStr = '', size = 360) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const s = size / 360;
  ctx.save();
  ctx.scale(s, s);

  const cx = 180;
  const cy = yearStr ? 164 : 180;
  const outerR = 112;
  const innerR = 54;
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }

  // 1. 暖白色剪纸贴纸宽衬底
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.strokeStyle = '#FFFDF9';
  ctx.lineWidth = 30;
  ctx.stroke();
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();
  ctx.restore();

  // 2. 暖金琥珀蜡笔填充与斜向蜡笔笔触
  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  const grad = ctx.createLinearGradient(cx - 70, cy - 105, cx + 80, cy + 105);
  grad.addColorStop(0, '#FCE074');
  grad.addColorStop(0.55, '#F5C244');
  grad.addColorStop(1, '#E69B35');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();

  const r = rng(407);
  ctx.strokeStyle = 'rgba(255, 248, 212, 0.45)';
  ctx.lineWidth = 5;
  for (let k = -12; k < 16; k++) {
    const yy = cy - 110 + k * 14;
    ctx.beginPath();
    ctx.moveTo(cx - 120, yy + (r() - 0.5) * 4);
    ctx.lineTo(cx + 120, yy - 24 + (r() - 0.5) * 4);
    ctx.stroke();
  }
  // 胖嘟嘟奶油高光点
  ctx.fillStyle = 'rgba(255, 253, 242, 0.72)';
  ctx.beginPath();
  ctx.ellipse(cx - 24, cy - 38, 22, 12, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. 手抖彩铅暖棕轮廓线
  roughLine(ctx, subdivide([...pts, pts[0]], 10), {
    color: '#63431F', width: 5.2, passes: 3, jitter: 1.3, seed: 412, alpha: 0.92,
  });

  // 4. 若带年份，底部叠加一枚手绘奶油年份缎带章
  if (yearStr) {
    ctx.save();
    ctx.translate(cx, 286);
    ctx.rotate(-0.035);
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.roundRect(-78, -26, 156, 52, 26);
    ctx.fill();
    ctx.fillStyle = '#EA7862';
    ctx.beginPath();
    ctx.roundRect(-70, -19, 140, 38, 19);
    ctx.fill();
    ctx.fillStyle = '#FFFDF8';
    ctx.font = `800 24px "Arial Rounded MT Bold", ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(yearStr), 0, 1);
    ctx.restore();
  }

  crayonGrain(ctx, 360, 360, 0.12, 419);
  ctx.restore();
  return c;
}

// 绘制「球星卡」手绘剪纸贴纸画布（保持 440:605 原比例不拉伸 + 手账白边 + 彩铅框线）
export function makeHandDrawnCardCanvas(cardImg, card = {}, size = 360) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const s = size / 360;
  ctx.save();
  ctx.scale(s, s);

  ctx.translate(180, 180);
  ctx.rotate(-0.055);

  const w = 192;
  const h = 264; // 严格贴合 440:605 比例
  const pad = 12;

  // 白色手绘贴纸衬底边
  ctx.shadowColor = 'rgba(30, 24, 18, 0.28)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 7;
  ctx.fillStyle = '#FFFDF9';
  ctx.beginPath();
  ctx.roundRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2, 20);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // 绘制球星卡原图（含未加载时的暖金兜底）
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 13);
  ctx.clip();
  if (cardImg) {
    ctx.drawImage(cardImg, -w / 2, -h / 2, w, h);
  } else {
    const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    g.addColorStop(0, card.pool === 'real' ? '#D6A246' : '#C94D40');
    g.addColorStop(1, card.pool === 'real' ? '#184A42' : '#8E2A22');
    ctx.fillStyle = g;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = '#FFFDF8';
    ctx.font = `700 24px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.name || '小将球星卡', 0, 0);
  }
  ctx.restore();

  // 手绘彩铅边框（金卡暖金色、Q版卡暖炭黑）
  const edgeCol = card.pool === 'real' ? '#C7922E' : '#3A332E';
  roughLine(ctx, subdivide([
    [-w / 2 - 2, -h / 2 - 2],
    [w / 2 + 2, -h / 2 - 2],
    [w / 2 + 2, h / 2 + 2],
    [-w / 2 - 2, h / 2 + 2],
    [-w / 2 - 2, -h / 2 - 2],
  ], 14), { color: edgeCol, width: 4.0, passes: 2, jitter: 1.0, seed: 615, alpha: 0.88 });

  ctx.restore();
  return c;
}

// 绘制右下角极简手绘贴纸风「双肩小背包」图标画布
function makeBagStickerCanvas(hasItems = false) {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const ctx = c.getContext('2d');

  // 白色贴纸衬边
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.arc(80, 86, 56, 0, Math.PI * 2);
  ctx.fill();

  // 顶部提手环
  roughLine(ctx, subdivide([[63, 44], [68, 26], [92, 26], [97, 44]], 6), {
    color: '#6E5544', width: 6, passes: 3, jitter: 1.0, seed: 11,
  });

  // 包身（暖奶油杏黄色蜡笔涂抹）
  ctx.fillStyle = '#F5C96B';
  ctx.beginPath();
  ctx.roundRect(38, 42, 84, 86, 26);
  ctx.fill();

  // 包盖（柔和天蓝色，呼应小将球衣）
  ctx.fillStyle = '#82B2E3';
  ctx.beginPath();
  ctx.roundRect(38, 42, 84, 40, [24, 24, 14, 14]);
  ctx.fill();

  // 前小口袋
  ctx.fillStyle = '#FCE6A6';
  ctx.beginPath();
  ctx.roundRect(50, 88, 60, 32, 12);
  ctx.fill();

  // 皮扣带
  ctx.fillStyle = '#D97A54';
  ctx.beginPath();
  ctx.roundRect(73, 68, 14, 22, 5);
  ctx.fill();

  // 彩铅手抖轮廓描边
  const bodyPts = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    bodyPts.push([80 + Math.cos(a) * 43, 85 + Math.sin(a) * 44]);
  }
  roughLine(ctx, bodyPts, { color: '#3B3530', width: 4.8, passes: 3, jitter: 1.2, seed: 19 });
  roughLine(ctx, subdivide([[39, 78], [62, 83], [98, 83], [121, 78]], 8), {
    color: '#3B3530', width: 4.2, passes: 2, jitter: 1.0, seed: 20,
  });

  // 若背包已有收集物，在前袋画一颗可爱的小红星贴纸标记（不放生硬数字红点！）
  if (hasItems) {
    ctx.fillStyle = '#EA5B47';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 ? 4.5 : 10.5;
      const px = 80 + Math.cos(a) * rad, py = 104 + Math.sin(a) * rad;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  crayonGrain(ctx, 160, 160, 0.16, 29);
  return c;
}

// 绘制手绘贴纸风「带球跑切换」小足球图标（按键 Space / B）
function makeDribbleStickerCanvas(active = false) {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const ctx = c.getContext('2d');

  ctx.fillStyle = active ? '#FFF5DE' : '#FFFDF8';
  ctx.beginPath();
  ctx.arc(80, 84, 54, 0, Math.PI * 2);
  ctx.fill();

  if (active) {
    // 激活时绘制柔和橙金蜡笔内圈晕染 + 三道飞奔速度线
    ctx.fillStyle = 'rgba(244, 174, 88, 0.34)';
    ctx.beginPath();
    ctx.arc(80, 84, 46, 0, Math.PI * 2);
    ctx.fill();
    roughLine(ctx, [[22, 66], [48, 66]], { color: '#E26C48', width: 5.5, passes: 2, seed: 41 });
    roughLine(ctx, [[16, 86], [44, 86]], { color: '#E26C48', width: 5.5, passes: 2, seed: 42 });
    roughLine(ctx, [[24, 106], [48, 106]], { color: '#E26C48', width: 5.5, passes: 2, seed: 43 });
  }

  const bx = active ? 92 : 80;
  const by = 84;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(bx, by, 31, 0, Math.PI * 2);
  ctx.fill();

  // 中央五边形与边斑
  ctx.fillStyle = '#383A40';
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const a = (k * 72 - 90) * (Math.PI / 180);
    const px = bx + Math.cos(a) * 12, py = by + Math.sin(a) * 12;
    k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  for (let k = 0; k < 5; k++) {
    const a = (k * 72 - 90) * (Math.PI / 180);
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * 27, by + Math.sin(a) * 27, 6.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const ring = Array.from({ length: 25 }, (_, i) => [bx + Math.cos((i / 24) * 6.283) * 31, by + Math.sin((i / 24) * 6.283) * 31]);
  roughLine(ctx, ring, { color: active ? '#D85A3A' : '#3B3530', width: 4.8, passes: 3, jitter: 1.1, seed: 44 });
  crayonGrain(ctx, 160, 160, 0.14, 45);
  return c;
}

// 绘制手绘贴纸风「切换伙伴角色」小头像图标（按键 C 依次轮换 5 位角色）
function makeBuddySwapStickerCanvas(currentId = 'lyu') {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.arc(80, 84, 54, 0, Math.PI * 2);
  ctx.fill();

  const order = ['lyu', 'lion', 'rabbit', 'mouse', 'player_v2'];
  const idx = order.indexOf(currentId);
  const nextId = order[(idx >= 0 ? idx + 1 : 1) % order.length];

  if (nextId === 'lion') {
    // 下一位：狮子小将（金棕蓬松鬃毛 + 紫橙条纹领）
    ctx.fillStyle = '#6A5B9A';
    ctx.beginPath(); ctx.ellipse(80, 118, 27, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E6A044';
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(80 + Math.cos(a) * 28, 82 + Math.sin(a) * 25, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FAD389';
    ctx.beginPath(); ctx.ellipse(80, 84, 27, 23, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFF7E8';
    ctx.beginPath(); ctx.ellipse(80, 92, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#332C26';
    ctx.beginPath(); ctx.arc(69, 82, 3.8, 0, Math.PI * 2); ctx.arc(91, 82, 3.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7A4A32';
    ctx.beginPath(); ctx.ellipse(80, 89, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  } else if (nextId === 'rabbit') {
    // 下一位：兔子小将（高竖长耳 + 暖红球衣）
    ctx.fillStyle = '#D95643';
    ctx.beginPath(); ctx.ellipse(80, 118, 27, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#EFE0C4';
    ctx.beginPath(); ctx.ellipse(67, 52, 8.5, 22, -0.10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(93, 52, 8.5, 22, 0.10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#D2B592';
    ctx.beginPath(); ctx.ellipse(67, 53, 4.2, 13, -0.10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(93, 53, 4.2, 13, 0.10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F5E7CE';
    ctx.beginPath(); ctx.ellipse(80, 88, 30, 25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(240, 140, 128, 0.55)';
    ctx.beginPath(); ctx.arc(62, 93, 6.5, 0, Math.PI * 2); ctx.arc(98, 93, 6.5, 0, Math.PI * 2); ctx.fill();
    roughLine(ctx, [[64, 85], [69, 81], [74, 85]], { color: '#3B3530', width: 3.6, passes: 2, seed: 61 });
    roughLine(ctx, [[86, 85], [91, 81], [96, 85]], { color: '#3B3530', width: 3.6, passes: 2, seed: 62 });
  } else if (nextId === 'mouse') {
    // 下一位：苗苗鼠（圆棕耳 + 刘海 + 红球衣 + 小门牙）
    ctx.fillStyle = '#D14535';
    ctx.beginPath(); ctx.ellipse(80, 118, 27, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7A482A';
    ctx.beginPath(); ctx.arc(56, 58, 12, 0, Math.PI * 2); ctx.arc(104, 58, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E8D2BE';
    ctx.beginPath(); ctx.ellipse(80, 86, 32, 27, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7A482A';
    ctx.beginPath(); ctx.arc(80, 75, 29, Math.PI * 1.08, Math.PI * 1.92); ctx.fill();
    ctx.fillStyle = '#3B2A22';
    ctx.beginPath(); ctx.arc(67, 86, 4.2, 0, Math.PI * 2); ctx.arc(93, 86, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#B87C56';
    ctx.beginPath(); ctx.ellipse(80, 92, 8.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(77.5, 95, 5, 4.5);
  } else if (nextId === 'player_v2') {
    // 下一位：红衣弯眼小将
    ctx.fillStyle = '#C94938';
    ctx.beginPath(); ctx.ellipse(80, 118, 28, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F3D2B3';
    ctx.beginPath(); ctx.ellipse(80, 84, 34, 29, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3B3C3A';
    ctx.beginPath(); ctx.arc(80, 76, 34, Math.PI * 0.96, Math.PI * 2.04); ctx.fill();
    ctx.fillStyle = 'rgba(238, 152, 88, 0.78)';
    ctx.beginPath(); ctx.arc(60, 92, 8.5, 0, Math.PI * 2); ctx.arc(100, 92, 8.5, 0, Math.PI * 2); ctx.fill();
    roughLine(ctx, [[58, 84], [65, 79], [72, 84]], { color: '#33312F', width: 4.2, passes: 2, seed: 51 });
    roughLine(ctx, [[88, 84], [95, 79], [102, 84]], { color: '#33312F', width: 4.2, passes: 2, seed: 52 });
  } else {
    // 下一位：雪豹小将
    ctx.fillStyle = '#84B2E2';
    ctx.beginPath(); ctx.ellipse(80, 118, 28, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#EBEEF2';
    ctx.beginPath(); ctx.arc(56, 58, 12, 0, Math.PI * 2); ctx.arc(104, 58, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(80, 84, 34, 29, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F6E4A6';
    ctx.beginPath(); ctx.ellipse(80, 62, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2F2B28';
    ctx.beginPath(); ctx.arc(66, 84, 4.2, 0, Math.PI * 2); ctx.arc(94, 84, 4.2, 0, Math.PI * 2); ctx.fill();
  }

  const outer = Array.from({ length: 25 }, (_, i) => [80 + Math.cos((i / 24) * 6.283) * 44, 84 + Math.sin((i / 24) * 6.283) * 44]);
  roughLine(ctx, outer, { color: '#3B3530', width: 4.2, passes: 2, jitter: 1.0, seed: 55, alpha: 0.72 });
  crayonGrain(ctx, 160, 160, 0.14, 56);
  return c;
}

// 在光效画布上绘制手绘风格闪烁光芒与四角星（支持切帧 boil 抖动）
function drawHandDrawnRays(ctx, W, H, frameSeed, pulse = 1.0) {
  ctx.clearRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2;
  const r = rng(frameSeed * 97 + 13);

  // 柔和暖奶油底晕
  const g = ctx.createRadialGradient(cx, cy, 18, cx, cy, W * 0.44);
  g.addColorStop(0, 'rgba(255, 248, 214, 0.88)');
  g.addColorStop(0.52, 'rgba(255, 235, 168, 0.34)');
  g.addColorStop(1, 'rgba(255, 235, 168, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // 12 道粗糙彩铅放射短光束（不连成死板圆盘，留有手绘呼吸断口）
  const rayCount = 12;
  for (let i = 0; i < rayCount; i++) {
    const baseA = (i / rayCount) * Math.PI * 2 + (frameSeed % 2) * 0.04;
    const innerR = (106 + (i % 2) * 14) * pulse;
    const outerR = (162 + (i % 3) * 24 + r() * 10) * pulse;
    const x0 = cx + Math.cos(baseA) * innerR;
    const y0 = cy + Math.sin(baseA) * innerR;
    const x1 = cx + Math.cos(baseA) * outerR;
    const y1 = cy + Math.sin(baseA) * outerR;
    roughLine(ctx, subdivide([[x0, y0], [x1, y1]], 10), {
      color: i % 3 === 0 ? '#F2935C' : '#F5C44E',
      width: 6.5,
      passes: 3,
      jitter: 1.8,
      seed: frameSeed * 17 + i,
      alpha: 0.9,
    });
  }

  // 6 颗手绘四角闪星 ✦ 与彩铅小圆点
  const sparkles = [
    [-142, -112, 20, '#F5C249'],
    [148, -98, 22, '#F28668'],
    [-156, 78, 17, '#7EB3E6'],
    [142, 114, 19, '#F5C249'],
    [0, -172, 16, '#F28668'],
    [-52, 164, 15, '#86CCA6'],
  ];
  sparkles.forEach(([dx, dy, sz, col], idx) => {
    const sx = cx + dx * pulse + (r() - 0.5) * 5;
    const sy = cy + dy * pulse + (r() - 0.5) * 5;
    const k = sz * (0.82 + ((frameSeed + idx) % 3) * 0.14);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(sx, sy - k);
    ctx.quadraticCurveTo(sx + k * 0.22, sy - k * 0.22, sx + k, sy);
    ctx.quadraticCurveTo(sx + k * 0.22, sy + k * 0.22, sx, sy + k);
    ctx.quadraticCurveTo(sx - k * 0.22, sy + k * 0.22, sx - k, sy);
    ctx.quadraticCurveTo(sx - k * 0.22, sy - k * 0.22, sx, sy - k);
    ctx.fill();
    roughLine(ctx, [[sx - k, sy], [sx + k, sy]], { color: col, width: 3, passes: 2, seed: idx + frameSeed });
    roughLine(ctx, [[sx, sy - k], [sx, sy + k]], { color: col, width: 3, passes: 2, seed: idx + 20 + frameSeed });
  });
}

export function createBagAndShowcaseUI({ playerStore, onToggleDribble, onSwapCharacter, onOpenGachaCloseup, onQuickJump }) {
  // 注入专属极简手账风样式
  const style = document.createElement('style');
  style.textContent = `
    .bag-sticker-btn, .mini-sticker-btn {
      position: fixed;
      bottom: max(18px, env(safe-area-inset-bottom, 18px));
      z-index: 30;
      border: none;
      background: transparent;
      cursor: pointer;
      padding: 0;
      opacity: 0;
      pointer-events: none;
      transform: scale(0.7);
      transition: opacity 0.35s ease, transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
      filter: drop-shadow(0 4px 10px rgba(45, 38, 30, 0.16));
    }
    .bag-sticker-btn {
      right: max(18px, env(safe-area-inset-right, 18px));
      width: 62px;
      height: 62px;
    }
    .mini-sticker-btn.dribble-btn {
      right: calc(max(18px, env(safe-area-inset-right, 18px)) + 68px);
      width: 56px;
      height: 56px;
    }
    .mini-sticker-btn.swap-btn {
      right: calc(max(18px, env(safe-area-inset-right, 18px)) + 130px);
      width: 56px;
      height: 56px;
    }
    .bag-sticker-btn.visible, .mini-sticker-btn.visible {
      opacity: 1;
      pointer-events: auto;
      transform: scale(1);
    }
    .bag-sticker-btn:hover, .mini-sticker-btn:hover {
      transform: scale(1.08) rotate(-4deg);
    }
    .bag-sticker-btn.pop-hit, .mini-sticker-btn.pop-hit {
      animation: bagSquash 0.52s cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    /* 左下角珊瑚橙「抽卡」贴纸按钮 + 柔和纸片快捷导览（严格对齐参考图1左下角样式） */
    .left-dock-bar {
      position: fixed;
      left: max(18px, env(safe-area-inset-left, 18px));
      bottom: max(18px, env(safe-area-inset-bottom, 18px));
      z-index: 30;
      display: flex;
      align-items: flex-end;
      gap: 10px;
      opacity: 0;
      pointer-events: none;
      transform: translateY(12px);
      transition: opacity 0.35s ease, transform 0.30s cubic-bezier(0.34, 1.56, 0.64, 1);
      font-family: ${FONT};
    }
    .left-dock-stack {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 6px;
      pointer-events: none;
    }
    .star-quest-pill {
      pointer-events: auto;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px;
      border-radius: 999px;
      border: 2px solid #3A322C;
      background: linear-gradient(135deg, #FFF7D6 0%, #FCE89C 100%);
      color: #4A3516;
      font-family: ${FONT};
      font-size: 12.5px;
      font-weight: 800;
      box-shadow: 0 3px 0 #3A322C, 0 5px 12px rgba(45, 38, 30, 0.14);
      cursor: pointer;
      white-space: nowrap;
      transition: transform 0.16s ease;
    }
    .star-quest-pill:hover { transform: translateY(-2px); }
    .star-quest-popover {
      position: fixed;
      left: max(18px, env(safe-area-inset-left, 18px));
      bottom: max(116px, env(safe-area-inset-bottom, 116px));
      z-index: 44;
      width: min(312px, calc(100vw - 36px));
      background: #FCF8EE;
      border: 2.5px solid #3A322C;
      border-radius: 20px;
      padding: 12px 14px;
      box-shadow: 0 5px 0 #3A322C, 0 16px 32px rgba(34, 28, 22, 0.24);
      font-family: ${FONT};
      color: #3A322C;
      display: none;
    }
    .star-quest-popover.open { display: block; }
    .sq-head {
      display: flex; align-items: center; justify-content: space-between;
      font-size: 14.5px; font-weight: 800; margin-bottom: 6px;
    }
    .sq-sub { font-size: 11.5px; color: #746454; margin-bottom: 8px; }
    .sq-list { display: flex; flex-direction: column; gap: 5px; max-height: 240px; overflow-y: auto; }
    .sq-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 6px 10px; border-radius: 12px;
      background: #F4EAD6; border: 1.5px solid #DFD2B8;
      font-size: 12px; cursor: pointer; transition: transform 0.14s ease, background 0.14s ease;
    }
    .sq-row:hover { background: #FCEEC8; transform: translateX(2px); }
    .sq-row.done { background: #E4F2DD; border-color: #7DB875; color: #2D5C2B; }
    .left-dock-bar.visible {
      opacity: 1;
      pointer-events: none;
      transform: none;
    }
    .left-dock-bar.visible .gacha-coral-btn,
    .left-dock-bar.visible .star-quest-pill,
    .left-dock-bar.visible .qnav-pill {
      pointer-events: auto;
    }
    .gacha-coral-btn {
      position: relative;
      width: 78px;
      height: 86px;
      border-radius: 18px;
      border: none;
      padding: 0;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      filter: drop-shadow(0 5px 10px rgba(72, 56, 32, 0.22));
      transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.24s ease;
    }
    .gacha-coral-btn .gc-aura {
      position: absolute;
      inset: -12px;
      border-radius: 26px;
      background: radial-gradient(circle, rgba(252, 214, 114, 0.56) 0%, rgba(252, 214, 114, 0.16) 52%, rgba(252, 214, 114, 0) 76%);
      opacity: 0.28;
      transform: scale(0.92);
      transition: opacity 0.25s ease, transform 0.28s ease;
      pointer-events: none;
    }
    .gacha-coral-btn.has-tickets .gc-aura {
      opacity: 0.68;
      animation: gachaAuraBreath 2.4s ease-in-out infinite;
    }
    .gacha-coral-btn:hover,
    .gacha-coral-btn:focus-visible {
      transform: translateY(-4px) scale(1.06);
      filter: drop-shadow(0 6px 14px rgba(232, 178, 68, 0.52));
      outline: none;
    }
    .gacha-coral-btn:active {
      transform: translateY(-1px) scale(0.97);
    }
    .gacha-coral-btn:hover .gc-aura,
    .gacha-coral-btn:focus-visible .gc-aura {
      opacity: 1;
      transform: scale(1.1);
    }
    .gacha-coral-btn .gc-edge-fx {
      position: absolute;
      inset: -16px;
      width: calc(100% + 32px);
      height: calc(100% + 32px);
      pointer-events: none;
      opacity: 0.22;
      transform: scale(0.92);
      transition: opacity 0.24s ease, transform 0.26s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .gacha-coral-btn.has-tickets .gc-edge-fx {
      opacity: 0.72;
      animation: gachaRaysTwinkle 2.2s ease-in-out infinite;
    }
    .gacha-coral-btn:hover .gc-edge-fx,
    .gacha-coral-btn:focus-visible .gc-edge-fx {
      opacity: 1;
      transform: scale(1.06);
    }
    .gacha-coral-btn .gc-cards-img {
      position: absolute;
      left: 50%;
      top: 0;
      width: 96%;
      height: auto;
      transform: translateX(-50%) translateY(2px);
      transition: transform 0.26s cubic-bezier(0.34, 1.56, 0.64, 1);
      pointer-events: none;
      z-index: 1;
    }
    .gacha-coral-btn:hover .gc-cards-img,
    .gacha-coral-btn:focus-visible .gc-cards-img {
      transform: translateX(-50%) translateY(-6px) rotate(-3deg) scale(1.05);
    }
    .gacha-coral-btn .gc-pocket-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
      pointer-events: none;
      z-index: 2;
    }
    @keyframes gachaAuraBreath {
      0%, 100% { opacity: 0.45; transform: scale(0.95); }
      50% { opacity: 0.85; transform: scale(1.08); }
    }
    @keyframes gachaRaysTwinkle {
      0%, 100% { opacity: 0.48; transform: scale(0.96); }
      50% { opacity: 0.92; transform: scale(1.04); }
    }
    .gacha-coral-btn .gc-ticket-dot {
      position: absolute;
      top: -4px;
      right: -4px;
      min-width: 22px;
      height: 22px;
      padding: 0 5px;
      border-radius: 999px;
      background: #F6C84C;
      color: #3A332E;
      border: 2px solid #FFFDF8;
      font-size: 11.5px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 6px rgba(0,0,0,0.18);
      z-index: 4;
    }
    .gacha-coral-btn.ticket-gain-pulse {
      animation: gachaTicketPulse 0.65s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    @keyframes gachaTicketPulse {
      0% { transform: scale(1); filter: drop-shadow(0 5px 10px rgba(72, 56, 32, 0.22)); }
      45% { transform: scale(1.22) translateY(-6px); filter: drop-shadow(0 8px 22px rgba(243, 168, 51, 0.85)); }
      100% { transform: scale(1); filter: drop-shadow(0 5px 10px rgba(72, 56, 32, 0.22)); }
    }
    .ticket-fly-token {
      position: fixed;
      z-index: 95;
      pointer-events: none;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 6px 12px;
      border-radius: 999px;
      background: linear-gradient(135deg, #FFF7D6 0%, #F7C956 100%);
      border: 2px solid #7A4E10;
      color: #4D2F05;
      font-family: "PingFang SC", "Microsoft YaHei UI", system-ui, sans-serif;
      font-size: 13.5px;
      font-weight: 800;
      box-shadow: 0 6px 18px rgba(182, 118, 24, 0.38);
      transform: translate(-50%, -50%);
      will-change: left, top, transform, opacity;
    }
    .ticket-gain-toast {
      position: fixed;
      z-index: 94;
      pointer-events: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 13px;
      border-radius: 14px;
      background: #FFFBF2;
      border: 2px solid #D8AE52;
      color: #5A3A0E;
      font-family: "PingFang SC", "Microsoft YaHei UI", system-ui, sans-serif;
      font-size: 12.5px;
      font-weight: 700;
      box-shadow: 0 6px 18px rgba(58, 50, 44, 0.22);
      white-space: nowrap;
      animation: ticketToastPop 2.15s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    @keyframes ticketToastPop {
      0% { opacity: 0; transform: translateY(10px) scale(0.86); }
      14% { opacity: 1; transform: translateY(0) scale(1.04); }
      24% { transform: translateY(0) scale(1); }
      82% { opacity: 1; transform: translateY(-2px) scale(1); }
      100% { opacity: 0; transform: translateY(-12px) scale(0.96); }
    }
    .quick-nav-pills {
      display: none;
    }
    .quick-nav-pills::-webkit-scrollbar { display: none; }
    .qnav-pill {
      border: 1.5px solid rgba(74, 67, 60, 0.14);
      background: rgba(253, 252, 249, 0.94);
      color: #3B3530;
      font-family: ${FONT};
      font-size: 12px;
      padding: 5px 10px;
      border-radius: 999px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(45, 38, 30, 0.09);
      white-space: nowrap;
      transition: transform 0.16s ease, background 0.16s ease;
    }
    .qnav-pill:hover {
      transform: translateY(-2px);
      background: #FFFDF8;
    }
    @media (max-width: 680px) {
      .left-dock-bar {
        right: max(14px, env(safe-area-inset-right, 14px));
        flex-direction: column-reverse;
        align-items: flex-start;
        gap: 8px;
      }
      .gacha-coral-btn { width: 64px; height: 70px; border-radius: 14px; }
      .quick-nav-pills {
        width: 100%;
        max-width: none;
        gap: 6px;
        justify-content: flex-start;
      }
      .qnav-pill { font-size: 12px; padding: 5px 10px; }
      .bag-sticker-btn { width: 54px; height: 54px; }
      .mini-sticker-btn.dribble-btn { width: 48px; height: 48px; right: calc(max(14px, env(safe-area-inset-right, 14px)) + 58px); }
      .mini-sticker-btn.swap-btn { width: 48px; height: 48px; right: calc(max(14px, env(safe-area-inset-right, 14px)) + 110px); }
    }
    @keyframes bagSquash {
      0%   { transform: scale(1); }
      30%  { transform: scale(1.34, 0.82) rotate(-6deg); }
      62%  { transform: scale(0.90, 1.18) rotate(4deg); }
      100% { transform: scale(1) rotate(0deg); }
    }
    .bag-sticker-btn canvas, .mini-sticker-btn canvas {
      width: 100%;
      height: 100%;
      display: block;
    }

    /* 屏幕中央宝物闪光展示层（层级高于抽卡遮罩与图鉴弹窗，确保卡片也能直飞入右下角小背包） */
    .item-showcase-layer {
      position: fixed;
      inset: 0;
      z-index: 62;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.25s ease;
    }
    .item-showcase-layer.active {
      opacity: 1;
      pointer-events: auto;
    }
    .item-showcase-backdrop {
      position: absolute;
      inset: 0;
      background: rgba(34, 31, 27, 0.46);
      transition: opacity 0.3s ease;
    }
    .item-flyer {
      position: absolute;
      left: 0; top: 0;
      width: 340px; height: 340px;
      margin-left: -170px; margin-top: -170px;
      pointer-events: none;
      will-change: transform, opacity;
    }
    .item-flyer .rays-canvas {
      position: absolute;
      inset: -50px;
      width: 440px; height: 440px;
    }
    .item-flyer .item-canvas {
      position: absolute;
      left: 25px; top: 25px;
      width: 290px; height: 290px;
      filter: drop-shadow(0 8px 18px rgba(40, 32, 24, 0.24));
    }
    .item-caption {
      position: absolute;
      left: 50%;
      top: calc(50% + 146px);
      width: min(92vw, 480px);
      transform: translateX(-50%);
      text-align: center;
      pointer-events: none;
      transition: opacity 0.22s ease, transform 0.25s ease;
    }
    .item-caption h3 {
      font-family: ${FONT};
      font-weight: 400;
      font-size: clamp(22px, 5.2vw, 30px);
      color: #FFFDF8;
      text-shadow: 0 2px 10px rgba(24, 20, 16, 0.45);
      margin-bottom: 8px;
      letter-spacing: 0.8px;
      line-height: 1.28;
    }
    .item-caption p {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: #3A2E20;
      padding: 0;
      margin: 0;
      font-size: 15.5px;
      z-index: 1;
    }
    .item-caption p.use-pill-art {
      background: none;
    }
    .item-caption p.use-pill-art img {
      height: clamp(44px, 6.2vw, 56px);
      width: auto;
      display: block;
      filter: drop-shadow(0 5px 12px rgba(32, 26, 18, 0.34));
    }
    .item-caption p.use-text-pill {
      padding: 8px 24px;
      background: linear-gradient(180deg, #BCC65C 0%, #A9B54B 100%);
      border: 2.5px solid #F2E7C6;
      border-radius: 999px;
      box-shadow: 0 4px 0 #707932, 0 6px 14px rgba(0, 0, 0, 0.24);
      font-weight: 700;
    }

    /* 右下角小背包点击展开的立体绿色皮面手账收集册（图9-图12） */
    .bag-notebook-modal {
      position: fixed;
      inset: 0;
      z-index: 52;
      background: rgba(30, 28, 25, 0.44);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      perspective: 1200px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.24s ease;
    }
    .bag-notebook-modal.open {
      opacity: 1;
      pointer-events: auto;
    }
    .bag-book-stage {
      position: relative;
      width: min(690px, 94vw);
      aspect-ratio: 920 / 682;
      max-height: 86vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .bag-cover-flap {
      position: absolute;
      left: 50%;
      top: 50%;
      height: 96%;
      width: auto;
      transform: translate(-50%, -50%) rotateY(0deg);
      transform-origin: left center;
      pointer-events: none;
      z-index: 6;
      opacity: 0;
      filter: drop-shadow(0 16px 32px rgba(24, 22, 16, 0.38));
    }
    .bag-notebook-modal.opening .bag-cover-flap {
      animation: bagBookFlipOpen 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    @keyframes bagBookFlipOpen {
      0%   { opacity: 1; transform: translate(-50%, -50%) scale(0.92) rotateY(0deg); }
      65%  { opacity: 0.95; transform: translate(-50%, -50%) scale(1.0) rotateY(-88deg); }
      100% { opacity: 0; transform: translate(-50%, -50%) scale(1.02) rotateY(-115deg); }
    }
    .bag-notebook-sheet {
      position: relative;
      width: 100%;
      height: 100%;
      background: url('./ui/bag_book_open.png') center / 100% 100% no-repeat;
      filter: drop-shadow(0 16px 36px rgba(26, 22, 16, 0.34));
      transform: scale(0.92) translateY(10px);
      transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1);
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 0;
      box-sizing: border-box;
    }
    .bag-notebook-modal.open .bag-notebook-sheet {
      transform: scale(1) translateY(0);
    }
    .bag-sheet-title {
      position: absolute;
      top: 1.8%;
      left: 50%;
      transform: translateX(-50%);
      width: 50%;
      height: 9.8%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: ${FONT};
      font-size: clamp(16px, 3.1vw, 27px);
      font-weight: 700;
      color: #3A2E20;
      letter-spacing: 1px;
      pointer-events: none;
      white-space: nowrap;
    }
    .bag-sheet-sub {
      position: absolute;
      top: 13.4%;
      left: 50%;
      transform: translateX(-50%);
      font-family: ${FONT};
      font-size: clamp(12px, 1.9vw, 17px);
      color: #6B5542;
      white-space: nowrap;
      pointer-events: none;
    }
    .bag-grid {
      position: absolute;
      top: 21.5%;
      bottom: 20.5%;
      left: 8.2%;
      right: 8.2%;
      display: grid;
      grid-template-columns: 1fr 1fr;
      column-gap: 6.4%;
      row-gap: 12px;
      align-content: start;
      overflow-y: auto;
      padding: 2px 4px 6px;
      scrollbar-width: thin;
      scrollbar-color: rgba(150, 134, 108, 0.45) transparent;
    }
    .bag-grid::-webkit-scrollbar { width: 5px; }
    .bag-grid::-webkit-scrollbar-thumb {
      background: rgba(150, 134, 108, 0.42);
      border-radius: 999px;
    }
    .bag-slot {
      background: rgba(255, 250, 240, 0.45);
      border: 2px dashed #CDBEA8;
      border-radius: 16px;
      padding: 10px 8px;
      min-height: clamp(82px, 14vh, 118px);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      transition: transform 0.18s ease;
    }
    .bag-slot.wide {
      grid-column: 1 / -1;
      min-height: 62px;
    }
    .bag-slot.collected {
      border-style: solid;
      border-width: 2.2px;
      border-color: #5D98CE;
      background: rgba(212, 232, 249, 0.78);
    }
    .bag-slot img {
      width: clamp(46px, 7.2vw, 66px);
      height: clamp(46px, 7.2vw, 66px);
      object-fit: contain;
      margin-bottom: 4px;
    }
    .bag-slot img.wide-sticker {
      width: 100%;
      max-width: 128px;
      height: clamp(44px, 6.8vw, 58px);
      object-fit: contain;
    }
    .bag-slot .slot-name {
      font-family: ${FONT};
      font-size: clamp(12px, 1.8vw, 16px);
      color: #4A392B;
      font-weight: 600;
    }
    .bag-slot .slot-empty {
      font-size: clamp(22px, 3.6vw, 32px);
      color: #9C836B;
      margin-bottom: 4px;
      line-height: 1;
    }
    .bag-close-btn {
      position: absolute;
      bottom: 6.4%;
      left: 50%;
      transform: translateX(-50%);
      width: 34.5%;
      height: 11.2%;
      border: none;
      background: transparent;
      color: #3A2E20;
      font-family: ${FONT};
      font-size: clamp(15px, 2.5vw, 22px);
      font-weight: 700;
      letter-spacing: 2px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.16s ease, filter 0.16s ease;
    }
    .bag-close-btn:hover {
      transform: translateX(-50%) scale(1.04);
      filter: brightness(1.04);
    }
    .bag-close-btn:active {
      transform: translateX(-50%) scale(0.97);
    }
  `;
  document.head.appendChild(style);

  const jerseyCanvas = makeHandDrawnJerseyCanvas(360);
  const jerseyDataURL = jerseyCanvas.toDataURL('image/png');
  const starThumbDataURL = makeHandDrawnStarCanvas('', 180).toDataURL('image/png');
  const starCup2018DataURL = makeHandDrawnStarCanvas('2018', 180).toDataURL('image/png');
  const surfMedalDataURL = surfMedalArt().toDataURL('image/png');
  const trophyCanvas = makeTrophyStickerCanvas();
  const trophyDataURL = trophyCanvas.toDataURL('image/png');
  let realScarfImg = null;
  let scarfDataURL = makeScarfSlotThumbDataURL(null);
  loadCachedImage(ITALY_SCARF_IMAGE_URL).then((img) => {
    if (!img) return;
    realScarfImg = img;
    scarfDataURL = makeScarfSlotThumbDataURL(img);
    if (modal.classList.contains('open')) renderBagSlots();
  });

  // 1. 右下角手绘小背包贴纸按钮 + 带球跑贴纸 + 伙伴切换贴纸
  const bagBtn = document.createElement('button');
  bagBtn.className = 'bag-sticker-btn';
  bagBtn.type = 'button';
  bagBtn.title = '打开手账小背包';
  bagBtn.setAttribute('aria-label', '打开收集小背包');
  document.body.appendChild(bagBtn);

  const dribbleBtn = document.createElement('button');
  dribbleBtn.className = 'mini-sticker-btn dribble-btn';
  dribbleBtn.type = 'button';
  dribbleBtn.title = '切换带球跑模式 (快捷键: Space / B)';
  dribbleBtn.setAttribute('aria-label', '切换带球跑模式');
  document.body.appendChild(dribbleBtn);

  const swapBtn = document.createElement('button');
  swapBtn.className = 'mini-sticker-btn swap-btn';
  swapBtn.type = 'button';
  swapBtn.title = '切换操控角色 (快捷键: C)';
  swapBtn.setAttribute('aria-label', '切换操控角色');
  document.body.appendChild(swapBtn);

  // 左下角手绘感「抽卡」卡袋按钮 + 星章集换任务气泡 + 5大核心板块快捷导览胶囊
  const leftDock = document.createElement('div');
  leftDock.className = 'left-dock-bar';
  leftDock.innerHTML = `
    <button type="button" class="gacha-coral-btn" id="dock-gacha-btn" title="进入3D球星抽卡孵化台" aria-label="抽卡">
      <span class="gc-aura"></span>
      <svg class="gc-edge-fx" viewBox="0 0 110 118" fill="none" aria-hidden="true">
        <path d="M84 12 L88 21" stroke="#C8A252" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M95 19 L89 27" stroke="#C8A252" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M101 30 L92 33" stroke="#C8A252" stroke-width="4.2" stroke-linecap="round"/>
        <circle cx="15" cy="19" r="3.4" fill="#D4AC56"/>
        <path d="M90 88 L93 95 L100 98 L93 101 L90 108 L87 101 L80 98 L87 95 Z" fill="#FBE187"/>
      </svg>
      <img class="gc-cards-img" src="./ui/gacha_cards.png" alt="" draggable="false" />
      <img class="gc-pocket-img" src="./ui/gacha_pocket.png" alt="抽卡" draggable="false" />
      <span class="gc-ticket-dot" id="dock-ticket-dot">1</span>
    </button>
    <div class="left-dock-stack">
      <button type="button" class="star-quest-pill" id="dock-star-quest-pill" title="打开公园七大板块导览"><span id="dock-star-count" style="display:none">0</span>🗺 板块导览 · 8 大去处</button>
      <div class="quick-nav-pills" id="quick-nav-pills">
        <button type="button" class="qnav-pill" data-jump="entrance">🚪 入园口</button>
        <button type="button" class="qnav-pill" data-jump="gacha">🎰 星光抽卡台</button>
        <button type="button" class="qnav-pill" data-jump="stadium_2034">🏟 2034赛场</button>
        <button type="button" class="qnav-pill" data-jump="locker">👕 更衣室</button>
        <button type="button" class="qnav-pill" data-jump="brand_reserved">🤝 同行者大道</button>
        <button type="button" class="qnav-pill" data-jump="dream_space">✨ 造梦空间</button>
        <button type="button" class="qnav-pill" data-jump="sea_bay">⚓ 出海码头</button>
      </div>
    </div>
  `;
  leftDock.addEventListener('pointerdown', (e) => e.stopPropagation());
  document.body.appendChild(leftDock);

  const starQuestPop = document.createElement('div');
  starQuestPop.className = 'star-quest-popover';
  starQuestPop.id = 'star-quest-popover';
  starQuestPop.innerHTML = `
    <div class="sq-head"><span>🗺 公园七大板块导览</span><button type="button" id="sq-close" style="border:none;background:none;font-size:16px;cursor:pointer;color:#3A322C;">✕</button></div>
    <div class="sq-sub">点击任一板块立即前往漫游探索，体验全部微缩机关与彩蛋！</div>
    <div class="sq-list" id="sq-list"></div>
  `;
  starQuestPop.addEventListener('pointerdown', (e) => e.stopPropagation());
  document.body.appendChild(starQuestPop);

  const STAR_MILESTONES = [
    { year: 'GATE',    title: '入园欢迎拱门',   dest: 'entrance' },
    { year: 'HUB',     title: '星光射门扭蛋塔', dest: 'gacha' },
    { year: '2034',    title: '苏州 2034 成长看台', dest: 'stadium_2034' },
    { year: 'ROOM',    title: '球队温馨更衣室', dest: 'locker' },
    { year: 'HONOR',   title: '同行者奖杯大道', dest: 'brand_reserved' },
    { year: 'DREAM',   title: '军工造梦大营地', dest: 'dream_space' },
    { year: 'SEA',     title: '军工外海出海码头', dest: 'sea_bay' },
    { year: 'HOME',    title: '我的小将家园岛', dest: 'home_island' },
  ];

  function renderStarQuestList() {
    const inv = playerStore.profile?.inventory || [];
    const listEl = starQuestPop.querySelector('#sq-list');
    listEl.innerHTML = '';
    STAR_MILESTONES.forEach((m) => {
      const done = inv.some((x) => x.id === `chronicle_${m.year}`);
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'sq-row' + (done ? ' done' : '');
      row.innerHTML = `<span><b>${m.year}</b> · ${m.title}</span><span>${done ? '✓ 已得星' : '前往 →'}</span>`;
      row.onclick = (e) => {
        e.stopPropagation();
        sfx.pop?.(1);
        starQuestPop.classList.remove('open');
        onQuickJump?.(m.dest);
      };
      listEl.appendChild(row);
    });
  }

  starQuestPop.querySelector('#sq-close').onclick = () => starQuestPop.classList.remove('open');
  leftDock.querySelector('#dock-star-quest-pill').addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    renderStarQuestList();
    starQuestPop.classList.toggle('open');
  });
  leftDock.querySelectorAll('.qnav-pill[data-jump]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      sfx.pop?.(1);
      starQuestPop.classList.remove('open');
      onQuickJump?.(btn.dataset.jump);
    });
  });

  const gachaBtnEl = leftDock.querySelector('#dock-gacha-btn');
  gachaBtnEl.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.boing?.(1);
    starQuestPop.classList.remove('open');
    onOpenGachaCloseup?.();
  });

  function refreshBagIcon() {
    const hasItems = (playerStore.profile?.inventory?.length || 0) > 0;
    bagBtn.innerHTML = '';
    bagBtn.appendChild(makeBagStickerCanvas(hasItems));
    const tickets = playerStore.getGachaTickets?.() ?? 0;
    const dotEl = leftDock.querySelector('#dock-ticket-dot');
    if (dotEl) {
      dotEl.textContent = String(tickets);
      dotEl.style.display = tickets > 0 ? 'flex' : 'none';
    }
    const starCount = playerStore.getChronicleStampsCount?.() ?? 0;
    const scEl = leftDock.querySelector('#dock-star-count');
    if (scEl) scEl.textContent = String(starCount);
    if (starQuestPop.classList.contains('open')) renderStarQuestList();
    gachaBtnEl.classList.toggle('has-tickets', tickets > 0);
  }
  playerStore.onChange?.(() => refreshBagIcon());
  function setDribbleState(isOn) {
    dribbleBtn.setAttribute('aria-pressed', String(isOn));
    dribbleBtn.innerHTML = '';
    dribbleBtn.appendChild(makeDribbleStickerCanvas(isOn));
    dribbleBtn.classList.remove('pop-hit');
    void dribbleBtn.offsetWidth;
    dribbleBtn.classList.add('pop-hit');
  }
  function setActiveCharacterIcon(charId) {
    swapBtn.innerHTML = '';
    swapBtn.appendChild(makeBuddySwapStickerCanvas(charId));
    swapBtn.classList.remove('pop-hit');
    void swapBtn.offsetWidth;
    swapBtn.classList.add('pop-hit');
  }

  refreshBagIcon();
  dribbleBtn.appendChild(makeDribbleStickerCanvas(false));
  swapBtn.appendChild(makeBuddySwapStickerCanvas('lyu'));

  dribbleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onToggleDribble) onToggleDribble();
  });
  swapBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onSwapCharacter) onSwapCharacter();
  });

  // 2. 立体绿色缝线手账背包弹窗（含图11封面翻开动效 + 图10展开内页）
  const modal = document.createElement('div');
  modal.className = 'bag-notebook-modal';
  modal.innerHTML = `
    <div class="bag-book-stage">
      <img class="bag-cover-flap" src="./ui/bag_book_cover.png" alt="" draggable="false" />
      <div class="bag-notebook-sheet">
        <div class="bag-sheet-title">足球小将的手账小背包</div>
        <div class="bag-sheet-sub">在世界里探索发现的纪念藏品</div>
        <div class="bag-grid" id="bag-slots"></div>
        <button type="button" class="bag-close-btn">合上手账</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  function renderBagSlots() {
    const inv = playerStore.profile?.inventory || [];
    const hasScarf = inv.some(x => x.id === 'scarf_2014_sigismondi');
    const hasTrophy = inv.some(x => x.id === 'trophy_2014_sigismondi');
    const hasJersey = inv.some(x => x.id === 'jersey_no9');
    const hasStarCup = inv.some(x => x.id === 'star_cup_2018');
    const hasSurfMedal = inv.some(x => x.id === 'surf_salou_2026');
    const stamps = inv.filter(x => x.category === 'chronicle_stamp');
    const gachaCards = inv.filter(x => x.category === 'gacha_card');
    const visitedCount = (playerStore.profile?.visitedStages || []).length;
    const slotsEl = modal.querySelector('#bag-slots');

    const firstCard = gachaCards[gachaCards.length - 1];
    const defs = [
      hasStarCup
        ? `<div class="bag-slot collected"><img src="${starCup2018DataURL}" alt="广域星空杯冠军星章"/><span class="slot-name">星空杯星章</span></div>`
        : `<div class="bag-slot"><span class="slot-empty">🌟</span><span class="slot-name" style="color:#ACA499">2018星空杯待领</span></div>`,
      hasSurfMedal
        ? `<div class="bag-slot collected"><img src="${surfMedalDataURL}" alt="西班牙冲浪杯冠军奖章"/><span class="slot-name">冲浪杯奖章</span></div>`
        : `<div class="bag-slot"><span class="slot-empty">🌊</span><span class="slot-name" style="color:#ACA499">冲浪杯待领</span></div>`,
      hasScarf
        ? `<div class="bag-slot collected"><img class="wide-sticker" src="${scarfDataURL}" alt="2014级意大利夺冠围巾"/><span class="slot-name">冠军围巾</span></div>`
        : `<div class="bag-slot"><span class="slot-empty">🧣</span><span class="slot-name" style="color:#ACA499">冠军围巾待领</span></div>`,
      hasTrophy
        ? `<div class="bag-slot collected"><img src="${trophyDataURL}" alt="2014级意大利冠军奖杯"/><span class="slot-name">冠军奖杯</span></div>`
        : `<div class="bag-slot"><span class="slot-empty">🏆</span><span class="slot-name" style="color:#ACA499">冠军奖杯待领</span></div>`,
      hasJersey
        ? `<div class="bag-slot collected"><img src="${jerseyDataURL}" alt="蓝白条纹球衣"/><span class="slot-name">小将蓝白球衣</span></div>`
        : `<div class="bag-slot"><span class="slot-empty">？</span><span class="slot-name" style="color:#ACA499">更衣室待发现</span></div>`,
      stamps.length > 0
        ? `<div class="bag-slot collected"><img src="${starThumbDataURL}" alt="大事记星章"/><span class="slot-name">大事记星章 ${stamps.length}/8</span></div>`
        : `<div class="bag-slot"><span class="slot-empty">☆</span><span class="slot-name" style="color:#ACA499">大事记星章 0/8</span></div>`,
      firstCard
        ? `<div class="bag-slot collected"><img src="${firstCard.meta?.image || ''}" alt="${firstCard.name}" style="border-radius:6px;"/><span class="slot-name">球星卡 ×${gachaCards.length}</span></div>`
        : `<div class="bag-slot"><span class="slot-empty">🃏</span><span class="slot-name" style="color:#ACA499">中央抽卡待抽取</span></div>`,
      `<div class="bag-slot ${playerStore.profile?.serialNo ? 'collected' : ''}"><span class="slot-empty" style="font-size:18px;color:#5A524A;">${playerStore.profile?.serialNo || '🎟️'}</span><span class="slot-name">抽卡券 ×${playerStore.getGachaTickets?.() ?? 0}</span></div>`,
      `<div class="bag-slot wide ${visitedCount > 0 ? 'collected' : ''}"><div style="font-size:28px;margin-bottom:2px;">🗺️</div><span class="slot-name">已探索展区 ${visitedCount}/11</span></div>`,
    ];
    slotsEl.innerHTML = defs.join('');
  }

  let openAnimTimer = null;
  bagBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop(2);
    renderBagSlots();
    modal.classList.add('open', 'opening');
    if (openAnimTimer) clearTimeout(openAnimTimer);
    openAnimTimer = setTimeout(() => modal.classList.remove('opening'), 440);
  });
  modal.addEventListener('click', (e) => {
    e.stopPropagation();
    if (e.target === modal || e.target.classList.contains('bag-book-stage') || e.target.classList.contains('bag-close-btn')) {
      sfx.pop(1);
      modal.classList.remove('open', 'opening');
    }
  });

  // 3. 屏幕中央闪光展示与飞入背包动效层（球衣 / 冠军毛巾 / 大事记星星 / 球星卡统一使用同款手绘收包动效！）
  const showcaseLayer = document.createElement('div');
  showcaseLayer.className = 'item-showcase-layer';
  showcaseLayer.innerHTML = `
    <div class="item-showcase-backdrop"></div>
    <div class="item-flyer">
      <canvas class="rays-canvas" width="440" height="440"></canvas>
      <canvas class="item-canvas" width="360" height="360"></canvas>
    </div>
    <div class="item-caption">
      <h3>获得「小将蓝白条纹球衣」！</h3>
      <p>点击任意处收入小背包</p>
    </div>
  `;
  document.body.appendChild(showcaseLayer);

  const backdropEl = showcaseLayer.querySelector('.item-showcase-backdrop');
  const flyerEl = showcaseLayer.querySelector('.item-flyer');
  const raysCanvas = showcaseLayer.querySelector('.rays-canvas');
  const raysCtx = raysCanvas.getContext('2d');
  const itemCanvas = showcaseLayer.querySelector('.item-canvas');
  const itemCtx = itemCanvas.getContext('2d');
  itemCtx.drawImage(jerseyCanvas, 0, 0, 360, 360);
  const captionEl = showcaseLayer.querySelector('.item-caption');
  const captionTitleEl = captionEl.querySelector('h3');
  const captionSubEl = captionEl.querySelector('p');

  // 收纳瞬间在右下角包口绽放的几颗手绘蜡笔小星花（z-index 66，抽卡界面下也清晰可见）
  function burstBagStars(bx, by) {
    const c = document.createElement('canvas');
    c.width = 200; c.height = 200;
    c.style.cssText = `position:fixed;left:${bx - 100}px;top:${by - 100}px;width:200px;height:200px;pointer-events:none;z-index:66;`;
    document.body.appendChild(c);
    const ctx = c.getContext('2d');
    const cols = ['#F5C44E', '#F27E63', '#7EB3E6', '#85CCA6', '#F5A864'];
    const pts = cols.map((col, i) => {
      const a = -Math.PI * 0.85 + i * 0.42;
      return { x: 100, y: 100, vx: Math.cos(a) * (110 + i * 16), vy: Math.sin(a) * (120 + i * 14), col };
    });
    let t0 = performance.now();
    function tick(now) {
      const dt = Math.min(0.04, (now - t0) / 1000);
      t0 = now;
      ctx.clearRect(0, 0, 200, 200);
      let alive = false;
      pts.forEach((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.vx *= 0.96;
        const alpha = Math.max(0, 1 - Math.hypot(p.x - 100, p.y - 100) / 95);
        if (alpha > 0.05) {
          alive = true;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.col;
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const ang = -1.57 + (k * Math.PI) / 5;
            const r = k % 2 ? 4 : 9.5;
            const px = p.x + Math.cos(ang) * r, py = p.y + Math.sin(ang) * r;
            k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        }
      });
      if (alive) requestAnimationFrame(tick);
      else c.remove();
    }
    requestAnimationFrame(tick);
  }

  let busy = false;
  let bagDesiredVisible = false;
  let restoreBagTimer = null;
  let activeCleanup = null;

  // 通用宝物收入小背包全套手绘动效：
  // 源点弹出 → 屏幕中央闪手绘光芒 + 标题提示 → 抛物线飞入右下角小背包 + 背包弹性挤压 + 蜡笔星花绽放！
  function playItemShowcase({
    canvas,
    title = '获得纪念藏品！',
    subtitle = '点击任意处收入小背包',
    startScreenX,
    startScreenY,
    holdSec = 1.45,
    holdForever = false,
    onFlyFinish = null,
    onComplete = null,
  }) {
    if (activeCleanup) activeCleanup();
    if (restoreBagTimer) {
      clearTimeout(restoreBagTimer);
      restoreBagTimer = null;
    }

    busy = true;
    const prevBagVisible = bagBtn.classList.contains('visible');
    // 无论当前处于漫游还是抽卡遮罩中，均将右下角手绘小背包浮升至最上层作为清晰落点
    bagBtn.classList.add('visible');
    bagBtn.style.zIndex = '65';

    itemCtx.clearRect(0, 0, 360, 360);
    if (canvas) itemCtx.drawImage(canvas, 0, 0, 360, 360);
    captionTitleEl.textContent = title;
    if (subtitle === '点击任意处收入小背包') {
      captionSubEl.className = 'use-pill-art';
      captionSubEl.innerHTML = '<img src="./ui/collect_bag_pill.png" alt="点击任意处收入小背包" draggable="false" />';
    } else {
      captionSubEl.className = 'use-text-pill';
      captionSubEl.textContent = subtitle;
    }

    showcaseLayer.classList.add('active');
    backdropEl.style.opacity = '1';
    captionEl.style.opacity = '0';

    sfx.treasure();

    let phase = holdForever ? 'hold' : 'popIn'; // popIn | hold | flyToBag
    let phaseStartNow = performance.now();
    let boilSeed = 1;
    let lastBoilNow = phaseStartNow;
    let rafId = null;
    let finished = false;

    const finalize = (aborted = false) => {
      if (finished) return;
      finished = true;
      if (rafId) cancelAnimationFrame(rafId);
      showcaseLayer.removeEventListener('pointerdown', onEarlyClick);
      showcaseLayer.classList.remove('active');
      activeCleanup = null;
      busy = false;

      if (onFlyFinish) onFlyFinish();
      refreshBagIcon();

      if (!aborted) {
        const rect = bagBtn.getBoundingClientRect();
        const bx = rect.left + rect.width / 2;
        const by = rect.top + rect.height / 2;
        bagBtn.classList.remove('pop-hit');
        void bagBtn.offsetWidth;
        bagBtn.classList.add('pop-hit');
        burstBagStars(bx, by);
        sfx.pop(4);
      }

      if (!prevBagVisible && !bagDesiredVisible) {
        restoreBagTimer = setTimeout(() => {
          restoreBagTimer = null;
          if (!busy && !bagDesiredVisible) {
            bagBtn.classList.remove('visible');
          }
          bagBtn.style.zIndex = '';
        }, aborted ? 0 : 560);
      } else {
        bagBtn.style.zIndex = '';
      }

      if (onComplete) onComplete();
    };

    activeCleanup = () => finalize(true);

    // 点击遮罩可在展示就绪后立即触发飞入背包
    const onEarlyClick = (e) => {
      e.stopPropagation();
      const elapsed = (performance.now() - phaseStartNow) / 1000;
      if (phase === 'hold' && elapsed > 0.22 && !holdForever) {
        phase = 'flyToBag';
        phaseStartNow = performance.now();
        sfx.bagZip();
      }
    };
    showcaseLayer.addEventListener('pointerdown', onEarlyClick);

    function step(now) {
      if (finished) return;
      const phaseTime = Math.max(0, (now - phaseStartNow) / 1000);
      if (now - lastBoilNow >= 140) {
        lastBoilNow = now;
        boilSeed++;
      }

      const cx = window.innerWidth * 0.5;
      const cy = window.innerHeight * 0.44;
      const sx = startScreenX ?? cx;
      const sy = startScreenY ?? cy;

      if (phase === 'popIn') {
        const u = Math.min(1, phaseTime / 0.52);
        const c1 = 1.9, c3 = c1 + 1;
        const ease = 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
        const x = sx + (cx - sx) * Math.min(1, u * 1.15);
        const y = sy + (cy - sy) * ease - Math.sin(u * Math.PI) * 55;
        const scl = 0.16 + 0.84 * Math.max(0, ease);
        const rot = (1 - u) * -18;
        flyerEl.style.transform = `translate(${x}px, ${y}px) scale(${scl}) rotate(${rot}deg)`;
        raysCanvas.style.opacity = String(Math.min(1, u * 1.3));
        drawHandDrawnRays(raysCtx, 440, 440, boilSeed, 0.85 + 0.15 * u);
        if (u > 0.62) captionEl.style.opacity = '1';
        if (u >= 1) {
          phase = 'hold';
          phaseStartNow = now;
        }
        rafId = requestAnimationFrame(step);
      } else if (phase === 'hold') {
        const wob = Math.sin(phaseTime * 3.6) * 4.2;
        const bob = Math.sin(phaseTime * 2.8) * 5.0;
        const pulse = 1 + Math.sin(phaseTime * 4.5) * 0.035;
        flyerEl.style.transform = `translate(${cx}px, ${cy + bob}px) scale(${pulse}) rotate(${wob}deg)`;
        raysCanvas.style.opacity = '1';
        captionEl.style.opacity = '1';
        drawHandDrawnRays(raysCtx, 440, 440, boilSeed, 1 + Math.sin(phaseTime * 3.2) * 0.04);

        if (!holdForever && phaseTime >= holdSec) {
          phase = 'flyToBag';
          phaseStartNow = now;
          sfx.bagZip();
        }
        rafId = requestAnimationFrame(step);
      } else if (phase === 'flyToBag') {
        const u = Math.min(1, phaseTime / 0.56);
        const ease = u * u * (3 - 2 * u);
        const rect = bagBtn.getBoundingClientRect();
        const bx = rect.left + rect.width / 2;
        const by = rect.top + rect.height / 2;
        // 抛物线先微微上扬再滑入右下角背包口
        const ctrlX = cx + (bx - cx) * 0.35;
        const ctrlY = Math.min(cy, by) - 90;
        const omt = 1 - ease;
        const x = omt * omt * cx + 2 * omt * ease * ctrlX + ease * ease * bx;
        const y = omt * omt * cy + 2 * omt * ease * ctrlY + ease * ease * by;
        const scl = Math.max(0.12, 1 - ease * 0.88);
        const rot = ease * 26;

        flyerEl.style.transform = `translate(${x}px, ${y}px) scale(${scl}) rotate(${rot}deg)`;
        raysCanvas.style.opacity = String(Math.max(0, 1 - u * 2.2));
        captionEl.style.opacity = String(Math.max(0, 1 - u * 3.0));
        backdropEl.style.opacity = String(Math.max(0, 1 - u * 1.4));

        if (u < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          finalize(false);
        }
      }
    }

    step(phaseStartNow);
  }

  // 1) 更衣室 9 号球衣收包动效
  function playJerseyShowcase({ startScreenX, startScreenY, holdForever = false, onComplete } = {}) {
    playItemShowcase({
      canvas: jerseyCanvas,
      title: '获得「小将蓝白条纹球衣」！',
      subtitle: '点击任意处收入小背包',
      startScreenX,
      startScreenY,
      holdSec: 1.60,
      holdForever,
      onFlyFinish: () => {
        playerStore.collectItem({
          id: 'jersey_no9',
          name: '9号蓝白条纹战袍',
          category: 'jersey',
        }).then(() => refreshBagIcon());
      },
      onComplete,
    });
  }

  function playTrophyShowcase({ startScreenX, startScreenY, holdForever = false, onComplete } = {}) {
    playItemShowcase({
      canvas: trophyCanvas,
      title: '获得「2014级意大利冠军奖杯」！',
      subtitle: '已收藏到小背包',
      startScreenX,
      startScreenY,
      holdSec: 1.40,
      holdForever,
      onComplete,
    });
  }

  async function playScarfShowcase({ startScreenX, startScreenY, holdForever = false, grantedTicket = true, onComplete } = {}) {
    const img = realScarfImg || await loadCachedImage(ITALY_SCARF_IMAGE_URL);
    if (img) {
      realScarfImg = img;
      scarfDataURL = makeScarfSlotThumbDataURL(img);
    }
    const scarfCanvas = makeHandDrawnScarfCanvas(360, img);
    playItemShowcase({
      canvas: scarfCanvas,
      title: '获得「2014级意大利夺冠围巾」！',
      subtitle: grantedTicket ? '已收藏到小背包 · 获赠抽卡券 +1' : '已收藏到小背包',
      startScreenX,
      startScreenY,
      holdSec: 1.60,
      holdForever,
      onComplete,
    });
  }

  // 3) 十周年大事记星星徽章收包动效
  function playStarShowcase({ year = '2017', title = '梦想启航', count = 1, grantedTicket = false, startScreenX, startScreenY, holdForever = false, onComplete } = {}) {
    const starCanvas = makeHandDrawnStarCanvas(year, 360);
    const sub = grantedTicket
      ? `⭐ 大事记星章 ${count}/8 · 获赠抽卡券 +1 🎟️`
      : `⭐ 大事记星章 ${count}/8 · 点击收入小背包`;
    playItemShowcase({
      canvas: starCanvas,
      title: `获得「${year}·${title} 星章」！`,
      subtitle: sub,
      startScreenX,
      startScreenY,
      holdSec: 1.18,
      holdForever,
      onComplete,
    });
  }

  // 4) 抽卡球星卡收包动效（使用真实抽取到的球星卡面，自动唤起右下角小背包承接！）
  async function playCardShowcase({ card, startScreenX, startScreenY, holdForever = false, onComplete } = {}) {
    const c = card || { name: '吕孟洋', grade: 'SSR · 主角卡', pool: 'mixed', image: './assets/gacha/cards/card_lyumengyang.png' };
    const img = await loadCachedImage(c.image);
    const cardCanvas = makeHandDrawnCardCanvas(img, c, 360);
    playItemShowcase({
      canvas: cardCanvas,
      title: `获得「${c.grade} · ${c.name}」！`,
      subtitle: '已收录入卡册 · 飞入小背包 ✨',
      startScreenX,
      startScreenY,
      holdSec: 1.25,
      holdForever,
      onComplete,
    });
  }

  // 5) 2018 广域星空杯冠军星章收包动效
  function playStarCupShowcase({ startScreenX, startScreenY, holdForever = false, onComplete } = {}) {
    playItemShowcase({
      canvas: makeHandDrawnStarCanvas('2018', 360),
      title: '获得「广域星空杯冠军星章」！',
      subtitle: '2009级小将 · 五战全胜，首夺欧洲冠军 🌟',
      startScreenX,
      startScreenY,
      holdSec: 1.25,
      holdForever,
      onComplete,
    });
  }

  // 6) 2026 西班牙萨洛冲浪杯冠军奖章收包动效
  function playSurfShowcase({ startScreenX, startScreenY, holdForever = false, onComplete } = {}) {
    playItemShowcase({
      canvas: surfMedalArt(),
      title: '获得「西班牙冲浪杯冠军奖章」！',
      subtitle: '2014级女足小将 · 萨洛点球大战 5:3 夺冠 🌊',
      startScreenX,
      startScreenY,
      holdSec: 1.25,
      holdForever,
      onComplete,
    });
  }

  // 7) 抽卡券获取飞入左下角「抽卡」按钮的显眼提示动效（仅首次发放时调用）
  function playTicketGain({ count = 1, label = '', startScreenX, startScreenY } = {}) {
    refreshBagIcon();
    const targetRect = gachaBtnEl.getBoundingClientRect();
    const endX = targetRect.width > 0 ? targetRect.left + targetRect.width * 0.5 : 56;
    const endY = targetRect.height > 0 ? targetRect.top + targetRect.height * 0.45 : window.innerHeight - 60;
    const sx = typeof startScreenX === 'number' && Number.isFinite(startScreenX) ? startScreenX : window.innerWidth * 0.5;
    const sy = typeof startScreenY === 'number' && Number.isFinite(startScreenY) ? startScreenY : window.innerHeight * 0.42;

    const token = document.createElement('div');
    token.className = 'ticket-fly-token';
    token.textContent = `+${count} 张抽卡券`;
    token.style.left = `${sx}px`;
    token.style.top = `${sy}px`;
    document.body.appendChild(token);

    const ctrlX = (sx + endX) * 0.5 + (sx > endX ? -48 : 48);
    const ctrlY = Math.min(sy, endY) - 70;
    const startMs = performance.now();
    const durMs = 620;

    function tick(now) {
      const t = Math.min(1, (now - startMs) / durMs);
      const ease = 1 - Math.pow(1 - t, 3);
      const omt = 1 - ease;
      const x = omt * omt * sx + 2 * omt * ease * ctrlX + ease * ease * endX;
      const y = omt * omt * sy + 2 * omt * ease * ctrlY + ease * ease * endY;
      const sc = t < 0.25 ? 0.9 + t * 0.8 : Math.max(0.55, 1.1 - (t - 0.25) * 0.6);
      token.style.left = `${x}px`;
      token.style.top = `${y}px`;
      token.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(3)})`;
      token.style.opacity = String(t > 0.86 ? (1 - t) / 0.14 : 1);
      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        token.remove();
        refreshBagIcon();
        gachaBtnEl.classList.remove('ticket-gain-pulse');
        void gachaBtnEl.offsetWidth;
        gachaBtnEl.classList.add('ticket-gain-pulse');

        document.querySelectorAll('.ticket-gain-toast').forEach((el) => el.remove());
        const toast = document.createElement('div');
        toast.className = 'ticket-gain-toast';
        const r = gachaBtnEl.getBoundingClientRect();
        toast.style.left = `${Math.max(14, r.left || 18)}px`;
        toast.style.bottom = `${Math.max(110, window.innerHeight - (r.top || window.innerHeight - 104) + 12)}px`;
        toast.innerHTML = `<span style="color:#B63E26;font-weight:800;">抽卡券 +${count} 张</span>${label ? `<span style="color:#6E5A44;font-weight:600">· ${label}</span>` : ''}`;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2200);
      }
    }
    requestAnimationFrame(tick);
  }

  return {
    setVisible(v) {
      bagDesiredVisible = !!v;
      if (v && restoreBagTimer) {
        clearTimeout(restoreBagTimer);
        restoreBagTimer = null;
      }
      if (!busy) {
        bagBtn.classList.toggle('visible', v);
        bagBtn.style.zIndex = '';
      }
      dribbleBtn.classList.toggle('visible', v);
      swapBtn.classList.toggle('visible', v);
      leftDock.classList.toggle('visible', v);
    },
    setDribbleState,
    setActiveCharacterIcon,
    async openNotebook() {
      if (!realScarfImg) {
        const img = await loadCachedImage(ITALY_SCARF_IMAGE_URL);
        if (img) {
          realScarfImg = img;
          scarfDataURL = makeScarfSlotThumbDataURL(img);
        }
      }
      renderBagSlots();
      modal.classList.add('open');
    },
    refreshBagIcon,
    playJerseyShowcase,
    playTrophyShowcase,
    playScarfShowcase,
    playStarShowcase,
    playStarCupShowcase,
    playSurfShowcase,
    playCardShowcase,
    playTicketGain,
    isBusy() { return busy || modal.classList.contains('open'); },
  };
}
