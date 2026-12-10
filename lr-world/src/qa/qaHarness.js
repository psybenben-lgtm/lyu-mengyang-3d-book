// ============================================================================
// 实机 QA 多状态自动校验钩子（qa/qaHarness.js）
// 仅在 URL 含 ?qa= 时由 main.js 动态 import()，正常玩家零加载开销
// ============================================================================
import * as THREE from 'three';

function expandBoxWithGeo(targetBox, geo, matrix) {
  if (!geo) return;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const gb = geo.boundingBox;
  if (!gb || gb.isEmpty()) return;
  const xs = [gb.min.x, gb.max.x];
  const ys = [gb.min.y, gb.max.y];
  const zs = [gb.min.z, gb.max.z];
  const v = new THREE.Vector3();
  for (let ix = 0; ix < 2; ix++) {
    for (let iy = 0; iy < 2; iy++) {
      for (let iz = 0; iz < 2; iz++) {
        v.set(xs[ix], ys[iy], zs[iz]).applyMatrix4(matrix);
        targetBox.expandByPoint(v);
      }
    }
  }
}

function computeStageLocalSolidBox(rootObj) {
  const box = new THREE.Box3();
  if (!rootObj) return box;
  rootObj.updateWorldMatrix(true, true);
  const invRoot = rootObj.matrixWorld.clone().invert();
  const localMat = new THREE.Matrix4();
  const instMat = new THREE.Matrix4();

  rootObj.traverse((obj) => {
    if (!obj.visible) return;
    if (!obj.isMesh && !obj.isInstancedMesh) return;
    if (obj.userData?.isCrayonPad || obj.userData?.skipMeasure) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (mat && mat.visible === false) return;
    // 跳过任一父级隐藏的节点
    for (let p = obj.parent; p && p !== rootObj; p = p.parent) {
      if (!p.visible) return;
    }

    localMat.multiplyMatrices(invRoot, obj.matrixWorld);
    if (obj.isInstancedMesh) {
      const cnt = obj.count ?? 0;
      for (let i = 0; i < cnt; i++) {
        obj.getMatrixAt(i, instMat);
        instMat.premultiply(localMat);
        expandBoxWithGeo(box, obj.geometry, instMat);
      }
    } else {
      expandBoxWithGeo(box, obj.geometry, localMat);
    }
  });
  return box;
}

export async function runQAHarness(qaMode, ctx) {
  if (!qaMode || qaMode === 'cover') return { qaFreeze: false };

  const {
    scene, camera, cover, paper, setGroundTurfBlend, setHubWorldVisible,
    parkSceneryRoot, world, playableRoster, lyu, redPlayer,
    spawnPos, camRig, allStageEntries, anniversaryBackdrops,
    stages, cfgs, bagUI, miniMap, topTools, gachaUI,
    portalBootIntro, dribbleSystem, playerStore, tutorialEl,
    MAP_LIMIT_X, MAP_LIMIT_Z, walkRadius,
    seaBayScene, perspCam, handleEnterBoat, setBoatSailingNow, plazaPerimeterProps,
    homeIslandScene, enterHomeIsland, exitHomeIsland,
    enterGachaCloseup, fitItalyCamera, syncCameraProjection, applyCameraTransform,
    getState, setState, f3Debug, openStarterPicker,
  } = ctx;

  const {
    gacha: gachaScene,
    expedition: expeditionRailway,
    stadium_2034: stadium2034Scene,
    cup2034: cup2034Scene,
    pitch: pitchScene,
    locker: lockerScene,
    italy_flip: italyFlipScene,
  } = stages;
  const pitchCfg = cfgs.pitch;
  window.__QA_STAGES__ = stages;

  let qaFreeze = false;

  cover.triggerAwaken();
  cover.setCheckProgress(1);
  cover.setFade(0);
  setGroundTurfBlend(paper, 1);
  setHubWorldVisible(true);
  parkSceneryRoot.revealAllProps?.(true);
  plazaPerimeterProps?.update?.(1.6);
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
    setState({ appState: 'roam', tutorialShown: true });
    bagUI.setVisible(true);
    miniMap.setVisible(true);
    if (useRed) {
      setState({ activeChar: redPlayer, companionChar: lyu });
      playableRoster.forEach((ch) => ch.setMainProtagonist(ch === redPlayer));
      bagUI.setActiveCharacterIcon(redPlayer.id);
    }
    const activeChar = getState().activeChar;
    const entry = allStageEntries.find((x) => x.cfg.id === stageId);
    if (!entry) return;
    entry.inst.forceBuilt();
    entry.inst.update(0.25, activeChar);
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

  if (qaMode === 'measure') {
    setState({ appState: 'roam', tutorialShown: true, overviewMode: true, cameraMode: 'free_explore' });
    qaFreeze = true;
    bagUI.setVisible(false);
    miniMap.setVisible(false);
    topTools.setVisible(false);
    for (const { inst } of allStageEntries) {
      inst.forceBuilt?.();
      inst.update?.(0.15, lyu);
    }
    anniversaryBackdrops.forEach((b) => b.forceBuilt?.());
    cup2034Scene.forceBuilt?.();
    cup2034Scene.mountChapter?.(6);
    stadium2034Scene.forceBuilt?.(2026);
    scene.updateMatrixWorld(true);

    const report = [];
    for (const { cfg, inst } of allStageEntries) {
      if (cfg.id === 'expedition' || cfg.id === 'cup2034' || cfg.id === 'sea_bay') continue;
      const rootObj = inst.root || inst.group;
      let localW = 0; let localD = 0; let localH = 0; let minY = 0; let maxY = 0;
      if (rootObj) {
        const lb = computeStageLocalSolidBox(rootObj);
        const sz = new THREE.Vector3();
        lb.getSize(sz);
        localW = Number(sz.x.toFixed(2));
        localH = Number(sz.y.toFixed(2));
        localD = Number(sz.z.toFixed(2));
        minY = Number(lb.min.y.toFixed(3));
        maxY = Number(lb.max.y.toFixed(3));
      }
      const fpW = cfg.footprint?.w ?? null;
      const fpD = cfg.footprint?.d ?? null;
      const devW = fpW ? Number((((localW - fpW) / fpW) * 100).toFixed(1)) : null;
      const devD = fpD ? Number((((localD - fpD) / fpD) * 100).toFixed(1)) : null;
      report.push({
        id: cfg.id,
        tier: cfg.tier || 'M',
        declared: fpW && fpD ? { w: fpW, d: fpD } : null,
        measured: { w: localW, d: localD, h: localH, minY, maxY },
        deviationPct: { w: devW, d: devD },
        floating: minY > 0.1,
        sunken: minY < -0.05,
      });
    }
    window.__QA_MEASURE__ = report;
    console.log('[QA_MEASURE]', JSON.stringify(report));
    f3Debug?.setEnabled?.(true);
    camRig.curPitch = camRig.goalPitch = 68;
    camRig.curYaw = camRig.goalYaw = -32;
    camRig.curZoom = camRig.goalZoom = window.innerWidth < 680 ? 0.090 : 0.102;
    camRig.curTarget.set(6.5, 0.45, 4.5);
    camRig.goalTarget.copy(camRig.curTarget);
  } else if (qaMode === 'entrance_pick5') {
    setState({ appState: 'roam', tutorialShown: true });
    for (const { inst } of allStageEntries) {
      inst.forceBuilt?.();
      inst.update?.(0.15, lyu);
    }
    openStarterPicker?.({ immediate: true });
  } else if (qaMode === 'overview_f3') {
    setState({ appState: 'roam', tutorialShown: true, overviewMode: true, cameraMode: 'free_explore' });
    qaFreeze = true;
    bagUI.setVisible(false);
    miniMap.setVisible(false);
    topTools.setVisible(true);
    topTools.setOverviewActive(true);
    topTools.setCameraModeActive?.('free_explore');
    for (const { inst } of allStageEntries) {
      inst.forceBuilt?.();
      inst.update?.(0.15, lyu);
    }
    anniversaryBackdrops.forEach((b) => b.forceBuilt?.());
    cup2034Scene.forceBuilt?.();
    cup2034Scene.mountChapter?.(6);
    cup2034Scene.book?.show?.(6);
    stadium2034Scene.forceBuilt?.(2026);
    lyu.setPosition(spawnPos.x, spawnPos.z);
    lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
    f3Debug?.setEnabled?.(true);
    f3Debug?.update?.();
    camRig.curPitch = camRig.goalPitch = 68;
    camRig.curYaw = camRig.goalYaw = -32;
    camRig.curZoom = camRig.goalZoom = window.innerWidth < 680 ? 0.090 : 0.102;
    camRig.curTarget.set(6.5, 0.45, 4.5);
    camRig.goalTarget.copy(camRig.curTarget);
  } else if (qaMode === 'gacha_and_2034') {
    setState({ appState: 'roam', tutorialShown: true });
    qaFreeze = true;
    bagUI.setVisible(true);
    miniMap.setVisible(true);
    topTools.setVisible(true);
    for (const { inst } of allStageEntries) {
      inst.forceBuilt?.();
      inst.update?.(0.15, lyu);
    }
    cup2034Scene.forceBuilt?.();
    cup2034Scene.mountChapter?.(6);
    cup2034Scene.book?.show?.(6);
    stadium2034Scene.forceBuilt?.(2026);
    const gx = cfgs.gacha.x;
    const gz = cfgs.gacha.z;
    const sx = cfgs.stadium_2034.x;
    const sz = cfgs.stadium_2034.z;
    lyu.setPosition((gx + sx) * 0.42, (gz + sz) * 0.42 + 2.0);
    lyu.faceTowards(-0.4, 0.8);
    lyu.update(0.05, false, 0, THREE.MathUtils.degToRad(-32));
    camRig.curPitch = camRig.goalPitch = 48;
    camRig.curYaw = camRig.goalYaw = -28;
    camRig.curZoom = camRig.goalZoom = 0.42;
    camRig.curTarget.set((gx + sx) * 0.48, 0.55, (gz + sz) * 0.48);
    camRig.goalTarget.copy(camRig.curTarget);
  } else if (qaMode === 'brand_and_dream') {
    setState({ appState: 'roam', tutorialShown: true });
    qaFreeze = true;
    bagUI.setVisible(true);
    miniMap.setVisible(true);
    topTools.setVisible(true);
    for (const { inst } of allStageEntries) {
      inst.forceBuilt?.();
      inst.update?.(0.15, lyu);
    }
    const bx = cfgs.brand_reserved.x;
    const bz = cfgs.brand_reserved.z;
    const dx = cfgs.dream_space.x;
    const dz = cfgs.dream_space.z;
    lyu.setPosition((bx + dx) * 0.5, (bz + dz) * 0.5 + 0.8);
    lyu.faceTowards(0.2, 0.9);
    lyu.update(0.05, false, 0, THREE.MathUtils.degToRad(-32));
    camRig.curPitch = camRig.goalPitch = 48;
    camRig.curYaw = camRig.goalYaw = -32;
    camRig.curZoom = camRig.goalZoom = 0.44;
    camRig.curTarget.set((bx + dx) * 0.5, 0.5, (bz + dz) * 0.5);
    camRig.goalTarget.copy(camRig.curTarget);
  } else if (qaMode === 'tutorial') {
    setState({ appState: 'tutorial', tutorialShown: true });
    lyu.setPosition(spawnPos.x, spawnPos.z);
    lyu.faceTowards(-0.53, 0.85);
    lyu.playGesture('wave', 4.0);
    redPlayer.faceTowards(-0.53, 0.85);
    camRig.curTarget.set(-0.6, 0.35, 0.5);
    camRig.goalTarget.copy(camRig.curTarget);
    tutorialEl.classList.add('visible');
  } else if (qaMode === 'roam_legacy_footprint') {
    setState({ appState: 'roam', tutorialShown: true });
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
    setState({ appState: 'roam', tutorialShown: true, activeChar: redPlayer, companionChar: lyu });
    qaFreeze = true;
    bagUI.setVisible(true);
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
    setState({ appState: 'roam', tutorialShown: true, activeChar: redPlayer, companionChar: lyu });
    qaFreeze = true;
    bagUI.setVisible(true);
    redPlayer.setMainProtagonist(true);
    lyu.setMainProtagonist(false);
    bagUI.setActiveCharacterIcon('red_player');
    bagUI.setDribbleState(true);

    redPlayer.setPosition(5.8, 1.3);
    redPlayer.heading = Math.atan2(0.86, 0.50);
    redPlayer.targetHeading = redPlayer.heading;
    dribbleSystem.enable(redPlayer);
    const steer = new THREE.Vector3(0.88, 0, 0.47).normalize();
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
        mapRadius: walkRadius,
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
    setState({ appState: 'roam', tutorialShown: true });
    bagUI.setVisible(true);
    miniMap.setVisible(true);
    topTools.setVisible(true);
    expeditionRailway.forceBuilt();
    if (expeditionRailway.train) {
      expeditionRailway.train.u = expeditionRailway.angleToU(-112);
      expeditionRailway.train.dwellTimer = 1.6;
      expeditionRailway.train.dwellStationIdx = 2;
    }
    expeditionRailway.update(0.05, lyu);
    const tp = expeditionRailway.getTrainPose?.();
    lyu.setPosition((tp?.pos?.x || -8) * 0.78, (tp?.pos?.z || -26) * 0.78);
    lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
    camRig.curPitch = camRig.goalPitch = 46;
    camRig.curYaw = camRig.goalYaw = -28;
    camRig.curZoom = camRig.goalZoom = 0.52;
    camRig.curTarget.set(tp?.pos?.x || -8.0, 0.65, (tp?.pos?.z || -32.0) + 2.2);
    camRig.goalTarget.copy(camRig.curTarget);
  } else if (qaMode === 'stadium_2034') {
    cup2034Scene.forceBuilt();
    cup2034Scene.mountChapter?.(6);
    cup2034Scene.book?.show?.(6);
    cup2034Scene.update(0.15);
    stadium2034Scene.forceBuilt(2026);
    focusStageQA('stadium_2034', false);
    stadium2034Scene.forceBuilt(2026);
  } else if (qaMode === 'tsinghua') {
    focusStageQA('tsinghua', false);
  } else if (qaMode === 'brand_reserved') {
    focusStageQA('brand_reserved', true);
  } else if (qaMode === 'dream_space') {
    focusStageQA('dream_space', false);
  } else if (qaMode === 'collapsed') {
    setState({ appState: 'roam', tutorialShown: true });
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
    setState({ appState: 'roam', tutorialShown: true });
    lyu.setPosition(9.8, -4.2);
    lyu.faceTowards(pitchCfg.x - 9.8, pitchCfg.z - (-4.2));
    camRig.curTarget.set(11.6, 0.45, -5.6);
    camRig.goalTarget.copy(camRig.curTarget);
  } else if (qaMode === 'pitch') {
    focusStageQA('pitch', false);
  } else if (qaMode === 'shoot') {
    setState({ appState: 'roam', tutorialShown: true });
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
    setState({ appState: 'roam', tutorialShown: true });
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
    setState({ appState: 'roam', tutorialShown: true });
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
    setState({ appState: 'roam', tutorialShown: true });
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
    setState({ appState: 'roam', tutorialShown: true });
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
    setState({ appState: 'roam', tutorialShown: true });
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
    // 验收状态：十周年大事记星星徽章中央手绘闪光收入背包展示定格！
    setState({ appState: 'roam', tutorialShown: true });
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
    setState({ appState: 'roam', tutorialShown: true });
    qaFreeze = true;
    enterGachaCloseup();
    const ccam = gachaScene.getCloseupCamera();
    camRig.curPitch = camRig.goalPitch = ccam.pitchDeg;
    camRig.curYaw = camRig.goalYaw = ccam.yawDeg;
    camRig.curZoom = camRig.goalZoom = ccam.zoom;
    camRig.curTarget.copy(ccam.target);
    camRig.goalTarget.copy(ccam.target);
    gachaUI.playCollectForQA(qaMode === 'gacha_pedestal' ? 'donglu' : 'lyumengyang');
  } else if (qaMode === 'hub_plaza' || qaMode === 'hall_plaza') {
    setState({ appState: 'roam', tutorialShown: true });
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
    setState({ appState: 'roam', tutorialShown: true });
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
  } else if (qaMode === 'portal_intro') {
    setState({ appState: 'roam', tutorialShown: true, overviewMode: true });
    bagUI.setVisible(false);
    miniMap.setVisible(false);
    topTools.setVisible(false);
    for (const { inst } of allStageEntries) {
      inst.forceBuilt?.();
      inst.update?.(0.15, lyu);
    }
    anniversaryBackdrops.forEach((b) => b.forceBuilt());
    cup2034Scene.forceBuilt();
    cup2034Scene.mountChapter?.(6);
    cup2034Scene.book?.show?.(6);
    stadium2034Scene.forceBuilt(2026);
    camRig.curPitch = camRig.goalPitch = 68;
    camRig.curYaw = camRig.goalYaw = -32;
    camRig.curZoom = camRig.goalZoom = window.innerWidth < 680 ? 0.105 : 0.118;
    camRig.curTarget.set(0.0, 0.45, -2.5);
    camRig.goalTarget.copy(camRig.curTarget);
    portalBootIntro.pauseAtActForQA(4.25);
  } else if (qaMode === 'roam') {
    setState({ appState: 'roam', tutorialShown: true });
    bagUI.setVisible(true);
    miniMap.setVisible(true);
    topTools.setVisible(true);
    for (const { inst } of allStageEntries) inst.forceBuilt?.();
    lyu.setPosition(spawnPos.x, spawnPos.z);
    lyu.faceTowards(1, -1);
    lyu.update(0.05, false, 0, THREE.MathUtils.degToRad(-32));
    camRig.curPitch = camRig.goalPitch = 52;
    camRig.curYaw = camRig.goalYaw = -32;
    camRig.curZoom = camRig.goalZoom = 1.0;
    camRig.curTarget.set(spawnPos.x, 0.45, spawnPos.z);
    camRig.goalTarget.copy(camRig.curTarget);
  } else if (qaMode === 'world_overview') {
    setState({ appState: 'roam', tutorialShown: true, overviewMode: true, cameraMode: 'free_explore' });
    qaFreeze = true;
    bagUI.setVisible(false);
    miniMap.setVisible(false);
    topTools.setVisible(true);
    topTools.setOverviewActive(true);
    topTools.setCameraModeActive?.('free_explore');
    for (const { inst } of allStageEntries) {
      inst.forceBuilt?.();
      inst.update?.(0.15, lyu);
    }
    anniversaryBackdrops.forEach((b) => b.forceBuilt());
    cup2034Scene.forceBuilt();
    cup2034Scene.mountChapter?.(6);
    cup2034Scene.book?.show?.(6);
    stadium2034Scene.forceBuilt(2026);
    lyu.setPosition(spawnPos.x, spawnPos.z);
    lyu.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
    redPlayer.setPosition(spawnPos.x + 2.2, spawnPos.z + 0.8);
    redPlayer.update(0.016, false, 0, THREE.MathUtils.degToRad(-32));
    camRig.curPitch = camRig.goalPitch = 68;
    camRig.curYaw = camRig.goalYaw = -32;
    camRig.curZoom = camRig.goalZoom = window.innerWidth < 680 ? 0.115 : 0.130;
    camRig.curTarget.set(0.0, 0.45, -1.5);
    camRig.goalTarget.copy(camRig.curTarget);
  } else if (['italy_flip', 'italy_dialogue', 'italy_replay_dialogue', 'italy_backflip', 'italy_reward', 'italy_live', 'scarf_3d'].includes(qaMode)) {
    setState({ appState: 'roam', tutorialShown: true });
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
    setState({ appState: 'roam', tutorialShown: true });
    enterGachaCloseup();
    const ccam = gachaScene.getCloseupCamera();
    camRig.curPitch = camRig.goalPitch = ccam.pitchDeg;
    camRig.curYaw = camRig.goalYaw = ccam.yawDeg;
    camRig.curZoom = camRig.goalZoom = ccam.zoom;
    camRig.curTarget.copy(ccam.target);
    camRig.goalTarget.copy(ccam.target);
  } else if (qaMode === 'gacha_packs') {
    setState({ appState: 'roam', tutorialShown: true });
    enterGachaCloseup();
    gachaUI.openPackOverlay();
    const ccam = gachaScene.getCloseupCamera();
    camRig.curPitch = camRig.goalPitch = ccam.pitchDeg;
    camRig.curYaw = camRig.goalYaw = ccam.yawDeg;
    camRig.curZoom = camRig.goalZoom = ccam.zoom;
    camRig.curTarget.copy(ccam.target);
    camRig.goalTarget.copy(ccam.target);
  } else if (qaMode === 'gacha_reveal') {
    setState({ appState: 'roam', tutorialShown: true });
    enterGachaCloseup();
    gachaUI.openRevealForQA('lyumengyang');
    const ccam = gachaScene.getCloseupCamera();
    camRig.curPitch = camRig.goalPitch = ccam.pitchDeg;
    camRig.curYaw = camRig.goalYaw = ccam.yawDeg;
    camRig.curZoom = camRig.goalZoom = ccam.zoom;
    camRig.curTarget.copy(ccam.target);
    camRig.goalTarget.copy(ccam.target);
  } else if (qaMode === 'sea_bay_pier') {
    setState({ appState: 'roam', tutorialShown: true });
    qaFreeze = true;
    bagUI.setVisible(true);
    miniMap.setVisible(true);
    topTools.setVisible(true);
    for (const { inst } of allStageEntries) {
      inst.forceBuilt?.();
      inst.update?.(0.15, lyu);
    }
    if (seaBayScene) {
      for (let k = 0; k < 18; k++) seaBayScene.update(0.10);
      const sp = seaBayScene.dockPosW;
      lyu.setPosition(sp.x, sp.z);
      lyu.faceTowards(seaBayScene.cx - sp.x, seaBayScene.cz - sp.z);
      lyu.playGesture('wave', 2.0);
      lyu.update(0.05, false, 0, THREE.MathUtils.degToRad(-30));
    }
    camRig.curPitch = camRig.goalPitch = 42;
    camRig.curYaw = camRig.goalYaw = -30;
    camRig.curZoom = camRig.goalZoom = 0.36;
    camRig.curTarget.set(36.0, 0.45, 32.0);
    camRig.goalTarget.copy(camRig.curTarget);
  } else if (qaMode === 'boat_fp') {
    setState({ appState: 'roam', tutorialShown: true });
    qaFreeze = true;
    bagUI.setVisible(false);
    miniMap.setVisible(true);
    topTools.setVisible(true);
    for (const { inst } of allStageEntries) {
      inst.forceBuilt?.();
      inst.update?.(0.15, lyu);
    }
    if (seaBayScene && perspCam) {
      handleEnterBoat?.('fp');
      setBoatSailingNow?.(true);
      seaBayScene.setBoatInput({ throttle: 0.95, steer: 0.04 });
      for (let k = 0; k < 20; k++) seaBayScene.update(0.08);
      lyu.root.visible = false;
      const bp = seaBayScene.getFirstPersonPose();
      const cy = Math.cos(bp.pitch);
      const lx = Math.sin(bp.yaw) * cy;
      const ly = Math.sin(bp.pitch);
      const lz = Math.cos(bp.yaw) * cy;
      perspCam.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      perspCam.updateProjectionMatrix();
      perspCam.position.copy(bp.pos);
      perspCam.lookAt(bp.pos.x + lx * 16.0, bp.pos.y + ly * 16.0, bp.pos.z + lz * 16.0);
    }
  } else if (qaMode === 'origin_station') {
    setState({ appState: 'roam', tutorialShown: true });
    qaFreeze = true;
    bagUI.setVisible(true);
    miniMap.setVisible(true);
    topTools.setVisible(true);
    for (const { inst } of allStageEntries) {
      inst.forceBuilt?.();
      inst.update?.(0.15, lyu);
    }
    expeditionRailway.setTrainToAngle?.(133);
    expeditionRailway.update(0.25, lyu);
    const st0 = expeditionRailway.stations?.[0];
    const sx = st0?.areaX ?? -25.8;
    const sz = st0?.areaZ ?? 24.4;
    lyu.setPosition(sx + 4.4, sz - 4.0);
    lyu.faceTowards(-3.4, 3.2);
    lyu.playGesture('wave', 2.0);
    lyu.update(0.05, false, 0, THREE.MathUtils.degToRad(-32));
    camRig.curPitch = camRig.goalPitch = 42;
    camRig.curYaw = camRig.goalYaw = -32;
    camRig.curZoom = camRig.goalZoom = 0.62;
    camRig.curTarget.set(sx + 2.8, 0.85, sz - 2.4);
    camRig.goalTarget.copy(camRig.curTarget);
  } else if (qaMode === 'home_island') {
    setState({ appState: 'roam', tutorialShown: true });
    qaFreeze = true;
    enterHomeIsland?.({ buildMode: true, immediate: true });
    homeIslandScene?.update?.(1.2);
    lyu.update(0.05, false, 0, THREE.MathUtils.degToRad(-32));
    camRig.curPitch = camRig.goalPitch = 46;
    camRig.curYaw = camRig.goalYaw = -32;
    camRig.curZoom = camRig.goalZoom = 0.72;
    camRig.curTarget.set(0, 0.5, -0.4);
    camRig.goalTarget.copy(camRig.curTarget);
  }

  return { qaFreeze };
}
