// 展摊与详情共用同一份目录，按钮始终传原目录下标。
export function buildMerchStall(items, openItem) {
  const stall = document.createElement('section');
  stall.className = 'merch-stall';
  stall.setAttribute('aria-label', '文创先行展摊——合作产品展示');
  stall.innerHTML = `
    <header class="merch-heading">
      <div class="merch-kicker"><span aria-hidden="true">★</span> 小将 × 军工</div>
      <h2>文创先行展摊<span>——合作产品展示</span></h2>
    </header>
    <div class="merch-aisle">
      <div class="merch-feature">
        <section class="merch-window"><h3>主推 · 联名 T 恤与服饰</h3>
          <div class="merch-shelf merch-shirts"></div>
        </section>
        <section class="merch-window"><h3>主推 · 手提帆布包与士气章</h3>
          <div class="merch-shelf merch-bags"></div>
        </section>
      </div>
      <div class="merch-secondary">
        <h3>精选周边 <small>点击展品查看大图</small></h3>
        <div class="merch-wares"></div>
      </div>
    </div>`;
  const get = sel => stall.querySelector(sel);
  const clothes = get('.merch-shirts'), totes = get('.merch-bags'), goods = get('.merch-wares');
  const byId = new Map(items.map((item, index) => [item.id, { item, index }]));
  const numOf = index => String(index + 1).padStart(2, '0');

  const createThumb = item => {
    const thumb = new Image();
    thumb.src = item.preview;
    thumb.alt = '';
    thumb.draggable = false;
    const art = document.createElement('span');
    art.className = 'merch-art';
    art.append(thumb);
    return art;
  };

  const createItemButton = (id, className, tagText) => {
    const entry = byId.get(id);
    if (!entry) return null;
    const { item, index } = entry;
    const number = numOf(index);
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.item = item.id;
    button.title = item.name;
    button.setAttribute('aria-label', `${number} ${item.name}`);
    button.className = className;
    const tag = document.createElement('span');
    tag.className = 'merch-no';
    tag.textContent = tagText ?? number;
    button.append(createThumb(item), tag);
    button.onclick = () => openItem(index, button);
    return button;
  };

  // 服饰橱窗
  items.forEach((item, index) => {
    if (item.category !== '服饰') return;
    clothes.append(createItemButton(item.id, 'merch-featured', numOf(index)));
  });

  const cleanBay = document.createElement('div');
  cleanBay.className = 'merch-bay merch-bay-clean';
  cleanBay.append(createItemButton('canvas-bag', 'merch-featured'));
  const patchBay = document.createElement('div');
  patchBay.className = 'merch-bay merch-bay-patches';
  patchBay.append(createItemButton('generic-canvas', 'merch-featured'));

  const pinRail = document.createElement('div');
  pinRail.className = 'merch-pin-rail';
  pinRail.setAttribute('role', 'group');
  pinRail.setAttribute('aria-label', '大国重器系列士气章盲袋');
  pinRail.innerHTML = '<span class="rail-title">黑包搭配章</span>';
  items.filter(p=>p.id.startsWith('morale-')).forEach(({id:pinId}) => {
    const entry = byId.get(pinId);
    if (!entry) return;
    const pinBtn = createItemButton(pinId, 'merch-pin', numOf(entry.index)+' · '+entry.item.style);
    pinRail.append(pinBtn);
  });
  patchBay.append(pinRail);
  totes.append(cleanBay, patchBay);

  // 精选周边：4×2 共 8 格（哥哥款、弟弟款各将毛绒玩具与毛绒挂件合并进同一格展示）
  items.forEach(product => {
    if (stall.querySelector('[data-item="'+product.id+'"]')) return;
    const slot = product.pair
      ? {ids:product.pair.ids, series:product.series, label:product.pair.groupTitle+'毛绒组合'}
      : {id:product.id};
    if (!product.pair) {
      const entry = byId.get(slot.id);
      if (!entry) return;
      const button = createItemButton(slot.id, 'merch-ware', numOf(entry.index));
      const label = document.createElement('span');
      label.className = 'merch-ware-name';
      label.innerHTML = `<span class="merch-ware-series">${entry.item.series}</span><span class="merch-ware-title">${entry.item.shortTitle}</span>`;
      button.append(label);
      goods.append(button);
      return;
    }

    const card = document.createElement('div');
    card.className = 'merch-ware merch-ware-pair';
    card.setAttribute('role', 'group');
    card.setAttribute('aria-label', `${slot.series}${slot.label}`);

    const pairRow = document.createElement('div');
    pairRow.className = 'merch-pair-slots';
    slot.ids.forEach(id => {
      const entry = byId.get(id);
      if (!entry) return;
      const slotBtn = createItemButton(id, 'merch-pair-slot', numOf(entry.index));
      pairRow.append(slotBtn);
    });

    const label = document.createElement('span');
    label.className = 'merch-ware-name';
    label.innerHTML = `<span class="merch-ware-series">${slot.series}</span><span class="merch-ware-title">${slot.label}</span>`;
    card.append(pairRow, label);
    goods.append(card);
  });

  return stall;
}
