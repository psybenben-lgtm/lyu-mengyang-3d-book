// ============================================================================
// 全民共创 · 造梦空间 × 军工文创露营地（dreamSpaceScene.js）
// 拆件融合自 12.7 军工联名参考：
//   - 彻底去除 11.8×11.8 方形大底板与面向主路的封闭硬围栏！自然落于 districtGrounds 暖沙软垫
//   - 左后：迷彩掀起式露营大帐篷；左前：原木衣架与军工展示箱（4 件可点击 360° 预览文创单品）
//   - 右后：全民共创积木沙盘桌（点击随机拼搭 4 套球迷微缩展位）
//   - 右前：队史线索投稿复古小邮箱（红旗立起 + 封蜡信件飞入）+ 纸飞机飞往北环 2020–2022 空白站台
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignTex, makeCrayonPadSprite, makePortalArrow,
  CartridgeAnimator, registerGrowSteps,
} from './clayHelpers.js';
import {
  buildGlampingTentProp, buildMerchDisplaySetProp,
  buildBlockSandboxTableProp, buildHistoryMailboxProp,
} from './dream/dreamProps.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

function buildCampVendingProp() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(roundedBoxGeo(0.94, 1.56, 0.72, 0.08), clayMat(0x5E7454, 0.85));
  body.position.y = 0.78;
  body.castShadow = true;
  const trim = new THREE.Mesh(roundedBoxGeo(1.00, 0.16, 0.78, 0.05), clayMat(0xE8DEC8, 0.84));
  trim.position.y = 1.56;
  const win = new THREE.Mesh(roundedBoxGeo(0.68, 0.74, 0.04, 0.03), clayMat(0xFFF6DE, 0.55));
  win.position.set(0, 1.02, 0.36);
  const canColors = [0xDC6B56, 0xF2C866, 0x6AA88D, 0x76B4E8];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 8), clayMat(canColors[(r * 3 + c) % 4], 0.80));
      can.position.set(-0.18 + c * 0.18, 1.18 - r * 0.28, 0.36);
      g.add(can);
    }
  }
  const slot = new THREE.Mesh(roundedBoxGeo(0.56, 0.22, 0.05, 0.02), clayMat(0x3B4436, 0.86));
  slot.position.set(0, 0.36, 0.36);
  const signTex = makeSignTex(['军工补给机'], {
    w: 220, h: 72, bg: '#5E7454', fg: '#FFF6DE', border: '#E8DEC8', fs: 34, radius: 12,
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.22), new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false }));
  sign.position.set(0, 1.56, 0.40);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.75, 0.95), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.88;
  hit.userData.dreamAction = 'camp_vending';
  g.add(body, trim, win, slot, sign, hit);
  let fx = 0;
  g.userData.hitMesh = hit;
  g.userData.trigger = () => { fx = 1.0; };
  g.userData.update = (dt) => {
    if (fx > 0) {
      fx = Math.max(0, fx - dt * 1.8);
      const s = 1 + Math.sin(fx * Math.PI) * 0.09;
      g.scale.set(s, 2 - s * 0.92, s);
      if (fx <= 0) g.scale.setScalar(1);
    }
  };
  return g;
}

function buildCampfireCircleProp() {
  const g = new THREE.Group();
  const stoneMat = clayMat(0x9E968B, 0.88);
  const woodMat = clayMat(0x8C5E3C, 0.88);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), stoneMat);
    rock.scale.set(1.2, 0.65, 1.0);
    rock.position.set(Math.cos(a) * 0.44, 0.06, Math.sin(a) * 0.44);
    g.add(rock);
  }
  [-0.55, 0.55].forEach((rot) => {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.66, 8), woodMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = rot;
    log.position.y = 0.08;
    g.add(log);
  });
  const flameOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.54, 10),
    new THREE.MeshStandardMaterial({ color: 0xFF8C42, emissive: 0xFF6B2B, emissiveIntensity: 0.72, roughness: 0.55 })
  );
  flameOuter.position.y = 0.34;
  const flameInner = new THREE.Mesh(
    new THREE.ConeGeometry(0.13, 0.36, 8),
    new THREE.MeshStandardMaterial({ color: 0xFFF2A6, emissive: 0xFFD14A, emissiveIntensity: 0.95, roughness: 0.4 })
  );
  flameInner.position.y = 0.28;
  g.add(flameOuter, flameInner);

  // 两张圆木坐凳（避开中心留足穿行通道）
  [1.15, -1.15].forEach((ang, idx) => {
    const bench = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.92, 10), clayMat(0xC29563, 0.86));
    bench.rotation.z = Math.PI / 2;
    bench.rotation.y = idx === 0 ? 0.52 : -0.52;
    bench.position.set(idx === 0 ? -0.95 : 0.95, 0.14, 0.85);
    bench.castShadow = true;
    g.add(bench);
    void ang;
  });

  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.85, 10), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.42;
  hit.userData.dreamAction = 'campfire';
  g.add(hit);
  g.userData.hitMesh = hit;
  g.userData.update = (_dt, t) => {
    const flick = 1 + Math.sin(t * 7.2) * 0.12 + Math.cos(t * 11.4) * 0.07;
    flameOuter.scale.set(1, flick, 1);
    flameInner.scale.set(1, 0.95 + Math.sin(t * 9.5) * 0.14, 1);
  };
  return g;
}

function buildBayTelescopeProp() {
  const g = new THREE.Group();
  const legMat = clayMat(0x7E6248, 0.86);
  const brassMat = clayMat(0xDEC278, 0.65);
  const tubeMat = clayMat(0x526A58, 0.80);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.95, 8), legMat);
    leg.position.set(Math.cos(a) * 0.18, 0.44, Math.sin(a) * 0.18);
    leg.rotation.z = Math.cos(a) * 0.22;
    leg.rotation.x = -Math.sin(a) * 0.22;
    g.add(leg);
  }
  const head = new THREE.Group();
  head.position.y = 0.92;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.065, 0.78, 12), tubeMat);
  barrel.rotation.x = Math.PI / 2 - 0.16;
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.10, 0.16, 12), brassMat);
  hood.rotation.x = Math.PI / 2 - 0.16;
  hood.position.set(0, 0.06, 0.36);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.085, 12), clayMat(0x9CDCF2, 0.35));
  lens.position.set(0, 0.07, 0.445);
  head.add(barrel, hood, lens);
  g.add(head);

  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.3, 10), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.65;
  hit.userData.dreamAction = 'telescope';
  g.add(hit);
  g.userData.hitMesh = hit;
  g.userData.update = (_dt, t) => {
    head.rotation.y = Math.sin(t * 0.55) * 0.28;
  };
  return g;
}

export class DreamSpaceScene {
  constructor(scene, world, cx = 11.6, cz = 10.6, { rotDeg = -28, scale = 1.0, buildSpeed = 1.0 } = {}) {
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
    this.tent = null;
    this.merchSet = null;
    this.sandbox = null;
    this.mailbox = null;
    this.campVending = null;
    this.campfire = null;
    this.telescope = null;
    this.planes = [];
    this.planeCurve = null;

    this.colliders = [
      { x: cx, z: cz, r: 1.65 * scale, enabled: false, lx: -3.20, lz: -2.20 },
      { x: cx, z: cz, r: 1.30 * scale, enabled: false, lx: 3.10,  lz: -1.80 },
      { x: cx, z: cz, r: 0.72 * scale, enabled: false, lx: 0.20,  lz: -3.10 },
      { x: cx, z: cz, r: 0.62 * scale, enabled: false, lx: -0.20, lz: 0.40 },
    ];
    this.colliders.forEach((c) => world?.circles?.push(c));
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, 4.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.3 * this.scale, this.cz);
  }

  syncColliders(enabled) {
    const radii = [1.65, 1.30, 0.72, 0.62];
    this.colliders.forEach((c, idx) => {
      const wp = new THREE.Vector3(c.lx * this.scale, 0, c.lz * this.scale)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
      c.x = this.cx + wp.x;
      c.z = this.cz + wp.z;
      c.r = (radii[idx] || 1.0) * this.scale;
      c.enabled = enabled;
    });
  }

  async init() {
    // 柔边暖沙蜡笔垫（扩展至 10.8 × 8.6 可步入军工造梦大营地）
    this.root.add(makeCrayonPadSprite(6.6, '#EFE6D2', 606));
    this.portalArrow = makePortalArrow(1.25);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.8, 2.8, 2.2, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.0;
    this.root.add(this.portalHit);

    // 1. 左后：军工文创迷彩露营大帐篷
    this.tent = buildGlampingTentProp();
    this.tent.position.set(-3.20, 0, -2.20);
    this.tent.rotation.y = 0.36;
    this.tent.userData.growStep = 0;
    this.house.add(this.tent);
    this.clickables.push(this.tent.userData.hitMesh);

    // 2. 右后：全民共创积木沙盘拼搭桌
    this.sandbox = buildBlockSandboxTableProp();
    this.sandbox.position.set(3.10, 0, -1.80);
    this.sandbox.rotation.y = -0.32;
    this.sandbox.userData.growStep = 1;
    this.house.add(this.sandbox);
    this.clickables.push(this.sandbox.userData.hitMesh);

    // 3. 左前：原木挂衣架 + 军工展示木箱（球衣 / T恤 / 棒球帽 / 10TH 托特包）
    this.merchSet = buildMerchDisplaySetProp();
    this.merchSet.position.set(-3.30, 0, 2.00);
    this.merchSet.rotation.y = 0.28;
    this.merchSet.userData.growStep = 2;
    this.house.add(this.merchSet);
    this.clickables.push(...this.merchSet.userData.hitMeshes);

    // 4. 右前：队史线索投稿小邮箱
    this.mailbox = buildHistoryMailboxProp();
    this.mailbox.position.set(3.50, 0, 2.30);
    this.mailbox.rotation.y = -0.36;
    this.mailbox.userData.growStep = 3;
    this.house.add(this.mailbox);
    this.clickables.push(this.mailbox.userData.hitMesh);

    // 5. 后侧军工补给机 + 中央营地篝火围坐区 + 东南望海湾单筒望远镜
    this.campVending = buildCampVendingProp();
    this.campVending.position.set(0.20, 0, -3.10);
    this.campVending.userData.growStep = 2;
    this.house.add(this.campVending);
    this.clickables.push(this.campVending.userData.hitMesh);

    this.campfire = buildCampfireCircleProp();
    this.campfire.position.set(-0.20, 0, 0.40);
    this.campfire.userData.growStep = 4;
    this.house.add(this.campfire);
    this.clickables.push(this.campfire.userData.hitMesh);

    this.telescope = buildBayTelescopeProp();
    this.telescope.position.set(3.80, 0, 0.20);
    this.telescope.rotation.y = 1.15;
    this.telescope.userData.growStep = 3;
    this.house.add(this.telescope);
    this.clickables.push(this.telescope.userData.hitMesh);

    // 6. 纸飞机从线索邮箱飞往北环 2020–2022 预留空白站台
    this.planeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(this.cx + 3.2, 1.9, this.cz + 2.0),
      new THREE.Vector3(4.0, 7.2, 4.0),
      new THREE.Vector3(-1.5, 9.6, -12.0),
      new THREE.Vector3(0, 4.0, -28.0),
    ]);
    const pg = new THREE.ConeGeometry(0.24, 0.72, 3);
    pg.rotateX(Math.PI / 2);
    pg.scale(1, 0.28, 1);
    const pMat = clayMat(0xFFFFFF, 0.82);
    for (let k = 0; k < 3; k++) {
      const pm = new THREE.Mesh(pg, pMat);
      pm.visible = false;
      this.scene.add(pm);
      this.planes.push({ mesh: pm, u: k / 3 });
    }

    registerGrowSteps(this.anim, this.house, { stepInterval: 0.085, landmarkMaxStep: 1 });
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

  handleClick(hitObj) {
    if (this.state === 'dormant') {
      this.triggerBuild();
      return true;
    }
    const act = hitObj?.userData?.dreamAction;
    if (act === 'sandbox') {
      const bpName = this.sandbox?.userData?.buildNext?.() || '球迷微缩展位';
      sfx.clack?.(2);
      getStoryDialogueUI().showDialogue({
        speaker: '全民共创 · 积木沙盘拼搭桌',
        speakerColor: '#4E82B4',
        html: `拼搭完成！<b>${bpName}</b> 已落座沙盘！继续点击沙盘桌可随机切换 4 套球迷共创蓝图。`,
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    if (act === 'mailbox') {
      const cnt = this.mailbox?.userData?.sendClue?.() || 13;
      sfx.treasure?.();
      getStoryDialogueUI().showDialogue({
        speaker: '队史线索投稿小邮箱',
        speakerColor: '#C9543D',
        html: `已投递第 <b>${cnt}</b> 封队史线索明信片！纸飞机正载着球迷记忆飞往北环 <b>2020–2022 空白站台</b>补全十年故事。`,
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    if (act === 'merch_item' && hitObj.userData.merchItem) {
      const res = this.merchSet?.userData?.selectItem?.(hitObj.userData.merchItem);
      sfx.pop?.(2);
      if (res?.active) {
        getStoryDialogueUI().showDialogue({
          speaker: `军工文创快闪 · ${res.title}`,
          speakerColor: '#5D7053',
          html: `正在 360° 悬浮展示 <b>${res.title}</b>！点击其他挂架或展示箱单品即可切换预览。`,
          hint: '点击继续漫步 ▼',
        });
      }
      return true;
    }
    if (act === 'camp_vending') {
      this.campVending?.userData?.trigger?.();
      sfx.pop?.(2);
      getStoryDialogueUI().showDialogue({
        speaker: '军工营地文创补给机',
        speakerColor: '#5D7053',
        html: '叮咚！弹出十周年限定饮品与徽章胶囊，逛累了就在营地篝火旁歇脚吧！',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    if (act === 'campfire') {
      sfx.pop?.(1);
      getStoryDialogueUI().showDialogue({
        speaker: '露营篝火圈',
        speakerColor: '#E0675A',
        html: '暖橙篝火映着原木长凳，球迷和老队员们常在这里围坐聊天。',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    if (act === 'telescope') {
      sfx.clack?.(2);
      getStoryDialogueUI().showDialogue({
        speaker: '望海观景镜',
        speakerColor: '#3B7BA8',
        html: '从望远镜可以望向东南外海与灯塔，顺着木栈桥就能前往码头登船出海。',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    if (act === 'tent') {
      this.tent?.userData?.bounce?.();
      sfx.boing?.(1);
      getStoryDialogueUI().showDialogue({
        speaker: '军工文创大帐篷',
        speakerColor: '#5D7053',
        html: '帐篷内收有十周年文创展示架、积木沙盘桌与 2020–2022 队史线索邮箱。',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    sfx.pop?.(2);
    this.tent?.userData?.bounce?.();
    getStoryDialogueUI().showDialogue({
      speaker: '造梦大营地',
      speakerColor: '#4E82B4',
      html: '可点击<b>积木沙盘</b>拼搭球迷作品，或点击<b>文创展架、线索邮箱</b>体验互动。',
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
    this.anim.step(dt, (i) => sfx.clack?.(i));

    this.tent?.userData?.update?.(dt, this.time);
    this.merchSet?.userData?.update?.(dt);
    this.sandbox?.userData?.update?.(dt);
    this.mailbox?.userData?.update?.(dt);
    this.campVending?.userData?.update?.(dt, this.time);
    this.campfire?.userData?.update?.(dt, this.time);
    this.telescope?.userData?.update?.(dt, this.time);

    const showPlanes = this.state === 'ready';
    this.planes.forEach((pl) => {
      pl.mesh.visible = showPlanes;
      if (!showPlanes || !this.planeCurve) return;
      pl.u = (pl.u + dt * 0.085) % 1;
      const p = this.planeCurve.getPointAt(pl.u);
      const nx = this.planeCurve.getPointAt((pl.u + 0.02) % 1);
      pl.mesh.position.copy(p);
      pl.mesh.lookAt(nx);
    });
    return null;
  }
}
