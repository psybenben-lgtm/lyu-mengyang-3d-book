// ============================================================================
// 罗马中餐馆 · 2026 奖杯暂存驿站（romanRestaurantScene.js）
// 替代旧款意大利围巾小木屋，融合于 2026 冠军港（意大利秀场 ↔ Brava 点球舞台之间）
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignTex, makeSignBoard,
  makeCrayonPadSprite, makePortalArrow, makeMiniCritter, makeFlagMesh, CartridgeAnimator,
} from './clayHelpers.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

export class RomanRestaurantScene {
  constructor(scene, world, cx = 28.5, cz = -6.5, { rotDeg = 78, scale = 1.0, buildSpeed = 1.0 } = {}) {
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
    this.lanterns = [];
    this.collider = { x: cx, z: cz, r: 1.9 * scale, enabled: false };
    world?.circles?.push(this.collider);
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, 3.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.3 * this.scale, this.cz);
  }

  syncColliders(enabled) {
    this.collider.x = this.cx;
    this.collider.z = this.cz;
    this.collider.r = 1.9 * this.scale;
    this.collider.enabled = enabled;
  }

  async init() {
    this.root.add(makeCrayonPadSprite(3.9, '#E0675A', 302, '罗马中餐馆'));
    this.portalArrow = makePortalArrow(1.2);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.1, 2.2, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.0;
    this.root.add(this.portalHit);

    // 1. 暖奶油中餐馆小屋 + 红屋顶 + 门窗
    const cottage = new THREE.Group();
    const body = new THREE.Mesh(roundedBoxGeo(3.0, 1.85, 2.4, 0.14), clayMat(0xF6EDDC, 0.86));
    body.position.y = 0.92;
    cottage.add(body);

    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 2.75, 3, 1), clayMat(0xC94D40, 0.84));
    roof.rotation.z = Math.PI / 2;
    roof.rotation.x = Math.PI / 2;
    roof.scale.set(0.62, 1, 1);
    roof.position.y = 2.42;
    cottage.add(roof);

    const door = new THREE.Mesh(roundedBoxGeo(0.74, 1.18, 0.10, 0.04), clayMat(0x8A5A44, 0.88));
    door.position.set(-0.5, 0.59, 1.20);
    cottage.add(door);

    const win = new THREE.Mesh(roundedBoxGeo(0.86, 0.66, 0.08, 0.04), clayMat(0xCFE3EC, 0.55));
    win.position.set(0.75, 0.92, 1.20);
    cottage.add(win);

    const signTex = makeSignTex(['罗马中餐馆', '6.24 奖杯护送起点'], {
      w: 512, h: 150, bg: '#C9584D', fg: '#F7D98A', fg2: '#FFF8EA', border: '#F7D98A', fs: 54, fs2: 26, radius: 16,
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.62), new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false }));
    sign.position.set(0, 2.15, 1.26);
    cottage.add(sign);

    this.house.add(this.anim.reg(cottage, 0.04, 0.48, 'pop'));

    // 2. 红灯笼 + 门口 8 面五星小彩旗
    const deco = new THREE.Group();
    [-1.25, 1.25].forEach((lx) => {
      const l = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xD9473A, emissive: 0xD9473A, emissiveIntensity: 0.25, roughness: 0.72 })
      );
      l.scale.set(1, 1.22, 1);
      l.position.set(lx, 1.72, 1.38);
      deco.add(l);
      this.lanterns.push(l);
    });

    for (let i = 0; i < 8; i++) {
      const f = makeFlagMesh('cn', 0.28, 0.18);
      f.position.set(-1.12 + i * 0.32, 1.88 - Math.sin((i / 7) * Math.PI) * 0.12, 1.42);
      deco.add(f);
    }
    this.house.add(this.anim.reg(deco, 0.20, 0.42, 'pop'));

    // 3. 户外伞桌 + 迎宾老球迷灰熊 + 护送告示牌
    const tableGrp = new THREE.Group();
    tableGrp.position.set(0.3, 0, 2.35);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.08, 18), clayMat(0xFAF3E6, 0.85));
    top.position.y = 0.68;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.68, 10), clayMat(0x8A6A52, 0.86));
    leg.position.y = 0.34;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 8), clayMat(0x6E665F, 0.8));
    pole.position.y = 0.95;
    const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.48, 18), clayMat(0xE0675A, 0.84));
    umbrella.position.y = 1.98;
    tableGrp.add(top, leg, pole, umbrella);

    const host = makeMiniCritter('greybear', 0x3554A8, 0.95);
    host.position.set(-1.3, 0, 0.1);
    host.rotation.y = 0.55;
    tableGrp.add(host);

    const board = makeSignBoard(['6.24 护送回国', '7.25 苏州 2034杯亮相'], {
      w: 1.55, h: 0.68, postH: 0.45, border: '#D9584D', fs: 28, fs2: 20,
    });
    board.position.set(1.5, 0, 0.2);
    board.rotation.y = -0.35;
    tableGrp.add(board);

    this.house.add(this.anim.reg(tableGrp, 0.34, 0.44, 'pop'));

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 2.8, 3.8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.set(0, 1.3, 0.8);
    this.house.add(hit);
    this.clickables.push(hit);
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
    sfx.pop?.(2);
    getStoryDialogueUI().showDialogue({
      speaker: '罗马中餐馆 · 奖杯驿站',
      speakerColor: '#C9584D',
      html: '2026 年 6 月意大利 Sigismondi 杯夺冠后，老球迷王少林、赖嘉义请全队在罗马中餐馆吃大餐，12 面五星红旗把这里变成异国主场；6 月 24 日奖杯由旅意华侨包芳芳护送回国，7 月 25 日亮相苏州 2034 杯！',
      hint: '点击继续探索 ▼',
    });
    return true;
  }

  update(dt) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    this.syncColliders(this.state === 'building' || this.state === 'ready');
    this.anim.step(dt, (i) => sfx.clack?.(i));
    this.lanterns.forEach((l, i) => {
      l.rotation.z = Math.sin(this.time * 2.2 + i) * 0.08;
    });
    return null;
  }
}
