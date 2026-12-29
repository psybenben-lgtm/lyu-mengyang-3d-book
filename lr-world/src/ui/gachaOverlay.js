// ============================================================================
// 足球小将 3D 多卡包抽卡系统（gachaOverlay.js）
// 流程：
//   1. 3类卡包 3D 铝箔预览选择（小动物系列 + 2个预留空缺卡包接入口）
//   2. 拟真小手直接撕拉锯齿封口 + 3颗金星阻尼/震动/弹大进度条 + 逐步爆金光
//   3. 3D 纯净双面卡斜切入境 → 整体斜着转一圈 → 自由 360° 交互翻动
//   4. 强化卡面陈列的博物馆展示台（分系列切换 + 预留卡位）
// ============================================================================
import * as THREE from 'three';
import { initAudio, sfx } from '../audio.js';
import { FONT } from '../textures.js';
import {
  CARD_PACKS,
  ALL_GACHA_CARDS,
  FINISH_TIERS,
  getPackById,
  getEffectiveCardsForPack,
  rollCardFinish,
  getFinishInfo,
} from '../config/cardPacks.js';
import { STARDUST_PER_TICKET, INITIAL_GACHA_TICKETS } from '../services/playerStore.js';

const packsIcon = new URL('../parkUI/packs.webp', import.meta.url).href;
const ticketIcon = new URL('../parkUI/ticket.webp', import.meta.url).href;
const collectionIcon = new URL('../parkUI/collected.webp', import.meta.url).href;

export const MIXED_GACHA_CARDS = ALL_GACHA_CARDS;
export const GACHA_POOLS = {
  mixed: { id: 'mixed', label: '十周年星光混池', cards: ALL_GACHA_CARDS },
};
export { CARD_PACKS };

function findCardByIdOrAlias(cardId) {
  if (!cardId) return ALL_GACHA_CARDS[1] || ALL_GACHA_CARDS[0];
  return (
    ALL_GACHA_CARDS.find((c) => c.id === cardId) ||
    ALL_GACHA_CARDS.find((c) => c.id === `ani_${cardId}` || c.id.endsWith(`_${cardId}`)) ||
    ALL_GACHA_CARDS[1] ||
    ALL_GACHA_CARDS[0]
  );
}

function clamp01(x) { return Math.max(0, Math.min(1, x)); }
function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
function easeInOutCubic(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
function easeInOutQuad(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
function easeOutBack(x) {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

// 运行时透明留白自动裁切工具：
// 即使后续新接入的卡面 PNG 带有 1024x1024 外圈透明留白，也会自动紧贴内容裁切，杜绝外框/悬空边
const trimmedUrlCache = new Map();
const trimmedTexCache = new Map();

function loadImageEl(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function cropTransparentCanvas(img) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  let data;
  try {
    data = ctx.getImageData(0, 0, w, h).data;
  } catch (_) {
    return c;
  }
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (data[row + x * 4 + 3] > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return c;
  const padLeft = minX;
  const padTop = minY;
  const padRight = w - 1 - maxX;
  const padBottom = h - 1 - maxY;
  if (padLeft <= 2 && padTop <= 2 && padRight <= 2 && padBottom <= 2) {
    return c;
  }
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  out.getContext('2d').drawImage(c, minX, minY, cw, ch, 0, 0, cw, ch);
  return out;
}

async function getTrimmedCardAsset(url) {
  if (trimmedUrlCache.has(url)) return trimmedUrlCache.get(url);
  const promise = loadImageEl(url).then((img) => {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (String(url).toLowerCase().endsWith('.webp')) {
      return { img, canvas: null, dataUrl: url, aspect: w / Math.max(1, h) };
    }
    const canvas = cropTransparentCanvas(img);
    const isAlreadyTight = canvas.width === w && canvas.height === h;
    const dataUrl = isAlreadyTight ? url : canvas.toDataURL('image/png');
    const aspect = canvas.width / Math.max(1, canvas.height);
    return { img, canvas, dataUrl, aspect };
  }).catch(() => ({ img: null, canvas: null, dataUrl: url, aspect: 600 / 850 }));
  trimmedUrlCache.set(url, promise);
  return promise;
}

const _blank1x1 = (() => {
  const c = document.createElement('canvas');
  c.width = 1; c.height = 1;
  return c;
})();

function getTrimmedCardTexture(url) {
  if (trimmedTexCache.has(url)) return trimmedTexCache.get(url);
  const tex = new THREE.CanvasTexture(_blank1x1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  trimmedTexCache.set(url, tex);
  getTrimmedCardAsset(url).then(({ canvas, img }) => {
    const src = canvas || img;
    if (src) {
      tex.image = src;
      tex.needsUpdate = true;
    }
  });
  return tex;
}

// 为预留空缺卡包生成高质感铝箔占位纹理（与图 2 同款 3D 铝箔锯齿模型完美贴合）
function makePlaceholderPackTex(pack, isBack = false) {
  const th = pack.placeholderTheme || {
    bgTop: '#243B6B',
    bgMid: '#1C2E54',
    bgBot: '#13203C',
    accent: '#7DD3FC',
    gold: '#F6D365',
    tag: 'SERIES',
    title: pack.name,
    sub: '卡包美术位置预留',
    foot: 'COMING SOON',
  };
  const c = document.createElement('canvas');
  c.width = 540;
  c.height = 804;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 540, 804);
  g.addColorStop(0, th.bgTop);
  g.addColorStop(0.55, th.bgMid);
  g.addColorStop(1, th.bgBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 540, 804);

  // 斜向金属镭射网纹
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 2;
  for (let i = -800; i < 1400; i += 34) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 540, 804);
    ctx.stroke();
  }
  ctx.restore();

  // 居中光晕
  const rg = ctx.createRadialGradient(270, 360, 24, 270, 360, 240);
  rg.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
  rg.addColorStop(0.6, 'rgba(125, 211, 252, 0.08)');
  rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 540, 804);

  // 内框装饰
  ctx.strokeStyle = 'rgba(246, 211, 101, 0.42)';
  ctx.lineWidth = 4;
  ctx.strokeRect(30, 52, 480, 700);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 64, 456, 676);

  // 顶部标签
  ctx.fillStyle = th.gold;
  ctx.font = `900 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(th.tag, 270, 134);

  // 中央虚线卡位徽章
  ctx.save();
  ctx.translate(270, 340);
  ctx.strokeStyle = th.accent;
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, 108, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.beginPath();
  ctx.arc(0, 0, 92, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFDF8';
  ctx.font = `900 84px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(isBack ? '✦' : '?', 0, 4);
  ctx.restore();

  // 系列标题
  ctx.fillStyle = '#FFFDF8';
  ctx.font = `900 40px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(th.title, 270, 520);

  ctx.fillStyle = th.accent;
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText(isBack ? '预留卡包背面贴图位' : th.sub, 270, 566);

  // 底部装饰条
  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.fillRect(30, 650, 480, 62);
  ctx.fillStyle = '#FDE68A';
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText(th.foot, 270, 688);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// 拟真指引小手 SVG（用于直接贴合在卡包撕开缝上提示并跟随撕拉）
const HAND_SVG = `
<svg viewBox="0 0 64 64" width="54" height="54" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <filter id="handShadow" x="-20%" y="-20%" width="150%" height="150%">
      <feDropShadow dx="0" dy="4" stdDeviation="3" flood-color="#1E140A" flood-opacity="0.45"/>
    </filter>
  </defs>
  <g filter="url(#handShadow)">
    <path d="M23 11C23 8.2 25.2 6 28 6C30.8 6 33 8.2 33 11V26H35.5C38 26 40 28 40 30.5V31.5H42.5C45 31.5 47 33.5 47 36V37H49C51.2 37 53 38.8 53 41V46.5C53 53.4 47.4 59 40.5 59H30.5C24.8 59 19.8 55.3 18.1 49.9L13.3 35.1C12.4 32.3 13.9 29.3 16.7 28.4C19.3 27.6 22.1 28.9 23.1 31.4L23 11Z" fill="#FFE2C6" stroke="#3A2A1E" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M28 11V24" stroke="#EAB892" stroke-width="2" stroke-linecap="round"/>
    <path d="M35.5 29V39" stroke="#3A2A1E" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M42.5 34.5V42" stroke="#3A2A1E" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="28" cy="10.5" r="3" fill="#FFF4E8" opacity="0.75"/>
  </g>
</svg>
`;

const STAR_SVG = `
<svg viewBox="0 0 48 48" width="34" height="34" xmlns="http://www.w3.org/2000/svg">
  <path class="star-shape" d="M24 3.5L29.9 15.5L43.2 17.4L33.6 26.8L35.9 40L24 33.7L12.1 40L14.4 26.8L4.8 17.4L18.1 15.5L24 3.5Z" stroke-width="2.6" stroke-linejoin="round"/>
</svg>
`;

export function createGachaSystemUI({
  gachaScene,
  playerStore,
  onPackOpen,
  onCollectionChanged,
  onCollectCardShowcase = null,
  onOpenQuestCenter = null,
}) {
  // 懒加载卡面资源：首屏启动不阻塞下载 37 张卡图，进入展示台或抽卡时再按需加载
  const style = document.createElement('style');
  style.textContent = `
    /* ================= 抽卡全屏舞台 ================= */
    .gacha-overlay {
      position: fixed; inset: 0; z-index: 48;
      background: radial-gradient(circle at 50% 44%, rgba(28, 42, 54, 0.42) 0%, rgba(14, 20, 30, 0.72) 100%);
      backdrop-filter: blur(5px); -webkit-backdrop-filter: blur(5px);
      color: #F8FAFC; opacity: 0; visibility: hidden; pointer-events: none;
      transition: opacity 0.32s ease, visibility 0.32s ease;
      font-family: ${FONT}; overflow: hidden;
    }
    .gacha-overlay.visible { opacity: 1; visibility: visible; pointer-events: auto; }
    .gacha-overlay:not(.visible) * { pointer-events: none !important; }

    #gc-three-canvas {
      position: absolute; inset: 0; width: 100%; height: 100%; z-index: 2; touch-action: none;
    }

    /* 逐步爆金光全屏氛围光晕层 */
    #gc-gold-aura {
      position: absolute; inset: 0; z-index: 1; pointer-events: none;
      background: radial-gradient(circle at 50% 46%, rgba(254, 240, 138, 0.85) 0%, rgba(250, 204, 21, 0.45) 26%, rgba(245, 158, 11, 0.14) 55%, transparent 78%);
      opacity: 0; transform: scale(0.72);
      transition: opacity 0.18s ease, transform 0.22s ease;
      mix-blend-mode: screen;
    }
    #gc-gold-flash {
      position: absolute; inset: 0; z-index: 18; pointer-events: none;
      background: radial-gradient(circle at 50% 46%, #FFFFFF 0%, #FEF08A 35%, rgba(251, 191, 36, 0.4) 68%, transparent 100%);
      opacity: 0;
    }

    .gc-ov-top {
      position: absolute; top: max(14px, env(safe-area-inset-top, 14px));
      left: 16px; right: 16px; z-index: 25;
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      pointer-events: none;
    }
    .gc-ov-top > * { pointer-events: auto; }
    .gc-glass-pill {
      display: inline-flex; align-items: center; gap: 7px; padding: 7px 14px;
      border-radius: 999px; background: rgba(252, 248, 238, 0.94); color: #3A322C;
      border: 2px solid #3A322C; font-family: ${FONT}; font-size: 13px; font-weight: 700; cursor: pointer;
      box-shadow: 0 3px 0 #3A322C; white-space: nowrap;
      transition: transform 0.14s ease;
    }
    .gc-glass-pill:hover { transform: translateY(-1px); }

    /* ================= 3 颗金星开包进度条 ================= */
    #gc-star-hud {
      position: absolute; top: max(68px, calc(env(safe-area-inset-top, 14px) + 52px));
      left: 50%; transform: translateX(-50%); z-index: 22;
      display: none; flex-direction: column; align-items: center; gap: 8px;
      pointer-events: none;
    }
    #gc-star-hud.show { display: flex; }
    .gc-star-track {
      position: relative; display: flex; align-items: center; gap: 38px;
      padding: 8px 22px; border-radius: 999px;
      background: rgba(22, 28, 40, 0.62); border: 1.5px solid rgba(253, 224, 71, 0.35);
      backdrop-filter: blur(8px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
    }
    .gc-star-rail-bg {
      position: absolute; left: 34px; right: 34px; top: 50%; height: 6px;
      transform: translateY(-50%); border-radius: 999px;
      background: rgba(255, 255, 255, 0.16); overflow: hidden;
    }
    .gc-star-rail-fill {
      height: 100%; width: 0%; border-radius: 999px;
      background: linear-gradient(90deg, #F59E0B, #FDE047, #FFFBEB);
      box-shadow: 0 0 14px rgba(253, 224, 71, 0.9);
      transition: width 0.06s linear;
    }
    .gc-star-node {
      position: relative; z-index: 2; width: 36px; height: 36px;
      display: flex; align-items: center; justify-content: center;
      transition: transform 0.2s ease, filter 0.2s ease;
    }
    .gc-star-node .star-shape {
      fill: rgba(45, 52, 68, 0.85);
      stroke: rgba(253, 224, 71, 0.48);
      transition: fill 0.18s ease, stroke 0.18s ease;
    }
    .gc-star-node.lit .star-shape {
      fill: #FACC15;
      stroke: #FFFBEB;
    }
    .gc-star-node.lit {
      filter: drop-shadow(0 0 12px rgba(250, 204, 21, 0.95)) drop-shadow(0 0 24px rgba(245, 158, 11, 0.65));
      transform: scale(1.16);
    }
    .gc-star-node.pop {
      animation: gcStarPop 0.52s cubic-bezier(0.22, 1.6, 0.36, 1);
    }
    .gc-star-ring {
      position: absolute; inset: -6px; border-radius: 50%;
      border: 2.5px solid #FEF08A; opacity: 0; pointer-events: none;
    }
    .gc-star-node.pop .gc-star-ring {
      animation: gcStarRing 0.55s ease-out forwards;
    }
    @keyframes gcStarPop {
      0% { transform: scale(0.85); }
      40% { transform: scale(1.68) rotate(-10deg); }
      72% { transform: scale(1.06) rotate(4deg); }
      100% { transform: scale(1.16) rotate(0deg); }
    }
    @keyframes gcStarRing {
      0% { transform: scale(0.55); opacity: 0.95; }
      100% { transform: scale(2.15); opacity: 0; }
    }
    .gc-star-tip {
      font-size: 13px; font-weight: 700; color: #FEF9C3;
      text-shadow: 0 2px 10px rgba(0, 0, 0, 0.65);
      letter-spacing: 0.3px;
    }

    /* ================= 拟真小手撕口交互层 ================= */
    #gc-tear-guide {
      position: absolute; inset: 0; z-index: 16; pointer-events: none;
      display: none;
    }
    #gc-tear-guide.show { display: block; }
    .gc-seam-line {
      position: absolute; height: 4px; border-radius: 999px;
      background: repeating-linear-gradient(90deg, rgba(254, 240, 138, 0.95) 0 10px, transparent 10px 18px);
      box-shadow: 0 0 14px rgba(253, 224, 71, 0.85);
      transform: translateY(-50%);
      transition: opacity 0.2s ease;
    }
    .gc-seam-glow-bar {
      position: absolute; height: 8px; border-radius: 999px;
      background: linear-gradient(90deg, #F59E0B, #FEF08A, #FFFFFF);
      box-shadow: 0 0 20px 4px rgba(253, 224, 71, 0.95);
      transform: translateY(-50%);
      width: 0; opacity: 0;
    }
    .gc-tear-hand {
      position: absolute; width: 54px; height: 54px;
      transform: translate(-18px, -10px);
      pointer-events: none;
      transition: transform 0.12s ease;
    }
    .gc-tear-hand.idle {
      animation: gcHandIdleHint 1.6s ease-in-out infinite;
    }
    .gc-tear-hand.pinching {
      transform: translate(-18px, -10px) scale(0.92) rotate(-14deg);
    }
    @keyframes gcHandIdleHint {
      0% { transform: translate(-18px, -10px) translateX(0px) rotate(-6deg); opacity: 0.95; }
      65% { transform: translate(-18px, -10px) translateX(64px) rotate(6deg); opacity: 1; }
      100% { transform: translate(-18px, -10px) translateX(0px) rotate(-6deg); opacity: 0.95; }
    }

    /* ================= 3 类卡包选包 UI ================= */
    .gc-select-arrows {
      position: absolute; top: 50%; left: 0; right: 0; transform: translateY(-50%);
      z-index: 20; display: none; justify-content: space-between;
      padding: 0 max(18px, 4vw); pointer-events: none;
    }
    .gc-select-arrows.show { display: flex; }
    .gc-arrow-btn {
      pointer-events: auto; width: 48px; height: 48px; border-radius: 50%;
      border: 2.5px solid #3A322C; background: rgba(252, 248, 238, 0.94); color: #3A322C;
      font-size: 26px; font-weight: 900; line-height: 1; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 0 #3A322C, 0 10px 24px rgba(0, 0, 0, 0.28);
      transition: transform 0.15s ease;
    }
    .gc-arrow-btn:hover { transform: scale(1.08); }
    .gc-arrow-btn:active { transform: translateY(2px) scale(0.96); }

    .gc-select-header {
      position: absolute; top: max(68px, calc(env(safe-area-inset-top, 14px) + 52px));
      left: 50%; transform: translateX(-50%); z-index: 20;
      display: none; flex-direction: column; align-items: center; gap: 4px;
      text-align: center; pointer-events: none;
    }
    .gc-select-header.show { display: flex; }
    .gc-select-title {
      font-size: 20px; font-weight: 900; color: #FFFDF8;
      text-shadow: 0 3px 14px rgba(0, 0, 0, 0.55);
    }
    .gc-select-sub {
      font-size: 12.5px; color: rgba(248, 250, 252, 0.85);
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
    }

    /* ================= 底部交互栏 ================= */
    .gc-bottom-dock {
      position: absolute; bottom: max(18px, env(safe-area-inset-bottom, 18px));
      left: 50%; transform: translateX(-50%); z-index: 26;
      display: flex; flex-direction: column; align-items: center; gap: 10px;
      width: min(600px, 94vw); pointer-events: none;
    }
    .gc-bottom-dock > * { pointer-events: auto; }

    .gc-select-panel {
      display: none; flex-direction: column; align-items: center; gap: 10px;
    }
    .gc-select-panel.show { display: flex; }
    .gc-pack-dots {
      display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6px;
      max-width: calc(100vw - 32px);
      background: rgba(20, 28, 40, 0.56); padding: 5px 10px; border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.16); backdrop-filter: blur(6px);
    }
    .gc-pack-dot {
      border: none; background: transparent; color: rgba(255, 255, 255, 0.72);
      font-family: ${FONT}; font-size: 12px; font-weight: 700;
      padding: 4px 12px; border-radius: 999px; cursor: pointer;
      white-space: nowrap;
      transition: background 0.18s ease, color 0.18s ease;
    }
    .gc-pack-dot.active {
      background: #FDE047; color: #3A2E1E;
    }
    .gc-pack-confirm-btn {
      padding: 11px 28px; border-radius: 999px; border: 2.5px solid #3A322C;
      background: linear-gradient(135deg, #E0675A 0%, #E08A3C 100%); color: #FFFDF8;
      font-family: ${FONT}; font-size: 15.5px; font-weight: 900; cursor: pointer;
      box-shadow: 0 4px 0 #3A322C, 0 12px 28px rgba(0, 0, 0, 0.32);
      transition: transform 0.16s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .gc-pack-confirm-btn:hover { transform: translateY(-2px) scale(1.04); }
    .gc-pack-confirm-btn.placeholder-btn {
      background: linear-gradient(135deg, #475569 0%, #334155 100%);
      color: #F8FAFC;
    }

    .gc-tear-hint-bar {
      display: none; align-items: center; gap: 10px;
      background: rgba(20, 26, 38, 0.62); border: 1.5px solid rgba(253, 224, 71, 0.35);
      padding: 7px 16px; border-radius: 999px; backdrop-filter: blur(8px);
      font-size: 12.5px; color: #FEF3C7;
    }
    .gc-tear-hint-bar.show { display: flex; }
    .gc-skip-btn {
      border: 1px solid rgba(255, 255, 255, 0.28); background: rgba(255, 255, 255, 0.14);
      color: #FFFDF8; padding: 4px 12px; border-radius: 999px;
      font-family: ${FONT}; font-size: 12px; cursor: pointer;
    }
    .gc-skip-btn:hover { background: rgba(255, 255, 255, 0.25); }

    .gc-reveal-tip {
      display: none; font-size: 12.5px; color: rgba(255, 253, 248, 0.88);
      text-shadow: 0 2px 8px rgba(0, 0, 0, 0.6);
    }
    .gc-reveal-tip.show { display: block; }

    .gc-action-bar {
      display: none; align-items: center; gap: 7px; flex-wrap: wrap; justify-content: center;
      background: rgba(252, 248, 238, 0.96); border: 2.5px solid #3A322C;
      padding: 6px 10px; border-radius: 999px; box-shadow: 0 4px 0 #3A322C, 0 12px 28px rgba(0, 0, 0, 0.28);
    }
    .gc-action-bar.show { display: flex; }
    .gc-act-btn {
      border: 1.5px solid transparent; background: transparent; color: #3A322C;
      font-family: ${FONT}; font-size: 13px; font-weight: 700; padding: 7px 13px; border-radius: 999px;
      cursor: pointer; white-space: nowrap; transition: background 0.16s ease, transform 0.14s ease;
    }
    .gc-act-btn:hover { background: rgba(58, 50, 44, 0.08); transform: translateY(-1px); }
    .gc-act-btn.primary { background: #E0675A; color: #FFFDF8; border-color: #3A322C; }
    .gc-act-btn.accent { background: #FDE047; color: #3A2E1E; border-color: #3A322C; }

    /* ================= 强化版展示台模态框（突出卡面展示与陈列） ================= */
    #gc-pedestal-modal {
      position: fixed; inset: 0; z-index: 54;
      background: rgba(22, 30, 42, 0.56); backdrop-filter: blur(8px);
      display: none; align-items: center; justify-content: center; padding: 14px;
      font-family: ${FONT};
    }
    #gc-pedestal-modal.open { display: flex; }
    .pedestal-sheet {
      position: relative; width: min(940px, 96vw); max-height: 92vh; overflow-y: auto;
      background: #FCF8EE;
      background-image:
        linear-gradient(to right, rgba(212, 202, 186, 0.30) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(212, 202, 186, 0.30) 1px, transparent 1px);
      background-size: 22px 22px;
      border: 3px solid #3A322C; border-radius: 26px; padding: 18px 22px 20px;
      box-shadow: 0 8px 0 #3A322C, 0 26px 56px rgba(20, 16, 12, 0.42);
      color: #3A322C; display: flex; flex-direction: column; gap: 14px;
    }
    .ped-head {
      width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .ped-title { font-size: 20px; font-weight: 900; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .ped-meta {
      font-size: 12.5px; font-weight: 700; color: #746658;
      background: #F5EBD6; padding: 4px 12px; border-radius: 999px; border: 1.5px solid #DFD2B8;
    }
    .ped-close {
      width: 36px; height: 36px; border-radius: 50%; border: 2px solid #3A322C;
      background: #FFFDF8; color: #3A322C; font-size: 18px; font-weight: 800; cursor: pointer;
      flex-shrink: 0;
    }
    .ped-close:hover { background: #FEE2E2; }

    .ped-main-grid {
      display: grid; grid-template-columns: minmax(290px, 370px) 1fr; gap: 18px; align-items: stretch;
    }

    /* 左侧：大卡面沉浸展柜 */
    .ped-stage-box {
      position: relative; min-height: 456px;
      display: flex; flex-direction: column; align-items: center; justify-content: space-between;
      padding: 16px 16px 14px; perspective: 1100px;
      border-radius: 22px;
      background: radial-gradient(ellipse at 50% 34%, #FFFDF6 0%, #F4E9D2 58%, #E6D5B8 100%);
      border: 2.5px solid #3A322C;
      box-shadow: inset 0 0 34px rgba(255, 248, 220, 0.7), 0 6px 18px rgba(58, 50, 44, 0.12);
      overflow: hidden;
    }
    .ped-spotlight {
      position: absolute; top: -20px; left: 50%; transform: translateX(-50%);
      width: 320px; height: 360px; pointer-events: none;
      background: radial-gradient(ellipse at 50% 12%, rgba(253, 224, 71, 0.36) 0%, rgba(255, 255, 255, 0.25) 42%, transparent 74%);
    }
    .ped-stage-topbar {
      width: 100%; display: flex; align-items: center; justify-content: space-between; z-index: 6;
    }
    .ped-drag-hint {
      font-size: 11.5px; font-weight: 700; color: #7A6B5D;
      background: rgba(255, 253, 248, 0.78); padding: 4px 10px; border-radius: 999px;
      border: 1px solid rgba(58, 50, 44, 0.14);
    }
    .ped-flip-btn {
      padding: 5px 12px; border-radius: 999px; border: 2px solid #3A322C;
      background: #FFFDF8; color: #3A322C; font-family: ${FONT}; font-size: 12px; font-weight: 800; cursor: pointer;
      box-shadow: 0 2px 0 #3A322C;
    }
    .ped-flip-btn:hover { background: #FEF08A; }

    .ped-card-hero {
      position: relative; width: 244px; height: 344px;
      transform-style: preserve-3d; z-index: 4; margin: 6px 0;
      cursor: grab; user-select: none; touch-action: none;
    }
    .ped-card-hero:active { cursor: grabbing; }
    .ped-card-face {
      position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden;
      display: flex; align-items: center; justify-content: center;
      border-radius: 16px;
    }
    .ped-card-face.ped-face-back {
      transform: rotateY(180deg) translateZ(1px);
    }
    .ped-card-face img {
      width: 100%; height: 100%; object-fit: contain; display: block;
      filter: drop-shadow(0 16px 26px rgba(45, 34, 20, 0.28));
      pointer-events: none;
    }
    .ped-card-face.ped-face-front {
      --foil-pos: 42% 38%;
      transform: rotateY(0deg) translateZ(1px);
    }
    .ped-card-face.ped-face-front::after {
      content: ''; position: absolute; inset: 0; pointer-events: none; opacity: 0; border-radius: 16px;
      transition: opacity 0.25s ease;
    }
    .ped-card-face.ped-face-front.finish-gold::after {
      opacity: 0.72; mix-blend-mode: screen;
      background:
        linear-gradient(122deg, rgba(255,214,102,0) 28%, rgba(255,222,120,0.34) 44%, rgba(255,248,210,0.62) 50%, rgba(255,214,102,0.28) 56%, rgba(255,214,102,0) 72%);
      background-size: 240% 240%;
      background-position: var(--foil-pos);
    }
    .ped-card-face.ped-face-front.finish-prism::after {
      opacity: 0.76; mix-blend-mode: screen;
      background:
        linear-gradient(120deg, rgba(255,255,255,0) 26%, rgba(255,140,200,0.30) 40%, rgba(96,210,255,0.44) 50%, rgba(253,224,71,0.32) 60%, rgba(255,255,255,0) 74%);
      background-size: 250% 250%;
      background-position: var(--foil-pos);
    }
    .ped-card-face.ped-face-front.finish-laser::after {
      opacity: 0.82; mix-blend-mode: screen;
      background:
        linear-gradient(118deg, rgba(255,255,255,0) 28%, rgba(125,211,252,0.38) 43%, rgba(255,255,255,0.72) 50%, rgba(244,114,182,0.34) 57%, rgba(255,255,255,0) 72%),
        radial-gradient(circle at var(--foil-pos), rgba(224,242,254,0.28) 0%, rgba(255,255,255,0) 58%);
      background-size: 250% 250%, 100% 100%;
      background-position: var(--foil-pos), center;
    }
    .ped-plinth-bar {
      width: 100%; z-index: 5;
      background: #FFFDF8; border: 2px solid #3A322C; border-radius: 14px;
      padding: 8px 14px; box-sizing: border-box;
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      box-shadow: 0 3px 0 rgba(58, 50, 44, 0.22);
    }
    .ped-plinth-name { font-size: 15px; font-weight: 900; color: #3A322C; }
    .ped-plinth-sub { font-size: 11.5px; color: #7A6B5D; font-weight: 700; }
    .ped-rarity-pill {
      background: linear-gradient(135deg, #F59E0B, #E0675A); color: #FFFDF8;
      padding: 3px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 800; white-space: nowrap;
    }

    /* 右侧：多系列卡册展架 */
    .ped-gallery-col {
      display: flex; flex-direction: column; gap: 12px; min-width: 0;
    }
    .ped-series-tabs {
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    }
    .ped-series-tab {
      border: 2px solid #3A322C; background: #FFFDF8; color: #5C4E42;
      font-family: ${FONT}; font-size: 12.5px; font-weight: 800;
      padding: 6px 14px; border-radius: 999px; cursor: pointer;
      transition: transform 0.14s ease, background 0.14s ease;
    }
    .ped-series-tab.active {
      background: #FDE047; color: #3A2E1E; box-shadow: 0 2px 0 #3A322C;
    }
    .ped-series-tab.coming {
      border-style: dashed; color: #8C7D6E;
    }
    .ped-shelf {
      display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: max-content; gap: 12px;
      background: #F4EAD6; padding: 14px; border-radius: 20px; border: 2px solid #DFD2B8;
      align-content: start; max-height: 420px; overflow-y: auto;
    }
    .ped-slot {
      position: relative; width: 100%; aspect-ratio: 600 / 850; border-radius: 14px; overflow: hidden;
      border: 2.5px solid #C8BBA4; background: #FFFDF8; cursor: pointer;
      transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), border-color 0.16s ease, box-shadow 0.16s ease;
      box-shadow: 0 4px 10px rgba(58, 50, 44, 0.08);
    }
    .ped-slot-foil {
      position: absolute; top: 5px; right: 5px; font-size: 10px; font-weight: 900;
      padding: 2px 6px; border-radius: 999px; color: #FFFDF8; background: rgba(30,28,32,0.75);
      border: 1px solid rgba(255,255,255,0.55); pointer-events: none;
    }
    .ped-slot:hover:not(.locked):not(.reserved) {
      transform: translateY(-4px) scale(1.02);
      box-shadow: 0 10px 20px rgba(58, 50, 44, 0.16);
    }
    .ped-slot.active {
      border-color: #E0675A;
      box-shadow: 0 0 0 3px rgba(224, 103, 90, 0.32), 0 8px 18px rgba(224, 103, 90, 0.22);
    }
    .ped-slot.locked {
      cursor: default;
      border-color: #C8BBA4;
      background: #ECE6DA;
      box-shadow: 0 3px 8px rgba(58, 50, 44, 0.08);
    }
    .ped-slot.locked img {
      width: 100%; height: 100%; object-fit: cover; display: block;
      image-rendering: auto; pointer-events: none;
    }
    .ped-locked-veil {
      position: absolute; inset: 0; pointer-events: none;
      background: linear-gradient(180deg, rgba(242, 237, 228, 0.28) 0%, rgba(242, 237, 228, 0.06) 35%, rgba(242, 237, 228, 0.12) 72%, rgba(92, 84, 74, 0.26) 100%);
    }
    .ped-slot.locked .ped-slot-tag {
      display: flex; align-items: center; justify-content: center; gap: 3px;
      padding: 12px 3px 5px;
      background: linear-gradient(180deg, transparent 0%, rgba(74, 67, 60, 0.76) 56%);
      font-size: 11px; letter-spacing: 0.04em;
    }
    .ped-slot.locked .ped-slot-tag svg {
      width: 11px; height: 11px; flex-shrink: 0; opacity: 0.94;
    }
    .ped-hero-mystery {
      position: absolute;
      inset: 0;
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      border-radius: 16px;
      overflow: hidden;
      background: #ECE6DA;
      border: 2px solid #C8BBA4;
      box-shadow: 0 16px 26px rgba(45, 34, 20, 0.22);
      box-sizing: border-box;
      pointer-events: none;
    }
    .ped-hero-mystery.show { display: flex; }
    .ped-card-face .ped-hero-mystery > img {
      width: 100%; height: 100%; object-fit: cover; display: block;
      filter: none; image-rendering: auto; pointer-events: none;
    }
    .ped-hero-mystery.ped-hero-mystery-back {
      background: linear-gradient(155deg, #F1ECE2 0%, #E6DFD3 58%, #DCD4C6 100%);
      box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.68), 0 16px 26px rgba(45, 34, 20, 0.18);
    }
    .ped-hero-mystery-inner {
      position: absolute;
      inset: 12px;
      border: 1.5px dashed rgba(132, 122, 110, 0.30);
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 16px;
      text-align: center;
      box-sizing: border-box;
    }
    .ped-hero-mystery-crest {
      width: 84px;
      height: 84px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: radial-gradient(circle at 35% 30%, #F9F7F3 0%, #E3DDD3 70%, #D5CEC2 100%);
      border: 2px solid rgba(132, 122, 110, 0.28);
      box-shadow: inset 0 2px 6px rgba(255, 255, 255, 0.85), 0 6px 14px rgba(72, 62, 50, 0.12);
      color: #82786D;
    }
    .ped-hero-mystery-crest svg { width: 46px; height: 46px; display: block; }
    .ped-hero-mystery-title {
      font-size: 16px;
      font-weight: 900;
      color: #6B6156;
      letter-spacing: 0.06em;
    }
    .ped-hero-mystery-tip {
      font-size: 12px;
      font-weight: 700;
      color: #887E72;
      line-height: 1.5;
    }
    .ped-slot img {
      width: 100%; height: 100%; object-fit: cover; display: block;
    }
    .ped-slot-tag {
      position: absolute; bottom: 0; left: 0; right: 0;
      background: linear-gradient(180deg, transparent 0%, rgba(36, 28, 22, 0.84) 48%);
      color: #FFFDF8; font-size: 11.5px; font-weight: 800; text-align: center;
      padding: 14px 4px 5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .ped-slot.reserved {
      border: 2px dashed #C2B39B; background: rgba(255, 253, 248, 0.58);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 6px; padding: 10px; text-align: center; cursor: default; color: #8C7D6E;
    }
    .ped-reserved-icon { font-size: 24px; opacity: 0.72; }
    .ped-reserved-txt { font-size: 11.5px; font-weight: 800; line-height: 1.35; }
    .ped-footer-note {
      font-size: 12px; color: #7A6B5D; text-align: center;
    }

    @media (max-width: 780px) {
      .ped-main-grid { grid-template-columns: 1fr; }
      .ped-stage-box { min-height: 410px; }
      .ped-card-hero { width: 210px; height: 296px; }
      .ped-shelf { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; padding: 10px; }
    }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'gacha-root';
  root.innerHTML = `
    <button class="gc-plaza-cta" id="gc-open-packs" type="button" hidden>
      <img alt="" src="${packsIcon}"><span>去抽卡</span><i aria-hidden="true"></i>
    </button>

    <div class="gacha-overlay" id="gacha-overlay">
      <div id="gc-gold-aura"></div>
      <div id="gc-three-canvas"></div>
      <div id="gc-gold-flash"></div>

      <div class="gc-ov-top">
        <div class="gc-balance">
          <button class="gc-glass-pill" id="gc-back-select" type="button" style="display:none">‹ 换个卡包</button>
          <div class="gc-glass-pill gc-wallet">
            <img alt="" src="${ticketIcon}">
            <span>抽卡券 <b id="gc-ov-tickets">${INITIAL_GACHA_TICKETS}</b> 张</span>
            <span class="gc-totals">星光 <b id="gc-ov-stardust">0</b>/${STARDUST_PER_TICKET} · 已集 <b id="gc-ov-col">0</b>/${ALL_GACHA_CARDS.length}</span>
          </div>
          <button class="gc-glass-pill" id="gc-ov-quests" type="button" hidden>领券任务</button>
        </div>
        <div class="gc-exits">
          <button class="gc-glass-pill" id="gc-ov-pedestal" type="button"><img alt="" src="${collectionIcon}">展示台</button>
          <button class="gc-glass-pill" id="gc-close-ov" type="button">返回乐园</button>
        </div>
      </div>

      <!-- 3 类卡包选包标题与左右切换 -->
      <div class="gc-select-header" id="gc-select-header">
        <div class="gc-select-title" id="gc-select-title">小动物全明星典藏卡</div>
        <div class="gc-select-sub" id="gc-select-sub">拖拽可 360° 预览铝箔卡包 · 点击左右切换 3 类卡包</div>
      </div>
      <div class="gc-select-arrows" id="gc-select-arrows">
        <button class="gc-arrow-btn" id="gc-pack-prev" type="button" aria-label="上一个卡包">‹</button>
        <button class="gc-arrow-btn" id="gc-pack-next" type="button" aria-label="下一个卡包">›</button>
      </div>

      <!-- 3 颗黄色星星开包进度条 -->
      <div id="gc-star-hud">
        <div class="gc-star-track">
          <div class="gc-star-rail-bg"><div class="gc-star-rail-fill" id="gc-star-rail-fill"></div></div>
          <div class="gc-star-node" id="gc-star-1"><div class="gc-star-ring"></div>${STAR_SVG}</div>
          <div class="gc-star-node" id="gc-star-2"><div class="gc-star-ring"></div>${STAR_SVG}</div>
          <div class="gc-star-node" id="gc-star-3"><div class="gc-star-ring"></div>${STAR_SVG}</div>
        </div>
        <div class="gc-star-tip" id="gc-star-tip">按住卡包顶部撕口向右拉动，点亮 3 颗星光撕开卡包</div>
      </div>

      <!-- 拟真小手撕口交互层 -->
      <div id="gc-tear-guide">
        <div class="gc-seam-line" id="gc-seam-line"></div>
        <div class="gc-seam-glow-bar" id="gc-seam-glow-bar"></div>
        <div class="ft-seam-ring" id="gc-seam-ring" aria-hidden="true"></div>
        <div class="gc-tear-hand idle" id="gc-tear-hand">${HAND_SVG}</div>
      </div>

      <div class="gc-bottom-dock">
        <!-- 选包阶段底部确认栏 -->
        <div class="gc-select-panel" id="gc-select-panel">
          <div class="gc-pack-dots" id="gc-pack-dots"></div>
          <button class="gc-pack-confirm-btn" id="gc-pack-confirm" type="button">拆开卡包</button>
        </div>

        <!-- 撕包阶段轻量提示 + 跳过 -->
        <div class="gc-tear-hint-bar" id="gc-tear-hint-bar">
          <span>✋ 直接捏住顶部撕口向右拉 · 下半部拖拽可 360° 端详</span>
          <button class="gc-skip-btn" id="gc-skip-btn" type="button">直接看卡面 ⏭</button>
        </div>

        <!-- 展示阶段提示 + 底部操作栏 -->
        <div class="gc-reveal-tip" id="gc-reveal-tip">✋ 按住卡片左右拖拽可 360° 自由翻看正反面</div>
        <div class="gc-action-bar" id="gc-action-bar">
          <button class="gc-act-btn" id="gc-flip-side" type="button">翻面</button>
          <button class="gc-act-btn accent" id="gc-to-pedestal" type="button">🏛 收入展示台</button>
          <button class="gc-act-btn primary" id="gc-draw-again" type="button">🎁 再拆一包</button>
          <button class="gc-act-btn" id="gc-switch-pack-btn" type="button">换包</button>
        </div>
      </div>
    </div>

    <!-- 强化卡面展示台模态框 -->
    <div id="gc-pedestal-modal">
      <div class="pedestal-sheet">
        <div class="ped-head">
          <div class="ped-title">🏛 小将球星卡展示台 <span class="ped-meta" id="ped-progress">已收集 0/${ALL_GACHA_CARDS.length}</span></div>
          <button class="ped-close" id="ped-close-btn" type="button">‹ 返回</button>
        </div>
        <div class="ped-main-grid">
          <div class="ped-stage-box">
            <div class="ped-spotlight"></div>
            <div class="ped-stage-topbar">
              <span class="ped-drag-hint">✋ 拖拽卡片 360° 赏析</span>
              <button type="button" class="ped-flip-btn" id="ped-flip-btn">翻面</button>
            </div>
            <div class="ped-card-hero" id="ped-card-hero">
              <div class="ped-card-face ped-face-front" id="ped-face-front">
                <img id="ped-hero-img" alt="展示卡面正面" style="display:none;" />
                <div class="ped-hero-mystery show" id="ped-hero-mystery-front" aria-label="未解锁卡片预览">
                  <img id="ped-hero-mystery-front-img" src="./assets/gacha/cards/locked/animal_series_01.webp" decoding="async" alt="未解锁" />
                  <div class="ped-locked-veil"></div>
                </div>
              </div>
              <div class="ped-card-face ped-face-back">
                <img id="ped-hero-back-img" alt="展示卡面背面" style="display:none;" />
                <div class="ped-hero-mystery ped-hero-mystery-back show" id="ped-hero-mystery-back" aria-hidden="true">
                  <div class="ped-hero-mystery-inner">
                    <div class="ped-hero-mystery-crest">
                      <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polygon points="24,8 28.6,17.8 39.2,19.1 31.4,26.4 33.4,37 24,31.8 14.6,37 16.6,26.4 8.8,19.1 19.4,17.8" fill="rgba(255,255,255,0.4)" />
                      </svg>
                    </div>
                    <div class="ped-hero-mystery-title">十周年纪念卡</div>
                    <div class="ped-hero-mystery-tip">待解锁</div>
                  </div>
                </div>
              </div>
            </div>
            <div class="ped-plinth-bar">
              <div>
                <div class="ped-plinth-name" id="ped-plinth-name">尚未解锁卡片</div>
                <div class="ped-plinth-sub" id="ped-plinth-sub">去拆一包星光卡包吧</div>
              </div>
              <span class="ped-rarity-pill" id="ped-plinth-rarity">待收集</span>
            </div>
          </div>

          <div class="ped-gallery-col">
            <div class="ped-series-tabs" id="ped-series-tabs"></div>
            <div class="ped-shelf" id="ped-shelf"></div>
          </div>
        </div>
        <div class="ped-footer-note">
          提示：完成入园指引、每日登录及各展区互动均可直接获赠抽卡券；重复卡片自动转化为 +1 ✨星光值（满 ${STARDUST_PER_TICKET} 颗兑换 1 张）。
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(root);

  const plazaButton = root.querySelector('#gc-open-packs');
  const overlayEl = root.querySelector('#gacha-overlay');
  const threeHost = root.querySelector('#gc-three-canvas');
  const goldAuraEl = root.querySelector('#gc-gold-aura');
  const goldFlashEl = root.querySelector('#gc-gold-flash');
  const backSelectBtn = root.querySelector('#gc-back-select');

  const selectHeader = root.querySelector('#gc-select-header');
  const selectTitle = root.querySelector('#gc-select-title');
  const selectSub = root.querySelector('#gc-select-sub');
  const selectArrows = root.querySelector('#gc-select-arrows');
  const selectPanel = root.querySelector('#gc-select-panel');
  const packDotsEl = root.querySelector('#gc-pack-dots');
  const packConfirmBtn = root.querySelector('#gc-pack-confirm');

  const starHud = root.querySelector('#gc-star-hud');
  const starRailFill = root.querySelector('#gc-star-rail-fill');
  const starTip = root.querySelector('#gc-star-tip');
  const starNodes = [
    root.querySelector('#gc-star-1'),
    root.querySelector('#gc-star-2'),
    root.querySelector('#gc-star-3'),
  ];

  const tearGuide = root.querySelector('#gc-tear-guide');
  const seamLineEl = root.querySelector('#gc-seam-line');
  const seamGlowBarEl = root.querySelector('#gc-seam-glow-bar');
  const seamRingEl = root.querySelector('#gc-seam-ring');
  const tearHandEl = root.querySelector('#gc-tear-hand');
  const tearHintBar = root.querySelector('#gc-tear-hint-bar');

  const revealTip = root.querySelector('#gc-reveal-tip');
  const actionBar = root.querySelector('#gc-action-bar');
  const flipSideBtn = root.querySelector('#gc-flip-side');
  const pedestalModal = root.querySelector('#gc-pedestal-modal');

  let overlayOpen = false;
  let selectedPackIdx = 0;
  let activePedestalPackId = CARD_PACKS[0].id;
  let currentCard = ALL_GACHA_CARDS[1] || ALL_GACHA_CARDS[0];
  let currentFinish = FINISH_TIERS.normal;
  let stage = 'idle'; // 'select' | 'tear' | 'tear_burst' | 'card_entry' | 'reveal' | 'collect_fly'
  let stageTime = 0;
  let stageTimers = [];

  // ============================================================================
  // 1. Three.js 统一舞台（3包预览 + 单包撕拉 + 纯净双面3D卡斜切入境与自由交互）
  // ============================================================================
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  threeHost.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 100);
  camera.position.set(0, 0.25, 7.6);
  function fitStage(){
    const w=window.innerWidth;
    const h=window.innerHeight;
    const compact=h<=520;
    const choosing=stage==='select';
    const cardStage = ['reveal','card_entry','collect_fly'].includes(stage);
    const ftDock = guided && !pedestalModal.classList.contains('open') ? document.querySelector('.first-tour[data-mode=packs] .ft-dialog') : null;
    if (ftDock && ftDock.offsetHeight > 0 && ['select','tear','tear_burst','card_entry','reveal','collect_fly'].includes(stage)) {
      const dockRect = ftDock.getBoundingClientRect();
      const dotsReserve = choosing ? (compact ? 42 : 54) : 0;
      const topReserve = stage === 'tear' || stage === 'tear_burst'
        ? Math.max(compact ? 84 : 122, (starHud.getBoundingClientRect().bottom || 0) + 10)
        : Math.max(compact ? 52 : 66, (document.querySelector('.ft-return-btn')?.getBoundingClientRect().bottom || 0) + 10);
      const bottomLimit = Math.max(topReserve + 140, dockRect.top - dotsReserve - 10);
      const availH = Math.max(120, bottomLimit - topReserve);
      const midY = (topReserve + bottomLimit) * 0.5;
      const objZ = cardStage ? 0.45 : choosing ? 0.25 : 0.15;
      const objY = cardStage ? 0.16 : choosing ? 0.24 : 0.10;
      const objH = cardStage ? CARD_BASE_H : choosing ? PACK_H * 0.82 : PACK_H * 0.86;
      const objW = cardStage ? CARD_BASE_W : choosing ? PACK_W * 0.82 : PACK_W * 0.86;
      const halfWorldH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * (camera.position.z - objZ);
      const maxZoomByH = ((availH / h) * 0.88 * (halfWorldH * 2)) / objH;
      const maxZoomByW = (0.82 * camera.aspect * (halfWorldH * 2)) / objW;
      const cap = choosing && w >= 680 ? 0.96 : 1.12;
      camera.zoom = Math.max(0.42, Math.min(cap, maxZoomByH, maxZoomByW));
      const targetNdcY = 1 - (2 * midY) / h;
      camera.position.y = objY - targetNdcY * (halfWorldH / camera.zoom);
      camera.updateProjectionMatrix();
      if (stage === 'tear') updateTearSeamOverlay();
      return;
    }
    // 用实际标题和操作区边界取景，避免长文案、横竖屏和安全区挡住卡包。
    const tearing = stage === 'tear';
    if (!guided && ((choosing && selectPanel.classList.contains('show')) || tearing || stage === 'reveal')) {
      const header = choosing ? selectHeader : tearing ? starHud : root.querySelector('.gc-ov-top');
      const dock = choosing ? selectPanel : tearing ? tearHintBar : revealTip;
      const top = Math.max(header.getBoundingClientRect().bottom, root.querySelector('.gc-ov-top').getBoundingClientRect().bottom) + 6;
      const bottom = dock.getBoundingClientRect().top - 6;
      const depth = choosing ? .25 : tearing ? .15 : .45;
      const centerY = choosing ? .24 : tearing ? .10 : .16;
      const scale = choosing ? .82 : tearing ? .86 : 1;
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - depth);
      const zoomH = Math.max(100, bottom - top) / h * .91 * (2 * halfH) / ((cardStage ? CARD_BASE_H : PACK_H) * scale);
      const zoomW = camera.aspect * (2 * halfH) * (choosing ? .62 : .80) / ((cardStage ? CARD_BASE_W : PACK_W) * scale);
      camera.zoom = Math.min(1.11, zoomH, zoomW);
      camera.position.y = centerY - (1 - (top + bottom) / h) * halfH / camera.zoom;
      camera.updateProjectionMatrix();
      if (tearing) updateTearSeamOverlay();
      return;
    }
    const reserve=choosing?(compact?148:230):(compact?117:165);
    const factor=Math.min(1,Math.max(.47,(h-reserve)/(h*(choosing ? .61:.75))));
    // Tall phones need a width limit too, particularly on the full-size card.
    camera.zoom = Math.min(factor, camera.aspect * (cardStage ? 1.65 : 2.05));
    camera.position.y=choosing ? .25+(compact ? .21:.14):.14;
    camera.updateProjectionMatrix();
  }

  scene.add(new THREE.HemisphereLight(0xFFFDF8, 0x7A8EA8, 1.48));
  const key = new THREE.DirectionalLight(0xFFF6DF, 1.52);
  key.position.set(3.5, 5.5, 5.0);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xFDE68A, 0.72);
  rim.position.set(-4, 2, -3);
  scene.add(rim);

  // 背景星光粒子（随爆金光加速、增亮）
  const dustCount = 170;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 13;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 8.5;
    dustPos[i * 3 + 2] = -3.5 + Math.random() * 5.2;
    dustSeed[i] = Math.random() * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(dustSeed, 1));
  const dustUniforms = { uTime: { value: 0 }, uOpacity: { value: 0.9 }, uGoldBoost: { value: 0 } };
  const dustMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: dustUniforms,
    vertexShader: `
      attribute float aSeed; uniform float uTime; uniform float uGoldBoost; varying float vTw;
      void main() {
        vec3 p = position;
        p.y += sin(uTime * (0.65 + uGoldBoost * 1.4) + aSeed) * (0.25 + uGoldBoost * 0.35);
        p.x += cos(uTime * 0.45 + aSeed * 1.3) * 0.2;
        vTw = 0.4 + 0.6 * sin(uTime * (2.6 + uGoldBoost * 4.0) + aSeed * 4.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (24.0 + (18.0 + uGoldBoost * 24.0) * vTw) / max(1.4, -mv.z);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity; uniform float uGoldBoost; varying float vTw;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        if (r > 0.5) discard;
        float core = smoothstep(0.5, 0.04, r);
        vec3 col = mix(vec3(1.0, 0.92, 0.68), vec3(1.0, 0.85, 0.25), uGoldBoost * 0.65);
        gl_FragColor = vec4(col, core * vTw * uOpacity * (0.82 + uGoldBoost * 0.45));
      }
    `,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  // 撕包爆金光粒子束（3星点亮瞬间炸裂）
  const burstCount = 90;
  const burstPos = new Float32Array(burstCount * 3);
  const burstVel = new Float32Array(burstCount * 3);
  for (let i = 0; i < burstCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 1.6 + Math.random() * 4.2;
    burstVel[i * 3] = Math.cos(ang) * spd;
    burstVel[i * 3 + 1] = Math.sin(ang) * spd * 0.85 + 0.8;
    burstVel[i * 3 + 2] = (Math.random() - 0.3) * 2.4;
  }
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstMat = new THREE.PointsMaterial({
    color: 0xFDE047,
    size: 0.16,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.visible = false;
  scene.add(burstPoints);

  function resetBurstParticles(originY = 1.05) {
    const arr = burstGeo.attributes.position.array;
    for (let i = 0; i < burstCount; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 1.6;
      arr[i * 3 + 1] = originY + (Math.random() - 0.5) * 0.3;
      arr[i * 3 + 2] = 0.25 + (Math.random() - 0.5) * 0.3;
    }
    burstGeo.attributes.position.needsUpdate = true;
    burstPoints.visible = true;
    burstMat.opacity = 1;
  }

  // ============================================================================
  // 2. 挺括 3D 铝箔锯齿卡包几何与 Shader（完整保留图 2 美术表现并实例化为 3 个卡包）
  // ============================================================================
  const texLoader = new THREE.TextureLoader();
  const PACK_W = 2.02;
  const PACK_H = 3.24;
  const NUM_TEETH = 16;
  const SEG_PER_TOOTH = 6;
  const PACK_NX = NUM_TEETH * SEG_PER_TOOTH; // 96
  const PACK_NY = 84;
  const PACK_JSPLIT = 72; // 顶部锯齿封口撕拉线

  const pSmooth = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  const hash1 = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };
  function buildToothProfile(seedOffset) {
    const peaks = [];
    for (let i = 0; i <= NUM_TEETH; i++) {
      peaks.push({
        heightMul: 0.92 + hash1(seedOffset + i * 3.1) * 0.16,
        skew: (hash1(seedOffset + i * 7.3) - 0.5) * 0.12,
        curlZ: (hash1(seedOffset + i * 11.7) - 0.5) * 0.016,
        valleyShift: (hash1(seedOffset + i * 17.9) - 0.5) * 0.008,
      });
    }
    peaks[0].curlZ += 0.014;
    peaks[NUM_TEETH].curlZ -= 0.014;
    return peaks;
  }
  const topTeeth = buildToothProfile(13.0);
  const bottomTeeth = buildToothProfile(71.0);

  function evalTooth(u, profile) {
    const toothFloat = u * NUM_TEETH;
    const idx = Math.min(NUM_TEETH - 1, Math.floor(toothFloat));
    const local = toothFloat - idx;
    const p = profile[idx];
    const peakPos = 0.5 + p.skew;
    const tri = local <= peakPos ? local / Math.max(0.05, peakPos) : (1 - local) / Math.max(0.05, 1 - peakPos);
    const shapedTri = Math.pow(Math.max(0, tri), 0.92);
    const dy = shapedTri * 0.068 * p.heightMul + p.valleyShift;
    const dz = p.curlZ * shapedTri + p.curlZ * 0.35;
    return { dy, dz };
  }

  function evalPackPoint(u, v, side) {
    const xn = u * 2.0 - 1.0;
    const yn = v * 2.0 - 1.0;
    const ax = Math.abs(xn);
    const ay = Math.abs(yn);

    let x = xn * (PACK_W * 0.5);
    let y = yn * (PACK_H * 0.5);
    const topTooth = evalTooth(u, topTeeth);
    const botTooth = evalTooth(u, bottomTeeth);
    const topBlend = pSmooth(0.935, 1.0, v);
    const botBlend = pSmooth(0.065, 0.0, v);
    const waistPinch = Math.exp(-Math.pow((ay - 0.85) / 0.065, 2)) * 0.010;
    x *= (1.0 - waistPinch);
    y += topBlend * topTooth.dy - botBlend * botTooth.dy;

    const xPillow = Math.pow(Math.max(0.0, 1.0 - Math.pow(ax, 3.2)), 0.58);
    const yPillow = pSmooth(0.905, 0.70, ay);
    const cardPlateau = pSmooth(0.92, 0.74, ax) * pSmooth(0.83, 0.68, ay);
    const baseBulge = (0.095 * xPillow * yPillow + 0.028 * cardPlateau);

    const crimpZone = pSmooth(0.875, 0.918, ay) * (1.0 - pSmooth(0.985, 1.0, ay) * 0.35);
    const crimpWave = Math.sin(u * Math.PI * 2.0 * 44.0) * 0.0042 * crimpZone;

    const transitionZone = Math.exp(-Math.pow((ay - 0.805) / 0.11, 2)) * (1.0 - ax * 0.12);
    const cornerPull =
      Math.sin((xn * 5.2 + (yn > 0 ? 1 : -1) * yn * 3.8) * Math.PI * 0.85) * 0.0065 +
      Math.sin((xn * 9.5 - yn * 4.4) * Math.PI * 0.72 + side * 1.3) * 0.0036;
    const bellyZone = pSmooth(0.92, 0.75, ay) * (1.0 - Math.pow(ax, 2.6));
    const softRipple =
      (Math.sin(xn * 3.4 + yn * 2.7 + side * 0.9) * 0.004 +
       Math.cos(xn * 5.8 - yn * 5.1 + side * 2.1) * 0.0022) * bellyZone;
    const wrinkleDisp = (cornerPull * transitionZone + softRipple) * 0.75;

    const sharedToothCurl = topBlend * topTooth.dz + botBlend * botTooth.dz;
    const cornerWarp = (xn * yn) * 0.007 * pSmooth(0.55, 1.0, ay);
    const minFoilHalf = 0.0045 * (1.0 - pSmooth(0.96, 1.0, ax) * 0.85);
    const zThickness = Math.max(minFoilHalf, baseBulge + crimpWave + wrinkleDisp);
    const edgeWeld = 1.0 - pSmooth(0.985, 1.0, ax);
    const z = sharedToothCurl + cornerWarp + side * zThickness * edgeWeld;
    return { x, y, z };
  }

  function createFoilPackSliceGeo(jStart, jEnd) {
    const cols = PACK_NX + 1;
    const rows = (jEnd - jStart) + 1;
    const sheetVerts = cols * rows;
    const totalVerts = sheetVerts * 2;
    const positions = new Float32Array(totalVerts * 3);
    const basePos = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);
    const meta = new Float32Array(totalVerts * 3);
    const indices = [];

    for (let s = 0; s < 2; s++) {
      const side = s === 0 ? 1 : -1;
      const vOffset = s * sheetVerts;
      for (let jj = 0; jj < rows; jj++) {
        const j = jStart + jj;
        const v = j / PACK_NY;
        const ay = Math.abs(v * 2.0 - 1.0);
        const crimpMask = pSmooth(0.875, 0.925, ay);
        const texV = Math.max(0.002, Math.min(0.998, (v - 0.056) / 0.888));
        for (let i = 0; i <= PACK_NX; i++) {
          const u = i / PACK_NX;
          const pt = evalPackPoint(u, v, side);
          const idx = vOffset + jj * cols + i;
          positions[idx * 3] = basePos[idx * 3] = pt.x;
          positions[idx * 3 + 1] = basePos[idx * 3 + 1] = pt.y;
          positions[idx * 3 + 2] = basePos[idx * 3 + 2] = pt.z;
          const texU = side > 0 ? u : (1.0 - u);
          uvs[idx * 2] = Math.max(0.002, Math.min(0.998, texU));
          uvs[idx * 2 + 1] = texV;
          meta[idx * 3] = side;
          meta[idx * 3 + 1] = crimpMask;
          meta[idx * 3 + 2] = v;
        }
      }
      for (let jj = 0; jj < rows - 1; jj++) {
        for (let i = 0; i < PACK_NX; i++) {
          const a = vOffset + jj * cols + i;
          const b = a + 1;
          const c = a + cols;
          const d = c + 1;
          if (side > 0) indices.push(a, b, d, a, d, c);
          else indices.push(a, d, b, a, c, d);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.userData = { basePos, cols, rows, sheetVerts };
    return geo;
  }

  function makeHoloFoilMat(frontTex, backTex) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
      uniforms: {
        uFrontMap: { value: frontTex },
        uBackMap: { value: backTex },
        uHolo: { value: 1.05 },
        uWrinkle: { value: 0.78 },
        uOpacity: { value: 1.0 },
        uGoldGlow: { value: 0.0 },
      },
      vertexShader: `
        attribute vec3 aMeta;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        varying vec3 vLocalPos;
        varying float vSide;
        varying float vCrimp;
        varying float vRawV;
        void main() {
          vUv = uv;
          vSide = aMeta.x;
          vCrimp = aMeta.y;
          vRawV = aMeta.z;
          vLocalPos = position;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vPosW = worldPos.xyz;
          vec3 wn = mat3(modelMatrix) * normal;
          vNormalW = length(wn) > 0.0001 ? normalize(wn) : vec3(0.0, 0.0, aMeta.x);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform sampler2D uFrontMap;
        uniform sampler2D uBackMap;
        uniform float uHolo;
        uniform float uWrinkle;
        uniform float uOpacity;
        uniform float uGoldGlow;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        varying vec3 vLocalPos;
        varying float vSide;
        varying float vCrimp;
        varying float vRawV;
        float hash21(vec2 p) {
          p = fract(p * vec2(234.34, 435.345));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }
        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        vec3 holoSpectrum(float t) {
          vec3 c = 0.55 + 0.45 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
          return mix(vec3(1.0), c, 0.88);
        }
        void main() {
          vec3 baseCol = vSide > 0.0
            ? texture2D(uFrontMap, vUv).rgb
            : texture2D(uBackMap, vUv).rgb;
          vec3 N = length(vNormalW) > 0.0001 ? normalize(vNormalW) : vec3(0.0, 0.0, 1.0);
          if (!gl_FrontFacing) N = -N;
          vec3 V = normalize(cameraPosition - vPosW);

          vec2 p = vLocalPos.xy * 2.8 + vec2(vSide * 3.7, 0.0);
          float eps = 0.025;
          float n0 = noise2(p) * 0.65 + noise2(p * 2.3 + 4.1) * 0.35;
          float nx = noise2(p + vec2(eps, 0.0)) * 0.65 + noise2((p + vec2(eps, 0.0)) * 2.3 + 4.1) * 0.35;
          float ny = noise2(p + vec2(0.0, eps)) * 0.65 + noise2((p + vec2(0.0, eps)) * 2.3 + 4.1) * 0.35;
          vec3 microPerturb = vec3((n0 - nx), (n0 - ny), 0.0) * (1.15 * uWrinkle);
          float crimpSlope = cos(vLocalPos.x * 136.0) * 0.14 * vCrimp;
          microPerturb.x += crimpSlope;
          float sealLine = exp(-pow((abs(vRawV * 2.0 - 1.0) - 0.885) / 0.012, 2.0));
          microPerturb.y += (vRawV > 0.5 ? -1.0 : 1.0) * sealLine * 0.16;
          N = normalize(N + microPerturb * 0.42);

          vec3 L1 = normalize(vec3(1.8, 2.6, 3.2));
          vec3 L2 = normalize(vec3(-2.4, 1.1, 2.0));
          vec3 L3 = normalize(vec3(0.4, -2.0, -2.5));
          float diff1 = max(dot(N, L1), 0.0);
          float diff2 = max(dot(N, L2), 0.0);
          float diff3 = max(dot(N, L3), 0.0);
          float wrapDiff = (diff1 * 0.52 + 0.48) * 0.78 + (diff2 * 0.5 + 0.5) * 0.28 + diff3 * 0.10;
          float ao = 1.0 - sealLine * 0.075 - (1.0 - abs(N.z)) * 0.05;
          vec3 col = baseCol * wrapDiff * ao;
          col = mix(col, col * vec3(0.96, 0.98, 1.04) + vec3(0.04), vCrimp * 0.50);

          vec3 H1 = normalize(L1 + V);
          vec3 H2 = normalize(L2 + V);
          float specBroad = pow(max(dot(N, H1), 0.0001), 22.0) * 0.24;
          float specSharp = pow(max(dot(N, H1), 0.0001), 96.0) * 0.42;
          float specFill  = pow(max(dot(N, H2), 0.0001), 36.0) * 0.14;

          vec3 R = reflect(-V, N);
          float band1 = smoothstep(0.58, 0.94, dot(R, normalize(vec3(0.45, 0.55, 0.70))));
          float band2 = smoothstep(0.68, 0.96, dot(R, normalize(vec3(-0.62, 0.25, 0.74))));
          float envSheen = (band1 * 0.22 + band2 * 0.14) * (1.0 + vCrimp * 0.45);
          float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 3.0);

          float holoPhase = dot(R, vec3(1.15, 0.85, 0.45)) * 1.45 + vLocalPos.x * 0.35 + vLocalPos.y * 0.28 + n0 * 0.22;
          vec3 holoCol = mix(holoSpectrum(holoPhase), vec3(1.0, 0.90, 0.55), 0.28 + uGoldGlow * 0.45);
          float holoMask = (fresnel * 0.62 + specBroad * 1.55 + envSheen * 1.45 + vCrimp * 0.22);
          float sparkle = pow(max(hash21(floor((vUv * 190.0) + floor(V.xy * 10.0))), 0.0001), 24.0) * (0.34 + specBroad * 1.9);

          // 撕包逐步爆金光（选包预览时 uGoldGlow = 0，保持纯净白银全息铝箔光影）
          float seamBand = exp(-pow((vRawV - 0.857) / 0.09, 2.0));
          vec3 goldEmit = vec3(1.0, 0.88, 0.42) * (fresnel * 0.55 + seamBand * 0.65 + 0.16) * uGoldGlow;

          // 铝箔高光只占用印刷色剩余的亮度空间，浅色包头的字样也能读清。
          vec3 foil = vec3(1.0, 0.995, 0.985) * (specBroad + specSharp + specFill + envSheen)
            + vec3(0.95, 0.97, 1.0) * (fresnel * 0.18)
            + holoCol * (holoMask * 0.42 * uHolo);
          vec3 finalCol = col + (1.0 - clamp(col, 0.0, 1.0)) * min(foil * 0.42, vec3(0.40))
            + holoCol * (sparkle * 0.34 * uHolo)
            + goldEmit;
          finalCol = finalCol / (1.0 + max(vec3(0.0), finalCol - 0.94) * 0.34);
          gl_FragColor = vec4(finalCol, uOpacity);
        }
      `,
    });
  }

  function loadPackTexPair(pack) {
    if (pack.packFrontImg) {
      const f = texLoader.load(pack.packFrontImg);
      f.wrapS = THREE.ClampToEdgeWrapping;
      f.wrapT = THREE.ClampToEdgeWrapping;
      f.anisotropy = 8;
      const b = pack.packBackImg ? texLoader.load(pack.packBackImg) : f;
      b.wrapS = THREE.ClampToEdgeWrapping;
      b.wrapT = THREE.ClampToEdgeWrapping;
      b.anisotropy = 8;
      return { front: f, back: b };
    }
    return {
      front: makePlaceholderPackTex(pack, false),
      back: makePlaceholderPackTex(pack, true),
    };
  }

  // 构建 3 类卡包的 3D 预览实例（用于选包轮播）
  const selectCarouselGroup = new THREE.Group();
  selectCarouselGroup.visible = false;
  scene.add(selectCarouselGroup);

  const sharedBodyGeo = createFoilPackSliceGeo(0, PACK_JSPLIT);
  const sharedStripGeo = createFoilPackSliceGeo(PACK_JSPLIT, PACK_NY);

  const packTextures = CARD_PACKS.map((p) => loadPackTexPair(p));
  const previewPackNodes = CARD_PACKS.map((pack, idx) => {
    const g = new THREE.Group();
    const mat = makeHoloFoilMat(packTextures[idx].front, packTextures[idx].back);
    const body = new THREE.Mesh(sharedBodyGeo, mat);
    const strip = new THREE.Mesh(sharedStripGeo, mat);
    body.userData.packIndex = idx;
    strip.userData.packIndex = idx;
    g.add(body, strip);
    selectCarouselGroup.add(g);
    return { pack, idx, group: g, mat, hitMeshes: [body, strip], curX: 0, curZ: 0, curScale: 0.72, curRotY: 0 };
  });

  // 单包撕拉舞台（复用同款几何与 Shader，支持独立顶条卷边）
  const tearPackGroup = new THREE.Group();
  tearPackGroup.visible = false;
  scene.add(tearPackGroup);
  const tearFoilMat = makeHoloFoilMat(packTextures[0].front, packTextures[0].back);
  const tearBodyGroup = new THREE.Group();
  const tearBodyMesh = new THREE.Mesh(createFoilPackSliceGeo(0, PACK_JSPLIT), tearFoilMat);
  tearBodyMesh.frustumCulled = false;
  tearBodyGroup.add(tearBodyMesh);

  const tearStripGroup = new THREE.Group();
  const tearStripGeo = createFoilPackSliceGeo(PACK_JSPLIT, PACK_NY);
  const tearStripMesh = new THREE.Mesh(tearStripGeo, tearFoilMat);
  tearStripMesh.frustumCulled = false;
  tearStripGroup.add(tearStripMesh);

  const slitGlowMat = new THREE.MeshBasicMaterial({
    color: 0xFEF08A,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const slitGlowPlane = new THREE.Mesh(new THREE.PlaneGeometry(PACK_W * 0.96, 0.24), slitGlowMat);
  const SEAM_LOCAL_Y = ((PACK_JSPLIT / PACK_NY) - 0.5) * PACK_H;
  slitGlowPlane.position.set(0, SEAM_LOCAL_Y, 0.14);
  tearPackGroup.add(tearBodyGroup, tearStripGroup, slitGlowPlane);

  function updatePackStripCurl(tearProg) {
    const p = clamp01(tearProg);
    const peelU = p * 1.14;
    const r = 0.21;
    const hingeX = (peelU - 0.5) * PACK_W;
    const { basePos, cols, rows, sheetVerts } = tearStripGeo.userData;
    const arr = tearStripGeo.attributes.position.array;
    for (let s = 0; s < 2; s++) {
      const side = s === 0 ? 1 : -1;
      const vOffset = s * sheetVerts;
      for (let jj = 0; jj < rows; jj++) {
        for (let i = 0; i <= PACK_NX; i++) {
          const u = i / PACK_NX;
          const idx = (vOffset + jj * cols + i) * 3;
          let x = basePos[idx];
          let y = basePos[idx + 1];
          let z = basePos[idx + 2];
          if (p > 0.002 && u < peelU) {
            const dist = (peelU - u) * PACK_W;
            const theta = Math.min(dist / r, 3.85);
            x = hingeX - Math.sin(theta) * r;
            z += (r - Math.cos(theta) * r) * (0.85 + 0.15 * side) + dist * 0.28;
            y += dist * (0.28 + 0.22 * p) + Math.sin(theta) * 0.05;
          }
          arr[idx] = x;
          arr[idx + 1] = y;
          arr[idx + 2] = z;
        }
      }
    }
    tearStripGeo.attributes.position.needsUpdate = true;
    tearStripGeo.computeVertexNormals();
  }

  // ============================================================================
  // 3. 纯净双面 3D 真卡模型（彻底修复图1多余灰/黑外框 + 图4/5悬空金边Bug！）
  //    使用双 PlaneGeometry + 紧贴裁切纹理 + alpha 裁切，绝无 BoxGeometry 悬空侧边！
  // ============================================================================
  const revealCardGroup = new THREE.Group();
  revealCardGroup.visible = false;
  scene.add(revealCardGroup);

  const CARD_BASE_H = 3.16;
  const CARD_BASE_W = CARD_BASE_H * (600 / 850); // ≈ 2.23，严格匹配统一裁切后 600×850 卡面比例

  function makePureCardShaderMat(tex) {
    return new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.FrontSide,
      depthWrite: true,
      uniforms: {
        uMap: { value: tex },
        uOpacity: { value: 1.0 },
        uTilt: { value: new THREE.Vector2(0, 0) },
        uFinishType: { value: 0.0 },
        uTime: { value: 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vPosW = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform sampler2D uMap;
        uniform float uOpacity;
        uniform vec2 uTilt;
        uniform float uFinishType;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        vec3 rainbowRamp(float t) {
          return 0.54 + 0.46 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
        }
        void main() {
          vec4 texCol = texture2D(uMap, vUv);
          if (texCol.a < 0.06) discard;
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vPosW);
          vec3 R = reflect(-V, N);
          float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0), 3.4);
          float diag = dot(vUv - 0.5, vec2(0.82, 0.57));
          float tiltShift = uTilt.x * 0.56 - uTilt.y * 0.42;
          float sheenPos = diag + tiltShift;

          // 真实光滑卡面反光带（宽柔光 + 窄镜面高光，其余区域 100% 保持原画干净通透）
          float broadSpec = exp(-pow((sheenPos - 0.06) / 0.21, 2.0));
          float sharpSpec = exp(-pow((sheenPos - 0.06) / 0.068, 2.0));
          vec3 holo = vec3(0.0);

          if (uFinishType < 0.5) {
            // 经典卡面：仅克制柔光与边缘微反光
            holo = vec3(1.0, 0.99, 0.96) * (broadSpec * 0.11 + fresnel * 0.08);
          } else if (uFinishType < 1.5) {
            // 1: 金光反射（香槟金光滑卡面镜面反光 + 柔和金边）
            vec3 goldTint = vec3(1.0, 0.87, 0.44);
            holo = goldTint * (broadSpec * 0.22 + fresnel * 0.34)
                 + vec3(1.0, 0.96, 0.78) * (sharpSpec * 0.30);
          } else if (uFinishType < 2.5) {
            // 2: 炫彩反射（仅在受光反光带与边缘呈丝滑珠光彩虹渐变）
            float phase = sheenPos * 1.9 + dot(R.xy, vec2(0.8, 0.6)) * 1.35 + uTime * 0.08;
            vec3 prCol = rainbowRamp(phase);
            float mask = broadSpec * 0.32 + sharpSpec * 0.22 + fresnel * 0.36;
            holo = prCol * mask + vec3(1.0, 0.99, 1.0) * (sharpSpec * 0.18);
          } else {
            // 3: 镭射反射（全息光刻微衍射反光带 + 锐利冷白镜面线）
            float groove = 0.64 + 0.36 * cos((vUv.x * 28.0 + vUv.y * 18.0 + uTilt.x * 9.0) * 1.35);
            vec3 laserCol = rainbowRamp(sheenPos * 2.2 + dot(R.xy, vec2(1.0, -0.7)) * 1.4 + uTime * 0.10);
            float env = clamp(broadSpec * 0.42 + sharpSpec * 0.36 + fresnel * 0.44, 0.0, 1.0);
            holo = laserCol * (env * groove * 0.76)
                 + vec3(0.92, 0.98, 1.0) * (sharpSpec * 0.32 + fresnel * 0.14);
          }

          vec3 col = texCol.rgb + holo;
          col = col / (1.0 + max(vec3(0.0), col - 0.96) * 0.30);
          gl_FragColor = vec4(col, texCol.a * uOpacity);
        }
      `,
    });
  }

  const cardFrontMat = makePureCardShaderMat(getTrimmedCardTexture(currentCard.cardImg));
  const cardBackMat = makePureCardShaderMat(getTrimmedCardTexture(currentCard.backImg || currentCard.cardImg));

  const cardGeo = new THREE.PlaneGeometry(CARD_BASE_W, CARD_BASE_H);
  const cardFrontMesh = new THREE.Mesh(cardGeo, cardFrontMat);
  cardFrontMesh.position.z = 0.005;
  const cardBackMesh = new THREE.Mesh(cardGeo, cardBackMat);
  cardBackMesh.position.z = -0.005;
  cardBackMesh.rotation.y = Math.PI;
  revealCardGroup.add(cardFrontMesh, cardBackMesh);

  function setRevealCardOpacity(a) {
    cardFrontMat.uniforms.uOpacity.value = a;
    cardBackMat.uniforms.uOpacity.value = a;
  }

  // ============================================================================
  // 4. 抽卡逻辑与卡包视觉同步
  // ============================================================================
  function syncPackSelectionUI() {
    const pack = CARD_PACKS[selectedPackIdx];
    const tickets = playerStore.getGachaTickets?.() ?? INITIAL_GACHA_TICKETS;
    const dust = playerStore.getStardust?.() ?? 0;
    selectTitle.textContent = pack.name;
    selectSub.textContent = tickets > 0
      ? `${pack.subtitle} · 拖拽可 360° 预览卡包 · 概率获稀有闪卡`
      : '体验试拆不消耗券，也不计入收藏。点「领券任务」获取抽卡券。';
    if (guided && tickets > 0) {
      selectSub.textContent = `${CARD_PACKS.length} 款卡包任选一款 · 本系列 ${pack.cards.length} 张 · ${Object.keys(FINISH_TIERS).length} 种卡面工艺`;
    } else if (guided) selectSub.textContent = '暂无抽卡券，先体验拆包。本次不计入收藏。';

    packDotsEl.innerHTML = '';
    CARD_PACKS.forEach((p, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gc-pack-dot' + (i === selectedPackIdx ? ' active' : '');
      btn.textContent = guided ? `${p.name} · ${p.cards.length}张` : p.name;
      btn.setAttribute('aria-pressed', String(i === selectedPackIdx));
      btn.onclick = () => {
        sfx.pop?.(1);
        selectedPackIdx = i;
        selectDragYaw = 0;
        selectDragPitch = 0;
        syncPackSelectionUI();
      };
      packDotsEl.appendChild(btn);
    });

    packConfirmBtn.classList.remove('placeholder-btn');
    packConfirmBtn.innerHTML = tickets > 0
      ? '拆开卡包<span><img src="' + ticketIcon + '" alt="">1 券</span>'
      : '免费试拆';
    packConfirmBtn.setAttribute('aria-label', (tickets > 0 ? '拆开' : '体验拆开') + pack.name + (tickets > 0 ? '，消耗 1 张抽卡券' : ''));
    if (!guided && overlayOpen && stage === 'select') fitStage();
    emitGuidedState();
  }

  function pickCardFromPack(packId) {
    const pool = getEffectiveCardsForPack(packId);
    const owned = playerStore.getCollectedCardIds();
    const unowned = pool.filter((c) => !owned.has(c.id));
    if (unowned.length > 0) {
      return unowned[Math.floor(Math.random() * unowned.length)];
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function syncCardVisuals(card, finishInfo = FINISH_TIERS.normal) {
    currentCard = card;
    currentFinish = finishInfo || FINISH_TIERS.normal;
    const fTex = getTrimmedCardTexture(card.cardImg);
    const bTex = getTrimmedCardTexture(card.backImg || card.cardImg);
    cardFrontMat.uniforms.uMap.value = fTex;
    cardBackMat.uniforms.uMap.value = bTex;
    cardFrontMat.uniforms.uFinishType.value = currentFinish.shaderType ?? 0.0;
    cardBackMat.uniforms.uFinishType.value = Math.min(1.0, (currentFinish.shaderType ?? 0.0) * 0.45);
    // 动态微调卡片宽高比以完全契合裁切后的卡面
    getTrimmedCardAsset(card.cardImg).then(({ aspect }) => {
      if (aspect && Math.abs(aspect - CARD_BASE_W / CARD_BASE_H) > 0.02) {
        const scaleX = (CARD_BASE_H * aspect) / CARD_BASE_W;
        cardFrontMesh.scale.set(scaleX, 1, 1);
        cardBackMesh.scale.set(scaleX, 1, 1);
      } else {
        cardFrontMesh.scale.set(1, 1, 1);
        cardBackMesh.scale.set(1, 1, 1);
      }
    });
  }

  function syncStatsUI() {
    const tickets = playerStore.getGachaTickets?.() ?? INITIAL_GACHA_TICKETS;
    const dust = playerStore.getStardust?.() ?? 0;
    const ownedCount = playerStore.getCollectedCardIds().size;
    root.querySelector('#gc-ov-quests').hidden = tickets > 0;
    root.querySelector('#gc-ov-tickets').textContent = tickets;
    const ovDust = root.querySelector('#gc-ov-stardust');
    if (ovDust) ovDust.textContent = dust;
    root.querySelector('#gc-ov-col').textContent = ownedCount;
  }

  let drawing=false, preview=false, guided=null, guidedError=null;
  const emitGuidedState = () => {
    if (!guided?.onState || !overlayOpen) return;
    const pack = CARD_PACKS[selectedPackIdx] || CARD_PACKS[0];
    const saved = playerStore.profile.firstTour?.draw;
    guided.onState({
      phase: stage,
      pedestalOpen: pedestalModal.classList.contains('open'),
      packName: pack.name,
      packShortTag: pack.shortTag,
      packCount: pack.cards.length,
      totalPacks: CARD_PACKS.length,
      finishTiers: Object.keys(FINISH_TIERS).length,
      tickets: playerStore.getGachaTickets?.() ?? INITIAL_GACHA_TICKETS,
      litStars,
      cardName: currentCard?.name || '',
      cardFinish: currentFinish?.label || '经典卡面',
      outcome: saved?.outcome || (preview ? 'preview' : null),
      preview,
      error: guidedError,
      busy: drawing,
    });
  };
  const closePedestal = () => {
    if (!pedestalModal.classList.contains('open')) return;
    pedestalModal.classList.remove('open');
    fitStage();
    emitGuidedState();
  };
  const tearText = tearHintBar.querySelector('span');
  const usualTearText = tearText.textContent;
  playerStore.onChange?.(()=>{
    syncStatsUI();
    if(overlayOpen && stage==='select') syncPackSelectionUI();
    if(!guided && overlayOpen && stage==='reveal') root.querySelector('#gc-draw-again').textContent=playerStore.getGachaTickets()>0?'再拆一包 · 1 券':'再试拆一次';
  });

  // ============================================================================
  // 5. 撕包物理手感状态机：3 颗金星阈值阻尼 + 震动 + 逐步爆金光
  // ============================================================================
  const STAR_THRESHOLDS = [0.33, 0.66, 0.95];
  let tearRawProg = 0;        // 玩家真实拉动进度 [0..1]
  let tearVisualProg = 0;     // 施加阻尼后的视觉撕开进度 [0..1]
  let litStars = 0;           // 已点亮星数 0..3
  let packShakeAmp = 0;       // 阈值突破时的微震动幅度
  let packShakeTime = 0;
  let lastZipStep = -1;
  let goldBurstIntensity = 0;

  // 撕包拖拽状态
  let tearMode = 'none'; // 'none' | 'tear' | 'rotate'
  let tearStartX = 0;
  let tearStartRaw = 0;
  let tearSpanPx = 220;
  let packYawTarget = -0.14;
  let packPitchTarget = 0.04;
  let packYaw = -0.14;
  let packPitch = 0.04;
  let packLastX = 0;
  let packLastY = 0;

  // 选包轮播拖拽状态（拖拽仅旋转预览当前卡包，绝不误切卡包）
  let selectDragging = false;
  let selectDragLastX = 0;
  let selectDragLastY = 0;
  let selectDragMoved = 0;
  let selectDragYaw = 0;
  let selectDragPitch = 0;
  let selectCurYaw = -0.18;
  let selectCurPitch = 0.04;

  // 自由翻卡状态（360° 无死角交互）
  let cardDragging = false;
  let cardLastX = 0;
  let cardLastY = 0;
  let cardTargetRotY = 0;
  let cardTargetRotX = 0;
  let cardCurRotY = 0;
  let cardCurRotX = 0;
  let cardHoverX = 0;
  let cardHoverY = 0;

  function applyDetentResistance(raw) {
    // 在每个星星阈值前加入真实“铝箔受力阻尼”滞后，冲过阈值瞬间释放弹开
    let v = clamp01(raw);
    for (let i = 0; i < STAR_THRESHOLDS.length; i++) {
      const th = STAR_THRESHOLDS[i];
      const zoneStart = th - 0.10;
      if (v > zoneStart && v < th) {
        const local = (v - zoneStart) / 0.10;
        // 缓升滞后，制造拉紧的阻尼张力
        const resisted = Math.pow(local, 1.85) * 0.068;
        return zoneStart + resisted;
      }
    }
    return v;
  }

  function resetStarsUI() {
    litStars = 0;
    tearRawProg = 0;
    tearVisualProg = 0;
    packShakeAmp = 0;
    goldBurstIntensity = 0;
    starRailFill.style.width = '0%';
    starTip.textContent = '按住卡包顶部撕口向右拉动，点亮 3 颗星光撕开卡包';
    starNodes.forEach((n) => n.classList.remove('lit', 'pop'));
    goldAuraEl.style.opacity = '0';
    goldAuraEl.style.transform = 'scale(0.72)';
    goldFlashEl.style.opacity = '0';
    tearHandEl.classList.add('idle');
    tearHandEl.classList.remove('pinching');
  }

  function triggerStarLit(starNum) {
    const node = starNodes[starNum - 1];
    if (node) {
      node.classList.add('lit');
      node.classList.remove('pop');
      void node.offsetWidth;
      node.classList.add('pop');
    }
    // 递进震动幅度 + 移动端物理震动 + 递进音效
    packShakeAmp = starNum === 1 ? 0.055 : starNum === 2 ? 0.095 : 0.16;
    packShakeTime = 0;
    try {
      if (navigator.vibrate) {
        navigator.vibrate(starNum === 1 ? 18 : starNum === 2 ? 32 : [45, 25, 70]);
      }
    } catch (_) {}
    sfx.starDetent?.(starNum);

    if (starNum === 1) {
      starTip.textContent = '✨ 第 1 颗星点亮！继续向右拉动蓄力爆金光…';
    } else if (starNum === 2) {
      starTip.textContent = '🌟 第 2 颗星点亮！金光即将迸发，再拉一下撕开！';
    } else if (starNum === 3) {
      starTip.textContent = '💥 3 颗星光全部点亮！卡包撕开！';
      if (guided) {
        emitGuidedState();
        commitGuidedDraw();
      } else enterStage('tear_burst');
    }
    if (starNum < 3) emitGuidedState();
  }

  function updateTearProgress(nextRaw) {
    const minCheckpoint = litStars > 0 ? STAR_THRESHOLDS[litStars - 1] : 0;
    tearRawProg = Math.max(minCheckpoint, clamp01(nextRaw));
    tearVisualProg = applyDetentResistance(tearRawProg);

    // 细密撕拉音效
    const zipStep = Math.floor(tearVisualProg * 20);
    if (zipStep !== lastZipStep) {
      lastZipStep = zipStep;
      sfx.zipTick?.(tearVisualProg);
    }

    // 进度条填充与逐步爆金光氛围
    starRailFill.style.width = `${(tearVisualProg * 100).toFixed(1)}%`;
    const auraLevel = clamp01(tearVisualProg * 0.85 + litStars * 0.14);
    goldBurstIntensity = auraLevel;
    goldAuraEl.style.opacity = (auraLevel * 0.88).toFixed(3);
    goldAuraEl.style.transform = `scale(${(0.74 + auraLevel * 0.52).toFixed(3)})`;

    // 检测是否冲过新的星星阈值
    while (litStars < 3 && tearRawProg >= STAR_THRESHOLDS[litStars]) {
      litStars += 1;
      triggerStarLit(litStars);
    }
  }

  // 将 3D 卡包撕开缝左右端点实时投影到屏幕坐标，让拟真小手与虚线精确贴合卡包撕口
  const _projL = new THREE.Vector3();
  const _projR = new THREE.Vector3();
  let lastSeamRect = { left: 0, right: 0, y: 0, width: 220 };

  function updateTearSeamOverlay() {
    if (stage !== 'tear') return;
    _projL.set(-PACK_W * 0.48, SEAM_LOCAL_Y, 0.12);
    _projR.set(PACK_W * 0.48, SEAM_LOCAL_Y, 0.12);
    tearPackGroup.localToWorld(_projL);
    tearPackGroup.localToWorld(_projR);
    _projL.project(camera);
    _projR.project(camera);

    const w = window.innerWidth;
    const h = window.innerHeight;
    const lx = (_projL.x * 0.5 + 0.5) * w;
    const rx = (_projR.x * 0.5 + 0.5) * w;
    const sy = (-((_projL.y + _projR.y) * 0.5) * 0.5 + 0.5) * h;
    const left = Math.min(lx, rx);
    const right = Math.max(lx, rx);
    const span = Math.max(96, right - left);
    lastSeamRect = { left, right, y: sy, width: span };

    seamLineEl.style.left = `${left}px`;
    seamLineEl.style.top = `${sy}px`;
    seamLineEl.style.width = `${span}px`;
    seamLineEl.style.opacity = tearMode === 'tear' ? '0.45' : '0.92';

    seamGlowBarEl.style.left = `${left}px`;
    seamGlowBarEl.style.top = `${sy}px`;
    seamGlowBarEl.style.width = `${span * tearVisualProg}px`;
    seamGlowBarEl.style.opacity = tearVisualProg > 0.01 ? '0.96' : '0';

    const handX = left + span * tearVisualProg;
    tearHandEl.style.left = `${handX}px`;
    tearHandEl.style.top = `${sy + 6}px`;
    if (seamRingEl) {
      seamRingEl.style.left = `${handX}px`;
      seamRingEl.style.top = `${sy}px`;
      seamRingEl.style.opacity = tearMode === 'tear' ? '0' : '1';
    }
  }

  function clearTimers() {
    stageTimers.forEach((t) => clearTimeout(t));
    stageTimers = [];
  }

  function enterStage(next) {
    clearTimers();
    stage = next;
    fitStage();
    overlayEl.dataset.phase=next;
    root.querySelector('#gc-close-ov').textContent = guided ? '返回导览' : '返回乐园';
    stageTime = 0;
    lastZipStep = -1;

    const isSelect = next === 'select';
    const isTear = next === 'tear' || next === 'tear_burst';
    const isCard = next === 'card_entry' || next === 'reveal' || next === 'collect_fly';

    selectCarouselGroup.visible = isSelect;
    tearPackGroup.visible = isTear;
    revealCardGroup.visible = isCard;

    selectHeader.classList.toggle('show', isSelect);
    selectArrows.classList.toggle('show', isSelect);
    selectPanel.classList.toggle('show', isSelect);
    backSelectBtn.style.display = isSelect ? 'none' : 'inline-flex';

    starHud.classList.toggle('show', next === 'tear' || next === 'tear_burst');
    tearGuide.classList.toggle('show', next === 'tear');
    tearHintBar.classList.toggle('show', next === 'tear');

    revealTip.classList.toggle('show', next === 'reveal');
    actionBar.classList.toggle('show', next === 'reveal');

    if (next === 'select') {
      burstPoints.visible = false;
      goldAuraEl.style.opacity = '0';
      goldFlashEl.style.opacity = '0';
      selectDragYaw = 0;
      selectDragPitch = 0;
      syncPackSelectionUI();
    } else if (next === 'tear') {
      tearText.textContent = guided ? '按住虚线左端向右拉，点亮 3 颗星。松手后可以接着拉。' : usualTearText;
      burstPoints.visible = false;
      resetStarsUI();
      // 同步当前选中卡包的铝箔封面到单包撕拉模型
      const pair = packTextures[selectedPackIdx] || packTextures[0];
      tearFoilMat.uniforms.uFrontMap.value = pair.front;
      tearFoilMat.uniforms.uBackMap.value = pair.back;
      tearFoilMat.uniforms.uOpacity.value = 1;
      tearFoilMat.uniforms.uGoldGlow.value = 0;
      tearPackGroup.position.set(0, 0.14, 0);
      tearPackGroup.scale.setScalar(0.88);
      tearPackGroup.rotation.set(0.04, -0.14, 0);
      packYawTarget = -0.14;
      packPitchTarget = 0.04;
      packYaw = -0.14;
      packPitch = 0.04;
      tearBodyGroup.position.set(0, 0, 0);
      tearStripGroup.position.set(0, 0, 0);
      tearStripGroup.rotation.set(0, 0, 0);
      updatePackStripCurl(0);
      slitGlowMat.opacity = 0;
    } else if (next === 'tear_burst') {
      tearMode = 'none';
      tearHandEl.classList.remove('pinching');
      updatePackStripCurl(1);
      resetBurstParticles(SEAM_LOCAL_Y * 0.88 + 0.14);
      sfx.boxPop?.();
      goldFlashEl.style.transition = 'opacity 0.14s ease-out';
      goldFlashEl.style.opacity = '0.92';
      stageTimers.push(setTimeout(() => {
        goldFlashEl.style.transition = 'opacity 0.55s ease-out';
        goldFlashEl.style.opacity = '0';
      }, 150));
      stageTimers.push(setTimeout(() => {
        if (stage === 'tear_burst') enterStage('card_entry');
      }, 680));
    } else if (next === 'card_entry') {
      // 斜切入境初始姿态（屏幕左下方斜切飞入）
      setRevealCardOpacity(1);
      revealCardGroup.position.set(-4.1, -2.5, -1.6);
      revealCardGroup.rotation.set(0.24, -0.55, -0.36);
      revealCardGroup.scale.setScalar(0.62);
      sfx.cardSwoosh?.();
      stageTimers.push(setTimeout(() => {
        if (stage === 'card_entry') enterStage('reveal');
      }, 1780));
    } else if (next === 'reveal') {
      setRevealCardOpacity(1);
      revealCardGroup.position.set(0, 0.16, 0.45);
      revealCardGroup.scale.setScalar(1.0);
      cardTargetRotY = 0;
      cardTargetRotX = 0;
      cardCurRotY = 0;
      cardCurRotX = 0;
      revealCardGroup.rotation.set(0, 0, 0);
      const isRare = currentFinish.rank > 0;
      goldAuraEl.style.opacity = isRare ? '0.46' : '0.22';
      goldAuraEl.style.transform = isRare ? 'scale(1.06)' : 'scale(0.95)';
      revealTip.textContent = isRare
        ? `${currentFinish.badge}！「${currentCard.name}」 · 拖拽卡片 360° 欣赏闪光反射`
        : `🃏 获得「${currentCard.name}」 · 按住左右拖拽可 360° 自由翻看正反面`;
      if (guided) {
        const outcome = playerStore.profile.firstTour.draw.outcome;
        const result = preview ? '体验卡，不计入收藏' : outcome === 'repeat' ? '重复卡，获得 1 星光' : '已收入卡面展示台';
        revealTip.textContent = `${currentCard.name} · ${currentFinish.label}　${result}`;
        root.querySelector('#gc-draw-again').textContent = '下一站 · 2034杯 ›';
        root.querySelector('#gc-to-pedestal').hidden = preview;
        root.querySelector('#gc-to-pedestal').textContent = '查看展示台';
      }
      sfx.sparkle?.();
    } else if (next === 'collect_fly') {
      sfx.pop?.(2);
      stageTimers.push(setTimeout(() => {
        if (stage === 'collect_fly') {
          enterStage('reveal');
          openPedestal(currentCard);
        }
      }, 420));
    }
    emitGuidedState();
    fitStage();
  }

  // ============================================================================
  // 6. 指针交互（选包切换/旋转、直接撕口拉动、自由 360° 翻卡）
  // ============================================================================
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!overlayOpen) return;
    initAudio();

    if (stage === 'select') {
      selectDragging = true;
      selectDragLastX = e.clientX;
      selectDragLastY = e.clientY;
      selectDragMoved = 0;
      renderer.domElement.setPointerCapture?.(e.pointerId);
      return;
    }

    if (stage === 'tear') {
      const distToSeamY = Math.abs(e.clientY - lastSeamRect.y);
      const inUpperPackBand = e.clientY < lastSeamRect.y + 135 && e.clientY > lastSeamRect.y - 110;
      const inSeamX = e.clientX >= lastSeamRect.left - 80 && e.clientX <= lastSeamRect.right + 80;
      if ((distToSeamY < 95 || inUpperPackBand) && inSeamX) {
        tearMode = 'tear';
        tearStartX = e.clientX;
        tearStartRaw = tearRawProg;
        tearSpanPx = Math.max(76, lastSeamRect.width * 0.86);
        tearHandEl.classList.remove('idle');
        tearHandEl.classList.add('pinching');
        // 微微摆正卡包便于顺手撕拉
        packYawTarget = -0.06;
        packPitchTarget = 0.02;
      } else {
        tearMode = 'rotate';
      }
      packLastX = e.clientX;
      packLastY = e.clientY;
      return;
    }

    if (stage === 'reveal') {
      cardDragging = true;
      cardLastX = e.clientX;
      cardLastY = e.clientY;
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!overlayOpen) return;

    if (stage === 'select' && selectDragging) {
      const dx = e.clientX - selectDragLastX;
      const dy = e.clientY - selectDragLastY;
      selectDragMoved += Math.hypot(dx, dy);
      selectDragYaw += dx * 0.011;
      selectDragPitch = Math.max(-0.45, Math.min(0.45, selectDragPitch + dy * 0.008));
      selectDragLastX = e.clientX;
      selectDragLastY = e.clientY;
      return;
    }

    if (stage === 'tear') {
      if (tearMode === 'tear') {
        const dx = e.clientX - tearStartX;
        const nextRaw = tearStartRaw + dx / tearSpanPx;
        updateTearProgress(nextRaw);
      } else if (tearMode === 'rotate') {
        const dx = e.clientX - packLastX;
        const dy = e.clientY - packLastY;
        // 如果用户在卡包上明显向右平拉，也贴心自动切入撕包手势
        if (dx > 14 && Math.abs(dy) < 8 && e.clientY < window.innerHeight * 0.56) {
          tearMode = 'tear';
          tearStartX = e.clientX;
          tearStartRaw = tearRawProg;
          tearSpanPx = Math.max(76, lastSeamRect.width * 0.86);
          tearHandEl.classList.remove('idle');
          tearHandEl.classList.add('pinching');
        } else {
          packYawTarget += dx * 0.011;
          packPitchTarget = Math.max(-0.52, Math.min(0.52, packPitchTarget + dy * 0.008));
        }
        packLastX = e.clientX;
        packLastY = e.clientY;
      }
      return;
    }

    if (stage === 'reveal') {
      if (cardDragging) {
        const dx = e.clientX - cardLastX;
        const dy = e.clientY - cardLastY;
        cardTargetRotY += dx * 0.013;
        cardTargetRotX = Math.max(-0.55, Math.min(0.55, cardTargetRotX + dy * 0.009));
        cardLastX = e.clientX;
        cardLastY = e.clientY;
      } else if (e.pointerType === 'mouse') {
        cardHoverX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        cardHoverY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      }
    }
  });

  window.addEventListener('pointercancel', () => {
    if (!overlayOpen) return;
    selectDragging = cardDragging = false;
    tearMode = 'none';
    tearHandEl.classList.remove('pinching');
    if (stage === 'tear' && !litStars) tearHandEl.classList.add('idle');
  });

  window.addEventListener('pointerup', (e) => {
    if (stage === 'select' && selectDragging) {
      selectDragging = false;
      // 仅轻点侧边卡包时切换，滑动拖拽纯粹用于 360° 预览当前卡包光影，绝不触发切包
      if (selectDragMoved < 10) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNDC, camera);
        const allHits = previewPackNodes.flatMap((n) => n.hitMeshes);
        const hits = raycaster.intersectObjects(allHits, false);
        if (hits.length > 0) {
          const hitIdx = hits[0].object.userData.packIndex;
          if (typeof hitIdx === 'number' && hitIdx !== selectedPackIdx) {
            selectedPackIdx = hitIdx;
            selectDragYaw = 0;
            selectDragPitch = 0;
            sfx.swap?.();
            syncPackSelectionUI();
          }
        }
      }
    }

    if (tearMode !== 'none') {
      const wasTear = tearMode === 'tear';
      tearMode = 'none';
      tearHandEl.classList.remove('pinching');
      if (wasTear && stage === 'tear') {
        // 释放后柔和回弹至当前已点亮星星的节点（不丢失已点亮的星！）
        const checkpoint = litStars > 0 ? STAR_THRESHOLDS[litStars - 1] : 0;
        const easeBack = () => {
          if (tearMode !== 'none' || stage !== 'tear') return;
          tearRawProg += (checkpoint - tearRawProg) * 0.22;
          tearVisualProg = applyDetentResistance(tearRawProg);
          starRailFill.style.width = `${(tearVisualProg * 100).toFixed(1)}%`;
          if (Math.abs(tearRawProg - checkpoint) > 0.005) {
            requestAnimationFrame(easeBack);
          } else {
            tearRawProg = checkpoint;
            tearVisualProg = checkpoint;
            starRailFill.style.width = `${(checkpoint * 100).toFixed(1)}%`;
            if (litStars === 0) tearHandEl.classList.add('idle');
          }
        };
        requestAnimationFrame(easeBack);
      }
    }

    cardDragging = false;
  });

  // ============================================================================
  // 7. 强化版展示台模态框（突出卡面展示 + 3 系列分标签 + 自由拖拽 360° 翻看）
  // ============================================================================
  const pedHero = root.querySelector('#ped-card-hero');
  const pedFaceFront = root.querySelector('#ped-face-front');
  const pedHeroImg = root.querySelector('#ped-hero-img');
  const pedHeroBackImg = root.querySelector('#ped-hero-back-img');
  const pedHeroMysteryFront = root.querySelector('#ped-hero-mystery-front');
  const pedHeroMysteryFrontImg = root.querySelector('#ped-hero-mystery-front-img');
  const pedHeroMysteryBack = root.querySelector('#ped-hero-mystery-back');
  const pedFlipBtn = root.querySelector('#ped-flip-btn');
  const pedPlinthName = root.querySelector('#ped-plinth-name');
  const pedPlinthSub = root.querySelector('#ped-plinth-sub');
  const pedPlinthRarity = root.querySelector('#ped-plinth-rarity');
  const pedSeriesTabs = root.querySelector('#ped-series-tabs');
  const pedShelf = root.querySelector('#ped-shelf');
  const pedProgress = root.querySelector('#ped-progress');

  const LOCK_TAG_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

  let pedRotY = 0;
  let pedRotX = 0;
  let pedDragging = false;
  let pedLastX = 0;
  let pedLastY = 0;
  let pedSelectSeq = 0;
  let pedOwnedSet = new Set();
  let selectedPedCardId = null;

  function applyPedHeroTransform(smooth = false) {
    pedHero.style.transition = smooth ? 'transform 0.52s cubic-bezier(0.34, 1.4, 0.64, 1)' : 'none';
    pedHero.style.transform = `rotateX(${pedRotX.toFixed(1)}deg) rotateY(${pedRotY.toFixed(1)}deg)`;
    if (pedFaceFront) {
      const fx = clamp01(0.45 + (pedRotY % 90) / 140) * 100;
      const fy = clamp01(0.42 - pedRotX / 90) * 100;
      pedFaceFront.style.setProperty('--foil-pos', `${fx.toFixed(1)}% ${fy.toFixed(1)}%`);
    }
  }

  function showLockedPedestalHero(packId = activePedestalPackId || CARD_PACKS[0].id) {
    pedSelectSeq += 1;
    selectedPedCardId = null;
    pedRotY = 0;
    pedRotX = 0;
    applyPedHeroTransform(true);
    pedHeroImg.style.display = 'none';
    pedHeroBackImg.style.display = 'none';
    pedHeroImg.removeAttribute('src');
    pedHeroBackImg.removeAttribute('src');
    if (pedHeroMysteryFrontImg) {
      pedHeroMysteryFrontImg.src = `./assets/gacha/cards/locked/${packId}_01.webp`;
    }
    pedHeroMysteryFront?.classList.add('show');
    pedHeroMysteryBack?.classList.add('show');
    if (pedFaceFront) {
      pedFaceFront.classList.remove('finish-normal', 'finish-gold', 'finish-prism', 'finish-laser');
    }
    pedPlinthName.textContent = '尚未解锁卡片';
    pedPlinthSub.textContent = '去拆一包星光卡包吧';
    pedPlinthRarity.textContent = '待收集';
    pedShelf.querySelectorAll('.ped-slot').forEach((el) => el.classList.remove('active'));
  }

  function selectPedestalCard(card) {
    if (!card || !pedOwnedSet.has(card.id)) {
      showLockedPedestalHero();
      return;
    }
    const seq = ++pedSelectSeq;
    selectedPedCardId = card.id;
    pedRotY = 0;
    pedRotX = 0;
    applyPedHeroTransform(true);
    pedHeroMysteryFront?.classList.remove('show');
    pedHeroMysteryBack?.classList.remove('show');
    pedHeroImg.style.display = '';
    pedHeroBackImg.style.display = '';
    pedHeroImg.src = card.cardImg;
    pedHeroBackImg.src = card.backImg || card.cardImg;
    // 用裁切后的无留白图替换，保证展示台主卡干净饱满（带序号防快速切换串图）
    getTrimmedCardAsset(card.cardImg).then(({ dataUrl }) => {
      if (seq === pedSelectSeq) pedHeroImg.src = dataUrl;
    });
    getTrimmedCardAsset(card.backImg || card.cardImg).then(({ dataUrl }) => {
      if (seq === pedSelectSeq) pedHeroBackImg.src = dataUrl;
    });

    const finishKey = (card.id === currentCard?.id && currentFinish?.key)
      ? currentFinish.key
      : (playerStore.getCardFinish?.(card.id) || 'normal');
    const finishInfo = getFinishInfo(finishKey);
    if (pedFaceFront) {
      pedFaceFront.classList.remove('finish-normal', 'finish-gold', 'finish-prism', 'finish-laser');
      pedFaceFront.classList.add(`finish-${finishInfo.key}`);
    }

    pedPlinthName.textContent = card.name;
    pedPlinthSub.textContent = `${card.seriesName || ''} · ${card.grade} · #${card.num}`;
    pedPlinthRarity.textContent = finishInfo.badge;
    pedShelf.querySelectorAll('.ped-slot').forEach((el) => {
      el.classList.toggle('active', Boolean(el.dataset.cid) && el.dataset.cid === card.id);
    });
  }

  pedFlipBtn.onclick = (e) => {
    e.stopPropagation();
    const isBack = Math.abs(((pedRotY % 360) + 360) % 360 - 180) < 90;
    pedRotY = isBack ? 0 : 180;
    pedRotX = 0;
    applyPedHeroTransform(true);
    sfx.cardFlip?.();
  };

  pedHero.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    pedDragging = true;
    pedLastX = e.clientX;
    pedLastY = e.clientY;
    pedHero.setPointerCapture?.(e.pointerId);
  });
  pedHero.addEventListener('pointermove', (e) => {
    if (pedDragging) {
      pedRotY += (e.clientX - pedLastX) * 0.72;
      pedRotX = Math.max(-24, Math.min(24, pedRotX - (e.clientY - pedLastY) * 0.45));
      pedLastX = e.clientX;
      pedLastY = e.clientY;
      applyPedHeroTransform(false);
    } else if (e.pointerType === 'mouse') {
      const r = pedHero.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      const baseFlip = Math.round(pedRotY / 180) * 180;
      pedHero.style.transition = 'transform 0.12s ease-out';
      pedHero.style.transform = `rotateX(${(-ny * 12).toFixed(1)}deg) rotateY(${(baseFlip + nx * 16).toFixed(1)}deg)`;
      if (pedFaceFront) {
        const fx = clamp01(0.5 + nx * 0.38) * 100;
        const fy = clamp01(0.5 + ny * 0.38) * 100;
        pedFaceFront.style.setProperty('--foil-pos', `${fx.toFixed(1)}% ${fy.toFixed(1)}%`);
      }
    }
  });
  pedHero.addEventListener('pointerup', () => { pedDragging = false; });
  pedHero.addEventListener('pointerleave', () => {
    if (!pedDragging) {
      pedRotX = 0;
      pedRotY = Math.round(pedRotY / 180) * 180;
      applyPedHeroTransform(true);
    }
  });

  function renderPedestalShelf(packId, owned, focusId) {
    activePedestalPackId = packId;
    const pack = getPackById(packId);

    // 渲染 3 系列标签
    pedSeriesTabs.innerHTML = '';
    CARD_PACKS.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const pOwned = p.cards.filter((c) => owned.has(c.id)).length;
      btn.className = 'ped-series-tab'
        + (p.id === packId ? ' active' : '')
        + (p.status !== 'ready' ? ' coming' : '');
      btn.textContent = p.status === 'ready'
        ? `${p.name} (${pOwned}/${p.cards.length})`
        : `系列 0${idx + 1} · 预留`;
      btn.onclick = () => {
        sfx.pop?.(1);
        renderPedestalShelf(p.id, owned, selectedPedCardId);
        if (!selectedPedCardId && pedHeroMysteryFrontImg) {
          pedHeroMysteryFrontImg.src = `./assets/gacha/cards/locked/${p.id}_01.webp`;
        }
      };
      pedSeriesTabs.appendChild(btn);
    });

    // 渲染卡面格 + 闪卡角标（未解锁使用预烘焙柔雾灰影缩略图，零卡顿、零文字泄露、无原图 URL）
    pedShelf.innerHTML = '';
    pack.cards.forEach((c, idx) => {
      const has = owned.has(c.id);
      const slot = document.createElement('div');
      if (has) {
        const finishKey = playerStore.getCardFinish?.(c.id) || 'normal';
        const fBadge = finishKey === 'laser' ? '⚡' : finishKey === 'prism' ? '🌈' : finishKey === 'gold' ? '✨' : '';
        slot.className = 'ped-slot' + (c.id === focusId ? ' active' : '');
        slot.dataset.cid = c.id;
        slot.innerHTML = `<img loading="lazy" decoding="async" src="${c.cardImg}" alt="${c.name}" />${fBadge ? `<span class="ped-slot-foil">${fBadge}</span>` : ''}<div class="ped-slot-tag">${c.name}</div>`;
        slot.onclick = () => {
          sfx.pop?.(2);
          selectPedestalCard(c);
        };
      } else {
        const slotNo = String(idx + 1).padStart(2, '0');
        slot.className = 'ped-slot locked';
        slot.setAttribute('aria-disabled', 'true');
        slot.setAttribute('aria-label', `未解锁卡片 #${slotNo}`);
        slot.innerHTML = `<img loading="lazy" decoding="async" src="./assets/gacha/cards/locked/${pack.id}_${slotNo}.webp" alt="未解锁" /><div class="ped-locked-veil"></div><div class="ped-slot-tag">${LOCK_TAG_SVG}<span>未解锁</span></div>`;
      }
      pedShelf.appendChild(slot);
    });

    const reservedCount = Math.max(0, (pack.plannedCardSlots || 6) - pack.cards.length);
    for (let i = 0; i < reservedCount; i++) {
      const slot = document.createElement('div');
      slot.className = 'ped-slot reserved';
      const slotNo = pack.cards.length + i + 1;
      slot.innerHTML = `
        <div class="ped-reserved-icon">${pack.status === 'ready' ? '✦' : '🔒'}</div>
        <div class="ped-reserved-txt">卡位 #0${slotNo}<br/>素材预留</div>
      `;
      pedShelf.appendChild(slot);
    }
  }

  function openPedestal(focusCard = null, { forceUnlockId = null } = {}) {
    const owned = new Set(playerStore.getCollectedCardIds());
    if (forceUnlockId) owned.add(forceUnlockId);
    pedOwnedSet = owned;
    const unlockedCount = ALL_GACHA_CARDS.filter((c) => owned.has(c.id)).length;
    pedProgress.textContent = `已收集 ${unlockedCount}/${ALL_GACHA_CARDS.length}`;

    let initial = null;
    if (focusCard && owned.has(focusCard.id)) {
      initial = focusCard;
    } else if (currentCard && owned.has(currentCard.id)) {
      initial = currentCard;
    } else {
      initial = ALL_GACHA_CARDS.find((c) => owned.has(c.id)) || null;
    }

    const initialPackId = initial?.packId || focusCard?.packId || activePedestalPackId || CARD_PACKS[0].id;
    renderPedestalShelf(initialPackId, owned, initial?.id || null);
    selectPedestalCard(initial);
    root.querySelector('#ped-close-btn').textContent = !overlayOpen ? '‹ 返回乐园' : stage === 'select' ? '‹ 返回选包' : '‹ 返回卡面';
    pedestalModal.classList.add('open');
    emitGuidedState();
  }

  // ============================================================================
  // 8. 按钮绑定
  // ============================================================================
  plazaButton.addEventListener('pointerdown', e => e.stopPropagation());
  overlayEl.addEventListener('pointerdown', (e) => e.stopPropagation());
  pedestalModal.addEventListener('pointerdown', (e) => e.stopPropagation());

  plazaButton.onclick = e => {
    e.stopPropagation();
    if (!plazaButton.hidden) openPackOverlay();
  };
  root.querySelector('#gc-ov-pedestal').onclick = (e) => {
    e.stopPropagation();
    sfx.pop?.(2);
    openPedestal();
  };
  root.querySelector('#gc-ov-quests')?.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    onOpenQuestCenter?.();
  });
  root.querySelector('#ped-close-btn').onclick = () => closePedestal();
  pedestalModal.onclick = (e) => { if (e.target === pedestalModal) closePedestal(); };
  root.querySelector('#gc-close-ov').onclick = () => guided ? exitGuidedPack(false) : closePackOverlay();

  // 选包切换与确认
  root.querySelector('#gc-pack-prev').onclick = () => {
    sfx.pop?.(1);
    selectedPackIdx = (selectedPackIdx - 1 + CARD_PACKS.length) % CARD_PACKS.length;
    selectDragYaw = 0;
    selectDragPitch = 0;
    syncPackSelectionUI();
  };
  root.querySelector('#gc-pack-next').onclick = () => {
    sfx.swap?.();
    selectedPackIdx = (selectedPackIdx + 1) % CARD_PACKS.length;
    selectDragYaw = 0;
    selectDragPitch = 0;
    syncPackSelectionUI();
  };
  window.addEventListener('keydown', (e) => {
    if (drawing || !overlayOpen || stage !== 'select' || document.querySelector('.qc-backdrop.open,.mb-backdrop.open,.ob-backdrop.open,.sh-backdrop.open,#gc-pedestal-modal.open')) return;
    if (e.key === 'ArrowLeft') {
      sfx.swap?.();
      selectedPackIdx = (selectedPackIdx - 1 + CARD_PACKS.length) % CARD_PACKS.length;
      selectDragYaw = 0;
      selectDragPitch = 0;
      syncPackSelectionUI();
    } else if (e.key === 'ArrowRight') {
      sfx.swap?.();
      selectedPackIdx = (selectedPackIdx + 1) % CARD_PACKS.length;
      selectDragYaw = 0;
      selectDragPitch = 0;
      syncPackSelectionUI();
    }
  });

  // Only a completed tear spends a ticket on the first visit. Before that,
  // changing packs or going back to the map is always free.
  async function commitGuidedDraw() {
    if (drawing || stage !== 'tear') return;
    drawing = true;
    guidedError = null;
    tearMode = 'none';
    overlayEl.inert = true;
    emitGuidedState();
    try {
      const outcome = await playerStore.drawPack(currentCard, currentFinish, { guided: true });
      preview = outcome === 'preview';
      enterStage('tear_burst');
      onCollectionChanged?.();
    } catch {
      guidedError = '未能保存这张卡。请检查本机存储空间，再试一次。';
      enterStage('select');
      selectSub.textContent = guidedError;
    } finally {
      drawing = false;
      overlayEl.inert = false;
      emitGuidedState();
    }
  }

  function exitGuidedPack(advance) {
    if (!guided || drawing || !['select','tear','reveal'].includes(stage)) return;
    if (advance && stage !== 'reveal') return;
    const done = advance ? guided.received : guided.back;
    closePackOverlay();
    done();
  }

  async function startTearCurrentPack() {
    if(drawing || !overlayOpen || !['select','reveal'].includes(stage)) return;
    const pack = CARD_PACKS[selectedPackIdx];
    const card = pickCardFromPack(pack.id);
    const finishInfo = rollCardFinish();
    if (guided) {
      if (stage !== 'select') return;
      guidedError = null;
      syncCardVisuals(card, finishInfo);
      enterStage('tear');
      return;
    }
    const attempt=stage;
    drawing=true;
    overlayEl.inert=true;
    try{
      initAudio();
      syncCardVisuals(card,finishInfo);
      const outcome=await playerStore.drawPack(card,finishInfo);
      if(!overlayOpen || stage!==attempt) return;
      preview=outcome==='preview';
      revealTip.textContent=(preview?'体验卡 · 不计入收藏':outcome==='repeat'?'重复卡 · 星光 +1':'已收入展示台')+'  ·  左右拖动查看背面';
      root.querySelector('#gc-to-pedestal').textContent=preview?'去领券':'查看展示台';
      root.querySelector('#gc-draw-again').textContent=playerStore.getGachaTickets()>0?'再拆一包 · 1 券':'再试拆一次';
      enterStage('tear');
      onCollectionChanged?.();
    }catch(err){
      console.error(err);
      enterStage('select');
      selectSub.textContent='未能确认保存结果，请先刷新查看收藏';
      packConfirmBtn.disabled=true;
    }finally{
      drawing=false;
      overlayEl.inert=false;
    }
  }

  packConfirmBtn.onclick = () => startTearCurrentPack();
  backSelectBtn.onclick = () => {
    if (guided && (drawing || stage !== 'tear')) return;
    tearMode = 'none';
    sfx.pop?.(1);
    enterStage('select');
  };
  root.querySelector('#gc-switch-pack-btn').onclick = () => {
    if (guided) return;
    sfx.pop?.(1);
    enterStage('select');
  };

  root.querySelector('#gc-skip-btn').onclick = () => {
    if (guided) return;
    initAudio();
    enterStage('card_entry');
  };

  flipSideBtn.onclick = () => {
    // 丝滑翻转 180° 查看正/背面
    const snapped = Math.round(cardTargetRotY / Math.PI) * Math.PI;
    cardTargetRotY = snapped + Math.PI;
    sfx.cardFlip?.();
  };

  root.querySelector('#gc-to-pedestal').onclick = () => {
    if (guided && (stage !== 'reveal' || preview)) return;
    if(preview){enterStage('select');onOpenQuestCenter?.();return;}
    if (stage === 'reveal') {
      enterStage('collect_fly');
    } else {
      openPedestal(currentCard);
    }
  };

  root.querySelector('#gc-draw-again').onclick = () => guided ? exitGuidedPack(true) : startTearCurrentPack();

  // ============================================================================
  // 9. 主渲染循环（3D 卡包选包轮播 + 撕包震动爆金光 + 卡片斜切入境与360°旋转）
  // ============================================================================
  let prevNow = performance.now();
  let elapsed = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    if (!overlayOpen) {
      prevNow = now;
      return;
    }
    const dt = Math.max(0.001, Math.min(0.05, (now - prevNow) / 1000));
    prevNow = now;
    elapsed += dt;
    stageTime += dt;

    dustUniforms.uTime.value = elapsed;
    dustUniforms.uGoldBoost.value += ((stage === 'tear' || stage === 'tear_burst' ? goldBurstIntensity : 0.15) - dustUniforms.uGoldBoost.value) * Math.min(1, dt * 6);
    dustPoints.rotation.y = elapsed * 0.035;
    cardFrontMat.uniforms.uTime.value = elapsed;
    cardBackMat.uniforms.uTime.value = elapsed;

    // 爆金光粒子更新
    if (burstPoints.visible) {
      const arr = burstGeo.attributes.position.array;
      for (let i = 0; i < burstCount; i++) {
        arr[i * 3] += burstVel[i * 3] * dt;
        arr[i * 3 + 1] += burstVel[i * 3 + 1] * dt;
        arr[i * 3 + 2] += burstVel[i * 3 + 2] * dt;
        burstVel[i * 3 + 1] -= 2.4 * dt;
      }
      burstGeo.attributes.position.needsUpdate = true;
      burstMat.opacity = Math.max(0, burstMat.opacity - dt * 1.15);
      if (burstMat.opacity <= 0.01) burstPoints.visible = false;
    }

    if (stage === 'select') {
      // 3 类卡包 3D 对称预览：保持纯净铝箔棚拍光影（uGoldGlow = 0）+ 丝滑阻尼旋转赏析
      const swayY = selectDragging ? 0 : Math.sin(elapsed * 1.15) * 0.12;
      selectCurYaw += ((-0.18 + selectDragYaw + swayY) - selectCurYaw) * Math.min(1, dt * 8);
      selectCurPitch += ((0.04 + selectDragPitch) - selectCurPitch) * Math.min(1, dt * 8);

      const spacing = window.innerWidth < 680 ? 1.98 : 2.38;
      previewPackNodes.forEach((node) => {
        let rel = node.idx - selectedPackIdx;
        if (rel > 1) rel -= CARD_PACKS.length;
        if (rel < -1) rel += CARD_PACKS.length;
        const isCenter = rel === 0;
        const targetX = rel * spacing;
        const targetY = (isCenter ? 0.24 : 0.12) + Math.sin(elapsed * 2.0 + node.idx * 1.4) * (isCenter ? 0.05 : 0.03);
        const targetZ = isCenter ? 0.25 : -1.35;
        const targetScale = isCenter ? 0.82 : 0.60;
        const targetRotY = isCenter ? selectCurYaw : (-rel * 0.36 + Math.sin(elapsed * 0.9 + node.idx) * 0.06);
        const targetRotX = isCenter ? selectCurPitch : 0.04;

        const lerpK = Math.min(1, dt * 9);
        node.curX += (targetX - node.curX) * lerpK;
        node.curZ += (targetZ - node.curZ) * lerpK;
        node.curScale += (targetScale - node.curScale) * lerpK;
        node.curRotY += (targetRotY - node.curRotY) * lerpK;

        node.group.position.set(node.curX, targetY, node.curZ);
        node.group.scale.setScalar(node.curScale);
        node.group.rotation.x += (targetRotX - node.group.rotation.x) * lerpK;
        node.group.rotation.y = node.curRotY;
        node.group.rotation.z = 0;
        node.mat.uniforms.uOpacity.value = isCenter ? 1.0 : 0.78;
        node.mat.uniforms.uGoldGlow.value = 0.0;
      });
    } else if (stage === 'tear') {
      const fadeIn = 0.3 + 0.7 * easeOutCubic(clamp01(stageTime / 0.32));
      tearFoilMat.uniforms.uOpacity.value = fadeIn;
      tearFoilMat.uniforms.uGoldGlow.value = goldBurstIntensity * 0.92;
      updatePackStripCurl(tearVisualProg);

      // 阻尼震动衰减
      let shakeX = 0, shakeY = 0, shakeRotZ = 0;
      if (packShakeAmp > 0.001) {
        packShakeTime += dt;
        shakeX = Math.sin(packShakeTime * 68) * packShakeAmp;
        shakeY = Math.cos(packShakeTime * 54) * packShakeAmp * 0.65;
        shakeRotZ = Math.sin(packShakeTime * 62) * packShakeAmp * 0.45;
        packShakeAmp *= Math.exp(-dt * 9.5);
      }

      const swayY = tearMode !== 'none' ? 0 : Math.sin(elapsed * 1.2) * 0.07;
      packYaw += (packYawTarget + swayY - packYaw) * Math.min(1, dt * 8);
      packPitch += (packPitchTarget - packPitch) * Math.min(1, dt * 8);

      // 拉动受力时轻微右倾，增强物理拉扯感
      const pullTiltZ = tearMode === 'tear' ? -tearVisualProg * 0.055 : 0;
      tearPackGroup.scale.setScalar(0.86 + goldBurstIntensity * 0.04);
      tearPackGroup.position.set(
        shakeX,
        0.10 - 0.22 * (1 - fadeIn) + Math.sin(elapsed * 2.1) * 0.035 + shakeY,
        0.15
      );
      tearPackGroup.rotation.set(packPitch, packYaw, pullTiltZ + shakeRotZ);
      slitGlowMat.opacity = Math.pow(tearVisualProg, 0.9) * (0.65 + litStars * 0.18);
      updateTearSeamOverlay();
    } else if (stage === 'tear_burst') {
      const t = stageTime;
      updatePackStripCurl(1);
      tearFoilMat.uniforms.uGoldGlow.value = 1.2;
      if (t < 0.14) {
        const sq = Math.sin((t / 0.14) * Math.PI);
        tearPackGroup.scale.set(0.90 + sq * 0.08, 0.90 - sq * 0.06, 0.90 + sq * 0.08);
        slitGlowMat.opacity = 1.0;
      } else {
        const popP = clamp01((t - 0.14) / 0.36);
        tearStripGroup.position.y = easeOutBack(popP) * 1.45;
        tearStripGroup.position.x = easeOutCubic(popP) * 0.55;
        tearStripGroup.rotation.z = -0.34 * easeOutCubic(popP);
        slitGlowMat.opacity = (1 - popP) * 0.95;
        const fadeP = clamp01((t - 0.26) / 0.38);
        tearPackGroup.position.y = 0.10 - easeInOutQuad(fadeP) * 1.65;
        tearFoilMat.uniforms.uOpacity.value = 1 - fadeP;
      }
    } else if (stage === 'card_entry') {
      // 第一段（0 ~ 0.58s）：卡片斜切入境
      // 第二段（0.58 ~ 1.78s）：保持斜倾姿态整体转一圈 360°，随后优雅摆正
      const t = stageTime;
      if (t < 0.58) {
        const p = easeOutBack(clamp01(t / 0.58));
        revealCardGroup.position.set(
          -4.1 * (1 - p),
          -2.5 * (1 - p) + 0.16 * p,
          -1.6 * (1 - p) + 0.45 * p
        );
        revealCardGroup.scale.setScalar(0.62 + 0.38 * p);
        revealCardGroup.rotation.set(
          0.24 * (1 - p) + 0.14 * p,
          -0.55 * (1 - p),
          -0.36 * (1 - p) - 0.22 * p
        );
      } else {
        const spinP = clamp01((t - 0.58) / 1.15);
        const spinEase = easeInOutCubic(spinP);
        const levelP = clamp01((spinP - 0.78) / 0.22);
        const tiltZ = -0.22 * (1 - easeOutCubic(levelP));
        const tiltX = 0.14 * (1 - easeOutCubic(levelP));
        revealCardGroup.position.set(0, 0.16 + Math.sin(spinP * Math.PI) * 0.14, 0.45);
        revealCardGroup.scale.setScalar(1.0 + Math.sin(spinP * Math.PI) * 0.06);
        revealCardGroup.rotation.set(tiltX, spinEase * Math.PI * 2, tiltZ);
      }
      cardFrontMat.uniforms.uTilt.value.set(Math.sin(revealCardGroup.rotation.y), revealCardGroup.rotation.x);
      cardBackMat.uniforms.uTilt.value.set(-Math.sin(revealCardGroup.rotation.y), revealCardGroup.rotation.x);
    } else if (stage === 'reveal') {
      // 用户自由 360° 交互翻动 + 柔和悬浮感
      const idleY = cardDragging ? 0 : Math.sin(elapsed * 1.15) * 0.08 + cardHoverX * 0.22;
      const idleX = cardDragging ? 0 : Math.cos(elapsed * 0.9) * 0.045 - cardHoverY * 0.16;
      cardCurRotY += ((cardTargetRotY + idleY) - cardCurRotY) * Math.min(1, dt * 9);
      cardCurRotX += ((cardTargetRotX + idleX) - cardCurRotX) * Math.min(1, dt * 9);
      revealCardGroup.position.set(0, 0.16 + Math.sin(elapsed * 1.8) * 0.035, 0.45);
      revealCardGroup.rotation.set(cardCurRotX, cardCurRotY, 0);
      cardFrontMat.uniforms.uTilt.value.set(Math.sin(cardCurRotY), cardCurRotX);
      cardBackMat.uniforms.uTilt.value.set(-Math.sin(cardCurRotY), cardCurRotX);
    } else if (stage === 'collect_fly') {
      const p = easeInOutQuad(clamp01(stageTime / 0.40));
      revealCardGroup.position.set(p * 2.4, 0.16 + p * 2.2, 0.45 - p * 1.6);
      revealCardGroup.scale.setScalar(Math.max(0.15, 1 - p * 0.78));
      revealCardGroup.rotation.y += dt * 7.5;
      setRevealCardOpacity(1 - p * 0.85);
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    fitStage();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function setPlazaVisible(flag) {
    const hidden = !flag || overlayOpen || pedestalModal.classList.contains('open');
    if (plazaButton.hidden !== hidden) plazaButton.hidden = hidden;
  }

  async function openPackOverlay(tourActions = null) {
    if(overlayOpen||drawing) return;
    initAudio();
    onPackOpen?.();
    overlayOpen = true;
    syncStatsUI();
    guided = tourActions;
    setPlazaVisible(false);
    overlayEl.classList.add('visible');
    const saved = guided && playerStore.profile.firstTour?.draw;
    if (saved) {
      preview = saved.outcome === 'preview';
      syncCardVisuals(findCardByIdOrAlias(saved.cardId), FINISH_TIERS[saved.finish]);
      enterStage('reveal');
      return;
    }
    // 打开后先进入 3 类卡包 3D 预览选择舞台
    enterStage('select');
  }

  function closePackOverlay() {
    clearTimers();
    guided = null;
    guidedError = null;
    root.querySelector('#gc-to-pedestal').hidden = false;
    tearMode = 'none';
    cardDragging = selectDragging = false;
    overlayOpen = false;
    stage = 'idle';
    overlayEl.classList.remove('visible');
    pedestalModal.classList.remove('open');
  }

  syncStatsUI();
  syncPackSelectionUI();

  return {
    setPlazaVisible,
    openPackOverlay,
    closePackOverlay,
    back() {
      if(drawing)return;
      if(pedestalModal.classList.contains('open')) closePedestal();
      else if (guided && stage === 'tear') backSelectBtn.click();
      else if (guided) exitGuidedPack(false);
      else closePackOverlay();
    },
    confirmPack: () => startTearCurrentPack(),
    flipCard: () => flipSideBtn.click(),
    openCurrentPedestal: () => {
      if (guided && (stage !== 'reveal' || preview)) return;
      if (stage === 'reveal') enterStage('collect_fly');
      else openPedestal(currentCard);
    },
    nextFromPack: () => exitGuidedPack(true),
    fitStage,
    openPedestal,
    syncStatsUI,
    isOverlayOpen: () => overlayOpen || pedestalModal.classList.contains('open'),
    isPlazaVisible: () => !plazaButton.hidden,
    // 自动化 QA 与二次开发调试接口
    openSelectForQA(packIdx = 0) {
      selectedPackIdx = packIdx;
      overlayOpen = true;
      setPlazaVisible(false);
      overlayEl.classList.add('visible');
      enterStage('select');
    },
    openTearForQA(packIdx = 0, demoStars = 0) {
      selectedPackIdx = packIdx;
      overlayOpen = true;
      setPlazaVisible(false);
      overlayEl.classList.add('visible');
      const card = pickCardFromPack(CARD_PACKS[packIdx].id);
      syncCardVisuals(card, FINISH_TIERS.gold);
      enterStage('tear');
      if (demoStars > 0) {
        updateTearProgress(STAR_THRESHOLDS[Math.min(1, demoStars - 1)] + 0.04);
      }
    },
    openRevealForQA(cardId = 'ani_lyumengyang', rotYDeg = 0) {
      const card = findCardByIdOrAlias(cardId);
      overlayOpen = true;
      setPlazaVisible(false);
      overlayEl.classList.add('visible');
      syncCardVisuals(card, FINISH_TIERS.laser);
      enterStage('reveal');
      cardTargetRotY = THREE.MathUtils.degToRad(rotYDeg);
      cardCurRotY = cardTargetRotY;
    },
    playCollectForQA(cardId = 'ani_lyumengyang') {
      const card = findCardByIdOrAlias(cardId);
      overlayOpen = true;
      setPlazaVisible(false);
      overlayEl.classList.add('visible');
      syncCardVisuals(card, FINISH_TIERS.prism);
      openPedestal(card, { forceUnlockId: card.id });
    },
  };
}
