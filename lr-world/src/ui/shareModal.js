// ============================================================================
// 阶段收获纪念海报 & 扫码分享弹窗（shareModal.js）
// 视觉风格：与乐园统一的暖奶油手账风（#FFFBF2 / #DFD3BC / #3A322C），清晰黑体排版
// 移动端兼容性：海报 <img> 独立开启 -webkit-touch-callout: default 与 user-select: auto
// ============================================================================
import { sfx } from '../audio.js';
import { drawQRToCanvas } from '../services/qrCode.js';
import { shareService } from '../services/shareService.js';

const UI_FONT = '"PingFang SC", "Microsoft YaHei UI", "Hiragino Sans GB", "Noto Sans SC", system-ui, -apple-system, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawCoverImage(ctx, srcCanvas, dx, dy, dw, dh) {
  const sw = srcCanvas.width || 1;
  const sh = srcCanvas.height || 1;
  const srcRatio = sw / sh;
  const dstRatio = dw / dh;
  let sx = 0, sy = 0, cw = sw, ch = sh;
  if (srcRatio > dstRatio) {
    cw = sh * dstRatio;
    sx = (sw - cw) * 0.5;
  } else {
    ch = sw / dstRatio;
    sy = (sh - ch) * 0.5;
  }
  ctx.drawImage(srcCanvas, sx, sy, cw, ch, dx, dy, dw, dh);
}

function synthesizePosterDataUrl({ snapshot, shareUrl, stats }) {
  const W = 750;
  const H = 1140;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. 暖奶油手账底纸 + 极轻方格纹理
  ctx.fillStyle = '#FAF3E3';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(182, 160, 124, 0.16)';
  ctx.lineWidth = 1;
  for (let gx = 30; gx < W; gx += 36) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
  }
  for (let gy = 30; gy < H; gy += 36) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
  }

  // 外圈手账虚线边框
  ctx.save();
  roundRect(ctx, 26, 26, W - 52, H - 52, 34);
  ctx.fillStyle = '#FFFDF7';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#DFD0B5';
  ctx.stroke();
  roundRect(ctx, 40, 40, W - 80, H - 80, 24);
  ctx.setLineDash([8, 7]);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#D9BE8F';
  ctx.stroke();
  ctx.restore();

  // 2. 顶部徽章与主标题
  ctx.save();
  roundRect(ctx, 68, 66, 212, 42, 21);
  ctx.fillStyle = '#C95749';
  ctx.fill();
  ctx.font = `700 20px ${UI_FONT}`;
  ctx.fillStyle = '#FFFDF7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('十周年限定探索海报', 174, 88);

  const dateText = stats.dateLabel || '';
  ctx.textAlign = 'right';
  ctx.font = `600 20px ${UI_FONT}`;
  ctx.fillStyle = '#8B7963';
  ctx.fillText(dateText, W - 68, 88);

  ctx.textAlign = 'left';
  ctx.font = `800 42px ${UI_FONT}`;
  ctx.fillStyle = '#332B24';
  ctx.fillText('中国足球小将', 68, 152);
  ctx.font = `700 26px ${UI_FONT}`;
  ctx.fillStyle = '#456494';
  ctx.fillText('3D 探索乐园 · 我的打卡纪念', 68, 198);
  ctx.restore();

  // 3. 实时 3D 展馆画面相框
  const imgX = 68, imgY = 232, imgW = W - 136, imgH = 446;
  ctx.save();
  roundRect(ctx, imgX - 6, imgY - 6, imgW + 12, imgH + 12, 24);
  ctx.fillStyle = '#F2E7D2';
  ctx.fill();
  roundRect(ctx, imgX, imgY, imgW, imgH, 20);
  ctx.clip();
  if (snapshot) {
    drawCoverImage(ctx, snapshot, imgX, imgY, imgW, imgH);
  } else {
    const grad = ctx.createLinearGradient(0, imgY, 0, imgY + imgH);
    grad.addColorStop(0, '#DCE8D2');
    grad.addColorStop(1, '#F5EEDB');
    ctx.fillStyle = grad;
    ctx.fillRect(imgX, imgY, imgW, imgH);
    ctx.fillStyle = '#4A5F4A';
    ctx.font = `700 28px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('中国足球小将十周年探索乐园', W / 2, imgY + imgH / 2);
  }
  ctx.restore();

  // 照片上浮贴纸：当前展区标签
  if (stats.stageLabel) {
    ctx.save();
    ctx.font = `700 20px ${UI_FONT}`;
    const label = `当前位置 · ${stats.stageLabel}`;
    const tw = Math.min(imgW - 36, ctx.measureText(label).width + 36);
    roundRect(ctx, imgX + 18, imgY + 18, tw, 40, 20);
    ctx.fillStyle = 'rgba(255, 251, 242, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(69, 100, 148, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#334C73';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, imgX + 36, imgY + 39);
    ctx.restore();
  }

  // 4. 阶段收获 3 格数据卡片
  const cardY = 708;
  const gap = 16;
  const cw = (W - 136 - gap * 2) / 3;
  const tiles = [
    { label: '已探索展区', value: `${stats.visited}/${stats.totalStages}`, color: '#456494' },
    { label: '收集球星卡', value: `${stats.cards}/${stats.totalCards}`, color: '#C95749' },
    { label: '纪念物 / 星章', value: `${stats.souvenirs} 件`, color: '#C28A32' },
  ];
  tiles.forEach((tile, i) => {
    const tx = 68 + i * (cw + gap);
    ctx.save();
    roundRect(ctx, tx, cardY, cw, 114, 18);
    ctx.fillStyle = '#F7EFE0';
    ctx.fill();
    ctx.strokeStyle = '#E4D4B8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 32px ${UI_FONT}`;
    ctx.fillStyle = tile.color;
    ctx.fillText(tile.value, tx + cw / 2, cardY + 46);
    ctx.font = `600 18px ${UI_FONT}`;
    ctx.fillStyle = '#6E5F4E';
    ctx.fillText(tile.label, tx + cw / 2, cardY + 84);
    ctx.restore();
  });

  // 5. 底部二维码 + 探索者信息卡片
  const footY = 852;
  ctx.save();
  roundRect(ctx, 68, footY, W - 136, 224, 22);
  ctx.fillStyle = '#F2EAD9';
  ctx.fill();
  ctx.strokeStyle = '#DFCFAF';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 左侧文案
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `700 26px ${UI_FONT}`;
  ctx.fillStyle = '#332B24';
  ctx.fillText(stats.playerName ? `${stats.playerName} 的专属邀请` : '邀你一起走进 3D 球场', 100, footY + 34);
  ctx.font = `600 20px ${UI_FONT}`;
  ctx.fillStyle = '#6B5D4D';
  ctx.fillText('扫码直达乐园，重温六届', 100, footY + 80);
  ctx.fillText('2034杯与远征传奇时刻', 100, footY + 112);

  if (stats.serialNo) {
    roundRect(ctx, 100, footY + 158, 198, 36, 18);
    ctx.fillStyle = '#456494';
    ctx.fill();
    ctx.font = `700 18px ${UI_FONT}`;
    ctx.fillStyle = '#FFFDF7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`编号 ${stats.serialNo}`, 199, footY + 177);
  }

  // 右侧纯 JS QR 二维码
  const qrBoxSize = 176;
  const qrX = W - 68 - qrBoxSize - 24;
  const qrY = footY + 24;
  roundRect(ctx, qrX - 8, qrY - 8, qrBoxSize + 16, qrBoxSize + 16, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  try {
    drawQRToCanvas(ctx, shareUrl, qrX, qrY, qrBoxSize, { fg: '#2C251F', bg: '#FFFFFF', quiet: 2 });
  } catch {
    ctx.fillStyle = '#8B7963';
    ctx.font = `600 16px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('二维码生成中', qrX + qrBoxSize / 2, qrY + qrBoxSize / 2);
  }
  ctx.restore();

  return canvas.toDataURL('image/png');
}

export function createShareModal({ getPosterContext, captureFrame, onShared } = {}) {
  const style = document.createElement('style');
  style.textContent = `
    .sh-backdrop {
      position: fixed;
      inset: 0;
      z-index: 88;
      background: rgba(34, 28, 22, 0.52);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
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
    .sh-backdrop.open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
    }
    .sh-card {
      position: relative;
      width: min(440px, 100%);
      max-height: min(92vh, 800px);
      background: #FFFBF2;
      border: 2px solid #DFD3BC;
      border-radius: 24px;
      padding: 18px 20px 16px;
      box-shadow: 0 24px 60px rgba(32, 24, 16, 0.36);
      color: #3A322C;
      display: flex;
      flex-direction: column;
      gap: 12px;
      overflow-y: auto;
      transform: translateY(10px) scale(0.97);
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .sh-backdrop.open .sh-card { transform: translateY(0) scale(1); }
    .sh-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      padding-right: 36px;
    }
    .sh-title {
      margin: 0;
      font-size: 19px;
      font-weight: 800;
      color: #2D251E;
      line-height: 1.25;
    }
    .sh-sub {
      margin: 3px 0 0;
      font-size: 12px;
      color: #7B6C5B;
    }
    .sh-close {
      position: absolute;
      top: 14px;
      right: 14px;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 1.8px solid #D5C6AE;
      background: #FFFDF8;
      color: #5C4F42;
      font-size: 18px;
      line-height: 1;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .sh-close:hover { background: #F7ECDA; }
    .sh-poster-wrap {
      flex: 0 0 auto;
      background: #F3EADC;
      border: 1.5px solid #E3D4BC;
      border-radius: 16px;
      padding: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 220px;
    }
    .sh-poster-img {
      display: block;
      width: auto;
      height: auto;
      max-width: min(100%, 272px);
      max-height: 44vh;
      border-radius: 12px;
      box-shadow: 0 8px 24px rgba(42, 34, 24, 0.16);
      /* 必须开启长按保存菜单，兼容手机微信/小红书手动保存 */
      user-select: auto !important;
      -webkit-user-select: auto !important;
      -webkit-touch-callout: default !important;
      pointer-events: auto;
    }
    .sh-loading {
      font-size: 13px;
      color: #7B6C5B;
      padding: 40px 12px;
    }
    .sh-notice {
      font-size: 12px;
      line-height: 1.5;
      color: #5E5042;
      background: #F5ECDB;
      border: 1px solid #E3D2B5;
      border-radius: 12px;
      padding: 8px 11px;
    }
    .sh-notice.wx {
      background: #FFF4D4;
      border-color: #E7C268;
      color: #6B4D18;
      font-weight: 700;
    }
    .sh-actions {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
    .sh-btn {
      border-radius: 12px;
      padding: 10px 12px;
      font-family: ${UI_FONT};
      font-size: 13px;
      font-weight: 800;
      cursor: pointer;
      border: 1.8px solid transparent;
      transition: transform 0.12s ease, opacity 0.12s ease;
    }
    .sh-btn:active { transform: scale(0.98); }
    .sh-btn-primary {
      background: #C95749;
      color: #FFFDF8;
      border-color: #A84337;
    }
    .sh-btn-secondary {
      background: #FFFDF8;
      color: #3A322C;
      border-color: #D2C3AA;
    }
    .sh-btn-full {
      grid-column: 1 / -1;
      padding: 8px 12px;
      font-size: 12px;
      font-weight: 700;
      background: #F6EFE2;
      color: #5C4F42;
      border-color: #DED0B8;
    }
    .sh-guide {
      font-size: 11.5px;
      color: #847462;
      text-align: center;
      line-height: 1.45;
    }
    .sh-toast {
      display: none;
      text-align: center;
      background: #EAF5EA;
      border: 1.5px solid #9EC99F;
      color: #2E6431;
      font-size: 12.5px;
      font-weight: 700;
      padding: 7px 12px;
      border-radius: 12px;
      line-height: 1.4;
    }
    .sh-toast.show { display: block; }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'sh-backdrop';
  root.id = 'share-poster-modal';
  root.innerHTML = `
    <div class="sh-card" role="dialog" aria-modal="true" aria-label="分享探索海报">
      <div class="sh-head">
        <div>
          <h3 class="sh-title">分享我的探索海报</h3>
          <p class="sh-sub">生成含当前场景与扫码入口的纪念海报，可保存至朋友圈或小红书</p>
        </div>
        <button type="button" class="sh-close" id="sh-close-btn" aria-label="关闭">×</button>
      </div>
      <div class="sh-poster-wrap" id="sh-poster-wrap">
        <div class="sh-loading">正在截取当前画面并合成海报…</div>
      </div>
      <div class="sh-notice" id="sh-notice">正在准备分享链接…</div>
      <div class="sh-notice wx" id="sh-wx-tip" style="display:none">微信小程序提示：点击右上角「···」→「发送给朋友」即可转发卡片。</div>
      <div class="sh-toast" id="sh-toast" role="status" aria-live="polite"></div>
      <div class="sh-actions">
        <button type="button" class="sh-btn sh-btn-primary" id="sh-download-btn">下载 PNG 海报</button>
        <button type="button" class="sh-btn sh-btn-secondary" id="sh-copy-btn">复制分享链接</button>
        <button type="button" class="sh-btn sh-btn-full" id="sh-refresh-btn">重新截取当前画面</button>
      </div>
      <div class="sh-guide">📱 手机端：直接<b>长按上方海报图片</b>保存到相册（或截屏）后发布到朋友圈 / 小红书</div>
    </div>
  `;
  ['pointerdown', 'pointerup', 'wheel', 'keydown', 'keyup'].forEach((ev) => {
    root.addEventListener(ev, (e) => e.stopPropagation());
  });
  document.body.appendChild(root);

  const wrap = root.querySelector('#sh-poster-wrap');
  const noticeEl = root.querySelector('#sh-notice');
  const wxTipEl = root.querySelector('#sh-wx-tip');
  const toastEl = root.querySelector('#sh-toast');
  let currentDataUrl = '';
  let currentShareUrl = '';
  let toastTimer = null;
  let busy = false;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  async function buildPoster() {
    if (busy) return;
    busy = true;
    wrap.innerHTML = '<div class="sh-loading">正在截取当前画面并合成海报…</div>';
    noticeEl.textContent = '正在准备分享链接与二维码…';
    try {
      const snapshot = captureFrame?.() || null;
      const ctx = getPosterContext?.() || {};
      const linkInfo = await shareService.createShareLink({
        stage: ctx.stageId || 'overview',
        scene: 'stage_poster',
      });
      currentShareUrl = linkInfo.url;
      const stats = {
        stageLabel: ctx.stageLabel || '全园全景',
        visited: ctx.visited ?? 0,
        totalStages: ctx.totalStages ?? 14,
        cards: ctx.cards ?? 0,
        totalCards: ctx.totalCards ?? 37,
        souvenirs: ctx.souvenirs ?? 0,
        serialNo: ctx.serialNo || '',
        playerName: shareService.getUserName() || ctx.playerName || '',
        dateLabel: new Date().toISOString().slice(0, 10),
      };
      currentDataUrl = synthesizePosterDataUrl({ snapshot, shareUrl: currentShareUrl, stats });
      const img = document.createElement('img');
      img.className = 'sh-poster-img';
      img.src = currentDataUrl;
      img.alt = '中国足球小将十周年探索乐园纪念海报';
      wrap.innerHTML = '';
      wrap.appendChild(img);
      noticeEl.textContent = linkInfo.notice || '海报已生成，可直接保存或复制链接分享。';
      wxTipEl.style.display = linkInfo.platform === 'wx_mini' ? 'block' : 'none';
      const rewardNote = await onShared?.({ mode: linkInfo.mode, shareCode: linkInfo.shareCode });
      if (rewardNote) showToast(rewardNote);
    } catch {
      wrap.innerHTML = '<div class="sh-loading">海报合成遇到一点问题，请点击「重新截取」再试。</div>';
      noticeEl.textContent = '请检查当前环境后重试。';
    } finally {
      busy = false;
    }
  }

  root.querySelector('#sh-close-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    close();
  });
  root.addEventListener('click', (e) => {
    if (e.target === root) close();
  });
  root.querySelector('#sh-refresh-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    void buildPoster();
  });
  root.querySelector('#sh-download-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (!currentDataUrl) return showToast('海报尚未生成');
    sfx.pop?.(1);
    const a = document.createElement('a');
    a.href = currentDataUrl;
    a.download = `小将探索乐园海报_${new Date().toISOString().slice(0, 10)}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('已开始下载海报 PNG');
  });
  root.querySelector('#sh-copy-btn').addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!currentShareUrl) return showToast('分享链接尚未准备好');
    sfx.pop?.(1);
    try {
      await navigator.clipboard.writeText(currentShareUrl);
      showToast('分享链接已复制');
    } catch {
      const inp = document.createElement('textarea');
      inp.value = currentShareUrl;
      inp.style.position = 'fixed';
      inp.style.opacity = '0';
      document.body.appendChild(inp);
      inp.select();
      try {
        document.execCommand('copy');
        showToast('分享链接已复制');
      } catch {
        showToast('请手动长按复制链接');
      }
      inp.remove();
    }
  });

  function open() {
    root.classList.add('open');
    void buildPoster();
  }
  function close() {
    root.classList.remove('open');
  }

  return {
    open,
    close,
    isOpen: () => root.classList.contains('open'),
  };
}
