// ============================================================================
// 展区近景实时点亮进度条（exhibitRewardHUD.js · 清晰黑体版）
// 设计原则：
//   - 仅在聚焦具体可收集展区时出现（停靠在左上角「展区说明」下方，不遮挡标题与主场景）
//   - 2034杯：显示 6 个年份点（21..26）与收集数 X/6 张，支持点击切年探索未集年份
//   - 单事件展区：未收集显示待点亮胶囊，点亮瞬间高亮反馈；已收集时极简静默不打扰
// ============================================================================

import { sfx } from '../audio.js';
import {
  CUP2034_YEAR_TASKS,
  getExplorationTask,
  getStageTaskId,
} from '../services/rewardTasks.js';

const UI_FONT = '"PingFang SC", "Microsoft YaHei UI", "Hiragino Sans GB", "Noto Sans SC", system-ui, -apple-system, sans-serif';

export function createExhibitRewardHUD({ playerStore, onSelectCupYear } = {}) {
  const style = document.createElement('style');
  style.textContent = `
    .ex-reward-hud {
      position: fixed;
      top: 260px;
      left: max(16px, env(safe-area-inset-left, 16px));
      transform: translateY(-6px);
      z-index: 33;
      font-family: ${UI_FONT};
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.22s ease, transform 0.22s ease, visibility 0.22s ease;
    }
    .ex-reward-hud.visible {
      opacity: 1;
      visibility: visible;
      transform: translateY(0);
    }
    .ex-reward-pill {
      pointer-events: auto;
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 8px;
      max-width: 248px;
      padding: 8px 11px;
      border-radius: 16px;
      background: rgba(255, 251, 242, 0.96);
      border: 2px solid #DFD3BC;
      color: #3A322C;
      font-size: 12.5px;
      font-weight: 700;
      box-shadow: 0 6px 18px rgba(45, 36, 24, 0.14);
      backdrop-filter: blur(8px);
    }
    .ex-reward-pill.single-pill {
      max-width: 310px;
      border-radius: 999px;
      padding: 6px 12px;
      white-space: nowrap;
    }
    .ex-reward-pill.quiet-done {
      background: rgba(255, 251, 242, 0.78);
      border-color: rgba(210, 198, 174, 0.8);
      color: #6E6459;
      padding: 4px 10px;
      font-size: 11.5px;
      box-shadow: 0 3px 10px rgba(45, 36, 24, 0.08);
    }
    .ex-reward-pill.just-lit {
      border-color: #E09822;
      background: linear-gradient(135deg, #FFFBF0 0%, #FCECC4 100%);
      animation: exPillPop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    @keyframes exPillPop {
      0% { transform: scale(0.92); }
      45% { transform: scale(1.08); }
      100% { transform: scale(1); }
    }
    .ex-cup-dots {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
      width: 100%;
    }
    .ex-cup-chip {
      border: 1.5px solid #D8CCB6;
      background: #F7F1E3;
      color: #7D7166;
      border-radius: 999px;
      padding: 2px 7px;
      font-family: ${UI_FONT};
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 2px;
      transition: transform 0.14s ease, background 0.14s ease, border-color 0.14s ease;
    }
    .ex-cup-chip:hover { transform: translateY(-1px); }
    .ex-cup-chip.active {
      border-color: #B63E26;
      box-shadow: 0 0 0 1.5px rgba(182, 62, 38, 0.22);
    }
    .ex-cup-chip.lit {
      background: #F7E8C3;
      border-color: #DFA93E;
      color: #6B440E;
    }
    .ex-cup-chip.just-lit {
      animation: exChipBurst 0.65s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    @keyframes exChipBurst {
      0% { transform: scale(1); }
      45% { transform: scale(1.24); background: #FFE08A; }
      100% { transform: scale(1); }
    }
    .ex-cup-count {
      padding: 2px 8px;
      border-radius: 999px;
      background: #F7E8C3;
      color: #6E4812;
      font-size: 11.5px;
      font-weight: 700;
    }
    .ex-single-star {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #EFE7D6;
      color: #8E7F6E;
      font-size: 11px;
    }
    .ex-single-star.lit {
      background: #F6C84C;
      color: #5A3A0E;
    }
    @media (max-width: 720px) {
      .ex-reward-hud {
        top: 214px;
        max-width: calc(100vw - 24px);
      }
      .ex-reward-pill {
        gap: 5px;
        padding: 6px 9px;
        font-size: 11px;
      }
      .ex-cup-chip { padding: 2px 5px; font-size: 10.5px; }
    }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'ex-reward-hud';
  root.id = 'exhibit-reward-hud';
  root.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) e.stopPropagation();
  });
  document.body.appendChild(root);

  let curStageId = null;
  let curVisible = false;
  let curCupIdx = 0;
  let pulsingTaskId = null;
  let pulseTimer = null;

  function render() {
    if (!curVisible || !curStageId) {
      root.classList.remove('visible');
      return;
    }

    if (curStageId === 'cup2034') {
      const doneCount = CUP2034_YEAR_TASKS.filter((t) => playerStore.hasGranted(t.id)).length;
      const allDone = doneCount >= CUP2034_YEAR_TASKS.length;
      const justLitCup = pulsingTaskId && pulsingTaskId.startsWith('cup2034_');

      if (allDone && !justLitCup) {
        root.innerHTML = `
          <div class="ex-reward-pill single-pill quiet-done">
            <span>2034杯 · ${doneCount}/${CUP2034_YEAR_TASKS.length} 已集齐</span>
          </div>
        `;
      } else {
        const chipsHtml = CUP2034_YEAR_TASKS.map((t, idx) => {
          const lit = playerStore.hasGranted(t.id);
          const isCur = idx === curCupIdx;
          const burst = pulsingTaskId === t.id;
          const shortYr = String(t.year).slice(-2);
          return `<button type="button" class="ex-cup-chip${lit ? ' lit' : ''}${isCur ? ' active' : ''}${burst ? ' just-lit' : ''}" data-cup-idx="${idx}" title="${t.year}年赛历">${lit ? '★' : '☆'} ${shortYr}</button>`;
        }).join('');
        root.innerHTML = `
          <div class="ex-reward-pill${justLitCup ? ' just-lit' : ''}">
            <div style="display:flex;align-items:center;justify-content:space-between;width:100%;gap:8px;">
              <span>2034杯点亮</span>
              <span class="ex-cup-count">${doneCount}/${CUP2034_YEAR_TASKS.length} 张</span>
            </div>
            <div class="ex-cup-dots">${chipsHtml}</div>
          </div>
        `;
        root.querySelectorAll('[data-cup-idx]').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = Number(btn.dataset.cupIdx);
            if (!Number.isNaN(idx)) {
              sfx.pop?.(1);
              onSelectCupYear?.(idx);
            }
          });
        });
      }
      root.classList.add('visible');
      return;
    }

    const taskId = getStageTaskId(curStageId);
    const task = taskId ? getExplorationTask(taskId) : null;
    if (!task) {
      root.classList.remove('visible');
      return;
    }

    const lit = playerStore.hasGranted(taskId);
    const justLit = pulsingTaskId === taskId;

    if (lit && !justLit) {
      root.innerHTML = `
        <div class="ex-reward-pill single-pill quiet-done">
          <span class="ex-single-star lit" style="width:16px;height:16px;font-size:10px;">✓</span>
          <span>${task.shortLabel} · 已点亮</span>
        </div>
      `;
    } else if (justLit) {
      root.innerHTML = `
        <div class="ex-reward-pill single-pill just-lit">
          <span class="ex-single-star lit">★</span>
          <span>${task.shortLabel} · 抽卡券 +${task.reward} 张</span>
        </div>
      `;
    } else {
      root.innerHTML = `
        <div class="ex-reward-pill single-pill">
          <span class="ex-single-star">☆</span>
          <span>${task.shortLabel} · 互动赠 ${task.reward} 张</span>
        </div>
      `;
    }
    root.classList.add('visible');
  }

  function sync({ stageId = null, visible = false, cupYearIndex = 0 } = {}) {
    const changed =
      curStageId !== stageId ||
      curVisible !== visible ||
      curCupIdx !== cupYearIndex;
    curStageId = stageId;
    curVisible = visible;
    curCupIdx = cupYearIndex;
    if (changed) render();
  }

  function pulseLit(taskId) {
    pulsingTaskId = taskId;
    if (pulseTimer) clearTimeout(pulseTimer);
    render();
    pulseTimer = setTimeout(() => {
      pulsingTaskId = null;
      render();
    }, 2400);
  }

  playerStore.onChange?.(() => {
    if (curVisible) render();
  });

  return {
    sync,
    pulseLit,
    refresh: render,
  };
}
