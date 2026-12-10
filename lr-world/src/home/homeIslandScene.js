/**
 * 🏡 足球小将 · 3D 浮空家园岛 (V10.4 绘本黏土工坊精装版)
 *
 * 视觉规范严格对齐 AGENTS.md / VISUAL_DESIGN_GUIDE.md：
 * - 手绘 1024×1024 水彩草坪底盘 + 鹅卵石庭院小径 + 分段围栏 + 角落花树
 * - ExtrudeGeometry 山墙屋檐小屋 + 瓦楞屋脊 + 红砖烟囱与飘散黏土烟团 + 条纹遮阳棚
 * - 南侧「🌳 返回十周年乐园」实体传送门牌坊 (0, 0, 6.2)，支持近身按 E 或直接点击拉幕返回
 * - 9×9 可建造方格网格（TILE_SIZE = 1.5），支持选中、旋转、更换珍藏球星卡、收纳移除与本地持久化
 */

import * as THREE from 'three';
import { clayMat, roundedBoxGeo, makeSignTex } from '../scenes/clayHelpers.js';
import { blobShadowTexture, canvasTexture } from '../textures.js';
import { MIXED_GACHA_CARDS } from '../ui/gachaOverlay.js';
import {
  HOME_PROPS_CATALOG,
  STARTER_HOME_ITEMS,
  STARTER_UNLOCKED_HOME_PROPS,
  buildHomePropMesh,
} from './homeCatalog.js';

export const GRID_HALF = 4; // -4..+4 => 9×9 方格
export const TILE_SIZE = 1.5;
export const EXIT_PORTAL_POS = new THREE.Vector3(0, 0, 6.2);

function tileToWorld(gx, gz) {
  return { x: gx * TILE_SIZE, z: gz * TILE_SIZE };
}

function worldToTile(wx, wz) {
  const gx = Math.round(wx / TILE_SIZE);
  const gz = Math.round(wz / TILE_SIZE);
  if (Math.abs(gx) > GRID_HALF || Math.abs(gz) > GRID_HALF) return null;
  return { gx, gz };
}

function makeHomeMeadowTex() {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 1024;
  const ctx = cv.getContext('2d');

  // 柔和奶油浅绿底色 + 水彩草坪条纹
  ctx.fillStyle = '#D9E5C1';
  ctx.fillRect(0, 0, 1024, 1024);

  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(182, 206, 148, 0.34)' : 'rgba(240, 244, 212, 0.25)';
    ctx.fillRect(0, i * (1024 / 24), 1024, 1024 / 24);
  }

  // 外缘暖沙边环
  const cx = 512;
  const cy = 512;
  const rimGrad = ctx.createRadialGradient(cx, cy, 400, cx, cy, 512);
  rimGrad.addColorStop(0, 'rgba(229, 210, 168, 0)');
  rimGrad.addColorStop(0.75, 'rgba(229, 210, 168, 0.45)');
  rimGrad.addColorStop(1, '#DFCAA0');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 512, 0, Math.PI * 2);
  ctx.fill();

  // 随机水彩野花与草簇点缀
  const dotColors = ['#FFF8E6', '#F4B8C4', '#F3D272', '#B7CF8A'];
  for (let i = 0; i < 160; i++) {
    const a = (i * 137.5 * Math.PI) / 180;
    const rad = 110 + ((i * 53) % 360);
    const fx = cx + Math.cos(a) * rad;
    const fy = cy + Math.sin(a) * rad;
    ctx.fillStyle = dotColors[i % dotColors.length];
    ctx.beginPath();
    ctx.arc(fx, fy, 4 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }

  return canvasTexture(cv);
}

function makeFenceSection(len = 2.1, postCount = 3) {
  const g = new THREE.Group();
  const whiteMat = clayMat(0xf7f1e3, 0.85);
  const woodMat = clayMat(0xb88b5a, 0.86);

  // 两根横木档
  for (const ry of [0.16, 0.38]) {
    const rail = new THREE.Mesh(roundedBoxGeo(len, 0.05, 0.04, 0.015), woodMat);
    rail.position.y = ry;
    g.add(rail);
  }
  // 垂直尖顶栅栏片
  const planks = Math.max(3, Math.round(len / 0.34));
  for (let i = 0; i < planks; i++) {
    const px = -len / 2 + 0.16 + (i * (len - 0.32)) / Math.max(1, planks - 1);
    const picket = new THREE.Mesh(roundedBoxGeo(0.11, 0.52, 0.05, 0.02), whiteMat);
    picket.position.set(px, 0.26, 0);
    g.add(picket);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.09, 4), whiteMat);
    tip.rotation.y = Math.PI / 4;
    tip.position.set(px, 0.55, 0);
    g.add(tip);
  }
  if (postCount > 0) {
    const postMat = clayMat(0x9a7048, 0.86);
    for (const sx of [-len / 2, len / 2]) {
      const post = new THREE.Mesh(roundedBoxGeo(0.14, 0.64, 0.14, 0.03), postMat);
      post.position.set(sx, 0.32, 0);
      g.add(post);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), clayMat(0xe8c474, 0.8));
      cap.position.set(sx, 0.66, 0);
      g.add(cap);
    }
  }
  return g;
}

function makeCornerTree({ blossom = false } = {}) {
  const g = new THREE.Group();
  const shadowTex = blobShadowTexture();
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 2.8),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.02;
  sh.userData.noShadow = true;
  g.add(sh);

  const trunkMat = clayMat(0x7c563a, 0.87);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.4, 12), trunkMat);
  trunk.position.y = 0.7;
  g.add(trunk);

  const b1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.65, 4, 8), trunkMat);
  b1.position.set(-0.28, 1.28, 0.1);
  b1.rotation.z = 0.65;
  g.add(b1);

  const leafCols = blossom
    ? [0xefadbe, 0xf6c9d4, 0xf8dbe2, 0x89ba7f]
    : [0x76a870, 0x8dbd83, 0x699a64, 0xa2cb8b];
  const spheres = [
    [0, 1.95, 0, 0.92, leafCols[0]],
    [-0.58, 1.68, 0.34, 0.64, leafCols[1]],
    [0.56, 1.72, -0.26, 0.62, leafCols[2]],
    [0.14, 2.48, 0.12, 0.56, leafCols[3]],
  ];
  for (const [x, y, z, r, hex] of spheres) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), clayMat(hex, 0.87));
    puff.scale.set(1, 0.86, 1);
    puff.position.set(x, y, z);
    g.add(puff);
  }
  return g;
}

function makeStorybookCottage() {
  const g = new THREE.Group();
  const shadowTex = blobShadowTexture();
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 4.4),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.015;
  sh.userData.noShadow = true;
  g.add(sh);

  const stoneMat = clayMat(0xcbbca6, 0.88);
  const wallMat = clayMat(0xf9f1de, 0.85);
  const timberMat = clayMat(0x7c5539, 0.86);
  const roofMat = clayMat(0xc95f49, 0.82);
  const creamTrim = clayMat(0xefe2c6, 0.85);
  const winGlow = new THREE.MeshBasicMaterial({ color: 0xffe49c });

  // 石砌台基 + 前台阶
  const plinth = new THREE.Mesh(roundedBoxGeo(5.4, 0.32, 3.1, 0.06), stoneMat);
  plinth.position.y = 0.16;
  g.add(plinth);
  const step1 = new THREE.Mesh(roundedBoxGeo(1.75, 0.14, 0.64, 0.04), stoneMat);
  step1.position.set(0, 0.07, 1.78);
  g.add(step1);
  const step2 = new THREE.Mesh(roundedBoxGeo(1.42, 0.24, 0.42, 0.04), clayMat(0xddd0bb, 0.87));
  step2.position.set(0, 0.12, 1.62);
  g.add(step2);

  // 奶油主体墙体 + 四角立柱
  const body = new THREE.Mesh(roundedBoxGeo(4.8, 1.85, 2.65, 0.08), wallMat);
  body.position.y = 1.24;
  g.add(body);
  for (const sx of [-2.36, 2.36]) {
    for (const sz of [-1.28, 1.28]) {
      const col = new THREE.Mesh(roundedBoxGeo(0.22, 1.92, 0.22, 0.04), timberMat);
      col.position.set(sx, 1.24, sz);
      g.add(col);
    }
  }

  // 两侧三角山墙（ExtrudeGeometry）
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.34, 0);
  gableShape.lineTo(1.34, 0);
  gableShape.lineTo(0, 1.32);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 4.72, bevelEnabled: false });
  gableGeo.center();
  gableGeo.rotateY(Math.PI / 2);
  const gable = new THREE.Mesh(gableGeo, wallMat);
  gable.position.set(0, 2.76, 0);
  g.add(gable);

  // 双坡悬挑陶土屋顶 + 屋脊横梁 + 瓦楞肋条
  const slopeLen = 1.96;
  const slopeAngle = Math.atan2(1.32, 1.34);
  for (const sz of [-1, 1]) {
    const slope = new THREE.Mesh(roundedBoxGeo(5.32, 0.16, slopeLen, 0.04), roofMat);
    slope.position.set(0, 2.72, sz * 0.72);
    slope.rotation.x = sz * slopeAngle;
    g.add(slope);

    // 7 根纵向陶瓦肋条
    for (let i = -3; i <= 3; i++) {
      const rib = new THREE.Mesh(roundedBoxGeo(0.11, 0.08, slopeLen - 0.06, 0.02), clayMat(0xb04e39, 0.84));
      rib.position.set(i * 0.78, 2.8, sz * 0.72);
      rib.rotation.x = sz * slopeAngle;
      g.add(rib);
    }
  }
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 5.42, 12), clayMat(0x9e4230, 0.84));
  ridge.rotation.z = Math.PI / 2;
  ridge.position.y = 3.44;
  g.add(ridge);

  // 右侧红砖烟囱 + 顶部烟圈
  const chimney = new THREE.Mesh(roundedBoxGeo(0.54, 1.45, 0.54, 0.05), clayMat(0xaf5444, 0.86));
  chimney.position.set(1.55, 3.2, -0.52);
  g.add(chimney);
  const chimneyCap = new THREE.Mesh(roundedBoxGeo(0.68, 0.14, 0.68, 0.03), creamTrim);
  chimneyCap.position.set(1.55, 3.94, -0.52);
  g.add(chimneyCap);

  const smokePuffs = [];
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.15 - i * 0.02, 10, 8), clayMat(0xfbf8f1, 0.88));
    puff.position.set(1.55 + i * 0.08, 4.2 + i * 0.34, -0.52);
    puff.userData.baseY = puff.position.y;
    puff.userData.phase = i * 1.4;
    g.add(puff);
    smokePuffs.push(puff);
  }
  g.userData.smokePuffs = smokePuffs;

  // 正门拱门 + 黄铜门把手 + 门廊条纹雨棚 + 暖光吊灯
  const doorFrame = new THREE.Mesh(roundedBoxGeo(1.1, 1.48, 0.14, 0.04), timberMat);
  doorFrame.position.set(0, 1.04, 1.32);
  g.add(doorFrame);
  const doorLeaf = new THREE.Mesh(roundedBoxGeo(0.86, 1.34, 0.1, 0.03), clayMat(0x9f6b43, 0.85));
  doorLeaf.position.set(0, 1.0, 1.36);
  g.add(doorLeaf);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), clayMat(0xe5b146, 0.72));
  doorKnob.position.set(0.28, 0.96, 1.43);
  g.add(doorKnob);

  // 门廊条纹雨棚
  for (let i = 0; i < 5; i++) {
    const col = i % 2 === 0 ? 0xd45244 : 0xf9f1de;
    const stripe = new THREE.Mesh(roundedBoxGeo(0.32, 0.08, 0.78, 0.02), clayMat(col, 0.83));
    stripe.position.set(-0.64 + i * 0.32, 1.96, 1.62);
    stripe.rotation.x = 0.28;
    g.add(stripe);
  }
  const porchLamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), winGlow);
  porchLamp.position.set(-0.74, 1.7, 1.46);
  g.add(porchLamp);

  // 左右暖窗 + 窗台花箱
  for (const sx of [-1.45, 1.45]) {
    const wFrame = new THREE.Mesh(roundedBoxGeo(0.88, 0.8, 0.12, 0.03), timberMat);
    wFrame.position.set(sx, 1.3, 1.32);
    g.add(wFrame);
    const pane = new THREE.Mesh(roundedBoxGeo(0.68, 0.6, 0.08, 0.02), winGlow);
    pane.position.set(sx, 1.3, 1.35);
    g.add(pane);
    const crossH = new THREE.Mesh(roundedBoxGeo(0.7, 0.05, 0.1, 0.01), timberMat);
    crossH.position.set(sx, 1.3, 1.36);
    g.add(crossH);
    const crossV = new THREE.Mesh(roundedBoxGeo(0.05, 0.62, 0.1, 0.01), timberMat);
    crossV.position.set(sx, 1.3, 1.36);
    g.add(crossV);

    const wBox = new THREE.Mesh(roundedBoxGeo(0.92, 0.22, 0.28, 0.03), clayMat(0xb68553, 0.86));
    wBox.position.set(sx, 0.82, 1.44);
    g.add(wBox);
    const flCols = [0xe86b5c, 0xf4c44e, 0x8cc279];
    for (let j = -1; j <= 1; j++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), clayMat(flCols[j + 1], 0.84));
      fl.position.set(sx + j * 0.24, 0.96, 1.46);
      g.add(fl);
    }
  }

  // 门楣牌匾（strict PlaneGeometry）
  const signTex = makeSignTex(['🏠 我的小将家园 · 10TH'], {
    w: 512,
    h: 112,
    bg: '#3B281B',
    border: '#E5B146',
    fg: '#FFF5D6',
    fs: 36,
  });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 0.46),
    new THREE.MeshBasicMaterial({ map: signTex, transparent: true, side: THREE.DoubleSide })
  );
  sign.position.set(0, 2.48, 1.38);
  g.add(sign);

  return g;
}

function makeReturnPortalArch() {
  const g = new THREE.Group();
  const shadowTex = blobShadowTexture();
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.8),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.015;
  sh.userData.noShadow = true;
  g.add(sh);

  const stoneMat = clayMat(0xd5c9b3, 0.87);
  const timberMat = clayMat(0x7c5539, 0.86);
  const roofMat = clayMat(0x4b775c, 0.84);
  const goldMat = clayMat(0xe5b146, 0.75);

  const pad = new THREE.Mesh(roundedBoxGeo(2.8, 0.08, 1.3, 0.03), stoneMat);
  pad.position.y = 0.04;
  g.add(pad);

  for (const sx of [-1.05, 1.05]) {
    const colBase = new THREE.Mesh(roundedBoxGeo(0.32, 0.28, 0.32, 0.04), stoneMat);
    colBase.position.set(sx, 0.18, 0);
    g.add(colBase);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.85, 12), timberMat);
    pillar.position.set(sx, 1.2, 0);
    g.add(pillar);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe494 }));
    lantern.position.set(sx, 1.75, 0.22);
    g.add(lantern);
  }

  // 小瓦棚牌坊顶
  const lintel = new THREE.Mesh(roundedBoxGeo(2.68, 0.18, 0.34, 0.04), timberMat);
  lintel.position.y = 2.15;
  g.add(lintel);
  const capRoof = new THREE.Mesh(roundedBoxGeo(2.92, 0.16, 0.72, 0.04), roofMat);
  capRoof.position.y = 2.34;
  g.add(capRoof);
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), goldMat);
  crest.position.y = 2.52;
  g.add(crest);

  // 柔和透明光幕
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(1.86, 1.92),
    new THREE.MeshBasicMaterial({
      color: 0xbff4d4,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  veil.position.y = 1.06;
  veil.userData.noShadow = true;
  g.add(veil);

  // 牌匾（strict PlaneGeometry）
  const signTex = makeSignTex(['🌳 返回十周年乐园', '按 E 或点击传送门返回'], {
    w: 512,
    h: 136,
    bg: '#234232',
    border: '#9CE3B2',
    fg: '#FFFDF7',
    fg2: '#DDF7E4',
    fs: 34,
    fs2: 24,
  });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 0.56),
    new THREE.MeshBasicMaterial({ map: signTex, transparent: true, side: THREE.DoubleSide })
  );
  sign.position.set(0, 2.02, 0.2);
  g.add(sign);

  // 隐形点击热区
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.4, 1.2),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 1.2;
  hitMesh.userData.exitHomePortal = true;
  hitMesh.userData.noShadow = true;
  g.add(hitMesh);

  g.userData.veil = veil;
  g.userData.hitMesh = hitMesh;
  return g;
}

// ======================== 主类：HomeIslandScene ========================
export class HomeIslandScene {
  constructor(scene, { playerStore, onExitHome, onNotify } = {}) {
    this.scene = scene;
    this.playerStore = playerStore;
    this.onExitHome = onExitHome;
    this.onNotify = onNotify;

    this.root = new THREE.Group();
    this.root.position.y = -0.05;
    this.root.visible = false;
    this.scene.add(this.root);

    this._active = false;
    this._mode = 'roam'; // 'roam' | 'build'
    this._selectedPropId = 'card_pedestal';
    this._selectedUid = null;
    this._hoverTile = null;
    this._ghostRot = 0;

    this.placedGroup = new THREE.Group();
    this.root.add(this.placedGroup);
    this.placedRecords = []; // { uid, propId, gx, gz, rot, cardId, mesh }

    this._buildIslandTerrain();
    this._buildGridOverlay();
    this._buildHoverAndGhost();
    this._buildHud();

    this._loadFromStore();
  }

  _buildIslandTerrain() {
    // 浮空岛砂岩/赤陶分层底座（圆形柱体，规避 >8x8 Box 约束）
    const cliffBottom = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 5.2, 1.35, 40), clayMat(0xb67b56, 0.88));
    cliffBottom.position.y = -1.15;
    cliffBottom.receiveShadow = true;
    this.root.add(cliffBottom);

    const cliffMid = new THREE.Mesh(new THREE.CylinderGeometry(9.4, 8.2, 0.56, 44), clayMat(0xdab68b, 0.87));
    cliffMid.position.y = -0.34;
    cliffMid.receiveShadow = true;
    this.root.add(cliffMid);

    // 手绘水彩草坪主地盘
    const meadowTex = makeHomeMeadowTex();
    const lawn = new THREE.Mesh(
      new THREE.CylinderGeometry(9.6, 9.65, 0.18, 48),
      new THREE.MeshStandardMaterial({ map: meadowTex, roughness: 0.88, metalness: 0 })
    );
    lawn.position.y = -0.04;
    lawn.receiveShadow = true;
    this.root.add(lawn);

    // 实体 3D 鹅卵石庭院小径（精准对齐北侧小屋大门 -> 中心广场 -> 南侧返回传送门）
    const pebbleMat = clayMat(0xece1cc, 0.87);
    const pebbleRim = clayMat(0xd5c6ac, 0.88);
    const stoneCoords = [
      [0, -3.7, 0.56, 0.42, 0.05],
      [-0.36, -3.05, 0.42, 0.34, -0.22],
      [0.34, -2.95, 0.4, 0.32, 0.18],
      [-0.3, 0.05, 0.42, 0.34, 0.14],
      [0.32, 0.25, 0.44, 0.35, -0.18],
      [0, 1.15, 0.54, 0.4, 0.04],
      [-0.32, 2.05, 0.42, 0.34, -0.15],
      [0.3, 2.2, 0.42, 0.33, 0.2],
      [0, 3.05, 0.54, 0.4, -0.06],
      [-0.3, 3.95, 0.44, 0.34, 0.15],
      [0.32, 4.1, 0.42, 0.33, -0.2],
      [0, 4.95, 0.58, 0.42, 0.0],
    ];
    for (const [sx, sz, rx, rz, ry] of stoneCoords) {
      const stone = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1.06, 0.045, 14),
        (Math.round(sx * 10 + sz) % 2 === 0) ? pebbleMat : pebbleRim
      );
      stone.scale.set(rx, 1, rz);
      stone.position.set(sx, 0.056, sz);
      stone.rotation.y = ry;
      stone.receiveShadow = true;
      stone.userData.noShadow = true;
      this.root.add(stone);
    }

    // 供光线投射使用的隐形地面碰撞平面
    this.groundHitMesh = new THREE.Mesh(
      new THREE.CircleGeometry(9.6, 48),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.groundHitMesh.rotation.x = -Math.PI / 2;
    this.groundHitMesh.position.y = 0.05;
    this.groundHitMesh.userData.noShadow = true;
    this.root.add(this.groundHitMesh);

    // 边缘一圈小藤蔓绿丛点缀
    const ivyCols = [0x78a96c, 0x8dbd80, 0x67975d];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      if (Math.abs(Math.sin(a) - 1) < 0.08 && Math.abs(Math.cos(a)) < 0.28) continue; // 给南门留出口
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.32 + (i % 3) * 0.07, 10, 8), clayMat(ivyCols[i % 3], 0.87));
      bush.scale.set(1.15, 0.72, 1.15);
      bush.position.set(Math.cos(a) * 9.3, 0.08, Math.sin(a) * 9.3);
      bush.castShadow = true;
      this.root.add(bush);
    }

    // 北/东/西三面与南门两侧分段白色尖顶木栅栏
    const fencePlacements = [
      // 北侧 (z = -7.6)
      [-5.2, -7.6, 0, 2.2],
      [-2.9, -7.6, 0, 2.2],
      [2.9, -7.6, 0, 2.2],
      [5.2, -7.6, 0, 2.2],
      // 西侧 (x = -7.35)
      [-7.35, -5.2, Math.PI / 2, 2.3],
      [-7.35, -2.7, Math.PI / 2, 2.3],
      [-7.35, 0, Math.PI / 2, 2.3],
      [-7.35, 2.7, Math.PI / 2, 2.3],
      [-7.35, 5.2, Math.PI / 2, 2.3],
      // 东侧 (x = 7.35)
      [7.35, -5.2, Math.PI / 2, 2.3],
      [7.35, -2.7, Math.PI / 2, 2.3],
      [7.35, 0, Math.PI / 2, 2.3],
      [7.35, 2.7, Math.PI / 2, 2.3],
      [7.35, 5.2, Math.PI / 2, 2.3],
      // 南侧门左右 (z = 6.9)
      [-5.2, 6.9, 0, 2.2],
      [-2.8, 6.9, 0, 2.2],
      [2.8, 6.9, 0, 2.2],
      [5.2, 6.9, 0, 2.2],
    ];
    for (const [fx, fz, rot, flen] of fencePlacements) {
      const f = makeFenceSection(flen, 1);
      f.position.set(fx, 0.05, fz);
      f.rotation.y = rot;
      f.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      this.root.add(f);
    }

    // 角落高精双层树（西北粉樱树、东北青榄树）
    const nwTree = makeCornerTree({ blossom: true });
    nwTree.position.set(-6.8, 0.05, -5.8);
    nwTree.traverse((o) => {
      if (o.isMesh && !o.userData.noShadow) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    this.root.add(nwTree);

    const neTree = makeCornerTree({ blossom: false });
    neTree.position.set(6.8, 0.05, -5.6);
    neTree.traverse((o) => {
      if (o.isMesh && !o.userData.noShadow) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    this.root.add(neTree);

    // 主角小屋 (北侧 z = -5.85)
    this.cottage = makeStorybookCottage();
    this.cottage.position.set(0, 0.05, -5.85);
    this.cottage.traverse((o) => {
      if (o.isMesh && !o.userData.noShadow) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    this.root.add(this.cottage);

    // 南侧「返回十周年乐园」实体传送门牌坊 (0, 0, 6.2)
    this.returnPortal = makeReturnPortalArch();
    this.returnPortal.position.copy(EXIT_PORTAL_POS);
    this.returnPortal.position.y = 0.05;
    this.returnPortal.traverse((o) => {
      if (o.isMesh && !o.userData.noShadow) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    this.root.add(this.returnPortal);
  }

  _buildGridOverlay() {
    this.gridGroup = new THREE.Group();
    const min = -(GRID_HALF + 0.5) * TILE_SIZE;
    const max = (GRID_HALF + 0.5) * TILE_SIZE;
    const pts = [];
    for (let i = -GRID_HALF; i <= GRID_HALF + 1; i++) {
      const c = (i - 0.5) * TILE_SIZE;
      pts.push(new THREE.Vector3(min, 0.065, c), new THREE.Vector3(max, 0.065, c));
      pts.push(new THREE.Vector3(c, 0.065, min), new THREE.Vector3(c, 0.065, max));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    this.gridLines = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42 })
    );
    this.gridGroup.add(this.gridLines);
    this.gridGroup.visible = false;
    this.root.add(this.gridGroup);
  }

  _buildHoverAndGhost() {
    this.hoverTile = new THREE.Mesh(
      new THREE.PlaneGeometry(TILE_SIZE * 0.92, TILE_SIZE * 0.92),
      new THREE.MeshBasicMaterial({ color: 0x8be29a, transparent: true, opacity: 0.38, depthWrite: false })
    );
    this.hoverTile.rotation.x = -Math.PI / 2;
    this.hoverTile.position.y = 0.072;
    this.hoverTile.visible = false;
    this.root.add(this.hoverTile);

    this.selTile = new THREE.Mesh(
      new THREE.RingGeometry(TILE_SIZE * 0.44, TILE_SIZE * 0.52, 4),
      new THREE.MeshBasicMaterial({ color: 0xf7b742, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
    );
    this.selTile.rotation.x = -Math.PI / 2;
    this.selTile.rotation.z = Math.PI / 4;
    this.selTile.position.y = 0.076;
    this.selTile.visible = false;
    this.root.add(this.selTile);

    this.ghostGroup = new THREE.Group();
    this.ghostGroup.visible = false;
    this.root.add(this.ghostGroup);
    this.ghostMesh = null;
  }

  _rebuildGhostMesh() {
    if (this.ghostMesh) {
      this.ghostGroup.remove(this.ghostMesh);
      this.ghostMesh = null;
    }
    if (!this._selectedPropId) return;
    const m = buildHomePropMesh(this._selectedPropId);
    m.traverse((o) => {
      if (o.isMesh && o.material && !Array.isArray(o.material)) {
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = 0.56;
      }
      o.castShadow = false;
    });
    this.ghostMesh = m;
    this.ghostGroup.add(m);
  }

  _loadFromStore() {
    const saved = this.playerStore?.getHomeData?.();
    const items = saved && Array.isArray(saved.items) && saved.items.length > 0 ? saved.items : STARTER_HOME_ITEMS;
    this._clearPlaced();
    for (const rec of items) {
      this._spawnItem(rec, false);
    }
    this._syncUnlockedPills();
  }

  _saveToStore() {
    if (!this.playerStore?.saveHomeItems) return;
    const clean = this.placedRecords.map(({ uid, propId, gx, gz, rot, cardId }) => ({
      uid,
      propId,
      gx,
      gz,
      rot,
      cardId: cardId || null,
    }));
    this.playerStore.saveHomeItems(clean);
  }

  _clearPlaced() {
    while (this.placedGroup.children.length > 0) {
      this.placedGroup.remove(this.placedGroup.children[0]);
    }
    this.placedRecords = [];
  }

  _spawnItem(rec, saveNow = true) {
    const mesh = buildHomePropMesh(rec.propId, { cardId: rec.cardId });
    const { x, z } = tileToWorld(rec.gx, rec.gz);
    mesh.position.set(x, 0.05, z);
    mesh.rotation.y = rec.rot || 0;
    mesh.userData.homeUid = rec.uid;
    mesh.traverse((o) => {
      o.userData.homeUid = rec.uid;
    });
    this.placedGroup.add(mesh);

    const record = { ...rec, mesh };
    this.placedRecords.push(record);
    if (saveNow) this._saveToStore();
    return record;
  }

  // ======================== 家园顶部与底部精简建造 HUD ========================
  _buildHud() {
    const style = document.createElement('style');
    style.textContent = `
      #home-island-hud {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 42;
        display: none;
        font-family: "PingFang SC", "Microsoft YaHei", sans-serif;
      }
      #home-island-hud.open { display: block; }
      .hi-top-bar {
        position: absolute;
        top: 16px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 16px;
        border-radius: 999px;
        background: rgba(255, 252, 244, 0.94);
        border: 2px solid #D9C9AA;
        box-shadow: 0 8px 24px rgba(45, 34, 22, 0.16);
        pointer-events: auto;
      }
      .hi-title {
        font-size: 13px;
        font-weight: 800;
        color: #3D2E20;
        letter-spacing: 0.4px;
      }
      .hi-btn {
        border: 1.5px solid #D7C6A7;
        background: #FFF9EE;
        color: #463525;
        font-size: 12px;
        font-weight: 700;
        padding: 5px 12px;
        border-radius: 999px;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .hi-btn:hover { background: #F7EBCD; transform: translateY(-1px); }
      .hi-btn.active { background: #3E7B56; color: #FFFDF8; border-color: #2E6242; }
      .hi-btn.exit { background: #FFF2EC; border-color: #E3A79A; color: #9C3A2C; }
      .hi-build-dock {
        position: absolute;
        bottom: 18px;
        left: 50%;
        transform: translateX(-50%);
        width: min(760px, calc(100vw - 32px));
        background: rgba(255, 252, 245, 0.96);
        border: 2px solid #D9C9AA;
        border-radius: 20px;
        padding: 12px 14px;
        box-shadow: 0 14px 36px rgba(36, 26, 16, 0.22);
        pointer-events: auto;
        display: none;
      }
      #home-island-hud.build-mode .hi-build-dock { display: block; }
      .hi-dock-actions {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 10px;
        font-size: 12px;
        color: #6B5742;
        flex-wrap: wrap;
      }
      .hi-catalog-strip {
        display: flex;
        gap: 8px;
        overflow-x: auto;
        padding-bottom: 4px;
      }
      .hi-prop-pill {
        flex: 0 0 auto;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        min-width: 84px;
        padding: 7px 10px;
        border-radius: 12px;
        border: 1.5px solid #E3D6BE;
        background: #FFFDF8;
        cursor: pointer;
        font-size: 11px;
        font-weight: 700;
        color: #463525;
        transition: all 0.14s ease;
      }
      .hi-prop-pill:hover { border-color: #C79B52; background: #FFF7E4; }
      .hi-prop-pill.selected { border-color: #3E7B56; background: #EAF7EE; color: #24573A; }
      .hi-prop-pill.locked { opacity: 0.48; cursor: not-allowed; }
      .hi-prop-icon { font-size: 18px; line-height: 1.1; }
    `;
    document.head.appendChild(style);

    this.hudEl = document.createElement('div');
    this.hudEl.id = 'home-island-hud';
    this.hudEl.innerHTML = `
      <div class="hi-top-bar">
        <span class="hi-title">🏡 我的小将家园 · 9×9 庭院</span>
        <button type="button" class="hi-btn active" data-hi-mode="roam">🚶 漫游参观</button>
        <button type="button" class="hi-btn" data-hi-mode="build">🔨 庭院建造</button>
        <button type="button" class="hi-btn exit" id="hi-exit-btn">🌳 返回乐园</button>
      </div>
      <div class="hi-build-dock">
        <div class="hi-dock-actions">
          <span id="hi-sel-hint">点击草地网格放置选中物品；点击已放置展台可换卡/旋转/收回</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="hi-btn" id="hi-rot-btn">↻ 旋转 90°</button>
            <button type="button" class="hi-btn" id="hi-card-btn" style="display:none;">🃏 更换陈列球星卡</button>
            <button type="button" class="hi-btn exit" id="hi-del-btn">🗑 收回选定</button>
          </div>
        </div>
        <div class="hi-catalog-strip" id="home-build-dock"></div>
      </div>
    `;
    document.body.appendChild(this.hudEl);

    this.hudEl.querySelectorAll('[data-hi-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setMode(btn.getAttribute('data-hi-mode'));
      });
    });

    this.hudEl.querySelector('#hi-exit-btn').addEventListener('click', () => {
      this.onExitHome?.();
    });

    this.hudEl.querySelector('#hi-rot-btn').addEventListener('click', () => {
      this.rotateSelected();
    });

    this.hudEl.querySelector('#hi-del-btn').addEventListener('click', () => {
      if (!this._selectedUid) {
        this.onNotify?.('请先在网格上点选一个已放置的家园物品');
        return;
      }
      const idx = this.placedRecords.findIndex((r) => r.uid === this._selectedUid);
      if (idx >= 0) {
        this.placedGroup.remove(this.placedRecords[idx].mesh);
        this.placedRecords.splice(idx, 1);
        this._selectedUid = null;
        this.selTile.visible = false;
        this._updateSelectionButtons();
        this._saveToStore();
        this.onNotify?.('已收回该物件至家园仓库');
      }
    });

    this.hudEl.querySelector('#hi-card-btn').addEventListener('click', () => {
      const rec = this.placedRecords.find((r) => r.uid === this._selectedUid);
      if (!rec || rec.propId !== 'card_pedestal') return;
      const owned = Array.from(this.playerStore?.getCollectedCardIds?.() || []);
      const pool = owned.length > 0 ? owned : MIXED_GACHA_CARDS.slice(0, 6).map((c) => c.id);
      const curIdx = pool.indexOf(rec.cardId);
      const nextId = pool[(curIdx + 1) % pool.length];
      rec.cardId = nextId;
      const { x, z } = tileToWorld(rec.gx, rec.gz);
      this.placedGroup.remove(rec.mesh);
      rec.mesh = buildHomePropMesh('card_pedestal', { cardId: nextId });
      rec.mesh.position.set(x, 0.05, z);
      rec.mesh.rotation.y = rec.rot || 0;
      rec.mesh.userData.homeUid = rec.uid;
      rec.mesh.traverse((o) => {
        o.userData.homeUid = rec.uid;
      });
      this.placedGroup.add(rec.mesh);
      this._saveToStore();
      const cardObj = MIXED_GACHA_CARDS.find((c) => c.id === nextId);
      this.onNotify?.(`已切换展台球星卡：${cardObj ? cardObj.name : nextId}`);
    });
  }

  _syncUnlockedPills() {
    const strip = this.hudEl?.querySelector('#home-build-dock');
    if (!strip) return;
    const unlockedSet = new Set([
      ...STARTER_UNLOCKED_HOME_PROPS,
      ...(this.playerStore?.getHomeData?.()?.unlockedProps || []),
    ]);

    strip.innerHTML = HOME_PROPS_CATALOG.map((p) => {
      const isUnlocked = unlockedSet.has(p.id);
      const isSelected = this._selectedPropId === p.id;
      return `
        <button type="button" class="hi-prop-pill ${isSelected ? 'selected' : ''} ${isUnlocked ? '' : 'locked'}"
                data-prop-id="${p.id}" title="${p.desc} (${p.unlockHint})">
          <span class="hi-prop-icon">${p.icon}</span>
          <span>${p.name}</span>
        </button>
      `;
    }).join('');

    strip.querySelectorAll('.hi-prop-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.classList.contains('locked')) {
          const pid = btn.getAttribute('data-prop-id');
          const meta = HOME_PROPS_CATALOG.find((x) => x.id === pid);
          this.onNotify?.(`未解锁：${meta?.unlockHint || '继续探索十周年乐园解锁'}`);
          return;
        }
        this._selectedPropId = btn.getAttribute('data-prop-id');
        this._selectedUid = null;
        this.selTile.visible = false;
        this._rebuildGhostMesh();
        this._updateSelectionButtons();
        this._syncUnlockedPills();
      });
    });
  }

  _updateSelectionButtons() {
    const rec = this.placedRecords.find((r) => r.uid === this._selectedUid);
    const cardBtn = this.hudEl.querySelector('#hi-card-btn');
    const hint = this.hudEl.querySelector('#hi-sel-hint');
    if (rec) {
      const meta = HOME_PROPS_CATALOG.find((p) => p.id === rec.propId);
      hint.textContent = `已选中「${meta?.name || rec.propId}」(${rec.gx}, ${rec.gz}) — 可旋转或收回`;
      cardBtn.style.display = rec.propId === 'card_pedestal' ? 'inline-block' : 'none';
    } else {
      hint.textContent = '点击草地网格放置选中物品；点击已放置展台可换卡/旋转/收回';
      cardBtn.style.display = 'none';
    }
  }

  // ======================== 生命周期与交互 API ========================
  isActive() {
    return this._active;
  }

  getMode() {
    return this._mode;
  }

  isBuildMode() {
    return this._active && this._mode === 'build';
  }

  rotateSelected() {
    if (!this._active) return;
    if (this._selectedUid) {
      const rec = this.placedRecords.find((r) => r.uid === this._selectedUid);
      if (rec) {
        rec.rot = ((rec.rot || 0) + Math.PI / 2) % (Math.PI * 2);
        rec.mesh.rotation.y = rec.rot;
        this._saveToStore();
      }
    } else {
      this._ghostRot = (this._ghostRot + Math.PI / 2) % (Math.PI * 2);
      this.ghostGroup.rotation.y = this._ghostRot;
    }
  }

  clampToIsland(pos) {
    if (!pos) return pos;
    pos.x = THREE.MathUtils.clamp(pos.x, -6.8, 6.8);
    pos.z = THREE.MathUtils.clamp(pos.z, -3.85, 6.45);
    for (const rec of this.placedRecords) {
      const { x, z } = tileToWorld(rec.gx, rec.gz);
      const dx = pos.x - x;
      const dz = pos.z - z;
      const d = Math.hypot(dx, dz);
      const minR = 0.55;
      if (d < minR && d > 1e-4) {
        pos.x = x + (dx / d) * minR;
        pos.z = z + (dz / d) * minR;
      }
    }
    pos.x = THREE.MathUtils.clamp(pos.x, -6.8, 6.8);
    pos.z = THREE.MathUtils.clamp(pos.z, -3.85, 6.45);
    return pos;
  }

  isNearExitPortal(pos) {
    if (!this._active || !pos) return false;
    const dx = pos.x - EXIT_PORTAL_POS.x;
    const dz = pos.z - EXIT_PORTAL_POS.z;
    return Math.hypot(dx, dz) < 2.5;
  }

  setMode(mode) {
    this._mode = mode === 'build' ? 'build' : 'roam';
    const isBuild = this._mode === 'build';
    this.gridGroup.visible = isBuild;
    this.hoverTile.visible = false;
    this.ghostGroup.visible = false;
    this.hudEl.classList.toggle('build-mode', isBuild);
    this.hudEl.querySelectorAll('[data-hi-mode]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-hi-mode') === this._mode);
    });
    if (isBuild) {
      this._syncUnlockedPills();
      this._rebuildGhostMesh();
    } else {
      this._selectedUid = null;
      this.selTile.visible = false;
    }
  }

  enter({ buildMode = false } = {}) {
    this._active = true;
    this.root.visible = true;
    this.hudEl.classList.add('open');
    this._loadFromStore();
    this.setMode(buildMode ? 'build' : 'roam');
  }

  exit() {
    this._active = false;
    this.root.visible = false;
    this.hudEl.classList.remove('open', 'build-mode');
    this.hoverTile.visible = false;
    this.selTile.visible = false;
    this.ghostGroup.visible = false;
  }

  handlePointerMove(raycaster) {
    if (!this._active) return false;
    if (this._mode !== 'build') {
      if (this.returnPortal?.userData?.hitMesh) {
        return raycaster.intersectObject(this.returnPortal.userData.hitMesh, false).length > 0;
      }
      return false;
    }
    const hits = raycaster.intersectObject(this.groundHitMesh, false);
    if (!hits.length) {
      this.hoverTile.visible = false;
      this.ghostGroup.visible = false;
      return false;
    }
    const tile = worldToTile(hits[0].point.x, hits[0].point.z);
    if (!tile) {
      this.hoverTile.visible = false;
      this.ghostGroup.visible = false;
      return false;
    }
    this._hoverTile = tile;
    const { x, z } = tileToWorld(tile.gx, tile.gz);
    this.hoverTile.position.set(x, 0.072, z);
    this.hoverTile.visible = true;

    const occupied = this.placedRecords.some((r) => r.gx === tile.gx && r.gz === tile.gz);
    this.hoverTile.material.color.setHex(occupied ? 0xf5b55e : 0x8be29a);
    if (!occupied && this.ghostMesh && !this._selectedUid) {
      this.ghostGroup.position.set(x, 0.05, z);
      this.ghostGroup.rotation.y = this._ghostRot;
      this.ghostGroup.visible = true;
    } else {
      this.ghostGroup.visible = false;
    }
    return true;
  }

  handlePointerDown(raycaster) {
    if (!this._active) return { handled: false };

    // 1. 优先检查南侧返回传送门（漫游或建造模式下点击均可直接返回）
    if (this.returnPortal?.userData?.hitMesh) {
      const portalHits = raycaster.intersectObject(this.returnPortal.userData.hitMesh, false);
      if (portalHits.length > 0) {
        return { handled: true, exitHome: true };
      }
    }

    // 2. 漫游模式：点击地面引导主角走动
    if (this._mode === 'roam') {
      const groundHits = raycaster.intersectObject(this.groundHitMesh, false);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        return { handled: true, walkTo: new THREE.Vector3(pt.x, 0, pt.z) };
      }
      return { handled: true };
    }

    // 3. 建造模式：先检视是否点中了已有家园物件
    const placedHits = raycaster.intersectObjects(this.placedGroup.children, true);
    if (placedHits.length > 0) {
      let cur = placedHits[0].object;
      while (cur && !cur.userData.homeUid) cur = cur.parent;
      if (cur?.userData?.homeUid) {
        const rec = this.placedRecords.find((r) => r.uid === cur.userData.homeUid);
        if (rec) {
          this._selectedUid = rec.uid;
          const { x, z } = tileToWorld(rec.gx, rec.gz);
          this.selTile.position.set(x, 0.076, z);
          this.selTile.visible = true;
          this.ghostGroup.visible = false;
          this._updateSelectionButtons();
          return { handled: true };
        }
      }
    }

    // 4. 建造模式：在空格放置选中物品，或占用格则选中该物件
    const gHits = raycaster.intersectObject(this.groundHitMesh, false);
    if (gHits.length > 0) {
      const tile = worldToTile(gHits[0].point.x, gHits[0].point.z);
      if (!tile) return { handled: true };

      // 避免挡住正北方小屋门前台阶或南门传送阵
      if ((tile.gz <= -3 && Math.abs(tile.gx) <= 1) || (tile.gz >= 4 && Math.abs(tile.gx) <= 1)) {
        this.onNotify?.('门口通道与传送门区域需保留畅通');
        return { handled: true };
      }

      const existing = this.placedRecords.find((r) => r.gx === tile.gx && r.gz === tile.gz);
      if (existing) {
        this._selectedUid = existing.uid;
        const { x, z } = tileToWorld(existing.gx, existing.gz);
        this.selTile.position.set(x, 0.076, z);
        this.selTile.visible = true;
        this._updateSelectionButtons();
        return { handled: true };
      }

      if (this._selectedPropId) {
        const uid = `home_${this._selectedPropId}_${Date.now().toString(36)}`;
        let defaultCard = null;
        if (this._selectedPropId === 'card_pedestal') {
          const owned = Array.from(this.playerStore?.getCollectedCardIds?.() || []);
          defaultCard = owned[0] || null;
        }
        const newRec = this._spawnItem(
          {
            uid,
            propId: this._selectedPropId,
            gx: tile.gx,
            gz: tile.gz,
            rot: this._ghostRot,
            cardId: defaultCard,
          },
          true
        );
        this._selectedUid = newRec.uid;
        const { x, z } = tileToWorld(tile.gx, tile.gz);
        this.selTile.position.set(x, 0.076, z);
        this.selTile.visible = true;
        this._updateSelectionButtons();
        const meta = HOME_PROPS_CATALOG.find((p) => p.id === this._selectedPropId);
        this.onNotify?.(`已放置「${meta?.name || this._selectedPropId}」`);
      }
      return { handled: true };
    }

    return { handled: true };
  }

  update(dt, elapsed = 0) {
    if (!this._active) return;
    const t = elapsed || performance.now() * 0.001;

    // 烟囱飘升黏土烟团
    if (this.cottage?.userData?.smokePuffs) {
      for (const puff of this.cottage.userData.smokePuffs) {
        const p = ((t * 0.55 + puff.userData.phase) % 2.4) / 2.4;
        puff.position.y = puff.userData.baseY + p * 0.85;
        puff.scale.setScalar(0.8 + p * 0.55);
      }
    }

    // 返回传送门柔和闪烁
    if (this.returnPortal?.userData?.veil) {
      this.returnPortal.userData.veil.material.opacity = 0.2 + Math.sin(t * 2.4) * 0.07;
    }

    // 各陈列物件微动画
    for (const rec of this.placedRecords) {
      rec.mesh?.userData?.updateAnim?.(t);
    }
  }
}
