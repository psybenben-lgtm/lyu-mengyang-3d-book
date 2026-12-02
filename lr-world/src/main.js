import './style.css';
import * as THREE from 'three';
import { createPaperGround, setGroundTurfBlend } from './paper.js';
import { Lyu, RedPlayer } from './character.js';
import { World } from './world.js';
import { Cover } from './cover.js';
import { PitchScene } from './pitchScene.js';
import { LockerScene } from './lockerScene.js';
import { AnniversaryStage } from './scenes/anniversaryScenes.js';
import { ChronicleZone } from './scenes/chronicleZone.js';
import { ItalyFlipScene } from './scenes/italyFlipScene.js';
import { GachaScene } from './gachaScene.js';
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
import { getStoryDialogueUI } from './ui/dialogueBox.js';
import { createTopToolsAndLightingUI } from './ui/lightingControl.js';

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

  function syncCameraProjection(mode) {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const viewH = getBaseViewH(mode) / Math.max(0.14, camRig.curZoom);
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

  // 明朗通透的四光源手账哑光照明系统（由右上角「光效调节 ☀️」按钮实时驱动，告别昏暗发灰阴影）
  const hemi = new THREE.HemisphereLight(0xFFFDF9, 0xF4EAD8, 1.82);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight(0xFFF7E8, 1.28);
  keyLight.position.set(-12, 26, 18);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xF2F7FF, 0.64);
  fillLight.position.set(16, 16, -12);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0xFFEAD0, 0.40);
  rimLight.position.set(8, 14, -22);
  scene.add(rimLight);

  // 1. 首帧绘制封面方格纸，进入漫游时切换为同一平面上的草地。
  const manifest = loadManifest();
  const { paperSize, gridCell } = manifest.worldBounds;
  const { turfColor, turfStripeColor, turfStripeWidth } = manifest.groundArt;
  const paper = createPaperGround(paperSize, gridCell, turfColor, {
    stripeColor: turfStripeColor,
    stripeWidth: turfStripeWidth,
  });
  scene.add(paper);
  syncCameraProjection('cover');
  applyCameraTransform();
  renderer.render(scene, camera);

  // 2. 世界管理器（贴纸、立牌、渐隐猫爪印/球鞋脚印、碰撞）与带球跑物理系统
  const world = new World(scene);
  const dribbleSystem = new DribbleSystem(scene);

  // 并行加载手写字库、吕孟洋 3D 模型与新红衣小将 3D 模型
  const lyu = new Lyu(scene);
  const redPlayer = new RedPlayer(scene);
  const glyphSample = '中国足球小将九周年线上展馆大事记游园绿茵启航初露锋芒远征巴士星夜坚守首夺金杯留洋远航主场山呼荣耀战旗球星抽卡孵化台叫醒吕孟洋出发20172026Click?？·！，';
  const fontTask = Promise.race([
    Promise.all([
      document.fonts.load('400 94px "ZCOOL KuaiLe"', glyphSample),
      document.fonts.load('400 36px "ZCOOL KuaiLe"', glyphSample),
    ]).then(() => document.fonts.ready),
    new Promise(r => setTimeout(r, 1500)),
  ]).catch(() => {});

  const lyuTask = lyu.load('./models/lyu.glb');
  const redTask = redPlayer.load('./models/red_player.glb');

  await fontTask;
  // 3. 封面层就绪后立刻同步当前视口尺寸并渲染首帧完整封面
  const cover = new Cover(scene);
  await cover.init();
  renderer.setSize(window.innerWidth, window.innerHeight);
  syncCameraProjection('cover');
  applyCameraTransform();
  renderer.render(scene, camera);

  // 4. 等待双 3D 角色与玩家本地档案就绪
  await Promise.all([
    lyuTask,
    redTask,
    playerStore.init(),
  ]);

  const spawnPos = new THREE.Vector3(manifest.spawn.x, 0, manifest.spawn.z);
  const compSpawn = new THREE.Vector3(
    manifest.companionSpawn?.x ?? 2.35,
    0,
    manifest.companionSpawn?.z ?? 1.15
  );

  lyu.setPosition(spawnPos.x, spawnPos.z);
  lyu.visibleScale = 0;
  lyu.root.visible = false;
  lyu.setMainProtagonist(true);

  redPlayer.setPosition(compSpawn.x, compSpawn.z);
  redPlayer.visibleScale = 0;
  redPlayer.root.visible = false;
  redPlayer.setMainProtagonist(false);

  let activeChar = lyu;
  let companionChar = redPlayer;
  let compAnchor = compSpawn.clone();
  let compWanderTimer = 2.0;
  let compGoal = null;
  let compGreetCooldown = 0;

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

  // 6. 按绘本清单装配全部 9 大 3D 互动场景板块（中央抽卡枢纽 + 北部九年大事记园区 & 2026意大利夺冠空翻 + 5大主题探索岛）
  const chronicleCfg = manifest.stages.find(s => s.id === 'chronicle');
  const italyFlipCfg = manifest.stages.find(s => s.id === 'italy_flip');
  const gachaCfg = manifest.stages.find(s => s.id === 'gacha');
  const pitchCfg = manifest.stages.find(s => s.id === 'pitch');
  const lockerCfg = manifest.stages.find(s => s.id === 'locker');

  function projectWorldToScreen(worldPos) {
    if (!worldPos) {
      return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.44 };
    }
    const p = worldPos.clone().project(camera);
    return {
      x: (p.x * 0.5 + 0.5) * window.innerWidth,
      y: (-p.y * 0.5 + 0.5) * window.innerHeight,
    };
  }

  const italyFlipScene = new ItalyFlipScene(scene, world, italyFlipCfg.x, italyFlipCfg.z, {
    rotY: THREE.MathUtils.degToRad(-(italyFlipCfg.rotDeg || 0)),
    scale: italyFlipCfg.scale ?? 1.0,
    buildSpeed: italyFlipCfg.buildSpeed ?? 1.0,
    onRewardCollected: () => bagUI?.refreshBagIcon(),
    onCollectScarfShowcase: ({ worldPos, onComplete }) => {
      const { x, y } = projectWorldToScreen(worldPos);
      bagUI.playScarfShowcase({ startScreenX: x, startScreenY: y, onComplete });
    },
  });

  const chronicleZone = new ChronicleZone(scene, world, chronicleCfg.x, chronicleCfg.z, {
    playerStore,
    italyFlipScene,
    onJumpToGacha: () => enterGachaCloseup(),
    onCollectStarShowcase: ({ year, title, count, grantedTicket, worldPos, onComplete }) => {
      const { x, y } = projectWorldToScreen(worldPos);
      bagUI.playStarShowcase({ year, title, count, grantedTicket, startScreenX: x, startScreenY: y, onComplete });
    },
  });
  chronicleZone.rotY = THREE.MathUtils.degToRad(-(chronicleCfg.rotDeg || 0));
  chronicleZone.scale = chronicleCfg.scale ?? 1.0;
  chronicleZone.buildSpeed = chronicleCfg.buildSpeed ?? 1.0;

  const gachaScene = new GachaScene(scene, world, gachaCfg.x, gachaCfg.z, {
    onInspectMachine: () => enterGachaCloseup(),
    initialPool: 'real',
  });
  gachaScene.rotY = THREE.MathUtils.degToRad(-(gachaCfg.rotDeg || 0));
  gachaScene.scale = gachaCfg.scale ?? 0.96;
  gachaScene.house.scale.setScalar(gachaScene.scale);
  gachaScene.buildSpeed = gachaCfg.buildSpeed ?? 1.0;

  const pitchScene = new PitchScene(scene, world, pitchCfg.x, pitchCfg.z, manifest.groundArt);
  pitchScene.rotY = THREE.MathUtils.degToRad(-(pitchCfg.rotDeg || 0));
  pitchScene.root.rotation.y = pitchScene.rotY;
  pitchScene.scale = pitchCfg.scale ?? 0.96;
  pitchScene.root.scale.setScalar(pitchScene.scale);
  pitchScene.buildSpeed = pitchCfg.buildSpeed ?? 1.0;

  const lockerScene = new LockerScene(scene, world, lockerCfg.x, lockerCfg.z);
  lockerScene.scale = lockerCfg.scale ?? 0.78;
  lockerScene.house.scale.setScalar(lockerScene.scale);
  lockerScene.buildSpeed = lockerCfg.buildSpeed ?? 1.0;

  const annivStages = [];
  for (const cfg of manifest.stages) {
    if (['pitch', 'locker', 'chronicle', 'gacha', 'italy_flip'].includes(cfg.id)) continue;
    const st = new AnniversaryStage(scene, world, {
      id: cfg.id,
      kind: cfg.kind || cfg.id,
      cx: cfg.x,
      cz: cfg.z,
      rotDeg: cfg.rotDeg || 0,
      scale: cfg.scale ?? 0.92,
      buildSpeed: cfg.buildSpeed ?? 1.0,
    });
    annivStages.push({ cfg, inst: st });
  }

  await Promise.all([
    italyFlipScene.init(),
    chronicleZone.init(),
    gachaScene.init(),
    pitchScene.init(),
    lockerScene.init(),
    ...annivStages.map(x => x.inst.init()),
  ]);

  // 开场封面正俯视阶段先隐藏中央 (0,0) 抽卡广场模型，保证封面纸面 100% 干净清爽
  gachaScene.root.visible = false;
  let hubWorldRevealed = false;
  function setHubWorldVisible(flag) {
    hubWorldRevealed = !!flag;
    gachaScene.root.visible = hubWorldRevealed;
    hubOnlyHolders.forEach((h) => { h.visible = hubWorldRevealed; });
  }

  registry.stages.set('gacha', gachaScene);
  registry.stages.set('chronicle', chronicleZone);
  registry.stages.set('italy_flip', italyFlipScene);
  registry.stages.set('pitch', pitchScene);
  registry.stages.set('locker', lockerScene);
  for (const { cfg, inst } of annivStages) {
    registry.stages.set(cfg.id, inst);
  }

  const allStageEntries = [
    { cfg: gachaCfg, inst: gachaScene },
    { cfg: chronicleCfg, inst: chronicleZone },
    { cfg: italyFlipCfg, inst: italyFlipScene },
    { cfg: pitchCfg, inst: pitchScene },
    { cfg: lockerCfg, inst: lockerScene },
    ...annivStages,
  ];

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

  const MAP_LIMIT_X = manifest.worldBounds?.limitX || 48;
  const MAP_LIMIT_Z = manifest.worldBounds?.limitZ || 42;

  // 3D 抽卡孵化台特写检视状态
  let inspectingGacha = false;
  let gachaZoomMul = 1.0;
  let gachaPitchOffset = 0;
  let gachaDragging = false;
  let gachaDragX = 0;
  let gachaDragY = 0;
  let gachaDragMoved = 0;

  // 全景大俯瞰视角状态（一键拉高俯瞰全馆 9 大板块布局形态，支持拖拽平移 / 滚轮缩放 / 轻点飞降）
  let overviewMode = false;
  let overviewZoom = 0.21;
  const overviewTarget = new THREE.Vector3(0.0, 0, -2.5);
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
      chronicleZone.tourActive ||
      chronicleZone.isDialogOpen() ||
      italyFlipScene.isStoryBusy() ||
      getStoryDialogueUI().isOpen() ||
      gachaUI.isOverlayOpen() ||
      overviewMode
    );
  }

  function canRoam() {
    return appState === 'roam' && !inspectingGacha && !isSceneModalBusy();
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
      overviewZoom = window.innerWidth < 680 ? 0.155 : 0.168;
      overviewTarget.set(0.8, 0, -4.6);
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

    if (dest === 'chronicle') {
      // 落位到北部「九年大事记主题园区」西南入口，迈步走向 2017 起点珊瑚燕尾小旗
      activeChar.setPosition(chronicleZone.cx - 2.6, chronicleZone.cz + 3.6);
      activeChar.faceTowards(0.7, -0.7);
      camRig.curTarget.set(chronicleZone.cx - 1.4, 0.45, chronicleZone.cz + 1.8);
      moveTarget.set(chronicleZone.cx - 1.0, 0, chronicleZone.cz + 1.8);
      hasMoveTarget = true;
      return;
    }

    if (dest === 'italy_flip' || dest === 'finale2026') {
      chronicleZone.forceBuilt();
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

  function handleSwapCharacter() {
    if (!canRoam()) return;
    initAudio();
    suspendDribble();
    const prevMain = activeChar;
    activeChar = companionChar;
    companionChar = prevMain;

    activeChar.setMainProtagonist(true);
    companionChar.setMainProtagonist(false);
    compAnchor.copy(companionChar.position);
    compGoal = null;
    compWanderTimer = 2.4;

    hasMoveTarget = false;
    pendingLockerOpen = false;
    activeChar.playGesture('hello', 1.4);
    companionChar.faceTowards(
      activeChar.position.x - companionChar.position.x,
      activeChar.position.z - companionChar.position.z
    );
    companionChar.playGesture('wave', 1.5);
    sfx.swap();
    bagUI.setActiveCharacterIcon(activeChar.id);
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

  // 右上角手账风「全景大俯瞰 + 光影效果实时调节」工具组（默认开启明朗晨光）
  const topTools = createTopToolsAndLightingUI({
    renderer,
    lights: { hemi, keyLight, fillLight, rimLight },
    onToggleOverview: (force) => setOverviewMode(force),
    onToggleExpandAll: (expand) => {
      if (expand) {
        setHubWorldVisible(true);
        for (const { inst } of allStageEntries) {
          inst.forceBuilt?.();
        }
      }
    },
  });

  // 左上角手账绘本风探索小地图（色块范围 + 主角实时定位 + 淡红呼吸闪动交互提示点）
  const miniMap = createMiniMapUI({
    getZones() {
      const inv = playerStore.profile?.inventory || [];
      const visited = playerStore.profile?.visitedStages || [];
      const hasScarf = inv.some(x => x.id === 'scarf_2014_sigismondi');
      const hasJersey = inv.some(x => x.id === 'jersey_no9');
      const stampsCount = playerStore.getChronicleStampsCount?.() ?? 0;
      const tickets = playerStore.getGachaTickets?.() ?? 0;

      const spainInst = registry.stages.get('spain');
      const suzhouInst = registry.stages.get('suzhou');
      const italyInst = registry.stages.get('italy');
      const lamasiaInst = registry.stages.get('lamasia');

      return [
        // 北部「九周年大事记曲水游园」自然有机流带轮廓（精准包住 2017~2026 曲水动线！）
        {
          kind: 'district',
          label: '九周年大事记游园',
          jumpId: 'chronicle',
          x: chronicleZone.cx + 12.2 * chronicleZone.scale,
          z: chronicleZone.cz - 7.0 * chronicleZone.scale,
          rx: 76,
          ry: 38,
          rot: -0.78,
          color: 'rgba(208, 229, 190, 0.56)',
          borderColor: 'rgba(176, 152, 118, 0.52)',
          detectRadius: 16.5,
        },
        {
          label: '中央抽卡广场',
          jumpId: 'gacha',
          x: gachaScene.cx,
          z: gachaScene.cz,
          rx: 26,
          ry: 21,
          rot: -0.1,
          color: 'rgba(246, 206, 134, 0.72)',
          pulse: tickets > 0,
          detectRadius: 7.5,
        },
        {
          label: '2017 大事记起点',
          jumpId: 'chronicle',
          x: chronicleZone.cx,
          z: chronicleZone.cz,
          rx: 17,
          ry: 13,
          rot: 0.2,
          color: 'rgba(154, 214, 152, 0.85)',
          pulse: stampsCount < 8,
          detectRadius: 6.2,
        },
        {
          label: '2026 意大利夺冠空翻',
          jumpId: 'italy_flip',
          x: italyFlipScene.cx,
          z: italyFlipScene.cz,
          rx: 19,
          ry: 14,
          rot: -0.12,
          color: 'rgba(134, 186, 236, 0.86)',
          pulse: !hasScarf,
          detectRadius: 6.8,
        },
        {
          label: '绿茵点球舞台',
          jumpId: 'pitch',
          x: pitchScene.cx,
          z: pitchScene.cz,
          rx: 20,
          ry: 15,
          rot: 0.15,
          color: 'rgba(158, 214, 150, 0.82)',
          pulse: !visited.includes('pitch'),
          detectRadius: 6.8,
        },
        {
          label: '球队温馨更衣室',
          jumpId: 'locker',
          x: lockerScene.cx,
          z: lockerScene.cz,
          rx: 18,
          ry: 14,
          rot: -0.2,
          color: 'rgba(240, 206, 160, 0.86)',
          pulse: !hasJersey,
          detectRadius: 6.6,
        },
        spainInst && {
          label: '西班牙黄昏席',
          jumpId: 'spain',
          x: spainInst.cx,
          z: spainInst.cz,
          rx: 17,
          ry: 13,
          rot: 0.18,
          color: 'rgba(244, 188, 154, 0.82)',
          pulse: !visited.includes('spain'),
          detectRadius: 6.2,
        },
        suzhouInst && {
          label: '苏州奥体看台',
          jumpId: 'suzhou',
          x: suzhouInst.cx,
          z: suzhouInst.cz,
          rx: 19,
          ry: 14,
          rot: -0.1,
          color: 'rgba(166, 198, 236, 0.82)',
          pulse: !visited.includes('suzhou'),
          detectRadius: 6.6,
        },
        italyInst && {
          label: '意大利围巾角',
          jumpId: 'italy',
          x: italyInst.cx,
          z: italyInst.cz,
          rx: 17,
          ry: 13,
          rot: 0.12,
          color: 'rgba(164, 218, 194, 0.82)',
          pulse: !visited.includes('italy'),
          detectRadius: 6.2,
        },
        lamasiaInst && {
          label: '拉玛西亚拱门',
          jumpId: 'lamasia',
          x: lamasiaInst.cx,
          z: lamasiaInst.cz,
          rx: 17,
          ry: 13,
          rot: -0.16,
          color: 'rgba(196, 182, 232, 0.82)',
          pulse: !visited.includes('lamasia'),
          detectRadius: 6.2,
        },
      ].filter(Boolean);
    },
    getPlayerPos() {
      return {
        x: activeChar.position.x,
        z: activeChar.position.z,
        heading: activeChar.heading || 0,
      };
    },
    onSelectZone(jumpId) {
      handleQuickJump(jumpId);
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
    raycaster.setFromCamera(pointerNDC, camera);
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
    // 起点燕尾小旗始终可悬停点击（无论长廊是否已展开）
    if (chronicleZone.clickables.length) list.push(...chronicleZone.clickables);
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
    moveTarget.set(
      THREE.MathUtils.clamp(groundPointerTarget.x, -MAP_LIMIT_X, MAP_LIMIT_X),
      0,
      THREE.MathUtils.clamp(groundPointerTarget.z, -MAP_LIMIT_Z, MAP_LIMIT_Z)
    );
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
    if (!e.isPrimary || groundPress.move(e)) return;
    if (appState === 'cover') {
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);
      const hit = raycaster.intersectObject(cover.hitMesh, false).length > 0;
      cover.setHover(hit);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'default';
      return;
    }

    // 全景大俯瞰模式下：支持按住拖拽平移镜头
    if (overviewMode) {
      if (overviewDragging) {
        const dx = e.clientX - overviewDragX;
        const dy = e.clientY - overviewDragY;
        overviewDragMoved += Math.hypot(dx, dy);
        overviewDragX = e.clientX;
        overviewDragY = e.clientY;
        const viewH = getBaseViewH('roam') / Math.max(0.14, camRig.curZoom);
        const worldPerPx = viewH / Math.max(1, window.innerHeight);
        const yawRad = THREE.MathUtils.degToRad(camRig.curYaw);
        const rightX = Math.cos(yawRad), rightZ = -Math.sin(yawRad);
        const fwdX = -Math.sin(yawRad), fwdZ = -Math.cos(yawRad);
        const sinPitch = Math.max(0.45, Math.sin(THREE.MathUtils.degToRad(camRig.curPitch)));
        const mx = -dx * worldPerPx;
        const mz = (dy * worldPerPx) / sinPitch;
        overviewTarget.x = THREE.MathUtils.clamp(overviewTarget.x + mx * rightX - mz * fwdX, -24, 24);
        overviewTarget.z = THREE.MathUtils.clamp(overviewTarget.z + mx * rightZ - mz * fwdZ, -24, 22);
        renderer.domElement.style.cursor = 'grabbing';
      } else {
        renderer.domElement.style.cursor = 'grab';
      }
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
        raycaster.setFromCamera(pointerNDC, camera);
        const hit = raycaster.intersectObjects(gachaScene.clickables, false).length > 0;
        renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      }
      return;
    }

    if (canRoam()) {
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);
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
    if (!canRoam() || dribbleSystem.charging) return;

    setPointerNDC(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNDC, camera);

    // 1. 点击了另一位伙伴角色 → 直接切换操控该角色！
    if (companionChar.root.visible && raycaster.intersectObject(companionChar.hitMesh, false).length > 0) {
      handleSwapCharacter();
      return;
    }

    // 2. 足球场射门图标
    if (pitchScene.state === 'ready' && raycaster.intersectObject(pitchScene.shootHit, false).length > 0) {
      hasMoveTarget = false;
      pendingLockerOpen = false;
      suspendDribble();
      pitchScene.triggerShoot(activeChar);
      return;
    }
    if (pitchScene.state === 'ready' && raycaster.intersectObjects(pitchScene.clickables, false).length > 0) {
      hasMoveTarget = false;
      pendingLockerOpen = false;
      suspendDribble();
      pitchScene.openAlbum();
      return;
    }

    // 3. 点击已展开的 3D 抽卡孵化台 → 放大进入 3D 卡台特写检视！
    if (gachaScene.state === 'ready' && gachaScene.clickables.length) {
      if (raycaster.intersectObjects(gachaScene.clickables, false).length > 0) {
        gachaScene.handleClick();
        return;
      }
    }

    // 4. 点击九年大事记的「起点珊瑚燕尾小旗」或任意「年份微缩场景节点」
    if (chronicleZone.clickables.length) {
      const chHits = raycaster.intersectObjects(chronicleZone.clickables, false);
      if (chHits.length > 0 && chronicleZone.handleClick(chHits[0].object)) {
        return;
      }
    }

    // 4.5 点击 2026 意大利夺冠空翻主秀场内的讲解员「孟新艺」或「6号小金子」
    if (italyFlipScene.state === 'ready' && italyFlipScene.clickables.length) {
      const itHits = raycaster.intersectObjects(italyFlipScene.clickables, false);
      if (itHits.length > 0) {
        const act = italyFlipScene.getClickAction(itHits[0].object);
        if (act === 'meng') {
          hasMoveTarget = false;
          pendingLockerOpen = false;
          suspendDribble();
          italyFlipScene.interactWithMeng(activeChar);
          return;
        }
        if (act === 'jinzi') {
          italyFlipScene.triggerJinziHop();
          return;
        }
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

    // 7. 十周年四大微缩场景内的趣味小机关点击
    for (const { inst } of annivStages) {
      if (inst.state === 'ready' && inst.clickables.length) {
        const hits = raycaster.intersectObjects(inst.clickables, false);
        if (hits.length > 0 && inst.handleClick(hits[0].object)) {
          return;
        }
      }
    }

    // 8. 地面按压在同一指针内区分点走、拖拽转向和静止蓄力。
    pendingLockerOpen = false;
    if (groundPress.down(e)) {
      hasMoveTarget = false;
      renderer.domElement.setPointerCapture(e.pointerId);
    }
  }

  window.addEventListener('pointerup', (e) => {
    if (!e.isPrimary || groundPress.up(e)) return;
    if (overviewDragging) {
      overviewDragging = false;
      renderer.domElement.style.cursor = overviewMode ? 'grab' : 'default';
      if (overviewMode && overviewDragMoved < 8) {
        const pt = new THREE.Vector3();
        if (intersectGround(e.clientX, e.clientY, pt)) {
          const tx = THREE.MathUtils.clamp(pt.x, -MAP_LIMIT_X + 1, MAP_LIMIT_X - 1);
          const tz = THREE.MathUtils.clamp(pt.z, -MAP_LIMIT_Z + 1, MAP_LIMIT_Z - 1);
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

  // 全景大俯瞰模式 & 3D 抽卡特写模式滚轮自由缩放！
  renderer.domElement.addEventListener('wheel', (e) => {
    if (overviewMode) {
      e.preventDefault();
      overviewZoom = THREE.MathUtils.clamp(overviewZoom * (e.deltaY > 0 ? 0.90 : 1.11), 0.15, 0.72);
      return;
    }
    if (!inspectingGacha || gachaUI.isOverlayOpen()) return;
    e.preventDefault();
    gachaZoomMul = THREE.MathUtils.clamp(gachaZoomMul - e.deltaY * 0.0008, 0.76, 1.42);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

    keys.add(e.code);
    if (e.code === 'Escape') {
      if (topTools.isPanelOpen()) { topTools.setPanelOpen(false); return; }
      if (overviewMode) { setOverviewMode(false); return; }
      if (inspectingGacha) {
        if (gachaUI.isOverlayOpen()) gachaUI.closePackOverlay();
        else exitGachaCloseup();
        return;
      }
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
    cover.triggerAwaken();
    cover.setCheckProgress(1);
    cover.setFade(0);
    setGroundTurfBlend(paper, 1);
    setHubWorldVisible(true);
    gachaScene.forceBuilt();
    world.setStandeesVisible(true);
    lyu.root.visible = true;
    lyu.visibleScale = 1;
    redPlayer.root.visible = true;
    redPlayer.visibleScale = 1;
    camRig.curPitch = camRig.goalPitch = 52;
    camRig.curYaw = camRig.goalYaw = -32;
    camRig.curZoom = camRig.goalZoom = 1.0;

    const focusStageQA = (stageId, useRed = false) => {
      appState = 'roam';
      tutorialShown = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      if (useRed) {
        activeChar = redPlayer;
        companionChar = lyu;
        redPlayer.setMainProtagonist(true);
        lyu.setMainProtagonist(false);
        bagUI.setActiveCharacterIcon('red_player');
      }
      const entry = allStageEntries.find(x => x.cfg.id === stageId);
      if (!entry) return;
      entry.inst.forceBuilt();
      entry.inst.update(0.25);
      const sp = entry.inst.standSpot;
      activeChar.setPosition(sp.x, sp.z);
      activeChar.faceTowards(entry.inst.cx - sp.x, entry.inst.cz - sp.z);
      activeChar.playGesture('wave', 3.0);
      activeChar.update(0.05, false, 0, THREE.MathUtils.degToRad(entry.cfg.cam.yawDeg), false);
      camRig.curPitch = camRig.goalPitch = entry.cfg.cam.pitchDeg;
      camRig.curYaw = camRig.goalYaw = entry.cfg.cam.yawDeg;
      camRig.curZoom = camRig.goalZoom = entry.cfg.cam.zoom;
      camRig.curTarget.lerpVectors(
        new THREE.Vector3(sp.x, 0.45, sp.z),
        entry.inst.focusTarget,
        entry.cfg.cam.blend ?? 0.65
      );
      camRig.goalTarget.copy(camRig.curTarget);
    };

    if (qaMode === 'tutorial') {
      appState = 'tutorial';
      tutorialShown = true;
      lyu.setPosition(spawnPos.x, spawnPos.z);
      lyu.faceTowards(-0.53, 0.85);
      lyu.playGesture('wave', 4.0);
      redPlayer.faceTowards(-0.53, 0.85);
      camRig.curTarget.set(-0.6, 0.35, 0.5);
      camRig.goalTarget.copy(camRig.curTarget);
      tutorialEl.classList.add('visible');
    } else if (qaMode === 'roam') {
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      const trail = [[4.6, 0.1], [5.1, -0.25], [5.6, -0.6], [6.1, -0.95], [6.6, -1.3], [7.1, -1.65], [7.6, -2.0]];
      trail.forEach(([tx, tz], idx) => {
        lyu.setPosition(tx, tz);
        lyu.heading = Math.atan2(0.5, -0.35);
        world.distAcc = 0.38;
        world.stepFootprints(lyu.position, lyu.heading, 0.38);
        world.paws[(world.pawIdx - 1) % world.paws.length].age = (trail.length - 1 - idx) * 0.28;
      });
      lyu.setPosition(8.05, -2.32);
      lyu.heading = Math.atan2(0.5, -0.35);
      lyu.targetHeading = lyu.heading;
      lyu.walkW = 1.0;
      lyu.walkPhase = 1.15;
      lyu.update(0.016, true, 1.0, THREE.MathUtils.degToRad(-32));
      world.update(0.016, lyu.position);
      camRig.curTarget.set(lyu.position.x - 0.3, 0.45, lyu.position.z + 0.2);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'red_char') {
      // 验收状态：特写核验根据图1生成的红衣小将新角色（波浪圆帽发+呆毛+弯弯翘睫笑眼+大圆橘腮红+红球衣白袖口+圆头黑鞋+球鞋脚印）与吕孟洋同框互动！
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      activeChar = redPlayer;
      companionChar = lyu;
      redPlayer.setMainProtagonist(true);
      lyu.setMainProtagonist(false);
      bagUI.setActiveCharacterIcon('red_player');

      const steps = [[1.4, -4.1], [1.9, -4.3], [2.4, -4.5], [2.9, -4.7], [3.4, -4.9]];
      steps.forEach(([sx, sz], idx) => {
        redPlayer.setPosition(sx, sz);
        redPlayer.heading = Math.atan2(-0.48, 0.88);
        world.distAcc = 0.36;
        world.stepFootprints(redPlayer.position, redPlayer.heading, 0.36, 'shoe', 0.34);
        world.paws[(world.pawIdx - 1) % world.paws.length].age = (steps.length - 1 - idx) * 0.25;
      });
      redPlayer.setPosition(3.65, -5.05);
      // 正对偏 2.5D 镜头方向（Yaw -32° → 正向 (-0.53, 0.85)），清晰呈现整张笑脸、波浪刘海、小呆毛与红衣加油拳头！
      redPlayer.heading = THREE.MathUtils.degToRad(-28);
      redPlayer.targetHeading = redPlayer.heading;
      redPlayer.playGesture('wave', 3.0);
      redPlayer.gesture.t = 0.45;
      redPlayer.update(0.016, false, 0, THREE.MathUtils.degToRad(-32), false);

      lyu.setPosition(1.95, -5.45);
      lyu.heading = THREE.MathUtils.degToRad(-12);
      lyu.targetHeading = lyu.heading;
      lyu.playGesture('hello', 3.0);
      lyu.gesture.t = 0.42;
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-32), false);
      world.update(0.016, redPlayer.position);

      camRig.curPitch = camRig.goalPitch = 40;
      camRig.curYaw = camRig.goalYaw = -30;
      camRig.curZoom = camRig.goalZoom = 1.68;
      camRig.curTarget.set(2.85, 0.55, -5.15);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'dribble') {
      // 验收状态：红衣小将在绕桩区带球，足球滚在脚前。
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      activeChar = redPlayer;
      companionChar = lyu;
      redPlayer.setMainProtagonist(true);
      lyu.setMainProtagonist(false);
      bagUI.setActiveCharacterIcon('red_player');
      bagUI.setDribbleState(true);

      redPlayer.setPosition(5.8, 1.3);
      redPlayer.heading = Math.atan2(0.86, 0.50);
      redPlayer.targetHeading = redPlayer.heading;
      dribbleSystem.enable(redPlayer);
      const steer = new THREE.Vector3(0.88, 0, 0.47).normalize();
      // 展示交替拨球时的下肢姿态和足球位置。
      for (let i = 0; i < 12; i++) {
        const r = dribbleSystem.step({
          dt: 0.025,
          char: redPlayer,
          world,
          wantDir: steer,
          hasInput: true,
          distToFinalTarget: 10,
          mapLimitX: MAP_LIMIT_X,
          mapLimitZ: MAP_LIMIT_Z,
        });
        redPlayer.update(0.025, r.moving, r.speedNorm, THREE.MathUtils.degToRad(-32), true);
      }
      world.update(0.016, redPlayer.position);
      camRig.curPitch = camRig.goalPitch = 46;
      camRig.curYaw = camRig.goalYaw = -32;
      camRig.curZoom = camRig.goalZoom = 1.28;
      camRig.curTarget.set(
        (redPlayer.position.x + dribbleSystem.pos.x) * 0.5,
        0.45,
        (redPlayer.position.z + dribbleSystem.pos.z) * 0.5
      );
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'suzhou') {
      focusStageQA('suzhou', false);
    } else if (qaMode === 'italy') {
      focusStageQA('italy', true);
    } else if (qaMode === 'spain') {
      focusStageQA('spain', false);
    } else if (qaMode === 'lamasia') {
      focusStageQA('lamasia', true);
    } else if (qaMode === 'collapsed') {
      // 验收状态：角色从苏州奥体看台离开走出 7.2 米后，场景已平滑 1→0 收起回纸面蜡笔底垫 + 浮动 ⇩ 箭头！
      appState = 'roam';
      tutorialShown = true;
      bagUI.setVisible(true);
      const sz = allStageEntries.find(x => x.cfg.id === 'suzhou').inst;
      sz.forceBuilt();
      sz.triggerCollapse();
      for (let k = 0; k < 45; k++) sz.update(0.08);
      lyu.setPosition(1.2, -9.2);
      lyu.faceTowards(-0.4, 0.9);
      camRig.curPitch = camRig.goalPitch = 52;
      camRig.curYaw = camRig.goalYaw = -32;
      camRig.curZoom = camRig.goalZoom = 0.98;
      camRig.curTarget.set(1.0, 0.45, -12.4);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'portal') {
      appState = 'roam';
      tutorialShown = true;
      lyu.setPosition(9.8, -4.2);
      lyu.faceTowards(pitchCfg.x - 9.8, pitchCfg.z - (-4.2));
      camRig.curTarget.set(11.6, 0.45, -5.6);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'pitch') {
      focusStageQA('pitch', false);
    } else if (qaMode === 'shoot') {
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      pitchScene.forceBuilt();
      pitchScene.triggerShoot(lyu);
      for (let k = 0; k < 36; k++) {
        const shotCam = pitchScene.update(0.04, lyu);
        lyu.update(0.04, k < 15, 1.0, THREE.MathUtils.degToRad(-46));
        if (shotCam) {
          camRig.curPitch = camRig.goalPitch = shotCam.pitchDeg;
          camRig.curYaw = camRig.goalYaw = shotCam.yawDeg;
          camRig.curZoom = camRig.goalZoom = shotCam.zoom;
          camRig.curTarget.copy(shotCam.target);
          camRig.goalTarget.copy(shotCam.target);
        }
      }
    } else if (qaMode === 'locker') {
      focusStageQA('locker', false);
    } else if (qaMode === 'locker_hint') {
      appState = 'roam';
      tutorialShown = true;
      bagUI.setVisible(true);
      lockerScene.forceBuilt();
      lockerScene.setJerseyClaimed(false);
      lockerScene.lingerTime = 4.2;
      lockerScene.hintShownSfx = true;
      lockerScene.update(0.1, true);
      const sp = lockerScene.standSpot;
      lyu.setPosition(sp.x + 0.35, sp.z - 0.35);
      lyu.faceTowards(0.1, -0.9);
      camRig.curPitch = camRig.goalPitch = 44;
      camRig.curYaw = camRig.goalYaw = -38;
      camRig.curZoom = camRig.goalZoom = 1.16;
      camRig.curTarget.copy(lockerScene.focusTarget);
      camRig.goalTarget.copy(lockerScene.focusTarget);
    } else if (qaMode === 'locker_open') {
      appState = 'roam';
      tutorialShown = true;
      bagUI.setVisible(true);
      lockerScene.forceBuilt();
      lockerScene.setJerseyClaimed(false);
      const front = lockerScene.lockerFrontSpot;
      lyu.setPosition(front.x, front.z);
      lyu.heading = Math.PI;
      lyu.targetHeading = Math.PI;
      lockerScene.lockerOpen = true;
      lockerScene.lockerAngle = 1.82;
      lockerScene.doorHinge.rotation.y = 1.82;
      lockerScene.consumeCabinetJersey();
      camRig.curPitch = camRig.goalPitch = 44;
      camRig.curYaw = camRig.goalYaw = -38;
      camRig.curZoom = camRig.goalZoom = 1.16;
      camRig.curTarget.copy(lockerScene.focusTarget);
      camRig.goalTarget.copy(lockerScene.focusTarget);
      syncCameraProjection('roam');
      applyCameraTransform();
      const jPos = lockerScene.jerseyWorldPos.clone().project(camera);
      const sx = (jPos.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-jPos.y * 0.5 + 0.5) * window.innerHeight;
      bagUI.playJerseyShowcase({ startScreenX: sx, startScreenY: sy, holdForever: true });
    } else if (qaMode === 'door_out') {
      appState = 'roam';
      tutorialShown = true;
      bagUI.setVisible(true);
      lockerScene.forceBuilt();
      lockerScene.setJerseyClaimed(false);
      const front = lockerScene.lockerFrontSpot;
      lyu.setPosition(front.x, front.z);
      lyu.heading = Math.PI;
      lyu.targetHeading = Math.PI;
      lockerScene.lockerOpen = true;
      lockerScene.lockerAngle = 1.82;
      lockerScene.doorHinge.rotation.y = 1.82;
      camRig.curPitch = camRig.goalPitch = 44;
      camRig.curYaw = camRig.goalYaw = -38;
      camRig.curZoom = camRig.goalZoom = 1.24;
      camRig.curTarget.copy(lockerScene.focusTarget);
      camRig.goalTarget.copy(lockerScene.focusTarget);
    } else if (qaMode === 'bag_sheet') {
      appState = 'roam';
      tutorialShown = true;
      await playerStore.collectItem({ id: 'scarf_2014_sigismondi', name: '2014级意大利夺冠毛巾', category: 'scarf' });
      await playerStore.collectItem({ id: 'jersey_no9', name: '小将蓝白球衣', category: 'jersey' });
      await playerStore.collectItem({ id: 'chronicle_2017', name: '2017·梦想启航徽章', category: 'chronicle_stamp', meta: { year: '2017' } });
      await playerStore.collectItem({
        id: 'card_real_lyu_gold',
        name: 'GOLD CARD·吕孟洋',
        category: 'gacha_card',
        meta: { cardId: 'real_lyu_gold', image: './cards/real_lyu_gold.jpg', grade: 'GOLD CARD', pool: 'real' },
      });
      bagUI.refreshBagIcon();
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      await bagUI.openNotebook();
      lockerScene.forceBuilt();
      lockerScene.setJerseyClaimed(true);
      lockerScene.lockerOpen = true;
      lockerScene.lockerAngle = 1.82;
      const front = lockerScene.lockerFrontSpot;
      lyu.setPosition(front.x, front.z);
      camRig.curPitch = camRig.goalPitch = 44;
      camRig.curYaw = camRig.goalYaw = -38;
      camRig.curZoom = camRig.goalZoom = 1.14;
      camRig.curTarget.copy(lockerScene.focusTarget);
      camRig.goalTarget.copy(lockerScene.focusTarget);
    } else if (qaMode === 'scarf_3d') {
      // 验收状态：2026 意大利夺冠空翻场近景特写 —— 同时清晰检验木架垂挂双毛巾 + 孟新艺手捧展开的真实冠军毛巾贴图！
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      topTools.setVisible(true);
      chronicleZone.forceBuilt();
      italyFlipScene.forceBuilt();
      italyFlipScene.scarfClaimed = false;
      if (italyFlipScene.rackScarfRemovable) italyFlipScene.rackScarfRemovable.visible = true;
      italyFlipScene.meng.root.position.set(-0.10, 0, -0.15);
      italyFlipScene.meng.root.rotation.y = -0.35;
      if (italyFlipScene.mengHeldScarf) italyFlipScene.mengHeldScarf.visible = true;
      const sp = italyFlipScene.standSpot;
      lyu.setPosition(sp.x + 0.3, sp.z + 0.15);
      lyu.faceTowards(italyFlipScene.cx - sp.x, italyFlipScene.cz - sp.z);
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-28));
      camRig.curPitch = camRig.goalPitch = 34;
      camRig.curYaw = camRig.goalYaw = -26;
      camRig.curZoom = camRig.goalZoom = 1.56;
      camRig.curTarget.copy(italyFlipScene.toWorld(-0.62, 0.72, -0.52));
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'showcase_scarf') {
      // 验收状态：真实冠军毛巾中央手绘闪光收入背包展示定格！
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      topTools.setVisible(true);
      chronicleZone.forceBuilt();
      italyFlipScene.forceBuilt();
      const sp = italyFlipScene.standSpot;
      lyu.setPosition(sp.x, sp.z);
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-30));
      camRig.curPitch = camRig.goalPitch = 40;
      camRig.curYaw = camRig.goalYaw = -30;
      camRig.curZoom = camRig.goalZoom = 1.08;
      camRig.curTarget.copy(italyFlipScene.focusTarget);
      camRig.goalTarget.copy(camRig.curTarget);
      await bagUI.playScarfShowcase({ holdForever: true });
    } else if (qaMode === 'showcase_star') {
      // 验收状态：九周年大事记星星徽章中央手绘闪光收入背包展示定格！
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      topTools.setVisible(true);
      chronicleZone.forceBuilt();
      chronicleZone.tourPlayedOnce = true;
      lyu.setPosition(chronicleZone.cx - 0.55, chronicleZone.cz + 1.55);
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
      camRig.curPitch = camRig.goalPitch = 42;
      camRig.curYaw = camRig.goalYaw = -32;
      camRig.curZoom = camRig.goalZoom = 1.24;
      camRig.curTarget.set(chronicleZone.cx + 0.15, 0.55, chronicleZone.cz + 0.35);
      camRig.goalTarget.copy(camRig.curTarget);
      bagUI.playStarShowcase({ year: '2017', title: '梦想启航', count: 1, grantedTicket: true, holdForever: true });
    } else if (qaMode === 'showcase_card') {
      // 验收状态：抽卡球星金卡中央手绘闪光收入背包展示定格（浮于抽卡层之上 + 自动唤起右下角小背包承接 + 零底卡重影！）
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      enterGachaCloseup();
      const ccam = gachaScene.getCloseupCamera();
      camRig.curPitch = camRig.goalPitch = ccam.pitchDeg;
      camRig.curYaw = camRig.goalYaw = ccam.yawDeg;
      camRig.curZoom = camRig.goalZoom = ccam.zoom;
      camRig.curTarget.copy(ccam.target);
      camRig.goalTarget.copy(ccam.target);
      gachaUI.playCollectForQA('real_lyu_gold');
    } else if (qaMode === 'hub_plaza' || qaMode === 'hall_plaza') {
      // 验收状态：中央球星抽卡枢纽广场 (0, 0) + 左上角手绘小地图 + 右上角全景俯瞰/光效调节圆钮 + 明朗晨光
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      topTools.setVisible(true);
      gachaScene.forceBuilt();
      gachaScene.update(0.25, lyu);
      const trail = [[-4.8, 4.4], [-4.3, 4.0], [-3.8, 3.6], [-3.4, 3.2]];
      trail.forEach(([tx, tz], idx) => {
        lyu.setPosition(tx, tz);
        lyu.heading = Math.atan2(0.7, -0.7);
        world.distAcc = 0.36;
        world.stepFootprints(lyu.position, lyu.heading, 0.36);
        world.paws[(world.pawIdx - 1) % world.paws.length].age = (trail.length - 1 - idx) * 0.25;
      });
      lyu.setPosition(-3.2, 3.0);
      lyu.heading = THREE.MathUtils.degToRad(-28);
      lyu.targetHeading = lyu.heading;
      lyu.playGesture('wave', 3.0);
      lyu.gesture.t = 0.4;
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
      redPlayer.setPosition(3.2, 2.8);
      redPlayer.heading = THREE.MathUtils.degToRad(-42);
      redPlayer.targetHeading = redPlayer.heading;
      redPlayer.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
      camRig.curPitch = camRig.goalPitch = 48;
      camRig.curYaw = camRig.goalYaw = -32;
      camRig.curZoom = camRig.goalZoom = 0.84;
      camRig.curTarget.set(-0.3, 0.45, -0.3);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'lighting_panel') {
      // 验收状态：中央抽卡广场 + 右上角「☀️ 画面光影调节」浮卡展开实机核验
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      topTools.setVisible(true);
      topTools.setPanelOpen(true);
      gachaScene.forceBuilt();
      gachaScene.update(0.25, lyu);
      lyu.setPosition(-3.2, 3.0);
      lyu.heading = THREE.MathUtils.degToRad(-28);
      lyu.targetHeading = lyu.heading;
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
      redPlayer.setPosition(3.2, 2.8);
      redPlayer.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
      camRig.curPitch = camRig.goalPitch = 48;
      camRig.curYaw = camRig.goalYaw = -32;
      camRig.curZoom = camRig.goalZoom = 0.84;
      camRig.curTarget.set(-0.3, 0.45, -0.3);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'world_overview') {
      // 验收状态：全景大俯瞰模式（全馆 9 大板块全部展开，一镜检视整张探索地图的空间形态与疏密节奏！）
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      overviewMode = true;
      bagUI.setVisible(false);
      miniMap.setVisible(false);
      topTools.setVisible(true);
      topTools.setOverviewActive(true);
      for (const { inst } of allStageEntries) {
        inst.forceBuilt?.();
        inst.update?.(0.15, lyu);
      }
      lyu.setPosition(-3.2, 3.0);
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
      redPlayer.setPosition(3.2, 2.8);
      redPlayer.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
      camRig.curPitch = camRig.goalPitch = 68;
      camRig.curYaw = camRig.goalYaw = -32;
      camRig.curZoom = camRig.goalZoom = window.innerWidth < 680 ? 0.155 : 0.168;
      camRig.curTarget.set(0.8, 0.45, -4.6);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'chronicle_overview') {
      // 验收状态：新版「九周年大事记 · 三幕曲水开放式游园」（无围栏封闭框、大中小非均质岛屿、波浪动线直达东北巅峰 2026 空翻主秀！）
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      topTools.setVisible(true);
      chronicleZone.forceBuilt();
      italyFlipScene.forceBuilt();
      italyFlipScene.update(0.12, lyu);
      lyu.setPosition(chronicleZone.cx - 1.2, chronicleZone.cz + 2.1);
      lyu.heading = THREE.MathUtils.degToRad(-28);
      lyu.targetHeading = lyu.heading;
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
      camRig.curPitch = camRig.goalPitch = 56;
      camRig.curYaw = camRig.goalYaw = -32;
      camRig.curZoom = camRig.goalZoom = 0.295;
      camRig.curTarget.set(chronicleZone.cx + 12.2, 0.5, chronicleZone.cz - 7.0);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'npc_dialogue_2017') {
      // 验收状态：2017 起点红衣哨子小熊互动 + 参考图同款暖奶油云朵人物对话框（严格核验桌/手两端 0 遮挡底栏按钮与图标！）
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      chronicleZone.forceBuilt();
      lyu.setPosition(chronicleZone.cx - 0.55, chronicleZone.cz + 1.55);
      lyu.heading = THREE.MathUtils.degToRad(152);
      lyu.targetHeading = lyu.heading;
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
      const n0 = chronicleZone.nodes[0];
      getStoryDialogueUI().showDialogue({
        speaker: n0.def.speaker,
        speakerColor: n0.def.speakerColor,
        html: n0.def.storyHtml,
        hint: '点击继续 ▼',
      });
      camRig.curPitch = camRig.goalPitch = 42;
      camRig.curYaw = camRig.goalYaw = -32;
      camRig.curZoom = camRig.goalZoom = 1.24;
      camRig.curTarget.set(chronicleZone.cx + 0.15, 0.55, chronicleZone.cz + 0.35);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'italy_flip') {
      // 验收状态：2026 意大利夺冠空翻主秀场完整落地全貌（蓝白CHAMPIONS充气拱门 + 2014夺冠合影画架 + 围巾木架 + 孟新艺 + 6号小金子）
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      chronicleZone.forceBuilt();
      italyFlipScene.forceBuilt();
      italyFlipScene.update(0.16, lyu);
      const sp = italyFlipScene.standSpot;
      lyu.setPosition(sp.x, sp.z);
      lyu.faceTowards(italyFlipScene.cx - sp.x, italyFlipScene.cz - sp.z);
      lyu.playGesture('wave', 3.0);
      lyu.gesture.t = 0.4;
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-30));
      camRig.curPitch = camRig.goalPitch = 40;
      camRig.curYaw = camRig.goalYaw = -30;
      camRig.curZoom = camRig.goalZoom = 1.08;
      camRig.curTarget.copy(italyFlipScene.focusTarget);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'italy_dialogue') {
      // 验收状态：孟新艺讲解员手绘球门对话框（严格核验桌/手两端 0 遮挡底栏按钮与图标！）
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      chronicleZone.forceBuilt();
      italyFlipScene.forceBuilt();
      italyFlipScene.scarfClaimed = false;
      const sp = italyFlipScene.standSpot;
      lyu.setPosition(sp.x, sp.z);
      lyu.faceTowards(italyFlipScene.cx - sp.x, italyFlipScene.cz - sp.z);
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-30));
      italyFlipScene.interactWithMeng(lyu);
      camRig.curPitch = camRig.goalPitch = 38;
      camRig.curYaw = camRig.goalYaw = -30;
      camRig.curZoom = camRig.goalZoom = 1.15;
      camRig.curTarget.copy(italyFlipScene.focusTarget);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'italy_replay_dialogue') {
      // 验收状态：孟新艺已领取围巾后的双按钮重播手绘球门对话框（严格对齐图 1 场景交互）
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      chronicleZone.forceBuilt();
      italyFlipScene.forceBuilt();
      const sp = italyFlipScene.standSpot;
      lyu.setPosition(sp.x, sp.z);
      lyu.faceTowards(italyFlipScene.cx - sp.x, italyFlipScene.cz - sp.z);
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-30));
      italyFlipScene.state = 'dialogue';
      italyFlipScene.ui.showDialogue('', {
        html: '<b class="hl">7 战 7 胜的意大利夺冠围巾</b>已经收进你的荣誉柜啦！想再看一次<b class="hl">夺冠空翻庆祝</b>吗？',
        buttons: [
          { label: '再看一次空翻', primary: true, onClick: () => {} },
          { label: '先去逛逛', primary: false, onClick: () => {} },
        ],
      });
      camRig.curPitch = camRig.goalPitch = 40;
      camRig.curYaw = camRig.goalYaw = -34;
      camRig.curZoom = camRig.goalZoom = 1.21;
      camRig.curTarget.copy(italyFlipScene.focusTarget);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'italy_backflip') {
      // 验收状态：孟新艺红衣 360° 后空翻空中定格（速度弧线 + 星星彩纸轨迹 + 6号小金子欢呼！）
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      chronicleZone.forceBuilt();
      italyFlipScene.forceBuilt();
      const sp = italyFlipScene.standSpot;
      lyu.setPosition(sp.x, sp.z);
      lyu.faceTowards(italyFlipScene.cx - sp.x, italyFlipScene.cz - sp.z);
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-34));
      italyFlipScene.startBackflip();
      let flipCam = null;
      for (let k = 0; k < 22; k++) {
        flipCam = italyFlipScene.update(0.024, lyu);
      }
      if (flipCam) {
        camRig.curPitch = camRig.goalPitch = flipCam.pitchDeg;
        camRig.curYaw = camRig.goalYaw = flipCam.yawDeg;
        camRig.curZoom = camRig.goalZoom = flipCam.zoom;
        camRig.curTarget.copy(flipCam.target);
        camRig.goalTarget.copy(flipCam.target);
      }
    } else if (qaMode === 'italy_reward') {
      // 验收状态：孟新艺捧出 2014 级发光夺冠围巾 + 顶部收集浮卡 + 奖励云朵对话
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      chronicleZone.forceBuilt();
      italyFlipScene.forceBuilt();
      const sp = italyFlipScene.standSpot;
      lyu.setPosition(sp.x, sp.z);
      lyu.faceTowards(italyFlipScene.cx - sp.x, italyFlipScene.cz - sp.z);
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-24));
      italyFlipScene.meng.root.position.copy(italyFlipScene.deliverSpotLocal);
      italyFlipScene.meng.root.rotation.y = 0.45;
      if (italyFlipScene.mengHeldScarf) italyFlipScene.mengHeldScarf.visible = true;
      await italyFlipScene.startRewardStage();
      const rCam = italyFlipScene.update(0.12, lyu);
      if (rCam) {
        camRig.curPitch = camRig.goalPitch = rCam.pitchDeg;
        camRig.curYaw = camRig.goalYaw = rCam.yawDeg;
        camRig.curZoom = camRig.goalZoom = rCam.zoom;
        camRig.curTarget.copy(rCam.target);
        camRig.goalTarget.copy(rCam.target);
      }
    } else if (qaMode === 'flag_closeup') {
      // 验收状态：特写核验起点图3同款「金星顶冠 + 珊瑚红燕尾旗（十周年大事记）」与 2017 绿茵球门小熊
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      chronicleZone.forceBuilt();
      lyu.setPosition(chronicleZone.cx - 1.75, chronicleZone.cz + 2.05);
      lyu.heading = THREE.MathUtils.degToRad(-30);
      lyu.targetHeading = lyu.heading;
      lyu.playGesture('wave', 3.0);
      lyu.gesture.t = 0.4;
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-30));
      camRig.curPitch = camRig.goalPitch = 32;
      camRig.curYaw = camRig.goalYaw = -30;
      camRig.curZoom = camRig.goalZoom = 1.42;
      camRig.curTarget.set(chronicleZone.cx - 1.45, 1.05, chronicleZone.cz + 0.85);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'chronicle_dialog') {
      // 验收状态：扫镜回退起点后弹出的「小将讲解员」暖奶油云朵任务对话卡
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      chronicleZone.forceBuilt();
      chronicleZone.openQuestDialog();
      lyu.setPosition(chronicleZone.cx - 1.6, chronicleZone.cz + 2.0);
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
      camRig.curPitch = camRig.goalPitch = 42;
      camRig.curYaw = camRig.goalYaw = -32;
      camRig.curZoom = camRig.goalZoom = 1.12;
      camRig.curTarget.set(chronicleZone.cx - 0.5, 0.72, chronicleZone.cz + 0.6);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'gacha_closeup') {
      // 验收状态：3D 抽卡孵化台放大特写检视（双卡池切换 + 卡册 + 4张旋转3D真卡特写）
      appState = 'roam';
      tutorialShown = true;
      enterGachaCloseup();
      const ccam = gachaScene.getCloseupCamera();
      camRig.curPitch = camRig.goalPitch = ccam.pitchDeg;
      camRig.curYaw = camRig.goalYaw = ccam.yawDeg;
      camRig.curZoom = camRig.goalZoom = ccam.zoom;
      camRig.curTarget.copy(ccam.target);
      camRig.goalTarget.copy(ccam.target);
    } else if (qaMode === 'gacha_packs') {
      // 验收状态：3 盲盒卡包挑选界面
      appState = 'roam';
      tutorialShown = true;
      enterGachaCloseup();
      gachaUI.openPackOverlay('real');
      const ccam = gachaScene.getCloseupCamera();
      camRig.curPitch = camRig.goalPitch = ccam.pitchDeg;
      camRig.curYaw = camRig.goalYaw = ccam.yawDeg;
      camRig.curZoom = camRig.goalZoom = ccam.zoom;
      camRig.curTarget.copy(ccam.target);
      camRig.goalTarget.copy(ccam.target);
    } else if (qaMode === 'gacha_reveal') {
      // 验收状态：全息球星金卡展示页
      appState = 'roam';
      tutorialShown = true;
      enterGachaCloseup();
      gachaUI.openRevealForQA('real_lyu_gold');
      const ccam = gachaScene.getCloseupCamera();
      camRig.curPitch = camRig.goalPitch = ccam.pitchDeg;
      camRig.curYaw = camRig.goalYaw = ccam.yawDeg;
      camRig.curZoom = camRig.goalZoom = ccam.zoom;
      camRig.curTarget.copy(ccam.target);
      camRig.goalTarget.copy(ccam.target);
    }
  }

  if ((qaMode === 'hub_plaza' || qaMode === 'hall_plaza') && canRoam()) dribbleSystem.enable(activeChar);
  syncCameraProjection(appState === 'cover' ? 'cover' : 'roam');
  applyCameraTransform();

  // ==================== 主渲染循环 ====================
  let lastNow = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    if (qaFreeze) {
      world.setCamYaw(THREE.MathUtils.degToRad(camRig.curYaw));
      miniMap.update(1.42);
      syncCameraProjection('roam');
      applyCameraTransform();
      renderer.render(scene, camera);
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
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
        lyu.root.visible = true;
        lyu.setPosition(spawnPos.x, spawnPos.z);
        lyu.heading = THREE.MathUtils.degToRad(-32);
        lyu.targetHeading = lyu.heading;
        lyu.playGesture('hello', 2.4);

        redPlayer.root.visible = true;
        redPlayer.setPosition(compSpawn.x, compSpawn.z);
        redPlayer.heading = THREE.MathUtils.degToRad(-38);
        redPlayer.targetHeading = redPlayer.heading;
        redPlayer.playGesture('wave', 2.6);
        sfx.boing(1);
      }
    }

    // 2. 1.2s 正俯视 → 2.5D 斜视角（Pitch 52° / Yaw -32°）平滑切入 + 封面淡出揭示中央抽卡广场 + 双角色弹性跳出！
    if (appState === 'tilting') {
      stateTimer += dt;
      const u = Math.min(1, stateTimer / 1.2);
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

      // 封面平滑淡出，让出中心 (0, 0) 给中央球星抽卡孵化台！
      cover.setFade(Math.max(0, 1 - ease * 1.45));
      setGroundTurfBlend(paper, ease);
      if (!hubWorldRevealed && u > 0.14) {
        setHubWorldVisible(true);
        gachaScene.triggerBuild();
      }

      camRig.curPitch = THREE.MathUtils.lerp(90, 52, ease);
      camRig.curYaw = THREE.MathUtils.lerp(0, -32, ease);
      camRig.curTarget.set(
        THREE.MathUtils.lerp(0, spawnPos.x * 0.45, ease),
        THREE.MathUtils.lerp(0, 0.42, ease),
        THREE.MathUtils.lerp(-0.35, spawnPos.z * 0.45, ease)
      );
      camRig.goalPitch = 52;
      camRig.goalYaw = -32;
      camRig.goalTarget.copy(camRig.curTarget);

      const popU = THREE.MathUtils.clamp((stateTimer - 0.12) / 0.68, 0, 1);
      const elastic = popU <= 0 ? 0 : (popU >= 1 ? 1 : Math.pow(2, -8 * popU) * Math.sin((popU * 9 - 0.75) * 2.094) + 1);
      lyu.visibleScale = Math.max(0.001, elastic);
      lyu.body.position.y = Math.sin(popU * Math.PI) * 0.75;

      const popU2 = THREE.MathUtils.clamp((stateTimer - 0.24) / 0.68, 0, 1);
      const elastic2 = popU2 <= 0 ? 0 : (popU2 >= 1 ? 1 : Math.pow(2, -8 * popU2) * Math.sin((popU2 * 9 - 0.75) * 2.094) + 1);
      redPlayer.visibleScale = Math.max(0.001, elastic2);
      redPlayer.body.position.y = Math.sin(popU2 * Math.PI) * 0.72;

      syncCameraProjection('roam');
      applyCameraTransform();

      if (u >= 1) {
        cover.setFade(0);
        lyu.visibleScale = 1;
        redPlayer.visibleScale = 1;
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
        wantDir = new THREE.Vector3(kx, 0, kz).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), camYawRad);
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

    // 4. 非主控伙伴（红衣小将 / 吕孟洋）自然散步与靠近招手互动
    let compMoving = false;
    let compSpeedNorm = 0;
    if (appState === 'roam' && companionChar.root.visible) {
      compGreetCooldown = Math.max(0, compGreetCooldown - dt);
      const distBetween = Math.hypot(
        activeChar.position.x - companionChar.position.x,
        activeChar.position.z - companionChar.position.z
      );
      if (distBetween < 2.8) {
        // 主角走近时，伙伴停下脚步面向主角开心挥手！
        compGoal = null;
        companionChar.faceTowards(
          activeChar.position.x - companionChar.position.x,
          activeChar.position.z - companionChar.position.z
        );
        if (compGreetCooldown <= 0 && !companionChar.gesture) {
          companionChar.playGesture('hello', 1.8);
          compGreetCooldown = 5.0;
        }
        // 避免两人身体重叠穿模
        if (distBetween < 0.72 && distBetween > 1e-4) {
          const push = (0.72 - distBetween) * 0.5;
          const nx = (companionChar.position.x - activeChar.position.x) / distBetween;
          const nz = (companionChar.position.z - activeChar.position.z) / distBetween;
          companionChar.position.x += nx * push;
          companionChar.position.z += nz * push;
        }
      } else {
        compWanderTimer -= dt;
        if (compWanderTimer <= 0 && !compGoal) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 0.8 + Math.random() * 1.3;
          compGoal = new THREE.Vector3(
            THREE.MathUtils.clamp(compAnchor.x + Math.cos(ang) * rad, -MAP_LIMIT_X + 1, MAP_LIMIT_X - 1),
            0,
            THREE.MathUtils.clamp(compAnchor.z + Math.sin(ang) * rad, -MAP_LIMIT_Z + 1, MAP_LIMIT_Z - 1)
          );
        }
        if (compGoal) {
          const cdx = compGoal.x - companionChar.position.x;
          const cdz = compGoal.z - companionChar.position.z;
          const cd = Math.hypot(cdx, cdz);
          if (cd > 0.10) {
            const cSpd = 1.85;
            const prevCx = companionChar.position.x, prevCz = companionChar.position.z;
            companionChar.position.x += (cdx / cd) * Math.min(cd, cSpd * dt);
            companionChar.position.z += (cdz / cd) * Math.min(cd, cSpd * dt);
            world.resolve(companionChar.position, 0.32);
            const cMoved = Math.hypot(companionChar.position.x - prevCx, companionChar.position.z - prevCz);
            if (cMoved > 0.0006) {
              compMoving = true;
              compSpeedNorm = 0.55;
              companionChar.faceTowards(cdx, cdz);
              world.stepFootprints(companionChar.position, companionChar.heading, cMoved, companionChar.footprintKind, 0.36);
            } else {
              compGoal = null;
              compWanderTimer = 2.8 + Math.random() * 2.5;
            }
          } else {
            compGoal = null;
            compWanderTimer = 2.8 + Math.random() * 2.5;
          }
        }
      }
    }

    // 5. 更新全部 9 大场景与双角色动画
    const chronicleCam = chronicleZone.update(dt, appState === 'roam' ? activeChar : null);
    const italyFlipCam = italyFlipScene.update(dt, appState === 'roam' ? activeChar : null);
    gachaScene.update(dt, activeChar);
    const shotCam = pitchScene.update(dt, activeChar);
    const nearLocker = Math.hypot(activeChar.position.x - lockerScene.cx, activeChar.position.z - lockerScene.cz) < (lockerCfg.focusRadius || 5.2);
    lockerScene.update(dt, nearLocker);
    for (const { inst } of annivStages) {
      inst.update(dt);
    }

    // 同步左上角手绘小地图与右上角全景俯瞰/光效调节按钮显隐
    const showTopTools = appState === 'roam' && !gachaUI.isOverlayOpen();
    topTools.setVisible(showTopTools);
    const showMiniMap = appState === 'roam' && !overviewMode && !inspectingGacha && !chronicleZone.tourActive && !gachaUI.isOverlayOpen();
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
    if (companionChar.root.visible) {
      companionChar.update(dt, compMoving, compSpeedNorm, yawRadNow, false);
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

    // 6. 相机目标与专属场景视角微调（支持射门追拍 / 意大利空翻剧情 / 九年大事记低视角扫镜 / 抽卡机放大特写 / 常规 52° 漫游）
    if (appState === 'roam' || appState === 'tutorial') {
      let damp = 5.5;
      if (shotCam) {
        camRig.goalPitch = shotCam.pitchDeg;
        camRig.goalYaw = shotCam.yawDeg;
        camRig.goalZoom = shotCam.zoom;
        camRig.goalTarget.copy(shotCam.target);
        damp = shotCam.damp || 6.0;
      } else if (italyFlipCam) {
        camRig.goalPitch = italyFlipCam.pitchDeg;
        camRig.goalYaw = italyFlipCam.yawDeg;
        camRig.goalZoom = italyFlipCam.zoom;
        camRig.goalTarget.copy(italyFlipCam.target);
        damp = italyFlipCam.damp || 5.2;
      } else if (chronicleCam) {
        camRig.goalPitch = chronicleCam.pitchDeg;
        camRig.goalYaw = chronicleCam.yawDeg;
        camRig.goalZoom = chronicleCam.zoom;
        camRig.goalTarget.copy(chronicleCam.target);
        damp = chronicleCam.damp || 5.5;
      } else if (overviewMode) {
        camRig.goalPitch = 68;
        camRig.goalYaw = -32;
        camRig.goalZoom = overviewZoom;
        camRig.goalTarget.set(overviewTarget.x, 0.45, overviewTarget.z);
        damp = 5.2;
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
          camRig.goalZoom = cfg.cam.zoom;
          camRig.goalTarget.lerpVectors(
            new THREE.Vector3(activeChar.position.x, 0.45, activeChar.position.z),
            inst.focusTarget,
            cfg.cam.blend ?? 0.64
          );
          damp = 3.8;
        } else {
          // 若玩家正漫步在九年大事记长廊内，视角轻微放低一点让大面积节点微缩模型立体感更饱满！
          let nearAnyChronicleNode = false;
          if (chronicleZone.state === 'ready') {
            for (const n of chronicleZone.nodes) {
              const wx = chronicleZone.cx + n.def.dx * chronicleZone.scale;
              const wz = chronicleZone.cz + n.def.dz * chronicleZone.scale;
              if (Math.hypot(activeChar.position.x - wx, activeChar.position.z - wz) < 5.6) {
                nearAnyChronicleNode = true;
                break;
              }
            }
          }
          camRig.goalPitch = nearAnyChronicleNode ? 44 : manifest.defaultCamera.pitchDeg;
          camRig.goalYaw = manifest.defaultCamera.yawDeg;
          camRig.goalZoom = nearAnyChronicleNode ? 1.04 : manifest.defaultCamera.zoom;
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
    } else if (appState === 'cover' || appState === 'checking') {
      syncCameraProjection('cover');
      applyCameraTransform();
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}

boot();
