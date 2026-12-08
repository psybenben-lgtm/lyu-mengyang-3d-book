// ============================================================================
// 中央星光广场 · 拆件道具构建器（scenes/gacha/gachaProps.js）
// 拆件提取自 12.7 抽卡广场参考，内部按 SCALE_SPEC.IMPORT_110_TO_125 归一化，
// 全量使用 clayHelpers 哑光软胶材质与「十周年 / 10TH」文案
// ============================================================================
import * as THREE from 'three';
import { SCALE_SPEC, clayMat, roundedBoxGeo, makeSignTex } from '../clayHelpers.js';
import { canvasTexture, FONT } from '../../textures.js';

const S = SCALE_SPEC.IMPORT_110_TO_125;

export const GACHA_PAL = {
  cream: 0xFAF3E6,
  sand: 0xE8DABD,
  pave: 0xF3E9D4,
  navySoft: 0x5A73A2,
  navyDeep: 0x2F3B5A,
  red: 0xDC6B56,
  redSoft: 0xE9907C,
  gold: 0xF2C866,
  sky: 0x9DC3E0,
  mint: 0x7FB7A8,
  pink: 0xF2B6C6,
  wood: 0xC49464,
  woodDark: 0x8F6B4A,
  stone: 0xF2EAD8,
};

export function makeStarExtrudeGeo(ro, ri, depth = 0.05) {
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
    bevelThickness: depth * 0.4,
    bevelSize: Math.min(ri * 0.28, 0.028),
    bevelSegments: 2,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

const PACK_THEMES = [
  { tag: '09-10级', sub: '梦想始发', bg: '#5A73A2', accent: '#F2C866' },
  { tag: '14级', sub: '意甲夺冠', bg: '#DC6B56', accent: '#FFF8EA' },
  { tag: '15级', sub: '多特破门', bg: '#7FB7A8', accent: '#FFF8EA' },
  { tag: '18级', sub: '新生接力', bg: '#E8A838', accent: '#3B2F26' },
  { tag: '女足小将', sub: '铿锵起航', bg: '#E38BA2', accent: '#FFF8EA' },
];

export function makePackWindowTex(idx) {
  const theme = PACK_THEMES[idx % PACK_THEMES.length];
  const c = document.createElement('canvas');
  c.width = 220; c.height = 300;
  const ctx = c.getContext('2d');
  ctx.fillStyle = theme.bg;
  ctx.beginPath(); ctx.roundRect(8, 8, 204, 284, 24); ctx.fill();
  ctx.strokeStyle = '#FFFDF7';
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,253,245,0.20)';
  ctx.beginPath(); ctx.arc(110, 128, 62, 0, Math.PI * 2); ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.accent;
  ctx.font = `900 24px ${FONT}`;
  ctx.fillText('10TH STAR PACK', 110, 48);
  ctx.fillStyle = '#FFFDF7';
  ctx.font = `900 42px ${FONT}`;
  ctx.fillText(theme.tag, 110, 128);
  ctx.fillStyle = theme.accent;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText(theme.sub, 110, 186);

  ctx.fillStyle = 'rgba(255,253,245,0.92)';
  ctx.beginPath(); ctx.roundRect(36, 224, 148, 42, 20); ctx.fill();
  ctx.fillStyle = theme.bg;
  ctx.font = `800 22px ${FONT}`;
  ctx.fillText('十周年混池', 110, 246);
  return canvasTexture(c);
}

function makeBullseyeTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const rings = ['#DC6B56', '#FAF3E6', '#5A73A2', '#FAF3E6', '#F2C866'];
  const radii = [124, 96, 68, 42, 22];
  rings.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(128, 128, radii[i], 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#DC6B56';
  ctx.font = `900 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHOOT', 128, 128);
  return canvasTexture(c);
}

/** 射门触发靶心踏板（已按 1.25/1.10 归一化，底座贴地 y=0） */
export function buildTargetPedalProp() {
  const root = new THREE.Group();
  root.name = 'GachaTargetPedal';
  const g = new THREE.Group();
  g.scale.setScalar(S * 0.88);
  root.add(g);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.88, 0.08, 36), clayMat(GACHA_PAL.cream, 0.86));
  rim.position.y = 0.04;
  g.add(rim);

  const bulbs = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const bm = new THREE.MeshStandardMaterial({
      color: 0xFFF3D6,
      emissive: 0xFFB760,
      emissiveIntensity: 0.28,
      roughness: 0.6,
    });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), bm);
    b.position.set(Math.sin(a) * 0.76, 0.09, Math.cos(a) * 0.76);
    g.add(b);
    bulbs.push(bm);
  }

  const plate = new THREE.Group();
  plate.position.y = 0.08;
  g.add(plate);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.68, 0.07, 32), clayMat(GACHA_PAL.redSoft, 0.84));
  pad.position.y = 0.035;
  plate.add(pad);

  const top = new THREE.Mesh(
    new THREE.CircleGeometry(0.61, 32),
    new THREE.MeshBasicMaterial({ map: makeBullseyeTex(), toneMapped: false })
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.074;
  top.userData.plazaAction = 'pedal_shoot';
  plate.add(top);

  let pressT = -1;
  root.userData.hitMesh = top;
  root.userData.press = () => { pressT = 0; };
  root.userData.update = (dt, t) => {
    if (pressT >= 0) {
      pressT += dt;
      const d = pressT < 0.08
        ? pressT / 0.08
        : Math.max(0, 1 - (pressT - 0.08) / 0.45) * (1 + Math.sin((pressT - 0.08) * 24) * 0.28 * Math.exp(-(pressT - 0.08) * 6));
      plate.position.y = 0.08 - 0.045 * d;
      if (pressT > 2.2) pressT = -1;
    } else {
      plate.position.y = 0.08;
    }
    bulbs.forEach((bm, i) => {
      bm.emissiveIntensity = pressT >= 0 && pressT < 1.8
        ? ((Math.floor(t * 12) + i) % 2 ? 1.35 : 0.30)
        : 0.25 + 0.18 * Math.max(0, Math.sin(t * 3.0 - i * 0.5));
    });
  };
  return root;
}

/** 2017 创队初心长凳 + 红白围巾 + 初心石碑（已归一化，贴地 y=0） */
export function buildFoundersCornerProp() {
  const root = new THREE.Group();
  root.name = 'FoundersCorner';
  const g = new THREE.Group();
  g.scale.setScalar(S * 0.84);
  root.add(g);

  // 纪念石碑
  const mon = new THREE.Group();
  mon.position.set(0.75, 0, -0.35);
  g.add(mon);
  const plinth = new THREE.Mesh(roundedBoxGeo(1.18, 0.22, 0.52, 0.07), clayMat(0xD9CAA9, 0.88));
  plinth.position.y = 0.11;
  const stele = new THREE.Mesh(roundedBoxGeo(0.92, 1.20, 0.24, 0.09), clayMat(GACHA_PAL.stone, 0.86));
  stele.position.y = 0.82;
  const plaqueTex = makeSignTex(['2017 · 集结', '致敬最早同行的你'], {
    w: 320, h: 400, bg: '#FBF5E8', fg: '#5A73A2', fg2: '#DC6B56', border: '#E9BD5F', fs: 52, fs2: 28, radius: 22,
  });
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 1.00),
    new THREE.MeshBasicMaterial({ map: plaqueTex, toneMapped: false })
  );
  plaque.position.set(0, 0.82, 0.128);
  const starMat = new THREE.MeshStandardMaterial({
    color: GACHA_PAL.gold, emissive: 0x8A5D12, emissiveIntensity: 0.24, roughness: 0.72,
  });
  const star = new THREE.Mesh(makeStarExtrudeGeo(0.16, 0.07, 0.05), starMat);
  star.position.set(0, 1.64, 0);
  mon.add(plinth, stele, plaque, star);

  // 木长凳
  const bench = new THREE.Group();
  bench.position.set(-0.55, 0, 0.25);
  bench.rotation.y = 0.14;
  g.add(bench);
  [-0.12, 0, 0.12].forEach((z) => {
    const slat = new THREE.Mesh(roundedBoxGeo(1.38, 0.06, 0.11, 0.025), clayMat(GACHA_PAL.wood, 0.86));
    slat.position.set(0, 0.40, z);
    bench.add(slat);
  });
  [0.60, 0.76].forEach((y) => {
    const back = new THREE.Mesh(roundedBoxGeo(1.38, 0.11, 0.05, 0.02), clayMat(GACHA_PAL.wood, 0.86));
    back.position.set(0, y, -0.22);
    bench.add(back);
  });
  [-0.54, 0.54].forEach((x) => {
    const leg = new THREE.Mesh(roundedBoxGeo(0.08, 0.40, 0.34, 0.03), clayMat(GACHA_PAL.navySoft, 0.86));
    leg.position.set(x, 0.20, 0);
    const post = new THREE.Mesh(roundedBoxGeo(0.07, 0.48, 0.07, 0.025), clayMat(GACHA_PAL.navySoft, 0.86));
    post.position.set(x, 0.62, -0.22);
    bench.add(leg, post);
  });

  // 搭在椅背上的红白条纹助威围巾
  const scarf = new THREE.Group();
  scarf.position.set(0.28, 0, 0);
  const sTop = new THREE.Mesh(roundedBoxGeo(0.22, 0.05, 0.16, 0.02), clayMat(GACHA_PAL.red, 0.84));
  sTop.position.set(0, 0.84, -0.22);
  scarf.add(sTop);
  const scarfFront = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(roundedBoxGeo(0.20, 0.075, 0.035, 0.014), clayMat(i % 2 ? 0xFAF3E6 : GACHA_PAL.red, 0.84));
    seg.position.set(0, 0.78 - i * 0.075, -0.15);
    scarfFront.add(seg);
  }
  scarf.add(scarfFront);
  bench.add(scarf);

  // 复古小足球
  const oldBall = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), clayMat(0xEADBBB, 0.86));
  oldBall.position.set(-0.32, 0.54, 0.02);
  bench.add(oldBall);

  // 隐形点击盒
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.8, 1.4),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.set(0.05, 0.9, 0);
  hit.userData.plazaAction = 'origin_bench';
  g.add(hit);

  let glowT = -1;
  root.userData.hitMesh = hit;
  root.userData.pulse = () => { glowT = 0; };
  root.userData.update = (dt, t) => {
    star.rotation.y += dt * (glowT >= 0 ? 5.5 : 0.85);
    star.position.y = 1.64 + Math.sin(t * 2.1) * 0.04;
    scarfFront.rotation.x = Math.sin(t * 1.9) * (glowT >= 0 ? 0.12 : 0.03);
    if (glowT >= 0) {
      glowT += dt;
      starMat.emissiveIntensity = 0.24 + Math.max(0, 1 - glowT / 1.8) * 1.1;
      if (glowT > 1.8) glowT = -1;
    }
  };
  return root;
}

function makeFanPassTicketTex(serial = 'NO.0010') {
  const c = document.createElement('canvas');
  c.width = 240; c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath(); ctx.roundRect(4, 4, 232, 312, 20); ctx.fill();
  ctx.fillStyle = '#DC6B56';
  ctx.beginPath(); ctx.roundRect(14, 14, 212, 84, 14); ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFDF7';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText('10TH PASS', 120, 44);
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText('十周年 · 球迷身份票夹', 120, 76);

  ctx.fillStyle = '#5A73A2';
  ctx.font = `900 32px ${FONT}`;
  ctx.fillText(serial, 120, 152);
  ctx.fillStyle = '#8A7E72';
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText('十周年探索乐园通行证', 120, 192);

  ctx.strokeStyle = '#E5DEC9';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 7]);
  ctx.beginPath(); ctx.moveTo(22, 224); ctx.lineTo(218, 224); ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#5A73A2';
  for (let x = 32; x < 208; x += 9) {
    ctx.fillRect(x, 246, (x % 3 === 0) ? 5 : 3, 44);
  }
  return canvasTexture(c);
}

/** 十周年球迷票夹打印亭 + 迷你闪卡展示架（已归一化，贴地 y=0） */
export function buildTicketKioskProp(initialSerial = '点此领编号') {
  const root = new THREE.Group();
  root.name = 'FanPassTicketKiosk';
  const g = new THREE.Group();
  g.scale.setScalar(S * 0.80);
  root.add(g);

  // 亭身
  const base = new THREE.Mesh(roundedBoxGeo(1.62, 0.10, 1.24, 0.04), clayMat(GACHA_PAL.sand, 0.88));
  base.position.y = 0.05;
  const body = new THREE.Mesh(roundedBoxGeo(1.40, 1.82, 1.06, 0.14), clayMat(GACHA_PAL.cream, 0.86));
  body.position.y = 1.00;
  const skirt = new THREE.Mesh(roundedBoxGeo(1.44, 0.24, 1.10, 0.09), clayMat(GACHA_PAL.sky, 0.84));
  skirt.position.y = 0.22;
  const win = new THREE.Mesh(roundedBoxGeo(1.00, 0.72, 0.06, 0.04), clayMat(0xCFE0EE, 0.78));
  win.position.set(0, 1.32, 0.52);
  const counter = new THREE.Mesh(roundedBoxGeo(1.18, 0.06, 0.26, 0.025), clayMat(GACHA_PAL.wood, 0.86));
  counter.position.set(0, 0.92, 0.62);
  const slot = new THREE.Mesh(roundedBoxGeo(0.40, 0.09, 0.09, 0.03), clayMat(GACHA_PAL.navySoft, 0.84));
  slot.position.set(0, 0.85, 0.56);
  const roof = new THREE.Mesh(roundedBoxGeo(1.72, 0.14, 1.40, 0.06), clayMat(GACHA_PAL.red, 0.84));
  roof.position.set(0, 1.98, 0.06);
  g.add(base, body, skirt, win, counter, slot, roof);

  // 扇贝檐边
  for (let i = 0; i < 6; i++) {
    const sc = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      clayMat(i % 2 ? GACHA_PAL.cream : GACHA_PAL.red, 0.84)
    );
    sc.position.set(-0.62 + i * 0.25, 1.92, 0.74);
    g.add(sc);
  }

  // 顶部十周年编号招牌
  const signFrame = new THREE.Mesh(roundedBoxGeo(1.36, 0.48, 0.12, 0.07), clayMat(GACHA_PAL.cream, 0.86));
  signFrame.position.set(0, 2.30, 0.08);
  const signTex = makeSignTex([initialSerial, '十周年票夹打印亭'], {
    w: 420, h: 150, bg: '#FFF8EA', fg: '#C94D40', fg2: '#5A73A2', border: '#DC6B56', fs: 42, fs2: 24, radius: 14,
  });
  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 0.40),
    new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false })
  );
  signFace.position.set(0, 2.30, 0.148);
  signFace.userData.plazaAction = 'ticket_booth';
  g.add(signFrame, signFace);

  // 吐出纪念票动画件
  const ticketPivot = new THREE.Group();
  ticketPivot.position.set(0, 0.84, 0.62);
  ticketPivot.rotation.x = -0.46;
  const ticketGeo = new THREE.PlaneGeometry(0.32, 0.42);
  ticketGeo.translate(0, -0.21, 0);
  const ticketMat = new THREE.MeshBasicMaterial({
    map: makeFanPassTicketTex(initialSerial),
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const ticketMesh = new THREE.Mesh(ticketGeo, ticketMat);
  ticketMesh.scale.y = 0.001;
  ticketMesh.visible = false;
  ticketPivot.add(ticketMesh);
  g.add(ticketPivot);

  // 亭旁迷你闪卡展示立架（展示 3 张十周年金/蓝/粉卡）
  const stand = new THREE.Group();
  stand.position.set(1.18, 0, 0.18);
  stand.rotation.y = -0.28;
  const stBase = new THREE.Mesh(roundedBoxGeo(0.92, 0.10, 0.48, 0.04), clayMat(GACHA_PAL.wood, 0.86));
  stBase.position.y = 0.05;
  const stBack = new THREE.Mesh(roundedBoxGeo(0.92, 0.64, 0.05, 0.025), clayMat(GACHA_PAL.cream, 0.86));
  stBack.position.set(0, 0.40, -0.20);
  stBack.rotation.x = -0.10;
  stand.add(stBase, stBack);

  const miniCards = [];
  const cardDefs = [
    { x: -0.28, y: 0.44, col: 0x9DC3E0 },
    { x: 0.0, y: 0.52, col: 0xF2C866 },
    { x: 0.28, y: 0.44, col: 0xF2B6C6 },
  ];
  cardDefs.forEach((cd) => {
    const cm = new THREE.Mesh(roundedBoxGeo(0.24, 0.34, 0.024, 0.01), clayMat(cd.col, 0.72));
    cm.position.set(cd.x, cd.y, -0.06);
    cm.rotation.x = -0.16;
    stand.add(cm);
    miniCards.push({ mesh: cm, baseY: cd.y });
  });
  g.add(stand);

  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.6, 1.5),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.set(0.35, 1.25, 0.05);
  hit.userData.plazaAction = 'ticket_booth';
  g.add(hit);

  let printT = -1;
  root.userData.hitMesh = hit;
  root.userData.signFace = signFace;
  root.userData.triggerPrint = (serial) => {
    printT = 0;
    if (serial) {
      signFace.material.map = makeSignTex([serial, '十周年票夹已领 ✓'], {
        w: 420, h: 150, bg: '#FFF8EA', fg: '#C94D40', fg2: '#4F7F62', border: '#DC6B56', fs: 42, fs2: 24, radius: 14,
      });
      signFace.material.needsUpdate = true;
      ticketMat.map = makeFanPassTicketTex(serial);
      ticketMat.needsUpdate = true;
    }
  };
  root.userData.update = (dt, t) => {
    miniCards.forEach((mc, i) => {
      mc.mesh.position.y = mc.baseY + Math.sin(t * 2.1 + i * 1.1) * 0.018;
      mc.mesh.rotation.y = Math.sin(t * 1.1 + i) * 0.09 + (printT >= 0 ? Math.sin(printT * 7 + i) * 0.24 : 0);
    });
    if (printT >= 0) {
      printT += dt;
      ticketMesh.visible = true;
      if (printT < 0.85) {
        ticketMesh.scale.y = Math.max(0.001, Math.floor((printT / 0.85) * 7) / 7);
      } else if (printT < 3.2) {
        ticketMesh.scale.y = 1;
        ticketPivot.rotation.x = -0.46 + Math.sin(printT * 3.2) * 0.05;
      } else if (printT < 3.6) {
        ticketMesh.scale.y = Math.max(0.001, 1 - (printT - 3.2) / 0.4);
      } else {
        printT = -1;
        ticketMesh.visible = false;
      }
    }
  };
  return root;
}
