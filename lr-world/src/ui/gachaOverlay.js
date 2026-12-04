// ============================================================================
// 足球小将 3D 混池抽卡系统（gachaOverlay.js）
// 流程：盲盒360°卷边撕拉拆包 → 3D卡片翻转 → 强化版方案一伪3D视差展示 → 可爱精致展示台
// 特点：透明世界地图底衬 + 粒子特效 + 7张新卡面混池整合（后续拆3池已预留 futurePool 字段）
// ============================================================================
import * as THREE from 'three';
import { initAudio, sfx } from '../audio.js';
import { FONT } from '../textures.js';

export const MIXED_GACHA_CARDS = [
  {
    id: 'brava_champ',
    name: '西班牙Brava杯',
    en: 'BRAVA CUP',
    grade: '2026 冠军限定',
    num: '1',
    rarity: '冠军限定',
    futurePool: 'champions',
    cardImg: './assets/gacha/cards/card_brava_champ.png',
    charImg: null,
    bgMain: '#5C986E',
    rayA: '#84BE7E',
    rayB: '#F2C866',
    accent: '#E0675A',
    nameColor: '#2E5C3E',
    yearColor: '#C94D40',
  },
  {
    id: 'hanchengjun',
    name: '韩承均',
    en: 'HANCHENGJUN',
    grade: '2018级',
    num: '30',
    rarity: 'MVP',
    futurePool: 'stars_14_18',
    cardImg: './assets/gacha/cards/card_hanchengjun.png',
    charImg: null,
    bgMain: '#84B4E8',
    rayA: '#B8D8FA',
    rayB: '#F7E098',
    accent: '#3554A8',
    nameColor: '#2E5698',
    yearColor: '#5B7CB8',
  },
  {
    id: 'lyumengyang',
    name: '吕孟洋',
    en: 'LIMENGYANG',
    grade: '2009级',
    num: '7',
    rarity: '1/400',
    futurePool: 'stars_09_12',
    cardImg: './assets/gacha/cards/card_lyumengyang.png',
    charImg: './assets/gacha/characters/char_lyumengyang.png',
    bgMain: '#1E469A',
    rayA: '#FACC15',
    rayB: '#9DC3E0',
    accent: '#38BDF8',
    nameColor: '#1E469A',
    yearColor: '#3B6FD4',
  },
  {
    id: 'kuangzhaolei',
    name: '邝兆镭',
    en: 'KUANGZHAOLEI',
    grade: '2009级',
    num: '11',
    rarity: 'SSR',
    futurePool: 'stars_09_12',
    cardImg: './assets/gacha/cards/card_kuangzhaolei.png',
    charImg: './assets/gacha/characters/char_kuangzhaolei.png',
    bgMain: '#234B96',
    rayA: '#E879F9',
    rayB: '#7DD3FC',
    accent: '#E879F9',
    nameColor: '#234B96',
    yearColor: '#5B6FA8',
  },
  {
    id: 'lihaoyan',
    name: '李昊炎',
    en: 'LIHAOYAN',
    grade: '2012级',
    num: '8',
    rarity: 'SSR',
    futurePool: 'stars_09_12',
    cardImg: './assets/gacha/cards/card_lihaoyan.png',
    charImg: './assets/gacha/characters/char_lihaoyan.png',
    bgMain: '#CC8E24',
    rayA: '#FEF08A',
    rayB: '#F59E0B',
    accent: '#F59E0B',
    nameColor: '#7C5310',
    yearColor: '#A16E16',
  },
  {
    id: 'mengxinyi',
    name: '孟新艺',
    en: 'MENGXINYI',
    grade: '2014级',
    num: '26',
    rarity: 'SSR',
    futurePool: 'stars_14_18',
    cardImg: './assets/gacha/cards/card_mengxinyi.png',
    charImg: './assets/gacha/characters/char_mengxinyi.png',
    bgMain: '#782A24',
    rayA: '#A7F3D0',
    rayB: '#FCA5A5',
    accent: '#E0675A',
    nameColor: '#5C1E1A',
    yearColor: '#8B3A32',
  },
  {
    id: 'jinmingyu',
    name: '金岷宇',
    en: 'JINGMINGYU',
    grade: '2014级',
    num: '77',
    rarity: 'SSR',
    futurePool: 'stars_14_18',
    cardImg: './assets/gacha/cards/card_jinmingyu.png',
    charImg: './assets/gacha/characters/char_jinmingyu.png',
    bgMain: '#E8C548',
    rayA: '#60A5FA',
    rayB: '#FEF9C3',
    accent: '#3B82F6',
    nameColor: '#6B4E14',
    yearColor: '#8A6722',
  },
];

export const GACHA_POOLS = {
  mixed: { id: 'mixed', label: '九周年星光混池', cards: MIXED_GACHA_CARDS },
};

function clamp01(x) { return Math.max(0, Math.min(1, x)); }
function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
function easeInOutQuad(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
function easeOutBack(x) {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function makeRoundedBoxGeo(w, h, d, r) {
  const s = new THREE.Shape();
  const hw = w / 2 - r, hh = h / 2 - r;
  s.moveTo(-hw, -hh - r);
  s.lineTo(hw, -hh - r);
  s.quadraticCurveTo(hw + r, -hh - r, hw + r, -hh);
  s.lineTo(hw + r, hh);
  s.quadraticCurveTo(hw + r, hh + r, hw, hh + r);
  s.lineTo(-hw, hh + r);
  s.quadraticCurveTo(-hw - r, hh + r, -hw - r, hh);
  s.lineTo(-hw - r, -hh);
  s.quadraticCurveTo(-hw - r, -hh - r, -hw, -hh - r);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: d - r * 2,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: r,
    bevelThickness: r,
  });
  g.center();
  return g;
}

function makeBoxFaceTex(title = '足球小将', sub = 'STAR CARDS', badge = 'MIXED PACK') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#3263C4');
  g.addColorStop(0.55, '#224AA3');
  g.addColorStop(1, '#163273');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 464, 464);

  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '700 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badge, 256, 94);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 64px ${FONT}`;
  ctx.fillText(title, 256, 256);

  ctx.fillStyle = '#FCD34D';
  ctx.font = 'italic 900 30px sans-serif';
  ctx.fillText(sub, 256, 316);

  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = '600 18px sans-serif';
  ctx.fillText('1 CARD · PSEUDO-3D PARALLAX', 256, 444);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeCardBackTex() {
  const c = document.createElement('canvas');
  c.width = 480; c.height = 678;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 480, 678);
  g.addColorStop(0, '#183A7A');
  g.addColorStop(1, '#0C1F47');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 480, 678);

  ctx.strokeStyle = 'rgba(148, 197, 255, 0.55)';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 432, 630);
  ctx.strokeStyle = 'rgba(148, 197, 255, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 408, 606);

  ctx.save();
  ctx.translate(240, 339);
  ctx.strokeStyle = '#7DD3FC';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.arc(0, 0, 114, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 36px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('足球小将', 0, 4);
  ctx.fillStyle = '#FCD34D';
  ctx.font = 'italic 800 18px sans-serif';
  ctx.fillText('9TH MIXED POOL', 0, 36);
  ctx.restore();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function renderEmptyCardBackground(canvas, card) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = card.bgMain;
  ctx.fillRect(0, 0, w, h);

  // 网点渐变装饰
  ctx.save();
  ctx.fillStyle = card.rayB;
  const cx = w * 0.75, cy = h * 0.22;
  for (let y = 16; y < h * 0.58; y += 12) {
    for (let x = 16; x < w - 16; x += 12) {
      const d = Math.hypot(x - cx, y - cy);
      const r = Math.max(0, 4.2 - d / 56);
      if (r > 0.4) {
        ctx.globalAlpha = 0.34;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();

  // 斜切动感色带
  ctx.save();
  ctx.fillStyle = card.rayA;
  ctx.globalAlpha = 0.82;
  ctx.beginPath(); ctx.moveTo(0, h * 0.14); ctx.lineTo(w * 0.34, 0); ctx.lineTo(w * 0.45, 0); ctx.lineTo(0, h * 0.21); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w * 0.30, h); ctx.lineTo(w, h * 0.44); ctx.lineTo(w, h * 0.52); ctx.lineTo(w * 0.42, h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = card.rayB;
  ctx.globalAlpha = 0.62;
  ctx.beginPath(); ctx.moveTo(w * 0.48, h); ctx.lineTo(w, h * 0.72); ctx.lineTo(w, h * 0.80); ctx.lineTo(w * 0.62, h); ctx.closePath(); ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.font = 'italic 900 180px sans-serif';
  ctx.fillText(card.num, w * 0.08, h * 0.68);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'italic 900 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.20)';
  ctx.shadowBlur = 6;
  ctx.fillText(card.en, w * 0.52, 82);
  ctx.font = 'italic 800 14px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  ctx.fillText('CHINESE FOOTBALL BOY ///', w * 0.60, 106);
  ctx.restore();
}

export function createGachaSystemUI({
  gachaScene,
  playerStore,
  onExitCloseup,
  onCollectionChanged,
  onCollectCardShowcase = null,
}) {
  // 预加载全部 7 张卡面 + 5 张立绘
  MIXED_GACHA_CARDS.forEach((c) => {
    const img = new Image();
    img.src = c.cardImg;
    if (c.charImg) {
      const ch = new Image();
      ch.src = c.charImg;
    }
  });

  const style = document.createElement('style');
  style.textContent = `
    .gacha-closeup-hud {
      position: fixed; inset: 0; z-index: 34; pointer-events: none;
      opacity: 0; visibility: hidden; transition: opacity 0.28s ease, visibility 0.28s ease;
      font-family: ${FONT};
    }
    .gacha-closeup-hud.visible { opacity: 1; visibility: visible; }
    .gacha-closeup-hud:not(.visible) * { pointer-events: none !important; }
    .gacha-closeup-top {
      position: absolute; top: max(16px, env(safe-area-inset-top, 16px));
      left: max(16px, env(safe-area-inset-left, 16px)); right: 132px;
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap; pointer-events: none;
    }
    .gacha-closeup-hud.visible .gacha-closeup-top > * { pointer-events: auto; }
    .gacha-closeup-bottom {
      position: absolute; left: 50%; bottom: max(20px, env(safe-area-inset-bottom, 20px));
      transform: translateX(-50%); display: flex; flex-direction: column; align-items: center;
      gap: 8px; pointer-events: none; width: max-content; max-width: 94vw;
    }
    .gacha-closeup-hud.visible .gacha-closeup-bottom > * { pointer-events: auto; }
    .gacha-closeup-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: center; }

    .gc-pill {
      display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px;
      border-radius: 999px; border: 2.5px solid #3A332E; background: #FCFBF7; color: #3A332E;
      font-family: ${FONT}; font-size: 13.5px; cursor: pointer;
      box-shadow: 0 3px 0 #3A332E, 0 6px 14px rgba(58, 51, 46, 0.12);
      transition: transform 0.16s cubic-bezier(0.34, 1.56, 0.64, 1); white-space: nowrap;
    }
    .gc-pill:hover { transform: translateY(-2px) scale(1.04); }
    .gc-draw-cta {
      padding: 10px 22px; border-radius: 999px; border: 2.5px solid #3A332E;
      background: linear-gradient(135deg, #E0675A 0%, #D98B48 100%); color: #FFFDF8;
      font-family: ${FONT}; font-size: 15.5px; cursor: pointer;
      box-shadow: 0 3px 0 #3A332E, 0 8px 18px rgba(58, 51, 46, 0.18);
      transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1); white-space: nowrap;
    }
    .gc-draw-cta:hover { transform: translateY(-2px) scale(1.05); }

    /* ================= 抽卡全屏层（半透明保留下方绿茵世界地图背景！） ================= */
    .gacha-overlay {
      position: fixed; inset: 0; z-index: 48;
      background: radial-gradient(circle at 50% 44%, rgba(28, 42, 54, 0.42) 0%, rgba(16, 24, 34, 0.68) 100%);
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

    .gc-ov-top {
      position: absolute; top: max(14px, env(safe-area-inset-top, 14px));
      left: 16px; right: 16px; z-index: 25;
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      pointer-events: none;
    }
    .gc-ov-top > * { pointer-events: auto; }
    .gc-glass-pill {
      display: inline-flex; align-items: center; gap: 7px; padding: 7px 14px;
      border-radius: 999px; background: rgba(252, 248, 238, 0.92); color: #3A322C;
      border: 2px solid #3A322C; font-family: ${FONT}; font-size: 13px; cursor: pointer;
      box-shadow: 0 3px 0 #3A322C; white-space: nowrap;
    }
    .gc-glass-pill:hover { transform: translateY(-1px); }

    /* ================= 方案一增强版：强伪 3D 视差卡片舞台 ================= */
    #gc-parallax-stage {
      position: absolute; inset: 0; z-index: 8;
      display: flex; align-items: center; justify-content: center;
      perspective: 700px;
      pointer-events: none; opacity: 0; transform: scale(0.92);
      transition: opacity 0.5s cubic-bezier(0.22, 1, 0.36, 1), transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
    }
    #gc-parallax-stage.active { opacity: 1; transform: scale(1); pointer-events: auto; }

    .gc-card-23d {
      position: relative;
      width: min(300px, 72vw);
      aspect-ratio: 480 / 678;
      transform-style: preserve-3d;
      will-change: transform;
      cursor: grab;
    }
    .gc-card-23d:active { cursor: grabbing; }
    .gc-p-layer {
      position: absolute; inset: 0; border-radius: 18px;
      transform-style: preserve-3d; pointer-events: none;
    }
    /* 实体厚度层，侧倾时展现卡片立面厚度 */
    .gc-p-rim1 { transform: translateZ(-24px); background: #0f172a; box-shadow: 0 32px 72px rgba(0,0,0,0.58); }
    .gc-p-rim2 { transform: translateZ(-16px); background: #e2e8f0; }
    .gc-p-rim3 { transform: translateZ(-8px);  background: #cbd5e1; }
    .gc-p-bg {
      transform: translateZ(-2px); overflow: hidden;
      border: 2px solid rgba(255,255,255,0.28); background: #1e293b;
    }
    .gc-p-bg canvas { width: 100%; height: 100%; display: block; border-radius: 16px; }
    .gc-p-flat { transform: translateZ(4px); overflow: hidden; transition: opacity 0.5s ease; }
    .gc-p-flat img { width: 100%; height: 100%; object-fit: cover; border-radius: 16px; display: block; }
    .gc-p-frame {
      transform: translateZ(20px); border: 2.5px solid rgba(255,255,255,0.45);
      border-radius: 14px; inset: 10px; opacity: 0; transition: opacity 0.45s ease;
    }
    .gc-p-shadow {
      transform: translateZ(34px); display: flex; align-items: center; justify-content: center; opacity: 0;
    }
    .gc-p-shadow img {
      width: 94%; height: auto; filter: brightness(0) blur(12px); opacity: 0.44;
    }
    .gc-p-char {
      transform: translateZ(0px) scale(0.96);
      display: flex; align-items: center; justify-content: center;
      opacity: 0; will-change: transform, opacity, clip-path;
    }
    .gc-p-char-inner {
      position: relative; width: 112%; display: flex; align-items: center; justify-content: center;
    }
    .gc-p-char img {
      width: 100%; height: auto; display: block;
      filter: drop-shadow(0 18px 22px rgba(0,0,0,0.38));
    }
    .gc-p-char.full-card-pop .gc-p-char-inner {
      width: 96%; height: 92%;
    }
    .gc-p-char.full-card-pop img {
      border-radius: 16px;
      box-shadow: 0 22px 36px rgba(0,0,0,0.34);
    }
    .gc-scan-beam {
      position: absolute; left: -10%; right: -10%; height: 6px; border-radius: 999px;
      background: linear-gradient(90deg, transparent, #FDE047, #FFFFFF, #38BDF8, transparent);
      box-shadow: 0 0 18px 6px rgba(56, 189, 248, 0.85); opacity: 0; bottom: 0%;
    }
    .gc-p-badge {
      transform: translateZ(148px); opacity: 0; transition: opacity 0.45s ease;
    }
    .gc-nameplate {
      position: absolute; left: -8px; bottom: 9%;
      background: rgba(255, 253, 248, 0.97); color: #1E293B;
      padding: 8px 24px 7px 16px; clip-path: polygon(0 0, 88% 0, 100% 100%, 0 100%);
      box-shadow: 0 12px 28px rgba(0,0,0,0.32); min-width: 58%;
    }
    .gc-nameplate-name { font-size: 22px; font-weight: 900; line-height: 1.1; }
    .gc-nameplate-sub { font-size: 12.5px; font-weight: 800; margin-top: 2px; opacity: 0.86; }
    .gc-rarity-chip {
      position: absolute; right: -8px; bottom: 9.5%;
      background: linear-gradient(135deg, #F59E0B, #E0675A); color: #FFFDF8;
      padding: 5px 14px; border-radius: 999px; border: 2px solid #FFFDF8;
      font-size: 12.5px; font-weight: 900; box-shadow: 0 8px 20px rgba(0,0,0,0.3);
    }
    .gc-p-foil {
      transform: translateZ(168px); border-radius: 16px;
      background: linear-gradient(125deg, rgba(255,255,255,0) 20%, rgba(255,255,255,0.28) 44%, rgba(125,211,252,0.30) 52%, rgba(255,255,255,0) 74%);
      mix-blend-mode: screen; opacity: 0; transition: opacity 0.35s ease;
    }

    /* ================= 底部滑块与按钮栏 ================= */
    .gc-bottom-dock {
      position: absolute; bottom: max(18px, env(safe-area-inset-bottom, 18px));
      left: 50%; transform: translateX(-50%); z-index: 26;
      display: flex; flex-direction: column; align-items: center; gap: 10px;
      width: min(560px, 94vw); pointer-events: none;
    }
    .gc-bottom-dock > * { pointer-events: auto; }
    .gc-slider-shell {
      width: min(320px, 84vw); display: flex; flex-direction: column; align-items: center; gap: 7px;
      transition: opacity 0.35s ease, transform 0.35s ease;
    }
    .gc-slider-shell.hidden { display: none; }
    .gc-slider-shell.fading { opacity: 0; transform: translateY(10px); pointer-events: none; }
    .gc-slider-label {
      font-size: 14px; color: #FFFDF8; text-shadow: 0 2px 8px rgba(0,0,0,0.6);
    }
    .gc-slider-track {
      position: relative; width: 100%; height: 46px; border-radius: 15px;
      background: rgba(252, 248, 238, 0.94); border: 2.5px solid #3A322C;
      box-shadow: 0 4px 0 #3A322C, 0 10px 24px rgba(0,0,0,0.3);
      overflow: hidden; cursor: pointer; touch-action: none;
    }
    .gc-slider-fill {
      position: absolute; left: 0; top: 0; bottom: 0; width: 0%;
      background: linear-gradient(90deg, rgba(242,200,102,0.45), rgba(224,103,90,0.65)); pointer-events: none;
    }
    .gc-slider-thumb {
      position: absolute; left: 4px; top: 4px; width: 52px; height: 34px; border-radius: 10px;
      background: #E0675A; color: #FFFDF8; display: flex; align-items: center; justify-content: center;
      font-size: 16px; font-weight: 900; pointer-events: none;
    }
    .gc-slider-hint {
      position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
      padding-left: 34px; font-size: 12px; color: #6B5D52; pointer-events: none; letter-spacing: 2px;
    }
    .gc-skip-btn {
      border: none; background: rgba(255,255,255,0.16); color: #FFFDF8; padding: 4px 12px;
      border-radius: 999px; font-family: ${FONT}; font-size: 12px; cursor: pointer;
    }
    .gc-action-bar {
      display: none; align-items: center; gap: 7px; flex-wrap: wrap; justify-content: center;
      background: rgba(252, 248, 238, 0.94); border: 2.5px solid #3A322C;
      padding: 6px 10px; border-radius: 999px; box-shadow: 0 4px 0 #3A322C, 0 12px 28px rgba(0,0,0,0.28);
    }
    .gc-action-bar.show { display: flex; }
    .gc-act-btn {
      border: 1.5px solid transparent; background: transparent; color: #3A322C;
      font-family: ${FONT}; font-size: 13px; padding: 7px 12px; border-radius: 999px;
      cursor: pointer; white-space: nowrap; transition: background 0.16s ease;
    }
    .gc-act-btn:hover { background: rgba(58, 50, 44, 0.08); }
    .gc-act-btn.primary { background: #E0675A; color: #FFFDF8; border-color: #3A322C; }

    /* ================= 可爱精致展示台模态框（Showcase Pedestal） ================= */
    #gc-pedestal-modal {
      position: fixed; inset: 0; z-index: 54;
      background: rgba(22, 34, 44, 0.48); backdrop-filter: blur(6px);
      display: none; align-items: center; justify-content: center; padding: 16px;
      font-family: ${FONT};
    }
    #gc-pedestal-modal.open { display: flex; }
    .pedestal-sheet {
      position: relative; width: min(680px, 95vw); max-height: 90vh; overflow-y: auto;
      background: #FCF8EE;
      background-image:
        linear-gradient(to right, rgba(212, 202, 186, 0.34) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(212, 202, 186, 0.34) 1px, transparent 1px);
      background-size: 20px 20px;
      border: 3px solid #3A322C; border-radius: 26px; padding: 18px 20px 20px;
      box-shadow: 0 7px 0 #3A322C, 0 22px 48px rgba(24, 20, 16, 0.35);
      color: #3A322C; display: flex; flex-direction: column; align-items: center;
    }
    .ped-head {
      width: 100%; display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;
    }
    .ped-title { font-size: 19px; display: flex; align-items: center; gap: 8px; }
    .ped-meta { font-size: 12.5px; color: #746658; background: #F5EBD6; padding: 3px 10px; border-radius: 999px; border: 1.5px solid #DFD2B8; }
    .ped-close {
      width: 34px; height: 34px; border-radius: 50%; border: 2px solid #3A322C;
      background: #FFFDF8; color: #3A322C; font-size: 18px; cursor: pointer;
    }

    .ped-stage-box {
      position: relative; width: 100%; max-width: 440px; min-height: 310px;
      display: flex; flex-direction: column; align-items: center; justify-content: flex-end;
      padding-top: 16px; margin-bottom: 14px; perspective: 650px;
    }
    .ped-spotlight {
      position: absolute; top: 0; left: 50%; transform: translateX(-50%);
      width: 240px; height: 270px; pointer-events: none;
      background: radial-gradient(ellipse at 50% 0%, rgba(254, 240, 138, 0.45) 0%, rgba(254, 240, 138, 0.14) 52%, transparent 78%);
    }
    .ped-card-hero {
      position: relative; width: 168px; aspect-ratio: 480 / 678; border-radius: 14px;
      transform-style: preserve-3d; z-index: 3; margin-bottom: -10px;
      box-shadow: 0 14px 28px rgba(45, 36, 24, 0.25), 0 0 0 3px #FFFDF8;
      animation: pedFloat 3.4s ease-in-out infinite;
      cursor: grab;
    }
    @keyframes pedFloat {
      0%, 100% { transform: translateY(0px) rotateY(-6deg); }
      50% { transform: translateY(-7px) rotateY(6deg); }
    }
    .ped-card-hero img { width: 100%; height: 100%; object-fit: cover; border-radius: 13px; display: block; }
    .ped-plinth-wrap {
      position: relative; width: 256px; display: flex; flex-direction: column; align-items: center; z-index: 2;
    }
    .ped-plinth-top {
      width: 196px; height: 22px; border-radius: 999px;
      background: linear-gradient(180deg, #FFF7DF 0%, #F2C866 100%);
      border: 2.5px solid #3A322C; box-shadow: inset 0 -3px 0 rgba(168, 118, 32, 0.24);
    }
    .ped-plinth-body {
      width: 228px; height: 34px; margin-top: -8px; border-radius: 12px 12px 18px 18px;
      background: linear-gradient(180deg, #FAF3E6 0%, #E8D9C0 100%);
      border: 2.5px solid #3A322C; box-shadow: 0 5px 0 #3A322C;
      display: flex; align-items: center; justify-content: center; font-size: 13px; color: #5C4E42;
    }
    .ped-prop-left { position: absolute; left: 8px; bottom: 10px; font-size: 24px; filter: drop-shadow(0 3px 2px rgba(0,0,0,0.18)); }
    .ped-prop-right { position: absolute; right: 8px; bottom: 12px; font-size: 22px; filter: drop-shadow(0 3px 2px rgba(0,0,0,0.18)); }

    .ped-shelf {
      width: 100%; display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px;
      background: #F4EAD6; padding: 10px; border-radius: 18px; border: 2px solid #DFD2B8;
    }
    .ped-slot {
      position: relative; aspect-ratio: 480 / 678; border-radius: 10px; overflow: hidden;
      border: 2px solid #C8BBA4; background: #EAE0CE; cursor: pointer;
      transition: transform 0.16s ease, border-color 0.16s ease;
    }
    .ped-slot:hover { transform: translateY(-2px); }
    .ped-slot.active { border-color: #E0675A; box-shadow: 0 0 0 2px #E0675A; }
    .ped-slot.locked { opacity: 0.45; filter: grayscale(0.85); cursor: default; }
    .ped-slot img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .ped-slot-tag {
      position: absolute; bottom: 0; left: 0; right: 0; background: rgba(45, 38, 32, 0.78);
      color: #FFFDF8; font-size: 10px; text-align: center; padding: 2px 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }

    @media (max-width: 640px) {
      .ped-shelf { grid-template-columns: repeat(4, 1fr); }
      .gc-card-23d { width: min(250px, 72vw); }
    }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'gacha-root';
  root.innerHTML = `
    <div class="gacha-closeup-hud" id="gacha-closeup-hud">
      <div class="gacha-closeup-top">
        <button class="gc-pill" id="gc-btn-back-roam" type="button">← 返回绿茵展馆</button>
        <span class="gc-pill" style="cursor:default">🎟 抽卡券 <b id="gc-tickets-num">2</b> · ✨星尘 <b id="gc-stardust-num">0</b>/2</span>
      </div>
      <div class="gacha-closeup-bottom">
        <div class="gacha-closeup-row">
          <button class="gc-draw-cta" id="gc-open-packs" type="button">🎁 拆开九周年星光盲盒</button>
          <button class="gc-pill" id="gc-btn-pedestal" type="button">🏛 卡面展示台 (<b id="gc-col-count">0</b>/7)</button>
        </div>
      </div>
    </div>

    <div class="gacha-overlay" id="gacha-overlay">
      <div id="gc-three-canvas"></div>
      <div class="gc-ov-top">
        <span class="gc-glass-pill" style="cursor:default">🎟 抽卡券 <b id="gc-ov-tickets">2</b> · 已集 <b id="gc-ov-col">0</b>/7</span>
        <div style="display:flex;gap:8px;">
          <button class="gc-glass-pill" id="gc-ov-pedestal" type="button">🏛 展示台</button>
          <button class="gc-glass-pill" id="gc-close-ov" type="button">✕ 收起</button>
        </div>
      </div>

      <div id="gc-parallax-stage">
        <div class="gc-card-23d" id="gc-card-23d">
          <div class="gc-p-layer gc-p-rim1"></div>
          <div class="gc-p-layer gc-p-rim2"></div>
          <div class="gc-p-layer gc-p-rim3"></div>
          <div class="gc-p-layer gc-p-bg"><canvas id="gc-empty-bg" width="480" height="678"></canvas></div>
          <div class="gc-p-layer gc-p-flat" id="gc-p-flat"><img id="gc-p-flat-img" alt="卡面" /></div>
          <div class="gc-p-layer gc-p-frame" id="gc-p-frame"></div>
          <div class="gc-p-layer gc-p-shadow" id="gc-p-shadow"><img id="gc-p-shadow-img" alt="" /></div>
          <div class="gc-p-layer gc-p-char" id="gc-p-char">
            <div class="gc-p-char-inner">
              <img id="gc-p-char-img" alt="球员立绘" />
              <div class="gc-scan-beam" id="gc-scan-beam"></div>
            </div>
          </div>
          <div class="gc-p-layer gc-p-badge" id="gc-p-badge">
            <div class="gc-nameplate">
              <div class="gc-nameplate-name" id="gc-badge-name">吕孟洋</div>
              <div class="gc-nameplate-sub" id="gc-badge-sub">2009级 · #7</div>
            </div>
            <div class="gc-rarity-chip" id="gc-badge-rarity">1/400</div>
          </div>
          <div class="gc-p-layer gc-p-foil" id="gc-p-foil"></div>
        </div>
      </div>

      <div class="gc-bottom-dock">
        <div class="gc-slider-shell" id="gc-slider-shell">
          <div class="gc-slider-label" id="gc-slider-label">向右拖动或点击，撕开塑封 →</div>
          <div class="gc-slider-track" id="gc-slider-track">
            <div class="gc-slider-fill" id="gc-slider-fill"></div>
            <div class="gc-slider-hint">› › ›</div>
            <div class="gc-slider-thumb" id="gc-slider-thumb">➜</div>
          </div>
          <button class="gc-skip-btn" id="gc-skip-btn" type="button">直接看卡面 ⏭</button>
        </div>

        <div class="gc-action-bar" id="gc-action-bar">
          <button class="gc-act-btn" id="gc-toggle-flat" type="button">🃏 平面/立体</button>
          <button class="gc-act-btn" id="gc-to-pedestal" type="button">🏛 放入展示台</button>
          <button class="gc-act-btn primary" id="gc-draw-again" type="button">🎁 再拆一盒</button>
          <button class="gc-act-btn" id="gc-collect-bag" type="button">✨ 收入背包</button>
        </div>
      </div>
    </div>

    <div id="gc-pedestal-modal">
      <div class="pedestal-sheet">
        <div class="ped-head">
          <div class="ped-title">🏛 小将球星卡展示台 <span class="ped-meta" id="ped-progress">已收集 0/7</span></div>
          <button class="ped-close" id="ped-close-btn" type="button">✕</button>
        </div>
        <div class="ped-stage-box">
          <div class="ped-spotlight"></div>
          <div class="ped-card-hero" id="ped-card-hero">
            <img id="ped-hero-img" src="./assets/gacha/cards/card_lyumengyang.png" alt="展示卡面" />
          </div>
          <div class="ped-plinth-wrap">
            <span class="ped-prop-left">⚽</span>
            <span class="ped-prop-right">⭐</span>
            <div class="ped-plinth-top"></div>
            <div class="ped-plinth-body" id="ped-plinth-label">吕孟洋 · 2009级</div>
          </div>
        </div>
        <div class="ped-shelf" id="ped-shelf"></div>
        <div style="margin-top:10px; font-size:12px; color:#7A6B5D; text-align:center;">
          探索远征站台收集星章、解锁彩蛋或领取票根，均可获得抽卡券；重复卡面自动转化为 ✨星尘（2 星尘 = 1 抽卡券）
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(root);

  const closeupHud = root.querySelector('#gacha-closeup-hud');
  const overlayEl = root.querySelector('#gacha-overlay');
  const threeHost = root.querySelector('#gc-three-canvas');
  const parallaxStage = root.querySelector('#gc-parallax-stage');
  const card23d = root.querySelector('#gc-card-23d');
  const emptyBgCanvas = root.querySelector('#gc-empty-bg');
  const pFlatLayer = root.querySelector('#gc-p-flat');
  const pFlatImg = root.querySelector('#gc-p-flat-img');
  const pFrameLayer = root.querySelector('#gc-p-frame');
  const pShadowLayer = root.querySelector('#gc-p-shadow');
  const pShadowImg = root.querySelector('#gc-p-shadow-img');
  const pCharLayer = root.querySelector('#gc-p-char');
  const pCharImg = root.querySelector('#gc-p-char-img');
  const pScanBeam = root.querySelector('#gc-scan-beam');
  const pBadgeLayer = root.querySelector('#gc-p-badge');
  const pBadgeName = root.querySelector('#gc-badge-name');
  const pBadgeSub = root.querySelector('#gc-badge-sub');
  const pBadgeRarity = root.querySelector('#gc-badge-rarity');
  const pFoilLayer = root.querySelector('#gc-p-foil');

  const sliderShell = root.querySelector('#gc-slider-shell');
  const sliderLabel = root.querySelector('#gc-slider-label');
  const sliderTrack = root.querySelector('#gc-slider-track');
  const sliderFill = root.querySelector('#gc-slider-fill');
  const sliderThumb = root.querySelector('#gc-slider-thumb');
  const actionBar = root.querySelector('#gc-action-bar');
  const pedestalModal = root.querySelector('#gc-pedestal-modal');

  let closeupVisible = false;
  let overlayOpen = false;
  let currentCard = MIXED_GACHA_CARDS[2];
  let stage = 'idle'; // 'box' | 'box_opening' | 'flip' | 'flip_hold' | 'reveal'
  let stageTime = 0;
  let revealTime = 0;
  let showingFlatOnly = false;
  let toggleMorph = 0;
  let cardFlownToBag = false;
  let stageTimers = [];
  let sliderVal = 0;
  let sliderDragging = false;
  let autoSliding = false;
  let lastZipStep = -1;

  // ============================================================================
  // 1. 轻量级透明 Three.js 拆包舞台（盲盒360°卷边撕拉 + 漂浮星光粒子 + 3D翻卡）
  // ============================================================================
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  threeHost.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 100);
  camera.position.set(0, 0.35, 7.2);

  scene.add(new THREE.HemisphereLight(0xFFFDF8, 0x7A8EA8, 1.45));
  const key = new THREE.DirectionalLight(0xFFF6DF, 1.55);
  key.position.set(3.5, 5.5, 4.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7DD3FC, 0.72);
  rim.position.set(-4, 2, -3);
  scene.add(rim);

  // 背景星光粒子（配合半透明世界地图底衬）
  const dustCount = 150;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeed = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 12;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 8;
    dustPos[i * 3 + 2] = -3.5 + Math.random() * 5;
    dustSeed[i] = Math.random() * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(dustSeed, 1));
  const dustUniforms = { uTime: { value: 0 }, uOpacity: { value: 0.9 } };
  const dustMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: dustUniforms,
    vertexShader: `
      attribute float aSeed; uniform float uTime; varying float vTw;
      void main() {
        vec3 p = position;
        p.y += sin(uTime * 0.6 + aSeed) * 0.25;
        p.x += cos(uTime * 0.4 + aSeed * 1.3) * 0.2;
        vTw = 0.4 + 0.6 * sin(uTime * 2.6 + aSeed * 4.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (24.0 + 18.0 * vTw) / max(1.4, -mv.z);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity; varying float vTw;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        if (r > 0.5) discard;
        float core = smoothstep(0.5, 0.05, r);
        gl_FragColor = vec4(1.0, 0.92, 0.68, core * vTw * uOpacity * 0.85);
      }
    `,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  // 盲盒模型与 360° 卷边撕拉条
  const boxGroup = new THREE.Group();
  scene.add(boxGroup);
  const boxMats = [];
  const mkBoxMat = (opts) => {
    const m = new THREE.MeshStandardMaterial({ transparent: true, opacity: 1, ...opts });
    boxMats.push(m);
    return m;
  };
  const boxFrontTex = makeBoxFaceTex('足球小将', 'STAR CARDS', '九周年混池 · 1/7');
  const boxSideTex = makeBoxFaceTex('小星球', 'COLLECTOR', '3D PARALLAX');

  const boxBody = new THREE.Mesh(makeRoundedBoxGeo(2.08, 1.92, 1.52, 0.07), mkBoxMat({ color: 0x214A9E, roughness: 0.52, metalness: 0.06 }));
  boxBody.position.y = -0.22;
  boxGroup.add(boxBody);

  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.90, 1.74), mkBoxMat({ map: boxFrontTex, roughness: 0.48 }));
  frontPlate.position.set(0, -0.22, 0.775);
  const backPlate = frontPlate.clone();
  backPlate.position.z = -0.775;
  backPlate.rotation.y = Math.PI;
  const rightPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.74), mkBoxMat({ map: boxSideTex, roughness: 0.48 }));
  rightPlate.position.set(1.055, -0.22, 0);
  rightPlate.rotation.y = Math.PI / 2;
  const leftPlate = rightPlate.clone();
  leftPlate.position.x = -1.055;
  leftPlate.rotation.y = -Math.PI / 2;
  boxGroup.add(frontPlate, backPlate, rightPlate, leftPlate);

  const boxCollar = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.16, 1.44), mkBoxMat({ color: 0x0B1730, roughness: 0.7 }));
  boxCollar.position.y = 0.76;
  const seamGlowMat = new THREE.MeshBasicMaterial({ color: 0xFDE047, transparent: true, opacity: 0 });
  const seamGlow = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.22, 1.48), seamGlowMat);
  seamGlow.position.y = 0.77;
  const boxLid = new THREE.Mesh(makeRoundedBoxGeo(2.14, 0.54, 1.58, 0.07), mkBoxMat({ color: 0x2D5EC2, roughness: 0.48, metalness: 0.06 }));
  boxLid.position.y = 1.05;
  boxGroup.add(boxCollar, seamGlow, boxLid);

  const TEAR_SEGS = 112;
  const TEAR_Y = 0.765;
  const TEAR_HALF_H = 0.068;
  const TEAR_HX = 1.15;
  const TEAR_HZ = 0.81;
  const TEAR_R = 0.13;
  const tearMat = mkBoxMat({
    color: 0xFFF7E6, roughness: 0.20, metalness: 0.60,
    emissive: 0xF59E0B, emissiveIntensity: 0.18, side: THREE.DoubleSide,
  });

  const tearPerimeterPts = (() => {
    const pts = [];
    const wS = (TEAR_HX - TEAR_R) * 2;
    const dS = (TEAR_HZ - TEAR_R) * 2;
    const arcL = Math.PI * 0.5 * TEAR_R;
    const totalL = 2 * wS + 2 * dS + 4 * arcL;
    const sample = (dist) => {
      let d = ((dist % totalL) + totalL) % totalL;
      if (d < wS) return { x: -(TEAR_HX - TEAR_R) + d, z: TEAR_HZ, nx: 0, nz: 1 };
      d -= wS;
      if (d < arcL) {
        const a = Math.PI * 0.5 - (d / arcL) * (Math.PI * 0.5);
        return { x: (TEAR_HX - TEAR_R) + Math.cos(a) * TEAR_R, z: (TEAR_HZ - TEAR_R) + Math.sin(a) * TEAR_R, nx: Math.cos(a), nz: Math.sin(a) };
      }
      d -= arcL;
      if (d < dS) return { x: TEAR_HX, z: (TEAR_HZ - TEAR_R) - d, nx: 1, nz: 0 };
      d -= dS;
      if (d < arcL) {
        const a = -(d / arcL) * (Math.PI * 0.5);
        return { x: (TEAR_HX - TEAR_R) + Math.cos(a) * TEAR_R, z: -(TEAR_HZ - TEAR_R) + Math.sin(a) * TEAR_R, nx: Math.cos(a), nz: Math.sin(a) };
      }
      d -= arcL;
      if (d < wS) return { x: (TEAR_HX - TEAR_R) - d, z: -TEAR_HZ, nx: 0, nz: -1 };
      d -= wS;
      if (d < arcL) {
        const a = -Math.PI * 0.5 - (d / arcL) * (Math.PI * 0.5);
        return { x: -(TEAR_HX - TEAR_R) + Math.cos(a) * TEAR_R, z: -(TEAR_HZ - TEAR_R) + Math.sin(a) * TEAR_R, nx: Math.cos(a), nz: Math.sin(a) };
      }
      d -= arcL;
      if (d < dS) return { x: -TEAR_HX, z: -(TEAR_HZ - TEAR_R) + d, nx: -1, nz: 0 };
      d -= dS;
      const a = Math.PI - (d / arcL) * (Math.PI * 0.5);
      return { x: -(TEAR_HX - TEAR_R) + Math.cos(a) * TEAR_R, z: (TEAR_HZ - TEAR_R) + Math.sin(a) * TEAR_R, nx: Math.cos(a), nz: Math.sin(a) };
    };
    for (let i = 0; i <= TEAR_SEGS; i++) {
      const u = i / TEAR_SEGS;
      pts.push({ u, s: u * totalL, ...sample(u * totalL) });
    }
    return { pts, totalL };
  })();

  const tearPos = new Float32Array((TEAR_SEGS + 1) * 2 * 3);
  const tearIdx = [];
  for (let i = 0; i < TEAR_SEGS; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    tearIdx.push(a, b, c, b, d, c);
  }
  const tearGeo = new THREE.BufferGeometry();
  tearGeo.setAttribute('position', new THREE.BufferAttribute(tearPos, 3));
  tearGeo.setIndex(tearIdx);
  const tearMesh = new THREE.Mesh(tearGeo, tearMat);
  const tearTab = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.21, 0.05), tearMat);
  boxGroup.add(tearMesh, tearTab);

  function updateCurlingTearStrip(progress) {
    const p = clamp01(progress);
    const { pts, totalL } = tearPerimeterPts;
    const peelS = p * totalL;
    const pos = tearGeo.attributes.position.array;
    const hinge = pts[Math.min(TEAR_SEGS, Math.floor(p * TEAR_SEGS))];
    const tx = hinge.nz, tz = -hinge.nx;
    const curlR = 0.17;
    let tipX = pts[0].x, tipY = TEAR_Y, tipZ = pts[0].z, tipAng = 0;

    for (let i = 0; i <= TEAR_SEGS; i++) {
      const pt = pts[i];
      let x = pt.x, y = TEAR_Y, z = pt.z;
      if (pt.s < peelS) {
        const s = Math.min(1.6, peelS - pt.s);
        const theta = Math.min(s / curlR, Math.PI * 2.1);
        const r = curlR * (1 - theta * 0.04);
        const backAlong = -Math.sin(theta) * r;
        const outNormal = (r - Math.cos(theta) * r) + s * 0.075;
        x = hinge.x + tx * backAlong + hinge.nx * outNormal;
        z = hinge.z + tz * backAlong + hinge.nz * outNormal;
        y = TEAR_Y - s * 0.05;
        if (i === 0) {
          tipX = x; tipY = y; tipZ = z;
          tipAng = Math.atan2(hinge.nx, hinge.nz) + theta * 0.75;
        }
      } else if (i === 0) {
        tipX = pt.x - 0.04; tipY = TEAR_Y; tipZ = pt.z + 0.02; tipAng = 0;
      }
      const vi = i * 6;
      pos[vi] = x; pos[vi + 1] = y + TEAR_HALF_H; pos[vi + 2] = z;
      pos[vi + 3] = x; pos[vi + 4] = y - TEAR_HALF_H; pos[vi + 5] = z;
    }
    tearGeo.attributes.position.needsUpdate = true;
    tearGeo.computeVertexNormals();
    tearMesh.visible = p < 0.995;
    tearTab.visible = p < 0.985;
    tearTab.position.set(tipX, tipY, tipZ);
    tearTab.rotation.y = tipAng;
  }

  // Stage 2: 3D 翻卡模型
  const flipGroup = new THREE.Group();
  flipGroup.visible = false;
  scene.add(flipGroup);
  const texLoader = new THREE.TextureLoader();
  const cardTexCache = new Map();
  const getCardTex = (url) => {
    if (!cardTexCache.has(url)) {
      const t = texLoader.load(url);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      cardTexCache.set(url, t);
    }
    return cardTexCache.get(url);
  };
  const cardEdgeMat = new THREE.MeshStandardMaterial({ color: 0xE2E8F0, roughness: 0.3, metalness: 0.3, transparent: true, opacity: 1 });
  const cardBackMat = new THREE.MeshStandardMaterial({ map: makeCardBackTex(), roughness: 0.4, transparent: true, opacity: 1 });
  const cardFrontMat = new THREE.MeshStandardMaterial({ map: getCardTex(currentCard.cardImg), roughness: 0.35, transparent: true, opacity: 1 });
  const flipCardMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 3.25, 0.05),
    [cardEdgeMat, cardEdgeMat, cardEdgeMat, cardEdgeMat, cardBackMat, cardFrontMat]
  );
  flipGroup.add(flipCardMesh);

  function setBoxOpacity(a) {
    boxMats.forEach((m) => { m.opacity = a; });
  }
  function setFlipOpacity(a) {
    cardEdgeMat.opacity = a;
    cardBackMat.opacity = a;
    cardFrontMat.opacity = a;
  }

  // ============================================================================
  // 2. 抽卡数据逻辑（7 张新卡混池 + 智能去重与星尘保底）
  // ============================================================================
  function pickMixedCard() {
    const owned = playerStore.getCollectedCardIds();
    const unowned = MIXED_GACHA_CARDS.filter((c) => !owned.has(c.id));
    const draws = playerStore.profile?.stats?.gachaDraws || 0;
    if (unowned.length > 0 && draws % 3 === 2) {
      return unowned[Math.floor(Math.random() * unowned.length)];
    }
    const pool = [];
    MIXED_GACHA_CARDS.forEach((c) => {
      const w = owned.has(c.id) ? 1 : 3;
      for (let i = 0; i < w; i++) pool.push(c);
    });
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function syncCardVisuals(card) {
    currentCard = card;
    renderEmptyCardBackground(emptyBgCanvas, card);
    pFlatImg.src = card.cardImg;
    if (card.charImg) {
      pCharLayer.classList.remove('full-card-pop');
      pCharImg.src = card.charImg;
      pShadowImg.src = card.charImg;
    } else {
      // 对冠军卡/MVP卡使用整卡前景浮雕弹出层 + 视差位移，确保同样具备强烈伪3D层次
      pCharLayer.classList.add('full-card-pop');
      pCharImg.src = card.cardImg;
      pShadowImg.src = card.cardImg;
    }
    pBadgeName.textContent = card.name;
    pBadgeName.style.color = card.nameColor;
    pBadgeSub.textContent = `${card.grade} · #${card.num}`;
    pBadgeSub.style.color = card.yearColor;
    pBadgeRarity.textContent = card.rarity;

    cardFrontMat.map = getCardTex(card.cardImg);
    cardFrontMat.needsUpdate = true;
  }

  function syncStatsUI() {
    const tickets = playerStore.getGachaTickets?.() ?? 2;
    const dust = playerStore.getStardust?.() ?? 0;
    const ownedCount = playerStore.getCollectedCardIds().size;
    root.querySelector('#gc-tickets-num').textContent = tickets;
    root.querySelector('#gc-stardust-num').textContent = dust;
    root.querySelector('#gc-col-count').textContent = ownedCount;
    root.querySelector('#gc-ov-tickets').textContent = tickets;
    root.querySelector('#gc-ov-col').textContent = ownedCount;
  }

  async function recordCardObtained(card) {
    await playerStore.consumeGachaTicket();
    const added = await playerStore.collectItem({
      id: `card_${card.id}`,
      name: `${card.rarity} · ${card.name}`,
      category: 'gacha_card',
      meta: { cardId: card.id, image: card.cardImg, grade: card.grade, pool: 'mixed', futurePool: card.futurePool },
    });
    if (!added) {
      await playerStore.addStardust(1);
    }
    syncStatsUI();
    onCollectionChanged?.();
  }

  // ============================================================================
  // 3. 阶段状态机 + 强化伪 3D 视差控制
  // ============================================================================
  function clearTimers() {
    stageTimers.forEach((t) => clearTimeout(t));
    stageTimers = [];
  }
  function setSliderVisual(v) {
    sliderVal = clamp01(v);
    const maxPx = Math.max(10, sliderTrack.clientWidth - 60);
    sliderThumb.style.left = `${4 + sliderVal * maxPx}px`;
    sliderFill.style.width = `${sliderVal * 100}%`;
  }

  let pRotX = 0, pRotY = 0, pTargetX = 0, pTargetY = 0, pDragging = false, pLastX = 0, pLastY = 0;

  function enterStage(next) {
    clearTimers();
    stage = next;
    stageTime = 0;
    autoSliding = false;
    lastZipStep = -1;
    showingFlatOnly = false;

    const isBox = next === 'box' || next === 'box_opening';
    const isFlip = next === 'flip' || next === 'flip_hold';
    const isReveal = next === 'reveal';

    boxGroup.visible = isBox;
    flipGroup.visible = isFlip;
    parallaxStage.classList.toggle('active', isReveal);

    if (next === 'box') {
      setSliderVisual(0);
      setBoxOpacity(1);
      boxGroup.position.set(0, 0, 0);
      boxGroup.scale.setScalar(1);
      boxLid.position.set(0, 1.05, 0);
      boxLid.rotation.set(0, 0, 0);
      seamGlowMat.opacity = 0;
      updateCurlingTearStrip(0);
      actionBar.classList.remove('show');
      sliderShell.classList.remove('hidden', 'fading');
      sliderLabel.textContent = '向右拖动或点击，撕开盲盒塑封 →';
    } else if (next === 'box_opening') {
      sliderShell.classList.add('fading');
      sfx.boxPop?.();
      stageTimers.push(setTimeout(() => {
        if (stage === 'box_opening') enterStage('flip');
      }, 900));
    } else if (next === 'flip') {
      setSliderVisual(0);
      setFlipOpacity(0);
      flipGroup.position.set(0, -0.5, 0);
      flipCardMesh.rotation.set(0, 0, 0);
      actionBar.classList.remove('show');
      sliderShell.classList.remove('hidden');
      sliderShell.classList.add('fading');
      sliderLabel.textContent = '向右拖动或点击，翻开球星卡 →';
      stageTimers.push(setTimeout(() => {
        if (stage === 'flip') sliderShell.classList.remove('fading');
      }, 240));
    } else if (next === 'flip_hold') {
      sliderShell.classList.add('fading');
      sfx.cardFlip?.();
      stageTimers.push(setTimeout(() => {
        if (stage === 'flip_hold') enterStage('reveal');
      }, 640));
    } else if (next === 'reveal') {
      revealTime = 0;
      pTargetX = 0; pTargetY = 0;
      sliderShell.classList.add('hidden');
      stageTimers.push(setTimeout(() => {
        if (stage === 'reveal') {
          actionBar.classList.add('show');
          sfx.scanSweep?.();
        }
      }, 540));
    }
  }

  function completeSlider() {
    setSliderVisual(1);
    autoSliding = true;
    if (stage === 'box') enterStage('box_opening');
    else if (stage === 'flip') enterStage('flip_hold');
  }

  function updateSlider(e) {
    const rect = sliderTrack.getBoundingClientRect();
    const x = (e.clientX - rect.left - 28) / Math.max(10, rect.width - 56);
    setSliderVisual(x);
    if (stage === 'box') {
      const step = Math.floor(sliderVal * 18);
      if (step !== lastZipStep) {
        lastZipStep = step;
        sfx.zipTick?.(sliderVal);
      }
    }
    if (sliderVal >= 0.92) {
      sliderDragging = false;
      completeSlider();
    }
  }

  sliderTrack.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    initAudio();
    if (autoSliding || (stage !== 'box' && stage !== 'flip')) return;
    sliderDragging = true;
    sliderTrack.setPointerCapture(e.pointerId);
    updateSlider(e);
  });
  sliderTrack.addEventListener('pointermove', (e) => {
    if (sliderDragging && !autoSliding) updateSlider(e);
  });
  sliderTrack.addEventListener('pointerup', () => {
    if (!sliderDragging) return;
    sliderDragging = false;
    if (sliderVal > 0.30) {
      autoSliding = true;
      const step = () => {
        if (!autoSliding) return;
        setSliderVisual(sliderVal + 0.06);
        if (sliderVal >= 0.98) completeSlider();
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    } else {
      const back = () => {
        if (sliderDragging || autoSliding) return;
        setSliderVisual(sliderVal * 0.78);
        if (sliderVal > 0.01) requestAnimationFrame(back);
        else setSliderVisual(0);
      };
      requestAnimationFrame(back);
    }
  });

  parallaxStage.addEventListener('pointerdown', (e) => {
    if (!parallaxStage.classList.contains('active')) return;
    pDragging = true; pLastX = e.clientX; pLastY = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!overlayOpen || stage !== 'reveal') return;
    if (pDragging) {
      pTargetY = Math.max(-26, Math.min(26, pTargetY + (e.clientX - pLastX) * 0.32));
      pTargetX = Math.max(-22, Math.min(22, pTargetX - (e.clientY - pLastY) * 0.28));
      pLastX = e.clientX; pLastY = e.clientY;
    } else if (e.pointerType === 'mouse') {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      pTargetY = nx * 24;
      pTargetX = -ny * 19;
    }
  });
  window.addEventListener('pointerup', () => { pDragging = false; });

  // ============================================================================
  // 4. 可爱精致展示台模态框（Showcase Pedestal）
  // ============================================================================
  const pedHero = root.querySelector('#ped-card-hero');
  const pedHeroImg = root.querySelector('#ped-hero-img');
  const pedPlinthLabel = root.querySelector('#ped-plinth-label');
  const pedShelf = root.querySelector('#ped-shelf');
  const pedProgress = root.querySelector('#ped-progress');

  function selectPedestalCard(card) {
    pedHeroImg.src = card.cardImg;
    pedPlinthLabel.textContent = `${card.name} · ${card.grade} (${card.rarity})`;
    pedShelf.querySelectorAll('.ped-slot').forEach((el) => {
      el.classList.toggle('active', el.dataset.cid === card.id);
    });
  }

  function openPedestal(focusCard = null, { forceUnlockId = null } = {}) {
    const owned = new Set(playerStore.getCollectedCardIds());
    if (forceUnlockId) owned.add(forceUnlockId);
    const unlockedCount = MIXED_GACHA_CARDS.filter((c) => owned.has(c.id)).length;
    pedProgress.textContent = `已收集 ${unlockedCount}/${MIXED_GACHA_CARDS.length}`;
    pedShelf.innerHTML = '';

    let initial = focusCard || currentCard;
    if (!owned.has(initial.id)) {
      const firstOwned = MIXED_GACHA_CARDS.find((c) => owned.has(c.id));
      if (firstOwned) initial = firstOwned;
    }

    MIXED_GACHA_CARDS.forEach((c) => {
      const has = owned.has(c.id);
      const slot = document.createElement('div');
      slot.className = 'ped-slot' + (has ? '' : ' locked') + (c.id === initial.id ? ' active' : '');
      slot.dataset.cid = c.id;
      slot.innerHTML = `<img src="${c.cardImg}" alt="${c.name}" /><div class="ped-slot-tag">${has ? c.name : '未解锁'}</div>`;
      if (has) {
        slot.onclick = () => {
          sfx.pop?.(2);
          selectPedestalCard(c);
        };
      }
      pedShelf.appendChild(slot);
    });

    selectPedestalCard(initial);
    pedestalModal.classList.add('open');
  }

  pedHero.addEventListener('pointermove', (e) => {
    const r = pedHero.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
    pedHero.style.animation = 'none';
    pedHero.style.transform = `rotateX(${(-ny * 16).toFixed(1)}deg) rotateY(${(nx * 20).toFixed(1)}deg) translateY(-6px)`;
  });
  pedHero.addEventListener('pointerleave', () => {
    pedHero.style.animation = 'pedFloat 3.4s ease-in-out infinite';
  });

  // ============================================================================
  // 5. 按钮绑定与渲染循环
  // ============================================================================
  [closeupHud.querySelector('.gacha-closeup-top'), closeupHud.querySelector('.gacha-closeup-bottom')].forEach((el) => {
    el?.addEventListener('pointerdown', (e) => e.stopPropagation());
  });
  overlayEl.addEventListener('pointerdown', (e) => e.stopPropagation());
  pedestalModal.addEventListener('pointerdown', (e) => e.stopPropagation());

  root.querySelector('#gc-btn-back-roam').onclick = (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    closePackOverlay();
    setCloseupVisible(false);
    onExitCloseup?.();
  };
  root.querySelector('#gc-open-packs').onclick = (e) => {
    e.stopPropagation();
    openPackOverlay();
  };
  root.querySelector('#gc-btn-pedestal').onclick = (e) => {
    e.stopPropagation();
    sfx.pop?.(2);
    openPedestal();
  };
  root.querySelector('#gc-ov-pedestal').onclick = (e) => {
    e.stopPropagation();
    sfx.pop?.(2);
    openPedestal();
  };
  root.querySelector('#ped-close-btn').onclick = () => pedestalModal.classList.remove('open');
  pedestalModal.onclick = (e) => { if (e.target === pedestalModal) pedestalModal.classList.remove('open'); };

  root.querySelector('#gc-close-ov').onclick = () => closePackOverlay();
  root.querySelector('#gc-skip-btn').onclick = () => {
    initAudio();
    enterStage('reveal');
  };
  root.querySelector('#gc-toggle-flat').onclick = () => {
    showingFlatOnly = !showingFlatOnly;
    sfx.cardFlip?.();
  };
  root.querySelector('#gc-to-pedestal').onclick = () => {
    sfx.pop?.(2);
    openPedestal(currentCard);
  };
  root.querySelector('#gc-draw-again').onclick = async () => {
    initAudio();
    const card = pickMixedCard();
    syncCardVisuals(card);
    await recordCardObtained(card);
    enterStage('box');
  };
  root.querySelector('#gc-collect-bag').onclick = () => {
    if (cardFlownToBag || !onCollectCardShowcase) return;
    cardFlownToBag = true;
    const r = card23d.getBoundingClientRect();
    onCollectCardShowcase({
      card: {
        id: currentCard.id,
        name: currentCard.name,
        grade: currentCard.grade,
        rarity: currentCard.rarity,
        image: currentCard.cardImg,
      },
      startScreenX: r.left + r.width / 2,
      startScreenY: r.top + r.height / 2,
    });
  };

  let prevNow = performance.now();
  let elapsed = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    if (!overlayOpen) {
      prevNow = now;
      return;
    }
    const dt = Math.min(0.05, (now - prevNow) / 1000);
    prevNow = now;
    elapsed += dt;
    stageTime += dt;

    dustUniforms.uTime.value = elapsed;
    dustPoints.rotation.y = elapsed * 0.03;

    if (stage === 'box') {
      const fadeIn = easeOutCubic(clamp01(stageTime / 0.4));
      setBoxOpacity(fadeIn);
      const segTotal = clamp01(sliderVal) * 4.0;
      let faceTurnY = 0;
      for (let f = 0; f < 3; f++) {
        const fp = clamp01(segTotal - f);
        const turnEase = clamp01((fp - 0.68) / 0.32);
        faceTurnY -= (turnEase * turnEase * (3 - 2 * turnEase)) * (Math.PI * 0.5);
      }
      boxGroup.position.y = -0.3 * (1 - fadeIn) + Math.sin(elapsed * 2.1) * 0.06;
      boxGroup.rotation.y += (-0.28 + faceTurnY + Math.sin(elapsed * 0.9) * 0.04 - boxGroup.rotation.y) * Math.min(1, dt * 8);
      updateCurlingTearStrip(sliderVal);
      seamGlowMat.opacity = Math.pow(sliderVal, 1.15) * 0.95;
      boxLid.position.y = 1.05 + sliderVal * 0.08;
    } else if (stage === 'box_opening') {
      const t = stageTime;
      updateCurlingTearStrip(1);
      if (t < 0.14) {
        const sq = Math.sin((t / 0.14) * Math.PI);
        boxGroup.scale.set(1 + sq * 0.04, 1 - sq * 0.06, 1 + sq * 0.04);
      } else {
        const popP = clamp01((t - 0.14) / 0.42);
        boxGroup.scale.setScalar(1);
        boxLid.position.y = 1.05 + easeOutBack(popP) * 1.15;
        boxLid.rotation.z = -0.22 * easeOutCubic(popP);
        const fadeP = clamp01((t - 0.42) / 0.45);
        boxGroup.position.y = -easeInOutQuad(fadeP) * 1.1;
        setBoxOpacity(1 - fadeP);
      }
    } else if (stage === 'flip') {
      const rise = easeOutBack(clamp01(stageTime / 0.5));
      setFlipOpacity(clamp01(stageTime / 0.34));
      flipGroup.position.y = -0.5 + rise * 0.65 + Math.sin(elapsed * 2.2) * 0.05;
      flipCardMesh.rotation.y += (sliderVal * Math.PI - flipCardMesh.rotation.y) * Math.min(1, dt * 10);
    } else if (stage === 'flip_hold') {
      flipCardMesh.rotation.y += (Math.PI - flipCardMesh.rotation.y) * Math.min(1, dt * 14);
      if (stageTime > 0.42) setFlipOpacity(1 - clamp01((stageTime - 0.42) / 0.22));
    } else if (stage === 'reveal') {
      revealTime += dt;
      const t = revealTime;
      toggleMorph += ((showingFlatOnly ? 1 : 0) - toggleMorph) * Math.min(1, dt * 7);
      const vis = 1 - toggleMorph;

      const idleY = pDragging ? 0 : Math.sin(elapsed * 1.25) * 6.5;
      const idleX = pDragging ? 0 : Math.cos(elapsed * 0.95) * 4.0;
      pRotX += ((pTargetX + idleX) - pRotX) * Math.min(1, dt * 7);
      pRotY += ((pTargetY + idleY) - pRotY) * Math.min(1, dt * 7);
      card23d.style.transform = `rotateX(${pRotX.toFixed(2)}deg) rotateY(${pRotY.toFixed(2)}deg)`;

      const emptyProg = clamp01(t / 0.52);
      const flatOpacity = Math.max(toggleMorph, 1 - emptyProg);
      pFlatLayer.style.opacity = flatOpacity.toFixed(3);
      pFrameLayer.style.opacity = ((1 - flatOpacity) * 0.92).toFixed(3);

      const charScan = clamp01((t - 0.72) / 0.85);
      const charEase = easeOutCubic(charScan);
      const popEase = t > 0.72 ? easeOutBack(clamp01((t - 0.72) / 0.82)) : 0;

      if (charScan > 0 && vis > 0.02) {
        pCharLayer.style.opacity = (Math.min(1, charScan * 2.2) * vis).toFixed(3);
        pCharLayer.style.clipPath = `inset(${Math.max(0, (1 - charEase) * 100).toFixed(1)}% 0% 0% 0%)`;
        const zPop = (108 * popEase * vis).toFixed(1);
        const scPop = (0.96 + 0.08 * popEase * vis).toFixed(3);
        pCharLayer.style.transform = `translateZ(${zPop}px) scale(${scPop}) translateY(${(6 * popEase * vis).toFixed(1)}px)`;

        const beamVis = charScan > 0.02 && charScan < 0.96 ? Math.sin(charScan * Math.PI) * vis : 0;
        pScanBeam.style.opacity = beamVis.toFixed(3);
        pScanBeam.style.bottom = `${(charEase * 94).toFixed(1)}%`;

        pShadowLayer.style.opacity = (charEase * 0.95 * vis).toFixed(3);
        pShadowLayer.style.transform = `translateZ(${(34 * vis).toFixed(1)}px) translate(${(-pRotY * 1.9).toFixed(1)}px, ${(pRotX * 1.6 + 10).toFixed(1)}px)`;
      } else {
        pCharLayer.style.opacity = '0';
        pShadowLayer.style.opacity = '0';
        pScanBeam.style.opacity = '0';
      }

      const badgeVis = t > 1.4 ? clamp01((t - 1.4) / 0.36) * vis : 0;
      pBadgeLayer.style.opacity = badgeVis.toFixed(3);
      pBadgeLayer.style.transform = `translateZ(${(148 * badgeVis * vis).toFixed(1)}px)`;

      pFoilLayer.style.opacity = (0.32 + Math.abs(pRotY) * 0.014).toFixed(3);
      pFoilLayer.style.backgroundPosition = `${50 + pRotY * 2}% ${50 + pRotX * 2}%`;
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function setCloseupVisible(flag) {
    closeupVisible = !!flag;
    syncStatsUI();
    closeupHud.classList.toggle('visible', closeupVisible && !overlayOpen);
  }

  async function openPackOverlay() {
    initAudio();
    overlayOpen = true;
    cardFlownToBag = false;
    closeupHud.classList.remove('visible');
    overlayEl.classList.add('visible');
    const card = pickMixedCard();
    syncCardVisuals(card);
    await recordCardObtained(card);
    enterStage('box');
  }

  function closePackOverlay() {
    clearTimers();
    overlayOpen = false;
    stage = 'idle';
    overlayEl.classList.remove('visible');
    pedestalModal.classList.remove('open');
    if (closeupVisible) closeupHud.classList.add('visible');
  }

  syncStatsUI();

  return {
    setCloseupVisible,
    openPackOverlay,
    closePackOverlay,
    openPedestal,
    syncStatsUI,
    isOverlayOpen: () => overlayOpen || pedestalModal.classList.contains('open'),
    isCloseupVisible: () => closeupVisible,
    openRevealForQA(cardId = 'lyumengyang') {
      const card = MIXED_GACHA_CARDS.find((c) => c.id === cardId) || MIXED_GACHA_CARDS[2];
      overlayOpen = true;
      closeupHud.classList.remove('visible');
      overlayEl.classList.add('visible');
      syncCardVisuals(card);
      enterStage('reveal');
      actionBar.classList.add('show');
      revealTime = 2.4;
    },
    playCollectForQA(cardId = 'lyumengyang') {
      const card = MIXED_GACHA_CARDS.find((c) => c.id === cardId) || MIXED_GACHA_CARDS[2];
      overlayOpen = true;
      closeupHud.classList.remove('visible');
      overlayEl.classList.add('visible');
      syncCardVisuals(card);
      openPedestal(card, { forceUnlockId: card.id });
    },
  };
}
