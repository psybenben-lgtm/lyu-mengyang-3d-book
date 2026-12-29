import { PLAZA_DB } from './plazaData.js';

const pad2 = (i) => String(i + 1).padStart(2, '0');
const validChoice = (i) => Number.isInteger(i) && i >= 0 && i < 5;
const validBrand = (i) => Number.isInteger(i) && i >= 0 && i < 10;

// Reference Image 3 SVG Banner Frame (Golden half-soccer-ball crest + wheat ears + cream-gold upper pill + arched royal-blue & gold main frame)
const BANNER_SVG = `
<svg class="cfj27-banner-svg" viewBox="0 0 680 162" fill="none" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
  <defs>
    <linearGradient id="cfj27-blue-grad" x1="340" y1="54" x2="340" y2="152" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#4F84CE"/>
      <stop offset="55%" stop-color="#3B6FB9"/>
      <stop offset="100%" stop-color="#2E5CA3"/>
    </linearGradient>
    <linearGradient id="cfj27-gold-rim" x1="340" y1="10" x2="340" y2="156" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFE69E"/>
      <stop offset="50%" stop-color="#EDC065"/>
      <stop offset="100%" stop-color="#CA953B"/>
    </linearGradient>
    <linearGradient id="cfj27-cream-pill" x1="340" y1="18" x2="340" y2="64" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFDF0"/>
      <stop offset="100%" stop-color="#F7E1B0"/>
    </linearGradient>
    <filter id="cfj27-soft-drop" x="-6%" y="-8%" width="112%" height="122%">
      <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#1E3558" flood-opacity="0.22"/>
    </filter>
  </defs>
  <g filter="url(#cfj27-soft-drop)">
    <!-- Subtle cream outer arch wings (matching Ref 3 stadium arch hint) -->
    <path d="M22 108 C115 62, 565 62, 658 108 L648 138 C560 96, 120 96, 32 138 Z" fill="#FFF7E4" stroke="#E5C893" stroke-width="2"/>
    <!-- Main arched blue plaque with warm gold double rim -->
    <path d="M44 96 C142 54, 538 54, 636 96 C654 104, 656 138, 634 146 C535 114, 145 114, 46 146 C24 138, 26 104, 44 96 Z"
          fill="url(#cfj27-blue-grad)" stroke="url(#cfj27-gold-rim)" stroke-width="5.5" stroke-linejoin="round"/>
    <path d="M49 99 C144 59, 536 59, 631 99 C646 106, 647 134, 631 140 C534 109, 146 109, 49 140 C33 134, 34 106, 49 99 Z"
          stroke="#FFF3C8" stroke-opacity="0.55" stroke-width="1.5"/>

    <!-- Left golden wheat ear (麦穗) -->
    <g fill="#F8D27C" stroke="#C68F35" stroke-width="1.5">
      <ellipse cx="144" cy="54" rx="11" ry="5.5" transform="rotate(-18 144 54)"/>
      <ellipse cx="136" cy="41" rx="11.5" ry="5.5" transform="rotate(14 136 41)"/>
      <ellipse cx="148" cy="39" rx="10" ry="5" transform="rotate(42 148 39)"/>
      <ellipse cx="131" cy="26" rx="11" ry="5.2" transform="rotate(28 131 26)"/>
      <ellipse cx="127" cy="13" rx="9.5" ry="4.6" transform="rotate(48 127 13)"/>
    </g>
    <!-- Right golden wheat ear (麦穗) -->
    <g fill="#F8D27C" stroke="#C68F35" stroke-width="1.5">
      <ellipse cx="536" cy="54" rx="11" ry="5.5" transform="rotate(18 536 54)"/>
      <ellipse cx="544" cy="41" rx="11.5" ry="5.5" transform="rotate(-14 544 41)"/>
      <ellipse cx="532" cy="39" rx="10" ry="5" transform="rotate(-42 532 39)"/>
      <ellipse cx="549" cy="26" rx="11" ry="5.2" transform="rotate(-28 549 26)"/>
      <ellipse cx="553" cy="13" rx="9.5" ry="4.6" transform="rotate(-48 553 13)"/>
    </g>

    <!-- Top center peeking golden soccer ball (金色半露足球) -->
    <g>
      <circle cx="340" cy="21" r="19" fill="#FFE6A1" stroke="#CE963B" stroke-width="2.6"/>
      <polygon points="340,8 347,13 344,21 336,21 333,13" fill="#F2BE5C" stroke="#C58B2E" stroke-width="1.4"/>
      <path d="M340 8V2M347 13l9-3M333 13l-9-3M344 21l6 7M336 21l-6 7" stroke="#C58B2E" stroke-width="1.4" stroke-linecap="round"/>
    </g>

    <!-- Upper cream-gold eyebrow capsule (奶油金小横签) -->
    <rect x="152" y="20" width="376" height="44" rx="22" fill="url(#cfj27-cream-pill)" stroke="url(#cfj27-gold-rim)" stroke-width="4.2"/>
    <rect x="157" y="24.5" width="366" height="35" rx="17.5" stroke="#FFFDF6" stroke-width="1.4"/>
  </g>
</svg>`;

export function buildPlazaDOM(container, { hosted = false, db = PLAZA_DB } = {}) {
  let root = container.querySelector('.cfj27-ui-root');
  if (root) return root;

  root = document.createElement('div');
  root.className = 'cfj27-ui-root' + (hosted ? ' is-hosted' : ' is-standalone');
  root.innerHTML = `
    <header id="heading" class="cfj27-banner" hidden>
      <div class="cfj27-banner-box">
        ${BANNER_SVG}
        <div class="cfj27-eyebrow" id="eyebrow">${db.title.eyebrow}</div>
        <h1 class="cfj27-main-title"><b>2027</b> <span>新队徽投票广场</span></h1>
      </div>
      <div id="help" class="cfj27-status-pill" data-mode="idle">${db.title.hint}</div>
    </header>

    <div id="burst" class="cfj27-burst" aria-hidden="true"></div>

    <div id="controls" class="cfj27-controls" hidden>
      <div class="dock cfj27-dock">
        <div id="tip" class="cfj27-tip">
          <span class="cfj27-tip-text">点五枚队徽试穿战袍，确认后计票</span>
          <div class="cfj27-quick-picks" role="group" aria-label="快速试穿五款队徽">
            ${db.choices.map((c, i) => `<button type="button" class="cfj27-quick-btn" data-quick="${i}" title="试穿 ${c.id} ${c.name}">${c.id}</button>`).join('')}
          </div>
        </div>
        <div id="choice" class="cfj27-choice" hidden>
          <button type="button" class="arrow" id="prev" aria-label="上一款">‹</button>
          <button type="button" id="chosen" class="cfj27-chosen" title="查看设计与周边样机">
            <em id="rank">01</em>
            <strong id="picked">盔缨醒狮</strong>
            <span id="stateTag" class="cfj27-tag">试穿中</span>
          </button>
          <button type="button" class="arrow" id="next" aria-label="下一款">›</button>
          <button type="button" id="details" class="cfj27-sec-btn">看设计</button>
          <button type="button" id="vote" class="primary cfj27-vote-btn">投一票</button>
        </div>
      </div>

      <div class="tools cfj27-tools">
        ${hosted ? `<button type="button" id="exit-plaza" class="cfj27-tool-pill" title="退出品牌馆，返回进入前位置" aria-label="退出品牌馆">退出品牌馆</button>` : ''}
        <button type="button" id="home" title="复位广场视角" aria-label="复位广场视角">
          <svg viewBox="0 0 24 24"><path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/></svg>
        </button>
        <button type="button" id="focus" title="近看球衣" aria-label="近看球衣">
          <svg viewBox="0 0 24 24"><path d="m8 4-6 3 2 5 3-1v9h10v-9l3 1 2-5-6-3q-4 6-8 0Z"/></svg>
        </button>
        <button type="button" id="clear" hidden title="取消当前试穿" aria-label="取消当前试穿">
          <svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>
    </div>

    <dialog id="sheet" class="cfj27-dialog" aria-labelledby="name">
      <div class="cfj27-sheet-card" id="baseCard">
        <button type="button" id="back" class="cfj27-close" aria-label="关闭返回">×</button>
        <nav id="candSwitch" class="cfj27-cand-bar" aria-label="切换五款候选方案" hidden></nav>
        <div class="cfj27-sheet-grid">
          <div id="picture" class="cfj27-stage-wrap">
            <img alt="" id="photo" draggable="false">
            <button type="button" id="zoomBtn" class="cfj27-zoom-pill" aria-label="放大查看原图">🔍 放大看图</button>
          </div>
          <div class="body cfj27-sheet-body">
            <div class="cfj27-meta-row">
              <small id="meta"></small>
              <span id="sheetBadge" class="cfj27-sheet-badge" hidden></span>
            </div>
            <h2 id="name"></h2>
            <p id="desc"></p>
            <ul id="points" class="cfj27-points" hidden></ul>
            <div id="tabs" class="cfj27-tabs" role="tablist" aria-label="切换原稿与真实产品样机"></div>
            <div id="actions" class="cfj27-actions"></div>
          </div>
        </div>
      </div>

      <!-- Layer 2A: Stacked Vote Confirmation Card (preserves underlying Detail tab & candidate on Cancel) -->
      <div id="confirmLayer" class="cfj27-suboverlay" hidden role="region" aria-labelledby="confirmTitle">
        <div class="cfj27-confirm-card">
          <button type="button" id="confirmClose" class="cfj27-close" aria-label="取消并返回上一层">×</button>
          <small id="confirmKicker" class="cfj27-kicker">2027 新队徽投票 · 确认选择</small>
          <div class="cfj27-confirm-art"><img id="confirmImg" alt="" draggable="false"></div>
          <h3 id="confirmTitle"></h3>
          <p id="confirmKit" class="cfj27-confirm-kit"></p>
          <p id="confirmRule" class="cfj27-confirm-rule">本机仅有一票，确认后不能更改，可获得 1 张抽卡券。</p>
          <div id="confirmActions" class="cfj27-actions"></div>
        </div>
      </div>

      <!-- Layer 2B: Stacked Full-Resolution Zoom Lightbox (returns to exact tab on Close/Esc) -->
      <div id="lightboxLayer" class="cfj27-lightbox" hidden role="region" aria-label="原图放大查看">
        <div class="cfj27-lb-top">
          <span id="lbCaption" class="cfj27-lb-caption"></span>
          <div class="cfj27-lb-tools">
            <button type="button" id="lbToggleZoom" class="cfj27-lb-btn">放大 2.2×</button>
            <button type="button" id="lbClose" class="cfj27-lb-btn cfj27-lb-back">返回原页签 ×</button>
          </div>
        </div>
        <div id="lbViewport" class="cfj27-lb-viewport">
          <img id="lbImg" alt="" draggable="false">
          <button type="button" id="lbPrev" class="cfj27-lb-nav prev" aria-label="上一张图">‹</button>
          <button type="button" id="lbNext" class="cfj27-lb-nav next" aria-label="下一张图">›</button>
        </div>
      </div>
    </dialog>

    <div id="note" class="cfj27-toast" role="status" aria-live="polite" hidden></div>
  `;
  container.appendChild(root);
  return root;
}

export function createPlazaController({
  root,
  canvas,
  getCamera,
  raw,
  rig,
  votePool,
  pictures,
  gallery,
  db = PLAZA_DB,
  hosted = false,
  initialEntered = true,
  viewAdapter = null,
  refresh = () => {},
  onModalChange = () => {},
  onExitPlaza = null,
  onPartnerCallback = null,
  onMascotCelebrate = null,
}) {
  const $ = (s) => root.querySelector(s);
  const headingEl = $('#heading');
  const helpEl = $('#help');
  const controlsEl = $('#controls');
  const sheet = $('#sheet');
  const baseCard = $('#baseCard');
  const photo = $('#photo');
  const candSwitch = $('#candSwitch');
  const pointsEl = $('#points');
  const tabsEl = $('#tabs');
  const actionsEl = $('#actions');
  const sheetBadge = $('#sheetBadge');
  const confirmLayer = $('#confirmLayer');
  const lightboxLayer = $('#lightboxLayer');
  const lbImg = $('#lbImg');
  const lbViewport = $('#lbViewport');

  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  let entered = false;
  let enterAnimTimer = 0;
  let hasPlayedEntryOnce = false;

  // Separate temporary previewing (-1..4) from confirmed unlocked vote (-1..4)
  let previewing = -1;
  let closeup = false;
  let flight = 0;
  let toastTimer = 0;

  // True multi-layer modal stack:
  // baseModal: null | { type: 'design', index: 0..4, tab: 0..4 } | { type: 'brand', index: 0..9 } | { type: 'ip' }
  // confirmTarget: -1 | 0..4
  // lightboxOpen: boolean (with zoom & pan)
  let baseModal = null;
  let confirmTarget = -1;
  let lightboxOpen = false;
  let lbZoomed = false;
  let lbDx = 0, lbDy = 0, lbDrag = null;
  let submitting = false;

  function activeKit() {
    const { voted } = votePool.getState();
    return validChoice(previewing) ? previewing : validChoice(voted) ? voted : -1;
  }

  function isPreviewOnly() {
    const { voted } = votePool.getState();
    return validChoice(previewing) && previewing !== voted;
  }

  function isModalOpen() {
    return Boolean(sheet.open && (baseModal || validChoice(confirmTarget) || lightboxOpen));
  }

  function getModalStackNames() {
    const list = [];
    if (baseModal) list.push(`${baseModal.type}:${baseModal.index ?? 0}:${baseModal.tab ?? 0}`);
    if (validChoice(confirmTarget)) list.push(`confirm:${confirmTarget}`);
    if (lightboxOpen) list.push('lightbox');
    return list;
  }

  function readState() {
    const vs = votePool.getState();
    const sel = activeKit();
    return {
      selected: sel,
      previewing,
      voted: vs.voted,
      unlocked: vs.unlocked,
      isPreviewOnly: isPreviewOnly(),
      counts: vs.counts,
      view: viewAdapter ? viewAdapter.get() : [0, 0, 1, 0, 0, 0],
      closeup,
      entered,
      modalOpen: isModalOpen(),
      modalStack: getModalStackNames(),
      activeTab: baseModal?.type === 'design' ? baseModal.tab : -1,
    };
  }

  function emit(action, index = -1, info = {}) {
    return window.dispatchEvent(
      new CustomEvent('cfj:plaza', {
        cancelable: true,
        detail: { action, index, ...info, state: readState() },
      })
    );
  }

  function syncBannerVisibility() {
    const modalBusy = isModalOpen();
    root.dataset.modalOpen = String(modalBusy);
    root.classList.toggle('is-near', closeup);
    if (!entered) {
      headingEl.hidden = true;
      controlsEl.hidden = true;
      return;
    }
    headingEl.hidden = modalBusy;
    controlsEl.hidden = modalBusy;
  }

  function setEntered(flag, { immediate = false, delayMs = 0 } = {}) {
    const next = Boolean(flag);
    clearTimeout(enterAnimTimer);
    enterAnimTimer = 0;
    if (!next) {
      entered = false;
      hasPlayedEntryOnce = false;
      headingEl.classList.remove('is-entering');
      if (sheet.open) closeAllModals(true);
      if (closeup) setCloseup(false, { silent: true });
      rig.updateStands({ activeIndex: activeKit(), votedIndex: votePool.getState().voted, hoveredIndex: -1 });
      syncBannerVisibility();
      return;
    }
    const activate = () => {
      entered = true;
      syncHudAndStands();
      syncBannerVisibility();
      if (!hasPlayedEntryOnce && !immediate && !reduced) {
        hasPlayedEntryOnce = true;
        headingEl.classList.remove('is-entering');
        void headingEl.offsetWidth;
        headingEl.classList.add('is-entering');
      } else {
        hasPlayedEntryOnce = true;
      }
    };
    if (delayMs > 0 && !immediate) {
      enterAnimTimer = setTimeout(activate, delayMs);
    } else {
      activate();
    }
  }

  function showToast(text, tone = 'info') {
    const e = $('#note');
    e.textContent = text;
    e.dataset.tone = tone;
    e.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      e.hidden = true;
    }, 2900);
  }

  function sparkle(mode = 'preview') {
    if (reduced || !rig.shirt) return;
    const cam = getCamera?.();
    if (!cam) return;
    const p = rig.shirt.localToWorld(new (rig.shirt.position.constructor)(0, 2.1, 1.1)).project(cam);
    const el = $('#burst');
    el.style.left = 50 + p.x * 50 + '%';
    el.style.top = 50 - p.y * 50 + '%';
    el.replaceChildren();
    const count = mode === 'unlock' ? 18 : 8;
    for (let i = 0; i < count; i++) {
      const t = (i * Math.PI * 2) / count;
      const r = (i % 2 ? 1 : 0.68) * Math.min(innerWidth * (mode === 'unlock' ? 0.20 : 0.12), innerHeight * (mode === 'unlock' ? 0.28 : 0.17));
      const s = document.createElement('i');
      s.className = mode === 'unlock' ? 'unlock-star' : 'preview-star';
      s.textContent = mode === 'unlock' ? (i % 2 ? '✦' : '★') : '✧';
      el.append(s);
      const x = Math.sin(t) * r, y = Math.cos(t) * r * 0.72;
      s.animate(
        [
          { transform: 'translate(-50%,-50%) scale(.28)', opacity: 0 },
          { opacity: 1, offset: 0.25 },
          { transform: `translate(${x}px,${y}px) scale(${mode === 'unlock' ? 1.05 : 0.72})`, opacity: 0 },
        ],
        { duration: (mode === 'unlock' ? 880 : 560) + i * 14, easing: 'ease-out', fill: 'forwards' }
      ).onfinish = () => s.remove();
    }
  }

  function syncHudAndStands(hoveredIndex = -1) {
    const { voted } = votePool.getState();
    const shown = activeKit();
    const hasShown = validChoice(shown);
    const previewOnly = isPreviewOnly();

    rig.dress(shown);
    rig.updateStands({ activeIndex: shown, votedIndex: voted, hoveredIndex });

    $('#choice').hidden = !hasShown;
    $('#tip').hidden = hasShown;
    // Show cancel-preview (#clear) whenever we are temporarily previewing a kit different from confirmed voted state
    $('#clear').hidden = !previewOnly;
    if (previewOnly) {
      $('#clear').title = validChoice(voted)
        ? `取消试穿，恢复已解锁的 ${db.choices[voted].id} ${db.choices[voted].name}`
        : '取消试穿，恢复石雕封印';
    }

    root.querySelectorAll('.cfj27-quick-btn').forEach((b) => {
      const idx = Number(b.dataset.quick);
      b.classList.toggle('is-active', idx === shown);
      b.classList.toggle('is-voted', idx === voted);
    });

    if (!hasShown) {
      helpEl.dataset.mode = 'idle';
      helpEl.textContent = db.title.hint;
    } else {
      const c = db.choices[shown];
      $('#rank').textContent = c.id;
      $('#picked').textContent = c.name;
      const tag = $('#stateTag');
      if (voted === shown) {
        tag.textContent = '★ 已解锁';
        tag.dataset.state = 'unlocked';
        helpEl.dataset.mode = 'unlocked';
        helpEl.textContent = `★ 已投票解锁：${c.id} ${c.name} · ${c.kit}战袍`;
      } else if (validChoice(voted)) {
        tag.textContent = '试穿预览';
        tag.dataset.state = 'preview';
        helpEl.dataset.mode = 'preview';
        const vc = db.choices[voted];
        helpEl.textContent = `试穿预览 · ${c.id} ${c.name}　已投 ${vc.id} ${vc.name}`;
      } else {
        tag.textContent = '试穿 · 未计票';
        tag.dataset.state = 'preview';
        helpEl.dataset.mode = 'preview';
        helpEl.textContent = `试穿预览（未计票）：${c.id} ${c.name} · ${c.kit}战袍`;
      }
      const voteBtn = $('#vote');
      voteBtn.textContent = voted < 0 ? '投一票' : voted === shown ? '已投此款' : '已投票';
      voteBtn.disabled = voted >= 0;
      voteBtn.dataset.voted = String(voted === shown);
    }
    refresh();
  }

  function preview(i, { silent = false } = {}) {
    if (i !== -1 && !validChoice(i)) return;
    if (i === -1) {
      previewing = -1;
      rig.dress(-1);
      rig.updateStands({ activeIndex: -1, votedIndex: votePool.getState().voted });
      // Explicit preview(-1) forces stone seal view while keeping votePool untouched
      $('#choice').hidden = true;
      $('#tip').hidden = false;
      $('#clear').hidden = true;
      helpEl.dataset.mode = 'idle';
      helpEl.textContent = db.title.hint;
      refresh();
      return;
    }
    previewing = i;
    syncHudAndStands();
    if (!silent) sparkle('preview');
  }

  function cancelPreview() {
    const { voted } = votePool.getState();
    previewing = validChoice(voted) ? voted : -1;
    syncHudAndStands();
    emit('cancel-preview', previewing);
  }

  // Camera movement adapter (standalone orthographic rig OR hosted park closeup camera)
  function animateView(to) {
    if (!viewAdapter) return;
    cancelAnimationFrame(flight);
    const start = performance.now(), from = viewAdapter.get();
    function frame(now) {
      const t = reduced ? 1 : Math.min(1, Math.max(0, (now - start) / 400));
      const ease = t * t * t * (t * (t * 6 - 15) + 10);
      viewAdapter.set(from.map((v, k) => v + (to[k] - v) * ease));
      if (t < 1) flight = requestAnimationFrame(frame);
    }
    flight = requestAnimationFrame(frame);
  }

  function setCloseup(yes, { silent = false } = {}) {
    closeup = Boolean(yes);
    $('#focus')?.classList.toggle('active', closeup);
    syncBannerVisibility();
    if (viewAdapter?.setCloseup) {
      viewAdapter.setCloseup(closeup, animateView);
    }
    if (!silent) emit('closeup', activeKit(), { closeup });
  }

  function resetPlazaView() {
    if (closeup) setCloseup(false);
    else if (viewAdapter?.resetHome) viewAdapter.resetHome(animateView);
    emit('reset-view', activeKit());
  }

  // ---------- Modal Stack Rendering ----------
  function ensureDialogOpen() {
    if (!sheet.open) {
      sheet.showModal();
      syncBannerVisibility();
      onModalChange(true);
    }
  }

  function closeAllModals(silent = false) {
    baseModal = null;
    confirmTarget = -1;
    lightboxOpen = false;
    lbZoomed = false;
    confirmLayer.hidden = true;
    lightboxLayer.hidden = true;
    if (sheet.open) sheet.close();
    syncBannerVisibility();
    onModalChange(false);
    if (!silent) emit('return', activeKit());
  }

  function getDesignMedia(choiceIdx, tabIdx) {
    const c = db.choices[choiceIdx];
    if (tabIdx === 0) {
      return {
        src: pictures['Original_' + c.id],
        label: '设计原稿',
        alt: `${c.id} ${c.name} · 透明原稿`,
        isLogo: true,
      };
    }
    const gItem = c.gallery[tabIdx - 1];
    return {
      src: gallery[4 * choiceIdx + tabIdx],
      label: gItem.label,
      alt: `${c.id} ${c.name} · ${gItem.label}`,
      isLogo: false,
    };
  }

  function renderCandSwitch(activeIdx) {
    candSwitch.replaceChildren();
    db.choices.forEach((c, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cfj27-cand-pill';
      const isVoted = votePool.getState().voted === idx;
      b.setAttribute('aria-pressed', String(idx === activeIdx));
      b.innerHTML = `<em>${c.id}</em><span>${c.name}</span>${isVoted ? '<i title="已投此款">★</i>' : ''}`;
      b.onclick = () => {
        if (idx === baseModal?.index) return;
        preview(idx, { silent: true });
        openDesign(idx, baseModal?.tab ?? 0);
      };
      candSwitch.appendChild(b);
    });
  }

  function renderPoints(list) {
    pointsEl.replaceChildren();
    if (!list || !list.length) {
      pointsEl.hidden = true;
      return;
    }
    pointsEl.hidden = false;
    for (const [title, text] of list) {
      const li = document.createElement('li');
      const strong = document.createElement('strong');
      strong.textContent = title;
      const span = document.createElement('span');
      span.textContent = text;
      li.append(strong, span);
      pointsEl.appendChild(li);
    }
  }

  function renderBaseModal() {
    if (!baseModal) {
      baseCard.hidden = true;
      return;
    }
    baseCard.hidden = false;
    tabsEl.replaceChildren();
    actionsEl.replaceChildren();
    const { voted } = votePool.getState();

    if (baseModal.type === 'design') {
      const i = baseModal.index;
      const tab = baseModal.tab ?? 0;
      const c = db.choices[i];
      sheet.dataset.type = 'design';
      candSwitch.hidden = false;
      renderCandSwitch(i);

      const media = getDesignMedia(i, tab);
      photo.src = media.src;
      photo.alt = media.alt;
      $('#picture').dataset.stage = media.isLogo ? 'logo' : 'mockup';
      $('#zoomBtn').hidden = false;

      $('#meta').textContent = `候选 ${c.id}  ·  ${c.kit}战袍`;
      sheetBadge.hidden = false;
      if (voted === i) {
        sheetBadge.textContent = '★ 已投票解锁';
        sheetBadge.dataset.state = 'unlocked';
      } else {
        sheetBadge.textContent = '试穿预览 · 未计票';
        sheetBadge.dataset.state = 'preview';
      }

      $('#name').textContent = c.name;
      $('#desc').textContent = c.summary;
      renderPoints(c.points);

      const tabLabels = ['设计原稿', ...c.gallery.map((g) => g.label)];
      tabLabels.forEach((lbl, k) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', String(k === tab));
        b.className = k === tab ? 'active' : '';
        b.textContent = lbl;
        b.onclick = () => {
          baseModal.tab = k;
          const m = getDesignMedia(i, k);
          photo.src = m.src;
          photo.alt = m.alt;
          $('#picture').dataset.stage = m.isLogo ? 'logo' : 'mockup';
          [...tabsEl.children].forEach((el, idx) => {
            el.classList.toggle('active', idx === k);
            el.setAttribute('aria-selected', String(idx === k));
          });
          if (lightboxOpen) syncLightboxContent();
        };
        tabsEl.appendChild(b);
      });

      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.textContent = '返回广场';
      backBtn.onclick = () => popLayer();

      const zoomActionBtn = document.createElement('button');
      zoomActionBtn.type = 'button';
      zoomActionBtn.textContent = '放大看图';
      zoomActionBtn.onclick = () => openLightbox();

      const voteBtn = document.createElement('button');
      voteBtn.type = 'button';
      voteBtn.className = 'primary';
      voteBtn.textContent = voted < 0 ? '投给这款' : voted === i ? '已投此款' : '已投票';
      voteBtn.disabled = voted >= 0;
      voteBtn.onclick = () => openConfirm(i);

      actionsEl.append(backBtn, zoomActionBtn, voteBtn);
    } else if (baseModal.type === 'brand') {
      const i = baseModal.index;
      const label = rig.brandNodes[i]?.userData?.label || db.partners[i] || '';
      sheet.dataset.type = 'brand';
      candSwitch.hidden = true;
      sheetBadge.hidden = true;
      pointsEl.hidden = true;
      $('#picture').dataset.stage = 'brand';
      $('#zoomBtn').hidden = false;

      photo.src = pictures[label] || '';
      photo.alt = `${label} 品牌标识`;
      $('#meta').textContent = `十周年合作品牌  ·  ${pad2(i)} / 10`;
      $('#name').textContent = label;
      $('#desc').textContent = '中国足球小将十周年同行合作伙伴。';

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.textContent = '上一个';
      prevBtn.onclick = () => openBrand((i + 9) % 10);

      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.textContent = '返回广场';
      backBtn.onclick = () => popLayer();

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'primary';
      nextBtn.textContent = '下一个';
      nextBtn.onclick = () => openBrand((i + 1) % 10);

      actionsEl.append(prevBtn, backBtn, nextBtn);
      if (typeof onPartnerCallback === 'function') {
        const extBtn = document.createElement('button');
        extBtn.type = 'button';
        extBtn.textContent = '品牌详情';
        extBtn.onclick = () => onPartnerCallback({ index: i, label });
        actionsEl.appendChild(extBtn);
      }
    } else if (baseModal.type === 'ip') {
      sheet.dataset.type = 'ip';
      candSwitch.hidden = true;
      sheetBadge.hidden = true;
      $('#picture').dataset.stage = 'ip';
      $('#zoomBtn').hidden = false;

      photo.src = gallery[0];
      photo.alt = db.ip.name;
      $('#meta').textContent = '中国足球小将  ·  十周年品牌 IP';
      $('#name').textContent = db.ip.name;
      $('#desc').textContent = db.ip.summary;
      renderPoints(db.ip.points);

      const zoomBtn = document.createElement('button');
      zoomBtn.type = 'button';
      zoomBtn.textContent = '放大看图';
      zoomBtn.onclick = () => openLightbox();

      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'primary';
      backBtn.textContent = '返回广场';
      backBtn.onclick = () => popLayer();

      actionsEl.append(zoomBtn, backBtn);
    }
  }

  function openDesign(i, tab = 0) {
    const idx = validChoice(i) ? i : validChoice(activeKit()) ? activeKit() : 0;
    if (!emit('design', idx, { tab })) return;
    if (previewing !== idx) preview(idx, { silent: true });
    baseModal = { type: 'design', index: idx, tab: Math.max(0, Math.min(4, tab)) };
    confirmTarget = -1;
    confirmLayer.hidden = true;
    lightboxOpen = false;
    lightboxLayer.hidden = true;
    ensureDialogOpen();
    renderBaseModal();
  }

  function openBrand(i) {
    if (!validBrand(i)) return;
    const label = rig.brandNodes[i]?.userData?.label || db.partners[i];
    if (!emit('brand', i, { label })) return;
    baseModal = { type: 'brand', index: i };
    confirmTarget = -1;
    confirmLayer.hidden = true;
    lightboxOpen = false;
    lightboxLayer.hidden = true;
    ensureDialogOpen();
    renderBaseModal();
  }

  function openIP() {
    if (!emit('ip')) return;
    baseModal = { type: 'ip' };
    confirmTarget = -1;
    confirmLayer.hidden = true;
    lightboxOpen = false;
    lightboxLayer.hidden = true;
    ensureDialogOpen();
    renderBaseModal();
  }

  // ---------- Stacked Vote Confirmation Layer ----------
  function openConfirm(i) {
    if (votePool.getState().voted >= 0) {
      showToast('你已投过票，还可以继续试穿和查看设计。', 'ok');
      return;
    }
    const idx = validChoice(i) ? i : activeKit();
    if (!validChoice(idx) || !emit('confirm', idx)) return;
    confirmTarget = idx;
    const c = db.choices[idx];

    ensureDialogOpen();
    if (!baseModal) {
      baseCard.hidden = true;
      sheet.dataset.type = 'confirm-only';
    } else {
      sheet.dataset.type = baseModal.type;
    }

    $('#confirmImg').src = pictures['Original_' + c.id];
    $('#confirmImg').alt = `${c.id} ${c.name} 原稿`;
    $('#confirmKicker').textContent = '2027 新队徽投票 · 确认出征战袍';
    $('#confirmTitle').textContent = `确认投给「${c.id} · ${c.name}」？`;
    $('#confirmKit').textContent = `确认后将在广场解锁「${c.kit}」出征战袍。`;

    const box = $('#confirmActions');
    box.replaceChildren();

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.id = 'confirmCancelBtn';
    cancelBtn.textContent = baseModal ? '返回上一页' : '再看看';
    cancelBtn.onclick = () => popLayer();
    box.appendChild(cancelBtn);

    const submitBtn = document.createElement('button');
    submitBtn.type = 'button';
    submitBtn.id = 'confirmSubmitBtn';
    submitBtn.className = 'primary';
    submitBtn.textContent = '确认投票';
    submitBtn.onclick = () => executeConfirmVote(idx);
    box.appendChild(submitBtn);

    confirmLayer.hidden = false;
  }

  async function executeConfirmVote(idx) {
    if (submitting || !validChoice(idx)) return;
    submitting = true;
    try {
      const allowed = emit('vote', idx);
      let res;
      if (allowed) {
        res = await votePool.confirmVote(idx);
      } else {
        res = { changed: false, mode: 'external', ...votePool.getState() };
      }
      previewing = idx;
      rig.pressKey(idx);
      closeAllModals(true);
      syncHudAndStands();
      const c = db.choices[idx];
      if (!res.changed) {
        showToast('本次未新增投票。', 'ok');
      } else {
        sparkle('unlock');
        onMascotCelebrate?.();
        showToast(
          `★ 投票成功！解锁「${c.id} ${c.name} · ${c.kit}」战袍`,
          'unlock'
        );
      }
      emit('voted', idx, { result: res });
    } catch {
      $('#confirmRule').textContent = '未能保存投票。请检查本机存储空间后再试。';
    } finally {
      submitting = false;
    }
  }

  // ---------- Stacked Full-Size Zoom Lightbox ----------
  function applyLightboxTransform() {
    const scale = lbZoomed ? 2.2 : 1;
    if (!lbZoomed) {
      lbDx = 0;
      lbDy = 0;
    } else {
      const maxX = Math.max(80, lbViewport.clientWidth * 0.55);
      const maxY = Math.max(80, lbViewport.clientHeight * 0.55);
      lbDx = Math.max(-maxX, Math.min(maxX, lbDx));
      lbDy = Math.max(-maxY, Math.min(maxY, lbDy));
    }
    lbImg.style.transform = `translate3d(${lbDx}px, ${lbDy}px, 0) scale(${scale})`;
    $('#lbToggleZoom').textContent = lbZoomed ? '还原 1×' : '放大 2.2×';
    lbViewport.classList.toggle('is-zoomed', lbZoomed);
  }

  function syncLightboxContent() {
    if (!baseModal) return;
    lbZoomed = false;
    applyLightboxTransform();
    const showNav = baseModal.type === 'design' || baseModal.type === 'brand';
    $('#lbPrev').hidden = !showNav;
    $('#lbNext').hidden = !showNav;
    if (baseModal.type === 'design') {
      const m = getDesignMedia(baseModal.index, baseModal.tab);
      lbImg.src = m.src;
      lbImg.alt = m.alt;
      $('#lbCaption').textContent = `${db.choices[baseModal.index].id} ${db.choices[baseModal.index].name} · ${m.label}（${baseModal.tab + 1} / 5）`;
    } else if (baseModal.type === 'brand') {
      const i = baseModal.index;
      const label = rig.brandNodes[i]?.userData?.label || db.partners[i];
      lbImg.src = pictures[label] || '';
      lbImg.alt = label;
      $('#lbCaption').textContent = `合作品牌 ${pad2(i)} / 10 · ${label}`;
    } else if (baseModal.type === 'ip') {
      lbImg.src = gallery[0];
      lbImg.alt = db.ip.name;
      $('#lbCaption').textContent = `${db.ip.name} · 正面站姿原图`;
    }
  }

  function openLightbox() {
    if (!baseModal) return;
    lightboxOpen = true;
    lightboxLayer.hidden = false;
    syncLightboxContent();
  }

  function stepLightbox(dir) {
    if (!baseModal) return;
    if (baseModal.type === 'design') {
      const nextTab = (baseModal.tab + dir + 5) % 5;
      tabsEl.children[nextTab]?.click();
    } else if (baseModal.type === 'brand') {
      const nextBrand = (baseModal.index + dir + 10) % 10;
      openBrand(nextBrand);
      openLightbox();
    }
  }

  // ---------- Layer-by-Layer Back Navigation (大图 → 原页签 → 当前试穿 → 品牌馆 → 退出品牌馆) ----------
  function popLayer() {
    if (lightboxOpen) {
      lightboxOpen = false;
      lbZoomed = false;
      lightboxLayer.hidden = true;
      emit('return-tab', baseModal?.index ?? -1, { tab: baseModal?.tab ?? 0 });
      return 'lightbox';
    }
    if (validChoice(confirmTarget)) {
      const cancelledIdx = confirmTarget;
      confirmTarget = -1;
      confirmLayer.hidden = true;
      if (baseModal) {
        renderBaseModal();
        emit('cancel-confirm', cancelledIdx, { returnedTo: baseModal.type, tab: baseModal.tab ?? 0 });
        return 'confirm-to-detail';
      }
      closeAllModals(false);
      return 'confirm-to-plaza';
    }
    if (baseModal) {
      closeAllModals(false);
      return 'detail-to-plaza';
    }
    if (closeup) {
      setCloseup(false);
      return 'closeup-to-plaza';
    }
    if (isPreviewOnly()) {
      cancelPreview();
      return 'preview-to-restored';
    }
    if (hosted && typeof onExitPlaza === 'function') {
      onExitPlaza();
      return 'exit-plaza';
    }
    return 'none';
  }

  // ---------- 3D Hit Dispatch ----------
  function handleAction(hitData) {
    if (!hitData || !entered || isModalOpen()) return false;
    const { action: a, index: i } = hitData;
    if (a === 'preview') {
      if (activeKit() === i && (previewing === i || votePool.getState().voted === i)) {
        openDesign(i, 0);
      } else if (emit('preview', i)) {
        preview(i);
      }
      return true;
    }
    if (a === 'choose') {
      rig.pressKey(i);
      if (previewing !== i) preview(i, { silent: true });
      openConfirm(i);
      return true;
    }
    if (a === 'jersey') {
      if (emit('jersey', activeKit())) setCloseup(!closeup);
      return true;
    }
    if (a === 'ip') {
      openIP();
      return true;
    }
    if (a === 'brand') {
      openBrand(i);
      return true;
    }
    return false;
  }

  // ---------- Bind DOM Controls & Modal Events ----------
  $('#back').onclick = () => popLayer();
  $('#confirmClose').onclick = () => popLayer();
  $('#lbClose').onclick = () => popLayer();
  $('#zoomBtn').onclick = () => openLightbox();
  photo.onclick = () => openLightbox();

  $('#lbToggleZoom').onclick = () => {
    lbZoomed = !lbZoomed;
    applyLightboxTransform();
  };
  $('#lbPrev').onclick = () => stepLightbox(-1);
  $('#lbNext').onclick = () => stepLightbox(1);

  lbViewport.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.button !== 0) return;
    lbViewport.setPointerCapture(e.pointerId);
    lbDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: lbDx, dy: lbDy };
  });
  lbViewport.addEventListener('pointermove', (e) => {
    if (!lbDrag || lbDrag.id !== e.pointerId || !lbZoomed) return;
    lbDx = lbDrag.dx + (e.clientX - lbDrag.x);
    lbDy = lbDrag.dy + (e.clientY - lbDrag.y);
    applyLightboxTransform();
  });
  lbViewport.addEventListener('pointerup', (e) => {
    if (!lbDrag || lbDrag.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - lbDrag.x, e.clientY - lbDrag.y);
    const dx = e.clientX - lbDrag.x;
    lbDrag = null;
    if (moved < 6 && e.target === lbViewport) {
      // Tap empty lightbox backdrop -> step back one layer to tab
      popLayer();
    } else if (moved < 6 && e.target === lbImg) {
      lbZoomed = !lbZoomed;
      applyLightboxTransform();
    } else if (!lbZoomed && Math.abs(dx) > 45) {
      stepLightbox(dx < 0 ? 1 : -1);
    }
  });

  // Cancel / Esc / Backdrop clicks pop strictly ONE layer
  sheet.addEventListener('cancel', (e) => {
    e.preventDefault();
    popLayer();
  });
  confirmLayer.addEventListener('click', (e) => {
    if (e.target === confirmLayer) popLayer();
  });
  sheet.addEventListener('click', (e) => {
    if (e.target !== sheet) return;
    const r = (lightboxOpen ? lightboxLayer : !confirmLayer.hidden ? confirmLayer.firstElementChild : baseCard).getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
      popLayer();
    }
  });

  // Prevent any modal event from leaking through to 3D canvas / park roam character
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown', 'touchstart', 'touchmove', 'touchend']) {
    sheet.addEventListener(type, (e) => {
      if (type === 'keydown' && e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        popLayer();
        return;
      }
      if (type === 'keydown' && !lightboxOpen && confirmLayer.hidden && baseModal?.type === 'design') {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          const nextTab = (baseModal.tab + (e.key === 'ArrowRight' ? 1 : 4)) % 5;
          tabsEl.children[nextTab]?.click();
        }
      }
      e.stopPropagation();
    });
    controlsEl.addEventListener(type, (e) => e.stopPropagation());
  }

  root.querySelectorAll('.cfj27-quick-btn').forEach((b) => {
    b.onclick = () => {
      const idx = Number(b.dataset.quick);
      if (emit('preview', idx)) preview(idx);
    };
  });

  $('#details').onclick = $('#chosen').onclick = () => openDesign(activeKit(), 0);
  $('#clear').onclick = () => cancelPreview();
  $('#home').onclick = () => resetPlazaView();
  $('#focus').onclick = () => setCloseup(!closeup);
  if ($('#exit-plaza')) {
    $('#exit-plaza').onclick = () => onExitPlaza?.();
  }
  $('#prev').onclick = () => {
    const cur = activeKit();
    const next = cur < 0 ? 4 : (cur + 4) % 5;
    if (emit('preview', next)) preview(next);
  };
  $('#next').onclick = () => {
    const cur = activeKit();
    const next = cur < 0 ? 0 : (cur + 1) % 5;
    if (emit('preview', next)) preview(next);
  };
  $('#vote').onclick = () => openConfirm(activeKit());

  const onWindowKeyDown = (e) => {
    if (!entered || sheet.open) return;
    const tag = document.activeElement?.tagName;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
    if (e.key === 'Escape') {
      if (closeup) {
        e.stopPropagation();
        setCloseup(false);
      } else if (isPreviewOnly()) {
        e.stopPropagation();
        cancelPreview();
      }
      return;
    }
    if (!hosted) {
      if (/^[1-5]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (activeKit() === idx) openDesign(idx, 0);
        else if (emit('preview', idx)) preview(idx);
      } else if (e.key === '0') {
        cancelPreview();
      } else if (e.key === 'ArrowLeft') {
        $('#prev').click();
      } else if (e.key === 'ArrowRight') {
        $('#next').click();
      }
    }
  };
  window.addEventListener('keydown', onWindowKeyDown);

  const unsubVote = votePool.subscribe(() => {
    if (entered) syncHudAndStands();
  });

  const api = {
    getState: readState,
    preview: (i) => preview(i),
    cancelPreview,
    design: (i, tab = 0) => openDesign(i, tab),
    confirm: (i) => openConfirm(i),
    confirmSubmit: () => validChoice(confirmTarget) && executeConfirmVote(confirmTarget),
    zoomPhoto: (on = true) => (on ? openLightbox() : lightboxOpen && popLayer()),
    brand: (i) => openBrand(i),
    ip: () => openIP(),
    focus: (yes) => setCloseup(yes),
    back: () => popLayer(),
    close: () => closeAllModals(false),
    resetView: () => resetPlazaView(),
    exitPlaza: () => onExitPlaza?.(),
    setEntered,
    isModalOpen,
    handleAction,
    projectTarget(name) {
      const cam = getCamera?.();
      const obj = rig.find(name);
      if (!cam || !obj) return null;
      obj.updateWorldMatrix(true, true);
      const V3 = obj.position.constructor;
      const sum = new V3();
      let count = 0;
      obj.traverse((m) => {
        if (m.isMesh && m.geometry) {
          m.geometry.computeBoundingBox();
          const c = m.geometry.boundingBox.getCenter(new V3()).applyMatrix4(m.matrixWorld);
          sum.add(c);
          count++;
        }
      });
      const worldCenter = count ? sum.multiplyScalar(1 / count) : obj.getWorldPosition(new V3());
      const ndc = worldCenter.project(cam);
      const rect = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
      return {
        x: Math.round(rect.left + (ndc.x * 0.5 + 0.5) * rect.width),
        y: Math.round(rect.top + (-ndc.y * 0.5 + 0.5) * rect.height),
      };
    },
    setHover(hitObj) {
      if (!entered || isModalOpen()) return null;
      const act = hitObj ? rig.resolveActionFromHit(hitObj) : null;
      const hovIdx = act && (act.action === 'preview' || act.action === 'choose') ? act.index : -1;
      rig.updateStands({ activeIndex: activeKit(), votedIndex: votePool.getState().voted, hoveredIndex: hovIdx });
      return act;
    },
    reset() {
      closeAllModals(true);
      setCloseup(false, { silent: true });
      const { voted } = votePool.getState();
      previewing = validChoice(voted) ? voted : -1;
      syncHudAndStands();
    },
    dispose() {
      clearTimeout(enterAnimTimer);
      clearTimeout(toastTimer);
      cancelAnimationFrame(flight);
      window.removeEventListener('keydown', onWindowKeyDown);
      unsubVote();
      if (sheet.open) sheet.close();
      root.remove();
    },
  };

  window.CFJ2027 = api;
  setEntered(initialEntered, { immediate: false });
  return api;
}
