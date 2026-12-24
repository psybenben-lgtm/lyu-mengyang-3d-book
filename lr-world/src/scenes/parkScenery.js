// ============================================================================
// 绘本沙盘树团、低矮花境与小路灯系统（parkScenery.js · V13）
// 视觉准则（对齐参考图 4 / 图 7）：
//   - 采用圆树 (round)、松树 (pine)、软矮灌木篱 (hedge) 与花丛 (bush) 四种哑光黏土造型
//   - 大角度下仅保留精选 15 组舒朗分区树团，不碎杂、不挡建筑视线
//   - 拉近漫游时渐显小花丛与暖光小路灯等细节，保留大角度缩模/拉近细节 LOD
// ============================================================================
import * as THREE from 'three';
import { bayCoastSDF } from '../paper.js';

function clayMat(hex, roughness = 0.84) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness, metalness: 0.0 });
}

function buildClayTree(kind = 'round', seed = 1) {
  const g = new THREE.Group();
  const rnd = (s) => {
    const x = Math.sin(seed * 91.7 + s * 37.3) * 43758.5453;
    return x - Math.floor(x);
  };
  const trunkMat = clayMat(0xc2986b, 0.86);
  const leafPalette = [0x90ab72, 0xa0ba82, 0x7e9a64, 0xb0c790, 0x89a56e];
  const mainLeaf = clayMat(leafPalette[Math.floor(rnd(1) * 3)], 0.84);
  const lightLeaf = clayMat(leafPalette[3], 0.84);
  const deepLeaf = clayMat(leafPalette[2], 0.85);

  if (kind === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.17, 0.66, 10), trunkMat);
    trunk.position.y = 0.33;
    g.add(trunk);
    [
      { y: 0.86, rx: 0.78, ry: 0.52, mat: deepLeaf },
      { y: 1.44, rx: 0.62, ry: 0.46, mat: mainLeaf },
      { y: 1.94, rx: 0.42, ry: 0.38, mat: lightLeaf },
    ].forEach((t) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), t.mat);
      puff.scale.set(t.rx, t.ry, t.rx * (0.94 + rnd(t.y) * 0.12));
      puff.position.y = t.y;
      g.add(puff);
    });
  } else if (kind === 'hedge') {
    [
      [-0.44, 0.28, 0.04, 0.56, 0.34, 0.46, deepLeaf],
      [0.04, 0.34, -0.04, 0.62, 0.40, 0.50, mainLeaf],
      [0.50, 0.27, 0.06, 0.52, 0.32, 0.44, lightLeaf],
      [0.14, 0.22, 0.28, 0.42, 0.26, 0.38, mainLeaf],
    ].forEach(([x, y, z, sx, sy, sz, m]) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), m);
      p.scale.set(sx, sy, sz);
      p.position.set(x, y, z);
      g.add(p);
    });
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), clayMat(0xf5efe2, 0.82));
    b1.position.set(-0.22, 0.52, 0.18);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), clayMat(0xebb247, 0.80));
    b2.position.set(0.32, 0.48, -0.06);
    g.add(b1, b2);
  } else if (kind === 'bush') {
    [
      [0, 0.30, 0, 0.52, 0.34, 0.50, mainLeaf],
      [-0.32, 0.23, 0.20, 0.35, 0.26, 0.35, deepLeaf],
      [0.30, 0.24, -0.16, 0.37, 0.28, 0.35, lightLeaf],
      [0.06, 0.22, 0.30, 0.30, 0.24, 0.30, mainLeaf],
    ].forEach(([x, y, z, sx, sy, sz, m]) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), m);
      p.scale.set(sx, sy, sz);
      p.position.set(x, y, z);
      g.add(p);
    });
    const budCols = [0xf5efe2, 0xebb247, 0xf5efe2];
    for (let i = 0; i < 3; i++) {
      const ang = i * 2.1 + rnd(5) * 3;
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), clayMat(budCols[i], 0.82));
      bud.position.set(Math.cos(ang) * 0.28, 0.44 + (i % 2) * 0.07, Math.sin(ang) * 0.28);
      g.add(bud);
    }
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.18, 0.84, 10), trunkMat);
    trunk.position.y = 0.42;
    g.add(trunk);
    [
      [0, 1.26, 0, 0.72, 0.62, 0.72, mainLeaf],
      [0.40, 1.38, 0.20, 0.48, 0.42, 0.46, lightLeaf],
      [-0.38, 1.18, 0.24, 0.44, 0.38, 0.44, deepLeaf],
      [0.10, 1.16, -0.40, 0.46, 0.40, 0.44, deepLeaf],
      [-0.20, 1.52, -0.16, 0.40, 0.36, 0.40, lightLeaf],
    ].forEach(([x, y, z, sx, sy, sz, m]) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), m);
      p.scale.set(sx, sy, sz);
      p.position.set(x, y, z);
      g.add(p);
    });
  }

  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

function buildMiniLamppost() {
  const g = new THREE.Group();
  const postMat = clayMat(0x7c6f5e, 0.84);
  const baseMat = clayMat(0xf0e7d6, 0.86);
  const capMat = clayMat(0x5c5348, 0.84);
  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xfff4d6,
    emissive: 0xffd27a,
    emissiveIntensity: 0.52,
    roughness: 0.52,
    metalness: 0,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.14, 10), baseMat);
  plinth.position.y = 0.07;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.068, 1.08, 10), postMat);
  pole.position.y = 0.65;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.08, 0.07, 10), postMat);
  collar.position.y = 1.20;
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), globeMat);
  globe.position.y = 1.34;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.17, 0.09, 10), capMat);
  cap.position.y = 1.47;
  g.add(plinth, pole, collar, globe, cap);

  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

export function buildParkScenery(scene, railCurve, manifest = null) {
  const root = new THREE.Group();
  root.name = 'ParkScenery';
  root.sceneryItems = [];

  const seaBayCfg = manifest?.seaBay || { cx: 29.0, cz: -0.2, bayRadius: 12.6 };
  const detailNodes = [];

  // 精选 16 组与参考图 4 / 图 7 疏密节奏一致的黏土树团
  const treeClusters = [
    // 01 入园欢迎站两侧
    { cx: -6.0, cz: 15.6, items: [[0, 0, 0.78, 'round'], [-1.1, 0.7, 0.66, 'pine'], [0.9, 0.8, 0.76, 'hedge'], [-0.7, -0.9, 0.64, 'bush']] },
    { cx: 6.2,  cz: 15.2, items: [[0, 0, 0.78, 'round'], [1.1, 0.6, 0.66, 'pine'], [-0.8, 0.9, 0.74, 'hedge'], [0.7, -0.9, 0.64, 'bush']] },
    // 中央星光广场四角软分隔
    { cx: -6.8, cz: 5.8,  items: [[0, 0, 0.68, 'round'], [-0.9, 0.6, 0.74, 'hedge'], [0.8, -0.7, 0.60, 'bush']] },
    { cx: 6.9,  cz: 4.8,  items: [[0, 0, 0.68, 'round'], [0.9, -0.6, 0.62, 'pine'], [-0.8, 0.8, 0.76, 'hedge']] },
    { cx: -6.2, cz: -5.2, items: [[0, 0, 0.66, 'pine'], [-0.9, -0.5, 0.74, 'hedge'], [0.8, 0.6, 0.60, 'bush']] },
    { cx: 4.0,  cz: -6.4, items: [[0, 0, 0.68, 'round'], [0.9, -0.5, 0.60, 'pine'], [-0.8, 0.7, 0.72, 'hedge']] },
    // 03 2034杯·成长看台西翼外缘
    { cx: -24.2, cz: 4.2,  items: [[0, 0, 0.84, 'pine'], [-1.2, -1.0, 0.74, 'round'], [1.0, 1.0, 0.74, 'hedge']] },
    { cx: -23.8, cz: -4.2, items: [[0, 0, 0.82, 'round'], [-1.1, 0.9, 0.72, 'pine'], [1.0, -0.9, 0.72, 'hedge']] },
    // 06 军工造梦营左下角收边
    { cx: -18.8, cz: 12.6, items: [[0, 0, 0.82, 'pine'], [1.1, 0.8, 0.70, 'round'], [-1.0, -0.8, 0.74, 'hedge']] },
    // 展柜右侧留出观看和点击空间，低灌木保留在前沿。
    { cx: -10.4, cz: 16.0, items: [[2.93, -0.78, 0.56, 'round'], [-0.9, 0.4, 0.74, 'hedge']] },
    // 05 同行者荣誉东南角收边
    { cx: 22.4, cz: 14.2, items: [[0, 0, 0.80, 'round'], [-1.1, 0.8, 0.68, 'pine'], [1.0, -0.8, 0.74, 'hedge']] },
    // 07 出海码头北岸绿角
    { cx: 16.4, cz: -7.2, items: [[0, 0, 0.72, 'pine'], [-0.9, -0.6, 0.74, 'hedge']] },
    // 04 远征列车北侧山脚绿树（随列车北移自然框定天际线）
    { cx: -22.6, cz: -21.0, items: [[0, 0, 0.90, 'pine'], [1.3, -0.8, 0.78, 'round'], [-1.1, 0.8, 0.74, 'hedge']] },
    { cx: -12.6, cz: -23.4, items: [[0, 0, 0.94, 'round'], [-1.3, -0.6, 0.82, 'pine'], [1.2, 0.6, 0.78, 'pine'], [0.2, 1.1, 0.66, 'bush']] },
    { cx: -2.0,  cz: -24.4, items: [[0, 0, 0.92, 'pine'], [-1.2, 0.5, 0.80, 'round'], [1.1, -0.5, 0.74, 'hedge']] },
    { cx: 8.6,   cz: -24.0, items: [[0, 0, 0.94, 'round'], [1.3, 0.6, 0.80, 'pine'], [-1.1, -0.6, 0.76, 'pine']] },
    { cx: 18.2,  cz: -22.0, items: [[0, 0, 0.88, 'pine'], [-1.2, -0.7, 0.76, 'round'], [1.1, 0.6, 0.72, 'hedge']] },
    { cx: 23.4,  cz: -17.8, items: [[0, 0, 0.82, 'round'], [-1.0, -0.8, 0.70, 'pine']] },
  ];

  // 04 远征列车站台间分隔小树（对齐北移后的 8 站台间隙）
  const zone04Spacers = [
    { x: -16.0, z: -16.9, items: [[0, 0, 0.38, 'pine']] },
    { x: -10.8, z: -18.2, items: [[0, 0, 0.40, 'round']] },
    { x: -5.6,  z: -18.8, items: [[0, 0, 0.38, 'pine']] },
    { x: -0.4,  z: -18.9, items: [[0, 0, 0.40, 'round']] },
    { x: 4.8,   z: -18.6, items: [[0, 0, 0.38, 'pine']] },
    { x: 10.0,  z: -17.7, items: [[0, 0, 0.40, 'round']] },
    { x: 15.2,  z: -16.4, items: [[0, 0, 0.38, 'pine']] },
  ];

  root.zone04SpacerNodes = [];
  root.parkPropNodes = [];

  const registerParkItem = (id, title, node, baseScale = 1.0) => {
    const ref = { cat: 'sceneryProps', id };
    node.traverse((o) => { o.userData.studioRef = ref; });
    node.userData.baseScale = baseScale;
    node.userData.basePos = node.position.clone();
    root.parkPropNodes.push(node);
    root.sceneryItems.push({
      id,
      title,
      group: node,
      initX: Math.round(node.position.x * 100) / 100,
      initZ: Math.round(node.position.z * 100) / 100,
      initRotDeg: Math.round(-THREE.MathUtils.radToDeg(node.rotation.y) * 10) / 10,
      initScale: 1.0,
      syncTransform: (item) => {
        const hidden = Boolean(item.hidden);
        node.position.x = item.x ?? node.userData.basePos.x;
        node.position.z = item.z ?? node.userData.basePos.z;
        node.rotation.y = THREE.MathUtils.degToRad(-(item.rotDeg || 0));
        node.scale.setScalar(baseScale * (item.scale ?? 1.0));
        node.userData.studioHidden = hidden;
        node.visible = !hidden && !node.userData.isoHidden;
      },
    });
  };

  let seed = 1;
  let treeIdx = 0;
  treeClusters.forEach((cl) => {
    cl.items.forEach(([ox, oz, sc, kind], itemIdx) => {
      const wx = cl.cx + ox;
      const wz = cl.cz + oz;
      if (bayCoastSDF(wx, wz, seaBayCfg.cx, seaBayCfg.cz, seaBayCfg.bayRadius) < 1.8) return;
      const tr = buildClayTree(kind, seed++);
      tr.position.set(wx, 0, wz);
      tr.scale.setScalar(sc);
      tr.rotation.y = seed * 1.17;
      root.add(tr);
      // 大角度保留主树（round / pine）和首个矮灌木，拉近才显现细碎 bush
      if (kind === 'bush' || (kind === 'hedge' && itemIdx > 2)) {
        tr.userData.isDetailOnly = true;
        detailNodes.push(tr);
      }
      tr.userData.baseScale = sc;
      tr.userData.basePos = tr.position.clone();
      if (itemIdx === 0) {
        registerParkItem(`park_tree_${treeIdx++}`, `园景 · 黏土主树 ${treeIdx}`, tr, sc);
      } else {
        root.parkPropNodes.push(tr);
      }
    });
  });

  zone04Spacers.forEach((sp, spIdx) => {
    sp.items.forEach(([ox, oz, sc, kind], k) => {
      const tr = buildClayTree(kind, seed++);
      tr.position.set(sp.x + ox, 0, sp.z + oz);
      tr.scale.setScalar(sc);
      tr.rotation.y = seed * 1.17;
      tr.userData.zone04Spacer = true;
      tr.userData.baseScale = sc;
      tr.userData.basePos = tr.position.clone();
      root.add(tr);
      root.zone04SpacerNodes.push(tr);
      if (k === 0) {
        registerParkItem(`zone04_spacer_${spIdx}`, `04站台 · 间距小树 ${spIdx + 1}`, tr, sc);
      }
    });
  });

  // 8 座克制精致的暖光公园小路灯（摆放在关键道路转角，拉近展开、大角度保留部分主灯柱）
  const lampposts = [
    { x: -2.6, z: 5.5,  rot: 0.4 },
    { x:  2.7, z: 5.2,  rot: -0.4 },
    { x: -2.2, z: -3.6, rot: 0.2 },
    { x:  3.0, z: -2.8, rot: -0.3 },
    { x: -1.8, z: 10.6, rot: 0.2 },
    { x: -6.8, z: 2.8,  rot: 0.8 },
    { x: -7.6, z: 9.8,  rot: -0.6 },
    { x:  8.4, z: 8.6,  rot: 0.5 },
  ];
  lampposts.forEach((lp, idx) => {
    const lamp = buildMiniLamppost();
    lamp.position.set(lp.x, 0, lp.z);
    lamp.rotation.y = lp.rot;
    root.add(lamp);
    if (idx >= 4) {
      lamp.userData.isDetailOnly = true;
      detailNodes.push(lamp);
    }
    registerParkItem(`park_lamp_${idx}`, `园景 · 暖光路灯 ${idx + 1}`, lamp, 1.0);
  });

  root.setDetailLevel = (factor = 1) => {
    const show = factor > 0.35;
    detailNodes.forEach((n) => {
      if (n.userData.studioHidden) n.visible = false;
      else if (!n.userData.isoHidden) n.visible = show;
    });
  };
  root.setIsolationFocus = (focusPos = null, radius = 17.5) => {
    const hasFocus = Boolean(focusPos);
    root.zone04SpacerNodes.forEach((n) => {
      const hide = hasFocus && Math.hypot(n.position.x - focusPos.x, n.position.z - focusPos.z) < radius;
      n.userData.isoHidden = hide;
      n.visible = !hide && !n.userData.studioHidden;
    });
    root.parkPropNodes.forEach((n) => {
      if (n.userData.zone04Spacer) return;
      const hide = hasFocus && Math.hypot(n.position.x - focusPos.x, n.position.z - focusPos.z) < (radius * 0.78);
      n.userData.isoHidden = hide;
      if (hide || n.userData.studioHidden) n.visible = false;
      else if (!n.userData.isDetailOnly) n.visible = true;
    });
  };
  root.revealZoneProps = () => {};
  root.revealAllProps = () => {};
  root.resetGrowProps = () => {};
  root.updateProps = () => {};

  void railCurve;
  scene.add(root);
  return root;
}
