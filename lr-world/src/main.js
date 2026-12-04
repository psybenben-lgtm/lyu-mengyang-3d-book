import './style.css';
import * as THREE from 'three';
import { createPaperGround, setGroundTurfBlend } from './paper.js';
import { Lyu, SkinnedMascotCharacter } from './character.js';
import { World } from './world.js';
import { Cover } from './cover.js';
import { PitchScene } from './pitchScene.js';
import { LockerScene } from './lockerScene.js';
import { ItalyFlipScene, ITALY_REWARDS } from './scenes/italyFlipScene.js';
import { GachaScene } from './gachaScene.js';
import { buildDistrictGrounds } from './scenes/districtGrounds.js';
import { buildParkScenery } from './scenes/parkScenery.js';
import { ExpeditionRailway } from './scenes/expeditionRailway.js';
import { EntranceScene } from './scenes/entranceScene.js';
import { Stadium2034Scene } from './scenes/stadium2034Scene.js';
import { BrandPlazaScene } from './scenes/brandPlazaScene.js';
import { DreamSpaceScene } from './scenes/dreamSpaceScene.js';
import { RomanRestaurantScene } from './scenes/romanRestaurantScene.js';
import { TsinghuaScene } from './scenes/tsinghuaScene.js';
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

  function fitItalyCamera(zoom) {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    return aspect < 0.75 ? zoom * 0.84 : zoom;
  }

  function syncCameraProjection(mode) {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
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

  // 并行加载手写字库与 5 位可操控足球小将 3D 角色模型
  const lyu = new Lyu(scene);
  const lionChar = new SkinnedMascotCharacter(scene, { id: 'lion', name: '狮子小将', height: 1.22, footprintKind: 'paw' });
  const rabbitChar = new SkinnedMascotCharacter(scene, { id: 'rabbit', name: '兔子小将', height: 1.25, footprintKind: 'paw' });
  const mouseChar = new SkinnedMascotCharacter(scene, { id: 'mouse', name: '苗苗鼠', height: 1.22, footprintKind: 'paw' });
  const redPlayer = new SkinnedMascotCharacter(scene, { id: 'player_v2', name: '红衣小将', height: 1.24, footprintKind: 'shoe' });
  const playableRoster = [lyu, lionChar, rabbitChar, mouseChar, redPlayer];

  const glyphSample = '中国足球小将九周年线上展馆大事记游园绿茵启航初露锋芒远征巴士星夜坚守首夺金杯留洋远航主场山呼荣耀战旗球星抽卡孵化台叫醒足球小将出发20172026Click?？·！，';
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

  let activeChar = lyu;
  let companionChar = lionChar;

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

  // 6. 按绘本清单装配全部 11 大模块化游乐园场景板块（入园站 + 中央星光抽卡广场 + 环园远征铁路 + 8大主题区）
  const stageCfg = (id) => manifest.stages.find((s) => s.id === id);
  const gachaCfg = stageCfg('gacha');
  const expeditionCfg = stageCfg('expedition');
  const italyFlipCfg = stageCfg('italy_flip');
  const pitchCfg = stageCfg('pitch');
  const lockerCfg = stageCfg('locker');
  const entranceCfg = stageCfg('entrance');
  const stadium2034Cfg = stageCfg('stadium_2034');
  const romanCfg = stageCfg('roman_port');
  const tsinghuaCfg = stageCfg('tsinghua');
  const brandCfg = stageCfg('brand_reserved');
  const dreamCfg = stageCfg('dream_space');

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
    onCollectReward: ({ action, worldPos, grantedTicket }) => {
      const { x, y } = projectWorldToScreen(worldPos);
      const origin = { startScreenX: x, startScreenY: y };
      bagUI.refreshBagIcon();
      return action === 'trophy'
        ? bagUI.playTrophyShowcase(origin)
        : bagUI.playScarfShowcase({ ...origin, grantedTicket });
    },
  });

  const gachaScene = new GachaScene(scene, world, gachaCfg.x, gachaCfg.z, {
    onInspectMachine: () => enterGachaCloseup(),
    onShootDraw: () => { if (!gachaUI.isOverlayOpen()) gachaUI.openPackOverlay(); },
  });
  gachaScene.rotY = THREE.MathUtils.degToRad(-(gachaCfg.rotDeg || 0));
  gachaScene.scale = gachaCfg.scale ?? 1.0;
  gachaScene.house.scale.setScalar(gachaScene.scale);
  gachaScene.buildSpeed = gachaCfg.buildSpeed ?? 1.0;

  const pitchScene = new PitchScene(scene, world, pitchCfg.x, pitchCfg.z, manifest.groundArt);
  pitchScene.rotY = THREE.MathUtils.degToRad(-(pitchCfg.rotDeg || 0));
  pitchScene.root.rotation.y = pitchScene.rotY;
  pitchScene.scale = pitchCfg.scale ?? 0.96;
  pitchScene.root.scale.setScalar(pitchScene.scale);
  pitchScene.buildSpeed = pitchCfg.buildSpeed ?? 1.0;

  const lockerScene = new LockerScene(scene, world, lockerCfg.x, lockerCfg.z);
  lockerScene.rotY = THREE.MathUtils.degToRad(-(lockerCfg.rotDeg || 0));
  lockerScene.root.rotation.y = lockerScene.rotY;
  lockerScene.scale = lockerCfg.scale ?? 0.85;
  lockerScene.house.scale.setScalar(lockerScene.scale);
  lockerScene.buildSpeed = lockerCfg.buildSpeed ?? 1.0;

  const expeditionRailway = new ExpeditionRailway(scene, world, expeditionCfg.x, expeditionCfg.z, {
    playerStore,
    italyFlipScene,
    pitchScene,
    onCollectStarShowcase: ({ year, title, count, grantedTicket, worldPos, onComplete }) => {
      const { x, y } = projectWorldToScreen(worldPos);
      bagUI.playStarShowcase({ year, title, count, grantedTicket, startScreenX: x, startScreenY: y, onComplete });
    },
  });
  expeditionRailway.buildSpeed = expeditionCfg.buildSpeed ?? 1.0;

  const entranceScene = new EntranceScene(scene, world, entranceCfg.x, entranceCfg.z, entranceCfg);
  const stadium2034Scene = new Stadium2034Scene(scene, world, stadium2034Cfg.x, stadium2034Cfg.z, stadium2034Cfg);
  const romanScene = new RomanRestaurantScene(scene, world, romanCfg.x, romanCfg.z, romanCfg);
  const tsinghuaScene = new TsinghuaScene(scene, world, tsinghuaCfg.x, tsinghuaCfg.z, tsinghuaCfg);
  const brandPlazaScene = new BrandPlazaScene(scene, world, brandCfg.x, brandCfg.z, brandCfg);
  const dreamSpaceScene = new DreamSpaceScene(scene, world, dreamCfg.x, dreamCfg.z, dreamCfg);

  const modularInteractives = [
    entranceScene,
    stadium2034Scene,
    romanScene,
    tsinghuaScene,
    brandPlazaScene,
    dreamSpaceScene,
  ];

  await Promise.all([
    italyFlipScene.init(),
    expeditionRailway.init(),
    gachaScene.init(),
    pitchScene.init(),
    lockerScene.init(),
    entranceScene.init(),
    stadium2034Scene.init(),
    romanScene.init(),
    tsinghuaScene.init(),
    brandPlazaScene.init(),
    dreamSpaceScene.init(),
  ]);

  buildDistrictGrounds(scene, manifest);
  buildParkScenery(scene, expeditionRailway.railCurve);

  // 开场封面正俯视阶段先隐藏中央 (0,0) 抽卡广场模型，保证封面纸面 100% 干净清爽
  gachaScene.root.visible = false;
  entranceScene.root.visible = false;
  let hubWorldRevealed = false;
  function setHubWorldVisible(flag) {
    hubWorldRevealed = !!flag;
    gachaScene.root.visible = hubWorldRevealed;
    entranceScene.root.visible = hubWorldRevealed;
    hubOnlyHolders.forEach((h) => { h.visible = hubWorldRevealed; });
  }

  registry.stages.set('gacha', gachaScene);
  registry.stages.set('expedition', expeditionRailway);
  registry.stages.set('italy_flip', italyFlipScene);
  registry.stages.set('pitch', pitchScene);
  registry.stages.set('locker', lockerScene);
  registry.stages.set('entrance', entranceScene);
  registry.stages.set('stadium_2034', stadium2034Scene);
  registry.stages.set('roman_port', romanScene);
  registry.stages.set('tsinghua', tsinghuaScene);
  registry.stages.set('brand_reserved', brandPlazaScene);
  registry.stages.set('dream_space', dreamSpaceScene);

  const allStageEntries = [
    { cfg: gachaCfg, inst: gachaScene },
    { cfg: expeditionCfg, inst: expeditionRailway },
    { cfg: italyFlipCfg, inst: italyFlipScene },
    { cfg: pitchCfg, inst: pitchScene },
    { cfg: lockerCfg, inst: lockerScene },
    { cfg: entranceCfg, inst: entranceScene },
    { cfg: stadium2034Cfg, inst: stadium2034Scene },
    { cfg: romanCfg, inst: romanScene },
    { cfg: tsinghuaCfg, inst: tsinghuaScene },
    { cfg: brandCfg, inst: brandPlazaScene },
    { cfg: dreamCfg, inst: dreamSpaceScene },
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

  const MAP_LIMIT_X = manifest.worldBounds?.limitX || 50;
  const MAP_LIMIT_Z = manifest.worldBounds?.limitZ || 48;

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
      overviewMode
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

  function switchToCharacter(nextChar) {
    if (!canRoam() || !nextChar || nextChar === activeChar) return;
    initAudio();
    suspendDribble();
    const prevMain = activeChar;
    activeChar = nextChar;
    companionChar = playableRoster[(playableRoster.indexOf(activeChar) + 1) % playableRoster.length];

    playableRoster.forEach((ch) => ch.setMainProtagonist(ch === activeChar));
    const prevState = companionStates.get(prevMain);
    if (prevState) {
      prevState.anchor.copy(prevMain.position);
      prevState.goal = null;
      prevState.wanderTimer = 2.4;
    }

    hasMoveTarget = false;
    pendingLockerOpen = false;
    activeChar.playGesture('hello', 1.4);
    prevMain.faceTowards(
      activeChar.position.x - prevMain.position.x,
      activeChar.position.z - prevMain.position.z
    );
    prevMain.playGesture('wave', 1.5);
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
      const hasItalyRewards = Object.values(ITALY_REWARDS).every(({ id }) => inv.some(item => item.id === id));
      const hasJersey = inv.some(x => x.id === 'jersey_no9');
      const stampsCount = playerStore.getChronicleStampsCount?.() ?? 0;
      const tickets = playerStore.getGachaTickets?.() ?? 0;

      return [
        {
          kind: 'district',
          label: '九年远征铁路 (2017–2026)',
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
          label: '罗马中餐馆 · 6.24',
          jumpId: 'roman_port',
          x: romanCfg.x,
          z: romanCfg.z,
          rx: 13,
          ry: 11,
          rot: 0.3,
          color: 'rgba(242, 186, 152, 0.84)',
          pulse: !visited.includes('roman_port'),
          detectRadius: 6.0,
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
    onSelectZone(jumpId) {
      handleQuickJump(jumpId);
    },
  });

  // 3D 锚点跟随手绘气泡标签：漫游时仅近处高亮显示、远处自然淡出隐藏；全景模式呈现核心分区全览
  const worldLabels = createWorldLabelsUI({
    camera,
    isVisible: () => (appState === 'roam' || overviewMode) && !inspectingGacha && !gachaUI.isOverlayOpen() && !getStoryDialogueUI().isOpen(),
    isOverview: () => overviewMode,
    zones: [
      { id: 'entrance', label: '入园站 · 欢迎拱门', sub: '旅程起点', x: entranceCfg.x, y: 2.8, z: entranceCfg.z, color: '#E0675A', core: true },
      { id: 'gacha', label: '中央星光广场 · 射门扭蛋塔', sub: '5位立卡与票根亭', x: gachaCfg.x, y: 7.3, z: gachaCfg.z, color: '#F2C866', core: true },
      { id: 'expedition', label: '九年远征铁路 · 2017–2026', sub: '环园火车与大事件', x: 0, y: 2.6, z: -26.0, color: '#8CC690', core: true },
      { id: 'italy_flip', label: '2026 意大利夺冠空翻', sub: '冠军奖杯 & 围巾', x: italyFlipCfg.x, y: 3.4, z: italyFlipCfg.z, color: '#6AA7E8', core: true },
      { id: 'roman_port', label: '罗马中餐馆 · 6.24', sub: '冠军港暂存驿站', x: romanCfg.x, y: 2.8, z: romanCfg.z, color: '#E99B72', core: false },
      { id: 'pitch', label: '西班牙 Brava 点球舞台', sub: '自由射门互动', x: pitchCfg.x, y: 3.0, z: pitchCfg.z, color: '#7CCB7A', core: true },
      { id: 'stadium_2034', label: '2034 杯 · 成长看台', sub: '2021–2026 生长看台', x: stadium2034Cfg.x, y: 3.8, z: stadium2034Cfg.z, color: '#E89B6C', core: true },
      { id: 'locker', label: '球队更衣室', sub: '9号蓝白战袍', x: lockerCfg.x, y: 2.8, z: lockerCfg.z, color: '#D4A874', core: true },
      { id: 'tsinghua', label: '清华园彩蛋 · 马约翰班', sub: '隐藏银杏章 +1券', x: tsinghuaCfg.x, y: 2.8, z: tsinghuaCfg.z, color: '#7FB7A8', core: false },
      { id: 'brand_reserved', label: '同行者大道 · 品牌VI预留区', sub: '2017–2027 音乐地砖', x: brandCfg.x, y: 3.0, z: brandCfg.z, color: '#F2C866', core: true },
      { id: 'dream_space', label: '全民共创 · 造梦空间', sub: '5×3 积木共创与邮局', x: dreamCfg.x, y: 3.0, z: dreamCfg.z, color: '#82BBE0', core: true },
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
        overviewTarget.x = THREE.MathUtils.clamp(overviewTarget.x + mx * rightX - mz * fwdX, -40, 40);
        overviewTarget.z = THREE.MathUtils.clamp(overviewTarget.z + mx * rightZ - mz * fwdZ, -40, 38);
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
    if (italyFlipScene.state === 'lap' || italyFlipScene.state === 'backflip') {
      if (appState === 'roam' && !isSceneModalBusy()) {
        setPointerNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, camera);
        if (raycaster.intersectObject(italyFlipScene.jinzi.hitMesh, false).length) italyFlipScene.greetJinzi();
      }
      return;
    }
    if (!canRoam() || dribbleSystem.charging) return;

    setPointerNDC(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNDC, camera);

    // 1. 点击了任意伙伴角色 → 直接切换操控该角色！
    const otherHitMeshes = playableRoster
      .filter((ch) => ch !== activeChar && ch.root.visible)
      .map((ch) => ch.hitMesh);
    const charHits = raycaster.intersectObjects(otherHitMeshes, false);
    if (charHits.length > 0) {
      switchToCharacter(charHits[0].object.userData.character);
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

    // 3. 点击已展开的中央抽卡广场（扭蛋塔/5位立卡/票根亭/初心长凳）
    if (gachaScene.state === 'ready' && gachaScene.clickables.length) {
      const gHits = raycaster.intersectObjects(gachaScene.clickables, false);
      if (gHits.length > 0) {
        gachaScene.handleClick(gHits[0].object);
        return;
      }
    }

    // 4. 点击环园九年远征铁路（起点小旗触发列车展开巡游，或点击任意站台故事区）
    if (expeditionRailway.clickables.length) {
      const exHits = raycaster.intersectObjects(expeditionRailway.clickables, false);
      if (exHits.length > 0 && expeditionRailway.handleClick(exHits[0].object)) {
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

    // 7. 模块化主题场景小机关点击（入园站/2034杯/罗马中餐馆/清华园/品牌预留区/造梦空间）
    for (const inst of modularInteractives) {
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
    playableRoster.forEach((ch) => {
      ch.root.visible = true;
      ch.visibleScale = 1;
    });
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
        playableRoster.forEach((ch) => ch.setMainProtagonist(ch === activeChar));
        bagUI.setActiveCharacterIcon(activeChar.id);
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
    } else if (qaMode === 'entrance') {
      focusStageQA('entrance', false);
    } else if (qaMode === 'expedition') {
      appState = 'roam';
      tutorialShown = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      topTools.setVisible(true);
      expeditionRailway.forceBuilt();
      expeditionRailway.update(0.15, lyu);
      lyu.setPosition(-1.2, -24.5);
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
      camRig.curPitch = camRig.goalPitch = 54;
      camRig.curYaw = camRig.goalYaw = -32;
      camRig.curZoom = camRig.goalZoom = 0.25;
      camRig.curTarget.set(0, 0.45, -18.5);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'stadium_2034') {
      focusStageQA('stadium_2034', false);
    } else if (qaMode === 'roman_port') {
      focusStageQA('roman_port', true);
    } else if (qaMode === 'tsinghua') {
      focusStageQA('tsinghua', false);
    } else if (qaMode === 'brand_reserved') {
      focusStageQA('brand_reserved', true);
    } else if (qaMode === 'dream_space') {
      focusStageQA('dream_space', false);
    } else if (qaMode === 'collapsed') {
      appState = 'roam';
      tutorialShown = true;
      bagUI.setVisible(true);
      const sz = stadium2034Scene;
      sz.forceBuilt();
      lyu.setPosition(sz.cx + 12.5, sz.cz + 6.0);
      lyu.faceTowards(-0.4, 0.9);
      camRig.curPitch = camRig.goalPitch = 52;
      camRig.curYaw = camRig.goalYaw = -32;
      camRig.curZoom = camRig.goalZoom = 0.98;
      camRig.curTarget.set(sz.cx + 6.0, 0.45, sz.cz + 3.0);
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
        id: 'card_lyumengyang',
        name: 'SSR · 吕孟洋',
        category: 'gacha_card',
        meta: { cardId: 'lyumengyang', image: './assets/gacha/cards/card_lyumengyang.png', grade: 'SSR · 主角卡', pool: 'mixed' },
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
    } else if (qaMode === 'showcase_scarf') {
      // 验收状态：真实冠军毛巾中央手绘闪光收入背包展示定格！
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      topTools.setVisible(true);
      expeditionRailway.forceBuilt();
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
      expeditionRailway.forceBuilt();
      lyu.setPosition(-1.2, -24.5);
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
      camRig.curPitch = camRig.goalPitch = 42;
      camRig.curYaw = camRig.goalYaw = -32;
      camRig.curZoom = camRig.goalZoom = 1.12;
      camRig.curTarget.set(0, 0.55, -24.5);
      camRig.goalTarget.copy(camRig.curTarget);
      bagUI.playStarShowcase({ year: '2017', title: '梦想启航', count: 1, grantedTicket: true, holdForever: true });
    } else if (qaMode === 'showcase_card' || qaMode === 'gacha_pedestal') {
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
      gachaUI.playCollectForQA('lyumengyang');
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
      lyu.setPosition(-2.2, 3.8);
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
      lyu.setPosition(-2.2, 3.8);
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
      // 验收状态：全景大俯瞰模式（全园 11 大模块化板块全部展开，一镜检视整张探索地图的空间形态与铁路/分区分区）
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
      lyu.setPosition(spawnPos.x, spawnPos.z);
      lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
      redPlayer.setPosition(spawnPos.x + 2.2, spawnPos.z + 0.8);
      redPlayer.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
      camRig.curPitch = camRig.goalPitch = 68;
      camRig.curYaw = camRig.goalYaw = -32;
      camRig.curZoom = camRig.goalZoom = window.innerWidth < 680 ? 0.105 : 0.118;
      camRig.curTarget.set(0.0, 0.45, -2.5);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (['italy_flip', 'italy_dialogue', 'italy_replay_dialogue', 'italy_backflip', 'italy_reward', 'italy_live', 'scarf_3d'].includes(qaMode)) {
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = qaMode !== 'italy_live';
      bagUI.setVisible(true);
      miniMap.setVisible(true);
      italyFlipScene.forceBuilt();
      const sp = italyFlipScene.standSpot;
      lyu.setPosition(sp.x, sp.z);
      lyu.faceTowards(italyFlipScene.cx - sp.x, italyFlipScene.cz - sp.z);
      lyu.update(0.12, false, 0, THREE.MathUtils.degToRad(-30));
      camRig.curPitch = camRig.goalPitch = 40;
      camRig.curYaw = camRig.goalYaw = -30;
      camRig.curZoom = camRig.goalZoom = fitItalyCamera(1.02);
      camRig.curTarget.copy(italyFlipScene.focusTarget);
      if (qaMode === 'italy_backflip') {
        italyFlipScene.startBackflip();
        const peak = italyFlipScene.update(0.84, lyu);
        camRig.curTarget.copy(peak.target);
        camRig.curZoom = camRig.goalZoom = fitItalyCamera(peak.zoom);
        camRig.curPitch = camRig.goalPitch = peak.pitchDeg;
      } else if (qaMode === 'italy_reward' || qaMode === 'scarf_3d') {
        italyFlipScene.startBackflip();
        let rewardCamera;
        for (let n = 0; n < 110; n += 1) rewardCamera = italyFlipScene.update(0.05, lyu);
        if (rewardCamera) {
          camRig.curPitch = camRig.goalPitch = rewardCamera.pitchDeg;
          camRig.curYaw = camRig.goalYaw = rewardCamera.yawDeg;
          camRig.curZoom = camRig.goalZoom = fitItalyCamera(rewardCamera.zoom);
          camRig.curTarget.copy(rewardCamera.target);
        }
        if (qaMode === 'scarf_3d') {
          camRig.curZoom = camRig.goalZoom = 1.5;
          camRig.curTarget.copy(italyFlipScene.awards.worldPosition('scarf'));
        }
      } else {
        italyFlipScene.update(0.16, lyu);
      }
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'gacha_closeup') {
      // 验收状态：3D 抽卡孵化台放大特写检视（狮子头扭蛋塔 + 5位小将立卡）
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
      // 验收状态：盲盒 360° 卷边撕拉拆包界面
      appState = 'roam';
      tutorialShown = true;
      enterGachaCloseup();
      gachaUI.openPackOverlay();
      const ccam = gachaScene.getCloseupCamera();
      camRig.curPitch = camRig.goalPitch = ccam.pitchDeg;
      camRig.curYaw = camRig.goalYaw = ccam.yawDeg;
      camRig.curZoom = camRig.goalZoom = ccam.zoom;
      camRig.curTarget.copy(ccam.target);
      camRig.goalTarget.copy(ccam.target);
    } else if (qaMode === 'gacha_reveal') {
      // 验收状态：强化版伪3D视差展示页
      appState = 'roam';
      tutorialShown = true;
      enterGachaCloseup();
      gachaUI.openRevealForQA('lyumengyang');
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
        entranceScene.triggerBuild();
        gachaScene.triggerBuild();
        expeditionRailway.triggerBuild();
      }

      camRig.curPitch = THREE.MathUtils.lerp(90, 52, ease);
      camRig.curYaw = THREE.MathUtils.lerp(0, -32, ease);
      camRig.curTarget.set(
        THREE.MathUtils.lerp(0, spawnPos.x, ease),
        THREE.MathUtils.lerp(0, 0.45, ease),
        THREE.MathUtils.lerp(-0.35, spawnPos.z, ease)
      );
      camRig.goalPitch = 52;
      camRig.goalYaw = -32;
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

    // 4. 非主控伙伴们自然散步与靠近招手互动
    for (const ch of playableRoster) {
      const st = companionStates.get(ch);
      if (!st) continue;
      st.moving = false;
      st.speedNorm = 0;
      if (ch === activeChar || appState !== 'roam' || !ch.root.visible) continue;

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
      const tBell = tsinghuaScene.getBellWorldPos();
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
        if (!shot._hitBell && Math.hypot(shot.pos.x - tBell.x, shot.pos.z - tBell.z) < 2.2) {
          shot._hitBell = true;
          tsinghuaScene.ringBell();
        }
      }
    }

    // 5. 更新全部场景与角色动画
    const expeditionCam = expeditionRailway.update(dt, appState === 'roam' ? activeChar : null);
    const italyFlipCam = italyFlipScene.update(Math.min(0.12, elapsed), appState === 'roam' ? activeChar : null);
    gachaScene.update(dt, activeChar);
    const shotCam = pitchScene.update(dt, activeChar);
    const nearLocker = Math.hypot(activeChar.position.x - lockerScene.cx, activeChar.position.z - lockerScene.cz) < (lockerCfg.focusRadius || 5.2);
    lockerScene.update(dt, nearLocker);
    for (const inst of modularInteractives) {
      inst.update(dt, appState === 'roam' ? activeChar : null);
    }

    // 同步左上角手绘小地图与右上角全景俯瞰/光效调节按钮显隐
    const showTopTools = appState === 'roam' && !gachaUI.isOverlayOpen();
    topTools.setVisible(showTopTools);
    const showMiniMap = appState === 'roam' && !overviewMode && !inspectingGacha && !expeditionRailway.tourActive && !gachaUI.isOverlayOpen();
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

    // 6. 相机目标与专属场景视角微调（支持射门追拍 / 意大利空翻剧情 / 九年大事记低视角扫镜 / 抽卡机放大特写 / 常规 52° 漫游）
    if (appState === 'roam' || appState === 'tutorial') {
      let damp = 5.5;
      if (shotCam) {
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
      worldLabels.update(activeChar.position);
      italyFlipScene.celebration.shake(camera);
    } else if (appState === 'cover' || appState === 'checking') {
      syncCameraProjection('cover');
      applyCameraTransform();
      worldLabels.update(activeChar.position);
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}

boot();
