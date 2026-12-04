// ============================================================================
// 清华园转角 · 永不消失的 4 年隐藏彩蛋（tsinghuaScene.js）
// 藏在 2034 杯看台背面：白色校门、可踢响的铜铃、银杏落叶、开放式小教室与校园传球
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignTex, makeSignBoard,
  makeCrayonPadSprite, makePortalArrow, makeMiniCritter, CartridgeAnimator,
} from './clayHelpers.js';
import { sfx } from '../audio.js';
import { playerStore } from '../services/playerStore.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

export class TsinghuaScene {
  constructor(scene, world, cx = -21.0, cz = -15.5, { rotDeg = 18, scale = 1.0, buildSpeed = 1.0 } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.state = 'dormant';
    this.time = 0;
    this.buildTime = 0;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.anim = new CartridgeAnimator(this);
    this.clickables = [];
    this.portalArrow = null;
    this.portalHit = null;
    this.bellGroup = null;
    this.clockHand = null;
    this.passBall = null;
    this.fallingLeaves = [];
    this.leafBurstTimer = 0;
    this.collider = { x: cx - 0.5, z: cz - 0.6, r: 1.6 * scale, enabled: false };
    world?.circles?.push(this.collider);
  }

  get standSpot() {
    const local = new THREE.Vector3(0.4, 0, 4.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.3 * this.scale, this.cz);
  }

  getBellWorldPos() {
    const v = new THREE.Vector3(1.4, 0, 2.7).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + v.x * this.scale, 0, this.cz + v.z * this.scale);
  }

  syncColliders(enabled) {
    const off = new THREE.Vector3(-0.5 * this.scale, 0, -0.6 * this.scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    this.collider.x = this.cx + off.x;
    this.collider.z = this.cz + off.z;
    this.collider.r = 1.6 * this.scale;
    this.collider.enabled = enabled;
  }

  async init() {
    this.root.add(makeCrayonPadSprite(4.2, '#EFC95A', 404, '清华园转角 · 彩蛋'));
    this.portalArrow = makePortalArrow(1.2);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 2.2, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.0;
    this.root.add(this.portalHit);

    // 1. 白色马约翰班校门 + 铜铃
    const gate = new THREE.Group();
    gate.position.set(0.3, 0, 2.7);
    [-1.4, 1.4].forEach((px) => {
      const col = new THREE.Mesh(roundedBoxGeo(0.42, 2.1, 0.42, 0.08), clayMat(0xFAF8F2, 0.84));
      col.position.set(px, 1.05, 0);
      gate.add(col);
    });
    const lintel = new THREE.Mesh(roundedBoxGeo(3.4, 0.46, 0.50, 0.08), clayMat(0xFAF8F2, 0.84));
    lintel.position.set(0, 2.22, 0);
    gate.add(lintel);

    const gSignTex = makeSignTex(['清华附中 · 马约翰班'], {
      w: 512, h: 100, bg: '#F7F3EA', fg: '#2F6B5E', border: '#7FB7A8', fs: 48, radius: 14,
    });
    const gSign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.44), new THREE.MeshBasicMaterial({ map: gSignTex, toneMapped: false }));
    gSign.position.set(0, 2.22, 0.27);
    gate.add(gSign);

    this.bellGroup = new THREE.Group();
    this.bellGroup.position.set(1.4, 2.65, 0);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 14), clayMat(0xF2C85B, 0.55, 0.15));
    bell.position.y = -0.10;
    this.bellGroup.add(bell);
    gate.add(this.bellGroup);

    this.house.add(this.anim.reg(gate, 0.04, 0.45, 'pop'));

    // 2. 开放式暖色小教室（黑板课表 + 挂钟 + 8 张课桌）
    const room = new THREE.Group();
    room.position.set(-0.6, 0, -0.8);
    const floor = new THREE.Mesh(roundedBoxGeo(4.6, 0.16, 3.2, 0.05), clayMat(0xE7D8BC, 0.88));
    floor.position.y = 0.08;
    const backWall = new THREE.Mesh(roundedBoxGeo(4.6, 2.0, 0.20, 0.05), clayMat(0xD4917A, 0.86));
    backWall.position.set(0, 1.15, -1.5);
    const sideWall = new THREE.Mesh(roundedBoxGeo(0.20, 2.0, 3.2, 0.05), clayMat(0xCB8770, 0.86));
    sideWall.position.set(-2.2, 1.15, 0);
    room.add(floor, backWall, sideWall);

    const bbTex = makeSignTex(['课表 8:00–15:00', '放学后训练两小时 · 我要去巴萨！'], {
      w: 512, h: 210, bg: '#3E5A4C', fg: '#F3E8C9', fg2: '#DDE7D8', border: '#8A6A52', fs: 46, fs2: 24, radius: 14,
    });
    const bb = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.0), new THREE.MeshBasicMaterial({ map: bbTex, toneMapped: false }));
    bb.position.set(0.2, 1.35, -1.38);
    room.add(bb);

    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 16), clayMat(0xFAF8F2, 0.82));
    clock.rotation.x = Math.PI / 2;
    clock.position.set(1.8, 1.65, -1.38);
    this.clockHand = new THREE.Mesh(roundedBoxGeo(0.04, 0.20, 0.03, 0.01), clayMat(0x3A322C, 0.7));
    this.clockHand.position.set(1.8, 1.68, -1.33);
    room.add(clock, this.clockHand);

    const deskCols = [0xE0675A, 0x3554A8, 0x7FB7A8, 0xF2C866];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const dk = new THREE.Group();
        dk.position.set(-1.5 + c * 0.96, 0.16, -0.35 + r * 1.08);
        const top = new THREE.Mesh(roundedBoxGeo(0.70, 0.07, 0.46, 0.03), clayMat(0xC99A6B, 0.86));
        top.position.y = 0.46;
        const bag = new THREE.Mesh(roundedBoxGeo(0.36, 0.28, 0.06, 0.02), clayMat(deskCols[(r * 4 + c) % 4], 0.84));
        bag.position.set(0, 0.56, -0.18);
        dk.add(top, bag);
        room.add(dk);
      }
    }
    this.house.add(this.anim.reg(room, 0.22, 0.46, 'rise'));

    // 3. 放学后草坪传球角 + 校园搭档标牌
    const pitch = new THREE.Group();
    pitch.position.set(2.4, 0, 1.6);
    const pad = new THREE.Mesh(roundedBoxGeo(2.4, 0.06, 1.5, 0.03), clayMat(0xB8CE9F, 0.9));
    pad.position.y = 0.03;
    const k1 = makeMiniCritter('bear', 0x3554A8, 0.72);
    k1.position.set(-0.72, 0.06, 0);
    k1.rotation.y = Math.PI / 2;
    const k2 = makeMiniCritter('lion', 0xE0675A, 0.72);
    k2.position.set(0.72, 0.06, 0);
    k2.rotation.y = -Math.PI / 2;
    this.passBall = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), clayMat(0xFAF8F2, 0.75));
    this.passBall.position.set(0, 0.18, 0);
    pitch.add(pad, k1, k2, this.passBall);

    const sign = makeSignBoard(['永不消失的 4 年', '吕孟洋 × 邝兆镭 校园搭档'], {
      w: 1.65, h: 0.68, postH: 0.50, border: '#7FB7A8', fs: 28, fs2: 20,
    });
    sign.position.set(-2.3, 0, 2.2);
    sign.rotation.y = 0.35;
    pitch.add(sign);

    this.house.add(this.anim.reg(pitch, 0.38, 0.44, 'pop'));

    // 飘落银杏叶粒子池
    const leafGeo = new THREE.CircleGeometry(0.11, 5);
    const leafMat = new THREE.MeshBasicMaterial({ color: 0xF2C85B, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 24; i++) {
      const lf = new THREE.Mesh(leafGeo, leafMat.clone());
      lf.visible = false;
      this.house.add(lf);
      this.fallingLeaves.push({ m: lf, vx: 0, vy: 0, vz: 0, life: 0 });
    }

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 3.0, 5.2),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.set(0, 1.3, 0.5);
    this.house.add(hit);
    this.clickables.push(hit);
  }

  ringBell() {
    if (this.state === 'dormant') this.triggerBuild();
    sfx.schoolBell?.();
    this.leafBurstTimer = 1.6;
    this.fallingLeaves.forEach((lf, i) => {
      lf.m.visible = true;
      lf.m.position.set((Math.random() - 0.5) * 4.5, 2.8 + Math.random() * 1.4, (Math.random() - 0.5) * 4.2);
      lf.vx = (Math.random() - 0.5) * 0.9;
      lf.vy = -0.65 - Math.random() * 0.5;
      lf.vz = (Math.random() - 0.5) * 0.9;
      lf.life = 2.2 + (i % 5) * 0.25;
      lf.m.material.opacity = 0.92;
    });
    playerStore.collectItem({
      id: 'tsinghua_ginkgo_stamp',
      name: '清华园银杏隐藏章',
      category: 'souvenir',
    }).then((added) => {
      if (added) playerStore.grantMilestoneTicket('tsinghua_egg', 1);
    });
  }

  triggerBuild() {
    this.anim.triggerBuild(() => sfx.rise?.());
  }

  triggerCollapse() {}

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.state = 'dormant';
    this.triggerBuild();
  }

  forceBuilt() {
    this.anim.forceBuilt();
  }

  handleClick() {
    if (this.state === 'dormant') {
      this.triggerBuild();
      return true;
    }
    this.ringBell();
    getStoryDialogueUI().showDialogue({
      speaker: '清华园彩蛋 · 永不消失的 4 年',
      speakerColor: '#3B7A69',
      html: '<b>2018.12.28</b> 首批 8 名 2009 级足球小将正式入读清华附中马约翰班：上午 8:00–15:00 上文化课，放学后训练两小时，是吕孟洋与邝兆镭少年时代最难忘的校园记忆！（已解锁隐藏银杏徽章 +1 抽卡券）',
      hint: '点击继续漫步 ▼',
    });
    return true;
  }

  update(dt) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    this.syncColliders(this.state === 'building' || this.state === 'ready');
    this.anim.step(dt, (i) => sfx.pop?.(i));

    if (this.clockHand) this.clockHand.rotation.z = -this.time * 0.9;
    if (this.passBall) this.passBall.position.x = Math.sin(this.time * 2.8) * 0.56;
    if (this.bellGroup && this.leafBurstTimer > 0) {
      this.leafBurstTimer = Math.max(0, this.leafBurstTimer - dt);
      this.bellGroup.rotation.z = Math.sin(this.time * 26) * 0.25 * (this.leafBurstTimer / 1.6);
    }

    this.fallingLeaves.forEach((lf) => {
      if (!lf.m.visible) return;
      lf.life -= dt;
      if (lf.life <= 0) {
        lf.m.visible = false;
        return;
      }
      lf.m.position.x += lf.vx * dt + Math.sin(this.time * 3 + lf.life) * 0.012;
      lf.m.position.y = Math.max(0.05, lf.m.position.y + lf.vy * dt);
      lf.m.position.z += lf.vz * dt;
      lf.m.rotation.x += dt * 2.2;
      lf.m.rotation.y += dt * 1.8;
      if (lf.life < 0.5) lf.m.material.opacity = lf.life * 1.8;
    });
    return null;
  }
}
