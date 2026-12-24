// ============================================================================
// 中国足球小将十周年探索乐园 · Gemini 预览层主程序
// 职责：只读复用 Codex 的 ../park/world.js，补齐暖阳灯光、双端镜头、
//       中文区名牌、点击进入/返回、2034 杯 2023 逆转逐球演绎与真实素材展板。
// ============================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildWorld, sites } from '../park/world.js';
import {
  COMEBACK_2023_STEPS,
  CUP_TIMELINE,
  STORY_ITEMS,
  HONOR_ITEMS,
  CAMP_ITEMS,
  VENUE_META,
  CARD_PACKS,
} from './data.js';

const canvasWrap = document.getElementById('park-canvas-wrap');
const labelsRoot = document.getElementById('zone-labels');
const btnBack = document.getElementById('btn-back-overview');
const btnReset = document.getElementById('btn-reset-view');
const overviewHint = document.getElementById('overview-hint');
const venuePanel = document.getElementById('venue-panel');
const panelKicker = document.getElementById('panel-kicker');
const panelTitle = document.getElementById('panel-title');
const panelBody = document.getElementById('panel-body');
const btnPanelClose = document.getElementById('btn-panel-close');

// ── 渲染器与场景 ────────────────────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
canvasWrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#d7ebf4');
scene.fog = new THREE.Fog('#e6f1e6', 78, 155);

// 暖阳渐变天空球（低饱和明朗晴天，不做夜景或强反光）
function addWarmSky() {
  const skyGeo = new THREE.SphereGeometry(130, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#97cbe6') },
      midColor: { value: new THREE.Color('#d9eef4') },
      horizonColor: { value: new THREE.Color('#fff2d4') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.04, 0.24, h));
        col = mix(col, topColor, smoothstep(0.24, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
}
addWarmSky();

// 暖阳自然光 + 柔和阴影
const hemiLight = new THREE.HemisphereLight('#fff8e6', '#89a868', 1.12);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff2d2', 1.85);
sunLight.position.set(24, 38, 22);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 6;
sunLight.shadow.camera.far = 115;
const sc = 34;
sunLight.shadow.camera.left = -sc;
sunLight.shadow.camera.right = sc;
sunLight.shadow.camera.top = sc;
sunLight.shadow.camera.bottom = -sc;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.03;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight('#cfe6f5', 0.48);
fillLight.position.set(-22, 16, -18);
scene.add(fillLight);

// ── 相机与控制器 ────────────────────────────────────────────────────────────
const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.5, 260);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.44;
controls.minPolarAngle = Math.PI * 0.14;
controls.minDistance = 8;
controls.maxDistance = 88;
controls.enablePan = true;

// ── 状态管理 ────────────────────────────────────────────────────────────────
let isPortrait = window.innerHeight > window.innerWidth * 1.08;
let world = null;
let activeVenueId = null;
const visitedVenues = new Set();
const labelButtons = new Map();

// 相机平滑补间状态
const camAnim = {
  active: false,
  fromPos: new THREE.Vector3(),
  toPos: new THREE.Vector3(),
  fromTarget: new THREE.Vector3(),
  toTarget: new THREE.Vector3(),
  t: 1,
  duration: 0.72,
};

// 2034 杯 2023 逆转逐球演出状态
const cupAnim = {
  stepIndex: 0,
  shooting: false,
  shotT: 0,
  ballStart: new THREE.Vector3(),
  ballEnd: new THREE.Vector3(),
  cupVisible: false,
  cupRiseT: 0,
};

// 抽卡台状态
const gachaState = {
  packId: CARD_PACKS[0].id,
  drawnCard: CARD_PACKS[0].cards[1] || CARD_PACKS[0].cards[0],
  flipped: false,
};

// ── 计算双端总览与特写镜头 ──────────────────────────────────────────────────
function getOverviewPose() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  if (isPortrait) {
    // 竖屏：根据宽高比自适应拉远，保证左右 24u 宽度与上下 44u 纵深完整入画不裁边
    const target = new THREE.Vector3(0, 0.5, 1.8);
    const baseDist = Math.max(66, Math.min(84, 34 / Math.max(0.38, aspect)));
    const pos = new THREE.Vector3(0, baseDist * 0.78, target.z + baseDist * 0.66);
    return { pos, target };
  }
  // 桌面横屏：经典暖阳斜俯视，一眼看清入口→星形广场→两侧四馆→北侧 2034 杯大球场
  const target = new THREE.Vector3(0, 0.6, 1.4);
  const scale = aspect < 1.35 ? 1.15 : 1.0;
  const pos = new THREE.Vector3(0, 26.5 * scale, 31.5 * scale);
  return { pos, target };
}

function getVenuePose(id) {
  const p = world.points[id];
  const center = new THREE.Vector3(p.x, 1.4, p.z);
  const fwd = new THREE.Vector3(Math.sin(p.angle), 0, Math.cos(p.angle)).normalize();
  const right = new THREE.Vector3(fwd.z, 0, -fwd.x).normalize();

  const distMap = { cup: 19.5, album: 13.5, honor: 14.0, cards: 12.8, camp: 13.5, gate: 13.2 };
  const heightMap = { cup: 10.8, album: 6.4, honor: 6.4, cards: 6.0, camp: 6.2, gate: 5.2 };
  const dist = (distMap[id] || 14) * (isPortrait ? 1.55 : 1.0);
  const elev = (heightMap[id] || 6.4) * (isPortrait ? 1.32 : 1.0);

  // 桌面端把建筑微微偏左，避让右侧详情抽屉；手机端微微偏上，避让底部卡片
  const target = center.clone();
  if (isPortrait) {
    target.addScaledVector(fwd, 1.6);
    target.y -= 1.1;
  } else {
    target.addScaledVector(right, id === 'cup' ? 3.2 : 2.1);
  }

  const pos = center
    .clone()
    .addScaledVector(fwd, dist)
    .addScaledVector(right, isPortrait ? 1.4 : 2.6);
  pos.y = elev;

  return { pos, target };
}

function flyTo(pos, target, immediate = false) {
  if (immediate) {
    camera.position.copy(pos);
    controls.target.copy(target);
    controls.update();
    camAnim.active = false;
    return;
  }
  camAnim.fromPos.copy(camera.position);
  camAnim.toPos.copy(pos);
  camAnim.fromTarget.copy(controls.target);
  camAnim.toTarget.copy(target);
  camAnim.t = 0;
  camAnim.active = true;
}

// ── 构建/重建 Codex 的 3D 世界与中文区名牌 ───────────────────────────────────
function mountWorld(immediateCamera = false) {
  if (world) {
    world.dispose();
  }
  world = buildWorld(scene, isPortrait);
  // 默认先展示 2034 记分牌
  world.setScore('2034');

  // 重建 6 枚中文区名牌
  labelsRoot.innerHTML = '';
  labelButtons.clear();
  for (const [id, name] of sites) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'zone-pill';
    btn.dataset.id = id;
    if (visitedVenues.has(id)) btn.classList.add('visited');
    btn.innerHTML = `<span class="dot"></span><span>${name}</span>`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      enterVenue(id);
    });
    labelsRoot.appendChild(btn);
    labelButtons.set(id, btn);
  }

  if (activeVenueId) {
    const pose = getVenuePose(activeVenueId);
    flyTo(pose.pos, pose.target, immediateCamera);
    applyCupStep(cupAnim.stepIndex, false);
  } else {
    const pose = getOverviewPose();
    flyTo(pose.pos, pose.target, immediateCamera);
  }
}

// ── 2034 杯 2023 逆转逐球演出联动 ────────────────────────────────────────────
function applyCupStep(index, animateShot = true) {
  if (!world) return;
  const step = COMEBACK_2023_STEPS[index] || COMEBACK_2023_STEPS[0];
  cupAnim.stepIndex = index;
  world.setScore(step.score);

  if (world.scorer && step.scorerPos) {
    world.scorer.position.set(...step.scorerPos);
    world.scorer.rotation.y = step.shoot ? 1.45 : 0.85;
  }

  if (step.shoot && animateShot && world.football) {
    cupAnim.shooting = true;
    cupAnim.shotT = 0;
    cupAnim.ballStart.set(...step.ballStart);
    cupAnim.ballEnd.set(...step.ballEnd);
    world.football.position.copy(cupAnim.ballStart);
  } else if (world.football) {
    cupAnim.shooting = false;
    const pos = step.ballPos || step.ballEnd || [-1.31, 0.57, 0.71];
    world.football.position.set(...pos);
  }

  if (world.cup) {
    cupAnim.cupVisible = Boolean(step.showCup);
    world.cup.visible = cupAnim.cupVisible;
    if (cupAnim.cupVisible) {
      cupAnim.cupRiseT = 0;
      world.cup.position.set(0, 0.35, 0);
      world.cup.scale.setScalar(0.01);
    }
  }
}

// ── 展区详情面板渲染 ────────────────────────────────────────────────────────
function renderVenuePanel(id) {
  const meta = VENUE_META[id];
  if (!meta) return;

  panelKicker.textContent = meta.kicker;
  panelTitle.textContent = meta.title;
  panelBody.innerHTML = '';

  const lead = document.createElement('p');
  lead.className = 'lead-text';
  lead.textContent = meta.lead;
  panelBody.appendChild(lead);

  if (id === 'cup') {
    renderCupPanel();
  } else if (id === 'album') {
    renderPhotoListPanel(STORY_ITEMS, '十年足迹与赛场实拍');
  } else if (id === 'cards') {
    renderGachaPanel();
  } else if (id === 'honor') {
    renderPhotoListPanel(HONOR_ITEMS, '荣耀与同行记录');
  } else if (id === 'camp') {
    renderPhotoListPanel(CAMP_ITEMS, '营地陈列与纪念物');
  } else if (id === 'gate') {
    renderGatePanel();
  }
}

function renderCupPanel() {
  const step = COMEBACK_2023_STEPS[cupAnim.stepIndex];
  const box = document.createElement('div');
  box.className = 'match-box';
  box.innerHTML = `
    <div class="score-banner">
      <div>
        <div class="match-meta" id="cup-step-meta">${step.meta}</div>
        <div style="font-size:15px;font-weight:800;">中国足球小将 vs 对手</div>
      </div>
      <div class="score-num" id="cup-step-score">${step.score}</div>
    </div>
    <div class="step-buttons" id="cup-step-buttons"></div>
    <div class="step-detail" id="cup-step-detail">
      <strong>${step.heading}</strong>
      <span>${step.text}</span>
    </div>
  `;
  panelBody.appendChild(box);

  const btnWrap = box.querySelector('#cup-step-buttons');
  const metaEl = box.querySelector('#cup-step-meta');
  const scoreEl = box.querySelector('#cup-step-score');
  const detailEl = box.querySelector('#cup-step-detail');

  const refreshButtons = () => {
    btnWrap.innerHTML = '';
    COMEBACK_2023_STEPS.forEach((s, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'step-btn' + (idx === cupAnim.stepIndex ? ' active' : '');
      b.textContent = s.label;
      b.addEventListener('click', () => {
        applyCupStep(idx, true);
        metaEl.textContent = s.meta;
        scoreEl.textContent = s.score;
        detailEl.innerHTML = `<strong>${s.heading}</strong><span>${s.text}</span>`;
        refreshButtons();
      });
      btnWrap.appendChild(b);
    });
  };
  refreshButtons();

  // 2021-2026 历届简表
  const sec = document.createElement('div');
  sec.className = 'section-label';
  sec.textContent = '2021 — 2026 历届 2034 杯简记';
  panelBody.appendChild(sec);

  const list = document.createElement('div');
  list.className = 'card-list';
  for (const item of CUP_TIMELINE) {
    const el = document.createElement('div');
    el.className = 'info-item';
    el.innerHTML = `
      <div class="info-item-head">
        <span class="info-item-title">${item.title}</span>
        <span class="info-item-badge">${item.year}</span>
      </div>
      <p>${item.desc}</p>
    `;
    list.appendChild(el);
  }
  panelBody.appendChild(list);
}

function renderPhotoListPanel(items, sectionHeading) {
  const sec = document.createElement('div');
  sec.className = 'section-label';
  sec.textContent = sectionHeading;
  panelBody.appendChild(sec);

  const list = document.createElement('div');
  list.className = 'card-list';
  for (const item of items) {
    if (item.img) {
      const card = document.createElement('div');
      card.className = 'photo-card';
      card.innerHTML = `
        <img src="${item.img}" alt="${item.title}" loading="lazy" />
        <div class="photo-caption">
          <div class="info-item-head">
            <strong>${item.title}</strong>
            <span class="info-item-badge">${item.year || item.badge || ''}</span>
          </div>
          <span>${item.desc}</span>
        </div>
      `;
      list.appendChild(card);
    } else {
      const el = document.createElement('div');
      el.className = 'info-item';
      el.innerHTML = `
        <div class="info-item-head">
          <span class="info-item-title">${item.title}</span>
          <span class="info-item-badge">${item.year || item.badge || ''}</span>
        </div>
        <p>${item.desc}</p>
      `;
      list.appendChild(el);
    }
  }
  panelBody.appendChild(list);
}

function renderGachaPanel() {
  const tabs = document.createElement('div');
  tabs.className = 'pack-tabs';

  const stage = document.createElement('div');
  stage.className = 'draw-stage';

  const updateStage = () => {
    const pack = CARD_PACKS.find((p) => p.id === gachaState.packId) || CARD_PACKS[0];
    const card = gachaState.drawnCard || pack.cards[0];
    const imgSrc = (gachaState.flipped ? card.backImg : card.cardImg).replace(/^\.\//, '/');

    tabs.innerHTML = '';
    for (const p of CARD_PACKS) {
      const t = document.createElement('button');
      t.type = 'button';
      t.className = 'pack-tab' + (p.id === pack.id ? ' active' : '');
      t.textContent = `${p.name}（${p.cards.length}张）`;
      t.addEventListener('click', () => {
        gachaState.packId = p.id;
        gachaState.drawnCard = p.cards[Math.floor(Math.random() * p.cards.length)];
        gachaState.flipped = false;
        updateStage();
      });
      tabs.appendChild(t);
    }

    stage.innerHTML = `
      <div class="drawn-card-wrap" id="drawn-card-flip" title="点击翻转查看卡背">
        <img src="${imgSrc}" alt="${card.baseName}" />
      </div>
      <div>
        <div style="font-size:18px;font-weight:800;color:var(--ink);">
          ${card.baseName} · #${card.num}
        </div>
        <div style="font-size:14px;color:var(--ink-muted);margin-top:2px;">
          ${pack.name} · ${card.grade}（点击卡面可翻面）
        </div>
      </div>
      <button type="button" class="btn-primary" id="btn-draw-card">
        从「${pack.name}」随机抽一张
      </button>
    `;

    stage.querySelector('#drawn-card-flip').addEventListener('click', () => {
      gachaState.flipped = !gachaState.flipped;
      updateStage();
    });
    stage.querySelector('#btn-draw-card').addEventListener('click', () => {
      const pool = pack.cards;
      let next = pool[Math.floor(Math.random() * pool.length)];
      if (pool.length > 1 && next.id === card.id) {
        next = pool[(pool.indexOf(card) + 1) % pool.length];
      }
      gachaState.drawnCard = next;
      gachaState.flipped = false;
      updateStage();
    });
  };

  panelBody.appendChild(tabs);
  panelBody.appendChild(stage);
  updateStage();
}

function renderGatePanel() {
  const sec = document.createElement('div');
  sec.className = 'section-label';
  sec.textContent = '直达五个展区';
  panelBody.appendChild(sec);

  const grid = document.createElement('div');
  grid.className = 'quick-nav-grid';
  const items = [
    ['cup', '2034 杯赛场', '2023 逆转逐球点看'],
    ['album', '十年故事馆', '2017-2026 真实影像'],
    ['cards', '球星抽卡台', '37 张实体球星卡'],
    ['honor', '品牌奖杯馆', '冠军奖杯与留洋足迹'],
    ['camp', '军工文创营', '经典球衣与助威围巾'],
  ];
  for (const [vid, title, sub] of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'quick-nav-btn';
    b.innerHTML = `${title}<small>${sub}</small>`;
    b.addEventListener('click', () => enterVenue(vid));
    grid.appendChild(b);
  }
  panelBody.appendChild(grid);
}

// ── 进入展区 & 返回全园 ─────────────────────────────────────────────────────
function enterVenue(id) {
  if (!world || !world.points[id]) return;
  activeVenueId = id;
  visitedVenues.add(id);

  // 进入展区时隐藏全部浮标，避免与顶部栏或特写建筑重叠（详情面板已有大标题）
  labelButtons.forEach((btn, key) => {
    if (visitedVenues.has(key)) btn.classList.add('visited');
    btn.classList.add('dimmed');
  });
  document.body.classList.add('in-venue');

  if (id === 'cup') {
    applyCupStep(cupAnim.stepIndex, false);
  }

  const pose = getVenuePose(id);
  flyTo(pose.pos, pose.target, false);

  renderVenuePanel(id);
  venuePanel.classList.remove('hidden');
  btnBack.classList.remove('hidden');
  overviewHint.classList.add('hidden');
}

function returnToOverview() {
  activeVenueId = null;
  venuePanel.classList.add('hidden');
  btnBack.classList.add('hidden');
  overviewHint.classList.remove('hidden');

  labelButtons.forEach((btn) => btn.classList.remove('dimmed'));
  document.body.classList.remove('in-venue');

  const pose = getOverviewPose();
  flyTo(pose.pos, pose.target, false);
}

btnBack.addEventListener('click', returnToOverview);
btnPanelClose.addEventListener('click', returnToOverview);
btnReset.addEventListener('click', () => {
  if (activeVenueId) {
    const pose = getVenuePose(activeVenueId);
    flyTo(pose.pos, pose.target, false);
  } else {
    const pose = getOverviewPose();
    flyTo(pose.pos, pose.target, false);
  }
});

// ── 3D 点击拾取（区分拖拽与点击） ──────────────────────────────────────────
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downX = 0;
let downY = 0;

function pickVenue(clientX, clientY) {
  if (!world) return null;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(world.objects, true);
  if (!hits.length) return null;
  let obj = hits[0].object;
  while (obj && !obj.userData?.id) {
    obj = obj.parent;
  }
  return obj?.userData?.id || null;
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  downX = e.clientX;
  downY = e.clientY;
  // 用户手动拖拽时释放自动飞行补间
  camAnim.active = false;
});

renderer.domElement.addEventListener('pointerup', (e) => {
  const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
  if (moved > 8) return;
  const hitId = pickVenue(e.clientX, e.clientY);
  if (hitId) {
    enterVenue(hitId);
  }
});

renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.buttons) return;
  const hitId = pickVenue(e.clientX, e.clientY);
  canvasWrap.classList.toggle('pointer-hover', Boolean(hitId));
});

// ── 3D 中文区名牌投影更新 ────────────────────────────────────────────────────
const projVec = new THREE.Vector3();
function updateLabels() {
  if (!world) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  for (const [id, btn] of labelButtons) {
    const p = world.points[id];
    if (!p) continue;
    projVec.set(p.x, p.offset + (isPortrait ? 0.65 : 0.45), p.z);
    projVec.project(camera);
    if (projVec.z > 1) {
      btn.style.visibility = 'hidden';
      continue;
    }
    const sx = (projVec.x * 0.5 + 0.5) * w;
    const sy = (-projVec.y * 0.5 + 0.5) * h;
    btn.style.visibility = 'visible';
    btn.style.left = `${Math.round(sx)}px`;
    btn.style.top = `${Math.round(sy)}px`;
  }
}

// ── 窗口尺寸与横竖屏自适应 ──────────────────────────────────────────────────
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);

  const nextPortrait = h > w * 1.08;
  if (nextPortrait !== isPortrait) {
    isPortrait = nextPortrait;
    mountWorld(true);
  } else if (!activeVenueId) {
    const pose = getOverviewPose();
    flyTo(pose.pos, pose.target, true);
  }
});

// ── 主渲染循环 ──────────────────────────────────────────────────────────────
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (camAnim.active) {
    camAnim.t = Math.min(1, camAnim.t + dt / camAnim.duration);
    const ease = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, ease);
    controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, ease);
    if (camAnim.t >= 1) camAnim.active = false;
  }

  // 2034 杯射门弧线动画
  if (cupAnim.shooting && world?.football) {
    cupAnim.shotT = Math.min(1, cupAnim.shotT + dt * 1.55);
    const t = cupAnim.shotT;
    world.football.position.lerpVectors(cupAnim.ballStart, cupAnim.ballEnd, t);
    world.football.position.y += Math.sin(t * Math.PI) * 1.45;
    world.football.rotation.z -= dt * 10;
    if (t >= 1) cupAnim.shooting = false;
  }

  // 2034 杯冠军奖杯升起与缓缓旋转
  if (cupAnim.cupVisible && world?.cup) {
    cupAnim.cupRiseT = Math.min(1, cupAnim.cupRiseT + dt * 1.8);
    const e = 1 - Math.pow(1 - cupAnim.cupRiseT, 3);
    world.cup.scale.setScalar(0.95 * e);
    world.cup.position.y = 0.4 + 0.35 * e;
    world.cup.rotation.y += dt * 0.85;
  }

  controls.update();
  renderer.render(scene, camera);
  updateLabels();
}

// 启动
mountWorld(true);
animate();
