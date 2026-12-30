// ============================================================================
// 全园 3D 场景板块工厂注册表（stageRegistry.js · V12.0 7大分区+6大远征事件版）
// ============================================================================
import * as THREE from 'three';
import { LockerScene } from '../lockerScene.js';
import { GachaScene } from '../gachaScene.js';
import { EntranceScene } from './entranceScene.js';
import { Stadium2034Scene } from './stadium2034Scene.js';
import { BrandPlazaScene } from './brandPlazaScene.js';
import { TrophyGalleryScene } from './trophyGalleryScene.js';
import { DreamSpaceScene } from './dreamSpaceScene.js';
import { Cup2034Scene } from './cup2034Scene.js';
import { SeaBayScene } from './seaBayScene.js';
import { RecruitScene } from './recruitScene.js';
import { recruitStory } from './recruitStory.js';
import { StarCupScene, STAR_CUP_ITEM } from './starCupScene.js';
import { ItalyFlipScene } from './italyFlipScene.js';
import { PitchScene } from '../pitchScene.js';
import { LamasiaOutfitScene } from './lamasiaOutfitScene.js';
import { EspanyolOutfitScene } from './espanyolOutfitScene.js';
import { PortaFestaScene } from './portaFestaScene.js';
import { SurfCupScene } from './surfCupScene.js';
import { SURF_MEDAL } from './surfCupStory.js';
import { createZone04ThumbProxy } from './zone04ThumbProxy.js';
import { ExhibitStory } from '../ui/exhibitStory.js';
import { makeHandDrawnStarCanvas } from '../ui/bagAndShowcase.js';

export { STAR_CUP_ITEM, SURF_MEDAL };

function createRecruitExhibit(cfg, ctx) {
  const baseScale = cfg.scale ?? 0.90;
  // 聚焦隔离态统一朝向正前镜头（yawDeg=0）；全景缩略代理仍保留 cfg.rotDeg 弧线朝向
  const inner = new RecruitScene(ctx.scene, ctx.world, cfg.x, cfg.z, {
    rotY: 0,
    scale: baseScale,
    buildSpeed: cfg.buildSpeed ?? 1.0,
    focusRadius: cfg.focusRadius ?? 4.6,
    playerStore: ctx.playerStore,
    stageId: 'recruit_origin',
    onCollected: (_, pos) => {
      ctx.onExploreReward?.('exp_recruit', pos || inner.focusTarget);
      if (adapter.story && !adapter.story.isOpen && !adapter.story.busy) {
        if (adapter.story.beginPerformance?.()) {
          adapter.story.completePerformance?.(1.4);
        }
      }
    },
  });

  let albumGroup = null;
  let album = null;
  const baseAlbumScale = 0.78;
  const albumOffset = new THREE.Vector3(-1.55, 0.02, 1.95);

  let curRotDeg = 0;
  const adapter = {
    cx: cfg.x,
    cz: cfg.z,
    rotDeg: curRotDeg,
    scale: baseScale,
    state: 'ready',
    visible: true,
    inner,
    story: null,
    albumGroup: null,
    album: null,
    get root() { return inner.root; },
    get standSpot() { return inner.standSpot; },
    get focusTarget() { return inner.focusTarget; },
    get clickables() {
      const list = [...(inner.clickables || [])];
      if (album?.hit) list.push(album.hit);
      return list;
    },
    async init() {
      await inner.init();
      const standArt = makeHandDrawnStarCanvas('2017', 256).toDataURL('image/png');
      const storyData = {
        ...recruitStory,
        pages: recruitStory.pages.map((page, idx) => (idx === 0 ? { ...page, standArt } : page)),
      };
      adapter.story = new ExhibitStory(storyData);
      adapter.story.dialog.classList.add('single-photo-book', 'recruit-book');
      adapter.story.onAction = (act) => {
        if (act === 'recruit') {
          inner.activatePaper?.();
          ctx.onExploreReward?.('exp_recruit', inner.focusTarget);
          return true;
        }
        return false;
      };
      albumGroup = new THREE.Group();
      albumGroup.name = 'recruit-album';
      const ratio = baseScale / 0.90;
      albumGroup.position.set(
        adapter.cx + albumOffset.x * ratio,
        albumOffset.y,
        adapter.cz + albumOffset.z * ratio,
      );
      albumGroup.scale.setScalar(baseAlbumScale * ratio);
      ctx.scene.add(albumGroup);
      album = adapter.story.mountAlbum(albumGroup);
      adapter.albumGroup = albumGroup;
      adapter.album = album;
      return adapter;
    },
    setScale(s) {
      const next = Math.max(0.2, Number(s) || baseScale);
      adapter.scale = next;
      const ratio = next / baseScale;
      inner.scale = next;
      inner.house.scale.setScalar(next);
      if (albumGroup) {
        const rad = THREE.MathUtils.degToRad(-(curRotDeg - (cfg.rotDeg ?? 0)));
        const cosR = Math.cos(rad);
        const sinR = Math.sin(rad);
        const ox = albumOffset.x * ratio;
        const oz = albumOffset.z * ratio;
        albumGroup.position.set(
          adapter.cx + ox * cosR + oz * sinR,
          albumOffset.y,
          adapter.cz - ox * sinR + oz * cosR,
        );
        albumGroup.scale.setScalar(baseAlbumScale * ratio);
      }
    },
    setSceneVisible(flag) {
      const v = !!flag;
      adapter.visible = v;
      if (inner.root) inner.root.visible = v;
      if (albumGroup) albumGroup.visible = v;
    },
    setPosition(nx, nz, nRotDeg) {
      const targetX = nx ?? adapter.cx;
      const targetZ = nz ?? adapter.cz;
      const oldCx = adapter.cx;
      const oldCz = adapter.cz;
      const dRotDeg = typeof nRotDeg === 'number' ? (nRotDeg - curRotDeg) : 0;
      adapter.cx = targetX;
      adapter.cz = targetZ;
      if (typeof nRotDeg === 'number') {
        curRotDeg = nRotDeg;
        adapter.rotDeg = nRotDeg;
      }
      inner.syncFromManifest?.({ x: adapter.cx, z: adapter.cz, rotDeg: nRotDeg, scale: adapter.scale });
      if (albumGroup) {
        const dRad = THREE.MathUtils.degToRad(-dRotDeg);
        const cosR = Math.cos(dRad);
        const sinR = Math.sin(dRad);
        const rx = albumGroup.position.x - oldCx;
        const rz = albumGroup.position.z - oldCz;
        albumGroup.position.x = targetX + rx * cosR + rz * sinR;
        albumGroup.position.z = targetZ - rx * sinR + rz * cosR;
        albumGroup.rotation.y += dRad;
      }
    },
    forceBuilt() {
      inner.forceBuilt?.();
      adapter.state = 'ready';
    },
    triggerBuild() { adapter.forceBuilt(); },
    triggerCollapse() {},
    setDetailLevel(factor = 1) {
      const show = adapter.visible && factor > 0.25;
      if (albumGroup) albumGroup.visible = show;
    },
    handleClick(hitObj) {
      if (!adapter.visible) return false;
      if (album?.hit && hitObj === album.hit) {
        adapter.story?.open?.();
        ctx.onExploreReward?.('exp_recruit', inner.focusTarget);
        return true;
      }
      const ok = inner.handleClick?.(hitObj) || false;
      if (ok && (inner.paperDone || inner.suitcaseDone)) {
        ctx.onExploreReward?.('exp_recruit', inner.focusTarget);
      }
      return ok;
    },
    update(dt, player) {
      const res = inner.update?.(dt, adapter.visible ? player : null);
      const near = player
        ? Math.hypot(player.position.x - adapter.cx, player.position.z - adapter.cz) < (cfg.focusRadius || 4.8)
        : false;
      adapter.story?.update?.(dt, adapter.visible && near);
      return res || null;
    },
    drawExhibit(camera, visible) {
      const show = visible && adapter.visible && !adapter.story?.busy && !inner.paperDone;
      adapter.story?.draw?.(camera, show, inner.focusTarget, 0.85, Boolean(inner.paperDone));
    },
  };
  return adapter;
}

function createOutfitExhibit(SceneClass, cfg, ctx, alignCamYawDeg = 0) {
  const inner = new SceneClass(ctx.scene, ctx.world, cfg.x, cfg.z, {
    staticCollider: true,
    albumCollider: true,
    stageColliders: true,
  });
  let startedRun = false;
  let lastTriggerState = null;
  let showTime = 0;
  const baseScale = cfg.scale ?? 0.68;
  const baseLionScale = inner.staticScale ?? 0.84;
  const baseAlbumScale = inner.albumScale ?? 0.8;

  let curRotDeg = 0;
  const adapter = {
    cx: cfg.x,
    cz: cfg.z,
    rotDeg: curRotDeg,
    scale: baseScale,
    state: 'ready',
    visible: true,
    inner,
    story: null,
    get root() { return inner.backdrop?.root || null; },
    get standSpot() { return inner.standSpot; },
    get focusTarget() { return inner.focusTarget; },
    get clickables() {
      const list = [];
      if (inner.backdrop?.clickables) list.push(...inner.backdrop.clickables);
      if (inner.album?.hit) list.push(inner.album.hit);
      if (inner.station?.plaqueHit) list.push(inner.station.plaqueHit);
      return list;
    },
    async init() {
      await inner.init();
      adapter.story = inner.story;
      if (inner.backdrop?.house) {
        inner.backdrop.house.scale.setScalar(baseScale);
      }
      // 把原本需要转镜头的场景整体转向正前镜头（yawDeg=0），书本展台也正对镜头
      if (Math.abs(alignCamYawDeg) > 1e-4) {
        adapter.setPosition(adapter.cx, adapter.cz, curRotDeg + alignCamYawDeg);
      }
      if (inner.albumGroup) {
        inner.albumGroup.rotation.y = 0;
      }
      inner.syncStageAnchor?.();
      if (inner.story) {
        inner.story.onAction = (act) => {
          if (act === 'outfit') {
            adapter.triggerOutfit?.();
            return true;
          }
          return false;
        };
      }
      return adapter;
    },
    syncColliders(enabled) {
      const ratio = adapter.scale / baseScale;
      const staticObj = inner.statueRoot || inner.lionRoot;
      if (inner.staticColRef && staticObj) {
        inner.staticColRef.x = staticObj.position.x;
        inner.staticColRef.z = staticObj.position.z;
        inner.staticColRef.r = (inner.staticColRef.baseR ?? inner.staticColRef.r) * ratio;
        if (typeof enabled === 'boolean') inner.staticColRef.enabled = enabled;
      }
      if (inner.albumColRef && inner.albumGroup) {
        inner.albumColRef.x = inner.albumGroup.position.x;
        inner.albumColRef.z = inner.albumGroup.position.z;
        inner.albumColRef.r = (inner.albumColRef.baseR ?? inner.albumColRef.r) * ratio;
        if (typeof enabled === 'boolean') inner.albumColRef.enabled = enabled;
      }
      inner.backdrop?.syncColliders?.(enabled);
    },
    setScale(s) {
      const next = Math.max(0.2, Number(s) || baseScale);
      adapter.scale = next;
      const ratio = next / baseScale;
      if (inner.backdrop?.house) {
        inner.backdrop.house.scale.setScalar(next);
      }
      if (inner.lionRoot) {
        inner.lionRoot.scale.setScalar(baseLionScale * ratio);
      }
      if (inner.statueRoot && inner.statueRoot !== inner.lionRoot) {
        inner.statueRoot.scale.setScalar(baseLionScale * ratio);
      }
      if (inner.albumGroup) {
        inner.albumGroup.scale.setScalar(baseAlbumScale * ratio);
      }
      if (inner.station?.root) {
        inner.station.root.scale.setScalar(ratio);
      }
      adapter.syncColliders();
      inner.syncStageAnchor?.();
    },
    bindActors(actors = []) {
      actors.forEach((a) => inner.bindActor?.(a));
    },
    setSceneVisible(flag) {
      const v = !!flag;
      const changed = adapter.visible !== v;
      adapter.visible = v;
      if (inner.backdrop?.root) inner.backdrop.root.visible = v;
      if (inner.station?.root) inner.station.root.visible = v;
      if (inner.lionRoot) inner.lionRoot.visible = v;
      if (inner.statueRoot && inner.statueRoot !== inner.lionRoot) inner.statueRoot.visible = v;
      if (inner.albumGroup) inner.albumGroup.visible = v;
      if (inner.station?.plaqueMesh) inner.station.plaqueMesh.visible = v;
      if (changed) adapter.setDetailLevel(v ? 1 : 0);
    },
    setPosition(nx, nz, nRotDeg) {
      const targetX = nx ?? adapter.cx;
      const targetZ = nz ?? adapter.cz;
      const dx = targetX - adapter.cx;
      const dz = targetZ - adapter.cz;
      const dRotDeg = typeof nRotDeg === 'number' ? (nRotDeg - curRotDeg) : 0;
      if (Math.abs(dx) < 1e-4 && Math.abs(dz) < 1e-4 && Math.abs(dRotDeg) < 1e-4) return;
      const oldCx = adapter.cx;
      const oldCz = adapter.cz;
      adapter.cx = targetX;
      adapter.cz = targetZ;
      inner.cx = targetX;
      inner.cz = targetZ;
      if (typeof nRotDeg === 'number') {
        curRotDeg = nRotDeg;
        adapter.rotDeg = nRotDeg;
      }
      const dRad = THREE.MathUtils.degToRad(-dRotDeg);
      const cosR = Math.cos(dRad);
      const sinR = Math.sin(dRad);
      const xformPos = (vec) => {
        if (!vec) return;
        const rx = vec.x - oldCx;
        const rz = vec.z - oldCz;
        vec.x = targetX + rx * cosR + rz * sinR;
        vec.z = targetZ - rx * sinR + rz * cosR;
      };
      const xformObj = (obj) => {
        if (!obj) return;
        const rx = obj.position.x - oldCx;
        const rz = obj.position.z - oldCz;
        obj.position.x = targetX + rx * cosR + rz * sinR;
        obj.position.z = targetZ - rx * sinR + rz * cosR;
        obj.rotation.y += dRad;
      };
      xformPos(inner.standSpot);
      xformPos(inner.focusTarget);
      if (inner.backdrop?.root) {
        xformObj(inner.backdrop.root);
        inner.backdrop.cx = inner.backdrop.root.position.x;
        inner.backdrop.cz = inner.backdrop.root.position.z;
        inner.backdrop.rotY = (inner.backdrop.rotY || 0) + dRad;
      }
      if (inner.station?.root) {
        xformObj(inner.station.root);
      }
      if (inner.lionRoot) {
        xformObj(inner.lionRoot);
        if (inner.lion) inner.lion.heading = (inner.lion.heading || 0) + dRad;
      }
      if (inner.statueRoot && inner.statueRoot !== inner.lionRoot) {
        xformObj(inner.statueRoot);
        if (inner.statue) inner.statue.heading = (inner.statue.heading || 0) + dRad;
      }
      if (inner.albumGroup) {
        xformObj(inner.albumGroup);
      }
      adapter.syncColliders();
      inner.syncStageAnchor?.();
    },
    triggerOutfit() {
      const st = inner.station;
      if (!st || !inner.actor) return false;
      return inner.outfitShow?.start?.(st, inner.actor, inner.actor?.heading ?? 0) || false;
    },
    forceBuilt() {
      inner.forceBuilt?.();
      adapter.state = 'ready';
    },
    triggerBuild() { adapter.forceBuilt(); },
    triggerCollapse() {},
    setDetailLevel(factor = 1) {
      const f = THREE.MathUtils.clamp(factor, 0, 1);
      const show = adapter.visible && f > 0.25;
      inner.backdrop?.setDetailLevel?.(adapter.visible ? f : 0);
      if (inner.albumGroup) inner.albumGroup.visible = show;
      if (inner.station?.plaqueMesh) inner.station.plaqueMesh.visible = show;
    },
    handleClick(hitObj) {
      if (!adapter.visible) return false;
      if (hitObj === inner.album?.hit) {
        inner.openStory?.();
        ctx.onExploreReward?.(`exp_${cfg.id}`, inner.focusTarget);
        return true;
      }
      if (hitObj === inner.station?.plaqueHit) {
        adapter.triggerOutfit();
        return true;
      }
      return inner.backdrop?.handleClick?.(hitObj) || false;
    },
    update(dt, player) {
      showTime += dt;
      inner.backdrop?.update?.(dt, player);
      if (player) inner.bindActor?.(player);
      const res = inner.outfitShow?.update?.(dt, showTime, adapter.visible, dt);
      if (player) inner.syncPlayerFloor?.(player, dt);
      const running = Boolean(inner.outfitShow?.active);
      if (running && !startedRun) {
        startedRun = true;
        inner.beginOutfitPerformance?.();
      } else if (!running && startedRun) {
        startedRun = false;
        inner.completeOutfitPerformance?.(0.75);
        ctx.onExploreReward?.(`exp_${cfg.id}`, inner.focusTarget);
      }
      const dist = player ? Math.hypot(player.position.x - adapter.cx, player.position.z - adapter.cz) : 99;
      inner.updateStory?.(dt, adapter.visible && dist < (cfg.focusRadius || 5.2));
      if (lastTriggerState !== running) lastTriggerState = running;
      return res || null;
    },
    drawExhibit(camera, visible) {
      const show = visible && adapter.visible && !inner.outfitShow?.active && !inner.story?.busy;
      inner.story?.draw?.(camera, show, inner.focusTarget?.clone?.() || inner.focusTarget, 0.9);
    },
  };
  return adapter;
}

function attachGenericDetailLOD(inst, maxExtent = 1.35) {
  if (!inst || typeof inst.setDetailLevel === 'function') return;
  let detailItems = null;
  inst.setDetailLevel = (factor = 1) => {
    const show = factor > 0.35;
    if (inst.portalArrow) inst.portalArrow.visible = false;
    if (inst.shootSprite) inst.shootSprite.visible = show && inst.state === 'ready';
    if (inst.guide) inst.guide.visible = show;
    const container = inst.house || inst.root;
    if (!container) return;
    if (!detailItems) {
      detailItems = [];
      const box = new THREE.Box3();
      const size = new THREE.Vector3();
      container.updateMatrixWorld(true);
      for (const ch of container.children) {
        if (!ch || ch === inst.portalArrow || ch === inst.shootSprite || ch === inst.guide) continue;
        if (ch.isLight) continue;
        box.setFromObject(ch);
        if (box.isEmpty()) continue;
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z);
        if (maxDim > 0.05 && maxDim <= maxExtent) {
          detailItems.push({ obj: ch, baseScale: ch.scale.clone() });
        }
      }
    }
    for (const it of detailItems) {
      it.obj.visible = show;
      if (show) it.obj.scale.copy(it.baseScale);
    }
  };
}

export const STAGE_FACTORIES = [
  {
    id: 'gacha',
    modular: false,
    create(cfg, ctx) {
      const inst = new GachaScene(ctx.scene, ctx.world, cfg.x, cfg.z, {
        onInspectMachine: () => ctx.enterGachaCloseup(),
        onShootDraw: () => {
          const gachaUI = ctx.getGachaUI();
          if (!gachaUI.isOverlayOpen()) gachaUI.openPackOverlay();
        },
      });
      inst.rotY = THREE.MathUtils.degToRad(-(cfg.rotDeg || 0));
      inst.scale = cfg.scale ?? 1.0;
      inst.house.scale.setScalar(inst.scale);
      inst.buildSpeed = cfg.buildSpeed ?? 1.0;
      inst.onExploreReward = (taskId, pos) => ctx.onExploreReward?.(taskId, pos);
      return inst;
    },
  },
  {
    id: 'locker',
    modular: false,
    create(cfg, ctx) {
      const inst = new LockerScene(ctx.scene, ctx.world, cfg.x, cfg.z);
      inst.rotY = THREE.MathUtils.degToRad(-(cfg.rotDeg || 0));
      inst.root.rotation.y = inst.rotY;
      inst.scale = cfg.scale ?? 0.85;
      inst.house.scale.setScalar(inst.scale);
      inst.buildSpeed = cfg.buildSpeed ?? 1.0;
      return inst;
    },
  },
  {
    id: 'entrance',
    modular: true,
    create(cfg, ctx) {
      return new EntranceScene(ctx.scene, ctx.world, cfg.x, cfg.z, {
        ...cfg,
        onOpenStarterPicker: () => ctx.openStarterPicker?.(),
      });
    },
  },
  {
    id: 'stadium_2034',
    modular: true,
    create(cfg, ctx) {
      return new Stadium2034Scene(ctx.scene, ctx.world, cfg.x, cfg.z, cfg);
    },
  },
  {
    id: 'trophy_gallery',
    modular: true,
    create(cfg, ctx) {
      return new TrophyGalleryScene(ctx.scene, ctx.world, cfg.x, cfg.z, cfg);
    },
  },
  {
    id: 'brand_reserved',
    modular: true,
    create(cfg, ctx) {
      return new BrandPlazaScene(ctx.scene, ctx.world, cfg.x, cfg.z, cfg, ctx.playerStore);
    },
  },
  {
    id: 'dream_space',
    modular: true,
    create(cfg, ctx) {
      return new DreamSpaceScene(ctx.scene, ctx.world, cfg.x, cfg.z, cfg);
    },
  },
  // 04 远征列车北弧 · 2017 一纸招募 + 2018 星空杯 + 2026 年 6 大实机事件站台（自西向东按时间排列）
  {
    id: 'recruit',
    modular: true,
    create(cfg, ctx) {
      return createRecruitExhibit(cfg, ctx);
    },
  },
  {
    id: 'star_cup',
    modular: true,
    create(cfg, ctx) {
      return new StarCupScene(
        ctx.scene,
        ctx.world,
        {
          id: cfg.id,
          cx: cfg.x,
          cz: cfg.z,
          rotDeg: 0,
          scale: cfg.scale ?? 0.48,
          buildSpeed: cfg.buildSpeed ?? 1.0,
          interactionRadius: cfg.focusRadius ?? 5.5,
        },
        ctx.playerStore,
        ctx.showcaseAt?.('playStarCupShowcase', 'exp_star_cup')
      );
    },
  },
  {
    id: 'italy_flip',
    modular: true,
    create(cfg, ctx) {
      return new ItalyFlipScene(ctx.scene, ctx.world, cfg.x, cfg.z, {
        rotY: 0,
        scale: cfg.scale ?? 0.62,
        buildSpeed: cfg.buildSpeed ?? 1.0,
        focusRadius: cfg.focusRadius ?? 5.5,
        onCollectReward: ctx.onItalyCollectReward,
      });
    },
  },
  {
    id: 'lamasia_2026',
    modular: true,
    create(cfg, ctx) {
      return createOutfitExhibit(LamasiaOutfitScene, cfg, ctx, -58);
    },
  },
  {
    id: 'pitch',
    modular: true,
    create(cfg, ctx) {
      const inst = new PitchScene(ctx.scene, ctx.world, cfg.x, cfg.z, ctx.manifest?.groundArt);
      inst.rotY = 0;
      inst.root.rotation.y = 0;
      inst.scale = cfg.scale ?? 0.64;
      inst.root.scale.setScalar(inst.scale);
      inst.onComplete = (pos) => ctx.onExploreReward?.('exp_pitch', pos);
      inst.handleClick = (hitObj) => {
        if (hitObj === inst.show?.strikerHit) return inst.interact('george');
        if (hitObj === inst.reader?.hit) {
          const ok = inst.interact('mail');
          if (ok) ctx.onExploreReward?.('exp_pitch', inst.focusTarget);
          return ok;
        }
        if (hitObj === inst.show?.albumHit) return inst.interact('camera');
        return false;
      };
      return inst;
    },
  },
  {
    id: 'espanyol_2026',
    modular: true,
    create(cfg, ctx) {
      return createOutfitExhibit(EspanyolOutfitScene, cfg, ctx, -131);
    },
  },
  {
    id: 'porta_festa',
    modular: true,
    create(cfg, ctx) {
      return new PortaFestaScene(
        ctx.scene,
        ctx.world,
        {
          id: cfg.id,
          cx: cfg.x,
          cz: cfg.z,
          rotDeg: 0,
          scale: cfg.scale ?? 0.80,
          buildSpeed: cfg.buildSpeed ?? 1.0,
          focusRadius: cfg.focusRadius ?? 4.8,
        },
        ctx.playerStore,
        ctx.showcaseAt?.('playScarfShowcase', 'exp_porta_festa'),
      );
    },
  },
  {
    id: 'surf_cup',
    modular: true,
    create(cfg, ctx) {
      return new SurfCupScene(
        ctx.scene,
        ctx.world,
        {
          id: cfg.id,
          cx: cfg.x,
          cz: cfg.z,
          rotDeg: 0,
          scale: cfg.scale ?? 0.48,
          buildSpeed: cfg.buildSpeed ?? 1.0,
          interactionRadius: cfg.focusRadius ?? 5.5,
        },
        ctx.playerStore,
        ctx.showcaseAt?.('playSurfShowcase', 'exp_surf_cup')
      );
    },
  },
];

export async function createStageSuite({
  scene,
  world,
  manifest,
  registry,
  playerStore,
  projectWorldToScreen,
  getBagUI,
  getGachaUI,
  getActiveChar,
  getPlayableRoster,
  enterGachaCloseup,
  openStarterPicker,
  onExploreReward,
}) {
  const stageCfg = (id) => manifest.stages.find((s) => s.id === id);
  const cfgs = {};
  for (const s of manifest.stages) cfgs[s.id] = s;

  const awardFly = (worldPos) => {
    const bagUI = getBagUI();
    bagUI.refreshBagIcon();
    const { x, y } = projectWorldToScreen(worldPos);
    bagUI.playTrophyShowcase?.({ startScreenX: x, startScreenY: y });
  };

  const showcaseAt = (method, rewardTaskId = null) => (pos) => {
    const bagUI = getBagUI();
    bagUI?.refreshBagIcon?.();
    const { x, y } = projectWorldToScreen(pos);
    bagUI?.[method]?.({ startScreenX: x, startScreenY: y });
    if (rewardTaskId) onExploreReward?.(rewardTaskId, pos);
  };

  const onItalyCollectReward = async ({ action, worldPos }) => {
    const bagUI = getBagUI();
    bagUI?.refreshBagIcon?.();
    const { x, y } = projectWorldToScreen(worldPos);
    const grantedTicket = Boolean(await onExploreReward?.('exp_italy_flip', worldPos));
    if (action === 'trophy') {
      bagUI?.playTrophyShowcase?.({ startScreenX: x, startScreenY: y });
    } else {
      await bagUI?.playScarfShowcase?.({ startScreenX: x, startScreenY: y, grantedTicket });
    }
  };

  const created = {};
  const ctx = {
    scene,
    world,
    manifest,
    playerStore,
    projectWorldToScreen,
    getBagUI,
    getGachaUI,
    getActiveChar,
    getPlayableRoster,
    enterGachaCloseup,
    openStarterPicker,
    onExploreReward,
    awardFly,
    showcaseAt,
    onItalyCollectReward,
    created,
  };

  const modularInteractives = [];
  for (const def of STAGE_FACTORIES) {
    const cfg = stageCfg(def.id);
    if (!cfg) continue;
    const inst = def.create(cfg, ctx);
    created[def.id] = inst;
    if (def.modular) modularInteractives.push(inst);
  }

  // 2034 杯 6 届立体赛历与成长看台联动挂载（中/近景替换壳体展示新版 04_2034杯_六届赛历）
  const stadium2034Cfg = cfgs.stadium_2034;
  if (stadium2034Cfg) {
    const cup2034Scene = new Cup2034Scene(scene, world, {
      id: 'cup2034',
      title: '苏州 · 2034杯赛历',
      x: stadium2034Cfg.x + 0.1,
      z: stadium2034Cfg.z + 0.1,
      rotDeg: 6,
      scale: 0.88,
      buildSpeed: 1.0,
    });
    cup2034Scene.onChapterChange = (ch) => {
      const y = Math.min(2026, Math.max(2021, ch?.year || 2021));
      created.stadium_2034?.setYear?.(y, true);
    };
    cup2034Scene.setOnYearComplete?.((year, pos) => {
      if (year) ctx.onExploreReward?.(`cup2034_${year}`, pos, `2034杯 · ${year}`);
    });
    created.cup2034 = cup2034Scene;
    modularInteractives.splice(modularInteractives.indexOf(created.stadium_2034) + 1, 0, cup2034Scene);
  }

  // 东侧出海码头与远征海湾
  const seaBayCfg = ctx.manifest.seaBay || {};
  const seaBayScene = new SeaBayScene(scene, world, seaBayCfg);
  created.sea_bay = seaBayScene;
  modularInteractives.push(seaBayScene);

  await Promise.all(Object.values(created).map((inst) => inst.init?.()));

  // 初始化即让 2034 看台处于 2026 满场观众状态、6 大远征站台与 2034 赛历立即处于就绪态
  created.stadium_2034?.forceBuilt?.(2026);
  created.cup2034?.forceBuilt?.();
  if (created.cup2034?.root) created.cup2034.root.visible = false;
  if (created.star_cup?.story) {
    created.star_cup.story.onAction = (act) => {
      const ok = created.star_cup.start(act);
      if (act === 'mail') ctx.onExploreReward?.('exp_star_cup', created.star_cup.focusTarget);
      return ok;
    };
  }
  if (created.surf_cup?.story) {
    created.surf_cup.story.onAction = (act) => {
      const ok = created.surf_cup.start(act);
      if (act === 'mail') ctx.onExploreReward?.('exp_surf_cup', created.surf_cup.focusTarget);
      return ok;
    };
  }
  if (created.pitch?.story) {
    created.pitch.story.onAction = (act) => {
      const ok = created.pitch.interact(act);
      if (act === 'mail') ctx.onExploreReward?.('exp_pitch', created.pitch.focusTarget);
      return ok;
    };
  }
  if (created.italy_flip) {
    created.italy_flip.onComplete = (pos) => ctx.onExploreReward?.('exp_italy_flip', pos);
  }
  if (created.italy_flip?.story) {
    created.italy_flip.story.onAction = () => created.italy_flip.interactWithMeng(ctx.getActiveChar?.());
  }
  if (created.porta_festa?.story) {
    created.porta_festa.story.onAction = (act) => {
      const ok = created.porta_festa.start(act);
      if (act === 'shot' || act === 'mail') {
        ctx.onExploreReward?.('exp_porta_festa', created.porta_festa.focusTarget);
      }
      return ok;
    };
  }
  if (created.cup2034?.story) {
    created.cup2034.story.onAction = (act) => (
      act === 'read' ? created.cup2034.openStory() : created.cup2034.start(created.cup2034.primarySlot)
    );
  }
  for (const sid of ['recruit', 'star_cup', 'italy_flip', 'lamasia_2026', 'pitch', 'espanyol_2026', 'porta_festa', 'surf_cup']) {
    const inst = created[sid];
    const cfg = cfgs[sid];
    if (!inst) continue;
    inst.forceBuilt?.();
    attachGenericDetailLOD(inst, 1.32);
    inst.thumbProxy = await createZone04ThumbProxy(scene, {
      id: sid,
      x: cfg?.x ?? inst.cx,
      z: cfg?.z ?? inst.cz,
      rotDeg: cfg?.rotDeg ?? 0,
      thumbScale: cfg?.thumbScale ?? 1.48,
    });
    if (typeof inst.setSceneVisible === 'function') {
      inst.setSceneVisible(false);
    } else if (inst.root) {
      inst.root.visible = false;
    }
  }

  for (const [id, inst] of Object.entries(created)) {
    registry.stages.set(id, inst);
  }
  registry.outfitStations = new Map();

  const orderedIds = [
    'gacha', 'entrance', 'stadium_2034', 'cup2034', 'locker', 'trophy_gallery', 'brand_reserved', 'dream_space',
    'recruit', 'star_cup', 'italy_flip', 'lamasia_2026', 'pitch', 'espanyol_2026', 'porta_festa', 'surf_cup',
    'sea_bay',
  ];
  const allStageEntries = [];
  for (const id of orderedIds) {
    const inst = created[id];
    if (!inst) continue;
    const cfg = id === 'cup2034'
      ? { ...stadium2034Cfg, id: 'cup2034', focusRadius: 10.5 }
      : id === 'sea_bay'
        ? {
            id: 'sea_bay',
            title: '出海码头 · 远征海湾',
            x: seaBayCfg.dockPos?.[0] ?? 19.8,
            z: seaBayCfg.dockPos?.[1] ?? -0.2,
            focusRadius: 7.5,
            cam: { pitchDeg: 32, yawDeg: -14, zoom: 0.96, blend: 0.45 },
          }
        : cfgs[id];
    allStageEntries.push({ cfg, inst });
  }

  return {
    stages: created,
    cfgs,
    allStageEntries,
    modularInteractives,
    anniversaryBackdrops: [],
    outfitShow: null,
  };
}
