// ============================================================================
// 首次入园欢迎指引（onboardingGuide.js · 极简清晰版）
// 设计原则：
//   - 清晰易读的现代黑体排版（UI_FONT），短句、留白、无术语堆砌
//   - 3 步轻盈指引，读完赠 5 张抽卡券
// ============================================================================

import { sfx } from '../audio.js';
import { ONBOARDING_TASK } from '../services/rewardTasks.js';

const UI_FONT = '"PingFang SC", "Microsoft YaHei UI", "Hiragino Sans GB", "Noto Sans SC", system-ui, -apple-system, sans-serif';

const STEPS = [
  {
    tag: '入园欢迎',
    title: '欢迎来到小将十周年探索乐园！',
    desc: '这里藏着许多属于我们的共同回忆，点击、探索、开启这场十周年回忆之旅吧！',
  },
  {
    tag: '逛展集券',
    title: '探索展区，收集回忆！',
    desc: '每完成一次展区互动，就能点亮一段专属记录，还能获得抽卡券奖励！',
  },
  {
    tag: '入园见面礼',
    title: '您的入园见面礼已送达！',
    desc: '5张抽卡券已经为你准备好啦！',
  },
];

export function createOnboardingGuide({ playerStore, onComplete } = {}) {
  const style = document.createElement('style');
  style.textContent = `
    .ob-backdrop {
      position: fixed;
      inset: 0;
      z-index: 64;
      background: rgba(36, 28, 22, 0.44);
      backdrop-filter: blur(5px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.22s ease, visibility 0.22s ease;
      font-family: ${UI_FONT};
    }
    .ob-backdrop.open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
    }
    .ob-card {
      position: relative;
      width: min(410px, 100%);
      background: #FFFBF2;
      border: 2px solid #DFD3BC;
      border-radius: 24px;
      padding: 26px 24px 20px;
      box-shadow: 0 20px 50px rgba(36, 28, 18, 0.30), inset 0 1px 0 rgba(255, 255, 255, 0.9);
      color: #3A322C;
      text-align: center;
      transform: translateY(10px) scale(0.96);
      transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .ob-backdrop.open .ob-card { transform: translateY(0) scale(1); }
    .ob-close {
      position: absolute;
      top: 14px;
      right: 14px;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 1.5px solid #DFD3BC;
      background: #FFF7E8;
      color: #5C4E42;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .ob-close:hover { background: #F5E6CE; }
    .ob-badge {
      display: inline-block;
      padding: 4px 14px;
      border-radius: 999px;
      background: #DF8E73;
      color: #FFFDF9;
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 12px;
    }
    .ob-title {
      font-size: 20px;
      font-weight: 800;
      color: #2D251E;
      margin: 0 0 10px;
      line-height: 1.35;
    }
    .ob-desc {
      font-size: 14.5px;
      line-height: 1.7;
      color: #574B41;
      margin: 0 6px 18px;
      white-space: pre-line;
    }
    .ob-gift-pill {
      display: inline-block;
      padding: 6px 14px;
      border-radius: 999px;
      background: #F7E8C3;
      border: 1.5px solid #E2BA64;
      color: #6B440E;
      font-size: 13px;
      font-weight: 700;
      margin-bottom: 18px;
    }
    .ob-actions {
      display: flex;
      gap: 10px;
      align-items: center;
    }
    .ob-btn-sec {
      flex: 0.44;
      border: 1.5px solid #D6C7AE;
      background: #FFF9EB;
      color: #5B4C3E;
      border-radius: 999px;
      padding: 11px 12px;
      font-family: ${UI_FONT};
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
    }
    .ob-btn-cta {
      flex: 1;
      border: none;
      background: #B63E26;
      box-shadow: 0 4px 0 #8A2B18;
      color: #FFFDF9;
      border-radius: 999px;
      padding: 11px 16px;
      font-family: ${UI_FONT};
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      transition: transform 0.14s ease, filter 0.14s ease;
    }
    .ob-btn-cta:hover { filter: brightness(1.06); }
    .ob-btn-cta:active { transform: translateY(2px); box-shadow: 0 2px 0 #8A2B18; }
    .ob-dots-foot {
      margin-top: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      font-size: 12px;
      color: #85786C;
      font-weight: 600;
    }
    .ob-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #E3D9C8;
      transition: background 0.2s ease, transform 0.2s ease;
    }
    .ob-dot.done { background: #E09822; }
    .ob-dot.active { background: #C94A2D; transform: scale(1.25); }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'ob-backdrop';
  root.id = 'onboarding-guide-modal';
  root.innerHTML = `
    <div class="ob-card" role="dialog" aria-modal="true" aria-label="入园探索指引">
      <button type="button" class="ob-close" id="ob-close-btn" title="稍后再看" aria-label="关闭指引">✕</button>
      <div class="ob-badge" id="ob-badge"></div>
      <h2 class="ob-title" id="ob-title"></h2>
      <p class="ob-desc" id="ob-desc"></p>
      <div class="ob-gift-pill" id="ob-gift-pill" style="display:none;"></div>
      <div class="ob-actions">
        <button type="button" class="ob-btn-sec" id="ob-prev-btn">上一步</button>
        <button type="button" class="ob-btn-cta" id="ob-next-btn">下一步</button>
      </div>
      <div class="ob-dots-foot">
        <span id="ob-step-label">1 / 3</span>
        ${STEPS.map((_, idx) => `<span class="ob-dot" data-ob-dot="${idx}"></span>`).join('')}
      </div>
    </div>
  `;
  root.addEventListener('pointerdown', (e) => e.stopPropagation());
  document.body.appendChild(root);

  let stepIdx = 0;

  function render() {
    const s = STEPS[stepIdx];
    root.dataset.step=stepIdx;
    const alreadyDone = playerStore?.hasGranted?.(ONBOARDING_TASK.id);
    root.querySelector('#ob-badge').textContent = s.tag;
    root.querySelector('#ob-title').textContent = stepIdx===2 && alreadyDone?'欢迎再来逛逛！':s.title;
    root.querySelector('#ob-desc').textContent = stepIdx===2 && alreadyDone?'见面礼已领取。点「导览」随时查看各站介绍。':s.desc;

    const giftEl = root.querySelector('#ob-gift-pill');
    giftEl.style.display = 'none';

    const prevBtn = root.querySelector('#ob-prev-btn');
    const nextBtn = root.querySelector('#ob-next-btn');
    prevBtn.style.display = stepIdx > 0 ? 'inline-block' : 'none';
    if (stepIdx < STEPS.length - 1) {
      nextBtn.textContent = '下一步';
    } else {
      nextBtn.textContent = alreadyDone ? '开始游园' : `领取 ${ONBOARDING_TASK.reward} 张抽卡券`;
    }
    root.querySelector('#ob-step-label').textContent = `${stepIdx + 1} / ${STEPS.length}`;
    root.querySelectorAll('[data-ob-dot]').forEach((dot, idx) => {
      dot.classList.toggle('active', idx === stepIdx);
      dot.classList.toggle('done', idx < stepIdx);
    });
  }

  function close() {
    if (!playerStore.hasGranted(ONBOARDING_TASK.id)) return;
    root.classList.remove('open');
  }

  function open(startStep = 0) {
    root.querySelector('#ob-close-btn').style.display = playerStore.hasGranted(ONBOARDING_TASK.id) ? '' : 'none';
    stepIdx = Math.max(0, Math.min(STEPS.length - 1, startStep));
    render();
    root.classList.add('open');
  }

  root.querySelector('#ob-close-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    close();
  });

  root.querySelector('#ob-prev-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (stepIdx > 0) {
      stepIdx -= 1;
      sfx.pop?.(1);
      render();
    }
  });

  root.querySelector('#ob-next-btn').addEventListener('click', async (e) => {
    e.stopPropagation();
    if (stepIdx < STEPS.length - 1) {
      stepIdx += 1;
      sfx.pop?.(1);
      render();
      return;
    }
    const nextBtn = root.querySelector('#ob-next-btn');
    if(nextBtn.disabled)return;
    if(playerStore.hasGranted(ONBOARDING_TASK.id)){close();onComplete?.({granted:false});return;}
    nextBtn.disabled=true;
    try {
    const rect = nextBtn.getBoundingClientRect();
    const res = await playerStore.grantExplorationTask(ONBOARDING_TASK.id, ONBOARDING_TASK.reward);
    if (res.granted) {
      sfx.treasure?.();
    } else {
      sfx.pop?.(1);
    }
    close();
    onComplete?.({
      ...res,
      startScreenX: rect.left + rect.width * 0.5,
      startScreenY: rect.top + rect.height * 0.5,
    });
    } catch(err) {
      root.querySelector('#ob-desc').textContent='领取失败，请稍后重试。';
    } finally { nextBtn.disabled=false; }
  });

  return {
    open,
    close,
    isOpen: () => root.classList.contains('open'),
  };
}
