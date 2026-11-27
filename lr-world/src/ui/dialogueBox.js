// ============================================================================
// 动森/手账绘本风通用「人物云朵对话框」组件（dialogueBox.js）
// 对齐参考图样式：暖奶油云朵底卡 + 倾斜暖橙说话人名牌 + 关键词琥珀高亮 + 底部防遮挡净空
// 桌面端 bottom >= 112px，移动端 <=680px bottom >= 144px，严禁遮挡下方任何按钮与贴纸图标！
// ============================================================================
import { FONT } from '../textures.js';
import { sfx } from '../audio.js';

let singleton = null;

export function getStoryDialogueUI() {
  if (singleton) return singleton;

  const style = document.createElement('style');
  style.textContent = `
    .story-dialogue-wrap {
      position: fixed;
      left: 50%;
      bottom: max(112px, calc(106px + env(safe-area-inset-bottom, 0px)));
      transform: translateX(-50%) translateY(14px) scale(0.96);
      z-index: 43;
      width: min(588px, calc(100vw - 28px));
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.24s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      font-family: ${FONT};
    }
    .story-dialogue-wrap.visible {
      opacity: 1;
      pointer-events: auto;
      transform: translateX(-50%) translateY(0) scale(1);
    }
    .story-dialogue-card {
      position: relative;
      background: #FCF5E1;
      border: 3px solid #E5D4B3;
      border-radius: 36px 38px 34px 36px / 30px 32px 30px 32px;
      padding: 26px 30px 20px;
      box-shadow: 0 10px 28px rgba(62, 46, 28, 0.16), inset 0 -3px 0 rgba(218, 198, 158, 0.45);
      cursor: pointer;
    }
    /* 左右云朵鼓包弧边，还原参考图手绘云朵质感 */
    .story-dialogue-card::before,
    .story-dialogue-card::after {
      content: "";
      position: absolute;
      background: #FCF5E1;
      border: 3px solid #E5D4B3;
      border-radius: 50%;
      z-index: -1;
    }
    .story-dialogue-card::before {
      width: 36px; height: 36px;
      left: -11px; top: 50%; transform: translateY(-50%);
    }
    .story-dialogue-card::after {
      width: 36px; height: 36px;
      right: -11px; top: 50%; transform: translateY(-50%);
    }
    .story-speaker-pill {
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
      white-space: nowrap;
    }
    .story-dialogue-text {
      font-family: ${FONT};
      font-size: clamp(17.5px, 3.6vw, 22px);
      line-height: 1.56;
      color: #3A3028;
      letter-spacing: 0.4px;
      min-height: 50px;
    }
    .story-dialogue-text .hl {
      color: #D4792B;
      font-weight: 400;
    }
    .story-dialogue-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 10px;
      flex-wrap: wrap;
    }
    .story-next-hint {
      font-family: ${FONT};
      font-size: 13px;
      color: #A08668;
      animation: storyBlink 1.2s ease-in-out infinite;
    }
    @keyframes storyBlink {
      0%, 100% { opacity: 0.45; transform: translateY(0); }
      50% { opacity: 1; transform: translateY(2px); }
    }
    .story-action-btn {
      border: none;
      border-radius: 999px;
      padding: 7px 18px;
      font-family: ${FONT};
      font-size: 15px;
      cursor: pointer;
      transition: transform 0.15s ease;
    }
    .story-action-btn:hover { transform: scale(1.05); }
    .story-action-btn:active { transform: scale(0.95); }
    .story-action-btn.primary {
      background: #E87A54;
      color: #FFFDF8;
      box-shadow: 0 4px 10px rgba(196, 82, 48, 0.24);
    }
    .story-action-btn.gold {
      background: #F4C34C;
      color: #3A2E20;
      box-shadow: 0 4px 10px rgba(186, 140, 42, 0.22);
    }
    .story-action-btn.ghost {
      background: #EFE4CC;
      color: #5C4B3B;
    }
    @media (max-width: 680px) {
      .story-dialogue-wrap {
        bottom: max(144px, calc(138px + env(safe-area-inset-bottom, 0px)));
      }
      .story-dialogue-card {
        padding: 22px 20px 16px;
      }
      .story-speaker-pill {
        font-size: 14.5px;
        padding: 4px 14px 5px;
        top: -16px;
        left: 18px;
      }
      .story-dialogue-text {
        font-size: 16.5px;
        line-height: 1.5;
        min-height: 44px;
      }
      .story-action-btn {
        font-size: 13.5px;
        padding: 6px 14px;
      }
    }
  `;
  document.head.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = 'story-dialogue-wrap';
  wrap.innerHTML = `
    <div class="story-dialogue-card">
      <div class="story-speaker-pill" id="story-speaker-pill">小将讲解员</div>
      <div class="story-dialogue-text" id="story-dialogue-text"></div>
      <div class="story-dialogue-footer" id="story-dialogue-footer"></div>
    </div>
  `;
  document.body.appendChild(wrap);

  const cardEl = wrap.querySelector('.story-dialogue-card');
  const speakerEl = wrap.querySelector('#story-speaker-pill');
  const textEl = wrap.querySelector('#story-dialogue-text');
  const footerEl = wrap.querySelector('#story-dialogue-footer');

  let onCardClick = null;

  wrap.addEventListener('pointerdown', (e) => e.stopPropagation());
  cardEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onCardClick) {
      onCardClick();
    } else if (!footerEl.querySelector('button')) {
      sfx.pop?.(1);
      hideDialogue();
    }
  });

  function showDialogue({
    speaker = '小将讲解员',
    speakerColor = '#E8823E',
    text = '',
    html = null,
    hint = '点击继续 ▼',
    buttons = null,
    onClick = null,
  } = {}) {
    speakerEl.textContent = speaker;
    speakerEl.style.background = speakerColor;
    if (html !== null) textEl.innerHTML = html;
    else textEl.textContent = text;

    footerEl.innerHTML = '';
    onCardClick = onClick;

    if (buttons && buttons.length) {
      buttons.forEach((b) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const kind = b.kind || (b.primary ? 'primary' : 'ghost');
        btn.className = `story-action-btn ${kind}`;
        btn.textContent = b.label;
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (b.onClick) b.onClick();
        });
        footerEl.appendChild(btn);
      });
    } else if (hint) {
      const sp = document.createElement('span');
      sp.className = 'story-next-hint';
      sp.textContent = hint;
      footerEl.appendChild(sp);
    }

    wrap.classList.add('visible');
  }

  function hideDialogue() {
    wrap.classList.remove('visible');
    onCardClick = null;
  }

  function isOpen() {
    return wrap.classList.contains('visible');
  }

  singleton = { showDialogue, hideDialogue, isOpen };
  return singleton;
}
