// 南门票根亭专属纪念票合成器（固定横向锯齿票根版式：左侧门口合影与可爱小将 + 右侧专属编号副券与二维码）
import { ACTIVE_DISPLAY_FONT } from '../config/fontTheme.js';
import { encodeQRMatrix } from '../services/qrCode.js';
import { encodePosterPng, loadPosterArt } from './sharePoster.js';

export { encodePosterPng, loadPosterArt };

const INK = '#533424';
const PINE = '#186954';
const CORAL = '#d9533f';
const CREAM = '#fffaf0';
const STUB = '#ffebc4';
const GOLD = '#ffbd37';
const STAMP_RED = '#c94438';

export const TICKET_W = 1560;
export const TICKET_H = 740;
const SEAM_X = 1034;

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function line(p, x1, y1, x2, y2, color, width, dash = []) {
  p.save();
  p.lineCap = 'round';
  p.strokeStyle = color;
  p.lineWidth = width;
  p.setLineDash(dash);
  p.beginPath();
  p.moveTo(x1, y1);
  p.lineTo(x2, y2);
  p.stroke();
  p.restore();
}

function box(p, x, y, w, h, r, fill, border, weight = 2) {
  p.beginPath();
  p.roundRect(x, y, w, h, r);
  if (fill) { p.fillStyle = fill; p.fill(); }
  if (border) { p.strokeStyle = border; p.lineWidth = weight; p.stroke(); }
}

function textLabel(p, text, x, y, size, color, maxW, align = 'left', weight = '800') {
  p.fillStyle = color;
  p.font = `${weight} ${size}px ${ACTIVE_DISPLAY_FONT}`;
  p.textAlign = align;
  p.textBaseline = 'middle';
  if (maxW) p.fillText(text, x, y, maxW);
  else p.fillText(text, x, y);
}

function stamp(p, img, x, y, width, angle = 0) {
  const h = width * img.height / img.width;
  p.save();
  p.translate(x, y);
  p.rotate(angle);
  p.drawImage(img, -width / 2, -h / 2, width, h);
  p.restore();
}

function tape(p, x, y, angle) {
  p.save();
  p.translate(x, y);
  p.rotate(angle);
  p.globalAlpha = 0.92;
  box(p, -74, -17, 148, 34, 3, '#ffd261');
  p.clip();
  for (let i = -85; i <= 80; i += 19) line(p, i, -20, i - 18, 20, '#fff0b8', 7);
  p.restore();
}

// 连续锯齿左右齿孔边 + 上下撕票半圆缺口的真实票根轮廓
function buildSerratedTicketPath(w, h, seamX) {
  const padX = 44;
  const padY = 34;
  const r = 18;
  const notchR = 27;
  const toothDepth = 15;
  const bodyTop = padY;
  const bodyBot = h - padY;
  const leftX = padX;
  const rightX = w - padX;
  const straightTop = bodyTop + r;
  const straightBot = bodyBot - r;
  const teeth = 21;
  const step = (straightBot - straightTop) / teeth;

  const path = new Path2D();
  path.moveTo(leftX + r, bodyTop);
  // 顶边（在副券撕线处凹入半圆缺口）
  path.lineTo(seamX - notchR, bodyTop);
  path.arc(seamX, bodyTop, notchR, Math.PI, 0, true);
  path.lineTo(rightX - r, bodyTop);
  path.quadraticCurveTo(rightX, bodyTop, rightX, straightTop);
  // 右侧锯齿边（向外/向内咬合出清晰锯齿）
  for (let i = 0; i < teeth; i++) {
    const y0 = straightTop + i * step;
    const ym = y0 + step * 0.5;
    const y1 = y0 + step;
    path.lineTo(rightX - toothDepth, ym);
    path.lineTo(rightX, y1);
  }
  path.quadraticCurveTo(rightX, bodyBot, rightX - r, bodyBot);
  // 底边（在副券撕线处凹入半圆缺口）
  path.lineTo(seamX + notchR, bodyBot);
  path.arc(seamX, bodyBot, notchR, 0, Math.PI, true);
  path.lineTo(leftX + r, bodyBot);
  path.quadraticCurveTo(leftX, bodyBot, leftX, straightBot);
  // 左侧锯齿边
  for (let i = teeth - 1; i >= 0; i--) {
    const y0 = straightTop + i * step;
    const ym = y0 + step * 0.5;
    path.lineTo(leftX + toothDepth, ym);
    path.lineTo(leftX, y0);
  }
  path.quadraticCurveTo(leftX, bodyTop, leftX + r, bodyTop);
  path.closePath();
  return path;
}

function drawPaper(p, w, h) {
  // 外层薄荷手账方格底纸，衬托白色锯齿票根轮廓
  p.fillStyle = '#92d4bb';
  p.fillRect(0, 0, w, h);
  p.save();
  p.strokeStyle = '#b8e5ce';
  p.lineWidth = 2;
  p.beginPath();
  for (let i = 0; i < w; i += 32) { p.moveTo(i, 0); p.lineTo(i, h); }
  for (let i = 0; i < h; i += 32) { p.moveTo(0, i); p.lineTo(w, i); }
  p.stroke();
  p.restore();

  const shape = buildSerratedTicketPath(w, h, SEAM_X);

  // 柔和实体纸张投影
  p.save();
  p.shadowColor = 'rgba(41, 82, 66, 0.28)';
  p.shadowBlur = 22;
  p.shadowOffsetX = 0;
  p.shadowOffsetY = 9;
  p.fillStyle = CREAM;
  p.fill(shape);
  p.restore();

  // 票面主体与右侧温暖副券双色分区的锯齿纸张
  p.save();
  p.clip(shape);
  p.fillStyle = CREAM;
  p.fillRect(0, 0, SEAM_X, h);
  p.fillStyle = STUB;
  p.fillRect(SEAM_X, 0, w - SEAM_X, h);

  // 副券斜向轻微手账纹理（严格裁剪在右侧副券区域，左主票保持纯净奶油底）
  p.save();
  p.beginPath();
  p.rect(SEAM_X, 0, w - SEAM_X, h);
  p.clip();
  p.strokeStyle = 'rgba(222, 174, 102, 0.17)';
  p.lineWidth = 10;
  for (let x = SEAM_X - 180; x < w + 60; x += 42) {
    p.beginPath();
    p.moveTo(x, h);
    p.lineTo(x + h * 0.42, 0);
    p.stroke();
  }
  p.restore();

  // 左侧内圈细虚线压痕
  p.setLineDash([10, 9]);
  box(p, 78, 56, SEAM_X - 102, h - 112, 24, null, '#e6c695', 2.5);
  // 右侧副券内圈细虚线压痕
  box(p, SEAM_X + 24, 56, w - SEAM_X - 102, h - 112, 24, null, '#dfb074', 2.5);
  p.restore();

  // 清晰白边模切描边，增强锯齿立体感
  p.save();
  p.strokeStyle = '#fffef9';
  p.lineWidth = 7;
  p.lineJoin = 'round';
  p.stroke(shape);
  p.strokeStyle = '#d9b583';
  p.lineWidth = 1.8;
  p.stroke(shape);
  p.restore();

  // 中央撕票打孔虚线
  line(p, SEAM_X, 74, SEAM_X, h - 74, '#c98e55', 4.5, [10, 14]);
}

function drawHeader(p, art) {
  const x = 102;
  box(p, x, 72, 286, 44, 22, CORAL);
  textLabel(p, '十周年限定入园纪念票', x + 143, 94, 25, '#fffef7', 258, 'center');

  const y = 149;
  line(p, x + 2, y + 25, x + 394, y + 21, '#ffdc73', 15);
  textLabel(p, '中国足球小将', x, y, 60, INK, 410, 'left');
  stamp(p, art.ball, x + 412, y - 2, 52, 0.18);
  textLabel(p, '欢迎来到小将乐园 · 南门专属票根', x + 2, 193, 25, PINE, 560, 'left');

  // 兔子举 MVP 牌互动贴纸
  const bx = 868;
  stamp(p, art.rabbit, bx, 134, 212, 0.08);
  line(p, bx + 84, 82, bx + 98, 60, GOLD, 8);
  line(p, bx + 95, 98, bx + 118, 86, GOLD, 8);
}

function drawGatePhoto(p, frame, art) {
  const x = 96;
  const top = 222;
  const w = 886;
  const h = 404;
  const bottom = top + h;
  const center = x + w / 2;

  box(p, x - 6, top - 5, w + 12, h + 15, 30, '#e2c69c');
  p.save();
  box(p, x, top, w, h, 26, '#e3f0df');
  p.clip();

  if (frame?.canvas) {
    const src = frame.canvas;
    const fx = frame.focus?.x ?? 0.5;
    const fy = frame.focus?.y ?? 0.5;
    const scale = Math.max(w / src.width, h / src.height);
    const sw = w / scale;
    const sh = h / scale;
    const sx = Math.max(0, Math.min(src.width - sw, src.width * fx - sw / 2));
    const sy = Math.max(0, Math.min(src.height - sh, src.height * fy - sh / 2));
    if (frame.flipY) {
      p.translate(0, top + bottom);
      p.scale(1, -1);
      p.drawImage(src, sx, src.height - sy - sh, sw, sh, x, top, w, h);
    } else {
      p.drawImage(src, sx, sy, sw, sh, x, top, w, h);
    }
  }
  p.restore();

  box(p, x, top, w, h, 26, null, '#ffffff', 10);
  tape(p, x + 52, top + 11, -0.28);

  // 狮子与熊猫贴在相框下沿探头互动
  const animals = [
    [art.lion, x + 90, -0.14, '#613f22', '#ffda83'],
    [art.panda, x + w - 82, 0.13, '#171719', '#464447'],
  ];
  for (const [img, cx, angle, outline, fur] of animals) {
    p.save();
    p.beginPath();
    p.rect(0, 0, SEAM_X, bottom + 6);
    p.clip();
    stamp(p, img, cx, bottom - 56, 174, angle);
    p.restore();
    for (const offset of [-46, 40]) {
      p.save();
      p.translate(cx + offset, bottom - 4);
      p.rotate(-Math.sign(offset) * 0.18);
      p.beginPath();
      p.ellipse(0, 0, 21, 17, 0, 0, 2 * Math.PI);
      p.strokeStyle = '#fffefa';
      p.lineWidth = 14;
      p.stroke();
      p.fillStyle = fur;
      p.fill();
      p.strokeStyle = outline;
      p.lineWidth = 5.5;
      p.stroke();
      for (const toe of [-5, 5]) line(p, toe, 9, toe, 15, outline, 3.8);
      p.restore();
    }
  }

  // 底部简洁门口铭牌胶囊
  const pillText = '南门检票口 · 欢迎入园';
  p.font = `800 26px ${ACTIVE_DISPLAY_FONT}`;
  const pillW = Math.min(390, p.measureText(pillText).width + 58);
  box(p, center - pillW / 2, bottom - 28, pillW, 56, 28, PINE, '#fffefd', 6);
  textLabel(p, pillText, center, bottom, 26, '#fffefa', pillW - 36, 'center');

  // 底部轻量票券注脚（稳居内框虚线上方，留白充足不压线）
  textLabel(p, 'ADMIT ONE  ·  凭专属编号畅游十周年 3D 探索乐园', center, 667, 20, '#8c6543', 760, 'center', '700');
}

function drawBarcode(p, cx, y, w, h, seedText) {
  const digits = String(seedText || '001024').replace(/\D/g, '') || '001024';
  const bars = [];
  let hash = 2166136261;
  for (const ch of digits) {
    hash ^= ch.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  const totalUnits = 64;
  for (let i = 0; i < totalUnits; i++) {
    const bit = ((hash >>> (i % 24)) ^ (i * 7 + Number(digits[i % digits.length]))) & 3;
    const draw = i < 2 || i >= totalUnits - 2 || (i > 3 && i < totalUnits - 4 && bit !== 0);
    bars.push({ draw, thin: bit === 1 });
  }
  const uw = w / totalUnits;
  p.fillStyle = '#533424';
  bars.forEach((b, i) => {
    if (!b.draw) return;
    const bw = b.thin ? uw * 0.56 : uw * 0.88;
    p.fillRect(cx - w / 2 + i * uw, y, bw, i < 2 || i >= totalUnits - 2 ? h + 4 : h);
  });
}

function drawSerialStub(p, art, stats, qr) {
  const cx = (SEAM_X + TICKET_W - 44) / 2;
  const serialText = stats.serialNo || 'NO.001024';

  // 顶部小票印记 + 日期
  box(p, cx - 102, 74, 204, 38, 19, CORAL);
  textLabel(p, 'ADMIT ONE · 纪念票', cx, 93, 20, '#fffdf7', 184, 'center');
  textLabel(p, stats.dateLabel || '', cx, 136, 25, PINE, 280, 'center');

  // 核心视觉主角：仿票根亭黄铜红字专属编号铭牌
  const cardW = 394;
  const cardH = 152;
  const cardX = cx - cardW / 2;
  const cardY = 166;
  box(p, cardX, cardY + 5, cardW, cardH, 24, '#e0b16a');
  box(p, cardX, cardY, cardW, cardH, 24, '#fffdf8', '#d99a3f', 4.5);

  p.save();
  p.setLineDash([7, 7]);
  box(p, cardX + 12, cardY + 12, cardW - 24, cardH - 24, 16, null, '#ecc88d', 2);
  p.restore();

  // 四角黄铜铆钉
  [[cardX + 22, cardY + 22], [cardX + cardW - 22, cardY + 22], [cardX + 22, cardY + cardH - 22], [cardX + cardW - 22, cardY + cardH - 22]]
    .forEach(([rx, ry]) => {
      p.beginPath();
      p.arc(rx, ry, 4.5, 0, Math.PI * 2);
      p.fillStyle = '#e5b14c';
      p.fill();
    });

  textLabel(p, '十周年专属入园编号', cx, cardY + 40, 22, '#7d5634', 300, 'center');
  textLabel(p, serialText, cx, cardY + 95, 51, STAMP_RED, 290, 'center');

  // 编号两侧小星星（留出充裕呼吸间距，不贴碰首尾字符）
  stamp(p, art.star, cardX + 34, cardY + 95, 25, -0.18);
  stamp(p, art.star, cardX + cardW - 34, cardY + 95, 25, 0.18);

  // 由专属编号生成的仿真检票条形码
  drawBarcode(p, cx, cardY + cardH + 22, 290, 42, serialText);

  // 二维码区域（保持清晰整像素静区）
  const qrSize = 204;
  const qrY = 496;
  p.save();
  p.setLineDash([7, 8]);
  box(p, cx - qrSize / 2 - 6, qrY - qrSize / 2 - 6, qrSize + 12, qrSize + 12, 22, '#fff', '#df9554', 3.5);
  p.restore();

  const unit = Math.floor(qrSize / (qr.size + 8));
  const half = Math.round(qr.size * unit / 2);
  p.fillStyle = '#27332b';
  qr.modules.forEach((row, j) => row.forEach((dot, i) => {
    if (dot) p.fillRect(cx - half + i * unit, qrY - half + j * unit, unit, unit);
  }));

  textLabel(p, '扫码直达乐园 · 领你的专属票', cx, 636, 23, INK, 370, 'center');

  // 右下角轻盈足球虚线轨迹装饰
  p.save();
  p.strokeStyle = CORAL;
  p.lineWidth = 4.5;
  p.lineCap = 'round';
  p.setLineDash([7, 11]);
  p.stroke(new Path2D(`M ${cx - 110} 678 Q ${cx - 42} 658 ${cx - 10} 672 T ${cx + 66} 672`));
  p.restore();
  stamp(p, art.ball, cx + 96, 669, 44, -0.22);
}

export function renderTicketCanvas({ frame, art, stats, url }) {
  const out = makeCanvas(TICKET_W, TICKET_H);
  const p = out.getContext('2d');
  p.imageSmoothingQuality = 'high';
  drawPaper(p, TICKET_W, TICKET_H);
  drawHeader(p, art);
  drawGatePhoto(p, frame, art);
  drawSerialStub(p, art, stats, encodeQRMatrix(url));
  return out;
}
