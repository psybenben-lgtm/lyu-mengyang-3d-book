// ============================================================================
// 11 · 2026·05 李昊炎签约拉玛西亚 — 场景提取封装
//
// 从主工程原有「outfitStation(lamasia) + bg_lamasia + OutfitShow」组合中
// 抽出的可复用装配层。目的：让独立预览和后续接入共用同一套场景组成。
//
// 本轮状态：**未注册进 SceneRegistry，也未替换主工程现有的 lamasia 换装站**。
// 它保留：
//   · 原 AnniversaryStage(kind:'lamasia')：拉玛西亚红蓝拱门、魔法礼帽、黄色潜水艇、红蓝小熊；
//   · 原 OutfitShow：球衣牌气泡、站立触发圈、换装演出与专属镜头；
//   · 原 outfits.js 着色器；
//   · 新增：一个已换好拉玛西亚青训球衣的李昊炎（狮子）静态展示模型。
//
// 注：作为“提取层”使用，而不是替换主工程的换装演出；后续若接入主工程，
// 需要由主工程的场景/换装流程决定如何注册以及如何接管原有的 outfitStation。
// ============================================================================
import * as THREE from 'three';
import { AnniversaryStage } from './anniversaryScenes.js';
import { OutfitShow } from './outfitShow.js';
import { SkinnedMascotCharacter } from '../character.js';
import { attachOutfits, OUTFITS } from '../outfits.js';
import { ExhibitStory } from '../ui/exhibitStory.js';
import { makeHandDrawnStarCanvas } from '../ui/bagAndShowcase.js';
import { lamasiaStory } from './lamasiaStory.js';

export const LAMASIA_OUTFIT = Object.freeze({
  stationId: 'lamasia',
  stationRotDeg: 67,
  stageScale: 0.64,
  stageOffset: 1.15,
  stageRotDeg: 67,
  lionLocalX: 1.75,
  lionLocalZ: 1.75,
  lionBaseY: 0.03,
  lionScale: 0.84,
  lionHeight: 1.22,
  lionFacingDeg: -32,
  lionColliderRadius: 0.28,
  albumLocalX: -2.65,
  albumLocalZ: -0.65,
  albumBaseY: 0.02,
  albumScale: 0.76,
  albumRotDeg: -26,
  albumColliderRadius: 0.65,
  albumYear: '2026',
});

function degToRad(deg) {
  return THREE.MathUtils.degToRad(deg);
}

export class LamasiaOutfitScene {
  /**
   * @param {THREE.Scene} scene
   * @param {World} world
   * @param {number} cx 换装站圆环中心的世界 x
   * @param {number} cz 换装站圆环中心的世界 z
   * @param {object} [options]
   * @param {object} [options.actor] 已经加载好的可操作角色（Lyu 猫）；可省略，后 bindActor
   * @param {string} [options.lionModelUrl] 李昊炎狮子静态模型 URL；主工程默认 ./models/brava-lion.glb
   * @param {boolean} [options.staticModel=true] 是否新增已换装静态模型
   * @param {number} [options.staticScale] 覆盖静态模型缩放
   * @param {number} [options.staticLocalX]
   * @param {number} [options.staticLocalZ]
   * @param {number} [options.staticBaseY]
   * @param {number} [options.facingYawDeg] 静态模型朝向（让正面朝默认镜头）
   * @param {boolean} [options.stageColliders=true] 是否为玩家启用原舞台的隐形碰撞圈
   * @param {boolean} [options.staticCollider=true] 静态模型是否参与碰撞
   * @param {boolean} [options.withStory=true] 是否挂载展台与手帐图文
   * @param {number} [options.albumScale] 图文展台缩放
   * @param {number} [options.albumLocalX]
   * @param {number} [options.albumLocalZ]
   */
  constructor(scene, world, cx = 0, cz = 0, options = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = 0;
    this.scale = 1;
    this.buildSpeed = options.buildSpeed ?? 1.0;

    this.actor = options.actor || null;
    this.lionModelUrl = options.lionModelUrl || './models/brava-lion.glb';
    this.staticModel = options.staticModel !== false;
    this.staticScale = options.staticScale ?? LAMASIA_OUTFIT.lionScale;
    this.staticLocalX = options.staticLocalX ?? LAMASIA_OUTFIT.lionLocalX;
    this.staticLocalZ = options.staticLocalZ ?? LAMASIA_OUTFIT.lionLocalZ;
    this.staticBaseY = options.staticBaseY ?? LAMASIA_OUTFIT.lionBaseY;
    this.facingYawDeg = options.facingYawDeg ?? LAMASIA_OUTFIT.lionFacingDeg;
    this.stageColliders = options.stageColliders !== false;
    this.staticCollider = options.staticCollider !== false;
    this.lionHeight = options.lionHeight ?? LAMASIA_OUTFIT.lionHeight;
    this.withStory = options.withStory !== false;
    this.albumScale = options.albumScale ?? LAMASIA_OUTFIT.albumScale;
    this.albumLocalX = options.albumLocalX ?? LAMASIA_OUTFIT.albumLocalX;
    this.albumLocalZ = options.albumLocalZ ?? LAMASIA_OUTFIT.albumLocalZ;
    this.albumBaseY = options.albumBaseY ?? LAMASIA_OUTFIT.albumBaseY;
    this.albumCollider = options.albumCollider !== false;

    // 与主工程一致的虚拟背景 owner；换装站会挂到 scene 上。
    this.owner = {
      state: 'ready',
      cx,
      cz,
      rotY: 0,
      scale: 1.0,
      root: scene,
    };

    // 以下属性在 init() 后可用。
    this.backdrop = null;
    this.outfitShow = null;
    this.station = null;
    this.lion = null;
    this.lionRoot = null;
    this.lionWearer = null;
    // 与事件 2 预览保持同名别名，方便统一调试；此事件里它指狮子，不是猫。
    this.statue = null;
    this.statueRoot = null;
    this.statueWearer = null;
    this.story = null;
    this.albumGroup = null;
    this.album = null;

    // 与主工程 Scene Cartridge 相同的几个常用观察点，便于后续接入；本轮暂未注册。
    this.standSpot = new THREE.Vector3(cx + 0.45, 0, cz + 2.05);
    this.focusTarget = new THREE.Vector3(cx + 0.35, 0.62, cz);
    this._state = 'dormant';
    this._inited = false;
  }

  get state() {
    return this.backdrop?.state ?? this._state;
  }

  /** 只读：舞台自己的 clickables，以及换装站的球衣牌拾取盒。 */
  get clickables() {
    return this.backdrop?.clickables ?? [];
  }

  /** 静态模型的世界坐标（不是本地偏移）。 */
  get staticPosition() {
    return this.lionRoot?.position ?? null;
  }

  async init() {
    if (this._inited) return this;
    this._inited = true;

    // 原来的背景与换装站使用同一组相对位置：
    //   stage = station - (sin(ry), cos(ry)) * 1.15, ry = -67°。
    const ry = degToRad(-LAMASIA_OUTFIT.stationRotDeg);
    this.backdrop = new AnniversaryStage(this.scene, this.world, {
      id: 'bg_lamasia',
      kind: 'lamasia',
      x: this.cx - Math.sin(ry) * LAMASIA_OUTFIT.stageOffset,
      z: this.cz - Math.cos(ry) * LAMASIA_OUTFIT.stageOffset,
      rotDeg: LAMASIA_OUTFIT.stageRotDeg,
      scale: LAMASIA_OUTFIT.stageScale,
    });
    await this.backdrop.init();
    this.backdrop.forceBuilt();
    this.backdrop.syncColliders(this.stageColliders);

    // 原 OutfitShow：只挂 lamasia 这一个站台；若 actor 已经加载则直接挂上换装 shader。
    this.outfitShow = new OutfitShow(
      this.scene,
      [{
        cfg: {
          id: LAMASIA_OUTFIT.stationId,
          x: this.cx,
          z: this.cz,
          stage: LAMASIA_OUTFIT.stationId,
        },
        owner: this.owner,
      }],
      this.actor ? [this.actor] : []
    );
    this.station = this.outfitShow.stations[0];

    if (this.staticModel) {
      await this._createStaticModel();
    }
    if (this.withStory) {
      this._createStory();
    }
    this.syncStageAnchor();
    this._state = 'ready';
    return this;
  }

  /**
   * Align the outfit station ring, jersey sign, and standing point cleanly onto
   * the top center of the low red circular velvet stage (`magic_hats`).
   */
  syncStageAnchor() {
    const bd = this.backdrop;
    const gMagic = bd?.magicStageGroup;
    const st = this.station;
    if (!bd || !gMagic || !st) return;
    bd.root.updateMatrixWorld(true);
    const topLocalY = bd.magicStageTopLocalY ?? 0.29;
    const stageTopWorld = gMagic.localToWorld(new THREE.Vector3(0, topLocalY, 0));
    const hs = bd.house?.scale?.x ?? bd.scale ?? 1;
    st.root.position.set(stageTopWorld.x, stageTopWorld.y + 0.008, stageTopWorld.z);
    st.stageY = stageTopWorld.y;
    const radWorld = (bd.magicStageRadiusLocal ?? 0.90) * hs;
    this._stageCenter = { x: stageTopWorld.x, z: stageTopWorld.z, y: stageTopWorld.y, r: radWorld };
    // Fit the trigger ring snugly on top of the velvet stage surface inside the gold collar
    if (st.ring) {
      const ringScale = (radWorld * 0.88) / 0.635;
      st.ring.scale.setScalar(ringScale);
    }
    if (st.shadow) st.shadow.visible = false;
    // Swaying jersey hovers cleanly above the center of the red circular stage
    st.signAnchor.set(0, 1.18, 0);
    st.sign.position.copy(st.signAnchor);
    if (st.hit) st.hit.position.set(0, 0.72, 0);
    this.focusTarget.set(stageTopWorld.x, stageTopWorld.y + 0.14, stageTopWorld.z);
  }

  /** Smoothly elevate player when walking onto the low circular outfit stage. */
  syncPlayerFloor(player, dt) {
    if (!player || !this._stageCenter || this.outfitShow?.active) return;
    const { x, z, y, r } = this._stageCenter;
    const dist = Math.hypot(player.position.x - x, player.position.z - z);
    if (dist <= r * 0.98) {
      this._actorOnStage = true;
      player.root.position.y = THREE.MathUtils.damp(player.root.position.y, y, 16, dt);
    } else if (this._actorOnStage) {
      player.root.position.y = THREE.MathUtils.damp(player.root.position.y, 0, 16, dt);
      if (Math.abs(player.root.position.y) < 0.008) {
        player.root.position.y = 0;
        this._actorOnStage = false;
      }
    }
  }

  /**
   * 后挂可操作角色。Actor 必须有 character.js 的 Lyu 形态；若通过构造参数传入
   * 已由 OutfitShow 挂上，不会重复 attach。
   */
  bindActor(actor) {
    this.actor = actor;
    if (!this.outfitShow) return null;
    if (this.outfitShow.wearers.has(actor)) return this.outfitShow.wearers.get(actor);
    const wearer = attachOutfits(actor);
    this.outfitShow.wearers.set(actor, wearer);
    return wearer;
  }

  async _createStaticModel() {
    if (!this.lionModelUrl) throw new Error('LamasiaOutfitScene: 缺少 lionModelUrl');

    // 李昊炎 = Brava 狮子。人物模型包中的 brava-lion.glb 与主工程 public/models/brava-lion.glb
    // 是同一套 11 骨绑定的角色模型；这里使用主工程网页加载版。
    const lion = new SkinnedMascotCharacter(this.scene, {
      id: 'lihaoyan',
      name: '李昊炎（狮子）',
      height: this.lionHeight,
      footprintKind: 'paw',
    });
    await lion.load(this.lionModelUrl);

    // 静态展示模型：不显示主角红三角、不接受点击；只在原位站定。
    lion.setMainProtagonist(false);
    lion.hitMesh.visible = false;
    lion.setPosition(this.cx + this.staticLocalX, this.cz + this.staticLocalZ);
    lion.root.position.y = this.staticBaseY;
    lion.root.scale.setScalar(this.staticScale);
    const yaw = degToRad(this.facingYawDeg);
    lion.heading = lion.targetHeading = yaw;
    lion.nextGesture = Number.POSITIVE_INFINITY;

    // 与主工程一致：狮子也走 outfits.js 的通用躯干球衣蒙版（uKitAvatar = 2）。
    const wearer = attachOutfits(lion);
    wearer.reveal(OUTFITS.lamasia.pattern, 1);
    wearer.finish();
    lion.root.visible = true;

    // 只摆一次姿态，不进入逐帧 update，所以它是静止展示模型。
    lion.update(0.016, false, 0, yaw, false);
    lion.root.scale.setScalar(this.staticScale);

    if (this.staticCollider) {
      this.staticColRef = {
        x: lion.position.x,
        z: lion.position.z,
        r: LAMASIA_OUTFIT.lionColliderRadius,
        baseR: LAMASIA_OUTFIT.lionColliderRadius,
        enabled: true,
      };
      this.world.circles.push(this.staticColRef);
    }

    this.lion = lion;
    this.lionRoot = lion.root;
    this.lionWearer = wearer;
    this.statue = lion;
    this.statueRoot = lion.root;
    this.statueWearer = wearer;
  }

  _createStory() {
    // 与 03 增量包一致：左侧展台页放 2026 手绘星章，右侧放真实照片。
    const standArt = makeHandDrawnStarCanvas(LAMASIA_OUTFIT.albumYear, 256).toDataURL('image/png');
    const storyData = {
      ...lamasiaStory,
      pages: lamasiaStory.pages.map((page, index) => index === 0 ? { ...page, standArt } : page),
    };
    this.story = new ExhibitStory(storyData);
    this.story.dialog.classList.add('single-photo-book', 'lamasia-book');

    const group = new THREE.Group();
    group.name = 'lamasia-album';
    group.position.set(
      this.cx + this.albumLocalX,
      this.albumBaseY,
      this.cz + this.albumLocalZ
    );
    group.rotation.y = degToRad(LAMASIA_OUTFIT.albumRotDeg || 0);
    group.scale.setScalar(this.albumScale);
    this.scene.add(group);
    this.albumGroup = group;
    this.album = this.story.mountAlbum(group);

    if (this.albumCollider) {
      this.albumColRef = {
        x: group.position.x,
        z: group.position.z,
        r: LAMASIA_OUTFIT.albumColliderRadius,
        baseR: LAMASIA_OUTFIT.albumColliderRadius,
        enabled: true,
      };
      this.world.circles.push(this.albumColRef);
    }
  }

  // Scene-side wrappers used by the preview loop. They keep the same
  // beginPerformance → finish → album-auto-open rhythm as the 03 package.
  beginOutfitPerformance() {
    return this.story ? this.story.beginPerformance() : true;
  }

  completeOutfitPerformance(delay = 0) {
    this.story?.completePerformance(delay);
  }

  updateStory(dt, near) {
    this.story?.update(dt, near);
  }

  openStory() {
    this.story?.open();
  }

  // 以下只是方便后续接入时使用的轻量委托，不改变主工程现有流程。
  triggerBuild() {
    this.backdrop?.triggerBuild?.();
    return this;
  }

  replayBuild(speed) {
    this.backdrop?.replayBuild?.(speed);
    return this;
  }

  forceBuilt() {
    this.backdrop?.forceBuilt?.();
    this.backdrop?.syncColliders?.(this.stageColliders);
    return this;
  }
}
