// ============================================================================
// 手绘足球门通用「人物对话框」组件（dialogueBox.js）
// 视觉规范：
//   1. 底图采用纯净透明手绘球门底图（./ui/dialogue_goal_frame.png，1024×308 原比例）
//   2. 左上角斜橄榄绿笔刷区：深炭棕标题（-15.5° 倾斜 + 水平缩放 90%）
//   3. 中央米白球门内框：975Maru SC Bold（SIL OFL 1.1 免费可商用）+ 水平缩放 90%
//      正文深炭棕 #382F28 + 关键词橄榄草绿 #77802F 高亮
//   4. 响应式防遮挡净空：大宽屏贴近底部复刻图 4 布局，中屏/手机自动避开底栏按钮与贴纸图标
// ============================================================================
import { DIALOGUE_FONT } from '../textures.js';
import { sfx } from '../audio.js';

let singleton = null;

export function getStoryDialogueUI() {
  if (singleton) return singleton;

  const style = document.createElement('style');
  style.textContent = `
    .story-dialogue-wrap {
      position: fixed;
      left: 50%;
      /* 常规桌面屏留出左下快捷胶囊与右下贴纸栏安全净空（约 76px），零遮挡 */
      bottom: max(78px, calc(74px + env(safe-area-inset-bottom, 0px)));
      transform: translateX(-50%) translateY(18px) scale(0.96);
      z-index: 43;
      width: min(742px, 58vw, calc(100vw - 24px));
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.24s ease, transform 0.30s cubic-bezier(0.22, 1, 0.36, 1);
      font-family: ${DIALOGUE_FONT};
      -webkit-font-smoothing: antialiased;
    }
    /* 超宽屏（>=1680px，左右底栏中间净宽 > 800px）还原图 4 贴近底部居中的舒展落位，且绝不遮挡「更衣室」按钮 */
    @media (min-width: 1680px) {
      .story-dialogue-wrap {
        bottom: max(24px, calc(20px + env(safe-area-inset-bottom, 0px)));
        width: min(760px, 46vw);
      }
    }
    .story-dialogue-wrap.visible {
      opacity: 1;
      pointer-events: auto;
      transform: translateX(-50%) translateY(0) scale(1);
    }

    .story-dialogue-card {
      position: relative;
      width: 100%;
      cursor: pointer;
      container-type: inline-size;
      user-select: none;
      -webkit-user-select: none;
    }

    /* 手绘足球门主体容器：严格锁定 1024:308 原图比例，足球与球门柱永不拉伸变形 */
    .story-goal-frame {
      position: relative;
      width: 100%;
      aspect-ratio: 1024 / 308;
      filter: drop-shadow(0 8px 18px rgba(56, 47, 40, 0.14));
    }

    .story-goal-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
      object-fit: fill;
      pointer-events: none;
    }

    /* 左上角斜橄榄绿笔刷名牌（居中嵌于笔刷饱满中心 15.6%, 23.6%，倾角 -15.5°，水平缩放 90%） */
    .story-speaker-label {
      position: absolute;
      left: 15.6%;
      top: 23.6%;
      transform: translate(-50%, -50%) rotate(-15.5deg) scaleX(0.9);
      transform-origin: center center;
      font-family: ${DIALOGUE_FONT};
      font-weight: 400;
      font-size: 4.85cqw;
      line-height: 1;
      color: #382F28;
      letter-spacing: 0.04em;
      white-space: nowrap;
      text-align: center;
      pointer-events: none;
      text-shadow: 0 1px 0 rgba(255, 252, 238, 0.25);
    }
    .story-speaker-label.speaker-md {
      font-size: 3.65cqw;
      letter-spacing: 0.02em;
    }
    .story-speaker-label.speaker-lg {
      font-size: 3.05cqw;
      letter-spacing: 0.01em;
    }
    .story-speaker-label.speaker-wrap {
      width: 28.5cqw;
      white-space: pre-line;
      text-wrap: balance;
      line-height: 1.08;
      font-size: 2.75cqw;
      letter-spacing: 0.005em;
    }
    .story-speaker-label.speaker-wrap-sm {
      width: 29.5cqw;
      white-space: pre-line;
      text-wrap: balance;
      line-height: 1.06;
      font-size: 2.30cqw;
      letter-spacing: 0;
    }

    /* 球门米白内部纯净安全区：top>=40% 严防碰撞绿色笔刷斜边，right>=15.2% 严防碰撞右上足球 */
    .story-dialogue-body {
      position: absolute;
      left: 12.8%;
      right: 15.2%;
      top: 40.0%;
      bottom: 14.0%;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: stretch;
      pointer-events: none;
    }
    .story-dialogue-card.has-buttons .story-dialogue-body {
      top: 40.5%;
      bottom: 13.0%;
      justify-content: space-between;
    }

    .story-dialogue-text-box {
      width: 100%;
      overflow: visible;
    }
    /* 通过 111.111% 排布宽度 + scaleX(0.9) 左锚缩放，精确实现水平缩放 90% 且换行右边界严丝合缝 */
    .story-dialogue-text {
      width: 111.111%;
      transform: scaleX(0.9);
      transform-origin: left top;
      font-family: ${DIALOGUE_FONT};
      font-weight: 400;
      font-size: 3.68cqw;
      line-height: 1.40;
      color: #382F28;
      letter-spacing: 0.015em;
      text-align: left;
      word-break: break-word;
    }
    .story-dialogue-card.is-medium .story-dialogue-text {
      font-size: 3.22cqw;
      line-height: 1.36;
    }
    .story-dialogue-card.is-long .story-dialogue-text {
      font-size: 2.62cqw;
      line-height: 1.30;
    }
    .story-dialogue-card.has-buttons .story-dialogue-text {
      font-size: 2.95cqw;
      line-height: 1.28;
    }
    .story-dialogue-card.has-buttons.is-long .story-dialogue-text {
      font-size: 2.20cqw;
      line-height: 1.24;
    }

    /* 关键词高亮：对齐图 3 橄榄草绿 #77802F，禁止加粗防止粗圆体合成糊边 */
    .story-dialogue-text .hl {
      color: #77802F;
      font-weight: 400;
    }

    /* 桌面端按钮区（嵌在球门米白框内右下角，紧致不顶文字） */
    .story-dialogue-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 1.2cqw;
      margin-top: 0.5cqw;
      flex-wrap: nowrap;
      pointer-events: auto;
    }
    .story-dialogue-footer:empty {
      display: none;
    }

    /* 纯点击继续提示：轻巧浮动于球门米白框右下角，不挤占 2 行正文垂直居中 */
    .story-next-hint {
      position: absolute;
      right: 12.4%;
      bottom: 13.5%;
      font-family: ${DIALOGUE_FONT};
      font-weight: 400;
      font-size: 1.85cqw;
      color: #8E8464;
      letter-spacing: 0.02em;
      pointer-events: none;
      transform-origin: right bottom;
      animation: storyBlink 1.3s ease-in-out infinite;
    }
    .story-next-hint > span {
      display: inline-block;
      transform: scaleX(0.9);
      transform-origin: right center;
    }
    .story-next-hint:empty {
      display: none;
    }
    @keyframes storyBlink {
      0%, 100% { opacity: 0.48; transform: translateY(0); }
      50% { opacity: 0.96; transform: translateY(2px); }
    }

    /* 手账风格操作按钮：胶囊轮廓保持圆润不变形，内部文字独立水平缩放 90% */
    .story-action-btn {
      border: none;
      border-radius: 999px;
      padding: 0.68cqw 2.1cqw 0.78cqw;
      font-family: ${DIALOGUE_FONT};
      font-weight: 400;
      font-size: 1.98cqw;
      line-height: 1.1;
      cursor: pointer;
      white-space: nowrap;
      transition: transform 0.16s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.15s ease;
    }
    .story-action-btn > span {
      display: inline-block;
      transform: scaleX(0.9);
      transform-origin: center center;
    }
    .story-action-btn:hover { transform: translateY(-1px) scale(1.04); filter: brightness(1.03); }
    .story-action-btn:active { transform: translateY(1px) scale(0.96); }
    .story-action-btn.primary {
      background: #D85844;
      color: #FFFDF8;
      box-shadow: 0 3px 9px rgba(178, 56, 40, 0.26), inset 0 -2px 0 rgba(145, 38, 25, 0.25);
    }
    .story-action-btn.gold {
      background: #DFC852;
      color: #382F28;
      box-shadow: 0 3px 9px rgba(146, 132, 42, 0.24), inset 0 -2px 0 rgba(124, 114, 34, 0.24);
    }
    .story-action-btn.ghost {
      background: #EAE2CC;
      color: #55483A;
      box-shadow: 0 2px 6px rgba(72, 60, 44, 0.10), inset 0 -2px 0 rgba(154, 140, 112, 0.22);
    }

    /* 手机端独立外挂按钮栏（默认隐藏，<=560px 且有按钮时贴在草地底座下方，确保球门原图永不变形、正文零挤压） */
    .story-mobile-actions {
      display: none;
    }

    @media (max-width: 680px) {
      .story-dialogue-wrap {
        bottom: max(138px, calc(132px + env(safe-area-inset-bottom, 0px)));
        width: min(560px, calc(100vw - 14px));
      }
      .story-dialogue-body {
        left: 12.6%;
        right: 15.2%;
        top: 39.5%;
        bottom: 13.5%;
      }
      .story-dialogue-text {
        font-size: 3.55cqw;
        line-height: 1.35;
      }
      .story-dialogue-card.is-medium .story-dialogue-text {
        font-size: 3.12cqw;
        line-height: 1.32;
      }
      .story-dialogue-card.is-long .story-dialogue-text {
        font-size: 2.60cqw;
        line-height: 1.26;
      }
      .story-next-hint {
        font-size: 2.30cqw;
        bottom: 12.5%;
      }
    }

    /* 手机窄屏带按钮态：球门框专注清晰展示正文，操作按钮优雅外挂于绿草底条正下方 */
    @media (max-width: 560px) {
      .story-dialogue-card.has-buttons .story-dialogue-body {
        top: 39.5%;
        bottom: 13.5%;
        justify-content: center;
      }
      .story-dialogue-card.has-buttons .story-dialogue-text {
        font-size: 3.35cqw;
        line-height: 1.32;
      }
      .story-dialogue-card.has-buttons.is-long .story-dialogue-text {
        font-size: 2.55cqw;
        line-height: 1.24;
      }
      .story-dialogue-card.has-buttons .story-dialogue-footer {
        display: none;
      }
      .story-dialogue-card.has-buttons .story-mobile-actions {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        margin-top: 7px;
        flex-wrap: wrap;
        pointer-events: auto;
      }
      .story-mobile-actions .story-action-btn {
        padding: 6px 16px 7px;
        font-size: 13.5px;
      }
    }
    /* 奖杯日期和赛况共用原球门内框（比赛名已移至左上斜绿笔刷）。 */
    .story-dialogue-card:has(.story-trophy-meta) .story-dialogue-text {
      font-size: clamp(11.5px, 3.3cqw, 21px);
      line-height: 1.32;
      letter-spacing: 0;
    }
    .story-trophy-meta {
      color: #63583f;
      font-size: .92em;
      margin-bottom: .18em;
    }
    @media (max-width: 680px) {
      .story-dialogue-card:has(.story-trophy-meta) .story-dialogue-text {
        font-size: clamp(10.5px, 2.95cqw, 16px);
        line-height: 1.30;
      }
    }
  `;
  document.head.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = 'story-dialogue-wrap';
  wrap.innerHTML = `
    <div class="story-dialogue-card">
      <div class="story-goal-frame">
        <img class="story-goal-bg" src="./ui/dialogue_goal_frame.png" alt="" draggable="false" />
        <div class="story-speaker-label" id="story-speaker-label">小将讲解员</div>
        <div class="story-dialogue-body">
          <div class="story-dialogue-text-box">
            <div class="story-dialogue-text" id="story-dialogue-text"></div>
          </div>
          <div class="story-dialogue-footer" id="story-dialogue-footer"></div>
        </div>
        <div class="story-next-hint" id="story-next-hint"></div>
      </div>
      <div class="story-mobile-actions" id="story-mobile-actions"></div>
    </div>
  `;
  document.body.appendChild(wrap);

  const cardEl = wrap.querySelector('.story-dialogue-card');
  const speakerEl = wrap.querySelector('#story-speaker-label');
  const textEl = wrap.querySelector('#story-dialogue-text');
  const footerEl = wrap.querySelector('#story-dialogue-footer');
  const hintEl = wrap.querySelector('#story-next-hint');
  const mobileActionsEl = wrap.querySelector('#story-mobile-actions');

  let onCardClick = null;
  let onHideCallback = null;
  let openedAt = 0;

  wrap.addEventListener('pointerdown', (e) => e.stopPropagation());
  window.addEventListener('pointerdown', (e) => {
    if (!isOpen() || performance.now() - openedAt < 120) return;
    if (!cardEl.contains(e.target)) {
      sfx.pop?.(1);
      hideDialogue();
    }
  });
  cardEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onCardClick) {
      onCardClick();
    } else if (!footerEl.querySelector('button') && !mobileActionsEl.querySelector('button')) {
      sfx.pop?.(1);
      hideDialogue();
    }
  });

  function makeActionButton(b) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const kind = b.kind || (b.primary ? 'primary' : 'ghost');
    btn.className = `story-action-btn ${kind}`;
    const span = document.createElement('span');
    span.textContent = b.label;
    btn.appendChild(span);
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (b.onClick) b.onClick();
    });
    return btn;
  }

  function showDialogue({
    speaker = '小将讲解员',
    // speakerColor 保留向后兼容参数位，新 UI 统一使用底图绿色手绘笔刷 + 深炭棕字
    text = '',
    html = null,
    hint = '点击继续 ▼',
    buttons = null,
    onClick = null,
    onHide = null,
  } = {}) {
    // 切换新对话时，如上一条有外部关闭监听先释放（不触发旧状态残留）
    onHideCallback = null;

    const cleanSpeaker = String(speaker || '小将讲解员').trim();
    speakerEl.textContent = cleanSpeaker;
    // 按字符视觉宽度估算档位，确保任意说话人名字（含双行长赛名）都居中在斜绿笔刷条内
    const lines = cleanSpeaker.split('\n');
    const maxLineUnits = Math.max(
      ...lines.map((ln) => [...ln].reduce((acc, ch) => acc + (/[\u4e00-\u9fff]/.test(ch) ? 1 : /[A-Z]/.test(ch) ? 0.66 : 0.56), 0)),
    );
    speakerEl.classList.remove('speaker-md', 'speaker-lg', 'speaker-wrap', 'speaker-wrap-sm');
    if (lines.length > 1) {
      speakerEl.classList.add(maxLineUnits > 9.4 ? 'speaker-wrap-sm' : 'speaker-wrap');
    } else if (maxLineUnits > 9.2) {
      speakerEl.classList.add(maxLineUnits > 13.5 ? 'speaker-wrap-sm' : 'speaker-wrap');
    } else if (maxLineUnits > 7.2) {
      speakerEl.classList.add('speaker-lg');
    } else if (maxLineUnits > 5.4) {
      speakerEl.classList.add('speaker-md');
    }

    if (html !== null) textEl.innerHTML = html;
    else textEl.textContent = text;

    const plainLen = (textEl.textContent || '').trim().length;
    const hasButtons = !!(buttons && buttons.length);
    cardEl.classList.toggle('has-buttons', hasButtons);
    cardEl.classList.toggle('is-long', plainLen >= 54);
    cardEl.classList.toggle('is-medium', plainLen >= 42 && plainLen < 54);

    footerEl.innerHTML = '';
    mobileActionsEl.innerHTML = '';
    hintEl.innerHTML = '';
    onCardClick = onClick;
    onHideCallback = onHide;

    if (hasButtons) {
      buttons.forEach((b) => {
        footerEl.appendChild(makeActionButton(b));
        mobileActionsEl.appendChild(makeActionButton(b));
      });
    } else if (hint) {
      const sp = document.createElement('span');
      sp.textContent = hint;
      hintEl.appendChild(sp);
    }

    openedAt = performance.now();
    wrap.classList.add('visible');
  }

  function hideDialogue({ silent = false } = {}) {
    const wasVisible = wrap.classList.contains('visible');
    wrap.classList.remove('visible');
    onCardClick = null;
    const cb = onHideCallback;
    onHideCallback = null;
    if (wasVisible && !silent && typeof cb === 'function') {
      cb();
    }
  }

  function isOpen() {
    return wrap.classList.contains('visible');
  }

  singleton = { showDialogue, hideDialogue, isOpen };
  return singleton;
}
