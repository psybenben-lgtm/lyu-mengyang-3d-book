// ============================================================================
// 奖杯同行展示区 · 5 座真实冠军奖杯模型与展台构建器（scenes/trophyModels.js）
// 设计准则：
//   - 展台保持纯净无字（不在 3D 远景放看不清的小铭牌）
//   - 鼠标移到奖杯上时点亮柔和金光光环与轻微上浮提示
//   - 点击奖杯时才弹出故事 UI 对话框展示标题与介绍
// ============================================================================
import * as THREE from 'three';
import { clayMat, roundedBoxGeo } from './clayHelpers.js';
import { canvasTexture, FONT } from '../textures.js';

export const TROPHY_PEDESTAL_RADIUS = 0.84;

export const REAL_TROPHY_SPECS = [
  {
    id: 'surf_cup',
    title: '西班牙 Surf Cup 女足 U12 奖杯',
    date: '2026 年 11 月 29 日',
    team: '中国女足小将 U12',
    desc: '决赛点球 5 比 3 胜阿森纳女足梯队，夺得 U12 组冠军。',
    x: -5.95,
    z: -2.0,
    rotY: 0.14,
    height: 2.43,
  },
  {
    id: 'italy',
    title: '意大利 Sigismondi Cup 奖杯',
    date: '2026 年 6 月 2 日',
    team: '中国足球小将 2014 级',
    desc: '决赛点球 5 比 4 胜埃弗顿 U12，七战全胜夺冠。',
    x: -2.95,
    z: -2.35,
    rotY: 0.09,
    height: 3.38,
  },
  {
    id: 'japan_1',
    title: '日本 PORTA FESTA ELITE · 精英赛奖杯',
    date: '2026 年 10 月 3 日',
    team: '中国足球小将 2016 级',
    desc: '黄予韬打进制胜球，决赛 1 比 0 胜 FC PORTA，拿下首冠。',
    x: 2.95,
    z: -2.35,
    rotY: -0.09,
    height: 1.78,
  },
  {
    id: 'japan_2',
    title: '日本 PORTA FESTA ELITE · 挑战赛奖杯',
    date: '2026 年 10 月 4 日',
    team: '中国足球小将 2016 级',
    desc: '决赛再以 1 比 0 胜 FC PORTA，两天拿下两冠。',
    x: 5.95,
    z: -2.0,
    rotY: -0.14,
    height: 1.78,
  },
  {
    id: 'brava',
    title: '西班牙 Brava 奖杯',
    date: '2026 年 9 月 13 日',
    team: '中国足球小将 2018 级',
    desc: '决赛点球 3 比 2 胜科尔内利亚，九战全胜夺冠。',
    x: 0,
    z: -2.54,
    rotY: 0,
    height: 1.46,
  },
];

let sharedGlowTex = null;
function getSoftHoverGlowTex() {
  if (sharedGlowTex) return sharedGlowTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 122);
  g.addColorStop(0.0, 'rgba(255, 244, 178, 0.95)');
  g.addColorStop(0.35, 'rgba(255, 214, 102, 0.58)');
  g.addColorStop(0.68, 'rgba(255, 196, 68, 0.16)');
  g.addColorStop(1.0, 'rgba(255, 196, 68, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  sharedGlowTex = new THREE.CanvasTexture(c);
  sharedGlowTex.colorSpace = THREE.SRGBColorSpace;
  return sharedGlowTex;
}

function metalMat(hex, rough = 0.26, metal = 0.56, emissiveHex = 0xE8B43C, emissiveIntensity = 0.08) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness: rough,
    metalness: metal,
    emissive: new THREE.Color(emissiveHex),
    emissiveIntensity,
  });
}

function makeRibbon(points, colorHex, width = 0.085, matCache) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const tubeGeo = new THREE.TubeGeometry(curve, 18, width * 0.42, 6, false);
  const mesh = new THREE.Mesh(tubeGeo, matCache(colorHex));
  mesh.scale.set(1.0, 1.0, 0.32);
  mesh.castShadow = true;
  return mesh;
}

function makeSurfCupBadgeTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.fillStyle = '#E8733A';
  ctx.beginPath();
  ctx.ellipse(128, 76, 36, 18, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E6B947';
  ctx.beginPath();
  ctx.ellipse(134, 82, 26, 9, -0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#1E2A3A';
  ctx.fillStyle = '#F7FBFF';
  ctx.font = `900 38px ${FONT}`;
  ctx.strokeText('SURF CUP', 128, 124);
  ctx.fillText('SURF CUP', 128, 124);

  ctx.fillStyle = '#E86A35';
  ctx.font = `900 42px ${FONT}`;
  ctx.strokeText('SALOU', 128, 166);
  ctx.fillText('SALOU', 128, 166);

  ctx.fillStyle = '#1E2A3A';
  ctx.font = `800 22px ${FONT}`;
  ctx.fillText('CHAMPIONS', 128, 206);
  return canvasTexture(c);
}

function makeItalyShieldTex() {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 160, 192);
  ctx.fillStyle = '#25456F';
  ctx.strokeStyle = '#F4F0DA';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(22, 20);
  ctx.lineTo(138, 20);
  ctx.lineTo(138, 108);
  ctx.quadraticCurveTo(138, 152, 80, 176);
  ctx.quadraticCurveTo(22, 152, 22, 108);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#F4F7FA';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(80, 107, 25, 0.3, Math.PI * 1.91);
  ctx.stroke();
  ctx.fillStyle = '#F4F7FA';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SIGISMONDI', 80, 65, 107);
  ctx.fillStyle = '#E1BD69';
  ctx.font = 'bold 23px sans-serif';
  ctx.fillText('★', 80, 116);
  return canvasTexture(c);
}

// 五座奖杯共用奶油、孔雀绿与金边展台。
function makePedestalBase() {
  const g = new THREE.Group();

  const creamMat = clayMat(0xF6EFE0, 0.86);
  const sandMat = clayMat(0xE7D6B6, 0.88);
  const malachiteMat = clayMat(0x4F7D7A, 0.78);
  const goldTrimMat = metalMat(0xEAB950, 0.34, 0.44, 0xE8A628, 0.10);

  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.76, TROPHY_PEDESTAL_RADIUS, 0.14, 32), creamMat);
  foot.position.y = 0.07;
  foot.castShadow = true;
  foot.receiveShadow = true;
  g.add(foot);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.32, 32), malachiteMat);
  band.position.y = 0.30;
  band.castShadow = true;
  band.receiveShadow = true;
  g.add(band);

  const goldRing = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.036, 10, 32), goldTrimMat);
  goldRing.rotation.x = Math.PI / 2;
  goldRing.position.y = 0.47;
  g.add(goldRing);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.70, 0.14, 32), sandMat);
  cap.position.y = 0.54;
  cap.castShadow = true;
  cap.receiveShadow = true;
  g.add(cap);

  // 正面无字小金菱饰徽（纯粹装饰，替代原先远景看不清的小字铭牌）
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), goldTrimMat);
  gem.scale.set(0.95, 1.15, 0.42);
  gem.position.set(0, 0.30, 0.71);
  g.add(gem);

  return { group: g, topY: 0.61 };
}

function buildHandleCurve(side, topY, midY, botY, topX, outX, botX) {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * topX, topY, 0),
    new THREE.Vector3(side * (outX * 0.92), topY + 0.09, 0),
    new THREE.Vector3(side * outX, midY, 0),
    new THREE.Vector3(side * (outX * 0.72), botY + 0.08, 0),
    new THREE.Vector3(side * botX, botY, 0),
  ]);
}

// 意大利 Sigismondi Cup
function buildItalyCup() {
  const g = new THREE.Group();
  const cupMat = metalMat(0xDCE5EB, 0.28, 0.46, 0xB6CEE4, 0.09);
  const darkBaseMat = clayMat(0x57303A, 0.51, 0.10);
  const plateMat = metalMat(0xC5C8C9, 0.38, 0.37);
  const ribbonMat = (hex) => clayMat(hex, 0.58, 0.04);

  const base = new THREE.Mesh(roundedBoxGeo(0.68, 0.24, 0.68, 0.04), darkBaseMat);
  base.position.y = 0.12;
  base.castShadow = true;
  g.add(base);

  const plate = new THREE.Mesh(roundedBoxGeo(0.46, 0.10, 0.04, 0.015), plateMat);
  plate.position.set(0, 0.12, 0.34);
  g.add(plate);

  const profile = [
    new THREE.Vector2(0.0, 0.24),
    new THREE.Vector2(0.24, 0.24),
    new THREE.Vector2(0.18, 0.32),
    new THREE.Vector2(0.09, 0.44),
    new THREE.Vector2(0.11, 0.56),
    new THREE.Vector2(0.10, 0.64),
    new THREE.Vector2(0.26, 0.78),
    new THREE.Vector2(0.38, 1.06),
    new THREE.Vector2(0.43, 1.38),
    new THREE.Vector2(0.48, 1.56),
    new THREE.Vector2(0.44, 1.60),
    new THREE.Vector2(0.38, 1.52),
    new THREE.Vector2(0.30, 1.08),
    new THREE.Vector2(0.0, 0.88),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), cupMat);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  g.add(bowl);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.036, 10, 32), cupMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.57;
  g.add(rim);

  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      [0.45, 1.51], [0.55, 1.74], [0.71, 1.75],
      [0.75, 1.52], [0.63, 1.12], [0.29, 0.75],
    ].map(([x, y]) => new THREE.Vector3(s * x, y, 0)));
    const handle = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.028, 8, false), cupMat);
    handle.castShadow = true;
    g.add(handle);

    g.add(makeRibbon([[s * 0.63, 1.75, 0.05], [s * 0.75, 1.19, 0.14], [s * 0.70, 0.57, 0.21]], s < 0 ? 0xCB4240 : 0x2F74C0, 0.15, ribbonMat));
  }

  const shield = new THREE.Mesh(
    new THREE.PlaneGeometry(0.51, 0.54),
    new THREE.MeshBasicMaterial({ map: makeItalyShieldTex(), transparent: true, alphaTest: 0.1 })
  );
  shield.position.set(0, 1.18, 0.425);
  g.add(shield);

  return { group: g, glowMats: [cupMat] };
}

// 西班牙 Brava 杯
function buildBravaCup() {
  const g = new THREE.Group();
  const silverMat = metalMat(0xDFE6EE, 0.20, 0.62, 0xA8C0D8, 0.08);
  const baseMat = clayMat(0x362024, 0.40, 0.10);
  const accentRed = clayMat(0xC9453B, 0.48, 0.08);
  const goldMat = metalMat(0xE8B94E, 0.30, 0.46);

  const base1 = new THREE.Mesh(roundedBoxGeo(0.68, 0.16, 0.68, 0.03), baseMat);
  base1.position.y = 0.08;
  base1.castShadow = true;
  g.add(base1);

  const base2 = new THREE.Mesh(roundedBoxGeo(0.56, 0.18, 0.56, 0.03), accentRed);
  base2.position.y = 0.25;
  base2.castShadow = true;
  g.add(base2);

  const plate = new THREE.Mesh(roundedBoxGeo(0.42, 0.11, 0.04, 0.015), goldMat);
  plate.position.set(0, 0.22, 0.28);
  g.add(plate);

  const profile = [
    new THREE.Vector2(0.0, 0.34),
    new THREE.Vector2(0.24, 0.34),
    new THREE.Vector2(0.20, 0.42),
    new THREE.Vector2(0.11, 0.54),
    new THREE.Vector2(0.14, 0.64),
    new THREE.Vector2(0.10, 0.72),
    new THREE.Vector2(0.28, 0.86),
    new THREE.Vector2(0.40, 1.12),
    new THREE.Vector2(0.44, 1.38),
    new THREE.Vector2(0.52, 1.54),
    new THREE.Vector2(0.48, 1.58),
    new THREE.Vector2(0.40, 1.48),
    new THREE.Vector2(0.32, 1.12),
    new THREE.Vector2(0.0, 0.90),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), silverMat);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  g.add(bowl);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.030, 10, 24), accentRed);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.66;
  g.add(collar);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.038, 10, 32), silverMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.55;
  g.add(rim);

  for (const s of [-1, 1]) {
    const curve = buildHandleCurve(s, 1.48, 1.38, 1.13, 0.47, 0.68, 0.40);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.034, 8, false), silverMat);
    handle.castShadow = true;
    g.add(handle);
  }

  return { group: g, glowMats: [silverMat, goldMat] };
}

// 日本精英赛、挑战赛冠军奖杯
function buildJapanCup() {
  const g = new THREE.Group();
  const goldMat = metalMat(0xF3BE3F, 0.22, 0.56, 0xDF9E20, 0.14);
  const darkBaseMat = clayMat(0x28211E, 0.44, 0.10);
  const ribbonMat = (hex) => clayMat(hex, 0.56, 0.04);

  const base = new THREE.Mesh(roundedBoxGeo(0.67, 0.22, 0.65, 0.045), darkBaseMat);
  base.position.y = 0.11;
  base.castShadow = true;
  g.add(base);

  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.028, 10, 24), goldMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.22;
  g.add(baseRing);

  const profile = [
    new THREE.Vector2(0.0, 0.22),
    new THREE.Vector2(0.24, 0.22),
    new THREE.Vector2(0.18, 0.32),
    new THREE.Vector2(0.09, 0.46),
    new THREE.Vector2(0.12, 0.58),
    new THREE.Vector2(0.28, 0.78),
    new THREE.Vector2(0.39, 1.08),
    new THREE.Vector2(0.42, 1.32),
    new THREE.Vector2(0.46, 1.40),
    new THREE.Vector2(0.41, 1.43),
    new THREE.Vector2(0.34, 1.48),
    new THREE.Vector2(0.0, 1.49),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), goldMat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const crownBase = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.036, 10, 28), goldMat);
  crownBase.rotation.x = Math.PI / 2;
  crownBase.position.y = 1.40;
  g.add(crownBase);

  for (const s of [-1, 1]) {
    const curve = buildHandleCurve(s, 1.38, 1.18, 0.90, 0.40, 0.59, 0.31);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.036, 10, false), goldMat);
    handle.castShadow = true;
    g.add(handle);

    g.add(makeRibbon([[s * 0.52, 1.43, 0.06], [s * 0.60, 1.24, 0.14], [s * 0.64, 0.96, 0.20]], 0xBA3935, 0.071, ribbonMat));
    g.add(makeRibbon([[s * 0.55, 1.43, 0.00], [s * 0.65, 1.23, 0.04], [s * 0.68, 0.98, 0.12]], 0xF8F2E4, 0.066, ribbonMat));
  }

  return { group: g, glowMats: [goldMat] };
}

// 西班牙 Surf Cup 女足 U12
function buildSurfCup() {
  const g = new THREE.Group();
  const goldSatin = metalMat(0xE8BA44, 0.34, 0.44, 0xDDA224, 0.10);
  const darkStripe = clayMat(0x23252A, 0.50, 0.08);
  const redStripe = clayMat(0xD94534, 0.50, 0.06);

  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.44, 0.09),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.30, 0.22),
    new THREE.Vector2(0.18, 0.36),
    new THREE.Vector2(0.16, 0.48),
    new THREE.Vector2(0.28, 0.64),
    new THREE.Vector2(0.44, 0.96),
    new THREE.Vector2(0.48, 1.24),
    new THREE.Vector2(0.43, 1.42),
    new THREE.Vector2(0.50, 1.48),
    new THREE.Vector2(0.44, 1.52),
    new THREE.Vector2(0.36, 1.44),
    new THREE.Vector2(0.28, 1.00),
    new THREE.Vector2(0.0, 0.72),
  ];
  const cup = new THREE.Mesh(new THREE.LatheGeometry(profile, 34), goldSatin);
  cup.castShadow = true;
  cup.receiveShadow = true;
  g.add(cup);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 12, 34), goldSatin);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.48;
  g.add(rim);

  for (const s of [-1, 1]) {
    const outerCurve = buildHandleCurve(s, 1.53, 1.24, 0.74, 0.44, 0.77, 0.32);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(outerCurve, 22, 0.068, 10, false), goldSatin);
    handle.castShadow = true;
    g.add(handle);

    const blackCurve = buildHandleCurve(s, 1.56, 1.25, 0.77, 0.46, 0.81, 0.34);
    const blackTrim = new THREE.Mesh(new THREE.TubeGeometry(blackCurve, 20, 0.022, 8, false), darkStripe);
    g.add(blackTrim);

    const redCurve = buildHandleCurve(s, 1.51, 1.20, 0.75, 0.45, 0.81, 0.33);
    const redTrim = new THREE.Mesh(new THREE.TubeGeometry(redCurve, 20, 0.018, 8, false), redStripe);
    g.add(redTrim);
  }

  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.56),
    new THREE.MeshBasicMaterial({ map: makeSurfCupBadgeTex(), transparent: true, alphaTest: 0.08 })
  );
  badge.position.set(0, 1.06, 0.475);
  g.add(badge);

  return { group: g, glowMats: [goldSatin] };
}

const TROPHY_BUILDERS = {
  italy: buildItalyCup,
  brava: buildBravaCup,
  japan_1: buildJapanCup,
  japan_2: buildJapanCup,
  surf_cup: buildSurfCup,
};

export function buildRealTrophyDisplay(spec) {
  const root = new THREE.Group();
  root.name = `Trophy5_${spec.id}`;
  root.position.set(spec.x, 0.78, spec.z);
  root.rotation.y = spec.rotY || 0;

  const { group: ped, topY } = makePedestalBase();
  root.add(ped);

  const cupBuilder = TROPHY_BUILDERS[spec.id] || buildItalyCup;
  const { group: cup, glowMats } = cupBuilder();
  cup.name = `Trophy5_Model_${spec.id}`;
  const bounds = new THREE.Box3().setFromObject(cup, true);
  const size = bounds.getSize(new THREE.Vector3());
  const baseScale = spec.height / size.y;
  const baseCupY = topY - bounds.min.y * baseScale;
  cup.position.y = baseCupY;
  cup.scale.setScalar(baseScale);
  root.add(cup);

  // 悬停柔光引导：底座金光圈 + 杯身背后暖金晕（平时隐藏，移上去才亮起，无文字）
  const hoverRing = new THREE.Mesh(
    new THREE.RingGeometry(TROPHY_PEDESTAL_RADIUS, TROPHY_PEDESTAL_RADIUS + 0.18, 36),
    new THREE.MeshBasicMaterial({
      color: 0xFFE37E,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.position.y = 0.05;
  root.add(hoverRing);

  const hoverGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getSoftHoverGlowTex(),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  hoverGlow.position.set(0, topY + spec.height * 0.53, 0);
  hoverGlow.scale.set(2.55, 2.55, 1);
  root.add(hoverGlow);

  // 奖杯正上方悬浮金标（无文字，悬停时浮现轻盈上下呼吸，指引可点击）
  const hoverMarker = new THREE.Group();
  const markerMat = new THREE.MeshBasicMaterial({
    color: 0xF09B24,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const markerRimMat = new THREE.MeshBasicMaterial({
    color: 0xFFE378,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const markerPin = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 4), markerMat);
  markerPin.rotation.x = Math.PI;
  markerPin.rotation.y = Math.PI / 4;
  markerPin.position.y = 0;
  const markerHalo = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), markerRimMat);
  markerHalo.position.y = 0.34;
  hoverMarker.add(markerPin, markerHalo);
  const baseMarkerY = topY + spec.height + 0.43;
  hoverMarker.position.set(0, baseMarkerY, 0);
  hoverMarker.visible = false;
  root.add(hoverMarker);

  // 从底座到最高杯柄，点击与悬停覆盖放大后的整个展品。
  const hitHeight = topY + spec.height + 0.30;
  const hitRadius = Math.max(TROPHY_PEDESTAL_RADIUS, Math.max(size.x, size.z) * baseScale * 0.5) + 0.10;
  const hit = new THREE.Mesh(
    new THREE.CylinderGeometry(hitRadius, hitRadius, hitHeight, 20),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = hitHeight * 0.5;
  hit.userData.trophyAction = spec;
  root.add(hit);

  return {
    id: spec.id,
    group: root,
    cup,
    hit,
    hoverRing,
    hoverGlow,
    hoverMarker,
    markerMat,
    markerRimMat,
    baseMarkerY,
    glowMats,
    baseGlowIntensities: glowMats.map((m) => m.emissiveIntensity),
    baseCupY,
    baseCupScale: baseScale,
    hoverAmount: 0,
  };
}
