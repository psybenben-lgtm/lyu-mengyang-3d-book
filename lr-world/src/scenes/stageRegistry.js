// ============================================================================
// 全园 3D 场景板块工厂注册表（stageRegistry.js）
// 参考 exhibitRegistry.js 风格，统一收拢所有 Scene Cartridge 的创建、初始化与注册
// ============================================================================
import * as THREE from 'three';
import { PitchScene } from '../pitchScene.js';
import { LockerScene } from '../lockerScene.js';
import { GachaScene } from '../gachaScene.js';
import { ItalyFlipScene } from './italyFlipScene.js';
import { ExpeditionRailway } from './expeditionRailway.js';
import { EntranceScene } from './entranceScene.js';
import { Stadium2034Scene } from './stadium2034Scene.js';
import { BrandPlazaScene } from './brandPlazaScene.js';
import { DreamSpaceScene } from './dreamSpaceScene.js';
import { TsinghuaScene } from './tsinghuaSignScene.js';
import { StarMovementScene } from './starMovementScene.js';
import { RecruitScene } from './recruitScene.js';
import { HangzhouTryout } from './hangzhouTryout.js';
import { PortaFestaScene } from './portaFestaScene.js';
import { Cup2034Scene } from './cup2034Scene.js';
import { ViennaCupScene } from './viennaCupScene.js';
import { KohlerCupScene } from './kohlerCupScene.js';
import { TaoduCupScene } from './taoduCupScene.js';
import { AnniversaryStage } from './anniversaryScenes.js';
import { OutfitShow } from './outfitShow.js';
import { SeaBayScene } from './seaBayScene.js';

// 各板块工厂定义（按依赖顺序声明，支持通过 ctx.created 访问前置依赖）
export const STAGE_FACTORIES = [
  {
    id: 'italy_flip',
    modular: false,
    create(cfg, ctx) {
      return new ItalyFlipScene(ctx.scene, ctx.world, cfg.x, cfg.z, {
        rotY: THREE.MathUtils.degToRad(-(cfg.rotDeg || 0)),
        scale: cfg.scale ?? 1.0,
        buildSpeed: cfg.buildSpeed ?? 1.0,
        onCollectReward: ({ action, worldPos, grantedTicket }) => {
          const { x, y } = ctx.projectWorldToScreen(worldPos);
          const origin = { startScreenX: x, startScreenY: y };
          const bagUI = ctx.getBagUI();
          bagUI.refreshBagIcon();
          return action === 'trophy'
            ? bagUI.playTrophyShowcase(origin)
            : bagUI.playScarfShowcase({ ...origin, grantedTicket });
        },
      });
    },
  },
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
      return inst;
    },
  },
  {
    id: 'pitch',
    modular: false,
    create(cfg, ctx) {
      const inst = new PitchScene(ctx.scene, ctx.world, cfg.x, cfg.z, ctx.manifest.groundArt);
      inst.rotY = THREE.MathUtils.degToRad(-(cfg.rotDeg || 0));
      inst.root.rotation.y = inst.rotY;
      inst.scale = cfg.scale ?? 0.96;
      inst.root.scale.setScalar(inst.scale);
      inst.buildSpeed = cfg.buildSpeed ?? 1.0;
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
    id: 'expedition',
    modular: false,
    create(cfg, ctx) {
      const inst = new ExpeditionRailway(ctx.scene, ctx.world, cfg.x, cfg.z, {
        playerStore: ctx.playerStore,
        italyFlipScene: ctx.created.italy_flip,
        pitchScene: ctx.created.pitch,
        railwayConfig: ctx.manifest.railway,
        manifestStages: ctx.manifest.stages,
        onCollectStarShowcase: ({ year, title, count, grantedTicket, worldPos, onComplete }) => {
          const { x, y } = ctx.projectWorldToScreen(worldPos);
          ctx.getBagUI().playStarShowcase({
            year, title, count, grantedTicket,
            startScreenX: x, startScreenY: y, onComplete,
          });
        },
      });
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
    id: 'recruit_origin',
    modular: true,
    create(cfg, ctx) {
      return new RecruitScene(ctx.scene, ctx.world, cfg.x, cfg.z, {
        rotDeg: cfg.rotDeg,
        scale: cfg.scale,
        buildSpeed: cfg.buildSpeed,
        onCollected: () => {
          ctx.getBagUI().refreshBagIcon();
          ctx.getActiveChar()?.playGesture?.('wave', 2.0);
        },
      });
    },
  },
  {
    id: 'tsinghua',
    modular: true,
    create(cfg, ctx) {
      return new TsinghuaScene(ctx.scene, ctx.world, cfg.x, cfg.z, {
        ...cfg,
        store: ctx.playerStore,
        onAward: ctx.awardFly,
      });
    },
  },
  {
    id: 'star_movement',
    modular: true,
    create(cfg, ctx) {
      return new StarMovementScene(ctx.scene, ctx.world, cfg.x, cfg.z, {
        ...cfg,
        store: ctx.playerStore,
        onAward: ctx.awardFly,
      });
    },
  },
  {
    id: 'vienna_cup',
    modular: true,
    create(cfg, ctx) {
      return new ViennaCupScene(ctx.scene, ctx.world, cfg.x, cfg.z, {
        ...cfg,
        playerStore: ctx.playerStore,
        onUnlock: () => ctx.getBagUI()?.refreshBagIcon?.(),
      });
    },
  },
  {
    id: 'kohler_cup',
    modular: true,
    create(cfg, ctx) {
      return new KohlerCupScene(ctx.scene, ctx.world, cfg.x, cfg.z, {
        ...cfg,
        playerStore: ctx.playerStore,
        onUnlock: () => ctx.getBagUI()?.refreshBagIcon?.(),
      });
    },
  },
  {
    id: 'taodu_cup',
    modular: true,
    create(cfg, ctx) {
      return new TaoduCupScene(ctx.scene, ctx.world, {
        ...cfg,
        kind: 'taodu_cup',
      });
    },
  },
  {
    id: 'hangzhou_tryout',
    modular: true,
    create(cfg, ctx) {
      return new HangzhouTryout(ctx.scene, ctx.world, cfg, ctx.playerStore, ctx.awardFly);
    },
  },
  {
    id: 'porta_festa',
    modular: true,
    create(cfg, ctx) {
      return new PortaFestaScene(ctx.scene, ctx.world, cfg, ctx.playerStore, ctx.awardFly);
    },
  },
  {
    id: 'brand_reserved',
    modular: true,
    create(cfg, ctx) {
      return new BrandPlazaScene(ctx.scene, ctx.world, cfg.x, cfg.z, cfg);
    },
  },
  {
    id: 'dream_space',
    modular: true,
    create(cfg, ctx) {
      return new DreamSpaceScene(ctx.scene, ctx.world, cfg.x, cfg.z, cfg);
    },
  },
];

export async function createStageSuite({
  scene,
  world,
  manifest,
  registry,
  playerStore,
  playableRoster,
  projectWorldToScreen,
  getBagUI,
  getGachaUI,
  getActiveChar,
  enterGachaCloseup,
  openStarterPicker,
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
    enterGachaCloseup,
    openStarterPicker,
    awardFly,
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

  // 2034 杯 7 届立体赛历与成长看台联动挂载（跟随看台坐标、朝向与缩圈缩放同步）
  const stadium2034Cfg = cfgs.stadium_2034;
  const cup2034Scene = new Cup2034Scene(scene, world, {
    id: 'cup2034',
    title: '2034杯立体赛历',
    x: stadium2034Cfg.x + 0.35,
    z: stadium2034Cfg.z,
    rotDeg: stadium2034Cfg.rotDeg ?? 0,
    scale: 0.78 * (stadium2034Cfg.scale ?? 1.0),
    buildSpeed: 1.0,
  });
  cup2034Scene.onChapterChange = (ch) => {
    const y = Math.min(2026, Math.max(2021, ch?.year || 2021));
    created.stadium_2034?.setYear?.(y, true);
  };
  created.cup2034 = cup2034Scene;
  modularInteractives.splice(modularInteractives.indexOf(created.stadium_2034) + 1, 0, cup2034Scene);

  // 东南军工探索外海与可登船码头（与 paper.js 海岸 SDF 严丝合缝耦合）
  const seaBayCfg = ctx.manifest.seaBay || {};
  const seaBayScene = new SeaBayScene(scene, world, seaBayCfg);
  created.sea_bay = seaBayScene;
  modularInteractives.push(seaBayScene);

  // 球衣变身打卡与微缩舞台背景（沿铁路方向顺时针旋转摆放）
  const outfitVirtualOwner = { state: 'ready', cx: 0, cz: 0, rotY: 0, scale: 1.0, root: scene };
  const outfitShow = new OutfitShow(
    scene,
    (manifest.outfitStations || []).map((cfg) => ({ cfg, owner: outfitVirtualOwner })),
    playableRoster
  );

  const anniversaryBackdrops = (manifest.outfitStations || [])
    .filter((cfg) => cfg.id === 'damm' || cfg.id === 'lamasia' || cfg.id === 'espanyol')
    .map((cfg) => {
      const ry = THREE.MathUtils.degToRad(-(cfg.rotDeg || 0));
      return new AnniversaryStage(scene, world, {
        id: `bg_${cfg.id}`,
        kind: cfg.id === 'lamasia' ? 'lamasia' : 'spain',
        x: cfg.x - Math.sin(ry) * 1.15,
        z: cfg.z - Math.cos(ry) * 1.15,
        rotDeg: cfg.rotDeg || 0,
        scale: 0.64,
      });
    });
  modularInteractives.push(...anniversaryBackdrops);

  await Promise.all([
    ...Object.values(created).map((inst) => inst.init?.()),
    ...anniversaryBackdrops.map((st) => st.init?.()),
  ]);

  // 注册进 studio registry（含换装站点映射，供 ?studio=1 实时拖拽同步）
  for (const [id, inst] of Object.entries(created)) {
    registry.stages.set(id, inst);
  }
  registry.outfitStations = new Map();
  for (const st of outfitShow.stations) {
    const bd = anniversaryBackdrops.find((b) => b.id === `bg_${st.id}`) || null;
    registry.outfitStations.set(st.id, { station: st, backdrop: bd });
  }
  if (created.expedition?.dioramaStages) {
    for (const [k, proxy] of created.expedition.dioramaStages.entries()) {
      registry.stages.set(k, proxy);
    }
  }

  // 构建标准顺序 allStageEntries（供主循环触发与 F2/F3/QA 检索）
  const orderedIds = [
    'gacha', 'expedition', 'recruit_origin', 'tsinghua', 'star_movement',
    'vienna_cup', 'kohler_cup', 'taodu_cup',
    'italy_flip', 'hangzhou_tryout', 'pitch', 'porta_festa', 'locker',
    'entrance', 'stadium_2034', 'cup2034', 'brand_reserved', 'dream_space', 'sea_bay',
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
            title: '军工外海码头',
            x: seaBayCfg.dockPos?.[0] ?? 33.5,
            z: seaBayCfg.dockPos?.[1] ?? 28.8,
            focusRadius: 7.5,
            cam: { pitchDeg: 40, yawDeg: -28, zoom: 0.96, blend: 0.45 },
          }
        : cfgs[id];
    allStageEntries.push({ cfg, inst });
  }

  return {
    stages: created,
    cfgs,
    allStageEntries,
    modularInteractives,
    anniversaryBackdrops,
    outfitShow,
  };
}
