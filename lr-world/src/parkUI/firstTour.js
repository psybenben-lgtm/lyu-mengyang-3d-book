import { districts, icon } from './guide.js';
import { FIRST_TOUR_TASK } from '../services/rewardTasks.js';
import './firstTour.css';

// The first visit is driven only by explicit actions. Camera settling never advances it.
export function createFirstTour({ playerStore: store, expedition, hasPier, canvas, host }) {
  const route = districts.filter(d => hasPier || d.id !== 'sea_bay');
  const gift = { id: 'gift', name: '游园完成礼', art: 'ticket' };
  const root = document.createElement('section');
  root.className = 'first-tour';
  root.hidden = true;
  root.innerHTML = `
    <div class="ft-dialog" role="dialog" aria-labelledby="ft-title" aria-describedby="ft-copy">
      <div class="ft-heading">
        <img class="ft-art" alt="">
        <div><div class="ft-count"></div><h2 id="ft-title"></h2></div>
      </div>
      <p id="ft-copy" aria-live="polite"></p>
      <div class="ft-event-head" hidden>
        <span class="ft-event-meta"></span>
        <button type="button" class="ft-event-auto" data-ft="auto">暂停</button>
      </div>
      <div class="ft-events" role="group" aria-label="远征故事"></div>
      <div class="ft-actions">
        <button type="button" data-ft="prev">‹ 上一站</button>
        <button type="button" data-ft="visit"></button>
        <button type="button" data-ft="next"></button>
      </div>
    </div>
    <button type="button" data-ft="return" class="ft-return-btn">
      <span class="ft-return-arrow" aria-hidden="true">‹</span>
      <span class="ft-return-copy">
        <strong class="ft-return-label">回到导览</strong>
        <small class="ft-return-hint"></small>
      </span>
      <span class="ft-return-step" aria-hidden="true"></span>
    </button>`;
  document.body.appendChild(root);
  const find = sel => root.querySelector(sel);
  const btn = key => find('[data-ft="' + key + '"]');
  const panel = find('.ft-dialog');
  const eventHead = find('.ft-event-head');
  const eventMeta = find('.ft-event-meta');
  const eventAutoBtn = btn('auto');
  const events = find('.ft-events');
  const copy = find('#ft-copy');
  const returnLabel = find('.ft-return-label');
  const returnHint = find('.ft-return-hint');
  const returnStep = find('.ft-return-step');
  const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode = '', index = 0, shot = 0, previewing = false, claiming = false, packState = null;
  let eventTimer = 0, eventAuto = false;
  const current = () => route[index] || gift;
  const selectedEvent = () => current().id === 'recruit' ? expedition[shot] : null;
  const complete = () => store.hasGranted(FIRST_TOUR_TASK.id);
  const received = () => !!store.profile.firstTour?.received;
  const stopEventAuto = () => {
    if (eventTimer) { clearInterval(eventTimer); eventTimer = 0; }
    eventAuto = false;
  };
  const syncEventUI = () => {
    const event = selectedEvent();
    const active = mode === 'dialog' && !!event;
    eventHead.hidden = !active;
    events.hidden = !active;
    if (!active) return;
    eventMeta.textContent = `第 ${shot + 1} / ${expedition.length} 站：${event.title}`;
    const atEnd = shot >= expedition.length - 1;
    eventAutoBtn.textContent = eventAuto ? '暂停轮播' : (atEnd ? '重播' : '自动播放');
    eventAutoBtn.setAttribute('aria-pressed', String(eventAuto));
    events.querySelectorAll('button').forEach((b, j) => {
      b.setAttribute('aria-pressed', String(j === shot));
    });
  };
  const startEventAuto = () => {
    stopEventAuto();
    if (expedition.length < 2) return;
    if (shot >= expedition.length - 1) shot = 0;
    eventAuto = true;
    eventTimer = setInterval(() => {
      if (mode !== 'dialog' || current().id !== 'recruit') { stopEventAuto(); return; }
      if (shot >= expedition.length - 1) { stopEventAuto(); syncEventUI(); return; }
      shot += 1;
      syncEventUI();
      host.preview(current().id, panel, shot, expedition[shot]?.id);
    }, 2600);
    syncEventUI();
  };
  const syncDockVar = () => {
    if (mode === 'packs' && !packState?.pedestalOpen && panel.offsetHeight > 0) {
      document.documentElement.style.setProperty('--ft-dock-h', panel.offsetHeight + 'px');
    } else {
      document.documentElement.style.removeProperty('--ft-dock-h');
    }
  };
  const dockObserver = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver(() => {
      if (mode !== 'packs') return;
      syncDockVar();
      host.layoutPack?.();
    })
    : null;
  dockObserver?.observe(panel);
  const syncReturnBar = () => {
    const stepText = current().id === 'gift' ? '领礼' : `${index + 1} / ${route.length}`;
    let label = '回到导览', hint = '先过主线，稍后再细看', disabled = false;
    if (mode === 'pick') {
      hint = '返回上一步';
    } else if (mode === 'packs') {
      if (packState?.pedestalOpen) {
        label = '回到球星卡';
        hint = '关闭展示台';
      } else if (packState?.phase === 'reveal') {
        hint = '卡片已收好，稍后再看';
      } else if (['tear_burst', 'card_entry', 'collect_fly'].includes(packState?.phase) || packState?.busy) {
        hint = '正在开包…';
        disabled = true;
      } else {
        hint = '暂不拆包，随时回来';
      }
    }
    returnLabel.textContent = label;
    returnHint.textContent = hint;
    returnStep.textContent = stepText;
    btn('return').disabled = disabled;
    btn('return').setAttribute('aria-label', `${label}（${hint}）`);
  };
  const setMode = next => {
    if (next !== 'dialog') stopEventAuto();
    mode = next;
    root.hidden = !next;
    if (next) {
      document.body.dataset.firstTour = root.dataset.mode = next;
      root.dataset.stop = current().id;
      if (next !== 'packs') {
        packState = null;
        delete root.dataset.phase;
        delete root.dataset.pedestal;
      }
      syncReturnBar();
      syncDockVar();
    } else {
      packState = null;
      delete document.body.dataset.firstTour;
      delete root.dataset.phase;
      delete root.dataset.pedestal;
      syncDockVar();
    }
  };

  function content() {
    const { id, name } = current();
    const num = FIRST_TOUR_TASK.reward;
    const voted = Number.isInteger(store.profile.crestVote2027);
    const event = selectedEvent();
    switch (id) {
      case 'entrance':
        return ['准备好探索乐园了吗？', `广场上有 5 位小将，选一位搭档出发吧！我会带你快速游览一遍乐园，走完还能领 ${num} 张抽卡券。`, null, '去选小将'];
      case 'gacha':
        if (received()) return ['拆包完成', '回到抽卡台，点「卡面展示台」就能翻看收集到的球星卡。', '再看卡面'];
        if (store.profile.firstTour?.draw) return ['卡包已拆开', '点下方按钮查看刚才的卡面，不会再次扣券。', null, '查看球星卡'];
        return ['星光抽卡台', '在这里你可以用探索乐园获得的抽卡券抽到精美的收藏卡牌。', null, '挑选卡包'];
      case 'stadium_2034':
        return ['2034杯 · 成长看台', '目前收录 2021 首届与 2026 第六届。可翻翻赛历相册，或先去下一站回头再看。', '翻翻赛历'];
      case 'recruit':
        return [name, '这里记录了一些小将发生的大事件，可以点开看详情。目前记录还不全，欢迎通过反馈邮箱补充你知道的重要事件哦！', '看故事'];
      case 'trophy_gallery':
        return [name, '这里记录了小将们夺冠时刻获得的奖杯，走近就能近距离欣赏每一座冠军奖杯！', '看奖杯'];
      case 'brand_reserved':
        return ['2027 新队徽投票广场', voted ? '你已经投出宝贵的一票啦！还能继续试穿战袍，看看并肩战斗的伙伴和五款新 logo。' : '这里有过往并肩战斗的伙伴，也有想要大家投票选出的代表小将的新 logo。投出自己宝贵的一票吧！（可得 1 张抽卡券）', '看队徽'];
      case 'sea_bay':
        return [name, '这里是放空发呆的地方，象征着小将要驶向的前方。在这里放空发呆，有机会惊喜掉落抽奖道具哦！'];
      case 'dream_space':
        return [name, '帐篷里摆着小将联名文创。点进货架能看商品细节，也可以领完游园礼再回来逛。', '逛货架'];
      case 'gift':
        return ['游园完成，收下这份礼物！', `再送你 ${num} 张抽卡券。领完就能自由探索，点「导览」可以随时回到喜欢的展区。`, null, `领取 ${num} 张抽卡券`];
    }
  }

  function updatePackDialog(state) {
    if (mode !== 'packs' || !state) return;
    const prevPhase = packState?.phase;
    packState = state;
    root.dataset.phase = state.phase || '';
    root.dataset.pedestal = state.pedestalOpen ? 'open' : '';
    const num = FIRST_TOUR_TASK.reward;
    const stepBase = `新手游园　${index + 1} / ${route.length}`;
    events.hidden = true;
    eventHead.hidden = true;
    events.replaceChildren();
    let artName = 'packs', tag = `${stepBase} · 挑卡包`, title = state.packName || '星光卡包';
    let desc = '', prevText = '‹ 上一站', prevHidden = false, visitText = '', visitHidden = true;
    let nextText = '', nextHidden = false, nextDisabled = false, nextStatus = false;

    if (state.phase === 'select') {
      artName = 'packs';
      tag = `${stepBase} · 挑卡包`;
      title = state.packName || '选择星光卡包';
      desc = state.error || (state.tickets > 0
        ? `本系列共 ${state.packCount} 张卡，一次抽卡消耗 1 张抽卡券。`
        : `暂无抽卡券，先免费体验拆包。体验卡不计入收藏，逛完还能领 ${num} 张券。`);
      prevText = '‹ 上一站';
      nextText = state.tickets > 0 ? '拆开这包 · 1券' : '体验拆开这包';
      nextDisabled = !!state.busy;
    } else if (state.phase === 'tear') {
      artName = 'tear';
      tag = `${stepBase} · 撕封口`;
      title = '按住金色虚线向右滑';
      desc = '按住向右滑动，拆开这包属于你的小将卡吧~ 想换的话点击下方「换卡包」即可切换系列哦';
      prevText = '‹ 换卡包';
      prevHidden = !!state.busy;
      nextText = `已点亮 ${state.litStars || 0} / 3 颗星`;
      nextDisabled = true;
      nextStatus = true;
    } else if (state.phase === 'tear_burst' || state.phase === 'card_entry' || state.phase === 'collect_fly') {
      artName = state.phase === 'collect_fly' ? 'collected' : 'tear';
      tag = `${stepBase} · 正在开包`;
      title = state.phase === 'collect_fly' ? '收入展示台中…' : '卡包打开啦！';
      desc = state.phase === 'collect_fly' ? '正在把球星卡放进你的卡面展示台。' : '正在揭晓你的球星卡，马上就能翻看正反面。';
      prevHidden = true;
      nextText = state.phase === 'collect_fly' ? '马上打开…' : '即将揭晓…';
      nextDisabled = true;
      nextStatus = true;
    } else if (state.phase === 'reveal') {
      artName = 'collected';
      tag = `${stepBase} · 已收卡`;
      title = `${state.cardName || '球星卡'} · ${state.cardFinish || '普通'}`;
      desc = state.preview
        ? '这是体验卡，不计入收藏。领完游园礼就能用券抽卡，先看下一站吧。'
        : state.upgraded
          ? '同款卡已自动累计，新卡面解锁啦！左右拖动可翻看背面。'
          : state.outcome === 'repeat'
            ? `这张卡你已经有 ${state.newCount || 1} 张了，去展示台看看吧！`
            : '已收入「卡面展示台」！左右拖动可翻看背面，也可以先继续逛下一站。';
      prevText = '翻面';
      visitText = '查看展示台';
      visitHidden = !!state.preview;
      const nextStop = route[index + 1];
      nextText = nextStop ? `下一站 · ${nextStop.short} ›` : '去领奖 ›';
    }

    find('.ft-art').src = icon(artName);
    find('.ft-count').textContent = tag;
    find('#ft-title').textContent = title;
    copy.textContent = desc;
    btn('prev').hidden = prevHidden;
    btn('prev').textContent = prevText;
    btn('prev').disabled = !!state.busy && state.phase === 'tear';
    btn('visit').hidden = visitHidden;
    btn('visit').textContent = visitText;
    btn('next').hidden = nextHidden;
    btn('next').textContent = nextText;
    btn('next').disabled = nextDisabled;
    btn('next').classList.toggle('is-status', nextStatus);
    syncReturnBar();
    panel.scrollTop = 0;
    syncDockVar();
    host.layoutPack?.();
    if (state.phase === 'reveal' && prevPhase !== 'reveal' && !state.pedestalOpen) {
      btn('next').focus({ preventScroll: true });
    }
  }

  function endPreview() {
    if (previewing) host.endPreview();
    previewing = false;
  }

  function show(i = index, eventId = null, { keepAuto = false } = {}) {
    if (claiming) return;
    if (mode === 'explore') host.leaveDetail();
    if (mode === 'walk') host.endWalk?.();
    const prevStop = current().id;
    const nextStopId = (route[Math.max(0, Math.min(i, route.length))] || gift).id;
    const enteringRecruit = nextStopId === 'recruit' && prevStop !== 'recruit';
    const returningRecruit = nextStopId === 'recruit' && prevStop === 'recruit' && mode === 'explore';
    if (!keepAuto) stopEventAuto();
    index = Math.max(0, Math.min(i, route.length));
    const { id, art } = current();
    if (id === 'recruit' && eventId) shot = Math.max(0, expedition.findIndex(x => x.id === eventId));
    else if (enteringRecruit && !eventId && !returningRecruit) shot = 0;
    const event = selectedEvent();
    store.saveTourStep(id, event?.id);
    const [title, description, visit, action] = content();
    setMode('dialog');
    find('.ft-art').src = icon(art);
    find('.ft-count').textContent = id === 'gift' ? '全程达成' : `新手游园　${index + 1} / ${route.length}`;
    find('#ft-title').textContent = title;
    copy.textContent = description;
    events.replaceChildren();
    if (event) expedition.forEach((item, j) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = j + 1;
      b.setAttribute('aria-label', item.title);
      b.setAttribute('aria-pressed', String(j === shot));
      b.onclick = () => {
        stopEventAuto();
        show(index, item.id);
      };
      events.appendChild(b);
    });
    syncEventUI();
    btn('prev').hidden = index === 0;
    btn('prev').textContent = '‹ 上一站';
    btn('prev').disabled = false;
    btn('visit').hidden = !visit;
    btn('visit').textContent = visit || '';
    btn('next').hidden = false;
    btn('next').disabled = false;
    btn('next').classList.remove('is-status');
    btn('next').textContent = action || (index === route.length - 1 ? '去领奖 ›' : '下一站 ›');
    if (id === 'entrance' || id === 'gift') {
      endPreview();
      host.overview();
    } else {
      if (!previewing) host.beginPreview();
      previewing = true;
      host.preview(id, panel, shot, event?.id);
    }
    if (event && enteringRecruit && !reducedMotion && !keepAuto) {
      startEventAuto();
    }
    panel.scrollTop = 0;
    if (!keepAuto) btn('next').focus({ preventScroll: true });
  }

  function walkToGacha() {
    endPreview();
    index = 1;
    store.saveTourStep('gacha');
    setMode('walk');
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    find('.ft-art').src = icon('packs');
    find('.ft-count').textContent = `新手游园　2 / ${route.length} · 前往抽卡台`;
    find('#ft-title').textContent = '去星光抽卡台吧！';
    copy.textContent = coarse
      ? '点击前方发光圆圈或路径，带小将跑到抽卡台。'
      : '用 WASD 方向键移动，或点击前方发光圆圈，带小将跑到抽卡台。';
    eventHead.hidden = true;
    events.hidden = true;
    events.replaceChildren();
    btn('prev').hidden = false;
    btn('prev').textContent = '‹ 换小将';
    btn('prev').disabled = false;
    btn('visit').hidden = true;
    btn('next').hidden = false;
    btn('next').disabled = true;
    btn('next').classList.add('is-status');
    btn('next').textContent = '前往发光圆圈';
    panel.scrollTop = 0;
    host.beginWalk?.();
  }

  function pick() {
    if (mode === 'walk') host.endWalk?.();
    endPreview();
    setMode('pick');
    host.pick();
  }

  function packs() {
    endPreview();
    setMode('packs');
    host.openPack({
      back: () => show(),
      received: () => show(index + 1),
      onState: updatePackDialog,
    });
  }

  async function claim() {
    if (claiming) return;
    claiming = true;
    btn('next').disabled = true;
    try {
      const granted = await store.claimTourGift();
      if (!granted && !complete()) throw new Error('Tour incomplete');
      setMode('');
      host.finish(granted);
    } catch {
      copy.textContent = '礼物还没领到，请检查本机存储空间后再试一次。';
    } finally {
      claiming = false;
      btn('next').disabled = false;
    }
  }

  function next() {
    if (mode === 'packs') {
      if (packState?.phase === 'select') host.confirmPack?.();
      else if (packState?.phase === 'reveal') host.nextFromPack?.();
      return;
    }
    if (mode !== 'dialog' || claiming) return;
    const id = current().id;
    if (id === 'entrance') return pick();
    if (id === 'gacha' && !received()) return packs();
    if (id === 'gift') return claim();
    show(index + 1);
  }

  function prev() {
    if (mode === 'walk') return pick();
    if (mode === 'packs') {
      if (packState?.phase === 'reveal') host.flipCard?.();
      else if (packState?.phase === 'select' || packState?.phase === 'tear') host.backPack();
      return;
    }
    back();
  }

  function back() {
    if (claiming) return;
    if (mode === 'explore') show();
    else if (mode === 'walk') pick();
    else if (mode === 'pick') { host.closePicker(); show(); }
    else if (mode === 'packs') host.backPack();
    else if (index > 0) show(index - 1);
  }

  btn('prev').onclick = prev;
  btn('return').onclick = back;
  btn('next').onclick = next;
  eventAutoBtn.onclick = () => {
    if (eventAuto) { stopEventAuto(); syncEventUI(); }
    else startEventAuto();
  };
  btn('visit').onclick = () => {
    if (mode === 'packs') {
      if (packState?.phase === 'reveal' && !packState.preview) host.openPedestal?.();
      return;
    }
    if (current().id === 'gacha') return packs();
    endPreview();
    setMode('explore');
    host.visit(selectedEvent()?.id || current().id);
  };

  // Canvas input is routed to the current exhibit by the host. Filter shortcuts
  // and DOM clicks during mandatory steps, including synthetic keyboard clicks.
  function guard(e) {
    if (!mode || e.target.closest?.('#sound-btn,dialog[open]')) return;
    if (root.contains(e.target)) return;
    if ((mode === 'pick' || mode === 'walk') && (e.target === canvas || e.target.closest?.('#starter-picker-card'))) return;
    if (mode === 'packs') {
      const surface = document.querySelector('#gc-pedestal-modal.open') || document.querySelector('.gacha-overlay.visible');
      if (surface?.contains(e.target)) return;
    }
    if (mode === 'explore') return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  for (const type of ['pointerdown', 'click', 'wheel']) window.addEventListener(type, guard, { capture: true, passive: false });
  window.addEventListener('keydown', e => {
    if (!mode || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
    const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (e.key === 'Escape' && mode === 'explore' && host.detailBusy()) return;
    if (e.key === 'Escape' || (dir && (mode === 'dialog' || mode === 'pick'))) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.key === 'Escape') back();
      else if (mode === 'pick') host.stepPicker(dir);
      else if (selectedEvent() && expedition[shot + dir]) show(index, expedition[shot + dir].id);
      else if (dir < 0) back();
      else if (current().id !== 'gift') next();
    }
  }, true);

  return {
    get active() { return !!mode; },
    get exploring() { return mode === 'explore'; },
    get picking() { return mode === 'pick'; },
    get walking() { return mode === 'walk'; },
    get detail() { return mode === 'explore' ? selectedEvent()?.id || current().id : null; },
    start() {
      if (mode || complete()) return;
      host.prepare();
      const saved = store.profile.firstTour;
      const i = route.concat(gift).findIndex(x => x.id === saved?.stop);
      show(!store.getStarterCharacter() ? 0 : i > 1 && !saved?.received ? 1 : i, saved?.eventId);
    },
    picked() {
      if (mode !== 'pick') return;
      if (received()) show(1);
      else walkToGacha();
    },
    updateWalkDistance(dist) {
      if (mode !== 'walk') return;
      btn('next').textContent = dist <= 2.4 ? '马上就到了！' : `距抽卡台约 ${Math.max(1, Math.round(dist))} 米`;
    },
    arrivedGacha() {
      if (mode !== 'walk') return;
      host.endWalk?.();
      show(1);
    },
    changeEvent(id) {
      if (mode !== 'explore' || current().id !== 'recruit') return false;
      const i = expedition.findIndex(item => item.id === id);
      if (i < 0) return false;
      shot = i;
      store.saveTourStep('recruit', id);
      return true;
    },
    back,
  };
}
