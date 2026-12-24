// ============================================================================
// plazaPerimeterProps.js — 中央抽卡广场外圈轻盈氛围道具 & 慢速软胶飞艇
// 参考 12.7 南部入口 / 12.8 飞艇彩旗节庆细节：
//   - 克制摆放在中央广场四角扇区（避开 4 条主干道辐射口与南门视线锥）
//   - 包含：4 处木条长椅/小躺椅+花丛+10号绿杆暖光路灯、4 道随风飘动拉绳彩旗、
//           4 颗较大 10TH 庆典热气球、1 台可点击自动售货机、1 个可点击复古邮筒、
//           以及 1 艘「中国足球小将 · 10TH」低模哑光飞艇缓慢巡航
// ============================================================================
import * as THREE from 'three';
import { clayMat, roundedBoxGeo, makeSignTex } from './clayHelpers.js';
void roundedBoxGeo;
import { canvasTexture, FONT } from '../textures.js';
import { sfx } from '../audio.js';
import { makeTetheredBalloon } from './parkBalloon.js';
import balloonLabels from '../config/balloonLabels.json';

function makeLamp10Post(lampId = '10') {
  const g = new THREE.Group();
  const poleMat = clayMat(0x526A58, 0.86);
  const goldMat = clayMat(0xDEC278, 0.78);
  const creamMat = clayMat(0xFCF3DF, 0.84);
  const warmMat = new THREE.MeshStandardMaterial({
    color: 0xFFF3C8,
    emissive: 0xFFE699,
    emissiveIntensity: 0.72,
    roughness: 0.45,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.18, 12), poleMat);
  base.position.y = 0.09;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.058, 1.95, 10), poleMat);
  col.position.y = 1.12;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.018, 8, 14), goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.95;

  const badgePlate = new THREE.Mesh(roundedBoxGeo(0.28, 0.34, 0.036, 0.015), poleMat);
  badgePlate.position.set(0.18, 1.56, 0);
  const badgeTex = makeSignTex([lampId], { w: 128, h: 156, bg: '#FFF7E2', fg: '#C95D48', border: '#526A58', fs: 72, radius: 18 });
  const badgeMat = new THREE.MeshBasicMaterial({ map: badgeTex, toneMapped: false });
  const badgeF = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.29), badgeMat);
  badgeF.position.set(0.18, 1.56, 0.021);
  const badgeB = badgeF.clone();
  badgeB.position.z = -0.021;
  badgeB.rotation.y = Math.PI;

  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), warmMat);
  globe.position.y = 2.18;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.14, 14), creamMat);
  cap.position.y = 2.34;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), goldMat);
  finial.position.y = 2.43;

  [base, col].forEach((m) => { m.castShadow = true; });
  g.add(base, col, ring, badgePlate, badgeF, badgeB, globe, cap, finial);
  return g;
}

function makePlazaBenchAndLounger(hasLounger = false) {
  const g = new THREE.Group();
  const frameMat = clayMat(0x526A58, 0.86);
  const woodMat = clayMat(0xDFBA8E, 0.86);
  const cushionMat = clayMat(0xF6C7BC, 0.86);

  // 小木条长椅
  const seat = new THREE.Mesh(roundedBoxGeo(1.18, 0.08, 0.44, 0.03), woodMat);
  seat.position.y = 0.34;
  const back = new THREE.Mesh(roundedBoxGeo(1.18, 0.38, 0.07, 0.03), woodMat);
  back.position.set(0, 0.56, -0.19);
  back.rotation.x = -0.14;
  [-0.48, 0.48].forEach((lx) => {
    const leg = new THREE.Mesh(roundedBoxGeo(0.08, 0.34, 0.40, 0.025), frameMat);
    leg.position.set(lx, 0.17, 0);
    g.add(leg);
  });
  seat.castShadow = true;
  back.castShadow = true;
  g.add(seat, back);

  // 可选小躺椅（放在同角旁侧形成露营休憩感）
  if (hasLounger) {
    const lg = new THREE.Group();
    lg.position.set(1.16, 0, 0.14);
    lg.rotation.y = -0.38;
    const base = new THREE.Mesh(roundedBoxGeo(0.62, 0.08, 1.12, 0.03), woodMat);
    base.position.set(0, 0.22, 0.06);
    const pad = new THREE.Mesh(roundedBoxGeo(0.54, 0.07, 0.72, 0.03), cushionMat);
    pad.position.set(0, 0.28, 0.20);
    const backrest = new THREE.Mesh(roundedBoxGeo(0.54, 0.07, 0.48, 0.03), cushionMat);
    backrest.position.set(0, 0.42, -0.32);
    backrest.rotation.x = -0.58;
    [[-0.24, -0.36], [0.24, -0.36], [-0.24, 0.44], [0.24, 0.44]].forEach(([px, pz]) => {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), frameMat);
      f.position.set(px, 0.11, pz);
      lg.add(f);
    });
    lg.add(base, pad, backrest);
    g.add(lg);
  }
  return g;
}

function makeMiniVendingMachine() {
  const g = new THREE.Group();
  const bodyMat = clayMat(0x9DC3E0, 0.84);
  const creamMat = clayMat(0xFAF3E6, 0.85);
  const trimMat = clayMat(0xE0675A, 0.82);

  const body = new THREE.Mesh(roundedBoxGeo(0.76, 1.24, 0.52, 0.06), bodyMat);
  body.position.y = 0.62;
  body.castShadow = true;

  const crown = new THREE.Mesh(roundedBoxGeo(0.80, 0.14, 0.56, 0.05), trimMat);
  crown.position.y = 1.26;

  // 橱窗与饮品罐小陈列
  const glass = new THREE.Mesh(
    roundedBoxGeo(0.46, 0.58, 0.04, 0.02),
    clayMat(0xE8F3FA, 0.55)
  );
  glass.position.set(-0.06, 0.84, 0.26);

  const canCols = [0xF2B6C6, 0xF3D58C, 0x8CC690, 0x76B4E8];
  const canGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.095, 10);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const can = new THREE.Mesh(canGeo, clayMat(canCols[(row * 3 + col) % canCols.length], 0.80));
      can.position.set(-0.18 + col * 0.12, 0.94 - row * 0.20, 0.24);
      g.add(can);
    }
  }

  const slot = new THREE.Mesh(roundedBoxGeo(0.42, 0.16, 0.05, 0.02), creamMat);
  slot.position.set(-0.06, 0.28, 0.26);

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.16),
    new THREE.MeshBasicMaterial({
      map: makeSignTex(['元气小补给 · 10TH'], { w: 260, h: 72, bg: '#FFF8E4', fg: '#3554A8', border: '#E0675A', fs: 28, radius: 14 }),
      toneMapped: false,
    })
  );
  sign.position.set(0, 1.26, 0.29);

  // 弹出饮料小特效节点
  const hopCan = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.13, 12), clayMat(0xF2C866, 0.80));
  hopCan.position.set(-0.06, 0.30, 0.34);
  hopCan.visible = false;

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.9), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.72;
  hit.userData.plazaAction = 'vending';

  g.add(body, crown, glass, slot, sign, hopCan, hit);
  return { group: g, hit, hopCan };
}

function makeVintageMailbox() {
  const g = new THREE.Group();
  const postMat = clayMat(0x526A58, 0.86);
  const redMat = clayMat(0xD86A5B, 0.84);
  const creamMat = clayMat(0xFCF3DF, 0.85);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.88, 12), postMat);
  post.position.y = 0.44;
  post.castShadow = true;

  const box = new THREE.Mesh(roundedBoxGeo(0.42, 0.46, 0.36, 0.06), redMat);
  box.position.y = 0.96;
  box.castShadow = true;

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.44, 16), redMat);
  cap.rotation.z = Math.PI / 2;
  cap.position.y = 1.18;

  const slotLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.30, 0.14),
    new THREE.MeshBasicMaterial({
      map: makeSignTex(['10TH 梦想信箱'], { w: 200, h: 90, bg: '#FFF7E2', fg: '#C95D48', border: '#D86A5B', fs: 28, radius: 14 }),
      toneMapped: false,
    })
  );
  slotLabel.position.set(0, 0.98, 0.19);

  const postcard = new THREE.Mesh(roundedBoxGeo(0.24, 0.17, 0.025, 0.01), creamMat);
  postcard.position.set(0, 1.10, 0.20);
  postcard.visible = false;

  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.45, 0.75), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.75;
  hit.userData.plazaAction = 'mailbox';

  g.add(post, box, cap, slotLabel, postcard, hit);
  return { group: g, hit, postcard };
}

// 球身、吊篮、系绳和可替换的字牌由 parkBalloon.js 统一创建。

function makeSoftBlimp10() {
  const blimp = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.18, 22, 16), clayMat(0xF7EFE1, 0.84));
  body.scale.set(2.15, 0.96, 1.0);
  body.castShadow = true;

  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.19, 1.19, 0.42, 22, 1, true), clayMat(0xE57A67, 0.82));
  stripe.rotation.z = Math.PI / 2;

  const bannerTex = (() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FFF8E8';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#C95D48';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#3554A8';
    ctx.font = `900 44px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('中国足球小将 · 10TH', 256, 66);
    return canvasTexture(c);
  })();
  const sideMat = new THREE.MeshBasicMaterial({ map: bannerTex, toneMapped: false });
  const sideSignF = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.56), sideMat);
  sideSignF.position.set(0, 0.04, 1.19);
  const sideSignB = sideSignF.clone();
  sideSignB.position.z = -1.19;
  sideSignB.rotation.y = Math.PI;

  const cabin = new THREE.Mesh(roundedBoxGeo(1.10, 0.34, 0.42, 0.06), clayMat(0x88ABC4, 0.84));
  cabin.position.set(0, -1.10, 0);

  const tailV = new THREE.Mesh(roundedBoxGeo(0.70, 0.72, 0.07, 0.03), clayMat(0xE57A67, 0.84));
  tailV.position.set(-2.05, 0.56, 0);
  const tailH = new THREE.Mesh(roundedBoxGeo(0.68, 0.07, 0.94, 0.03), clayMat(0xDEC278, 0.84));
  tailH.position.set(-2.05, 0, 0);

  const propHub = new THREE.Group();
  propHub.position.set(-2.55, 0, 0);
  const blade1 = new THREE.Mesh(roundedBoxGeo(0.05, 0.72, 0.11, 0.02), clayMat(0x4A3D34, 0.84));
  const blade2 = new THREE.Mesh(roundedBoxGeo(0.05, 0.11, 0.72, 0.02), clayMat(0x4A3D34, 0.84));
  propHub.add(blade1, blade2);

  blimp.add(body, stripe, sideSignF, sideSignB, cabin, tailV, tailH, propHub);
  return { blimp, propHub };
}

function buildWavingBuntingLine(p1, p2, flags = 7) {
  const g = new THREE.Group();
  const mid = new THREE.Vector3().lerpVectors(p1, p2, 0.5);
  mid.y -= 0.24;
  const curve = new THREE.CatmullRomCurve3([p1, mid, p2]);
  const rope = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 14, 0.013, 6, false),
    clayMat(0xF6EFE0, 0.86)
  );
  g.add(rope);

  const triShape = new THREE.Shape();
  triShape.moveTo(-0.085, 0);
  triShape.lineTo(0.085, 0);
  triShape.lineTo(0, -0.19);
  triShape.closePath();
  const triGeo = new THREE.ShapeGeometry(triShape);
  const cols = [0xDC6B56, 0xF2C866, 0x76B4E8, 0x8CC690, 0xF2B6C6];

  const items = [];
  for (let i = 0; i < flags; i++) {
    const u = (i + 0.5) / flags;
    const pt = curve.getPoint(u);
    const fl = new THREE.Mesh(triGeo, new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.82, side: THREE.DoubleSide }));
    fl.position.copy(pt);
    fl.rotation.y = Math.atan2(p2.x - p1.x, p2.z - p1.z) + Math.PI * 0.5;
    g.add(fl);
    items.push({ mesh: fl, phase: i * 0.72 });
  }
  return { group: g, items };
}

export function buildPlazaPerimeterProps(scene, { onBurstFx = null } = {}) {
  const root = new THREE.Group();
  root.name = 'PlazaPerimeterProps';

  const clickables = [];
  const animatedBalloons = [];
  const animatedFlags = [];
  const sceneryItems = [];
  const propSeq = {};
  const regScenery = (prefix, label, group) => {
    propSeq[prefix] = (propSeq[prefix] || 0) + 1;
    const id = `${prefix}_${String(propSeq[prefix]).padStart(2, '0')}`;
    const rotDeg = Math.round(-THREE.MathUtils.radToDeg(group.rotation.y));
    group.traverse((o) => { o.userData.studioRef = { cat: 'sceneryProps', id }; });
    sceneryItems.push({
      id,
      title: `${id} · ${label}`,
      group,
      x: Number(group.position.x.toFixed(2)),
      z: Number(group.position.z.toFixed(2)),
      rotDeg,
      scale: 1.0,
      hidden: false,
      initX: Number(group.position.x.toFixed(2)),
      initZ: Number(group.position.z.toFixed(2)),
      initRotDeg: rotDeg,
      initScale: 1.0,
      syncTransform(item) {
        group.position.set(item.x ?? group.position.x, 0, item.z ?? group.position.z);
        group.rotation.y = THREE.MathUtils.degToRad(-(item.rotDeg || 0));
        group.userData.studioScale = item.scale ?? 1.0;
        group.userData.studioHidden = Boolean(item.hidden);
        group.scale.setScalar(Math.max(0.001, group.userData.studioScale));
        group.visible = !group.userData.studioHidden;
      },
    });
  };
  let time = 0;

  // 1. 中央广场外圈 4 个斜角休闲角（贴合 central_ring R=6.8 内圈，椅+灌木在鸟瞰保留，灯/彩旗等细节跟随显现）
  const cornerDetailGroups = [];
  const detailGroups = [];
  const corners = [
    { x: -3.95, z: -3.65, yaw: 0.72,  lampId: '10', lounger: true,  postOff: [-1.15, 1.05] },  // 西北角
    { x: 3.95,  z: -3.65, yaw: -0.72, lampId: '10', lounger: false, postOff: [1.15, 1.05] },   // 东北角
    { x: -3.95, z: 3.15,  yaw: 2.32,  lampId: '10', lounger: false, postOff: [-1.05, -1.10] }, // 西南角
    { x: 3.95,  z: 3.15,  yaw: -2.32, lampId: '10', lounger: true,  postOff: [1.05, -1.10] },  // 东南角
  ];
  const bushPalette = [0x82A46F, 0x95B781, 0xAAC696];
  corners.forEach((c, idx) => {
    const cg = new THREE.Group();
    cg.position.set(c.x, 0, c.z);
    cg.rotation.y = c.yaw;

    const bench = makePlazaBenchAndLounger(c.lounger);
    cg.add(bench);

    const detailWrap = new THREE.Group();
    const lamp = makeLamp10Post(c.lampId);
    lamp.position.set(-1.12, 0, -0.35);
    detailWrap.add(lamp);

    const auxPost = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 2.05, 8), clayMat(0x526A58, 0.86));
    auxPost.position.set(1.22, 1.02, -0.25);
    const auxBall = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), clayMat(0xDEC278, 0.80));
    auxBall.position.set(1.22, 2.08, -0.25);
    detailWrap.add(auxPost, auxBall);

    const bunting = buildWavingBuntingLine(
      new THREE.Vector3(-1.12, 1.98, -0.35),
      new THREE.Vector3(1.22, 2.02, -0.25),
      6
    );
    detailWrap.add(bunting.group);
    animatedFlags.push(...bunting.items);
    cg.add(detailWrap);
    cornerDetailGroups.push(detailWrap);

    // 角落低矮圆球花丛（鸟瞰保留）
    [[-1.45, 0.25, 0.36], [-1.05, -0.78, 0.28], [1.45, -0.45, 0.32]].forEach(([bx, bz, r], bi) => {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), clayMat(bushPalette[(idx + bi) % bushPalette.length], 0.86));
      bush.scale.set(1.15, 0.78, 1.1);
      bush.position.set(bx, r * 0.56, bz);
      cg.add(bush);
    });

    root.add(cg);
    regScenery('plaza_corner', `广场休闲角${idx + 1}`, cg);
  });

  // 2. 1 台可点击饮品售货机 + 1 个可点击复古邮筒（放于广场左右两侧绿地）
  const vending = makeMiniVendingMachine();
  vending.group.position.set(4.55, 0, -1.15);
  vending.group.rotation.y = -Math.PI * 0.48;
  root.add(vending.group);
  regScenery('plaza_vending', '广场饮品贩卖机', vending.group);
  clickables.push(vending.hit);
  detailGroups.push(vending.group);

  const mailbox = makeVintageMailbox();
  mailbox.group.position.set(-4.50, 0, 1.25);
  mailbox.group.rotation.y = Math.PI * 0.44;
  root.add(mailbox.group);
  regScenery('plaza_mailbox', '广场复古邮筒', mailbox.group);
  clickables.push(mailbox.hit);
  detailGroups.push(mailbox.group);

  // 顺序对应原有 F2 编号，位置仍允许通过工作室覆盖。
  function addBalloon(prefix, idx, x, z, baseY, phase) {
    const large = prefix === 'zone_balloon';
    const label = balloonLabels[prefix + '_' + String(idx + 1).padStart(2, '0')];
    const { group, head } = makeTetheredBalloon(label, baseY, large ? .98 : .66);
    group.position.set(x, 0, z);
    group.rotation.y = large ? -.45 : -.52;
    root.add(group);
    regScenery(prefix, (large ? '高空气球·' : '广场气球·') + label.title, group);
    detailGroups.push(group);
    animatedBalloons.push({ group, head, baseY, phase });
  }
  [
    [-4.85, -4.25], [4.85, -4.25], [-4.85, 3.45], [4.85, 2.45],
  ].forEach(([x, z], i) => addBalloon('plaza_balloon', i, x, z, 2.85, i * 1.4));
  [
    [-13.8, 5.8, 6.4], [7.2, -10.8, 6.8],
    [-8.4, 10.6, 6.5], // 军工造梦营东北侧，避开东边的品牌区
    [-5.6, -5.0, 7.2],
  ].forEach(([x, z, y], i) => addBalloon('zone_balloon', i, x, z, y, 2.2 + i * 1.5));

  function faceBalloons(camera) {
    if (!root.visible) return;
    for (const { group } of animatedBalloons) {
      if (group.visible) group.faceBalloon(camera);
    }
  }

  // 4. 慢速巡航哑光低模软飞艇（「中国足球小将 · 10TH」，鸟瞰隐藏）
  const { blimp, propHub } = makeSoftBlimp10();
  blimp.scale.setScalar(1.02);
  blimp.position.set(0, 11.2, -10.6);
  root.add(blimp);
  detailGroups.push(blimp);

  let vendingFx = 0;
  let mailboxFx = 0;

  function handleClick(obj) {
    const act = obj?.userData?.plazaAction;
    if (!act) return false;
    if (act === 'vending') {
      vendingFx = 1.0;
      vending.hopCan.visible = true;
      const wp = new THREE.Vector3();
      vending.group.getWorldPosition(wp);
      sfx.pop?.(2);
      onBurstFx?.(wp.x, 1.35, wp.z, 14);
      return true;
    }
    if (act === 'mailbox') {
      mailboxFx = 1.0;
      mailbox.postcard.visible = true;
      const wp = new THREE.Vector3();
      mailbox.group.getWorldPosition(wp);
      sfx.boing?.(1);
      onBurstFx?.(wp.x, 1.45, wp.z, 14);
      return true;
    }
    return false;
  }

  function update(dt) {
    time += dt;

    // 飘动拉绳小彩旗
    animatedFlags.forEach((f) => {
      f.mesh.rotation.x = Math.sin(time * 3.8 + f.phase) * 0.22;
    });

    // 轻柔晃动的 10TH 气球
    animatedBalloons.forEach((ab) => {
      ab.head.position.y = ab.baseY + Math.sin(time * 1.7 + ab.phase) * 0.14;
      ab.head.position.x = Math.sin(time * 1.2 + ab.phase) * 0.06;
      ab.head.position.z = Math.cos(time * 0.9 + ab.phase) * 0.04;
    });

    // 慢速飞艇高空优雅环园巡航
    const ang = time * 0.105;
    const rx = 12.8, rz = 10.6;
    const bx = Math.cos(ang) * rx;
    const bz = Math.sin(ang) * rz;
    const tx = -Math.sin(ang) * rx;
    const tz = Math.cos(ang) * rz;
    blimp.position.set(bx, 11.2 + Math.sin(time * 0.95) * 0.35, bz);
    // 飞艇机头朝 +X，沿切线 (tx, tz) 转角为 atan2(-tz, tx)
    blimp.rotation.y = Math.atan2(-tz, tx);
    blimp.rotation.z = Math.sin(time * 1.2) * 0.035;
    propHub.rotation.x += dt * 11.5;

    if (vendingFx > 0) {
      const baseScale = vending.group.userData?.studioScale ?? 1;
      vendingFx = Math.max(0, vendingFx - dt * 1.6);
      const bump = 1 + Math.sin(vendingFx * Math.PI) * 0.09;
      vending.group.scale.set(baseScale * bump, baseScale * (2 - bump * 0.92), baseScale * bump);
      vending.hopCan.position.y = 0.30 + Math.sin(vendingFx * Math.PI) * 0.52;
      vending.hopCan.rotation.z += dt * 8.0;
      if (vendingFx <= 0) {
        vending.group.scale.setScalar(baseScale);
        vending.hopCan.visible = false;
      }
    }
    if (mailboxFx > 0) {
      mailboxFx = Math.max(0, mailboxFx - dt * 1.4);
      mailbox.postcard.position.y = 1.10 + Math.sin(mailboxFx * Math.PI) * 0.56;
      mailbox.postcard.rotation.z = Math.sin(mailboxFx * Math.PI * 2) * 0.25;
      if (mailboxFx <= 0) mailbox.postcard.visible = false;
    }
  }

  function setDetailLevel(factor = 1) {
    const f = THREE.MathUtils.clamp(factor, 0, 1);
    const vis = f > 0.05;
    const sc = THREE.MathUtils.clamp((f - 0.05) / 0.95, 0.001, 1);
    cornerDetailGroups.forEach((g) => {
      g.visible = vis;
      g.scale.setScalar(sc);
    });
    detailGroups.forEach((g) => {
      if (g.userData?.studioHidden) {
        g.visible = false;
        return;
      }
      g.visible = vis;
      const base = g.userData?.studioScale ?? (g === blimp ? 1.02 : 1);
      g.scale.setScalar(Math.max(0.001, base * sc));
    });
  }

  scene.add(root);
  return { root, clickables, sceneryItems, update, handleClick, setDetailLevel, faceBalloons };
}
