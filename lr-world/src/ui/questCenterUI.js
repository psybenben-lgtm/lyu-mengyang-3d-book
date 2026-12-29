// ============================================================================
// 抽卡与任务中心（questCenterUI.js · 极简清晰版）
// 设计原则：
//   - 清晰无干扰的黑体排版（UI_FONT），去除了全部冗余图标与说明墙
//   - 顶部高亮「前往星光抽卡台」呼吸发光按钮，吸引玩家前往抽卡
//   - 严格分为两块：每日任务（可重复，置顶） + 乐园探索（一次性，置后）
// ============================================================================

import { sfx } from '../audio.js';
import {
  ONBOARDING_TASK,
  FIRST_TOUR_TASK,
  CUP2034_YEAR_TASKS,
  ZONE04_EVENT_TASKS,
  PARK_SPOT_TASKS,
} from '../services/rewardTasks.js';

const UI_FONT = '"PingFang SC", "Microsoft YaHei UI", "Hiragino Sans GB", "Noto Sans SC", system-ui, -apple-system, sans-serif';

export function createQuestCenterUI({
  playerStore,
  onClaimReward,
  onJumpStage,
  onOpenOnboarding,
  onOpenFirstTour,
  onGoGacha,
  onOpenShare,
  onOpenMailbox,
} = {}) {
  const style = document.createElement('style');
  style.textContent = `
    .qc-backdrop {
      position: fixed;
      inset: 0;
      z-index: 62;
      background: rgba(34, 28, 22, 0.46);
      backdrop-filter: blur(5px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.2s ease, visibility 0.2s ease;
      font-family: ${UI_FONT};
    }
    .qc-backdrop.open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
    }
    .qc-sheet {
      position: relative;
      width: min(480px, 100%);
      max-height: min(90vh, 750px);
      background: #FFFBF2;
      border: 2px solid #DFD3BC;
      border-radius: 24px;
      padding: 18px 22px 14px;
      box-shadow: 0 22px 56px rgba(32, 24, 16, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.9);
      color: #3A322C;
      display: flex;
      flex-direction: column;
      gap: 12px;
      transform: translateY(10px) scale(0.97);
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .qc-backdrop.open .qc-sheet { transform: translateY(0) scale(1); }

    .qc-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-right: 40px;
    }
    .qc-title {
      font-size: 20px;
      font-weight: 800;
      color: #2D251E;
      margin: 0;
      letter-spacing: 0.2px;
    }
    .qc-wallet-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 5px 13px;
      border-radius: 999px;
      background: #F7E8C3;
      border: 1.5px solid #DFA93E;
      color: #6B440E;
      font-size: 13px;
      font-weight: 700;
      white-space: nowrap;
    }
    .qc-close {
      position: absolute;
      top: 16px;
      right: 16px;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 1.5px solid #DFD3BC;
      background: #FFF7E8;
      color: #5C4E42;
      font-size: 16px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .qc-close:hover { background: #F5E6CE; }

    /* 高亮呼吸发光「前往星光抽卡台」主按钮 */
    .qc-go-gacha-btn {
      position: relative;
      width: 100%;
      border: 2px solid #FFE29A;
      border-radius: 18px;
      padding: 13px 18px;
      background: linear-gradient(135deg, #FF7B3D 0%, #E04826 56%, #C73316 100%);
      color: #FFFFFF;
      font-family: ${UI_FONT};
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      animation: qcGachaBreath 2.2s ease-in-out infinite;
      transition: filter 0.15s ease;
    }
    .qc-go-gacha-btn:hover { filter: brightness(1.07); }
    .qc-go-gacha-btn:active { transform: scale(0.985) !important; }
    @keyframes qcGachaBreath {
      0%, 100% {
        transform: scale(1);
        box-shadow: 0 4px 0 #8F2511, 0 8px 20px rgba(224, 72, 38, 0.34), 0 0 0 0 rgba(255, 200, 96, 0.45);
      }
      50% {
        transform: scale(1.022);
        box-shadow: 0 5px 0 #8F2511, 0 12px 28px rgba(255, 132, 48, 0.56), 0 0 18px 4px rgba(255, 212, 112, 0.55);
      }
    }
    .qc-go-left {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      text-align: left;
    }
    .qc-go-title {
      font-size: 16px;
      font-weight: 800;
      letter-spacing: 0.4px;
    }
    .qc-go-sub {
      font-size: 12px;
      font-weight: 600;
      color: rgba(255, 248, 232, 0.92);
    }
    .qc-go-arrow {
      padding: 5px 12px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.22);
      border: 1px solid rgba(255, 240, 198, 0.55);
      font-size: 13px;
      font-weight: 800;
      white-space: nowrap;
    }

    .qc-scroll {
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding-right: 4px;
      scrollbar-width: thin;
      scrollbar-color: rgba(160, 142, 114, 0.35) transparent;
    }
    .qc-section {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .qc-section-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      padding: 0 2px;
    }
    .qc-section-title {
      font-size: 13.5px;
      font-weight: 800;
      color: #4A3D33;
    }
    .qc-section-sub {
      font-size: 11.5px;
      font-weight: 600;
      color: #8A7D70;
    }

    .qc-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: #FFFDF8;
      border: 1.5px solid #E6DAC4;
      border-radius: 14px;
      padding: 8px 13px;
    }
    .qc-row.done {
      background: #F4FAF0;
      border-color: #B9D6AC;
    }
    .qc-row.upcoming {
      background: #F3F1EC;
      border-color: #E0DDD4;
      color: #8D857C;
    }
    .qc-row-name {
      font-size: 14px;
      font-weight: 700;
      color: inherit;
      flex: 1;
      min-width: 0;
    }
    .qc-row-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .qc-reward-tag {
      padding: 3px 9px;
      border-radius: 999px;
      background: #F7E8C3;
      color: #6B440E;
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
    }
    .qc-row.done .qc-reward-tag {
      background: #E2F1DA;
      color: #2E642A;
    }
    .qc-row.upcoming .qc-reward-tag {
      background: #E6E3DC;
      color: #857E76;
    }

    .qc-act-btn {
      border: none;
      border-radius: 999px;
      padding: 6px 14px;
      font-family: ${UI_FONT};
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
      background: #B63E26;
      color: #FFFDF9;
      box-shadow: 0 2px 0 #8A2B18;
      transition: transform 0.12s ease, filter 0.12s ease;
    }
    .qc-act-btn:hover { filter: brightness(1.06); }
    .qc-act-btn:active { transform: translateY(1px); box-shadow: 0 1px 0 #8A2B18; }
    .qc-act-btn.secondary {
      background: #FFF9EB;
      color: #524234;
      border: 1.5px solid #D5C4A5;
      box-shadow: none;
    }
    .qc-act-btn.secondary:hover { background: #F7EBD3; }
    .qc-act-btn.done-tag {
      background: #E4F2DD;
      color: #2E642A;
      border: 1.5px solid #A8CF9E;
      box-shadow: none;
      cursor: default;
    }
    .qc-act-btn.gray-tag {
      background: #E6E3DC;
      color: #827B74;
      border: 1.5px solid #D0CCC3;
      box-shadow: none;
    }
    .qc-foot-tip {
      font-size: 12px;
      color: #8A7D70;
      text-align: center;
      min-height: 18px;
    }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'qc-backdrop';
  root.id = 'quest-center-modal';
  root.innerHTML = `
    <div class="qc-sheet" role="dialog" aria-modal="true" aria-label="探索清单">
      <button type="button" class="qc-close" id="qc-close-btn" aria-label="关闭">✕</button>
      <div class="qc-head">
        <h2 class="qc-title">探索清单</h2>
        <div class="qc-wallet-pill">当前抽卡券 <b id="qc-wallet-num">0</b> 张</div>
      </div>

      <button type="button" class="qc-go-gacha-btn" id="qc-go-gacha-btn">
        <div class="qc-go-left">
          <span class="qc-go-title">前往星光抽卡台</span>
          <span class="qc-go-sub" id="qc-go-sub">已有 0 张券可抽取十周年球星卡</span>
        </div>
        <span class="qc-go-arrow">去抽卡 →</span>
      </button>

      <div class="qc-scroll" id="qc-scroll"></div>
      <div class="qc-foot-tip" id="qc-foot-tip">完成每日或探索任务即可直接获赠抽卡券</div>
    </div>
  `;
  root.addEventListener('pointerdown', (e) => e.stopPropagation());
  root.addEventListener('wheel', (e) => e.stopPropagation());
  document.body.appendChild(root);

  let tipTimer = null;

  function flashTip(text) {
    const el = root.querySelector('#qc-foot-tip');
    if (!el) return;
    el.textContent = text;
    if (tipTimer) clearTimeout(tipTimer);
    tipTimer = setTimeout(() => {
      el.textContent = '完成每日或探索任务即可直接获赠抽卡券';
    }, 1800);
  }

  function render() {
    const s = playerStore.getRewardSummary();
    root.querySelector('#qc-wallet-num').textContent = String(s.tickets);
    root.querySelector('#qc-go-sub').textContent = s.tickets > 0
      ? `现有 ${s.tickets} 张抽卡券可直接拆卡包`
      : '前往抽卡台预览卡包与球星展示台';

    const daily = s.daily;
    const unlitCup = CUP2034_YEAR_TASKS.find((t) => !playerStore.hasGranted(t.id));
    const unlitZ04 = ZONE04_EVENT_TASKS.find((t) => !playerStore.hasGranted(t.id));
    const unlitPark = PARK_SPOT_TASKS.find((t) => !playerStore.hasGranted(t.id));

    const cupAll = s.cupDone >= s.cupTotal;
    const z04All = s.z04Done >= s.z04Total;
    const parkAll = s.parkDone >= s.parkTotal;
    const obDone = s.onboardingDone;
    const tourDone = playerStore.hasGranted(FIRST_TOUR_TASK.id);

    const scroll = root.querySelector('#qc-scroll');
    const offset=scroll.scrollTop;
    scroll.innerHTML = `
      <div class="qc-section">
        <div class="qc-section-head">
          <span class="qc-section-title">每日任务</span>
          <span class="qc-section-sub">每日重置</span>
        </div>

        <div class="qc-row ${daily.login ? 'done' : ''}">
          <span class="qc-row-name">每日登录</span>
          <div class="qc-row-right">
            <span class="qc-reward-tag">+1 张</span>
            <button type="button" class="qc-act-btn ${daily.login ? 'done-tag' : ''}" data-daily-claim="daily_login">${daily.login ? '今日已领' : '领取'}</button>
          </div>
        </div>

        <div class="qc-row ${daily.share ? 'done' : ''}">
          <span class="qc-row-name">每日分享海报</span>
          <div class="qc-row-right">
            <span class="qc-reward-tag">+1 张</span>
            <button type="button" class="qc-act-btn ${daily.share ? 'done-tag' : 'secondary'}" data-open-share="1">${daily.share ? '再分享' : '去分享'}</button>
          </div>
        </div>

        <div class="qc-row upcoming">
          <span class="qc-row-name">每日新闻</span>
          <div class="qc-row-right">
            <span class="qc-reward-tag">+1 张</span>
            <button type="button" class="qc-act-btn gray-tag" data-upcoming="daily_news">待开放</button>
          </div>
        </div>

        <div class="qc-row ${(daily.submissionsCount || 0) >= 3 ? 'done' : ''}">
          <span class="qc-row-name">提出你的建议（${daily.submissionsCount || 0}/3）</span>
          <div class="qc-row-right">
            <span class="qc-reward-tag">+1 张</span>
            <button type="button" class="qc-act-btn ${(daily.submissionsCount || 0) >= 3 ? 'done-tag' : 'secondary'}" data-open-mailbox="1">${(daily.submissionsCount || 0) >= 3 ? '已投满' : '去反馈'}</button>
          </div>
        </div>

        <div class="qc-row upcoming">
          <span class="qc-row-name">投稿被采纳</span>
          <div class="qc-row-right">
            <span class="qc-reward-tag">+10 张</span>
            <button type="button" class="qc-act-btn gray-tag" data-upcoming="contrib_adopt">待开放</button>
          </div>
        </div>
      </div>

      <div class="qc-section">
        <div class="qc-section-head">
          <span class="qc-section-title">乐园探索</span>
          <span class="qc-section-sub">点亮即领 · 仅一次</span>
        </div>

        <div class="qc-row ${cupAll ? 'done' : ''}">
          <span class="qc-row-name">2034杯 · 赛历</span>
          <div class="qc-row-right">
            <span class="qc-reward-tag">${s.cupDone}/${s.cupTotal} · 共 ${s.cupTotal} 张</span>
            <button type="button" class="qc-act-btn ${cupAll ? 'done-tag' : 'secondary'}" data-jump="cup2034">${cupAll ? '已集齐' : '前往'}</button>
          </div>
        </div>

        <div class="qc-row ${z04All ? 'done' : ''}">
          <span class="qc-row-name">远征列车 · 八大站点</span>
          <div class="qc-row-right">
            <span class="qc-reward-tag">${s.z04Done}/${s.z04Total} · 共 ${s.z04Total} 张</span>
            <button type="button" class="qc-act-btn ${z04All ? 'done-tag' : 'secondary'}" data-jump="${unlitZ04 ? unlitZ04.stageId : 'recruit'}">${z04All ? '已集齐' : '前往'}</button>
          </div>
        </div>

        <div class="qc-row ${parkAll ? 'done' : ''}">
          <span class="qc-row-name">园区互动打卡${unlitPark?' · '+unlitPark.shortLabel:''}</span>
          <div class="qc-row-right">
            <span class="qc-reward-tag">${s.parkDone}/${s.parkTotal} · 共 ${s.parkTotal} 张</span>
            <button type="button" class="qc-act-btn ${parkAll ? 'done-tag' : 'secondary'}" data-jump="${unlitPark ? unlitPark.stageId : 'entrance'}">${parkAll ? '已集齐' : '前往'}</button>
          </div>
        </div>

        <div class="qc-row ${tourDone ? 'done' : ''}">
          <span class="qc-row-name">新手游园完成礼</span>
          <div class="qc-row-right">
            <span class="qc-reward-tag">+${FIRST_TOUR_TASK.reward} 张</span>
            <button type="button" class="qc-act-btn ${tourDone ? 'done-tag' : 'secondary'}" data-first-tour-task ${tourDone ? 'disabled' : ''}>${tourDone ? '已领取' : '去导览'}</button>
          </div>
        </div>

        <div class="qc-row ${obDone ? 'done' : ''}">
          <span class="qc-row-name">首次入园指引</span>
          <div class="qc-row-right">
            <span class="qc-reward-tag">+${ONBOARDING_TASK.reward} 张</span>
            <button type="button" class="qc-act-btn ${obDone ? 'done-tag' : ''}" data-action="onboarding">${obDone ? '已领取' : '去领取'}</button>
          </div>
        </div>

        <div class="qc-row upcoming">
          <span class="qc-row-name">版本更新礼</span>
          <div class="qc-row-right">
            <span class="qc-reward-tag">+5 张</span>
            <button type="button" class="qc-act-btn gray-tag" data-upcoming="version_museum_update">待开放</button>
          </div>
        </div>
      </div>
    `;

    scroll.scrollTop=offset;
    scroll.querySelectorAll('[data-daily-claim]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const key = btn.dataset.dailyClaim;
        const rect = btn.getBoundingClientRect();
        if(btn.disabled)return;
        btn.disabled=true;
        try {
        const res = await playerStore.claimDailyTask(key);
        if (res.granted) {
          sfx.treasure?.();
          onClaimReward?.({
            count: res.count,
            label: '每日登录礼',
            startScreenX: rect.left + rect.width * 0.5,
            startScreenY: rect.top + rect.height * 0.5,
          });
          render();
        }
        } catch {flashTip('领取失败，请稍后重试');}
        finally {btn.disabled=false;}
      });
    });

    scroll.querySelectorAll('[data-first-tour-task]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (tourDone) return;
        close();
        if (obDone) onOpenFirstTour?.();
        else onOpenOnboarding?.();
      });
    });

    scroll.querySelectorAll('[data-action="onboarding"]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (playerStore.hasGranted(ONBOARDING_TASK.id)) return;
        sfx.pop?.(1);
        close();
        onOpenOnboarding?.();
      });
    });

    scroll.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const stageId = btn.dataset.jump;
        sfx.pop?.(1);
        close();
        onJumpStage?.(stageId);
      });
    });

    scroll.querySelectorAll('[data-open-share]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        sfx.pop?.(1);
        close();
        onOpenShare?.();
      });
    });

    scroll.querySelectorAll('[data-open-mailbox]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        sfx.pop?.(1);
        close();
        onOpenMailbox?.();
      });
    });

    scroll.querySelectorAll('[data-upcoming]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        sfx.pop?.(1);
        flashTip('该功能暂未开放，敬请期待');
      });
    });
  }

  root.querySelector('#qc-go-gacha-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.boing?.(1);
    close();
    onGoGacha?.();
  });

  root.querySelector('#qc-close-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    close();
  });

  root.addEventListener('click', (e) => {
    if (e.target === root) close();
  });

  playerStore.onChange?.(() => {
    if (root.classList.contains('open')) render();
  });

  function open() {
    render();
    root.classList.add('open');
  }

  function close() {
    root.classList.remove('open');
  }

  return {
    open,
    close,
    refresh: () => {
      if (root.classList.contains('open')) render();
    },
    isOpen: () => root.classList.contains('open'),
  };
}
