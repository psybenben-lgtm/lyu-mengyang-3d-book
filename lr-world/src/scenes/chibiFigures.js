// ============================================================================
// 统一 Q 版一体化毛绒微缩角色工厂（chibiFigures.js）
// 对齐五位基础角色（brava-lion / miaomiao-mouse）及图 4 审定比例：
//   - LatheGeometry 一体成型圆润梨形躯干 + 短小圆润一体手臂与短腿圆足（边界环带清晰分色，零球关节接缝）
//   - 低重心 hips y=0.255，靴底精确贴地 y=0
//   - 大而圆润宽脸头型（紧贴衣领），低位圆眼与圆润厚耳
//   - 观众保持单行合批 / InstancedMesh 合批零额外 draw call
// ============================================================================
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const PLUSH_SPHERE = new THREE.SphereGeometry(1, 20, 14);
export const PLUSH_BEAD = new THREE.SphereGeometry(1, 10, 8);
const PLUSH_CROWD_BALL = new THREE.SphereGeometry(1, 7, 5);
const PLUSH_CROWD_HEAD = new THREE.SphereGeometry(1, 12, 8);

function buildPlushEarGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.78, -0.58);
  s.quadraticCurveTo(-1.12, -0.36, -0.90, 0.16);
  s.quadraticCurveTo(-0.56, 0.80, -0.14, 0.98);
  s.quadraticCurveTo(0.0, 1.06, 0.16, 0.96);
  s.quadraticCurveTo(0.60, 0.72, 0.90, 0.14);
  s.quadraticCurveTo(1.12, -0.38, 0.76, -0.58);
  s.quadraticCurveTo(0.0, -0.74, -0.78, -0.58);
  const g = mergeVertices(new THREE.ExtrudeGeometry(s, {
    depth: 0.56,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.22,
    bevelThickness: 0.26,
    curveSegments: 8,
  }));
  g.translate(0, 0, -0.28);
  return g;
}
export const PLUSH_EAR = buildPlushEarGeo();

const PLUSH_CROWD_EAR = (() => {
  const g = new THREE.SphereGeometry(1, 7, 6);
  g.scale(0.88, 1.08, 0.65);
  return g;
})();

function makeCrownStripe(side) {
  const positions = [];
  const indices = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = THREE.MathUtils.lerp(0.68 + Math.abs(side) * 0.20, 2.75 - Math.abs(side) * 0.25, t);
    const middle = side * (0.24 + 0.11 * Math.abs(Math.cos(angle)));
    const width = 0.068 * Math.sin(Math.PI * t) ** 0.70;
    for (const edge of [-1, 1]) {
      const x = middle + edge * width;
      const r = Math.sqrt(Math.max(0.0001, 1 - x * x));
      positions.push(x, r * Math.sin(angle), r * Math.cos(angle));
    }
    if (i < steps) {
      const v = i * 2;
      indices.push(v, v + 1, v + 2, v + 2, v + 1, v + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  return geo;
}
export const PLUSH_STRIPES = [-1, 0, 1].map(makeCrownStripe);

export function makePivot(parent, name, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export function plushSculpt(material, parent) {
  const pieces = [];
  const tf = new THREE.Object3D();
  const col = new THREE.Color();
  function stamp(shape, tint, x, y, z, w = 1, h = 1, d = 1, rx = 0, ry = 0, rz = 0) {
    const g = shape.clone();
    g.clearGroups?.();
    g.deleteAttribute?.('uv');
    tf.position.set(x, y, z);
    tf.rotation.set(rx, ry, rz);
    tf.scale.set(w, h, d);
    tf.updateMatrix();
    g.applyMatrix4(tf.matrix);
    const rgb = new Float32Array(g.attributes.position.count * 3);
    col.setHex(tint);
    for (let i = 0; i < rgb.length; i += 3) col.toArray(rgb, i);
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    pieces.push(g);
  }
  function ball(tint, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    stamp(Math.max(w, h, d) < 0.088 ? PLUSH_BEAD : PLUSH_SPHERE, tint, x, y, z, w, h, d, rx, ry, rz);
  }
  function arc(tint, r, ...pts) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    stamp(new THREE.TubeGeometry(curve, 10, r, 6), tint, 0, 0, 0);
    for (const p of [pts[0], pts.at(-1)]) ball(tint, p[0], p[1], p[2], r, r, r);
  }
  function end() {
    const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
    mesh.name = `${parent.name}Plush`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    for (const g of pieces) g.dispose();
    return mesh;
  }
  return { ball, arc, stamp, end };
}

export function makeSeamlessLathe(profile, colorFn, radialSegs = 22, skewFn = null) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y));
  const raw = new THREE.LatheGeometry(pts, radialSegs);
  if (skewFn) {
    const pos = raw.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const [nx, ny, nz] = skewFn(pos.getX(i), pos.getY(i), pos.getZ(i));
      pos.setXYZ(i, nx, ny, nz);
    }
    raw.computeVertexNormals();
  }
  const geo = raw.index ? raw.toNonIndexed() : raw;
  if (geo !== raw) raw.dispose();
  geo.deleteAttribute?.('uv');
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    col.setHex(colorFn(pos.getX(i), pos.getY(i), pos.getZ(i)));
    col.toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

export function enableClayShadows(root, { cast = true, receive = true, skipReceive = null } = {}) {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const mat = obj.material;
    if (!mat || Array.isArray(mat)) return;
    if (!mat.visible) return;
    if (mat.isMeshBasicMaterial || mat.isShaderMaterial || mat.isLineBasicMaterial) return;
    if (mat.transparent && (mat.opacity ?? 1) < 0.85) return;
    obj.castShadow = cast;
    obj.receiveShadow = skipReceive?.(obj) ? false : receive;
  });
}

// ----------------------------------------------------------------------------
// 柔和协调的毛绒动物色板
// ----------------------------------------------------------------------------
export const CHIBI_COATS = {
  cat:    { fur: 0xc8c8ce, marking: 0x7a7e8b, muzzle: 0xfbf2e2, inner: 0xebafb0, jersey: 0xc84e42, shorts: 0x7e3740, trim: 0xebb966, top: 1.12 },
  tabby:  { fur: 0xd08958, marking: 0x8f5437, muzzle: 0xf9e8ca, inner: 0xefb4a0, jersey: 0xc84e42, shorts: 0x7e3740, trim: 0xebb966, top: 1.12 },
  dog:    { fur: 0xe6b073, marking: 0xbe8252, muzzle: 0xfbf1de, inner: 0xedb3ad, jersey: 0xc84e42, shorts: 0x7e3740, trim: 0xebb966, top: 1.14 },
  bear:   { fur: 0xb17c5b, marking: 0x7e5544, muzzle: 0xf3d6ae, inner: 0xdba988, jersey: 0x5f967a, shorts: 0x416068, trim: 0xeee5c8, top: 1.06 },
  rabbit: { fur: 0xf0e7dc, marking: 0xc6b4c4, muzzle: 0xfbf4e8, inner: 0xeab0b6, jersey: 0xe2b758, shorts: 0x435b7c, trim: 0x435b7c, top: 1.24 },
};

const HARMONIZED_INK = 0x3b2d2f;
const HARMONIZED_IVORY = 0xfbf3e4;
const HARMONIZED_BLUSH = 0xec9e8f;

const BODY_PROFILE = [
  [0.002, -0.045],
  [0.125, -0.042],
  [0.200, -0.015],
  [0.232, 0.036],
  [0.236, 0.066],
  [0.236, 0.070],
  [0.234, 0.115],
  [0.218, 0.180],
  [0.194, 0.238],
  [0.168, 0.266],
  [0.164, 0.270],
  [0.140, 0.288],
  [0.092, 0.302],
  [0.002, 0.305],
];

const ARM_PROFILE = [
  [0.002, 0.046],
  [0.072, 0.036],
  [0.096, 0.000],
  [0.090, -0.068],
  [0.088, -0.072],
  [0.086, -0.092],
  [0.084, -0.096],
  [0.080, -0.152],
  [0.082, -0.156],
  [0.082, -0.190],
  [0.068, -0.220],
  [0.038, -0.236],
  [0.002, -0.240],
];

const LEG_PROFILE = [
  [0.002, 0.052],
  [0.090, 0.044],
  [0.104, 0.000],
  [0.098, -0.088],
  [0.096, -0.092],
  [0.086, -0.138],
  [0.085, -0.142],
  [0.084, -0.174],
  [0.084, -0.178],
  [0.086, -0.192],
  [0.088, -0.196],
  [0.096, -0.222],
  [0.094, -0.242],
  [0.090, -0.246],
  [0.064, -0.254],
  [0.002, -0.255],
];

function makeOnePieceLimbGeos({ top, shorts, trim, skinOrFur, handCol, sockCol, sockStripe, shoe, longSleeve = false, glove = false }) {
  const armGeo = makeSeamlessLathe(
    ARM_PROFILE,
    (x, y) => {
      if (y > -0.070) return top;
      if (y > -0.094) return trim;
      if (glove && y <= -0.145) return HARMONIZED_IVORY;
      if (y > -0.154) return longSleeve ? top : skinOrFur;
      return handCol;
    },
    18,
    (x, y, z) => {
      const tip = THREE.MathUtils.clamp((-y - 0.14) / 0.09, 0, 1);
      return [x * 0.98, y, z * 0.98 + tip * 0.020];
    }
  );
  const legGeo = makeSeamlessLathe(
    LEG_PROFILE,
    (x, y) => {
      if (y > -0.090) return shorts;
      if (y > -0.140) return longSleeve ? shorts : skinOrFur;
      if (y > -0.176) return sockCol;
      if (y > -0.194) return sockStripe;
      if (y > -0.244) return shoe;
      return HARMONIZED_INK;
    },
    20,
    (x, y, z) => {
      const foot = THREE.MathUtils.clamp((-y - 0.175) / 0.075, 0, 1);
      const flat = y < -0.248 ? -0.255 : y;
      return [x * 0.98, flat, z * (1 + foot * 0.28) + foot * 0.040];
    }
  );
  return { armGeo, legGeo };
}

function sculptPlushAnimalHead(material, head, species, coat) {
  const isCat = species === 'cat' || species === 'tabby';
  const isDog = species === 'dog';
  const isRabbit = species === 'rabbit';
  const isBear = species === 'bear';
  const hd = plushSculpt(material, head);
  hd.ball(coat.fur, 0, 0.012, 0, 0.372, 0.300, 0.308);
  for (const s of [-1, 1]) {
    hd.ball(coat.fur, s * 0.148, -0.056, 0.098, 0.224, 0.178, 0.200, 0, s * 0.18, s * 0.08);
  }
  if (isDog) {
    for (const s of [-1, 1]) {
      hd.ball(coat.muzzle, s * 0.172, -0.090, 0.184, 0.136, 0.094, 0.094, 0, s * 0.34, s * 0.16);
      hd.ball(coat.muzzle, s * 0.122, 0.124, 0.246, 0.046, 0.025, 0.019, -0.25, s * 0.26, -s * 0.18);
    }
    hd.ball(coat.muzzle, 0, 0.120, 0.232, 0.068, 0.124, 0.065, -0.35, 0, 0);
  } else if (isCat) {
    for (const st of PLUSH_STRIPES) hd.stamp(st, coat.marking, 0, 0.012, 0, 0.375, 0.303, 0.311);
    for (const s of [-1, 1]) {
      for (let n = 0; n < 2; n++) {
        hd.ball(coat.marking, s * (0.342 - n * 0.010), 0.008 - n * 0.062, 0.066, 0.028, 0.020, 0.086, -0.18, s * 0.20, 0);
      }
    }
  }
  for (const s of [-1, 1]) {
    hd.ball(coat.muzzle, s * 0.066, -0.072, 0.268, 0.104, 0.078, 0.078);
    hd.ball(HARMONIZED_INK, s * 0.128, 0.028, 0.278, 0.045, 0.055, 0.026, -0.08, s * 0.26, -s * 0.08);
    hd.ball(0xfff9ea, s * 0.128 - 0.012, 0.047, 0.302, 0.014, 0.016, 0.008);
    if (!isDog) {
      hd.ball(coat.marking, s * 0.124, 0.118, 0.246, 0.042, 0.018, 0.017, -0.25, s * 0.24, -s * 0.14);
    }
    hd.ball(HARMONIZED_BLUSH, s * 0.218, -0.062, 0.232, 0.056, 0.029, 0.015, 0, s * 0.48, 0);
  }
  hd.ball(coat.muzzle, 0, -0.130, 0.252, 0.112, 0.058, 0.070);
  const noseHex = isCat || isRabbit ? 0xb97976 : 0x3b2c2d;
  hd.ball(noseHex, 0, -0.028, 0.330, isBear ? 0.058 : 0.048, isBear ? 0.038 : 0.033, 0.030);
  hd.arc(0x7c4e48, 0.010, [0, -0.052, 0.330], [0, -0.082, 0.324]);
  hd.end();

  const ears = [-1, 1].map((s) => {
    const earSpread = isRabbit ? 0.135 : isBear ? 0.238 : 0.224;
    const earY = isBear ? 0.206 : isRabbit ? 0.216 : 0.202;
    const earTilt = isRabbit ? (s > 0 ? 0.34 : 0.14) : isBear ? 0.36 : isCat ? 0.22 : 0.30;
    const ear = makePivot(head, `Ear${s > 0 ? 'L' : 'R'}`, s * earSpread, earY, -0.026);
    ear.rotation.z = -s * earTilt;
    const e = plushSculpt(material, ear);
    if (isRabbit) {
      const eh = s > 0 ? 0.20 : 0.24;
      e.ball(coat.fur, 0, eh * 0.56, 0, 0.088, eh, 0.076);
      e.ball(coat.inner, 0, eh * 0.56, 0.050, 0.048, eh * 0.72, 0.034);
    } else if (isBear) {
      e.ball(coat.fur, 0, 0.045, 0, 0.125, 0.118, 0.095);
      e.ball(coat.inner, 0, 0.042, 0.056, 0.076, 0.072, 0.042);
    } else {
      const w = isCat ? 0.130 : 0.142;
      const h = isCat ? 0.128 : 0.132;
      e.stamp(PLUSH_EAR, coat.fur, 0, 0.040, 0, w, h, 0.136);
      e.stamp(PLUSH_EAR, coat.inner, 0, 0.036, 0.066, w * 0.60, h * 0.62, 0.040);
    }
    e.end();
    ear.userData.rest = ear.rotation.z;
    return ear;
  });
  return ears;
}

function sculptPlushBoyHead(material, head, id, skin) {
  const isCoach = id === 'coach';
  const isCurly = id === 'curl';
  const hair = isCoach ? 0x3b353b : isCurly ? 0x5c3830 : 0x36313c;
  const hd = plushSculpt(material, head);
  // 对齐动物宽脸圆润 Q 版比例
  hd.ball(skin, 0, 0.012, 0, 0.352, 0.300, 0.296);
  for (const s of [-1, 1]) {
    hd.ball(skin, s * 0.138, -0.050, 0.094, 0.205, 0.168, 0.188, 0, s * 0.18, s * 0.08);
    hd.ball(skin, s * 0.338, -0.018, -0.010, 0.078, 0.092, 0.074);
    hd.ball(0xe2a07e, s * 0.362, -0.020, 0.036, 0.040, 0.045, 0.018);
    hd.ball(hair, s * 0.305, 0.068, 0.032, 0.058, isCurly || isCoach ? 0.125 : 0.105, 0.096, 0, 0, -s * 0.22);
    if (isCurly) {
      hd.arc(HARMONIZED_INK, 0.018,
        [s * 0.078, -0.004, 0.285], [s * 0.118, 0.024, 0.282], [s * 0.158, 0.024, 0.268], [s * 0.185, 0.000, 0.250]);
      hd.arc(HARMONIZED_INK, 0.014, [s * 0.098, 0.092, 0.262], [s * 0.140, 0.108, 0.254], [s * 0.172, 0.102, 0.236]);
      hd.ball(HARMONIZED_BLUSH, s * 0.212, -0.056, 0.228, 0.056, 0.030, 0.014, 0, s * 0.48, 0);
    } else {
      const ex = isCoach ? 0.118 : 0.126;
      hd.ball(HARMONIZED_INK, s * ex, 0.016, 0.276, 0.042, isCoach ? 0.044 : 0.054, 0.024, -0.06, s * 0.26, -s * 0.08);
      hd.ball(0xfff9ea, s * ex - 0.010, 0.033, 0.298, 0.012, 0.014, 0.008);
      hd.arc(HARMONIZED_INK, 0.016,
        ...(isCoach
          ? [[s * 0.082, 0.095, 0.262], [s * 0.118, 0.101, 0.258], [s * 0.158, 0.092, 0.244]]
          : [[s * 0.072, 0.096, 0.264], [s * 0.124, 0.116, 0.258], [s * 0.170, 0.118, 0.240]]));
      if (!isCoach) hd.ball(HARMONIZED_BLUSH, s * 0.206, -0.054, 0.230, 0.050, 0.024, 0.014, 0, s * 0.48, 0);
    }
  }
  hd.ball(hair, 0, 0.060, -0.088, 0.362, 0.300, 0.278);
  hd.stamp(new THREE.SphereGeometry(1, 24, 14, 0, 2 * Math.PI, 0, 1.56), hair, 0, 0.046, -0.020, 0.374, 0.326, 0.326, -0.40, 0, 0);
  hd.ball(skin, 0, -0.034, 0.296, 0.033, 0.027, 0.025);

  if (isCurly) {
    hd.ball(0x883a36, 0, -0.094, 0.284, 0.078, 0.046, 0.016, 0.30, 0, 0);
    hd.ball(0xf29b8b, 0, -0.112, 0.292, 0.044, 0.020, 0.008, 0.30, 0, 0);
    hd.ball(HARMONIZED_IVORY, 0, -0.076, 0.298, 0.056, 0.014, 0.006, 0.28, 0, 0);
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.102;
      const z = 0.230 - 0.016 * i * i;
      hd.ball(hair, x, 0.232 + 0.020 * Math.cos(2 * i), z, 0.122, 0.108, 0.112, -0.32, 0, 0.26 * i);
      if (i % 2 === 0) hd.ball(hair, x - 0.024, 0.320, z - 0.118, 0.116, 0.094, 0.120);
    }
  } else {
    hd.arc(0x8f5546, 0.012, [-0.056, -0.076, 0.282], [-0.012, -0.094, 0.286], [0.038, -0.084, 0.284], [0.064, -0.064, 0.282]);
    if (isCoach) {
      const capMain = 0x4b6e65;
      const capTrim = 0x76a293;
      hd.stamp(new THREE.SphereGeometry(1, 26, 14, 0, 2 * Math.PI, 0, 1.66), capMain, 0, 0.102, -0.024, 0.392, 0.308, 0.352, -0.18, 0, 0);
      hd.ball(capMain, 0, 0.146, 0.242, 0.356, 0.042, 0.224, 0.08, 0, 0);
      hd.ball(capTrim, 0, 0.158, 0.249, 0.352, 0.038, 0.220, 0.08, 0, 0);
      hd.ball(capTrim, 0, 0.396, -0.042, 0.044, 0.029, 0.044);
      hd.arc(HARMONIZED_IVORY, 0.010, [0, 0.392, -0.028], [0, 0.342, 0.172], [0, 0.246, 0.270]);
      hd.ball(HARMONIZED_IVORY, 0, 0.238, 0.276, 0.068, 0.064, 0.022, -0.40, 0, 0);
      hd.ball(0xebb966, 0, 0.238, 0.296, 0.036, 0.036, 0.016, -0.40, 0, 0);
    } else {
      // sprint 圆润斜掠前刘海
      hd.ball(hair, -0.165, 0.232, 0.132, 0.165, 0.095, 0.120, -0.22, 0.42, 0.48);
      hd.ball(0x3f3946, -0.055, 0.306, 0.118, 0.206, 0.116, 0.148, -0.14, 0.18, 0.42);
      hd.ball(hair, 0.110, 0.288, 0.094, 0.198, 0.116, 0.156, -0.10, 0.25, 0.28);
      hd.ball(0x413c48, -0.004, 0.264, 0.208, 0.214, 0.090, 0.082, -0.26, 0.16, 0.30);
      hd.ball(hair, 0.210, 0.192, 0.112, 0.136, 0.086, 0.112, -0.14, 0.44, 0.16);
    }
  }
  hd.end();
}

function sculptPlushTail(material, hips, species, coat) {
  const tail = makePivot(hips, 'Tail', 0, 0.045, -0.165);
  const tl = plushSculpt(material, tail);
  if (species === 'cat' || species === 'tabby') {
    tl.ball(coat.fur, 0.024, 0.032, -0.102, 0.064, 0.068, 0.140, 0.24, -0.16, 0);
    tl.ball(coat.marking, 0.046, 0.056, -0.158, 0.062, 0.064, 0.040, 0.36, -0.22, 0);
    tl.ball(coat.fur, 0.078, 0.104, -0.220, 0.060, 0.065, 0.112, 0.68, -0.38, 0);
    tl.ball(coat.marking, 0.094, 0.134, -0.250, 0.056, 0.058, 0.054, 0.56, -0.30, 0);
  } else if (species === 'dog') {
    tl.ball(coat.fur, 0.028, 0.064, -0.102, 0.095, 0.095, 0.136, 0.48, -0.18, 0);
    tl.ball(coat.muzzle, 0.040, 0.118, -0.168, 0.074, 0.074, 0.084, 0.56, -0.14, 0);
  } else {
    tl.ball(species === 'rabbit' ? HARMONIZED_IVORY : coat.fur, 0, 0.052, -0.095, 0.090, 0.088, 0.092);
  }
  tl.end();
  return tail;
}

// ----------------------------------------------------------------------------
// 1) 2034 杯全部 6 名自建球员（shiba / tabby / away / sprint / curl / coach）
//    保留 Forearm / Hand / Shin / Foot 空节点兼容 perform() 与 fitCupPose()
// ----------------------------------------------------------------------------
export function makeCupChibiPlayer(id) {
  const isCoach = id === 'coach';
  const isCat = id === 'tabby';
  const isAway = id === 'away';
  const isShiba = id === 'shiba';
  const isPet = isCat || isAway || isShiba;
  const species = isCat ? 'tabby' : isAway ? 'rabbit' : isShiba ? 'dog' : null;
  const coat = species ? CHIBI_COATS[species] : null;

  const skin = isPet ? coat.fur : isCoach ? 0xe7b68d : id === 'curl' ? 0xf5caa2 : 0xecba90;
  const top = isCoach ? 0x4c7c71 : isAway ? 0xe3b859 : 0xc84e42;
  const stripe = isCoach ? 0x5c8f82 : isAway ? 0xebc66e : 0xd96859;
  const shorts = isCoach ? 0x3b5064 : isAway ? 0x455c7f : 0x7e3740;
  const trim = isCoach ? 0xa3cbb8 : isAway ? 0x455c7f : 0xebb966;
  const shoe = isCoach ? 0xf3ead7 : id === 'sprint' ? 0x3d5473 : shorts;
  const modelScale = isCoach ? 0.99 : isCat ? 0.91 : isAway ? 0.90 : isShiba ? 0.94 : 0.93;

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.90,
    metalness: 0.0,
  });

  const model = new THREE.Group();
  model.name = `cup2034-chibi-${id}`;
  model.scale.setScalar(modelScale);

  const hips = makePivot(model, 'Hips', 0, 0.255, 0);
  const torso = makePivot(hips, 'Torso', 0, 0.025, 0);
  const head = makePivot(torso, 'Head', 0, 0.482, 0.010);

  const bodyGeo = makeSeamlessLathe(
    BODY_PROFILE,
    (x, y, z) => {
      if (y < 0.068) return shorts;
      if (y > 0.268) return trim;
      if (!isCoach && z > 0.04 && Math.abs(x) < 0.052) return stripe;
      return top;
    },
    26,
    (x, y, z) => [x * 1.03, y, z * 0.89]
  );
  const bodyMesh = new THREE.Mesh(bodyGeo, material);
  bodyMesh.name = 'TorsoOnePiece';
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  torso.add(bodyMesh);

  const detail = plushSculpt(material, torso);
  detail.ball(HARMONIZED_IVORY, 0.090, 0.192, 0.172, 0.034, 0.038, 0.014, -0.18, 0.30, 0);
  detail.ball(0xebb966, 0.093, 0.193, 0.184, 0.018, 0.019, 0.008, -0.18, 0.30, 0);
  if (isCoach) {
    for (const s of [-1, 1]) {
      detail.arc(HARMONIZED_INK, 0.010, [s * 0.120, 0.285, 0.095], [s * 0.062, 0.190, 0.178], [0, 0.098, 0.205]);
    }
    detail.ball(0xebb966, 0, 0.104, 0.214, 0.040, 0.040, 0.028);
    detail.ball(0xebb966, 0.024, 0.088, 0.242, 0.044, 0.018, 0.018, -0.35, 0, 0);
  }
  detail.end();

  let tail, ears;
  if (isPet) {
    ears = sculptPlushAnimalHead(material, head, species, coat);
    tail = sculptPlushTail(material, hips, species, coat);
  } else {
    sculptPlushBoyHead(material, head, id, skin);
  }

  const { armGeo, legGeo } = makeOnePieceLimbGeos({
    top, shorts, trim,
    skinOrFur: skin,
    handCol: isPet ? HARMONIZED_IVORY : skin,
    sockCol: isCoach ? shorts : HARMONIZED_IVORY,
    sockStripe: isCoach ? shorts : top,
    shoe,
    longSleeve: isCoach,
    glove: isAway,
  });

  const limbs = [1, -1].map((side) => {
    const suffix = side === 1 ? 'L' : 'R';
    const arm = makePivot(torso, 'Arm' + suffix, side * 0.228, 0.214, 0.014);
    const elbow = makePivot(arm, 'Forearm' + suffix, 0, -0.110, 0);
    const hand = makePivot(elbow, 'Hand' + suffix, 0, -0.095, 0);
    const thigh = makePivot(hips, 'Leg' + suffix, side * 0.116, 0, 0.006);
    const shin = makePivot(thigh, 'Shin' + suffix, 0, -0.125, 0);
    const boot = makePivot(shin, 'Foot' + suffix, 0, -0.125, 0);

    const armMesh = new THREE.Mesh(armGeo, material);
    armMesh.name = `ArmOnePiece${suffix}`;
    armMesh.castShadow = true;
    armMesh.receiveShadow = true;
    arm.add(armMesh);

    const legMesh = new THREE.Mesh(legGeo, material);
    legMesh.name = `LegOnePiece${suffix}`;
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    thigh.add(legMesh);

    return { side, arm, elbow, hand, thigh, shin, boot };
  });

  return { model, id, material, head, hips, torso, limbs, tail, ears };
}

// ----------------------------------------------------------------------------
// 2) 兼容 poseAnimal() 契约的一体化 Q 版动物球员（守门员熊 / 星空杯 / 冲浪杯）
// ----------------------------------------------------------------------------
export function makeChibiAnimalPlayer(parent, species, height, shirtColor) {
  const coat = CHIBI_COATS[species] || CHIBI_COATS.cat;
  const top = shirtColor ?? coat.jersey;
  const shorts = coat.shorts;
  const trim = coat.trim;
  const gloves = species === 'bear' || species === 'rabbit';
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.90,
    metalness: 0.0,
  });

  const root = makePivot(parent, `chibi-animal-${species}`);
  root.scale.setScalar(height / coat.top);

  const hips = makePivot(root, 'Hips', 0, 0.255, 0);
  const torso = makePivot(hips, 'Torso', 0, 0.025, 0);
  const head = makePivot(torso, 'Head', 0, 0.482, 0.010);

  const bodyGeo = makeSeamlessLathe(
    BODY_PROFILE,
    (x, y) => {
      if (y < 0.068) return shorts;
      if (y > 0.268) return trim;
      return top;
    },
    26,
    (x, y, z) => [x * 1.03, y, z * 0.89]
  );
  const bodyMesh = new THREE.Mesh(bodyGeo, material);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  torso.add(bodyMesh);

  const badge = plushSculpt(material, torso);
  badge.ball(HARMONIZED_IVORY, 0.090, 0.192, 0.172, 0.034, 0.038, 0.014, -0.18, 0.30, 0);
  badge.ball(trim, 0.093, 0.193, 0.184, 0.018, 0.019, 0.008, -0.18, 0.30, 0);
  badge.end();

  const tail = sculptPlushTail(material, hips, species, coat);
  const ears = sculptPlushAnimalHead(material, head, species, coat);
  const { armGeo, legGeo } = makeOnePieceLimbGeos({
    top, shorts, trim,
    skinOrFur: coat.fur,
    handCol: gloves ? HARMONIZED_IVORY : coat.muzzle,
    sockCol: HARMONIZED_IVORY,
    sockStripe: top,
    shoe: shorts,
    glove: gloves,
  });

  const limbs = [-1, 1].map((side) => {
    const leg = makePivot(hips, `Leg${side < 0 ? 'R' : 'L'}`, side * 0.116, 0, 0.006);
    const legMesh = new THREE.Mesh(legGeo, material);
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    leg.add(legMesh);

    const arm = makePivot(torso, `Arm${side < 0 ? 'R' : 'L'}`, side * 0.228, 0.214, 0.014);
    const armMesh = new THREE.Mesh(armGeo, material);
    armMesh.castShadow = true;
    armMesh.receiveShadow = true;
    arm.add(armMesh);

    const hand = makePivot(arm, side < 0 ? 'HandR' : 'HandL', 0, -0.20, 0.014);
    return { side, arm, leg, hand };
  });

  return { root, species, head, tail, ears, limbs };
}

// ----------------------------------------------------------------------------
// 3) 圆润厚实毛绒 Q 版观众几何体与整排合批工厂
// ----------------------------------------------------------------------------
export const HARMONIZED_CROWD_TOPS = [
  0xb8685c, 0x6b8ca8, 0xdfc17c, 0xf0e6d2,
  0xc9886e, 0x5c759a, 0x9a7c8c, 0x7ea081,
];

const CROWD_MAT = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.90,
  metalness: 0.0,
});

function resolveColorHex(val) {
  if (typeof val === 'number') return val;
  if (val?.isColor) return val.getHex();
  if (val?.color?.isColor) return val.color.getHex();
  if (val?.color && typeof val.color === 'number') return val.color;
  return HARMONIZED_CROWD_TOPS[0];
}

export function buildPlushCrowdGeo(species, shirtHex, raised) {
  const c = CHIBI_COATS[species] || CHIBI_COATS.cat;
  const topHex = resolveColorHex(shirtHex);
  const pieces = [];
  const tf = new THREE.Object3D();
  const col = new THREE.Color();
  const stamp = (shape, hex, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
    const g = shape.clone();
    g.clearGroups?.();
    g.deleteAttribute?.('uv');
    tf.position.set(x, y, z);
    tf.rotation.set(rx, ry, rz);
    tf.scale.set(sx, sy, sz);
    tf.updateMatrix();
    g.applyMatrix4(tf.matrix);
    const rgb = new Float32Array(g.attributes.position.count * 3);
    col.setHex(hex);
    for (let i = 0; i < rgb.length; i += 3) col.toArray(rgb, i);
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    pieces.push(g);
  };
  stamp(PLUSH_CROWD_BALL, topHex, 0, 0.175, 0.004, 0.145, 0.132, 0.118);
  stamp(PLUSH_CROWD_BALL, 0xf9efd9, 0, 0.258, 0.008, 0.095, 0.036, 0.090);
  for (const s of [-1, 1]) {
    stamp(PLUSH_CROWD_BALL, c.marking, s * 0.068, 0.064, 0.016, 0.064, 0.052, 0.080);
    stamp(PLUSH_CROWD_BALL, topHex, s * 0.136, raised ? 0.264 : 0.180, 0.006, 0.054, raised ? 0.105 : 0.075, 0.060, 0, 0, raised ? -s * 0.44 : s * 0.22);
    stamp(PLUSH_CROWD_BALL, c.muzzle, s * (raised ? 0.175 : 0.150), raised ? 0.348 : 0.138, 0.018, 0.048, 0.048, 0.050);
  }
  const hy = 0.405;
  stamp(PLUSH_CROWD_HEAD, c.fur, 0, hy, 0.012, 0.205, 0.165, 0.165);
  for (const s of [-1, 1]) {
    stamp(PLUSH_CROWD_BALL, c.muzzle, s * 0.042, hy - 0.032, 0.148, 0.064, 0.048, 0.045);
    stamp(PLUSH_CROWD_BALL, 0x3b2d30, s * 0.076, hy + 0.022, 0.152, 0.026, 0.032, 0.018);
    const isRabbit = species === 'rabbit';
    const isBear = species === 'bear';
    const eh = isRabbit ? 0.125 : isBear ? 0.068 : 0.085;
    const ew = isRabbit ? 0.056 : isBear ? 0.072 : 0.076;
    stamp(PLUSH_CROWD_EAR, c.fur, s * (isRabbit ? 0.076 : 0.128), hy + (isBear ? 0.108 : 0.122), -0.012, ew, eh, 0.056, 0, 0, -s * (isRabbit ? 0.26 : 0.30));
    stamp(PLUSH_CROWD_EAR, c.inner, s * (isRabbit ? 0.076 : 0.128), hy + (isBear ? 0.108 : 0.122), 0.022, ew * 0.60, eh * 0.62, 0.024, 0, 0, -s * (isRabbit ? 0.26 : 0.30));
  }
  stamp(PLUSH_CROWD_BALL, 0x4b3536, 0, hy - 0.012, 0.180, 0.028, 0.020, 0.018);
  const merged = mergeGeometries(pieces);
  for (const g of pieces) g.dispose();
  return merged;
}

export function makePlushCrowdMaterial() {
  return CROWD_MAT;
}

export function makePlushAnimalRow(parent, fans) {
  const parts = [];
  const tf = new THREE.Matrix4();
  for (let i = 0; i < fans.length; i++) {
    const { species, top, raised, x } = fans[i];
    const g = buildPlushCrowdGeo(species, top, raised);
    tf.makeTranslation(x, 0, 0);
    g.applyMatrix4(tf);
    parts.push(g);
  }
  const mesh = new THREE.Mesh(mergeGeometries(parts), CROWD_MAT);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  for (const p of parts) p.dispose();
  return mesh;
}
