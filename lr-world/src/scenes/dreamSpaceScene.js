// 06 军工造梦营。总览和入区共用营地，联名入口附着在原帐篷节点上。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { makePortalArrow } from './clayHelpers.js';
import { makeMerchTent } from './dream/merchTent.js';
import { createMerchGallery } from '../ui/merchGallery.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

const MILITARY_CAMP_URL = './models/military_dream_camp_v2.glb';

// 车辆、潜艇和水池在总览中同样保留。
const DETAIL_NODE_NAMES = ['Interact_Soccer_Ball','Interact_Supply_Crates'];

const SUB_SPECS = [
  { match: /^Prop_Camp_Tent$/, id: 'dream_tent', title: '造梦营 · 联名快闪帐篷' },
  { match: /^Hero_Submarine_Zone$/, id: 'dream_submarine', title: '造梦营 · 潜艇主题装置' },
  { match: /^Hero_Missile_Launcher$/, id: 'dream_missile', title: '造梦营 · 导弹发射车' },
  { match: /^Interact_Campfire$/, id: 'dream_campfire', title: '造梦营 · 露营篝火圈' },
  { match: /^Interact_Soccer_Ball$/, id: 'dream_soccer', title: '造梦营 · 互动足球' },
  { match: /^Interact_Supply_Crates$/, id: 'dream_crates', title: '造梦营 · 军工补给箱' },
];

const INTERACTIVE_BINDINGS = [
  { prefix: 'Prop_Camp_Tent', action: 'tent' },
  { prefix: 'Hero_Submarine_Zone', action: 'submarine' },
  { prefix: 'Hero_Missile_Launcher', action: 'missile' },
  { prefix: 'Interact_Campfire', action: 'campfire' },
  { prefix: 'Interact_Soccer_Ball', action: 'soccer_ball' },
  { prefix: 'Interact_Supply_Crates', action: 'camp_vending' },
];

export class DreamSpaceScene {
  constructor(scene, world, cx = -12.2, cz = 10.6, { rotDeg = -16, scale = 0.96, buildSpeed = 1.0 } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.state = 'ready';
    this.time = 0;
    this.buildTime = 1.0;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.modelGroup = null;
    this.detailFactor = 1;
    this.detailNodes = []; // [{ obj, baseScale, progress }]
    this.studioSubProps = [];
    this.clickables = [];
    this.portalArrow = null;

    this.mixer = null;
    this.clipsByName = new Map();
    this.idleAction = null;
    this.currentOneShot = null;
    this.campfireLit = true;
    this.bounceTargets = new Map();
    this.bounceFX = [];

    this.colliders = [
      { lx: -.68, lz: -1.96, lr: 2.04 },
      { lx: 4.42, lz: -1.3, lr: 1.65 },
      { lx: -4.21, lz: 1.88, lr: 1.55 },
      { lx: 1.91, lz: 1.48, lr: .98 },
    ];
    this.syncColliders(true);
    this.colliders.forEach((c) => world?.circles?.push(c));
  }

  get standSpot() {
    const local = new THREE.Vector3(0.0, 0, 5.8 * this.scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.35 * this.scale, this.cz);
  }

  syncColliders(enabled) {
    const cY = Math.cos(this.rotY);
    const sY = Math.sin(this.rotY);
    this.colliders.forEach((c) => {
      const rx = c.lx * this.scale;
      const rz = c.lz * this.scale;
      c.x = this.cx + rx * cY + rz * sY;
      c.z = this.cz - rx * sY + rz * cY;
      c.r = c.lr * this.scale;
      c.enabled = enabled;
    });
  }

  async init() {
    this.portalArrow = makePortalArrow(1.25);
    this.portalArrow.visible = false;
    this.root.add(this.portalArrow);

    try {
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.loadAsync(MILITARY_CAMP_URL);
      const raw = gltf.scene;

      const pondMeshes = [];
      // 保持模型贴图色彩空间与温和黏土材质质感
      raw.traverse((obj) => {
        if (!obj.isMesh) return;
        const old = obj.material;
        const mats = Array.isArray(old) ? old : [old];
        const origNames = mats.map((m) => (m?.name || '').toLowerCase());
        if (origNames.some((n) => n === 'mat_pond_blue')) {
          pondMeshes.push(obj);
        }
        const nextMats = mats.map((m) => {
          if (!m) return m;
          const mName = (m.name || '').toLowerCase();
          if (m.map) {
            m.map.colorSpace = THREE.SRGBColorSpace;
            m.map.anisotropy = 8;
          }
          const isFlame = mName.includes('flame') || mName.includes('lantern');
          const isPond = mName === 'mat_pond_blue';
          const isSandPad = mName === 'mat_sand_pad';
          const isGlass = mName.includes('glass');
          if (isSandPad) {
            obj.scale.set(1.115,1,1.075);
            // 对齐「同行者荣耀」暖砂底色 0xF6E1A4
            return new THREE.MeshStandardMaterial({
              color: new THREE.Color(0xF6E1A4),
              roughness: 0.94,
              metalness: 0.0,
              emissive: new THREE.Color(0xfff6d8),
              emissiveIntensity: 0.02,
              side: m.side ?? THREE.FrontSide,
            });
          }
          return new THREE.MeshStandardMaterial({
            name: m.name,
            color: m.color ? m.color.clone() : new THREE.Color(0xffffff),
            map: m.map || null,
            roughness: isPond ? 0.68 : THREE.MathUtils.clamp(m.roughness ?? 0.86, isGlass ? 0.36 : 0.52, 0.92),
            metalness: m.metalness ? Math.min(m.metalness, 0.32) : 0.0,
            emissive: isFlame
              ? (m.color ? m.color.clone() : new THREE.Color(0xff9933))
              : (m.emissive ? m.emissive.clone() : new THREE.Color(0xfffaf0)),
            emissiveMap: m.map || null,
            emissiveIntensity: isFlame ? 0.58 : (m.map ? 0.14 : (isPond ? 0.08 : 0.03)),
            transparent: Boolean(m.transparent),
            opacity: m.opacity ?? 1,
            side: m.side ?? THREE.FrontSide,
          });
        });
        obj.material = Array.isArray(old) ? nextMats : nextMats[0];
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;
      });

      // 帐篷外摆、车辆和篝火分处三侧，为门口地毯留出通路。
      const tentNode = raw.getObjectByName('Prop_Camp_Tent');
      tentNode.position.set(-.68, .14, -1.96);
      tentNode.scale.setScalar(1.18);
      tentNode.rotation.y = -.16;
      const truck = raw.getObjectByName('Hero_Missile_Launcher');
      truck.position.set(-4.21, .14, 1.88);
      const sub = raw.getObjectByName('Hero_Submarine_Zone');
      sub.position.x += 2;
      sub.position.z += .48;
      sub.rotation.set(0,2.65,0);
      for (const pond of pondMeshes) {
        pond.position.x += 2;
        pond.position.z += .48;
      }
      // 原 GLB 的几组灌木合并在地面网格里，将水池和车轮附近的两簇平移至空地。
      for (const m of raw.getObjectByName('Ground_Camp_Pad').children) {
        if (!m.material.name.startsWith('mat_bush_')) continue;
        const attr=m.geometry.attributes.position;
        for(let i=0;i<attr.count;i++){
          const x=attr.getX(i),z=attr.getZ(i);
          if(x>3.7 && z<-.55)attr.setXYZ(i,x-2.22,attr.getY(i),z-1.61);
          if(x< -4 && z>1.1)attr.setXYZ(i,x-1.24,attr.getY(i),z-1.12);
        }
        attr.needsUpdate=true;
        m.geometry.computeBoundingSphere();
      }
      raw.getObjectByName('Interact_Campfire').position.set(1.91,.14,1.48);
      raw.getObjectByName('Interact_Soccer_Ball').position.set(-.49,.32,1.99);
      for (const name of ['Zone_Merch_Booth','Zone_Apparel_Rack','Prop_Camp_Arch_Viewpoint']) {
        raw.getObjectByName(name)?.removeFromParent();
      }
      this.tentShop = makeMerchTent(tentNode);
      this.tentShop.pin.onclick = () => this.onTentEnter?.();
      const fitScale = 1.02;
      const wrap = new THREE.Group();
      raw.scale.setScalar(fitScale);
      raw.position.set(0, 0.02, 0);
      wrap.add(raw);
      wrap.updateMatrixWorld(true);

      this.modelGroup = wrap;
      this.house.add(wrap);

      raw.traverse((obj) => {
        const name = obj.name || '';
        if (DETAIL_NODE_NAMES.includes(name)) {
          this.detailNodes.push({
            obj,
            baseScale: obj.scale.clone(),
            progress: this.detailFactor > 0.25 ? 1 : 0,
          });
        }
        const bind = INTERACTIVE_BINDINGS.find((b) => name === b.prefix);
        if (bind) {
          this.bounceTargets.set(bind.action, obj);
          obj.traverse((m) => {
            if (m.isMesh && !m.userData.ignorePick) {
              if (!m.userData.dreamAction) m.userData.dreamAction = bind.action;
              this.clickables.push(m);
            }
          });
        }
      });

      // 注册 F2 子部件微调
      raw.traverse((obj) => {
        const name = obj.name || '';
        const spec = SUB_SPECS.find((s) => s.match.test(name));
        if (!spec || this.studioSubProps.some((p) => p.id === spec.id)) return;
        const wp = new THREE.Vector3();
        obj.getWorldPosition(wp);
        const initX = Math.round(wp.x * 100) / 100;
        const initZ = Math.round(wp.z * 100) / 100;
        const baseLocalPos = obj.position.clone();
        const baseRotY = obj.rotation.y;
        const baseScale = obj.scale.clone();
        const lpTmp = new THREE.Vector3();

        const ref = { cat: 'sceneryProps', id: spec.id };
        obj.traverse((o) => { o.userData.studioRef = ref; });

        const detailEntry = this.detailNodes.find((d) => d.obj === obj);
        this.studioSubProps.push({
          id: spec.id,
          title: spec.title,
          group: obj,
          initX,
          initZ,
          initRotDeg: 0,
          initScale: 1.0,
          syncTransform: (item) => {
            if (!obj.parent) return;
            this.root.updateMatrixWorld(true);
            lpTmp.set(item.x ?? initX, 0, item.z ?? initZ);
            obj.parent.worldToLocal(lpTmp);
            const scMul = item.scale ?? 1.0;
            const hidden = Boolean(item.hidden);
            obj.position.set(lpTmp.x, baseLocalPos.y, lpTmp.z);
            obj.rotation.y = baseRotY + THREE.MathUtils.degToRad(-(item.rotDeg || 0));
            obj.userData.studioHidden = hidden;
            if (detailEntry) {
              detailEntry.baseScale.copy(baseScale).multiplyScalar(scMul);
              const ease = detailEntry.progress < 0.001 ? 0.001 : detailEntry.progress;
              obj.scale.copy(detailEntry.baseScale).multiplyScalar(this.detailFactor > 0.25 ? Math.max(0.001, ease) : 1);
              obj.visible = !hidden && this.detailFactor > 0.25;
            } else {
              obj.scale.copy(baseScale).multiplyScalar(scMul);
              obj.visible = !hidden;
            }
          },
        });
      });

      // 移除已撤展道具的失效轨道，其余模型动画继续使用 GLB 原始数据。
      if (gltf.animations && gltf.animations.length > 0) {
        this.mixer = new THREE.AnimationMixer(raw);
        for (const clip of gltf.animations) {
          clip.tracks = clip.tracks.filter(track => raw.getObjectByName(THREE.PropertyBinding.parseTrackName(track.name).nodeName));
          if (clip.tracks.length) this.clipsByName.set(clip.name, clip);
        }
        const idleClip = this.clipsByName.get('idle') || gltf.animations[0];
        this.idleAction = this.mixer.clipAction(idleClip);
        this.idleAction.setLoop(THREE.LoopRepeat, Infinity);
        this.idleAction.play();

        this.mixer.addEventListener('finished', (ev) => {
          if (ev.action === this.currentOneShot && this.idleAction) {
            const name = ev.action.getClip()?.name;
            if (name === 'campfire_extinguish') {
              const poseClip = this.clipsByName.get('campfire_extinguished_pose');
              if (poseClip) {
                const poseAct = this.mixer.clipAction(poseClip);
                poseAct.reset();
                poseAct.setLoop(THREE.LoopOnce, 1);
                poseAct.clampWhenFinished = true;
                poseAct.play();
                this.currentOneShot = poseAct;
                return;
              }
            }
            ev.action.fadeOut(0.25);
            this.idleAction.reset().fadeIn(0.25).play();
            this.currentOneShot = null;
          }
        });
      }

      this._applyDetailImmediate(this.detailFactor);
    } catch (err) {
      console.warn('MilitaryDreamCamp v2 GLB load error:', err);
    }
  }

  _playClip(clipName, { holdAfter = false } = {}) {
    if (!this.mixer) return false;
    const clip = this.clipsByName.get(clipName);
    if (!clip) return false;
    if (this.currentOneShot) {
      this.currentOneShot.stop();
      this.currentOneShot = null;
    }
    const act = this.mixer.clipAction(clip);
    act.reset();
    act.setLoop(THREE.LoopOnce, 1);
    act.clampWhenFinished = holdAfter;
    act.fadeIn(0.14).play();
    this.currentOneShot = act;
    return true;
  }

  _pulseBounce(actionKey) {
    const target = this.bounceTargets.get(actionKey);
    if (!target) return;
    const existing = this.bounceFX.find((b) => b.obj === target);
    if (existing) {
      existing.t = 0;
      return;
    }
    this.bounceFX.push({
      obj: target,
      baseY: target.position.y,
      t: 0,
      dur: 0.45,
    });
  }

  _applyDetailImmediate(factor) {
    const show = factor > 0.25;
    for (const d of this.detailNodes) {
      d.progress = show ? 1 : 0;
      d.obj.visible = show && !d.obj.userData?.studioHidden;
      if (show) d.obj.scale.copy(d.baseScale);
      else d.obj.scale.copy(d.baseScale).multiplyScalar(0.001);
    }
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

  get isAlbumOpen() {
    return this._merchGallery?.isOpen() ?? false;
  }

  setHoverObject(obj) {
    this.tentShop?.setHover(obj?.userData?.dreamAction === 'tent');
  }

  openTent() {
    if (!this.root.visible || !this.bounceTargets.get('tent')?.visible) return false;
    if (!this._merchGallery) this._merchGallery = createMerchGallery();
    this.tentShop.setHover(false);
    this._merchGallery.open();
    return true;
  }

  handleClick(hitObj) {
    if (this.state === 'dormant') {
      this.triggerBuild();
      return true;
    }
    const act = hitObj?.userData?.dreamAction;

    if (act === 'submarine') {
      this._playClip('submarine_action');
      sfx.boing?.(2);
      getStoryDialogueUI().showDialogue({
        speaker: '军工造梦营 · 潜艇主题装置',
        speakerColor: '#3B7BA8',
        html: '激活军工潜艇模型互动！致敬军工精神与硬核造梦力量，鼓励小将们如深海潜航般稳扎稳打。',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }

    if (act === 'missile') {
      this._playClip('missile_launch_ready');
      sfx.rise?.();
      getStoryDialogueUI().showDialogue({
        speaker: '军工造梦营 · 导弹发射车',
        speakerColor: '#C9543D',
        html: '导弹发射车已进入待命仰角！寓意中国足球小将一飞冲天、直指更高赛场！',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }

    if (act === 'campfire') {
      this.campfireLit = !this.campfireLit;
      if (this.campfireLit) {
        this._playClip('campfire_ignite');
        sfx.treasure?.();
      } else {
        this._playClip('campfire_extinguish', { holdAfter: true });
        sfx.pop?.(1);
      }
      getStoryDialogueUI().showDialogue({
        speaker: '营地篝火圈',
        speakerColor: '#E0675A',
        html: this.campfireLit
          ? '篝火重新燃起！暖橙火光照亮营地圆木凳，欢迎随时回来围炉夜话。'
          : '篝火已暂时熄灭（再次点击即可重新点燃），留意周围的露营小彩蛋。',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }

    if (act === 'soccer_ball') {
      this._playClip('soccer_ball_kick');
      sfx.kick?.();
      getStoryDialogueUI().showDialogue({
        speaker: '营地互动足球',
        speakerColor: '#5D7053',
        html: '起脚传球！军工营地草坪上也少不了绿茵脚感训练。',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }

    if (act === 'tent') return this.openTent();

    if (act === 'camp_vending') {
      this._pulseBounce('camp_vending');
      sfx.clack?.(2);
      getStoryDialogueUI().showDialogue({
        speaker: '军工营地补给箱',
        speakerColor: '#5D7053',
        html: '打开营地补给箱！整装待发，继续向其他主题板块进发！',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }

    this._playClip('tent_bounce');
    sfx.pop?.(2);
    getStoryDialogueUI().showDialogue({
      speaker: '军工造梦营',
      speakerColor: '#4E82B4',
      html: '可点击<b>潜艇</b>、<b>导弹发射车</b>、<b>营地篝火</b>、<b>帐篷</b>与<b>互动足球</b>触发专属动作！',
      hint: '点击继续漫步 ▼',
    });
    return true;
  }

  update(dt) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    const scaleMul = this.detailFactor <= 0.25 ? 0.84 : 1.0;
    this.house.scale.setScalar(this.scale * scaleMul);
    this.syncColliders(this.state === 'building' || this.state === 'ready');

    if (this.mixer) this.mixer.update(dt);
    if (this.root.visible && !this.isAlbumOpen) this.tentShop?.update(this.time);
    const targetP = this.detailFactor > 0.25 ? 1 : 0;
    for (const d of this.detailNodes) {
      d.progress = THREE.MathUtils.damp(d.progress, targetP, targetP > 0.5 ? 7.5 : 10.5, dt);
      if (d.obj.userData?.studioHidden || d.progress <= 0.02) {
        d.obj.visible = false;
      } else {
        d.obj.visible = true;
        const ease = d.progress < 0.001 ? 0.001 : d.progress;
        d.obj.scale.copy(d.baseScale).multiplyScalar(ease);
      }
    }

    for (let i = this.bounceFX.length - 1; i >= 0; i--) {
      const b = this.bounceFX[i];
      b.t += dt;
      const u = Math.min(1, b.t / b.dur);
      b.obj.position.y = b.baseY + Math.sin(u * Math.PI) * 0.18;
      if (u >= 1) {
        b.obj.position.y = b.baseY;
        this.bounceFX.splice(i, 1);
      }
    }
    return null;
  }

  setDetailLevel(factor = 1) {
    this.detailFactor = THREE.MathUtils.clamp(factor, 0, 1);
    const scaleMul = this.detailFactor <= 0.25 ? 0.84 : 1.0;
    this.house.scale.setScalar(this.scale * scaleMul);
    // 初始化首帧或瞬时切鸟瞰时立即收敛可见性，防止首帧露出一角
    if (this.detailFactor <= 0.05 && this.time < 0.2) {
      this._applyDetailImmediate(0);
    }
  }
}
