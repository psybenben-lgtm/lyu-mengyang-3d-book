// ============================================================================
// 足球小将 3D 抽卡特写检视 HUD + 选包/虚线撕包/2D 脱卡射门演出/全息真卡展示/卡册图鉴
// 完整集成双卡池（真实金卡池 4 张 + 手绘 Q 版池 4 张），数据统一走 playerStore
// ============================================================================
import { initAudio, sfx } from '../audio.js';
import { FONT } from '../textures.js';

export const GACHA_POOLS = {
  real: {
    id: 'real',
    label: '真实金卡池',
    packTitle: '选一包九周年真实金卡',
    packStamp: 'GOLD CARD · 历史决胜',
    packNames: ['金卡荣耀包', '决胜折射包', '九周年签名包'],
    cards: [
      {
        id: 'real_lyu_gold',
        number: '★★★★★',
        grade: 'GOLD CARD',
        name: '吕孟洋',
        moveLabel: '历史决胜金卡',
        animType: 'power_shot',
        pool: 'real',
        image: './cards/real_lyu_gold.jpg',
      },
      {
        id: 'real_bicycle_gold',
        number: '★★★★★',
        grade: 'GOLD CARD',
        name: '倒挂金钩',
        moveLabel: '凌空倒钩金卡',
        animType: 'bicycle_kick',
        pool: 'real',
        image: './cards/real_bicycle_gold.jpg',
      },
      {
        id: 'real_45_gold',
        number: '★★★★★',
        grade: 'GOLD CARD',
        name: '45°炸',
        moveLabel: '45°远射金卡',
        animType: 'blast_45',
        pool: 'real',
        image: './cards/real_45_gold.jpg',
      },
      {
        id: 'real_goal_gold',
        number: '★★★★★',
        grade: 'GOLD CARD',
        name: '门框绝杀',
        moveLabel: '门框视角金卡',
        animType: 'goal_frame',
        pool: 'real',
        image: './cards/real_goal_gold.jpg',
      },
    ],
  },
  chibi: {
    id: 'chibi',
    label: '手绘Q版池',
    packTitle: '选一包手绘球星卡',
    packStamp: '2018级 · 射门特辑',
    packNames: ['一号球星包', '二号幸运包', '三号必杀包'],
    cards: [
      {
        id: 'power_shot',
        number: '30',
        grade: '2018级',
        name: '韩承均',
        moveLabel: '大力抽射',
        animType: 'power_shot',
        pool: 'chibi',
        image: './cards/card_power_shot.jpg',
      },
      {
        id: 'bicycle_kick',
        number: '10',
        grade: '2018级',
        name: '倒挂金钩',
        moveLabel: '空中倒钩',
        animType: 'bicycle_kick',
        pool: 'chibi',
        image: './cards/card_bicycle_kick.jpg',
      },
      {
        id: 'blast_45',
        number: '45°',
        grade: '2018级',
        name: '45°炸',
        moveLabel: '45°远射重炮',
        animType: 'blast_45',
        pool: 'chibi',
        image: './cards/card_45_blast.jpg',
      },
      {
        id: 'goal_frame',
        number: '09',
        grade: '2018级',
        name: '门框射门',
        moveLabel: '门内视角爆射',
        animType: 'goal_frame',
        pool: 'chibi',
        image: './cards/card_goal_frame.jpg',
      },
    ],
  },
};

function easeOutBack(x) {
  const c1 = 1.78, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function createGachaSystemUI({ gachaScene, playerStore, onExitCloseup, onCollectionChanged, onCollectCardShowcase = null }) {
  // 预加载全部 8 张卡面图
  Object.values(GACHA_POOLS).forEach(p => {
    p.cards.forEach(c => {
      const img = new Image();
      img.src = c.image;
    });
  });

  const style = document.createElement('style');
  style.textContent = `
    .gacha-closeup-hud {
      position: fixed;
      inset: 0;
      z-index: 34;
      pointer-events: none;
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.28s ease, visibility 0.28s ease;
      font-family: ${FONT};
    }
    .gacha-closeup-hud.visible {
      opacity: 1;
      visibility: visible;
    }
    .gacha-closeup-hud:not(.visible) * {
      pointer-events: none !important;
    }
    .gacha-closeup-top {
      position: absolute;
      top: max(16px, env(safe-area-inset-top, 16px));
      left: max(16px, env(safe-area-inset-left, 16px));
      right: 132px;
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      pointer-events: none;
    }
    .gacha-closeup-hud.visible .gacha-closeup-top > * { pointer-events: auto; }

    .gacha-closeup-bottom {
      position: absolute;
      left: 50%;
      bottom: max(20px, env(safe-area-inset-bottom, 20px));
      transform: translateX(-50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      pointer-events: none;
      width: max-content;
      max-width: 94vw;
    }
    .gacha-closeup-row {
      display: flex;
      align-items: center;
      gap: 8px;
      pointer-events: none;
    }
    .gacha-closeup-hud.visible .gacha-closeup-row {
      pointer-events: auto;
    }
    .gacha-closeup-tip {
      font-size: 12.5px;
      color: #5C5249;
      background: rgba(252, 251, 247, 0.88);
      padding: 3px 12px;
      border-radius: 999px;
      border: 1.5px dashed rgba(92, 82, 73, 0.35);
      white-space: nowrap;
    }

    .gc-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 14px;
      border-radius: 999px;
      border: 2.5px solid #3A332E;
      background: #FCFBF7;
      color: #3A332E;
      font-family: ${FONT};
      font-size: 13.5px;
      cursor: pointer;
      box-shadow: 0 3px 0 #3A332E, 0 6px 14px rgba(58, 51, 46, 0.12);
      transition: transform 0.16s cubic-bezier(0.34, 1.56, 0.64, 1);
      white-space: nowrap;
    }
    .gc-pill:hover { transform: translateY(-2px) scale(1.04); }
    .gc-pill:active { transform: translateY(2px) scale(0.96); }
    .gc-pill .dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: #C7963E; border: 1.5px solid #3A332E;
    }
    .gacha-root[data-pool="chibi"] .gc-pill .dot { background: #C94D40; }

    .gc-pool-switch {
      display: inline-flex;
      align-items: center;
      padding: 3px;
      border-radius: 999px;
      border: 2.5px solid #3A332E;
      background: #FCFBF7;
      box-shadow: 0 3px 0 #3A332E, 0 6px 14px rgba(58, 51, 46, 0.12);
    }
    .gc-pool-tab {
      border: none;
      background: transparent;
      color: #6B5F55;
      font-family: ${FONT};
      font-size: 13px;
      padding: 5px 12px;
      border-radius: 999px;
      cursor: pointer;
      transition: background 0.2s ease, color 0.2s ease;
      white-space: nowrap;
    }
    .gc-pool-tab.active[data-pool="chibi"] {
      background: #C94D40;
      color: #FFFDF8;
    }
    .gc-pool-tab.active[data-pool="real"] {
      background: linear-gradient(135deg, #B98738 0%, #245B4D 100%);
      color: #FFFDF8;
    }

    .gc-spin-btn {
      width: 42px; height: 42px;
      border-radius: 50%;
      border: 2.5px solid #3A332E;
      background: #FCFBF7;
      color: #3A332E;
      font-size: 18px;
      font-weight: 900;
      cursor: pointer;
      box-shadow: 0 3px 0 #3A332E;
      display: flex; align-items: center; justify-content: center;
      transition: transform 0.16s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .gc-spin-btn:hover { transform: scale(1.08); }

    .gc-draw-cta {
      padding: 10px 20px;
      border-radius: 999px;
      border: 2.5px solid #3A332E;
      background: linear-gradient(135deg, #B98738 0%, #1F5B4D 100%);
      color: #FFFDF8;
      font-family: ${FONT};
      font-size: 15px;
      box-shadow: 0 3px 0 #3A332E, 0 8px 18px rgba(58, 51, 46, 0.16);
      cursor: pointer;
      transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1);
      white-space: nowrap;
    }
    .gacha-root[data-pool="chibi"] .gc-draw-cta {
      background: #C94D40;
    }
    .gc-draw-cta:hover { transform: translateY(-2px) scale(1.04); }

    /* ================= 抽卡撕包与脱卡演出全屏层 ================= */
    .gacha-overlay {
      position: fixed;
      inset: 0;
      z-index: 48;
      background: radial-gradient(circle at 50% 42%, rgba(252, 248, 238, 0.96) 0%, rgba(244, 236, 222, 0.97) 62%, rgba(226, 213, 194, 0.98) 100%);
      color: #3A332E;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.30s ease, visibility 0.30s ease, background 0.35s ease;
      padding: 16px;
      overflow: hidden;
      font-family: ${FONT};
    }
    .gacha-root[data-pool="real"] .gacha-overlay {
      background: radial-gradient(circle at 50% 40%, rgba(62, 46, 30, 0.96) 0%, rgba(34, 29, 24, 0.98) 65%, rgba(18, 16, 15, 0.99) 100%);
      color: #FAF3E4;
    }
    .gacha-overlay.visible {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
    }
    .gacha-overlay:not(.visible),
    .gacha-overlay:not(.visible) * {
      pointer-events: none !important;
    }
    .gacha-overlay::before {
      content: "";
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(to right, rgba(196, 186, 170, 0.22) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(196, 186, 170, 0.22) 1px, transparent 1px);
      background-size: 28px 28px;
      pointer-events: none;
    }
    .gacha-root[data-pool="real"] .gacha-overlay::before {
      background-image:
        linear-gradient(to right, rgba(214, 175, 96, 0.08) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(214, 175, 96, 0.08) 1px, transparent 1px);
    }

    .gc-ov-top {
      position: absolute;
      top: max(16px, env(safe-area-inset-top, 16px));
      left: max(16px, env(safe-area-inset-left, 16px));
      right: 72px;
      z-index: 10;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      pointer-events: none;
    }
    .gacha-overlay.visible .gc-ov-top > * { pointer-events: auto; }

    .gc-phase {
      position: relative;
      z-index: 2;
      width: 100%;
      max-width: 680px;
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
    }
    .gc-phase.active {
      display: flex;
      animation: gcPhasePop 0.38s cubic-bezier(0.34, 1.56, 0.64, 1) both;
    }
    @keyframes gcPhasePop {
      0% { opacity: 0; transform: translateY(16px) scale(0.93); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }

    .gc-phase-title {
      font-size: clamp(22px, 4.5vw, 29px);
      margin-bottom: 5px;
      letter-spacing: 0.6px;
    }
    .gc-phase-sub {
      font-size: 13.5px;
      opacity: 0.78;
      margin-bottom: 16px;
    }

    .gc-pack-fan {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: clamp(10px, 3vw, 24px);
      padding: 12px 6px 18px;
      width: 100%;
    }
    .gc-pack-card {
      position: relative;
      width: clamp(98px, 26vw, 150px);
      aspect-ratio: 0.68;
      border-radius: 18px;
      border: 3.5px solid #2C2522;
      background:
        repeating-linear-gradient(0deg, rgba(130, 32, 24, 0.18) 0 2px, transparent 2px 22px),
        repeating-linear-gradient(90deg, rgba(130, 32, 24, 0.18) 0 2px, transparent 2px 22px),
        linear-gradient(155deg, #D25648 0%, #B73D32 58%, #9D3026 100%);
      box-shadow: 0 8px 0 #2C2522, 0 14px 24px rgba(44, 37, 34, 0.22);
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 0 10px 14px;
      overflow: hidden;
      transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .gacha-root[data-pool="real"] .gc-pack-card {
      border-color: #E7C272;
      background:
        linear-gradient(135deg, rgba(247, 217, 130, 0.24) 0%, transparent 45%, rgba(36, 128, 106, 0.35) 100%),
        linear-gradient(160deg, #9C6E2E 0%, #204F45 54%, #142D38 100%);
      box-shadow: 0 8px 0 #5C3E18, 0 16px 28px rgba(0, 0, 0, 0.48);
    }
    .gc-pack-card:nth-child(1) { transform: rotate(-6deg) translateY(8px); }
    .gc-pack-card:nth-child(2) { transform: rotate(0deg) translateY(-6px); }
    .gc-pack-card:nth-child(3) { transform: rotate(6deg) translateY(8px); }
    .gc-pack-card:hover {
      transform: translateY(-16px) scale(1.06) rotate(0deg) !important;
      z-index: 4;
    }
    .gc-pack-crimp {
      width: calc(100% + 20px);
      height: 18px;
      background: repeating-linear-gradient(90deg, #2C2522 0 14px, #3F3733 14px 28px);
      border-bottom: 2.5px dashed rgba(255, 245, 224, 0.55);
      flex-shrink: 0;
    }
    .gacha-root[data-pool="real"] .gc-pack-crimp {
      background: repeating-linear-gradient(90deg, #B98738 0 12px, #7E5620 12px 24px);
    }
    .gc-pack-emblem {
      width: 66%;
      aspect-ratio: 1;
      border-radius: 50%;
      background: #FCF7EB;
      border: 3px solid #2C2522;
      display: flex; align-items: center; justify-content: center;
    }
    .gacha-root[data-pool="real"] .gc-pack-emblem {
      background: radial-gradient(circle, #FFF3CC 0%, #CFA04B 100%);
      border-color: #204F45;
    }
    .gc-pack-label {
      background: #2C2522;
      color: #FFFDF8;
      font-size: clamp(10.5px, 2.3vw, 12.5px);
      padding: 4px 9px;
      border-radius: 999px;
      border: 2px solid #F7E8C8;
      white-space: nowrap;
    }
    .gc-pack-sheen {
      position: absolute;
      inset: -40%;
      background: linear-gradient(120deg, transparent 36%, rgba(255, 250, 232, 0.34) 50%, transparent 64%);
      transform: translateX(-100%);
      transition: transform 0.6s ease;
      pointer-events: none;
    }
    .gc-pack-card:hover .gc-pack-sheen { transform: translateX(100%); }

    .gc-target-picker {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      flex-wrap: wrap;
      margin-top: 4px;
    }
    .gc-target-chip {
      padding: 5px 12px;
      border-radius: 999px;
      border: 2px solid #3A332E;
      background: rgba(252, 251, 247, 0.92);
      color: #3A332E;
      font-family: ${FONT};
      font-size: 12px;
      cursor: pointer;
    }
    .gacha-root[data-pool="real"] .gc-target-chip {
      border-color: rgba(232, 198, 122, 0.6);
      background: rgba(46, 38, 28, 0.85);
      color: #F4E6C8;
    }
    .gc-target-chip.active {
      background: #C94D40;
      color: #FFFDF8;
      transform: scale(1.06);
    }
    .gacha-root[data-pool="real"] .gc-target-chip.active {
      background: linear-gradient(135deg, #D2A149, #246858);
      color: #FFFDF8;
      border-color: #F7DFA0;
    }

    /* Phase B: 虚线撕包 */
    .gc-tear-stage {
      position: relative;
      width: clamp(204px, 52vw, 248px);
      aspect-ratio: 0.68;
      margin: 4px auto 16px;
    }
    .gc-tear-body {
      position: absolute;
      inset: 0;
      border-radius: 22px;
      border: 4px solid #2C2522;
      background:
        repeating-linear-gradient(0deg, rgba(130, 32, 24, 0.18) 0 2px, transparent 2px 24px),
        repeating-linear-gradient(90deg, rgba(130, 32, 24, 0.18) 0 2px, transparent 2px 24px),
        linear-gradient(155deg, #D55849 0%, #B83D32 58%, #982D24 100%);
      box-shadow: 0 10px 0 #2C2522, 0 18px 34px rgba(44, 37, 34, 0.24);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding-top: 34px;
      overflow: hidden;
      cursor: pointer;
      transition: transform 0.22s ease, opacity 0.28s ease;
    }
    .gacha-root[data-pool="real"] .gc-tear-body {
      border-color: #E7C272;
      background:
        linear-gradient(135deg, rgba(247, 217, 130, 0.24) 0%, transparent 45%, rgba(36, 128, 106, 0.38) 100%),
        linear-gradient(160deg, #A37432 0%, #1E4E43 56%, #122933 100%);
      box-shadow: 0 10px 0 #5C3E18, 0 22px 38px rgba(0, 0, 0, 0.52);
    }
    .gc-tear-body.shaking { animation: gcPackWiggle 0.24s ease-in-out infinite; }
    @keyframes gcPackWiggle {
      0%, 100% { transform: rotate(-2deg) scale(1.02); }
      50% { transform: rotate(2deg) scale(1.04); }
    }
    .gc-tear-body.burst {
      transform: translateY(34px) scale(0.92);
      opacity: 0;
    }
    .gc-tear-strip {
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 46px;
      border-radius: 22px 22px 6px 6px;
      border: 4px solid #2C2522;
      border-bottom: 3.5px dashed #F9E9C8;
      background: linear-gradient(180deg, #2E2724 0%, #443934 100%);
      z-index: 6;
      cursor: ew-resize;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 14px;
      transform-origin: left center;
      touch-action: none;
      transition: transform 0.1s linear, opacity 0.25s ease;
    }
    .gacha-root[data-pool="real"] .gc-tear-strip {
      border-color: #E7C272;
      background: linear-gradient(180deg, #8F6427 0%, #5B3E16 100%);
    }
    .gc-tear-strip.ripped {
      transform: translate(110px, -48px) rotate(24deg);
      opacity: 0;
      transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease;
    }
    .gc-tear-text { color: #FBF4E4; font-size: 13px; }
    .gc-tear-prog {
      position: absolute; left: 0; bottom: -3px; height: 5px; width: 0%;
      background: #F6C957; border-radius: 4px; pointer-events: none;
    }
    .gc-tear-glow {
      position: absolute; top: 12px; left: 14px; right: 14px; height: 22px;
      border-radius: 50%;
      background: radial-gradient(ellipse at center, rgba(255, 232, 138, 0.95) 0%, rgba(255, 214, 96, 0) 75%);
      opacity: 0; transform: scaleY(0.4);
      transition: opacity 0.18s ease, transform 0.2s ease;
      pointer-events: none; z-index: 4;
    }

    /* Phase C: 脱卡演出 + 全息真卡 */
    .gc-reveal-wrap {
      position: relative;
      width: min(92vw, 430px);
      height: min(60vh, 460px);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .gc-shoot-canvas {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
      border-radius: 24px;
    }
    .gc-final-stage {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      perspective: 1100px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.26s ease;
    }
    .gc-final-stage.visible { opacity: 1; pointer-events: auto; }
    .gc-final-card {
      position: relative;
      width: min(58vw, 256px);
      aspect-ratio: 440 / 605;
      border-radius: 16px;
      transform-style: preserve-3d;
      transition: transform 0.14s ease-out;
      filter: drop-shadow(0 18px 28px rgba(32, 24, 18, 0.34));
      cursor: pointer;
    }
    .gc-final-card img {
      width: 100%;
      height: 100%;
      display: block;
      border-radius: 16px;
      pointer-events: none;
    }
    .gc-final-glare {
      position: absolute;
      inset: 0;
      border-radius: 16px;
      background: radial-gradient(circle at 30% 25%, rgba(255, 252, 232, 0.36) 0%, rgba(255, 255, 255, 0) 60%);
      mix-blend-mode: soft-light;
      pointer-events: none;
    }
    .gacha-root[data-pool="real"] .gc-final-glare {
      background: linear-gradient(125deg, rgba(255, 232, 148, 0.32) 0%, rgba(72, 224, 184, 0.24) 45%, rgba(255, 255, 255, 0) 75%);
      mix-blend-mode: color-dodge;
    }

    .gc-reveal-badge {
      margin-top: 6px;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 999px;
      background: #FFFDF8;
      border: 2.5px solid #2C2522;
      font-size: 13.5px;
      color: #2C2522;
      box-shadow: 0 3px 0 #2C2522;
      opacity: 0;
      transform: translateY(8px);
      transition: opacity 0.28s ease, transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .gc-reveal-badge.visible { opacity: 1; transform: translateY(0); }
    .gc-new-tag {
      background: #F4C04E;
      color: #2C2522;
      border: 1.5px solid #2C2522;
      padding: 1px 7px;
      border-radius: 999px;
      font-size: 11px;
    }
    .gc-reveal-actions {
      margin-top: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      flex-wrap: wrap;
      opacity: 0;
      transform: translateY(10px);
      pointer-events: none;
      transition: opacity 0.28s ease, transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .gc-reveal-actions.visible { opacity: 1; transform: translateY(0); pointer-events: auto; }

    /* 卡册图鉴弹窗 */
    .gc-album-modal {
      position: fixed;
      inset: 0;
      z-index: 54;
      background: rgba(34, 28, 24, 0.62);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.24s ease, visibility 0.24s ease;
      font-family: ${FONT};
    }
    .gc-album-modal.visible { opacity: 1; visibility: visible; pointer-events: auto; }
    .gc-album-modal:not(.visible) * { pointer-events: none !important; }
    .gc-album-sheet {
      width: 100%;
      max-width: 580px;
      max-height: 86vh;
      overflow-y: auto;
      background: #FCF9F2;
      color: #3A332E;
      border: 3.5px solid #2C2522;
      border-radius: 26px;
      box-shadow: 0 10px 0 #2C2522, 0 24px 40px rgba(0, 0, 0, 0.28);
      padding: 18px;
    }
    .gc-album-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
      gap: 8px;
      flex-wrap: wrap;
    }
    .gc-album-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
    }
    @media (max-width: 560px) {
      .gc-album-grid { grid-template-columns: repeat(2, 1fr); }
    }
    .gc-album-slot {
      position: relative;
      border-radius: 14px;
      border: 2.5px solid #2C2522;
      background: #F1E9DC;
      padding: 6px;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .gc-album-slot:hover { transform: translateY(-3px) scale(1.03); }
    .gc-album-slot img {
      width: 100%;
      aspect-ratio: 440 / 605;
      object-fit: cover;
      border-radius: 9px;
      display: block;
    }
    .gc-album-slot.locked img {
      filter: brightness(0.34) contrast(0.85) grayscale(0.7);
      opacity: 0.55;
    }
    .gc-album-name { font-size: 12.5px; color: #3A332E; }
    .gc-lock-mark {
      position: absolute; top: 42%; left: 50%; transform: translate(-50%, -50%);
      background: #2C2522; color: #FFFDF8; font-size: 11px;
      padding: 3px 8px; border-radius: 999px; white-space: nowrap;
    }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'gacha-root';
  root.dataset.pool = 'real';
  root.innerHTML = `
    <!-- 3D 抽卡机放大特写检视 HUD -->
    <div class="gacha-closeup-hud" id="gc-closeup-hud">
      <div class="gacha-closeup-top">
        <button type="button" class="gc-pill" id="gc-btn-back-roam">← 返回展馆</button>
        <div class="gc-pool-switch" role="tablist">
          <button type="button" class="gc-pool-tab active" data-pool="real">真实金卡池</button>
          <button type="button" class="gc-pool-tab" data-pool="chibi">手绘Q版池</button>
        </div>
        <button type="button" class="gc-pill" id="gc-btn-album">
          <span class="dot"></span>
          <span id="gc-album-count">卡册 0/8</span>
        </button>
        <span class="gc-pill" style="cursor:default;background:#FFF7DE;">
          🎟️ <span id="gc-ticket-count">抽卡券 ×1</span>
        </span>
      </div>

      <div class="gacha-closeup-bottom">
        <div class="gacha-closeup-tip">左右滑动旋转 3D 卡台 · 滚轮可缩放看卡面特写</div>
        <div class="gacha-closeup-row">
          <button type="button" class="gc-spin-btn" id="gc-spin-left" aria-label="向左转动卡台">‹</button>
          <button type="button" class="gc-draw-cta" id="gc-open-packs">开启盲盒卡包 · 撕包抽卡！</button>
          <button type="button" class="gc-spin-btn" id="gc-spin-right" aria-label="向右转动卡台">›</button>
        </div>
      </div>
    </div>

    <!-- 三阶段选包 / 撕包 / 脱卡射门演出层 -->
    <div class="gacha-overlay" id="gc-overlay">
      <div class="gc-ov-top">
        <button type="button" class="gc-pill" id="gc-close-ov">← 返回 3D 孵化台</button>
        <div class="gc-pool-switch" role="tablist">
          <button type="button" class="gc-pool-tab active" data-pool="real">真实金卡池</button>
          <button type="button" class="gc-pool-tab" data-pool="chibi">手绘Q版池</button>
        </div>
      </div>

      <div class="gc-phase" id="gc-phase-pick">
        <div class="gc-phase-title" id="gc-pick-title">选一包九周年真实金卡</div>
        <div class="gc-phase-sub" id="gc-pick-sub">挑一包心仪卡包撕开，探索大事记集章可兑抽卡券！</div>
        <div class="gc-pack-fan" id="gc-pack-fan"></div>
        <div class="gc-target-picker" id="gc-target-picker"></div>
      </div>

      <div class="gc-phase" id="gc-phase-tear">
        <div class="gc-phase-title">沿虚线撕开球星卡包</div>
        <div class="gc-phase-sub">向右滑动封口条，或轻点卡包直接拆开！</div>
        <div class="gc-tear-stage">
          <div class="gc-tear-glow" id="gc-tear-glow"></div>
          <div class="gc-tear-strip" id="gc-tear-strip">
            <span class="gc-tear-text">✂ 向右撕开</span>
            <span class="gc-tear-text">→→</span>
            <div class="gc-tear-prog" id="gc-tear-prog"></div>
          </div>
          <div class="gc-tear-body" id="gc-tear-body">
            <div class="gc-pack-emblem" style="width: 102px; height: 102px;">
              <svg viewBox="0 0 64 64" width="58" height="58">
                <circle cx="32" cy="32" r="27" fill="#FFFDF8" stroke="#2C2522" stroke-width="4.5"/>
                <polygon points="32,16 44,25 39,39 25,39 20,25" fill="#2C2522"/>
                <line x1="32" y1="16" x2="32" y2="5" stroke="#2C2522" stroke-width="3.5"/>
                <line x1="44" y1="25" x2="57" y2="21" stroke="#2C2522" stroke-width="3.5"/>
                <line x1="39" y1="39" x2="49" y2="51" stroke="#2C2522" stroke-width="3.5"/>
                <line x1="25" y1="39" x2="15" y2="51" stroke="#2C2522" stroke-width="3.5"/>
                <line x1="20" y1="25" x2="7" y2="21" stroke="#2C2522" stroke-width="3.5"/>
              </svg>
            </div>
            <div class="gc-pack-label" id="gc-tear-stamp" style="margin-top: 16px;">GOLD CARD · 历史决胜</div>
          </div>
        </div>
        <button type="button" class="gc-pill" id="gc-quick-tear">直接拆包 ✨</button>
      </div>

      <div class="gc-phase" id="gc-phase-reveal">
        <div class="gc-reveal-wrap">
          <canvas class="gc-shoot-canvas" id="gc-shoot-canvas" width="920" height="1040"></canvas>
          <div class="gc-final-stage" id="gc-final-stage">
            <div class="gc-final-card" id="gc-final-card">
              <img id="gc-final-img" src="" alt="球星卡" />
              <div class="gc-final-glare" id="gc-final-glare"></div>
            </div>
          </div>
        </div>
        <div class="gc-reveal-badge" id="gc-reveal-badge">
          <span id="gc-reveal-title">GOLD CARD · 吕孟洋</span>
          <span class="gc-new-tag" id="gc-new-tag">新收录入包</span>
        </div>
        <div class="gc-reveal-actions" id="gc-reveal-actions">
          <button type="button" class="gc-pill" id="gc-collect-bag" style="background:#F4C04E;color:#2C2522;">✨ 收入小背包</button>
          <button type="button" class="gc-pill" id="gc-replay-shoot">重播脱卡演出</button>
          <button type="button" class="gc-pill" id="gc-next-card">切换下一张</button>
          <button type="button" class="gc-pill" id="gc-draw-again" style="background:#C94D40;color:#FFFDF8;">再抽一包</button>
        </div>
      </div>
    </div>

    <!-- 双卡池卡册图鉴弹窗 -->
    <div class="gc-album-modal" id="gc-album-modal">
      <div class="gc-album-sheet">
        <div class="gc-album-header">
          <div style="font-size:19px;" id="gc-album-title">九周年球星卡册图鉴</div>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="gc-pill" id="gc-close-album">合上图鉴</button>
          </div>
        </div>
        <div class="gc-album-grid" id="gc-album-grid"></div>
      </div>
    </div>
  `;
  document.body.appendChild(root);

  let activePoolId = 'real';
  let selectedTargetCardId = 'random';
  let closeupVisible = false;
  let overlayOpen = false;
  let currentCard = null;
  let isNewCard = false;
  let cardFlownToBag = false;

  const collectBagBtn = root.querySelector('#gc-collect-bag');

  const closeupHud = root.querySelector('#gc-closeup-hud');
  const overlayEl = root.querySelector('#gc-overlay');
  const phasePick = root.querySelector('#gc-phase-pick');
  const phaseTear = root.querySelector('#gc-phase-tear');
  const phaseReveal = root.querySelector('#gc-phase-reveal');
  const packFanEl = root.querySelector('#gc-pack-fan');
  const targetPickerEl = root.querySelector('#gc-target-picker');
  const albumModal = root.querySelector('#gc-album-modal');
  const albumGrid = root.querySelector('#gc-album-grid');

  function getActivePool() { return GACHA_POOLS[activePoolId]; }
  function getActiveCards() { return GACHA_POOLS[activePoolId].cards; }
  function getAllCards() { return [...GACHA_POOLS.real.cards, ...GACHA_POOLS.chibi.cards]; }

  function syncStatsUI() {
    const ownedSet = playerStore.getCollectedCardIds();
    const totalOwned = getAllCards().filter(c => ownedSet.has(c.id)).length;
    root.querySelector('#gc-album-count').textContent = `卡册 ${totalOwned}/8`;
    const tickets = playerStore.getGachaTickets();
    root.querySelector('#gc-ticket-count').textContent = tickets > 0 ? `抽卡券 ×${tickets}` : '体验畅抽';
    const frontIdx = gachaScene.getFrontCardIndex();
    const frontCard = getActiveCards()[frontIdx] || getActiveCards()[0];
    root.querySelector('#gc-open-packs').textContent =
      tickets > 0
        ? `撕包抽卡（券×${tickets}）· ${frontCard.name}`
        : `开启盲盒卡包 · ${frontCard.name}`;
  }

  playerStore.onChange(syncStatsUI);

  function applyPoolTheme(poolId, withAnim = true) {
    activePoolId = poolId;
    selectedTargetCardId = 'random';
    const pool = GACHA_POOLS[poolId];
    root.dataset.pool = poolId;
    root.querySelectorAll('.gc-pool-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.pool === poolId);
    });
    gachaScene.setPool(poolId, withAnim);
    root.querySelector('#gc-pick-title').textContent = pool.packTitle;
    root.querySelector('#gc-tear-stamp').textContent = pool.packStamp;
    syncStatsUI();
    if (overlayOpen) {
      buildPackFan();
      buildTargetPicker();
      showPhase('pick');
    }
  }

  root.querySelectorAll('.gc-pool-tab').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      initAudio();
      if (btn.dataset.pool !== activePoolId) {
        applyPoolTheme(btn.dataset.pool, true);
      }
    });
  });

  function showPhase(name) {
    [phasePick, phaseTear, phaseReveal].forEach(el => el.classList.remove('active'));
    if (name === 'pick') phasePick.classList.add('active');
    if (name === 'tear') phaseTear.classList.add('active');
    if (name === 'reveal') phaseReveal.classList.add('active');
  }

  function buildTargetPicker() {
    const cards = getActiveCards();
    targetPickerEl.innerHTML = '';
    const randBtn = document.createElement('button');
    randBtn.type = 'button';
    randBtn.className = 'gc-target-chip' + (selectedTargetCardId === 'random' ? ' active' : '');
    randBtn.textContent = '随机盲盒抽取';
    randBtn.addEventListener('click', () => {
      selectedTargetCardId = 'random';
      sfx.tick?.();
      buildTargetPicker();
    });
    targetPickerEl.appendChild(randBtn);

    cards.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gc-target-chip' + (selectedTargetCardId === c.id ? ' active' : '');
      btn.textContent = c.name;
      btn.addEventListener('click', () => {
        selectedTargetCardId = c.id;
        sfx.tick?.();
        buildTargetPicker();
      });
      targetPickerEl.appendChild(btn);
    });
  }

  function pickNextCard() {
    const cards = getActiveCards();
    const ownedSet = playerStore.getCollectedCardIds();
    if (selectedTargetCardId !== 'random') {
      currentCard = cards.find(c => c.id === selectedTargetCardId) || cards[0];
    } else {
      const uncollected = cards.filter(c => !ownedSet.has(c.id));
      const pool = uncollected.length > 0 ? uncollected : cards;
      currentCard = pool[Math.floor(Math.random() * pool.length)];
    }
    isNewCard = !ownedSet.has(currentCard.id);
  }

  function buildPackFan() {
    const pool = getActivePool();
    packFanEl.innerHTML = '';
    pool.packNames.forEach((lbl, idx) => {
      const el = document.createElement('div');
      el.className = 'gc-pack-card';
      el.innerHTML = `
        <div class="gc-pack-crimp"></div>
        <div class="gc-pack-emblem">
          <svg width="56%" height="56%" viewBox="0 0 64 64">
            <circle cx="32" cy="32" r="27" fill="#FFFDF8" stroke="#2C2522" stroke-width="4.5"/>
            <polygon points="32,16 44,25 39,39 25,39 20,25" fill="#2C2522"/>
            <line x1="32" y1="16" x2="32" y2="5" stroke="#2C2522" stroke-width="3.5"/>
            <line x1="44" y1="25" x2="57" y2="21" stroke="#2C2522" stroke-width="3.5"/>
            <line x1="39" y1="39" x2="49" y2="51" stroke="#2C2522" stroke-width="3.5"/>
            <line x1="25" y1="39" x2="15" y2="51" stroke="#2C2522" stroke-width="3.5"/>
            <line x1="20" y1="25" x2="7" y2="21" stroke="#2C2522" stroke-width="3.5"/>
          </svg>
        </div>
        <div class="gc-pack-label">${lbl}</div>
        <div class="gc-pack-sheen"></div>
      `;
      el.addEventListener('mouseenter', () => sfx.pop?.(idx));
      el.addEventListener('click', () => {
        sfx.boing?.(2);
        pickNextCard();
        resetTearPack();
        showPhase('tear');
      });
      packFanEl.appendChild(el);
    });
  }

  // ==================== 虚线撕包逻辑 ====================
  const tearStrip = root.querySelector('#gc-tear-strip');
  const tearBody = root.querySelector('#gc-tear-body');
  const tearProg = root.querySelector('#gc-tear-prog');
  const tearGlow = root.querySelector('#gc-tear-glow');
  let tearing = false, tearStartX = 0, tearRatio = 0, tearDone = false, lastTearSfx = 0;

  function resetTearPack() {
    tearing = false; tearRatio = 0; tearDone = false;
    tearStrip.classList.remove('ripped');
    tearStrip.style.transform = '';
    tearBody.classList.remove('shaking', 'burst');
    tearProg.style.width = '0%';
    tearGlow.style.opacity = '0';
  }

  async function recordAndReveal(card, isNew) {
    await playerStore.consumeGachaTicket();
    await playerStore.collectItem({
      id: `card_${card.id}`,
      name: `${card.grade}·${card.name}`,
      category: 'gacha_card',
      meta: { cardId: card.id, image: card.image, grade: card.grade, moveLabel: card.moveLabel, pool: card.pool },
    });
    syncStatsUI();
    onCollectionChanged?.();
    startCardReveal(card, isNew);
  }

  function completeTear() {
    if (tearDone) return;
    tearDone = true;
    tearing = false;
    tearProg.style.width = '100%';
    tearGlow.style.opacity = '1';
    tearGlow.style.transform = 'scaleY(1.8)';
    tearStrip.classList.add('ripped');
    tearBody.classList.remove('shaking');
    sfx.tearRip?.();
    setTimeout(() => tearBody.classList.add('burst'), 150);
    setTimeout(() => {
      recordAndReveal(currentCard, isNewCard);
    }, 380);
  }

  tearStrip.addEventListener('pointerdown', (e) => {
    if (tearDone) return;
    initAudio();
    tearing = true;
    tearStartX = e.clientX;
    tearBody.classList.add('shaking');
    tearStrip.setPointerCapture?.(e.pointerId);
  });
  tearStrip.addEventListener('pointermove', (e) => {
    if (!tearing || tearDone) return;
    const dx = Math.max(0, e.clientX - tearStartX);
    const width = tearStrip.getBoundingClientRect().width || 220;
    tearRatio = Math.min(1, dx / (width * 0.72));
    tearProg.style.width = `${Math.round(tearRatio * 100)}%`;
    tearStrip.style.transform = `translate(${tearRatio * 18}px, ${-tearRatio * 8}px) rotate(${tearRatio * 7}deg)`;
    tearGlow.style.opacity = String(tearRatio * 0.95);
    const now = performance.now();
    if (now - lastTearSfx > 75 && tearRatio > 0.08) {
      lastTearSfx = now;
      sfx.tearStep?.(tearRatio);
    }
    if (tearRatio >= 0.76) completeTear();
  });
  tearStrip.addEventListener('pointerup', () => {
    if (!tearing || tearDone) return;
    tearing = false;
    tearBody.classList.remove('shaking');
    if (tearRatio > 0.42) completeTear();
    else {
      tearRatio = 0;
      tearProg.style.width = '0%';
      tearStrip.style.transform = '';
      tearGlow.style.opacity = '0';
    }
  });
  tearBody.addEventListener('click', () => { if (!tearDone) completeTear(); });
  root.querySelector('#gc-quick-tear').addEventListener('click', () => { if (!tearDone) completeTear(); });

  // ==================== 2D 脱卡射门动画 → 3D 全息真卡融合 ====================
  const shootCanvas = root.querySelector('#gc-shoot-canvas');
  const sctx = shootCanvas.getContext('2d');
  const finalCardStage = root.querySelector('#gc-final-stage');
  const finalCard3D = root.querySelector('#gc-final-card');
  const finalCardImg = root.querySelector('#gc-final-img');
  const finalCardGlare = root.querySelector('#gc-final-glare');
  const revealBadge = root.querySelector('#gc-reveal-badge');
  const revealTitle = root.querySelector('#gc-reveal-title');
  const revealNewTag = root.querySelector('#gc-new-tag');
  const revealActions = root.querySelector('#gc-reveal-actions');

  let shootRaf = null, shootStart = 0, shootEvents = {}, confettiParts = [];

  function stopShootLoop() {
    if (shootRaf) {
      cancelAnimationFrame(shootRaf);
      shootRaf = null;
    }
  }

  function spawnConfetti(isGold) {
    confettiParts = [];
    const cols = isGold
      ? ['#F6D472', '#3CB896', '#D49A3E', '#FFFDF4', '#22657A', '#F3B44B']
      : ['#C94D40', '#F4C04E', '#8FC395', '#5E9CD3', '#3A332E', '#F59B7B'];
    for (let i = 0; i < 44; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 11;
      confettiParts.push({
        x: 460, y: 500, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 5,
        w: 10 + Math.random() * 10, h: 14 + Math.random() * 12,
        rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 0.25,
        col: cols[i % cols.length], life: 1.0,
      });
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function drawStar(ctx, x, y, r, col = '#F4C04E') {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.strokeStyle = '#231F20'; ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.45;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }

  function drawCardFrameBackdrop(ctx, cx, cy, w, h, card, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const x = cx - w / 2, y = cy - h / 2;

    if (card.pool === 'real') {
      roundRectPath(ctx, x, y, w, h, 20);
      const frameGrad = ctx.createLinearGradient(x, y, x + w, y + h);
      frameGrad.addColorStop(0, '#B98738');
      frameGrad.addColorStop(0.5, '#F0CE7C');
      frameGrad.addColorStop(1, '#8D5F24');
      ctx.fillStyle = frameGrad; ctx.fill();
      ctx.lineWidth = 8; ctx.strokeStyle = '#3B2812'; ctx.stroke();

      const wx = x + 26, wy = y + 26, ww = w - 52, wh = h - 52;
      roundRectPath(ctx, wx, wy, ww, wh, 14);
      const bgGrad = ctx.createRadialGradient(cx, cy - 40, 20, cx, cy, 340);
      bgGrad.addColorStop(0, '#2A9D8F');
      bgGrad.addColorStop(0.55, '#133C55');
      bgGrad.addColorStop(1, '#0B1F2A');
      ctx.fillStyle = bgGrad; ctx.fill();
      ctx.save(); ctx.clip();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(246, 214, 114, 0.16)' : 'rgba(64, 212, 178, 0.12)';
        ctx.beginPath(); ctx.moveTo(cx, cy - 20);
        ctx.lineTo(cx + Math.cos(a) * 420, cy + Math.sin(a) * 420);
        ctx.lineTo(cx + Math.cos(a + 0.22) * 420, cy + Math.sin(a + 0.22) * 420);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      roundRectPath(ctx, wx, wy, ww, wh, 14);
      ctx.lineWidth = 5; ctx.strokeStyle = '#F2D27A'; ctx.stroke();

      for (let i = 0; i < 5; i++) {
        drawStar(ctx, cx - 72 + i * 36, wy + 52, i === 2 ? 17 : 13, '#F6D472');
      }
      roundRectPath(ctx, x + 54, y + h - 102, w - 108, 56, 12);
      ctx.fillStyle = '#14443A'; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = '#E8C46D'; ctx.stroke();
      ctx.fillStyle = '#F6D98B'; ctx.font = '900 28px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(card.name, cx, y + h - 64);
    } else {
      roundRectPath(ctx, x, y, w, h, 28);
      ctx.fillStyle = '#B83D32'; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.strokeStyle = 'rgba(72, 18, 14, 0.22)'; ctx.lineWidth = 4;
      for (let gx = x; gx < x + w; gx += 44) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke(); }
      for (let gy = y; gy < y + h; gy += 44) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke(); }
      ctx.fillStyle = '#231F20';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x + w * (0.125 + i * 0.25), y, w * 0.135, 0, Math.PI); ctx.fill(); }
      ctx.restore();
      roundRectPath(ctx, x, y, w, h, 28);
      ctx.lineWidth = 10; ctx.strokeStyle = '#231F20'; ctx.stroke();

      const wx = x + 36, wy = y + 116, ww = w - 72, wh = h - 270;
      roundRectPath(ctx, wx, wy, ww, wh, 26);
      ctx.fillStyle = '#FCF9F0'; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#A7BC74';
      ctx.beginPath(); ctx.ellipse(cx, wy + wh + 18, ww * 0.72, 118, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.restore();
      roundRectPath(ctx, wx, wy, ww, wh, 26);
      ctx.lineWidth = 8; ctx.strokeStyle = '#332C2A'; ctx.stroke();

      roundRectPath(ctx, x + w * 0.34, y + 36, w * 0.58, 52, 26);
      ctx.fillStyle = '#D5D2CD'; ctx.fill();
      roundRectPath(ctx, x + w * 0.58, y + 40, w * 0.32, 44, 22);
      ctx.fillStyle = '#231F20'; ctx.fill();
      ctx.fillStyle = '#B83D32'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(card.grade, x + w * 0.46, y + 70);
      ctx.fillStyle = '#FFFDF8'; ctx.font = 'bold 23px sans-serif';
      ctx.fillText(card.name, x + w * 0.74, y + 70);
    }
    ctx.restore();
  }

  function drawChibiBall(ctx, x, y, r, rot = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF8'; ctx.fill();
    ctx.lineWidth = Math.max(5, r * 0.16); ctx.strokeStyle = '#231F20'; ctx.stroke();
    ctx.fillStyle = '#231F20'; ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      if (i === 0) ctx.moveTo(Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44);
      else ctx.lineTo(Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44);
    }
    ctx.closePath(); ctx.fill();
    ctx.lineWidth = Math.max(3.5, r * 0.11);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42);
      ctx.lineTo(Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94); ctx.stroke();
    }
    ctx.restore();
  }

  function drawChibiPlayer(ctx, opts) {
    const { x, y, scale = 1, rot = 0, kickLeg = 0, supportLeg = 0, armL = 0, armR = 0, mouth = 'fierce' } = opts;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(scale, scale);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const ink = '#231F20';

    ctx.save(); ctx.translate(-18, 48); ctx.rotate(supportLeg);
    ctx.fillStyle = '#4B4847'; ctx.strokeStyle = ink; ctx.lineWidth = 8;
    roundRectPath(ctx, -16, 0, 32, 46, 15); ctx.fill(); ctx.stroke(); ctx.restore();

    ctx.save(); ctx.translate(22, 46); ctx.rotate(kickLeg);
    ctx.fillStyle = '#F7D2AE'; ctx.strokeStyle = ink; ctx.lineWidth = 8;
    roundRectPath(ctx, -15, -4, 30, 34, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4B4847'; roundRectPath(ctx, -17, 22, 36, 28, 14); ctx.fill(); ctx.stroke(); ctx.restore();

    ctx.save(); ctx.translate(-44, 6); ctx.rotate(armL);
    ctx.fillStyle = '#C04238'; ctx.strokeStyle = ink; ctx.lineWidth = 8;
    roundRectPath(ctx, -15, -10, 28, 34, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F7D2AE'; ctx.beginPath(); ctx.arc(0, 28, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();

    ctx.fillStyle = '#C04238'; ctx.strokeStyle = ink; ctx.lineWidth = 9;
    roundRectPath(ctx, -44, -12, 88, 74, 26); ctx.fill(); ctx.stroke();

    ctx.save(); ctx.translate(44, 6); ctx.rotate(armR);
    ctx.fillStyle = '#C04238'; ctx.strokeStyle = ink; ctx.lineWidth = 8;
    roundRectPath(ctx, -13, -10, 28, 34, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F7D2AE'; ctx.beginPath(); ctx.arc(2, 28, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();

    ctx.save(); ctx.translate(0, -56);
    ctx.fillStyle = '#F7D2AE'; ctx.strokeStyle = ink; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(-62, 12, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(62, 12, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#F9D6B4'; ctx.beginPath(); ctx.ellipse(0, 8, 60, 50, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(238, 146, 118, 0.52)';
    ctx.beginPath(); ctx.ellipse(-38, 22, 14, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(38, 22, 14, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3B3938'; ctx.strokeStyle = ink; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(0, -6, 63, Math.PI * 0.94, Math.PI * 2.06);
    ctx.lineTo(54, 4); ctx.quadraticCurveTo(38, -14, 24, -4); ctx.quadraticCurveTo(10, -20, -4, -6);
    ctx.quadraticCurveTo(-20, -20, -34, -4); ctx.quadraticCurveTo(-48, -12, -56, 4); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath(); ctx.ellipse(-22, 14, 11, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(22, 14, 11, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath(); ctx.arc(-26, 9, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(18, 9, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-34, -4); ctx.lineTo(-14, 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, -4); ctx.lineTo(14, 2); ctx.stroke();
    if (mouth === 'shout') {
      ctx.fillStyle = '#B84A3E'; ctx.beginPath(); ctx.ellipse(0, 32, 12, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (mouth === 'o') {
      ctx.fillStyle = '#F29D80'; ctx.beginPath(); ctx.arc(0, 32, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      ctx.strokeStyle = '#A85C3A'; ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.moveTo(-9, 34); ctx.quadraticCurveTo(0, 23, 9, 34); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function renderShootFrame(card, t) {
    const W = shootCanvas.width, H = shootCanvas.height;
    const cx = W / 2, cy = H / 2;
    sctx.clearRect(0, 0, W, H);

    if (t >= 0.12 && !shootEvents.pop) { shootEvents.pop = true; sfx.boing?.(2); }
    if (t >= 1.24 && !shootEvents.kick) { shootEvents.kick = true; sfx.kick?.(); sfx.whoosh?.(); }
    if (t >= 2.15 && !shootEvents.merge) { shootEvents.merge = true; sfx.sparkle?.(); }
    if (t >= 2.58 && !shootEvents.done) {
      shootEvents.done = true;
      sfx.fanfare?.();
      spawnConfetti(card.pool === 'real');
      finalCardStage.classList.add('visible');
      setTimeout(() => revealBadge.classList.add('visible'), 90);
      setTimeout(() => revealActions.classList.add('visible'), 180);
    }

    if (t < 2.66) {
      let frameScale = 1, frameAlpha = 1;
      if (t < 0.34) frameScale = 0.5 + 0.5 * easeOutBack(t / 0.34);
      else if (t < 2.08) {
        const p = Math.min(1, (t - 0.34) / 0.32);
        frameScale = 1 - p * 0.14; frameAlpha = 1 - p * 0.42;
      } else {
        const p = Math.min(1, (t - 2.08) / 0.45);
        frameScale = 0.86 + easeOutBack(p) * 0.14; frameAlpha = 0.58 + p * 0.42;
      }
      sctx.save(); sctx.translate(cx, cy); sctx.scale(frameScale, frameScale);
      drawCardFrameBackdrop(sctx, 0, 0, 446, 612, card, frameAlpha);
      sctx.restore();
    }

    if (t < 2.60) {
      const popP = Math.min(1, Math.max(0, (t - 0.12) / 0.40));
      const mergeP = Math.min(1, Math.max(0, (t - 2.10) / 0.44));
      const baseScale = (0.55 + easeOutBack(popP) * 0.72) * (1 - mergeP * 0.32);

      let shakeX = 0, shakeY = 0;
      if (t > 1.24 && t < 1.50) {
        const k = 1 - (t - 1.24) / 0.26;
        shakeX = Math.sin(t * 95) * 14 * k; shakeY = Math.cos(t * 82) * 10 * k;
      }

      sctx.save();
      sctx.translate(shakeX, shakeY);
      sctx.globalAlpha = 1 - Math.max(0, (mergeP - 0.65) / 0.35);

      const actT = Math.max(0, Math.min(1, (t - 0.46) / 1.60));
      const streakCol = card.pool === 'real' ? '#F6D472' : '#C94D40';

      if (card.animType === 'bicycle_kick') {
        let bx, by, brot = t * 5;
        if (actT < 0.50) {
          const k = actT / 0.50;
          bx = cx + 150 - k * 105; by = cy + 120 - Math.sin(k * Math.PI * 0.85) * 310;
        } else {
          const k = (actT - 0.50) / 0.50;
          bx = cx + 45 + k * 250; by = cy - 170 + k * k * 285; brot = t * 18;
        }
        const jumpArc = Math.sin(Math.min(1, actT * 1.15) * Math.PI);
        const flipRot = actT < 0.2 ? -actT * 1.2 : Math.min(2.65, 0.24 + (actT - 0.2) * 5.2);
        if (actT > 0.48) {
          sctx.save(); sctx.strokeStyle = streakCol; sctx.lineWidth = 10; sctx.lineCap = 'round';
          for (let i = 0; i < 3; i++) {
            sctx.beginPath(); sctx.arc(cx + 20, cy - 30, 145 + i * 24, -1.25, -0.15); sctx.stroke();
          }
          drawStar(sctx, cx + 48, cy - 160, 26, '#F4C04E'); sctx.restore();
        }
        drawChibiPlayer(sctx, {
          x: cx - 90 + actT * 55, y: cy + 75 - jumpArc * 165, scale: baseScale, rot: -flipRot,
          kickLeg: actT > 0.45 ? -1.45 : -0.35, supportLeg: 0.6, armL: -0.9, armR: 1.1, mouth: actT > 0.42 ? 'o' : 'fierce',
        });
        drawChibiBall(sctx, bx, by, 54, brot);
      } else if (card.animType === 'blast_45') {
        const windup = Math.min(1, actT / 0.48);
        const strike = Math.max(0, (actT - 0.48) / 0.52);
        const bx = cx - 25 + strike * 265, by = cy + 125 - strike * 265;
        if (strike > 0.02) {
          sctx.save();
          const grad = sctx.createLinearGradient(cx - 20, cy + 110, bx, by);
          grad.addColorStop(0, '#F58529'); grad.addColorStop(0.55, streakCol); grad.addColorStop(1, '#F6C957');
          sctx.fillStyle = grad; sctx.strokeStyle = '#231F20'; sctx.lineWidth = 7;
          sctx.beginPath(); sctx.moveTo(cx - 32, cy + 108); sctx.lineTo(bx - 42, by - 16); sctx.lineTo(bx + 12, by + 38); sctx.closePath();
          sctx.fill(); sctx.stroke();
          drawStar(sctx, bx - 95, by + 30, 24, '#F4C04E'); sctx.restore();
        }
        drawChibiPlayer(sctx, {
          x: cx - 135 + windup * 40 + (strike > 0 ? 18 : 0), y: cy + 68 - Math.sin(windup * Math.PI) * 28,
          scale: baseScale, rot: strike > 0 ? -0.22 : 0.14 * windup,
          kickLeg: strike > 0 ? -1.35 : 0.65 * windup, supportLeg: 0.35, armL: 0.8, armR: -1.1, mouth: 'fierce',
        });
        drawChibiBall(sctx, bx, by, 56 + strike * 10, t * (strike > 0 ? 20 : 4));
      } else if (card.animType === 'goal_frame') {
        const charge = Math.min(1, actT / 0.48);
        const blast = Math.max(0, (actT - 0.48) / 0.52);
        drawChibiPlayer(sctx, {
          x: cx - 40 + charge * 25, y: cy - 35 + charge * 30, scale: baseScale * (0.72 + charge * 0.24),
          rot: blast > 0 ? -0.14 : Math.sin(t * 16) * 0.08, kickLeg: blast > 0 ? -1.15 : Math.sin(t * 18) * 0.5,
          supportLeg: -0.25, armL: -0.7, armR: 0.9, mouth: 'shout',
        });
        sctx.save(); sctx.strokeStyle = '#231F20'; sctx.lineWidth = 10; sctx.fillStyle = '#F7F5EE';
        sctx.beginPath();
        sctx.moveTo(cx - 250, cy + 250); sctx.lineTo(cx - 210, cy - 230); sctx.lineTo(cx + 220, cy - 210);
        sctx.lineTo(cx + 195, cy + 230); sctx.lineTo(cx + 158, cy + 230); sctx.lineTo(cx + 180, cy - 172);
        sctx.lineTo(cx - 175, cy - 190); sctx.lineTo(cx - 208, cy + 250); sctx.closePath();
        sctx.fill(); sctx.stroke(); sctx.restore();
        const br = 36 + blast * 110;
        drawChibiBall(sctx, cx + 10 + blast * 72, cy + 68 + blast * 24, br, t * (blast > 0 ? 16 : 3));
      } else {
        const run = Math.min(1, actT / 0.46);
        const kick = Math.max(0, (actT - 0.46) / 0.54);
        const px = cx - 150 + run * 115, py = cy + 52 - Math.abs(Math.sin(run * Math.PI * 3)) * 24;
        const bx = cx + 38 + kick * 260, by = cy + 125 - kick * 42;
        if (kick > 0.02) {
          sctx.save(); sctx.strokeStyle = streakCol; sctx.lineWidth = 9; sctx.lineCap = 'round';
          sctx.beginPath(); sctx.moveTo(px + 20, py + 72); sctx.quadraticCurveTo((px + bx) / 2, py + 112, bx - 52, by + 12); sctx.stroke();
          drawStar(sctx, cx + 65, cy + 62, 24, '#F4C04E'); sctx.restore();
        }
        drawChibiPlayer(sctx, {
          x: px, y: py, scale: baseScale, rot: kick > 0 ? -0.18 : 0.1 * Math.sin(run * 18),
          kickLeg: kick > 0 ? -1.2 : Math.sin(run * 18) * 0.55, supportLeg: -0.3, armL: 0.7, armR: -0.95, mouth: 'fierce',
        });
        drawChibiBall(sctx, bx, by, 58, t * (kick > 0 ? 18 : 3));
      }

      if (t >= 2.08 && t < 2.62) {
        const fp = (t - 2.08) / 0.54;
        sctx.save();
        sctx.globalAlpha = Math.sin(fp * Math.PI) * 0.92;
        const grad = sctx.createRadialGradient(cx, cy, 10, cx, cy, 310 * fp + 60);
        grad.addColorStop(0, '#FFFDF2');
        grad.addColorStop(0.55, card.pool === 'real' ? 'rgba(69, 181, 155, 0.72)' : 'rgba(246, 201, 87, 0.75)');
        grad.addColorStop(1, 'rgba(246, 201, 87, 0)');
        sctx.fillStyle = grad; sctx.beginPath(); sctx.arc(cx, cy, 360, 0, Math.PI * 2); sctx.fill();
        sctx.restore();
      }
      sctx.restore();
    }

    confettiParts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.28; p.vx *= 0.985; p.rot += p.vrot;
      p.life = Math.max(0, p.life - 0.011);
      if (p.life > 0.01) {
        sctx.save(); sctx.globalAlpha = Math.min(1, p.life * 1.4);
        sctx.translate(p.x, p.y); sctx.rotate(p.rot); sctx.fillStyle = p.col;
        sctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); sctx.restore();
      }
    });
  }

  function startCardReveal(card, isNew, instant = false) {
    stopShootLoop();
    currentCard = card;
    cardFlownToBag = false;
    if (collectBagBtn) collectBagBtn.textContent = '✨ 收入小背包';
    finalCardStage.style.opacity = '';
    showPhase('reveal');

    finalCardImg.src = card.image;
    finalCardStage.classList.remove('visible');
    finalCard3D.style.transform = 'rotateX(0deg) rotateY(0deg)';
    revealBadge.classList.remove('visible');
    revealActions.classList.remove('visible');
    revealTitle.textContent = `${card.grade} · ${card.name}（${card.moveLabel}）`;
    revealNewTag.style.display = isNew ? 'inline-block' : 'none';

    if (instant) {
      sctx.clearRect(0, 0, shootCanvas.width, shootCanvas.height);
      finalCardStage.classList.add('visible');
      revealBadge.classList.add('visible');
      revealActions.classList.add('visible');
      return;
    }

    shootStart = performance.now();
    shootEvents = { pop: false, kick: false, merge: false, done: false };
    confettiParts = [];

    function loop(now) {
      const t = (now - shootStart) / 1000;
      renderShootFrame(card, t);
      if (t < 4.4 || confettiParts.some(p => p.life > 0.02)) {
        shootRaf = requestAnimationFrame(loop);
      }
    }
    shootRaf = requestAnimationFrame(loop);
  }

  finalCardStage.addEventListener('pointermove', (e) => {
    const rect = finalCard3D.getBoundingClientRect();
    if (!rect.width) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    const rx = clamp(-ny * 15, -16, 16);
    const ry = clamp(nx * 17, -17, 17);
    finalCard3D.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) scale(1.03)`;
    if (activePoolId === 'real') {
      finalCardGlare.style.background = `linear-gradient(${115 + nx * 45}deg, rgba(255,232,148,0.38) 0%, rgba(72,224,184,0.28) ${48 + ny * 20}%, rgba(255,255,255,0) 80%)`;
    } else {
      finalCardGlare.style.background = `radial-gradient(circle at ${50 + nx * 35}% ${50 + ny * 35}%, rgba(255,252,232,0.42) 0%, rgba(255,255,255,0) 60%)`;
    }
  });
  finalCardStage.addEventListener('pointerleave', () => {
    finalCard3D.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
  });

  // ==================== 卡册图鉴 ====================
  function renderAlbum() {
    const ownedSet = playerStore.getCollectedCardIds();
    const cards = getAllCards();
    albumGrid.innerHTML = '';
    cards.forEach((card) => {
      const unlocked = ownedSet.has(card.id);
      const slot = document.createElement('div');
      slot.className = 'gc-album-slot' + (unlocked ? '' : ' locked');
      slot.innerHTML = `
        <img src="${card.image}" alt="${card.name}" />
        <div class="gc-album-name">${card.pool === 'real' ? '★ ' : ''}${card.name}</div>
        ${unlocked ? '' : '<div class="gc-lock-mark">点此试看</div>'}
      `;
      slot.addEventListener('click', async () => {
        albumModal.classList.remove('visible');
        if (card.pool !== activePoolId) applyPoolTheme(card.pool, false);
        overlayOpen = true;
        overlayEl.classList.add('visible');
        closeupHud.classList.remove('visible');
        await recordAndReveal(card, !unlocked);
      });
      albumGrid.appendChild(slot);
    });
  }

  // ==================== 按钮事件绑定 ====================
  // 阻断 HUD 按钮区域向 3D 画布穿透 pointerdown，彻底避免误触发卡台拖拽/误打开卡包
  [closeupHud.querySelector('.gacha-closeup-top'), closeupHud.querySelector('.gacha-closeup-bottom')].forEach((el) => {
    el?.addEventListener('pointerdown', (e) => e.stopPropagation());
  });

  root.querySelector('#gc-btn-back-roam').addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    overlayOpen = false;
    stopShootLoop();
    overlayEl.classList.remove('visible');
    albumModal.classList.remove('visible');
    setCloseupVisible(false);
    onExitCloseup?.();
  });
  root.querySelector('#gc-spin-left').addEventListener('click', (e) => {
    e.stopPropagation();
    initAudio();
    gachaScene.stepCarousel(1);
    setTimeout(syncStatsUI, 260);
  });
  root.querySelector('#gc-spin-right').addEventListener('click', (e) => {
    e.stopPropagation();
    initAudio();
    gachaScene.stepCarousel(-1);
    setTimeout(syncStatsUI, 260);
  });
  root.querySelector('#gc-open-packs').addEventListener('click', (e) => {
    e.stopPropagation();
    openPackOverlay();
  });
  function setRevealContentHidden(hidden) {
    const val = hidden ? '0' : '';
    finalCardStage.style.opacity = val;
    revealBadge.style.opacity = val;
    revealActions.style.opacity = val;
  }

  function playCurrentCardToBag(afterFn = null, { holdForever = false } = {}) {
    if (!currentCard || !onCollectCardShowcase || cardFlownToBag) {
      if (afterFn) afterFn();
      return;
    }
    cardFlownToBag = true;
    const rect = finalCard3D.getBoundingClientRect();
    const sx = rect.width > 10 ? rect.left + rect.width / 2 : window.innerWidth * 0.5;
    const sy = rect.height > 10 ? rect.top + rect.height / 2 : window.innerHeight * 0.44;
    setRevealContentHidden(true);
    onCollectCardShowcase({
      card: currentCard,
      startScreenX: sx,
      startScreenY: sy,
      holdForever,
      onComplete: () => {
        setRevealContentHidden(false);
        if (collectBagBtn) collectBagBtn.textContent = '已收入小背包 ✓';
        if (afterFn) afterFn();
      },
    });
  }

  root.querySelector('#gc-collect-bag').addEventListener('click', (e) => {
    e.stopPropagation();
    playCurrentCardToBag();
  });
  root.querySelector('#gc-close-ov').addEventListener('click', (e) => {
    e.stopPropagation();
    if (phaseReveal.classList.contains('active') && !cardFlownToBag && finalCardStage.classList.contains('visible')) {
      playCurrentCardToBag(() => closePackOverlay());
    } else {
      closePackOverlay();
    }
  });
  root.querySelector('#gc-draw-again').addEventListener('click', (e) => {
    e.stopPropagation();
    const goNext = () => {
      stopShootLoop();
      sfx.boing?.(1);
      buildPackFan();
      buildTargetPicker();
      showPhase('pick');
    };
    if (!cardFlownToBag && finalCardStage.classList.contains('visible')) {
      playCurrentCardToBag(goNext);
    } else {
      goNext();
    }
  });
  root.querySelector('#gc-replay-shoot').addEventListener('click', (e) => {
    e.stopPropagation();
    if (currentCard) startCardReveal(currentCard, false);
  });
  root.querySelector('#gc-next-card').addEventListener('click', async (e) => {
    e.stopPropagation();
    const cards = getActiveCards();
    const idx = cards.findIndex(c => c.id === currentCard?.id);
    const next = cards[(idx + 1) % cards.length];
    const ownedSet = playerStore.getCollectedCardIds();
    await recordAndReveal(next, !ownedSet.has(next.id));
  });
  root.querySelector('#gc-btn-album').addEventListener('click', (e) => {
    e.stopPropagation();
    initAudio();
    sfx.pop?.(1);
    renderAlbum();
    albumModal.classList.add('visible');
  });
  root.querySelector('#gc-close-album').addEventListener('click', (e) => {
    e.stopPropagation();
    albumModal.classList.remove('visible');
    sfx.pop?.(0);
  });
  albumModal.addEventListener('click', (e) => {
    if (e.target === albumModal) albumModal.classList.remove('visible');
  });

  function setCloseupVisible(flag) {
    closeupVisible = flag;
    syncStatsUI();
    closeupHud.classList.toggle('visible', flag && !overlayOpen);
  }

  function openPackOverlay(poolId = null) {
    initAudio();
    if (poolId && poolId !== activePoolId) applyPoolTheme(poolId, false);
    overlayOpen = true;
    closeupHud.classList.remove('visible');
    overlayEl.classList.add('visible');
    sfx.boing?.(2);
    buildPackFan();
    buildTargetPicker();
    showPhase('pick');
  }

  function closePackOverlay() {
    overlayOpen = false;
    stopShootLoop();
    overlayEl.classList.remove('visible');
    if (closeupVisible) closeupHud.classList.add('visible');
    sfx.pop?.(0);
  }

  syncStatsUI();

  return {
    setCloseupVisible,
    openPackOverlay,
    closePackOverlay,
    syncStatsUI,
    isOverlayOpen: () => overlayOpen || albumModal.classList.contains('visible'),
    isCloseupVisible: () => closeupVisible,
    // 供实机视觉自查 (?qa=...) 快速定格验证卡包与真卡特写
    openRevealForQA(cardId = 'real_lyu_gold') {
      const all = getAllCards();
      const card = all.find(c => c.id === cardId) || all[0];
      applyPoolTheme(card.pool, false);
      overlayOpen = true;
      closeupHud.classList.remove('visible');
      overlayEl.classList.add('visible');
      startCardReveal(card, true, true);
    },
    playCollectForQA(cardId = 'real_lyu_gold') {
      const all = getAllCards();
      const card = all.find(c => c.id === cardId) || all[0];
      applyPoolTheme(card.pool, false);
      overlayOpen = true;
      closeupHud.classList.remove('visible');
      overlayEl.classList.add('visible');
      startCardReveal(card, true, true);
      playCurrentCardToBag(null, { holdForever: true });
    },
  };
}
