import { CHOICES } from '../services/brandVotePool.js';
export const ORIGINAL_LOGOS = CHOICES.map((_, i) => './assets/brand-vote/original-0' + (i + 1) + '.png');
export function createBrandLogoPreview({ votes, onVote }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'brand-logo-preview';
  dialog.innerHTML = `<div class="brand-preview-layout"><div class="brand-original-stage"><img alt="候选标志原图" draggable="false"></div><section class="brand-preview-info"><button type="button" class="brand-preview-close" aria-label="关闭原图预览">×</button><p class="brand-preview-kicker">小将新标志 · 原图预览</p><h2></h2><p class="brand-preview-note">点击下方编号切换，放大查看原图细节。</p><nav aria-label="切换候选标志"></nav><p class="brand-preview-count"></p><button type="button" class="brand-preview-vote">投给这个方案</button><p class="brand-preview-status" role="status" aria-live="polite"></p><p class="brand-preview-rule">四个方案共用一次投票机会，投出后不可更改。</p></section></div>`;
  const css = document.createElement('style');
  css.textContent = `
  .brand-logo-preview {position:fixed;inset:0;margin:auto;padding:0;border:2px solid #d6c6a5;border-radius:26px;background:#fff7e7;color:#483b30;width:min(900px,94vw);max-width:94vw;max-height:94dvh;box-shadow:0 22px 70px #1d273750;overflow:auto;font-family:inherit}
  .brand-logo-preview::backdrop{background:#263040a8;backdrop-filter:blur(4px)}
  .brand-preview-layout{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(250px,1fr)}
  .brand-original-stage{display:grid;place-items:center;padding:20px;background:#383d47;min-width:0;min-height:260px}
  .brand-original-stage img{display:block;width:100%;max-height:78dvh;object-fit:contain;image-rendering:auto}
  .brand-preview-info{padding:42px 26px 24px;position:relative;display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:14px}
  .brand-preview-info p,.brand-preview-info h2{margin:0}
  .brand-preview-info h2{font-size:27px;color:#263f5a}
  .brand-preview-kicker{color:#907354;font-size:13px;letter-spacing:.08em}
  .brand-preview-note,.brand-preview-rule{font-size:13px;line-height:1.65;color:#8a7865}
  .brand-preview-close{position:absolute;right:12px;top:10px;width:36px;height:36px;border:0;background:#f1e6d2;border-radius:50%;color:#5d5142;font-size:27px;cursor:pointer}
  .brand-preview-info nav{display:flex;gap:8px}
  .brand-preview-info nav button{flex:1;min-height:42px;background:#f1e7d4;border:2px solid transparent;color:#5b5344;border-radius:13px;font:inherit;cursor:pointer}
  .brand-preview-info nav button[aria-pressed="true"]{background:#e5ebee;border-color:#6a8aa0;color:#253d56}
  .brand-preview-count{font-size:21px;font-weight:bold;font-variant-numeric:tabular-nums;color:#314d68}
  .brand-preview-vote{min-height:48px;border:0;border-bottom:4px solid #a73832;border-radius:16px;background:#df5b4c;color:#fff8ed;font:inherit;font-weight:bold;cursor:pointer}
  .brand-preview-vote:disabled{opacity:.6;cursor:default}
  .brand-preview-status{font-size:14px;line-height:1.55;min-height:23px;color:#7e513f}
  .brand-preview-info button:focus-visible{outline:3px solid #c99f50;outline-offset:3px}
  @media(max-width:640px) and (orientation:portrait){.brand-preview-layout{display:flex;flex-direction:column}.brand-original-stage img{max-height:46dvh}.brand-preview-info{padding:24px;gap:10px}.brand-preview-note{display:none}}
  @media(max-height:500px) and (orientation:landscape){.brand-preview-layout{grid-template-columns:minmax(0,1.2fr) minmax(260px,1fr)}.brand-original-stage{padding:10px;min-height:0}.brand-original-stage img{height:82dvh;max-height:82dvh}.brand-preview-info{padding:24px 20px 12px;gap:8px}.brand-preview-info h2{font-size:21px}.brand-preview-note{display:none}.brand-preview-info nav button{min-height:32px}.brand-preview-vote{min-height:38px}.brand-preview-rule{font-size:11px}}
  `;
  document.head.appendChild(css); document.body.appendChild(dialog);
  const toast = document.createElement('div');
  toast.setAttribute('role', 'status');
  toast.style.cssText = 'display:none;position:fixed;left:50%;top:24%;transform:translateX(-50%);max-width:85vw;padding:12px 22px;background:#fff7e8;color:#554335;border:2px solid #dbcaa5;border-radius:18px;box-shadow:0 6px 25px #31405025;z-index:400;pointer-events:none;font-family:inherit';
  document.body.appendChild(toast);
  let toastTimer;
  const image = dialog.querySelector('img'), title = dialog.querySelector('h2'), button = dialog.querySelector('.brand-preview-vote'), count = dialog.querySelector('.brand-preview-count'), status = dialog.querySelector('.brand-preview-status'), nav = dialog.querySelector('nav');
  let choice = 0, returnFocus;
  for (let i = 0; i < 4; i++) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = '0' + (i + 1);
    b.setAttribute('aria-label', CHOICES[i]); b.onclick = () => select(i); nav.appendChild(b);
  }
  function select(i) {
    choice = i; image.src = ORIGINAL_LOGOS[i]; image.alt = CHOICES[i] + '原图'; title.textContent = '0' + (i + 1) + ' · ' + CHOICES[i];
    [...nav.children].forEach((el, k) => el.setAttribute('aria-pressed', String(k === i))); render(votes.state);
  }
  function render(s) {
    count.textContent = s.ready ? s.counts[choice].toLocaleString('zh-CN') + ' 票' : '票数连接中';
    button.disabled = !s.ready || s.busy || s.myVote !== null;
    button.textContent = s.busy ? '正在提交…' : s.myVote === choice ? '已投给这个方案' : s.myVote !== null ? '本次投票已完成' : '投给这个方案';
    status.textContent = s.error || (s.myVote !== null ? '你已投给 0' + (s.myVote + 1) + ' 号，谢谢参与！' : s.mode === 'local' ? '本地共享预览，每个浏览器限投一次。' : '每个登录账号限投一次。');
  }
  const unsubscribe = votes.subscribe(render);
  function close() { dialog.close(); returnFocus?.focus?.(); }
  dialog.querySelector('.brand-preview-close').onclick = close;
  dialog.addEventListener('click', e => { if (e.target === dialog) { const r = dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(); } });
  for (const type of ['pointerdown', 'pointerup', 'pointermove', 'wheel', 'keydown']) dialog.addEventListener(type, e => e.stopPropagation());
  button.onclick = () => onVote(choice);
  return {
    open(i) { returnFocus = document.activeElement; select(i); if (!dialog.open) dialog.showModal(); void votes.refresh(); },
    notify(message) { if (dialog.open) { status.textContent = message; return; } clearTimeout(toastTimer); toast.textContent = message; toast.style.display = 'block'; toastTimer = setTimeout(() => { toast.style.display = 'none'; }, 3800); },
    dispose() { clearTimeout(toastTimer); unsubscribe(); toast.remove(); dialog.remove(); css.remove(); },
  };
}

