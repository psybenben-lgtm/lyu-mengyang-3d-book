import './style.css';
import * as THREE from 'three';
import { createPaperGround, setGroundTurfBlend, setGroundBayEnabled, setGroundBayParams } from './paper.js';
import { bayWobbleOffset } from './water/stylizedWaterCore.js';
import { Lyu, SkinnedMascotCharacter, RiggedMascotNpc } from './character.js';
import { World } from './world.js';
import { Cover } from './cover.js';
import { createStageSuite } from './scenes/stageRegistry.js';
import { mountScaleDebugOverlay } from './scenes/clayHelpers.js';
import { buildDistrictGrounds } from './scenes/districtGrounds.js';
import { buildParkScenery } from './scenes/parkScenery.js';
import { buildPlazaPerimeterProps } from './scenes/plazaPerimeterProps.js';
import { buildNorthExpeditionRailway } from './scenes/northExpeditionRail.js';
import { createPortalBootIntro } from './ui/portalBootIntro.js';
import { DribbleSystem } from './dribbleSystem.js';
import { createGroundPressInput } from './groundPressInput.js';
import { buildSpecialTextureMap } from './doodleArt.js';
import { crayonGrain, roughLine, subdivide, canvasTexture } from './textures.js';
import { initAudio, setSound, soundOn, sfx, syncMusicContext, setAudioHidden, getAudioDebugState } from './audio.js';
import { loadManifest } from './config/bookManifest.js';
import { ACTIVE_FONT_PRESET } from './config/fontTheme.js';
import { playerStore } from './services/playerStore.js';
import { presenceService } from './services/presenceService.js';
import { mountDevStudioIfEnabled } from './studio/studioToggle.js';
import { HomeIslandScene } from './home/homeIslandScene.js';
import { clayMat, roundedBoxGeo, makeSignTex } from './scenes/clayHelpers.js';
import { createCurtainTransition } from './ui/curtainTransition.js';
import { createBagAndShowcaseUI } from './ui/bagAndShowcase.js';
import { createGachaSystemUI } from './ui/gachaOverlay.js';
import './ui/gachaNavigation.css';
import { createMiniMapUI } from './ui/miniMap.js';
import { createTourLens, previewBounds } from './parkUI/tourLens.js';
import { createTourPreview } from './parkUI/tourPreview.js';
import { createFirstTour } from './parkUI/firstTour.js';
import { createWorldLabelsUI } from './ui/worldLabels.js';
import { MERCH_CATALOG } from './config/merchCatalog.js';
import { getStoryDialogueUI } from './ui/dialogueBox.js';
import { createTopToolsAndLightingUI } from './ui/lightingControl.js';
import { createLandmarkLight, nearestLandmark } from './parkUI/nearby.js';
import { createStarterPicker } from './ui/starterPicker.js';
import { createSkyAtmosphere } from './skyAtmosphere.js';
import { EventLabels } from './ui/eventLabels.js';
import { exhibitEntries, labelPreviews } from './config/exhibitEntries.js';
import { createExhibitNavUI, ZONE04_ORDER } from './ui/exhibitNav.js';
import { createOnboardingGuide } from './ui/onboardingGuide.js';
import { createExhibitRewardHUD } from './ui/exhibitRewardHUD.js';
import { createQuestCenterUI } from './ui/questCenterUI.js';
import { getExplorationTask, FIRST_TOUR_TASK, ONBOARDING_TASK, CREST_VOTE_TASK } from './services/rewardTasks.js';
import { createClayPostPass } from './scenes/clayPostPass.js';
import { createShareModal } from './ui/shareModal.js';
import { createMailboxModal } from './ui/mailboxModal.js';
import { shareService } from './services/shareService.js';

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
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true, stencil: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#FBFBF9');

  // 正交相机（OrthographicCamera）：支持 90° 正俯视 → 52°/-32° 2.5D 切镜
  const camera = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.5, 360);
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

  const perspCam = new THREE.PerspectiveCamera(28, window.innerWidth / Math.max(1, window.innerHeight), 0.12, 360);
  let cameraMode = 'roam'; // 'roam' | 'first_person' | 'free_explore'
  let boatSailingNow = false;
  let appState = 'cover';
  let inspectingGacha = false;
  let overviewMode = false;
  let boatLookYaw = 0;
  let boatLookPitch = 0;
  let boatDragging = false;
  let boatLastX = 0;
  let boatLastY = 0;
  let fpYaw = THREE.MathUtils.degToRad(-30);
  let fpPitch = -0.06;
  let fpDragging = false;
  let fpLastX = 0;
  let fpLastY = 0;
  let freeYaw = -7;
  let freePitch = 32;
  let freeOrbiting = false;
  let activeSceneDrag = null; // 'cup2034' | null
  let cupDragKey = null;
  let cupDragX = 0;
  let cupDragMoved = 0;
  const isBoatFPCam = () => Boolean(boatSailingNow && seaBayScene?.getSailCamMode?.() === 'fp');
  const getActiveCamera = () => (appState === 'cover' || appState === 'checking' ? camera : perspCam);

  function syncCameraProjection(mode) {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    perspCam.aspect = aspect;
    const isFp = (cameraMode === 'first_person' || isBoatFPCam()) && appState === 'roam' && !overviewMode && !inspectingGacha;
    perspCam.fov = isFp ? 56 : (overviewMode ? 28 : 32);
    perspCam.updateProjectionMatrix();
    const viewH = getBaseViewH(mode) / Math.max(0.10, camRig.curZoom);
    camRig.perspDist = (viewH * 0.5) / Math.tan(THREE.MathUtils.degToRad(perspCam.fov * 0.5));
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

    const isFp = (cameraMode === 'first_person' || isBoatFPCam()) && appState === 'roam' && !overviewMode && !inspectingGacha;
    if (!isFp) {
      perspCam.quaternion.copy(camera.quaternion);
      const pOffset = new THREE.Vector3(0, 0, camRig.perspDist || 52).applyQuaternion(perspCam.quaternion);
      perspCam.position.copy(camRig.curTarget).add(pOffset);
    }
  }

  // 明朗通透且阴影层次分明的四光源手账照明系统（加深真实软影立体感）
  const hemi = new THREE.HemisphereLight(0xFFFDF9, 0xE6D7BE, 1.24);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight(0xFFF6E5, 1.66);
  keyLight.position.set(-16, 32, 22);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -74;
  keyLight.shadow.camera.right = 74;
  keyLight.shadow.camera.top = 74;
  keyLight.shadow.camera.bottom = -74;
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
    seaBay: manifest.seaBay,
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
  // 自由漫游 NPC：老实狗（不加入选将名单，仅在园区漫游态可见）
  const honestDog = new RiggedMascotNpc(scene, { id: 'honest_dog', name: '老实狗', height: 1.22, frontYaw: 0, footprintKind: 'paw' });
  const HONEST_DOG_WAYPOINTS = [
    new THREE.Vector2(5.4, 2.0),
    new THREE.Vector2(8.2, 1.8),
    new THREE.Vector2(9.6, 0.2),
    new THREE.Vector2(7.4, -0.6),
    new THREE.Vector2(6.0, 4.6),
    new THREE.Vector2(4.2, -3.8),
  ];
  honestDog.setPosition(6.8, 2.2);
  honestDog.faceTowards(-0.4, 1.0);
  const honestDogState = {
    goal: null,
    wpIndex: 0,
    wanderTimer: 1.8,
    greetCooldown: 0,
    moving: false,
    speedNorm: 0,
  };
  let isPickerOpenFn = () => false;

  const glyphSample = '中国足球小将十周年探索乐园大事记游园绿茵启航初露锋芒远征巴士星夜坚守首夺金杯留洋远航主场山呼荣耀战旗球星抽卡孵化台叫醒足球小将出发搭档选择就决定是你了进入欢迎回到地图全景俯瞰20172026Click?？·！，';
  const fontTask = ACTIVE_FONT_PRESET === 'rounded'
    ? document.fonts.load('400 64px "975Maru SC"', glyphSample + '直行↑星光抽卡广场左转←2034赛场南门点这里选人换人一位小将出发吧！')
        .catch(() => {})
    : ACTIVE_FONT_PRESET === 'zcool'
    ? Promise.race([
        Promise.all([
          document.fonts.load('400 94px "ZCOOL KuaiLe"', glyphSample),
          document.fonts.load('400 36px "ZCOOL KuaiLe"', glyphSample),
        ]).then(() => document.fonts.ready),
        new Promise(r => setTimeout(r, 1500)),
      ]).catch(() => {})
    : Promise.resolve();

  const lyuTask = lyu.load('./models/lyu.glb');
  const lionTask = lionChar.load('./models/brava-lion.glb');
  const rabbitTask = rabbitChar.load('./models/brava-rabbit.glb');
  const mouseTask = mouseChar.load('./models/miaomiao-mouse.glb');
  const redTask = redPlayer.load('./models/player-v2.glb');
  const honestDogTask = honestDog.load('./models/honest-dog.glb').catch((err) => {
    console.warn('[honest-dog] load failed:', err);
  });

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

  // 注册表：供创作者控制台 (?studio=1 / F2) 实时检索和微调任意层级元素
  const registry = {
    stages: new Map(),
    standees: new Map(),
    decals: new Map(),
    stations: new Map(),
    groundTitles: new Map(),
    sceneryProps: new Map(),
    customProps: new Map(),
  };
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
  let bagUI = null;
  let gachaUI = null;
  let topTools = null;
  let firstTour = null;
  let exhibitRewardHUD = null;
  let questCenterUI = null;

  async function grantExplorationReward(taskId, worldPos = null, customLabel = '') {
    if (!taskId) return false;
    const task = getExplorationTask(taskId);
    const count = task?.reward || 1;
    const res = await playerStore.grantExplorationTask(taskId, count);
    if (!res.granted) return false;
    const sp = worldPos ? projectWorldToScreen(worldPos) : null;
    bagUI?.playTicketGain?.({
      count,
      label: customLabel || task?.shortLabel || '',
      startScreenX: sp?.x,
      startScreenY: sp?.y,
    });
    exhibitRewardHUD?.pulseLit?.(taskId);
    questCenterUI?.refresh?.();
    gachaUI?.syncStatsUI?.();
    topTools?.setQuestBadge?.(playerStore.getClaimableCount());
    return true;
  }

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
    getPlayableRoster: () => playableRoster,
    enterGachaCloseup: () => {
      if (firstTour?.active || gachaUI.isOverlayOpen()) return;
      if (gachaUI.isPlazaVisible()) gachaUI.openPackOverlay();
      else handleQuickJump('gacha');
    },
    openStarterPicker: (opts) => openStarterPickerRef?.(opts),
    onExploreReward: grantExplorationReward,
  });

  const { stages, cfgs, allStageEntries, modularInteractives } = stageSuite;
  const {
    gacha: gachaCfg,
    locker: lockerCfg,
    entrance: entranceCfg,
    stadium_2034: stadium2034Cfg,
    trophy_gallery: trophyCfg,
    brand_reserved: brandCfg,
    dream_space: dreamCfg,
  } = cfgs;
  const {
    gacha: gachaScene,
    locker: lockerScene,
    entrance: entranceScene,
    stadium_2034: stadium2034Scene,
    cup2034: cup2034Scene,
    trophy_gallery: trophyGalleryScene,
    brand_reserved: brandPlazaScene,
    dream_space: dreamSpaceScene,
    recruit: recruitScene,
    star_cup: starCupScene,
    italy_flip: italyFlipScene,
    lamasia_2026: lamasiaScene,
    pitch: pitchScene,
    espanyol_2026: espanyolScene,
    porta_festa: portaFestaScene,
    surf_cup: surfCupScene,
    sea_bay: seaBayScene,
  } = stages;
  const clayPostPass = createClayPostPass({ renderer, scene, stages, keyLight });
  lamasiaScene?.bindActors?.(playableRoster);
  espanyolScene?.bindActors?.(playableRoster);

  const districtGroundsRoot = buildDistrictGrounds(scene, manifest);
  const northRailway = manifest.railway ? buildNorthExpeditionRailway(scene, manifest.railway) : null;
  const parkSceneryRoot = buildParkScenery(scene, northRailway?.trackCurve || null, manifest, {
    stationPositions: [],
  });
  const plazaPerimeterProps = buildPlazaPerimeterProps(scene, {
    onBurstFx: (x, y, z, n) => fxParticles?.burst(x, y, z, n),
  });
  // 在相机变换完成后更新，确保漫游、拍照和 QA 共用同一帧的字牌朝向。
  function cameraForRender() {
    const active = getActiveCamera();
    plazaPerimeterProps.faceBalloons(active);
    if (studioCtrl?.customRoot?.visible) {
      registry.customProps.forEach(group => {
        if (group.visible) group.faceBalloon?.(active);
      });
    }
    return active;
  }
  // 注册双体系【近景交互 / 远景缩略】独立可控条目到 F2 列表最前端
  if (cup2034Scene) {
    cup2034Scene.root?.traverse?.((o) => {
      o.userData.studioRef = { cat: 'sceneryProps', id: 'cup2034_closeup' };
    });
    registry.sceneryProps.set('cup2034_closeup', {
      id: 'cup2034_closeup',
      title: '03 2034杯【近景交互】· 六届赛历',
      group: cup2034Scene.root,
      initX: Math.round((cup2034Scene.cx ?? -15.1) * 100) / 100,
      initZ: Math.round((cup2034Scene.cz ?? 0.3) * 100) / 100,
      initRotDeg: Math.round(-THREE.MathUtils.radToDeg(cup2034Scene.rotY || 0) * 10) / 10,
      initScale: cup2034Scene.scale ?? 0.88,
      syncTransform: (item) => {
        cup2034Scene.cx = item.x ?? cup2034Scene.cx;
        cup2034Scene.cz = item.z ?? cup2034Scene.cz;
        cup2034Scene.rotY = THREE.MathUtils.degToRad(-(item.rotDeg || 0));
        cup2034Scene.scale = item.scale ?? 0.88;
        if (cup2034Scene.root) {
          cup2034Scene.root.position.set(cup2034Scene.cx, 0, cup2034Scene.cz);
          cup2034Scene.root.rotation.y = cup2034Scene.rotY;
          cup2034Scene.root.userData.studioHidden = Boolean(item.hidden);
          cup2034Scene.root.visible = !item.hidden && worldDetailLevel > 0.25;
        }
        if (cup2034Scene.house) {
          cup2034Scene.house.scale.setScalar(cup2034Scene.scale);
        }
        if (cup2034Scene.book?.stand) {
          const bp = cup2034Scene.book.stand.position;
          cup2034Scene.bookCenter = cup2034Scene.toWorld(bp.x, 0, bp.z);
        }
        cup2034Scene.syncColliders?.(cup2034Scene.state === 'ready');
      },
    });
  }
  const ZONE04_IDS = ZONE04_ORDER.map((x) => x.id);
  const ZONE04_THUMB_LABELS = {
    recruit: '04-1【远景缩略】2017 一纸招募',
    star_cup: '04-2【远景缩略】2018 星空杯',
    italy_flip: '04-3【远景缩略】2026 意大利Sigismondi Cup杯',
    lamasia_2026: '04-4【远景缩略】2026 拉玛西亚',
    pitch: '04-5【远景缩略】2026 Brava 点球',
    espanyol_2026: '04-6【远景缩略】2026 西班牙人',
    porta_festa: '04-7【远景缩略】2026 日本双冠',
    surf_cup: '04-8【远景缩略】2026 冲浪杯',
  };
  ZONE04_IDS.forEach((id) => {
    const proxy = stages[id]?.thumbProxy;
    const cfg = cfgs[id];
    if (!proxy) return;
    registry.sceneryProps.set(`thumb_${id}`, {
      id: `thumb_${id}`,
      title: ZONE04_THUMB_LABELS[id] || `04【远景缩略】${id}`,
      group: proxy.root,
      initX: cfg?.x ?? proxy.root.position.x,
      initZ: cfg?.z ?? proxy.root.position.z,
      initRotDeg: cfg?.rotDeg ?? 0,
      initScale: 1.0,
      syncTransform: (item) => {
        proxy.setPosition(item.x, item.z, item.rotDeg);
        proxy.setScale(item.scale ?? 1.0);
        proxy.root.userData.studioHidden = Boolean(item.hidden);
        proxy.setVisibilityFactor(proxy.alpha);
      },
    });
  });
  (districtGroundsRoot?.groundTitleItems || []).forEach((gt) => {
    registry.groundTitles.set(gt.id, gt);
  });
  (districtGroundsRoot?.studioSubProps || []).forEach((sp) => {
    registry.sceneryProps.set(sp.id, sp);
  });
  (parkSceneryRoot?.sceneryItems || []).forEach((sp) => {
    registry.sceneryProps.set(sp.id, sp);
  });
  (plazaPerimeterProps?.sceneryItems || []).forEach((sp) => {
    registry.sceneryProps.set(sp.id, sp);
  });
  (entranceScene?.studioSubProps || []).forEach((sp) => {
    registry.sceneryProps.set(sp.id, sp);
  });
  (gachaScene?.studioSubProps || []).forEach((sp) => {
    registry.sceneryProps.set(sp.id, sp);
  });
  (trophyGalleryScene?.studioSubProps || []).forEach((sp) => {
    registry.sceneryProps.set(sp.id, sp);
  });
  (brandPlazaScene?.studioSubProps || []).forEach((sp) => {
    registry.sceneryProps.set(sp.id, sp);
  });
  (dreamSpaceScene?.studioSubProps || []).forEach((sp) => {
    registry.sceneryProps.set(sp.id, sp);
  });

  // 为全园所有实体 3D 模型（含 InstancedMesh 与 GLB 角色）统一开启柔和阴影投射与接收
  function enableSceneShadows(rootObj) {
    rootObj.traverse((obj) => {
      if ((!obj.isMesh && !obj.isInstancedMesh) || obj === paper || obj.userData?.noShadow) return;
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (!mat || mat.isShaderMaterial || mat.colorWrite === false) return;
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

  // 玩家家园轻量通知条 + 「我的小将家园」3D 虚拟入口拱门（独立浮空小岛系统）
  const homeToastEl = document.createElement('div');
  homeToastEl.style.cssText = [
    'position:fixed', 'top:68px', 'left:50%', 'transform:translateX(-50%)',
    'z-index:88', 'padding:7px 16px', 'border-radius:999px', 'border:2px solid #3A322C',
    'background:rgba(255,250,238,0.96)', 'color:#3A322C', 'font-size:13px', 'font-weight:800',
    'box-shadow:0 4px 0 #3A322C', 'pointer-events:none', 'opacity:0', 'transition:opacity 0.28s ease',
    'font-family:var(--font-display)',
  ].join(';');
  document.body.appendChild(homeToastEl);
  let homeToastTimer = 0;
  function showHomeToast(msg) {
    if (!msg) return;
    homeToastEl.textContent = msg;
    homeToastEl.style.opacity = '1';
    homeToastTimer = 3.4;
  }
  function notifyUnlockedHomeProps(unlocked = []) {
    if (Array.isArray(unlocked) && unlocked.length > 0) {
      const names = unlocked.map((u) => `${u.icon}${u.name}`).join('、');
      showHomeToast(`🎁 探索解锁家园摆件：${names}（可在我的家园摆放）`);
    }
  }

  const curtainTransition = createCurtainTransition();

  const homePortalPromptEl = document.createElement('div');
  homePortalPromptEl.id = 'home-portal-prompt';
  homePortalPromptEl.style.cssText = [
    'position:fixed', 'bottom:86px', 'left:50%', 'transform:translateX(-50%)',
    'z-index:86', 'padding:8px 18px', 'border-radius:999px', 'border:2px solid #3A322C',
    'background:rgba(255,248,226,0.96)', 'color:#3A322C', 'font-size:13px', 'font-weight:800',
    'box-shadow:0 4px 0 #3A322C', 'display:none', 'align-items:center', 'gap:8px',
    'pointer-events:auto', 'cursor:pointer',
    'font-family:var(--font-display)',
  ].join(';');
  homePortalPromptEl.addEventListener('click', () => {
    if (homeIslandScene.isActive()) exitHomeIsland();
    else enterHomeIsland({ buildMode: false });
  });
  document.body.appendChild(homePortalPromptEl);

  const homeIslandScene = new HomeIslandScene(scene, {
    playerStore,
    onExitHome: () => exitHomeIsland(),
    onNotify: (msg) => showHomeToast(msg),
  });

  // 主园内的「我的小将家园」实体小广场 + 绘本拱门传送区域（位于入园大道东侧开阔绿地）
  const homePortalGroup = new THREE.Group();
  homePortalGroup.position.set(2.8, 0, 12.6);
  homePortalGroup.rotation.y = -0.35;
  const homePortalDetailNodes = [];

  // 鹅卵石踏垫小广场
  const hpPad = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.82, 0.1, 24), clayMat(0xe8dbc0, 0.88));
  hpPad.position.y = 0.05;
  hpPad.receiveShadow = true;
  homePortalGroup.add(hpPad);
  const hpInnerPad = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.28, 0.12, 24), clayMat(0xf4ead6, 0.87));
  hpInnerPad.position.y = 0.06;
  hpInnerPad.receiveShadow = true;
  homePortalGroup.add(hpInnerPad);

  // 石砌柱础 + 双木门柱 + 门柱小挂灯 + 花丛盆栽
  const hpStoneMat = clayMat(0xc8bba3, 0.88);
  const hpTimberMat = clayMat(0x7c5539, 0.86);
  const hpFlowerCols = [0xe86b5c, 0xf2be4b, 0x5ea8d8];
  [-0.92, 0.92].forEach((px, idx) => {
    const base = new THREE.Mesh(roundedBoxGeo(0.32, 0.24, 0.32, 0.04), hpStoneMat);
    base.position.set(px, 0.2, 0);
    base.castShadow = true;
    homePortalGroup.add(base);

    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.86, 12), hpTimberMat);
    pil.position.set(px, 1.22, 0);
    pil.castShadow = true;
    homePortalGroup.add(pil);

    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe494 }));
    lantern.position.set(px, 1.78, 0.2);
    homePortalGroup.add(lantern);
    homePortalDetailNodes.push(lantern);

    // 柱旁花箱盆栽
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.24, 12), clayMat(0xb88654, 0.86));
    planter.position.set(px * 1.38, 0.22, 0.36);
    planter.castShadow = true;
    homePortalGroup.add(planter);
    homePortalDetailNodes.push(planter);
    for (let j = 0; j < 3; j++) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 8, 6),
        clayMat(hpFlowerCols[(j + idx) % 3], 0.84)
      );
      fl.position.set(px * 1.38 + (j - 1) * 0.1, 0.4, 0.36 + (j % 2) * 0.06);
      homePortalGroup.add(fl);
      homePortalDetailNodes.push(fl);
    }
  });

  // 条纹瓦檐拱顶（Terracotta & Cream）
  const hpLintel = new THREE.Mesh(roundedBoxGeo(2.42, 0.18, 0.32, 0.04), hpTimberMat);
  hpLintel.position.y = 2.18;
  hpLintel.castShadow = true;
  homePortalGroup.add(hpLintel);
  for (let i = 0; i < 6; i++) {
    const tile = new THREE.Mesh(
      roundedBoxGeo(0.42, 0.14, 0.64, 0.03),
      clayMat(i % 2 === 0 ? 0xc95f49 : 0xf9f1de, 0.83)
    );
    tile.position.set(-1.05 + i * 0.42, 2.34, 0);
    tile.castShadow = true;
    homePortalGroup.add(tile);
  }
  const hpCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), clayMat(0xebb542, 0.75));
  hpCrest.position.y = 2.52;
  homePortalGroup.add(hpCrest);

  // 柔和发光传送门帷幕
  const hpGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, 1.92),
    new THREE.MeshBasicMaterial({
      color: 0x9ee7f5,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  hpGlow.position.set(0, 1.12, 0);
  hpGlow.userData.noShadow = true;
  homePortalGroup.add(hpGlow);
  homePortalGroup.userData.veil = hpGlow;
  homePortalDetailNodes.push(hpGlow);

  // 门楣牌匾（strict PlaneGeometry）
  const hpSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.88, 0.52),
    new THREE.MeshBasicMaterial({
      map: makeSignTex(['🏠 我的小将家园', '按 E 或点击进入'], {
        w: 380, h: 108, bg: '#FFF8E2', fg: '#3554A8', fg2: '#C95D48', border: '#D4A548', fs: 32, fs2: 22, radius: 16,
      }),
      side: THREE.DoubleSide,
      toneMapped: false,
    })
  );
  hpSign.position.set(0, 2.02, 0.22);
  homePortalGroup.add(hpSign);
  homePortalDetailNodes.push(hpSign);
  homePortalGroup.userData.detailNodes = homePortalDetailNodes;

  const hpHit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 1.6), new THREE.MeshBasicMaterial({ visible: false }));
  hpHit.position.y = 1.25;
  hpHit.userData.homePortal = true;
  hpHit.userData.noShadow = true;
  homePortalGroup.add(hpHit);
  homePortalGroup.userData.hitMesh = hpHit;
  homePortalGroup.visible = false;
  scene.add(homePortalGroup);

  // 开场封面正俯视阶段隐藏全部园内场景、道路、铁轨与地面贴纸，保证封面纸面 100% 干净清爽
  const skyAtmosphere = createSkyAtmosphere(scene);
  skyAtmosphere.setVisible(false);
  let studioCtrl = null;
  let customPropFocus = null;
  let seatedCustomSeat = null;
  let pendingCustomPropClick = null;
  let hubWorldRevealed = false;
  let worldDetailLevel = 1.0;
  let overviewShowAllDetails = false;
  function getBirdsEyePose() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const baseZoom = Math.max(0.19, 0.256 * Math.min(1, aspect / 1.45));
    // 矮横屏的底部导航会盖住南侧营地，给前排车辆留出空间。
    const shortLandscape = aspect > 1.45 && window.innerHeight <= 500;
    return {
      pitchDeg: 37,
      yawDeg: -7,
      zoom: baseZoom * (shortLandscape ? 0.94 : 1),
      target: new THREE.Vector3(2.8, 0.5, shortLandscape ? 3.55 : 0.4),
    };
  }
  function applyWorldDetailLevel(level = 1) {
    const f = THREE.MathUtils.clamp(level, 0, 1);
    worldDetailLevel = f;
    const showDetails = f > 0.05;
    gachaScene?.setDetailLevel?.(f);
    entranceScene?.setDetailLevel?.(f);
    stadium2034Scene?.setDetailLevel?.(f);
    cup2034Scene?.setDetailLevel?.(f);
    lockerScene?.setDetailLevel?.(f);
    trophyGalleryScene?.setDetailLevel?.(f);
    brandPlazaScene?.setDetailLevel?.(f);
    dreamSpaceScene?.setDetailLevel?.(f);
    recruitScene?.setDetailLevel?.(f);
    starCupScene?.setDetailLevel?.(f);
    italyFlipScene?.setDetailLevel?.(f);
    lamasiaScene?.setDetailLevel?.(f);
    pitchScene?.setDetailLevel?.(f);
    espanyolScene?.setDetailLevel?.(f);
    portaFestaScene?.setDetailLevel?.(f);
    surfCupScene?.setDetailLevel?.(f);
    seaBayScene?.setDetailLevel?.(f);
    northRailway?.setDetailLevel?.(f);
    districtGroundsRoot?.setDetailLevel?.(f);
    parkSceneryRoot?.setDetailLevel?.(f);
    plazaPerimeterProps?.setDetailLevel?.(f);
    world.setStandeesVisible(hubWorldRevealed && showDetails);
    world.decals.forEach((d) => {
      const vis = hubWorldRevealed && !d.hidden && (d.hubOnly ? true : showDetails);
      if (d.holder) d.holder.visible = vis;
      if (d.mesh) d.mesh.visible = vis;
    });
    if (homePortalGroup?.userData?.detailNodes) {
      homePortalGroup.userData.detailNodes.forEach((n) => { n.visible = showDetails; });
    }
    if (studioCtrl?.customRoot) {
      studioCtrl.customRoot.visible = hubWorldRevealed && showDetails && !homeIslandScene.isActive();
    }
    if (playableRoster?.length) {
      playableRoster.forEach((ch) => {
        if (ch !== activeChar && ch?.root) {
          ch.root.visible = hubWorldRevealed && !homeIslandScene.isActive() && showDetails;
        }
      });
    }
    syncHonestDogVisibility();
  }
  window.__WORLD_DETAIL_LEVEL__ = () => worldDetailLevel;

  let focusedExhibitId = null;

  function syncHonestDogVisibility() {
    if (!honestDog) return;
    const isolating = focusedExhibitId === 'cup2034' || Boolean(focusedExhibitId && ZONE04_IDS.includes(focusedExhibitId));
    const showDetails = worldDetailLevel > 0.05;
    honestDog.root.visible = Boolean(
      honestDog.loaded && hubWorldRevealed && !homeIslandScene.isActive() && showDetails && !isPickerOpenFn() && !isolating
    );
  }

  function setExhibitFullVisible(inst, show) {
    if (!inst) return;
    if (typeof inst.setSceneVisible === 'function') inst.setSceneVisible(show);
    else if (inst.root) inst.root.visible = show;
  }

  function setHubWorldVisible(flag) {
    hubWorldRevealed = !!flag;
    const isolatingZ04 = Boolean(focusedExhibitId && ZONE04_IDS.includes(focusedExhibitId));
    const isolatingCup = focusedExhibitId === 'cup2034';
    const hideOthers = isolatingZ04 || isolatingCup;
    gachaScene.root.visible = hubWorldRevealed && !hideOthers;
    entranceScene.root.visible = hubWorldRevealed && !hideOthers;
    allStageEntries.forEach(({ cfg, inst }) => {
      const id = cfg?.id;
      if (inst.thumbProxy?.root) {
        inst.thumbProxy.root.visible = hubWorldRevealed && focusedExhibitId === null;
      }
      if (ZONE04_IDS.includes(id)) {
        setExhibitFullVisible(inst, hubWorldRevealed && focusedExhibitId === id);
        return;
      }
      const r = inst.root || inst.group;
      if (!r) return;
      if (id === 'locker') {
        r.visible = false;
        return;
      }
      if (isolatingCup) {
        r.visible = id === 'cup2034' && hubWorldRevealed && !r.userData?.studioHidden;
        return;
      }
      if (isolatingZ04) {
        r.visible = false;
        return;
      }
      if (id === 'stadium_2034') {
        r.visible = hubWorldRevealed && !r.userData?.studioHidden && worldDetailLevel <= 0.25;
      } else if (id === 'cup2034') {
        r.visible = hubWorldRevealed && !r.userData?.studioHidden && worldDetailLevel > 0.25;
      } else {
        r.visible = hubWorldRevealed && !r.userData?.studioHidden;
      }
    });
    const showDetails = worldDetailLevel > 0.05;
    world.setStandeesVisible(hubWorldRevealed && showDetails);
    world.decals.forEach((d) => {
      const vis = hubWorldRevealed && !d.hidden && (d.hubOnly ? true : showDetails);
      if (d.holder) d.holder.visible = vis;
      if (d.mesh) d.mesh.visible = vis;
    });
    if (studioCtrl?.customRoot) studioCtrl.customRoot.visible = hubWorldRevealed && showDetails;
    if (seaBayScene?.root) seaBayScene.root.visible = hubWorldRevealed;
    if (northRailway?.railGroup) northRailway.railGroup.visible = hubWorldRevealed;
    if (plazaPerimeterProps?.root) plazaPerimeterProps.root.visible = false;
    if (districtGroundsRoot) {
      districtGroundsRoot.visible = hubWorldRevealed;
      if (isolatingCup || cup2034Scene?.root?.visible) districtGroundsRoot.setDetailLevel?.(1);
    }
    if (parkSceneryRoot) parkSceneryRoot.visible = hubWorldRevealed;
    if (homePortalGroup) homePortalGroup.visible = false;
    paper.visible = !hubWorldRevealed;
    setGroundBayEnabled(paper, hubWorldRevealed);
    hubOnlyHolders.forEach((h) => { h.visible = hubWorldRevealed && !h.userData?.studioHidden; });
    scene.background?.set?.(hubWorldRevealed ? '#B3CCA2' : '#FBFBF9');
    skyAtmosphere.setVisible(hubWorldRevealed);
    syncHonestDogVisibility();
  }
  setHubWorldVisible(false);

  // 同步玩家历史背包：若已收集过 9 号球衣，则衣柜内不再重复放置
  const alreadyHasJersey = (playerStore.profile?.inventory || []).some(x => x.id === 'jersey_no9');
  lockerScene.setJerseyClaimed(alreadyHasJersey);

  // ==================== 状态与切换控制函数 ====================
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

  const seaBayCfg = manifest.seaBay || { cx: 29.0, cz: -0.2, bayRadius: 12.6, pierStart: [12.6, -0.2], dockPos: [19.8, -0.2] };
  function isOnPierCorridor(x, z) {
    const ax = seaBayCfg.pierStart?.[0] ?? 12.6;
    const az = seaBayCfg.pierStart?.[1] ?? -0.2;
    const bx = (seaBayCfg.dockPos?.[0] ?? 19.8) + 0.6;
    const bz = (seaBayCfg.dockPos?.[1] ?? -0.2) + 0.4;
    const vx = bx - ax, vz = bz - az;
    const lenSq = vx * vx + vz * vz || 1;
    const t = THREE.MathUtils.clamp(((x - ax) * vx + (z - az) * vz) / lenSq, 0, 1);
    const px = ax + vx * t;
    const pz = az + vz * t;
    return Math.hypot(x - px, z - pz) < 2.05;
  }

  function clampToWalkableDisc(pos, radius = walkRadius) {
    pos.x = THREE.MathUtils.clamp(pos.x, -MAP_LIMIT_X, MAP_LIMIT_X);
    pos.z = THREE.MathUtils.clamp(pos.z, -MAP_LIMIT_Z, MAP_LIMIT_Z);
    if (isOnPierCorridor(pos.x, pos.z)) {
      const rPier = Math.hypot(pos.x, pos.z);
      if (rPier > 31.5) {
        const s = 31.5 / rPier;
        pos.x *= s;
        pos.z *= s;
      }
      return pos;
    }
    const distance = Math.hypot(pos.x, pos.z);
    if (distance > radius) {
      const scale = radius / distance;
      pos.x *= scale;
      pos.z *= scale;
    }
    const bx = pos.x - seaBayCfg.cx;
    const bz = pos.z - seaBayCfg.cz;
    const bayR = Math.hypot(bx, bz);
    const coastLimit = seaBayCfg.bayRadius + bayWobbleOffset(bx, bz) + 0.35;
    if (bayR < coastLimit && bayR > 1e-4) {
      const s = coastLimit / bayR;
      pos.x = seaBayCfg.cx + bx * s;
      pos.z = seaBayCfg.cz + bz * s;
    }
    return pos;
  }

  // 3D 抽卡孵化台特写检视状态
  let gachaZoomMul = 1.0;
  let gachaPitchOffset = 0;
  let gachaDragging = false;
  let gachaDragX = 0;
  let gachaDragY = 0;
  let gachaDragMoved = 0;

  // 鸟瞰全景预览状态 & 平滑推进过场动画
  const tourLens = createTourLens();
  let overviewZoom = 0.198;
  const overviewTarget = new THREE.Vector3(2.8, 0, 1.8);
  let overviewDragging = false;
  let overviewDragX = 0;
  let overviewDragY = 0;
  let overviewDragMoved = 0;
  window.__OVERVIEW_MODE__ = () => overviewMode;
  window.__AUDIO_STATE__ = getAudioDebugState;
  let lastMusicHome = false;
  const dollyTransition = {
    active: false,
    startMs: 0,
    t: 0,
    dur: 1.32,
    toOverview: false,
    fromPitch: 55,
    fromYaw: -30,
    fromZoom: 0.198,
    fromTarget: new THREE.Vector3(2.8, 0.45, 1.8),
    toPitch: 48,
    toYaw: -30,
    toZoom: 1.06,
    toTarget: new THREE.Vector3(0, 0.45, 0),
    detailFrom: 0,
    detailTo: 1,
  };

  let shareModal = null;
  let mailboxModal = null;
  function isSceneModalBusy() {
    return (
      claimingJersey ||
      bagUI.isBusy() ||
      getStoryDialogueUI().isOpen() ||
      gachaUI.isOverlayOpen() ||
      overviewMode ||
      dollyTransition.active ||
      parkFlyover.isActive() ||
      starterPicker?.isActive?.() ||
      onboardingGuide?.isOpen?.() ||
      questCenterUI?.isOpen?.() ||
      shareModal?.isOpen?.() ||
      mailboxModal?.isOpen?.() ||
      brandPlazaScene?.isModalBusy?.() ||
      allStageEntries.some(({ inst }) => inst?.story?.isOpen || inst?.isAlbumOpen)
    );
  }


  function handleEnterBoat(camMode = 'fp') {
    if (!seaBayScene || seaBayScene.isSailing?.()) return;
    initAudio();
    if (overviewMode) setOverviewMode(false);
    if (inspectingGacha) exitGachaCloseup();
    getStoryDialogueUI().hideDialogue();
    hasMoveTarget = false;
    pendingLockerOpen = false;
    suspendDribble();
    boatLookYaw = 0;
    boatLookPitch = 0;
    seaBayScene.enterBoat(activeChar, { camMode });
    grantExplorationReward('exp_sea_bay', seaBayScene.dockPosW);
  }

  function handleExitBoat() {
    if (!seaBayScene?.isSailing?.()) return;
    const res = seaBayScene.exitBoat();
    if (res && activeChar) {
      activeChar.root.visible = true;
      activeChar.setPosition(res.x, res.z);
      activeChar.faceTowards(-1, -0.7);
      camRig.curTarget.set(res.x, 0.45, res.z);
    }
    boatSailingNow = false;
    boatDragging = false;
    boatLookYaw = 0;
    boatLookPitch = 0;
    hasMoveTarget = false;
  }

  if (seaBayScene) {
    seaBayScene.onExitBoat = handleExitBoat;
  }

  function canRoam() {
    return appState === 'roam' && !inspectingGacha && !isSceneModalBusy() && !seaBayScene?.isSailing?.();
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

  function setOverviewMode(flag, opts = {}) {
    if (appState !== 'roam') return;
    const next = typeof flag === 'boolean' ? flag : !overviewMode;
    if (next === overviewMode && !opts.force) return;
    initAudio();
    const birdsEye = getBirdsEyePose();
    if (next) {
      if (inspectingGacha) exitGachaCloseup();
      standUpFromCustomSeat({ nudgeForward: false });
      releaseCustomPropFocus();
      getStoryDialogueUI().hideDialogue();
      suspendDribble();
      hasMoveTarget = false;
      pendingLockerOpen = false;
      focusedExhibitId = null;
      brandPavilionActive = false;
      brandPlazaScene?.notifyHostActive?.(false);
      parkSceneryRoot?.setIsolationFocus?.(null);
      overviewMode = true;
      overviewShowAllDetails = false;
      cameraMode = 'free_explore';
      overviewZoom = birdsEye.zoom;
      overviewTarget.copy(birdsEye.target);
      freeYaw = birdsEye.yawDeg;
      freePitch = birdsEye.pitchDeg;
      topTools.setOverviewActive(true);
      topTools.setCameraModeActive?.('free_explore');
      topTools.setExpandAllActive?.(false);
      if (opts.instant) {
        dollyTransition.active = false;
        camRig.curPitch = camRig.goalPitch = birdsEye.pitchDeg;
        camRig.curYaw = camRig.goalYaw = birdsEye.yawDeg;
        camRig.curZoom = camRig.goalZoom = birdsEye.zoom;
        camRig.curTarget.set(birdsEye.target.x, 0.45, birdsEye.target.z);
        camRig.goalTarget.copy(camRig.curTarget);
        applyWorldDetailLevel(0);
      } else {
        dollyTransition.active = true;
        dollyTransition.startMs = performance.now();
        dollyTransition.t = 0;
        dollyTransition.dur = 0.50;
        dollyTransition.toOverview = true;
        dollyTransition.fromPitch = camRig.curPitch;
        dollyTransition.fromYaw = camRig.curYaw;
        dollyTransition.fromZoom = camRig.curZoom;
        dollyTransition.fromTarget.copy(camRig.curTarget);
        dollyTransition.toPitch = birdsEye.pitchDeg;
        dollyTransition.toYaw = birdsEye.yawDeg;
        dollyTransition.toZoom = birdsEye.zoom;
        dollyTransition.toTarget.set(birdsEye.target.x, 0.45, birdsEye.target.z);
        dollyTransition.detailFrom = worldDetailLevel;
        dollyTransition.detailTo = 0;
      }
    } else {
      overviewMode = false;
      overviewDragging = false;
      overviewShowAllDetails = false;
      cameraMode = cameraMode === 'first_person' ? 'first_person' : 'roam';
      topTools.setOverviewActive(false);
      topTools.setCameraModeActive?.(cameraMode);
      topTools.setExpandAllActive?.(false);
      const defCam = manifest.defaultCamera || { pitchDeg: 48, yawDeg: -30, zoom: 1.06 };
      const cp = opts.camPose || null;
      const toPitch = cp?.pitchDeg ?? defCam.pitchDeg;
      const toYaw = cp?.yawDeg ?? defCam.yawDeg;
      const toZoom = cp?.zoom ?? defCam.zoom ?? 1.06;
      const tgtVec = opts.target ? opts.target.clone() : new THREE.Vector3(activeChar.position.x, 0.45, activeChar.position.z);
      if (opts.instant) {
        dollyTransition.active = false;
        camRig.curPitch = camRig.goalPitch = toPitch;
        camRig.curYaw = camRig.goalYaw = toYaw;
        camRig.curZoom = camRig.goalZoom = toZoom;
        camRig.curTarget.copy(tgtVec);
        camRig.goalTarget.copy(tgtVec);
        applyWorldDetailLevel(1);
      } else {
        dollyTransition.active = true;
        dollyTransition.startMs = performance.now();
        dollyTransition.t = 0;
        dollyTransition.dur = 0.52;
        dollyTransition.toOverview = false;
        dollyTransition.fromPitch = camRig.curPitch;
        dollyTransition.fromYaw = camRig.curYaw;
        dollyTransition.fromZoom = camRig.curZoom;
        dollyTransition.fromTarget.copy(camRig.curTarget);
        dollyTransition.toPitch = toPitch;
        dollyTransition.toYaw = toYaw;
        dollyTransition.toZoom = toZoom;
        dollyTransition.toTarget.copy(tgtVec);
        dollyTransition.detailFrom = worldDetailLevel;
        dollyTransition.detailTo = 1;
      }
      if (appState === 'roam' && !inspectingGacha) {
        bagUI.setVisible(true);
        miniMap.setVisible(miniMapPopupOpen);
      }
    }
  }

  function computeStageJumpTarget(charPos, focusTarget, camPose = null) {
    const base = new THREE.Vector3(charPos.x, 0.45, charPos.z);
    if (!focusTarget) return base;
    return base.lerpVectors(base, focusTarget, camPose?.blend ?? 0.64);
  }

  function glideCameraTo({ target, camPose = null, dur = 0.36 } = {}) {
    if (appState !== 'roam' || !target) return;
    const defCam = manifest.defaultCamera || { pitchDeg: 48, yawDeg: -30, zoom: 1.06 };
    const cp = camPose || null;
    dollyTransition.active = true;
    dollyTransition.startMs = performance.now();
    dollyTransition.t = 0;
    dollyTransition.dur = dur;
    dollyTransition.toOverview = false;
    dollyTransition.fromPitch = camRig.curPitch;
    dollyTransition.fromYaw = camRig.curYaw;
    dollyTransition.fromZoom = camRig.curZoom;
    dollyTransition.fromTarget.copy(camRig.curTarget);
    dollyTransition.toPitch = cp?.pitchDeg ?? defCam.pitchDeg;
    dollyTransition.toYaw = cp?.yawDeg ?? defCam.yawDeg;
    dollyTransition.toZoom = cp?.zoom ?? defCam.zoom ?? 1.06;
    dollyTransition.toTarget.copy(target);
    dollyTransition.detailFrom = worldDetailLevel;
    dollyTransition.detailTo = 1;
  }

  let gachaFromMap=false;
  function leaveGacha() {
    exitGachaCloseup();
    if (gachaFromMap) setOverviewMode(true);
  }
  function enterGachaCloseup() {
    if (appState !== 'roam' || inspectingGacha) return;
    gachaFromMap=overviewMode;
    activeZoneId='gacha';
    topTools.setActiveDistrict('gacha');

    initAudio();
    if (overviewMode) setOverviewMode(false);
    standUpFromCustomSeat({ nudgeForward: false });
    releaseCustomPropFocus();
    getStoryDialogueUI().hideDialogue();
    topTools.setPanelOpen(false);
    suspendDribble();
    hasMoveTarget = false;
    pendingLockerOpen = false;
    focusedExhibitId = null;
    setHubWorldVisible(true);
    gachaScene.forceBuilt();
    playerStore.markStageVisited('gacha');

    activeChar.setPosition(gachaScene.cx - 2.35, gachaScene.cz + 1.85);
    activeChar.faceTowards(1.0, -0.5);
    activeChar.playGesture('wave', 1.8);

    inspectingGacha = true;
    gachaZoomMul = 1.0;
    gachaPitchOffset = 0;
    topTools.setVisible(false);
    bagUI.setVisible(false);
    miniMap.setVisible(false);
    gachaUI.setPlazaVisible(!firstTour?.active);
  }

  function exitGachaCloseup() {
    inspectingGacha = false;
    gachaDragging = false;
    gachaUI.setPlazaVisible(false);
    if (appState === 'roam' && !homeIslandScene.isActive()) {
      topTools.setVisible(true);
      if (!overviewMode) {
        bagUI.setVisible(true);
        miniMap.setVisible(miniMapPopupOpen);
      }
    }
  }

  let savedMainParkState = null;
  function applyEnterHomeIsland({ buildMode = false, immediate = false } = {}) {
    if (appState !== 'roam' || homeIslandScene.isActive()) return;
    initAudio();
    if (overviewMode) setOverviewMode(false);
    if (inspectingGacha) exitGachaCloseup();
    getStoryDialogueUI().hideDialogue();
    topTools.setPanelOpen(false);
    suspendDribble();
    hasMoveTarget = false;
    pendingLockerOpen = false;

    savedMainParkState = {
      x: activeChar.position.x,
      z: activeChar.position.z,
      pitch: camRig.curPitch,
      yaw: camRig.curYaw,
      zoom: camRig.curZoom,
      target: camRig.curTarget.clone(),
    };

    // 隐藏主园景与贴纸立牌，切换为独立的浮空 3D 小将家园小岛
    setHubWorldVisible(false);
    paper.visible = false;
    allStageEntries.forEach(({ inst }) => {
      const r = inst.root || inst.group;
      if (r) r.visible = false;
    });
    world.standees.forEach((s) => { if (s.group) s.group.visible = false; });
    world.decals.forEach((d) => {
      if (d.holder) d.holder.visible = false;
      if (d.mesh) d.mesh.visible = false;
    });
    if (studioCtrl?.customRoot) studioCtrl.customRoot.visible = false;
    playableRoster.forEach((ch) => { ch.root.visible = ch === activeChar; });

    scene.background?.set?.('#DDECF2');
    bagUI.setVisible(false);
    miniMap.setVisible(false);
    topTools.setVisible(false);
    worldLabels?.setVisible?.(false);

    homeIslandScene.enter({ buildMode });
    activeChar.setPosition(0.5, 3.2);
    activeChar.faceTowards(0, -1);
    camRig.goalPitch = buildMode ? 46 : 50;
    camRig.goalYaw = -32;
    camRig.goalZoom = buildMode ? 0.72 : 0.94;
    if (buildMode) {
      camRig.goalTarget.set(0, 0.5, -0.4);
    } else {
      camRig.goalTarget.set(activeChar.position.x * 0.78, 0.45, activeChar.position.z * 0.78);
    }
    if (immediate) {
      camRig.curPitch = camRig.goalPitch;
      camRig.curYaw = camRig.goalYaw;
      camRig.curZoom = camRig.goalZoom;
      camRig.curTarget.copy(camRig.goalTarget);
    }
    sfx.pop?.(2);
  }

  function enterHomeIsland({ buildMode = false, immediate = false } = {}) {
    if (appState !== 'roam' || homeIslandScene.isActive() || curtainTransition.isPlaying()) return;
    if (immediate) {
      applyEnterHomeIsland({ buildMode, immediate: true });
      return;
    }
    hasMoveTarget = false;
    curtainTransition.play({
      label: '⚽ 正在拉开「我的小将家园」…',
      onMidpoint: () => applyEnterHomeIsland({ buildMode, immediate: true }),
    });
  }

  function applyExitHomeIsland() {
    if (!homeIslandScene.isActive()) return;
    homeIslandScene.exit();
    hasMoveTarget = false;

    paper.visible = true;
    allStageEntries.forEach(({ inst }) => {
      const r = inst.root || inst.group;
      if (r) r.visible = true;
    });
    applyWorldDetailLevel(1);
    playableRoster.forEach((ch) => { ch.root.visible = true; });

    setHubWorldVisible(true);
    if (savedMainParkState) {
      activeChar.setPosition(savedMainParkState.x, savedMainParkState.z);
      camRig.curPitch = camRig.goalPitch = savedMainParkState.pitch;
      camRig.curYaw = camRig.goalYaw = savedMainParkState.yaw;
      camRig.curZoom = camRig.goalZoom = savedMainParkState.zoom;
      camRig.curTarget.copy(savedMainParkState.target);
      camRig.goalTarget.copy(savedMainParkState.target);
    }
    bagUI.setVisible(true);
    miniMap.setVisible(miniMapPopupOpen);
    topTools.setVisible(true);
    sfx.pop?.(1);
  }

  function exitHomeIsland({ immediate = false } = {}) {
    if (!homeIslandScene.isActive() || curtainTransition.isPlaying()) return;
    if (immediate) {
      applyExitHomeIsland();
      return;
    }
    hasMoveTarget = false;
    curtainTransition.play({
      label: '🌳 正在返回十周年乐园…',
      onMidpoint: () => applyExitHomeIsland(),
    });
  }

  // 自由探索四周轻微毛玻璃边缘 + 展区切换轻盈淡入淡出缓冲遮罩（纯 CSS，零卡顿）
  const frostVignetteEl = document.createElement('div');
  frostVignetteEl.id = 'free-roam-frost';
  frostVignetteEl.style.cssText = [
    'position:fixed', 'inset:0', 'z-index:12', 'pointer-events:none',
    'opacity:0', 'transition:opacity 0.36s ease',
    'background:radial-gradient(ellipse 76% 72% at 50% 48%, rgba(250,247,238,0) 64%, rgba(246,242,230,0.22) 100%)',
    'backdrop-filter:blur(2.8px)', '-webkit-backdrop-filter:blur(2.8px)',
    'mask-image:radial-gradient(ellipse 76% 72% at 50% 48%, transparent 64%, #000 100%)',
    '-webkit-mask-image:radial-gradient(ellipse 76% 72% at 50% 48%, transparent 64%, #000 100%)',
  ].join(';');
  document.body.appendChild(frostVignetteEl);

  const sceneFadeVeilEl = document.createElement('div');
  sceneFadeVeilEl.id = 'scene-fade-veil';
  sceneFadeVeilEl.style.cssText = [
    'position:fixed', 'inset:0', 'z-index:22', 'pointer-events:none',
    'background:rgba(249,245,235,0.52)', 'opacity:0',
    'transition:opacity 0.26s ease',
  ].join(';');
  document.body.appendChild(sceneFadeVeilEl);
  let lastVeilFocus = null;
  let veilTimer = 0;
  function pulseSceneCrossfade(fast = false) {
    sceneFadeVeilEl.style.transition = fast ? 'opacity 0.06s ease' : 'opacity 0.09s ease';
    sceneFadeVeilEl.style.opacity = fast ? '0.24' : '0.36';
    clearTimeout(veilTimer);
    veilTimer = setTimeout(() => {
      sceneFadeVeilEl.style.transition = fast ? 'opacity 0.12s ease' : 'opacity 0.20s ease';
      sceneFadeVeilEl.style.opacity = '0';
    }, fast ? 30 : 60);
  }

  let activeZoneId = 'entrance';
  let enterTentAfterZoom = false;
  let brandPavilionActive = false;
  let savedPreBrandState = null;

  function capturePreBrandState() {
    savedPreBrandState = {
      fromOverview: Boolean(overviewMode),
      x: activeChar.position.x,
      z: activeChar.position.z,
      pitch: camRig.curPitch,
      yaw: camRig.curYaw,
      zoom: camRig.curZoom,
      target: camRig.curTarget.clone(),
      prevZoneId: activeZoneId && activeZoneId !== 'brand_reserved' ? activeZoneId : 'entrance',
    };
  }

  function exitBrandPavilion() {
    brandPavilionActive = false;
    brandPlazaScene?.notifyHostActive?.(false);
    hasMoveTarget = false;
    const saved = savedPreBrandState;
    savedPreBrandState = null;
    if (saved) {
      activeZoneId = saved.prevZoneId || 'entrance';
      topTools?.setActiveDistrict?.(activeZoneId);
      if (saved.fromOverview) {
        setOverviewMode(true);
        return;
      }
      // Ensure return spot is outside brand pavilion walk-in trigger so it doesn't immediately re-enter
      let rx = saved.x;
      let rz = saved.z;
      if (brandPlazaScene && Math.hypot(rx - brandPlazaScene.cx, rz - brandPlazaScene.cz) < 7.2) {
        rx = entranceCfg.x;
        rz = entranceCfg.z + 1.8;
      }
      activeChar.setPosition(rx, rz);
      glideCameraTo({
        target: new THREE.Vector3(rx, 0.45, rz),
        camPose: { pitchDeg: saved.pitch, yawDeg: saved.yaw, zoom: saved.zoom },
      });
    } else {
      setOverviewMode(true);
    }
  }

  brandPlazaScene?.bindHostContext?.({
    getCamera: () => getActiveCamera(),
    canvas: renderer.domElement,
    onRequestEnter: () => navigateDistrict('brand_reserved'),
    onExitPlaza: () => firstTour?.exploring ? firstTour.back() : exitBrandPavilion(),
    onVoteReward: () => {
      bagUI.playTicketGain({ count: CREST_VOTE_TASK.reward, label: CREST_VOTE_TASK.shortLabel });
      gachaUI.syncStatsUI();
    },
    onMascotReward: (pos) => grantExplorationReward('exp_honor_mascot', pos),
    onResetCamera: () => {
      if (brandPavilionActive && brandPlazaScene && brandCfg?.cam) {
        const tgt = computeStageJumpTarget(activeChar.position, brandPlazaScene.focusTarget, brandCfg.cam);
        glideCameraTo({ target: tgt, camPose: brandCfg.cam, dur: 0.34 });
      }
    },
  });
  function visitTent() {
    if (!canRoam() || !dreamSpaceScene?.openTent()) return;
    hasMoveTarget = false;
    grantExplorationReward('exp_dream_space', dreamSpaceScene.focusTarget);
  }
  if (dreamSpaceScene) dreamSpaceScene.onTentEnter = visitTent;
  function visitTentFromOverview() {
    if (!overviewMode || !dreamSpaceScene?.bounceTargets.get('tent')?.visible) return;
    handleQuickJump('dream_space');
    enterTentAfterZoom = !overviewMode;
  }
  function navigateDistrict(id) {
    topTools.setPanelOpen(false);
    if (overviewMode && id==='dream_space' && dreamSpaceScene?.bounceTargets.get('tent')?.visible) {
      visitTentFromOverview();
      return;
    }
    handleQuickJump(id);
  }
  function handleQuickJump(dest) {
    if (firstTour?.active && firstTour.detail !== dest && !firstTour.changeEvent(dest)) return;
    topTools.setPanelOpen(false);
    enterTentAfterZoom = false;
    if (appState !== 'roam' || claimingJersey) return;
    if (dest === 'home_island') {
      brandPavilionActive = false;
      brandPlazaScene?.notifyHostActive?.(false);
      enterHomeIsland({ buildMode: false });
      return;
    }
    if (homeIslandScene.isActive()) exitHomeIsland({ immediate: true });
    initAudio();
    getStoryDialogueUI().hideDialogue();
    if (inspectingGacha) exitGachaCloseup();
    standUpFromCustomSeat({ nudgeForward: false });
    releaseCustomPropFocus();
    suspendDribble();
    pendingLockerOpen = false;
    hasMoveTarget = false;
    const fromOverview = overviewMode;
    if (dest === 'brand_reserved') {
      if (!brandPavilionActive) capturePreBrandState();
      brandPavilionActive = true;
    } else {
      brandPavilionActive = false;
      brandPlazaScene?.notifyHostActive?.(false);
    }
    activeZoneId = dest === 'cup2034' ? 'stadium_2034' : dest;

    const prevFocusForVeil = focusedExhibitId;
    if (dest === 'stadium_2034' || dest === 'cup2034') {
      focusedExhibitId = 'cup2034';
    } else if (ZONE04_IDS.includes(dest)) {
      focusedExhibitId = dest;
    } else {
      focusedExhibitId = null;
    }
    const z04ToZ04 = Boolean(prevFocusForVeil && ZONE04_IDS.includes(prevFocusForVeil) && ZONE04_IDS.includes(dest));
    if (focusedExhibitId !== prevFocusForVeil) {
      lastVeilFocus = focusedExhibitId;
      pulseSceneCrossfade(z04ToZ04);
    }

    if (dest === 'gacha') {
      setHubWorldVisible(true);
      gachaScene.forceBuilt();
      playerStore.markStageVisited('gacha');
      topTools.setActiveDistrict?.('gacha');
      activeChar.setPosition(gachaScene.cx + 1.45, gachaScene.cz + 3.55);
      activeChar.faceTowards(-.4, -1);
      const tgt = computeStageJumpTarget(activeChar.position, gachaScene.focusTarget, gachaCfg?.cam);
      if (fromOverview) setOverviewMode(false, { target: tgt, camPose: gachaCfg?.cam });
      else glideCameraTo({ target: tgt, camPose: gachaCfg?.cam });
      return;
    }



    if (dest === 'stadium_2034' || dest === 'cup2034') {
      setHubWorldVisible(true);
      stadium2034Scene.forceBuilt?.(2026);
      cup2034Scene?.forceBuilt?.();
      playerStore.markStageVisited('stadium_2034');
      playerStore.markStageVisited('cup2034');
      topTools.setActiveDistrict?.('stadium_2034');
      const targetScene = cup2034Scene || stadium2034Scene;
      const sp = targetScene.standSpot || stadium2034Scene.standSpot;
      activeChar.setPosition(sp.x, sp.z);
      activeChar.faceTowards(targetScene.cx - sp.x, targetScene.cz - sp.z);
      const focusVec = cup2034Scene?.focusTarget || stadium2034Scene.focusTarget;
      const tgt = computeStageJumpTarget(activeChar.position, focusVec, stadium2034Cfg?.cam);
      if (fromOverview) setOverviewMode(false, { target: tgt, camPose: stadium2034Cfg?.cam });
      else glideCameraTo({ target: tgt, camPose: stadium2034Cfg?.cam });
      return;
    }

    if (dest === 'sea_bay' && seaBayScene) {
      setHubWorldVisible(true);
      seaBayScene.forceBuilt?.();
      playerStore.markStageVisited('sea_bay');
      topTools.setActiveDistrict?.('sea_bay');
      const sp = seaBayScene.standSpot;
      activeChar.setPosition(sp.x, sp.z);
      activeChar.faceTowards(seaBayScene.cx - sp.x, seaBayScene.cz - sp.z);
      const tgt = new THREE.Vector3(sp.x + 2.4, 0.45, sp.z + 1.4);
      if (fromOverview) setOverviewMode(false, { target: tgt });
      else glideCameraTo({ target: tgt });
      return;
    }

    // 通用支持核心分区与 6 大远征列车站台
    const entry = allStageEntries.find(x => x.cfg.id === dest);
    if (entry) {
      setHubWorldVisible(true);
      entry.inst.forceBuilt?.() || entry.inst.triggerBuild?.();
      playerStore.markStageVisited(dest);
      const isExp = ZONE04_IDS.includes(dest);
      topTools.setActiveDistrict?.(isExp ? 'expedition' : dest);
      const sp = entry.inst.standSpot;
      activeChar.setPosition(sp.x, sp.z);
      activeChar.faceTowards(entry.inst.cx - sp.x, entry.inst.cz - sp.z);
      const focusVec = entry.inst.focusTarget ? entry.inst.focusTarget.clone() : new THREE.Vector3(sp.x, 0.45, sp.z);
      const tgt = computeStageJumpTarget(activeChar.position, focusVec, entry.cfg?.cam);
      if (fromOverview) {
        setOverviewMode(false, { target: tgt, camPose: entry.cfg?.cam });
      } else if (z04ToZ04 && entry.cfg?.cam) {
        // 远征列车站台间直切：镜头零旋转、瞬间到位，立即切换前后场景显隐
        dollyTransition.active = false;
        camRig.curPitch = camRig.goalPitch = entry.cfg.cam.pitchDeg;
        camRig.curYaw = camRig.goalYaw = entry.cfg.cam.yawDeg;
        camRig.curZoom = camRig.goalZoom = entry.cfg.cam.zoom;
        camRig.curTarget.copy(tgt);
        camRig.goalTarget.copy(tgt);
        applyWorldDetailLevel(1);
        for (const zid of ZONE04_IDS) {
          const zInst = stages[zid];
          if (!zInst) continue;
          if (zInst.thumbProxy) zInst.thumbProxy.setVisibilityFactor(0);
          setExhibitFullVisible(zInst, zid === dest);
          if (zid === dest) zInst.setDetailLevel?.(1);
        }
      } else {
        glideCameraTo({ target: tgt, camPose: entry.cfg?.cam });
      }
      // 窄屏给帐篷入口和水池留出完整视野。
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
    standUpFromCustomSeat({ nudgeForward: false });
    releaseCustomPropFocus();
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
    lamasiaScene?.bindActors?.([activeChar]);
    espanyolScene?.bindActors?.([activeChar]);
  }

  function handleSwapCharacter() {
    const nextIdx = (playableRoster.indexOf(activeChar) + 1) % playableRoster.length;
    switchToCharacter(playableRoster[nextIdx]);
  }

  // 右下角手绘贴纸小背包 + 左下角抽卡与导览栏 + 宝物中央闪光展示层
  bagUI = createBagAndShowcaseUI({
    playerStore,
    onToggleDribble: handleToggleDribble,
    onSwapCharacter: handleSwapCharacter,
    onOpenTasks: () => questCenterUI.open('all'),
    onQuickJump: handleQuickJump,
  });
  bagUI.setDribbleState(dribbleEnabled);

  const onboardingGuide = createOnboardingGuide({
    playerStore,
    onComplete(res) {
      if (!playerStore.hasGranted(FIRST_TOUR_TASK.id)) firstTour.start();
      if (res.granted) {
        bagUI.playTicketGain({
          count: res.count,
          label: '入园指引礼',
          startScreenX: res.startScreenX,
          startScreenY: res.startScreenY,
        });
        gachaUI?.syncStatsUI?.();
        questCenterUI?.refresh?.();
      }
    },
  });

  questCenterUI = createQuestCenterUI({
    playerStore,
    onClaimReward(info) {
      bagUI.playTicketGain(info);
      gachaUI?.syncStatsUI?.();
    },
    onJumpStage(stageId) {
      if (gachaUI?.isOverlayOpen?.()) gachaUI.closePackOverlay();
      if (inspectingGacha) exitGachaCloseup();
      handleQuickJump(stageId);
    },
    onOpenOnboarding() {
      onboardingGuide.open(0);
    },
    onOpenFirstTour: () => firstTour.start(),
    onGoGacha() {
      if (!gachaUI.isOverlayOpen()) handleQuickJump('gacha');
    },
    onOpenShare() {
      shareModal?.open?.(() => questCenterUI.open());
    },
    onOpenMailbox() {
      mailboxModal?.open?.(() => questCenterUI.open());
    },
  });

  exhibitRewardHUD = createExhibitRewardHUD({
    playerStore,
    onSelectCupYear(idx) {
      cup2034Scene?.selectYear?.(idx);
    },
  });

  // 广场沿用乐园工具栏，选包、撕包和展示台共用二级页面。
  gachaUI = createGachaSystemUI({
    gachaScene,
    playerStore,
    onPackOpen: () => {
      cancelWindowInput();
      hasMoveTarget = false;
      pendingLockerOpen = false;
      topTools.setPanelOpen(false);
    },
    onCollectionChanged: () => bagUI.refreshBagIcon(),
    onOpenQuestCenter: () => questCenterUI.open('all'),
    onCollectCardShowcase: ({ card, startScreenX, startScreenY, holdForever, onComplete }) => {
      bagUI.playCardShowcase({ card, startScreenX, startScreenY, holdForever, onComplete });
    },
  });

  // 入口「宝可梦式 5 选 1 初始小将」轻盈交互控制器
  const starterPicker = createStarterPicker({
    scene,
    playableRoster,
    entranceScene,
    onConfirmStarter(pickedChar) {
      playerStore.setStarterCharacter(pickedChar.id);
      switchToCharacter(pickedChar, { force: true });
      entranceScene.setPreviewAvatar?.(pickedChar.id);
      grantExplorationReward('exp_entrance_starter', entranceScene.focusTarget);
      // 更新其余 4 位小伙伴的迎宾锚点在南门广场附近
      playableRoster.forEach((ch) => {
        const st = companionStates.get(ch);
        if (st && ch !== pickedChar) {
          st.anchor.copy(ch.position);
          st.goal = null;
          st.wanderTimer = 3.2;
        }
      });
      if (!firstTour?.active) {
        bagUI.setVisible(true);
        miniMap.setVisible(miniMapPopupOpen);
        topTools.setVisible(true);
      }
      const defCam = manifest.defaultCamera || { pitchDeg: 52, yawDeg: -32, zoom: 1.06 };
      camRig.goalPitch = defCam.pitchDeg;
      camRig.goalYaw = defCam.yawDeg;
      camRig.goalZoom = defCam.zoom ?? 1.06;
      camRig.goalTarget.set(pickedChar.position.x, 0.45, pickedChar.position.z);
      firstTour?.picked();
    },
  });
  openStarterPickerRef = (opts = {}) => {
    focusedExhibitId=null;
    activeZoneId='entrance';
    topTools.setActiveDistrict('entrance');
    if (overviewMode) setOverviewMode(false);
    if (inspectingGacha) exitGachaCloseup();
    if (parkFlyover.isActive()) parkFlyover.skip();
    appState = 'roam';
    setHubWorldVisible(true);
    parkSceneryRoot.revealAllProps?.(true);
    bagUI.setVisible(false);
    miniMap.setVisible(false);
    topTools.setVisible(false);
    starterPicker.open({ defaultCharId: opts.defaultCharId || activeChar?.id, guided: !!opts.guided });
    syncHonestDogVisibility();
    if (opts.immediate) {
      dollyTransition.active = false;
      applyWorldDetailLevel(1);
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
      entranceScene.update(0.05, activeChar);
    }
  };
  isPickerOpenFn = () => starterPicker.isActive();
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
          parkSceneryRoot.revealZoneProps?.('stadium_2034');
          stadium2034Scene.forceBuilt?.(2021);
          cup2034Scene.forceBuilt?.();
          [2022, 2023, 2024, 2025, 2026].forEach((yr, k) => {
            setTimeout(() => { if (active) stadium2034Scene.setYear?.(yr, true); }, 360 * (k + 1));
          });
        },
      },
      {
        title: '同行者 · 奖杯打卡长廊',
        desc: '踩亮十年陪伴石 · 走进冠军奖杯长廊',
        x: brandCfg.x, z: brandCfg.z, pitch: 44, yaw: -26, zoom: 0.70, dur: 3.2,
        onEnter() {
          parkSceneryRoot.revealZoneProps?.('brand');
          brandPlazaScene.triggerBuild?.();
        },
      },
      {
        title: '军工造梦大营地',
        desc: '营火积木与望远镜 · 通往东南探索外海',
        x: dreamCfg.x, z: dreamCfg.z, pitch: 44, yaw: -24, zoom: 0.70, dur: 3.2,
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
          miniMap.setVisible(miniMapPopupOpen);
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
        // 开场巡游前先将各主题区重置为未展开，确保镜头到达时逐个播放真实的生长动画！
        for (const { cfg, inst } of allStageEntries) {
          if (cfg.id === 'cup2034') continue;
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
    },
  });

  function setCameraMode(nextMode) {
    const mode = nextMode || 'roam';
    cameraMode = mode;
    topTools.setCameraModeActive?.(cameraMode);
    if (cameraMode === 'first_person') {
      if (overviewMode) setOverviewMode(false, { instant: true });
      fpYaw = activeChar.heading || THREE.MathUtils.degToRad(-30);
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

  // 奶油玻璃手账风全园 HUD 工具组
  // 导览只展开当前场景的陈列，不把玩家传送到展项触发区。
  const tourPreview = createTourPreview(stages, districtGroundsRoot, starterPicker);
  const expedition = ZONE04_ORDER.filter(({id}) => {
  const root = stages[id]?.thumbProxy?.root;
  return root && !root.userData?.studioHidden;
}).map(({id, short}) => ({
    id, title:cfgs[id]?.title?.split('】').pop() || short,
  }));
  // The sun and scenery stay in place as the camera pans. Rebuild the 2048px
// shadow map only when a district opens or closes, then resume normal updates.
let previousShadowMode, resetTourClock = false;
function showTourFrame(id, panel, shot, eventId) {
    if (tourPreview.visit(id)) renderer.shadowMap.needsUpdate = true;
    tourLens.focus(previewBounds(id, cfgs, seaBayCfg, stages, shot, eventId), panel);
  }
  function updateParkTour(dt) {
    if (!tourLens.active) return;
    // Pause on the advertised subject, never halfway across an empty path.
  const stopped = resetTourClock || document.hidden || (topTools.isTourPaused() && tourLens.settled);
  resetTourClock = false;
  // Keep reading time independent of physics substeps. Limit jumps on slow GPUs
  // and don't charge the arrival frame to the time spent viewing the scene.
  const reading = tourLens.settled;
  const step = stopped ? 0 : Math.min(dt, reading ? 1 : .32);
  tourLens.update(perspCam, step, window.innerWidth, window.innerHeight);
  if (tourPreview.update(step, tourLens.travel)) renderer.shadowMap.needsUpdate = true;
  topTools.tickTour(step, reading && tourLens.settled);
}
function finishParkTour(immediate = false) {
    tourPreview.end();
  renderer.shadowMap.autoUpdate = previousShadowMode;
  renderer.shadowMap.needsUpdate = true;
    tourLens.end(immediate ? perspCam : null);
  }

  function startParkTour() {
    const { curYaw, curPitch, curZoom } = camRig;
    const previousTarget = camRig.curTarget.clone();
    if (!overviewMode || dollyTransition.active || curZoom > .3) {
      setOverviewMode(true, { instant:true, force:true });
    } else {
      overviewTarget.copy(previousTarget);
      overviewZoom = curZoom;
      overviewShowAllDetails = false;
      topTools.setExpandAllActive(false);
      applyWorldDetailLevel(0);
    }
    overviewDragging = freeOrbiting = false;
    freeYaw = camRig.curYaw = camRig.goalYaw = curYaw;
    freePitch = camRig.curPitch = camRig.goalPitch = curPitch;
    syncCameraProjection('roam');
    applyCameraTransform();
    previousShadowMode = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  resetTourClock = true;
  tourLens.start(perspCam, previousTarget, overviewZoom / curZoom);
  }

  // First-tour guided walkway from South Gate entrance straight to the gacha station.
  const TOUR_WALK_START = new THREE.Vector2(0.55, 19.2);
  const TOUR_WALK_GOAL = new THREE.Vector2(0.0, 5.0);
  const TOUR_WALK_VEC = new THREE.Vector2().subVectors(TOUR_WALK_GOAL, TOUR_WALK_START);
  const TOUR_WALK_LEN = TOUR_WALK_VEC.length();
  const TOUR_WALK_DIR = TOUR_WALK_VEC.clone().divideScalar(TOUR_WALK_LEN);
  const TOUR_WALK_NORMAL = new THREE.Vector2(-TOUR_WALK_DIR.y, TOUR_WALK_DIR.x);
  const TOUR_WALK_HALF_W = 1.15;
  const TOUR_WALK_ARRIVE_R = 1.75;
  function clampToTourWalk(x, z, latLimit = TOUR_WALK_HALF_W) {
    const rx = x - TOUR_WALK_START.x;
    const rz = z - TOUR_WALK_START.y;
    const t = THREE.MathUtils.clamp((rx * TOUR_WALK_DIR.x + rz * TOUR_WALK_DIR.y) / TOUR_WALK_LEN, 0, 1);
    const lat = THREE.MathUtils.clamp(rx * TOUR_WALK_NORMAL.x + rz * TOUR_WALK_NORMAL.y, -latLimit, latLimit);
    return {
      t,
      x: TOUR_WALK_START.x + TOUR_WALK_DIR.x * (t * TOUR_WALK_LEN) + TOUR_WALK_NORMAL.x * lat,
      z: TOUR_WALK_START.y + TOUR_WALK_DIR.y * (t * TOUR_WALK_LEN) + TOUR_WALK_NORMAL.y * lat,
    };
  }
  const tourWalkGuide = new THREE.Group();
  tourWalkGuide.name = 'FirstTourWalkGuide';
  tourWalkGuide.visible = false;
  scene.add(tourWalkGuide);
  const walkBaseGeo = new THREE.PlaneGeometry(TOUR_WALK_HALF_W * 2.25, TOUR_WALK_LEN + 0.6);
  const walkBaseMesh = new THREE.Mesh(
    walkBaseGeo,
    new THREE.MeshBasicMaterial({ color: 0xfff2c2, transparent: true, opacity: 0.24, depthWrite: false, toneMapped: false })
  );
  const walkAngle = Math.atan2(TOUR_WALK_DIR.x, TOUR_WALK_DIR.y);
  walkBaseMesh.rotation.order = 'YXZ';
  walkBaseMesh.rotation.set(-Math.PI / 2, walkAngle, 0);
  walkBaseMesh.position.set(
    (TOUR_WALK_START.x + TOUR_WALK_GOAL.x) * 0.5,
    0.025,
    (TOUR_WALK_START.y + TOUR_WALK_GOAL.y) * 0.5
  );
  walkBaseMesh.renderOrder = 4;
  tourWalkGuide.add(walkBaseMesh);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(
      new THREE.PlaneGeometry(0.11, TOUR_WALK_LEN + 0.5),
      new THREE.MeshBasicMaterial({ color: 0xf4c34f, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false })
    );
    rail.rotation.order = 'YXZ';
    rail.rotation.set(-Math.PI / 2, walkAngle, 0);
    rail.position.set(
      walkBaseMesh.position.x + TOUR_WALK_NORMAL.x * side * (TOUR_WALK_HALF_W + 0.08),
      0.032,
      walkBaseMesh.position.z + TOUR_WALK_NORMAL.y * side * (TOUR_WALK_HALF_W + 0.08)
    );
    rail.renderOrder = 5;
    tourWalkGuide.add(rail);
  }
  const walkChevrons = [];
  const chevCanvas = document.createElement('canvas');
  chevCanvas.width = 128; chevCanvas.height = 128;
  const cctx = chevCanvas.getContext('2d');
  cctx.strokeStyle = '#fff9df';
  cctx.lineWidth = 22;
  cctx.lineCap = 'round';
  cctx.lineJoin = 'round';
  cctx.beginPath(); cctx.moveTo(24, 80); cctx.lineTo(64, 34); cctx.lineTo(104, 80); cctx.stroke();
  cctx.strokeStyle = '#ffb82e';
  cctx.lineWidth = 12;
  cctx.beginPath(); cctx.moveTo(24, 80); cctx.lineTo(64, 34); cctx.lineTo(104, 80); cctx.stroke();
  const chevTex = new THREE.CanvasTexture(chevCanvas);
  chevTex.colorSpace = THREE.SRGBColorSpace;
  for (let i = 0; i < 7; i++) {
    const frac = 0.14 + (i / 6) * 0.72;
    const cm = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.1),
      new THREE.MeshBasicMaterial({ map: chevTex, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false })
    );
    cm.rotation.order = 'YXZ';
    cm.rotation.set(-Math.PI / 2, walkAngle + Math.PI, 0);
    cm.position.set(
      TOUR_WALK_START.x + TOUR_WALK_DIR.x * (frac * TOUR_WALK_LEN),
      0.045,
      TOUR_WALK_START.y + TOUR_WALK_DIR.y * (frac * TOUR_WALK_LEN)
    );
    cm.renderOrder = 6;
    tourWalkGuide.add(cm);
    walkChevrons.push(cm);
  }
  const walkGoalGroup = new THREE.Group();
  walkGoalGroup.position.set(TOUR_WALK_GOAL.x, 0, TOUR_WALK_GOAL.y);
  tourWalkGuide.add(walkGoalGroup);
  const walkGoalDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.32, 48),
    new THREE.MeshBasicMaterial({ color: 0xfff5c8, transparent: true, opacity: 0.56, depthWrite: false, toneMapped: false })
  );
  walkGoalDisc.rotation.x = -Math.PI / 2;
  walkGoalDisc.position.y = 0.036;
  walkGoalDisc.renderOrder = 6;
  const walkGoalOuter = new THREE.Mesh(
    new THREE.RingGeometry(1.26, 1.66, 48),
    new THREE.MeshBasicMaterial({ color: 0xffc63d, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false })
  );
  walkGoalOuter.rotation.x = -Math.PI / 2;
  walkGoalOuter.position.y = 0.048;
  walkGoalOuter.renderOrder = 7;
  const walkGoalInner = new THREE.Mesh(
    new THREE.RingGeometry(0.84, 1.06, 48),
    new THREE.MeshBasicMaterial({ color: 0x3db58f, transparent: true, opacity: 0.88, depthWrite: false, toneMapped: false })
  );
  walkGoalInner.rotation.x = -Math.PI / 2;
  walkGoalInner.position.y = 0.052;
  walkGoalInner.renderOrder = 7;
  const goalBadgeCanvas = document.createElement('canvas');
  goalBadgeCanvas.width = 512; goalBadgeCanvas.height = 160;
  const gb = goalBadgeCanvas.getContext('2d');
  gb.fillStyle = '#2d8267';
  gb.strokeStyle = '#fff8df';
  gb.lineWidth = 14;
  gb.beginPath(); gb.roundRect(22, 14, 468, 102, 51); gb.fill(); gb.stroke();
  gb.beginPath(); gb.moveTo(228, 112); gb.lineTo(256, 148); gb.lineTo(284, 112); gb.closePath(); gb.fill();
  gb.fillStyle = '#fffef2';
  gb.font = '800 50px "Microsoft YaHei UI","PingFang SC",sans-serif';
  gb.textAlign = 'center'; gb.textBaseline = 'middle';
  gb.fillText('走到这里 · 抽卡台', 256, 65);
  const goalBadgeTex = new THREE.CanvasTexture(goalBadgeCanvas);
  goalBadgeTex.colorSpace = THREE.SRGBColorSpace;
  const walkGoalBadge = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: goalBadgeTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })
  );
  walkGoalBadge.scale.set(3.4, 1.06, 1);
  walkGoalBadge.position.set(0, 2.05, 0);
  walkGoalBadge.renderOrder = 40;
  walkGoalGroup.add(walkGoalDisc, walkGoalOuter, walkGoalInner, walkGoalBadge);
  let walkGuideTime = 0;
  const walkReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function updateTourWalkGuide(dt) {
    if (!tourWalkGuide.visible) return;
    walkGuideTime += dt;
    const pulse = walkReduced ? 0 : Math.sin(walkGuideTime * 4.2);
    walkGoalOuter.scale.setScalar(1 + 0.14 * (0.5 + 0.5 * pulse));
    walkGoalOuter.material.opacity = 0.68 + 0.28 * (0.5 + 0.5 * pulse);
    walkGoalInner.scale.setScalar(1 + 0.08 * (0.5 - 0.5 * pulse));
    walkGoalBadge.position.y = 2.05 + (walkReduced ? 0 : Math.sin(walkGuideTime * 3.1) * 0.16);
    walkChevrons.forEach((cm, i) => {
      const wave = walkReduced ? 0.68 : 0.34 + 0.62 * Math.max(0, Math.sin(walkGuideTime * 4.0 - i * 0.72));
      cm.material.opacity = wave;
    });
  }

  firstTour = createFirstTour({
    playerStore, expedition, hasPier: !!seaBayScene, canvas: renderer.domElement,
    host: {
      prepare() {
        cancelWindowInput();
        if (homeIslandScene.isActive()) exitHomeIsland({ immediate: true });
        if (gachaUI.isOverlayOpen()) gachaUI.closePackOverlay();
        topTools.setPanelOpen(false);
      },
      overview: () => setOverviewMode(true, { instant: true, force: true }),
      beginPreview: startParkTour,
      preview: showTourFrame,
      endPreview: () => finishParkTour(true),
      pick: () => openStarterPickerRef({ guided: true, immediate: true }),
      closePicker: () => starterPicker.close(),
      stepPicker: dir => starterPicker.step(dir),
      beginWalk() {
        cancelWindowInput();
        overviewMode = false;
        inspectingGacha = false;
        focusedExhibitId = null;
        dollyTransition.active = false;
        appState = 'roam';
        setHubWorldVisible(true);
        parkSceneryRoot.revealAllProps?.(true);
        applyWorldDetailLevel(1);
        entranceScene.forceBuilt?.();
        gachaScene.forceBuilt?.();
        hasMoveTarget = false;
        pendingLockerOpen = false;
        suspendDribble();
        activeChar.setPosition(TOUR_WALK_START.x, TOUR_WALK_START.y);
        activeChar.faceTowards(TOUR_WALK_DIR.x, TOUR_WALK_DIR.y);
        activeChar.heading = activeChar.targetHeading;
        activeChar.root.visible = true;
        activeChar.visibleScale = 1;
        tourWalkGuide.visible = true;
        walkGuideTime = 0;
        const goalDist = Math.hypot(activeChar.position.x - TOUR_WALK_GOAL.x, activeChar.position.z - TOUR_WALK_GOAL.y);
        firstTour.updateWalkDistance(goalDist);
      },
      endWalk() {
        tourWalkGuide.visible = false;
        hasMoveTarget = false;
        keys.clear();
      },
      openPack(actions) {
        enterGachaCloseup();
        gachaUI.openPackOverlay(actions);
      },
      backPack: () => gachaUI.back(),
      confirmPack: () => gachaUI.confirmPack(),
      flipCard: () => gachaUI.flipCard(),
      openPedestal: () => gachaUI.openCurrentPedestal(),
      nextFromPack: () => gachaUI.nextFromPack(),
      layoutPack: () => gachaUI.fitStage(),
      visit(id) {
        handleQuickJump(id);
        if (id === 'dream_space') enterTentAfterZoom = true;
      },
      detailBusy: () => brandPlazaScene?.isModalBusy(),
      leaveDetail() {
        cancelWindowInput();
        enterTentAfterZoom = false;
        brandPlazaScene?.controller?.close();
        getStoryDialogueUI().hideDialogue();
      },
      finish(granted) {
        if (granted) {
          sfx.treasure?.();
          bagUI.playTicketGain({ count: FIRST_TOUR_TASK.reward, label: FIRST_TOUR_TASK.shortLabel });
          gachaUI.syncStatsUI();
          questCenterUI.refresh();
        }
      },
    },
  });

  let miniMapPopupOpen = false;
  topTools = createTopToolsAndLightingUI({
    renderer,
    lights: { hemi, keyLight, fillLight, rimLight },
    skyAtmosphere,
    onTourStart: startParkTour,
    onTourFrame: showTourFrame,
    onTourEnd: finishParkTour,
    expedition,
    onToggleOverview: (force) => {
      setOverviewMode(force);
    },
    onToggleExpandAll: (expand) => {
      overviewShowAllDetails = !!expand;
      if (expand) {
        setHubWorldVisible(true);
        for (const { inst } of allStageEntries) {
          if (inst === stadium2034Scene) stadium2034Scene.forceBuilt?.(2026);
          else inst.forceBuilt?.();
        }
      }
      applyWorldDetailLevel(overviewMode && !overviewShowAllDetails ? 0 : 1);
    },
    onSelectCameraMode: (mode) => setCameraMode(mode),
    onReplayBootIntro: () => {
      setHubWorldVisible(true);
      for (const { inst } of allStageEntries) {
        if (inst === stadium2034Scene) stadium2034Scene.forceBuilt?.(2026);
        else inst.forceBuilt?.();
      }
      setOverviewMode(true, { instant: true });
      portalBootIntro.play();
    },
    onQuickJump: navigateDistrict, hasPier: !!seaBayScene,
    onIntro: () => onboardingGuide.open(0),
    onFirstTour: () => firstTour.start(),
    offerFirstTour: () => !playerStore.hasGranted(FIRST_TOUR_TASK.id),
    onToggleMiniMap: value => { miniMapPopupOpen = value ?? !miniMapPopupOpen; },

    onOpenStarterPicker: () => openStarterPickerRef?.(),
    onOpenShare: () => shareModal?.open?.(),
    onOpenMailbox: () => mailboxModal?.open?.(),
  });
  const STAGE_LABELS = {
    entrance: '入园欢迎站',
    gacha: '星光抽卡广场',
    stadium_2034: '2034杯 · 成长看台',
    cup2034: '2034杯 · 成长看台',
    brand_reserved: '小将品牌馆',
    dream_space: '军工造梦营',
    sea_bay: '出海码头',
    trophy_gallery: '荣耀纪念台',
    star_cup: '2018 星空杯',
    italy_flip: '意大利Sigismondi Cup杯',
    surf_cup: '西班牙冲浪杯',
    recruit: '一纸招募',
    lamasia_2026: '拉玛西亚',
    pitch: '训练场',
    espanyol_2026: '西班牙人',
    porta_festa: '意大利集市',
  };
  shareModal = createShareModal({
    captureFrame: () => {
      try {
        const inUnified = appState === 'roam' && hubWorldRevealed && !overviewMode && !homeIslandScene.isActive() && !inspectingGacha && clayPostPass.isUnifiedExhibit(focusedExhibitId);
        clayPostPass.render(cameraForRender(), { focusedId: focusedExhibitId, enabled: inUnified });
        const glCanvas = renderer.domElement;
        const copy = document.createElement('canvas');
        copy.width = glCanvas.width || 1280;
        copy.height = glCanvas.height || 800;
        copy.getContext('2d').drawImage(glCanvas, 0, 0);
        return copy;
      } catch {
        return null;
      }
    },
    getPosterContext: () => {
      const stageId = overviewMode ? 'overview' : (focusedExhibitId || activeZoneId || 'entrance');
      const inv = playerStore.profile?.inventory || [];
      return {
        stageId,
        stageLabel: overviewMode ? '全园全景' : (STAGE_LABELS[stageId] || '探索乐园'),
        visited: (playerStore.profile?.visitedStages || []).length,
        totalStages: allStageEntries.length || 14,
        cards: playerStore.getCollectedCardIds?.().size ?? 0,
        totalCards: 37,
        souvenirs: inv.filter((x) => x.category !== 'gacha_card').length,
        serialNo: playerStore.profile?.serialNo || '',
      };
    },
    onShared: async () => {
      const res = await playerStore.claimDailyTask('daily_share');
      return res?.granted ? '每日分享礼已到账：+1 张抽卡券！' : '';
    },
  });
  mailboxModal = createMailboxModal({
    getCurrentZone: () => {
      if (homeIslandScene.isActive()) return { id: 'home', label: '我的家园' };
      const id = overviewMode ? 'overview' : (focusedExhibitId || activeZoneId || 'entrance');
      return { id, label: overviewMode ? '全园通用' : (STAGE_LABELS[id] || '全园通用') };
    },
    onSubmitted: async () => {
      const res = await playerStore.claimSubmission();
      if (res?.granted) {
        return `已加密投递给乐园团队，反馈奖励 +1 张抽卡券！`;
      }
      return '';
    },
    onQuotaChange: (rem) => {
      topTools.setMailboxQuota?.(rem);
    },
  });
  void shareService.tryConnect();
  topTools.setMailboxQuota?.(3 - (playerStore.getDailyState().submissionsCount || 0));
  topTools.setQuestBadge(playerStore.getClaimableCount());
  playerStore.onChange?.(() => {
    topTools.setQuestBadge(playerStore.getClaimableCount());
  });

  // 左上角手账绘本风探索小地图（V11.0 聚焦 7 大核心板块与东南外海）
  const miniMap = createMiniMapUI({
    getZones() {
      const inv = playerStore.profile?.inventory || [];
      const visited = playerStore.profile?.visitedStages || [];
      const hasJersey = inv.some(x => x.id === 'jersey_no9');
      const tickets = playerStore.getGachaTickets?.() ?? 0;

      return [
        {
          label: '入园站 · 欢迎拱门',
          jumpId: 'entrance',
          x: entranceCfg.x,
          z: entranceCfg.z,
          rx: 16,
          ry: 13,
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
          label: '荣耀纪念台',
          jumpId: 'trophy_gallery',
          x: trophyCfg?.x ?? 9.8,
          z: trophyCfg?.z ?? -5.8,
          rx: 18,
          ry: 13,
          rot: -0.1,
          color: 'rgba(248, 224, 152, 0.90)',
          pulse: !visited.includes('trophy_gallery'),
          detectRadius: 7.2,
        },
        {
          label: '小将品牌馆',
          jumpId: 'brand_reserved',
          x: brandCfg.x,
          z: brandCfg.z,
          rx: 20,
          ry: 14,
          rot: -0.3,
          color: 'rgba(232, 226, 170, 0.88)',
          pulse: !visited.includes('brand_reserved'),
          detectRadius: 7.6,
        },
        {
          label: '军工造梦营',
          jumpId: 'dream_space',
          x: dreamCfg.x,
          z: dreamCfg.z,
          rx: 20,
          ry: 14,
          rot: 0.08,
          color: 'rgba(186, 218, 232, 0.88)',
          pulse: !visited.includes('dream_space'),
          detectRadius: 8.5,
        },
        {
          label: '远征列车 · 8大事件',
          jumpId: 'recruit',
          x: 0.0,
          z: -17.0,
          rx: 34,
          ry: 12,
          rot: 0,
          color: 'rgba(242, 166, 146, 0.86)',
          pulse: !visited.includes('recruit'),
          detectRadius: 12.0,
        },
        ...(seaBayScene ? [{
          label: '军工外海码头',
          jumpId: 'sea_bay',
          x: seaBayScene.dockPosW.x,
          z: seaBayScene.dockPosW.z,
          rx: 22,
          ry: 18,
          rot: -0.4,
          color: 'rgba(116, 198, 222, 0.86)',
          pulse: !visited.includes('sea_bay'),
          detectRadius: 8.5,
        }] : []),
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
      return null;
    },
    onSelectZone(target) {
      const jumpId = typeof target === 'string' ? target : (target?.jumpId || target?.id);
      if(jumpId) navigateDistrict(jumpId);
    },
  });

  // 全景地标跟随 3D 锚点，放大后让位给展项标牌。
  const worldLabels = createWorldLabelsUI({
    camera,
    getCamera: getActiveCamera,
    isVisible: () => !tourLens.active && (appState === 'roam' || overviewMode) && (!overviewMode || camRig.curZoom <= Math.max(0.36,overviewZoom+0.02)) && !homeIslandScene.isActive() && !inspectingGacha && !gachaUI.isOverlayOpen() && !getStoryDialogueUI().isOpen() && !portalBootIntro.isActive() && !starterPicker.isActive(),
    isOverview: () => overviewMode,
    isTrainRide: () => false,
    getTrainRefPos: () => activeChar.position,
    rideRange: 24.5,
    rideMaxVisible: 2,
    zones: [
      { id: 'entrance', num: '01', label: '入园欢迎站', x: entranceCfg.x, y: 4.1, z: entranceCfg.z, color: '#D65B4A', core: true },
      { id: 'gacha', num: '02', label: '星光抽卡', x: gachaCfg.x - 2.4, y: 4.6, z: gachaCfg.z, color: '#E59A3C', core: true },
      { id: 'stadium_2034', num: '03', label: '2034杯·成长看台', x: stadium2034Cfg.x, y: 5.0, z: stadium2034Cfg.z - 1.8, color: '#3554A8', core: true },
      { id: 'recruit', num: '04', label: '远征列车', x: 0.0, y: 4.4, z: -18.0, color: '#C26652', core: true },
      { id: 'brand_reserved', num: '05', label: '小将品牌馆', x: brandCfg.x, y: 4.3, z: brandCfg.z - 0.5, color: '#7FB7A8', core: true },
      { id: 'dream_space', num: '06', label: `军工造梦营 · ${MERCH_CATALOG.length}件联名展`, x: dreamCfg.x, y: 5.05, z: dreamCfg.z, color: '#6D865A', core: true },
      ...(seaBayScene ? [{ id: 'sea_bay', num: '07', label: '出海码头', x: 22.6, y: 4.6, z: -0.6, color: '#3B7BA8', core: true }] : []),
      { id: 'trophy_gallery', num: '08', label: '荣耀纪念台', x: trophyCfg?.x ?? 9.8, y: 3.1, z: (trophyCfg?.z ?? -5.8) + 0.5, color: '#E0B24C', core: true },
    ],
    onSelectZone: z => navigateDistrict(z.id),

  });

  // 04 远征列车 6 事件 & 2034 赛历多层级地标标牌（中景智能高亮最近点、近景顶部展示完整里程碑碑牌）
  const EXHIBIT_IDS = ['recruit', 'star_cup', 'italy_flip', 'lamasia_2026', 'pitch', 'espanyol_2026', 'porta_festa', 'surf_cup', 'cup2034'];
  const exhibitStageEntries = EXHIBIT_IDS
    .map((id) => allStageEntries.find((e) => e.cfg.id === id))
    .filter(Boolean);
  const eventLabels = new EventLabels(
    exhibitStageEntries,
    (id) => handleQuickJump(id),
    exhibitEntries,
    labelPreviews
  );

  const exhibitNav = createExhibitNavUI({
    onSelectStation: (id) => handleQuickJump(id),
    onExitFocus: () => {
      if (firstTour.exploring) firstTour.back();
      else setOverviewMode(true);
    },
  });

  let studioCamPreviewStageId = null;

  function releaseCustomPropFocus(propId = null) {
    if (!customPropFocus) return;
    if (!propId || customPropFocus.propId === propId) {
      customPropFocus = null;
    }
  }

  function standUpFromCustomSeat({ nudgeForward = true } = {}) {
    if (!seatedCustomSeat) return false;
    const seat = seatedCustomSeat;
    seatedCustomSeat = null;
    if (activeChar) {
      activeChar.root.position.y = 0;
      if (nudgeForward && seat.forward) {
        const nextPos = new THREE.Vector3(
          activeChar.position.x + seat.forward.x * 0.45,
          0,
          activeChar.position.z + seat.forward.z * 0.45
        );
        clampToWalkableDisc(nextPos);
        activeChar.setPosition(nextPos.x, nextPos.z);
      }
    }
    releaseCustomPropFocus(seat.propId);
    return true;
  }

  function sitOnCustomSeat(pose) {
    if (!pose || !activeChar) return;
    hasMoveTarget = false;
    pendingLockerOpen = false;
    suspendDribble();
    seatedCustomSeat = pose;
    activeChar.setPosition(pose.position.x, pose.position.z);
    activeChar.root.position.y = pose.seatOffsetY ?? 0.24;
    activeChar.heading = pose.heading;
    activeChar.targetHeading = pose.heading;
    activeChar.root.rotation.y = pose.heading;
    activeChar.playGesture('wave', 1.4);
    sfx.pop?.(2);
  }

  function createCustomPropInteractCtx() {
    return {
      burstConfetti(x, y, z, count = 22) {
        fxParticles.burst(x, y, z, count);
      },
      playSfx(kind) {
        if (kind === 'confetti') {
          sfx.confettiPop?.();
          sfx.cheer?.();
        } else if (kind === 'toggleOn') {
          sfx.lightOn?.();
        } else if (kind === 'toggleOff') {
          sfx.clack?.(0);
        } else {
          sfx.pop?.(2);
        }
      },
      sitOnSeat(pose) {
        sitOnCustomSeat(pose);
      },
      requestCameraFocus(camSpec) {
        if (!camSpec?.target) return;
        customPropFocus = {
          propId: camSpec.propId || '',
          target: camSpec.target.clone(),
          pitchDeg: camSpec.pitchDeg ?? 40,
          yawDeg: camSpec.yawDeg ?? camRig.curYaw,
          zoom: camSpec.zoom ?? 1.28,
          damp: camSpec.damp ?? 5.2,
          timer: camSpec.duration ?? 3.2,
        };
      },
      releaseCameraFocus(propId) {
        releaseCustomPropFocus(propId);
      },
    };
  }

  // 挂载伴随式创作者全粒度建造台（默认隐藏 0 污染，可通过 studioToggle 剥离）
  studioCtrl = await mountDevStudioIfEnabled({
    manifest,
    registry,
    scene,
    getActiveCamera,
    setOverviewMode,
    isOverviewMode: () => overviewMode,
    getOverviewTarget: () => overviewTarget,
    getCamRig: () => camRig,
    onPreviewStageCam: (id) => {
      studioCamPreviewStageId = id || null;
    },
    isHubWorldVisible: () => hubWorldRevealed,
    onAfterApplyLayout: () => {
      if (!hubWorldRevealed) setHubWorldVisible(false);
      else applyWorldDetailLevel(worldDetailLevel);
    },
    onCustomPropRemoved: (id) => {
      if (seatedCustomSeat?.propId === id) standUpFromCustomSeat({ nudgeForward: false });
      releaseCustomPropFocus(id);
    },
    getViewportCenterGround() {
      pointerNDC.set(0, 0);
      raycaster.setFromCamera(pointerNDC, getActiveCamera());
      const out = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, out)) {
        return { x: out.x, z: out.z };
      }
      return { x: camRig.curTarget.x, z: camRig.curTarget.z };
    },
    onSyncSeaBay(bayCfg) {
      setGroundBayParams(paper, bayCfg);
      seaBayScene?.reposition?.(bayCfg);
    },
  });
  if (!hubWorldRevealed && studioCtrl?.customRoot) {
    studioCtrl.customRoot.visible = false;
  }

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
    miniMap.setVisible(miniMapPopupOpen);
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
    if (homeIslandScene.isActive()) return list;
    if (hubWorldRevealed && homePortalGroup?.userData?.hitMesh) list.push(homePortalGroup.userData.hitMesh);
    if (companionChar && companionChar.root.visible) list.push(companionChar.hitMesh);
    if (seaBayScene?.clickables?.length) list.push(...seaBayScene.clickables);
    if (plazaPerimeterProps?.clickables?.length) list.push(...plazaPerimeterProps.clickables);
    if (hubWorldRevealed && !studioCtrl?.isEditDragActive?.()) {
      const customMeshes = studioCtrl?.getCustomInteractiveMeshes?.();
      if (customMeshes?.length) list.push(...customMeshes);
    }
    for (const { inst } of allStageEntries) {
      if (inst.thumbProxy?.hitMesh?.visible) list.push(inst.thumbProxy.hitMesh);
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
    if (seatedCustomSeat) standUpFromCustomSeat({ nudgeForward: false });
    releaseCustomPropFocus();
    pendingLockerOpen = false;
    moveTarget.set(groundPointerTarget.x, 0, groundPointerTarget.z);
    if (homeIslandScene.isActive()) homeIslandScene.clampToIsland(moveTarget);
    else clampToWalkableDisc(moveTarget);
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
    if (pendingCustomPropClick && e.pointerId === pendingCustomPropClick.pointerId) {
      if (Math.hypot(e.clientX - pendingCustomPropClick.downX, e.clientY - pendingCustomPropClick.downY) > 6) {
        pendingCustomPropClick = null;
      }
    }
    if (studioCtrl?.handlePointerMove?.(e)) {
      renderer.domElement.style.cursor = 'grabbing';
      return;
    }
    if (homeIslandScene.isActive() && appState === 'roam') {
      if (!homeIslandScene.isBuildMode()) {
        if (groundPress.move(e)) return;
        setPointerNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, getActiveCamera());
        const hovPortal = homeIslandScene.handlePointerMove(raycaster);
        renderer.domElement.style.cursor = hovPortal ? 'pointer' : 'default';
        return;
      }
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, getActiveCamera());
      homeIslandScene.handlePointerMove(raycaster);
      renderer.domElement.style.cursor = 'pointer';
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
    if (boatSailingNow && boatDragging && appState === 'roam') {
      boatLookYaw -= (e.clientX - boatLastX) * 0.0055;
      boatLookPitch = THREE.MathUtils.clamp(boatLookPitch - (e.clientY - boatLastY) * 0.0042, -0.35, 0.35);
      boatLastX = e.clientX;
      boatLastY = e.clientY;
      renderer.domElement.style.cursor = 'grabbing';
      return;
    }
    if (groundPress.move(e)) return;
    if (appState === 'cover') {
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, getActiveCamera());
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

    if ((inspectingGacha || gachaDragging) && !gachaUI.isOverlayOpen()) {
      if (gachaDragging) {
        const dx = e.clientX - gachaDragX;
        const dy = e.clientY - gachaDragY;
        gachaDragMoved += Math.hypot(dx, dy);
        gachaDragX = e.clientX;
        gachaDragY = e.clientY;
        gachaScene.spinBy(dx * 0.012);
        gachaPitchOffset = THREE.MathUtils.clamp(gachaPitchOffset + dy * 0.08, -9, 14);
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
      const hits = interactives.length ? raycaster.intersectObjects(interactives, false) : [];
      const hitObj = hits.length > 0 ? hits[0].object : null;
      const tutorialNow = Boolean(firstTour?.active || onboardingGuide?.isOpen());
      brandPlazaScene?.setHoverObject?.(hitObj);
      dreamSpaceScene?.setHoverObject(hitObj);
      trophyGalleryScene?.setHoverObject?.(hitObj);
      entranceScene?.setHoverObject?.(tutorialNow ? null : hitObj);
      renderer.domElement.style.cursor = (hitObj && !(tutorialNow && hitObj === entranceScene?.pickSign)) ? 'pointer' : 'default';
    }
  });

  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (onboardingGuide.isOpen() || (firstTour.active && !firstTour.exploring && !firstTour.picking && !firstTour.walking)) return;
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
    if (!firstTour.active && !e.shiftKey && studioCtrl?.handlePointerDown?.(e)) {
      renderer.domElement.style.cursor = 'grabbing';
      return;
    }
    initAudio();
    handleCanvasPress(e);
  });

  function handleCanvasPress(e) {
    if (appState === 'cover') {
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, getActiveCamera());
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
    if (starterPicker.isActive()) {
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, getActiveCamera());
      starterPicker.handleClick(raycaster);
      return;
    }
    if (boatSailingNow && appState === 'roam' && !isSceneModalBusy()) {
      hasMoveTarget = false;
      pendingLockerOpen = false;
      boatDragging = true;
      boatLastX = e.clientX;
      boatLastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
      return;
    }
    if (firstTour.walking) {
      if (intersectGround(e.clientX, e.clientY, groundPointerTarget)) {
        const clamped = clampToTourWalk(groundPointerTarget.x, groundPointerTarget.z, 0.95);
        moveTarget.set(clamped.x, 0, clamped.z);
        hasMoveTarget = true;
        spawnRipple(moveTarget.x, moveTarget.z);
        sfx.tick();
      }
      return;
    }
    if (!canRoam() || dribbleSystem.charging) return;

    // On a detour only the current exhibit receives ray hits. Never fall through
    // to the ground, a neighbouring island or another character.
    if (firstTour.exploring) {
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, getActiveCamera());
      if (firstTour.detail === 'stadium_2034') {
        pressCup(e);
      } else {
        const inst = stages[firstTour.detail];
        const hit = raycaster.intersectObjects(inst?.clickables || [], false)[0]?.object;
        if (hit && !hit.userData?.onStageClick?.()) {
          if (inst.handleClick?.(hit, activeChar) && inst === dreamSpaceScene) {
            grantExplorationReward('exp_dream_space', dreamSpaceScene.focusTarget);
          }
        }
      }
      return;
    }

    if (homeIslandScene.isActive()) {
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, getActiveCamera());
      const hRes = homeIslandScene.handlePointerDown(raycaster);
      if (hRes?.exitHome) {
        exitHomeIsland();
        return;
      }
      if (!homeIslandScene.isBuildMode()) {
        if (groundPress.down(e)) {
          hasMoveTarget = false;
          renderer.domElement.setPointerCapture(e.pointerId);
          return;
        }
        if (hRes?.walkTo) {
          moveTarget.set(hRes.walkTo.x, 0, hRes.walkTo.z);
          homeIslandScene.clampToIsland(moveTarget);
          hasMoveTarget = true;
          spawnRipple(moveTarget.x, moveTarget.z);
          sfx.tick();
        }
      }
      return;
    }

    setPointerNDC(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNDC, getActiveCamera());

    if (hubWorldRevealed && homePortalGroup?.userData?.hitMesh) {
      if (raycaster.intersectObject(homePortalGroup.userData.hitMesh, false).length > 0) {
        enterHomeIsland({ buildMode: false });
        return;
      }
    }

    // 1. 点击了任意伙伴角色 → 直接切换操控该角色！
    const otherHitMeshes = playableRoster
      .filter((ch) => ch !== activeChar && ch.root.visible)
      .map((ch) => ch.hitMesh);
    const charHits = raycaster.intersectObjects(otherHitMeshes, false);
    if (charHits.length > 0) {
      switchToCharacter(charHits[0].object.userData.character);
      return;
    }

    // 2. 点击已展开的中央抽卡广场（扭蛋塔/5位立卡/票根亭/初心长凳）
    if (gachaScene.state === 'ready' && gachaScene.clickables.length) {
      const gHits = raycaster.intersectObjects(gachaScene.clickables, false);
      if (gHits.length > 0) {
        // 只从塔身起拖时旋转抽卡机，地面仍归人物行走。
        if (gHits[0].object === gachaScene.bodyHit && gachaUI.isPlazaVisible()) {
          gachaDragging = true;
          gachaDragX = e.clientX;
          gachaDragY = e.clientY;
          gachaDragMoved = 0;
          return;
        }
        gachaScene.handleClick(gHits[0].object);
        return;
      }
    }

    // 3.5 点击中央广场外圈交互小道具（自动售货机 / 梦想邮筒）
    if (hubWorldRevealed && plazaPerimeterProps?.clickables?.length) {
      const ppHits = raycaster.intersectObjects(plazaPerimeterProps.clickables, false);
      if (ppHits.length > 0 && plazaPerimeterProps.handleClick(ppHits[0].object)) {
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

    // 7. 04 远征列车缩略模型点击直达聚焦交互
    const z04Thumbs = ZONE04_IDS
      .map((id) => stages[id]?.thumbProxy?.hitMesh)
      .filter((h) => h && h.visible);
    if (z04Thumbs.length) {
      const zHits = raycaster.intersectObjects(z04Thumbs, false);
      if (zHits.length > 0) {
        const zid = zHits[0].object.userData?.zone04ThumbId;
        if (zid) {
          sfx.pop?.(2);
          handleQuickJump(zid);
          return;
        }
      }
    }

    // 7b. 2034立体赛历翻页与展区交互
    if (pressCup(e)) return;
    function pressCup(e) {
      if (!cup2034Scene?.root?.visible || cup2034Scene.state !== 'ready') return false;
      if (cup2034Scene.playingTap?.(raycaster)) {
        sfx.pop?.(1);
        return true;
      }
      if (cup2034Scene.clickables?.length) {
        const cHits = raycaster.intersectObjects(cup2034Scene.clickables, false);
        if (cHits.length > 0) {
          const hitObj = cHits[0].object;
          if (hitObj.userData?.onStageClick?.()) return true;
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
            return true;
          }
          const cupAct = hitObj.userData?.cupAction;
          if (cupAct === 'nextPage' || cupAct === 'previousPage') {
            cup2034Scene.beginTurn(cupAct === 'nextPage' ? 1 : -1);
            if (cup2034Scene.turn) cup2034Scene.turn.held = false;
            sfx.fabric?.();
            return true;
          }
          if (cup2034Scene.handleClick?.(hitObj)) return true;
        }
      }
    }
    const inTutorialNow = Boolean(firstTour?.active || onboardingGuide?.isOpen());
    entranceScene?.setTutorialMode?.(inTutorialNow);
    for (const inst of modularInteractives) {
      if (inst === cup2034Scene) continue;
      if ((inst.state === 'ready' || inst.state === 'dormant') && inst.clickables.length) {
        const hits = raycaster.intersectObjects(inst.clickables, false);
        if (hits.length > 0) {
          const hitObj = hits[0].object;
          if (inst === seaBayScene && hitObj.userData?.seaBayAction === 'board_boat') {
            handleEnterBoat('fp');
            return;
          }
          if (hitObj.userData?.onStageClick?.()) return;
          if (inst.handleClick?.(hitObj, activeChar)) {
            if (inst === entranceScene && hitObj?.userData?.entranceAction === 'checkin') {
              grantExplorationReward('exp_entrance_checkin', entranceScene.focusTarget);
            } else if (inst === brandPlazaScene && hitObj?.userData?.brandAction === 'mascot_jump') {
              grantExplorationReward('exp_honor_mascot', brandPlazaScene.focusTarget);
            } else if (inst === dreamSpaceScene && hitObj?.userData?.dreamAction) {
              grantExplorationReward('exp_dream_space', dreamSpaceScene.focusTarget);
            }
            return;
          }
          if (hitObj.userData?.action && inst.start?.(hitObj.userData.action)) return;
        }
      }
    }

    // 7.5 Studio 外部动态交互 GLB（仅在漫游态且非 F2 直拖时响应，抬手位移 <= 6px 触发以防拖拽视角误触）
    if (hubWorldRevealed && !studioCtrl?.isEditDragActive?.()) {
      const customMeshes = studioCtrl?.getCustomInteractiveMeshes?.() || [];
      if (customMeshes.length) {
        const customHits = raycaster.intersectObjects(customMeshes, false);
        if (customHits.length > 0) {
          const hitObj = customHits[0].object;
          const ctrl = studioCtrl.getCustomControllerByObject?.(hitObj);
          if (ctrl) {
            pendingCustomPropClick = {
              hitObj,
              controller: ctrl,
              downX: e.clientX,
              downY: e.clientY,
              pointerId: e.pointerId,
            };
            return;
          }
        }
      }
    }

    // 8. 第一视角下点击空地改为拖拽环顾四周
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
    if (pendingCustomPropClick && e.pointerId === pendingCustomPropClick.pointerId) {
      const pending = pendingCustomPropClick;
      pendingCustomPropClick = null;
      if (
        canRoam() &&
        !studioCtrl?.isEditDragActive?.() &&
        Math.hypot(e.clientX - pending.downX, e.clientY - pending.downY) <= 6
      ) {
        pending.controller.handleClick(pending.hitObj, createCustomPropInteractCtx());
      }
      return;
    }
    if (studioCtrl?.handlePointerUp?.()) {
      renderer.domElement.style.cursor = overviewMode ? 'grab' : 'default';
      return;
    }
    if (activeSceneDrag === 'cup2034') {
      if (cupDragKey) cup2034Scene.endDrag?.(cupDragKey);
      cupDragKey = null;
      activeSceneDrag = null;
      renderer.domElement.style.cursor = 'default';
      return;
    }
    if (boatDragging) {
      boatDragging = false;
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
        setPointerNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, getActiveCamera());
        if (entranceScene.pickSign?.visible && raycaster.intersectObject(entranceScene.pickSign, false).length) {
          openStarterPickerRef({ immediate: true });
          return;
        }
        // 总览点中帐篷时先落到营地，再在营地视角打开展摊。
        if (dreamSpaceScene?.root.visible && dreamSpaceScene.bounceTargets.get('tent')?.visible
          && raycaster.intersectObjects(dreamSpaceScene.clickables, false)[0]?.object.userData.dreamAction === 'tent') {
          visitTentFromOverview();
          return;
        }
        // 总览点中品牌馆缩略模型任意部位 -> 统一走进入品牌馆逻辑，禁止隔空误投
        if (brandPlazaScene?.root?.visible && brandPlazaScene.clickables.length
          && raycaster.intersectObjects(brandPlazaScene.clickables, false).length > 0) {
          navigateDistrict('brand_reserved');
          sfx.pop?.(2);
          return;
        }
        const thumbMeshes = ZONE04_IDS
          .map((id) => stages[id]?.thumbProxy?.hitMesh)
          .filter((h) => h && h.visible);
        const tHits = thumbMeshes.length ? raycaster.intersectObjects(thumbMeshes, false) : [];
        if (tHits.length > 0 && tHits[0].object.userData?.zone04ThumbId) {
          handleQuickJump(tHits[0].object.userData.zone04ThumbId);
          sfx.pop?.(2);
          return;
        }
        const pt = new THREE.Vector3();
        if (intersectGround(e.clientX, e.clientY, pt)) {
          const landing = clampToWalkableDisc(pt.clone(), walkRadius - 1);
          const tx = landing.x;
          const tz = landing.z;
          // 优先检查是否点中了某个展区附近，若是则直接平滑推近至该展区
          let nearestStage = null;
          let nearestD = 6.2;
          for (const { cfg, inst } of allStageEntries) {
            if (cfg.id === 'cup2034') continue;
            const d = Math.hypot(tx - inst.cx, tz - inst.cz);
            if (d < nearestD) {
              nearestD = d;
              nearestStage = cfg.id;
            }
          }
          if (nearestStage) {
            handleQuickJump(nearestStage);
          } else {
            activeChar.setPosition(tx, tz);
            setOverviewMode(false, { target: new THREE.Vector3(tx, 0.45, tz) });
          }
          sfx.pop?.(2);
        }
      }
    }
    if (gachaDragging) {
      gachaDragging = false;
      renderer.domElement.style.cursor = 'default';
      if ((inspectingGacha || gachaUI.isPlazaVisible()) && !gachaUI.isOverlayOpen() && gachaDragMoved < 9) {
        setPointerNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, getActiveCamera());
        if (raycaster.intersectObjects(gachaScene.clickables, false).length > 0) {
          gachaUI.openPackOverlay();
        }
      }
    }
  });
  function cancelPointerInput() {
    pendingCustomPropClick = null;
    studioCtrl?.handlePointerUp?.();
    groundPress.cancel();
    gachaDragging = false;
    overviewDragging = false;
    freeOrbiting = false;
    fpDragging = false;
    boatDragging = false;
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
    resetTourClock = true;
    setAudioHidden(document.hidden);
    if (document.hidden) cancelWindowInput();
  });

  // 全景大俯瞰 / 自由探索模式 & 3D 抽卡特写模式滚轮自由缩放！
  renderer.domElement.addEventListener('wheel', (e) => {
    if (overviewMode) {
      e.preventDefault();
      if (tourLens.active) return;
      overviewZoom = THREE.MathUtils.clamp(overviewZoom * (e.deltaY > 0 ? 0.90 : 1.11), 0.12, 1.65);
      return;
    }
    if ((!inspectingGacha && !gachaUI.isPlazaVisible()) || gachaUI.isOverlayOpen()) return;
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
    'font-family:var(--font-display)',
  ].join(';');
  document.body.appendChild(trainFPrompt);

  // 展项已有独立交互提示，普通建筑只点亮最近的一处。
  const landmarks = [
    { id: 'entrance', scene: entranceScene, radius: 7.6 },
    { id: 'gacha', scene: gachaScene, radius: gachaCfg.focusRadius || 7.5 },
    { id: 'stadium_2034', scene: stadium2034Scene, radius: 10.5 },
    { id: 'locker', scene: lockerScene, radius: 5.5 },
    { id: 'trophy_gallery', scene: trophyGalleryScene, radius: 8.6 },
    { id: 'brand_reserved', scene: brandPlazaScene, radius: 8.6 },
    { id: 'dream_space', scene: dreamSpaceScene, radius: 8.6 },
    { id: 'sea_bay', scene: seaBayScene, center: seaBayScene?.dockPosW, radius: 8.5 },
  ];
  const landmarkLight = createLandmarkLight();
  let nearby = null;

  window.addEventListener('keydown', (e) => {
    if (starterPicker.isActive() && !e.ctrlKey && !e.metaKey && !e.altKey &&
        ['ArrowLeft', 'ArrowRight', 'KeyC'].includes(e.code)) {
      e.preventDefault();
      if (!e.repeat) starterPicker.step(e.code === 'ArrowLeft' ? -1 : 1);
      return;
    }
    if (firstTour.active) {
      if (firstTour.walking && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        keys.add(e.code);
        e.preventDefault();
        return;
      }
      if (firstTour.exploring && !e.repeat && ZONE04_IDS.includes(firstTour.detail) && !isSceneModalBusy()) {
        if (e.key === 'ArrowLeft') exhibitNav.step(-1);
        if (e.key === 'ArrowRight') exhibitNav.step(1);
      }
      return;
    }
    const tag = document.activeElement?.tagName;
    if (e.code!=='Escape' && ['INPUT','SELECT','TEXTAREA'].includes(tag)) return;

    const dialog=[mailboxModal,shareModal,onboardingGuide,questCenterUI].find(x=>x?.isOpen());
    if(dialog){
      if(e.code==='Escape') dialog.close();
      return;
    }
    if (bagUI.isBusy()) {
      if(e.code==='Escape') bagUI.closeNotebook();
      return;
    }
    if(starterPicker.isActive()) return;
    if(gachaUI.isOverlayOpen()){
      if(e.code==='Escape') gachaUI.back();
      return;
    }
    if(brandPlazaScene?.isModalBusy?.()) return;
    if(inspectingGacha && e.code!=='Escape')return;
    keys.add(e.code);
    if (e.code === 'Escape') {
      if(inspectingGacha){
        leaveGacha();
        return;
      }

      if (seatedCustomSeat) { standUpFromCustomSeat(); return; }
      if (customPropFocus) { releaseCustomPropFocus(); return; }
      if (homeIslandScene.isActive()) { exitHomeIsland(); return; }
      if (parkFlyover.isActive()) { parkFlyover.skip(); return; }
      if (seaBayScene?.isSailing?.()) { handleExitBoat(); return; }
      if (topTools.isPanelOpen()) { topTools.setPanelOpen(false); return; }
      if (focusedExhibitId) { focusedExhibitId = null; return; }
      if (overviewMode) { setOverviewMode(false); return; }

    }
    if (!e.repeat && appState === 'roam' && !overviewMode && focusedExhibitId && ZONE04_IDS.includes(focusedExhibitId) && !isSceneModalBusy()) {
      if (e.code === 'ArrowLeft') { e.preventDefault(); exhibitNav.step(-1); return; }
      if (e.code === 'ArrowRight') { e.preventDefault(); exhibitNav.step(1); return; }
    }
    if (appState === 'roam' && !e.repeat && !overviewMode && e.code === 'KeyE') {
      if (seatedCustomSeat) {
        e.preventDefault();
        standUpFromCustomSeat();
        return;
      }
      if (homeIslandScene.isActive()) {
        if (homeIslandScene.isNearExitPortal?.(activeChar.position)) {
          e.preventDefault();
          exitHomeIsland();
          return;
        }
      }
      if (seaBayScene?.isSailing?.()) {
        e.preventDefault();
        handleExitBoat();
        return;
      }
      if (canRoam() && seaBayScene?.isNearDock?.(activeChar.position, 5.2)) {
        e.preventDefault();
        handleEnterBoat('fp');
        return;
      }
      if (canRoam() && hubWorldRevealed && homePortalGroup?.visible) {
        const dPortal = Math.hypot(
          activeChar.position.x - homePortalGroup.position.x,
          activeChar.position.z - homePortalGroup.position.z
        );
        if (dPortal < 2.8) {
          e.preventDefault();
          enterHomeIsland({ buildMode: false });
          return;
        }
      }
      if (canRoam() && hubWorldRevealed && !studioCtrl?.isEditDragActive?.()) {
        const nearSeat = studioCtrl?.getNearestCustomSeat?.(activeChar.position, 2.6);
        if (nearSeat) {
          e.preventDefault();
          sitOnCustomSeat(nearSeat);
          return;
        }
      }
    }
    if (parkFlyover.isActive() && e.code === 'Space') {
      e.preventDefault();
      parkFlyover.skip();
      return;
    }
    if (appState === 'tutorial' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      closeTutorial();
      return;
    }
    if (appState === 'roam' && !e.repeat) {
      if (homeIslandScene.isBuildMode() && e.code === 'KeyR') {
        e.preventDefault();
        homeIslandScene.rotateSelected();
        return;
      }
      // M 键：一键切换全景大俯瞰视图
      if (e.code === 'KeyM' && !homeIslandScene.isActive()) {
        e.preventDefault();
        setOverviewMode();
        return;
      }
      // Space 或 B 键：一键切换「走路 ↔ 带球跑追球」姿态！
      if ((e.code === 'Space' || e.code === 'KeyB') && !homeIslandScene.isActive()) {
        e.preventDefault();
        if (seatedCustomSeat) standUpFromCustomSeat();
        handleToggleDribble();
      } else if (e.code === 'KeyC' && !homeIslandScene.isActive()) {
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

  window.__LR_REWARDS__ = {
    grantExploration: (taskId, label = '') => grantExplorationReward(taskId, null, label),
    claimDailyLogin: () => playerStore.claimDailyTask('daily_login'),
    claimDailyShare: () => playerStore.claimDailyTask('daily_share'),
    claimDailyNews: () => playerStore.claimDailyTask('daily_news'),
    claimSubmission: () => playerStore.claimSubmission(),
    claimSubmissionAdopted: (submissionId) => playerStore.claimSubmissionAdopted(submissionId),
    claimVersionReward: (versionId = 'version_museum_update', count = 5) => playerStore.claimVersionReward(versionId, count),
    openQuestCenter: (tab = 'all') => questCenterUI.open(tab),
    openOnboarding: () => onboardingGuide.open(0),
    getSummary: () => playerStore.getRewardSummary(),
  };

  // ==================== 实机 QA 多状态自动校验钩子 (?qa=...) ====================
  const qaMode = new URLSearchParams(window.location.search).get('qa');
  let qaFreeze = false;
  if (qaMode && qaMode !== 'cover') {
    const { runQAHarness } = await import('./qa/qaHarness.js');
    const qaRes = await runQAHarness(qaMode, {
      scene, camera, cover, paper, setGroundTurfBlend, setHubWorldVisible,
      parkSceneryRoot, world, playableRoster, lyu, redPlayer,
      spawnPos, camRig, allStageEntries,
      stages, cfgs, bagUI, miniMap, topTools, gachaUI,
      portalBootIntro, dribbleSystem, playerStore, tutorialEl,
      MAP_LIMIT_X, MAP_LIMIT_Z, walkRadius,
      seaBayScene, perspCam, setGroundBayEnabled, handleEnterBoat, plazaPerimeterProps,
      homeIslandScene, enterHomeIsland, exitHomeIsland, studioCtrl,
      setBoatSailingNow: (v) => { boatSailingNow = Boolean(v); },
      enterGachaCloseup, setOverviewMode, applyWorldDetailLevel, getBirdsEyePose,
      syncCameraProjection, applyCameraTransform,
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
    renderer.render(scene, cameraForRender());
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
      // QA 暂停的是场景动画，导览操作仍应能改变取景。
      updateParkTour(Math.max(0, now - lastNow) / 1000);
      lastNow = now;
      worldLabels.update(activeChar.position);
      f3Debug.update();
      renderer.render(scene, cameraForRender());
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
      stateTimer += Math.min(0.45, elapsed);
      const p = Math.min(1, stateTimer / 0.26);
      cover.setCheckProgress(p);
      if (stateTimer >= 0.34) {
        appState = 'tilting';
        stateTimer = 0;
        playableRoster.forEach((ch, idx) => {
          const sp = initialSpawns.get(ch);
          ch.root.visible = ch === activeChar;
          ch.setPosition(sp.x, sp.z);
          ch.heading = THREE.MathUtils.degToRad(-30 - idx * 6);
          ch.targetHeading = ch.heading;
          if (ch === activeChar) ch.playGesture('hello', 2.4);
        });
        sfx.boing(1);
      }
    }

    // 2. 1.2s 正俯视 → 公园全局鸟瞰预览平滑切入（保留核心体块与区块分隔造景，隐藏零碎细节）
    if (appState === 'tilting') {
      stateTimer += Math.min(0.45, elapsed);
      const u = Math.min(1, stateTimer / 1.2);
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

      cover.setFade(Math.max(0, 1 - ease * 1.45));
      setGroundTurfBlend(paper, ease);
      if (!hubWorldRevealed && u > 0.14) {
        setHubWorldVisible(true);
        parkSceneryRoot.revealAllProps?.(true);
        for (const { inst } of allStageEntries) {
          if (inst === stadium2034Scene) stadium2034Scene.forceBuilt?.(2026);
          else inst.forceBuilt?.();
        }
        applyWorldDetailLevel(0);
      }

      const birdsEye = getBirdsEyePose();
      camRig.curPitch = THREE.MathUtils.lerp(90, birdsEye.pitchDeg, ease);
      camRig.curYaw = THREE.MathUtils.lerp(0, birdsEye.yawDeg, ease);
      camRig.curZoom = Math.exp(THREE.MathUtils.lerp(0, Math.log(Math.max(0.10, birdsEye.zoom)), ease));
      camRig.curTarget.set(
        THREE.MathUtils.lerp(0, birdsEye.target.x, ease),
        THREE.MathUtils.lerp(0, 0.45, ease),
        THREE.MathUtils.lerp(-0.35, birdsEye.target.z, ease)
      );
      camRig.goalPitch = birdsEye.pitchDeg;
      camRig.goalYaw = birdsEye.yawDeg;
      camRig.goalZoom = birdsEye.zoom;
      camRig.goalTarget.copy(camRig.curTarget);

      if (activeChar) {
        const popU = THREE.MathUtils.clamp((stateTimer - 0.10) / 0.68, 0, 1);
        const elastic = popU <= 0 ? 0 : (popU >= 1 ? 1 : Math.pow(2, -8 * popU) * Math.sin((popU * 9 - 0.75) * 2.094) + 1);
        activeChar.visibleScale = Math.max(0.001, elastic);
        activeChar.body.position.y = Math.sin(popU * Math.PI) * 0.72;
      }

      syncCameraProjection('roam');
      applyCameraTransform();

      if (u >= 1) {
        cover.setFade(0);
        playableRoster.forEach((ch) => { ch.visibleScale = 1; });
        tutorialShown = true;
        appState = 'roam';
        setOverviewMode(true, { instant: true, force: true });
        if (!qaModeParam) {
          if (!playerStore.hasGranted(ONBOARDING_TASK.id)) onboardingGuide.open();
          else if (playerStore.profile.firstTour) firstTour.start();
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
        grantExplorationReward('exp_locker_jersey', lockerScene.jerseyWorldPos);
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

    const walkingToGacha = firstTour.walking;
    const roamReady = (canRoam() && !firstTour.active) || walkingToGacha;
    if (roamReady && !walkingToGacha && dribbleEnabled && !pendingLockerOpen && !homeIslandScene.isActive() && !seatedCustomSeat) {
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
      if (hasKeyInput) {
        if (seatedCustomSeat) standUpFromCustomSeat({ nudgeForward: false });
        releaseCustomPropFocus();
      }
      if (seatedCustomSeat) {
        // 保持角色平滑贴合在 SEAT_* 节点位置与 +Z 朝向
        if (seatedCustomSeat.seatNode) {
          seatedCustomSeat.seatNode.getWorldPosition(seatedCustomSeat.position);
        }
        activeChar.root.position.x = THREE.MathUtils.damp(activeChar.root.position.x, seatedCustomSeat.position.x, 12, dt);
        activeChar.root.position.z = THREE.MathUtils.damp(activeChar.root.position.z, seatedCustomSeat.position.z, 12, dt);
        activeChar.root.position.y = seatedCustomSeat.seatOffsetY ?? 0.24;
        activeChar.targetHeading = seatedCustomSeat.heading;
        hasMoveTarget = false;
      }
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
        mapRadius: isOnPierCorridor(activeChar.position.x, activeChar.position.z) ? 46.5 : walkRadius,
      });

      if (drStep.handled) {
        moving = drStep.moving;
        speedNorm = drStep.speedNorm;
        clampToWalkableDisc(activeChar.position);
      } else if (hasInput && wantDir) {
        const maxSpd = 3.85;
        const slow = hasKeyInput ? 1.0 : Math.min(1, distToFinal / 0.65);
        const step = hasKeyInput ? maxSpd * dt : Math.min(distToFinal, maxSpd * (0.4 + 0.6 * slow) * dt);
        const prevX = activeChar.position.x, prevZ = activeChar.position.z;
        activeChar.position.x = THREE.MathUtils.clamp(prevX + wantDir.x * step, -MAP_LIMIT_X, MAP_LIMIT_X);
        activeChar.position.z = THREE.MathUtils.clamp(prevZ + wantDir.z * step, -MAP_LIMIT_Z, MAP_LIMIT_Z);
        if (walkingToGacha) {
          const clamped = clampToTourWalk(activeChar.position.x, activeChar.position.z);
          activeChar.position.x = clamped.x;
          activeChar.position.z = clamped.z;
          world.resolve(activeChar.position, 0.32);
        } else if (homeIslandScene.isActive()) {
          homeIslandScene.clampToIsland(activeChar.position);
        } else {
          clampToWalkableDisc(activeChar.position);
          world.resolve(activeChar.position, 0.32);
        }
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

      // 统一检测全部场景的「到场自动触发生长 (0→1)」与「离开自动收起 (1→0)」（家园小岛与新手走路指引内跳过）
      if (walkingToGacha) {
        updateTourWalkGuide(dt);
        const goalDist = Math.hypot(activeChar.position.x - TOUR_WALK_GOAL.x, activeChar.position.z - TOUR_WALK_GOAL.y);
        firstTour.updateWalkDistance(goalDist);
        if (goalDist <= TOUR_WALK_ARRIVE_R) {
          hasMoveTarget = false;
          moving = false;
          speedNorm = 0;
          sfx.pop?.(2);
          fxParticles.burst(TOUR_WALK_GOAL.x, 0.85, TOUR_WALK_GOAL.y, 18);
          firstTour.arrivedGacha();
        }
      } else if (!homeIslandScene.isActive()) {
        for (const { cfg, inst } of allStageEntries) {
          const d = Math.hypot(activeChar.position.x - inst.cx, activeChar.position.z - inst.cz);
          const trigR = cfg.triggerRadius || 3.65;
          const colR = cfg.collapseRadius || ((cfg.focusRadius || 5.2) + 1.4);

          if (d < trigR && (inst.state === 'dormant' || inst.state === 'collapsing')) {
            const wasDormant = inst.state === 'dormant';
            inst.triggerBuild();
            fxParticles.burst(inst.cx, 1.2, inst.cz, 20);
            playerStore.markStageVisited(cfg.id)?.then?.(notifyUnlockedHomeProps);
            if (wasDormant && !hasKeyInput && !dribbleSystem.charging && !pendingLockerOpen) {
              const sp = inst.standSpot;
              moveTarget.copy(sp);
              hasMoveTarget = true;
            }
          } else if (cfg.collapsible && d > colR && (inst.state === 'ready' || inst.state === 'building')) {
            inst.triggerCollapse();
          }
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

    // 4b. 老实狗自由漫游 NPC（仅在园区漫游态可见，选将及隔离场景自动隐藏）
    syncHonestDogVisibility();
    honestDogState.moving = false;
    honestDogState.speedNorm = 0;
    if (honestDog.root.visible && appState === 'roam' && !starterPicker.isActive() && !homeIslandScene.isActive()) {
      honestDogState.greetCooldown = Math.max(0, honestDogState.greetCooldown - dt);
      const dogDist = Math.hypot(
        activeChar.position.x - honestDog.position.x,
        activeChar.position.z - honestDog.position.z
      );
      if (dogDist < 2.6) {
        honestDogState.goal = null;
        honestDog.faceTowards(
          activeChar.position.x - honestDog.position.x,
          activeChar.position.z - honestDog.position.z
        );
        if (honestDogState.greetCooldown <= 0) {
          honestDog.playHello(1.5);
          honestDogState.greetCooldown = 4.8;
        }
        if (dogDist < 0.78 && dogDist > 1e-4) {
          const push = (0.78 - dogDist) * 0.5;
          honestDog.position.x += ((honestDog.position.x - activeChar.position.x) / dogDist) * push;
          honestDog.position.z += ((honestDog.position.z - activeChar.position.z) / dogDist) * push;
        }
      } else {
        honestDogState.wanderTimer -= dt;
        if (honestDogState.wanderTimer <= 0 && !honestDogState.goal) {
          honestDogState.wpIndex = (honestDogState.wpIndex + 1 + Math.floor(Math.random() * 2)) % HONEST_DOG_WAYPOINTS.length;
          const wp = HONEST_DOG_WAYPOINTS[honestDogState.wpIndex];
          honestDogState.goal = new THREE.Vector3(
            wp.x + (Math.random() - 0.5) * 1.4,
            0,
            wp.y + (Math.random() - 0.5) * 1.4
          );
        }
        if (honestDogState.goal) {
          const ddx = honestDogState.goal.x - honestDog.position.x;
          const ddz = honestDogState.goal.z - honestDog.position.z;
          const dd = Math.hypot(ddx, ddz);
          if (dd > 0.14) {
            const dSpd = 1.45;
            const prevDx = honestDog.position.x, prevDz = honestDog.position.z;
            honestDog.position.x += (ddx / dd) * Math.min(dd, dSpd * dt);
            honestDog.position.z += (ddz / dd) * Math.min(dd, dSpd * dt);
            world.resolve(honestDog.position, 0.36);
            // 避开南门选将区与海湾水域
            honestDog.position.x = THREE.MathUtils.clamp(honestDog.position.x, -4.0, 12.0);
            honestDog.position.z = THREE.MathUtils.clamp(honestDog.position.z, -6.5, 9.5);
            const dMoved = Math.hypot(honestDog.position.x - prevDx, honestDog.position.z - prevDz);
            if (dMoved > 0.0005) {
              honestDogState.moving = true;
              honestDogState.speedNorm = 0.52;
              honestDog.faceTowards(ddx, ddz);
              world.stepFootprints(honestDog.position, honestDog.heading, dMoved, honestDog.footprintKind, 0.34);
            } else {
              honestDogState.goal = null;
              honestDogState.wanderTimer = 2.0 + Math.random() * 2.2;
            }
          } else {
            honestDogState.goal = null;
            honestDogState.wanderTimer = 2.0 + Math.random() * 2.4;
          }
        }
      }
      honestDog.update(dt, honestDogState.moving, honestDogState.speedNorm);
    }

    // 检测踢出的自由足球是否命中中央扭蛋塔小球门
    if (dribbleSystem.projectiles && dribbleSystem.projectiles.length) {
      const gGoal = gachaScene.getGoalTargetWorld();
      for (const shot of dribbleSystem.projectiles) {
        if (!shot.group.visible) {
          shot._hitGacha = false;
          continue;
        }
        if (!shot._hitGacha && Math.hypot(shot.pos.x - gGoal.x, shot.pos.z - gGoal.z) < gGoal.r) {
          shot._hitGacha = true;
          shot.group.visible = false;
          gachaScene.triggerShootSpin();
        }
      }
    }

    // 5. 更新全部场景与角色动画
    parkSceneryRoot.updateProps?.(dt);
    plazaPerimeterProps?.update?.(dt);
    studioCtrl?.updateCustomProps?.(dt);
    fxParticles.update(dt);
    boatSailingNow = Boolean(appState === 'roam' && seaBayScene?.isSailing?.());
    if (boatSailingNow) {
      let throttle = 0;
      let steer = 0;
      const touch = seaBayScene.getTouchInput?.();
      if (keys.has('KeyW') || keys.has('ArrowUp')) throttle += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) throttle -= 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) steer += 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) steer -= 1;
      if (touch) {
        throttle += touch.throttle || 0;
        steer += touch.steer || 0;
      }
      throttle = THREE.MathUtils.clamp(throttle, -1, 1);
      steer = THREE.MathUtils.clamp(steer, -1, 1);
      seaBayScene.setBoatInput({ throttle, steer });
      hasMoveTarget = false;
      moving = false;
      speedNorm = 0;
    } else {
      seaBayScene?.setBoatInput?.({ throttle: 0, steer: 0 });
    }
    // 家园通知条自动淡出 + 实体传送门提示
    if (homeToastTimer > 0) {
      homeToastTimer -= dt;
      if (homeToastTimer <= 0) homeToastEl.style.opacity = '0';
    }
    if (homePortalGroup?.userData?.veil && homePortalGroup.visible) {
      homePortalGroup.userData.veil.material.opacity = 0.22 + Math.sin(now * 0.0026) * 0.07;
    }
    homeIslandScene.update(dt, now * 0.001);

    const hudFree = !firstTour.active && canRoam() && !boatSailingNow && !overviewMode && !inspectingGacha && !gachaUI.isOverlayOpen() && !parkFlyover.isActive() && !portalBootIntro.isActive() && !getStoryDialogueUI().isOpen();
    if (hudFree) {
      if (homeIslandScene.isActive()) {
        if (homeIslandScene.isNearExitPortal?.(activeChar.position)) {
          homePortalPromptEl.textContent = '🌳 南门传送阵 · 按 E 键或点此返回十周年乐园';
          homePortalPromptEl.style.display = 'inline-flex';
        } else {
          homePortalPromptEl.style.display = 'none';
        }
      } else if (hubWorldRevealed && homePortalGroup?.visible) {
        const dPortal = Math.hypot(
          activeChar.position.x - homePortalGroup.position.x,
          activeChar.position.z - homePortalGroup.position.z
        );
        if (dPortal < 2.8) {
          homePortalPromptEl.textContent = '🏠 我的小将家园入口 · 按 E 键或点此进入';
          homePortalPromptEl.style.display = 'inline-flex';
        } else {
          homePortalPromptEl.style.display = 'none';
        }
      } else {
        homePortalPromptEl.style.display = 'none';
      }
    } else {
      homePortalPromptEl.style.display = 'none';
    }
    const homePortalPromptShown = homePortalPromptEl.style.display !== 'none';

    // 底部 E 键登船 / 落座悬浮提示
    if (!firstTour.active && appState === 'roam' && !boatSailingNow && !overviewMode && !inspectingGacha && !gachaUI.isOverlayOpen() && !parkFlyover.isActive() && !portalBootIntro.isActive() && !getStoryDialogueUI().isOpen() && !homePortalPromptShown) {
      if (seatedCustomSeat) {
        trainFPrompt.textContent = `🪑 ${seatedCustomSeat.label || '已落座打卡'} · 按 WASD / E / 点击地面起身`;
        trainFPrompt.style.display = 'inline-flex';
      } else if (canRoam()) {
        const nearDock = seaBayScene?.isNearDock?.(activeChar.position, 5.2);
        const nearSeat = hubWorldRevealed && !studioCtrl?.isEditDragActive?.()
          ? studioCtrl?.getNearestCustomSeat?.(activeChar.position, 2.6)
          : null;
        if (nearDock) {
          trainFPrompt.textContent = '⚓ 军工外海码头 · 按 E 键或点击码头/小船第一视角出海';
          trainFPrompt.style.display = 'inline-flex';
        } else if (nearSeat) {
          trainFPrompt.textContent = `🪑 ${nearSeat.label || '打卡落座'} · 按 E 键或点击落座`;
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

    // 活跃展项优先，其余区域按漫游半径识别。
    const nearAnyExhibit = hudFree && exhibitStageEntries.some(({ cfg, inst }) => (
      inst.root?.visible && inst.state !== 'dormant' && inst.state !== 'collapsing' &&
      Math.hypot(activeChar.position.x - inst.cx, activeChar.position.z - inst.cz) < (cfg.id === 'cup2034' ? 10.5 : (cfg.focusRadius || 5.8))
    ));
    const guideNearby = hudFree && !nearAnyExhibit && !focusedExhibitId && !homeIslandScene.isActive()
      && hubWorldRevealed && !window.__STUDIO_OPEN__?.() && !tourLens.active
      && !topTools.isPanelOpen() && !miniMapPopupOpen && !seatedCustomSeat && !customPropFocus
      && !homePortalPromptShown && homeToastTimer <= 0 && trainFPrompt.style.display === 'none';
    nearby = guideNearby ? nearestLandmark(landmarks, activeChar.position, nearby) : null;
    if (nearby && nearby.id !== activeZoneId) {
      activeZoneId = nearby.id;
      topTools.setActiveDistrict(activeZoneId);
    }
    const atTower = nearby?.id === 'gacha';
    gachaUI.setPlazaVisible(atTower || (inspectingGacha && !firstTour.active && !gachaUI.isOverlayOpen()));
    landmarkLight.update(nearby, dt);
    if (!atTower && !inspectingGacha && !gachaUI.isOverlayOpen()) {
      gachaZoomMul = 1;
      gachaPitchOffset = 0;
    }
    if (appState === 'roam') {
      activeChar.root.visible = !tourPreview.active && ((cameraMode !== 'first_person' && !isBoatFPCam()) || overviewMode || inspectingGacha);
    }
    gachaScene.update(dt, tourPreview.active ? null : activeChar);
    const nearLocker = Math.hypot(activeChar.position.x - lockerScene.cx, activeChar.position.z - lockerScene.cz) < (lockerCfg.focusRadius || 5.2);
    lockerScene.update(dt, nearLocker);
    let seaBayCam = null;
    const inTutorialNow = Boolean(firstTour?.active || onboardingGuide?.isOpen());
    entranceScene?.setTutorialMode?.(inTutorialNow);
    for (const inst of modularInteractives) {
      const resCam = inst.update(dt, appState === 'roam' && !tourPreview.active ? activeChar : null);
      if (inst === seaBayScene && resCam) seaBayCam = resCam;
    }
    northRailway?.update(dt);

    // 同步奶油玻璃全园 HUD 与按需展开的导览图
    const pickingNow = starterPicker.isActive();
    const inHome = homeIslandScene.isActive();
    const showTopTools = !firstTour.active && !onboardingGuide.isOpen() && !boatSailingNow && appState === 'roam' && !inHome && !pickingNow && !inspectingGacha && !gachaUI.isOverlayOpen() && !portalBootIntro.isActive() && !parkFlyover.isActive();
    topTools.setVisible(showTopTools);
    if (showTopTools) {
      const visitedCount = (playerStore.profile?.visitedStages || []).length;
      const tickets = playerStore.getGachaTickets?.() ?? 0;
      const serial = playerStore.profile?.serialNo || 'NO.002026';
      topTools.updateStats?.({ serial, collected: visitedCount, total: 16, tickets });
    }
    const showBagUI = showTopTools;
    bagUI.setVisible(showBagUI);
    const showMiniMap = miniMapPopupOpen && showTopTools;
    miniMap.setVisible(showMiniMap);
    if (showMiniMap) miniMap.update(now * 0.001);

    const yawRadNow = THREE.MathUtils.degToRad(camRig.curYaw);
    if (activeChar.root.visible) {
      activeChar.update(dt, moving, speedNorm, yawRadNow, dribbleSystem.active);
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
    if (overviewMode && !tourLens.active) {
      if (keys.has('KeyQ')) freeYaw += 58 * dt;
      if (keys.has('KeyE')) freeYaw -= 58 * dt;
    }
    if (appState === 'roam' || appState === 'tutorial') {
      let damp = 5.5;
      if (customPropFocus) {
        customPropFocus.timer -= dt;
        if (customPropFocus.timer <= 0) customPropFocus = null;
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
      } else if (customPropFocus && appState === 'roam' && !overviewMode && !inspectingGacha && !homeIslandScene.isActive()) {
        camRig.goalPitch = customPropFocus.pitchDeg;
        camRig.goalYaw = customPropFocus.yawDeg;
        camRig.goalZoom = customPropFocus.zoom;
        camRig.goalTarget.copy(customPropFocus.target);
        damp = customPropFocus.damp || 5.2;
      } else if (seaBayCam) {
        camRig.goalPitch = seaBayCam.pitchDeg;
        camRig.goalYaw = seaBayCam.yawDeg;
        camRig.goalZoom = seaBayCam.zoom;
        camRig.goalTarget.copy(seaBayCam.target);
        damp = seaBayCam.damp || 5.5;
      } else if (overviewMode) {
        camRig.goalPitch = freePitch;
        camRig.goalYaw = freeYaw;
        camRig.goalZoom = overviewZoom;
        camRig.goalTarget.set(overviewTarget.x, 0.45, overviewTarget.z);
        damp = 6.2;
      } else if (homeIslandScene.isActive()) {
        if (homeIslandScene.isBuildMode()) {
          camRig.goalPitch = 46;
          camRig.goalYaw = -32;
          camRig.goalZoom = 0.72;
          camRig.goalTarget.set(
            activeChar.position.x * 0.25,
            0.5,
            -0.4 + activeChar.position.z * 0.25
          );
        } else {
          camRig.goalPitch = 50;
          camRig.goalYaw = -32;
          camRig.goalZoom = 0.94;
          camRig.goalTarget.set(
            activeChar.position.x * 0.78,
            0.45,
            activeChar.position.z * 0.78
          );
        }
        damp = 6.0;
      } else if (studioCamPreviewStageId && !overviewMode && !homeIslandScene.isActive()) {
        const entry = allStageEntries.find((e) => e.cfg.id === studioCamPreviewStageId);
        if (entry?.cfg?.cam) {
          entry.inst.forceBuilt?.();
          camRig.goalPitch = entry.cfg.cam.pitchDeg;
          camRig.goalYaw = entry.cfg.cam.yawDeg;
          camRig.goalZoom = entry.cfg.cam.zoom;
          camRig.goalTarget.copy(entry.inst.focusTarget);
          damp = 7.0;
        }
      } else if (inspectingGacha) {
        const ccam = gachaScene.getCloseupCamera({ zoomMul: gachaZoomMul, pitchOffsetDeg: gachaPitchOffset });
        camRig.goalPitch = ccam.pitchDeg;
        camRig.goalYaw = ccam.yawDeg;
        camRig.goalZoom = ccam.zoom;
        camRig.goalTarget.copy(ccam.target);
        damp = ccam.damp || 6.5;
      } else if (firstTour.walking) {
        const portrait = window.innerWidth < window.innerHeight;
        camRig.goalPitch = portrait ? 36 : 36;
        camRig.goalYaw = portrait ? -4 : -5;
        camRig.goalZoom = portrait ? 0.56 : 0.52;
        camRig.goalTarget.lerpVectors(
          new THREE.Vector3(activeChar.position.x, 0.45, activeChar.position.z),
          new THREE.Vector3(TOUR_WALK_GOAL.x, 0.45, TOUR_WALK_GOAL.y),
          portrait ? 0.48 : 0.30
        );
        camRig.goalTarget.z += portrait ? 0.6 : 1.0;
        damp = 5.4;
      } else if (appState === 'roam') {
        const brandCloseupCam = brandPavilionActive ? brandPlazaScene?.getCameraOverride?.() : null;
        if (brandCloseupCam) {
          camRig.goalPitch = brandCloseupCam.pitchDeg;
          camRig.goalYaw = brandCloseupCam.yawDeg;
          camRig.goalZoom = brandCloseupCam.zoom;
          camRig.goalTarget.copy(brandCloseupCam.target);
          damp = brandCloseupCam.damp || 7.2;
        } else {
        let activeStageEntry = null;
        if (focusedExhibitId) {
          if (focusedExhibitId === 'cup2034' && cup2034Scene) {
            activeStageEntry = { cfg: stadium2034Cfg, inst: cup2034Scene };
          } else {
            activeStageEntry = allStageEntries.find((e) => e.cfg.id === focusedExhibitId) || null;
          }
        }
        if (!activeStageEntry) {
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
        }

        if (activeStageEntry && !window.__STUDIO_OPEN__?.()) {
          const { cfg, inst } = activeStageEntry;
          camRig.goalPitch = cfg.cam.pitchDeg;
          camRig.goalYaw = cfg.cam.yawDeg;
          camRig.goalZoom = cfg.cam.zoom;
          let followBlend = cfg.cam.blend ?? 0.64;
          if (inst === gachaScene) {
            camRig.goalZoom *= gachaZoomMul;
            camRig.goalPitch += gachaPitchOffset;
            // 离开机器时逐渐把取景中心交还给小将，避免走到画面外。
            const distance = Math.hypot(activeChar.position.x - inst.cx, activeChar.position.z - inst.cz);
            followBlend *= 1 - THREE.MathUtils.smoothstep(distance, 4, cfg.focusRadius || 7.5);
          }
          if (firstTour.detail === 'stadium_2034' && window.innerWidth < window.innerHeight) {
            camRig.goalZoom *= .80;
          }
          camRig.goalTarget.lerpVectors(
            new THREE.Vector3(activeChar.position.x, 0.45, activeChar.position.z),
            inst.focusTarget,
            followBlend
          );
          damp = 3.8;
        } else if (!activeStageEntry) {
          camRig.goalPitch = manifest.defaultCamera.pitchDeg;
          camRig.goalYaw = manifest.defaultCamera.yawDeg;
          camRig.goalZoom = manifest.defaultCamera.zoom;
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
        // 抽卡广场南侧经过拱门背面时，稍微抬高视角，让小将留在门头上方。
        // 仅对默认行走镜头生效，靠近闸机、进入选将或手动导览后恢复原取景。
        if (!firstTour.active && !focusedExhibitId && !window.__STUDIO_OPEN__?.() && entranceScene.root.visible) {
          const ahead = entranceScene.cz - activeChar.position.z;
          const across = Math.abs(activeChar.position.x - entranceScene.cx);
          const weight = THREE.MathUtils.smoothstep(ahead, 2, 4.8)
            * (1 - THREE.MathUtils.smoothstep(ahead, 7, 10.5))
            * (1 - THREE.MathUtils.smoothstep(across, 3.3, 5.4));
          const gatePitch = THREE.MathUtils.lerp(62, 51, THREE.MathUtils.smoothstep(ahead, 4.8, 7.4));
          camRig.goalPitch = THREE.MathUtils.lerp(camRig.goalPitch, gatePitch, weight);
        }
        }
      }

      if (dollyTransition.active) {
        dollyTransition.t += dt;
        const wallElapsed = dollyTransition.startMs > 0 && Number.isFinite(now)
          ? Math.max(0, (now - dollyTransition.startMs) / 1000)
          : dollyTransition.t;
        const u = Math.min(1, Math.max(dollyTransition.t, wallElapsed) / Math.max(0.01, dollyTransition.dur));
        const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        const pitchDip = dollyTransition.toOverview
          ? 1.6 * Math.sin(u * Math.PI)
          : -2.4 * Math.sin(u * Math.PI);
        camRig.curPitch = THREE.MathUtils.lerp(dollyTransition.fromPitch, dollyTransition.toPitch, ease) + pitchDip;
        camRig.curYaw = THREE.MathUtils.lerp(dollyTransition.fromYaw, dollyTransition.toYaw, ease);
        camRig.curZoom = Math.exp(THREE.MathUtils.lerp(
          Math.log(Math.max(0.08, dollyTransition.fromZoom)),
          Math.log(Math.max(0.08, dollyTransition.toZoom)),
          ease
        ));
        camRig.curTarget.lerpVectors(dollyTransition.fromTarget, dollyTransition.toTarget, ease);
        camRig.goalPitch = dollyTransition.toPitch;
        camRig.goalYaw = dollyTransition.toYaw;
        camRig.goalZoom = dollyTransition.toZoom;
        camRig.goalTarget.copy(dollyTransition.toTarget);
        const detTarget = dollyTransition.toOverview
          ? (overviewShowAllDetails ? 1 : 0)
          : 1;
        const detT = dollyTransition.toOverview
          ? THREE.MathUtils.smoothstep(u, 0.05, 0.72)
          : THREE.MathUtils.smoothstep(u, 0.20, 0.92);
        applyWorldDetailLevel(THREE.MathUtils.lerp(dollyTransition.detailFrom, detTarget, detT));
        if (u >= 1) {
          dollyTransition.active = false;
          camRig.curPitch = camRig.goalPitch;
          camRig.curYaw = camRig.goalYaw;
          camRig.curZoom = camRig.goalZoom;
          camRig.curTarget.copy(camRig.goalTarget);
          applyWorldDetailLevel(detTarget);
        }
      } else {
        camRig.curPitch = THREE.MathUtils.damp(camRig.curPitch, camRig.goalPitch, damp, dt);
        camRig.curYaw = THREE.MathUtils.damp(camRig.curYaw, camRig.goalYaw, damp, dt);
        camRig.curZoom = THREE.MathUtils.damp(camRig.curZoom, camRig.goalZoom, damp, dt);
        camRig.curTarget.x = THREE.MathUtils.damp(camRig.curTarget.x, camRig.goalTarget.x, damp, dt);
        camRig.curTarget.y = THREE.MathUtils.damp(camRig.curTarget.y, camRig.goalTarget.y, damp, dt);
        camRig.curTarget.z = THREE.MathUtils.damp(camRig.curTarget.z, camRig.goalTarget.z, damp, dt);
      }

      syncCameraProjection('roam');
      applyCameraTransform();

      if (overviewMode && !dollyTransition.active) {
        const targetDetail = tourLens.active ? 0 : overviewShowAllDetails ? 1 : THREE.MathUtils.smoothstep(camRig.curZoom, 0.30, 0.54);
        if (Math.abs(targetDetail - worldDetailLevel) > 0.015) {
          applyWorldDetailLevel(targetDetail);
        }
      }

      // 第一视角 & 航海第一视角 3D 透视同步
      const activeCam = getActiveCamera();
      if (activeCam === perspCam) {
        if (isBoatFPCam()) {
          const bp = seaBayScene.getFirstPersonPose();
          const lookYaw = bp.yaw + boatLookYaw;
          const lookPitch = THREE.MathUtils.clamp(bp.pitch + boatLookPitch, -0.55, 0.45);
          const cy = Math.cos(lookPitch);
          const lx = Math.sin(lookYaw) * cy;
          const ly = Math.sin(lookPitch);
          const lz = Math.cos(lookYaw) * cy;
          perspCam.position.copy(bp.pos);
          perspCam.lookAt(
            bp.pos.x + lx * 16.0,
            bp.pos.y + ly * 16.0,
            bp.pos.z + lz * 16.0
          );
        } else if (cameraMode === 'first_person') {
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
        }
      }
      updateParkTour(elapsed);
      worldLabels.update(activeChar.position);

      // 04 远征列车 & 2034杯「缩略切换 + 聚焦隔离模式」逐帧同步
      if (hubWorldRevealed && appState === 'roam') {
        if (!overviewMode && !homeIslandScene.isActive() && !inspectingGacha && !isSceneModalBusy()) {
          if (!focusedExhibitId) {
            for (const id of ZONE04_IDS) {
              const st = stages[id];
              if (st && Math.hypot(activeChar.position.x - st.cx, activeChar.position.z - st.cz) < 3.1) {
                focusedExhibitId = id;
                break;
              }
            }
          } else if (!hasMoveTarget) {
            const focInst = focusedExhibitId === 'cup2034' ? cup2034Scene : stages[focusedExhibitId];
            const exitDist = focusedExhibitId === 'cup2034' ? 12.0 : 6.8;
            if (focInst && Math.hypot(activeChar.position.x - focInst.cx, activeChar.position.z - focInst.cz) > exitDist) {
              focusedExhibitId = null;
            }
          }
        }
        const effectiveFocus = (!overviewMode && !homeIslandScene.isActive() && !inspectingGacha) ? focusedExhibitId : null;
        for (const id of ZONE04_IDS) {
          const inst = stages[id];
          if (!inst) continue;
          const showThumb = effectiveFocus === null;
          const showFull = effectiveFocus === id;
          if (inst.thumbProxy) {
            const prevT = inst.thumbProxy.alpha;
            const nextT = THREE.MathUtils.damp(prevT, showThumb ? 1 : 0, 12, dt);
            inst.thumbProxy.setVisibilityFactor(nextT);
            if (inst.thumbProxy.root?.userData?.studioHidden) {
              inst.thumbProxy.root.visible = false;
            }
          }
          const wasFullVisible = inst.root ? inst.root.visible : Boolean(inst.visible);
          setExhibitFullVisible(inst, showFull);
          if (showFull && !wasFullVisible) {
            inst.setDetailLevel?.(1);
          }
        }
        // 轻柔交叉淡入淡出缓冲 + 保持北弧铁轨与远景绿树微露，避免跳脱成孤立虚空
        if (effectiveFocus !== lastVeilFocus) {
          pulseSceneCrossfade();
          lastVeilFocus = effectiveFocus;
        }
        const isolatingZ04 = Boolean(effectiveFocus && ZONE04_IDS.includes(effectiveFocus) && stages[effectiveFocus]);
        const isolatingCup = effectiveFocus === 'cup2034';
        const hideOtherParkRegions = isolatingZ04 || isolatingCup;
        if (isolatingCup && districtGroundsRoot?.setDetailLevel) {
          districtGroundsRoot.setDetailLevel(1);
        }
        const nearDream = !overviewMode && !hideOtherParkRegions && dreamSpaceScene
          && Math.hypot(activeChar.position.x - dreamSpaceScene.cx, activeChar.position.z - dreamSpaceScene.cz) < 7.6;
        const nearTrophy = !overviewMode && !hideOtherParkRegions && trophyGalleryScene
          && Math.hypot(activeChar.position.x - trophyGalleryScene.cx, activeChar.position.z - trophyGalleryScene.cz) < 7.8;
        const nearBrand = !overviewMode && !hideOtherParkRegions && brandPlazaScene
          && Math.hypot(activeChar.position.x - brandPlazaScene.cx, activeChar.position.z - brandPlazaScene.cz) < 6.4;
        const lockerDist = lockerScene ? Math.hypot(activeChar.position.x - lockerScene.cx, activeChar.position.z - lockerScene.cz) : 99;
        // 2034杯大视角缩略足球慢速旋转
        if (overviewMode && districtGroundsRoot?.overviewCenterBall) {
          districtGroundsRoot.overviewCenterBall.rotation.y += dt * 0.48;
          districtGroundsRoot.overviewCenterBall.rotation.x += dt * 0.14;
        }
        // 更衣室作为隐藏彩蛋：不出现在小地图，不随 2034 杯唤出，仅走近其背后时悄悄显露
        const showLockerEgg = !hideOtherParkRegions && !overviewMode && lockerDist < 5.4;
        if (lockerScene?.root) lockerScene.root.visible = showLockerEgg && !lockerScene.root.userData?.studioHidden;
        if (gachaScene?.root) gachaScene.root.visible = !hideOtherParkRegions && !gachaScene.root.userData?.studioHidden;
        if (entranceScene?.root) entranceScene.root.visible = !hideOtherParkRegions && !entranceScene.root.userData?.studioHidden;
        if (trophyGalleryScene?.root) trophyGalleryScene.root.visible = !hideOtherParkRegions && !nearBrand && !inspectingGacha && !trophyGalleryScene.root.userData?.studioHidden;
        if (brandPlazaScene?.root) brandPlazaScene.root.visible = !hideOtherParkRegions && !nearTrophy && !brandPlazaScene.root.userData?.studioHidden;
        if (dreamSpaceScene?.root) dreamSpaceScene.root.visible = !hideOtherParkRegions && !dreamSpaceScene.root.userData?.studioHidden;
        if (seaBayScene?.root) seaBayScene.root.visible = !hideOtherParkRegions && !nearTrophy && !nearBrand && !seaBayScene.root.userData?.studioHidden;
        // 展开 2034 杯、04 站台、军工、奖杯或品牌区时隐藏外圈气球/道具，防止遮挡画面
        if (plazaPerimeterProps?.root) plazaPerimeterProps.root.visible = !hideOtherParkRegions && !nearDream && !nearTrophy && !nearBrand && worldDetailLevel > 0.05;
        // 04 板块放大聚焦态下隐藏北弧铁轨与小火车
        if (northRailway?.railGroup) northRailway.railGroup.visible = !isolatingZ04;
        const plazaYard = districtGroundsRoot?.getObjectByName?.('CentralPlazaCourtyard');
        if (plazaYard) plazaYard.visible = !hideOtherParkRegions;
        if (isolatingZ04) {
          if (stadium2034Scene?.root) stadium2034Scene.root.visible = false;
          if (cup2034Scene?.root) cup2034Scene.root.visible = false;
          parkSceneryRoot?.setIsolationFocus?.({ x: stages[effectiveFocus].cx, z: stages[effectiveFocus].cz }, 18.0);
        } else if (isolatingCup) {
          if (stadium2034Scene?.root) stadium2034Scene.root.visible = false;
          if (cup2034Scene?.root) cup2034Scene.root.visible = !cup2034Scene.root.userData?.studioHidden;
          parkSceneryRoot?.setIsolationFocus?.({ x: cup2034Scene.cx, z: cup2034Scene.cz }, 16.5);
        } else if (nearDream) {
          // 军工区域放大交互时隐藏背后 2034 杯模型
          if (stadium2034Scene?.root) stadium2034Scene.root.visible = false;
          if (cup2034Scene?.root) cup2034Scene.root.visible = false;
          parkSceneryRoot?.setIsolationFocus?.(null);
        } else {
          const showCup = tourPreview.cupVisible || worldDetailLevel > 0.25;
          if (stadium2034Scene?.root) {
            stadium2034Scene.root.visible = !stadium2034Scene.root.userData?.studioHidden && !showCup;
          }
          if (cup2034Scene?.root) {
            cup2034Scene.root.visible = !cup2034Scene.root.userData?.studioHidden && showCup;
          }
          parkSceneryRoot?.setIsolationFocus?.(null);
        }
        // 自由探索时启用四周轻微毛玻璃遮罩，中心清晰
        const showFrost = appState === 'roam' && !overviewMode && !effectiveFocus && !inspectingGacha && !homeIslandScene.isActive();
        frostVignetteEl.style.opacity = showFrost ? '1' : '0';
        frostVignetteEl.dataset.state = JSON.stringify({ showFrost, ov: overviewMode, ef: effectiveFocus, ig: inspectingGacha });
      }

      const uiClear = appState === 'roam' && !inHome && !pickingNow && !inspectingGacha && !gachaUI.isOverlayOpen() && !portalBootIntro.isActive() && !parkFlyover.isActive() && !getStoryDialogueUI().isOpen();
      if (brandPlazaScene) {
        const brandDist = Math.hypot(activeChar.position.x - brandPlazaScene.cx, activeChar.position.z - brandPlazaScene.cz);
        if (!brandPavilionActive && uiClear && !overviewMode && !dollyTransition.active && !focusedExhibitId && !seaBayScene?.isSailing?.() && brandDist < 6.3) {
          capturePreBrandState();
          brandPavilionActive = true;
        } else if (brandPavilionActive && !dollyTransition.active && !brandPlazaScene.isCloseup() && !brandPlazaScene.isModalBusy() && (overviewMode || focusedExhibitId || brandDist > 8.6)) {
          brandPavilionActive = false;
        }
        const otherHostModalBusy =
          claimingJersey ||
          bagUI.isBusy() ||
          getStoryDialogueUI().isOpen() ||
          gachaUI.isOverlayOpen() ||
          starterPicker?.isActive?.() ||
          onboardingGuide?.isOpen?.() ||
          questCenterUI?.isOpen?.() ||
          shareModal?.isOpen?.() ||
          mailboxModal?.isOpen?.() ||
          topTools?.isPanelOpen?.();
        const brandReady =
          brandPavilionActive &&
          uiClear &&
          hubWorldRevealed &&
          !overviewMode &&
          !dollyTransition.active &&
          !seaBayScene?.isSailing?.() &&
          !focusedExhibitId &&
          Boolean(brandPlazaScene.root?.visible) &&
          !otherHostModalBusy;
        brandPlazaScene.notifyHostActive(brandReady);
      }
      exhibitNav.update({
        visible: uiClear && !overviewMode && !isSceneModalBusy(),
        focusedId: (!overviewMode && !homeIslandScene.isActive() && !inspectingGacha) ? focusedExhibitId : null,
      });

      let activeExhibitInst = null;
      if (!overviewMode && uiClear) {
        if (focusedExhibitId && (stages[focusedExhibitId] || focusedExhibitId === 'cup2034')) {
          activeExhibitInst = focusedExhibitId === 'cup2034' ? cup2034Scene : stages[focusedExhibitId];
        } else {
          let bestExDist = Infinity;
          for (const { cfg, inst } of exhibitStageEntries) {
            if (inst.state === 'dormant' || inst.state === 'collapsing') continue;
            if (ZONE04_IDS.includes(cfg.id)) continue;
            const d = Math.hypot(activeChar.position.x - inst.cx, activeChar.position.z - inst.cz);
            const rLimit = cfg.id === 'cup2034' ? 10.5 : (cfg.focusRadius || 5.8);
            if (d < rLimit && d < bestExDist) {
              bestExDist = d;
              activeExhibitInst = inst;
            }
          }
        }
      }
      if (overviewMode) {
        const showMidPins = uiClear && !tourLens.active && camRig.curZoom > 0.35;
        eventLabels.draw(activeCam, null, true, showMidPins, dt, {
          x: camRig.curTarget.x,
          z: camRig.curTarget.z,
          maxDist: 28,
        });
      } else {
        const showRoamPins = uiClear && (Boolean(activeExhibitInst) || activeChar.position.z < -4.5);
        eventLabels.draw(
          activeCam,
          activeExhibitInst,
          false,
          showRoamPins,
          dt,
          activeExhibitInst ? null : { x: activeChar.position.x, z: activeChar.position.z, maxDist: 9.5 }
        );
      }
      for (const { inst } of exhibitStageEntries) {
        inst.drawExhibit?.(activeCam, uiClear && !overviewMode && inst === activeExhibitInst && !isSceneModalBusy());
      }
      let hudStageId = focusedExhibitId || null;
      if (!hudStageId && !overviewMode && activeExhibitInst) {
        const matched = allStageEntries.find((e) => e.inst === activeExhibitInst);
        hudStageId = matched?.cfg?.id || null;
      }
      if (!hudStageId && !overviewMode && activeChar) {
        let bestD = Infinity;
        for (const { cfg, inst } of allStageEntries) {
          if (!inst) continue;
          const r = cfg.id === 'cup2034' ? 10.5 : (cfg.focusRadius || 5.6);
          const d = Math.hypot(activeChar.position.x - inst.cx, activeChar.position.z - inst.cz);
          if (d < r && d < bestD) {
            bestD = d;
            hudStageId = cfg.id;
          }
        }
      }
      const nearTent = uiClear && !overviewMode && canRoam() && dreamSpaceScene?.root.visible
        && Math.hypot(activeChar.position.x - dreamSpaceScene.cx, activeChar.position.z - dreamSpaceScene.cz) < 8.6;
      if (enterTentAfterZoom && !dollyTransition.active) {
        enterTentAfterZoom = false;
        if (nearTent) visitTent();
      }
      dreamSpaceScene?.tentShop?.project(activeCam, nearTent && !dreamSpaceScene.isAlbumOpen);
      const musicZone = inHome
        ? 'home'
        : (boatSailingNow || seaBayScene?.isSailing?.())
          ? 'sea_bay'
          : inspectingGacha
            ? 'gacha'
            : brandPavilionActive
              ? 'brand_reserved'
              : overviewMode
                ? 'overview'
                : (hudStageId || activeZoneId || 'entrance');
      const musicLocked = Boolean(
        appState !== 'roam' ||
        portalBootIntro.isActive() ||
        parkFlyover.isActive() ||
        starterPicker?.isActive?.() ||
        onboardingGuide?.isOpen?.() ||
        firstTour?.active ||
        tourLens.active
      );
      const musicModal = Boolean(
        claimingJersey ||
        bagUI.isBusy() ||
        getStoryDialogueUI().isOpen() ||
        gachaUI.isOverlayOpen() ||
        questCenterUI?.isOpen?.() ||
        shareModal?.isOpen?.() ||
        mailboxModal?.isOpen?.() ||
        brandPlazaScene?.isModalBusy?.() ||
        allStageEntries.some(({ inst }) => inst?.story?.isOpen || inst?.isAlbumOpen)
      );
      syncMusicContext({
        zoneId: musicZone,
        locked: musicLocked,
        modalOpen: musicModal,
        immediate: inHome !== lastMusicHome,
      });
      lastMusicHome = inHome;
      exhibitRewardHUD.sync({
        stageId: hudStageId,
        visible: uiClear && !overviewMode && !isSceneModalBusy() && Boolean(hudStageId),
        cupYearIndex: cup2034Scene?.getSelectedIndex?.() ?? 0,
      });
    } else if (appState === 'cover' || appState === 'checking') {
      syncCameraProjection('cover');
      applyCameraTransform();
      worldLabels.update(activeChar.position);
      eventLabels.draw(getActiveCamera(), null, false, false, dt);
    }

    skyAtmosphere.update(dt);
    f3Debug.update();
    const inUnifiedClose = appState === 'roam' && hubWorldRevealed && !overviewMode && !homeIslandScene.isActive() && !inspectingGacha && clayPostPass.isUnifiedExhibit(focusedExhibitId);
    landmarkLight.illuminate();
    try {
      clayPostPass.render(cameraForRender(), { focusedId: focusedExhibitId, enabled: inUnifiedClose });
    } finally {
      landmarkLight.restore();
    }
  }

  window.__LR_BOOT_DONE__ = true;
  requestAnimationFrame(animate);
}

boot().catch((err) => {
  window.__LR_BOOT_ERROR__ = String(err?.stack || err);
  console.error('BOOT_ERROR:', err);
});
