// ============================================================================
// 入口「宝可梦式 5 选 1 初始小将」轻盈手绘交互控制器（ui/starterPicker.js）
// 视觉准则：
//   - 直接复用 main.js 已加载的 5 位真实 3D 模型，在南门拱门正前方 (+Z) 弧形排开面向镜头
//   - 脚下配极简手绘草垫/软光环，悬停或点击原地跳跃挥手欢呼
//   - 屏幕底部仅浮现极简手绘风小名片 + 「就决定是你了，出发！」，严禁厚重弹窗
//   - 选人期间自动通知环园列车在南口平交道口外礼让停靠
// ============================================================================
import * as THREE from 'three';
import { FONT } from '../textures.js';
import { sfx } from '../audio.js';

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

export function createStarterPicker({
  scene,
  playableRoster,
  entranceScene,
  expeditionRailway,
  onConfirmStarter,
}) {
  let active = false;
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

  // 极简手绘风格样式（绝无厚重暗色大弹窗）
  const style = document.createElement('style');
  style.textContent = `
    .sp-top-banner {
      position: fixed;
      top: max(18px, env(safe-area-inset-top, 18px));
      left: 50%;
      transform: translateX(-50%) translateY(-14px);
      z-index: 54;
      pointer-events: none;
      text-align: center;
      padding: 9px 22px;
      border-radius: 999px;
      background: rgba(254, 250, 240, 0.94);
      border: 2.4px solid #3D352E;
      box-shadow: 0 4px 0 #3D352E, 0 10px 24px rgba(58, 45, 30, 0.16);
      font-family: ${FONT};
      color: #3A312A;
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.28s ease, visibility 0.28s ease, transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .sp-top-banner.visible {
      opacity: 1;
      visibility: visible;
      transform: translateX(-50%) translateY(0);
    }
    .sp-top-title {
      font-size: 19px;
      letter-spacing: 0.8px;
      color: #C94D40;
    }
    .sp-top-sub {
      font-size: 12px;
      color: #776759;
      margin-top: 2px;
    }

    .sp-bottom-card {
      position: fixed;
      bottom: max(18px, env(safe-area-inset-bottom, 18px));
      left: 50%;
      transform: translateX(-50%) translateY(18px);
      z-index: 54;
      width: min(560px, calc(100vw - 26px));
      background: rgba(254, 250, 241, 0.95);
      background-image:
        linear-gradient(to right, rgba(212, 202, 186, 0.26) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(212, 202, 186, 0.26) 1px, transparent 1px);
      background-size: 18px 18px;
      border: 2.5px solid #3D352E;
      border-radius: 22px;
      padding: 12px 16px 14px;
      box-shadow: 0 5px 0 #3D352E, 0 14px 30px rgba(48, 36, 22, 0.20);
      font-family: ${FONT};
      color: #383029;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.28s ease, visibility 0.28s ease, transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .sp-bottom-card.visible {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: translateX(-50%) translateY(0);
    }
    .sp-roster-pills {
      display: flex;
      gap: 6px;
      justify-content: center;
      flex-wrap: wrap;
      margin-bottom: 10px;
    }
    .sp-pill {
      border: 2px solid #D6C8B0;
      background: #FFFDF8;
      color: #5C4F43;
      border-radius: 999px;
      padding: 4px 11px;
      font-family: ${FONT};
      font-size: 12.5px;
      cursor: pointer;
      transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease;
    }
    .sp-pill:hover { transform: translateY(-1px); border-color: #A69276; }
    .sp-pill.active {
      border-color: #3D352E;
      background: #FCE3A2;
      color: #2B231C;
      box-shadow: 0 2px 0 #3D352E;
    }
    .sp-card-main {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
    }
    .sp-info {
      flex: 1;
      min-width: 0;
    }
    .sp-name-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;
    }
    .sp-name {
      font-size: 19px;
      color: #2E251E;
    }
    .sp-tag {
      font-size: 11.5px;
      padding: 2px 9px;
      border-radius: 999px;
      color: #FFFDF8;
      background: #E0675A;
      white-space: nowrap;
    }
    .sp-bio {
      font-size: 13px;
      line-height: 1.45;
      color: #625448;
      font-family: "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    .sp-confirm-btn {
      flex-shrink: 0;
      border: 2.4px solid #3D352E;
      background: #E0675A;
      color: #FFFDF8;
      border-radius: 999px;
      padding: 11px 20px;
      font-family: ${FONT};
      font-size: 16px;
      letter-spacing: 0.4px;
      cursor: pointer;
      box-shadow: 0 4px 0 #3D352E, 0 6px 14px rgba(224, 103, 90, 0.28);
      transition: transform 0.14s ease, background 0.14s ease;
      white-space: nowrap;
    }
    .sp-confirm-btn:hover {
      transform: translateY(-2px);
      background: #EA7567;
    }
    .sp-confirm-btn:active {
      transform: translateY(1px);
      box-shadow: 0 2px 0 #3D352E;
    }
    @media (max-width: 600px) {
      .sp-card-main { flex-direction: column; align-items: stretch; gap: 10px; }
      .sp-confirm-btn { width: 100%; text-align: center; padding: 10px 16px; font-size: 15px; }
      .sp-top-title { font-size: 16px; }
    }
  `;
  document.head.appendChild(style);

  const topBanner = document.createElement('div');
  topBanner.className = 'sp-top-banner';
  topBanner.id = 'starter-picker-banner';
  topBanner.innerHTML = `
    <div class="sp-top-title">✨ 选一位小将搭档出发！</div>
    <div class="sp-top-sub">点击广场上的 5 位 3D 小将查看介绍，探索途中也可按 C 随时切换</div>
  `;
  document.body.appendChild(topBanner);

  const card = document.createElement('div');
  card.className = 'sp-bottom-card';
  card.id = 'starter-picker-card';
  card.innerHTML = `
    <div class="sp-roster-pills" id="sp-pills">
      ${slotEntries.map((e) => `<button type="button" class="sp-pill" data-char-id="${e.charId}">${e.profile.name.split('·')[0].trim()}</button>`).join('')}
    </div>
    <div class="sp-card-main">
      <div class="sp-info">
        <div class="sp-name-row">
          <span class="sp-name" id="sp-name"></span>
          <span class="sp-tag" id="sp-tag"></span>
        </div>
        <div class="sp-bio" id="sp-bio"></div>
      </div>
      <button type="button" class="sp-confirm-btn" id="sp-confirm">就决定是你了，出发！</button>
    </div>
  `;
  card.addEventListener('pointerdown', (e) => e.stopPropagation());
  card.addEventListener('wheel', (e) => e.stopPropagation());
  document.body.appendChild(card);

  const nameEl = card.querySelector('#sp-name');
  const tagEl = card.querySelector('#sp-tag');
  const bioEl = card.querySelector('#sp-bio');
  const confirmBtn = card.querySelector('#sp-confirm');

  function syncCardUI() {
    const cur = slotEntries.find((e) => e.charId === selectedId) || slotEntries[0];
    if (!cur) return;
    nameEl.textContent = cur.profile.name;
    tagEl.textContent = cur.profile.tag;
    tagEl.style.background = cur.profile.color;
    bioEl.textContent = cur.profile.bio;
    card.querySelectorAll('.sp-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.charId === cur.charId);
    });
  }

  function selectStarter(charId, { silent = false } = {}) {
    const entry = slotEntries.find((e) => e.charId === charId);
    if (!entry) return;
    const changed = selectedId !== charId;
    selectedId = charId;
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
      entry.char.setMainProtagonist(entry.charId === selectedId);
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

  function open({ defaultCharId = null } = {}) {
    setTourLineup(false);
    if (defaultCharId && slotEntries.some((e) => e.charId === defaultCharId)) {
      selectedId = defaultCharId;
    }
    active = true;
    hoveredId = null;
    elapsed = 0;
    entranceScene.forceBuilt?.();
    positionLineup();
    padsGroup.visible = true;
    topBanner.classList.add('visible');
    card.classList.add('visible');
    expeditionRailway?.setYieldForPicker?.(true, { clearImmediate: true });
    syncCardUI();
  }

  function close() {
    active = false;
    hoveredId = null;
    padsGroup.visible = false;
    topBanner.classList.remove('visible');
    card.classList.remove('visible');
    expeditionRailway?.setYieldForPicker?.(false);
    // 复原跳跃偏移
    slotEntries.forEach((e) => { e.char.body.position.y = 0; });
  }

  function confirmSelection() {
    if (!active) return;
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
    const target = entranceScene.localToWorld(0, 0.36, 3.05);
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const baseViewH = aspect < 1 ? Math.max(9.6, 7.6 / aspect) : 9.0;
    const desiredViewW = 8.45;
    const zoom = aspect < 0.85
      ? THREE.MathUtils.clamp((baseViewH * aspect) / desiredViewW, 0.78, 0.96)
      : THREE.MathUtils.clamp((baseViewH * aspect) / desiredViewW, 1.05, 1.85);
    return {
      target,
      pitchDeg: 15,
      yawDeg: 0,
      zoom,
      damp: 5.2,
    };
  }

  function update(dt) {
    if (!active) return null;
    elapsed += dt;
    slotEntries.forEach((entry) => {
      const isSel = entry.charId === selectedId;
      const isHov = entry.charId === hoveredId;
      entry.char.setMainProtagonist(isSel);
      if (entry.hopTimer > 0) {
        entry.hopTimer = Math.max(0, entry.hopTimer - dt);
        const hopP = 1 - entry.hopTimer / 0.65;
        entry.char.body.position.y = Math.sin(hopP * Math.PI) * 0.36;
      } else if (isSel) {
        entry.char.body.position.y = Math.abs(Math.sin(elapsed * 4.0)) * 0.08;
      } else {
        entry.char.body.position.y = THREE.MathUtils.lerp(entry.char.body.position.y, 0, Math.min(1, dt * 10));
      }

      const targetOp = isSel ? 0.96 : (isHov ? 0.78 : 0.38);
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
