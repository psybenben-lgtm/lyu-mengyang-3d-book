// ============================================================================
// 05 小将品牌馆 · 2027 新队徽投票广场（初审版整园真实搭载版）
// - 单一场景比例控制（fitScale），不再叠加旧 makeBrandGarden / makeBrandVotingStations
// - 2027 五选一，选择和投票礼只在本地保存，不接入旧四选项票池
// - 进场镜头稳定后展开参考图 3 蓝金两行悬浮标题，退场/切区/总览/弹窗自动收起
// - 复用原宿主渲染器、相机、灯光与漫游帧循环，绝不创建第二个全屏 Canvas
// ============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { makePortalArrow } from './clayHelpers.js';
import { sfx } from '../audio.js';
import { createBrandVotePool5 } from './brand2027/votePool5.js';
import { PLAZA_DB, buildGalleryUrlList } from './brand2027/plazaData.js';
import { bindPlazaRig, parsePicturesFromGLB } from './brand2027/jerseyRig.js';
import { buildPlazaDOM, createPlazaController } from './brand2027/plazaOverlay.js';
import './brand2027/brand2027.css';

const BRAND_2027_GLB_URL = './models/CFJ_2027_A.glb';
const BRAND_2027_GALLERY = buildGalleryUrlList('./assets/brand-2027');

// Default scale tier (0.345 => 11.70u x 7.19u first-review CFJ_2027_A stadium base, full bounds 11.74u x 7.40u x 3.56u).
// Supports ?brandScale=0.335 (Tier 1) or ?brandScale=0.365 (Tier 2) for identical-overview scale comparison.
function resolveInitialFitScale() {
  if (typeof window !== 'undefined') {
    const q = Number(new URLSearchParams(window.location.search).get('brandScale'));
    if (Number.isFinite(q) && q >= 0.24 && q <= 0.48) return q;
  }
  return 0.345;
}

export class BrandPlazaScene {
  constructor(scene, world, cx = 13.1, cz = 10.1, { rotDeg = 10, scale = 1.0, buildSpeed = 1.0 } = {}, playerStore) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotDeg = rotDeg;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale; // kept at 1.0; fitScale is the single scale control
    this.fitScale = resolveInitialFitScale();
    this.buildSpeed = buildSpeed;
    this.state = 'ready';
    this.time = 0;

    this.root = new THREE.Group();
    this.root.name = 'BrandPlaza2027_Root';
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.wrap = new THREE.Group();
    this.house.add(this.wrap);

    this.raw = null;
    this.rig = null;
    this.pictures = {};
    this.revokePictures = null;
    this.votePool = createBrandVotePool5(playerStore);
    this.uiRoot = null;
    this.controller = null;

    this.clickables = [];
    this.portalArrow = null;
    this.mascotGroup = null;
    this.mascotBaseY = 0;
    this.treesBaseScaleY = 1;
    this.celebT = 0;
    this.detailFactor = 1;
    this.hostActive = false;
    this.closeupActive = false;
    this.viewYawOffset = 0;
    this.viewPitchOffset = 0;

    this.hostCtx = {
      getCamera: null,
      canvas: null,
      onRequestEnter: null,
      onExitPlaza: null,
      onMascotReward: null,
      onResetCamera: null,
    };

    // Accurate colliders in local unscaled FIRST_REVIEW CFJ_2027_A space:
    // 1) Central Kit_Dais (0, -1.12), 2) Side Mascot Lion (-6.97, -0.75), 3) Training Ball (6.91, -0.77),
    // 4..8) Front 5-Crest Crescent Console (LogoVoteStand_01..05 + ButtonBody_01..05)
    this.localColliderSpecs = [
      { lx: 0, lz: -1.12, lr: 3.15 },
      { lx: -6.97, lz: -0.75, lr: 1.2 },
      { lx: 6.91, lz: -0.77, lr: 0.85 },
      { lx: -5.02, lz: 6.25, lr: 1.65 },
      { lx: -2.51, lz: 6.45, lr: 1.65 },
      { lx: 0, lz: 6.54, lr: 1.65 },
      { lx: 2.51, lz: 6.45, lr: 1.65 },
      { lx: 5.02, lz: 6.25, lr: 1.65 },
    ];
    this.colliders = this.localColliderSpecs.map(() => ({ x: cx, z: cz, r: 0.8, enabled: true }));
    this.colliders.forEach((c) => world?.circles?.push(c));
    this.syncColliders(true);
  }

  localToWorldXZ(lx, lz) {
    const s = this.fitScale * this.scale;
    const x = lx * s;
    const z = lz * s;
    const c = Math.cos(this.rotY);
    const sn = Math.sin(this.rotY);
    return {
      x: this.cx + x * c + z * sn,
      z: this.cz - x * sn + z * c,
    };
  }

  get standSpot() {
    // Player stands cleanly on the park path right in front of the stadium front apron (+14.0 local => ~4.83u world)
    const p = this.localToWorldXZ(0, 14.0);
    return new THREE.Vector3(p.x, 0, p.z);
  }

  get focusTarget() {
    const s = this.fitScale * this.scale;
    const p = this.localToWorldXZ(0, 0.25);
    return new THREE.Vector3(p.x, 2.35 * s, p.z);
  }

  syncColliders(enabled = true) {
    const s = this.fitScale * this.scale;
    this.localColliderSpecs.forEach((spec, idx) => {
      const col = this.colliders[idx];
      if (!col) return;
      const p = this.localToWorldXZ(spec.lx, spec.lz);
      col.x = p.x;
      col.z = p.z;
      col.r = spec.lr * s;
      col.enabled = enabled;
    });
  }

  setFitScale(nextFitScale) {
    if (!Number.isFinite(nextFitScale) || nextFitScale <= 0.1) return;
    this.fitScale = nextFitScale;
    if (this.raw) this.raw.scale.setScalar(this.fitScale);
    this.syncColliders(true);
  }

  bindHostContext(ctx = {}) {
    Object.assign(this.hostCtx, ctx);
  }

  async init() {
    this.portalArrow = makePortalArrow(1.25);
    this.portalArrow.visible = false;
    this.root.add(this.portalArrow);

    try {
      const resp = await fetch(BRAND_2027_GLB_URL);
      if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${BRAND_2027_GLB_URL}`);
      const arrayBuffer = await resp.arrayBuffer();

      const parsedPics = parsePicturesFromGLB(arrayBuffer);
      this.pictures = parsedPics.pictures;
      this.revokePictures = parsedPics.revoke;

      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.parseAsync(arrayBuffer, './models/');
      const raw = gltf.scene;
      this.raw = raw;
      this.rig = bindPlazaRig(raw);

      raw.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.frustumCulled = false;
        this.clickables.push(obj);
      });

      this.mascotGroup = this.rig.find('Hero_MascotStatue');
      if (this.mascotGroup) this.mascotBaseY = this.mascotGroup.position.y;
      const trees = this.rig.find('Garden_Trees');
      if (trees) this.treesBaseScaleY = trees.scale.y;

      raw.scale.setScalar(this.fitScale);
      // First-review Terrain_Base (Clay_f5dfad) minY is 0.000 local; seat base flush at y=0.000
      raw.position.set(0, 0, 0);
      this.wrap.add(raw);

      this._mountController();
    } catch (err) {
      console.error('BrandPlazaScene 2027 GLB load error:', err);
    }

    this.setDetailLevel(this.detailFactor);
    this.syncColliders(true);
    return this;
  }

  _mountController() {
    if (!this.raw || !this.rig || typeof document === 'undefined') return;
    this.uiRoot = buildPlazaDOM(document.body, { hosted: true, db: PLAZA_DB });

    const viewAdapter = {
      get: () => [this.closeupActive ? 1 : 0, this.viewYawOffset, this.closeupActive ? 2.15 : 1, 0, 0, 0],
      set: () => {},
      resetHome: () => {
        this.closeupActive = false;
        this.viewYawOffset = 0;
        this.viewPitchOffset = 0;
        this.hostCtx.onResetCamera?.();
      },
      setCloseup: (yes) => {
        this.closeupActive = Boolean(yes);
        if (!yes) {
          this.viewYawOffset = 0;
          this.viewPitchOffset = 0;
        }
      },
    };

    this.controller = createPlazaController({
      root: this.uiRoot,
      canvas: this.hostCtx.canvas || document.querySelector('#app canvas'),
      getCamera: () => this.hostCtx.getCamera?.() || null,
      raw: this.raw,
      rig: this.rig,
      votePool: this.votePool,
      pictures: this.pictures,
      gallery: BRAND_2027_GALLERY,
      db: PLAZA_DB,
      hosted: true,
      initialEntered: this.hostActive,
      viewAdapter,
      onModalChange: (open) => {
        if (open) sfx.pop?.(1);
      },
      onExitPlaza: () => {
        this.closeupActive = false;
        this.hostCtx.onExitPlaza?.();
      },
      onMascotCelebrate: () => {
        this.hostCtx.onVoteReward?.();
        this.celebT = 1.45;
        sfx.cheer?.();
      },
    });
  }

  notifyHostActive(active) {
    const next = Boolean(active);
    if (this.hostActive === next) return;
    this.hostActive = next;
    if (!next) {
      this.closeupActive = false;
    }
    this.controller?.setEntered(next, { immediate: false, delayMs: next ? 60 : 0 });
  }

  isModalBusy() {
    return Boolean(this.controller?.isModalOpen?.());
  }

  isCloseup() {
    return Boolean(this.hostActive && this.closeupActive);
  }

  getCameraOverride() {
    if (!this.hostActive || !this.closeupActive) return null;
    const s = this.fitScale * this.scale;
    const p = this.localToWorldXZ(0, -1.05);
    return {
      pitchDeg: 23,
      yawDeg: -this.rotDeg,
      zoom: 2.18,
      target: new THREE.Vector3(p.x, 4.10 * s, p.z),
      damp: 7.5,
    };
  }

  handleClick(hitObj) {
    if (!this.root.visible || !this.rig || !this.controller) return false;
    if (this.isModalBusy()) return true;

    // Far-away / un-entered click in roam or thumbnail mode -> smoothly enter Brand Pavilion first (no accidental remote vote!)
    if (!this.hostActive) {
      if (this.hostCtx.onRequestEnter) {
        sfx.pop?.(2);
        this.hostCtx.onRequestEnter();
        return true;
      }
      return false;
    }

    const act = this.rig.resolveActionFromHit(hitObj);
    if (!act) return false;
    sfx.pop?.(1);
    if (act.action === 'ip') {
      this.celebT = 1.4;
      this.hostCtx.onMascotReward?.(this.focusTarget);
    }
    return this.controller.handleAction(act);
  }

  setHoverObject(hitObj) {
    if (!this.hostActive || !this.controller) return;
    this.controller.setHover(hitObj);
  }

  triggerBuild() {
    this.state = 'ready';
    this.syncColliders(true);
  }
  triggerCollapse() {}
  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.triggerBuild();
  }
  forceBuilt() {
    this.state = 'ready';
    this.syncColliders(true);
  }

  update(dt) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    if (this.raw) {
      this.raw.scale.setScalar(this.fitScale);
      this.raw.position.y = 0;
    }
    this.syncColliders(this.state === 'building' || this.state === 'ready');

    if (this.celebT > 0) {
      this.celebT = Math.max(0, this.celebT - dt);
      if (this.mascotGroup) {
        const jump = Math.abs(Math.sin((1.45 - this.celebT) * Math.PI * 2.4)) * 0.28;
        this.mascotGroup.position.y = this.mascotBaseY + jump;
      }
    } else if (this.mascotGroup && this.mascotGroup.position.y !== this.mascotBaseY) {
      this.mascotGroup.position.y = this.mascotBaseY;
    }
    return null;
  }

  setDetailLevel(factor = 1) {
    const f = THREE.MathUtils.clamp(factor, 0, 1);
    this.detailFactor = f;
    // In overview thumbnail (f <= 0.25), slightly soften background tree height while keeping pitch, jersey, wall & 5 plaques clean
    const trees = this.rig?.find?.('Garden_Trees');
    if (trees) {
      trees.scale.y = this.treesBaseScaleY * (0.86 + 0.14 * f);
    }
  }

  dispose() {
    this.controller?.dispose?.();
    this.revokePictures?.();
  }
}
