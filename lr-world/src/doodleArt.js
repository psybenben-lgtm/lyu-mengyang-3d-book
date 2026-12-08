// ============================================================================
// 手账绘本彩铅 / 水彩蜡笔故事涂鸦与微立面贴纸生成器
// 全部采用不均匀蜡笔排线 + 多次微抖动彩铅叠描 + 纸纹颗粒，杜绝死板矢量块面感
// ============================================================================
import { roughLine, subdivide, crayonGrain, crayonArrowTexture, canvasTexture, rng, FONT } from './textures.js';
import { makeMidfieldDecal } from './turfArt.js';

function crayonFillCircle(ctx, cx, cy, r, rgbStr, alpha = 0.72, seed = 1) {
  const rand = rng(seed);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.lineCap = 'round';
  for (let y = cy - r - 6; y <= cy + r + 6; y += 5.5) {
    ctx.strokeStyle = `rgba(${rgbStr}, ${alpha * (0.65 + rand() * 0.45)})`;
    ctx.lineWidth = 6 + rand() * 4;
    ctx.beginPath();
    ctx.moveTo(cx - r - 8, y + (rand() - 0.5) * 4);
    ctx.lineTo(cx + r + 8, y + (rand() - 0.5) * 5 - 3);
    ctx.stroke();
  }
  ctx.restore();
}

function crayonFillPoly(ctx, pts, rgbStr, alpha = 0.72, seed = 2) {
  const rand = rng(seed);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip();
  ctx.lineCap = 'round';
  for (let y = minY - 8; y <= maxY + 8; y += 6) {
    ctx.strokeStyle = `rgba(${rgbStr}, ${alpha * (0.65 + rand() * 0.42)})`;
    ctx.lineWidth = 6.5 + rand() * 4;
    ctx.beginPath();
    ctx.moveTo(minX - 8, y + 4);
    ctx.lineTo(maxX + 8, y - 4 + (rand() - 0.5) * 5);
    ctx.stroke();
  }
  ctx.restore();
}

function circleRing(cx, cy, r, n = 24) {
  return Array.from({ length: n + 1 }, (_, i) => [
    cx + Math.cos((i / n) * Math.PI * 2) * r,
    cy + Math.sin((i / n) * Math.PI * 2) * r,
  ]);
}

// 1. 十周年小皇冠「10」字足球与橄榄枝涂鸦
export function makeAnniv10Decal() {
  const c = document.createElement('canvas');
  c.width = 420; c.height = 320;
  const ctx = c.getContext('2d');

  // 左右手绘绿叶小花环
  for (const side of [-1, 1]) {
    const arcPts = Array.from({ length: 14 }, (_, i) => {
      const a = Math.PI * 0.5 + side * (0.22 + (i / 13) * 1.95);
      return [210 + Math.cos(a) * 136, 168 + Math.sin(a) * 102];
    });
    roughLine(ctx, arcPts, { color: '#6DA96C', width: 5, passes: 3, seed: side + 10 });
    arcPts.forEach(([lx, ly], idx) => {
      if (idx % 2 === 1 && idx < 12) {
        crayonFillCircle(ctx, lx + side * 12, ly - 4, 11, '132, 194, 132', 0.78, idx + 20);
      }
    });
  }

  // 顶部黄色小皇冠
  const crown = [[162, 96], [172, 52], [195, 76], [210, 42], [225, 76], [248, 52], [258, 96], [162, 96]];
  crayonFillPoly(ctx, crown, '246, 198, 82', 0.88, 31);
  roughLine(ctx, subdivide(crown, 8), { color: '#5A4632', width: 4.5, passes: 3, seed: 32 });

  // 中央手绘蜡笔风「10」
  // 数字「1」：带俏皮小起笔与稳固底横
  const oneHook = subdivide([[134, 146], [154, 126], [154, 218]], 8);
  roughLine(ctx, oneHook, { color: '#DF6450', width: 12, passes: 3, jitter: 1.4, seed: 34 });
  roughLine(ctx, subdivide([[134, 218], [174, 218]], 8), { color: '#DF6450', width: 10, passes: 3, jitter: 1.2, seed: 35 });

  // 数字「0」：饱满圆润的手绘椭圆，内部嵌一颗小足球
  const zeroOval = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return [222 + Math.cos(a) * 34, 172 + Math.sin(a) * 44];
  });
  crayonFillCircle(ctx, 222, 172, 36, '232, 112, 92', 0.28, 36);
  roughLine(ctx, zeroOval, { color: '#DF6450', width: 12, passes: 3, jitter: 1.3, seed: 37 });

  // 右下侧迷你小足球点缀
  crayonFillCircle(ctx, 278, 200, 20, '246, 244, 238', 0.92, 38);
  crayonFillCircle(ctx, 278, 200, 20, '134, 182, 232', 0.36, 39);
  roughLine(ctx, circleRing(278, 200, 20, 18), { color: '#455A78', width: 5, passes: 2, seed: 40 });
  crayonFillCircle(ctx, 278, 200, 7, '72, 76, 84', 0.88, 41);

  crayonGrain(ctx, c.width, c.height, 0.22, 42);
  return { tex: canvasTexture(c), aspect: c.width / c.height };
}

// 2. 苏州奥体手绘纪念球票涂鸦（通往北侧奥体看台）
export function makeTicketDecal() {
  const c = document.createElement('canvas');
  c.width = 420; c.height = 260;
  const ctx = c.getContext('2d');

  const body = [[46, 58], [374, 54], [378, 202], [42, 206]];
  crayonFillPoly(ctx, body, '248, 214, 142', 0.76, 41);
  crayonFillPoly(ctx, [[46, 58], [132, 56], [130, 204], [42, 206]], '228, 102, 86', 0.78, 42);
  roughLine(ctx, subdivide([...body, body[0]], 12), { color: '#4A3F37', width: 5, passes: 3, seed: 43 });
  // 虚线撕票线
  for (let y = 68; y < 198; y += 22) {
    roughLine(ctx, [[132, y], [131, y + 11]], { color: '#4A3F37', width: 4, passes: 2, seed: y });
  }
  // 右侧手绘小看台弧线与三颗小欢呼星
  roughLine(ctx, subdivide([[168, 166], [252, 128], [336, 166]], 10), { color: '#567EB8', width: 6, passes: 3, seed: 45 });
  roughLine(ctx, subdivide([[182, 184], [252, 152], [322, 184]], 10), { color: '#567EB8', width: 5, passes: 3, seed: 46 });
  [[196, 96], [252, 84], [308, 96]].forEach(([sx, sy], i) => {
    crayonFillCircle(ctx, sx, sy, 12, i === 1 ? '236, 98, 82' : '244, 192, 74', 0.88, 50 + i);
  });
  crayonGrain(ctx, c.width, c.height, 0.24, 49);
  return { tex: canvasTexture(c), aspect: c.width / c.height };
}

// 3. 意式披萨角与红金流苏围巾涂鸦（通往右下意大利夺冠角）
export function makePizzaScarfDecal() {
  const c = document.createElement('canvas');
  c.width = 400; c.height = 320;
  const ctx = c.getContext('2d');

  // 披萨三角片
  const slice = [[78, 78], [224, 112], [126, 256]];
  crayonFillPoly(ctx, slice, '248, 210, 114', 0.85, 61);
  roughLine(ctx, subdivide([[72, 74], [228, 108]], 10), { color: '#D99652', width: 14, passes: 3, seed: 62 });
  roughLine(ctx, subdivide([...slice, slice[0]], 10), { color: '#4A3D34', width: 4.8, passes: 3, seed: 63 });
  [[132, 132], [168, 152], [134, 184]].forEach(([px, py], i) => {
    crayonFillCircle(ctx, px, py, 13, '212, 78, 66', 0.88, 64 + i);
  });

  // 右侧飘扬的红黑金小围巾
  const scarf = [[248, 76], [332, 92], [308, 232], [234, 218]];
  crayonFillPoly(ctx, scarf, '208, 72, 64', 0.82, 68);
  roughLine(ctx, [[244, 124], [324, 138]], { color: '#F2C452', width: 9, passes: 3, seed: 69 });
  roughLine(ctx, [[239, 172], [316, 186]], { color: '#3A3D45', width: 9, passes: 3, seed: 70 });
  roughLine(ctx, subdivide([...scarf, scarf[0]], 10), { color: '#3F3732', width: 4.5, passes: 3, seed: 71 });
  // 金色流苏穗
  for (let k = 0; k < 4; k++) {
    const tx = 242 + k * 20;
    roughLine(ctx, [[tx, 222 + k * 3], [tx - 6, 252 + k * 3]], { color: '#E8B242', width: 5, passes: 2, seed: 72 + k });
  }

  crayonGrain(ctx, c.width, c.height, 0.23, 77);
  return { tex: canvasTexture(c), aspect: c.width / c.height };
}

// 4. 雨后小彩虹与爱心创可贴涂鸦（通往左上西班牙黄昏席）
export function makeRainbowBandageDecal() {
  const c = document.createElement('canvas');
  c.width = 420; c.height = 300;
  const ctx = c.getContext('2d');

  // 三色彩虹弯弧
  const cols = [['#E6735C', 112], ['#F4C65D', 94], ['#7DB5E6', 76]];
  cols.forEach(([col, rad], idx) => {
    const arc = Array.from({ length: 21 }, (_, i) => {
      const a = Math.PI + (i / 20) * Math.PI;
      return [176 + Math.cos(a) * rad, 198 + Math.sin(a) * rad];
    });
    roughLine(ctx, arc, { color: col, width: 13, passes: 4, jitter: 1.5, seed: 80 + idx });
  });
  // 两朵软白小云朵压住彩虹脚
  [[74, 202], [278, 202]].forEach(([cx, cy], i) => {
    crayonFillCircle(ctx, cx, cy, 28, '232, 238, 246', 0.9, 85 + i);
    crayonFillCircle(ctx, cx + 22, cy + 4, 22, '232, 238, 246', 0.9, 87 + i);
    roughLine(ctx, circleRing(cx + 8, cy + 2, 30, 16), { color: '#6E7B8B', width: 3.8, passes: 2, seed: 90 + i, alpha: 0.65 });
  });

  // 右侧暖杏色交叉爱心创可贴
  const b1 = [[310, 74], [386, 150], [358, 178], [282, 102]];
  crayonFillPoly(ctx, b1, '244, 196, 152', 0.88, 93);
  roughLine(ctx, subdivide([...b1, b1[0]], 8), { color: '#5A463B', width: 4.2, passes: 3, seed: 94 });
  crayonFillCircle(ctx, 334, 126, 14, '234, 98, 92', 0.9, 95);

  crayonGrain(ctx, c.width, c.height, 0.22, 96);
  return { tex: canvasTexture(c), aspect: c.width / c.height };
}

// 5. 魔法高顶礼帽与三颗蹦跳小星涂鸦（通往正南拉玛西亚拱门）
export function makeMagicHatDecal() {
  const c = document.createElement('canvas');
  c.width = 380; c.height = 340;
  const ctx = c.getContext('2d');

  // 藏青礼帽帽身与帽檐
  const hatTop = [[124, 166], [138, 264], [242, 264], [256, 166]];
  crayonFillPoly(ctx, hatTop, '56, 76, 124', 0.86, 101);
  crayonFillPoly(ctx, [[90, 258], [290, 258], [290, 282], [90, 282]], '56, 76, 124', 0.88, 102);
  roughLine(ctx, [[134, 244], [246, 244]], { color: '#F0BD48', width: 11, passes: 3, seed: 103 });
  roughLine(ctx, subdivide([...hatTop, hatTop[0]], 10), { color: '#2E3546', width: 4.8, passes: 3, seed: 104 });
  roughLine(ctx, subdivide([[86, 268], [294, 268]], 10), { color: '#2E3546', width: 9, passes: 3, seed: 105 });

  // 从礼帽里喷出的三道彩铅弧线与小足球/小金星
  [[190, 156, 122, 74], [190, 156, 192, 54], [190, 156, 264, 78]].forEach(([x0, y0, x1, y1], i) => {
    roughLine(ctx, subdivide([[x0, y0], [(x0 + x1) / 2, y1 + 18], [x1, y1]], 8), {
      color: i === 1 ? '#C84852' : '#5884C6', width: 4.5, passes: 2, seed: 110 + i,
    });
    crayonFillCircle(ctx, x1, y1, 18, i === 1 ? '246, 198, 76' : '244, 242, 236', 0.9, 115 + i);
    roughLine(ctx, circleRing(x1, y1, 18, 16), { color: '#393E48', width: 4, passes: 2, seed: 120 + i });
  });

  crayonGrain(ctx, c.width, c.height, 0.22, 125);
  return { tex: canvasTexture(c), aspect: c.width / c.height };
}

// 6. 绕桩盘带蛇形虚线涂鸦（地面天然带球跑练习场！）
export function makeSlalomDrillDecal() {
  const c = document.createElement('canvas');
  c.width = 560; c.height = 240;
  const ctx = c.getContext('2d');

  // 蛇形彩色粉笔虚线轨迹
  const wave = Array.from({ length: 36 }, (_, i) => {
    const u = i / 35;
    return [48 + u * 464, 122 + Math.sin(u * Math.PI * 3) * 66];
  });
  for (let i = 0; i < wave.length - 1; i += 2) {
    roughLine(ctx, [wave[i], wave[i + 1]], { color: '#78A8DC', width: 6.5, passes: 3, seed: 130 + i });
  }
  // 箭头尖
  roughLine(ctx, [[488, 96], [516, 122], [486, 146]], { color: '#78A8DC', width: 6.5, passes: 3, seed: 170 });

  // 3 只橙色小标志桶
  [[158, 122], [280, 122], [402, 122]].forEach(([cx, cy], idx) => {
    const tri = [[cx, cy - 30], [cx + 24, cy + 22], [cx - 24, cy + 22]];
    crayonFillPoly(ctx, tri, '240, 130, 66', 0.88, 175 + idx);
    roughLine(ctx, [[cx - 12, cy], [cx + 12, cy]], { color: '#FFFDF8', width: 5.5, passes: 2, seed: 180 + idx });
    roughLine(ctx, subdivide([...tri, tri[0]], 8), { color: '#4D3C32', width: 4.2, passes: 3, seed: 185 + idx });
  });

  crayonGrain(ctx, c.width, c.height, 0.22, 190);
  return { tex: canvasTexture(c), aspect: c.width / c.height };
}

// 7. 助威小喇叭与欢快音符涂鸦
export function makeMegaphoneNotesDecal() {
  const c = document.createElement('canvas');
  c.width = 360; c.height = 280;
  const ctx = c.getContext('2d');

  const horn = [[68, 168], [186, 98], [204, 198], [76, 192]];
  crayonFillPoly(ctx, horn, '228, 92, 78', 0.85, 201);
  roughLine(ctx, [[132, 130], [142, 194]], { color: '#FFFDF8', width: 10, passes: 3, seed: 202 });
  roughLine(ctx, subdivide([...horn, horn[0]], 10), { color: '#3F3732', width: 4.8, passes: 3, seed: 203 });
  roughLine(ctx, subdivide([[88, 192], [96, 232], [118, 228], [110, 192]], 6), { color: '#3F3732', width: 4.8, passes: 3, seed: 204 });

  // 音符 ♪ ♫
  [[246, 114, '#5B8EC9'], [304, 152, '#E8A844']].forEach(([nx, ny, col], i) => {
    crayonFillCircle(ctx, nx, ny, 13, i === 0 ? '91, 142, 201' : '232, 168, 68', 0.9, 210 + i);
    roughLine(ctx, [[nx + 11, ny], [nx + 13, ny - 48], [nx + 34, ny - 38]], { color: col, width: 5.5, passes: 3, seed: 215 + i });
  });

  crayonGrain(ctx, c.width, c.height, 0.22, 220);
  return { tex: canvasTexture(c), aspect: c.width / c.height };
}

// 8. 黄色小潜艇与泡泡涂鸦
export function makeSubmarineDecal() {
  const c = document.createElement('canvas');
  c.width = 380; c.height = 280;
  const ctx = c.getContext('2d');

  crayonFillCircle(ctx, 185, 162, 62, '246, 212, 98', 0.86, 231);
  crayonFillCircle(ctx, 225, 162, 54, '246, 212, 98', 0.86, 232);
  // 潜望镜
  roughLine(ctx, subdivide([[196, 102], [196, 58], [224, 58]], 6), { color: '#D99B38', width: 8, passes: 3, seed: 233 });
  // 蓝舷窗
  [162, 206, 248].forEach((wx, i) => {
    crayonFillCircle(ctx, wx, 162, 13, '124, 178, 230', 0.9, 235 + i);
    roughLine(ctx, circleRing(wx, 162, 14, 14), { color: '#4A433B', width: 3.8, passes: 2, seed: 240 + i });
  });
  // 外轮廓与水波小泡泡
  const hull = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return [204 + Math.cos(a) * 86, 162 + Math.sin(a) * 52];
  });
  roughLine(ctx, hull, { color: '#433B34', width: 5, passes: 3, seed: 245 });
  [[92, 138, 10], [72, 112, 7], [96, 94, 6]].forEach(([bx, by, br], i) => {
    roughLine(ctx, circleRing(bx, by, br, 12), { color: '#78AEDB', width: 3.5, passes: 2, seed: 250 + i });
  });

  crayonGrain(ctx, c.width, c.height, 0.22, 255);
  return { tex: canvasTexture(c), aspect: c.width / c.height };
}

// 9. 微立面倒影纸牌：手绘红蓝加油小围巾立牌（自带白纸剪边）
export function makeScarfStandeeTex() {
  const c = document.createElement('canvas');
  c.width = 280; c.height = 320;
  const ctx = c.getContext('2d');

  // 白纸剪贴底衬
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.roundRect(44, 34, 192, 252, 42);
  ctx.fill();

  crayonFillCircle(ctx, 140, 122, 54, '214, 78, 68', 0.88, 261);
  crayonFillPoly(ctx, [[96, 152], [136, 152], [126, 262], [86, 256]], '214, 78, 68', 0.88, 262);
  crayonFillPoly(ctx, [[146, 152], [188, 152], [196, 252], [154, 258]], '64, 96, 156', 0.88, 263);
  crayonFillCircle(ctx, 140, 122, 24, '255, 253, 248', 1.0, 264);
  roughLine(ctx, circleRing(140, 122, 54, 20), { color: '#3E3731', width: 5, passes: 3, seed: 265 });
  roughLine(ctx, subdivide([[96, 156], [86, 256], [126, 262], [136, 166]], 8), { color: '#3E3731', width: 4.8, passes: 3, seed: 266 });
  roughLine(ctx, subdivide([[146, 166], [154, 258], [196, 252], [188, 156]], 8), { color: '#3E3731', width: 4.8, passes: 3, seed: 267 });

  return { tex: canvasTexture(c), aspect: c.width / c.height };
}

// 10. 展馆草地上的手写主标题，沿用彩铅叠描。
export function makeHallGrandTitleDecal() {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 460;
  const ctx = c.getContext('2d');

  // 底部淡彩蜡笔涂抹色块（橄榄绿+暖黄浅浅衬底笔触）
  crayonFillPoly(ctx, [[120, 382], [350, 368], [340, 424], [112, 434]], '172, 186, 138', 0.42, 320);
  crayonFillPoly(ctx, [[360, 392], [560, 380], [552, 432], [352, 442]], '152, 208, 170', 0.42, 321);

  // 两行深绿彩铅手写字。
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `400 108px ${FONT}`;
  const lines = [
    { text: '中国足球小将 ·', x: 495, y: 162 },
    { text: '· 十周年线上展馆', x: 525, y: 298 },
  ];
  lines.forEach((ln, idx) => {
    for (let p = 0; p < 4; p++) {
      ctx.globalAlpha = 0.50 + (p % 2) * 0.24;
      ctx.fillStyle = '#314536';
      ctx.fillText(ln.text, ln.x + (p - 1.5) * 1.5, ln.y + ((p * 5) % 3 - 1) * 1.3);
    }
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#26392C';
    ctx.strokeText(ln.text, ln.x, ln.y);
  });
  ctx.globalAlpha = 1;

  crayonGrain(ctx, c.width, c.height, 0.24, 330);
  return { tex: canvasTexture(c), aspect: c.width / c.height };
}

// 11. 地面导览手绘路标：通往十年大事记起点
export function makeChronicleGuideSignDecal() {
  const c = document.createElement('canvas');
  c.width = 560; c.height = 220;
  const ctx = c.getContext('2d');

  // 珊瑚燕尾小旗图案
  const flagPts = [[58, 56], [156, 56], [136, 94], [156, 132], [58, 132]];
  crayonFillPoly(ctx, flagPts, '232, 134, 114', 0.88, 340);
  roughLine(ctx, subdivide([...flagPts, flagPts[0]], 8), { color: '#4A3B34', width: 4.5, passes: 3, seed: 341 });
  roughLine(ctx, [[56, 44], [56, 176]], { color: '#9E8268', width: 8, passes: 3, seed: 342 });
  crayonFillCircle(ctx, 56, 42, 13, '244, 196, 82', 0.94, 343);

  ctx.font = `400 44px ${FONT}`;
  ctx.fillStyle = '#38322E';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('十周年大事记', 180, 92);
  ctx.font = `400 26px ${FONT}`;
  ctx.fillStyle = '#6E645B';
  ctx.fillText('2017–2026 · 游园集章兑抽卡 ↗', 182, 146);

  crayonGrain(ctx, c.width, c.height, 0.20, 348);
  return { tex: canvasTexture(c), aspect: c.width / c.height };
}

// 12. 地面导览手绘路标：通往球星抽卡孵化台
export function makeGachaGuideSignDecal() {
  const c = document.createElement('canvas');
  c.width = 520; c.height = 210;
  const ctx = c.getContext('2d');

  const card1 = [[62, 54], [126, 46], [138, 148], [74, 156]];
  const card2 = [[88, 48], [154, 58], [140, 160], [74, 150]];
  crayonFillPoly(ctx, card1, '204, 152, 68', 0.85, 351);
  crayonFillPoly(ctx, card2, '228, 102, 86', 0.88, 352);
  roughLine(ctx, subdivide([...card2, card2[0]], 8), { color: '#3E352F', width: 4.5, passes: 3, seed: 353 });

  ctx.font = `400 42px ${FONT}`;
  ctx.fillStyle = '#38322E';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('球星抽卡孵化台', 176, 88);
  ctx.font = `400 25px ${FONT}`;
  ctx.fillStyle = '#7A6B58';
  ctx.fillText('金卡池 & 手绘Q版池 ↘', 178, 140);

  crayonGrain(ctx, c.width, c.height, 0.20, 359);
  return { tex: canvasTexture(c), aspect: c.width / c.height };
}

export function buildSpecialTextureMap(makeTacticsFn, groundArt) {
  return {
    '@arrow_orange': () => ({ tex: crayonArrowTexture('#E87A54'), aspect: 2 }),
    '@arrow_blue':   () => ({ tex: crayonArrowTexture('#6D9AD4'), aspect: 2 }),
    '@arrow_green':  () => ({ tex: crayonArrowTexture('#6EB47C'), aspect: 2 }),
    '@arrow_gold':   () => ({ tex: crayonArrowTexture('#E4AD46'), aspect: 2 }),
    '@arrow_red':    () => ({ tex: crayonArrowTexture('#D96055'), aspect: 2 }),
    '@arrow_purple': () => ({ tex: crayonArrowTexture('#8D7CC4'), aspect: 2 }),
    '@tactics':      () => ({ tex: makeTacticsFn(), aspect: 512 / 380 }),
    '@doodle_anniv10': makeAnniv10Decal,
    '@doodle_ticket':  makeTicketDecal,
    '@doodle_pizza':   makePizzaScarfDecal,
    '@doodle_rainbow': makeRainbowBandageDecal,
    '@doodle_magic':   makeMagicHatDecal,
    '@doodle_slalom':  makeSlalomDrillDecal,
    '@doodle_horn':    makeMegaphoneNotesDecal,
    '@doodle_sub':     makeSubmarineDecal,
    '@stand_scarf':    makeScarfStandeeTex,
    '@hall_title':     makeHallGrandTitleDecal,
    '@chronicle_sign': makeChronicleGuideSignDecal,
    '@gacha_sign':     makeGachaGuideSignDecal,
    '@hub_plaza_ring': () => makeMidfieldDecal(groundArt),
  };
}
