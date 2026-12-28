// ============================================================================
// 05 品牌 VI 共创广场
// 徽章打开原始 PNG。独立红色开关提交共享投票，前排计数牌显示累计票数。
// 保留原有 GLB 节点、六段动画与场景加载接口。
// ============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { makePortalArrow } from './clayHelpers.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';
import { createBrandVoteService } from '../services/brandVoteService.js';
import { createBrandLogoPreview } from '../ui/brandLogoPreview.js';
import { makeBrandVotingStations } from './brand/brandVotingStations.js';
import { makeBrandGarden } from './brand/brandGarden.js';

const BRAND_VI_URL = './models/brand_vi_voting.glb';

const OVERVIEW_KEEP_PREFIXES = [
  'Terrain_Base',
  'Hero_MascotStatue',
  'GrandStadiumArch',
  'CrescentConsole_Base',
  'LogoVoteStand_',
];

const VOTE_BINDINGS = [0, 1, 2, 3].map(index => ({
  match: new RegExp('^LogoVoteStand_0' + (index + 1)),
  kind: 'preview', index,
}));

export class BrandPlazaScene {
  constructor(scene, world, cx = 13.4, cz = 9.8, { rotDeg = 10, scale = 1.0, buildSpeed = 1.0 } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.state = 'ready';
    this.time = 0;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.detailNodes = [];
    this.studioSubProps = [];
    this.detailFactor = 1;
    this.mixer = null;
    this.clipsByName = new Map();
    this.idleAction = null;
    this.currentOneShot = null;
    this.clickables = [];
    this.portalArrow = null;
    this.mascotGroup = null;
    this.mascotBaseY = 0;
    this.celebT = 0;
    this.votes = createBrandVoteService();
    this.votePreview = createBrandLogoPreview({ votes: this.votes, onVote: i => this.submitVote(i) });
    this.votePollAt = 0;

    this.colliders = [
      { x: cx, z: cz, r: 2.1 * scale, enabled: true, lx: 0, lz: 0 },
    ];
    this.colliders.forEach((c) => world?.circles?.push(c));
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, 4.9 * this.scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.25 * this.scale, this.cz);
  }

  syncColliders(enabled) {
    this.colliders.forEach((c) => {
      c.x = this.cx;
      c.z = this.cz;
      c.r = 2.1 * this.scale;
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
      const gltf = await loader.loadAsync(BRAND_VI_URL);
      const raw = gltf.scene;

      raw.traverse((obj) => {
        if (!obj.isMesh) return;
        const old = obj.material;
        const mats = Array.isArray(old) ? old : [old];
        const nextMats = mats.map((m) => {
          if (!m) return m;
          const mName = (m.name || '').toLowerCase();
          if (m.map) {
            m.map.colorSpace = THREE.SRGBColorSpace;
            m.map.anisotropy = 8;
          }
          // 隐藏原地面残留的旧白色虚线/圆点（由新的嵌地拉丝细金弧线统一替换）
          if (mName === 't_line') {
            return new THREE.MeshBasicMaterial({ visible: false });
          }
          // 统一铺地外圈底色为园区暖砂色，内圈大圆台改为温润暖米砂石色告别刺眼白底
          if (mName === 't_lawn') {
            return new THREE.MeshStandardMaterial({
              color: new THREE.Color(0xF0DCA4),
              roughness: 0.94,
              metalness: 0.0,
              emissive: new THREE.Color(0xfff4d0),
              emissiveIntensity: 0.02,
              side: m.side ?? THREE.FrontSide,
            });
          }
          if (mName === 't_dais' || mName === 't_cream' || mName === 'cr_cream') {
            return new THREE.MeshStandardMaterial({
              color: new THREE.Color(0xE9DAB4),
              roughness: 0.90,
              metalness: 0.0,
              emissive: new THREE.Color(0xfff5db),
              emissiveIntensity: 0.02,
              side: m.side ?? THREE.FrontSide,
            });
          }
          const hasVC = Boolean(m.vertexColors || obj.geometry?.attributes?.color);
          return new THREE.MeshStandardMaterial({
            name: m.name,
            color: m.color ? m.color.clone() : new THREE.Color(0xffffff),
            map: m.map || null,
            vertexColors: hasVC,
            roughness: THREE.MathUtils.clamp(m.roughness ?? 0.84, 0.56, 0.90),
            metalness: m.metalness ? Math.min(m.metalness, 0.32) : 0.0,
            emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0xfffaf0),
            emissiveMap: m.map || null,
            emissiveIntensity: m.map ? 0.14 : 0.03,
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

      const fitScale = 0.34;
      const wrap = new THREE.Group();
      raw.scale.setScalar(fitScale);
      raw.position.set(0, 0.01, 0);
      wrap.add(raw);
      this.house.add(wrap);

      // 两侧花境取代旧盆栽、细灯柱和小树，原 GLB 仍完整保留。
      for (const ch of raw.children) {
        const name = ch.name || '';
        if (/^(OliveTree_|Planter_|Lamp_)/.test(name)) {
          ch.visible = false;
          continue;
        }
        const keep = OVERVIEW_KEEP_PREFIXES.some((p) => name.startsWith(p));
        if (!keep) {
          this.detailNodes.push(ch);
        }
      }

      raw.traverse((obj) => {
        const name = obj.name || '';
        if (name.startsWith('Hero_MascotStatue') && !this.mascotGroup) {
          this.mascotGroup = obj;
          this.mascotBaseY = obj.position.y;
          obj.traverse((m) => {
            if (m.isMesh) {
              m.userData.brandAction = 'mascot_jump';
              this.clickables.push(m);
            }
          });
        }
        const voteBind = VOTE_BINDINGS.find((b) => b.match.test(name));
        if (voteBind) {
          obj.traverse((m) => {
            if (m.isMesh) {
              m.userData.brandAction = voteBind;
              this.clickables.push(m);
            }
          });
        }
      });

      // Physical switches and totals remain separate from the artwork preview targets.
      raw.traverse(obj => { if (/^Number_0[1-4]$/.test(obj.name)) obj.visible = false; });
      this.voteStations = makeBrandVotingStations(raw, this.clickables);
      this.detailNodes.push(this.voteStations.group);
      this.garden = makeBrandGarden(raw);
      this.votes.subscribe(s => this.voteStations.render(s));
      void this.votes.refresh();

      if (gltf.animations && gltf.animations.length > 0) {
        this.mixer = new THREE.AnimationMixer(raw);
        gltf.animations.forEach((c) => this.clipsByName.set(c.name, c));
        const idleClip = this.clipsByName.get('idle') || gltf.animations[0];
        this.idleAction = this.mixer.clipAction(idleClip);
        this.idleAction.setLoop(THREE.LoopRepeat, Infinity);
        this.idleAction.play();
        this.mixer.addEventListener('finished', (ev) => {
          if (ev.action === this.currentOneShot && this.idleAction) {
            ev.action.fadeOut(0.24);
            this.idleAction.reset().fadeIn(0.24).play();
            this.currentOneShot = null;
          }
        });
      }
    } catch (err) {
      console.warn('BrandVI GLB load error:', err);
    }

    const mascotHit = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.4, 3.2, 12),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    mascotHit.position.set(0, 1.6, 0.2);
    mascotHit.userData.brandAction = 'mascot_jump';
    this.house.add(mascotHit);
    this.clickables.push(mascotHit);

    this.setDetailLevel(this.detailFactor);
    this.syncColliders(true);
    return this;
  }

  _playClip(clipName) {
    if (!this.mixer) return;
    const clip = this.clipsByName.get(clipName);
    if (!clip) return;
    if (this.currentOneShot) this.currentOneShot.stop();
    const act = this.mixer.clipAction(clip);
    act.reset().setLoop(THREE.LoopOnce, 1);
    act.clampWhenFinished = false;
    act.fadeIn(0.14).play();
    this.currentOneShot = act;
  }

  playMascotJump() {
    this.celebT = 1.6;
    sfx.cheer?.();
    this._playClip('mascot_bounce');
    getStoryDialogueUI().showDialogue({
      speaker: '小将品牌馆',
      speakerColor: '#5B9A8B',
      html: '点击红色按钮，为你心仪的小将新logo投票吧，每个账号限投一次哦～',
      hint: '点击继续漫步 ▼',
    });
  }

  handleClick(hitObj) {
    const act = hitObj?.userData?.brandAction;
    if (!act) return false;
    // Raycaster 能命中隐藏组中的子物体，转场时不要误投。
    if (act.kind === 'vote' && !this.voteStations?.group.visible) return false;
    if (act === 'mascot_jump') {
      this.playMascotJump();
      return true;
    }
    if (act.kind === 'preview') {
      sfx.pop?.(1);
      this.votePreview.open(act.index);
      return true;
    }
    if (act.kind === 'vote') {
      this.voteStations?.press(act.index);
      void this.submitVote(act.index);
      return true;
    }
    return false;
  }

  setHoverObject(hitObj) {
    const act = hitObj?.userData?.brandAction;
    if (act && (act.kind === 'vote' || act.kind === 'preview') && Number.isInteger(act.index)) {
      this.voteStations?.setHover?.(act.index);
    } else {
      this.voteStations?.setHover?.(-1);
    }
  }

  async submitVote(index) {
    if (this.votes.state.busy) return;
    if (!this.votes.state.ready) {
      await this.votes.refresh();
      if (!this.votes.state.ready) { this.votePreview.notify(this.votes.state.error || '票数连接中，请稍后再试'); return; }
    }
    try {
      const result = await this.votes.vote(index);
      if (!result) return;
      if (result.added) { sfx.pop?.(2); this._playClip('vote_stand_0' + (index + 1)); }
      this.votePreview.notify(result.added ? '投票成功，谢谢参与！' : '你已投给 0' + (result.myVote + 1) + ' 号，本次投票已完成。');
    } catch (e) { this.votePreview.notify(e.message || '投票暂未确认，请稍后重试'); }
  }

  triggerBuild() { this.state = 'ready'; this.syncColliders(true); }
  triggerCollapse() {}
  replayBuild(speed = this.buildSpeed) { this.buildSpeed = speed; this.triggerBuild(); }
  forceBuilt() { this.state = 'ready'; this.syncColliders(true); }

  update(dt) {
    this.time += dt;
    this.voteStations?.update(dt);
    if (this.time > this.votePollAt && this.detailFactor > .25 && this.root.visible && !document.hidden) {
      this.votePollAt = this.time + 8;
      this.votes.poll();
    }
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    this.syncColliders(this.state === 'building' || this.state === 'ready');
    if (this.mixer) this.mixer.update(dt);
    if (this.celebT > 0) {
      this.celebT = Math.max(0, this.celebT - dt);
      if (this.mascotGroup) {
        const jump = Math.abs(Math.sin((1.6 - this.celebT) * Math.PI * 2.2)) * 0.25;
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
    const showDetails = f > 0.25;
    for (const node of this.detailNodes) {
      if (node) node.visible = showDetails;
    }
    this.garden?.setExpanded(showDetails, f);
  }
}
