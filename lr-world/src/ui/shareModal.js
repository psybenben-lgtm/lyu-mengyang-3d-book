import { sfx } from '../audio.js';
import { shareService } from '../services/shareService.js';
import { QR_MAX_BYTES } from '../services/qrCode.js';
import { composePoster, encodePosterPng, loadPosterArt, renderPosterCanvas } from './sharePoster.js';

function icon(d) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
}

const tools = `
  <div class="share-settings">
    <div role="group" aria-label="版式">
      <button type="button" data-view="vertical">${icon('M6 2h12v20H6zM9 17h6')}竖版</button>
      <button type="button" data-view="wide">${icon('M2 5h20v14H2zM6 15h12')}横版</button>
    </div>
  </div>
  <div class="share-actions">
    <button type="button" id="sh-download-btn">${icon('M12 2v13m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4')}下载 PNG 海报</button>
    <button type="button" id="sh-copy-btn">${icon('M10 14l4-4M8 11l-3 3a4.25 4.25 0 0 0 6 6l3-3M16 13l3-3a4.25 4.25 0 0 0-6-6l-3 3')}复制分享链接</button>
    <button type="button" id="sh-refresh-btn">${icon('M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0')}重新截取当前画面</button>
  </div>
  <div id="sh-wx-tip" hidden>微信小程序提示：点击右上角「···」→「发送给朋友」即可转发卡片。</div>
`;

function localDate() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}

async function copyText(value, parent) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const input = document.createElement('textarea');
    input.value = value;
    input.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    const last = document.activeElement;
    parent.append(input);
    input.select();
    try { return document.execCommand('copy'); }
    catch { return false; }
    finally { input.remove(); last?.focus(); }
  }
}

export function createShareModal({ getPosterContext, captureFrame, onShared } = {}) {
  const root = document.createElement('div');
  root.id = 'share-poster-modal';
  root.className = 'sh-backdrop';
  root.innerHTML = `
    <section class="share-book" role="dialog" aria-modal="true" aria-labelledby="share-title">
      <h3 id="share-title"><span>分享我的探索海报</span></h3>
      <button type="button" id="sh-close-btn" aria-label="关闭">${icon('M5 5l14 14M5 19 19 5')}</button>
      <div id="sh-poster-wrap" aria-live="polite"></div>
      <div class="share-tools">
        <div class="share-camera" aria-hidden="true"></div>
        ${tools}
      </div>
      <div id="sh-toast" role="status" aria-live="polite"></div>
    </section>`;
  document.body.append(root);
  const get = selector => root.querySelector(selector);
  const wrap = get('#sh-poster-wrap');
  const toast = get('#sh-toast');
  const copy = get('#sh-copy-btn');
  const download = get('#sh-download-btn');
  const refresh = get('#sh-refresh-btn');
  const views = Array.from(root.querySelectorAll('[data-view]'));
  let session = null;
  let toastTimer;
  let cachedLink = null;
  let cachedLinkKey = '';
  shareService.subscribe?.(() => {
    cachedLink = null;
    cachedLinkKey = '';
  });

  function notify(msg) {
    clearTimeout(toastTimer);
    toast.textContent = msg;
    toastTimer = setTimeout(() => { toast.textContent = ''; }, 2350);
  }

  function syncControls(s) {
    const mode = s.wide ? 'wide' : 'vertical';
    for (const button of views) {
      button.setAttribute('aria-pressed', button.dataset.view === mode);
      button.disabled = !s.frame || !s.link || s.busy;
    }
    wrap.setAttribute('aria-busy', String(s.busy));
    refresh.disabled = s.busy;
    download.disabled = (!s.src && !s.pngPromise) || s.busy;
    copy.disabled = !s.link;
  }

  async function build(s, recapture) {
    if (s.busy) return;
    s.busy = true;
    const gen = (s.gen || 0) + 1;
    s.gen = gen;
    syncControls(s);
    if (!s.src && !s.canvas) wrap.textContent = '正在截取当前画面并合成海报…';
    try {
      if (recapture) {
        const stats = getPosterContext();
        const linkKey = (stats.stageId || 'overview') + '|' + (shareService.isLoggedIn() ? '1' : '0');
        const linkPromise = (s.link && s.stats?.stageId === stats.stageId)
          ? s.link
          : (cachedLink && cachedLinkKey === linkKey
            ? cachedLink
            : shareService.createShareLink({ stage: stats.stageId || 'overview', scene: 'stage_poster' }).then(res => {
                if (res && res.mode === 'platform') { cachedLink = res; cachedLinkKey = linkKey; }
                return res;
              }));
        const [frame, art, link] = await Promise.all([
          captureFrame(),
          loadPosterArt(),
          linkPromise,
        ]);
        if (session !== s || s.gen !== gen) return;
        if (!frame?.canvas) throw new Error('No snapshot');
        stats.playerName = shareService.getUserName() || stats.playerName || '';
        stats.dateLabel = localDate();
        Object.assign(s, { frame, art, link, stats });
        get('#sh-wx-tip').hidden = link.platform !== 'wx_mini';
      }
      const longLink = new TextEncoder().encode(s.link.url).length > QR_MAX_BYTES;
      const url = longLink ? location.origin + location.pathname : s.link.url;
      // 先同步挂出 Canvas 预览实现瞬时出图，随后后台异步编码 PNG 换回 <img> 支持微信长按保存。
      const canvasEl = renderPosterCanvas({ ...s, url });
      canvasEl.className = 'sh-poster-img';
      canvasEl.setAttribute('role', 'img');
      canvasEl.setAttribute('aria-label', '中国足球小将十周年探索乐园纪念海报 · ' + s.stats.stageLabel);
      if (session !== s || s.gen !== gen) return;
      s.canvas = canvasEl;
      s.pngPromise = null;
      if (s.src) { URL.revokeObjectURL(s.src); s.src = ''; }
      root.classList.toggle('share-wide', s.wide);
      wrap.replaceChildren(canvasEl);
      s.busy = false;
      syncControls(s);

      const pngTask = new Promise((resolve, reject) => {
        requestAnimationFrame(() => {
          encodePosterPng(canvasEl).then(resolve, reject);
        });
      });
      s.pngPromise = pngTask;
      void pngTask.then(png => {
        if (session !== s || s.gen !== gen) return;
        const img = new Image();
        img.className = 'sh-poster-img';
        img.alt = '中国足球小将十周年探索乐园纪念海报 · ' + s.stats.stageLabel;
        img.src = URL.createObjectURL(png);
        if (s.src) URL.revokeObjectURL(s.src);
        s.src = img.src;
        wrap.replaceChildren(img);
        syncControls(s);
      }).catch(() => {});

      if (longLink) notify('专属链接过长，扫码可进入乐园，复制可获取完整链接');
      if (!s.rewardChecked) {
        s.rewardChecked = true;
        Promise.resolve().then(() => onShared?.(s.link)).then(note => {
          if (session === s && note && !longLink) notify(note);
        }).catch(() => {}); // 奖励请求失败不能覆盖已生成的纪念票。
      }
    } catch (error) {
      if (session !== s) return;
      console.warn('生成探索海报失败', error);
      if (s.src) URL.revokeObjectURL(s.src);
      s.src = '';
      s.canvas = null;
      s.pngPromise = null;
      wrap.textContent = '海报合成遇到一点问题，请点击「重新截取」再试。';
    } finally {
      s.busy = false;
      if (session === s) syncControls(s);
    }
  }

  function open(afterClose = null) {
    if (session) return;
    session = {
      wide: false, gen: 0, lastFocus: document.activeElement,
      returnTo: typeof afterClose === 'function' ? afterClose : null,
    };
    root.classList.add('open');
    get('#sh-close-btn').focus({ preventScroll: true });
    void build(session, true);
  }

  function close() {
    if (!session) return;
    const s = session;
    session = null;
    if (s.src) URL.revokeObjectURL(s.src);
    clearTimeout(toastTimer);
    toast.textContent = '';
    wrap.replaceChildren();
    get('#sh-wx-tip').hidden = true;
    root.classList.remove('open', 'share-wide');
    s.lastFocus?.focus({ preventScroll: true });
    s.returnTo?.();
  }

  root.addEventListener('click', async e => {
    if (e.target === root) return close();
    const button = e.target.closest('button');
    const s = session;
    if (!s || !button || button.disabled) return;
    sfx.pop?.(1);
    if (button.id === 'sh-close-btn') return close();
    if (button === refresh) return build(s, true);
    if (button === copy) {
      const copied = await copyText(s.link.url, root);
      if (session === s) {
        if (copied) notify('分享链接已复制');
        else window.prompt('请手动复制分享链接', s.link.url);
      }
    } else if (button === download) {
      let href = s.src;
      if (!href && s.pngPromise) {
        const gen = s.gen;
        try {
          const blob = await s.pngPromise;
          if (session !== s || s.gen !== gen) return;
          href = s.src || URL.createObjectURL(blob);
          if (!s.src) s.src = href;
        } catch {
          if (session === s) notify('海报导出失败，请稍后重试');
          return;
        }
      }
      if (!href) return;
      const a = document.createElement('a');
      a.href = href;
      a.download = '小将探索乐园海报_' + s.stats.dateLabel + (s.wide ? '_横版' : '_竖版') + '.png';
      document.body.append(a);
      a.click();
      a.remove();
      notify('已开始下载海报');
    } else if (button.dataset.view && button.getAttribute('aria-pressed') !== 'true') {
      s.wide = button.dataset.view === 'wide';
      void build(s, false);
    }
  });

  for (const event of ['pointerdown', 'pointerup', 'wheel', 'keyup']) {
    root.addEventListener(event, e => e.stopPropagation());
  }
  root.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const buttons = root.querySelectorAll('button:enabled');
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    }
  });
  return {
    open,
    close,
    isOpen: () => !!session,
    preload: () => { void loadPosterArt().catch(() => {}); },
  };
}
