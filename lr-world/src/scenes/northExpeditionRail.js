// ============================================================================
// 北侧弧形远征铁轨 + 黏土蒸汽小火车 + 2024 荷兰风车/黄潜留洋展台（northExpeditionRail.js）
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignBoard, makeMiniCritter, makePortalArrow,
} from './clayHelpers.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';
import { createExpeditionMist } from './expeditionMist.js';

function createClayLocomotive() {
  const loco = new THREE.Group();
  loco.rotation.order = 'YZX';

  const chassis = new THREE.Mesh(roundedBoxGeo(2.35, 0.34, 1.12, 0.10), clayMat(0x2C3F60, 0.84));
  chassis.position.y = 0.34;

  const cowcatcher = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.52, 0.44, 4), clayMat(0xC94D40, 0.84));
  cowcatcher.rotation.set(0, Math.PI / 4, -Math.PI / 2);
  cowcatcher.position.set(1.25, 0.28, 0);

  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.38, 18), clayMat(0xE0675A, 0.82));
  boiler.rotation.z = Math.PI / 2;
  boiler.position.set(0.32, 0.92, 0);

  const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 8, 22), clayMat(0xF2C866, 0.72));
  brassRing.rotation.y = Math.PI / 2;
  brassRing.position.set(0.55, 0.92, 0);

  const headlamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.20, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xFFF2C8, emissive: 0xF5D27A, emissiveIntensity: 0.65, roughness: 0.5 })
  );
  headlamp.position.set(1.06, 0.92, 0);

  const cab = new THREE.Mesh(roundedBoxGeo(0.92, 1.06, 1.08, 0.12), clayMat(0xE0675A, 0.82));
  cab.position.set(-0.66, 1.02, 0);

  const cabRoof = new THREE.Mesh(roundedBoxGeo(1.12, 0.15, 1.24, 0.05), clayMat(0xFAF3E6, 0.84));
  cabRoof.position.set(-0.66, 1.62, 0);

  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.55, 12), clayMat(0x3A322C, 0.84));
  chimney.position.set(0.72, 1.48, 0);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), clayMat(0xF2C866, 0.70));
  dome.position.set(0.18, 1.44, 0);

  loco.add(chassis, cowcatcher, boiler, brassRing, headlamp, cab, cabRoof, chimney, dome);

  [-0.74, 0, 0.74].forEach((wx) => {
    [-0.56, 0.56].forEach((wz) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.11, 14), clayMat(0x3A322C, 0.82));
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.22, wz);
      loco.add(wheel);
    });
  });

  const driver = makeMiniCritter('bear', 0x3554A8, 0.56);
  driver.position.set(-0.64, 0.98, 0);
  driver.rotation.y = Math.PI / 2;
  loco.add(driver);

  const puffs = [];
  const puffGeo = new THREE.SphereGeometry(0.22, 10, 8);
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(
      puffGeo,
      new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.82, depthWrite: false })
    );
    puff.userData.ph = i / 4;
    loco.add(puff);
    puffs.push(puff);
  }

  return { loco, puffs };
}

function createClayCarriage(idx, colorHex) {
  const car = new THREE.Group();
  car.rotation.order = 'YZX';

  const base = new THREE.Mesh(roundedBoxGeo(1.88, 0.26, 1.04, 0.08), clayMat(0x2C3F60, 0.84));
  base.position.y = 0.28;
  const body = new THREE.Mesh(roundedBoxGeo(1.82, 0.30, 1.0, 0.08), clayMat(colorHex, 0.83));
  body.position.y = 0.54;

  const benchL = new THREE.Mesh(roundedBoxGeo(0.44, 0.14, 0.80, 0.04), clayMat(0xC99A6B, 0.85));
  benchL.position.set(-0.42, 0.68, 0);
  const benchR = benchL.clone();
  benchR.position.x = 0.42;
  car.add(base, body, benchL, benchR);

  [[-0.78, -0.44], [0.78, -0.44], [-0.78, 0.44], [0.78, 0.44]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.90, 8), clayMat(0xFAF3E6, 0.84));
    post.position.set(px, 1.04, pz);
    car.add(post);
  });

  const roof = new THREE.Mesh(roundedBoxGeo(1.88, 0.12, 1.12, 0.06), clayMat(idx % 2 ? 0xFAF3E6 : colorHex, 0.82));
  roof.position.y = 1.50;
  car.add(roof);

  [-0.58, 0.58].forEach((wx) => {
    [-0.52, 0.52].forEach((wz) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 12), clayMat(0x3A322C, 0.82));
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.18, wz);
      car.add(w);
    });
  });

  const cA = makeMiniCritter(idx % 2 ? 'rabbit' : 'bear', idx === 1 ? 0xE0675A : 0x3554A8, 0.48);
  cA.position.set(-0.42, 0.66, 0);
  cA.rotation.y = Math.PI / 2;
  const cB = makeMiniCritter(idx % 2 ? 'cat' : 'lion', 0x7FB7A8, 0.48);
  cB.position.set(0.42, 0.66, 0);
  cB.rotation.y = Math.PI / 2;
  car.add(cA, cB);

  return car;
}

export function buildNorthExpeditionRailway(scene, railwayCfg) {
  const rawPts = railwayCfg?.controlPoints || [
    [-21.8, -12.4], [-14.4, -14.6], [-7.0, -16.0], [0.0, -16.5],
    [7.0, -16.0], [14.4, -14.6], [19.8, -12.6], [22.2, -15.8],
    [17.4, -19.2], [7.8, -20.4], [-7.8, -20.4], [-18.6, -19.2], [-24.4, -15.6],
  ];

  const railGroup = new THREE.Group();
  railGroup.name = 'NorthExpeditionRailway';
  scene.add(railGroup);

  const trackCurve = new THREE.CatmullRomCurve3(
    rawPts.map(([x, z]) => new THREE.Vector3(x, 0.05, z)),
    true,
    'catmullrom',
    0.45
  );

  const len = trackCurve.getLength();
  const sleeperCount = Math.max(40, Math.floor(len / 0.82));
  const sleeperGeo = roundedBoxGeo(0.24, 0.06, 1.32, 0.02);
  const sleeperMat = clayMat(0x9E754D, 0.88);
  const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
  sleepers.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const railPtsL = [];
  const railPtsR = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < sleeperCount; i++) {
    const u = i / sleeperCount;
    const p = trackCurve.getPointAt(u);
    const t = trackCurve.getTangentAt(u).normalize();
    const n = new THREE.Vector3().crossVectors(up, t).normalize();
    dummy.position.set(p.x, 0.03, p.z);
    dummy.rotation.set(0, Math.atan2(t.x, t.z) + Math.PI * 0.5, 0);
    dummy.updateMatrix();
    sleepers.setMatrixAt(i, dummy.matrix);
    if (i % 2 === 0) {
      railPtsL.push(p.clone().addScaledVector(n, 0.40).setY(0.09));
      railPtsR.push(p.clone().addScaledVector(n, -0.40).setY(0.09));
    }
  }
  sleepers.instanceMatrix.needsUpdate = true;
  railGroup.add(sleepers);

  const railMat = clayMat(0x6D727A, 0.62, 0.18);
  [railPtsL, railPtsR].forEach((pts) => {
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 150, 0.044, 6, true), railMat);
    mesh.castShadow = true;
    railGroup.add(mesh);
  });

  // 4-unit clay train (1 locomotive + 3 pastel carriages)
  const { loco, puffs } = createClayLocomotive();
  const carriageColors = [0xF2C866, 0x9DC3E0, 0x7FB7A8];
  const carUnits = [loco, ...carriageColors.map((col, idx) => createClayCarriage(idx, col))];
  const wrappedCars = carUnits.map((car, idx) => {
    const wrap = new THREE.Group();
    car.position.set(0, 0, 0);
    car.rotation.y = -Math.PI * 0.5;
    wrap.add(car);
    railGroup.add(wrap);
    return { wrap, offsetDist: idx * 2.48 };
  });

  const mist = createExpeditionMist(railGroup, trackCurve);
  let progress = 0.06;
  let elapsed = 0;
  const speed = 2.85; // units/sec

  function update(dt, camera, playerPosition) {
    elapsed += dt;
    mist.update(elapsed, dt, camera, playerPosition);
    progress = (progress + (speed * dt) / len) % 1;

    for (const item of wrappedCars) {
      const u = (((progress - item.offsetDist / len) % 1) + 1) % 1;
      const p = trackCurve.getPointAt(u);
      const t = trackCurve.getTangentAt(u).normalize();
      item.wrap.position.set(p.x, 0.04, p.z);
      item.wrap.rotation.y = Math.atan2(t.x, t.z);
    }

    puffs.forEach((pf) => {
      const phase = (elapsed * 0.85 + pf.userData.ph) % 1;
      pf.position.set(0.72 - phase * 0.55, 1.80 + phase * 1.15, 0);
      const s = 0.65 + phase * 1.15;
      pf.scale.setScalar(s);
      pf.material.opacity = (1 - phase) * 0.65;
    });
  }

  function setDetailLevel(factor = 1) {
    const showDetails = factor > 0.35;
    puffs.forEach((pf) => { pf.visible = showDetails; });
  }

  // Initial placement
  update(0.016);

  return {
    railGroup,
    trackCurve,
    landingAtSign: mist.landingAtSign,
    update,
    setDetailLevel,
  };
}

// ============================================================================
// 04 · 2024 荷兰风车 & 黄潜留洋站台（Overseas2024Scene）
// ============================================================================
export class Overseas2024Scene {
  constructor(scene, world, cx = 3.8, cz = -13.0, { rotDeg = -2, scale = 0.92 } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.state = 'ready';
    this.time = 0;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    scene.add(this.root);

    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);

    this.clickables = [];
    this.detailNodes = [];
    this.sails = null;
    this.propeller = null;
    this.portalArrow = null;
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, 3.2 * this.scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.15 * this.scale, this.cz);
  }

  async init() {
    // Left half: 2024 Holland Marveld Cup Windmill Mound
    const millGroup = new THREE.Group();
    millGroup.position.set(-1.35, 0, 0);

    const mound = new THREE.Mesh(roundedBoxGeo(3.2, 0.16, 2.8, 0.10), clayMat(0x8FBA7C, 0.88));
    mound.position.y = 0.08;
    const millBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.72, 1.85, 12), clayMat(0xC9704C, 0.85));
    millBody.position.set(-0.45, 1.04, -0.35);
    const millRoof = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.56, 12), clayMat(0x2E4368, 0.84));
    millRoof.position.set(-0.45, 2.20, -0.35);

    const sails = new THREE.Group();
    sails.position.set(-0.45, 1.82, 0.22);
    for (let b = 0; b < 4; b++) {
      const arm = new THREE.Group();
      arm.rotation.z = (b * Math.PI) / 2;
      const spar = new THREE.Mesh(roundedBoxGeo(0.08, 1.12, 0.04, 0.01), clayMat(0xFAF3E6, 0.84));
      spar.position.y = 0.56;
      const sail = new THREE.Mesh(roundedBoxGeo(0.28, 0.76, 0.02, 0.01), clayMat(0xF6D988, 0.82));
      sail.position.set(0.14, 0.68, 0.02);
      arm.add(spar, sail);
      sails.add(arm);
    }
    this.sails = sails;

    const millBoard = makeSignBoard(['2024 荷兰 Marveld 杯', '2:0 胜多特 · 1:1 平巴萨'], {
      w: 2.0, h: 0.78, postH: 0.45, border: '#3B7A69', fg: '#2C5C4F', fs: 24, fs2: 17,
    });
    millBoard.position.set(0.88, 0.16, 0.15);
    this.detailNodes.push(millBoard);

    const mascot = makeMiniCritter('cat', 0xE0675A, 0.56);
    mascot.position.set(0.82, 0.16, 0.82);

    const tulipCols = [0xE0675A, 0xF2C866, 0xE89BB5, 0xF08C4B];
    const tulipBed = new THREE.Group();
    for (let ti = 0; ti < 5; ti++) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 6), clayMat(0x5F8D54, 0.85));
      stem.position.set(-1.15 + ti * 0.28, 0.29, 0.95);
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), clayMat(tulipCols[ti % tulipCols.length], 0.75));
      bud.position.set(-1.15 + ti * 0.28, 0.44, 0.95);
      tulipBed.add(stem, bud);
    }
    this.detailNodes.push(tulipBed);

    millGroup.add(mound, millBody, millRoof, sails, millBoard, mascot, tulipBed);

    // Right half: 2025 Villarreal Yellow Submarine
    const subGroup = new THREE.Group();
    subGroup.position.set(1.85, 0, 0.15);

    const subBase = new THREE.Mesh(roundedBoxGeo(2.8, 0.16, 2.4, 0.10), clayMat(0x9DC3E0, 0.86));
    subBase.position.y = 0.08;
    const subHull = new THREE.Mesh(new THREE.CapsuleGeometry(0.50, 1.15, 8, 16), clayMat(0xFAD542, 0.80));
    subHull.rotation.z = Math.PI / 2;
    subHull.position.set(-0.15, 0.72, -0.15);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 0.58, 12), clayMat(0x2A5290, 0.82));
    tower.position.set(-0.15, 1.32, -0.15);
    const periscope = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.48, 8), clayMat(0xFAF3E6, 0.80));
    periscope.position.set(-0.15, 1.78, -0.15);
    const scopeHead = new THREE.Mesh(roundedBoxGeo(0.20, 0.11, 0.11, 0.03), clayMat(0x2A5290, 0.78));
    scopeHead.position.set(-0.07, 2.02, -0.15);

    const prop = new THREE.Group();
    prop.position.set(-1.08, 0.72, -0.15);
    for (let k = 0; k < 3; k++) {
      const blade = new THREE.Mesh(roundedBoxGeo(0.04, 0.36, 0.12, 0.02), clayMat(0xE0675A, 0.82));
      blade.rotation.x = (k * Math.PI * 2) / 3;
      prop.add(blade);
    }
    this.propeller = prop;

    const subBoard = makeSignBoard(['2025 · 黄潜启航', '刘凯源签约比利亚雷亚尔 #9'], {
      w: 2.0, h: 0.78, postH: 0.45, border: '#2A5290', fg: '#2A5290', fs: 24, fs2: 17,
    });
    subBoard.position.set(0.85, 0.16, 0.65);
    this.detailNodes.push(subBoard);

    subGroup.add(subBase, subHull, tower, periscope, scopeHead, prop, subBoard);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.8, 3.2), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0.2, 1.3, 0);
    hit.userData.onStageClick = () => {
      sfx.chime?.(2);
      getStoryDialogueUI().showDialogue({
        speaker: '2024–2025 · 欧洲留洋双星站',
        speakerColor: '#3B7A69',
        html: '<b>2024 荷兰 Marveld 杯</b>小将 2:0 胜多特、1:1 战平巴萨；<b>2025 年</b>刘凯源等小将接连登上西班牙黄色潜水艇等欧洲青训舞台！',
        hint: '点击继续 ▼',
      });
    };
    this.clickables.push(hit);

    this.portalArrow = makePortalArrow(2.6);
    this.portalArrow.visible = false;
    this.detailNodes.push(this.portalArrow);

    this.house.add(millGroup, subGroup, hit, this.portalArrow);
    return this;
  }

  setDetailLevel(factor = 1) {
    const show = factor > 0.35;
    this.detailNodes.forEach((n) => {
      n.visible = show && n !== this.portalArrow;
    });
  }

  update(dt) {
    this.time += dt;
    if (this.sails) this.sails.rotation.z -= dt * 1.45;
    if (this.propeller) this.propeller.rotation.x += dt * 4.5;
    return null;
  }
}

// ============================================================================
// 2026 留洋签约小站台（Club2026Scene）：拉玛西亚红蓝拱门 / 西班牙人蓝白球衣架
// ============================================================================
function stripedTex(c1, c2, stripes = 6) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 16;
  const ctx = cv.getContext('2d');
  const w = cv.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.fillRect(i * w, 0, w + 1, cv.height);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Club2026Scene {
  constructor(scene, world, cx, cz, {
    rotDeg = 0, scale = 0.9, kind = 'arch', c1 = '#A8324C', c2 = '#2B4C9A',
    lines = ['2026', ''], speaker = '', html = '', critter = 'bear',
  } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.opts = { kind, c1, c2, lines, speaker, html, critter };
    this.state = 'ready';
    this.time = 0;
    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    scene.add(this.root);
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.clickables = [];
    this.detailNodes = [];
    this.flag = null;
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, 2.6 * this.scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.0 * this.scale, this.cz);
  }

  async init() {
    const { kind, c1, c2, lines, speaker, html, critter } = this.opts;
    const col1 = new THREE.Color(c1).getHex();
    const col2 = new THREE.Color(c2).getHex();
    const pad = new THREE.Mesh(roundedBoxGeo(3.6, 0.16, 2.8, 0.10), clayMat(0xEFE4CF, 0.88));
    pad.position.y = 0.08;
    const trim = new THREE.Mesh(roundedBoxGeo(3.7, 0.05, 2.9, 0.03), clayMat(col2, 0.84));
    trim.position.y = 0.02;
    this.house.add(trim, pad);

    if (kind === 'arch') {
      const stripeMat = new THREE.MeshStandardMaterial({ map: stripedTex(c1, c2, 8), roughness: 0.84 });
      [-1, 1].forEach((s) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 1.7, 14), stripeMat);
        pillar.position.set(s * 1.05, 1.01, -0.5);
        this.house.add(pillar);
      });
      const arc = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.17, 10, 28, Math.PI), stripeMat);
      arc.position.set(0, 1.86, -0.5);
      const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 18), clayMat(0xF2C866, 0.7));
      crest.rotation.x = Math.PI / 2;
      crest.position.set(0, 2.92, -0.42);
      this.house.add(arc, crest);
    } else {
      // 蓝白条纹球衣展架 + 小球门
      const shirtMat = new THREE.MeshStandardMaterial({ map: stripedTex(c1, c2, 7), roughness: 0.84 });
      const body = new THREE.Mesh(roundedBoxGeo(0.92, 1.0, 0.16, 0.06), shirtMat);
      body.position.set(-0.6, 1.36, -0.55);
      const sleeveL = new THREE.Mesh(roundedBoxGeo(0.36, 0.3, 0.14, 0.05), shirtMat);
      sleeveL.position.set(-1.2, 1.7, -0.55);
      sleeveL.rotation.z = 0.5;
      const sleeveR = sleeveL.clone();
      sleeveR.position.x = 0.0;
      sleeveR.rotation.z = -0.5;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.9, 8), clayMat(0x8C745A, 0.85));
      pole.position.set(-0.6, 1.03, -0.68);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8), clayMat(0x8C745A, 0.85));
      bar.rotation.z = Math.PI / 2;
      bar.position.set(-0.6, 1.9, -0.66);
      this.house.add(pole, bar, body, sleeveL, sleeveR);
      const white = clayMat(0xFAF6EE, 0.8);
      const netMat = clayMat(0xDDE5EE, 0.85);
      const gp = (x, z = -0.55, h = 0.8, mat = white) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, h, 8), mat);
        p.position.set(x, 0.16 + h * 0.5, z);
        this.house.add(p);
      };
      gp(0.65); gp(1.55);
      const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.94, 8), white);
      cross.rotation.z = Math.PI / 2;
      cross.position.set(1.1, 0.96, -0.55);
      const backBot = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.92, 8), netMat);
      backBot.rotation.z = Math.PI / 2;
      backBot.position.set(1.1, 0.18, -1.02);
      const backTop = backBot.clone();
      backTop.position.set(1.1, 0.86, -1.02);
      gp(0.65, -1.02, 0.70, netMat); gp(1.55, -1.02, 0.70, netMat);
      this.house.add(cross, backBot, backTop);
    }

    const board = makeSignBoard(lines, {
      w: 1.9, h: 0.72, postH: 0.4, border: c2, fg: c2, fs: 24, fs2: 17,
    });
    board.position.set(kind === 'arch' ? 1.05 : 0.9, 0.16, 0.75);
    board.rotation.y = -0.18;
    this.detailNodes.push(board);

    const mascot = makeMiniCritter(critter, col1, 0.56);
    mascot.position.set(kind === 'arch' ? -0.95 : -0.3, 0.16, 0.6);
    this.house.add(board, mascot);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.6, 2.8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, 1.2, 0);
    hit.userData.onStageClick = () => {
      sfx.chime?.(2);
      getStoryDialogueUI().showDialogue({ speaker, speakerColor: c1, html, hint: '点击继续 ▼' });
    };
    this.clickables.push(hit);
    this.house.add(hit);
    this.house.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return this;
  }

  setDetailLevel(factor = 1) {
    const show = factor > 0.35;
    this.detailNodes.forEach((n) => { n.visible = show; });
  }

  update(dt) {
    this.time += dt;
    return null;
  }
}
