// ============================================================================
// propWarehouse.js — 开发者 Studio 预设造景小仓库（10 种可自由创建/拖拽摆件）
// 严守黏土手账风规范：matte clayMat + roundedBoxGeo + PlaneGeometry makeSignTex
// ============================================================================
import * as THREE from 'three';
import { clayMat, roundedBoxGeo, makeSignTex } from '../scenes/clayHelpers.js';

export const WAREHOUSE_CATALOG = [
  { type: 'mailbox',  name: '复古小邮箱',   icon: '📮', defaultScale: 1.0 },
  { type: 'vending',  name: '饮品贩卖机',   icon: '🥤', defaultScale: 1.0 },
  { type: 'bench',    name: '暖木长椅',     icon: '🪑', defaultScale: 1.0 },
  { type: 'fence',    name: '奶油小篱笆',   icon: '🪵', defaultScale: 1.0 },
  { type: 'lamp',     name: '10号暖光路灯', icon: '🏮', defaultScale: 1.0 },
  { type: 'tree',     name: '黏土圆冠树',   icon: '🌳', defaultScale: 1.0 },
  { type: 'bush',     name: '圆球花丛盆栽', icon: '🌿', defaultScale: 1.0 },
  { type: 'bunting',  name: '飘动三角彩旗', icon: '🎏', defaultScale: 1.0 },
  { type: 'signpost', name: '手绘指示牌',   icon: '🪧', defaultScale: 1.0 },
  { type: 'balloon',  name: '10TH 庆典气球', icon: '🎈', defaultScale: 1.0 },
];

export function createWarehousePropMesh(type) {
  const g = new THREE.Group();
  const woodMat = clayMat(0xB88B5D, 0.86);
  const creamMat = clayMat(0xFAF3E6, 0.85);
  const goldMat = clayMat(0xF2C866, 0.80);
  const greenMat = clayMat(0x7DA86B, 0.85);
  const coralMat = clayMat(0xE0675A, 0.82);

  if (type === 'mailbox') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.86, 10), woodMat);
    post.position.y = 0.43;
    const box = new THREE.Mesh(roundedBoxGeo(0.44, 0.42, 0.56, 0.06), coralMat);
    box.position.y = 0.98;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.56, 12), coralMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.y = 1.16;
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.14),
      new THREE.MeshBasicMaterial({
        map: makeSignTex(['10TH 邮筒'], { w: 200, h: 90, bg: '#FFF7E2', fg: '#C95D48', border: '#D86A5B', fs: 30, radius: 12 }),
        toneMapped: false,
      })
    );
    label.position.set(0, 0.98, 0.29);
    g.add(post, box, cap, label);
  } else if (type === 'vending') {
    const body = new THREE.Mesh(roundedBoxGeo(0.88, 1.48, 0.66, 0.08), clayMat(0x5E7454, 0.85));
    body.position.y = 0.74;
    const topTrim = new THREE.Mesh(roundedBoxGeo(0.94, 0.14, 0.72, 0.05), creamMat);
    topTrim.position.y = 1.48;
    const win = new THREE.Mesh(roundedBoxGeo(0.62, 0.68, 0.04, 0.03), clayMat(0xFFF6DE, 0.55));
    win.position.set(0, 0.96, 0.34);
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.20),
      new THREE.MeshBasicMaterial({
        map: makeSignTex(['能量补给机'], { w: 220, h: 72, bg: '#5E7454', fg: '#FFF6DE', border: '#E8DEC8', fs: 32, radius: 10 }),
        toneMapped: false,
      })
    );
    label.position.set(0, 1.48, 0.37);
    g.add(body, topTrim, win, label);
  } else if (type === 'bench') {
    const legMat = clayMat(0x635950, 0.82);
    const seat = new THREE.Mesh(roundedBoxGeo(1.24, 0.10, 0.48, 0.04), clayMat(0xC89968, 0.85));
    seat.position.y = 0.34;
    const back = new THREE.Mesh(roundedBoxGeo(1.24, 0.32, 0.08, 0.03), clayMat(0xC89968, 0.85));
    back.position.set(0, 0.56, -0.20);
    back.rotation.x = -0.14;
    [-0.48, 0.48].forEach((lx) => {
      const leg = new THREE.Mesh(roundedBoxGeo(0.09, 0.34, 0.38, 0.02), legMat);
      leg.position.set(lx, 0.17, 0);
      g.add(leg);
    });
    g.add(seat, back);
  } else if (type === 'fence') {
    [-0.85, -0.28, 0.28, 0.85].forEach((px) => {
      const post = new THREE.Mesh(roundedBoxGeo(0.14, 0.68, 0.12, 0.04), creamMat);
      post.position.set(px, 0.34, 0);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), goldMat);
      cap.position.set(px, 0.72, 0);
      g.add(post, cap);
    });
    [0.24, 0.50].forEach((ry) => {
      const rail = new THREE.Mesh(roundedBoxGeo(1.92, 0.09, 0.08, 0.03), creamMat);
      rail.position.y = ry;
      g.add(rail);
    });
  } else if (type === 'lamp') {
    const poleMat = clayMat(0x526A58, 0.86);
    const base = new THREE.Mesh(roundedBoxGeo(0.32, 0.12, 0.32, 0.04), poleMat);
    base.position.y = 0.06;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.68, 10), poleMat);
    pole.position.y = 0.90;
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xFFF3C8, emissive: 0xFFD470, emissiveIntensity: 0.78, roughness: 0.42 })
    );
    globe.position.y = 1.78;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 12), clayMat(0x4C443C, 0.80));
    cap.position.y = 1.94;
    const tag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.20, 0.28),
      new THREE.MeshBasicMaterial({
        map: makeSignTex(['10'], { w: 96, h: 128, bg: '#E59482', fg: '#FFFDF7', border: '#F3D58C', fs: 52, radius: 14 }),
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
    tag.position.set(0.18, 1.34, 0);
    g.add(base, pole, globe, cap, tag);
  } else if (type === 'tree') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.05, 10), woodMat);
    trunk.position.y = 0.52;
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.76, 14, 12), greenMat);
    c1.scale.set(1.05, 0.92, 1.05);
    c1.position.y = 1.45;
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 10), clayMat(0x95BC7F, 0.85));
    c2.position.set(0.36, 1.65, 0.24);
    const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), clayMat(0x6D965E, 0.85));
    c3.position.set(-0.34, 1.28, -0.22);
    g.add(trunk, c1, c2, c3);
  } else if (type === 'bush') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.50, 0.28, 14), clayMat(0xE8DCC4, 0.88));
    pot.position.y = 0.14;
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), greenMat);
    bush.scale.set(1.08, 0.68, 1.08);
    bush.position.y = 0.38;
    const flCols = [0xF2B6C6, 0xF2C866, 0xE0675A, 0x9DC3E0, 0xF2C866];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), clayMat(flCols[i], 0.80));
      fl.position.set(Math.cos(a) * 0.26, 0.56, Math.sin(a) * 0.26);
      g.add(fl);
    }
    g.add(pot, bush);
  } else if (type === 'bunting') {
    [-1.4, 1.4].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 1.95, 8), woodMat);
      p.position.set(px, 0.97, 0);
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), goldMat);
      top.position.set(px, 1.98, 0);
      g.add(p, top);
    });
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-1.4, 1.85, 0),
      new THREE.Vector3(0, 1.28, 0),
      new THREE.Vector3(1.4, 1.85, 0)
    );
    const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.015, 6, false), creamMat);
    g.add(rope);
    const cols = [0xDC6B56, 0xF2C866, 0x76B4E8, 0x8CC690, 0xF2B6C6];
    const tri = new THREE.Shape();
    tri.moveTo(-0.11, 0);
    tri.lineTo(0.11, 0);
    tri.lineTo(0, -0.24);
    tri.closePath();
    const triGeo = new THREE.ShapeGeometry(tri);
    for (let i = 0; i < 7; i++) {
      const u = (i + 0.5) / 7;
      const fl = new THREE.Mesh(triGeo, new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.82, side: THREE.DoubleSide }));
      fl.position.copy(curve.getPoint(u));
      g.add(fl);
    }
  } else if (type === 'signpost') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.65, 8), woodMat);
    post.position.y = 0.82;
    const panel = new THREE.Mesh(roundedBoxGeo(1.42, 0.56, 0.10, 0.04), creamMat);
    panel.position.y = 1.44;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.30, 0.46),
      new THREE.MeshBasicMaterial({
        map: makeSignTex(['十周年探索乐园', 'WELCOME · 10TH'], { w: 320, h: 120, bg: '#FFF9EA', fg: '#3554A8', fg2: '#C95D48', border: '#E8C664', fs: 28, fs2: 22 }),
        toneMapped: false,
      })
    );
    face.position.set(0, 1.44, 0.06);
    g.add(post, panel, face);
  } else {
    // balloon
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.18, 12), clayMat(0x526A58, 0.86));
    base.position.y = 0.09;
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.5, 6), creamMat);
    rope.position.y = 1.35;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 14), coralMat);
    ball.scale.set(1, 1.18, 1);
    ball.position.y = 2.80;
    const badge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.32),
      new THREE.MeshBasicMaterial({
        map: makeSignTex(['10TH'], { w: 220, h: 110, bg: '#FFF9EC', fg: '#C95D48', border: '#E0966B', fs: 52, radius: 18 }),
        toneMapped: false,
      })
    );
    badge.position.set(0, 2.82, 0.64);
    g.add(base, rope, ball, badge);
  }

  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}
