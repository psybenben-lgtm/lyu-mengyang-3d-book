// ============================================================================
// 14 · 2026·08 吕孟洋西班牙人换装 — 场景提取封装
//
// 从主工程原有「outfitStation(espanyol) + bg_espanyol + OutfitShow」组合中
// 抽出的可复用装配层。目的：让独立预览和后续接入共用同一套场景组成。
//
// 本轮状态：**未注册进 SceneRegistry，也未替换主工程现有的 espanyol 换装站**。
// 它保留：
//   · 原 AnniversaryStage(kind:'spain')：西班牙夕阳替补席 / 雨云 / 康复箱 / 足球（场边灰猫按本轮调整移除）；
//   · 原 OutfitShow：球衣牌气泡、站立触发圈、换装演出与专属镜头；
//   · 原 outfits.js 着色器；
//   · 新增：一个已换好西班牙人青年 B 队球衣的吕孟洋静态展示模型。
//
// 注：作为“提取层”使用，而不是替换主工程的换装演出；后续若接入主工程，
// 需要由主工程的场景/换装流程决定如何注册以及如何接管原有的 outfitStation。
// ============================================================================
import * as THREE from 'three';
import { AnniversaryStage } from './anniversaryScenes.js';
import { OutfitShow } from './outfitShow.js';
import { Lyu } from '../character.js';
import { attachOutfits, OUTFITS } from '../outfits.js';
import { ExhibitStory } from '../ui/exhibitStory.js';
import { makeHandDrawnStarCanvas } from '../ui/bagAndShowcase.js';
import { espanyolStory } from './espanyolStory.js';

export const ESPANYOL_OUTFIT = Object.freeze({
  stationId: 'espanyol',
  stationRotDeg: 129,
  stageScale: 0.64,
  stageOffset: 1.15,
  stageRotDeg: 129,
  // 2026.12.17：主镜头按箭头方向转到 -131° 后，展台与展示模型移到
  // 该视角的正面（前景中央左右），并各自转向面对镜头。
  cameraYawDeg: -131,
  statueLocalX: -1.28,
  statueLocalZ: 0.57,
  statueBaseY: 0.03,
  statueScale: 0.84,
  statueFacingDeg: -131,
  statueColliderRadius: 0.26,
  albumLocalX: 1.25,
  albumLocalZ: -2.85,
  albumBaseY: 0.02,
  albumScale: 0.78,
  // buildAlbum 的原始朝向按默认 yaw -32° 设计；跟随新主镜头转 -99°，
  // 保持相同的手账侧向阅读角度。
  albumRotDeg: -99,
  albumColliderRadius: 0.65,
  albumYear: '2026',
});

function degToRad(deg) {
  return THREE.MathUtils.degToRad(deg);
}

export class EspanyolOutfitScene {
  /**
   * @param {THREE.Scene} scene
   * @param {World} world
   * @param {number} cx 换装站圆环中心的世界 x
   * @param {number} cz 换装站圆环中心的世界 z
   * @param {object} [options]
   * @param {object} [options.actor] 已经加载好的 Lyu（可省略，后 bindActor）
   * @param {string} [options.lyuModelUrl] 静态展示模型 URL；主工程默认 ./models/lyu.glb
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
    this.lyuModelUrl = options.lyuModelUrl || './models/lyu.glb';
    this.staticModel = options.staticModel !== false;
    this.staticScale = options.staticScale ?? ESPANYOL_OUTFIT.statueScale;
    this.staticLocalX = options.staticLocalX ?? ESPANYOL_OUTFIT.statueLocalX;
    this.staticLocalZ = options.staticLocalZ ?? ESPANYOL_OUTFIT.statueLocalZ;
    this.staticBaseY = options.staticBaseY ?? ESPANYOL_OUTFIT.statueBaseY;
    this.facingYawDeg = options.facingYawDeg ?? ESPANYOL_OUTFIT.statueFacingDeg;
    this.stageColliders = options.stageColliders !== false;
    this.staticCollider = options.staticCollider !== false;
    this.withStory = options.withStory !== false;
    this.albumScale = options.albumScale ?? ESPANYOL_OUTFIT.albumScale;
    this.albumLocalX = options.albumLocalX ?? ESPANYOL_OUTFIT.albumLocalX;
    this.albumLocalZ = options.albumLocalZ ?? ESPANYOL_OUTFIT.albumLocalZ;
    this.albumBaseY = options.albumBaseY ?? ESPANYOL_OUTFIT.albumBaseY;
    this.albumRotDeg = options.albumRotDeg ?? ESPANYOL_OUTFIT.albumRotDeg;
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
    this.statue = null;
    this.statueRoot = null;
    this.statueWearer = null;
    this.story = null;
    this.albumGroup = null;
    this.album = null;

    // 与主工程 Scene Cartridge 相同的几个常用观察点，便于后续接入；本轮暂未注册。
    this.standSpot = new THREE.Vector3(cx + 0.65, 0, cz + 2.15);
    this.focusTarget = new THREE.Vector3(cx + 0.55, 0.62, cz + 0.25);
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
    return this.statueRoot?.position ?? null;
  }

  async init() {
    if (this._inited) return this;
    this._inited = true;

    // 原来的背景与换装站使用同一组相对位置：
    //   stage = station - (sin(ry), cos(ry)) * 1.15, ry = -129°。
    const ry = degToRad(-ESPANYOL_OUTFIT.stationRotDeg);
    this.backdrop = new AnniversaryStage(this.scene, this.world, {
      id: 'bg_espanyol',
      kind: 'spain',
      x: this.cx - Math.sin(ry) * ESPANYOL_OUTFIT.stageOffset,
      z: this.cz - Math.cos(ry) * ESPANYOL_OUTFIT.stageOffset,
      rotDeg: ESPANYOL_OUTFIT.stageRotDeg,
      scale: ESPANYOL_OUTFIT.stageScale,
      showGreyCat: false,
    });
    await this.backdrop.init();
    this.backdrop.forceBuilt();
    this.backdrop.syncColliders(this.stageColliders);

    // 原 OutfitShow：只挂 espanyol 这一个站台；若 actor 已经加载则直接挂上换装 shader。
    this.outfitShow = new OutfitShow(
      this.scene,
      [{
        cfg: {
          id: ESPANYOL_OUTFIT.stationId,
          x: this.cx,
          z: this.cz,
          stage: ESPANYOL_OUTFIT.stationId,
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
    this._state = 'ready';
    return this;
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
    if (!this.lyuModelUrl) throw new Error('EspanyolOutfitScene: 缺少 lyuModelUrl');
    const statue = new Lyu(this.scene);
    await statue.load(this.lyuModelUrl);

    // 静态展示模型：不显示主角红三角、不接受点击；只在原位站定。
    statue.setMainProtagonist(false);
    statue.hitMesh.visible = false;
    statue.setPosition(this.cx + this.staticLocalX, this.cz + this.staticLocalZ);
    statue.root.position.y = this.staticBaseY;
    statue.root.scale.setScalar(this.staticScale);
    const yaw = degToRad(this.facingYawDeg);
    statue.heading = statue.targetHeading = yaw;
    statue.nextGesture = Number.POSITIVE_INFINITY;

    // 与主角同一份 outfits.js 着色器，直接固定为西班牙人青年 B 队。
    const wearer = attachOutfits(statue);
    wearer.reveal(OUTFITS.espanyol.pattern, 1);
    wearer.finish();
    statue.root.visible = true;

    // 只摆一次姿态，不进入逐帧 update，所以它是静止展示模型。
    statue.update(0.016, false, 0, yaw, false);
    statue.root.scale.setScalar(this.staticScale);

    if (this.staticCollider) {
      this.staticColRef = {
        x: statue.position.x,
        z: statue.position.z,
        r: ESPANYOL_OUTFIT.statueColliderRadius,
        baseR: ESPANYOL_OUTFIT.statueColliderRadius,
        enabled: true,
      };
      this.world.circles.push(this.staticColRef);
    }

    this.statue = statue;
    this.statueRoot = statue.root;
    this.statueWearer = wearer;
  }

  _createStory() {
    // 与 03 增量包一致：左侧展台页放 2026 手绘星章，右侧放真实照片。
    const standArt = makeHandDrawnStarCanvas(ESPANYOL_OUTFIT.albumYear, 256).toDataURL('image/png');
    const storyData = {
      ...espanyolStory,
      pages: espanyolStory.pages.map((page, index) => index === 0 ? { ...page, standArt } : page),
    };
    this.story = new ExhibitStory(storyData);
    this.story.dialog.classList.add('single-photo-book', 'espanyol-book');

    const group = new THREE.Group();
    group.name = 'espanyol-album';
    group.position.set(
      this.cx + this.albumLocalX,
      this.albumBaseY,
      this.cz + this.albumLocalZ
    );
    group.rotation.y = degToRad(this.albumRotDeg);
    group.scale.setScalar(this.albumScale);
    this.scene.add(group);
    this.albumGroup = group;
    this.album = this.story.mountAlbum(group);

    if (this.albumCollider) {
      this.albumColRef = {
        x: group.position.x,
        z: group.position.z,
        r: ESPANYOL_OUTFIT.albumColliderRadius,
        baseR: ESPANYOL_OUTFIT.albumColliderRadius,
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
