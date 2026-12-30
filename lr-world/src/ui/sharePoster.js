// 纪念票的预览与下载共用同一个 PNG。装饰按需解码，切换幅面不再截取 WebGL。
import { ACTIVE_DISPLAY_FONT } from '../config/fontTheme.js';
import { encodeQRMatrix } from '../services/qrCode.js';
import rabbit from './shareAnimals/rabbit.webp';
import lion from './shareAnimals/lion.webp';
import panda from './shareAnimals/panda.webp';
import guide from '../parkUI/guide.webp';
import cards from '../parkUI/collected.webp';
import star from '../parkUI/star.webp';
import ball from '../parkUI/football.webp';

const ink = '#533424';
const pine = '#186954';
const coral = '#e15c43';
const cream = '#fffaf0';
const gold = '#ffbd37';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// 沿素材实际透明轮廓加白边。只在首次打开时生成一次，不需要另外的描边贴图。
function sticker(img) {
  const c = canvas(img.width + 24, img.height + 24);
  const p = c.getContext('2d');
  for (let i = 0; i < 16; i++) {
    const angle = Math.PI * i / 8;
    p.drawImage(img, 12 + 10 * Math.cos(angle), 12 + 10 * Math.sin(angle));
  }
  p.globalCompositeOperation = 'source-in';
  p.fillStyle = '#fffefa';
  p.fillRect(0, 0, c.width, c.height);
  p.globalCompositeOperation = 'source-over';
  p.drawImage(img, 12, 12);
  return c;
}

let loading;
export function loadPosterArt() {
  if (!loading) {
    const assets = { rabbit, lion, panda, guide, cards, star, ball };
    const images = Object.entries(assets).map(async ([key, src]) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return [key, [rabbit, lion, panda].includes(src) ? sticker(img) : img];
    });
    const fontSpec = '800 36px ' + ACTIVE_DISPLAY_FONT;
    const font = document.fonts?.check?.(fontSpec, '中国足球小将')
      ? Promise.resolve()
      : document.fonts?.load(fontSpec, '中国足球小将').catch(() => {});
    loading = Promise.all([Promise.all(images), font]).then(([pairs]) => Object.fromEntries(pairs))
      .catch(err => { loading = null; throw err; });
  }
  return loading;
}

function line(p, x, y, endX, endY, color, width, dash = []) {
  p.save();
  p.lineCap = 'round';
  p.strokeStyle = color;
  p.lineWidth = width;
  p.setLineDash(dash);
  p.beginPath();
  p.moveTo(x, y);
  p.lineTo(endX, endY);
  p.stroke();
  p.restore();
}

function box(p, x, y, w, h, r, fill, border, weight = 2) {
  p.beginPath();
  p.roundRect(x, y, w, h, r);
  if (fill) {
    p.fillStyle = fill;
    p.fill();
  }
  if (border) {
    p.strokeStyle = border;
    p.lineWidth = weight;
    p.stroke();
  }
}

function label(p, text, x, y, size, color, width, align = 'left') {
  p.fillStyle = color;
  p.font = '800 ' + size + 'px ' + ACTIVE_DISPLAY_FONT;
  p.textAlign = align;
  p.textBaseline = 'middle';
  p.fillText(text, x, y, width);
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
  p.globalAlpha = 0.9;
  box(p, -76, -18, 152, 36, 3, '#ffd261');
  p.clip();
  for (let i = -85; i <= 80; i += 19) line(p, i, -20, i - 18, 20, '#fff0b8', 7);
  p.restore();
}

// 手账底纸和票根。横向将整条票根移到右侧，正文和二维码都保持正向。
function paper(p, wide, seam) {
  const { width: w, height: h } = p.canvas;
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
  const shape = new Path2D();
  shape.roundRect(28, 28, w - 56, h - 56, 48);
  const holes = wide ? [[seam, 28], [seam, h - 28]] : [[28, seam], [w - 28, seam]];
  for (const [x, y] of holes) {
    shape.moveTo(x + 26, y);
    shape.arc(x, y, 26, 0, 2 * Math.PI, true);
  }
  p.save();
  p.beginPath();
  p.rect(28, 28, w - 56, h - 56);
  p.clip();
  p.fillStyle = cream;
  p.fill(shape);
  p.clip(shape);
  p.fillStyle = '#ffedc9';
  p.fillRect(wide ? seam : 0, wide ? 0 : seam, w, h);
  p.strokeStyle = '#fffef9';
  p.lineWidth = 15;
  p.stroke(shape);
  p.setLineDash([10, 9]);
  box(p, 47, 47, w - 94, h - 94, 35, null, '#e5c593', 2.5);
  p.restore();
  if (wide) line(p, seam, 64, seam, h - 64, '#cd9864', 4, [8, 14]);
  else line(p, 64, seam, w - 64, seam, '#cd9864', 4, [8, 14]);
}

function header(p, art, stats, wide, top, center) {
  const x = 88;
  box(p, x, 68, 304, 47, 23, coral);
  label(p, '十周年限定探索海报', x + 152, 92, 29, '#fffef7', 274, 'center');
  if (!wide) label(p, stats.dateLabel, 425, 92, 28, '#946d4c', 200);
  const size = wide ? 68 : 79;
  const y = wide ? 159 : 175;
  line(p, x + 4, y + size * .41, x + size * 5.95, y + size * .35, '#ffdc73', 17);
  label(p, '中国足球小将', x, y, size, ink, size * 6.1);
  stamp(p, art.ball, x + size * 6.55, y - 3, size * .86, .2);
  label(p, '3D 探索乐园 · 我的打卡纪念', x + 2, top - 51, wide ? 32 : 35, pine, 519);
  const bunnyX = center * 2 - 192;
  stamp(p, art.rabbit, bunnyX, top - 94, wide ? 255 : 282, .09);
  line(p, bunnyX + 98, top - 157, bunnyX + 115, top - 181, gold, 10);
  line(p, bunnyX + 112, top - 140, bunnyX + 137, top - 152, gold, 10);
}

function photo(p, frame, art, labelText, center, top, bottom) {
  const x = 73, w = (center - x) * 2, h = bottom - top;
  const { canvas: src, focus } = frame;
  // 按当前画面等比铺满（不做拉镜头/额外放大），仅将裁切窗口锚向人物所在区域。
  const scale = Math.max(w / src.width, h / src.height);
  const sw = w / scale, sh = h / scale;
  const sx = Math.max(0, Math.min(src.width - sw, src.width * focus.x - sw / 2));
  const sy = Math.max(0, Math.min(src.height - sh, src.height * focus.y - sh / 2));
  box(p, x - 6, top - 5, w + 12, h + 16, 35, '#e2c69c');
  p.save();
  box(p, x, top, w, h, 30, '#e1eedc');
  p.clip();
  if (frame.flipY) {
    p.translate(0, top + bottom);
    p.scale(1, -1);
  }
  p.drawImage(src, sx, frame.flipY ? src.height - sy - sh : sy, sw, sh, x, top, w, h);
  p.restore();
  box(p, x, top, w, h, 30, null, 'white', 10);
  tape(p, x + 40, top + 15, -.36);

  // 两只小将从照片下沿探头，爪子搭在白边上，留出中间的位置章。
  const animals = [
    [art.lion, x + 92, -.16, '#613f22', '#ffda83'],
    [art.panda, x + w - 78, .13, '#171719', '#464447'],
  ];
  for (const [img, cx, angle, outline, fur] of animals) {
    p.save();
    p.beginPath();
    p.rect(0, 0, center * 2, bottom + 4);
    p.clip();
    stamp(p, img, cx, bottom - 61, 189, angle);
    p.restore();
    for (const offset of [-50, 43]) {
      p.save();
      p.translate(cx + offset, bottom - 5);
      p.rotate(-Math.sign(offset) * .19);
      p.beginPath();
      p.ellipse(0, 0, 23, 19, 0, 0, 2 * Math.PI);
      p.strokeStyle = '#fffefa';
      p.lineWidth = 15;
      p.stroke();
      p.fillStyle = fur;
      p.fill();
      p.strokeStyle = outline;
      p.lineWidth = 6;
      p.stroke();
      for (const toe of [-6, 6]) line(p, toe, 10, toe, 16, outline, 4);
      p.restore();
    }
  }
  p.font = '800 31px ' + ACTIVE_DISPLAY_FONT;
  const title = '当前位置 · ' + labelText;
  const tag = Math.min(431, p.measureText(title).width + 65);
  box(p, center - tag / 2, bottom - 36, tag, 72, 36, pine, '#fffefd', 7);
  label(p, title, center, bottom, 31, '#fffefa', tag - 40, 'center');
}

function record(p, art, stats, center, y) {
  const items = [
    [art.guide, stats.visited + '/' + stats.totalStages, '已探索展区', '#247964'],
    [art.cards, stats.cards + '/' + stats.totalCards, '收集球星卡', '#ce523b'],
    [art.star, stats.souvenirs + ' 件', '纪念物 / 星章', '#b56b11'],
  ];
  const gap = (center - 67) * 2 / 3;
  items.forEach(([img, count, title, color], i) => {
    const x = center + (i - 1) * gap;
    if (i) line(p, x - gap / 2, y - 43, x - gap / 2, y + 43, '#dfbc87', 3, [6, 10]);
    stamp(p, img, x - 68, y - 23, 62, -.09);
    label(p, count, x + 31, y - 22, 48, color, 136, 'center');
    label(p, title, x, y + 35, 31, ink, 225, 'center');
  });
}

function invitation(p, art, stats, qr, wide) {
  const x = wide ? 1200 : 95;
  const y = wide ? 526 : 1055;
  const align = wide ? 'center' : 'left';
  const title = stats.playerName ? stats.playerName + ' 的专属邀请' : '邀你一起走进 3D 球场';
  if (wide) label(p, stats.dateLabel, x, 121, 33, pine, 317, 'center');
  if (stats.playerName && Array.from(stats.playerName).length > (wide ? 6 : 8)) {
    label(p, stats.playerName, x, y - 14, wide ? 27 : 31, ink, wide ? 346 : 505, align);
    label(p, '的专属邀请', x, y + 21, 27, pine, 300, align);
  } else {
    label(p, title, x, y, wide ? 32 : 40, ink, wide ? 346 : 505, align);
  }
  label(p, '扫码直达乐园，重温', x, y + 61, 30, '#805537', 353, align);
  label(p, '2034杯与远征传奇时刻', x, y + 107, 30, '#805537', 353, align);
  if (stats.serialNo) {
    const mid = wide ? x : x + 151;
    box(p, mid - 151, y + 151, 302, 55, 28, pine);
    label(p, '编号 ' + stats.serialNo, mid, y + 179, 28, 'white', 266, 'center');
  }
  // 按整像素绘制，四周至少留出 4 个模块的静区。
  const cx = wide ? x : 750, cy = wide ? 321 : 1140;
  const size = wide ? 288 : 224;
  p.save();
  p.setLineDash([7, 8]);
  box(p, cx - size / 2 - 5, cy - size / 2 - 5, size + 10, size + 10, 23, '#fff', '#df9554', 4);
  p.restore();
  const unit = Math.floor(size / (qr.size + 8));
  const start = Math.round(qr.size * unit / 2);
  p.fillStyle = '#27332b';
  qr.modules.forEach((row, j) => row.forEach((dot, i) => {
    if (dot) p.fillRect(cx - start + i * unit, cy - start + j * unit, unit, unit);
  }));
  if (wide) {
    p.save();
    p.strokeStyle = coral;
    p.lineWidth = 6;
    p.lineCap = 'round';
    p.setLineDash([8, 13]);
    p.stroke(new Path2D('M 1060 849 Q 1158 755 1181 808 C 1198 865 1105 833 1170 829 Q 1233 835 1275 806'));
    p.restore();
    stamp(p, art.ball, 1312, 799, 78, -.26);
  } else {
    // 手绘弧线把视线从邀请语带到二维码。
    const arrow = new Path2D('M 453 1172 Q 523 1237 586 1132 M 552 1140 L 589 1127 L 593 1167');
    p.strokeStyle = coral;
    p.lineCap = p.lineJoin = 'round';
    p.lineWidth = 9;
    p.stroke(arrow);
  }
}

export function renderPosterCanvas({ frame, art, stats, url, wide }) {
  const out = wide ? canvas(1440, 960) : canvas(960, 1320);
  const p = out.getContext('2d');
  p.imageSmoothingQuality = 'high';
  const center = wide ? 503 : 480;
  const top = wide ? 264 : 304;
  const bottom = wide ? 717 : 788;
  paper(p, wide, wide ? 978 : 998);
  header(p, art, stats, wide, top, center);
  photo(p, frame, art, stats.stageLabel, center, top, bottom);
  record(p, art, stats, center, wide ? 834 : 901);
  invitation(p, art, stats, encodeQRMatrix(url), wide);
  return out;
}

export function encodePosterPng(out) {
  return new Promise((resolve, reject) => {
    out.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png');
  });
}

export function composePoster(opts) {
  return encodePosterPng(renderPosterCanvas(opts));
}

