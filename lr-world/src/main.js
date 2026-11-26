import './style.css';
import * as THREE from 'three';
import { createPaperGround } from './paper.js';
import { Lyu } from './character.js';
import { World } from './world.js';
import { Cover } from './cover.js';
import { PitchScene } from './pitchScene.js';
import { LockerScene } from './lockerScene.js';
import { crayonArrowTexture, crayonGrain, roughLine, subdivide, canvasTexture } from './textures.js';
import { initAudio, setSound, soundOn, sfx } from './audio.js';
import { loadManifest } from './config/bookManifest.js';
import { playerStore } from './services/playerStore.js';
import { presenceService } from './services/presenceService.js';
import { mountStudioInspector } from './studio/studioInspector.js';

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

  // 小雪豹吕孟洋圆团子
  const cx = 122, cy = 92;
  // 耳朵
  blob(cx - 34, cy - 40, 17, 19, '#EBEEF2', -0.35);
  blob(cx + 34, cy - 40, 17, 19, '#EBEEF2', 0.35);
  blob(cx - 33, cy - 38, 8.5, 9.5, '#F6D8D3', -0.35);
  blob(cx + 33, cy - 38, 8.5, 9.5, '#F6D8D3', 0.35);
  // 蓝白球衣小身体 + 短裤腿
  blob(cx - 16, cy + 68, 13.5, 18, '#E4E8ED');
  blob(cx + 16, cy + 68, 13.5, 18, '#E4E8ED');
  blob(cx, cy + 44, 35, 29, '#88B6E6');
  ctx.fillStyle = '#FCFDFE';
  ctx.fillRect(cx - 18, cy + 20, 10, 32);
  ctx.fillRect(cx + 8, cy + 20, 10, 32);
  blob(cx - 38, cy + 38, 15, 9.5, '#EBEEF2', -0.58);
  blob(cx + 38, cy + 38, 15, 9.5, '#EBEEF2', 0.58);
  // 大圆头 + 奶黄小卷毛 + 浅斑点
  blob(cx, cy - 5, 53, 45, '#EFF2F6');
  blob(cx - 34, cy - 12, 8.5, 6, '#CFD6DE');
  blob(cx + 35, cy - 10, 8.5, 6, '#CFD6DE');
  blob(cx - 8, cy - 37, 7.5, 16, '#F7E7AF', 0.32);
  blob(cx + 5, cy - 38, 7.5, 16, '#F7E7AF', 0.32);
  blob(cx + 18, cy - 36, 6.5, 13.5, '#F7E7AF', 0.32);
  // 五官
  blob(cx, cy + 7, 18, 13.5, '#FFFFFF');
  ctx.fillStyle = '#2B2825';
  ctx.beginPath(); ctx.arc(cx - 18, cy - 3, 5.0, 0, Math.PI * 2); ctx.arc(cx + 18, cy - 3, 5.0, 0, Math.PI * 2); ctx.fill();
  roughLine(ctx, [[cx - 5, cy + 7], [cx, cy + 3], [cx + 5, cy + 7]], { color: '#DF8E79', width: 4.5, passes: 2, seed: 8 });

  // 右下角蜡笔奶油色点触小手（对齐 ref_03）
  const hx = 178, hy = 178;
  ctx.strokeStyle = 'rgba(196, 152, 88, 0.45)';
  ctx.lineWidth = 3;
  blob(hx - 14, hy - 34, 11.5, 29, '#FDE3AB', -0.08); // 食指向上点触
  blob(hx + 4, hy - 14, 10.5, 18, '#FDE3AB', 0.05);
  blob(hx + 20, hy - 10, 10.5, 17, '#FDE3AB', 0.12);
  blob(hx + 34, hy - 4, 9.5, 15, '#FDE3AB', 0.2);
  blob(hx - 28, hy + 3, 15, 10.5, '#FDE3AB', -0.52); // 拇指
  blob(hx + 6, hy + 15, 35, 28, '#FDE3AB', 0.08);   // 手掌
}

// 绘制地面随手画的蜡笔战术涂鸦（弥补纯透明手绘感）
function makeCrayonTacticsDecal() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 380;
  const ctx = c.getContext('2d');
  // 淡薄荷绿蜡笔斜线草皮涂抹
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
  // 手绘白粉笔框与球门区
  roughLine(ctx, subdivide([[68, 56], [444, 58], [440, 324], [66, 320], [68, 56]], 14), { color: '#FFFFFF', width: 6, passes: 3, jitter: 1.8, seed: 61, alpha: 0.92 });
  roughLine(ctx, subdivide([[166, 58], [168, 152], [344, 150], [342, 58]], 12), { color: '#FFFFFF', width: 5, passes: 3, jitter: 1.5, seed: 62, alpha: 0.9 });
  // 红色 × 与蓝色 ○ 和进攻曲线箭头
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
  const camera = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.5, 160);
  const camRig = {
    curPitch: 90,
    curYaw: 0,
    curZoom: 1.0,
    curTarget: new THREE.Vector3(0, 0, -0.35),
    goalPitch: 90,
    goalYaw: 0,
    goalZoom: 1.0,
    goalTarget: new THREE.Vector3(0, 0, -0.35),
    dist: 48,
  };

  function getBaseViewH(mode) {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    if (mode === 'cover') {
      // 手机竖屏保证至少 6.5 世界单位宽，绝不裁切封面标题与勾选框
      return aspect < 1 ? Math.max(9.6, 6.5 / aspect) : 9.2;
    }
    return aspect < 1 ? Math.max(9.6, 7.6 / aspect) : 9.0;
  }

  function syncCameraProjection(mode) {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const viewH = getBaseViewH(mode) / Math.max(0.4, camRig.curZoom);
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

  // 柔和温暖的哑光黏土顶光（不压暗白纸、无塑料硬高光）
  const hemi = new THREE.HemisphereLight(0xFFFDF9, 0xEAE0D0, 1.32);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight(0xFFF4E2, 0.92);
  keyLight.position.set(-10, 22, 16);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xEEF5FF, 0.34);
  fillLight.position.set(14, 12, -10);
  scene.add(fillLight);

  // 1. 600×600 超大方格手账纸平面（第 0 帧立刻渲染纸面，绝不冷启动白屏！）
  const paper = createPaperGround(600, 0.42);
  scene.add(paper);
  syncCameraProjection('cover');
  applyCameraTransform();
  renderer.render(scene, camera);

  // 2. 世界管理器（贴纸、立牌、渐隐猫爪印、碰撞）
  const world = new World(scene);

  // 并行加载手写字库与 3D 吕孟洋模型，首屏秒开
  const lyu = new Lyu(scene);
  const glyphSample = '中国足球小将手账贪睡的吕孟洋周末去哪儿踢球平时抱呼大雪豹一听到场哨声就会精神百倍叫醒出发Click?？·！，';
  const fontTask = Promise.race([
    Promise.all([
      document.fonts.load('400 94px "ZCOOL KuaiLe"', glyphSample),
      document.fonts.load('400 36px "ZCOOL KuaiLe"', glyphSample),
    ]).then(() => document.fonts.ready),
    new Promise(r => setTimeout(r, 1500)),
  ]).catch(() => {});
  const lyuTask = lyu.load('./models/lyu.glb');

  await fontTask;
  // 3. 封面层就绪后立刻渲染首帧封面（无需等 7.4MB GLB 下载完即可呈现封面！）
  const cover = new Cover(scene);
  await cover.init();
  renderer.render(scene, camera);

  // 4. 等待真 3D 吕孟洋模型与玩家本地档案初始化
  const [, manifest] = await Promise.all([
    lyuTask,
    Promise.resolve(loadManifest()),
    playerStore.init(),
  ]);
  const spawnPos = new THREE.Vector3(manifest.spawn.x, 0, manifest.spawn.z);
  lyu.setPosition(spawnPos.x, spawnPos.z);
  lyu.visibleScale = 0;
  lyu.root.visible = false;

  // 注册表：供创作者控制台 (?studio=1 / F2) 实时检索和微调任意元素
  const registry = { stages: new Map(), standees: new Map(), decals: new Map() };
  const specialTextures = {
    '@arrow_orange': () => ({ tex: crayonArrowTexture('#E87A54'), aspect: 2 }),
    '@arrow_blue':   () => ({ tex: crayonArrowTexture('#6D9AD4'), aspect: 2 }),
    '@tactics':      () => ({ tex: makeCrayonTacticsDecal(), aspect: 512 / 380 }),
  };

  // 5. 按绘本清单 bookManifest 声明式铺设所有彩铅涂鸦贴纸与带倒影微立面纸牌
  await Promise.all([
    ...manifest.decals.map(async (d) => {
      if (specialTextures[d.asset]) {
        const sp = specialTextures[d.asset]();
        const inst = await world.addDecal(sp.tex, d.x, d.z, d.width, d.rotDeg, { aspect: sp.aspect, react: d.react });
        registry.decals.set(d.id, inst);
      } else {
        const inst = await world.addDecal(d.asset, d.x, d.z, d.width, d.rotDeg, { react: d.react });
        registry.decals.set(d.id, inst);
      }
    }),
    ...manifest.standees.map(async (s) => {
      const inst = await world.addStandee(s.asset, s.x, s.z, s.height);
      registry.standees.set(s.id, inst);
    }),
  ]);
  // 封面正俯视时先隐藏竖直立牌（避免正俯视只看见一团地面灰影），切入 2.5D 时展现
  world.setStandeesVisible(false);

  // 6. 按绘本清单装配互动场景板块（支持未来外部新场景按统一契约热插拔）
  const pitchCfg = manifest.stages.find(s => s.id === 'pitch');
  const lockerCfg = manifest.stages.find(s => s.id === 'locker');
  const pitchScene = new PitchScene(scene, world, pitchCfg.x, pitchCfg.z);
  pitchScene.buildSpeed = pitchCfg.buildSpeed ?? 1.0;
  const lockerScene = new LockerScene(scene, world, lockerCfg.x, lockerCfg.z);
  lockerScene.scale = lockerCfg.scale ?? 0.72;
  lockerScene.house.scale.setScalar(lockerScene.scale);
  lockerScene.buildSpeed = lockerCfg.buildSpeed ?? 1.0;
  await Promise.all([pitchScene.init(), lockerScene.init()]);
  registry.stages.set('pitch', pitchScene);
  registry.stages.set('locker', lockerScene);

  // 挂载伴随式创作者控制台（默认隐藏 0 污染，按 F2 或 ?studio=1 呼出）
  mountStudioInspector({
    manifest,
    registry,
    onFocusTarget(tx, tz) {
      if (appState === 'roam') {
        lyu.setPosition(tx, tz + 2.2);
        hasMoveTarget = false;
      }
    },
  });

  // 地面点击处的柔和蜡笔圆环涟漪（无文字污染）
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

  // ==================== 核心游戏状态机 ====================
  // appState: 'cover' | 'checking' | 'tilting' | 'tutorial' | 'roam'
  let appState = 'cover';
  let stateTimer = 0;
  let tutorialShown = false;

  const moveTarget = new THREE.Vector3().copy(spawnPos);
  let hasMoveTarget = false;
  let pointerHeld = false;
  const pointerNDC = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const keys = new Set();

  const MAP_LIMIT_X = 22;
  const MAP_LIMIT_Z = 20;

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

  // 封面悬停与点击交互
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (appState === 'cover') {
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);
      const hit = raycaster.intersectObject(cover.hitMesh, false).length > 0;
      cover.setHover(hit);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'default';
      return;
    }

    if (appState === 'roam' && pitchScene.state !== 'shooting') {
      if (pointerHeld) {
        const pt = new THREE.Vector3();
        if (intersectGround(e.clientX, e.clientY, pt)) {
          moveTarget.set(
            THREE.MathUtils.clamp(pt.x, -MAP_LIMIT_X, MAP_LIMIT_X),
            0,
            THREE.MathUtils.clamp(pt.z, -MAP_LIMIT_Z, MAP_LIMIT_Z)
          );
          hasMoveTarget = true;
        }
      } else {
        // 悬停在可交互按钮/家具上时提示手型指针
        setPointerNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, camera);
        const interactives = [];
        if (pitchScene.state === 'dormant') interactives.push(pitchScene.portalHit);
        if (pitchScene.state === 'ready') interactives.push(pitchScene.shootHit);
        if (lockerScene.state === 'dormant') interactives.push(lockerScene.portalHit);
        if (lockerScene.state === 'ready') interactives.push(...lockerScene.clickables);
        const hit = interactives.length && raycaster.intersectObjects(interactives, false).length > 0;
        renderer.domElement.style.cursor = hit ? 'pointer' : 'default';
      }
    }
  });

  renderer.domElement.addEventListener('pointerdown', (e) => {
    initAudio();

    if (appState === 'cover') {
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);
      // 点击勾选框（或者点击熟睡吕孟洋插画区域）唤醒进入世界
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

    if (appState !== 'roam' || pitchScene.state === 'shooting') return;

    setPointerNDC(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNDC, camera);

    // 1. 若点击了足球射门图标（且球场已展开）
    if (pitchScene.state === 'ready' && raycaster.intersectObject(pitchScene.shootHit, false).length > 0) {
      hasMoveTarget = false;
      pointerHeld = false;
      pitchScene.triggerShoot(lyu);
      return;
    }

    // 2. 若点击了球场未触发箭头 ⇩：让吕孟洋跑向球场入口自动触发
    if (pitchScene.state === 'dormant' && raycaster.intersectObject(pitchScene.portalHit, false).length > 0) {
      const sp = pitchScene.standSpot;
      moveTarget.copy(sp);
      hasMoveTarget = true;
      spawnRipple(sp.x, sp.z);
      sfx.tick();
      return;
    }

    // 3. 若点击了更衣室未触发箭头 ⇩：让吕孟洋跑向更衣室入口自动触发
    if (lockerScene.state === 'dormant' && raycaster.intersectObject(lockerScene.portalHit, false).length > 0) {
      const sp = lockerScene.standSpot;
      moveTarget.copy(sp);
      hasMoveTarget = true;
      spawnRipple(sp.x, sp.z);
      sfx.tick();
      return;
    }

    // 4. 若更衣室已展开，检查是否点击了球衣柜门或落地灯彩蛋
    if (lockerScene.state === 'ready' && lockerScene.clickables.length) {
      const hits = raycaster.intersectObjects(lockerScene.clickables, false);
      if (hits.length > 0 && lockerScene.handleClick(hits[0].object)) {
        return;
      }
    }

    // 5. 常规地面点击 / 按住连续漫游
    pointerHeld = true;
    const pt = new THREE.Vector3();
    if (intersectGround(e.clientX, e.clientY, pt)) {
      moveTarget.set(
        THREE.MathUtils.clamp(pt.x, -MAP_LIMIT_X, MAP_LIMIT_X),
        0,
        THREE.MathUtils.clamp(pt.z, -MAP_LIMIT_Z, MAP_LIMIT_Z)
      );
      hasMoveTarget = true;
      spawnRipple(moveTarget.x, moveTarget.z);
      sfx.tick();
    }
  });

  window.addEventListener('pointerup', () => { pointerHeld = false; });
  window.addEventListener('pointercancel', () => { pointerHeld = false; });

  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (appState === 'tutorial' && (e.code === 'Space' || e.code === 'Enter')) closeTutorial();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    syncCameraProjection(appState === 'cover' || appState === 'checking' ? 'cover' : 'roam');
  });

  // ==================== 实机 QA 多状态自动校验钩子 (?qa=...) ====================
  const qaMode = new URLSearchParams(window.location.search).get('qa');
  let qaFreeze = false;
  if (qaMode) {
    cover.triggerAwaken();
    cover.setCheckProgress(1);
    world.setStandeesVisible(true);
    lyu.root.visible = true;
    lyu.visibleScale = 1;
    camRig.curPitch = camRig.goalPitch = 52;
    camRig.curYaw = camRig.goalYaw = -32;
    camRig.curZoom = camRig.goalZoom = 1.0;

    if (qaMode === 'tutorial') {
      appState = 'tutorial';
      tutorialShown = true;
      lyu.setPosition(spawnPos.x, spawnPos.z);
      lyu.faceTowards(-0.53, 0.85);
      lyu.playGesture('wave', 4.0);
      camRig.curTarget.set(-0.8, 0.35, 0.5);
      camRig.goalTarget.copy(camRig.curTarget);
      tutorialEl.classList.add('visible');
    } else if (qaMode === 'roam') {
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      // 模拟吕孟洋斜向漫游，清晰展示 360° 真 3D 斜侧面头身、耳朵、额头卷毛、立体长尾巴 + 一串左右交替渐隐猫爪印
      const trail = [[4.6, 0.1], [5.1, -0.25], [5.6, -0.6], [6.1, -0.95], [6.6, -1.3], [7.1, -1.65], [7.6, -2.0]];
      trail.forEach(([tx, tz], idx) => {
        lyu.setPosition(tx, tz);
        lyu.heading = Math.atan2(0.5, -0.35);
        world.distAcc = 0.38;
        world.stepFootprints(lyu.position, lyu.heading, 0.38);
        world.paws[(world.pawIdx - 1) % world.paws.length].age = (trail.length - 1 - idx) * 0.28;
      });
      lyu.setPosition(8.05, -2.32);
      lyu.heading = Math.atan2(0.5, -0.35); // 斜侧背向推进，清晰露出立体长尾巴与脚后一串猫爪印！
      lyu.targetHeading = lyu.heading;
      lyu.walkW = 1.0;
      lyu.walkPhase = 1.15;
      lyu.update(0.016, true, 1.0, THREE.MathUtils.degToRad(-32));
      world.update(0.016, lyu.position);
      camRig.curTarget.set(lyu.position.x - 0.3, 0.45, lyu.position.z + 0.2);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'portal') {
      appState = 'roam';
      tutorialShown = true;
      lyu.setPosition(9.1, -4.0);
      lyu.faceTowards(12.4 - 9.1, -6.8 - (-4.0));
      camRig.curTarget.set(11.0, 0.45, -5.6);
      camRig.goalTarget.copy(camRig.curTarget);
    } else if (qaMode === 'pitch') {
      appState = 'roam';
      tutorialShown = true;
      pitchScene.forceBuilt();
      const sp = pitchScene.standSpot;
      lyu.setPosition(sp.x, sp.z);
      lyu.faceTowards(12.4 - sp.x, -6.8 - sp.z);
      camRig.curPitch = camRig.goalPitch = 46;
      camRig.curYaw = camRig.goalYaw = -24;
      camRig.curZoom = camRig.goalZoom = 1.12;
      camRig.curTarget.copy(pitchScene.focusTarget);
      camRig.goalTarget.copy(pitchScene.focusTarget);
    } else if (qaMode === 'shoot') {
      appState = 'roam';
      tutorialShown = true;
      qaFreeze = true;
      pitchScene.forceBuilt();
      pitchScene.triggerShoot(lyu);
      // 精准定格在 t = 1.42s：场边 21° 低机位侧面追拍特写 + 足球撞入右上死角球网鼓包 + 76 片彩纸爆开 + 吕孟洋欢呼跃起！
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
      appState = 'roam';
      tutorialShown = true;
      lockerScene.forceBuilt();
      const sp = lockerScene.standSpot;
      lyu.setPosition(sp.x + 0.65, sp.z - 0.55);
      lyu.faceTowards(-0.53, 0.85);
      lyu.playGesture('wave', 3.0);
      camRig.curPitch = camRig.goalPitch = 44;
      camRig.curYaw = camRig.goalYaw = -38;
      camRig.curZoom = camRig.goalZoom = 1.14;
      camRig.curTarget.copy(lockerScene.focusTarget);
      camRig.goalTarget.copy(lockerScene.focusTarget);
    }
  }

  syncCameraProjection(appState === 'cover' ? 'cover' : 'roam');
  applyCameraTransform();

  // ==================== 主渲染循环 ====================
  let lastNow = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    if (qaFreeze) {
      world.setCamYaw(THREE.MathUtils.degToRad(camRig.curYaw));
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
        // 面向 2.5D 镜头方向挥手！
        lyu.heading = THREE.MathUtils.degToRad(-32);
        lyu.targetHeading = lyu.heading;
        lyu.playGesture('hello', 2.4);
        sfx.boing(1);
      }
    }

    // 2. 1.2s 正俯视 → 2.5D 斜视角（Pitch 52° / Yaw -32°）平滑切入 + 吕孟洋弹性跳出！
    if (appState === 'tilting') {
      stateTimer += dt;
      const u = Math.min(1, stateTimer / 1.2);
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

      camRig.curPitch = THREE.MathUtils.lerp(90, 52, ease);
      camRig.curYaw = THREE.MathUtils.lerp(0, -32, ease);
      camRig.curTarget.set(
        THREE.MathUtils.lerp(0, spawnPos.x * 0.55, ease),
        THREE.MathUtils.lerp(0, 0.40, ease),
        THREE.MathUtils.lerp(-0.35, spawnPos.z * 0.55, ease)
      );
      camRig.goalPitch = 52;
      camRig.goalYaw = -32;
      camRig.goalTarget.copy(camRig.curTarget);

      // 吕孟洋从纸面“啵”地高弹跳出落地
      const popU = THREE.MathUtils.clamp((stateTimer - 0.12) / 0.68, 0, 1);
      const elastic = popU <= 0 ? 0 : (popU >= 1 ? 1 : Math.pow(2, -8 * popU) * Math.sin((popU * 9 - 0.75) * 2.094) + 1);
      lyu.visibleScale = Math.max(0.001, elastic);
      lyu.body.position.y = Math.sin(popU * Math.PI) * 0.75;

      syncCameraProjection('roam');
      applyCameraTransform();

      if (u >= 1) {
        lyu.visibleScale = 1;
        if (!tutorialShown) {
          tutorialShown = true;
          appState = 'tutorial';
          tutorialEl.classList.add('visible');
          tutorialEl.setAttribute('aria-hidden', 'false');
        } else {
          appState = 'roam';
        }
      }
    }

    // 3. 漫游与移动控制
    let moving = false;
    let speedNorm = 0;

    if (appState === 'roam' && pitchScene.state !== 'shooting') {
      // WASD / 方向键操控（沿当前屏幕斜向坐标系自然移动！）
      let kx = 0, kz = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) kz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) kz += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) kx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) kx += 1;

      const maxSpd = 3.85;
      if (kx !== 0 || kz !== 0) {
        hasMoveTarget = false;
        const v = new THREE.Vector3(kx, 0, kz).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), camYawRad);
        const prevX = lyu.position.x, prevZ = lyu.position.z;
        lyu.position.x = THREE.MathUtils.clamp(prevX + v.x * maxSpd * dt, -MAP_LIMIT_X, MAP_LIMIT_X);
        lyu.position.z = THREE.MathUtils.clamp(prevZ + v.z * maxSpd * dt, -MAP_LIMIT_Z, MAP_LIMIT_Z);
        world.resolve(lyu.position, 0.32);
        const moved = Math.hypot(lyu.position.x - prevX, lyu.position.z - prevZ);
        if (moved > 0.001) {
          moving = true;
          speedNorm = moved / (maxSpd * dt);
          lyu.faceTowards(v.x, v.z);
          if (world.stepFootprints(lyu.position, lyu.heading, moved)) sfx.step();
        }
      } else if (hasMoveTarget) {
        const dx = moveTarget.x - lyu.position.x;
        const dz = moveTarget.z - lyu.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.08) {
          // 靠近目标点或地图软边界时柔和减速
          const slow = Math.min(1, dist / 0.65);
          const step = Math.min(dist, maxSpd * (0.4 + 0.6 * slow) * dt);
          const prevX = lyu.position.x, prevZ = lyu.position.z;
          lyu.position.x = THREE.MathUtils.clamp(prevX + (dx / dist) * step, -MAP_LIMIT_X, MAP_LIMIT_X);
          lyu.position.z = THREE.MathUtils.clamp(prevZ + (dz / dist) * step, -MAP_LIMIT_Z, MAP_LIMIT_Z);
          world.resolve(lyu.position, 0.32);
          const moved = Math.hypot(lyu.position.x - prevX, lyu.position.z - prevZ);
          moving = moved > 0.0008;
          speedNorm = slow;
          lyu.faceTowards(dx, dz);
          if (world.stepFootprints(lyu.position, lyu.heading, moved)) sfx.step();
        } else {
          hasMoveTarget = false;
        }
      }

      // 检测是否踩入【绿茵球场】或【球队更衣室】触发圈（半径读取自 manifest）
      const dPitch = Math.hypot(lyu.position.x - pitchScene.cx, lyu.position.z - pitchScene.cz);
      const dLocker = Math.hypot(lyu.position.x - lockerScene.cx, lyu.position.z - lockerScene.cz);

      if (dPitch < (pitchCfg.triggerRadius || 3.65) && pitchScene.state === 'dormant') {
        pitchScene.triggerBuild();
        playerStore.markStageVisited('pitch');
        const sp = pitchScene.standSpot;
        moveTarget.copy(sp);
        hasMoveTarget = true;
      }
      if (dLocker < (lockerCfg.triggerRadius || 3.65) && lockerScene.state === 'dormant') {
        lockerScene.triggerBuild();
        playerStore.markStageVisited('locker');
        const sp = lockerScene.standSpot;
        moveTarget.copy(sp);
        hasMoveTarget = true;
      }

      if (moving) {
        presenceService.recordLocalStep(dt, lyu.position.x, lyu.position.z, 'walk');
      }
    }

    // 4. 更新两大场景与吕孟洋动作
    const shotCam = pitchScene.update(dt, lyu);
    lockerScene.update(dt);

    if (pitchScene.state === 'shooting') {
      moving = pitchScene.shootTime < 0.62;
      speedNorm = moving ? 1.0 : 0;
    }

    if (lyu.root.visible) {
      lyu.update(dt, moving, speedNorm, THREE.MathUtils.degToRad(camRig.curYaw));
    }
    world.update(dt, lyu.root.visible ? lyu.position : null);

    // 涟漪更新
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

    // 5. 相机目标与专属场景视角微调（离开场景自动平滑恢复 52° / -32° 死锁主角中心！）
    if (appState === 'roam' || appState === 'tutorial') {
      let damp = 5.5;
      if (shotCam) {
        // 射门场边摄影机追拍模式
        camRig.goalPitch = shotCam.pitchDeg;
        camRig.goalYaw = shotCam.yawDeg;
        camRig.goalZoom = shotCam.zoom;
        camRig.goalTarget.copy(shotCam.target);
        damp = shotCam.damp || 6.0;
      } else if (appState === 'roam') {
        const dPitch = Math.hypot(lyu.position.x - pitchScene.cx, lyu.position.z - pitchScene.cz);
        const dLocker = Math.hypot(lyu.position.x - lockerScene.cx, lyu.position.z - lockerScene.cz);

        if (dPitch < (pitchCfg.focusRadius || 5.0) && pitchScene.state !== 'dormant') {
          // 绿茵球场微调视角（读取自 manifest，支持 F2 面板实时拖动预览！）
          camRig.goalPitch = pitchCfg.cam.pitchDeg;
          camRig.goalYaw = pitchCfg.cam.yawDeg;
          camRig.goalZoom = pitchCfg.cam.zoom;
          camRig.goalTarget.lerpVectors(
            new THREE.Vector3(lyu.position.x, 0.45, lyu.position.z),
            pitchScene.focusTarget,
            pitchCfg.cam.blend ?? 0.62
          );
          damp = 3.8;
        } else if (dLocker < (lockerCfg.focusRadius || 5.2) && lockerScene.state !== 'dormant') {
          // 球队更衣室微调视角（读取自 manifest，支持 F2 面板实时拖动预览！）
          camRig.goalPitch = lockerCfg.cam.pitchDeg;
          camRig.goalYaw = lockerCfg.cam.yawDeg;
          camRig.goalZoom = lockerCfg.cam.zoom;
          camRig.goalTarget.lerpVectors(
            new THREE.Vector3(lyu.position.x, 0.45, lyu.position.z),
            lockerScene.focusTarget,
            lockerCfg.cam.blend ?? 0.68
          );
          damp = 3.8;
        } else {
          // 标准漫游态：死锁默认 52° / -32° 与吕孟洋中心坐标！
          camRig.goalPitch = manifest.defaultCamera.pitchDeg;
          camRig.goalYaw = manifest.defaultCamera.yawDeg;
          camRig.goalZoom = manifest.defaultCamera.zoom;
          camRig.goalTarget.set(lyu.position.x, 0.45, lyu.position.z);
          damp = 8.5;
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
