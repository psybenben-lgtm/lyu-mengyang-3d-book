// 南门票根亭交互专属纪念票弹窗（固定横向锯齿票根，保留下载 / 复制 / 重拍与每日分享礼）
import { sfx } from '../audio.js';
import { shareService } from '../services/shareService.js';
import { QR_MAX_BYTES } from '../services/qrCode.js';
import { encodePosterPng, loadPosterArt, renderTicketCanvas } from './ticketPoster.js';
import './ticketModal.css';

function icon(d) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
}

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

export function createTicketShareModal({ captureFrame, getSerialNo, onShared } = {}) {
  const root = document.createElement('div');
  root.id = 'ticket-share-modal';
  root.className = 'sh-backdrop ticket-modal';
  root.innerHTML = `
    <section class="share-book" role="dialog" aria-modal="true" aria-labelledby="ticket-share-title">
      <h3 id="share-title"><span id="ticket-share-title">我的专属入园纪念票</span></h3>
      <button type="button" id="tk-close-btn" aria-label="关闭">${icon('M5 5l14 14M5 19 19 5')}</button>
      <div id="tk-poster-wrap" aria-live="polite"></div>
      <div class="share-tools">
        <div class="share-camera" aria-hidden="true"></div>
        <div class="ticket-stub-badge" id="tk-serial-pill">🎟️ 专属编号 NO.001024</div>
        <div class="share-actions">
          <button type="button" id="tk-download-btn">${icon('M12 2v13m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4')}下载 PNG 纪念票</button>
          <button type="button" id="tk-copy-btn">${icon('M10 14l4-4M8 11l-3 3a4.25 4.25 0 0 0 6 6l3-3M16 13l3-3a4.25 4.25 0 0 0-6-6l-3 3')}复制分享链接</button>
          <button type="button" id="tk-refresh-btn">${icon('M3 8V4h4m10 0h4v4M3 16v4h4m10 0h4v-4M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0')}重拍门口画面</button>
        </div>
        <div id="tk-wx-tip" hidden>微信小程序提示：点击右上角「···」→「发送给朋友」即可转发。</div>
      </div>
      <div id="tk-toast" role="status" aria-live="polite"></div>
    </section>`;
  document.body.append(root);

  const get = selector => root.querySelector(selector);
  const wrap = get('#tk-poster-wrap');
  const toast = get('#tk-toast');
  const serialPill = get('#tk-serial-pill');
  const copy = get('#tk-copy-btn');
  const download = get('#tk-download-btn');
  const refresh = get('#tk-refresh-btn');
  let session = null;
  let toastTimer;

  function notify(msg) {
    clearTimeout(toastTimer);
    toast.textContent = msg;
    toastTimer = setTimeout(() => { toast.textContent = ''; }, 2400);
  }

  function syncControls(s) {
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
    if (!s.src && !s.canvas) wrap.textContent = '正在盖章制作专属入园票…';
    try {
      if (recapture) {
        const serialNo = s.serialNo || getSerialNo?.() || 'NO.001024';
        serialPill.textContent = `🎟️ 专属编号 ${serialNo}`;
        const linkPromise = s.link
          ? Promise.resolve(s.link)
          : shareService.createShareLink({ stage: 'entrance', scene: 'entrance_ticket' });
        const [frame, art, link] = await Promise.all([
          captureFrame(),
          loadPosterArt(),
          linkPromise,
        ]);
        if (session !== s || s.gen !== gen) return;
        if (!frame?.canvas) throw new Error('No entrance snapshot');
        const stats = {
          serialNo,
          dateLabel: localDate(),
        };
        Object.assign(s, { frame, art, link, stats });
        get('#tk-wx-tip').hidden = link.platform !== 'wx_mini';
      }
      const longLink = new TextEncoder().encode(s.link.url).length > QR_MAX_BYTES;
      const url = longLink ? location.origin + location.pathname : s.link.url;
      const canvasEl = renderTicketCanvas({ frame: s.frame, art: s.art, stats: s.stats, url });
      canvasEl.className = 'sh-poster-img';
      canvasEl.setAttribute('role', 'img');
      canvasEl.setAttribute('aria-label', '中国足球小将十周年入园纪念票 · ' + s.stats.serialNo);
      if (session !== s || s.gen !== gen) return;
      s.canvas = canvasEl;
      s.pngPromise = null;
      if (s.src) { URL.revokeObjectURL(s.src); s.src = ''; }
      wrap.replaceChildren(canvasEl);
      s.busy = false;
      syncControls(s);

      const pngTask = new Promise((resolve, reject) => {
        requestAnimationFrame(() => encodePosterPng(canvasEl).then(resolve, reject));
      });
      s.pngPromise = pngTask;
      void pngTask.then(png => {
        if (session !== s || s.gen !== gen) return;
        const img = new Image();
        img.className = 'sh-poster-img';
        img.alt = '中国足球小将十周年入园纪念票 · ' + s.stats.serialNo;
        img.src = URL.createObjectURL(png);
        if (s.src) URL.revokeObjectURL(s.src);
        s.src = img.src;
        wrap.replaceChildren(img);
        syncControls(s);
      }).catch(() => {});

      if (longLink) notify('专属链接过长，扫码可进乐园，复制可获完整链接');
      if (!s.rewardChecked) {
        s.rewardChecked = true;
        Promise.resolve().then(() => onShared?.(s.link)).then(note => {
          if (session === s && note && !longLink) notify(note);
        }).catch(() => {});
      }
    } catch (error) {
      if (session !== s) return;
      console.warn('生成入园纪念票失败', error);
      wrap.textContent = '纪念票生成遇到一点问题，请点「重拍门口画面」再试。';
    } finally {
      s.busy = false;
      if (session === s) syncControls(s);
    }
  }

  function open(serialNo = null, afterClose = null) {
    if (session) return;
    session = {
      serialNo: serialNo || getSerialNo?.() || 'NO.001024',
      gen: 0,
      busy: false,
      lastFocus: document.activeElement,
      afterClose: typeof afterClose === 'function' ? afterClose : null,
    };
    serialPill.textContent = `🎟️ 专属编号 ${session.serialNo}`;
    root.classList.add('open');
    get('#tk-close-btn').focus({ preventScroll: true });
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
    get('#tk-wx-tip').hidden = true;
    root.classList.remove('open');
    s.lastFocus?.focus({ preventScroll: true });
    if (s.afterClose) {
      const serial = s.stats?.serialNo || s.serialNo;
      setTimeout(() => s.afterClose(serial), 0);
    }
  }

  root.addEventListener('click', async e => {
    if (e.target === root) return close();
    const button = e.target.closest('button');
    const s = session;
    if (!s || !button || button.disabled) return;
    sfx.pop?.(1);
    if (button.id === 'tk-close-btn') return close();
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
          if (session === s) notify('纪念票导出失败，请稍后重试');
          return;
        }
      }
      if (!href) return;
      const a = document.createElement('a');
      a.href = href;
      a.download = `小将十周年入园票_${s.stats.serialNo}_${s.stats.dateLabel}.png`;
      document.body.append(a);
      a.click();
      a.remove();
      notify('已开始下载纪念票');
    }
  });

  for (const event of ['pointerdown', 'pointerup', 'wheel', 'keyup']) {
    root.addEventListener(event, e => e.stopPropagation());
  }
  root.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') close();
  });

  return {
    open,
    close,
    isOpen: () => !!session,
  };
}
