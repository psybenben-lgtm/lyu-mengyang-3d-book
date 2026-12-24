// ============================================================================
// 有机绘本沙盘大地 + 柔边砂路 + 中心广场庭院 + 远景软胶山丘（districtGrounds.js · V13）
// 彻底告别条纹足球草、虚线大圆圈与地面大字水印，还原参考图 4 / 图 7 的立体微缩沙盘质感
// ============================================================================
import * as THREE from 'three';
import { bayCoastSDF } from '../paper.js';
import { clayMat, roundedBoxGeo } from './clayHelpers.js';
import { canvasTexture, roughLine, subdivide } from '../textures.js';
import { makeDribbleBallTexture } from '../dribbleSystem.js';

export const MAIN_ROAD_SPECS = [
  {
    name: 'entrance_blvd',
    closed: false,
    width: 1.26,
    isEntrance: true,
    pts: [[1.4, 21.8], [0.8, 17.8], [1.4, 12.8], [-0.4, 7.2], [0.4, 3.6], [0.0, 1.0]],
  },
  {
    name: 'stadium_west_spoke',
    closed: false,
    width: 1.00,
    pts: [[-3.8, 1.0], [-6.6, 2.5], [-9.2, 1.3], [-11.4, 0.4]],
  },
  {
    name: 'dream_sw_spoke',
    closed: false,
    width: 0.94,
    pts: [[-0.4, 9.6], [-4.2, 9.4], [-8.0, 12.2], [-11.0, 13.4], [-13.6, 13.8]],
  },
  {
    name: 'brand_se_spoke',
    closed: false,
    width: 1.00,
    pts: [[3.2, 3.6], [6.0, 6.6], [8.8, 10.0], [13.0, 10.2], [18.4, 10.8]],
  },
  {
    name: 'pier_east_spoke',
    closed: false,
    width: 0.98,
    pts: [[3.8, 1.0], [7.2, 0.9], [10.4, 0.3], [13.0, -0.2]],
  },
  {
    name: 'north_feeder',
    closed: false,
    width: 0.94,
    pts: [[0.0, -3.2], [-1.4, -7.2], [1.0, -11.4], [0.0, -14.0]],
  },
  {
    name: 'north_expedition_promenade',
    closed: false,
    width: 0.88,
    pts: [
      [-18.2, -11.4], [-14.4, -13.0], [-11.0, -13.4], [-7.2, -14.4],
      [-3.8, -14.6], [0.0, -14.0], [3.8, -14.6], [7.6, -14.2],
      [11.0, -13.2], [14.6, -12.2], [17.4, -11.6],
    ],
  },
  {
    name: 'west_scenic_arc',
    closed: false,
    width: 0.84,
    pts: [[-11.8, -4.4], [-15.2, -8.4], [-18.2, -11.6]],
  },
];

export function getMainRoadCurves() {
  return MAIN_ROAD_SPECS.map((spec) => ({
    name: spec.name,
    width: spec.width,
    closed: spec.closed,
    isEntrance: !!spec.isEntrance,
    curve: new THREE.CatmullRomCurve3(
      spec.pts.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      spec.closed,
      'catmullrom',
      0.5
    ),
  }));
}

function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, octaves = 3) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * noise2(x * freq, y * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return val;
}

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-5, e1 - e0)));
  return t * t * (3 - 2 * t);
}

function buildOrganicGroundMesh(seaBay) {
  const WORLD_SIZE = 112;
  const HALF = WORLD_SIZE * 0.5;
  const RES = 1024;

  const roadCurves = getMainRoadCurves();
  const roadSamples = [];
  for (const rc of roadCurves) {
    const len = rc.curve.getLength();
    const steps = Math.max(24, Math.ceil(len * 2.8));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = rc.curve.getPointAt(t);
      const wVar = rc.width * (0.86 + 0.24 * Math.sin(t * Math.PI) + 0.10 * Math.sin(t * 10.7 + rc.width * 4.1));
      roadSamples.push({ x: p.x, z: p.z, r: wVar });
    }
  }

  // 7 大分区柔边空地砂垫（与草地自然融合，无硬边界）
  const plazaBlobs = [
    { x: 0.0,   z: 1.0,  rx: 5.1, rz: 4.5 },  // 02 星光抽卡中心广场
    { x: 1.4,   z: 16.4, rx: 3.6, rz: 2.6 },  // 01 入园欢迎前庭
    { x: 13.0,  z: 10.2, rx: 4.3, rz: 2.9 },  // 05 同行者荣誉奖杯墙砂坪
    { x: -13.6, z: 13.8, rx: 5.6, rz: 4.2 },  // 06 军工造梦营林地坪
    { x: 13.0,  z: -0.2, rx: 1.9, rz: 1.5 },  // 07 出海码头引桥坪
  ];

  // 北弧远征列车长廊柔和石砾坪带（北移留出奖杯荣耀大展区）
  const northPromenadePts = [
    [-18.6, -14.6], [-13.4, -16.2], [-8.2, -17.1], [-3.0, -17.4],
    [2.2, -17.3], [7.4, -16.7], [12.6, -15.6], [17.8, -14.0],
  ];
  for (let i = 0; i < northPromenadePts.length - 1; i++) {
    const [ax, az] = northPromenadePts[i];
    const [bx, bz] = northPromenadePts[i + 1];
    for (let s = 0; s <= 4; s++) {
      const u = s / 4;
      roadSamples.push({
        x: ax + (bx - ax) * u,
        z: az + (bz - az) * u,
        r: 2.05,
      });
    }
  }

  // 建筑物底部暖调接触环境光遮蔽（Baked Contact AO）
  const aoBlobs = [
    { x: -15.2, z: 0.2,   rx: 7.4, rz: 7.2, str: 0.22 },
    { x: -19.2, z: -6.8,  rx: 2.6, rz: 2.4, str: 0.18 },
    { x: 0.0,   z: 1.0,   rx: 4.3, rz: 4.1, str: 0.18 },
    { x: 1.4,   z: 16.4,  rx: 4.4, rz: 2.6, str: 0.20 },
    { x: -13.6, z: 13.8,  rx: 5.8, rz: 4.4, str: 0.20 },
    { x: 13.0,  z: 10.2,  rx: 4.2, rz: 2.6, str: 0.20 },
    { x: 9.8,   z: -5.8,  rx: 5.2, rz: 3.9, str: 0.16 },
    { x: -18.6, z: -14.6, rx: 1.9, rz: 1.6, str: 0.16 },
    { x: -13.4, z: -16.2, rx: 1.9, rz: 1.6, str: 0.16 },
    { x: -8.2,  z: -17.1, rx: 1.9, rz: 1.6, str: 0.16 },
    { x: -3.0,  z: -17.4, rx: 1.9, rz: 1.6, str: 0.16 },
    { x: 2.2,   z: -17.3, rx: 2.0, rz: 1.6, str: 0.16 },
    { x: 7.4,   z: -16.7, rx: 1.9, rz: 1.6, str: 0.16 },
    { x: 12.6,  z: -15.6, rx: 1.9, rz: 1.6, str: 0.16 },
    { x: 17.8,  z: -14.0, rx: 1.9, rz: 1.6, str: 0.16 },
  ];

  const GRID = 20;
  const buckets = Array.from({ length: GRID * GRID }, () => []);
  const toBucket = (v) => Math.max(0, Math.min(GRID - 1, Math.floor(((v + HALF) / WORLD_SIZE) * GRID)));
  for (const s of roadSamples) {
    const bx0 = Math.max(0, toBucket(s.x - 3.6));
    const bx1 = Math.min(GRID - 1, toBucket(s.x + 3.6));
    const bz0 = Math.max(0, toBucket(s.z - 3.6));
    const bz1 = Math.min(GRID - 1, toBucket(s.z + 3.6));
    for (let bz = bz0; bz <= bz1; bz++) {
      for (let bx = bx0; bx <= bx1; bx++) {
        buckets[bz * GRID + bx].push(s);
      }
    }
  }

  const colCanvas = document.createElement('canvas');
  colCanvas.width = RES;
  colCanvas.height = RES;
  const colCtx = colCanvas.getContext('2d');
  const colImg = colCtx.createImageData(RES, RES);
  const cd = colImg.data;

  const alphaCanvas = document.createElement('canvas');
  alphaCanvas.width = RES;
  alphaCanvas.height = RES;
  const alphaCtx = alphaCanvas.getContext('2d');
  const alphaImg = alphaCtx.createImageData(RES, RES);
  const ad = alphaImg.data;

  const bayCx = seaBay?.cx ?? 29.0;
  const bayCz = seaBay?.cz ?? -0.2;
  const bayR = seaBay?.bayRadius ?? 12.6;

  for (let py = 0; py < RES; py++) {
    const wz = ((py + 0.5) / RES) * WORLD_SIZE - HALF;
    const bz = toBucket(wz);
    for (let px = 0; px < RES; px++) {
      const wx = ((px + 0.5) / RES) * WORLD_SIZE - HALF;
      const idx = (py * RES + px) * 4;

      const dCoast = bayCoastSDF(wx, wz, bayCx, bayCz, bayR);
      let alphaVal = 255;
      if (dCoast <= -0.15) {
        alphaVal = 0;
      } else if (dCoast < 0.35) {
        alphaVal = Math.round(smoothstep(-0.15, 0.35, dCoast) * 255);
      }

      const edgeDist = Math.max(Math.abs(wx), Math.abs(wz));
      if (edgeDist > HALF - 5) {
        const edgeFade = 1 - smoothstep(HALF - 5, HALF - 0.5, edgeDist);
        alphaVal = Math.round(alphaVal * edgeFade);
      }
      ad[idx] = ad[idx + 1] = ad[idx + 2] = alphaVal;
      ad[idx + 3] = 255;

      if (alphaVal === 0) {
        cd[idx] = 226; cd[idx + 1] = 205; cd[idx + 2] = 166; cd[idx + 3] = 255;
        continue;
      }

      // 1) 清新低黄度条纹草地（对齐参考图：冷绿底色 + 柔和球场割草条纹）
      const nLarge = fbm(wx * 0.056 + 11.3, wz * 0.056 - 7.1, 3);
      const nMed = fbm(wx * 0.19 - 4.7, wz * 0.19 + 9.2, 3);
      const nFine = noise2(wx * 1.65, wz * 1.65);
      const nGrain = (hash2(px, py) - 0.5) * 0.022;

      const tGrass = Math.max(0, Math.min(1, nLarge * 0.58 + nMed * 0.42));
      let r, g, b;
      if (tGrass < 0.5) {
        const k = tGrass * 2;
        r = 158 + (174 - 158) * k;
        g = 198 + (212 - 198) * k;
        b = 146 + (162 - 146) * k;
      } else {
        const k = (tGrass - 0.5) * 2;
        r = 174 + (190 - 174) * k;
        g = 212 + (224 - 212) * k;
        b = 162 + (178 - 162) * k;
      }
      const stripeWave = Math.sin((wz * 0.45 + wx * 0.03) * Math.PI);
      const stripeK = smoothstep(-0.26, 0.26, stripeWave);
      const stripeMul = 0.945 + stripeK * 0.105;
      const microMod = stripeMul * (1 + (nFine - 0.5) * 0.038 + nGrain);
      r *= microMod;
      g *= microMod * (1 + stripeK * 0.012);
      b *= microMod * (1 + stripeK * 0.008);

      // 2) 有机柔边奶油沙道与分区前坪
      const bx = toBucket(wx);
      const bucket = buckets[bz * GRID + bx];
      let minRoadD = 999;
      for (let i = 0; i < bucket.length; i++) {
        const s = bucket[i];
        const d = Math.hypot(wx - s.x, wz - s.z) - s.r;
        if (d < minRoadD) minRoadD = d;
      }
      for (let i = 0; i < plazaBlobs.length; i++) {
        const pb = plazaBlobs[i];
        const dx = (wx - pb.x) / pb.rx;
        const dz = (wz - pb.z) / pb.rz;
        const d = (Math.hypot(dx, dz) - 1.0) * Math.min(pb.rx, pb.rz);
        if (d < minRoadD) minRoadD = d;
      }

      if (minRoadD < 1.65) {
        const edgeNoise = (fbm(wx * 0.66 + 3.7, wz * 0.66 - 2.1, 3) - 0.5) * 0.72
                        + (noise2(wx * 2.05 - 8.2, wz * 2.05 + 5.4) - 0.5) * 0.26;
        const dNoisy = minRoadD + edgeNoise;
        const roadMask = 1 - smoothstep(-0.34, 0.54, dNoisy);
        if (roadMask > 0.002) {
          const pathTex = (noise2(wx * 1.55 + 1.9, wz * 1.55 - 3.3) - 0.5) * 8;
          const shoulder = smoothstep(-0.45, 0.35, dNoisy);
          const pr = 252 - shoulder * 10 + pathTex;
          const pg = 232 - shoulder * 14 + pathTex * 0.9;
          const pb = 172 - shoulder * 22 + pathTex * 0.7;
          r = r + (pr - r) * roadMask * 0.96;
          g = g + (pg - g) * roadMask * 0.96;
          b = b + (pb - b) * roadMask * 0.96;
        }
      }

      // 3) 东侧海湾柔边暖沙滩过渡
      if (dCoast < 3.8) {
        const sandNoise = (fbm(wx * 0.72 + 5.1, wz * 0.72 - 4.3, 2) - 0.5) * 0.70;
        const dS = dCoast + sandNoise;
        const toDrySand = 1 - smoothstep(0.50, 2.45, dS);
        const toWetSand = 1 - smoothstep(-0.10, 0.82, dS);
        if (toDrySand > 0.001) {
          r = r + (244 - r) * toDrySand * 0.92;
          g = g + (234 - g) * toDrySand * 0.92;
          b = b + (212 - b) * toDrySand * 0.92;
        }
        if (toWetSand > 0.001) {
          r = r + (216 - r) * toWetSand * 0.82;
          g = g + (195 - g) * toWetSand * 0.82;
          b = b + (156 - b) * toWetSand * 0.82;
        }
      }

      // 4) 柔和暖调接触 AO
      let ao = 0;
      for (let i = 0; i < aoBlobs.length; i++) {
        const ab = aoBlobs[i];
        const dx = (wx - ab.x) / ab.rx;
        const dz = (wz - ab.z) / ab.rz;
        const d2 = dx * dx + dz * dz;
        if (d2 < 1.96) {
          const w = 1 - smoothstep(0.18, 1.36, Math.sqrt(d2));
          ao = Math.max(ao, w * ab.str);
        }
      }
      if (ao > 0.001) {
        r *= (1 - ao * 0.88);
        g *= (1 - ao * 0.82);
        b *= (1 - ao * 0.96);
      }

      cd[idx]     = Math.max(0, Math.min(255, Math.round(r)));
      cd[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      cd[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      cd[idx + 3] = 255;
    }
  }

  colCtx.putImageData(colImg, 0, 0);
  alphaCtx.putImageData(alphaImg, 0, 0);

  const colorTex = canvasTexture(colCanvas);
  const alphaTex = new THREE.CanvasTexture(alphaCanvas);
  alphaTex.anisotropy = 4;

  const groundGroup = new THREE.Group();
  groundGroup.name = 'OrganicDioramaGround';

  const skirtGeo = new THREE.PlaneGeometry(420, 420, 1, 1);
  skirtGeo.rotateX(-Math.PI / 2);
  const skirtCanvas = document.createElement('canvas');
  skirtCanvas.width = 64;
  skirtCanvas.height = 128;
  const sCtx = skirtCanvas.getContext('2d');
  for (let sy = 0; sy < 128; sy++) {
    const k = smoothstep(-0.26, 0.26, Math.sin((sy / 128) * Math.PI * 2));
    const sr = Math.round(166 + k * 17);
    const sg = Math.round(202 + k * 21);
    const sb = Math.round(152 + k * 18);
    sCtx.fillStyle = `rgb(${sr},${sg},${sb})`;
    sCtx.fillRect(0, sy, 64, 1);
  }
  const skirtTex = canvasTexture(skirtCanvas);
  skirtTex.wrapS = THREE.RepeatWrapping;
  skirtTex.wrapT = THREE.RepeatWrapping;
  skirtTex.repeat.set(60, 420 / 4.44);
  const skirtMat = new THREE.MeshStandardMaterial({
    map: skirtTex,
    roughness: 0.92,
    metalness: 0,
  });
  const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
  skirtMesh.position.y = -0.38;
  skirtMesh.receiveShadow = true;
  groundGroup.add(skirtMesh);

  const mainGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 1, 1);
  mainGeo.rotateX(-Math.PI / 2);
  const mainMat = new THREE.MeshStandardMaterial({
    map: colorTex,
    alphaMap: alphaTex,
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.90,
    metalness: 0,
  });
  const mainMesh = new THREE.Mesh(mainGeo, mainMat);
  mainMesh.position.y = 0.002;
  mainMesh.receiveShadow = true;
  mainMesh.renderOrder = -5;
  groundGroup.add(mainMesh);

  return groundGroup;
}

function makePitchLinesTex(chalkColor = '#F3EDE2') {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2;
  const cy = S / 2;
  roughLine(ctx, subdivide([[72, 72], [S - 72, 72], [S - 72, S - 72], [72, S - 72], [72, 72]], 18), {
    color: chalkColor, width: 6, passes: 2, jitter: 0.8, seed: 301, alpha: 0.72,
  });
  roughLine(ctx, subdivide([[72, cy], [S - 72, cy]], 18), {
    color: chalkColor, width: 5, passes: 2, jitter: 0.8, seed: 302, alpha: 0.68,
  });
  const ring = Array.from({ length: 37 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    return [cx + Math.cos(a) * 58, cy + Math.sin(a) * 58];
  });
  roughLine(ctx, ring, { color: chalkColor, width: 5, passes: 2, jitter: 0.7, seed: 303, alpha: 0.68 });
  return canvasTexture(c);
}

function buildCentralPlazaCourtyard(studioSubProps = []) {
  const g = new THREE.Group();
  g.name = 'CentralPlazaCourtyard';
  g.position.set(0, 0, 1.0);

  const registerPlazaProp = (id, title, node) => {
    const wpX = node.position.x;
    const wpZ = node.position.z + 1.0;
    const baseRotY = node.rotation.y;
    const ref = { cat: 'sceneryProps', id };
    node.traverse((o) => { o.userData.studioRef = ref; });
    studioSubProps.push({
      id,
      title,
      group: node,
      initX: Math.round(wpX * 100) / 100,
      initZ: Math.round(wpZ * 100) / 100,
      initRotDeg: Math.round(-THREE.MathUtils.radToDeg(baseRotY) * 10) / 10,
      initScale: 1.0,
      syncTransform: (item) => {
        node.position.x = item.x ?? wpX;
        node.position.z = (item.z ?? wpZ) - 1.0;
        node.rotation.y = THREE.MathUtils.degToRad(-(item.rotDeg || 0));
        node.scale.setScalar(item.scale ?? 1.0);
        node.visible = !item.hidden;
      },
    });
  };

  const creamStone = clayMat(0xf4ecdc, 0.86);
  const warmStone = clayMat(0xe8dcc4, 0.88);
  const woodMat = clayMat(0xcda675, 0.85);
  const cobaltTrim = clayMat(0x3a5b9c, 0.84);
  const leafMain = clayMat(0x90ab72, 0.85);
  const leafLight = clayMat(0xa8c088, 0.84);
  const budCream = clayMat(0xf5efe2, 0.82);
  const budHoney = clayMat(0xebb247, 0.80);

  const corners = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  const R_CURB = 3.85;
  corners.forEach((ang, idx) => {
    const planter = new THREE.Group();
    planter.position.set(Math.cos(ang) * R_CURB, 0, Math.sin(ang) * R_CURB);
    planter.rotation.y = -ang + Math.PI * 0.5;

    const box = new THREE.Mesh(roundedBoxGeo(1.75, 0.30, 0.78, 0.10), creamStone);
    box.position.y = 0.15;
    const lip = new THREE.Mesh(roundedBoxGeo(1.86, 0.08, 0.88, 0.04), warmStone);
    lip.position.y = 0.31;
    planter.add(box, lip);

    [
      [-0.46, 0.42, 0.0, 0.36, 0.24, 0.32, leafMain],
      [ 0.02, 0.46, 0.0, 0.42, 0.28, 0.34, leafLight],
      [ 0.48, 0.42, 0.0, 0.35, 0.23, 0.31, leafMain],
    ].forEach(([px, py, pz, sx, sy, sz, m]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), m);
      puff.scale.set(sx, sy, sz);
      puff.position.set(px, py, pz);
      planter.add(puff);
    });

    const f1 = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), idx % 2 === 0 ? budHoney : budCream);
    f1.position.set(-0.24, 0.62, 0.08);
    const f2 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), idx % 2 === 0 ? budCream : budHoney);
    f2.position.set(0.28, 0.60, -0.06);
    planter.add(f1, f2);

    g.add(planter);
    registerPlazaProp(`plaza_planter_${idx}`, `中央广场 · 花草石台 ${idx + 1}`, planter);
  });

  [
    { x: -4.25, z: -0.9, rot:  Math.PI * 0.42 },
    { x:  4.25, z:  1.1, rot: -Math.PI * 0.58 },
  ].forEach((b, bIdx) => {
    const bench = new THREE.Group();
    bench.position.set(b.x, 0, b.z);
    bench.rotation.y = b.rot;
    const seat = new THREE.Mesh(roundedBoxGeo(1.18, 0.10, 0.44, 0.04), woodMat);
    seat.position.y = 0.34;
    const back = new THREE.Mesh(roundedBoxGeo(1.18, 0.28, 0.09, 0.03), woodMat);
    back.position.set(0, 0.56, -0.18);
    const legL = new THREE.Mesh(roundedBoxGeo(0.10, 0.34, 0.38, 0.03), cobaltTrim);
    legL.position.set(-0.44, 0.17, 0);
    const legR = new THREE.Mesh(roundedBoxGeo(0.10, 0.34, 0.38, 0.03), cobaltTrim);
    legR.position.set(0.44, 0.17, 0);
    bench.add(seat, back, legL, legR);
    g.add(bench);
    registerPlazaProp(`plaza_bench_${bIdx}`, `中央广场 · 休息长椅 ${bIdx + 1}`, bench);
  });

  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

export function buildDistrictGrounds(scene, manifest) {
  const root = new THREE.Group();
  root.name = 'DistrictGrounds';
  root.groundTitleItems = [];
  root.studioSubProps = [];

  // 1. 1024×1024 有机绘本沙盘地面（替代旧版网格与条纹草地）
  root.add(buildOrganicGroundMesh(manifest?.seaBay));

  // 2. 2034杯看台碗内独立绿茵草皮圆盘（[-15.2, 0.2]）
  const stadiumPitchGroup = new THREE.Group();
  stadiumPitchGroup.position.set(-15.2, 0, 0.2);
  stadiumPitchGroup.rotation.y = THREE.MathUtils.degToRad(-20);
  const turfDisc = new THREE.Mesh(
    new THREE.CircleGeometry(4.20, 44),
    new THREE.MeshStandardMaterial({ color: 0x90BC82, roughness: 0.90, metalness: 0 })
  );
  turfDisc.rotation.x = -Math.PI / 2;
  turfDisc.position.y = 0.018;
  turfDisc.receiveShadow = true;
  const pitchLines = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 6.4),
    new THREE.MeshBasicMaterial({
      map: makePitchLinesTex('#F6F1E6'),
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      toneMapped: false,
    })
  );
  pitchLines.rotation.x = -Math.PI / 2;
  pitchLines.position.y = 0.024;
  pitchLines.renderOrder = 3;

  // 缩略态球场内圈克制点缀：双侧迷你球门 + 中圈小足球（呼应参考图 5，留白舒朗不显空旷）
  const goalPostMat = clayMat(0xFAF6EE, 0.80);
  const netFillMat = new THREE.MeshStandardMaterial({
    color: 0xE6EEF4, roughness: 0.86, transparent: true, opacity: 0.45, side: THREE.DoubleSide,
  });
  const addMiniGoal = (gx, dir) => {
    const gg = new THREE.Group();
    gg.position.set(gx, 0.02, 0);
    gg.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    const w = 1.48, h = 0.72, d = 0.42;
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, h, 8), goalPostMat);
    pL.position.set(-w * 0.5, h * 0.5, 0);
    const pR = pL.clone(); pR.position.x = w * 0.5;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, w + 0.08, 8), goalPostMat);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, h, 0);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), netFillMat);
    back.position.set(0, h * 0.5, -d);
    const sideL = new THREE.Mesh(new THREE.PlaneGeometry(d, h), netFillMat);
    sideL.rotation.y = Math.PI / 2; sideL.position.set(-w * 0.5, h * 0.5, -d * 0.5);
    const sideR = sideL.clone(); sideR.position.x = w * 0.5;
    gg.add(pL, pR, bar, back, sideL, sideR);
    return gg;
  };
  const miniGoalW = addMiniGoal(-2.85, -1);
  const miniGoalE = addMiniGoal(2.85, 1);

  // 参考图 3 同款经典黏土足球（象牙白球皮 + 灰蓝五边形 + 暖米色接缝，鸟瞰慢速旋转）
  const createClaySoccerBall = (radius = 0.62) => {
    const g = new THREE.Group();
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0xF5F1E8,
      roughness: 0.82,
      metalness: 0.0,
      emissive: 0xfffaf0,
      emissiveIntensity: 0.08,
    });
    const patchMat = new THREE.MeshStandardMaterial({
      color: 0x6F7A88,
      roughness: 0.80,
      metalness: 0.0,
      emissive: 0x6F7A88,
      emissiveIntensity: 0.04,
    });
    const seamMat = new THREE.MeshStandardMaterial({
      color: 0xD8CEBA,
      roughness: 0.90,
      metalness: 0.0,
    });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), shellMat);
    sphere.castShadow = true;
    g.add(sphere);
    // 12 个正十二面体顶点方向布置五边形贴片（经典足球结构）
    const phi = (1 + Math.sqrt(5)) / 2;
    const rawVerts = [
      [0, 1, phi], [0, -1, phi], [0, 1, -phi], [0, -1, -phi],
      [1, phi, 0], [-1, phi, 0], [1, -phi, 0], [-1, -phi, 0],
      [phi, 0, 1], [-phi, 0, 1], [phi, 0, -1], [-phi, 0, -1],
    ];
    const up = new THREE.Vector3(0, 1, 0);
    const pentGeo = new THREE.CylinderGeometry(radius * 0.34, radius * 0.38, radius * 0.14, 5);
    const seamGeo = new THREE.TorusGeometry(radius * 0.39, radius * 0.018, 6, 5);
    rawVerts.forEach(([x, y, z]) => {
      const dir = new THREE.Vector3(x, y, z).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir);
      const patch = new THREE.Mesh(pentGeo, patchMat);
      patch.position.copy(dir).multiplyScalar(radius * 0.925);
      patch.quaternion.copy(q);
      g.add(patch);
      const ring = new THREE.Mesh(seamGeo, seamMat);
      ring.position.copy(dir).multiplyScalar(radius * 0.935);
      ring.quaternion.copy(q);
      ring.rotateX(Math.PI / 2);
      g.add(ring);
    });
    return g;
  };
  const centerBall = createClaySoccerBall(0.62);
  centerBall.position.set(0, 0.62, 0);
  stadiumPitchGroup.userData.centerBall = centerBall;
  root.overviewCenterBall = centerBall;

  stadiumPitchGroup.add(turfDisc, pitchLines, miniGoalW, miniGoalE, centerBall);
  root.add(stadiumPitchGroup);

  // 3. 中心星光广场四向石台花箱与木长椅庭院
  const courtyard = buildCentralPlazaCourtyard(root.studioSubProps);
  root.add(courtyard);

  // 4. 北侧远景三座柔和矮丘（随列车北移同步后退，框定天际轮廓）
  [
    { x: -19, z: -32.2, rx: 16, ry: 2.1, rz: 8.5, col: 0xB2CCA1 },
    { x: 0,   z: -34.2, rx: 19, ry: 2.5, rz: 9.5, col: 0xA7C497 },
    { x: 20,  z: -32.0, rx: 15, ry: 2.0, rz: 8.2, col: 0xB0CAA0 },
  ].forEach((h) => {
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      clayMat(h.col, 0.94)
    );
    hill.scale.set(h.rx, h.ry, h.rz);
    hill.position.set(h.x, -0.12, h.z);
    hill.receiveShadow = true;
    root.add(hill);
  });

  root.setDetailLevel = (factor = 1) => {
    const showOverviewShell = factor <= 0.25;
    stadiumPitchGroup.visible = showOverviewShell;
    pitchLines.visible = showOverviewShell;
  };

  scene.add(root);
  return root;
}
