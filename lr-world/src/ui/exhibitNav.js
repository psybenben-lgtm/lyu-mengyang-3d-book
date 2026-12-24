// ============================================================================
// 04 远征列车近景聚焦左右站台切换器（exhibitNav.js）
// 当进入某一个 04 事件点位「聚焦隔离模式」后显示左右上一站 / 下一站切换与退出聚焦按钮
// ============================================================================
import { FONT } from '../textures.js';
import { sfx } from '../audio.js';

export const ZONE04_ORDER = [
  { id: 'recruit', short: '2017 招募' },
  { id: 'star_cup', short: '2018 星空杯' },
  { id: 'italy_flip', short: '06 意大利' },
  { id: 'lamasia_2026', short: '06 拉玛西亚' },
  { id: 'pitch', short: '09 Brava' },
  { id: 'espanyol_2026', short: '09 西班牙人' },
  { id: 'porta_festa', short: '10 日本双冠' },
  { id: 'surf_cup', short: '11 冲浪杯' },
];

export function createExhibitNavUI({ onSelectStation, onExitFocus } = {}) {
  const style = document.createElement('style');
  style.textContent = `
    .exhibit-nav-layer {
      position: fixed;
      inset: 0;
      z-index: 31;
      pointer-events: none;
      font-family: ${FONT};
    }
    .exhibit-nav-btn {
      position: fixed;
      top: 52%;
      transform: translateY(-50%) scale(0.94);
      pointer-events: none;
      opacity: 0;
      visibility: hidden;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      border-radius: 999px;
      background: rgba(255, 250, 236, 0.94);
      border: 2.4px solid #3A322C;
      box-shadow: 0 3.5px 0 #3A322C, 0 10px 24px rgba(42, 34, 24, 0.16);
      color: #2B2825;
      font-family: ${FONT};
      font-size: 13.5px;
      font-weight: 800;
      cursor: pointer;
      transition: opacity 0.2s ease, transform 0.2s ease, visibility 0.2s ease;
    }
    .exhibit-nav-btn.visible {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: translateY(-50%) scale(1);
    }
    .exhibit-nav-btn:hover {
      background: #FFE596;
      transform: translateY(-50%) scale(1.04);
    }
    .exhibit-nav-btn:active {
      transform: translateY(calc(-50% + 1px)) scale(0.98);
      box-shadow: 0 1.5px 0 #3A322C;
    }
    .exhibit-nav-prev { left: max(18px, env(safe-area-inset-left, 18px)); }
    .exhibit-nav-next { right: max(18px, env(safe-area-inset-right, 18px)); }

    .exhibit-nav-exit {
      position: fixed;
      bottom: 70px;
      left: 50%;
      transform: translateX(-50%) translateY(8px);
      pointer-events: none;
      opacity: 0;
      visibility: hidden;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 15px;
      border-radius: 999px;
      background: rgba(58, 50, 44, 0.86);
      border: 1.5px solid rgba(255, 247, 226, 0.45);
      color: #FFFDF7;
      font-family: ${FONT};
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 6px 16px rgba(32, 26, 20, 0.22);
      transition: opacity 0.2s ease, transform 0.2s ease, visibility 0.2s ease;
    }
    .exhibit-nav-exit.visible {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: translateX(-50%) translateY(0);
    }
    .exhibit-nav-exit:hover {
      background: #2B2825;
    }
    @media (max-width: 720px) {
      .exhibit-nav-btn {
        top: auto;
        bottom: 112px;
        transform: translateY(0) scale(0.92);
        padding: 8px 13px;
        font-size: 12.5px;
      }
      .exhibit-nav-btn.visible,
      .exhibit-nav-btn:hover { transform: translateY(0) scale(1); }
    }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'exhibit-nav-layer';
  root.innerHTML = `
    <button type="button" class="exhibit-nav-btn exhibit-nav-prev" id="exhibit-nav-prev" aria-label="上一站"></button>
    <button type="button" class="exhibit-nav-btn exhibit-nav-next" id="exhibit-nav-next" aria-label="下一站"></button>
    <button type="button" class="exhibit-nav-exit" id="exhibit-nav-exit">✕ 退出聚焦 · 返回全园视角</button>
  `;
  root.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) e.stopPropagation();
  });
  document.body.appendChild(root);

  const prevBtn = root.querySelector('#exhibit-nav-prev');
  const nextBtn = root.querySelector('#exhibit-nav-next');
  const exitBtn = root.querySelector('#exhibit-nav-exit');

  let currentZone04Id = null;

  function step(delta) {
    if (!currentZone04Id) return;
    const idx = ZONE04_ORDER.findIndex((x) => x.id === currentZone04Id);
    if (idx < 0) return;
    const nextIdx = (idx + delta + ZONE04_ORDER.length) % ZONE04_ORDER.length;
    sfx.pop?.(1);
    onSelectStation?.(ZONE04_ORDER[nextIdx].id);
  }

  prevBtn.addEventListener('click', (e) => { e.stopPropagation(); step(-1); });
  nextBtn.addEventListener('click', (e) => { e.stopPropagation(); step(1); });
  exitBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    onExitFocus?.();
  });

  return {
    update({ visible = false, focusedId = null } = {}) {
      const idx = ZONE04_ORDER.findIndex((x) => x.id === focusedId);
      const showSwitchers = Boolean(visible && idx >= 0);
      const showExit = Boolean(visible && focusedId);
      currentZone04Id = showSwitchers ? focusedId : null;
      if (showSwitchers) {
        const prevItem = ZONE04_ORDER[(idx - 1 + ZONE04_ORDER.length) % ZONE04_ORDER.length];
        const nextItem = ZONE04_ORDER[(idx + 1) % ZONE04_ORDER.length];
        prevBtn.textContent = `‹ ${prevItem.short}`;
        nextBtn.textContent = `${nextItem.short} ›`;
      }
      prevBtn.classList.toggle('visible', showSwitchers);
      nextBtn.classList.toggle('visible', showSwitchers);
      exitBtn.classList.toggle('visible', showExit);
    },
    step,
  };
}
