// ============================================================================
// 2034 杯成长看台 · 东侧检票门庭与助威道具（scenes/stadium2034Props.js）
// 拆件提取自 12.7 2034杯参考，按 SCALE_SPEC.IMPORT_110_TO_125 归一化，
// 全量使用 clayHelpers 哑光软胶材质，绝不遮挡内场 cup2034Scene 7届立体赛历
// ============================================================================
import * as THREE from 'three';
import { SCALE_SPEC, clayMat, roundedBoxGeo, makeSignTex } from './clayHelpers.js';
import { canvasTexture, FONT } from '../textures.js';

const S = SCALE_SPEC.IMPORT_110_TO_125;

export const STADIUM_PAL = {
  cream: 0xFAF3E6,
  sand: 0xEFE4CC,
  navyArch: 0x5470A8,
  navySoft: 0x5A73A2,
  navyDeep: 0x2F3B5A,
  red: 0xDC6B56,
  redSoft: 0xE9907C,
  gold: 0xF2C866,
  sky: 0x9DC3E0,
  wood: 0xC49464,
  woodDark: 0x8F6B4A,
  sage: 0x8DB07A,
};

function makeStarGeo(ro, ri, depth = 0.05) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? ri : ro;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: 0.02, bevelSegments: 2,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** 2034杯东侧检票拱门（沿 Z 跨越，朝 ±X，总跨度约 4.6u 避让赛历书） */
export function buildTicketArchProp() {
  const root = new THREE.Group();
  root.name = 'Cup2034TicketArch';
  const g = new THREE.Group();
  g.scale.setScalar(S * 0.66); // 6.4 * 1.136 * 0.66 ≈ 4.80u 宽，高 ≈ 3.0u
  root.add(g);

  [-1, 1].forEach((side) => {
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.14, 20), clayMat(STADIUM_PAL.cream, 0.86));
    plinth.position.set(0, 0.07, side * 2.55);
    const pillar = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 2.35, 8, 16), clayMat(STADIUM_PAL.navyArch, 0.84));
    pillar.position.set(0, 1.56, side * 2.55);
    g.add(plinth, pillar);
    [0.85, 2.15].forEach((y) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.045, 8, 24), clayMat(STADIUM_PAL.cream, 0.84));
      band.rotation.x = Math.PI / 2;
      band.position.set(0, y, side * 2.55);
      g.add(band);
    });
  });

  const beam = new THREE.Mesh(roundedBoxGeo(0.90, 0.86, 5.95, 0.34), clayMat(STADIUM_PAL.navyArch, 0.84));
  beam.position.set(0, 2.98, 0);
  g.add(beam);

  const archTex = makeSignTex(['2034杯 · 东侧检票口', 'GATE E · 欢迎进场助威'], {
    w: 760, h: 160, bg: '#FFFBF2', fg: '#5470A8', fg2: '#DC6B56', border: '#F2C866', fs: 52, fs2: 28, radius: 34,
  });
  [-1, 1].forEach((s) => {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 0.72),
      new THREE.MeshBasicMaterial({ map: archTex, toneMapped: false })
    );
    sign.position.set(s * 0.46, 2.98, 0);
    sign.rotation.y = s * Math.PI / 2;
    sign.userData.stadiumAction = 'turnstiles';
    g.add(sign);
  });

  [-1.5, 1.5].forEach((z) => {
    const st = new THREE.Mesh(makeStarGeo(0.16, 0.07, 0.05), clayMat(STADIUM_PAL.gold, 0.72));
    st.position.set(0, 3.50, z);
    g.add(st);
  });

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.6, 5.6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 1.8, 0);
  hit.userData.stadiumAction = 'turnstiles';
  g.add(hit);
  root.userData.hitMesh = hit;
  return root;
}

/** 三通道检票小闸机（点击或主角经过时三翼旋转 + 绿灯闪烁） */
export function buildThreeLaneTurnstilesProp() {
  const root = new THREE.Group();
  root.name = 'Cup2034Turnstiles';
  const g = new THREE.Group();
  g.scale.setScalar(S * 0.66);
  root.add(g);

  const lanes = [-1.25, 0, 1.25];
  [-1.88, -0.63, 0.63, 1.88].forEach((z) => {
    const body = new THREE.Mesh(roundedBoxGeo(1.02, 0.84, 0.26, 0.09), clayMat(STADIUM_PAL.cream, 0.86));
    body.position.set(0, 0.42, z);
    const cap = new THREE.Mesh(roundedBoxGeo(1.06, 0.08, 0.30, 0.03), clayMat(STADIUM_PAL.navySoft, 0.84));
    cap.position.set(0, 0.86, z);
    g.add(body, cap);
  });

  const rotors = lanes.map((z) => {
    const reader = new THREE.Mesh(roundedBoxGeo(0.18, 0.05, 0.14, 0.02), clayMat(STADIUM_PAL.navyDeep, 0.82));
    reader.position.set(0.36, 0.92, z - 0.63);
    const lm = new THREE.MeshStandardMaterial({
      color: 0xD8F0C8, emissive: 0x8DD07A, emissiveIntensity: 0.32, roughness: 0.6,
    });
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), lm);
    light.position.set(0.36, 0.97, z - 0.63);
    g.add(reader, light);

    const hubG = new THREE.Group();
    hubG.position.set(0, 0.68, z - 0.50);
    hubG.rotation.x = 0.58;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.12, 12), clayMat(STADIUM_PAL.navySoft, 0.84));
    hub.rotation.x = Math.PI / 2;
    hubG.add(hub);

    const rotor = new THREE.Group();
    rotor.position.z = 0.06;
    hubG.add(rotor);
    for (let k = 0; k < 3; k++) {
      const phi = (k * Math.PI * 2) / 3 + Math.PI / 2;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.46, 8), clayMat(STADIUM_PAL.cream, 0.84));
      arm.position.set(-Math.sin(phi) * 0.23, Math.cos(phi) * 0.23, 0);
      arm.rotation.z = phi;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), clayMat(STADIUM_PAL.red, 0.82));
      tip.position.set(-Math.sin(phi) * 0.46, Math.cos(phi) * 0.46, 0);
      rotor.add(arm, tip);
    }
    g.add(hubG);
    return { rotor, target: 0, lm, flash: 0 };
  });

  root.userData.spinAll = () => {
    rotors.forEach((r, idx) => {
      setTimeout(() => {
        r.target += (Math.PI * 2) / 3;
        r.flash = 1.0;
      }, idx * 110);
    });
  };
  root.userData.update = (dt) => {
    rotors.forEach((r) => {
      r.rotor.rotation.z += (r.target - r.rotor.rotation.z) * Math.min(1, dt * 6.5);
      r.flash = Math.max(0, r.flash - dt);
      r.lm.emissiveIntensity = 0.32 + r.flash * 1.45;
    });
  };
  return root;
}

/** 2034 助威大鼓 + 复古助威收音机（点击敲鼓发声并激发全场观众人浪！） */
export function buildCheerDrumAndRadioProp() {
  const root = new THREE.Group();
  root.name = 'Cup2034CheerDrumAndRadio';
  const g = new THREE.Group();
  g.scale.setScalar(S * 0.80);
  root.add(g);

  // 助威鼓架
  const plinth = new THREE.Mesh(roundedBoxGeo(1.42, 0.08, 0.96, 0.03), clayMat(STADIUM_PAL.woodDark, 0.86));
  plinth.position.y = 0.04;
  g.add(plinth);
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const leg = new THREE.Mesh(roundedBoxGeo(0.08, 0.90, 0.08, 0.03), clayMat(STADIUM_PAL.wood, 0.86));
      leg.position.set(sx * 0.46, 0.48, sz * 0.22);
      leg.rotation.x = -sz * 0.26;
      g.add(leg);
    });
  });

  const rig = new THREE.Group();
  rig.position.set(0, 0.94, 0);
  rig.rotation.x = 0.72;
  g.add(rig);

  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.48, 28), clayMat(STADIUM_PAL.red, 0.82));
  rig.add(shell);
  [-0.24, 0.24].forEach((y) => {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.048, 8, 28), clayMat(STADIUM_PAL.cream, 0.84));
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = y;
    rig.add(hoop);
  });

  const headCanvas = document.createElement('canvas');
  headCanvas.width = 256; headCanvas.height = 256;
  const hctx = headCanvas.getContext('2d');
  hctx.fillStyle = '#FBF3E2';
  hctx.beginPath(); hctx.arc(128, 128, 126, 0, Math.PI * 2); hctx.fill();
  hctx.fillStyle = '#E9BD5F';
  hctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 26 : 58;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    i === 0 ? hctx.moveTo(128 + Math.cos(a) * r, 114 + Math.sin(a) * r) : hctx.lineTo(128 + Math.cos(a) * r, 114 + Math.sin(a) * r);
  }
  hctx.closePath(); hctx.fill();
  hctx.fillStyle = '#DC6B56';
  hctx.font = `900 34px ${FONT}`;
  hctx.textAlign = 'center';
  hctx.fillText('2034', 128, 214);
  const head = new THREE.Mesh(
    new THREE.CircleGeometry(0.41, 28),
    new THREE.MeshBasicMaterial({ map: canvasTexture(headCanvas), toneMapped: false })
  );
  head.rotation.x = -Math.PI / 2;
  head.position.y = 0.248;
  rig.add(head);

  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xFFE2A0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const ripple = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.025, 8, 28), rippleMat);
  ripple.rotation.x = Math.PI / 2;
  ripple.position.y = 0.27;
  ripple.userData.skipMeasure = true;
  rig.add(ripple);

  const mallets = [-1, 1].map((s) => {
    const pv = new THREE.Group();
    pv.position.set(s * 0.30, 1.30, -0.42);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.56, 8), clayMat(STADIUM_PAL.wood, 0.86));
    stick.rotation.x = Math.PI / 2;
    stick.position.z = 0.28;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), clayMat(s < 0 ? STADIUM_PAL.cream : STADIUM_PAL.gold, 0.82));
    ball.position.z = 0.58;
    pv.add(stick, ball);
    pv.rotation.x = -0.48;
    g.add(pv);
    return pv;
  });

  // 旁置复古助威收音机（软胶双喇叭 + 天线）
  const radio = new THREE.Group();
  radio.position.set(0.96, 0, 0.14);
  radio.rotation.y = -0.25;
  const rBody = new THREE.Mesh(roundedBoxGeo(0.62, 0.38, 0.24, 0.06), clayMat(STADIUM_PAL.navySoft, 0.84));
  rBody.position.y = 0.20;
  const rHandle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 16, Math.PI), clayMat(STADIUM_PAL.gold, 0.74));
  rHandle.position.set(0, 0.38, 0);
  [-0.16, 0.16].forEach((sx) => {
    const spk = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.04, 14), clayMat(STADIUM_PAL.cream, 0.84));
    spk.rotation.x = Math.PI / 2;
    spk.position.set(sx, 0.20, 0.12);
    radio.add(spk);
  });
  const dial = new THREE.Mesh(roundedBoxGeo(0.16, 0.10, 0.03, 0.015), clayMat(STADIUM_PAL.gold, 0.72));
  dial.position.set(0, 0.28, 0.12);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.42, 6), clayMat(STADIUM_PAL.cream, 0.82));
  ant.position.set(0.24, 0.52, -0.04);
  ant.rotation.z = -0.22;
  radio.add(rBody, rHandle, dial, ant);
  g.add(radio);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 1.4), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0.25, 0.9, 0);
  hit.userData.stadiumAction = 'cheer_drum';
  g.add(hit);

  let hitT = -1;
  let side = 0;
  root.userData.hitMesh = hit;
  root.userData.beat = () => { hitT = 0; side = 1 - side; };
  root.userData.update = (dt, t) => {
    if (hitT >= 0) {
      hitT += dt;
      const sq = Math.sin(hitT * 28) * Math.exp(-hitT * 6.5) * 0.09;
      rig.scale.set(1 + sq, 1 - sq * 1.4, 1 + sq);
      radio.scale.set(1 + sq * 0.7, 1 - sq * 0.7, 1 + sq * 0.7);
      ripple.scale.setScalar(1 + hitT * 2.4);
      rippleMat.opacity = Math.max(0, 0.85 - hitT * 1.4);
      mallets.forEach((m, i) => {
        const strike = i === side ? Math.exp(-hitT * 8) * Math.sin(Math.min(hitT * 20, Math.PI)) : 0;
        m.rotation.x = -0.48 + strike * 0.88;
      });
      if (hitT > 1.0) {
        hitT = -1;
        rig.scale.set(1, 1, 1);
        radio.scale.set(1, 1, 1);
        rippleMat.opacity = 0;
      }
    } else {
      mallets.forEach((m, i) => { m.rotation.x = -0.48 + Math.sin(t * 2.0 + i) * 0.04; });
    }
  };
  return root;
}

/** 历届冠军迎风道旗（2021..2026，已归一化） */
export function buildChampionBannerProp(year, bgHex, accentHex, seed = 0) {
  const root = new THREE.Group();
  const g = new THREE.Group();
  g.scale.setScalar(S * 0.78);
  root.add(g);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.10, 12), clayMat(STADIUM_PAL.navySoft, 0.86));
  base.position.y = 0.05;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.045, 2.55, 10), clayMat(STADIUM_PAL.cream, 0.84));
  pole.position.y = 1.32;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), clayMat(STADIUM_PAL.gold, 0.72));
  finial.position.y = 2.64;
  const bar = new THREE.Mesh(roundedBoxGeo(0.60, 0.045, 0.045, 0.015), clayMat(STADIUM_PAL.cream, 0.84));
  bar.position.set(0.30, 2.48, 0);
  g.add(base, pole, finial, bar);

  const c = document.createElement('canvas');
  c.width = 140; c.height = 340;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(140, 0); ctx.lineTo(140, 340); ctx.lineTo(70, 294); ctx.lineTo(0, 340);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#FFFDF7';
  ctx.fillRect(12, 14, 116, 6);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 38px ${FONT}`;
  ctx.fillText(year, 70, 62);
  ctx.fillStyle = accentHex;
  ctx.font = `900 44px ${FONT}`;
  ctx.fillText('★', 70, 124);
  ctx.fillStyle = '#FFFDF7';
  ctx.font = `900 42px ${FONT}`;
  ctx.fillText('冠', 70, 186);
  ctx.fillText('军', 70, 236);

  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.52, 1.24),
    new THREE.MeshBasicMaterial({ map: canvasTexture(c), side: THREE.DoubleSide, transparent: true, alphaTest: 0.4, toneMapped: false })
  );
  flag.position.set(0.31, 1.84, 0);
  g.add(flag);

  root.userData.update = (t) => {
    flag.rotation.y = Math.sin(t * 2.4 + seed * 1.1) * 0.14;
  };
  return root;
}
