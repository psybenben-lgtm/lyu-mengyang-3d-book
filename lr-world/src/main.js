import './style.css';
import * as THREE from 'three';
import { createPaperGround, setGroundTurfBlend } from './paper.js';
import { Lyu, SkinnedMascotCharacter } from './character.js';
import { World } from './world.js';
import { Cover } from './cover.js';
import { ITALY_REWARDS } from './scenes/italyFlipScene.js';
import { createStageSuite } from './scenes/stageRegistry.js';
import { mountScaleDebugOverlay } from './scenes/clayHelpers.js';
import { buildDistrictGrounds } from './scenes/districtGrounds.js';
import { buildParkScenery } from './scenes/parkScenery.js';
import { createPortalBootIntro } from './ui/portalBootIntro.js';
import { DribbleSystem } from './dribbleSystem.js';
import { createGroundPressInput } from './groundPressInput.js';
import { buildSpecialTextureMap } from './doodleArt.js';
import { crayonGrain, roughLine, subdivide, canvasTexture } from './textures.js';
import { initAudio, setSound, soundOn, sfx } from './audio.js';
import { loadManifest } from './config/bookManifest.js';
import { playerStore } from './services/playerStore.js';
import { presenceService } from './services/presenceService.js';
import { mountStudioInspector } from './studio/studioInspector.js';
import { createBagAndShowcaseUI } from './ui/bagAndShowcase.js';
import { createGachaSystemUI } from './ui/gachaOverlay.js';
import { createMiniMapUI } from './ui/miniMap.js';
import { createWorldLabelsUI } from './ui/worldLabels.js';
import { getStoryDialogueUI } from './ui/dialogueBox.js';
import { createTopToolsAndLightingUI } from './ui/lightingControl.js';
import { createStarterPicker } from './ui/starterPicker.js';

// 绘制首次引导蒙层的蜡笔小雪豹 + 点触小手（饱满柔和，边缘带 SVG 蜡笔毛边滤镜，无脏麻点）
function paintTutorialIllo() {
  const c = document.getElementById('tutorial-illo');
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  const blob = (x, y, rx, ry, col, rot = 0) => {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const cx = 122, cy = 92;
  blob(cx - 34, cy - 40, 17, 19, '#EBEEF2', -0.35);
  blob(cx + 34, cy - 40, 17, 19, '#EBEEF2', 0.35);
  blob(cx - 33, cy - 38, 8.5, 9.5, '#F6D8D3', -0.35);
  blob(cx + 33, cy - 38, 8.5, 9.5, '#F6D8D3', 0.35);
  blob(cx - 16, cy + 68, 13.5, 18, '#E4E8ED');
  blob(cx + 16, cy + 68, 13.5, 18, '#E4E8ED');
  blob(cx, cy + 44, 35, 29, '#88B6E6');
  ctx.fillStyle = '#FCFDFE';
  ctx.fillRect(cx - 18, cy + 20, 10, 32);
  ctx.fillRect(cx + 8, cy + 20, 10, 32);
  blob(cx - 38, cy + 38, 15, 9.5, '#EBEEF2', -0.58);
  blob(cx + 38, cy + 38, 15, 9.5, '#EBEEF2', 0.58);
  blob(cx, cy - 5, 53, 45, '#EFF2F6');
  blob(cx - 34, cy - 12, 8.5, 6, '#CFD6DE');
  blob(cx + 35, cy - 10, 8.5, 6, '#CFD6DE');
  blob(cx - 8, cy - 37, 7.5, 16, '#F7E7AF', 0.32);
  blob(cx + 5, cy - 38, 7.5, 16, '#F7E7AF', 0.32);
  blob(cx + 18, cy - 36, 6.5, 13.5, '#F7E7AF', 0.32);
  blob(cx, cy + 7, 18, 13.5, '#FFFFFF');
  ctx.fillStyle = '#2B2825';
  ctx.beginPath(); ctx.arc(cx - 18, cy - 3, 5.0, 0, Math.PI * 2); ctx.arc(cx + 18, cy - 3, 5.0, 0, Math.PI * 2); ctx.fill();
  roughLine(ctx, [[cx - 5, cy + 7], [cx, cy + 3], [cx + 5, cy + 7]], { color: '#DF8E79', width: 4.5, passes: 2, seed: 8 });

  const hx = 178, hy = 178;
  ctx.strokeStyle = 'rgba(196, 152, 88, 0.45)';
  ctx.lineWidth = 3;
  blob(hx - 14, hy - 34, 11.5, 29, '#FDE3AB', -0.08);
  blob(hx + 4, hy - 14, 10.5, 18, '#FDE3AB', 0.05);
  blob(hx + 20, hy - 10, 10.5, 17, '#FDE3AB', 0.12);
  blob(hx + 34, hy - 4, 9.5, 15, '#FDE3AB', 0.2);
  blob(hx - 28, hy + 3, 15, 10.5, '#FDE3AB', -0.52);
  blob(hx + 6, hy + 15, 35, 28, '#FDE3AB', 0.08);
}

// 绘制地面随手画的蜡笔战术涂鸦
function makeCrayonTacticsDecal() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 380;
  const ctx = c.getContext('2d');
  ctx.strokeStyle = 'rgba(154, 206, 158, 0.42)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 68; i++) {
    ctx.lineWidth = 10 + (i % 4) * 3;
    const y = 46 + i * 4.2;
    if (y > 334) break;
    ctx.beginPath();
    ctx.moveTo(56 + Math.sin(i * 1.7) * 14, y);
    ctx.lineTo(456 + Math.cos(i * 1.3) * 14, y + (i % 2 ? 3 : -3));
    ctx.stroke();
  }
  roughLine(ctx, subdivide([[68, 56], [444, 58], [440, 324], [66, 320], [68, 56]], 14), { color: '#FFFFFF', width: 6, passes: 3, jitter: 1.8, seed: 61, alpha: 0.92 });
  roughLine(ctx, subdivide([[166, 58], [168, 152], [344, 150], [342, 58]], 12), { color: '#FFFFFF', width: 5, passes: 3, jitter: 1.5, seed: 62, alpha: 0.9 });
  const drawO = (x, y) => {
    const ring = Array.from({ length: 17 }, (_, i) => [x + Math.cos(i / 16 * 6.283) * 16, y + Math.sin(i / 16 * 6.283) * 16]);
    roughLine(ctx, ring, { color: '#5A89C9', width: 5.5, passes: 3, jitter: 1.2, seed: x });
  };
  const drawX = (x, y) => {
    roughLine(ctx, [[x - 14, y - 14], [x + 14, y + 14]], { color: '#E26252', width: 5.5, passes: 3, seed: x + 1 });
    roughLine(ctx, [[x + 14, y - 14], [x - 14, y + 14]], { color: '#E26252', width: 5.5, passes: 3, seed: x + 2 });
  };
  drawO(150, 256); drawO(262, 272); drawO(366, 236);
  drawX(215, 178); drawX(305, 168);
  roughLine(ctx, subdivide([[165, 240], [210, 210], [252, 122]], 10), { color: '#F09A48', width: 5.5, passes: 3, jitter: 1.4, seed: 71 });
  roughLine(ctx, [[236, 138], [254, 118], [268, 142]], { color: '#F09A48', width: 5.5, passes: 3, seed: 72 });
  crayonGrain(ctx, c.width, c.height, 0.28, 73);
  return canvasTexture(c);
}

async function boot() {
  paintTutorialIllo();

  const container = document.getElementById('app');
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#FBFBF9');

  // 正交相机（OrthographicCamera）：无奇点欧拉控制，支持 90° 正俯视 → 52°/-32° 2.5D 丝滑切镜
  const camera = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.5, 180);
  const camRig = {
    curPitch: 90,
    curYaw: 0,
    curZoom: 1.0,
    curTarget: new THREE.Vector3(0, 0, -0.35),
    goalPitch: 90,
    goalYaw: 0,
    goalZoom: 1.0,
    goalTarget: new THREE.Vector3(0, 0, -0.35),
    dist: 52,
  };

  function getBaseViewH(mode) {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    if (mode === 'cover') {
      return aspect < 1 ? Math.max(9.6, 6.5 / aspect) : 9.2;
    }
    return aspect < 1 ? Math.max(9.6, 7.6 / aspect) : 9.0;
  }

  function fitItalyCamera(zoom) {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    return aspect < 0.75 ? zoom * 0.84 : zoom;
  }

  const perspCam = new THREE.PerspectiveCamera(56, window.innerWidth / Math.max(1, window.innerHeight), 0.12, 240);
  let cameraMode = 'roam'; // 'roam' | 'first_person' | 'free_explore' | 'train_ride'
  let trainRidingNow = false;
  let fpYaw = THREE.MathUtils.degToRad(-32);
  let fpPitch = -0.06;
  let fpDragging = false;
  let fpLastX = 0;
  let fpLastY = 0;
  let freeYaw = -32;
  let freePitch = 68;
  let freeOrbiting = false;
  let activeSceneDrag = null; // 'recruit' | 'cup2034' | null
  let cupDragKey = null;
  let cupDragX = 0;
  let cupDragMoved = 0;
  let rideYawOffset = 0;
  let ridePitchOffset = -0.08;
  let rideDragging = false;
  let rideLastX = 0;
  let rideLastY = 0;
  let alightFocusTimer = 0;
  const alightFocusTarget = new THREE.Vector3();
  const getActiveCamera = () => ((cameraMode === 'first_person' || cameraMode === 'train_ride' || trainRidingNow) && appState === 'roam' && !overviewMode && !inspectingGacha ? perspCam : camera);

  function syncCameraProjection(mode) {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    perspCam.aspect = aspect;
    perspCam.updateProjectionMatrix();
    const viewH = getBaseViewH(mode) / Math.max(0.10, camRig.curZoom);
    const viewW = viewH * aspect;
    camera.left = -viewW / 2;
    camera.right = viewW / 2;
    camera.top = viewH / 2;
    camera.bottom = -viewH / 2;
    camera.updateProjectionMatrix();
  }

  function applyCameraTransform() {
    const pitchRad = THREE.MathUtils.degToRad(camRig.curPitch);
    const yawRad = THREE.MathUtils.degToRad(camRig.curYaw);
    const euler = new THREE.Euler(-pitchRad, yawRad, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);
    const offset = new THREE.Vector3(0, 0, camRig.dist).applyQuaternion(camera.quaternion);
    camera.position.copy(camRig.curTarget).add(offset);
  }

  // 明朗通透且阴影层次分明的四光源手账照明系统（加深真实软影立体感）
  const hemi = new THREE.HemisphereLight(0xFFFDF9, 0xE6D7BE, 1.24);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight(0xFFF6E5, 1.66);
  keyLight.position.set(-16, 32, 22);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -54;
  keyLight.shadow.camera.right = 54;
  keyLight.shadow.camera.top = 54;
  keyLight.shadow.camera.bottom = -54;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 120;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.03;
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xEEF5FF, 0.42);
  fillLight.position.set(16, 16, -12);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0xFFEAD0, 0.34);
  rimLight.position.set(8, 14, -22);
  scene.add(rimLight);

  // 1. 首帧绘制封面方格纸，进入漫游时切换为同一平面上的草地。
  const manifest = loadManifest();
  const { paperSize, gridCell, discRadius = 48.0, walkRadius = 44.2 } = manifest.worldBounds;
  const { turfColor, turfStripeColor, turfStripeWidth } = manifest.groundArt;
  const paper = createPaperGround(paperSize, gridCell, turfColor, {
    stripeColor: turfStripeColor,
    stripeWidth: turfStripeWidth,
    discRadius,
  });
  paper.receiveShadow = true;
  scene.add(paper);
  syncCameraProjection('cover');
  applyCameraTransform();
  renderer.render(scene, camera);

  // 2. 世界管理器（贴纸、立牌、渐隐猫爪印/球鞋脚印、碰撞）与带球跑物理系统
  const world = new World(scene);
  const dribbleSystem = new DribbleSystem(scene);

  // 并行加载手写字库与 5 位可操控足球小将 3D 角色模型
  const lyu = new Lyu(scene);
  const lionChar = new SkinnedMascotCharacter(scene, { id: 'lion', name: '狮子小将', height: 1.22, footprintKind: 'paw' });
  const rabbitChar = new SkinnedMascotCharacter(scene, { id: 'rabbit', name: '兔子小将', height: 1.25, footprintKind: 'paw' });
  const mouseChar = new SkinnedMascotCharacter(scene, { id: 'mouse', name: '苗苗鼠', height: 1.22, footprintKind: 'paw' });
  const redPlayer = new SkinnedMascotCharacter(scene, { id: 'player_v2', name: '红衣小将', height: 1.24, footprintKind: 'shoe' });
  const playableRoster = [lyu, lionChar, rabbitChar, mouseChar, redPlayer];

  const glyphSample = '中国足球小将十周年线上展馆大事记游园绿茵启航初露锋芒远征巴士星夜坚守首夺金杯留洋远航主场山呼荣耀战旗球星抽卡孵化台叫醒足球小将出发搭档选择就决定是你了20172026Click?？·！，';
  const fontTask = Promise.race([
    Promise.all([
      document.fonts.load('400 94px "ZCOOL KuaiLe"', glyphSample),
      document.fonts.load('400 36px "ZCOOL KuaiLe"', glyphSample),
    ]).then(() => document.fonts.ready),
    new Promise(r => setTimeout(r, 1500)),
  ]).catch(() => {});

  const lyuTask = lyu.load('./models/lyu.glb');
  const lionTask = lionChar.load('./models/brava-lion.glb');
  const rabbitTask = rabbitChar.load('./models/brava-rabbit.glb');
  const mouseTask = mouseChar.load('./models/miaomiao-mouse.glb');
  const redTask = redPlayer.load('./models/player-v2.glb');

  await fontTask;
  const qaModeParam = new URLSearchParams(window.location.search).get('qa');
  // 3. 封面层就绪后立刻同步当前视口尺寸并渲染首帧完整封面（非 QA 模式先隐藏等待切换，避免闪现）
  const cover = new Cover(scene);
  await cover.init();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (!qaModeParam || qaModeParam === 'cover') {
    syncCameraProjection('cover');
    applyCameraTransform();
    renderer.render(scene, camera);
  } else {
    cover.setFade(0);
  }

  // 4. 等待全部可操控 3D 角色与玩家本地档案就绪
  await Promise.all([
    lyuTask,
    lionTask,
    rabbitTask,
    mouseTask,
    redTask,
    playerStore.init(),
  ]);

  const spawnPos = new THREE.Vector3(manifest.spawn.x, 0, manifest.spawn.z);
  const compSpawn = new THREE.Vector3(
    manifest.companionSpawn?.x ?? 2.35,
    0,
    manifest.companionSpawn?.z ?? 1.15
  );
  const initialSpawns = new Map([
    [lyu, spawnPos.clone()],
    [lionChar, new THREE.Vector3(spawnPos.x - 1.8, 0, spawnPos.z - 0.6)],
    [rabbitChar, new THREE.Vector3(spawnPos.x + 1.8, 0, spawnPos.z - 0.4)],
    [mouseChar, new THREE.Vector3(spawnPos.x - 0.8, 0, spawnPos.z + 1.6)],
    [redPlayer, new THREE.Vector3(spawnPos.x + 2.2, 0, spawnPos.z + 0.8)],
  ]);

  const companionStates = new Map();
  playableRoster.forEach((ch, idx) => {
    const sp = initialSpawns.get(ch);
    ch.setPosition(sp.x, sp.z);
    ch.visibleScale = 0;
    ch.root.visible = false;
    ch.setMainProtagonist(ch === lyu);
    companionStates.set(ch, {
      anchor: sp.clone(),
      wanderTimer: 1.6 + idx * 0.65,
      goal: null,
      greetCooldown: 0,
      moving: false,
      speedNorm: 0,
    });
  });

  const savedStarterId = playerStore.getStarterCharacter?.();
  const initialActive = playableRoster.find((c) => c.id === savedStarterId) || lyu;
  let activeChar = initialActive;
  let companionChar = playableRoster[(playableRoster.indexOf(activeChar) + 1) % playableRoster.length];
  playableRoster.forEach((ch) => ch.setMainProtagonist(ch === activeChar));

  // 注册表：供创作者控制台 (?studio=1 / F2) 实时检索和微调任意元素
  const registry = { stages: new Map(), standees: new Map(), decals: new Map() };
  const specialTextures = buildSpecialTextureMap(makeCrayonTacticsDecal, manifest.groundArt);
  const hubOnlyHolders = [];

  // 5. 按绘本清单 bookManifest 铺设全部手绘彩铅涂鸦与微立面倒影纸牌
  await Promise.all([
    ...manifest.decals.map(async (d) => {
      let inst;
      if (specialTextures[d.asset]) {
        const sp = specialTextures[d.asset]();
        inst = await world.addDecal(sp.tex, d.x, d.z, d.width, d.rotDeg, { aspect: sp.aspect, react: d.react });
      } else {
        inst = await world.addDecal(d.asset, d.x, d.z, d.width, d.rotDeg, { react: d.react });
      }
      if ((d.hubOnly || (Math.abs(d.x) < 8.8 && Math.abs(d.z) < 6.0)) && inst?.holder) {
        inst.holder.visible = false;
        hubOnlyHolders.push(inst.holder);
      }
      registry.decals.set(d.id, inst);
    }),
    ...manifest.standees.map(async (s) => {
      if (specialTextures[s.asset]) {
        const sp = specialTextures[s.asset]();
        const inst = await world.addStandee(sp.tex, s.x, s.z, s.height, { aspect: sp.aspect });
        registry.standees.set(s.id, inst);
      } else {
        const inst = await world.addStandee(s.asset, s.x, s.z, s.height);
        registry.standees.set(s.id, inst);
      }
    }),
  ]);
  world.setStandeesVisible(false);

  // 6. 通过 stageRegistry 统一装配并初始化全部模块化游乐园场景板块
  function projectWorldToScreen(worldPos) {
    if (!worldPos) {
      return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.44 };
    }
    const p = worldPos.clone().project(getActiveCamera());
    return {
      x: (p.x * 0.5 + 0.5) * window.innerWidth,
      y: (-p.y * 0.5 + 0.5) * window.innerHeight,
    };
  }

  let openStarterPickerRef = null;
  const stageSuite = await createStageSuite({
    scene,
    world,
    manifest,
    registry,
    playerStore,
    playableRoster,
    projectWorldToScreen,
    getBagUI: () => bagUI,
    getGachaUI: () => gachaUI,
    getActiveChar: () => activeChar,
    enterGachaCloseup: () => enterGachaCloseup(),
    openStarterPicker: (opts) => openStarterPickerRef?.(opts),
  });

  const { stages, cfgs, allStageEntries, modularInteractives, anniversaryBackdrops, outfitShow } = stageSuite;
  const {
    gacha: gachaCfg,
    expedition: expeditionCfg,
    recruit_origin: recruitCfg,
    star_movement: starMovementCfg,
    italy_flip: italyFlipCfg,
    hangzhou_tryout: hangzhouCfg,
    pitch: pitchCfg,
    porta_festa: portaFestaCfg,
    locker: lockerCfg,
    entrance: entranceCfg,
    stadium_2034: stadium2034Cfg,
    tsinghua: tsinghuaCfg,
    brand_reserved: brandCfg,
    dream_space: dreamCfg,
  } = cfgs;
  const {
    italy_flip: italyFlipScene,
    gacha: gachaScene,
    pitch: pitchScene,
    locker: lockerScene,
    expedition: expeditionRailway,
    entrance: entranceScene,
    stadium_2034: stadium2034Scene,
    cup2034: cup2034Scene,
    recruit_origin: recruitScene,
    tsinghua: tsinghuaScene,
    star_movement: starMovementScene,
    hangzhou_tryout: hangzhouTryout,
    porta_festa: portaFestaScene,
    brand_reserved: brandPlazaScene,
    dream_space: dreamSpaceScene,
  } = stages;

  const districtGroundsRoot = buildDistrictGrounds(scene, manifest);
  const parkSceneryRoot = buildParkScenery(scene, expeditionRailway.railCurve, manifest);

  // 为全园所有实体 3D 模型（含 InstancedMesh 与 GLB 角色）统一开启柔和阴影投射与接收
  function enableSceneShadows(rootObj) {
    rootObj.traverse((obj) => {
      if ((!obj.isMesh && !obj.isInstancedMesh) || obj === paper) return;
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (!mat) return;
      if (mat.transparent && (mat.opacity ?? 1) < 0.72) return;
      const geo = obj.geometry;
      if (geo) {
        if (!geo.boundingBox) geo.computeBoundingBox();
        const bb = geo.boundingBox;
        const h = bb ? (bb.max.y - bb.min.y) : 1;
        if (h > 0.04) obj.castShadow = true;
      } else {
        obj.castShadow = true;
      }
      obj.receiveShadow = true;
    });
  }
  enableSceneShadows(scene);
  if (districtGroundsRoot) {
    districtGroundsRoot.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = false;
        o.receiveShadow = true;
      }
    });
  }

  // 开场封面正俯视阶段先隐藏中央 (0,0) 抽卡广场模型，保证封面纸面 100% 干净清爽
  gachaScene.root.visible = false;
  entranceScene.root.visible = false;
  let hubWorldRevealed = false;
  function setHubWorldVisible(flag) {
    hubWorldRevealed = !!flag;
    gachaScene.root.visible = hubWorldRevealed;
    entranceScene.root.visible = hubWorldRevealed;
    hubOnlyHolders.forEach((h) => { h.visible = hubWorldRevealed; });
    scene.background?.set?.(hubWorldRevealed ? '#D1D9C3' : '#FBFBF9');
  }

  // 同步玩家历史背包：若已收集过 9 号球衣，则衣柜内不再重复放置
  const alreadyHasJersey = (playerStore.profile?.inventory || []).some(x => x.id === 'jersey_no9');
  lockerScene.setJerseyClaimed(alreadyHasJersey);

  // ==================== 状态与切换控制函数 ====================
  let appState = 'cover';
  let stateTimer = 0;
  let tutorialShown = false;

  const moveTarget = new THREE.Vector3().copy(spawnPos);
  let hasMoveTarget = false;
  let pendingLockerOpen = false;
  let claimingJersey = false;
  let claimDoorDelay = -1;
  let dribbleEnabled = true;
  const pointerNDC = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const groundPointerTarget = new THREE.Vector3();
  const keys = new Set();

  const MAP_LIMIT_X = manifest.worldBounds?.limitX || 50;
  const MAP_LIMIT_Z = manifest.worldBounds?.limitZ || 48;

  function clampToWalkableDisc(pos, radius = walkRadius) {
    pos.x = THREE.MathUtils.clamp(pos.x, -MAP_LIMIT_X, MAP_LIMIT_X);
    pos.z = THREE.MathUtils.clamp(pos.z, -MAP_LIMIT_Z, MAP_LIMIT_Z);
    const distance = Math.hypot(pos.x, pos.z);
    if (distance > radius) {
      const scale = radius / distance;
      pos.x *= scale;
      pos.z *= scale;
    }
    return pos;
  }

  // 3D 抽卡孵化台特写检视状态
  let inspectingGacha = false;
  let gachaZoomMul = 1.0;
  let gachaPitchOffset = 0;
  let gachaDragging = false;
  let gachaDragX = 0;
  let gachaDragY = 0;
  let gachaDragMoved = 0;

  // 全景大俯瞰视角状态（一键拉高俯瞰游乐园全图 11 大板块布局形态，支持拖拽平移 / 滚轮缩放 / 轻点飞降）
  let overviewMode = false;
  let overviewZoom = 0.118;
  const overviewTarget = new THREE.Vector3(0.0, 0, -1.5);
  let overviewDragging = false;
  let overviewDragX = 0;
  let overviewDragY = 0;
  let overviewDragMoved = 0;

  function isSceneModalBusy() {
    return (
      pitchScene.state === 'shooting' ||
      pitchScene.isAlbumOpen ||
      claimingJersey ||
      bagUI.isBusy() ||
      expeditionRailway.tourActive ||
      getStoryDialogueUI().isOpen() ||
      gachaUI.isOverlayOpen() ||
      overviewMode ||
      parkFlyover.isActive() ||
      starterPicker?.isActive?.()
    );
  }

  function canRoam() {
    return appState === 'roam' && !inspectingGacha && !isSceneModalBusy() && !italyFlipScene.isStoryBusy();
  }

  function beginKickCharge() {
    if (!canRoam() || pendingLockerOpen || !dribbleEnabled || !dribbleSystem.beginCharge()) return false;
    hasMoveTarget = false;
    return true;
  }

  function releaseKickCharge() {
    if (canRoam() && dribbleEnabled) dribbleSystem.releaseCharge(activeChar);
    else dribbleSystem.cancelCharge();
  }

  function suspendDribble() {
    groundPress.cancel();
    if (dribbleSystem.active) dribbleSystem.disable();
  }

  function setOverviewMode(flag) {
    if (appState !== 'roam') return;
    const next = typeof flag === 'boolean' ? flag : !overviewMode;
    if (next === overviewMode) return;
    initAudio();
    if (next) {
      if (inspectingGacha) exitGachaCloseup();
      getStoryDialogueUI().hideDialogue();
      suspendDribble();
      hasMoveTarget = false;
      pendingLockerOpen = false;
      overviewMode = true;
      overviewZoom = window.innerWidth < 680 ? 0.105 : 0.118;
      overviewTarget.set(0.0, 0, -2.5);
      freeYaw = -32;
      freePitch = 68;
      bagUI.setVisible(false);
      miniMap.setVisible(false);
      topTools.setOverviewActive(true);
    } else {
      overviewMode = false;
      overviewDragging = false;
      topTools.setOverviewActive(false);
      if (appState === 'roam' && !inspectingGacha) {
        bagUI.setVisible(true);
        miniMap.setVisible(true);
      }
    }
  }

  function enterGachaCloseup() {
    if (appState !== 'roam') return;
    initAudio();
    if (overviewMode) setOverviewMode(false);
    getStoryDialogueUI().hideDialogue();
    topTools.setPanelOpen(false);
    suspendDribble();
    hasMoveTarget = false;
    pendingLockerOpen = false;
    setHubWorldVisible(true);
    gachaScene.forceBuilt();
    playerStore.markStageVisited('gacha');

    activeChar.setPosition(gachaScene.cx - 2.35, gachaScene.cz + 1.85);
    activeChar.faceTowards(1.0, -0.5);
    activeChar.playGesture('wave', 1.8);

    inspectingGacha = true;
    gachaZoomMul = 1.0;
    gachaPitchOffset = 0;
    bagUI.setVisible(false);
    miniMap.setVisible(false);
    gachaUI.setCloseupVisible(true);
  }

  function exitGachaCloseup() {
    inspectingGacha = false;
    gachaDragging = false;
    gachaUI.setCloseupVisible(false);
    if (appState === 'roam' && !overviewMode) {
      bagUI.setVisible(true);
      miniMap.setVisible(true);
    }
  }

  function handleQuickJump(dest) {
    if (appState !== 'roam' || pitchScene.state === 'shooting' || claimingJersey || italyFlipScene.isStoryBusy()) return;
    initAudio();
    getStoryDialogueUI().hideDialogue();
    if (inspectingGacha) exitGachaCloseup();
    suspendDribble();
    pendingLockerOpen = false;
    hasMoveTarget = false;

    if (dest === 'gacha') {
      setHubWorldVisible(true);
      gachaScene.forceBuilt();
      activeChar.setPosition(gachaScene.cx - 3.2, gachaScene.cz + 3.0);
      activeChar.faceTowards(1, -1);
      camRig.curTarget.set(gachaScene.cx - 1.2, 0.45, gachaScene.cz + 1.4);
      return;
    }

    if (dest === 'expedition' || dest === 'chronicle') {
      expeditionRailway.forceBuilt();
      playerStore.markStageVisited('expedition');
      activeChar.setPosition(-1.2, -24.5);
      activeChar.faceTowards(0, -1);
      camRig.curTarget.set(0, 0.45, -24.5);
      return;
    }

    if (dest === 'italy_flip' || dest === 'finale2026') {
      expeditionRailway.forceBuilt();
      italyFlipScene.forceBuilt();
      playerStore.markStageVisited('italy_flip');
      const sp = italyFlipScene.standSpot;
      activeChar.setPosition(sp.x, sp.z);
      activeChar.faceTowards(italyFlipScene.cx - sp.x, italyFlipScene.cz - sp.z);
      activeChar.playGesture('wave', 1.8);
      camRig.curTarget.copy(italyFlipScene.focusTarget);
      return;
    }

    // 通用支持东/西/西南/南/东南全部 3D 展区（含小地图点击任意板块直达！）
    const entry = allStageEntries.find(x => x.cfg.id === dest);
    if (entry) {
      entry.inst.triggerBuild();
      playerStore.markStageVisited(dest);
      const sp = entry.inst.standSpot;
      activeChar.setPosition(sp.x, sp.z);
      activeChar.faceTowards(entry.inst.cx - sp.x, entry.inst.cz - sp.z);
      camRig.curTarget.set(sp.x, 0.45, sp.z);
    }
  }

  function handleToggleDribble() {
    if (!canRoam()) return;
    initAudio();
    dribbleEnabled = !dribbleEnabled;
    if (!dribbleEnabled) suspendDribble();
    bagUI.setDribbleState(dribbleEnabled);
  }

  function switchToCharacter(nextChar, { force = false } = {}) {
    if ((!force && !canRoam()) || !nextChar) return;
    if (!force && nextChar === activeChar) return;
    initAudio();
    suspendDribble();
    const prevMain = activeChar;
    activeChar = nextChar;
    companionChar = playableRoster[(playableRoster.indexOf(activeChar) + 1) % playableRoster.length];

    playableRoster.forEach((ch) => ch.setMainProtagonist(ch === activeChar));
    const prevState = companionStates.get(prevMain);
    if (prevState && prevMain !== activeChar) {
      prevState.anchor.copy(prevMain.position);
      prevState.goal = null;
      prevState.wanderTimer = 2.4;
    }

    hasMoveTarget = false;
    pendingLockerOpen = false;
    activeChar.playGesture('hello', 1.4);
    if (prevMain && prevMain !== activeChar) {
      prevMain.faceTowards(
        activeChar.position.x - prevMain.position.x,
        activeChar.position.z - prevMain.position.z
      );
      prevMain.playGesture('wave', 1.5);
    }
    sfx.swap();
    bagUI.setActiveCharacterIcon(activeChar.id);
  }

  function handleSwapCharacter() {
    const nextIdx = (playableRoster.indexOf(activeChar) + 1) % playableRoster.length;
    switchToCharacter(playableRoster[nextIdx]);
  }

  // 右下角手绘贴纸小背包 + 左下角抽卡与导览栏 + 宝物中央闪光展示层
  const bagUI = createBagAndShowcaseUI({
    playerStore,
    onToggleDribble: handleToggleDribble,
    onSwapCharacter: handleSwapCharacter,
    onOpenGachaCloseup: enterGachaCloseup,
    onQuickJump: handleQuickJump,
  });
  bagUI.setDribbleState(dribbleEnabled);

  // 3D 抽卡机特写 HUD + 选包/虚线撕包/2D 脱卡射门演出/全息真卡与卡册系统
  const gachaUI = createGachaSystemUI({
    gachaScene,
    playerStore,
    onExitCloseup: exitGachaCloseup,
    onCollectionChanged: () => bagUI.refreshBagIcon(),
    onCollectCardShowcase: ({ card, startScreenX, startScreenY, holdForever, onComplete }) => {
      bagUI.playCardShowcase({ card, startScreenX, startScreenY, holdForever, onComplete });
    },
  });

  // 入口「宝可梦式 5 选 1 初始小将」轻盈交互控制器
  const starterPicker = createStarterPicker({
    scene,
    playableRoster,
    entranceScene,
    expeditionRailway,
    onConfirmStarter(pickedChar) {
      playerStore.setStarterCharacter(pickedChar.id);
      switchToCharacter(pickedChar, { force: true });
      // 更新其余 4 位小伙伴的迎宾锚点在南门广场附近
      playableRoster.forEach((ch) => {
        const st = companionStates.get(ch);
        if (st && ch !== pickedChar) {
          st.anchor.copy(ch.position);
          st.goal = null;
          st.wanderTimer = 3.2;
        }
      });
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      topTools.setVisible(true);
      const defCam = manifest.defaultCamera || { pitchDeg: 52, yawDeg: -32, zoom: 1.06 };
      camRig.goalPitch = defCam.pitchDeg;
      camRig.goalYaw = defCam.yawDeg;
      camRig.goalZoom = defCam.zoom ?? 1.06;
      camRig.goalTarget.set(pickedChar.position.x, 0.45, pickedChar.position.z);
    },
  });
  openStarterPickerRef = (opts = {}) => {
    if (overviewMode) setOverviewMode(false);
    if (inspectingGacha) exitGachaCloseup();
    if (parkFlyover.isActive()) parkFlyover.skip();
    appState = 'roam';
    setHubWorldVisible(true);
    parkSceneryRoot.revealAllProps?.(true);
    bagUI.setVisible(false);
    miniMap.setVisible(false);
    topTools.setVisible(false);
    starterPicker.open({ defaultCharId: opts.defaultCharId || activeChar?.id });
    if (opts.immediate) {
      const goal = starterPicker.getCameraGoal();
      if (goal) {
        camRig.curPitch = camRig.goalPitch = goal.pitchDeg;
        camRig.curYaw = camRig.goalYaw = goal.yawDeg;
        camRig.curZoom = camRig.goalZoom = goal.zoom;
        camRig.curTarget.copy(goal.target);
        camRig.goalTarget.copy(goal.target);
      }
      const yawR = THREE.MathUtils.degToRad(camRig.curYaw);
      playableRoster.forEach((ch) => ch.update(0.05, false, 0, yawR, false));
      expeditionRailway.update(0.05, activeChar);
      entranceScene.update(0.05, activeChar);
    }
  };
  bagUI.setActiveCharacterIcon(activeChar.id);

  // 6 大功能区 + 十周年远征列车顺序生长导览控制器（慢速移镜 → 切最佳方位角 → 播放生长动画 → 停顿观赏）
  const parkFlyover = (() => {
    const stops = [
      {
        title: '入园欢迎站',
        desc: '欢迎拱门 · 开启十周年主题乐园',
        x: entranceCfg.x, z: entranceCfg.z, pitch: 42, yaw: -18, zoom: 0.80, dur: 3.6,
        onEnter() {
          entranceScene.triggerBuild?.();
          parkSceneryRoot.revealZoneProps?.('entrance');
        },
      },
      {
        title: '中央星光抽卡广场',
        desc: '球星卡盲盒抽卡台 · 360° 展示',
        x: gachaCfg.x, z: gachaCfg.z, pitch: 44, yaw: -32, zoom: 0.90, dur: 4.8, orbitDeg: 360,
        onEnter() {
          gachaScene.triggerBuild?.();
          parkSceneryRoot.revealZoneProps?.('gacha');
        },
      },
      {
        title: '2034 杯 · 成长看台',
        desc: '翻动立体赛历 · 看台逐届生长',
        x: stadium2034Cfg.x, z: stadium2034Cfg.z, pitch: 42, yaw: -22, zoom: 0.62, dur: 4.6,
        onEnter() {
          expeditionRailway.setTrainToAngle?.(173);
          parkSceneryRoot.revealZoneProps?.('stadium_2034');
          stadium2034Scene.forceBuilt?.(2021);
          cup2034Scene.forceBuilt?.();
          [2022, 2023, 2024, 2025, 2026].forEach((yr, k) => {
            setTimeout(() => { if (active) stadium2034Scene.setYear?.(yr, true); }, 360 * (k + 1));
          });
        },
      },
      {
        title: '十年远征列车 · 2017',
        desc: '一纸招募令 · 蒸汽列车始发启航',
        x: recruitCfg.x, z: recruitCfg.z, pitch: 44, yaw: -28, zoom: 0.74, dur: 3.4,
        onEnter() {
          expeditionRailway.forceBuilt?.();
          expeditionRailway.setTrainToAngle?.(-162);
          recruitScene.triggerBuild?.();
          parkSceneryRoot.revealZoneProps?.('train');
        },
      },
      {
        title: '十年远征列车 · 2018',
        desc: '清华附中签约 · 德国星空杯首冠',
        x: (tsinghuaCfg.x + starMovementCfg.x) * 0.5,
        z: (tsinghuaCfg.z + starMovementCfg.z) * 0.5,
        pitch: 44, yaw: -26, zoom: 0.60, dur: 3.4,
        onEnter() {
          expeditionRailway.setTrainToAngle?.(-126);
          tsinghuaScene.triggerBuild?.();
          starMovementScene.triggerBuild?.();
        },
      },
      {
        title: '十年远征列车 · 2023–2025',
        desc: '达姆 · 荷兰风车 · 黄潜留洋远征',
        x: 9.8, z: -22.2, pitch: 46, yaw: -24, zoom: 0.56, dur: 3.6,
        onEnter() {
          expeditionRailway.setTrainToAngle?.(-66);
          anniversaryBackdrops.forEach((b) => b.triggerBuild?.());
        },
      },
      {
        title: '2026 · 小将的今年荣耀',
        desc: '4 月至 10 月六大高光时刻',
        x: 20.0, z: -3.2, pitch: 46, yaw: -34, zoom: 0.54, dur: 4.0,
        onEnter() {
          expeditionRailway.setTrainToAngle?.(-14);
          parkSceneryRoot.revealZoneProps?.('glory');
          italyFlipScene.triggerBuild?.();
          setTimeout(() => { if (active) pitchScene.triggerBuild?.(); }, 420);
          setTimeout(() => { if (active) hangzhouTryout.triggerBuild?.(); }, 840);
          setTimeout(() => { if (active) portaFestaScene.triggerBuild?.(); }, 1260);
        },
      },
      {
        title: '同行者大道 · 品牌 VI',
        desc: '一砖一年 · 致敬同行品牌伙伴',
        x: brandCfg.x, z: brandCfg.z, pitch: 44, yaw: -26, zoom: 0.72, dur: 3.2,
        onEnter() {
          parkSceneryRoot.revealZoneProps?.('brand');
          brandPlazaScene.triggerBuild?.();
        },
      },
      {
        title: '全民造梦空间',
        desc: '共创未来心愿 · 即将开启自由探索',
        x: dreamCfg.x, z: dreamCfg.z, pitch: 44, yaw: -24, zoom: 0.72, dur: 3.2,
        onEnter() {
          parkSceneryRoot.revealZoneProps?.('dream');
          dreamSpaceScene.triggerBuild?.();
        },
      },
    ];
    let active = false;
    let t = 0;
    let curBeat = -1;
    const card = document.createElement('div');
    card.id = 'flyover-skip-btn';
    card.style.cssText = [
      'position:fixed', 'top:max(18px,env(safe-area-inset-top,18px))', 'left:50%', 'transform:translateX(-50%)',
      'z-index:60', 'display:none', 'flex-direction:column', 'align-items:center', 'gap:5px',
      'padding:11px 22px', 'border-radius:18px', 'border:2.5px solid #3A322C',
      'background:rgba(255,250,238,0.96)', 'color:#2E2620', 'max-width:min(92vw, 560px)',
      'box-shadow:0 5px 0 #3A322C, 0 12px 26px rgba(0,0,0,0.20)',
      'font-family:"PingFang SC","Microsoft YaHei","Hiragino Sans GB",sans-serif',
    ].join(';');
    const topRow = document.createElement('div');
    topRow.style.cssText = 'display:flex;align-items:center;gap:14px;width:100%;justify-content:center;position:relative;';
    const lbl = document.createElement('div');
    lbl.style.cssText = 'font-size:clamp(20px, 2.3vw, 26px);font-weight:900;color:#2E2620;letter-spacing:1px;line-height:1.22;text-align:center;';
    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.textContent = '跳过导览 ⏭';
    skipBtn.style.cssText = 'border:1.8px solid #D95E50;background:#FFF2EE;color:#D95E50;border-radius:999px;padding:4px 12px;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap;flex-shrink:0;';
    const descEl = document.createElement('div');
    descEl.style.cssText = 'font-size:clamp(13px, 1.3vw, 15px);font-weight:700;color:#6E5A49;text-align:center;line-height:1.4;';
    topRow.append(lbl, skipBtn);
    card.append(topRow, descEl);
    document.body.appendChild(card);

    function finish() {
      if (!active) return;
      active = false;
      curBeat = -1;
      card.style.display = 'none';
      parkSceneryRoot.revealAllProps?.(true);
      stadium2034Scene.forceBuilt?.(2026);
      if (appState === 'roam' && !overviewMode && !inspectingGacha) {
        if (!qaMode && !playerStore.getStarterCharacter?.()) {
          openStarterPickerRef?.();
        } else {
          bagUI.setVisible(true);
          miniMap.setVisible(true);
        }
      }
    }
    skipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      finish();
    });

    return {
      start() {
        if (qaMode) return;
        setHubWorldVisible(true);
        parkSceneryRoot.resetGrowProps?.();
        expeditionRailway.forceBuilt?.();
        // 开场巡游前先将各主题区重置为未展开，确保镜头到达时逐个播放真实的生长动画！
        for (const { cfg, inst } of allStageEntries) {
          if (cfg.id === 'expedition' || cfg.id === 'cup2034') continue;
          inst.triggerCollapse?.();
        }
        active = true;
        t = 0;
        curBeat = -1;
        card.style.display = 'flex';
        bagUI.setVisible(false);
        miniMap.setVisible(false);
      },
      skip: finish,
      isActive: () => active,
      update(dt) {
        if (!active) return null;
        t += dt;
        let acc = 0;
        let idx = stops.length;
        let beatElapsed = 0;
        for (let i = 0; i < stops.length; i++) {
          const d = stops[i].dur || 3.4;
          if (t < acc + d) {
            idx = i;
            beatElapsed = t - acc;
            break;
          }
          acc += d;
        }
        if (idx >= stops.length) {
          finish();
          return null;
        }
        const cur = stops[idx];
        const dur = cur.dur || 3.4;
        if (idx !== curBeat) {
          curBeat = idx;
          cur.onEnter?.();
          lbl.textContent = `${cur.title}`;
          descEl.textContent = `${idx + 1}/${stops.length} · ${cur.desc || ''}`;
        }
        const u = THREE.MathUtils.clamp(beatElapsed / dur, 0, 1);
        // 镜头到位后停顿观赏，仅在最后 18% 平滑过渡向下一站；抽卡台支持 360° 环绕展示
        const orbitOffset = cur.orbitDeg ? cur.orbitDeg * THREE.MathUtils.smoothstep(u, 0.14, 0.84) : 0;
        return {
          target: new THREE.Vector3(cur.x, 0.45, cur.z),
          pitch: cur.pitch,
          yaw: cur.yaw + orbitOffset,
          zoom: cur.zoom,
        };
      },
    };
  })();

  const portalBootIntro = createPortalBootIntro({
    onComplete() {
      if (overviewMode) setOverviewMode(false);
      if (!qaMode) parkFlyover.start();
    },
  });

  function setCameraMode(nextMode) {
    cameraMode = nextMode || 'roam';
    topTools.setCameraModeActive?.(cameraMode);
    if (cameraMode === 'first_person') {
      if (overviewMode) setOverviewMode(false);
      fpYaw = activeChar.heading || THREE.MathUtils.degToRad(-32);
      fpPitch = -0.06;
      hasMoveTarget = false;
    } else {
      if (activeChar) activeChar.root.visible = true;
      if (cameraMode === 'free_explore') {
        setOverviewMode(true);
      } else if (overviewMode) {
        setOverviewMode(false);
      }
    }
  }

  // 右上角手账风「全景大俯瞰 + 光影效果实时调节 + 4视角模式」工具组（默认开启明朗晨光）
  const topTools = createTopToolsAndLightingUI({
    renderer,
    lights: { hemi, keyLight, fillLight, rimLight },
    onToggleOverview: (force) => {
      setOverviewMode(force);
      if (overviewMode) {
        cameraMode = 'free_explore';
        topTools.setCameraModeActive?.('free_explore');
      } else if (cameraMode === 'free_explore') {
        cameraMode = 'roam';
        topTools.setCameraModeActive?.('roam');
      }
    },
    onToggleExpandAll: (expand) => {
      if (expand) {
        setHubWorldVisible(true);
        for (const { inst } of allStageEntries) {
          inst.forceBuilt?.();
        }
        anniversaryBackdrops.forEach((b) => b.forceBuilt());
      }
    },
    onSelectCameraMode: (mode) => setCameraMode(mode),
    onReplayBootIntro: () => {
      setHubWorldVisible(true);
      for (const { inst } of allStageEntries) inst.forceBuilt?.();
      anniversaryBackdrops.forEach((b) => b.forceBuilt());
      setOverviewMode(true);
      portalBootIntro.play();
    },
  });

  // 左上角手账绘本风探索小地图（色块范围 + 主角实时定位 + 淡红呼吸闪动交互提示点）
  const miniMap = createMiniMapUI({
    getZones() {
      const inv = playerStore.profile?.inventory || [];
      const visited = playerStore.profile?.visitedStages || [];
      const hasItalyRewards = Object.values(ITALY_REWARDS).every(({ id }) => inv.some(item => item.id === id));
      const hasJersey = inv.some(x => x.id === 'jersey_no9');
      const stampsCount = playerStore.getChronicleStampsCount?.() ?? 0;
      const tickets = playerStore.getGachaTickets?.() ?? 0;

      return [
        {
          kind: 'district',
          label: '十年远征铁路 (2017–2026)',
          jumpId: 'expedition',
          x: 0,
          z: -24.5,
          rx: 56,
          ry: 24,
          rot: 0,
          color: 'rgba(188, 224, 178, 0.44)',
          borderColor: 'rgba(139, 94, 52, 0.5)',
          pulse: stampsCount < 8,
          detectRadius: 9.0,
        },
        {
          label: '入园站 · 欢迎拱门',
          jumpId: 'entrance',
          x: entranceCfg.x,
          z: entranceCfg.z,
          rx: 15,
          ry: 12,
          rot: 0.25,
          color: 'rgba(244, 178, 162, 0.85)',
          pulse: !visited.includes('entrance'),
          detectRadius: 6.5,
        },
        {
          label: '中央星光广场 · 抽卡台',
          jumpId: 'gacha',
          x: gachaScene.cx,
          z: gachaScene.cz,
          rx: 22,
          ry: 18,
          rot: -0.1,
          color: 'rgba(246, 206, 134, 0.78)',
          pulse: tickets > 0,
          detectRadius: 8.2,
        },
        {
          label: '2026 意大利夺冠空翻',
          jumpId: 'italy_flip',
          x: italyFlipScene.cx,
          z: italyFlipScene.cz,
          rx: 18,
          ry: 14,
          rot: -0.12,
          color: 'rgba(134, 186, 236, 0.86)',
          pulse: !hasItalyRewards,
          detectRadius: 7.5,
        },
        {
          label: 'Brava 点球舞台',
          jumpId: 'pitch',
          x: pitchScene.cx,
          z: pitchScene.cz,
          rx: 18,
          ry: 14,
          rot: 0.15,
          color: 'rgba(158, 214, 150, 0.84)',
          pulse: !visited.includes('pitch'),
          detectRadius: 7.2,
        },
        {
          label: '球队温馨更衣室',
          jumpId: 'locker',
          x: lockerScene.cx,
          z: lockerScene.cz,
          rx: 14,
          ry: 11,
          rot: -0.2,
          color: 'rgba(240, 206, 160, 0.86)',
          pulse: !hasJersey,
          detectRadius: 5.8,
        },
        {
          label: '2034 杯成长看台',
          jumpId: 'stadium_2034',
          x: stadium2034Cfg.x,
          z: stadium2034Cfg.z,
          rx: 21,
          ry: 17,
          rot: -0.1,
          color: 'rgba(232, 182, 148, 0.86)',
          pulse: !visited.includes('stadium_2034'),
          detectRadius: 8.8,
        },
        {
          label: '清华园彩蛋',
          jumpId: 'tsinghua',
          x: tsinghuaCfg.x,
          z: tsinghuaCfg.z,
          rx: 15,
          ry: 12,
          rot: -0.25,
          color: 'rgba(242, 214, 134, 0.85)',
          pulse: !inv.some(x => x.id === 'tsinghua_ginkgo_stamp'),
          detectRadius: 6.4,
        },
        {
          label: '品牌VI预留区',
          jumpId: 'brand_reserved',
          x: brandCfg.x,
          z: brandCfg.z,
          rx: 19,
          ry: 14,
          rot: -0.5,
          color: 'rgba(246, 224, 156, 0.84)',
          pulse: !visited.includes('brand_reserved'),
          detectRadius: 7.6,
        },
        {
          label: '造梦空间',
          jumpId: 'dream_space',
          x: dreamCfg.x,
          z: dreamCfg.z,
          rx: 19,
          ry: 14,
          rot: 0.08,
          color: 'rgba(164, 208, 236, 0.85)',
          pulse: !visited.includes('dream_space'),
          detectRadius: 7.5,
        },
      ];
    },
    getPlayerPos() {
      return {
        x: activeChar.position.x,
        z: activeChar.position.z,
        heading: activeChar.heading || 0,
      };
    },
    getTrainPose() {
      return expeditionRailway.getTrainPose?.() || null;
    },
    onSelectZone(target) {
      const jumpId = typeof target === 'string' ? target : (target?.jumpId || target?.id);
      if (jumpId) handleQuickJump(jumpId);
    },
  });

  // 3D 锚点跟随手绘气泡标签：漫游态全程隐藏，仅在全景鸟瞰态显示单行短名
  const worldLabels = createWorldLabelsUI({
    camera,
    getCamera: getActiveCamera,
    isVisible: () => (appState === 'roam' || overviewMode) && !inspectingGacha && !gachaUI.isOverlayOpen() && !getStoryDialogueUI().isOpen() && !portalBootIntro.isActive() && !starterPicker.isActive(),
    isOverview: () => overviewMode || trainRidingNow || cameraMode === 'train_ride',
    zones: [
      { id: 'entrance', label: '入园欢迎站', x: entranceCfg.x, y: 2.8, z: entranceCfg.z, color: '#E0675A', core: true },
      { id: 'gacha', label: '星光扭蛋广场', x: gachaCfg.x, y: 7.2, z: gachaCfg.z, color: '#F2C866', core: true },
      { id: 'expedition', label: '十年远征列车', x: 0, y: 2.6, z: -25.5, color: '#8CC690', core: true },
      { id: 'italy_flip', label: '小将的今年荣耀', x: 19.8, y: 3.4, z: -5.5, color: '#6AA7E8', core: true },
      { id: 'stadium_2034', label: '2034 成长看台', x: stadium2034Cfg.x, y: 3.8, z: stadium2034Cfg.z, color: '#E89B6C', core: true },
      { id: 'brand_reserved', label: '同行者大道', x: brandCfg.x, y: 3.0, z: brandCfg.z, color: '#F2C866', core: true },
      { id: 'dream_space', label: '全民造梦空间', x: dreamCfg.x, y: 3.0, z: dreamCfg.z, color: '#82BBE0', core: true },
    ],
    onSelectZone: (z) => {
      if (overviewMode) setOverviewMode(false);
      handleQuickJump(z.id);
    },
  });

  // 挂载伴随式创作者控制台（默认隐藏 0 污染，按 F2 或 ?studio=1 呼出）
  mountStudioInspector({
    manifest,
    registry,
    onFocusTarget(tx, tz) {
      if (appState === 'roam') {
        activeChar.setPosition(tx, tz + 2.6);
        hasMoveTarget = false;
      }
    },
  });

  // 挂载 F3 包围盒线框与 1.25u 比例标尺调试层（默认关闭 0 污染，按 F3 切换）
  const f3Debug = mountScaleDebugOverlay({
    scene,
    getStages: () => allStageEntries,
    getHero: () => activeChar,
  });

  // 通用 3D 欢庆彩纸/星光粒子池（场景展开、上下车、互动打卡自动绽放精致小特效）
  const fxParticles = (() => {
    const grp = new THREE.Group();
    const geos = [
      new THREE.BoxGeometry(0.14, 0.14, 0.04),
      new THREE.OctahedronGeometry(0.09, 0),
    ];
    const palette = [0xF2C866, 0xE0675A, 0x76B4E8, 0x8CC690, 0xF5B5C8];
    const pool = [];
    for (let i = 0; i < 64; i++) {
      const m = new THREE.Mesh(
        geos[i % 2],
        new THREE.MeshBasicMaterial({ color: palette[i % palette.length], transparent: true, opacity: 1 })
      );
      m.visible = false;
      grp.add(m);
      pool.push({ mesh: m, vx: 0, vy: 0, vz: 0, vr: 0, life: 0, maxLife: 1 });
    }
    scene.add(grp);
    let cursor = 0;
    return {
      burst(x, y, z, count = 18) {
        for (let i = 0; i < count; i++) {
          const p = pool[cursor % pool.length];
          cursor++;
          const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
          const spd = 1.4 + Math.random() * 2.4;
          p.mesh.position.set(x, y, z);
          p.mesh.visible = true;
          p.mesh.scale.setScalar(0.85 + Math.random() * 0.65);
          p.vx = Math.cos(ang) * spd;
          p.vy = 2.8 + Math.random() * 2.6;
          p.vz = Math.sin(ang) * spd;
          p.vr = (Math.random() - 0.5) * 9;
          p.life = 0;
          p.maxLife = 0.72 + Math.random() * 0.45;
        }
      },
      update(dt) {
        for (const p of pool) {
          if (!p.mesh.visible) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.mesh.visible = false;
            continue;
          }
          p.vy -= 7.8 * dt;
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
          p.mesh.position.z += p.vz * dt;
          p.mesh.rotation.x += p.vr * dt;
          p.mesh.rotation.y += p.vr * 0.7 * dt;
          const u = p.life / p.maxLife;
          p.mesh.material.opacity = 1 - u * u;
        }
      },
    };
  })();

  // 地面点击处的柔和蜡笔圆环涟漪
  const rippleCanvas = document.createElement('canvas');
  rippleCanvas.width = rippleCanvas.height = 128;
  {
    const rctx = rippleCanvas.getContext('2d');
    const ring = Array.from({ length: 29 }, (_, i) => [64 + Math.cos(i / 28 * 6.283) * 48, 64 + Math.sin(i / 28 * 6.283) * 48]);
    roughLine(rctx, ring, { color: '#E87454', width: 7, passes: 3, jitter: 1.5, seed: 91 });
    crayonGrain(rctx, 128, 128, 0.25, 92);
  }
  const rippleMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.9),
    new THREE.MeshBasicMaterial({ map: canvasTexture(rippleCanvas), transparent: true, depthWrite: false, opacity: 0, toneMapped: false })
  );
  rippleMesh.rotation.x = -Math.PI / 2;
  rippleMesh.position.y = 0.015;
  rippleMesh.renderOrder = 25;
  rippleMesh.visible = false;
  scene.add(rippleMesh);
  let rippleAge = 99;

  // 音效开关按钮
  const soundBtn = document.getElementById('sound-btn');
  soundBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    initAudio();
    const next = !soundOn();
    setSound(next);
    soundBtn.classList.toggle('muted', !next);
    if (next) sfx.pop(2);
  });

  // 引导层关闭按钮
  const tutorialEl = document.getElementById('tutorial-overlay');
  const tutorialOk = document.getElementById('tutorial-ok');
  function closeTutorial() {
    if (appState !== 'tutorial') return;
    initAudio();
    sfx.pop(3);
    tutorialEl.classList.remove('visible');
    tutorialEl.setAttribute('aria-hidden', 'true');
    appState = 'roam';
    let introSeen = false;
    try { introSeen = localStorage.getItem('lr_intro_seen_v1') === '1'; } catch (_) {}
    if (!qaMode && !introSeen) {
      try { localStorage.setItem('lr_intro_seen_v1', '1'); } catch (_) {}
      setHubWorldVisible(true);
      setOverviewMode(true);
      portalBootIntro.play();
      return;
    }
    if (!qaMode && !playerStore.getStarterCharacter?.()) {
      openStarterPickerRef?.();
      return;
    }
    bagUI.setVisible(true);
    miniMap.setVisible(true);
  }
  tutorialOk.addEventListener('click', (e) => { e.stopPropagation(); closeTutorial(); });
  tutorialEl.addEventListener('click', () => closeTutorial());

  function setPointerNDC(clientX, clientY) {
    pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
    pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  }

  function intersectGround(clientX, clientY, outVec) {
    setPointerNDC(clientX, clientY);
    raycaster.setFromCamera(pointerNDC, getActiveCamera());
    return raycaster.ray.intersectPlane(groundPlane, outVec);
  }

  function spawnRipple(x, z) {
    rippleMesh.position.set(x, 0.015, z);
    rippleMesh.visible = true;
    rippleAge = 0;
  }

  // 收集当前可悬停手型指针的交互对象
  function collectInteractives() {
    const list = [];
    if (companionChar && companionChar.root.visible) list.push(companionChar.hitMesh);
    if (expeditionRailway.clickables.length) list.push(...expeditionRailway.clickables);
    for (const { inst } of allStageEntries) {
      if (inst.state === 'dormant' || inst.state === 'collapsing') {
        if (inst.portalHit) list.push(inst.portalHit);
      } else if (inst.state === 'ready') {
        if (inst.shootHit) list.push(inst.shootHit);
        if (inst.clickables && inst.clickables.length) list.push(...inst.clickables);
      }
    }
    return list;
  }

  function moveToGround(event, feedback) {
    if (!canRoam() || !intersectGround(event.clientX, event.clientY, groundPointerTarget)) return;
    pendingLockerOpen = false;
    moveTarget.set(groundPointerTarget.x, 0, groundPointerTarget.z);
    clampToWalkableDisc(moveTarget);
    hasMoveTarget = true;
    if (feedback) {
      spawnRipple(moveTarget.x, moveTarget.z);
      sfx.tick();
    }
  }

  const groundPress = createGroundPressInput({
    onTap: (event) => moveToGround(event, true),
    onDrag: (event) => moveToGround(event, false),
    onChargeStart: beginKickCharge,
    onChargeRelease: releaseKickCharge,
    onChargeCancel: () => dribbleSystem.cancelCharge(),
  });

  renderer.domElement.addEventListener('pointermove', (e) => {
    if (!e.isPrimary) return;
    if (activeSceneDrag === 'recruit') {
      setPointerNDC(e.clientX, e.clientY);
      recruitScene.pointerMove?.(pointerNDC, getActiveCamera());
      renderer.domElement.style.cursor = 'grabbing';
      return;
    }
    if (activeSceneDrag === 'cup2034') {
      const dx = e.clientX - cupDragX;
      cupDragX = e.clientX;
      cupDragMoved += Math.abs(dx);
      if (cupDragKey) cup2034Scene.drag?.(cupDragKey, -dx * 0.006);
      renderer.domElement.style.cursor = 'grabbing';
      return;
    }
    if ((trainRidingNow || cameraMode === 'train_ride') && rideDragging && appState === 'roam') {
      rideYawOffset -= (e.clientX - rideLastX) * 0.0055;
      ridePitchOffset = THREE.MathUtils.clamp(ridePitchOffset - (e.clientY - rideLastY) * 0.0042, -0.45, 0.38);
      rideLastX = e.clientX;
      rideLastY = e.clientY;
      renderer.domElement.style.cursor = 'grabbing';
      return;
    }
    if (groundPress.move(e)) return;
    if (appState === 'cover') {
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);
      const hit = raycaster.intersectObject(cover.hitMesh, false).length > 0;
      cover.setHover(hit);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'default';
      return;
    }

    // 全景大俯瞰 / 自由探索模式下：左键平移，右键或 Shift+左键 360° 旋转俯仰
    if (overviewMode) {
      const dx = e.clientX - overviewDragX;
      const dy = e.clientY - overviewDragY;
      if (freeOrbiting) {
        overviewDragMoved += Math.hypot(dx, dy);
        overviewDragX = e.clientX;
        overviewDragY = e.clientY;
        freeYaw -= dx * 0.34;
        freePitch = THREE.MathUtils.clamp(freePitch + dy * 0.24, 22, 84);
        renderer.domElement.style.cursor = 'grabbing';
      } else if (overviewDragging) {
        overviewDragMoved += Math.hypot(dx, dy);
        overviewDragX = e.clientX;
        overviewDragY = e.clientY;
        const viewH = getBaseViewH('roam') / Math.max(0.10, camRig.curZoom);
        const worldPerPx = viewH / Math.max(1, window.innerHeight);
        const yawRad = THREE.MathUtils.degToRad(camRig.curYaw);
        const rightX = Math.cos(yawRad), rightZ = -Math.sin(yawRad);
        const fwdX = -Math.sin(yawRad), fwdZ = -Math.cos(yawRad);
        const sinPitch = Math.max(0.45, Math.sin(THREE.MathUtils.degToRad(camRig.curPitch)));
        const mx = -dx * worldPerPx;
        const mz = (dy * worldPerPx) / sinPitch;
        overviewTarget.x = THREE.MathUtils.clamp(overviewTarget.x + mx * rightX - mz * fwdX, -46, 46);
        overviewTarget.z = THREE.MathUtils.clamp(overviewTarget.z + mx * rightZ - mz * fwdZ, -46, 46);
        renderer.domElement.style.cursor = 'grabbing';
      } else {
        renderer.domElement.style.cursor = 'grab';
      }
      return;
    }

    // 第一视角下：按住拖拽环顾四周（不动脚步）
    if (cameraMode === 'first_person' && fpDragging && appState === 'roam') {
      fpYaw -= (e.clientX - fpLastX) * 0.0055;
      fpPitch = THREE.MathUtils.clamp(fpPitch - (e.clientY - fpLastY) * 0.0045, -0.55, 0.45);
      fpLastX = e.clientX;
      fpLastY = e.clientY;
      activeChar.heading = fpYaw;
      activeChar.targetHeading = fpYaw;
      renderer.domElement.style.cursor = 'grabbing';
      return;
    }

    if (inspectingGacha && !gachaUI.isOverlayOpen()) {
      if (gachaDragging) {
        const dx = e.clientX - gachaDragX;
        const dy = e.clientY - gachaDragY;
        gachaDragMoved += Math.hypot(dx, dy);
        gachaDragX = e.clientX;
        gachaDragY = e.clientY;
        gachaScene.spinBy(dx * 0.012);
        gachaPitchOffset = THREE.MathUtils.clamp(gachaPitchOffset + dy * 0.08, -9, 14);
        gachaUI.syncStatsUI();
        renderer.domElement.style.cursor = 'grabbing';
      } else {
        setPointerNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, getActiveCamera());
        const hit = raycaster.intersectObjects(gachaScene.clickables, false).length > 0;
        renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      }
      return;
    }

    if (starterPicker.isActive()) {
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, getActiveCamera());
      const hov = starterPicker.handlePointerMove(raycaster);
      renderer.domElement.style.cursor = hov ? 'pointer' : 'default';
      return;
    }

    if (canRoam()) {
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, getActiveCamera());
      const interactives = collectInteractives();
      const hit = interactives.length && raycaster.intersectObjects(interactives, false).length > 0;
      renderer.domElement.style.cursor = hit ? 'pointer' : 'default';
    }
  });

  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) {
      if (e.pointerType === 'touch') groundPress.cancel();
      return;
    }
    if (overviewMode && (e.button === 2 || (e.button === 0 && e.shiftKey))) {
      initAudio();
      topTools.setPanelOpen(false);
      freeOrbiting = true;
      overviewDragX = e.clientX;
      overviewDragY = e.clientY;
      overviewDragMoved = 0;
      renderer.domElement.style.cursor = 'grabbing';
      return;
    }
    if (e.button !== 0) return;
    initAudio();
    handleCanvasPress(e);
  });

  function handleCanvasPress(e) {
    if (appState === 'cover') {
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);
      const hitCheck = raycaster.intersectObject(cover.hitMesh, false).length > 0;
      const hitHero = cover.hero && raycaster.intersectObject(cover.hero.m, false).length > 0;
      if (hitCheck || hitHero) {
        appState = 'checking';
        stateTimer = 0;
        cover.triggerAwaken();
        renderer.domElement.style.cursor = 'default';
        sfx.pencil();
      }
      return;
    }

    // 全景大俯瞰模式下：开始拖拽平移（若松手位移很小则轻点飞降该位置）
    if (overviewMode) {
      topTools.setPanelOpen(false);
      overviewDragging = true;
      overviewDragX = e.clientX;
      overviewDragY = e.clientY;
      overviewDragMoved = 0;
      return;
    }

    // 3D 抽卡机特写模式下：按住左右滑动旋转卡台，轻点机器直接打开盲盒选包！
    if (inspectingGacha) {
      topTools.setPanelOpen(false);
      if (gachaUI.isOverlayOpen()) return;
      gachaDragging = true;
      gachaDragX = e.clientX;
      gachaDragY = e.clientY;
      gachaDragMoved = 0;
      return;
    }

    if (topTools.isPanelOpen()) topTools.setPanelOpen(false);
    if (italyFlipScene.state === 'lap' || italyFlipScene.state === 'backflip') {
      if (appState === 'roam' && !isSceneModalBusy()) {
        setPointerNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, getActiveCamera());
        if (raycaster.intersectObject(italyFlipScene.jinzi.hitMesh, false).length) italyFlipScene.greetJinzi();
      }
      return;
    }
    if (starterPicker.isActive()) {
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, getActiveCamera());
      starterPicker.handleClick(raycaster);
      return;
    }
    if (!canRoam() || dribbleSystem.charging) return;

    setPointerNDC(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNDC, getActiveCamera());

    // 1. 点击了任意伙伴角色 → 直接切换操控该角色！
    const otherHitMeshes = playableRoster
      .filter((ch) => ch !== activeChar && ch.root.visible)
      .map((ch) => ch.hitMesh);
    const charHits = raycaster.intersectObjects(otherHitMeshes, false);
    if (charHits.length > 0) {
      switchToCharacter(charHits[0].object.userData.character);
      return;
    }

    // 2. 足球场射门图标 / Brava 故事板 / 纪念册
    if (pitchScene.state === 'ready' && raycaster.intersectObject(pitchScene.shootHit, false).length > 0) {
      hasMoveTarget = false;
      pendingLockerOpen = false;
      suspendDribble();
      pitchScene.triggerShoot(activeChar);
      return;
    }
    if (pitchScene.state === 'ready') {
      const pHits = raycaster.intersectObjects(pitchScene.clickables, false);
      if (pHits.length > 0) {
        hasMoveTarget = false;
        pendingLockerOpen = false;
        suspendDribble();
        if (pHits[0].object.userData?.pitchStory) {
          pitchScene.openStoryDialogue?.();
        } else {
          pitchScene.openAlbum();
        }
        return;
      }
    }

    // 3. 点击已展开的中央抽卡广场（扭蛋塔/5位立卡/票根亭/初心长凳）
    if (gachaScene.state === 'ready' && gachaScene.clickables.length) {
      const gHits = raycaster.intersectObjects(gachaScene.clickables, false);
      if (gHits.length > 0) {
        gachaScene.handleClick(gHits[0].object);
        return;
      }
    }

    // 4. 点击环园十年远征铁路（列车上车下车、起点小旗或任意站台故事区）
    if (expeditionRailway.clickables.length) {
      const exHits = raycaster.intersectObjects(expeditionRailway.clickables, false);
      if (exHits.length > 0 && expeditionRailway.handleClick(exHits[0].object, activeChar)) {
        return;
      }
    }

    // 点击讲解员观看庆祝，或在颁奖台展开后单独领取纪念品。
    const italyHits = raycaster.intersectObjects(italyFlipScene.clickables, false);
    if (italyHits.length > 0) {
      const action = italyHits[0].object.userData.action;
      if (action === 'jinzi') {
        italyFlipScene.greetJinzi();
        return;
      }
      if (action !== 'meng' || italyFlipScene.interactWithMeng(activeChar)) {
        hasMoveTarget = false;
        pendingLockerOpen = false;
        suspendDribble();
        if (action !== 'meng') italyFlipScene.claimReward(action).catch(console.error);
        return;
      }
    }
    // 5. 任意未展开场景的浮动 ⇩ 箭头：点击即让当前角色跑过去自动触发
    for (const { inst } of allStageEntries) {
      if ((inst.state === 'dormant' || inst.state === 'collapsing') && inst.portalHit) {
        if (raycaster.intersectObject(inst.portalHit, false).length > 0) {
          const sp = inst.standSpot;
          moveTarget.copy(sp);
          hasMoveTarget = true;
          pendingLockerOpen = false;
          spawnRipple(sp.x, sp.z);
          sfx.tick();
          return;
        }
      }
    }

    // 6. 更衣室柜门与落地灯点击
    if (lockerScene.state === 'ready' && lockerScene.clickables.length) {
      const hits = raycaster.intersectObjects(lockerScene.clickables, false);
      if (hits.length > 0) {
        const act = lockerScene.getClickAction(hits[0].object);
        if (act === 'lamp') {
          lockerScene.toggleLamp();
          return;
        }
        if (act === 'door') {
          const spot = lockerScene.lockerFrontSpot;
          moveTarget.copy(spot);
          hasMoveTarget = true;
          pendingLockerOpen = true;
          spawnRipple(spot.x, spot.z);
          sfx.tick();
          return;
        }
      }
    }

    // 6.5 球衣变身打卡点（达姆 / 拉玛西亚 / 西班牙人）
    const outfitHandles = outfitShow.handles();
    if (outfitHandles.length) {
      const oHits = raycaster.intersectObjects(outfitHandles, false);
      if (oHits.length > 0) {
        const oid = oHits[0].object.userData.outfitId;
        const st = outfitShow.stations.find((s) => s.id === oid);
        if (st) {
          outfitShow.allowReplay(st);
          const spot = outfitShow.getSpot(st);
          moveTarget.copy(spot);
          hasMoveTarget = true;
          spawnRipple(spot.x, spot.z);
          sfx.tick();
          return;
        }
      }
    }

    // 7. 模块化主题场景小机关点击与拖拽（2017一纸招募火漆封信 / 2034立体赛历翻页 / 清华签约 / 德国星空杯 / 杭州选拔 / 日本两冠等）
    if ((recruitScene.state === 'ready' || recruitScene.state === 'dormant') && recruitScene.pointerDown?.(pointerNDC, getActiveCamera())) {
      activeSceneDrag = 'recruit';
      hasMoveTarget = false;
      pendingLockerOpen = false;
      renderer.domElement.setPointerCapture(e.pointerId);
      return;
    }
    if (cup2034Scene.state === 'ready' && cup2034Scene.clickables.length) {
      const cHits = raycaster.intersectObjects(cup2034Scene.clickables, false);
      if (cHits.length > 0) {
        const hitObj = cHits[0].object;
        const dKey = cup2034Scene.directKey?.(hitObj);
        if (dKey) {
          cup2034Scene.beginDrag?.(dKey);
          activeSceneDrag = 'cup2034';
          cupDragKey = dKey;
          cupDragX = e.clientX;
          cupDragMoved = 0;
          hasMoveTarget = false;
          renderer.domElement.setPointerCapture(e.pointerId);
          sfx.fabric?.();
          return;
        }
        const cupAct = hitObj.userData?.cupAction;
        if (cupAct === 'nextPage' || cupAct === 'previousPage') {
          cup2034Scene.beginTurn(cupAct === 'nextPage' ? 1 : -1);
          if (cup2034Scene.turn) cup2034Scene.turn.held = false;
          sfx.fabric?.();
          return;
        }
        if (cup2034Scene.handleClick?.(hitObj)) return;
      }
    }
    for (const inst of modularInteractives) {
      if (inst === cup2034Scene) continue;
      if ((inst.state === 'ready' || inst.state === 'dormant') && inst.clickables.length) {
        const hits = raycaster.intersectObjects(inst.clickables, false);
        if (hits.length > 0 && inst.handleClick?.(hits[0].object)) {
          return;
        }
      }
    }

    // 8. 乘车中按住拖拽自由环视 360°（按 F 或 Esc 下车）；第一视角下点击空地改为拖拽环顾四周
    if (expeditionRailway.isRiding?.() || cameraMode === 'train_ride') {
      hasMoveTarget = false;
      pendingLockerOpen = false;
      rideDragging = true;
      rideLastX = e.clientX;
      rideLastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
      return;
    }
    if (cameraMode === 'first_person') {
      hasMoveTarget = false;
      pendingLockerOpen = false;
      fpDragging = true;
      fpLastX = e.clientX;
      fpLastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
      return;
    }
    pendingLockerOpen = false;
    if (groundPress.down(e)) {
      hasMoveTarget = false;
      renderer.domElement.setPointerCapture(e.pointerId);
    }
  }

  window.addEventListener('pointerup', (e) => {
    if (!e.isPrimary) return;
    if (activeSceneDrag === 'recruit') {
      recruitScene.pointerUp?.();
      activeSceneDrag = null;
      renderer.domElement.style.cursor = 'default';
      return;
    }
    if (activeSceneDrag === 'cup2034') {
      if (cupDragKey) cup2034Scene.endDrag?.(cupDragKey);
      cupDragKey = null;
      activeSceneDrag = null;
      renderer.domElement.style.cursor = 'default';
      return;
    }
    if (rideDragging) {
      rideDragging = false;
      renderer.domElement.style.cursor = 'default';
    }
    if (fpDragging) {
      fpDragging = false;
      renderer.domElement.style.cursor = 'default';
    }
    if (freeOrbiting) {
      freeOrbiting = false;
      renderer.domElement.style.cursor = overviewMode ? 'grab' : 'default';
      return;
    }
    if (groundPress.up(e)) return;
    if (overviewDragging) {
      overviewDragging = false;
      renderer.domElement.style.cursor = overviewMode ? 'grab' : 'default';
      if (overviewMode && overviewDragMoved < 8) {
        const pt = new THREE.Vector3();
        if (intersectGround(e.clientX, e.clientY, pt)) {
          const landing = clampToWalkableDisc(pt.clone(), walkRadius - 1);
          const tx = landing.x;
          const tz = landing.z;
          // 优先检查是否点中了某个展区附近，若是则直接优雅传送至该展区站位点！
          let nearestStage = null;
          let nearestD = 6.2;
          for (const { cfg, inst } of allStageEntries) {
            const d = Math.hypot(tx - inst.cx, tz - inst.cz);
            if (d < nearestD) {
              nearestD = d;
              nearestStage = cfg.id;
            }
          }
          setOverviewMode(false);
          if (nearestStage) {
            handleQuickJump(nearestStage);
          } else {
            activeChar.setPosition(tx, tz);
            camRig.curTarget.set(tx, 0.45, tz);
          }
          sfx.pop?.(2);
        }
      }
    }
    if (gachaDragging) {
      gachaDragging = false;
      renderer.domElement.style.cursor = 'grab';
      if (inspectingGacha && !gachaUI.isOverlayOpen() && gachaDragMoved < 9) {
        setPointerNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, camera);
        if (raycaster.intersectObjects(gachaScene.clickables, false).length > 0) {
          gachaUI.openPackOverlay();
        }
      }
    }
  });
  function cancelPointerInput() {
    groundPress.cancel();
    gachaDragging = false;
    overviewDragging = false;
    freeOrbiting = false;
    fpDragging = false;
    rideDragging = false;
    if (activeSceneDrag === 'recruit') recruitScene.pointerUp?.();
    if (activeSceneDrag === 'cup2034' && cupDragKey) cup2034Scene.endDrag?.(cupDragKey);
    cupDragKey = null;
    activeSceneDrag = null;
  }
  window.addEventListener('pointercancel', cancelPointerInput);
  renderer.domElement.addEventListener('lostpointercapture', () => groundPress.cancel());
  renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  function cancelWindowInput() {
    cancelPointerInput();
    hasMoveTarget = false;
    pendingLockerOpen = false;
    keys.clear();
  }
  window.addEventListener('blur', cancelWindowInput);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelWindowInput();
  });

  // 全景大俯瞰 / 自由探索模式 & 3D 抽卡特写模式滚轮自由缩放！
  renderer.domElement.addEventListener('wheel', (e) => {
    if (overviewMode) {
      e.preventDefault();
      overviewZoom = THREE.MathUtils.clamp(overviewZoom * (e.deltaY > 0 ? 0.90 : 1.11), 0.10, 1.65);
      return;
    }
    if (!inspectingGacha || gachaUI.isOverlayOpen()) return;
    e.preventDefault();
    gachaZoomMul = THREE.MathUtils.clamp(gachaZoomMul - e.deltaY * 0.0008, 0.76, 1.42);
  }, { passive: false });

  // 底部居中 F 键上车 / 下车悬浮提示胶囊
  const trainFPrompt = document.createElement('div');
  trainFPrompt.id = 'train-f-prompt';
  trainFPrompt.style.cssText = [
    'position:fixed', 'left:50%', 'bottom:max(76px,env(safe-area-inset-bottom,76px))',
    'transform:translateX(-50%)', 'z-index:48', 'display:none', 'align-items:center', 'gap:8px',
    'padding:8px 18px', 'border-radius:999px', 'border:2.2px solid #3A322C',
    'background:rgba(255,250,238,0.95)', 'color:#3A322C', 'font-size:13.5px', 'font-weight:800',
    'box-shadow:0 4px 0 #3A322C, 0 10px 22px rgba(0,0,0,0.18)', 'pointer-events:none',
    'font-family:"ZCOOL KuaiLe","PingFang SC","Microsoft YaHei",sans-serif',
  ].join(';');
  document.body.appendChild(trainFPrompt);

  // 自由漫游进入区域时的顶部轻提示条（告知当前正在浏览的板块与看点）
  const roamZoneToast = document.createElement('div');
  roamZoneToast.id = 'roam-zone-toast';
  roamZoneToast.style.cssText = [
    'position:fixed', 'left:50%', 'top:max(66px,env(safe-area-inset-top,66px))',
    'transform:translateX(-50%) translateY(-6px)', 'z-index:46', 'pointer-events:none',
    'padding:6px 16px', 'border-radius:999px', 'border:2px solid #3A322C',
    'background:rgba(255,250,238,0.94)', 'color:#3A322C', 'font-size:13px', 'font-weight:800',
    'box-shadow:0 3px 0 #3A322C, 0 8px 18px rgba(0,0,0,0.14)', 'opacity:0',
    'transition:opacity 0.28s ease, transform 0.28s ease', 'white-space:nowrap',
    'font-family:"ZCOOL KuaiLe","PingFang SC","Microsoft YaHei",sans-serif',
  ].join(';');
  document.body.appendChild(roamZoneToast);
  const ROAM_ZONE_HINTS = [
    { id: 'entrance', x: entranceCfg.x, z: entranceCfg.z, r: 8.5, text: '📍 正在浏览：入园欢迎站 · 欢迎来到中国足球小将十周年主题乐园' },
    { id: 'gacha', x: gachaCfg.x, z: gachaCfg.z, r: 9.0, text: '📍 正在浏览：中央星光抽卡广场 · 抽取小动物与荣耀球星卡' },
    { id: 'stadium_2034', x: stadium2034Cfg.x, z: stadium2034Cfg.z, r: 12.5, text: '📍 正在浏览：2034 杯成长看台 · 翻动立体赛历见证万人主场成长' },
    { id: 'glory_2026', x: 20.2, z: -2.0, r: 12.8, text: '📍 正在浏览：2026 小将的今年荣耀区 · 4月→10月六大高光事件' },
    { id: 'brand_reserved', x: brandCfg.x, z: brandCfg.z, r: 8.2, text: '📍 正在浏览：同行者大道 · 品牌 VI 展区（一砖一年 2017–2026）' },
    { id: 'dream_space', x: dreamCfg.x, z: dreamCfg.z, r: 8.2, text: '📍 正在浏览：全民造梦空间 · 许下中国足球的未来心愿' },
    { id: 'train_north', x: -5.0, z: -23.5, r: 16.5, text: '📍 正在浏览：十年远征列车北环线 · 2017–2025 逐梦里程碑' },
  ];
  let lastRoamZoneId = '';
  let roamZoneToastTimer = 0;

  function handleAlightFromTrain() {
    const target = expeditionRailway.getAlightTarget?.();
    expeditionRailway.alightTrain?.(activeChar);
    if (target) {
      activeChar.setPosition(target.x, target.z);
      if (target.stageId) {
        const stg = registry.stages.get(target.stageId);
        if (stg) {
          stg.triggerBuild?.();
          playerStore.markStageVisited(target.stageId);
          alightFocusTarget.set(stg.cx ?? target.x, 0.45, stg.cz ?? target.z);
          alightFocusTimer = 1.65;
          activeChar.faceTowards((stg.cx ?? target.x) - target.x, (stg.cz ?? target.z) - target.z);
        }
      }
    }
    rideYawOffset = 0;
    ridePitchOffset = -0.08;
    fxParticles.burst(activeChar.position.x, 1.0, activeChar.position.z, 16);
    sfx.pop?.(2);
  }

  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

    keys.add(e.code);
    if (e.code === 'Escape') {
      if (parkFlyover.isActive()) { parkFlyover.skip(); return; }
      if (expeditionRailway.isRiding?.()) { handleAlightFromTrain(); return; }
      if (topTools.isPanelOpen()) { topTools.setPanelOpen(false); return; }
      if (overviewMode) { setOverviewMode(false); return; }
      if (inspectingGacha) {
        if (gachaUI.isOverlayOpen()) gachaUI.closePackOverlay();
        else exitGachaCloseup();
        return;
      }
    }
    if (parkFlyover.isActive() && e.code === 'Space') {
      e.preventDefault();
      parkFlyover.skip();
      return;
    }
    if (appState === 'roam' && !e.repeat && e.code === 'KeyF') {
      if (expeditionRailway.isRiding?.()) {
        e.preventDefault();
        handleAlightFromTrain();
        return;
      }
      if (canRoam()) {
        const nearSt = expeditionRailway.getNearestStation?.(activeChar.position, 8.2);
        const tp = expeditionRailway.getTrainPose?.();
        const nearTrain = tp?.pos && Math.hypot(activeChar.position.x - tp.pos.x, activeChar.position.z - tp.pos.z) < 7.5;
        if (nearSt || nearTrain) {
          e.preventDefault();
          expeditionRailway.boardTrain?.(activeChar, nearSt ? nearSt.idx : -1);
          rideYawOffset = 0;
          ridePitchOffset = -0.08;
          hasMoveTarget = false;
          suspendDribble();
          sfx.pop?.(3);
          return;
        }
      }
    }
    if (appState === 'roam' && expeditionRailway.isRiding?.() && e.code === 'Space') {
      e.preventDefault();
      handleAlightFromTrain();
      return;
    }
    if (appState === 'tutorial' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      closeTutorial();
      return;
    }
    if (appState === 'roam' && !e.repeat) {
      // M 键：一键切换全景大俯瞰视图
      if (e.code === 'KeyM') {
        e.preventDefault();
        setOverviewMode();
        return;
      }
      // Space 或 B 键：一键切换「走路 ↔ 带球跑追球」姿态！
      if (e.code === 'Space' || e.code === 'KeyB') {
        e.preventDefault();
        handleToggleDribble();
      } else if (e.code === 'KeyC') {
        // C 键：一键在「吕孟洋」与「红衣小将新角色」之间切换操控！
        e.preventDefault();
        handleSwapCharacter();
      }
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    syncCameraProjection(appState === 'cover' || appState === 'checking' ? 'cover' : 'roam');
  });

  // ==================== 实机 QA 多状态自动校验钩子 (?qa=...) ====================
  const qaMode = new URLSearchParams(window.location.search).get('qa');
  let qaFreeze = false;
  if (qaMode && qaMode !== 'cover') {
    const { runQAHarness } = await import('./qa/qaHarness.js');
    const qaRes = await runQAHarness(qaMode, {
      scene, camera, cover, paper, setGroundTurfBlend, setHubWorldVisible,
      parkSceneryRoot, world, playableRoster, lyu, redPlayer,
      spawnPos, camRig, allStageEntries, anniversaryBackdrops,
      stages, cfgs, bagUI, miniMap, topTools, gachaUI,
      portalBootIntro, dribbleSystem, playerStore, tutorialEl,
      MAP_LIMIT_X, MAP_LIMIT_Z, walkRadius,
      enterGachaCloseup, fitItalyCamera, syncCameraProjection, applyCameraTransform,
      f3Debug,
      openStarterPicker: (opts) => openStarterPickerRef?.(opts),
      getState: () => ({ appState, tutorialShown, overviewMode, cameraMode, activeChar, companionChar }),
      setState: (patch) => {
        if ('appState' in patch) appState = patch.appState;
        if ('tutorialShown' in patch) tutorialShown = patch.tutorialShown;
        if ('overviewMode' in patch) overviewMode = patch.overviewMode;
        if ('cameraMode' in patch) cameraMode = patch.cameraMode;
        if ('activeChar' in patch) activeChar = patch.activeChar;
        if ('companionChar' in patch) companionChar = patch.companionChar;
      },
    });
    qaFreeze = !!qaRes?.qaFreeze;
  }

  if ((qaMode === 'hub_plaza' || qaMode === 'hall_plaza') && canRoam()) dribbleSystem.enable(activeChar);
  syncCameraProjection(appState === 'cover' ? 'cover' : 'roam');
  applyCameraTransform();
  if (qaMode && qaMode !== 'cover') {
    worldLabels.update(activeChar.position);
    renderer.render(scene, camera);
  }

  // ==================== 主渲染循环 ====================
  let lastNow = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    if (qaFreeze) {
      world.setCamYaw(THREE.MathUtils.degToRad(camRig.curYaw));
      miniMap.update(1.42);
      syncCameraProjection('roam');
      applyCameraTransform();
      worldLabels.update(activeChar.position);
      f3Debug.update();
      renderer.render(scene, camera);
      return;
    }
    const elapsed = Math.max(0.001, (now - lastNow) / 1000);
    const dt = Math.min(0.05, elapsed);
    lastNow = now;

    cover.update(dt);
    const camYawRad = THREE.MathUtils.degToRad(camRig.curYaw);
    world.setCamYaw(camYawRad);

    // 1. 勾选框红勾描画阶段（0.32s）
    if (appState === 'checking') {
      stateTimer += dt;
      const p = Math.min(1, stateTimer / 0.26);
      cover.setCheckProgress(p);
      if (stateTimer >= 0.34) {
        appState = 'tilting';
        stateTimer = 0;
        world.setStandeesVisible(true);
        playableRoster.forEach((ch, idx) => {
          const sp = initialSpawns.get(ch);
          ch.root.visible = true;
          ch.setPosition(sp.x, sp.z);
          ch.heading = THREE.MathUtils.degToRad(-32 - idx * 6);
          ch.targetHeading = ch.heading;
          ch.playGesture(idx === 0 ? 'hello' : 'wave', 2.4 + idx * 0.15);
        });
        sfx.boing(1);
      }
    }

    // 2. 1.2s 正俯视 → 2.5D 斜视角（Pitch 52° / Yaw -32°）平滑切入 + 封面淡出揭示中央抽卡广场 + 小将阵容弹性跳出！
    if (appState === 'tilting') {
      stateTimer += dt;
      const u = Math.min(1, stateTimer / 1.2);
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

      // 封面平滑淡出，让出中心 (0, 0) 给中央球星抽卡孵化台！
      cover.setFade(Math.max(0, 1 - ease * 1.45));
      setGroundTurfBlend(paper, ease);
      if (!hubWorldRevealed && u > 0.14) {
        setHubWorldVisible(true);
        parkSceneryRoot.revealAllProps?.(true);
        // 核心地标常驻展开，十周年车站大事记保持「到站后交互展开」的清爽秩序
        const coreAlwaysBuilt = new Set([
          'entrance', 'gacha', 'expedition', 'stadium_2034', 'cup2034',
          'brand_reserved', 'dream_space', 'locker',
        ]);
        for (const { cfg, inst } of allStageEntries) {
          if (!coreAlwaysBuilt.has(cfg.id)) continue;
          if (inst === stadium2034Scene) stadium2034Scene.forceBuilt(2026);
          else inst.forceBuilt?.();
        }
        anniversaryBackdrops.forEach((b) => b.forceBuilt());
      }

      const defCam = manifest.defaultCamera || { pitchDeg: 52, yawDeg: -32, zoom: 1.06 };
      camRig.curPitch = THREE.MathUtils.lerp(90, defCam.pitchDeg, ease);
      camRig.curYaw = THREE.MathUtils.lerp(0, defCam.yawDeg, ease);
      camRig.curZoom = THREE.MathUtils.lerp(1.0, defCam.zoom ?? 1.06, ease);
      // 刚进门聚焦南门与选人广场，并隐约望见远处中央抽卡塔一角（不一眼看穿全图）
      camRig.curTarget.set(
        THREE.MathUtils.lerp(0, spawnPos.x + 0.8, ease),
        THREE.MathUtils.lerp(0, 0.45, ease),
        THREE.MathUtils.lerp(-0.35, spawnPos.z - 1.4, ease)
      );
      camRig.goalPitch = defCam.pitchDeg;
      camRig.goalYaw = defCam.yawDeg;
      camRig.goalZoom = defCam.zoom ?? 1.06;
      camRig.goalTarget.copy(camRig.curTarget);

      playableRoster.forEach((ch, idx) => {
        const popU = THREE.MathUtils.clamp((stateTimer - 0.10 - idx * 0.06) / 0.68, 0, 1);
        const elastic = popU <= 0 ? 0 : (popU >= 1 ? 1 : Math.pow(2, -8 * popU) * Math.sin((popU * 9 - 0.75) * 2.094) + 1);
        ch.visibleScale = Math.max(0.001, elastic);
        ch.body.position.y = Math.sin(popU * Math.PI) * 0.72;
      });

      syncCameraProjection('roam');
      applyCameraTransform();

      if (u >= 1) {
        cover.setFade(0);
        playableRoster.forEach((ch) => { ch.visibleScale = 1; });
        if (!tutorialShown) {
          tutorialShown = true;
          appState = 'tutorial';
          tutorialEl.classList.add('visible');
          tutorialEl.setAttribute('aria-hidden', 'false');
        } else {
          appState = 'roam';
          bagUI.setVisible(true);
          miniMap.setVisible(true);
        }
      }
    }

    // 3. 漫游移动与带球跑追球物理控制
    let moving = false;
    let speedNorm = 0;

    if (claimDoorDelay >= 0) {
      claimDoorDelay -= dt;
      if (claimDoorDelay < 0) {
        const jPos = lockerScene.jerseyWorldPos.clone().project(camera);
        const sx = (jPos.x * 0.5 + 0.5) * window.innerWidth;
        const sy = (-jPos.y * 0.5 + 0.5) * window.innerHeight;
        lockerScene.consumeCabinetJersey();
        bagUI.playJerseyShowcase({
          startScreenX: sx,
          startScreenY: sy,
          onComplete() {
            claimingJersey = false;
            activeChar.faceTowards(-0.53, 0.85);
            activeChar.playGesture('hello', 1.5);
          },
        });
      }
    }

    const roamReady = canRoam();
    if (roamReady && dribbleEnabled && !pendingLockerOpen) {
      if (!dribbleSystem.active) dribbleSystem.enable(activeChar);
    } else if (dribbleSystem.active) {
      suspendDribble();
    }

    if (roamReady) {
      let kx = 0, kz = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) kz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) kz += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) kx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) kx += 1;

      const hasKeyInput = kx !== 0 || kz !== 0;
      let wantDir = null;
      let hasInput = false;
      let distToFinal = 99;

      if (hasKeyInput) {
        hasMoveTarget = false;
        pendingLockerOpen = false;
        if (cameraMode === 'first_person') {
          const fx = Math.sin(fpYaw), fz = Math.cos(fpYaw);
          const rx = -Math.cos(fpYaw), rz = Math.sin(fpYaw);
          const wx = rx * kx - fx * kz;
          const wz = rz * kx - fz * kz;
          wantDir = new THREE.Vector3(wx, 0, wz).normalize();
        } else {
          wantDir = new THREE.Vector3(kx, 0, kz).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), camYawRad);
        }
        hasInput = true;
      } else if (hasMoveTarget) {
        const dx = moveTarget.x - activeChar.position.x;
        const dz = moveTarget.z - activeChar.position.z;
        const dist = Math.hypot(dx, dz);
        distToFinal = dist;
        if (dist > 0.08) {
          wantDir = new THREE.Vector3(dx / dist, 0, dz / dist);
          hasInput = true;
        } else {
          hasMoveTarget = false;
        }
      }

      const drStep = dribbleSystem.step({
        dt,
        char: activeChar,
        world,
        wantDir,
        hasInput,
        distToFinalTarget: distToFinal,
        mapLimitX: MAP_LIMIT_X,
        mapLimitZ: MAP_LIMIT_Z,
        mapRadius: walkRadius,
      });

      if (drStep.handled) {
        moving = drStep.moving;
        speedNorm = drStep.speedNorm;
      } else if (hasInput && wantDir) {
        const maxSpd = 3.85;
        const slow = hasKeyInput ? 1.0 : Math.min(1, distToFinal / 0.65);
        const step = hasKeyInput ? maxSpd * dt : Math.min(distToFinal, maxSpd * (0.4 + 0.6 * slow) * dt);
        const prevX = activeChar.position.x, prevZ = activeChar.position.z;
        activeChar.position.x = THREE.MathUtils.clamp(prevX + wantDir.x * step, -MAP_LIMIT_X, MAP_LIMIT_X);
        activeChar.position.z = THREE.MathUtils.clamp(prevZ + wantDir.z * step, -MAP_LIMIT_Z, MAP_LIMIT_Z);
        const rNow = Math.hypot(activeChar.position.x, activeChar.position.z);
        if (rNow > walkRadius) {
          const s = walkRadius / rNow;
          activeChar.position.x *= s;
          activeChar.position.z *= s;
        }
        world.resolve(activeChar.position, 0.32);
        const moved = Math.hypot(activeChar.position.x - prevX, activeChar.position.z - prevZ);
        if (moved > 0.0008) {
          moving = true;
          speedNorm = hasKeyInput ? moved / (maxSpd * dt) : slow;
          activeChar.faceTowards(wantDir.x, wantDir.z);
          if (world.stepFootprints(activeChar.position, activeChar.heading, moved, activeChar.footprintKind, 0.34)) {
            sfx.step();
          }
        }
      }

      // 检测是否已走到球衣柜门前站位点
      if (pendingLockerOpen) {
        const front = lockerScene.lockerFrontSpot;
        if (Math.hypot(activeChar.position.x - front.x, activeChar.position.z - front.z) < 0.30) {
          pendingLockerOpen = false;
          hasMoveTarget = false;
          moving = false;
          activeChar.faceTowards(0, -1);
          activeChar.playGesture('wave', 1.1);
          const res = lockerScene.openOrToggleDoorNear();
          if (res === 'claim_jersey') {
            claimingJersey = true;
            claimDoorDelay = 0.36;
          }
        }
      }

      // 统一检测全部 6 大场景的「到场自动触发生长 (0→1)」与「离开自动收起 (1→0)」！
      for (const { cfg, inst } of allStageEntries) {
        const d = Math.hypot(activeChar.position.x - inst.cx, activeChar.position.z - inst.cz);
        const trigR = cfg.triggerRadius || 3.65;
        const colR = cfg.collapseRadius || ((cfg.focusRadius || 5.2) + 1.4);

        if (d < trigR && (inst.state === 'dormant' || inst.state === 'collapsing')) {
          const wasDormant = inst.state === 'dormant';
          inst.triggerBuild();
          fxParticles.burst(inst.cx, 1.2, inst.cz, 20);
          playerStore.markStageVisited(cfg.id);
          if (wasDormant && !hasKeyInput && !dribbleSystem.charging && !pendingLockerOpen) {
            const sp = inst.standSpot;
            moveTarget.copy(sp);
            hasMoveTarget = true;
          }
        } else if (cfg.collapsible && d > colR && (inst.state === 'ready' || inst.state === 'building')) {
          inst.triggerCollapse();
        }
      }

      if (moving) {
        presenceService.recordLocalStep(dt, activeChar.position.x, activeChar.position.z, dribbleSystem.active ? 'dribble' : 'walk');
      }
    }

    // 4. 非主控伙伴们自然散步与靠近招手互动
    for (const ch of playableRoster) {
      const st = companionStates.get(ch);
      if (!st) continue;
      st.moving = false;
      st.speedNorm = 0;
      if (ch === activeChar || appState !== 'roam' || !ch.root.visible || starterPicker.isActive()) continue;

      st.greetCooldown = Math.max(0, st.greetCooldown - dt);
      const distBetween = Math.hypot(
        activeChar.position.x - ch.position.x,
        activeChar.position.z - ch.position.z
      );
      if (distBetween < 2.6) {
        st.goal = null;
        ch.faceTowards(
          activeChar.position.x - ch.position.x,
          activeChar.position.z - ch.position.z
        );
        if (st.greetCooldown <= 0 && !ch.gesture) {
          ch.playGesture('hello', 1.8);
          st.greetCooldown = 5.0;
        }
        if (distBetween < 0.72 && distBetween > 1e-4) {
          const push = (0.72 - distBetween) * 0.5;
          const nx = (ch.position.x - activeChar.position.x) / distBetween;
          const nz = (ch.position.z - activeChar.position.z) / distBetween;
          ch.position.x += nx * push;
          ch.position.z += nz * push;
        }
      } else {
        st.wanderTimer -= dt;
        if (st.wanderTimer <= 0 && !st.goal) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 0.8 + Math.random() * 1.25;
          st.goal = new THREE.Vector3(
            THREE.MathUtils.clamp(st.anchor.x + Math.cos(ang) * rad, -MAP_LIMIT_X + 1, MAP_LIMIT_X - 1),
            0,
            THREE.MathUtils.clamp(st.anchor.z + Math.sin(ang) * rad, -MAP_LIMIT_Z + 1, MAP_LIMIT_Z - 1)
          );
        }
        if (st.goal) {
          const cdx = st.goal.x - ch.position.x;
          const cdz = st.goal.z - ch.position.z;
          const cd = Math.hypot(cdx, cdz);
          if (cd > 0.10) {
            const cSpd = 1.75;
            const prevCx = ch.position.x, prevCz = ch.position.z;
            ch.position.x += (cdx / cd) * Math.min(cd, cSpd * dt);
            ch.position.z += (cdz / cd) * Math.min(cd, cSpd * dt);
            world.resolve(ch.position, 0.32);
            const cMoved = Math.hypot(ch.position.x - prevCx, ch.position.z - prevCz);
            if (cMoved > 0.0006) {
              st.moving = true;
              st.speedNorm = 0.52;
              ch.faceTowards(cdx, cdz);
              world.stepFootprints(ch.position, ch.heading, cMoved, ch.footprintKind, 0.36);
            } else {
              st.goal = null;
              st.wanderTimer = 2.8 + Math.random() * 2.5;
            }
          } else {
            st.goal = null;
            st.wanderTimer = 2.8 + Math.random() * 2.5;
          }
        }
      }
    }

    // 检测踢出的自由足球是否命中中央扭蛋塔小球门或清华园铜铃彩蛋
    if (dribbleSystem.projectiles && dribbleSystem.projectiles.length) {
      const gGoal = gachaScene.getGoalTargetWorld();
      const tBell = tsinghuaScene.getBellWorldPos?.();
      for (const shot of dribbleSystem.projectiles) {
        if (!shot.group.visible) {
          shot._hitGacha = false;
          shot._hitBell = false;
          continue;
        }
        if (!shot._hitGacha && Math.hypot(shot.pos.x - gGoal.x, shot.pos.z - gGoal.z) < gGoal.r) {
          shot._hitGacha = true;
          shot.group.visible = false;
          gachaScene.triggerShootSpin();
        }
        if (tBell && !shot._hitBell && Math.hypot(shot.pos.x - tBell.x, shot.pos.z - tBell.z) < 2.2) {
          shot._hitBell = true;
          tsinghuaScene.ringBell?.();
        }
      }
    }

    // 5. 更新全部场景与角色动画（含 3 处球衣变身站检测）
    const readyOutfitStation = appState === 'roam' ? outfitShow.readyStation(activeChar) : null;
    if (readyOutfitStation) {
      hasMoveTarget = false;
      outfitShow.start(readyOutfitStation, activeChar, THREE.MathUtils.degToRad(camRig.curYaw));
    }
    const outfitCam = outfitShow.update(dt, now * 0.001, appState === 'roam', Math.min(0.12, elapsed));
    const expeditionCam = expeditionRailway.update(dt, appState === 'roam' ? activeChar : null);
    parkSceneryRoot.updateProps?.(dt);
    fxParticles.update(dt);
    trainRidingNow = Boolean(appState === 'roam' && expeditionRailway.isRiding?.());
    if (trainRidingNow) {
      const rPos = expeditionRailway.getTrainRiderWorldPos?.();
      if (rPos) {
        activeChar.position.x = rPos.x;
        activeChar.position.z = rPos.z;
      }
      hasMoveTarget = false;
      moving = false;
      speedNorm = 0;
    }
    // 底部 F 键上车 / 下车悬浮提示
    if (appState === 'roam' && !overviewMode && !inspectingGacha && !gachaUI.isOverlayOpen() && !parkFlyover.isActive() && !portalBootIntro.isActive()) {
      if (trainRidingNow) {
        trainFPrompt.textContent = '🚂 拖拽画面 360° 自由观景 · 按 F / Esc 键在当前站下车';
        trainFPrompt.style.display = 'inline-flex';
      } else if (canRoam()) {
        const nearSt = expeditionRailway.getNearestStation?.(activeChar.position, 8.2);
        const tp = expeditionRailway.getTrainPose?.();
        const nearTrain = tp?.pos && Math.hypot(activeChar.position.x - tp.pos.x, activeChar.position.z - tp.pos.z) < 7.5;
        if (nearSt || nearTrain) {
          const stDef = nearSt?.st?.def;
          trainFPrompt.textContent = stDef
            ? `🚂 ${stDef.title}站 · 按 F 键乘坐十周年远征列车`
            : '🚂 按 F 键乘坐十周年远征列车';
          trainFPrompt.style.display = 'inline-flex';
        } else {
          trainFPrompt.style.display = 'none';
        }
      } else {
        trainFPrompt.style.display = 'none';
      }
    } else {
      trainFPrompt.style.display = 'none';
    }
    // 自由漫游区域提示条更新
    if (canRoam() && !trainRidingNow && !overviewMode && !inspectingGacha && !parkFlyover.isActive() && !portalBootIntro.isActive()) {
      let curZ = null;
      for (const zDef of ROAM_ZONE_HINTS) {
        if (Math.hypot(activeChar.position.x - zDef.x, activeChar.position.z - zDef.z) < zDef.r) {
          curZ = zDef;
          break;
        }
      }
      if (curZ && curZ.id !== lastRoamZoneId) {
        lastRoamZoneId = curZ.id;
        roamZoneToast.textContent = curZ.text;
        roamZoneToast.style.opacity = '1';
        roamZoneToast.style.transform = 'translateX(-50%) translateY(0)';
        roamZoneToastTimer = 3.6;
      } else if (!curZ) {
        lastRoamZoneId = '';
      }
      if (roamZoneToastTimer > 0) {
        roamZoneToastTimer -= dt;
        if (roamZoneToastTimer <= 0) {
          roamZoneToast.style.opacity = '0';
          roamZoneToast.style.transform = 'translateX(-50%) translateY(-6px)';
        }
      }
    } else {
      roamZoneToast.style.opacity = '0';
    }
    if (appState === 'roam') {
      activeChar.root.visible = cameraMode !== 'first_person' || overviewMode || inspectingGacha;
    }
    const italyFlipCam = italyFlipScene.update(Math.min(0.12, elapsed), appState === 'roam' ? activeChar : null);
    gachaScene.update(dt, activeChar);
    const shotCam = pitchScene.update(dt, activeChar);
    const nearLocker = Math.hypot(activeChar.position.x - lockerScene.cx, activeChar.position.z - lockerScene.cz) < (lockerCfg.focusRadius || 5.2);
    lockerScene.update(dt, nearLocker);
    for (const inst of modularInteractives) {
      inst.update(dt, appState === 'roam' ? activeChar : null);
    }

    // 同步左上角手绘小地图与右上角全景俯瞰/光效调节按钮显隐
    const pickingNow = starterPicker.isActive();
    const showTopTools = appState === 'roam' && !pickingNow && !gachaUI.isOverlayOpen() && !portalBootIntro.isActive() && !parkFlyover.isActive();
    topTools.setVisible(showTopTools);
    const showMiniMap = appState === 'roam' && !pickingNow && !overviewMode && !inspectingGacha && !expeditionRailway.tourActive && !gachaUI.isOverlayOpen();
    miniMap.setVisible(showMiniMap);
    if (showMiniMap) miniMap.update(now * 0.001);

    if (pitchScene.state === 'shooting') {
      moving = pitchScene.kickerWalking;
      speedNorm = moving ? 1.0 : 0;
    }

    const yawRadNow = THREE.MathUtils.degToRad(camRig.curYaw);
    if (activeChar.root.visible) {
      activeChar.update(dt, moving, speedNorm, yawRadNow, dribbleSystem.active && pitchScene.state !== 'shooting');
    }
    for (const ch of playableRoster) {
      if (ch !== activeChar && ch.root.visible) {
        const st = companionStates.get(ch);
        ch.update(dt, st?.moving ?? false, st?.speedNorm ?? 0, yawRadNow, false);
      }
    }
    world.update(dt, activeChar.root.visible ? activeChar.position : null);

    if (rippleMesh.visible) {
      rippleAge += dt;
      const p = rippleAge / 0.46;
      if (p >= 1) {
        rippleMesh.visible = false;
      } else {
        const s = 0.35 + p * 0.95;
        rippleMesh.scale.set(s, s, 1);
        rippleMesh.material.opacity = (1 - p) * 0.72;
      }
    }

    // 6. 相机目标与专属场景视角微调（支持开屏导览 / 南门选人 / 射门追拍 / 意大利空翻剧情 / 十年大事记低视角扫镜 / 抽卡机放大特写 / 自由探索 Q/E 旋转 / 常规 52° 漫游）
    const flyCam = parkFlyover.update(dt);
    const pickerCam = starterPicker.update(dt);
    if (overviewMode) {
      if (keys.has('KeyQ')) freeYaw += 58 * dt;
      if (keys.has('KeyE')) freeYaw -= 58 * dt;
    }
    if (appState === 'roam' || appState === 'tutorial') {
      let damp = 5.5;
      if (alightFocusTimer > 0) {
        alightFocusTimer = Math.max(0, alightFocusTimer - dt);
      }
      if (pickerCam) {
        camRig.goalPitch = pickerCam.pitchDeg;
        camRig.goalYaw = pickerCam.yawDeg;
        camRig.goalZoom = pickerCam.zoom;
        camRig.goalTarget.copy(pickerCam.target);
        damp = pickerCam.damp || 5.2;
      } else if (flyCam) {
        camRig.goalPitch = flyCam.pitch;
        camRig.goalYaw = flyCam.yaw;
        camRig.goalZoom = flyCam.zoom;
        camRig.goalTarget.copy(flyCam.target);
        damp = 4.2;
      } else if (alightFocusTimer > 0 && appState === 'roam' && !overviewMode && !inspectingGacha) {
        camRig.goalPitch = 45;
        camRig.goalYaw = -28;
        camRig.goalZoom = 0.88;
        camRig.goalTarget.lerpVectors(
          new THREE.Vector3(activeChar.position.x, 0.45, activeChar.position.z),
          alightFocusTarget,
          0.62
        );
        damp = 4.6;
      } else if (outfitCam) {
        camRig.goalPitch = outfitCam.pitchDeg;
        camRig.goalYaw = outfitCam.yawDeg;
        camRig.goalZoom = outfitCam.zoom;
        camRig.goalTarget.copy(outfitCam.target);
        damp = outfitCam.damp || 8.0;
      } else if (shotCam) {
        camRig.goalPitch = shotCam.pitchDeg;
        camRig.goalYaw = shotCam.yawDeg;
        camRig.goalZoom = shotCam.zoom;
        camRig.goalTarget.copy(shotCam.target);
        damp = shotCam.damp || 6.0;
      } else if (italyFlipCam && !overviewMode && !inspectingGacha && !expeditionCam) {
        camRig.goalPitch = italyFlipCam.pitchDeg;
        camRig.goalYaw = italyFlipCam.yawDeg;
        camRig.goalZoom = fitItalyCamera(italyFlipCam.zoom);
        camRig.goalTarget.copy(italyFlipCam.target);
        damp = italyFlipCam.damp || 5.2;
      } else if (expeditionCam) {
        camRig.goalPitch = expeditionCam.pitchDeg;
        camRig.goalYaw = expeditionCam.yawDeg;
        camRig.goalZoom = expeditionCam.zoom;
        camRig.goalTarget.copy(expeditionCam.target);
        damp = expeditionCam.damp || 5.5;
      } else if (overviewMode) {
        camRig.goalPitch = freePitch;
        camRig.goalYaw = freeYaw;
        camRig.goalZoom = overviewZoom;
        camRig.goalTarget.set(overviewTarget.x, 0.45, overviewTarget.z);
        damp = 6.2;
      } else if (inspectingGacha) {
        const ccam = gachaScene.getCloseupCamera({ zoomMul: gachaZoomMul, pitchOffsetDeg: gachaPitchOffset });
        camRig.goalPitch = ccam.pitchDeg;
        camRig.goalYaw = ccam.yawDeg;
        camRig.goalZoom = ccam.zoom;
        camRig.goalTarget.copy(ccam.target);
        damp = ccam.damp || 6.5;
      } else if (appState === 'roam') {
        let activeStageEntry = null;
        let bestDist = Infinity;
        for (const entry of allStageEntries) {
          const { cfg, inst } = entry;
          if (inst.state === 'dormant' || inst.state === 'collapsing') continue;
          const d = Math.hypot(activeChar.position.x - inst.cx, activeChar.position.z - inst.cz);
          if (d < (cfg.focusRadius || 5.2) && d < bestDist) {
            bestDist = d;
            activeStageEntry = entry;
          }
        }

        if (activeStageEntry) {
          const { cfg, inst } = activeStageEntry;
          camRig.goalPitch = cfg.cam.pitchDeg;
          camRig.goalYaw = cfg.cam.yawDeg;
          camRig.goalZoom = cfg.id === 'italy_flip' ? fitItalyCamera(cfg.cam.zoom) : cfg.cam.zoom;
          camRig.goalTarget.lerpVectors(
            new THREE.Vector3(activeChar.position.x, 0.45, activeChar.position.z),
            inst.focusTarget,
            cfg.cam.blend ?? 0.64
          );
          damp = 3.8;
        } else {
          // 靠近已展开的远征铁路站台时轻微放低视角增强微缩模型沉浸感
          let nearAnyStation = false;
          for (const st of expeditionRailway.stations) {
            if (st.built && Math.hypot(activeChar.position.x - st.areaX, activeChar.position.z - st.areaZ) < 6.0) {
              nearAnyStation = true;
              break;
            }
          }
          camRig.goalPitch = nearAnyStation ? 44 : manifest.defaultCamera.pitchDeg;
          camRig.goalYaw = manifest.defaultCamera.yawDeg;
          camRig.goalZoom = nearAnyStation ? 1.04 : manifest.defaultCamera.zoom;
          if (dribbleSystem.active) {
            camRig.goalTarget.set(
              THREE.MathUtils.lerp(activeChar.position.x, dribbleSystem.pos.x, 0.18),
              0.45,
              THREE.MathUtils.lerp(activeChar.position.z, dribbleSystem.pos.z, 0.18)
            );
          } else {
            camRig.goalTarget.set(activeChar.position.x, 0.45, activeChar.position.z);
          }
          damp = 8.2;
        }
      }

      camRig.curPitch = THREE.MathUtils.damp(camRig.curPitch, camRig.goalPitch, damp, dt);
      camRig.curYaw = THREE.MathUtils.damp(camRig.curYaw, camRig.goalYaw, damp, dt);
      camRig.curZoom = THREE.MathUtils.damp(camRig.curZoom, camRig.goalZoom, damp, dt);
      camRig.curTarget.x = THREE.MathUtils.damp(camRig.curTarget.x, camRig.goalTarget.x, damp, dt);
      camRig.curTarget.y = THREE.MathUtils.damp(camRig.curTarget.y, camRig.goalTarget.y, damp, dt);
      camRig.curTarget.z = THREE.MathUtils.damp(camRig.curTarget.z, camRig.goalTarget.z, damp, dt);

      syncCameraProjection('roam');
      applyCameraTransform();

      // 第一视角 & 乘车观景 3D 透视视角同步
      const activeCam = getActiveCamera();
      if (activeCam === perspCam) {
        if (cameraMode === 'first_person' && !trainRidingNow) {
          const cy = Math.cos(fpPitch);
          const fx = Math.sin(fpYaw) * cy;
          const fy = Math.sin(fpPitch);
          const fz = Math.cos(fpYaw) * cy;
          perspCam.position.set(activeChar.position.x + Math.sin(fpYaw) * 0.12, 1.38, activeChar.position.z + Math.cos(fpYaw) * 0.12);
          perspCam.lookAt(
            perspCam.position.x + fx * 12.0,
            perspCam.position.y + fy * 12.0,
            perspCam.position.z + fz * 12.0
          );
        } else if (cameraMode === 'train_ride' || trainRidingNow) {
          const tp = expeditionRailway.getTrainPose?.();
          if (tp?.pos) {
            const baseYaw = Math.atan2(tp.tangent.x, tp.tangent.z);
            const lookYaw = baseYaw + rideYawOffset;
            const cy = Math.cos(ridePitchOffset);
            const lx = Math.sin(lookYaw) * cy;
            const ly = Math.sin(ridePitchOffset);
            const lz = Math.cos(lookYaw) * cy;
            perspCam.position.set(tp.pos.x - tp.tangent.x * 1.2, 2.25, tp.pos.z - tp.tangent.z * 1.2);
            perspCam.lookAt(
              perspCam.position.x + lx * 14.0,
              perspCam.position.y + ly * 14.0,
              perspCam.position.z + lz * 14.0
            );
          }
        }
      }
      worldLabels.update(activeChar.position);
      italyFlipScene.celebration.shake(activeCam);
    } else if (appState === 'cover' || appState === 'checking') {
      syncCameraProjection('cover');
      applyCameraTransform();
      worldLabels.update(activeChar.position);
    }

    f3Debug.update();
    renderer.render(scene, getActiveCamera());
  }

  window.__LR_BOOT_DONE__ = true;
  requestAnimationFrame(animate);
}

boot().catch((err) => {
  window.__LR_BOOT_ERROR__ = String(err?.stack || err);
  console.error('BOOT_ERROR:', err);
});
