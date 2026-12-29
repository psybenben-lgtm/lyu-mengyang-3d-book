// 五位小将的模型、头像和资料共用同一套选中状态。
import * as THREE from 'three';
import { hangingSign, cushion, boot } from './starterArtwork.js';
import './starterPicker.css';
import { sfx } from '../audio.js';

const faces = import.meta.glob('./starterFaces/*.webp', { eager: true, query: '?url', import: 'default' });
const STARTER_PROFILES = {
  lyu: {
    name: '雪豹小将',
    tag: '灵动队长',
    color: '#5B8EC9',
    bio: '脚法灵巧、盘带如风，总爱在绿茵场上留下小猫爪印！',
  },
  lion: {
    name: '狮子小将',
    tag: '热血前锋',
    color: '#E59A3C',
    bio: '一头蓬松金色鬃毛的小狮子，射门充满力量，最爱带大家一起高喊加油！',
  },
  rabbit: {
    name: '兔子小将',
    tag: '疾风边翼',
    color: '#E88FA6',
    bio: '竖着长耳朵的灵动小兔，冲刺和变向超快，总能第一个跑到展区前打卡！',
  },
  mouse: {
    name: '苗苗鼠',
    tag: '机敏中场',
    color: '#73B398',
    bio: '眼观六路的聪明小前锋，最擅长发现乐园各个角落隐藏的十周年彩蛋！',
  },
  player_v2: {
    name: '红衣小将',
    tag: '赤焰射手',
    color: '#E0675A',
    bio: '身披中国红战袍的小射手，笑容元气满满，立志踢进每一记精彩世界波！',
  },
};

// 按柔和弧形在南门正前方 (+Z) 排列 5 位小将（单位为 entranceScene 局部坐标，正面朝 +Z）
const ARC_ORDER = ['lion', 'rabbit', 'lyu', 'mouse', 'player_v2'];
const ARC_LOCAL_SLOTS = [
  { x: -2.42, z: 2.55 },
  { x: -1.24, z: 3.12 },
  { x:  0.00, z: 3.36 },
  { x:  1.24, z: 3.12 },
  { x:  2.42, z: 2.55 },
];

// 三角标跟随角色的世界位置和弹跳，避免相机移动时与头像错位。
function createSelectionPointer() {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 132;
  const ctx = canvas.getContext('2d');
  const gold = ctx.createLinearGradient(0, 10, 0, 120);
  gold.addColorStop(0, '#fff896');
  gold.addColorStop(.4, '#ffcd2c');
  gold.addColorStop(1, '#f28c0c');
  ctx.fillStyle = gold;
  ctx.strokeStyle = '#fffbea';
  ctx.lineWidth = 7;
  ctx.shadowColor = '#90461899';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  ctx.beginPath();
  ctx.moveTo(40, 11);
  ctx.lineTo(120, 11);
  ctx.quadraticCurveTo(161, 11, 140, 47);
  ctx.lineTo(99, 103);
  ctx.quadraticCurveTo(80, 128, 61, 103);
  ctx.lineTo(20, 47);
  ctx.quadraticCurveTo(-1, 11, 40, 11);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.stroke();
  ctx.beginPath();
  ctx.strokeStyle = '#ffffe5cc';
  ctx.lineCap = 'round';
  ctx.moveTo(29, 35);
  ctx.quadraticCurveTo(29, 24, 47, 24);
  ctx.stroke();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
  }));
  sprite.renderOrder = 55;
  sprite.visible = false;
  return sprite;
}

export function createStarterPicker({
  scene,
  playableRoster,
  entranceScene,
  expeditionRailway,
  onConfirmStarter,
}) {
  let active = false;
  let guided = false;
  let picked = false;
  let selectedId = 'lyu';
  let hoveredId = null;
  let elapsed = 0;

  // 脚下极简手绘草垫 + 软光环（5 组，仅选人态显示）
  const padsGroup = new THREE.Group();
  padsGroup.name = 'StarterPickerPads';
  padsGroup.visible = false;
  scene.add(padsGroup);

  const slotEntries = [];
  const padGeo = new THREE.CircleGeometry(0.66, 28);
  const ringGeo = new THREE.RingGeometry(0.56, 0.72, 32);

  ARC_ORDER.forEach((charId, idx) => {
    const ch = playableRoster.find((c) => c.id === charId);
    if (!ch) return;
    const profile = STARTER_PROFILES[charId] || { name: ch.name || charId, tag: '小将搭档', color: '#E0675A', bio: '一起出发探索十周年乐园吧！' };
    const slotG = new THREE.Group();
    const padMat = new THREE.MeshBasicMaterial({
      color: 0xFBF4E3, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false,
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.024;
    pad.renderOrder = 6;

    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(profile.color), transparent: true, opacity: 0.48, depthWrite: false, toneMapped: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.032;
    ring.renderOrder = 7;

    slotG.add(pad, ring);
    padsGroup.add(slotG);

    slotEntries.push({
      idx,
      charId,
      char: ch,
      profile,
      local: ARC_LOCAL_SLOTS[idx],
      worldPos: new THREE.Vector3(),
      padMat,
      ringMat,
      ring,
      hopTimer: 0,
    });
  });

  // 头像和场地小将共用 charId，未选时不显示默认角色的资料或对勾。
  const topBanner = document.createElement('div');
  topBanner.id = 'starter-picker-banner';
  topBanner.className = 'sp-heading';
  topBanner.setAttribute('role', 'heading');
  topBanner.setAttribute('aria-level', '2');
  topBanner.setAttribute('aria-label', '选一位小将出发吧！');
  topBanner.innerHTML = hangingSign;
  document.body.appendChild(topBanner);

  const card = document.createElement('section');
  card.id = 'starter-picker-card';
  card.className = 'sp-dock';
  card.setAttribute('aria-labelledby', 'starter-picker-banner');
  card.innerHTML = `
    ${cushion}
    <div class="sp-portraits" role="group" aria-label="选择小将">
      ${slotEntries.map(({charId,profile}) => `
        <button type="button" class="sp-pill" data-char-id="${charId}" aria-label="${profile.name}" title="${profile.name}">
          <img alt="" draggable="false" src="${faces['./starterFaces/' + charId + '.webp']}">
          <i aria-hidden="true"></i>
        </button>`).join('')}
    </div>
    <div class="sp-details" aria-live="polite" aria-atomic="true">
      <div class="sp-identity"><span id="sp-tag"></span><strong id="sp-name"></strong></div>
      <p id="sp-bio"></p>
    </div>
    <button type="button" id="sp-confirm">${boot}<span>一起出发</span></button>
  `;
  card.addEventListener('pointerdown', (e) => e.stopPropagation());
  card.addEventListener('wheel', (e) => e.stopPropagation());
  document.body.appendChild(card);

  const nameEl = card.querySelector('#sp-name');
  const tagEl = card.querySelector('#sp-tag');
  const bioEl = card.querySelector('#sp-bio');
  const confirmBtn = card.querySelector('#sp-confirm');
  const confirmLabel = confirmBtn.querySelector('span');
  const pointer = createSelectionPointer();
  padsGroup.add(pointer);

  function syncCardUI() {
    const cur = slotEntries.find((e) => e.charId === selectedId) || slotEntries[0];
    if (!cur) return;
    const ready = !guided || picked;
    nameEl.textContent = ready ? cur.profile.name : '点小将或头像选人';
    tagEl.textContent = ready ? cur.profile.tag : '第 1 站';
    bioEl.textContent = ready ? cur.profile.bio : '点一点你感兴趣的小将即可查看介绍，选好搭档后点「一起出发」。';
    confirmBtn.disabled = !ready;
    confirmLabel.textContent = ready ? '一起出发' : '请先选将';
    card.dataset.guided = guided ? (ready ? 'picked' : 'unpicked') : '';
    card.querySelectorAll('.sp-pill').forEach((btn) => {
      const selected = ready && btn.dataset.charId === cur.charId;
      btn.classList.toggle('active', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });
  }

  function selectStarter(charId, { silent = false } = {}) {
    const entry = slotEntries.find((e) => e.charId === charId);
    if (!entry) return;
    const changed = selectedId !== charId;
    selectedId = charId;
    picked = true;
    entry.hopTimer = 0.65;
    entry.char.playGesture('wave', 1.8);
    if (!silent) {
      sfx.pop?.(changed ? 2 : 1);
    }
    syncCardUI();
  }

  card.querySelectorAll('.sp-pill').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      selectStarter(btn.dataset.charId);
    });
  });

  confirmBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    confirmSelection();
  });

  function positionLineup() {
    // 计算南门局部坐标到世界坐标的 5 位弧形站位，全体面向 +Z（面向西南镜头！）
    const faceDir = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), entranceScene.rotY);
    slotEntries.forEach((entry, idx) => {
      const wp = entranceScene.localToWorld(entry.local.x, 0, entry.local.z);
      entry.worldPos.copy(wp);
      entry.char.root.visible = true;
      entry.char.visibleScale = 1;
      entry.char.setPosition(wp.x, wp.z);
      entry.char.faceTowards(faceDir.x, faceDir.z);
      entry.char.heading = entry.char.targetHeading;
      entry.wasMain = entry.char.isMain;
      entry.char.setMainProtagonist(false);
      if (entry.charId === 'lyu' && entry.char.mesh?.material) {
        entry.emissive = entry.char.mesh.material.emissiveIntensity;
        entry.char.mesh.material.emissiveIntensity = 0.18;
      }
      entry.char.playGesture(idx === 2 ? 'hello' : 'wave', 1.8 + idx * 0.12);
      const padGroup = padsGroup.children[idx];
      if (padGroup) padGroup.position.set(wp.x, 0, wp.z);
    });
  }

  // The tour borrows the five rendered figures, never their gameplay coordinates,
  // selection, interaction meshes or inventory. The real picker uses these same slots.
  let previewTime=0, previewing=false;
  function setTourLineup(show) {
    if (show===previewing || active) return;
    previewing=show;
    entranceScene.setPickerSign?.(show);
    previewTime=0;
    padsGroup.visible=show;
    slotEntries.forEach((entry,i)=>{
      const slot=padsGroup.children[i];
      const ch=entry.char;
      if (show) {
        slot.position.copy(entranceScene.localToWorld(entry.local.x,0,entry.local.z));
        const actor=entry.previewActor ??= new THREE.Group();
        actor.rotation.y=entranceScene.rotY;
        actor.add(ch.body);
        slot.add(actor,ch.shadow);
      } else {
        ch.root.add(ch.body,ch.shadow);
        entry.previewActor.removeFromParent();
        entry.ring.scale.setScalar(1);
        entry.padMat.opacity=.72;
        entry.ringMat.opacity=.48;
      }
    });
    if (show) updateTourLineup(0);
  }
  function updateTourLineup(dt) {
    if (!previewing) return;
    previewTime+=dt;
    slotEntries.forEach((entry,i)=>{
      // A brief wave runs from one pad to the next, just like selecting a teammate.
      const beat=Math.max(0,1-Math.abs((previewTime%5.25)-1.65-i*.66)/.58);
      const lift=beat*beat*(3-2*beat);
      entry.ringMat.opacity=.4+.57*lift;
      entry.padMat.opacity=.68+.24*lift;
      entry.ring.scale.setScalar(1+.13*lift);
      entry.previewActor.position.y=lift*.21;
      entry.previewActor.rotation.z=.024*Math.sin(previewTime*3.2+i)+.075*lift;
    });
  }

  function open({ defaultCharId = null, guided: tutorial = false } = {}) {
    if (active) return;
    guided = tutorial;
    picked = false;
    setTourLineup(false);
    if (defaultCharId && slotEntries.some((e) => e.charId === defaultCharId)) {
      selectedId = defaultCharId;
    }
    active = true;
    hoveredId = null;
    elapsed = 0;
    entranceScene.forceBuilt?.();
    entranceScene.setPickerSign?.(true);
    positionLineup();
    padsGroup.visible = true;
    topBanner.classList.add('visible');
    card.classList.add('visible');
    expeditionRailway?.setYieldForPicker?.(true, { clearImmediate: true });
    syncCardUI();
  }

  function close() {
    if (!active) return;
    active = false;
    entranceScene.setPickerSign?.(false);
    hoveredId = null;
    padsGroup.visible = false;
    topBanner.classList.remove('visible');
    card.classList.remove('visible');
    delete card.dataset.guided;
    expeditionRailway?.setYieldForPicker?.(false);
    // 复原跳跃偏移
    pointer.visible = false;
    slotEntries.forEach((e) => {
      e.hopTimer = 0;
      e.char.body.position.y = 0;
      e.char.setMainProtagonist(e.wasMain);
      if (e.emissive != null) e.char.mesh.material.emissiveIntensity = e.emissive;
    });
  }

  function confirmSelection() {
    if (!active || confirmBtn.disabled) return;
    const picked = slotEntries.find((e) => e.charId === selectedId) || slotEntries[0];
    if (!picked) return;
    sfx.boing?.(2);
    // 其余 4 位小将挥手致意，留在入口广场迎宾
    slotEntries.forEach((e) => {
      if (e !== picked) {
        e.char.faceTowards(picked.char.position.x - e.char.position.x, picked.char.position.z - e.char.position.z);
        e.char.playGesture('wave', 2.4);
      } else {
        e.char.playGesture('hello', 1.6);
      }
    });
    close();
    onConfirmStarter?.(picked.char);
  }

  function handlePointerMove(raycaster) {
    if (!active) return false;
    const hitMeshes = slotEntries.map((e) => e.char.hitMesh).filter(Boolean);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    const nextHover = hits.length > 0 ? hits[0].object.userData?.character?.id : null;
    if (nextHover && nextHover !== hoveredId) {
      const entry = slotEntries.find((e) => e.charId === nextHover);
      if (entry) {
        entry.hopTimer = Math.max(entry.hopTimer, 0.45);
        entry.char.playGesture('wave', 1.4);
      }
    }
    hoveredId = nextHover;
    return !!hoveredId;
  }

  function handleClick(raycaster) {
    if (!active) return false;
    const hitMeshes = slotEntries.map((e) => e.char.hitMesh).filter(Boolean);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    if (hits.length > 0) {
      const cid = hits[0].object.userData?.character?.id;
      if (cid) {
        selectStarter(cid);
        return true;
      }
    }
    return true; // 选人态吞掉地面移动点击，防止误走开
  }

  function getCameraGoal() {
    if (!active) return null;
    // 正面低俯视角居中框住 5 位小将（对齐参考视角，保留脚下余量与后方售票亭/闸机/路牌）
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    // 窄竖屏将挂牌放在门头上方，其他比例挂在下沿。
    const target = entranceScene.localToWorld(0, aspect <= 2/3 ? 0.75 : 0.36, 3.05);
    const baseViewH = aspect < 1 ? Math.max(9.6, 7.6 / aspect) : 9.0;
    const zoom = Math.min(baseViewH * aspect / 7.25, 1.82);
    return {
      target,
      pitchDeg: 18,
      yawDeg: 0,
      zoom,
      damp: 5.2,
    };
  }

  function update(dt) {
    if (!active) return null;
    elapsed += dt;
    slotEntries.forEach((entry) => {
      const isSel = (!guided || picked) && entry.charId === selectedId;
      const isHov = entry.charId === hoveredId;
      if (entry.hopTimer > 0) {
        entry.hopTimer = Math.max(0, entry.hopTimer - dt);
        const hopP = 1 - entry.hopTimer / 0.65;
        entry.char.body.position.y = Math.sin(hopP * Math.PI) * 0.18;
      } else if (isSel) {
        entry.char.body.position.y = Math.abs(Math.sin(elapsed * 4.0)) * 0.08;
      } else {
        entry.char.body.position.y = THREE.MathUtils.lerp(entry.char.body.position.y, 0, Math.min(1, dt * 10));
      }

      if (isSel) {
        // 苗苗鼠在下路牌正前方，为起跳和路牌摆动留出空隙。
        const underSign = entry.charId === 'mouse';
        const size = underSign ? .32 : window.innerWidth < 580 ? .43 : .38;
        const lift = underSign ? Math.min(.10, entry.char.body.position.y) : entry.char.body.position.y;
        pointer.visible = true;
        pointer.scale.set(size, size * .825, 1);
        pointer.position.copy(entry.worldPos);
        pointer.position.y += entry.char.height + lift + (underSign ? .17 : .21) + .022 * Math.sin(elapsed * 4);
      }
      const targetOp = isSel ? 1 : (isHov ? 0.78 : 0.38);
      entry.ringMat.opacity = THREE.MathUtils.lerp(entry.ringMat.opacity, targetOp, Math.min(1, dt * 10));
      entry.padMat.opacity = isSel ? 0.92 : (isHov ? 0.82 : 0.62);
      const pulse = isSel ? (1.06 + Math.sin(elapsed * 5.2) * 0.06) : (isHov ? 1.05 : 0.96);
      entry.ring.scale.setScalar(pulse);
    });
    return getCameraGoal();
  }

  return {
    open,
    close,
    confirmSelection,
    step(dir) {
      if (!active) return;
      const i = slotEntries.findIndex(e => e.charId === selectedId);
      selectStarter(slotEntries[(i + dir + slotEntries.length) % slotEntries.length].charId);
      if (document.activeElement?.matches('#starter-picker-card .sp-pill')) {
        card.querySelector('.sp-pill.active')?.focus({ preventScroll: true });
      }
    },
    selectStarter,
    handlePointerMove,
    handleClick,
    getCameraGoal,
    update,
    setTourLineup, updateTourLineup,
    isActive: () => active,
    getSelectedId: () => selectedId,
  };
}
