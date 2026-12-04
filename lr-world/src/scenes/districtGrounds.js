// ============================================================================
// 无缝绿茵游园分区草地与自由踏石小径（districtGrounds.js）
// 视觉准则：
//   - 贴合原生无缝条纹绿茵场地（绝不做脱离地面的悬浮小岛！）
//   - 用柔和手绘不规则彩铅/水彩晕染区划分游园分区，替代死板固定路线框与直连线
//   - 严格分层 y = 0.003..0.006 + polygonOffset，杜绝任何模型重叠屏闪
// ============================================================================
import * as THREE from 'three';
import { canvasTexture, crayonGrain, roughLine, rng } from '../textures.js';

function makeIrregularMeadowTex({ rgbA, rgbB, borderRgb, seed = 101 }) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const rand = rng(seed);
  const cx = S / 2;
  const cy = S / 2;

  const pts = [];
  const N = 54;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const wob =
      1 +
      Math.sin(a * 3 + seed) * 0.075 +
      Math.cos(a * 5 - seed * 0.7) * 0.048 +
      Math.sin(a * 7 + 1.3) * 0.025;
    pts.push([cx + Math.cos(a) * 206 * wob, cy + Math.sin(a) * 192 * wob]);
  }

  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip();

  // 手绘斜向彩铅晕染笔触
  ctx.lineCap = 'round';
  for (let i = -18; i < 58; i++) {
    const t = (i + 18) / 76;
    const rgb = rgbB && t > 0.5 ? rgbB : rgbA;
    ctx.strokeStyle = `rgba(${rgb}, ${0.26 + rand() * 0.16})`;
    ctx.lineWidth = 18 + rand() * 14;
    const y0 = i * 11;
    ctx.beginPath();
    ctx.moveTo(18 + (rand() - 0.5) * 28, y0 + 54);
    ctx.lineTo(494 + (rand() - 0.5) * 28, y0 - 46);
    ctx.stroke();
  }

  const grad = ctx.createRadialGradient(cx, cy, 42, cx, cy, 224);
  grad.addColorStop(0, `rgba(${rgbA}, 0.24)`);
  grad.addColorStop(0.75, `rgba(${rgbB || rgbA}, 0.12)`);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);
  ctx.restore();

  // 柔和羽化边缘，自然融入草坪
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const feather = ctx.createRadialGradient(cx, cy, 150, cx, cy, 238);
  feather.addColorStop(0, 'rgba(0,0,0,0)');
  feather.addColorStop(0.7, 'rgba(0,0,0,0.22)');
  feather.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = feather;
  ctx.fillRect(0, 0, S, S);
  ctx.restore();

  // 极淡的断续手绘虚线轮廓，既有游乐园分区感又保持自由松弛
  if (borderRgb) {
    for (let i = 0; i < N; i += 3) {
      const a = pts[i];
      const b = pts[(i + 1) % N];
      roughLine(ctx, [a, b], {
        color: `rgba(${borderRgb}, 0.42)`,
        width: 3.2,
        passes: 2,
        jitter: 1.4,
        seed: seed + i,
      });
    }
  }

  crayonGrain(ctx, S, S, 0.14, seed + 17);
  return canvasTexture(c);
}

function makeGiantPitchLinesTex(chalkColor = '#F3E8C9') {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2;
  const cy = S / 2;

  ctx.save();
  ctx.strokeStyle = chalkColor;
  ctx.globalAlpha = 0.34;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';

  // 巨型球场中圈（套在星光广场外缘，统一母题）
  const ring = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const r = 188 + Math.sin(a * 9) * 2.2;
    ring.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  roughLine(ctx, ring, { color: chalkColor, width: 6, passes: 2, jitter: 2.0, seed: 501, alpha: 0.38 });

  // 虚线中线（南北纵贯入园口与远征草坡）
  ctx.setLineDash([22, 18]);
  ctx.beginPath();
  ctx.moveTo(cx, 36);
  ctx.lineTo(cx, cy - 188);
  ctx.moveTo(cx, cy + 188);
  ctx.lineTo(cx, S - 36);
  ctx.stroke();

  // 东西两侧柔和禁区弧
  ctx.beginPath();
  ctx.arc(48, cy, 210, -0.78, 0.78);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(S - 48, cy, 210, Math.PI - 0.78, Math.PI + 0.78);
  ctx.stroke();
  ctx.restore();

  crayonGrain(ctx, S, S, 0.18, 509);
  return canvasTexture(c);
}

export function buildDistrictGrounds(scene, manifest) {
  const root = new THREE.Group();
  root.name = 'DistrictGrounds';

  // 1. 巨型球场极淡粉笔母题线（y = 0.002，紧贴草坪绝不冲突）
  const chalkMat = new THREE.MeshBasicMaterial({
    map: makeGiantPitchLinesTex(manifest?.groundArt?.chalkColor || '#F3E8C9'),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const chalkMesh = new THREE.Mesh(new THREE.PlaneGeometry(82, 82), chalkMat);
  chalkMesh.rotation.x = -Math.PI / 2;
  chalkMesh.position.y = 0.002;
  chalkMesh.renderOrder = 1;
  root.add(chalkMesh);

  // 2. 各大游园片区不规则手绘晕染底垫（y = 0.003，无任何生硬方框）
  const zones = [
    { x: 0,     z: 0,     w: 22, h: 20, rot: 0.1,  rgbA: '247, 236, 206', rgbB: '242, 224, 182', borderRgb: '208, 174, 118', seed: 11 }, // 星光广场
    { x: -10.5, z: 23.2,  w: 15, h: 14, rot: 0.3,  rgbA: '246, 224, 202', rgbB: '238, 202, 182', borderRgb: '214, 134, 114', seed: 12 }, // 入园小径
    { x: -25.5, z: 4.5,   w: 23, h: 21, rot: -0.2, rgbA: '240, 206, 182', rgbB: '226, 186, 158', borderRgb: '198, 132, 98',  seed: 13 }, // 2034 杯
    { x: -12.8, z: -2.5,  w: 12, h: 10, rot: 0.2,  rgbA: '240, 224, 194', rgbB: '226, 204, 170', borderRgb: '184, 150, 108', seed: 14 }, // 更衣室
    { x: -21.0, z: -15.5, w: 15, h: 14, rot: -0.3, rgbA: '244, 230, 172', rgbB: '232, 212, 148', borderRgb: '196, 168, 86',  seed: 15 }, // 清华园彩蛋
    { x: 18.5,  z: -14.5, w: 19, h: 17, rot: 0.25, rgbA: '194, 216, 240', rgbB: '176, 204, 232', borderRgb: '98, 138, 198',  seed: 16 }, // 意大利夺冠港
    { x: 26.5,  z: 2.5,   w: 18, h: 18, rot: -0.1, rgbA: '192, 224, 194', rgbB: '178, 212, 184', borderRgb: '108, 166, 128', seed: 17 }, // Brava & 罗马中餐馆
    { x: 17.5,  z: 16.5,  w: 20, h: 18, rot: -0.6, rgbA: '248, 232, 178', rgbB: '242, 214, 148', borderRgb: '204, 164, 88',  seed: 18 }, // 品牌VI预留区
    { x: 3.5,   z: 25.5,  w: 21, h: 17, rot: 0.08, rgbA: '196, 226, 240', rgbB: '210, 234, 222', borderRgb: '116, 172, 202', seed: 19 }, // 造梦空间
  ];

  zones.forEach((z, idx) => {
    const tex = makeIrregularMeadowTex(z);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      opacity: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(z.w, z.h), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = z.rot;
    m.position.set(z.x, 0.003 + idx * 0.0001, z.z);
    m.renderOrder = 2;
    root.add(m);
  });

  // 3. 自由踏石漫步小径（使用 InstancedMesh 合批，圆润不规则哑光黏土扁石，贴地 0.025m 绝不穿模）
  const paths = [
    // 入园站 → 中央广场
    [[-12.5, 29.5], [-10.0, 24.5], [-7.5, 19.0], [-4.8, 13.5], [-2.5, 8.8]],
    // 中央广场 → 北方远征列车 2017/2020
    [[-1.8, -8.5], [-2.8, -14.5], [-3.8, -21.0], [-3.5, -27.5]],
    // 中央广场 → 东北 2026 冠军港
    [[6.8, -5.2], [10.4, -8.2], [13.8, -11.2]],
    // 中央广场 → 东侧 Brava 点球舞台
    [[8.2, 0.2], [13.5, 1.4], [19.2, 2.8]],
    // 中央广场 → 西侧更衣室 → 2034 杯
    [[-7.8, -0.8], [-11.2, -1.8], [-15.8, 1.2], [-18.5, 3.0]],
    // 更衣室 / 2034 看台背面 → 清华园隐藏踏石
    [[-19.2, -6.2], [-18.4, -9.2], [-19.4, -12.0]],
    // 中央广场 → 东南品牌VI预留区
    [[6.4, 5.6], [9.6, 8.8], [12.4, 11.8]],
    // 中央广场 → 南侧造梦空间
    [[1.4, 8.8], [2.2, 13.8], [3.0, 18.8]],
  ];

  const stonePts = [];
  const rand = rng(202612);
  paths.forEach((ctrl) => {
    const curve = new THREE.CatmullRomCurve3(
      ctrl.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      false,
      'centripetal'
    );
    const len = curve.getLength();
    const count = Math.max(4, Math.floor(len / 1.35));
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      const lat = (i % 2 === 0 ? 1 : -1) * (0.18 + rand() * 0.22);
      stonePts.push({
        x: p.x - t.z * lat,
        z: p.z + t.x * lat,
        sx: 0.42 + rand() * 0.22,
        sz: 0.34 + rand() * 0.18,
        ry: Math.atan2(t.x, t.z) + (rand() - 0.5) * 0.5,
        col: rand() > 0.35 ? 0xEFE4CE : 0xE7D6B8,
      });
    }
  });

  const stoneGeo = new THREE.CylinderGeometry(0.5, 0.55, 0.045, 12);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  const stones = new THREE.InstancedMesh(stoneGeo, stoneMat, stonePts.length);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  stonePts.forEach((s, i) => {
    dummy.position.set(s.x, 0.02, s.z);
    dummy.rotation.set(0, s.ry, 0);
    dummy.scale.set(s.sx, 1, s.sz);
    dummy.updateMatrix();
    stones.setMatrixAt(i, dummy.matrix);
    stones.setColorAt(i, col.setHex(s.col));
  });
  stones.instanceMatrix.needsUpdate = true;
  if (stones.instanceColor) stones.instanceColor.needsUpdate = true;
  stones.receiveShadow = false;
  root.add(stones);

  // 4. 分区自由低矮木桩与小花篱（留大开口，提供呼吸边界感而非硬墙）
  const borderClusters = [
    // 2034 看台西侧后缘弧形低木桩
    ...Array.from({ length: 7 }, (_, i) => {
      const a = 2.2 + i * 0.28;
      return { x: -25.5 + Math.cos(a) * 10.6, z: 4.5 + Math.sin(a) * 9.8, kind: 'post' };
    }),
    // 造梦空间南侧点缀低花丛
    ...Array.from({ length: 8 }, (_, i) => ({
      x: -3.5 + i * 2.0,
      z: 32.8 + Math.sin(i * 1.1) * 0.4,
      kind: 'bush',
    })),
  ];

  const postGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.55, 10);
  const postMat = new THREE.MeshStandardMaterial({ color: 0xC69A6B, roughness: 0.88, metalness: 0 });
  const bushGeo = new THREE.SphereGeometry(0.42, 12, 10);
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x9FBE8B, roughness: 0.88, metalness: 0 });

  borderClusters.forEach((b) => {
    if (b.kind === 'post') {
      const m = new THREE.Mesh(postGeo, postMat);
      m.position.set(b.x, 0.27, b.z);
      root.add(m);
    } else {
      const m = new THREE.Mesh(bushGeo, bushMat);
      m.scale.set(1.1, 0.72, 1.0);
      m.position.set(b.x, 0.24, b.z);
      root.add(m);
    }
  });

  scene.add(root);
  return root;
}
