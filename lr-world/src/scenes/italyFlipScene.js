// 九年大事记 / 2026年大事纪 核心互动场景：
// 5月30日 中国足球小将2014级意大利 SIGISMONDI 杯 7战7胜夺冠（孟新艺红衣后空翻 + 纪念围巾收集）
import * as THREE from 'three';
import {
  blobShadowTexture,
  crayonShadowTexture,
  downArrowTexture,
  canvasTexture,
  roughLine,
  subdivide,
  crayonGrain,
  rng,
  FONT,
} from '../textures.js';
import { sfx } from '../audio.js';
import { playerStore } from '../services/playerStore.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

// ==================== 缓动函数 ====================
function easeOutBack(x) {
  const c1 = 1.85, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}
function easeOutElastic(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return Math.pow(2, -9 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
}
function easeOutBounce(x) {
  const n1 = 7.5625, d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}
function easeInOutQuad(x) {
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}
function smoothstep(x) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

// 纯 3D 哑光黏土材质工厂（roughness 0.80~0.86, metalness 0.0，无塑料高光、无粗黑描边）
function clay(hex, rough = 0.83) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: THREE.MathUtils.clamp(rough, 0.80, 0.86),
    metalness: 0.0,
  });
}

// 圆角倒角柔和方块几何体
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
    bevelThickness: rad,
    bevelSize: rad,
    bevelSegments: 3,
    curveSegments: 5,
  });
  geo.center();
  return geo;
}

// ==================== 程序化手绘贴图工厂 ====================

// 1. 不规则「绿 + 暖金」彩铅涂抹草坪底垫（边缘粗糙，自然透出底层方格手账纸）
function makeItalyLawnPadTexture() {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 512;
  const ctx = c.getContext('2d');
  const r = rng(20260530);

  const cx = 384, cy = 262;
  ctx.lineCap = 'round';

  // 先铺柔和绿+暖金彩铅斜向排线，形成不规则椭圆形手绘草坪底垫
  const strokes = 360;
  for (let i = 0; i < strokes; i++) {
    const t = i / strokes;
    const ang = r() * Math.PI * 2;
    const radFactor = Math.sqrt(r());
    const rx = 318 * radFactor;
    const ry = 186 * radFactor;
    const x = cx + Math.cos(ang) * rx;
    const y = cy + Math.sin(ang) * ry;

    // 右侧与前缘偏暖金、中左偏草绿，还原参考图的绿金彩铅混涂质感
    const goldBias = (x - 160) / 520 + (y - 160) / 480 + (r() - 0.5) * 0.45;
    let col;
    if (goldBias > 1.02) {
      col = r() > 0.45 ? 'rgba(229, 202, 120, 0.34)' : 'rgba(218, 186, 98, 0.28)';
    } else if (goldBias > 0.72) {
      col = r() > 0.5 ? 'rgba(176, 206, 134, 0.34)' : 'rgba(226, 204, 126, 0.30)';
    } else {
      col = r() > 0.4 ? 'rgba(146, 198, 136, 0.36)' : 'rgba(128, 186, 124, 0.30)';
    }

    const len = 42 + r() * 76;
    const slope = -0.32 + (r() - 0.5) * 0.14;
    ctx.strokeStyle = col;
    ctx.lineWidth = 7 + r() * 12;
    ctx.beginPath();
    ctx.moveTo(x - len * 0.5, y - len * 0.5 * slope);
    ctx.lineTo(x + len * 0.5, y + len * 0.5 * slope);
    ctx.stroke();

    // 外圈补一笔干涩细彩铅毛边笔触
    if (t > 0.72) {
      ctx.strokeStyle = goldBias > 0.88 ? 'rgba(218, 188, 102, 0.22)' : 'rgba(138, 190, 128, 0.22)';
      ctx.lineWidth = 3 + r() * 4;
      ctx.beginPath();
      ctx.moveTo(x - len * 0.65, y - len * 0.65 * slope + 4);
      ctx.lineTo(x + len * 0.65, y + len * 0.65 * slope + 4);
      ctx.stroke();
    }
  }

  crayonGrain(ctx, c.width, c.height, 0.34, 530);
  return canvasTexture(c);
}

// 2. 草坪上的柔和手绘白色点球点与禁区弧线（Group 1 生长时淡入）
function makePenaltyLinesTexture() {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 512;
  const ctx = c.getContext('2d');

  // 柔和手绘白色禁区矩形线与中线
  roughLine(ctx, subdivide([[150, 118], [618, 118]], 16), {
    color: '#FFFFFF', width: 6.5, passes: 3, jitter: 1.5, seed: 101, alpha: 0.86,
  });
  roughLine(ctx, subdivide([[172, 118], [172, 326], [596, 326], [596, 118]], 16), {
    color: '#FFFFFF', width: 6.0, passes: 3, jitter: 1.5, seed: 102, alpha: 0.84,
  });
  // 禁区弧线（底部向外拱起）
  const arcPts = [];
  for (let i = 0; i <= 22; i++) {
    const a = 0.16 * Math.PI + (i / 22) * (0.68 * Math.PI);
    arcPts.push([384 + Math.cos(a) * 116, 304 + Math.sin(a) * 66]);
  }
  roughLine(ctx, arcPts, {
    color: '#FFFFFF', width: 5.8, passes: 3, jitter: 1.3, seed: 103, alpha: 0.84,
  });

  // 柔和手绘白色点球点
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.ellipse(384, 246, 15, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  roughLine(
    ctx,
    Array.from({ length: 17 }, (_, i) => [
      384 + Math.cos((i / 16) * Math.PI * 2) * 16,
      246 + Math.sin((i / 16) * Math.PI * 2) * 12,
    ]),
    { color: '#FFFFFF', width: 3.5, passes: 2, jitter: 0.9, seed: 104, alpha: 0.82 }
  );

  crayonGrain(ctx, c.width, c.height, 0.22, 105);
  return canvasTexture(c);
}

// 3. 皇家蓝充气拱门顶部深蓝底板 + 白色 CHAMPIONS 字样
function makeChampionsBannerTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 140;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1E469A';
  ctx.fillRect(0, 0, 512, 140);

  // 柔和内描边
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 492, 120);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 62px "Arial Rounded MT Bold", "Trebuchet MS", "Microsoft YaHei UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CHAMPIONS', 256, 74);
  return canvasTexture(c);
}

// 4. 充气拱门左右立柱正面：白色简约 SIGISMONDI 徽标
function makeSigismondiLogoTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = '#FFFFFF';
  ctx.fillStyle = '#FFFFFF';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 简约流畅的 SIGISMONDI 羽翼波浪 S 徽标
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(128, 128, 56, Math.PI * 0.18, Math.PI * 1.12, false);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(128, 128, 36, Math.PI * 1.15, Math.PI * 2.02, false);
  ctx.stroke();

  // 左右延展流线小翼
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(42, 118);
  ctx.quadraticCurveTo(84, 110, 112, 128);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(214, 134);
  ctx.quadraticCurveTo(172, 142, 144, 124);
  ctx.stroke();

  // 顶部简约小足球星点
  ctx.beginPath();
  ctx.arc(128, 106, 11, 0, Math.PI * 2);
  ctx.fill();

  return canvasTexture(c);
}

// 5. 加载真实 2014 级意大利夺冠纪念毛巾贴图（./stickers/sigismondi_scarf_real.jpg）
const REAL_SCARF_URL = './stickers/sigismondi_scarf_real.jpg';
let _cachedScarfImg = null;
function loadRealScarfImage() {
  if (_cachedScarfImg) return Promise.resolve(_cachedScarfImg);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      _cachedScarfImg = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = REAL_SCARF_URL;
  });
}

// 5a. 兜底手绘毛巾纹理（仅离线或图片未加载时使用）
function makeFallbackScarfTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1E386A';
  ctx.fillRect(0, 0, 256, 466);
  ctx.fillStyle = '#F7F9FC';
  ctx.fillRect(16, 0, 14, 466);
  ctx.fillRect(226, 0, 14, 466);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 44px "Arial Rounded MT Bold", sans-serif';
  ctx.fillText('2014', 128, 170);
  ctx.font = '700 24px "Microsoft YaHei UI", sans-serif';
  ctx.fillStyle = '#F2D074';
  ctx.fillText('中国足球小将', 128, 250);
  ctx.fillText('是冠军!!', 128, 304);
  return canvasTexture(c);
}

// 5b. 垂挂在木架上的毛巾布面贴图（将 1024×171 横向毛巾自然对折，左半或右半垂挂，流苏自然落底）
function makeRackScarfTexture(img, side = 'left') {
  if (!img) return makeFallbackScarfTexture();
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 720;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1B2A4E';
  ctx.fillRect(0, 0, c.width, c.height);

  const iw = img.naturalWidth || img.width || 1024;
  const ih = img.naturalHeight || img.height || 171;
  const halfW = Math.round(iw * 0.54);

  ctx.save();
  ctx.translate(c.width / 2, c.height / 2);
  if (side === 'left') {
    // 逆时针 90°：原图左端流苏落到底部，中段「中国足球小将」靠近顶部横杆
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(img, 0, 0, halfW, ih, -c.height / 2, -c.width / 2, c.height, c.width);
  } else {
    // 顺时针 90°：中段后空翻+「是冠军!!」在上方，原图右端流苏落到底部
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, iw - halfW, 0, halfW, ih, -c.height / 2, -c.width / 2, c.height, c.width);
  }
  ctx.restore();
  return canvasTexture(c);
}

// 5c. 孟新艺展开双手捧出的完整横向冠军毛巾贴图（完整呈现「中国足球小将 · 是冠军!!」）
function makeHorizontalScarfTexture(img) {
  if (!img) return makeFallbackScarfTexture();
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1B2A4E';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 8, c.width, c.height - 16);
  return canvasTexture(c);
}

// 6. 画架实拍照片兜底 Canvas（照片加载完成前或离线时即刻显示高质感捧杯手绘）
function makeFallbackTrophyPhotoTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 360;
  const ctx = c.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 360);
  sky.addColorStop(0, '#9FC5E8');
  sky.addColorStop(0.65, '#DCE9F5');
  sky.addColorStop(1, '#C53B34');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 360);

  // 欢呼的红衣小将剪影
  ctx.fillStyle = '#C8352E';
  ctx.fillRect(0, 210, 512, 150);
  // 银色 SIGISMONDI 大奖杯
  ctx.fillStyle = '#DDE5EE';
  ctx.beginPath();
  ctx.moveTo(186, 95);
  ctx.lineTo(326, 95);
  ctx.lineTo(292, 238);
  ctx.lineTo(220, 238);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#F7FAFD';
  ctx.fillRect(228, 238, 56, 26);
  ctx.fillStyle = '#363C44';
  ctx.fillRect(202, 264, 108, 48);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px "Microsoft YaHei UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('2014 SIGISMONDI', 256, 336);
  return canvasTexture(c);
}

// 7. 小熊角色面部贴图（黑豆眼 / 开心笑眼 + 奶油嘴套 + 腮红）
function makeBearFaceTexture(furHex, happyEyes = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = furHex;
  ctx.fillRect(0, 0, 256, 128);

  const cx = 128, cy = 66;
  // 腮红
  ctx.fillStyle = 'rgba(240, 134, 120, 0.52)';
  ctx.beginPath(); ctx.ellipse(cx - 28, cy + 8, 9.5, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 28, cy + 8, 9.5, 6, 0, 0, Math.PI * 2); ctx.fill();

  // 暖奶油嘴套
  ctx.fillStyle = '#FBF2E2';
  ctx.beginPath(); ctx.ellipse(cx, cy + 9, 16, 11.5, 0, 0, Math.PI * 2); ctx.fill();

  // 眼睛
  ctx.fillStyle = '#2B2420';
  ctx.strokeStyle = '#2B2420';
  if (happyEyes) {
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx - 16, cy - 1, 7, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 16, cy - 1, 7, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(cx - 16, cy - 3, 4.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 16, cy - 3, 4.8, 0, Math.PI * 2); ctx.fill();
  }

  // 小熊鼻头与微笑嘴巴
  ctx.fillStyle = '#4B3528';
  ctx.beginPath(); ctx.ellipse(cx, cy + 4, 4.6, 3.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4B3528';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 7);
  ctx.lineTo(cx, cy + 11);
  ctx.moveTo(cx - 6, cy + 12);
  ctx.quadraticCurveTo(cx, cy + 16, cx + 6, cy + 12);
  ctx.stroke();

  return canvasTexture(c);
}

// 8. 红色球衣贴图（胸前/背后印白色号码，如 '6' 或 '10'）
function makeRedJerseyTexture(numberStr = '6') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#D83B33';
  ctx.fillRect(0, 0, 256, 128);

  // 顶部白色小衣领边
  ctx.fillStyle = '#FAF8F4';
  ctx.fillRect(0, 0, 256, 12);

  // 正面（x=128）与背面（x=0/256）各印清晰白色号码
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 56px "Arial Rounded MT Bold", "Microsoft YaHei UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numberStr, 128, 70);
  // 背面环绕处也印上号码，空翻时背面清晰可见！
  ctx.fillText(numberStr, 0, 70);
  ctx.fillText(numberStr, 256, 70);

  return canvasTexture(c);
}

// 9. 手绘彩铅小星星粒子贴图
function makeStarSparkleTexture(color = '#F5C44E') {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? 26 : 9;
    const x = 32 + Math.cos(a) * rad;
    const y = 32 + Math.sin(a) * rad;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  return canvasTexture(c);
}

// 10. 手绘感空翻圆弧速度线贴图
function makeSpeedArcTexture() {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 192;
  const ctx = c.getContext('2d');
  const pts1 = [];
  const pts2 = [];
  for (let i = 0; i <= 18; i++) {
    const a = -0.35 + (i / 18) * 1.45;
    pts1.push([96 + Math.cos(a) * 68, 96 + Math.sin(a) * 68]);
    pts2.push([96 + Math.cos(a + 0.12) * 54, 96 + Math.sin(a + 0.12) * 54]);
  }
  roughLine(ctx, pts1, { color: '#58524C', width: 4.5, passes: 2, jitter: 1.1, seed: 41, alpha: 0.65 });
  roughLine(ctx, pts2, { color: '#78716A', width: 3.2, passes: 2, jitter: 0.9, seed: 42, alpha: 0.48 });
  return canvasTexture(c);
}

// ==================== 动森风格云朵对话框 + 手绘收集浮卡 UI ====================
let sharedUI = null;

function ensureItalyStoryUI() {
  if (sharedUI) return sharedUI;

  const style = document.createElement('style');
  style.textContent = `
    /* 动森风格暖奶油云朵对话框：桌面端 bottom >= 112px、移动端 bottom >= 144px，严禁与底栏按钮及贴纸图标重叠 */
    .italy-dialogue-wrap {
      position: fixed;
      left: 50%;
      bottom: max(112px, calc(106px + env(safe-area-inset-bottom, 0px)));
      transform: translateX(-50%) translateY(14px) scale(0.96);
      z-index: 43;
      width: min(588px, calc(100vw - 28px));
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.24s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
    }
    @media (max-width: 680px) {
      .italy-dialogue-wrap {
        bottom: max(144px, calc(138px + env(safe-area-inset-bottom, 0px)));
      }
      .italy-dialogue-card {
        padding: 22px 20px 16px;
      }
      .italy-dialogue-text {
        font-size: 16.5px;
      }
    }
    .italy-dialogue-wrap.visible {
      opacity: 1;
      pointer-events: auto;
      transform: translateX(-50%) translateY(0) scale(1);
    }
    .italy-dialogue-card {
      position: relative;
      background: #FCF5E1;
      border: 3px solid #E5D4B3;
      border-radius: 34px 36px 32px 36px / 30px 32px 30px 32px;
      padding: 26px 30px 22px;
      box-shadow: 0 10px 28px rgba(62, 46, 28, 0.16), inset 0 -3px 0 rgba(218, 198, 158, 0.45);
      cursor: pointer;
    }
    .italy-dialogue-card::before,
    .italy-dialogue-card::after {
      content: "";
      position: absolute;
      background: #FCF5E1;
      border: 3px solid #E5D4B3;
      border-radius: 50%;
      z-index: -1;
    }
    .italy-dialogue-card::before {
      width: 34px; height: 34px;
      left: -10px; top: 50%; transform: translateY(-50%);
    }
    .italy-dialogue-card::after {
      width: 34px; height: 34px;
      right: -10px; top: 50%; transform: translateY(-50%);
    }
    .italy-speaker-pill {
      position: absolute;
      top: -19px;
      left: 24px;
      background: #E8823E;
      color: #FFFDF8;
      font-family: ${FONT};
      font-size: 16px;
      letter-spacing: 0.6px;
      padding: 5px 18px 6px;
      border-radius: 999px;
      box-shadow: 0 4px 10px rgba(176, 86, 30, 0.26);
      transform: rotate(-1.6deg);
    }
    .italy-dialogue-text {
      font-family: ${FONT};
      font-size: clamp(18px, 3.6vw, 22px);
      line-height: 1.56;
      color: #3A3028;
      letter-spacing: 0.4px;
      min-height: 54px;
    }
    .italy-dialogue-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 10px;
    }
    .italy-next-hint {
      font-family: ${FONT};
      font-size: 13px;
      color: #A08668;
      animation: italyBlink 1.2s ease-in-out infinite;
    }
    @keyframes italyBlink {
      0%, 100% { opacity: 0.45; transform: translateY(0); }
      50% { opacity: 1; transform: translateY(2px); }
    }
    .italy-action-btn {
      border: none;
      border-radius: 999px;
      padding: 7px 18px;
      font-family: ${FONT};
      font-size: 15px;
      cursor: pointer;
      transition: transform 0.15s ease;
    }
    .italy-action-btn:hover { transform: scale(1.05); }
    .italy-action-btn:active { transform: scale(0.95); }
    .italy-action-btn.primary {
      background: #D9483B;
      color: #FFFDF8;
      box-shadow: 0 4px 10px rgba(196, 56, 44, 0.25);
    }
    .italy-action-btn.ghost {
      background: #EFE4CC;
      color: #5C4B3B;
    }

    /* 画面中央手绘贴纸风收集浮卡：「获得：2014级夺冠纪念围巾 ✓」 */
    .italy-reward-toast {
      position: fixed;
      left: 50%;
      top: 30%;
      transform: translate(-50%, -50%) scale(0.84);
      z-index: 44;
      background: #FFFDF5;
      border: 3px solid #E5D4B3;
      border-radius: 18px;
      padding: 12px 26px;
      box-shadow: 0 10px 26px rgba(52, 40, 24, 0.18);
      font-family: ${FONT};
      font-size: clamp(18px, 4vw, 22px);
      color: #3A3028;
      white-space: nowrap;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.28s ease, transform 0.34s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .italy-reward-toast.visible {
      opacity: 1;
      transform: translate(-50%, -50%) scale(1);
    }
    .italy-reward-toast .check {
      color: #429E63;
      margin-left: 6px;
      font-weight: 700;
    }
  `;
  document.head.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = 'italy-dialogue-wrap';
  wrap.innerHTML = `
    <div class="italy-dialogue-card">
      <div class="italy-speaker-pill">讲解员 · 孟新艺</div>
      <div class="italy-dialogue-text"></div>
      <div class="italy-dialogue-footer"></div>
    </div>
  `;
  document.body.appendChild(wrap);

  const toast = document.createElement('div');
  toast.className = 'italy-reward-toast';
  toast.innerHTML = `获得：2014级夺冠纪念围巾 <span class="check">✓</span>`;
  document.body.appendChild(toast);

  const cardEl = wrap.querySelector('.italy-dialogue-card');
  const textEl = wrap.querySelector('.italy-dialogue-text');
  const footerEl = wrap.querySelector('.italy-dialogue-footer');

  let onCardClick = null;
  wrap.addEventListener('pointerdown', (e) => e.stopPropagation());
  cardEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onCardClick) onCardClick();
  });

  sharedUI = {
    showDialogue(text, { hint = '点击继续 ▼', buttons = null, onClick = null } = {}) {
      textEl.textContent = text;
      footerEl.innerHTML = '';
      onCardClick = onClick;
      if (buttons && buttons.length) {
        buttons.forEach((b) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `italy-action-btn ${b.primary ? 'primary' : 'ghost'}`;
          btn.textContent = b.label;
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (b.onClick) b.onClick();
          });
          footerEl.appendChild(btn);
        });
      } else if (hint) {
        const sp = document.createElement('span');
        sp.className = 'italy-next-hint';
        sp.textContent = hint;
        footerEl.appendChild(sp);
      }
      wrap.classList.add('visible');
    },
    hideDialogue() {
      wrap.classList.remove('visible');
      onCardClick = null;
    },
    showRewardToast(show) {
      toast.classList.toggle('visible', !!show);
    },
    isOpen() {
      return wrap.classList.contains('visible');
    },
  };
  return sharedUI;
}

// ==================== 核心场景类：ItalyFlipScene ====================
export class ItalyFlipScene {
  constructor(scene, world, cx = 10.2, cz = 7.2, options = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = options.rotY ?? 0.08;
    this.scale = options.scale ?? 1.0;
    this.buildSpeed = options.buildSpeed ?? 1.0;
    this.onRewardCollected = options.onRewardCollected || null;
    this.onCollectScarfShowcase = options.onCollectScarfShowcase || null;
    this.realScarfImg = null;

    this.root = new THREE.Group();
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.root.scale.setScalar(this.scale);
    scene.add(this.root);

    // 统一卡槽与互动剧情状态：
    // dormant | building | ready | dialogue | backflip | fetch_scarf | reward
    this.state = 'dormant';
    this.buildTime = 0;
    this.time = 0;

    this.groups = [];
    this.clickables = [];
    this.colliders = [];

    // 四阶段互动状态机内部变量
    this.dialogueIdx = 0;
    this.flipTime = 0;
    this.flipFlags = {};
    this.fetchTime = 0;
    this.fetchFlags = {};
    this.isReplayOnly = false;
    this.scarfClaimed = false;
    this.jinziBounceTime = 0;

    // 轨迹粒子池与彩纸池
    this.confetti = [];
    this.flipTrails = [];
    this.scarfSparkles = [];
    this.buntingFlags = [];

    // 角色与关键点局部坐标
    this.mengHomeLocal = new THREE.Vector3(-0.12, 0, -0.35);
    this.rackApproachLocal = new THREE.Vector3(-1.12, 0, -0.52);
    this.deliverSpotLocal = new THREE.Vector3(0.05, 0, 0.35);
    this.activeLyu = null;

    this.ui = ensureItalyStoryUI();
  }

  // 局部坐标 → 世界坐标
  toWorld(lx, ly, lz) {
    const v = new THREE.Vector3(lx * this.scale, ly * this.scale, lz * this.scale);
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    v.x += this.cx;
    v.z += this.cz;
    return v;
  }

  // 世界坐标 → 场景局部坐标
  toLocal(wx, wz) {
    const v = new THREE.Vector3(wx - this.cx, 0, wz - this.cz);
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.rotY);
    v.divideScalar(Math.max(0.01, this.scale));
    return v;
  }

  // 主角进入触发后站位点 & 场景焦点
  get standSpot() { return this.toWorld(0.55, 0, 1.35); }
  get focusTarget() { return this.toWorld(-0.1, 0.65, -0.45); }

  async init() {
    // 预加载真实 2014 级冠军毛巾贴图
    this.realScarfImg = await loadRealScarfImage();

    // 同步玩家是否已领取 2014 级夺冠毛巾
    const inv = playerStore.profile?.inventory || [];
    this.scarfClaimed = inv.some((x) => x.id === 'scarf_2014_sigismondi');

    // 未触发前：不规则绿+暖金彩铅草坪底垫（始终铺在方格纸上，边缘自然透出细灰网格）
    const lawnTex = makeItalyLawnPadTexture();
    const lawnMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(7.8, 5.2),
      new THREE.MeshBasicMaterial({
        map: lawnTex,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    lawnMesh.rotation.x = -Math.PI / 2;
    lawnMesh.position.set(-0.05, 0.003, -0.15);
    lawnMesh.renderOrder = 3;
    this.root.add(lawnMesh);

    // 未触发前：轻轻上下浮动的白色手绘向下箭头 ⇩
    this.portalArrow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: downArrowTexture(),
        transparent: true,
        depthTest: false,
        toneMapped: false,
      })
    );
    this.portalArrow.scale.set(0.56, 0.62, 1);
    this.portalArrow.position.set(0, 1.35, -0.15);
    this.portalArrow.renderOrder = 45;
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.65, 2.65, 1.6, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.set(0, 0.8, 0);
    this.root.add(this.portalHit);

    // ==================== 6 大独立生长组 ====================
    this.buildGroup1GroundLines();     // delay 0.00s, rise
    this.buildGroup2ChampionsArch();   // delay 0.30s, clatter
    this.buildGroup3PhotoEasel();      // delay 0.75s, slide
    this.buildGroup4ScarfRack();       // delay 1.05s, pop
    this.buildGroup5Characters();      // delay 1.40s, pop
    this.buildGroup6AtmosphereProps(); // delay 1.75s, pop

    // 初始隐藏所有 3D 生长组
    this.applyTimeline(0, false);

    // 碰撞体（仅生长完成后启用，留出充足中央活动与空翻空间）
    this.setupColliders();
  }

  regGroup(id, pivot, delay, duration, effect, slideDir = [0, 0, 1]) {
    const g = new THREE.Group();
    g.position.set(...pivot);
    this.root.add(g);
    const item = {
      id,
      group: g,
      basePos: new THREE.Vector3(...pivot),
      slideDir: new THREE.Vector3(...slideDir),
      delay,
      duration,
      effect,
      sfxPlayed: false,
    };
    this.groups.push(item);
    return g;
  }

  // Group 1: 草坪点球线与蜡笔阴影垫（delay 0.00s, rise）
  buildGroup1GroundLines() {
    const g = this.regGroup('ground_lines', [0, 0, 0], 0.0, 0.55, 'rise', [0, -1, 0]);

    this.crayonShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 2.6),
      new THREE.MeshBasicMaterial({
        map: crayonShadowTexture(30),
        transparent: true,
        depthWrite: false,
        opacity: 0.52,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      })
    );
    this.crayonShadow.rotation.x = -Math.PI / 2;
    this.crayonShadow.position.set(0, 0.004, -1.55);
    this.crayonShadow.renderOrder = 4;
    g.add(this.crayonShadow);

    const linesMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(7.0, 4.6),
      new THREE.MeshBasicMaterial({
        map: makePenaltyLinesTexture(),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      })
    );
    linesMesh.rotation.x = -Math.PI / 2;
    linesMesh.position.set(-0.05, 0.006, -0.15);
    linesMesh.renderOrder = 5;
    g.add(linesMesh);
  }

  // Group 2: 皇家蓝 CHAMPIONS 充气拱门（delay 0.30s, clatter，高度约为主角 1.25 的 2.7 倍 ≈ 3.38）
  buildGroup2ChampionsArch() {
    const g = this.regGroup('champions_arch', [0, 0, -1.78], 0.30, 0.68, 'clatter', [0, 0, -1]);

    const blueMat = clay(0x2F60C6, 0.82);
    const blueDeepMat = clay(0x234CA8, 0.84);
    const bannerMat = new THREE.MeshStandardMaterial({
      map: makeChampionsBannerTexture(),
      roughness: 0.82,
      metalness: 0.0,
    });
    const logoMat = new THREE.MeshStandardMaterial({
      map: makeSigismondiLogoTexture(),
      transparent: true,
      roughness: 0.82,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });

    const addPart = (geo, mat, pos, rot = [0, 0, 0], scl = [1, 1, 1]) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos);
      m.rotation.set(...rot);
      m.scale.set(...scl);
      g.add(m);
      return m;
    };

    // 圆润充气柱拼接造型：底部双圆润立柱 + 45° 斜角肩部 + 顶部饱满横梁（总高 ≈ 3.38）
    const R = 0.43;
    const halfSpan = 1.48;
    const legH = 1.92;
    const topY = 2.94; // 顶部中轴 2.94 + R 0.43 = 3.37 (2.7x lyu.height!)

    // 左右圆润立柱与充气底座
    for (const sx of [-1, 1]) {
      // 充气底座缓冲垫
      addPart(new THREE.CylinderGeometry(R * 1.06, R * 1.12, 0.24, 24), blueDeepMat, [sx * halfSpan, 0.12, 0]);
      // 垂直充气主柱
      addPart(new THREE.CylinderGeometry(R, R * 1.03, legH, 24), blueMat, [sx * halfSpan, 0.24 + legH / 2, 0]);
      // 充气缝合腰带凹环感（微凸圆润软垫）
      addPart(new THREE.TorusGeometry(R * 0.99, 0.035, 10, 24), blueDeepMat, [sx * halfSpan, 1.18, 0], [Math.PI / 2, 0, 0]);
      // 下肩球形圆润转角
      addPart(new THREE.SphereGeometry(R * 1.01, 20, 16), blueMat, [sx * halfSpan, 0.24 + legH, 0]);

      // 斜角肩梁（连接到顶部横梁）
      const p0 = new THREE.Vector3(sx * halfSpan, 0.24 + legH, 0);
      const p1 = new THREE.Vector3(sx * 0.88, topY, 0);
      const dir = new THREE.Vector3().subVectors(p1, p0);
      const len = dir.length();
      const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
      const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.98, R * 0.98, len, 22), blueMat);
      shoulder.position.copy(mid);
      shoulder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      g.add(shoulder);

      // 上肩球形圆润转角
      addPart(new THREE.SphereGeometry(R * 0.99, 20, 16), blueMat, [sx * 0.88, topY, 0]);

      // 立柱正面白色简约 SIGISMONDI 徽标
      addPart(new THREE.PlaneGeometry(0.56, 0.56), logoMat, [sx * halfSpan, 0.82, R + 0.025]);
    }

    // 顶部饱满圆润横梁
    addPart(new THREE.CylinderGeometry(R * 0.99, R * 0.99, 1.76, 24), blueMat, [0, topY, 0], [0, 0, Math.PI / 2]);

    // 顶部中央深蓝 CHAMPIONS 展板（圆角厚实软胶牌）
    addPart(roundedBoxGeo(1.76, 0.50, 0.14, 0.05), blueDeepMat, [0, topY - 0.02, R * 0.86]);
    addPart(new THREE.PlaneGeometry(1.62, 0.42), bannerMat, [0, topY - 0.02, R * 0.86 + 0.075]);

    // 拱门双脚接触影
    for (const sx of [-1, 1]) {
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.25, 1.05),
        new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.45, toneMapped: false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(sx * halfSpan, 0.008, 0.05);
      g.add(sh);
    }
  }

  // Group 3: 独立立体木质画架相框（delay 0.75s, slide，高度约为主角 1.25 的 1.6 倍 ≈ 2.00）
  buildGroup3PhotoEasel() {
    const g = this.regGroup('photo_easel', [-2.62, 0, -0.22], 0.75, 0.62, 'slide', [-1, 0, 0.4]);

    const easelHolder = new THREE.Group();
    easelHolder.rotation.y = 0.52;
    g.add(easelHolder);

    const woodLight = clay(0xD8A772, 0.84);
    const woodMid = clay(0xC28E58, 0.85);
    const woodDark = clay(0xA67546, 0.86);

    const addP = (parent, geo, mat, pos, rot = [0, 0, 0]) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos);
      m.rotation.set(...rot);
      parent.add(m);
      return m;
    };

    // 地面接触影
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.25),
      new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.42, toneMapped: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(0, 0.008, -0.1);
    easelHolder.add(sh);

    // 前双木腿（略微外八）与后支腿（三角稳定画架结构）
    addP(easelHolder, roundedBoxGeo(0.11, 1.12, 0.11, 0.03), woodMid, [-0.46, 0.52, 0.06], [-0.14, 0, -0.10]);
    addP(easelHolder, roundedBoxGeo(0.11, 1.12, 0.11, 0.03), woodMid, [0.46, 0.52, 0.06], [-0.14, 0, 0.10]);
    addP(easelHolder, roundedBoxGeo(0.11, 1.38, 0.11, 0.03), woodDark, [0, 0.64, -0.34], [0.42, 0, 0]);
    // 中间横档加固条
    addP(easelHolder, roundedBoxGeo(0.96, 0.09, 0.09, 0.025), woodDark, [0, 0.46, 0.04]);

    // 微微后仰的厚实圆角木质相框（顶边高约 2.00）
    const framePivot = new THREE.Group();
    framePivot.position.set(0, 1.34, 0.04);
    framePivot.rotation.x = -0.16;
    easelHolder.add(framePivot);

    // 相框背板 + 四周厚实圆角暖木框条
    const fw = 1.72, fh = 1.26, fd = 0.14, border = 0.14;
    addP(framePivot, roundedBoxGeo(fw, fh, fd * 0.72, 0.05), woodMid, [0, 0, -0.02]);
    addP(framePivot, roundedBoxGeo(fw + 0.04, border, fd, 0.045), woodLight, [0, fh / 2 - border / 2, 0.02]);
    addP(framePivot, roundedBoxGeo(fw + 0.04, border, fd, 0.045), woodLight, [0, -fh / 2 + border / 2, 0.02]);
    addP(framePivot, roundedBoxGeo(border, fh, fd, 0.045), woodLight, [-fw / 2 + border / 2, 0, 0.02]);
    addP(framePivot, roundedBoxGeo(border, fh, fd, 0.045), woodLight, [fw / 2 - border / 2, 0, 0.02]);
    // 底部凸出画架托槽
    addP(framePivot, roundedBoxGeo(fw + 0.14, 0.11, 0.22, 0.035), woodLight, [0, -fh / 2 - 0.02, 0.06]);

    // 正面 2014 级高举 SIGISMONDI 银杯实拍照片（toneMapped: false 保持通透不发灰）
    const fallbackTex = makeFallbackTrophyPhotoTexture();
    const photoMat = new THREE.MeshBasicMaterial({
      map: fallbackTex,
      toneMapped: false,
    });
    const photoMesh = addP(framePivot, new THREE.PlaneGeometry(fw - border * 1.9, fh - border * 1.9), photoMat, [0, 0, 0.062]);
    photoMesh.renderOrder = 8;

    const loader = new THREE.TextureLoader();
    loader.load(
      './stickers/sigismondi_trophy_2014.jpg',
      (loadedTex) => {
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        loadedTex.anisotropy = 8;
        photoMat.map = loadedTex;
        photoMat.needsUpdate = true;
      },
      undefined,
      () => {
        // 保持 fallbackTex，零报错
      }
    );
  }

  // Group 4: 2014 级夺冠围巾陈列木架（delay 1.05s, pop，高度约为主角 1.25 的 1.3 倍 ≈ 1.62）
  buildGroup4ScarfRack() {
    const g = this.regGroup('scarf_rack', [-1.42, 0, -0.96], 1.05, 0.58, 'pop', [-0.5, 0, -0.5]);

    const rackHolder = new THREE.Group();
    rackHolder.rotation.y = 0.42;
    g.add(rackHolder);

    const woodMat = clay(0xCE9B66, 0.84);
    const woodDark = clay(0xB4814E, 0.85);
    const navyEdgeMat = clay(0x1B2A4E, 0.85);
    const scarfTexLeft = makeRackScarfTexture(this.realScarfImg, 'left');
    const scarfTexRight = makeRackScarfTexture(this.realScarfImg, 'right');
    const makeFaceMat = (tex) => new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.84,
      metalness: 0.0,
    });
    const scarfMatLeft = [
      navyEdgeMat, navyEdgeMat, navyEdgeMat, navyEdgeMat,
      makeFaceMat(scarfTexLeft),
      makeFaceMat(scarfTexRight),
    ];
    const scarfMatRight = [
      navyEdgeMat, navyEdgeMat, navyEdgeMat, navyEdgeMat,
      makeFaceMat(scarfTexRight),
      makeFaceMat(scarfTexLeft),
    ];

    const addP = (parent, geo, mat, pos, rot = [0, 0, 0]) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos);
      m.rotation.set(...rot);
      parent.add(m);
      return m;
    };

    // 地面接触影
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 0.72),
      new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.40, toneMapped: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(0, 0.008, 0);
    rackHolder.add(sh);

    // 暖木小挂架（左右圆木立柱 + 底座滑橇 + 顶横杆，总高 ≈ 1.62）
    const rackW = 1.02;
    const rackH = 1.54;
    for (const sx of [-1, 1]) {
      addP(rackHolder, roundedBoxGeo(0.11, 0.09, 0.52, 0.03), woodDark, [sx * (rackW / 2), 0.045, 0]);
      addP(rackHolder, new THREE.CylinderGeometry(0.052, 0.056, rackH, 16), woodMat, [sx * (rackW / 2), rackH / 2 + 0.04, 0]);
      addP(rackHolder, new THREE.SphereGeometry(0.072, 14, 12), woodMat, [sx * (rackW / 2), rackH + 0.06, 0]);
    }
    // 顶部与底部横木杆
    addP(rackHolder, new THREE.CylinderGeometry(0.048, 0.048, rackW + 0.14, 16), woodMat, [0, rackH - 0.10, 0], [0, 0, Math.PI / 2]);
    addP(rackHolder, new THREE.CylinderGeometry(0.036, 0.036, rackW, 14), woodDark, [0, 0.22, 0], [0, 0, Math.PI / 2]);

    // 垂挂 2 条 2014 级冠军纪念毛巾（直接贴真实冠军毛巾图：左条前垂呈现左半「中国足球小将」，右条前垂呈现右半「后空翻+是冠军!!」）
    const makeDrapedScarf = (xPos, frontMatArr, backMatArr) => {
      const sg = new THREE.Group();
      sg.position.set(xPos, rackH - 0.10, 0);
      // 搭在横杆上的深蓝弯曲顶弧
      addP(sg, new THREE.CylinderGeometry(0.068, 0.068, 0.30, 16, 1, false, 0, Math.PI), navyEdgeMat, [0, 0.01, 0], [0, 0, Math.PI / 2]);
      // 前垂毛巾片
      addP(sg, new THREE.BoxGeometry(0.30, 0.92, 0.022), frontMatArr, [0, -0.45, 0.068], [-0.04, 0, 0]);
      // 后垂毛巾片
      addP(sg, new THREE.BoxGeometry(0.30, 0.80, 0.022), backMatArr, [0, -0.39, -0.068], [0.05, Math.PI, 0]);
      return sg;
    };

    this.rackScarfLeft = makeDrapedScarf(-0.22, scarfMatLeft, scarfMatRight);
    this.rackScarfRemovable = makeDrapedScarf(0.22, scarfMatRight, scarfMatLeft);
    rackHolder.add(this.rackScarfLeft, this.rackScarfRemovable);

    // 若玩家已领取，则架上少一条围巾，并保留轻闪星星
    this.rackScarfRemovable.visible = !this.scarfClaimed;

    // 领取后架上柔和星芒提示
    this.rackClaimedSparkle = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: makeStarSparkleTexture('#F7D266'), transparent: true, depthWrite: false, toneMapped: false })
    );
    this.rackClaimedSparkle.scale.set(0.30, 0.30, 1);
    this.rackClaimedSparkle.position.set(0.20, rackH + 0.14, 0.10);
    this.rackClaimedSparkle.visible = this.scarfClaimed;
    rackHolder.add(this.rackClaimedSparkle);
  }

  // 构建 1.4~1.5 头身 Q 版全套红队服小熊角色（严禁裸露上衣！）
  createRedKitBear({ furHex, furStr, numberStr, happyEyes = false }) {
    const charRoot = new THREE.Group();

    // 地面接触阴影
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.70),
      new THREE.MeshBasicMaterial({
        map: blobShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.50,
        toneMapped: false,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.011;
    shadow.renderOrder = 6;
    charRoot.add(shadow);

    // 旋转枢轴（位于身体重心 y=0.56，保证后空翻绕局部 X 轴圆润翻转不偏心）
    const flipPivot = new THREE.Group();
    flipPivot.position.y = 0.56;
    charRoot.add(flipPivot);

    const body = new THREE.Group();
    body.position.y = -0.56;
    flipPivot.add(body);

    const furMat = clay(furHex, 0.84);
    const earInnerMat = clay(0xE8C3A4, 0.85);
    const jerseyMat = new THREE.MeshStandardMaterial({
      map: makeRedJerseyTexture(numberStr),
      roughness: 0.82,
      metalness: 0.0,
    });
    const redKitMat = clay(0xD83B33, 0.82);
    const shortsMat = clay(0xC62F28, 0.83);
    const faceMat = new THREE.MeshStandardMaterial({
      map: makeBearFaceTexture(furStr, happyEyes),
      roughness: 0.83,
      metalness: 0.0,
    });

    // 1. 短脚丫 + 完整红色短裤（左右裤管清晰可见）
    const legL = new THREE.Group(); legL.position.set(-0.115, 0.23, 0); body.add(legL);
    const legR = new THREE.Group(); legR.position.set(0.115, 0.23, 0); body.add(legR);
    [legL, legR].forEach((lg) => {
      // 红色短裤裤管
      const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.102, 0.14, 16), shortsMat);
      pant.position.y = -0.05;
      lg.add(pant);
      // 棕色小熊脚丫
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), furMat);
      foot.scale.set(1.0, 0.80, 1.25);
      foot.position.set(0, -0.155, 0.03);
      lg.add(foot);
    });

    // 红色短裤腰部衔接（确保衣裤完整无缝、绝不露肤）
    const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.245, 20, 16), shortsMat);
    pelvis.scale.set(1.02, 0.68, 0.94);
    pelvis.position.y = 0.25;
    body.add(pelvis);

    // 2. 完整红色球衣上身（带号码贴图）
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.255, 0.34, 24), jerseyMat);
    torso.rotation.y = -Math.PI / 2; // 正面号码朝 +Z
    torso.position.y = 0.43;
    body.add(torso);

    // 圆润红球衣肩部盖帽
    const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), redKitMat);
    shoulders.scale.set(1.02, 0.56, 0.92);
    shoulders.position.y = 0.56;
    body.add(shoulders);

    // 3. 1.45 头身大圆熊头（总高 ≈ 1.24，与主角吕孟洋 1.25 一致！）
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.87, 0);
    body.add(headGroup);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 26, 22), faceMat);
    head.rotation.y = -Math.PI / 2; // 五官朝 +Z
    head.scale.set(1.02, 0.95, 0.98);
    headGroup.add(head);

    // 圆润小熊双耳
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), furMat);
      ear.scale.set(1.0, 1.0, 0.72);
      ear.position.set(sx * 0.25, 0.25, -0.02);
      headGroup.add(ear);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), earInnerMat);
      inner.scale.set(1.0, 1.0, 0.55);
      inner.position.set(sx * 0.25, 0.25, 0.04);
      headGroup.add(inner);
    }

    // 4. 带红球衣短袖的双臂与小熊爪
    const armL = new THREE.Group(); armL.position.set(-0.24, 0.50, 0.02); body.add(armL);
    const armR = new THREE.Group(); armR.position.set(0.24, 0.50, 0.02); body.add(armR);
    [armL, armR].forEach((ag, side) => {
      const dir = side ? 1 : -1;
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.07, 8, 12), redKitMat);
      sleeve.position.set(dir * 0.05, -0.04, 0.02);
      sleeve.rotation.z = dir * 0.42;
      ag.add(sleeve);

      const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.08, 8, 12), furMat);
      paw.position.set(dir * 0.11, -0.11, 0.05);
      paw.rotation.z = dir * 0.52;
      ag.add(paw);
    });

    return { root: charRoot, flipPivot, body, headGroup, armL, armR, legL, legR, shadow };
  }

  // 构建孟新艺手中展开捧着的 2014 级冠军纪念毛巾（横向清晰展示真实冠军毛巾贴图！）
  buildHeldScarf(parent) {
    const g = new THREE.Group();
    g.position.set(0, 0.48, 0.38);
    g.visible = false;
    parent.add(g);

    const horizTex = makeHorizontalScarfTexture(this.realScarfImg);
    const navyEdgeMat = clay(0x1B2A4E, 0.84);
    const faceMat = new THREE.MeshStandardMaterial({
      map: horizTex,
      roughness: 0.78,
      metalness: 0.0,
      emissive: new THREE.Color(0x28437E),
      emissiveIntensity: 0.14,
    });
    const bannerMats = [navyEdgeMat, navyEdgeMat, navyEdgeMat, navyEdgeMat, faceMat, faceMat];

    // 横向舒展的冠军毛巾主体（微微向俯视镜头仰起，确保「中国足球小将 是冠军!!」清晰可辨）
    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.19, 0.024), bannerMats);
    banner.rotation.x = -0.22;
    g.add(banner);

    // 毛巾周围柔和暖金手绘星芒（4 颗绕毛巾轻轻闪烁）
    const starTex = makeStarSparkleTexture('#F8D158');
    const offsets = [
      [-0.50, 0.16, 0.06],
      [0.50, 0.18, 0.06],
      [-0.44, -0.14, 0.10],
      [0.44, -0.12, 0.10],
    ];
    offsets.forEach(([x, y, z], i) => {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false, toneMapped: false })
      );
      sp.position.set(x, y, z);
      sp.scale.set(0.20, 0.20, 1);
      sp.renderOrder = 35;
      g.add(sp);
      this.scarfSparkles.push({ sprite: sp, basePos: new THREE.Vector3(x, y, z), phase: i * 1.5 });
    });

    return g;
  }

  getHeldScarfWorldPos() {
    const v = new THREE.Vector3();
    if (this.mengHeldScarf) {
      this.mengHeldScarf.updateWorldMatrix(true, false);
      this.mengHeldScarf.getWorldPosition(v);
      return v;
    }
    return this.toWorld(this.deliverSpotLocal.x, 0.6, this.deliverSpotLocal.z);
  }

  // Group 5: 讲解员「孟新艺」（红衣小熊）与队友「6号小金子」（红衣6号）（delay 1.40s, pop）
  buildGroup5Characters() {
    const g = this.regGroup('characters', [0, 0, 0], 1.40, 0.62, 'pop', [0, 0, 1]);

    // 1. 讲解员「孟新艺」：站在蓝色充气拱门前方的点球点旁
    this.meng = this.createRedKitBear({
      furHex: 0xA66E47,
      furStr: '#A66E47',
      numberStr: '6',
      happyEyes: false,
    });
    this.meng.root.position.copy(this.mengHomeLocal);
    this.meng.root.rotation.y = 0.18;
    g.add(this.meng.root);

    // 孟新艺手中的发光纪念围巾（阶段 3 取围巾后显示）
    this.mengHeldScarf = this.buildHeldScarf(this.meng.body);

    // 孟新艺头顶极简点击互动小星标（靠近或可互动时轻柔呼吸，严禁长串文字气泡）
    const mengHit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.58, 1.55, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    mengHit.position.set(0, 0.78, 0);
    mengHit.userData.italyAction = 'meng';
    this.meng.root.add(mengHit);
    this.clickables.push(mengHit);

    // 把孟新艺的可见 Mesh 也标记为可点击，确保点击身体任意部位都能触发！
    this.meng.body.traverse((ch) => {
      if (ch.isMesh) {
        ch.userData.italyAction = 'meng';
        this.clickables.push(ch);
      }
    });

    // 2. 队友「6号小金子」：站在草坪右侧，身穿印有白色 6 的全套红球衣+红短裤
    this.jinzi = this.createRedKitBear({
      furHex: 0xD49B63,
      furStr: '#D49B63',
      numberStr: '6',
      happyEyes: true,
    });
    this.jinziBaseLocal = new THREE.Vector3(2.02, 0, 0.28);
    this.jinzi.root.position.copy(this.jinziBaseLocal);
    this.jinzi.root.rotation.y = -0.52;
    g.add(this.jinzi.root);

    const jinziHit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 1.50, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    jinziHit.position.set(0, 0.75, 0);
    jinziHit.userData.italyAction = 'jinzi';
    this.jinzi.root.add(jinziHit);
    this.clickables.push(jinziHit);

    this.jinzi.body.traverse((ch) => {
      if (ch.isMesh) {
        ch.userData.italyAction = 'jinzi';
        this.clickables.push(ch);
      }
    });
  }

  // Group 6: 氛围小道具（细木杆 + 绿白红意大利小彩旗串 + 庆祝星芒与彩纸粒子池）（delay 1.75s, pop）
  buildGroup6AtmosphereProps() {
    const g = this.regGroup('atmosphere_props', [0, 0, 0], 1.75, 0.55, 'pop', [0, 0, -1]);

    const woodPole = clay(0xB88552, 0.85);
    const finialMat = clay(0xF3C95F, 0.82);

    // 立于画架与拱门之间的两根细木杆
    const pA = new THREE.Vector3(-2.12, 1.88, -0.82);
    const pB = new THREE.Vector3(-1.46, 2.02, -1.56);
    [pA, pB].forEach((pt) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, pt.y, 12), woodPole);
      pole.position.set(pt.x, pt.y / 2, pt.z);
      g.add(pole);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), finialMat);
      ball.position.set(pt.x, pt.y + 0.03, pt.z);
      g.add(ball);
    });

    // 绿白红三色意大利小彩旗串（自然微垂弧线）
    const curvePts = [];
    const segs = 12;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const p = new THREE.Vector3().lerpVectors(pA, pB, u);
      p.y -= Math.sin(u * Math.PI) * 0.24;
      curvePts.push(p);
    }
    const stringGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
    const stringLine = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: 0x6E5B4B }));
    g.add(stringLine);

    // 7 面绿白红三色小三角旗
    const flagColors = [0x339A58, 0xFAF8F2, 0xDD443B];
    const triShape = new THREE.Shape();
    triShape.moveTo(-0.075, 0);
    triShape.lineTo(0.075, 0);
    triShape.lineTo(0, -0.19);
    triShape.closePath();
    const triGeo = new THREE.ShapeGeometry(triShape);

    const spanDir = new THREE.Vector3().subVectors(pB, pA);
    const stringYaw = Math.atan2(spanDir.x, spanDir.z);

    for (let i = 1; i <= 7; i++) {
      const u = i / 8;
      const pos = new THREE.Vector3().lerpVectors(pA, pB, u);
      pos.y -= Math.sin(u * Math.PI) * 0.24;
      const mat = new THREE.MeshStandardMaterial({
        color: flagColors[(i - 1) % 3],
        roughness: 0.84,
        metalness: 0.0,
        side: THREE.DoubleSide,
      });
      const flag = new THREE.Mesh(triGeo, mat);
      flag.position.copy(pos);
      flag.rotation.y = stringYaw + Math.PI / 2;
      g.add(flag);
      this.buntingFlags.push({ mesh: flag, phase: i * 0.8 });
    }

    // 预建空翻速度线与彩铅小星星池（默认隐藏，空翻时沿头顶/脚底轨迹生成）
    const speedArcTex = makeSpeedArcTexture();
    const starCols = ['#F5C44E', '#E86852', '#4D88DF', '#52B474'];
    for (let i = 0; i < 2; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: speedArcTex,
          transparent: true,
          depthWrite: false,
          opacity: 0,
          toneMapped: false,
        })
      );
      sp.scale.set(1.55, 1.55, 1);
      sp.visible = false;
      sp.renderOrder = 36;
      this.root.add(sp);
      this.flipTrails.push({ sprite: sp, kind: 'arc', side: i === 0 ? 1 : -1 });
    }
    for (let i = 0; i < 14; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: makeStarSparkleTexture(starCols[i % starCols.length]),
          transparent: true,
          depthWrite: false,
          opacity: 0,
          toneMapped: false,
        })
      );
      sp.scale.set(0.22, 0.22, 1);
      sp.visible = false;
      sp.renderOrder = 37;
      this.root.add(sp);
      this.flipTrails.push({
        sprite: sp,
        kind: 'star',
        vel: new THREE.Vector3(),
        age: 99,
        life: 0.65,
      });
    }

    // 预建落地欢呼彩纸粒子池（56 片手绘绿/白/红/暖金/蓝彩纸，默认隐藏）
    const confColors = [0x339A58, 0xFAF8F2, 0xDD443B, 0xF5C654, 0x4E82D6, 0xF29462];
    const confGeo = new THREE.PlaneGeometry(0.14, 0.085);
    for (let i = 0; i < 56; i++) {
      const m = new THREE.Mesh(
        confGeo,
        new THREE.MeshBasicMaterial({
          color: confColors[i % confColors.length],
          side: THREE.DoubleSide,
          toneMapped: false,
        })
      );
      m.visible = false;
      this.root.add(m);
      this.confetti.push({
        mesh: m,
        vel: new THREE.Vector3(),
        rotSpd: new THREE.Vector3(),
      });
    }
  }

  setupColliders() {
    this.colliderDefs = [
      { lx: -1.48, lz: -1.78, r: 0.48 }, // 拱门左柱
      { lx: 1.48, lz: -1.78, r: 0.48 },  // 拱门右柱
      { lx: -2.62, lz: -0.22, r: 0.68 }, // 木质画架
      { lx: -1.42, lz: -0.96, r: 0.48 }, // 围巾陈列木架
      { lx: 2.02, lz: 0.28, r: 0.40 },   // 6号小金子
    ];
    this.colliders = this.colliderDefs.map((d) => {
      const w = this.toWorld(d.lx, 0, d.lz);
      const col = { x: w.x, z: w.z, r: d.r * this.scale, enabled: false };
      this.world.circles.push(col);
      return col;
    });
  }

  syncColliders() {
    if (!this.colliderDefs || !this.colliders.length) return;
    this.colliderDefs.forEach((d, i) => {
      const w = this.toWorld(d.lx, 0, d.lz);
      this.colliders[i].x = w.x;
      this.colliders[i].z = w.z;
      this.colliders[i].r = d.r * this.scale;
    });
  }

  enableColliders(flag = true) {
    this.syncColliders();
    this.colliders.forEach((c) => { c.enabled = flag; });
  }

  // ==================== 统一卡槽生命周期方法 ====================
  triggerBuild() {
    if (this.state !== 'dormant') return;
    this.state = 'building';
    this.buildTime = 0;
    this.groups.forEach((g) => { g.sfxPlayed = false; });
    this.enableColliders(true);
  }

  replayBuild(speed = 1.0) {
    this.buildSpeed = speed;
    this.ui.hideDialogue();
    this.ui.showRewardToast(false);
    this.state = 'building';
    this.buildTime = 0;
    this.groups.forEach((g) => { g.sfxPlayed = false; });
    this.resetMengToHome();
    this.applyTimeline(0, false);
  }

  forceBuilt() {
    this.state = 'ready';
    this.buildTime = 3.0;
    if (this.portalArrow) this.portalArrow.visible = false;
    this.enableColliders(true);
    this.applyTimeline(3.0, false);
  }

  resetMengToHome() {
    if (!this.meng) return;
    this.meng.root.position.copy(this.mengHomeLocal);
    this.meng.root.rotation.y = 0.18;
    this.meng.flipPivot.position.set(0, 0.56, 0);
    this.meng.flipPivot.rotation.set(0, 0, 0);
    this.meng.body.scale.set(1, 1, 1);
    this.meng.shadow.scale.set(1, 1, 1);
    this.meng.shadow.material.opacity = 0.50;
    if (this.mengHeldScarf) this.mengHeldScarf.visible = false;
  }

  // 0→1 逐组弹出生长动画（rise / clatter / slide / pop）
  applyTimeline(t, triggerSfx = false) {
    this.groups.forEach((it, idx) => {
      const p = (t - it.delay) / Math.max(0.1, it.duration);
      const g = it.group;
      if (p <= 0) {
        g.visible = false;
        return;
      }
      g.visible = true;
      const cl = Math.min(1, Math.max(0, p));

      if (triggerSfx && !it.sfxPlayed) {
        const hitAt = it.effect === 'clatter' ? 0.32 : 0.06;
        if (cl >= hitAt) {
          it.sfxPlayed = true;
          if (it.effect === 'clatter') sfx.clack(idx % 4);
          else if (it.effect === 'rise') sfx.rise();
          else if (it.effect === 'slide') sfx.chime(idx % 4);
          else sfx.pop(idx % 5);
        }
      }

      g.position.copy(it.basePos);
      g.rotation.set(0, 0, 0);
      g.scale.set(1, 1, 1);
      if (cl >= 1) return;

      if (it.effect === 'rise') {
        const e = easeOutBack(cl);
        g.position.y = it.basePos.y - (1 - e) * 0.25;
        g.scale.set(0.85 + 0.15 * cl, Math.max(0.05, Math.min(1.04, e)), 0.85 + 0.15 * cl);
      } else if (it.effect === 'clatter') {
        const b = easeOutBounce(cl);
        g.position.y = it.basePos.y + (1 - b) * 3.0;
        const imp = cl > 0.34 && cl < 0.56 ? Math.sin(((cl - 0.34) / 0.22) * Math.PI) : 0;
        g.scale.set(1 + imp * 0.10, 1 - imp * 0.14, 1 + imp * 0.10);
        const tilt = cl > 0.34 ? Math.sin((cl - 0.34) * 22) * (1 - cl) * 0.07 : (1 - cl) * 0.05;
        g.rotation.z = tilt;
      } else if (it.effect === 'slide') {
        const e = easeOutBack(cl);
        g.position.addScaledVector(it.slideDir, (1 - e) * 2.1);
        const s = 0.68 + 0.32 * Math.min(1, cl * 1.35);
        g.scale.set(s, s, s);
      } else if (it.effect === 'pop') {
        const s = Math.max(0.001, easeOutElastic(cl));
        const wob = Math.sin(cl * Math.PI * 3) * (1 - cl) * 0.14;
        g.scale.set(s * (1 + wob), s * (1 - wob * 0.8), s * (1 + wob));
      }
    });
  }

  // ==================== 交互入口与四阶段剧情状态机 ====================

  isStoryBusy() {
    return (
      this.state === 'dialogue' ||
      this.state === 'backflip' ||
      this.state === 'fetch_scarf' ||
      this.state === 'reward'
    );
  }

  getClickAction(hitMesh) {
    if (this.state !== 'ready') return null;
    return hitMesh?.userData?.italyAction || null;
  }

  // 点击 6 号小金子：开心蹦跳庆祝 + 弹出人物名称云朵对话框！
  triggerJinziHop() {
    this.jinziBounceTime = 1.15;
    sfx.boing(3);
    getStoryDialogueUI().showDialogue({
      speaker: '6号小金子',
      speakerColor: '#D95842',
      html: '耶！那场 <b class="hl">意大利 SIGISMONDI 杯 7 战 7 胜</b> 超燃的！快点旁边的 <b class="hl">孟新艺</b>，看他重现红衣后空翻并领取夺冠围巾吧~',
      hint: '点击继续 ▼',
    });
  }

  // 点击讲解员「孟新艺」（或主角近身触发）：启动四阶段剧情 / 已领取则提供重播空翻
  interactWithMeng(lyu) {
    if (this.state !== 'ready') return false;
    this.activeLyu = lyu;

    // 让主角站定并面向孟新艺
    if (lyu) {
      const mengW = this.toWorld(this.meng.root.position.x, 0, this.meng.root.position.z);
      lyu.faceTowards(mengW.x - lyu.position.x, mengW.z - lyu.position.z);
    }

    // 同步一次背包状态，避免重复发放围巾
    const inv = playerStore.profile?.inventory || [];
    this.scarfClaimed = inv.some((x) => x.id === 'scarf_2014_sigismondi');

    if (this.scarfClaimed) {
      this.state = 'dialogue';
      sfx.pop(2);
      this.ui.showDialogue('7 战 7 胜的意大利夺冠围巾已经收进你的荣誉柜啦！想再看一次夺冠空翻庆祝吗？', {
        buttons: [
          {
            label: '再看一次空翻',
            primary: true,
            onClick: () => {
              sfx.pop(4);
              this.isReplayOnly = true;
              this.startBackflip();
            },
          },
          {
            label: '先去逛逛',
            primary: false,
            onClick: () => {
              sfx.pop(1);
              this.ui.hideDialogue();
              this.state = 'ready';
            },
          },
        ],
      });
      return true;
    }

    // 首次完整四阶段剧情：阶段 1 夺冠历程对话讲解
    this.isReplayOnly = false;
    this.state = 'dialogue';
    this.dialogueIdx = 0;
    sfx.pop(2);
    this.showDialogueStep(0);
    return true;
  }

  showDialogueStep(idx) {
    const lines = [
      '欢迎来到 5 月 30 日意大利 SIGISMONDI 杯！那届比赛我们 2014 级 7 战 7 胜，一路拼到了决赛点球大战！',
      '我罚进决胜点球的那一刻太激动了！看好了，现在给你现场还原一次空翻庆祝，然后去给你拿纪念围巾~',
    ];
    this.ui.showDialogue(lines[idx], {
      hint: idx === 0 ? '点击继续 (1/2) ▼' : '点击观看空翻庆祝 ▶',
      onClick: () => {
        sfx.tick();
        if (idx === 0) {
          this.dialogueIdx = 1;
          this.showDialogueStep(1);
        } else {
          this.startBackflip();
        }
      },
    });
  }

  // 阶段 2：红衣后空翻名场面（总时长 1.35s）
  startBackflip() {
    this.ui.hideDialogue();
    this.ui.showRewardToast(false);
    this.state = 'backflip';
    this.flipTime = 0;
    this.flipFlags = {};
    this.jinziBounceTime = 1.6;
    this.meng.root.position.copy(this.mengHomeLocal);
    this.meng.root.rotation.y = 0.20;
    if (this.mengHeldScarf) this.mengHeldScarf.visible = false;
  }

  // 阶段 3：小跑去围巾架取围巾并递给玩家（0.75s 跑去 + 0.25s 取围巾 + 0.75s 捧回）
  startFetchScarf() {
    this.state = 'fetch_scarf';
    this.fetchTime = 0;
    this.fetchFlags = {};
    // 根据玩家当前位置计算合理递送点（留在草坪舒适范围内）
    if (this.activeLyu) {
      const lyuLocal = this.toLocal(this.activeLyu.position.x, this.activeLyu.position.z);
      const clampedX = THREE.MathUtils.clamp(lyuLocal.x, -0.5, 1.45);
      const clampedZ = THREE.MathUtils.clamp(lyuLocal.z, -0.2, 1.75);
      this.deliverSpotLocal.set(clampedX - 0.68, 0, clampedZ - 0.12);
    } else {
      this.deliverSpotLocal.set(0.05, 0, 0.35);
    }
  }

  // 阶段 4：冠军毛巾入袋收集（弹出与9号球衣同款的中央闪光展示 → 飞入右下角小背包！）与抽卡券联动
  async startRewardStage() {
    this.state = 'reward';
    this.scarfClaimed = true;
    if (this.rackScarfRemovable) this.rackScarfRemovable.visible = false;
    if (this.rackClaimedSparkle) this.rackClaimedSparkle.visible = true;

    sfx.treasure();
    this.spawnConfettiRing(this.meng.root.position.x, this.meng.root.position.z, 0.65);

    // 写入玩家背包与荣誉陈列柜，并额外获赠 1 张球星抽卡券！
    await playerStore.collectItem({
      id: 'scarf_2014_sigismondi',
      name: '2014级意大利夺冠毛巾',
      category: 'scarf',
      scene: 'italy_flip',
      meta: { scene: 'italy_flip', date: '2026-05-30', tournament: 'SIGISMONDI Cup' },
    });
    await playerStore.grantGachaTicket?.(1, 'italy_flip_scarf');
    if (this.onRewardCollected) this.onRewardCollected();

    // 孟新艺捧出真实冠军毛巾 + 云朵对话框，点击即触发「毛巾飞到屏幕中央闪手绘光 → 抛物线飞入右下角小背包」动画！
    this.ui.showRewardToast(false);
    this.ui.showDialogue('7 战 7 胜的冠军纪念毛巾送给你！快收入小背包里，还附赠 1 张球星抽卡券哦~', {
      hint: '点击收入小背包 ✨',
      onClick: () => {
        const startWorldPos = this.getHeldScarfWorldPos();
        this.ui.hideDialogue();
        this.ui.showRewardToast(false);
        if (this.mengHeldScarf) this.mengHeldScarf.visible = false;

        if (this.onCollectScarfShowcase) {
          this.onCollectScarfShowcase({
            worldPos: startWorldPos,
            onComplete: () => {
              this.resetMengToHome();
              this.state = 'ready';
            },
          });
        } else {
          sfx.bagZip();
          this.resetMengToHome();
          this.state = 'ready';
        }
      },
    });
  }

  // 触发地面彩纸爆发环
  spawnConfettiRing(cx, cz, baseY = 0.25) {
    this.confetti.forEach((c, i) => {
      const a = (i / this.confetti.length) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const spd = 1.4 + Math.random() * 2.1;
      c.mesh.visible = true;
      c.mesh.position.set(cx + Math.cos(a) * 0.25, baseY + Math.random() * 0.35, cz + Math.sin(a) * 0.25);
      c.vel.set(Math.cos(a) * spd, 1.9 + Math.random() * 2.1, Math.sin(a) * spd);
      c.rotSpd.set(4 + (i % 5), 5 + (i % 4), 3 + (i % 6));
    });
  }

  spawnFlipStar(x, y, z) {
    const slot = this.flipTrails.find((it) => it.kind === 'star' && it.age >= it.life);
    if (!slot) return;
    slot.age = 0;
    slot.life = 0.52 + Math.random() * 0.22;
    slot.sprite.visible = true;
    slot.sprite.position.set(x + (Math.random() - 0.5) * 0.25, y + (Math.random() - 0.5) * 0.25, z + (Math.random() - 0.5) * 0.2);
    slot.vel.set((Math.random() - 0.5) * 0.9, 0.35 + Math.random() * 0.6, (Math.random() - 0.5) * 0.9);
    slot.sprite.material.opacity = 1;
  }

  // ==================== 每帧更新（返回专属镜头覆写或 null） ====================
  update(dt, lyu) {
    this.time += dt;
    if (lyu) this.activeLyu = lyu;

    // 1. 未触发态：仅显示蜡笔草坪底垫 + 浮动白色手绘向下箭头 ⇩
    if (this.state === 'dormant') {
      if (this.portalArrow) {
        this.portalArrow.visible = true;
        this.portalArrow.position.y = 1.32 + Math.sin(this.time * 3.3 + 0.6) * 0.12;
      }
      return null;
    }

    // 触发后箭头弹缩退场
    if (this.portalArrow && this.portalArrow.visible) {
      const s = Math.max(0, this.portalArrow.scale.x - dt * 2.6);
      this.portalArrow.scale.set(s, s * 1.1, 1);
      if (s <= 0.01) this.portalArrow.visible = false;
    }

    // 2. 0→1 生长阶段
    if (this.state === 'building') {
      this.buildTime += dt * (this.buildSpeed || 1.0);
      this.applyTimeline(this.buildTime, true);
      if (this.buildTime >= 2.42) {
        this.state = 'ready';
        this.applyTimeline(3.0, false);
      }
    }

    // 意大利三色小彩旗微风摆动
    this.buntingFlags.forEach((f) => {
      f.mesh.rotation.x = Math.sin(this.time * 3.6 + f.phase) * 0.14;
    });

    // 围巾架领取后星芒呼吸闪烁
    if (this.rackClaimedSparkle && this.rackClaimedSparkle.visible) {
      const s = 0.24 + Math.sin(this.time * 4.2) * 0.06;
      this.rackClaimedSparkle.scale.set(s, s, 1);
      this.rackClaimedSparkle.material.rotation = Math.sin(this.time * 2.2) * 0.25;
    }

    // 更新空翻星芒轨迹与彩纸粒子
    for (const it of this.flipTrails) {
      if (it.kind === 'star' && it.sprite.visible) {
        it.age += dt;
        const u = it.age / it.life;
        if (u >= 1) {
          it.sprite.visible = false;
        } else {
          it.sprite.position.addScaledVector(it.vel, dt);
          const sc = (1 - u) * 0.26;
          it.sprite.scale.set(sc, sc, 1);
          it.sprite.material.opacity = 1 - u;
        }
      }
    }
    for (const c of this.confetti) {
      if (!c.mesh.visible) continue;
      c.vel.y -= 3.6 * dt;
      c.vel.multiplyScalar(1 - dt * 0.7);
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.rotSpd.x * dt;
      c.mesh.rotation.y += c.rotSpd.y * dt;
      c.mesh.rotation.z += c.rotSpd.z * dt;
      if (c.mesh.position.y <= 0.025) c.mesh.visible = false;
    }

    // 6号小金子动画：待机单爪轻贴嘴边招牌庆祝动作；点击或空翻联动时开心蹦跳！
    if (this.jinzi) {
      const cheering = this.state === 'backflip' || this.state === 'reward' || this.jinziBounceTime > 0;
      if (this.jinziBounceTime > 0) this.jinziBounceTime = Math.max(0, this.jinziBounceTime - dt);

      if (cheering) {
        const hop = Math.abs(Math.sin(this.time * 10.5)) * 0.24;
        this.jinzi.body.position.y = -0.56 + hop;
        this.jinzi.body.rotation.z = Math.sin(this.time * 5.25) * 0.10;
        this.jinzi.armL.rotation.x = -1.65 + Math.sin(this.time * 14) * 0.28;
        this.jinzi.armL.rotation.z = -0.35;
        this.jinzi.armR.rotation.x = -1.65 - Math.sin(this.time * 14) * 0.28;
        this.jinzi.armR.rotation.z = 0.35;
        const sh = 1 - hop * 0.9;
        this.jinzi.shadow.scale.set(sh, sh, 1);
      } else {
        // 可爱的单爪轻贴嘴边招牌庆祝小动作
        const br = Math.sin(this.time * 2.6) * 0.022;
        this.jinzi.body.position.y = -0.56;
        this.jinzi.body.scale.set(1 - br * 0.5, 1 + br, 1 - br * 0.5);
        this.jinzi.body.rotation.z = Math.sin(this.time * 1.8) * 0.035;
        this.jinzi.headGroup.rotation.z = Math.sin(this.time * 2.1) * 0.05;
        // 右爪轻抬贴在嘴边，左爪自然轻垂
        this.jinzi.armR.rotation.x = -1.25 + Math.sin(this.time * 3.0) * 0.06;
        this.jinzi.armR.rotation.z = -0.48;
        this.jinzi.armL.rotation.x = 0.08;
        this.jinzi.armL.rotation.z = -0.05;
        this.jinzi.shadow.scale.set(1, 1, 1);
      }
    }

    // 3. 讲解员「孟新艺」各阶段动画与专属运镜
    if (this.state === 'ready' && this.meng) {
      const br = Math.sin(this.time * 2.4) * 0.022;
      this.meng.body.scale.set(1 - br * 0.5, 1 + br, 1 - br * 0.5);
      this.meng.flipPivot.position.set(0, 0.56, 0);
      this.meng.flipPivot.rotation.set(0, 0, 0);
      this.meng.legL.rotation.x = 0;
      this.meng.legR.rotation.x = 0;

      // 玩家靠近时面向主角轻快挥手
      let nearPlayer = false;
      if (lyu) {
        const lp = this.toLocal(lyu.position.x, lyu.position.z);
        const dist = Math.hypot(lp.x - this.meng.root.position.x, lp.z - this.meng.root.position.z);
        if (dist < 3.4) {
          nearPlayer = true;
          const targetYaw = Math.atan2(lp.x - this.meng.root.position.x, lp.z - this.meng.root.position.z);
          let dy = targetYaw - this.meng.root.rotation.y;
          dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          this.meng.root.rotation.y += dy * Math.min(1, dt * 6);
        }
      }
      if (nearPlayer) {
        this.meng.armR.rotation.x = -1.85;
        this.meng.armR.rotation.z = 0.25 + Math.sin(this.time * 10.5) * 0.30;
        this.meng.armL.rotation.x = -0.15;
        this.meng.armL.rotation.z = 0;
      } else {
        this.meng.armR.rotation.x = Math.sin(this.time * 2.0) * 0.08;
        this.meng.armR.rotation.z = 0;
        this.meng.armL.rotation.x = -Math.sin(this.time * 2.0) * 0.08;
        this.meng.armL.rotation.z = 0;
      }
      return null;
    }

    // 阶段 1：对话讲解镜头推近（pitchDeg: 40, yawDeg: -22, zoom: 1.15）
    if (this.state === 'dialogue') {
      const br = Math.sin(this.time * 4.5) * 0.028;
      this.meng.body.scale.set(1 - br * 0.4, 1 + br, 1 - br * 0.4);
      this.meng.headGroup.rotation.x = Math.sin(this.time * 5.2) * 0.06;
      this.meng.armR.rotation.x = -1.1 + Math.sin(this.time * 6.5) * 0.18;
      this.meng.armL.rotation.x = -0.5 + Math.cos(this.time * 6.5) * 0.12;

      const mengW = this.toWorld(this.meng.root.position.x, 0.55, this.meng.root.position.z);
      const mid = lyu
        ? new THREE.Vector3().lerpVectors(new THREE.Vector3(lyu.position.x, 0.52, lyu.position.z), mengW, 0.55)
        : mengW;
      return { target: mid, pitchDeg: 40, yawDeg: -22, zoom: 1.15, damp: 4.5 };
    }

    // 阶段 2：红衣后空翻名场面（严格四拍缓动，总时长 1.35s）
    if (this.state === 'backflip') {
      this.flipTime += dt;
      const t = this.flipTime;
      const pivot = this.meng.flipPivot;
      const body = this.meng.body;

      // 隐藏速度弧默认状态
      const arcs = this.flipTrails.filter((it) => it.kind === 'arc');

      if (t < 0.20) {
        // 第 1 拍（0.00s ~ 0.20s）：蓄力下蹲
        const u = smoothstep(t / 0.20);
        body.scale.set(1 + 0.12 * u, 1 - 0.16 * u, 1 + 0.12 * u);
        pivot.position.set(0, 0.56 - 0.08 * u, 0);
        pivot.rotation.set(0.18 * u, 0, 0);
        this.meng.armL.rotation.x = 0.85 * u;
        this.meng.armR.rotation.x = 0.85 * u;
        this.meng.shadow.scale.set(1 + 0.08 * u, 1 + 0.08 * u, 1);
        arcs.forEach((a) => { a.sprite.visible = false; });
      } else if (t < 0.92) {
        // 第 2 拍（0.20s ~ 0.92s）：腾空后空翻 360°（沿抛物线跃起 1.42 + easeInOutQuad 空中微滞空感）
        if (!this.flipFlags.takeoff) {
          this.flipFlags.takeoff = true;
          sfx.boing(2);
          sfx.whoosh();
        }
        const p = (t - 0.20) / 0.72;
        const yJump = Math.sin(p * Math.PI) * 1.42;
        const flipAngle = -Math.PI * 2 * easeInOutQuad(p);

        pivot.position.set(0, 0.56 + yJump, 0);
        pivot.rotation.set(flipAngle, 0, 0);
        // 空中微微收紧拉长，更有卡通弹性
        const stretch = 1 + Math.sin(p * Math.PI) * 0.06;
        body.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));

        // 空中双臂展开平衡、双腿微收
        this.meng.armL.rotation.x = -1.6;
        this.meng.armR.rotation.x = -1.6;
        this.meng.armL.rotation.z = -0.35;
        this.meng.armR.rotation.z = 0.35;
        this.meng.legL.rotation.x = 0.45 * Math.sin(p * Math.PI);
        this.meng.legR.rotation.x = 0.45 * Math.sin(p * Math.PI);

        // 接触阴影随高度缩小变淡
        const hs = Math.max(0.32, 1 - yJump * 0.42);
        this.meng.shadow.scale.set(hs, hs, 1);
        this.meng.shadow.material.opacity = 0.50 * hs;

        // 沿轨迹显示手绘感圆弧速度线 & 彩铅小星星
        arcs.forEach((a) => {
          a.sprite.visible = true;
          a.sprite.position.set(
            this.meng.root.position.x + a.side * 0.14,
            0.58 + yJump,
            this.meng.root.position.z - 0.08
          );
          a.sprite.material.rotation = flipAngle * 0.7 + (a.side > 0 ? 0 : Math.PI);
          a.sprite.material.opacity = Math.sin(p * Math.PI) * 0.75;
        });

        // 每 ~0.07s 在头顶与脚底轨迹播撒彩铅小星星
        const stepIdx = Math.floor(p * 10);
        if (!this.flipFlags['star_' + stepIdx]) {
          this.flipFlags['star_' + stepIdx] = true;
          const headY = 0.56 + yJump + Math.cos(flipAngle) * 0.48;
          const headZ = this.meng.root.position.z + Math.sin(flipAngle) * 0.48;
          this.spawnFlipStar(this.meng.root.position.x, headY, headZ);
          this.spawnFlipStar(this.meng.root.position.x, 0.56 + yJump - Math.cos(flipAngle) * 0.45, this.meng.root.position.z - Math.sin(flipAngle) * 0.45);
        }
      } else if (t < 1.12) {
        // 第 3 拍（0.92s ~ 1.12s）：弹性缓冲落地 (1.16, 0.80, 1.16) → (0.96, 1.05, 0.96) → (1, 1, 1)
        if (!this.flipFlags.landed) {
          this.flipFlags.landed = true;
          sfx.clack(2);
          sfx.cheer();
          this.spawnConfettiRing(this.meng.root.position.x, this.meng.root.position.z, 0.22);
        }
        arcs.forEach((a) => { a.sprite.visible = false; });
        const u = (t - 0.92) / 0.20;
        pivot.position.set(0, 0.56, 0);
        pivot.rotation.set(0, 0, 0);
        this.meng.legL.rotation.x = 0;
        this.meng.legR.rotation.x = 0;

        let sx = 1, sy = 1, sz = 1;
        if (u < 0.45) {
          const k = smoothstep(u / 0.45);
          sx = sz = THREE.MathUtils.lerp(1.16, 0.96, k);
          sy = THREE.MathUtils.lerp(0.80, 1.05, k);
        } else {
          const k = smoothstep((u - 0.45) / 0.55);
          sx = sz = THREE.MathUtils.lerp(0.96, 1.0, k);
          sy = THREE.MathUtils.lerp(1.05, 1.0, k);
        }
        body.scale.set(sx, sy, sz);
        this.meng.shadow.scale.set(sx, sx, 1);
        this.meng.shadow.material.opacity = 0.50;
      } else if (t < 1.35) {
        // 第 4 拍（1.12s ~ 1.35s）：高举双臂向主角点头欢呼定格
        const u = (t - 1.12) / 0.23;
        pivot.position.set(0, 0.56, 0);
        pivot.rotation.set(0, 0, 0);
        body.scale.set(1, 1, 1);
        this.meng.armL.rotation.x = -2.25;
        this.meng.armR.rotation.x = -2.25;
        this.meng.armL.rotation.z = -0.22;
        this.meng.armR.rotation.z = 0.22;
        this.meng.headGroup.rotation.x = Math.sin(u * Math.PI * 2) * 0.16;
      } else {
        // 后空翻完成：重播模式回到 ready，首次剧情进入阶段 3 取围巾！
        this.meng.headGroup.rotation.x = 0;
        if (this.isReplayOnly) {
          this.resetMengToHome();
          this.state = 'ready';
          return null;
        } else {
          this.startFetchScarf();
        }
      }

      const flipTarget = this.toWorld(this.meng.root.position.x, 0.78, this.meng.root.position.z);
      return { target: flipTarget, pitchDeg: 28, yawDeg: -34, zoom: 1.24, damp: 5.5 };
    }

    // 阶段 3：小跑去围巾架取围巾并递给玩家（0.75s 跑去 + 0.25s 取围巾 + 0.75s 捧回）
    if (this.state === 'fetch_scarf') {
      this.fetchTime += dt;
      const t = this.fetchTime;

      const animateRun = (runT, holdingScarf = false) => {
        const ph = runT * 14.0;
        const hop = Math.abs(Math.sin(ph)) * 0.09;
        this.meng.flipPivot.position.set(0, 0.56 + hop, 0);
        this.meng.flipPivot.rotation.set(0.08, 0, Math.sin(ph) * 0.06);
        this.meng.legL.rotation.x = Math.sin(ph) * 0.65;
        this.meng.legR.rotation.x = -Math.sin(ph) * 0.65;
        if (holdingScarf) {
          // 双爪向前捧着发光围巾
          this.meng.armL.rotation.x = -1.15;
          this.meng.armR.rotation.x = -1.15;
          this.meng.armL.rotation.z = 0.28;
          this.meng.armR.rotation.z = -0.28;
        } else {
          this.meng.armL.rotation.x = -Math.sin(ph) * 0.55;
          this.meng.armR.rotation.x = Math.sin(ph) * 0.55;
          this.meng.armL.rotation.z = 0;
          this.meng.armR.rotation.z = 0;
        }
      };

      if (t < 0.75) {
        // 0.00s ~ 0.75s：小跑至左侧木质围巾架前
        const u = smoothstep(t / 0.75);
        this.meng.root.position.lerpVectors(this.mengHomeLocal, this.rackApproachLocal, u);
        const dir = new THREE.Vector3().subVectors(this.rackApproachLocal, this.mengHomeLocal);
        this.meng.root.rotation.y = Math.atan2(dir.x, dir.z);
        animateRun(t, false);
        if (Math.floor(t * 6) !== Math.floor((t - dt) * 6)) sfx.step();
      } else if (t < 1.00) {
        // 0.75s ~ 1.00s：停顿 0.25s 伸手从架上取下迷你 2014 级蓝白纪念围巾
        this.meng.root.position.copy(this.rackApproachLocal);
        this.meng.root.rotation.y = Math.atan2(-1.42 - this.rackApproachLocal.x, -0.96 - this.rackApproachLocal.z);
        this.meng.flipPivot.position.set(0, 0.56, 0);
        this.meng.flipPivot.rotation.set(0, 0, 0);
        this.meng.legL.rotation.x = 0;
        this.meng.legR.rotation.x = 0;
        this.meng.armL.rotation.x = -1.35;
        this.meng.armR.rotation.x = -1.35;
        if (!this.fetchFlags.grabbed && t >= 0.85) {
          this.fetchFlags.grabbed = true;
          if (this.rackScarfRemovable) this.rackScarfRemovable.visible = false;
          if (this.mengHeldScarf) this.mengHeldScarf.visible = true;
          sfx.pop(3);
        }
      } else if (t < 1.75) {
        // 1.00s ~ 1.75s：捧着围巾小跑回到主角吕孟洋正前方
        const u = smoothstep((t - 1.00) / 0.75);
        this.meng.root.position.lerpVectors(this.rackApproachLocal, this.deliverSpotLocal, u);
        const dir = new THREE.Vector3().subVectors(this.deliverSpotLocal, this.rackApproachLocal);
        this.meng.root.rotation.y = Math.atan2(dir.x, dir.z);
        animateRun(t - 1.00, true);
        if (Math.floor(t * 6) !== Math.floor((t - dt) * 6)) sfx.step();
      } else {
        // 面向主角举起围巾，进入阶段 4 收集入袋！
        this.meng.root.position.copy(this.deliverSpotLocal);
        this.meng.flipPivot.position.set(0, 0.56, 0);
        this.meng.flipPivot.rotation.set(0, 0, 0);
        this.meng.legL.rotation.x = 0;
        this.meng.legR.rotation.x = 0;
        if (lyu) {
          const lp = this.toLocal(lyu.position.x, lyu.position.z);
          this.meng.root.rotation.y = Math.atan2(lp.x - this.meng.root.position.x, lp.z - this.meng.root.position.z);
          const mw = this.toWorld(this.meng.root.position.x, 0, this.meng.root.position.z);
          lyu.faceTowards(mw.x - lyu.position.x, mw.z - lyu.position.z);
        }
        this.startRewardStage();
      }

      this.animateScarfSparkles();
      const focusW = this.toWorld(this.meng.root.position.x, 0.58, this.meng.root.position.z);
      return { target: focusW, pitchDeg: 38, yawDeg: -26, zoom: 1.18, damp: 4.8 };
    }

    // 阶段 4：围巾入袋收集展示
    if (this.state === 'reward') {
      const bob = Math.sin(this.time * 4.0) * 0.025;
      this.meng.flipPivot.position.set(0, 0.56 + bob, 0);
      this.meng.armL.rotation.x = -1.35;
      this.meng.armR.rotation.x = -1.35;
      this.meng.armL.rotation.z = 0.25;
      this.meng.armR.rotation.z = -0.25;
      this.animateScarfSparkles();

      const mengW = this.toWorld(this.meng.root.position.x, 0.62, this.meng.root.position.z);
      const mid = lyu
        ? new THREE.Vector3().lerpVectors(new THREE.Vector3(lyu.position.x, 0.56, lyu.position.z), mengW, 0.52)
        : mengW;
      return { target: mid, pitchDeg: 38, yawDeg: -24, zoom: 1.18, damp: 4.5 };
    }

    return null;
  }

  animateScarfSparkles() {
    if (!this.mengHeldScarf || !this.mengHeldScarf.visible) return;
    this.scarfSparkles.forEach((it) => {
      const p = 0.5 + 0.5 * Math.sin(this.time * 5.4 + it.phase);
      const s = 0.14 + p * 0.14;
      it.sprite.scale.set(s, s, 1);
      it.sprite.position.set(
        it.basePos.x,
        it.basePos.y + Math.sin(this.time * 3.5 + it.phase) * 0.04,
        it.basePos.z
      );
      it.sprite.material.opacity = 0.45 + p * 0.55;
    });
  }
}
