// ============================================================================
// 入园站 · 十周年欢迎拱门、签到票亭、双检票闸机与导览路牌（entranceScene.js）
// 拆件移植自 12.7替换模型/南部入口/south_gate_entrance.html：
//   - 内部一次性 × SCALE_SPEC.IMPORT_110_TO_125 (1.25 / 1.10) 归一化对齐 1.25u 主角身高
//   - 外部挂载 scale === 1.0，局部原点 (0,0,0)，正面朝 +Z
//   - 建筑布置在北侧/后方 (-Z) 作背景，正前方 (+Z) 完全留空给 6u×4.5u 五选一选人广场
//   - 彻底去除原 HTML 的 26×20 大矩形底板、renderer/camera 与遮挡围栏
// ============================================================================
import * as THREE from 'three';
import {
  SCALE_SPEC, clayMat, roundedBoxGeo, makeSignTex, makeSignBoard,
  makeCrayonPadSprite, makePortalArrow, CartridgeAnimator, registerGrowSteps,
} from './clayHelpers.js';
import { canvasTexture, FONT } from '../textures.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';
import { playerStore } from '../services/playerStore.js';

const PAL = {
  cream: 0xF4EBD8,
  creamWhite: 0xFBF5E9,
  wood: 0xC9A27A,
  woodDark: 0xA98260,
  woodLight: 0xDDBF98,
  brick: 0xC27460,
  coral: 0xE59482,
  butter: 0xF3D58C,
  blueSoft: 0x8AA5CF,
  navy: 0x5D6F96,
  mint: 0xA9D2C1,
  pink: 0xF2BCB2,
  lilac: 0xC4B5DC,
  leaf: 0x9DBB8D,
  sage: 0xB2C8A2,
  dark: 0x5A4638,
};

function makeStarGeo(ro, ri, depth = 0.06) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? ri : ro;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.45,
    bevelSize: Math.min(ri * 0.3, 0.035),
    bevelSegments: 2,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

function makeBallEmblemTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FBF5E9';
  ctx.beginPath(); ctx.arc(128, 128, 118, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#E59482'; ctx.lineWidth = 12; ctx.stroke();
  ctx.fillStyle = '#5D6F96';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const x = 128 + Math.cos(a) * 34;
    const y = 128 + Math.sin(a) * 34;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5D6F96'; ctx.lineWidth = 7;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 34, 128 + Math.sin(a) * 34);
    ctx.lineTo(128 + Math.cos(a) * 78, 128 + Math.sin(a) * 78);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvasTexture(c);
}

function makeStripeAwningTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#FBF5E9' : '#E59482';
    ctx.fillRect(i * 32, 0, 32, 64);
  }
  return canvasTexture(c);
}

function makeScanTex(ok = false) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = ok ? '#CFE8D6' : '#E4EEF2';
  ctx.beginPath(); ctx.roundRect(4, 4, 248, 184, 30); ctx.fill();
  ctx.textAlign = 'center';
  if (ok) {
    ctx.strokeStyle = '#5E9A74'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(86, 78); ctx.lineTo(116, 108); ctx.lineTo(172, 52); ctx.stroke();
    ctx.fillStyle = '#4F7F62'; ctx.font = `800 32px ${FONT}`;
    ctx.fillText('欢迎入园', 128, 154);
  } else {
    ctx.fillStyle = '#F3D58C'; ctx.beginPath(); ctx.roundRect(70, 38, 116, 66, 12); ctx.fill();
    ctx.fillStyle = '#E59482'; ctx.beginPath(); ctx.roundRect(70, 38, 30, 66, 10); ctx.fill();
    ctx.fillStyle = '#5D6F96'; ctx.font = `800 28px ${FONT}`;
    ctx.fillText('请扫十周年票', 128, 152);
  }
  return canvasTexture(c);
}

function makeTicketTex() {
  const c = document.createElement('canvas');
  c.width = 160; c.height = 90;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFF7E6'; ctx.beginPath(); ctx.roundRect(2, 2, 156, 86, 12); ctx.fill();
  ctx.fillStyle = '#E58C78'; ctx.beginPath(); ctx.roundRect(2, 2, 46, 86, 10); ctx.fill();
  ctx.setLineDash([5, 5]); ctx.strokeStyle = '#E2C9A6'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(54, 10); ctx.lineTo(54, 80); ctx.stroke();
  ctx.fillStyle = '#5A4638'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 28px ${FONT}`; ctx.fillText('10TH', 104, 34);
  ctx.font = `700 16px ${FONT}`; ctx.fillText('纪念票', 104, 62);
  ctx.fillStyle = '#FFF7E6'; ctx.font = `900 22px ${FONT}`; ctx.fillText('★', 24, 45);
  return canvasTexture(c);
}

function addFlower(parent, x, y, z, colHex = 0xF7E3A1, s = 1) {
  const petal = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 6), clayMat(colHex, 0.84));
  petal.scale.set(s, 0.5 * s, s);
  petal.position.set(x, y, z);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), clayMat(0xE9A85C, 0.82));
  core.position.set(x, y + 0.02 * s, z);
  parent.add(petal, core);
}

function springStep(st, target, k, damp, dt) {
  st.v += ((target - st.x) * k - st.v * damp) * dt;
  st.x += st.v * dt;
  return st.x;
}

export class EntranceScene {
  constructor(scene, world, cx = -8.8, cz = 21.8, {
    rotDeg = 26, scale = 1.0, buildSpeed = 1.0, onOpenStarterPicker = null,
  } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.onOpenStarterPicker = onOpenStarterPicker;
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
    this.turnstiles = [];
    this.archBulbA = null;
    this.archBulbB = null;
    this.archStar = null;
    this.ticketStrip = null;
    this.signWobble = { x: 0, v: 0 };
    this.signArrowTop = null;
    this.signArrowBot = null;
    this.signDisc = null;
    this.serialPlateFace = null;

    // 两侧立柱碰撞圈（对齐归一化后的拱门柱位置）
    const S = SCALE_SPEC.IMPORT_110_TO_125;
    this.colliders = [
      { x: cx, z: cz, r: 0.62, lx: -2.42 * S, lz: -1.28 * S },
      { x: cx, z: cz, r: 0.62, lx: 2.42 * S, lz: -1.28 * S },
      { x: cx, z: cz, r: 1.05, lx: -3.20 * S, lz: -0.22 * S },
    ];
    this.colliders.forEach((c) => world?.circles?.push(c));
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, 3.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.35 * this.scale, this.cz);
  }

  /** 将局部坐标转到世界坐标（供 5 选 1 选人广场定位复用） */
  localToWorld(lx, ly, lz) {
    const v = new THREE.Vector3(lx * this.scale, ly * this.scale, lz * this.scale)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    v.x += this.cx;
    v.z += this.cz;
    return v;
  }

  syncColliders(enabled) {
    this.colliders.forEach((c) => {
      const wp = new THREE.Vector3(c.lx * this.scale, 0, c.lz * this.scale)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
      c.x = this.cx + wp.x;
      c.z = this.cz + wp.z;
      c.enabled = enabled;
    });
  }

  buildWelcomeArch(ballTex) {
    const g = new THREE.Group();
    g.name = 'WelcomeArch10th';
    const span = 2.42;
    const baseH = 2.12;

    for (const s of [-1, 1]) {
      const x = s * span;
      const foot = new THREE.Mesh(roundedBoxGeo(1.02, 0.30, 1.02, 0.11), clayMat(PAL.brick, 0.86));
      foot.position.set(x, 0.15, 0);
      const col = new THREE.Mesh(roundedBoxGeo(0.78, 1.88, 0.78, 0.18), clayMat(PAL.cream, 0.85));
      col.position.set(x, 1.24, 0);
      const band1 = new THREE.Mesh(roundedBoxGeo(0.84, 0.16, 0.84, 0.06), clayMat(PAL.coral, 0.84));
      band1.position.set(x, 0.62, 0);
      const band2 = new THREE.Mesh(roundedBoxGeo(0.84, 0.14, 0.84, 0.05), clayMat(PAL.blueSoft, 0.84));
      band2.position.set(x, 1.78, 0);
      const cap = new THREE.Mesh(roundedBoxGeo(0.88, 0.14, 0.88, 0.05), clayMat(PAL.butter, 0.82));
      cap.position.set(x, 2.14, 0);
      const emblem = new THREE.Mesh(
        new THREE.PlaneGeometry(0.46, 0.46),
        new THREE.MeshBasicMaterial({ map: ballTex, transparent: true, alphaTest: 0.1, toneMapped: false })
      );
      emblem.position.set(x, 1.22, 0.405);
      g.add(foot, col, band1, band2, cap, emblem);
    }

    // 柔蓝拱形主梁
    const pts = [new THREE.Vector3(span, 1.92, 0)];
    for (let i = 0; i <= 24; i++) {
      const a = (Math.PI * i) / 24;
      pts.push(new THREE.Vector3(span * Math.cos(a), baseH + 1.12 * Math.sin(a), 0));
    }
    pts.push(new THREE.Vector3(-span, 1.92, 0));
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.32, 16), clayMat(0x86A2CC, 0.84));
    g.add(tube);

    // 暖黄交替小彩灯
    this.archBulbA = new THREE.MeshStandardMaterial({
      color: 0xFFF3D2, emissive: 0xFFD27A, emissiveIntensity: 0.85, roughness: 0.65,
    });
    this.archBulbB = this.archBulbA.clone();
    const bulbGeo = new THREE.SphereGeometry(0.058, 10, 8);
    for (let i = 1; i < 16; i++) {
      const a = (Math.PI * i) / 16;
      const b = new THREE.Mesh(bulbGeo, i % 2 ? this.archBulbA : this.archBulbB);
      b.position.set(span * Math.cos(a), baseH + 1.12 * Math.sin(a), 0.31);
      b.castShadow = false;
      g.add(b);
    }

    // 中央十周年主招牌（严格同步十周年 / 10TH ANNIVERSARY）
    const frameOut = new THREE.Mesh(roundedBoxGeo(3.64, 0.92, 0.16, 0.16), clayMat(PAL.coral, 0.84));
    frameOut.position.set(0, 2.82, 0.28);
    const frameIn = new THREE.Mesh(roundedBoxGeo(3.42, 0.74, 0.12, 0.12), clayMat(PAL.cream, 0.85));
    frameIn.position.set(0, 2.82, 0.34);
    const signTex = makeSignTex(['中国足球小将 · 十周年探索乐园', 'WELCOME TO 10TH ANNIVERSARY PARK'], {
      w: 1024, h: 204, bg: '#F4EBD8', fg: '#5A4638', fg2: '#C86D5A', border: '#E59482', fs: 58, fs2: 28, radius: 42,
    });
    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.26, 0.64),
      new THREE.MeshBasicMaterial({ map: signTex, transparent: true, alphaTest: 0.05, toneMapped: false })
    );
    signFace.position.set(0, 2.82, 0.41);
    const signBack = signFace.clone();
    signBack.position.z = 0.19;
    signBack.rotation.y = Math.PI;
    g.add(frameOut, frameIn, signFace, signBack);

    this.archStar = new THREE.Mesh(
      makeStarGeo(0.28, 0.13, 0.09),
      new THREE.MeshStandardMaterial({ color: 0xF3D58A, emissive: 0xFFC94D, emissiveIntensity: 0.28, roughness: 0.72 })
    );
    this.archStar.position.set(0, 3.44, 0.30);
    g.add(this.archStar);

    for (const s of [-1, 1]) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), clayMat(PAL.butter, 0.82));
      dot.position.set(s * 1.80, 2.82, 0.34);
      g.add(dot);
    }
    return g;
  }

  buildTurnstile(side, scanIdleTex, scanOkTex) {
    const g = new THREE.Group();
    g.name = side < 0 ? 'Turnstile_L' : 'Turnstile_R';

    const plinth = new THREE.Mesh(roundedBoxGeo(0.60, 0.08, 0.96, 0.03), clayMat(0xD9CDB5, 0.88));
    plinth.position.y = 0.04;
    const body = new THREE.Mesh(roundedBoxGeo(0.42, 0.84, 0.86, 0.12), clayMat(PAL.creamWhite, 0.85));
    body.position.y = 0.50;
    const band = new THREE.Mesh(roundedBoxGeo(0.44, 0.12, 0.88, 0.05), clayMat(PAL.blueSoft, 0.84));
    band.position.y = 0.58;
    const topCap = new THREE.Mesh(roundedBoxGeo(0.48, 0.10, 0.92, 0.04), clayMat(PAL.blueSoft, 0.84));
    topCap.position.y = 0.95;
    const slot = new THREE.Mesh(roundedBoxGeo(0.20, 0.035, 0.02, 0.01), clayMat(PAL.dark, 0.75));
    slot.position.set(0, 0.78, 0.44);
    g.add(plinth, body, band, topCap, slot);

    const scrMat = new THREE.MeshBasicMaterial({ map: scanIdleTex, toneMapped: false });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.24), scrMat);
    scr.position.set(0, 1.01, 0.18);
    scr.rotation.x = -Math.PI / 2 + 0.38;
    g.add(scr);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.24, 10), clayMat(PAL.butter, 0.80));
    stem.position.set(0, 1.12, -0.26);
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xF3D58A, emissive: 0xFFC94D, emissiveIntensity: 0.10, roughness: 0.78,
    });
    const star = new THREE.Mesh(makeStarGeo(0.14, 0.065, 0.05), starMat);
    star.position.set(0, 1.34, -0.26);
    g.add(stem, star);

    // 弹性翻板检票闸杆
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.22, 0.72, 0.06);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 14), clayMat(PAL.butter, 0.80));
    hub.rotation.z = Math.PI / 2;
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.80, 5, 12), clayMat(PAL.coral, 0.84));
    bar.rotation.z = Math.PI / 2;
    bar.position.x = side * 0.48;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), clayMat(PAL.butter, 0.80));
    tip.position.x = side * 0.92;
    armPivot.add(hub, bar, tip);
    g.add(armPivot);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, 1.15), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(side * 0.35, 0.72, 0);
    hit.userData.entranceAction = 'turnstile';
    g.add(hit);
    this.clickables.push(hit);

    const ts = {
      group: g,
      side,
      armPivot,
      star,
      starMat,
      scrMat,
      scanIdleTex,
      scanOkTex,
      ang: { x: 0, v: 0 },
      open: false,
      timer: 0,
      pop: 0,
      triggerOpen() {
        if (!this.open) {
          this.ang.v += this.side * 9.5;
          this.pop = 1;
          this.scrMat.map = this.scanOkTex;
          this.scrMat.needsUpdate = true;
          sfx.pop?.(2);
        }
        this.open = true;
        this.timer = 2.6;
      },
    };
    hit.userData.turnstileRef = ts;
    this.turnstiles.push(ts);
    return g;
  }

  buildCheckInKiosk(stripeTex, ticketTex) {
    const g = new THREE.Group();
    g.name = 'CheckInKiosk10th';

    const base = new THREE.Mesh(roundedBoxGeo(2.05, 0.14, 1.55, 0.05), clayMat(PAL.woodDark, 0.88));
    base.position.set(0, 0.07, 0.05);
    const backWall = new THREE.Mesh(roundedBoxGeo(1.88, 2.38, 0.15, 0.06), clayMat(PAL.woodLight, 0.86));
    backWall.position.set(0, 1.32, -0.58);
    const counter = new THREE.Mesh(roundedBoxGeo(1.82, 0.90, 0.64, 0.08), clayMat(PAL.wood, 0.86));
    counter.position.set(0, 0.58, 0.44);
    const counterTop = new THREE.Mesh(roundedBoxGeo(1.98, 0.08, 0.78, 0.04), clayMat(PAL.woodLight, 0.85));
    counterTop.position.set(0, 1.06, 0.44);
    g.add(base, backWall, counter, counterTop);

    const frontTex = makeSignTex(['十周年 · 签到 CHECK-IN'], {
      w: 512, h: 108, bg: '#F6E2B0', fg: '#5A4638', border: '#E59482', fs: 38, radius: 18,
    });
    const frontFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.24, 0.25),
      new THREE.MeshBasicMaterial({ map: frontTex, transparent: true, alphaTest: 0.05, toneMapped: false })
    );
    frontFace.position.set(0, 0.72, 0.78);
    g.add(frontFace);

    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.062, 2.16, 12), clayMat(PAL.creamWhite, 0.84));
      p.position.set(s * 0.92, 1.22, 0.84);
      g.add(p);
    }

    // 条纹遮阳蓬与波浪帘
    const awning = new THREE.Mesh(
      roundedBoxGeo(2.34, 0.10, 1.62, 0.04),
      new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.86, metalness: 0 })
    );
    awning.position.set(0, 2.42, 0.18);
    awning.rotation.x = 0.20;
    g.add(awning);

    const halfDiscGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.045, 14, 1, false, -Math.PI / 2, Math.PI);
    halfDiscGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 10; i++) {
      const sc = new THREE.Mesh(halfDiscGeo, clayMat(i % 2 ? PAL.creamWhite : PAL.coral, 0.84));
      sc.position.set(-1.04 + i * 0.23, 2.24, 0.96);
      g.add(sc);
    }

    // 顶牌：十周年 · 领票签到
    const roofBoard = new THREE.Mesh(roundedBoxGeo(1.74, 0.48, 0.11, 0.08), clayMat(PAL.butter, 0.84));
    roofBoard.position.set(0, 2.82, -0.52);
    const roofTex = makeSignTex(['十周年 · 领票签到'], {
      w: 512, h: 132, bg: '#F3D58C', fg: '#5A4638', border: '#E59482', fs: 50, radius: 22,
    });
    const roofFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.60, 0.40),
      new THREE.MeshBasicMaterial({ map: roofTex, transparent: true, alphaTest: 0.05, toneMapped: false })
    );
    roofFace.position.set(0, 2.82, -0.46);
    const topStar = new THREE.Mesh(makeStarGeo(0.13, 0.06, 0.04), clayMat(PAL.coral, 0.82));
    topStar.position.set(0.94, 3.04, -0.50);
    g.add(roofBoard, roofFace, topStar);

    // 悬挂专属编号牌
    const serialText = playerStore?.profile?.serialNo || 'NO.001024';
    const noBoard = new THREE.Mesh(roundedBoxGeo(0.94, 0.28, 0.045, 0.04), clayMat(PAL.creamWhite, 0.84));
    noBoard.position.set(0, 1.88, 0.86);
    const noTex = makeSignTex([serialText], {
      w: 384, h: 112, bg: '#FBF5E9', fg: '#C2604F', border: '#E59482', fs: 54, radius: 18,
    });
    this.serialPlateFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.23),
      new THREE.MeshBasicMaterial({ map: noTex, transparent: true, alphaTest: 0.05, toneMapped: false })
    );
    this.serialPlateFace.position.set(0, 1.88, 0.89);
    g.add(noBoard, this.serialPlateFace);

    // 柜台票根机 + 纪念票
    const printer = new THREE.Mesh(roundedBoxGeo(0.42, 0.36, 0.32, 0.08), clayMat(PAL.coral, 0.84));
    printer.position.set(0.46, 1.28, 0.48);
    this.ticketStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.20, 0.11),
      new THREE.MeshBasicMaterial({ map: ticketTex, side: THREE.DoubleSide, transparent: true, alphaTest: 0.1, toneMapped: false })
    );
    this.ticketStrip.position.set(0.46, 1.18, 0.68);
    this.ticketStrip.rotation.x = -0.85;
    g.add(printer, this.ticketStrip);

    // 盆栽点缀
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.28, 12), clayMat(PAL.brick, 0.86));
    pot.position.set(-1.16, 0.14, 0.52);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), clayMat(PAL.leaf, 0.86));
    bush.position.set(-1.16, 0.44, 0.52);
    g.add(pot, bush);
    addFlower(g, -1.10, 0.68, 0.60, PAL.pink);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.9, 1.8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, 1.45, 0.1);
    hit.userData.entranceAction = 'checkin';
    g.add(hit);
    this.clickables.push(hit);
    return g;
  }

  buildDirectionSign() {
    const g = new THREE.Group();
    g.name = 'DirectionSignpost10th';

    const base = new THREE.Mesh(roundedBoxGeo(0.48, 0.16, 0.48, 0.06), clayMat(PAL.woodDark, 0.88));
    base.position.y = 0.08;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 2.22, 12), clayMat(PAL.wood, 0.86));
    post.position.y = 1.18;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), clayMat(PAL.butter, 0.82));
    finial.position.y = 2.34;
    g.add(base, post, finial);

    const makeArrow = (label, colHex, y, rotY) => {
      const ag = new THREE.Group();
      ag.position.y = y;
      ag.rotation.y = rotY;
      const body = new THREE.Mesh(roundedBoxGeo(1.42, 0.38, 0.09, 0.04), clayMat(colHex, 0.84));
      body.position.x = 0.42;
      const tex = makeSignTex([label], {
        w: 448, h: 112, bg: colHex === PAL.butter ? '#F3D58C' : '#A9CDB9', fg: '#46372C', border: '#FFF8EB', fs: 38, radius: 18,
      });
      const f1 = new THREE.Mesh(
        new THREE.PlaneGeometry(1.30, 0.31),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, toneMapped: false })
      );
      f1.position.set(0.42, 0, 0.052);
      const f2 = f1.clone();
      f2.position.z = -0.052;
      f2.rotation.y = Math.PI;
      ag.add(body, f1, f2);
      return ag;
    };

    this.signArrowTop = makeArrow('直行 ↑ 星光抽卡广场', PAL.butter, 1.88, Math.PI * 0.42);
    this.signArrowBot = makeArrow('左转 ← 2017远征站', 0xA9CDB9, 1.38, Math.PI * 0.88);
    g.add(this.signArrowTop, this.signArrowBot);

    this.signDisc = new THREE.Group();
    this.signDisc.position.set(0, 0.82, 0);
    this.signDisc.rotation.y = -0.35;
    const discMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 20), clayMat(PAL.coral, 0.84));
    discMesh.rotation.x = Math.PI / 2;
    const discTex = makeSignTex(['南门', 'SOUTH GATE'], {
      w: 220, h: 220, bg: '#E59482', fg: '#FFFDF8', fg2: '#FFF3D2', border: '#FBF5E9', fs: 54, fs2: 24, radius: 96,
    });
    const df1 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.46),
      new THREE.MeshBasicMaterial({ map: discTex, transparent: true, alphaTest: 0.05, toneMapped: false })
    );
    df1.position.z = 0.036;
    const df2 = df1.clone();
    df2.position.z = -0.036;
    df2.rotation.y = Math.PI;
    this.signDisc.add(discMesh, df1, df2);
    g.add(this.signDisc);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      addFlower(g, Math.cos(a) * 0.34, 0.11, Math.sin(a) * 0.34, [PAL.pink, 0xF7E3A1, PAL.lilac, PAL.creamWhite, PAL.coral][i]);
    }

    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.5, 1.4), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, 1.25, 0);
    hit.userData.entranceAction = 'guide';
    g.add(hit);
    this.clickables.push(hit);
    return g;
  }

  async init() {
    this.root.add(makeCrayonPadSprite(4.4, '#EFE6D2', 121));
    this.portalArrow = makePortalArrow(1.25);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.4, 2.2, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.0;
    this.root.add(this.portalHit);

    // 统一在内部执行 × SCALE_SPEC.IMPORT_110_TO_125 (1.136) 归一化，使外部挂载 scale === 1.0
    const S = SCALE_SPEC.IMPORT_110_TO_125;
    const normalizedRoot = new THREE.Group();
    normalizedRoot.scale.setScalar(S);
    this.house.add(normalizedRoot);

    const ballTex = makeBallEmblemTex();
    const stripeTex = makeStripeAwningTex();
    const scanIdleTex = makeScanTex(false);
    const scanOkTex = makeScanTex(true);
    const ticketTex = makeTicketTex();

    // 1. 北侧背景：十周年欢迎拱门（z = -1.28，正前方 +Z 完全留空给 5 位初始小将！）
    const arch = this.buildWelcomeArch(ballTex);
    arch.position.set(0, 0, -1.28);
    arch.userData.growStep = 0;
    arch.userData.growMode = 'rise';
    normalizedRoot.add(arch);

    // 2. 拱门下方：双检票闸机 + 中央花箱分隔柱（z = -1.28）
    const tsL = this.buildTurnstile(-1, scanIdleTex, scanOkTex);
    tsL.position.set(-0.92, 0, -1.28);
    tsL.userData.growStep = 1;
    normalizedRoot.add(tsL);

    const tsR = this.buildTurnstile(1, scanIdleTex, scanOkTex);
    tsR.position.set(0.92, 0, -1.28);
    tsR.userData.growStep = 1;
    normalizedRoot.add(tsR);

    const centerPlanter = new THREE.Group();
    centerPlanter.position.set(0, 0, -1.28);
    const pBox = new THREE.Mesh(roundedBoxGeo(0.56, 0.50, 0.84, 0.10), clayMat(PAL.woodLight, 0.86));
    pBox.position.y = 0.25;
    const pBushA = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), clayMat(PAL.leaf, 0.86));
    pBushA.scale.set(1.05, 0.88, 1.12);
    pBushA.position.set(0, 0.62, 0.08);
    const pBushB = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), clayMat(PAL.sage, 0.86));
    pBushB.position.set(0.04, 0.58, -0.22);
    centerPlanter.add(pBox, pBushA, pBushB);
    addFlower(centerPlanter, -0.09, 0.82, 0.18, PAL.pink);
    addFlower(centerPlanter, 0.11, 0.78, 0.02, 0xF7E3A1);
    centerPlanter.userData.growStep = 1;
    normalizedRoot.add(centerPlanter);

    // 3. 左翼侧后方：十周年签到票亭（不挡选人广场）
    const kiosk = this.buildCheckInKiosk(stripeTex, ticketTex);
    kiosk.position.set(-2.78, 0, -0.25);
    kiosk.rotation.y = 0.36;
    kiosk.userData.growStep = 2;
    kiosk.userData.growMode = 'pop';
    normalizedRoot.add(kiosk);

    // 4. 右翼侧后方：南门导览路牌
    const dirSign = this.buildDirectionSign();
    dirSign.position.set(2.68, 0, -0.35);
    dirSign.rotation.y = -0.26;
    dirSign.userData.growStep = 2;
    dirSign.userData.growMode = 'rise';
    normalizedRoot.add(dirSign);

    // 5. 右翼前侧小巧牌：「更换初始小将」（错开导览路牌圆盘，点击可随时重进 5 选 1）
    const switchBoard = makeSignBoard(['更换初始小将', '点此重选搭档 ★'], {
      w: 1.42, h: 0.60, postH: 0.42, bg: '#FFF7E4', fg: '#C94D40', fg2: '#5D6F96', border: '#E59482', fs: 28, fs2: 20,
    });
    switchBoard.position.set(2.90, 0, 1.50);
    switchBoard.rotation.y = -0.40;
    switchBoard.userData.growStep = 3;
    switchBoard.userData.growMode = 'pop';
    normalizedRoot.add(switchBoard);

    const switchHit = new THREE.Mesh(
      new THREE.BoxGeometry(1.60, 1.35, 0.85),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    switchHit.position.set(2.90, 0.68, 1.50);
    switchHit.userData.entranceAction = 'starter_picker';
    normalizedRoot.add(switchHit);
    this.clickables.push(switchHit);

    // 按 userData.growStep 统一注册至现有 CartridgeAnimator
    registerGrowSteps(this.anim, normalizedRoot, { stepInterval: 0.11, landmarkMaxStep: 1 });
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

  handleClick(obj) {
    if (this.state === 'dormant') {
      this.triggerBuild();
      return true;
    }
    const act = obj?.userData?.entranceAction;
    if (act === 'turnstile') {
      obj.userData.turnstileRef?.triggerOpen?.();
      this.turnstiles.forEach((t) => t.triggerOpen());
      return true;
    }
    if (act === 'starter_picker') {
      sfx.boing?.(2);
      this.onOpenStarterPicker?.();
      return true;
    }
    if (act === 'checkin') {
      sfx.pop?.(2);
      playerStore.ensureSerialNumber().then((serial) => {
        if (this.serialPlateFace) {
          this.serialPlateFace.material.map = makeSignTex([serial], {
            w: 384, h: 112, bg: '#FBF5E9', fg: '#C2604F', border: '#E59482', fs: 54, radius: 18,
          });
          this.serialPlateFace.material.needsUpdate = true;
        }
        getStoryDialogueUI().showDialogue({
          speaker: '十周年南门签到票亭',
          speakerColor: '#C2604F',
          html: `滴！签到成功！你的专属十周年纪念编号为 <b>${serial}</b>。<br/>前方穿过双检票闸机即可直达<b>星光抽卡广场</b>与<b>环园远征小火车</b>！`,
          hint: '点击继续游园 ▼',
        });
      });
      return true;
    }
    if (act === 'guide') {
      this.signWobble.v += 4.2;
      sfx.pop?.(2);
      getStoryDialogueUI().showDialogue({
        speaker: '南门导览员 · 十周年探索乐园',
        speakerColor: '#D95448',
        html: '欢迎来到<b>中国足球小将十周年探索乐园</b>！<br/>直行进入<b>星光广场</b>可射门抽真球星卡；西侧是<b>2034 杯成长看台</b>；北环<b>十年远征列车</b>串联 2017–2026 全部高光里程碑！',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    return false;
  }

  update(dt, activeChar = null) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    this.syncColliders(this.state === 'building' || this.state === 'ready');
    this.anim.step(dt, (i) => sfx.pop?.(i));

    // 拱门彩灯交替呼吸 & 星星轻转
    if (this.archBulbA && this.archBulbB) {
      const k = (Math.sin(this.time * 3.0) + 1) * 0.5;
      this.archBulbA.emissiveIntensity = 0.45 + k * 0.65;
      this.archBulbB.emissiveIntensity = 1.10 - k * 0.65;
    }
    if (this.archStar) {
      this.archStar.rotation.y = Math.sin(this.time * 1.15) * 0.35;
    }
    if (this.ticketStrip) {
      this.ticketStrip.rotation.x = -0.85 + Math.sin(this.time * 3.0) * 0.08;
    }

    // 导览路牌弹性晃动
    const wobA = springStep(this.signWobble, 0, 90, 4.2, dt);
    if (this.signArrowTop) this.signArrowTop.rotation.z = wobA * 0.14;
    if (this.signArrowBot) this.signArrowBot.rotation.z = -wobA * 0.11;
    if (this.signDisc) this.signDisc.rotation.y = -0.35 + wobA * 0.55;

    // 角色靠近双检票闸机自动感应开闸放行
    if (activeChar?.position && this.state === 'ready') {
      const gateCenter = this.localToWorld(0, 0, -1.28 * SCALE_SPEC.IMPORT_110_TO_125);
      if (Math.hypot(activeChar.position.x - gateCenter.x, activeChar.position.z - gateCenter.z) < 2.25) {
        this.turnstiles.forEach((t) => {
          if (!t.open) t.triggerOpen();
          else t.timer = Math.max(t.timer, 1.2);
        });
      }
    }

    // 更新双检票闸机翻板与星星脉冲
    for (const ts of this.turnstiles) {
      if (ts.open) {
        ts.timer -= dt;
        if (ts.timer <= 0) {
          ts.open = false;
          ts.scrMat.map = ts.scanIdleTex;
          ts.scrMat.needsUpdate = true;
        }
      }
      ts.armPivot.rotation.z = springStep(ts.ang, ts.open ? ts.side * 1.36 : 0, 165, 8.5, dt);
      ts.starMat.emissiveIntensity += ((ts.open ? 1.4 : 0.10) - ts.starMat.emissiveIntensity) * Math.min(1, dt * 8);
      ts.pop = Math.max(0, ts.pop - dt * 2.2);
      ts.star.scale.setScalar(1 + Math.sin(ts.pop * Math.PI * 3) * ts.pop * 0.42);
      ts.star.rotation.y += dt * (ts.open ? 4.8 : 0.6);
    }

    return null;
  }
}
