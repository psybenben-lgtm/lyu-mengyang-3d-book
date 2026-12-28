// ============================================================================
// 私密加密建议信箱弹窗 UI（mailboxModal.js）
// 视觉风格：暖奶油手账风（#FFFBF2 / #DFD3BC / #3A322C），清晰黑体排版
// 隐私原则：
//   - 普通玩家仅可投递加密建议，看不到任何他人留言、调试标签或管理入口
//   - 隐藏作者入口：2 秒内连续点击弹窗标题「乐园建议信箱」5 次，弹出「作者解密导出」面板
//   - 私钥仅保留在当前 JS 内存输入框/局部对象中，关闭或返回立即清空销毁
// ============================================================================
import { sfx } from '../audio.js';
import { mailboxService, MAILBOX_DAILY_LIMIT } from '../services/mailboxService.js';
import { checkMailboxText, MAILBOX_MIN_LEN, MAILBOX_MAX_LEN } from '../services/mailboxFilter.js';

const UI_FONT = '"PingFang SC", "Microsoft YaHei UI", "Hiragino Sans GB", "Noto Sans SC", system-ui, -apple-system, sans-serif';

const ZONE_OPTIONS = [
  { id: 'overview', label: '全园通用' },
  { id: 'entrance', label: '入园欢迎站' },
  { id: 'gacha', label: '星光抽卡' },
  { id: 'cup2034', label: '2034杯' },
  { id: 'expedition', label: '远征列车' },
  { id: 'brand_reserved', label: '小将品牌馆' },
  { id: 'dream_space', label: '军工造梦营' },
  { id: 'sea_bay', label: '出海码头' },
  { id: 'trophy_gallery', label: '荣耀纪念台' },
  { id: 'star_cup', label: '2018 星空杯' },
  { id: 'italy_flip', label: '意大利Sigismondi Cup杯' },
  { id: 'surf_cup', label: '西班牙冲浪杯' },
  { id: 'recruit', label: '一纸招募' },
  { id: 'home', label: '我的家园' },
];

export function createMailboxModal({ onSubmitted, onQuotaChange, getCurrentZone, service = mailboxService } = {}) {
  const style = document.createElement('style');
  style.textContent = `
    .mb-backdrop {
      position: fixed;
      inset: 0;
      z-index: 88;
      background: rgba(34, 28, 22, 0.50);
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
    .mb-backdrop.open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
    }
    .mb-card {
      position: relative;
      width: min(500px, 100%);
      max-height: min(90vh, 720px);
      background: #FFFBF2;
      border: 2px solid #DFD3BC;
      border-radius: 24px;
      padding: 20px 22px 18px;
      box-shadow: 0 24px 60px rgba(32, 24, 16, 0.36);
      color: #3A322C;
      display: flex;
      flex-direction: column;
      gap: 12px;
      overflow-y: auto;
      transform: translateY(10px) scale(0.97);
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .mb-backdrop.open .mb-card { transform: translateY(0) scale(1); }
    .mb-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      padding-right: 36px;
    }
    .mb-title {
      margin: 0;
      font-size: 19px;
      font-weight: 800;
      color: #2D251E;
      line-height: 1.25;
      user-select: none;
      -webkit-user-select: none;
    }
    .mb-sub {
      margin: 4px 0 0;
      font-size: 12px;
      line-height: 1.45;
      color: #7B6C5B;
    }
    .mb-close {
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
    .mb-close:hover { background: #F7ECDA; }

    .mb-status-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
    }
    .mb-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11.5px;
      font-weight: 700;
      padding: 4px 11px;
      border-radius: 999px;
      background: #F4ECDC;
      border: 1px solid #DFD0B5;
      color: #5A4D3E;
      white-space: nowrap;
    }
    .mb-pill.quota { background: #FCEBE7; border-color: #E5BCB2; color: #A24136; }
    .mb-pill.quota.empty { background: #EEEAE4; border-color: #CEC6BB; color: #7C7369; }
    .mb-zone-wrap {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11.5px;
      color: #6B5C4B;
      font-weight: 700;
    }
    .mb-zone-select {
      font-family: ${UI_FONT};
      font-size: 11.5px;
      font-weight: 700;
      color: #365278;
      background: #EEF3F8;
      border: 1px solid #C2D2E4;
      border-radius: 999px;
      padding: 4px 10px;
      outline: none;
      cursor: pointer;
    }

    .mb-composer {
      background: #F7F0E2;
      border: 1.5px solid #E3D4BC;
      border-radius: 16px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .mb-textarea {
      width: 100%;
      box-sizing: border-box;
      min-height: 112px;
      max-height: 180px;
      resize: vertical;
      border: 1.5px solid #DCCBB0;
      border-radius: 12px;
      padding: 10px 12px;
      background: #FFFDF8;
      color: #332B24;
      font-family: ${UI_FONT};
      font-size: 13.5px;
      line-height: 1.55;
      outline: none;
    }
    .mb-textarea:focus {
      border-color: #456494;
      box-shadow: 0 0 0 2.5px rgba(69, 100, 148, 0.16);
    }
    .mb-textarea:disabled { background: #F0EAE0; color: #8B7E70; cursor: not-allowed; }
    .mb-textarea.mono {
      min-height: 120px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11.5px;
      line-height: 1.4;
    }
    .mb-composer-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .mb-meta {
      font-size: 11.5px;
      color: #7D6D5C;
      line-height: 1.4;
    }
    .mb-submit-btn {
      border: 1.8px solid #A84337;
      background: #C95749;
      color: #FFFDF8;
      font-family: ${UI_FONT};
      font-size: 13px;
      font-weight: 800;
      padding: 8px 20px;
      border-radius: 999px;
      cursor: pointer;
      white-space: nowrap;
      transition: transform 0.12s ease, opacity 0.12s ease;
    }
    .mb-submit-btn:hover:not(:disabled) { transform: translateY(-1px); background: #BA4C3E; }
    .mb-submit-btn:disabled {
      background: #C8BFB3;
      border-color: #B4AA9D;
      cursor: not-allowed;
    }

    .mb-alert {
      display: none;
      font-size: 12px;
      line-height: 1.45;
      padding: 7px 11px;
      border-radius: 10px;
      font-weight: 600;
    }
    .mb-alert.show { display: block; }
    .mb-alert.warn { background: #FFF2E0; border: 1px solid #E8BE88; color: #9C4E1C; }
    .mb-alert.err { background: #FDEAE7; border: 1px solid #E4B2A9; color: #A23B30; }
    .mb-alert.ok { background: #EAF4EA; border: 1px solid #B5D4B3; color: #2F6631; }

    .mb-player-view, .mb-author-view {
      display: flex;
      flex-direction: column;
      gap: 11px;
    }
    .mb-hidden { display: none !important; }

    .mb-author-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .mb-author-note {
      font-size: 11.5px;
      line-height: 1.45;
      color: #6B5B4A;
      background: #F4ECDC;
      border: 1px solid #DFD0B5;
      border-radius: 10px;
      padding: 7px 10px;
    }
    .mb-ghost-btn {
      border: 1.4px solid #CFC0A7;
      background: #FFFDF8;
      color: #54473A;
      font-family: ${UI_FONT};
      font-size: 11.5px;
      font-weight: 700;
      padding: 4px 11px;
      border-radius: 999px;
      cursor: pointer;
    }
    .mb-ghost-btn:hover { background: #F6ECDA; }
    .mb-stats-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 6px;
    }
    .mb-stat-cell {
      background: #FFFDF8;
      border: 1.3px solid #E2D4BC;
      border-radius: 10px;
      padding: 7px 4px;
      text-align: center;
    }
    .mb-stat-val { font-size: 16px; font-weight: 800; color: #2F486B; }
    .mb-stat-lbl { font-size: 10.5px; color: #847461; margin-top: 2px; }
    .mb-export-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .mb-exp-btn {
      flex: 1;
      border: 1.5px solid #8EA7C4;
      background: #EEF3F8;
      color: #2F486B;
      border-radius: 10px;
      padding: 8px 12px;
      font-family: ${UI_FONT};
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
    }
    .mb-exp-btn:hover:not(:disabled) { background: #E1EBF5; }
    .mb-exp-btn:disabled { opacity: 0.48; cursor: not-allowed; }

    .mb-toast {
      position: fixed;
      top: 24px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 98;
      background: #2E6431;
      color: #FFFDF8;
      font-family: ${UI_FONT};
      font-size: 13px;
      font-weight: 700;
      padding: 9px 18px;
      border-radius: 999px;
      box-shadow: 0 10px 26px rgba(32, 24, 16, 0.28);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease;
      white-space: nowrap;
      max-width: 90vw;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .mb-toast.show { opacity: 1; }
  `;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.className = 'mb-backdrop';
  root.id = 'mailbox-modal';
  root.innerHTML = `
    <div class="mb-card" role="dialog" aria-modal="true" aria-label="乐园建议信箱">
      <div class="mb-head">
        <div>
          <h3 class="mb-title" id="mb-title">乐园建议信箱</h3>
          <p class="mb-sub">直达乐园制作团队 · 加密投递，仅作者可见 · 每位小将每天可投递 ${MAILBOX_DAILY_LIMIT} 条建议</p>
        </div>
        <button type="button" class="mb-close" id="mb-close-btn" aria-label="关闭">×</button>
      </div>

      <div class="mb-player-view" id="mb-player-view">
        <div class="mb-status-bar">
          <span class="mb-pill quota" id="mb-quota-pill">今日剩余 ${MAILBOX_DAILY_LIMIT}/${MAILBOX_DAILY_LIMIT} 次</span>
          <label class="mb-zone-wrap">
            <span>展区</span>
            <select class="mb-zone-select" id="mb-zone-select">
              ${ZONE_OPTIONS.map((z) => `<option value="${z.id}">${z.label}</option>`).join('')}
            </select>
          </label>
        </div>

        <div class="mb-composer">
          <textarea
            class="mb-textarea"
            id="mb-input"
            maxlength="${MAILBOX_MAX_LEN}"
            placeholder="写下你对中国足球小将乐园、展区故事或玩法的建议…（${MAILBOX_MIN_LEN}~${MAILBOX_MAX_LEN} 字）"
          ></textarea>
          <div class="mb-alert" id="mb-msg" role="status" aria-live="polite"></div>
          <div class="mb-composer-foot">
            <span class="mb-meta"><b id="mb-char-count">0</b>/${MAILBOX_MAX_LEN} 字 · 仅团队可见，请勿留手机号/身份证等隐私</span>
            <button type="button" class="mb-submit-btn" id="mb-submit-btn">投递建议</button>
          </div>
        </div>
      </div>

      <div class="mb-author-view mb-hidden" id="mb-author-view">
        <div class="mb-author-head">
          <strong style="font-size:14.5px;color:#2F486B;">作者解密导出</strong>
          <button type="button" class="mb-ghost-btn" id="mb-author-back">返回投递</button>
        </div>
        <div class="mb-author-note">私钥仅保留在当前页面 JS 内存中，关闭弹窗或返回后立即清除，严禁写入本地或云端存储。</div>
        <textarea
          class="mb-textarea mono"
          id="mb-privkey-input"
          autocomplete="off"
          spellcheck="false"
          placeholder="在此粘贴 RSA 私钥（-----BEGIN PRIVATE KEY----- ... -----END PRIVATE KEY-----）"
        ></textarea>
        <button type="button" class="mb-submit-btn" id="mb-decrypt-btn" style="align-self:flex-end;">解密并加载</button>
        <div class="mb-alert" id="mb-author-msg" role="status" aria-live="polite"></div>
        <div class="mb-stats-grid mb-hidden" id="mb-stats-grid">
          <div class="mb-stat-cell"><div class="mb-stat-val" id="mb-stat-buckets">0</div><div class="mb-stat-lbl">分桶数</div></div>
          <div class="mb-stat-cell"><div class="mb-stat-val" id="mb-stat-total">0</div><div class="mb-stat-lbl">总条数</div></div>
          <div class="mb-stat-cell"><div class="mb-stat-val" id="mb-stat-ok" style="color:#2F6631;">0</div><div class="mb-stat-lbl">解密成功</div></div>
          <div class="mb-stat-cell"><div class="mb-stat-val" id="mb-stat-fail" style="color:#A23B30;">0</div><div class="mb-stat-lbl">解密失败</div></div>
        </div>
        <div class="mb-export-row">
          <button type="button" class="mb-exp-btn" id="mb-export-csv" disabled>导出 CSV（UTF-8 BOM）</button>
          <button type="button" class="mb-exp-btn" id="mb-export-json" disabled>导出 JSON</button>
        </div>
      </div>
    </div>
  `;
  const toastEl = document.createElement('div');
  toastEl.className = 'mb-toast';
  toastEl.id = 'mb-toast';
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');

  ['pointerdown', 'pointerup', 'wheel', 'keydown', 'keyup'].forEach((ev) => {
    root.addEventListener(ev, (e) => e.stopPropagation());
  });
  document.body.appendChild(root);
  document.body.appendChild(toastEl);

  const titleEl = root.querySelector('#mb-title');
  const playerView = root.querySelector('#mb-player-view');
  const authorView = root.querySelector('#mb-author-view');
  const quotaPill = root.querySelector('#mb-quota-pill');
  const zoneSelect = root.querySelector('#mb-zone-select');
  const input = root.querySelector('#mb-input');
  const charCount = root.querySelector('#mb-char-count');
  const msgEl = root.querySelector('#mb-msg');
  const submitBtn = root.querySelector('#mb-submit-btn');

  const privKeyInput = root.querySelector('#mb-privkey-input');
  const decryptBtn = root.querySelector('#mb-decrypt-btn');
  const authorMsgEl = root.querySelector('#mb-author-msg');
  const statsGrid = root.querySelector('#mb-stats-grid');
  const statBuckets = root.querySelector('#mb-stat-buckets');
  const statTotal = root.querySelector('#mb-stat-total');
  const statOk = root.querySelector('#mb-stat-ok');
  const statFail = root.querySelector('#mb-stat-fail');
  const exportCsvBtn = root.querySelector('#mb-export-csv');
  const exportJsonBtn = root.querySelector('#mb-export-json');

  let flashMode = '';
  let toastTimer = null;
  let titleClicks = [];
  let decryptedItems = null;

  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  function showMsg(kind, text) {
    flashMode = kind;
    if (!text) {
      msgEl.className = 'mb-alert';
      msgEl.textContent = '';
      return;
    }
    msgEl.className = `mb-alert show ${kind}`;
    msgEl.textContent = text;
  }

  function showAuthorMsg(kind, text) {
    if (!text) {
      authorMsgEl.className = 'mb-alert';
      authorMsgEl.textContent = '';
      return;
    }
    authorMsgEl.className = `mb-alert show ${kind}`;
    authorMsgEl.textContent = text;
  }

  function clearAuthorSecrets() {
    privKeyInput.value = '';
    decryptedItems = null;
    statsGrid.classList.add('mb-hidden');
    statBuckets.textContent = '0';
    statTotal.textContent = '0';
    statOk.textContent = '0';
    statFail.textContent = '0';
    exportCsvBtn.disabled = true;
    exportJsonBtn.disabled = true;
    showAuthorMsg('', '');
  }

  function showAuthorPanel() {
    clearAuthorSecrets();
    playerView.classList.add('mb-hidden');
    authorView.classList.remove('mb-hidden');
  }

  function hideAuthorPanel() {
    clearAuthorSecrets();
    authorView.classList.add('mb-hidden');
    playerView.classList.remove('mb-hidden');
  }

  function syncZoneDefault() {
    const info = getCurrentZone?.();
    let zid = typeof info === 'string' ? info : info?.id;
    if (zid === 'stadium_2034') zid = 'cup2034';
    if (zid && [...zoneSelect.options].some((opt) => opt.value === zid)) {
      zoneSelect.value = zid;
    } else {
      zoneSelect.value = 'overview';
    }
  }

  function render(st) {
    const limit = st.dailyLimit || MAILBOX_DAILY_LIMIT;
    const rem = Math.max(0, limit - (st.usedToday || 0));
    quotaPill.textContent = `今日剩余 ${rem}/${limit} 次`;
    quotaPill.classList.toggle('empty', rem === 0);
    onQuotaChange?.(rem, limit);

    const locked = st.submitting || rem === 0;
    input.disabled = locked;
    submitBtn.disabled = locked;
    submitBtn.textContent = st.submitting
      ? '加密投递中…'
      : rem === 0
        ? '今日已投满'
        : '投递建议';

    if (st.error && flashMode !== 'ok') {
      showMsg('err', st.error);
    }
  }

  service.subscribe(render);

  // 隐藏入口：2 秒内连续点击标题「乐园建议信箱」5 次呼出作者解密导出面板
  titleEl.addEventListener('click', (e) => {
    e.stopPropagation();
    const now = Date.now();
    titleClicks = titleClicks.filter((t) => now - t <= 2000);
    titleClicks.push(now);
    if (titleClicks.length >= 5) {
      titleClicks = [];
      if (authorView.classList.contains('mb-hidden')) {
        sfx.pop?.(1);
        showAuthorPanel();
      }
    }
  });

  input.addEventListener('input', () => {
    const val = input.value;
    charCount.textContent = String(val.length);
    if (!val.trim()) {
      showMsg('', '');
      return;
    }
    if (val.trim().length >= MAILBOX_MIN_LEN) {
      const check = checkMailboxText(val);
      if (!check.ok) showMsg('warn', check.reason);
      else if (flashMode === 'warn') showMsg('', '');
    } else if (flashMode === 'warn' || flashMode === 'ok') {
      showMsg('', '');
    }
  });

  submitBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const res = await service.submit(input.value, zoneSelect.value);
    if (!res.ok) {
      sfx.clack?.();
      showMsg(res.category ? 'warn' : 'err', res.reason || '未能投递，请检查内容后重试');
      return;
    }
    sfx.chime?.(2);
    input.value = '';
    charCount.textContent = '0';
    const rewardNote = await onSubmitted?.({ usedToday: res.usedToday });
    const toastText = rewardNote || '已加密投递给乐园团队，感谢你的建议！';
    showMsg('ok', toastText);
    showToast(toastText);
  });

  root.querySelector('#mb-author-back').addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    hideAuthorPanel();
  });

  decryptBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const pem = privKeyInput.value.trim();
    if (!pem) {
      showAuthorMsg('warn', '请先粘贴 PKCS#8 RSA 私钥内容。');
      return;
    }
    decryptBtn.disabled = true;
    decryptBtn.textContent = '解密中…';
    showAuthorMsg('', '');
    try {
      const res = await service.decryptAllForAuthor(pem);
      decryptedItems = res.items;
      statBuckets.textContent = String(res.bucketCount);
      statTotal.textContent = String(res.total);
      statOk.textContent = String(res.okCount);
      statFail.textContent = String(res.failCount);
      statsGrid.classList.remove('mb-hidden');
      const hasData = res.okCount > 0;
      exportCsvBtn.disabled = !hasData;
      exportJsonBtn.disabled = !hasData;
      showAuthorMsg('ok', `已完成解密：共 ${res.bucketCount} 桶，成功 ${res.okCount} 条，失败 ${res.failCount} 条。`);
    } catch (err) {
      decryptedItems = null;
      statsGrid.classList.add('mb-hidden');
      exportCsvBtn.disabled = true;
      exportJsonBtn.disabled = true;
      showAuthorMsg('err', err?.message || '解密失败，请核对私钥是否正确。');
    } finally {
      decryptBtn.disabled = false;
      decryptBtn.textContent = '解密并加载';
    }
  });

  for (const [el, fmt] of [[exportCsvBtn, 'csv'], [exportJsonBtn, 'json']]) {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!decryptedItems || decryptedItems.length === 0) return;
      sfx.pop?.(1);
      try {
        const res = service.exportDecrypted(decryptedItems, fmt);
        showAuthorMsg('ok', `已导出 ${res.count} 条建议（${fmt.toUpperCase()}）`);
      } catch (err) {
        showAuthorMsg('err', err?.message || '导出失败，请稍后重试');
      }
    });
  }

  root.querySelector('#mb-close-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    close();
  });
  root.addEventListener('click', (e) => {
    if (e.target === root) close();
  });

  let returnTo=null;
  function open(afterClose=null) {
    returnTo=typeof afterClose==='function'?afterClose:null;
    titleClicks = [];
    hideAuthorPanel();
    syncZoneDefault();
    showMsg('', '');
    root.classList.add('open');
    void service.refresh();
  }
  function close() {
    titleClicks = [];
    clearAuthorSecrets();
    authorView.classList.add('mb-hidden');
    playerView.classList.remove('mb-hidden');
    root.classList.remove('open');
    const back=returnTo;
    returnTo=null;
    back?.();
  }

  return {
    open,
    close,
    isOpen: () => root.classList.contains('open'),
  };
}
