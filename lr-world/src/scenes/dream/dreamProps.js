// ============================================================================
// 全民共创 · 造梦空间 × 军工文创露营地拆件道具（scenes/dream/dreamProps.js）
// 拆件提取自 12.7 军工联名参考，内部按 SCALE_SPEC.IMPORT_110_TO_125 归一化，
// 全量使用 clayHelpers 哑光软胶材质，帆布包文案已升级为「10TH EXPLORER」
// ============================================================================
import * as THREE from 'three';
import { SCALE_SPEC, clayMat, roundedBoxGeo, makeSignTex } from '../clayHelpers.js';
import { canvasTexture, FONT } from '../../textures.js';

const S = SCALE_SPEC.IMPORT_110_TO_125;

function makePlaque(w, h, d, borderHex, tex) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(roundedBoxGeo(w + 0.05, h + 0.05, d, 0.025), clayMat(borderHex, 0.85));
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
  face.position.z = d * 0.5 + 0.008;
  g.add(frame, face);
  return g;
}

function makeCamoCanopyTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#E6DAC3';
  ctx.fillRect(0, 0, 512, 512);
  const blobs = [
    [90, 110, 85, 52, '#8FA382'], [310, 80, 95, 58, '#A6B697'],
    [420, 240, 88, 60, '#8FA382'], [160, 290, 110, 64, '#C9BFA6'],
    [340, 390, 96, 56, '#8FA382'], [80, 420, 84, 52, '#A6B697'],
    [240, 180, 74, 48, '#7D9271'],
  ];
  blobs.forEach(([bx, by, rx, ry, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0.35, 0, Math.PI * 2);
    ctx.fill();
  });
  return canvasTexture(c);
}

/** 军工文创圆润掀起式露营大帐篷（底座紧凑，已归一化，贴地 y=0） */
export function buildGlampingTentProp() {
  const group = new THREE.Group();
  group.name = 'CamoGlampingTent';
  const root = new THREE.Group();
  root.scale.setScalar(S * 0.84);
  group.add(root);

  const khaki = 0xE6DAC3;
  const camoGreen = 0x8FA382;
  const deepSage = 0x738867;
  const wood = 0xAE845A;

  const platform = new THREE.Mesh(roundedBoxGeo(3.65, 0.14, 3.25, 0.07), clayMat(0xC79F74, 0.86));
  platform.position.y = 0.07;
  root.add(platform);

  const tentWall = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.56, 1.35, 16), clayMat(khaki, 0.86));
  tentWall.position.y = 0.82;
  tentWall.scale.set(1.06, 1, 0.94);
  const tentCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.56, 1.38, 16),
    new THREE.MeshStandardMaterial({ color: 0xFFFFFF, map: makeCamoCanopyTex(), roughness: 0.86, metalness: 0.0 })
  );
  tentCone.position.y = 2.15;
  tentCone.scale.set(1.06, 1, 0.94);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), clayMat(wood, 0.86));
  finial.position.y = 2.86;
  const topFlag = new THREE.Mesh(roundedBoxGeo(0.36, 0.20, 0.04, 0.02), clayMat(0xD97857, 0.82));
  topFlag.position.set(0.18, 3.00, 0);
  root.add(tentWall, tentCone, finial, topFlag);

  // 前门掀起天幕 + 营地灯 + 圆地毯
  const awning = new THREE.Group();
  awning.position.set(0, 0, 1.18);
  [-0.96, 0.96].forEach((px) => {
    const pole = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 1.58, 4, 8), clayMat(wood, 0.86));
    pole.position.set(px, 0.90, 0.62);
    pole.rotation.x = 0.08;
    const peg = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.13, 4, 6), clayMat(deepSage, 0.86));
    peg.position.set(px * 1.24, 0.10, 1.05);
    peg.rotation.z = px > 0 ? -0.35 : 0.35;
    awning.add(pole, peg);
  });
  const canopy = new THREE.Mesh(roundedBoxGeo(2.20, 0.09, 1.22, 0.04), clayMat(camoGreen, 0.85));
  canopy.position.set(0, 1.74, 0.18);
  canopy.rotation.x = 0.16;
  const rolledFlap = new THREE.Mesh(new THREE.CapsuleGeometry(0.10, 1.65, 6, 10), clayMat(khaki, 0.86));
  rolledFlap.rotation.z = Math.PI / 2;
  rolledFlap.position.set(0, 1.60, 0.68);
  const tentSignTex = makeSignTex(['军工文创快闪大帐'], {
    w: 360, h: 96, bg: '#5D7053', fg: '#FAF3E3', border: '#E6DAC3', fs: 32, radius: 16,
  });
  const tentSign = makePlaque(1.32, 0.34, 0.05, wood, tentSignTex);
  tentSign.position.set(0, 1.94, 0.64);
  awning.add(canopy, rolledFlap, tentSign);
  root.add(awning);

  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xFFF0C2, emissive: 0xFFB84D, emissiveIntensity: 0.65, roughness: 0.5 })
  );
  lantern.position.set(0, 1.44, 1.12);
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.03, 18), clayMat(0xD9825B, 0.86));
  rug.position.set(0, 0.155, 1.02);
  root.add(lantern, rug);

  const hit = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 2.9, 14), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 1.45, 0.25);
  hit.userData.dreamAction = 'tent';
  root.add(hit);

  let bounceT = 0;
  group.userData.hitMesh = hit;
  group.userData.bounce = () => { bounceT = 0.6; };
  group.userData.update = (dt, elapsed) => {
    topFlag.rotation.y = Math.sin(elapsed * 2.5) * 0.22;
    if (bounceT > 0) {
      bounceT = Math.max(0, bounceT - dt);
      const p = 1 - bounceT / 0.6;
      const s = Math.sin(p * Math.PI);
      tentCone.scale.set(1.06 + s * 0.06, 1 - s * 0.05, 0.94 + s * 0.06);
    } else {
      tentCone.scale.set(1.06, 1, 0.94);
    }
  };
  return group;
}

function buildMerchItem(type) {
  const group = new THREE.Group();
  const spinner = new THREE.Group();
  group.add(spinner);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xFFD275, transparent: true, opacity: 0.0,
    emissive: 0xFFB238, emissiveIntensity: 0.8, roughness: 0.6,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.022, 6, 20), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.20;
  group.add(ring);

  let title = '';
  if (type === 'jersey') {
    title = '军工联名迷彩运动球衣';
    const tex = makeSignTex(['10', 'CFBJ × CAMO'], {
      w: 220, h: 220, bg: '#8FA382', fg: '#FAF4E4', fg2: '#F2C866', border: '#758969', fs: 76, fs2: 24, radius: 14,
    });
    const torso = new THREE.Mesh(roundedBoxGeo(0.40, 0.48, 0.15, 0.05), new THREE.MeshStandardMaterial({ color: 0xFFFFFF, map: tex, roughness: 0.84 }));
    spinner.add(torso);
    [-0.24, 0.24].forEach((sx, idx) => {
      const sl = new THREE.Mesh(roundedBoxGeo(0.16, 0.20, 0.13, 0.04), clayMat(0x7A8F6E, 0.84));
      sl.position.set(sx, 0.12, 0);
      sl.rotation.z = (idx === 0 ? 1 : -1) * 0.40;
      spinner.add(sl);
    });
  } else if (type === 'tshirt') {
    title = '少年探险纯棉 T 恤';
    const tex = makeSignTex(['★', 'DREAM CAMP'], {
      w: 220, h: 220, bg: '#F7F0E2', fg: '#E5AC4B', fg2: '#4B4136', border: '#D8CCB4', fs: 62, fs2: 26, radius: 14,
    });
    const torso = new THREE.Mesh(roundedBoxGeo(0.38, 0.46, 0.14, 0.05), new THREE.MeshStandardMaterial({ color: 0xFFFFFF, map: tex, roughness: 0.84 }));
    spinner.add(torso);
    [-0.23, 0.23].forEach((sx, idx) => {
      const sl = new THREE.Mesh(roundedBoxGeo(0.15, 0.18, 0.12, 0.04), clayMat(0xF7F0E2, 0.84));
      sl.position.set(sx, 0.11, 0);
      sl.rotation.z = (idx === 0 ? 1 : -1) * 0.36;
      spinner.add(sl);
    });
  } else if (type === 'cap') {
    title = '小迷彩软胶棒球帽';
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54), clayMat(0x8FA382, 0.84));
    crown.position.y = -0.02;
    const visor = new THREE.Mesh(roundedBoxGeo(0.26, 0.04, 0.20, 0.015), clayMat(0x738867, 0.84));
    visor.position.set(0, -0.01, 0.16);
    visor.rotation.x = 0.12;
    const patch = new THREE.Mesh(roundedBoxGeo(0.10, 0.06, 0.02, 0.01), clayMat(0xE8B455, 0.78));
    patch.position.set(0, 0.06, 0.165);
    spinner.add(crown, visor, patch);
  } else {
    title = '十周年卡其联名托特包';
    const tex = makeSignTex(['足球小将 × 文创', '10TH EXPLORER'], {
      w: 240, h: 240, bg: '#E6DAC3', fg: '#5D7053', fg2: '#6E8463', border: '#8FA382', fs: 28, fs2: 24, radius: 16,
    });
    const bag = new THREE.Mesh(roundedBoxGeo(0.36, 0.38, 0.14, 0.04), new THREE.MeshStandardMaterial({ color: 0xFFFFFF, map: tex, roughness: 0.84 }));
    bag.position.y = -0.04;
    spinner.add(bag);
    [-0.042, 0.042].forEach((hz) => {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.02, 6, 14, Math.PI), clayMat(0x738867, 0.84));
      strap.position.set(0, 0.15, hz);
      spinner.add(strap);
    });
  }

  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
  hit.userData.dreamAction = 'merch_item';
  hit.userData.merchItem = group;
  group.add(hit);

  let active = false;
  let lift = 0;
  group.userData.title = title;
  group.userData.hitMesh = hit;
  group.userData.setPreview = (val) => { active = val; };
  group.userData.toggle = () => { active = !active; return active; };
  group.userData.update = (dt) => {
    lift += ((active ? 1 : 0) - lift) * Math.min(1, dt * 8);
    spinner.position.y = lift * 0.44;
    spinner.scale.setScalar(1 + lift * 0.44);
    ringMat.opacity = lift * 0.85;
    if (lift > 0.02) spinner.rotation.y += dt * 2.4;
    else spinner.rotation.y *= 0.88;
  };
  return group;
}

/** 原木挂衣架 + 军工展示木箱 + 4 件可点击旋转预览文创单品 */
export function buildMerchDisplaySetProp() {
  const group = new THREE.Group();
  group.name = 'DreamMerchDisplaySet';
  const root = new THREE.Group();
  root.scale.setScalar(S * 0.82);
  group.add(root);

  const wood = clayMat(0xBA8E62, 0.85);
  const crateMat = clayMat(0x8FA382, 0.86);
  const crateTrim = clayMat(0xD8CCB4, 0.86);

  const rack = new THREE.Group();
  rack.position.set(-0.55, 0, 0.18);
  [-0.62, 0.62].forEach((rx) => {
    [-0.25, 0.25].forEach((rz, idx) => {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 1.40, 4, 8), wood);
      leg.position.set(rx, 0.72, rz * 0.65);
      leg.rotation.x = idx === 0 ? 0.20 : -0.20;
      rack.add(leg);
    });
  });
  const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 1.44, 4, 8), wood);
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 1.40;
  const shelf = new THREE.Mesh(roundedBoxGeo(1.22, 0.06, 0.40, 0.02), wood);
  shelf.position.y = 0.20;
  rack.add(bar, shelf);
  root.add(rack);

  const crateA = new THREE.Mesh(roundedBoxGeo(0.78, 0.50, 0.62, 0.06), crateMat);
  crateA.position.set(0.82, 0.25, 0.12);
  const lidA = new THREE.Mesh(roundedBoxGeo(0.82, 0.06, 0.66, 0.03), crateTrim);
  lidA.position.set(0.82, 0.52, 0.12);
  const crateB = new THREE.Mesh(roundedBoxGeo(0.66, 0.38, 0.56, 0.05), clayMat(0xC69C6E, 0.86));
  crateB.position.set(1.42, 0.19, 0.45);
  crateB.rotation.y = -0.25;
  root.add(crateA, lidA, crateB);

  const jersey = buildMerchItem('jersey');
  jersey.position.set(-0.85, 1.04, 0.18);
  const tshirt = buildMerchItem('tshirt');
  tshirt.position.set(-0.24, 1.04, 0.18);
  const cap = buildMerchItem('cap');
  cap.position.set(0.82, 0.62, 0.12);
  const tote = buildMerchItem('tote');
  tote.position.set(1.42, 0.62, 0.45);
  tote.rotation.y = -0.25;

  const items = [jersey, tshirt, cap, tote];
  items.forEach((it) => root.add(it));

  group.userData.items = items;
  group.userData.hitMeshes = items.map((it) => it.userData.hitMesh);
  group.userData.selectItem = (target) => {
    const nowOn = target.userData.toggle();
    if (nowOn) items.forEach((it) => { if (it !== target) it.userData.setPreview(false); });
    return { active: nowOn, title: target.userData.title };
  };
  group.userData.update = (dt) => items.forEach((it) => it.userData.update(dt));
  return group;
}

/** 全民共创积木沙盘拼搭桌（点击随机拼出 4 套球迷自建微缩模型！） */
export function buildBlockSandboxTableProp() {
  const group = new THREE.Group();
  group.name = 'CoCreationBlockSandboxTable';
  const root = new THREE.Group();
  root.scale.setScalar(S * 0.82);
  group.add(root);

  const wood = clayMat(0xC4986A, 0.85);
  const darkWood = clayMat(0x9E754C, 0.86);

  const top = new THREE.Mesh(roundedBoxGeo(2.45, 0.13, 1.66, 0.06), wood);
  top.position.y = 0.64;
  root.add(top);

  [[-1.02, -0.62], [1.02, -0.62], [-1.02, 0.62], [1.02, 0.62]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.48, 4, 10), darkWood);
    leg.position.set(lx, 0.30, lz);
    root.add(leg);
  });
  [[0, 1.06], [1.42, 0]].forEach(([sx, sz]) => {
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.08, 14), wood);
    seat.position.set(sx, 0.36, sz);
    const sLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.10, 0.32, 10), darkWood);
    sLeg.position.set(sx, 0.16, sz);
    root.add(seat, sLeg);
  });

  const matBoard = new THREE.Mesh(roundedBoxGeo(1.66, 0.05, 1.16, 0.025), clayMat(0x9EB48B, 0.86));
  matBoard.position.set(-0.14, 0.73, 0);
  root.add(matBoard);

  [[0.84, -0.46, 0xE2765A], [0.98, -0.26, 0xE7B85D], [0.80, -0.18, 0x79A4BE]].forEach(([px, pz, col]) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.068, 0.15, 10), clayMat(col, 0.82));
    b.position.set(px, 0.78, pz);
    root.add(b);
  });

  const signTex = makeSignTex(['全民共创积木沙盘 · 点我拼搭'], {
    w: 360, h: 86, bg: '#FFF9EC', fg: '#4E4133', border: '#9E754C', fs: 26, radius: 14,
  });
  const frontSign = makePlaque(1.26, 0.30, 0.04, 0x9E754C, signTex);
  frontSign.position.set(-0.14, 0.54, 0.84);
  root.add(frontSign);

  const buildStage = new THREE.Group();
  buildStage.position.set(-0.14, 0.76, 0);
  root.add(buildStage);

  const blueprints = [
    {
      name: '球迷作品 #1：「红色助威迷你看台」',
      blocks: [
        { t: 'box', s: [1.10, 0.10, 0.22], p: [0, 0.05, -0.20], c: 0xE6DAC3 },
        { t: 'box', s: [1.10, 0.20, 0.20], p: [0, 0.10, -0.34], c: 0xDF785C },
        { t: 'box', s: [1.20, 0.08, 0.38], p: [0, 0.44, -0.30], c: 0x5B7B9C },
        { t: 'box', s: [0.44, 0.22, 0.06], p: [0, 0.11, 0.30], c: 0xFAF5EA },
        { t: 'cyl', r: 0.058, h: 0.15, p: [-0.28, 0.22, -0.20], c: 0xE7B85D },
        { t: 'cyl', r: 0.058, h: 0.15, p: [0.28, 0.22, -0.20], c: 0x7BA7C2 },
      ],
    },
    {
      name: '球迷作品 #2：「冠军凯旋双塔拱门」',
      blocks: [
        { t: 'box', s: [0.24, 0.44, 0.24], p: [-0.38, 0.22, 0], c: 0x5B7B9C },
        { t: 'box', s: [0.24, 0.44, 0.24], p: [0.38, 0.22, 0], c: 0x5B7B9C },
        { t: 'box', s: [1.08, 0.15, 0.26], p: [0, 0.50, 0], c: 0xE7B85D },
        { t: 'box', s: [0.50, 0.13, 0.20], p: [0, 0.63, 0], c: 0xDF785C },
        { t: 'sphere', r: 0.095, p: [0, 0.26, 0.24], c: 0xE7B85D },
      ],
    },
    {
      name: '球迷作品 #3：「青训远征积木小巴士」',
      blocks: [
        { t: 'box', s: [0.92, 0.26, 0.42], p: [0, 0.18, 0], c: 0xDF785C },
        { t: 'box', s: [0.72, 0.18, 0.38], p: [-0.04, 0.38, 0], c: 0xFAF3E3 },
        { t: 'cyl', r: 0.085, h: 0.46, p: [-0.26, 0.085, 0], c: 0x463C32, rotX: true },
        { t: 'cyl', r: 0.085, h: 0.46, p: [0.26, 0.085, 0], c: 0x463C32, rotX: true },
        { t: 'box', s: [0.22, 0.32, 0.22], p: [-0.62, 0.16, -0.22], c: 0x8FA382 },
      ],
    },
    {
      name: '球迷作品 #4：「星空露营大屏观赛小院」',
      blocks: [
        { t: 'box', s: [0.84, 0.44, 0.10], p: [0, 0.22, -0.30], c: 0x496580 },
        { t: 'box', s: [0.70, 0.30, 0.12], p: [0, 0.23, -0.29], c: 0x9BC4AE },
        { t: 'cone', r: 0.22, h: 0.34, p: [-0.42, 0.17, 0.16], c: 0xE6DAC3 },
        { t: 'cone', r: 0.20, h: 0.30, p: [0.42, 0.15, 0.16], c: 0x8FA382 },
        { t: 'cyl', r: 0.09, h: 0.10, p: [0, 0.05, 0.20], c: 0xE2765A },
      ],
    },
  ];

  let curBp = -1;
  let pieces = [];
  function buildNext(instant = false) {
    while (buildStage.children.length) buildStage.remove(buildStage.children[0]);
    pieces = [];
    curBp = (curBp + 1) % blueprints.length;
    const bp = blueprints[curBp];
    bp.blocks.forEach((b, idx) => {
      let mesh;
      if (b.t === 'box') mesh = new THREE.Mesh(roundedBoxGeo(b.s[0], b.s[1], b.s[2], 0.025), clayMat(b.c, 0.84));
      else if (b.t === 'cyl') {
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(b.r, b.r, b.h, 12), clayMat(b.c, 0.84));
        if (b.rotX) mesh.rotation.x = Math.PI / 2;
      } else if (b.t === 'sphere') mesh = new THREE.Mesh(new THREE.SphereGeometry(b.r, 10, 8), clayMat(b.c, 0.82));
      else mesh = new THREE.Mesh(new THREE.ConeGeometry(b.r, b.h, 10), clayMat(b.c, 0.84));
      mesh.position.set(b.p[0], instant ? b.p[1] : b.p[1] + 0.8, b.p[2]);
      mesh.scale.setScalar(instant ? 1 : 0.001);
      buildStage.add(mesh);
      pieces.push({ mesh, targetY: b.p[1], delay: idx * 0.06, elapsed: 0, done: instant });
    });
    return bp.name;
  }
  buildNext(true);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 1.9), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.75;
  hit.userData.dreamAction = 'sandbox';
  root.add(hit);

  group.userData.hitMesh = hit;
  group.userData.buildNext = () => buildNext(false);
  group.userData.update = (dt) => {
    pieces.forEach((pc) => {
      if (pc.done) return;
      pc.elapsed += dt;
      if (pc.elapsed < pc.delay) return;
      const t = Math.min(1, (pc.elapsed - pc.delay) / 0.32);
      const easeOut = 1 - Math.pow(1 - t, 3);
      pc.mesh.position.y = pc.targetY + (1 - easeOut) * 0.78;
      pc.mesh.scale.setScalar(t < 1 ? easeOut * (1 + Math.sin(t * Math.PI) * 0.2) : 1);
      if (t >= 1) {
        pc.mesh.position.y = pc.targetY;
        pc.mesh.scale.setScalar(1);
        pc.done = true;
      }
    });
  };
  return group;
}

/** 队史线索投稿复古小邮箱（点击红旗立起 + 封蜡信件飞入！） */
export function buildHistoryMailboxProp() {
  const group = new THREE.Group();
  group.name = 'TeamHistoryMailbox';
  const root = new THREE.Group();
  root.scale.setScalar(S * 0.90);
  group.add(root);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.10, 14), clayMat(0xD8CEBC, 0.88));
  base.position.y = 0.05;
  const post = new THREE.Mesh(roundedBoxGeo(0.14, 0.78, 0.14, 0.04), clayMat(0xAD8359, 0.86));
  post.position.y = 0.45;
  root.add(base, post);

  const boxRoot = new THREE.Group();
  boxRoot.position.y = 0.94;
  root.add(boxRoot);

  const sageMat = clayMat(0x8FA382, 0.84);
  const lower = new THREE.Mesh(roundedBoxGeo(0.46, 0.24, 0.62, 0.06), sageMat);
  lower.position.y = 0.06;
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.62, 16), sageMat);
  dome.rotation.x = Math.PI / 2;
  dome.position.y = 0.18;
  const slotRim = new THREE.Mesh(roundedBoxGeo(0.32, 0.07, 0.04, 0.02), clayMat(0xFAF3E3, 0.84));
  slotRim.position.set(0, 0.20, 0.31);
  const mailTex = makeSignTex(['队史线索箱', '2020–2022 征集'], {
    w: 256, h: 120, bg: '#FAF3E3', fg: '#C9543D', fg2: '#6A5E4E', border: '#8FA382', fs: 32, fs2: 20, radius: 14,
  });
  const badge = makePlaque(0.38, 0.18, 0.03, 0xFAF3E3, mailTex);
  badge.position.set(0, 0.02, 0.31);
  boxRoot.add(lower, dome, slotRim, badge);

  const flagPivot = new THREE.Group();
  flagPivot.position.set(0.25, 0.12, 0.08);
  flagPivot.rotation.x = Math.PI / 2;
  const fStem = new THREE.Mesh(roundedBoxGeo(0.03, 0.24, 0.03, 0.01), clayMat(0xDF5B44, 0.82));
  fStem.position.y = 0.12;
  const fHead = new THREE.Mesh(roundedBoxGeo(0.03, 0.10, 0.14, 0.015), clayMat(0xDF5B44, 0.82));
  fHead.position.set(0, 0.21, 0.06);
  flagPivot.add(fStem, fHead);
  boxRoot.add(flagPivot);

  const letter = new THREE.Group();
  const env = new THREE.Mesh(roundedBoxGeo(0.22, 0.15, 0.025, 0.01), clayMat(0xFAF3E3, 0.84));
  const seal = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), clayMat(0xDF5B44, 0.80));
  seal.position.z = 0.016;
  letter.add(env, seal);
  letter.visible = false;
  boxRoot.add(letter);

  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.5, 10), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.75;
  hit.userData.dreamAction = 'mailbox';
  root.add(hit);

  let animT = 0;
  let mailCount = 12;
  group.userData.hitMesh = hit;
  group.userData.sendClue = () => {
    animT = 1.05;
    mailCount++;
    letter.visible = true;
    return mailCount;
  };
  group.userData.update = (dt) => {
    if (animT > 0) {
      animT = Math.max(0, animT - dt);
      const p = 1 - animT / 1.05;
      if (p < 0.65) {
        const lp = p / 0.65;
        letter.visible = true;
        letter.position.set(0, 0.20 + Math.sin(lp * Math.PI) * 0.26, 0.72 - lp * 0.44);
        letter.rotation.x = lp * 1.1;
        letter.scale.setScalar(1 - lp * 0.25);
      } else {
        letter.visible = false;
      }
      flagPivot.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, 0, Math.min(1, p * 3));
      const w = Math.sin(p * Math.PI * 4) * Math.exp(-p * 3);
      boxRoot.rotation.z = w * 0.14;
    } else {
      boxRoot.rotation.z = 0;
    }
  };
  return group;
}
