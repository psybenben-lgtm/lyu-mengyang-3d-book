// ============================================================================
// 入园站 · 十周年欢迎拱门 v3.0（疏朗主题乐园格局 + 实机 5 模型全息自动轮播换装台）
// 视觉规范：动物森友会 × 迷你微缩桌面沙盘 × 温暖纸本手账（哑光黏土 + 磨砂玩具黄铜挂件）
//
// 【主工程对接接口（100% 向后兼容 + 新增 5 模型全息替换槽位）】
//   new EntranceScene(scene, world, cx, cz, {
//     rotDeg, scale, buildSpeed,
//     onOpenStarterPicker,       // 点击全息换装台/实体选人按钮触发五选一弹窗
//     starterModels,             // 可选：直接传入 5 位小将实机 GLB [{ id, object3D }] 自动替换占位低模
//   })
//   entrance.setHoloStarterModels(entries) // 运行时随时热替换 5 个实机模型（自动克隆、归一化身高并赋予半透明全息质感）
//   entrance.setPreviewAvatar(idOrKind)    // 外部选人后立即同步全息台预览角色并触发穿越闪光
// ============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  SCALE_SPEC, clayMat, roundedBoxGeo, makeSignTex,
  makeCrayonPadSprite, makePortalArrow, CartridgeAnimator, registerGrowSteps,
} from './clayHelpers.js';
import { canvasTexture, createSoccerBallGeometry, FONT } from '../textures.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';
import { playerStore } from '../services/playerStore.js';

// 严格遵循画风色板：70% 暖灰绿/浅暖米底色 + 20% 复古哑光三原色 + 10% 奶白/原木/暖炭灰（严禁纯黑纯白荧光色）
const PAL = {
  cream: 0xF4ECDC,
  creamBright: 0xF7F1E5,
  stone: 0xE6DBC6,
  stoneDark: 0xCFC2A9,
  wood: 0xC9A472,
  woodDark: 0x98744C,
  woodLight: 0xDCBE92,
  charcoal: 0x3D434E,
  parkGreen: 0x567060,

  cobalt: 0x456494,
  cobaltDeep: 0x354E75,
  cobaltMid: 0x5373A3,
  cobaltSoft: 0x6F8DB8,
  red: 0xC95749,
  redSoft: 0xBF5A4C,
  terracotta: 0xC4775E,
  gold: 0xE4B868,
  goldDeep: 0xD2A04E,
  butter: 0xF0D898,

  // 磨砂玩具金属件（metalness <= 0.20, roughness >= 0.45）
  brass: 0xDFB460,
  iron: 0x4B525E,

  // 低饱和植栽与软萌小花
  leaf: 0x8CAB7A,
  sage: 0xA6BE92,
  olive: 0x7A966A,
  mint: 0x9BC0AF,
  pink: 0xE5ADA2,
  lilac: 0xBEB0D4,

  // 全息投影：在暖日光下高对比度的清透海风青 + 暖金
  holoCyan: 0x5ED3E4,
  holoGlow: 0x38B5CC,
  holoWarm: 0xF5D78A,
};

/** 磨砂涂漆玩具金属件材质（metalness <= 0.20, roughness >= 0.45） */
function metalMat(hex = PAL.brass, roughness = 0.46, metalness = 0.18) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: Math.max(0.45, roughness),
    metalness: Math.min(0.20, metalness),
  });
}

/** 兼容 Three.js r128 ~ r180 的圆润胶囊几何体 */
function makeCapsuleGeo(radius, length, capSegs = 6, radSegs = 12) {
  if (typeof THREE.CapsuleGeometry === 'function') {
    return new THREE.CapsuleGeometry(radius, length, capSegs, radSegs);
  }
  const pts = [];
  const half = length * 0.5;
  for (let i = 0; i <= capSegs; i++) {
    const a = -Math.PI * 0.5 + (Math.PI * 0.5 * i) / capSegs;
    pts.push(new THREE.Vector2(Math.max(0.0005, Math.cos(a) * radius), -half + Math.sin(a) * radius));
  }
  for (let i = 0; i <= capSegs; i++) {
    const a = (Math.PI * 0.5 * i) / capSegs;
    pts.push(new THREE.Vector2(Math.max(0.0005, Math.cos(a) * radius), half + Math.sin(a) * radius));
  }
  return new THREE.LatheGeometry(pts, radSegs);
}

function makeStarGeo(ro, ri, depth = 0.06) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? ri : ro;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.45,
    bevelSize: Math.min(ri * 0.3, 0.035),
    bevelSegments: 2,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** 圆角箭头，两面都保留完整的文字区。 */
function makeArrowBladeGeo(len = 1.62, h = 0.38, d = 0.085, tip = 0.25) {
  const hh = h * 0.5;
  const hw = len * 0.5;
  const s = new THREE.Shape();
  const r = hh * 0.48;
  s.moveTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  s.lineTo(hw - tip - r/2, -hh);
  s.quadraticCurveTo(hw - tip, -hh, hw - tip + r/2, -hh + r/3);
  s.lineTo(hw - .025, -.045);
  s.quadraticCurveTo(hw + .02, 0, hw - .025, .045);
  s.lineTo(hw - tip + r/2, hh - r/3);
  s.quadraticCurveTo(hw - tip, hh, hw - tip - r/2, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.02, d - 0.03),
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  g.center();
  return g;
}

function safeRoundRect(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
}

function makeScanTex(ok = false) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = ok ? '#CBE4D2' : '#E3ECF2';
  ctx.beginPath(); safeRoundRect(ctx, 6, 6, 244, 180, 28); ctx.fill();
  ctx.strokeStyle = ok ? '#5B926E' : '#3362B8';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.textAlign = 'center';
  if (ok) {
    ctx.strokeStyle = '#427A58'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(84, 78); ctx.lineTo(116, 110); ctx.lineTo(174, 52); ctx.stroke();
    ctx.fillStyle = '#366347'; ctx.font = `800 32px ${FONT}`;
    ctx.fillText('欢迎入园', 128, 154);
  } else {
    ctx.fillStyle = '#E6A83A'; ctx.beginPath(); safeRoundRect(ctx, 68, 36, 120, 66, 12); ctx.fill();
    ctx.fillStyle = '#D63A2F'; ctx.beginPath(); safeRoundRect(ctx, 68, 36, 32, 66, 10); ctx.fill();
    ctx.fillStyle = '#F3EDE2'; ctx.font = `900 22px ${FONT}`; ctx.fillText('10', 84, 76);
    ctx.fillStyle = '#2854A8'; ctx.font = `800 27px ${FONT}`;
    ctx.fillText('请扫十周年票', 128, 152);
  }
  return canvasTexture(c);
}

function makeTicketTex() {
  const c = document.createElement('canvas');
  c.width = 180; c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#F7F1E5'; ctx.beginPath(); safeRoundRect(ctx, 2, 2, 176, 92, 12); ctx.fill();
  ctx.fillStyle = '#D63A2F'; ctx.beginPath(); safeRoundRect(ctx, 2, 2, 52, 92, 10); ctx.fill();
  ctx.setLineDash([5, 5]); ctx.strokeStyle = '#C9A472'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(60, 10); ctx.lineTo(60, 86); ctx.stroke();
  ctx.fillStyle = '#383D47'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 28px ${FONT}`; ctx.fillText('10TH', 118, 36);
  ctx.font = `700 17px ${FONT}`; ctx.fillStyle = '#C94438'; ctx.fillText('纪念入园票', 118, 66);
  ctx.fillStyle = '#F0D088'; ctx.font = `900 24px ${FONT}`; ctx.fillText('★', 27, 48);
  return canvasTexture(c);
}

/** 全息换装台深邃钴蓝底法阵贴图（暖日光下对比度极高、绝不泛白） */
function makeHoloReticleTex() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2;
  const cy = S / 2;

  // 深钴蓝基底，让上方浅青全息人物与粒子清晰跳脱出来
  const bg = ctx.createRadialGradient(cx, cy, 18, cx, cy, 246);
  bg.addColorStop(0, '#2B7A9E');
  bg.addColorStop(0.50, '#204A86');
  bg.addColorStop(0.88, '#1B3568');
  bg.addColorStop(1, '#182E58');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(cx, cy, 248, 0, Math.PI * 2); ctx.fill();

  // 同心亮青与暖金刻度环
  ctx.strokeStyle = 'rgba(134, 232, 244, 0.92)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(cx, cy, 214, 0, Math.PI * 2); ctx.stroke();

  ctx.setLineDash([20, 14]);
  ctx.strokeStyle = 'rgba(240, 208, 136, 0.92)';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx, cy, 166, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(134, 232, 244, 0.72)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 108, 0, Math.PI * 2); ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r0 = i % 3 === 0 ? 180 : 196;
    ctx.strokeStyle = i % 3 === 0 ? '#F5D78A' : 'rgba(134, 232, 244, 0.80)';
    ctx.lineWidth = i % 3 === 0 ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * 226, cy + Math.sin(a) * 226);
    ctx.stroke();
  }
  return canvasTexture(c);
}

/** 立体 3D 黄铜浮雕足球徽章 */
function build3DBrassCrest(radius = 0.24) {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius, radius * 0.14, 10, 24),
    metalMat(PAL.brass, 0.46, 0.18)
  );
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.94, radius * 0.94, 0.045, 22),
    clayMat(PAL.creamBright, 0.84)
  );
  disc.rotation.x = Math.PI / 2;
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.76, radius * 0.055, 8, 20),
    clayMat(PAL.redSoft, 0.84)
  );
  innerRing.position.z = 0.022;

  const pentShape = new THREE.Shape();
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 5;
    const px = Math.cos(a) * radius * 0.34;
    const py = Math.sin(a) * radius * 0.34;
    i === 0 ? pentShape.moveTo(px, py) : pentShape.lineTo(px, py);
  }
  pentShape.closePath();
  const pentGeo = new THREE.ExtrudeGeometry(pentShape, {
    depth: 0.024, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2,
  });
  const pent = new THREE.Mesh(pentGeo, clayMat(PAL.cobalt, 0.82));
  pent.position.z = 0.016;

  g.add(rim, disc, innerRing, pent);
  const studGeo = new THREE.SphereGeometry(radius * 0.08, 8, 6);
  const studMat = metalMat(PAL.brass, 0.46, 0.18);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 5;
    const st = new THREE.Mesh(studGeo, studMat);
    st.position.set(Math.cos(a) * radius * 0.56, Math.sin(a) * radius * 0.56, 0.026);
    g.add(st);
  }
  return g;
}

/** 悬挂磨砂金属挂件 */
function buildHangingMetalCharm(kind = 'star', scale = 1.0) {
  const pivot = new THREE.Group();
  const brass = metalMat(PAL.brass, 0.46, 0.18);
  const iron = metalMat(PAL.iron, 0.50, 0.16);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.010, 8, 14), iron);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.14, 8), brass);
  rod.position.y = -0.09;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 8, 12), brass);
  ring2.position.y = -0.17;
  pivot.add(ring, rod, ring2);

  if (kind === 'star') {
    const star = new THREE.Mesh(makeStarGeo(0.11, 0.052, 0.034), brass);
    star.position.y = -0.27;
    pivot.add(star);
  } else if (kind === 'pennant') {
    const sh = new THREE.Shape();
    sh.moveTo(-0.075, 0);
    sh.lineTo(0.075, 0);
    sh.lineTo(0.075, -0.16);
    sh.lineTo(0, -0.24);
    sh.lineTo(-0.075, -0.16);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2,
    });
    g.translate(0, 0, -0.011);
    const pMesh = new THREE.Mesh(g, clayMat(PAL.red, 0.82));
    pMesh.position.y = -0.18;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), brass);
    dot.position.set(0, -0.27, 0.016);
    pivot.add(pMesh, dot);
  } else {
    const medal = build3DBrassCrest(0.13);
    medal.position.y = -0.29;
    pivot.add(medal);
  }
  pivot.scale.setScalar(scale);
  return pivot;
}

function addFlower(parent, x, y, z, colHex = PAL.butter, s = 1) {
  const petal = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 6), clayMat(colHex, 0.84));
  petal.scale.set(s, 0.5 * s, s);
  petal.position.set(x, y, z);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), clayMat(PAL.goldDeep, 0.82));
  core.position.set(x, y + 0.02 * s, z);
  parent.add(petal, core);
}

/** 公园蓬松树簇（3 球分层圆润黏土树，用于两侧外围疏朗造景） */
function buildClayTree(scale = 1.0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.82, 10), clayMat(PAL.woodDark, 0.88));
  trunk.position.y = 0.41;
  const crownA = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), clayMat(PAL.leaf, 0.86));
  crownA.scale.set(1.06, 0.92, 1.04);
  crownA.position.set(0, 1.06, 0);
  const crownB = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), clayMat(PAL.sage, 0.86));
  crownB.position.set(-0.26, 1.24, 0.14);
  const crownC = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), clayMat(PAL.olive, 0.86));
  crownC.position.set(0.24, 0.98, -0.16);
  g.add(trunk, crownA, crownB, crownC);
  g.scale.setScalar(scale);
  return g;
}

/**
 * 将任意实机 GLB 模型或占位低模包装为「半透明全息投影形态」（不修改原对象）
 * 使其在全息换装台上呈现与实机操控小将截然不同的半透明青金虚影质感
 */
function wrapAsHologramSlot(rawObj, targetHeight = 1.24) {
  const wrapper = new THREE.Group();
  wrapper.userData.skipWhiteClay = true;

  const clone = SkeletonUtils.clone(rawObj);
  clone.traverse((c) => {
    if (c.isSkinnedMesh) {
      c.skeleton?.pose?.();
      c.frustumCulled = false;
    }
  });
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  box.getSize(size);

  const rawH = size.y > 0.05 && size.y < 20 ? size.y : 1.0;
  const scale = targetHeight / rawH;
  clone.scale.multiplyScalar(scale);
  clone.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(clone);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  clone.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

  const tintColor = new THREE.Color(0x86EEFC);
  const emissiveCol = new THREE.Color(0x26A8C8);
  const holoMaterials = [];

  clone.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = false;
    child.receiveShadow = false;
    child.frustumCulled = false;
    child.userData.skipWhiteClay = true;

    const convertMat = (srcMat) => {
      const m = new THREE.MeshStandardMaterial({
        color: srcMat?.color ? srcMat.color.clone().lerp(tintColor, 0.28) : tintColor.clone(),
        map: srcMat?.map || null,
        emissive: emissiveCol,
        emissiveIntensity: 0.22,
        roughness: 0.50,
        metalness: 0.04,
        transparent: true,
        opacity: 0.76,
        depthWrite: true,
      });
      m.userData._baseOpacity = 0.76;
      holoMaterials.push(m);
      return m;
    };

    if (Array.isArray(child.material)) {
      child.material = child.material.map(convertMat);
    } else {
      child.material = convertMat(child.material);
    }
  });

  wrapper.add(clone);
  wrapper.userData._holoMaterials = holoMaterials;
  return wrapper;
}

/** 内置 5 位小将低模占位原型（未接入实机 GLB 前自动展示；接入 setHoloStarterModels 后自动替换） */
function buildPlaceholderHoloCritter(kind = 'rabbit', jerseyHex = 0x3362B8) {
  const g = new THREE.Group();
  const baseMat = clayMat(0x88DCE8, 0.62);
  const kitMat = clayMat(jerseyHex, 0.62);
  const goldMat = clayMat(PAL.gold, 0.55);

  const add = (geo, pos, rot, mat = baseMat) => {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    g.add(m);
    return m;
  };

  // 小靴子 + 球衣 + 双臂 + Q 版大头
  add(makeCapsuleGeo(0.062, 0.10, 5, 10), [-0.09, 0.11, 0], null, goldMat);
  add(makeCapsuleGeo(0.062, 0.10, 5, 10), [0.09, 0.11, 0], null, goldMat);
  add(new THREE.CylinderGeometry(0.18, 0.23, 0.42, 16), [0, 0.38, 0], null, kitMat);
  add(makeCapsuleGeo(0.055, 0.16, 5, 10), [-0.26, 0.44, 0.03], [0, 0, 0.52], kitMat);
  add(makeCapsuleGeo(0.055, 0.16, 5, 10), [0.26, 0.44, 0.03], [0, 0, -0.52], kitMat);
  add(new THREE.SphereGeometry(0.25, 18, 14), [0, 0.78, 0], null, baseMat);

  [-0.085, 0.085].forEach((ex) => {
    add(new THREE.SphereGeometry(0.028, 8, 8), [ex, 0.80, 0.23], null, clayMat(PAL.charcoal, 0.6));
  });

  if (kind === 'rabbit') {
    add(makeCapsuleGeo(0.055, 0.28, 6, 10), [-0.095, 1.15, 0], [0, 0, 0.16], baseMat);
    add(makeCapsuleGeo(0.055, 0.28, 6, 10), [0.095, 1.15, 0], [0, 0, -0.16], baseMat);
  } else if (kind === 'cat') {
    add(new THREE.ConeGeometry(0.095, 0.20, 8), [-0.15, 1.03, 0], [0, 0, 0.28], baseMat);
    add(new THREE.ConeGeometry(0.095, 0.20, 8), [0.15, 1.03, 0], [0, 0, -0.28], baseMat);
    add(makeCapsuleGeo(0.034, 0.22, 5, 8), [0.14, 0.26, -0.22], [-0.7, 0, -0.4], kitMat);
  } else if (kind === 'lion') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      add(new THREE.SphereGeometry(0.092, 10, 8), [Math.cos(a) * 0.25, 0.78 + Math.sin(a) * 0.24, -0.04], null, goldMat);
    }
    add(new THREE.SphereGeometry(0.075, 10, 8), [-0.17, 1.01, 0.02], null, baseMat);
    add(new THREE.SphereGeometry(0.075, 10, 8), [0.17, 1.01, 0.02], null, baseMat);
  } else if (kind === 'mouse') {
    const earL = add(new THREE.SphereGeometry(0.13, 12, 10), [-0.21, 1.00, 0], null, baseMat);
    earL.scale.set(1.0, 1.0, 0.45);
    const earR = add(new THREE.SphereGeometry(0.13, 12, 10), [0.21, 1.00, 0], null, baseMat);
    earR.scale.set(1.0, 1.0, 0.45);
  } else {
    add(new THREE.SphereGeometry(0.088, 10, 8), [-0.17, 0.99, 0], null, baseMat);
    add(new THREE.SphereGeometry(0.088, 10, 8), [0.17, 0.99, 0], null, baseMat);
    add(makeStarGeo(0.09, 0.045, 0.03), [0, 1.12, 0], null, goldMat);
  }
  return wrapAsHologramSlot(g, 1.18);
}

function springStep(st, target, k, damp, dt) {
  st.v += ((target - st.x) * k - st.v * damp) * dt;
  st.x += st.v * dt;
  return st.x;
}

export class EntranceScene {
  constructor(scene, world, cx = -8.8, cz = 21.8, {
    rotDeg = 26,
    scale = 1.0,
    buildSpeed = 1.0,
    onOpenStarterPicker = null,
    starterModels = null,
  } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.onOpenStarterPicker = onOpenStarterPicker;
    this.pendingStarterModels = starterModels;
    this.state = 'dormant';
    this.time = 0;
    this.buildTime = 0;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.anim = new CartridgeAnimator(this);
    this.clickables = [];
    this.portalArrow = null;
    this.portalHit = null;
    this.turnstiles = [];
    this.archBulbA = null;
    this.archBulbB = null;
    this.archStar = null;
    this.ticketStrip = null;
    this.signWobble = { x: 0, v: 0 };
    this.signArrowTop = null;
    this.signArrowBot = null;
    this.signDisc = null;
    this.signWeathervane = null;
    this.serialPlateFace = null;
    this.wavingBunting = [];
    this.swayingCharms = [];
    this.holoStage = null;
    this.pickSign = null;
    this.pickArrow = null;
    this.pickerSignSuspended = false;
    this.inTutorial = false;
    this.holoHovered = false;
    this.hoverGlow = 0;
    this.studioSubProps = [];
    this.detailParts = [];
    this.detailFactor = 1.0;

    // 校准后的南门碰撞圈（与外环铁路及五选一前排保持充裕净空）
    const S = SCALE_SPEC.IMPORT_110_TO_125;
    this.colliders = [
      { x: cx, z: cz, r: 0.66, lx: -2.55 * S, lz: -1.75 * S }, // 拱门左柱
      { x: cx, z: cz, r: 0.66, lx:  2.55 * S, lz: -1.75 * S }, // 拱门右柱
      { x: cx, z: cz, r: 1.05, lx: -3.25 * S, lz:  0.05 * S }, // 左翼复古领票亭
      { x: cx, z: cz, r: 0.62, lx: -3.35 * S, lz:  1.65 * S }, // 左前树荫长椅休憩角
      { x: cx, z: cz, r: 1.05, lx:  3.80 * S, lz: -0.15 * S }, // 右翼全息换装圆台
      { x: cx, z: cz, r: 0.40, lx:  1.38 * S, lz:  1.55 * S }, // 前场右中轴南门导览图腾
    ];
    this.colliders.forEach((c) => world?.circles?.push(c));
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, 4.4).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.35 * this.scale, this.cz);
  }

  /** 将局部坐标转到世界坐标（供 5 选 1 选人广场定位复用） */
  localToWorld(lx, ly, lz) {
    const v = new THREE.Vector3(lx * this.scale, ly * this.scale, lz * this.scale)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    v.x += this.cx;
    v.z += this.cz;
    return v;
  }

  syncColliders(enabled) {
    this.colliders.forEach((c) => {
      const wp = new THREE.Vector3(c.lx * this.scale, 0, c.lz * this.scale)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
      c.x = this.cx + wp.x;
      c.z = this.cz + wp.z;
      c.enabled = enabled;
    });
  }

  /**
   * 实机 5 模型热替换接口：
   * 接入主工程后调用 entrance.setHoloStarterModels([{ id: 'lyu', object3D: glbScene }, ...])
   * 将自动卸载低模占位，克隆并归一化实机模型、统一赋予半透明全息投影质感进行自动轮播！
   */
  setHoloStarterModels(entries) {
    if (!Array.isArray(entries) || entries.length === 0) return;
    if (!this.holoStage) {
      this.pendingStarterModels = entries;
      return;
    }
    const hs = this.holoStage;
    while (hs.holoRoot.children.length > 0) {
      hs.holoRoot.remove(hs.holoRoot.children[0]);
    }
    hs.ids = [];
    hs.avatars = [];
    entries.forEach((item, idx) => {
      if (!item?.object3D) return;
      const wrapped = wrapAsHologramSlot(item.object3D, 1.24);
      wrapped.visible = idx === 0;
      hs.holoRoot.add(wrapped);
      if (hs.group?.userData?.studioRef) {
        const ref = hs.group.userData.studioRef;
        wrapped.traverse((o) => { o.userData.studioRef = ref; });
      }
      hs.ids.push(item.id || `starter_${idx}`);
      hs.avatars.push(wrapped);
    });
    hs.activeIdx = 0;
    hs.cycleTimer = 0;
    hs.burst = 0.85;
    this._syncHoloDots();
  }

  /** 选人确认后立即切换全息台当前展示角色并触发穿越脉冲 */
  setPreviewAvatar(idOrKind) {
    if (!this.holoStage || !this.holoStage.avatars.length) return;
    const hs = this.holoStage;
    const idx = hs.ids.indexOf(idOrKind);
    if (idx >= 0) {
      hs.activeIdx = idx;
      hs.avatars.forEach((av, i) => { av.visible = i === idx; });
      hs.cycleTimer = 0;
      this._syncHoloDots();
    }
    hs.burst = 1.0;
    hs.btnPress = 1.0;
  }

  _syncHoloDots() {
    const hs = this.holoStage;
    if (!hs?.dotMats?.length) return;
    hs.dotMats.forEach((dm, i) => {
      const on = i === (hs.activeIdx % hs.dotMats.length);
      dm.color.setHex(on ? PAL.gold : 0x6280B4);
      dm.emissive.setHex(on ? PAL.gold : 0x203A6E);
      dm.emissiveIntensity = on ? 0.85 : 0.15;
    });
  }

  // ==========================================================================
  // 1. 北侧中央：十周年欢迎拱门（大跨度 3.15u + 磨砂黄铜节环 + 立体徽章 + 壁灯 + 金属挂件）
  // ==========================================================================
  buildWelcomeArch() {
    const g = new THREE.Group();
    g.name = 'WelcomeArch10th';
    const span = 3.15;
    const baseH = 2.34;
    const brass = metalMat(PAL.brass, 0.46, 0.18);
    const iron = metalMat(PAL.iron, 0.50, 0.16);

    for (const s of [-1, 1]) {
      const x = s * span;
      const footBase = new THREE.Mesh(roundedBoxGeo(1.24, 0.18, 1.24, 0.08), clayMat(PAL.terracotta, 0.86));
      footBase.position.set(x, 0.09, 0);
      const footTop = new THREE.Mesh(roundedBoxGeo(1.06, 0.16, 1.06, 0.07), clayMat(PAL.stone, 0.86));
      footTop.position.set(x, 0.24, 0);

      const col = new THREE.Mesh(roundedBoxGeo(0.86, 2.00, 0.86, 0.16), clayMat(PAL.cream, 0.85));
      col.position.set(x, 1.32, 0);
      const inlayFront = new THREE.Mesh(roundedBoxGeo(0.56, 1.34, 0.06, 0.03), clayMat(PAL.cobaltSoft, 0.84));
      inlayFront.position.set(x, 1.32, 0.42);
      const bandLow = new THREE.Mesh(roundedBoxGeo(0.94, 0.14, 0.94, 0.05), clayMat(PAL.redSoft, 0.84));
      bandLow.position.set(x, 0.55, 0);
      const bandHigh = new THREE.Mesh(roundedBoxGeo(0.94, 0.14, 0.94, 0.05), clayMat(PAL.cobalt, 0.84));
      bandHigh.position.set(x, 2.02, 0);
      const cap = new THREE.Mesh(roundedBoxGeo(1.04, 0.16, 1.04, 0.06), clayMat(PAL.gold, 0.82));
      cap.position.set(x, 2.34, 0);
      const capBrassRim = new THREE.Mesh(roundedBoxGeo(0.92, 0.05, 0.92, 0.02), brass);
      capBrassRim.position.set(x, 2.24, 0);

      // 立体 3D 黄铜浮雕足球徽章
      const crest = build3DBrassCrest(0.25);
      crest.position.set(x, 1.32, 0.46);

      // 内侧壁挂复古铁艺小壁灯
      const sconceG = new THREE.Group();
      sconceG.position.set(x - s * 0.45, 1.68, 0.24);
      const arm = new THREE.Mesh(roundedBoxGeo(0.20, 0.045, 0.045, 0.015), iron);
      arm.position.set(-s * 0.08, 0.06, 0);
      const lanternGlobe = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 12, 10),
        new THREE.MeshStandardMaterial({
          color: 0xFBE9B8, emissive: 0xF0C264, emissiveIntensity: 0.55, roughness: 0.52,
        })
      );
      lanternGlobe.position.set(-s * 0.15, -0.03, 0);
      lanternGlobe.userData.skipWhiteClay = true;
      const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.085, 12), brass);
      lanternCap.position.set(-s * 0.15, 0.08, 0);
      const lanternTip = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), brass);
      lanternTip.position.set(-s * 0.15, -0.145, 0);
      sconceG.add(arm, lanternGlobe, lanternCap, lanternTip);

      // 柱顶黄铜装饰球
      const finialStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.12, 10), brass);
      finialStem.position.set(x, 2.47, 0);
      const finialBall = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), brass);
      finialBall.position.set(x, 2.58, 0);

      g.add(footBase, footTop, col, inlayFront, bandLow, bandHigh, cap, capBrassRim, crest, sconceG, finialStem, finialBall);
    }

    // 冠军蓝分段圆润主拱梁 + 7 道黄铜节环
    const pts = [new THREE.Vector3(span, 2.10, 0)];
    for (let i = 0; i <= 28; i++) {
      const a = (Math.PI * i) / 28;
      pts.push(new THREE.Vector3(span * Math.cos(a), baseH + 1.32 * Math.sin(a), 0));
    }
    pts.push(new THREE.Vector3(-span, 2.10, 0));
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.35, 18), clayMat(PAL.cobaltMid, 0.84));
    g.add(tube);

    const collarGeo = new THREE.TorusGeometry(0.365, 0.036, 10, 22);
    for (let i = 1; i <= 7; i++) {
      const t = i / 8;
      const p = curve.getPoint(t);
      const tan = curve.getTangent(t).normalize();
      const collar = new THREE.Mesh(collarGeo, brass);
      collar.position.copy(p);
      collar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
      g.add(collar);
    }

    // 柔和交替呼吸暖黄小彩灯
    this.archBulbA = new THREE.MeshStandardMaterial({
      color: 0xFBECC4, emissive: 0xF0C264, emissiveIntensity: 0.62, roughness: 0.58,
    });
    this.archBulbB = this.archBulbA.clone();
    const bulbGeo = new THREE.SphereGeometry(0.056, 10, 8);
    const socketGeo = new THREE.CylinderGeometry(0.034, 0.04, 0.04, 8);
    for (let i = 1; i < 16; i++) {
      const a = (Math.PI * i) / 16;
      const bx = span * Math.cos(a);
      const by = baseH + 1.32 * Math.sin(a);
      const sock = new THREE.Mesh(socketGeo, brass);
      sock.rotation.x = Math.PI / 2;
      sock.position.set(bx, by, 0.33);
      const b = new THREE.Mesh(bulbGeo, i % 2 ? this.archBulbA : this.archBulbB);
      b.position.set(bx, by, 0.365);
      b.castShadow = false;
      b.userData.skipWhiteClay = true;
      g.add(sock, b);
    }

    // 拱门内檐垂挂 5 枚摇曳金属挂件
    [0.20, 0.34, 0.50, 0.66, 0.80].forEach((ratio, ci) => {
      const a = Math.PI * ratio;
      const cx = span * Math.cos(a);
      const cy = baseH + 1.32 * Math.sin(a) - 0.34;
      const charm = buildHangingMetalCharm(ci % 2 === 0 ? 'star' : 'pennant', 0.95);
      charm.position.set(cx, cy, 0.02);
      g.add(charm);
      this.swayingCharms.push({ obj: charm, phase: ci * 1.15, amp: 0.14 });
    });

    // 中央十周年多层主招牌
    const signY = 3.16;
    const frameOut = new THREE.Mesh(roundedBoxGeo(4.06, 0.98, 0.16, 0.16), clayMat(PAL.redSoft, 0.84));
    frameOut.position.set(0, signY, 0.32);
    const frameBrass = new THREE.Mesh(roundedBoxGeo(3.88, 0.84, 0.14, 0.13), brass);
    frameBrass.position.set(0, signY, 0.35);
    const frameIn = new THREE.Mesh(roundedBoxGeo(3.74, 0.74, 0.12, 0.10), clayMat(PAL.cream, 0.85));
    frameIn.position.set(0, signY, 0.38);

    const signTex = makeSignTex(['欢迎来到小将乐园'], {
      w: 1024, h: 204, bg: '#F3EDE2', fg: '#383D47', fg2: '#C94438', border: '#E6A83A', fs: 62, fs2: 26, radius: 34,
    });
    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.56, 0.65),
      new THREE.MeshBasicMaterial({ map: signTex, transparent: true, alphaTest: 0.05, toneMapped: false })
    );
    signFace.position.set(0, signY, 0.45);
    const signBack = signFace.clone();
    signBack.position.z = 0.23;
    signBack.rotation.y = Math.PI;
    g.add(frameOut, frameBrass, frameIn, signFace, signBack);

    const rivetGeo = new THREE.SphereGeometry(0.042, 8, 8);
    [[-1.85, signY + 0.35], [1.85, signY + 0.35], [-1.85, signY - 0.35], [1.85, signY - 0.35]].forEach(([rx, ry]) => {
      const rv = new THREE.Mesh(rivetGeo, brass);
      rv.position.set(rx, ry, 0.42);
      g.add(rv);
    });

    // 顶冠立体徽章：旋转暖金大星 + 迷你 32 面体足球 + 月桂叶
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 3.82, 0.34);
    this.archStar = new THREE.Mesh(
      makeStarGeo(0.31, 0.15, 0.10),
      new THREE.MeshStandardMaterial({
        color: PAL.gold, emissive: 0xD99B2E, emissiveIntensity: 0.18, roughness: 0.48, metalness: 0.18,
      })
    );
    crownGroup.add(this.archStar);

    const miniBall = new THREE.Mesh(
      createSoccerBallGeometry(0.15),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0 })
    );
    miniBall.position.set(0, -0.22, 0.12);
    crownGroup.add(miniBall);

    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const leaf = new THREE.Mesh(makeCapsuleGeo(0.042, 0.11, 5, 8), metalMat(PAL.brass, 0.52, 0.15));
        leaf.position.set(s * (0.27 + k * 0.12), -0.18 + k * 0.09, 0.02);
        leaf.rotation.z = s * (-0.95 + k * 0.22);
        crownGroup.add(leaf);
      }
    }
    g.add(crownGroup);
    return g;
  }

  // ==========================================================================
  // 2. 双检票闸机（宽通道 ±1.28u + 黄铜读卡口 + 状态光环）
  // ==========================================================================
  buildTurnstile(side, scanIdleTex, scanOkTex) {
    const g = new THREE.Group();
    g.name = side < 0 ? 'Turnstile_L' : 'Turnstile_R';
    const brass = metalMat(PAL.brass, 0.46, 0.18);

    const plinth = new THREE.Mesh(roundedBoxGeo(0.64, 0.08, 1.02, 0.03), clayMat(PAL.stoneDark, 0.88));
    plinth.position.y = 0.04;
    const body = new THREE.Mesh(roundedBoxGeo(0.44, 0.84, 0.88, 0.13), clayMat(PAL.creamBright, 0.85));
    body.position.y = 0.50;
    const band = new THREE.Mesh(roundedBoxGeo(0.47, 0.12, 0.90, 0.05), clayMat(PAL.cobaltMid, 0.84));
    band.position.y = 0.56;
    const brassStrip = new THREE.Mesh(roundedBoxGeo(0.48, 0.032, 0.91, 0.014), brass);
    brassStrip.position.y = 0.64;
    const topCap = new THREE.Mesh(roundedBoxGeo(0.50, 0.10, 0.94, 0.045), clayMat(PAL.cobalt, 0.84));
    topCap.position.y = 0.95;

    const slotBezel = new THREE.Mesh(roundedBoxGeo(0.26, 0.08, 0.03, 0.015), brass);
    slotBezel.position.set(0, 0.78, 0.445);
    const slot = new THREE.Mesh(roundedBoxGeo(0.18, 0.028, 0.025, 0.008), clayMat(PAL.charcoal, 0.78));
    slot.position.set(0, 0.78, 0.455);
    g.add(plinth, body, band, brassStrip, topCap, slotBezel, slot);

    const scrMat = new THREE.MeshBasicMaterial({ map: scanIdleTex, toneMapped: false });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.25), scrMat);
    scr.position.set(0, 1.015, 0.18);
    scr.rotation.x = -Math.PI / 2 + 0.38;
    g.add(scr);

    const ringMat = new THREE.MeshStandardMaterial({
      color: PAL.gold, emissive: 0xD99B2E, emissiveIntensity: 0.22, roughness: 0.48,
    });
    const statusRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 18), ringMat);
    statusRing.rotation.x = Math.PI / 2;
    statusRing.position.set(0, 1.02, -0.26);
    statusRing.userData.skipWhiteClay = true;

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.24, 10), brass);
    stem.position.set(0, 1.14, -0.26);
    const starMat = new THREE.MeshStandardMaterial({
      color: PAL.gold, emissive: 0xE6A83A, emissiveIntensity: 0.12, roughness: 0.50, metalness: 0.16,
    });
    const star = new THREE.Mesh(makeStarGeo(0.145, 0.068, 0.052), starMat);
    star.position.set(0, 1.36, -0.26);
    g.add(statusRing, stem, star);

    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.23, 0.72, 0.06);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.085, 14), brass);
    hub.rotation.z = Math.PI / 2;
    const bar = new THREE.Mesh(makeCapsuleGeo(0.052, 0.90, 5, 12), clayMat(PAL.red, 0.84));
    bar.rotation.z = Math.PI / 2;
    bar.position.x = side * 0.53;
    const stripeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.14, 12), clayMat(PAL.creamBright, 0.84));
    stripeRing.rotation.z = Math.PI / 2;
    stripeRing.position.x = side * 0.60;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), brass);
    tip.position.x = side * 1.02;
    armPivot.add(hub, bar, stripeRing, tip);
    g.add(armPivot);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.50, 1.20), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(side * 0.35, 0.75, 0);
    hit.userData.entranceAction = 'turnstile';
    g.add(hit);
    this.clickables.push(hit);

    const ts = {
      group: g,
      side,
      armPivot,
      star,
      starMat,
      ringMat,
      scrMat,
      scanIdleTex,
      scanOkTex,
      ang: { x: 0, v: 0 },
      open: false,
      timer: 0,
      pop: 0,
      triggerOpen() {
        if (!this.open) {
          this.ang.v += this.side * 9.5;
          this.pop = 1;
          this.scrMat.map = this.scanOkTex;
          this.scrMat.needsUpdate = true;
          sfx.pop?.(2);
        }
        this.open = true;
        this.timer = 2.6;
      },
    };
    hit.userData.turnstileRef = ts;
    this.turnstiles.push(ts);
    return g;
  }

  // ==========================================================================
  // 3. 左翼独立岛：复古手账十周年领票签到亭（真 3D 立体红白条纹遮阳棚，零 UV 拉伸！）
  // ==========================================================================
  buildCheckInKiosk(ticketTex) {
    const g = new THREE.Group();
    g.name = 'CheckInKiosk10th';
    const brass = metalMat(PAL.brass, 0.46, 0.18);
    const iron = metalMat(PAL.iron, 0.50, 0.16);

    const base = new THREE.Mesh(roundedBoxGeo(2.36, 0.14, 1.78, 0.055), clayMat(PAL.woodDark, 0.88));
    base.position.set(0, 0.07, 0.06);
    const backWall = new THREE.Mesh(roundedBoxGeo(2.12, 2.44, 0.16, 0.06), clayMat(PAL.cream, 0.86));
    backWall.position.set(0, 1.35, -0.66);
    const backTrim = new THREE.Mesh(roundedBoxGeo(2.16, 0.52, 0.18, 0.04), clayMat(PAL.wood, 0.86));
    backTrim.position.set(0, 0.42, -0.66);

    // 立体柜台主体 + 7 根圆角竖向木格栅护墙板
    const counterCore = new THREE.Mesh(roundedBoxGeo(2.02, 0.90, 0.68, 0.08), clayMat(PAL.wood, 0.86));
    counterCore.position.set(0, 0.59, 0.45);
    const kickPlate = new THREE.Mesh(roundedBoxGeo(2.06, 0.12, 0.72, 0.03), clayMat(PAL.woodDark, 0.88));
    kickPlate.position.set(0, 0.18, 0.45);
    g.add(base, backWall, backTrim, counterCore, kickPlate);

    for (let i = -3; i <= 3; i++) {
      const slat = new THREE.Mesh(roundedBoxGeo(0.19, 0.66, 0.055, 0.022), clayMat(PAL.woodLight, 0.85));
      slat.position.set(i * 0.26, 0.57, 0.79);
      g.add(slat);
    }

    const counterTop = new THREE.Mesh(roundedBoxGeo(2.20, 0.09, 0.84, 0.04), clayMat(PAL.creamBright, 0.84));
    counterTop.position.set(0, 1.07, 0.46);
    g.add(counterTop);

    // 3D 黄铜镶边珐琅铭牌（10TH · CHECK-IN）
    const brassFrame = new THREE.Mesh(roundedBoxGeo(1.02, 0.24, 0.05, 0.025), brass);
    brassFrame.position.set(0, 0.86, 0.815);
    const enamelTex = makeSignTex(['10TH · CHECK-IN'], {
      w: 384, h: 92, bg: '#2854A8', fg: '#F7F1E5', border: '#DFAC46', fs: 34, radius: 14,
    });
    const enamelFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.18),
      new THREE.MeshBasicMaterial({ map: enamelTex, transparent: true, alphaTest: 0.05, toneMapped: false })
    );
    enamelFace.position.set(0, 0.86, 0.844);
    g.add(brassFrame, enamelFace);

    // 柜台前缘磨砂黄铜服务护栏
    const railBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.80, 10), brass);
    railBar.rotation.z = Math.PI / 2;
    railBar.position.set(0, 1.19, 0.80);
    g.add(railBar);
    [-0.86, 0, 0.86].forEach((rx) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.11, 8), brass);
      st.position.set(rx, 1.14, 0.80);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), brass);
      knob.position.set(rx, 1.20, 0.80);
      g.add(st, knob);
    });

    // 两侧立柱 + 木质斜撑
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 2.26, 12), clayMat(PAL.creamBright, 0.84));
      p.position.set(s * 1.02, 1.27, 0.84);
      const pCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.08, 12), brass);
      pCollar.position.set(s * 1.02, 2.26, 0.84);
      const corbel = new THREE.Mesh(roundedBoxGeo(0.08, 0.30, 0.30, 0.03), clayMat(PAL.woodDark, 0.86));
      corbel.position.set(s * 1.02, 2.20, 0.66);
      corbel.rotation.x = 0.78;
      g.add(p, pCollar, corbel);
    }

    // 侧挂铁艺卷草支架 + 摇曳磨砂黄铜「10周年足球徽章」金属挂件
    const sideBracket = new THREE.Group();
    sideBracket.position.set(1.08, 1.94, 0.84);
    const bRod = new THREE.Mesh(roundedBoxGeo(0.42, 0.04, 0.04, 0.015), iron);
    bRod.position.x = 0.20;
    const bCurl = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 8, 14), iron);
    bCurl.position.set(0.11, -0.075, 0);
    const bTip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), brass);
    bTip.position.set(0.42, 0, 0);
    const sideCharm = buildHangingMetalCharm('medal', 1.05);
    sideCharm.position.set(0.30, -0.03, 0);
    sideBracket.add(bRod, bCurl, bTip, sideCharm);
    g.add(sideBracket);
    this.swayingCharms.push({ obj: sideCharm, phase: 0.7, amp: 0.16 });

    // 真 3D 立体红白交替圆角条纹遮阳棚（彻底根治 UV 拉伸，且充满胖圆手工玩具质感！）
    const awningGroup = new THREE.Group();
    awningGroup.position.set(0, 2.50, 0.18);
    awningGroup.rotation.x = 0.22;
    const stripeCount = 10;
    const totalW = 2.54;
    const stripW = totalW / stripeCount;
    const halfDiscGeo = new THREE.CylinderGeometry(stripW * 0.49, stripW * 0.49, 0.055, 14, 1, false, -Math.PI / 2, Math.PI);
    halfDiscGeo.rotateX(Math.PI / 2);

    for (let i = 0; i < stripeCount; i++) {
      const sx = -totalW * 0.5 + stripW * (i + 0.5);
      const colHex = i % 2 === 0 ? PAL.redSoft : PAL.creamBright;
      const slat = new THREE.Mesh(roundedBoxGeo(stripW * 0.98, 0.11, 1.76, 0.035), clayMat(colHex, 0.85));
      slat.position.set(sx, 0, 0);
      awningGroup.add(slat);

      // 每条遮阳布前沿一一对应的胖圆波浪帘
      const sc = new THREE.Mesh(halfDiscGeo, clayMat(colHex, 0.84));
      sc.position.set(sx, -0.06, 0.86);
      sc.rotation.x = -0.22;
      awningGroup.add(sc);
    }
    // 遮阳棚前缘暖金细滚边
    const awningTrim = new THREE.Mesh(roundedBoxGeo(totalW + 0.04, 0.038, 0.045, 0.015), brass);
    awningTrim.position.set(0, -0.03, 0.875);
    awningGroup.add(awningTrim);
    g.add(awningGroup);

    // 顶牌：复古双层「十周年 · 领票签到」招牌
    const roofFrame = new THREE.Mesh(roundedBoxGeo(2.00, 0.54, 0.13, 0.08), clayMat(PAL.woodDark, 0.86));
    roofFrame.position.set(0, 2.94, -0.58);
    const roofBoard = new THREE.Mesh(roundedBoxGeo(1.88, 0.44, 0.14, 0.07), clayMat(PAL.butter, 0.84));
    roofBoard.position.set(0, 2.94, -0.57);
    const roofTex = makeSignTex(['十周年 · 领票签到'], {
      w: 512, h: 132, bg: '#F0D088', fg: '#383D47', border: '#C94438', fs: 50, radius: 20,
    });
    const roofFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.74, 0.38),
      new THREE.MeshBasicMaterial({ map: roofTex, transparent: true, alphaTest: 0.05, toneMapped: false })
    );
    roofFace.position.set(0, 2.94, -0.495);
    const topStar = new THREE.Mesh(makeStarGeo(0.145, 0.068, 0.045), brass);
    topStar.position.set(1.06, 3.16, -0.56);
    for (const s of [-1, 1]) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), brass);
      orb.position.set(s * 0.95, 3.24, -0.58);
      g.add(orb);
    }
    g.add(roofFrame, roofBoard, roofFace, topStar);

    // 真实黄铜双吊杆悬挂专属编号牌（NO.00xxxx）
    const serialText = playerStore?.profile?.serialNo || 'NO.001024';
    const plateY = 1.94;
    for (const sx of [-0.34, 0.34]) {
      const hRod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.28, 8), brass);
      hRod.position.set(sx, plateY + 0.25, 0.86);
      const hRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.008, 8, 12), brass);
      hRing.position.set(sx, plateY + 0.14, 0.86);
      g.add(hRod, hRing);
    }
    const noBoardBrass = new THREE.Mesh(roundedBoxGeo(1.02, 0.31, 0.045, 0.04), brass);
    noBoardBrass.position.set(0, plateY, 0.86);
    const noBoard = new THREE.Mesh(roundedBoxGeo(0.95, 0.25, 0.052, 0.035), clayMat(PAL.creamBright, 0.84));
    noBoard.position.set(0, plateY, 0.86);
    const noTex = makeSignTex([serialText], {
      w: 384, h: 112, bg: '#F7F1E5', fg: '#C94438', border: '#E6A83A', fs: 54, radius: 16,
    });
    this.serialPlateFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.88, 0.22),
      new THREE.MeshBasicMaterial({ map: noTex, transparent: true, alphaTest: 0.05, toneMapped: false })
    );
    this.serialPlateFace.position.set(0, plateY, 0.892);
    g.add(noBoardBrass, noBoard, this.serialPlateFace);

    // 柜台桌面故事道具：黄铜呼叫铃 + 印章印泥 + 红陶票根打印机 + 飘动纪念票
    const bellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.032, 14), clayMat(PAL.charcoal, 0.82));
    bellBase.position.set(-0.58, 1.13, 0.45);
    const bellDome = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), brass);
    bellDome.position.set(-0.58, 1.14, 0.45);
    const bellBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.035, 10), brass);
    bellBtn.position.set(-0.58, 1.24, 0.45);
    g.add(bellBase, bellDome, bellBtn);

    const padBox = new THREE.Mesh(roundedBoxGeo(0.18, 0.04, 0.14, 0.015), clayMat(PAL.red, 0.84));
    padBox.position.set(-0.22, 1.135, 0.49);
    const stampHandle = new THREE.Mesh(makeCapsuleGeo(0.028, 0.09, 5, 8), clayMat(PAL.woodDark, 0.84));
    stampHandle.position.set(-0.04, 1.19, 0.49);
    const stampFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10), brass);
    stampFoot.position.set(-0.04, 1.13, 0.49);
    g.add(padBox, stampHandle, stampFoot);

    const printer = new THREE.Mesh(roundedBoxGeo(0.46, 0.36, 0.34, 0.08), clayMat(PAL.redSoft, 0.84));
    printer.position.set(0.52, 1.29, 0.45);
    const pBezel = new THREE.Mesh(roundedBoxGeo(0.28, 0.08, 0.04, 0.015), brass);
    pBezel.position.set(0.52, 1.22, 0.62);
    const pLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x9BE5AE, emissive: 0x4BB868, emissiveIntensity: 0.65, roughness: 0.45 })
    );
    pLed.position.set(0.67, 1.38, 0.61);
    pLed.userData.skipWhiteClay = true;
    this.ticketStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 0.12),
      new THREE.MeshBasicMaterial({ map: ticketTex, side: THREE.DoubleSide, transparent: true, alphaTest: 0.1, toneMapped: false })
    );
    this.ticketStrip.position.set(0.52, 1.19, 0.70);
    this.ticketStrip.rotation.x = -0.82;
    g.add(printer, pBezel, pLed, this.ticketStrip);

    // 亭侧复古手提旅行箱 + 红陶盆栽
    const trunkG = new THREE.Group();
    trunkG.position.set(-1.42, 0, 0.24);
    trunkG.rotation.y = 0.26;
    const trunkBody = new THREE.Mesh(roundedBoxGeo(0.52, 0.34, 0.30, 0.055), clayMat(PAL.terracotta, 0.86));
    trunkBody.position.y = 0.17;
    const strapL = new THREE.Mesh(roundedBoxGeo(0.055, 0.355, 0.315, 0.012), clayMat(PAL.woodDark, 0.86));
    strapL.position.set(-0.14, 0.17, 0);
    const strapR = strapL.clone();
    strapR.position.x = 0.14;
    const buckleL = new THREE.Mesh(roundedBoxGeo(0.07, 0.05, 0.04, 0.01), brass);
    buckleL.position.set(-0.14, 0.20, 0.155);
    const buckleR = buckleL.clone();
    buckleR.position.x = 0.14;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.016, 8, 14, Math.PI), brass);
    handle.position.set(0, 0.34, 0);
    trunkG.add(trunkBody, strapL, strapR, buckleL, buckleR, handle);
    g.add(trunkG);

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.28, 12), clayMat(PAL.terracotta, 0.86));
    pot.position.set(-1.34, 0.14, 0.74);
    const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.026, 8, 16), clayMat(PAL.terracotta, 0.86));
    potRim.rotation.x = Math.PI / 2;
    potRim.position.set(-1.34, 0.27, 0.74);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), clayMat(PAL.leaf, 0.86));
    bush.position.set(-1.34, 0.45, 0.74);
    g.add(pot, potRim, bush);
    addFlower(g, -1.27, 0.70, 0.81, PAL.pink);
    addFlower(g, -1.42, 0.66, 0.68, PAL.butter, 0.85);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.65, 3.15, 2.00), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, 1.55, 0.1);
    hit.userData.entranceAction = 'checkin';
    g.add(hit);
    this.clickables.push(hit);
    return g;
  }

  // ==========================================================================
  // 4. 右翼独立岛：全息 5 角色自动轮播换装台（支持 setHoloStarterModels 热替换实机 GLB！）
  // ==========================================================================
  buildAvatarHoloStage() {
    const g = new THREE.Group();
    g.name = 'AvatarHoloMorphStage';
    const brass = metalMat(PAL.brass, 0.46, 0.18);
    const iron = metalMat(PAL.iron, 0.50, 0.16);

    // A. 多层圆润阶梯底座（深钴蓝法阵盘，阳光下高对比度不发白）
    const baseStone = new THREE.Mesh(new THREE.CylinderGeometry(1.26, 1.36, 0.14, 30), clayMat(PAL.stone, 0.88));
    baseStone.position.y = 0.07;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.14, 0.30, 30), clayMat(PAL.cobalt, 0.84));
    drum.position.y = 0.28;
    const brassBand = new THREE.Mesh(new THREE.TorusGeometry(1.09, 0.032, 10, 32), brass);
    brassBand.rotation.x = Math.PI / 2;
    brassBand.position.y = 0.29;
    const topBevel = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.07, 0.09, 30), clayMat(PAL.cream, 0.85));
    topBevel.position.y = 0.465;
    const emitterRim = new THREE.Mesh(new THREE.TorusGeometry(0.91, 0.04, 10, 30), brass);
    emitterRim.rotation.x = Math.PI / 2;
    emitterRim.position.y = 0.51;
    g.add(baseStone, drum, brassBand, topBevel, emitterRim);

    // 底座环绕 8 枚磨砂黄铜铆钉
    const rivetGeo = new THREE.SphereGeometry(0.034, 8, 6);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rv = new THREE.Mesh(rivetGeo, brass);
      rv.position.set(Math.cos(a) * 1.10, 0.29, Math.sin(a) * 1.10);
      g.add(rv);
    }

    // 底座前侧 5 颗角色轮播状态指示灯（一眼看出 5 个小将正在自动循环切换！）
    const dotMats = [];
    for (let i = 0; i < 5; i++) {
      const ang = Math.PI * 0.5 + (i - 2) * 0.16;
      const dm = new THREE.MeshStandardMaterial({
        color: i === 0 ? PAL.gold : 0x6280B4,
        emissive: i === 0 ? PAL.gold : 0x203A6E,
        emissiveIntensity: i === 0 ? 0.85 : 0.15,
        roughness: 0.45,
      });
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), dm);
      dot.position.set(Math.cos(ang) * 1.12, 0.36, Math.sin(ang) * 1.12);
      dot.userData.skipWhiteClay = true;
      g.add(dot);
      dotMats.push(dm);
    }

    // 顶面深钴蓝全息法阵圆盘
    const reticleTex = makeHoloReticleTex();
    const reticleMat = new THREE.MeshBasicMaterial({
      map: reticleTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.98,
      toneMapped: false,
    });
    const reticleDisc = new THREE.Mesh(new THREE.CircleGeometry(0.90, 32), reticleMat);
    reticleDisc.rotation.x = -Math.PI / 2;
    reticleDisc.position.y = 0.515;
    reticleDisc.userData.skipWhiteClay = true;
    g.add(reticleDisc);

    // B. 3 组斜向上全息投射灯座 + 柔和青蓝光锥
    const beamMats = [];
    const podAngles = [Math.PI * 0.18, Math.PI * 0.82, Math.PI * 1.50];
    podAngles.forEach((ang) => {
      const podG = new THREE.Group();
      const px = Math.cos(ang) * 1.38;
      const pz = Math.sin(ang) * 1.38;
      podG.position.set(px, 0, pz);
      podG.rotation.y = -ang + Math.PI * 0.5;

      const podFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.10, 12), clayMat(PAL.charcoal, 0.84));
      podFoot.position.y = 0.05;
      const yoke = new THREE.Mesh(roundedBoxGeo(0.22, 0.16, 0.08, 0.025), iron);
      yoke.position.y = 0.16;

      const headPivot = new THREE.Group();
      headPivot.position.y = 0.24;
      headPivot.rotation.x = -0.68;

      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.22, 14), clayMat(PAL.cobaltDeep, 0.82));
      const lensRim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 8, 16), brass);
      lensRim.rotation.x = Math.PI / 2;
      lensRim.position.y = 0.11;
      const lens = new THREE.Mesh(
        new THREE.CircleGeometry(0.086, 14),
        new THREE.MeshBasicMaterial({ color: 0x9BEFF8, toneMapped: false })
      );
      lens.rotation.x = -Math.PI / 2;
      lens.position.y = 0.115;
      lens.userData.skipWhiteClay = true;

      const bMat = new THREE.MeshBasicMaterial({
        color: PAL.holoGlow,
        transparent: true,
        opacity: 0.065,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      });
      beamMats.push(bMat);
      const beam = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.58, 16, 1, true), bMat);
      beam.position.y = 0.88;
      beam.rotation.x = Math.PI;
      beam.userData.skipWhiteClay = true;
      beam.castShadow = false;

      headPivot.add(housing, lensRim, lens, beam);
      podG.add(podFoot, yoke, headPivot);
      g.add(podG);
    });

    // 中央轻透青蓝光幕罩
    const coreBeamMat = new THREE.MeshBasicMaterial({
      color: PAL.holoCyan,
      transparent: true,
      opacity: 0.055,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const coreBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.70, 0.84, 1.62, 24, 1, true), coreBeamMat);
    coreBeam.position.y = 1.32;
    coreBeam.userData.skipWhiteClay = true;
    coreBeam.castShadow = false;
    g.add(coreBeam);

    // C. 全息 5 角色自动轮播容器（默认载入 5 位低模占位；异步加载后自动热替换为 5 个实机 GLB）
    const holoRoot = new THREE.Group();
    holoRoot.position.y = 0.56;
    const defaultDefs = [
      { id: 'lyu',       kind: 'cat',    jersey: 0x3362B8 },
      { id: 'lion',      kind: 'lion',   jersey: 0xE6A83A },
      { id: 'rabbit',    kind: 'rabbit', jersey: 0xD63A2F },
      { id: 'mouse',     kind: 'mouse',  jersey: 0xC94438 },
      { id: 'player_v2', kind: 'bear',   jersey: 0x2854A8 },
    ];
    const ids = defaultDefs.map((d) => d.id);
    const avatars = defaultDefs.map((d, idx) => {
      const av = buildPlaceholderHoloCritter(d.kind, d.jersey);
      av.visible = idx === 0;
      holoRoot.add(av);
      return av;
    });
    g.add(holoRoot);

    // D. 上下往复粒子扫描光环
    const scanRingGroup = new THREE.Group();
    scanRingGroup.position.y = 0.88;
    const scanRingMat = new THREE.MeshBasicMaterial({
      color: 0xCCF7FC,
      transparent: true,
      opacity: 0.90,
      toneMapped: false,
    });
    const scanHaloMat = new THREE.MeshBasicMaterial({
      color: PAL.holoGlow,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const scanTorus = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.020, 8, 32), scanRingMat);
    scanTorus.rotation.x = Math.PI / 2;
    scanTorus.userData.skipWhiteClay = true;
    const scanDisc = new THREE.Mesh(new THREE.RingGeometry(0.30, 0.60, 28), scanHaloMat);
    scanDisc.rotation.x = -Math.PI / 2;
    scanDisc.userData.skipWhiteClay = true;
    scanRingGroup.add(scanTorus, scanDisc);
    g.add(scanRingGroup);

    // 2 条缓慢旋转的暖金与亮青轨道环
    const orbitRingA = new THREE.Mesh(
      new THREE.TorusGeometry(0.66, 0.013, 8, 32),
      new THREE.MeshBasicMaterial({ color: PAL.holoWarm, transparent: true, opacity: 0.64, toneMapped: false })
    );
    orbitRingA.position.y = 1.24;
    orbitRingA.rotation.set(0.45, 0, 0.35);
    orbitRingA.userData.skipWhiteClay = true;
    const orbitRingB = new THREE.Mesh(
      new THREE.TorusGeometry(0.54, 0.011, 8, 28),
      new THREE.MeshBasicMaterial({ color: PAL.holoCyan, transparent: true, opacity: 0.54, toneMapped: false })
    );
    orbitRingB.position.y = 1.44;
    orbitRingB.rotation.set(-0.52, 0.4, -0.28);
    orbitRingB.userData.skipWhiteClay = true;
    g.add(orbitRingA, orbitRingB);

    // E. 24 颗上升微光粒子
    const particles = [];
    const pGeo = new THREE.OctahedronGeometry(0.030, 0);
    for (let i = 0; i < 24; i++) {
      const isGold = i % 3 === 0;
      const pMat = new THREE.MeshBasicMaterial({
        color: isGold ? PAL.holoWarm : PAL.holoCyan,
        transparent: true,
        opacity: 0.86,
        toneMapped: false,
      });
      const pm = new THREE.Mesh(pGeo, pMat);
      const ang = (i / 24) * Math.PI * 2 + (i % 5) * 0.37;
      const rad = 0.28 + (i % 6) * 0.09;
      const h0 = 0.58 + (i / 24) * 1.48;
      pm.position.set(Math.cos(ang) * rad, h0, Math.sin(ang) * rad);
      pm.userData.skipWhiteClay = true;
      pm.castShadow = false;
      g.add(pm);
      particles.push({
        mesh: pm,
        mat: pMat,
        ang,
        rad,
        y: h0,
        speed: 0.38 + (i % 5) * 0.11,
        spin: (i % 2 ? 1 : -1) * (1.2 + (i % 4) * 0.4),
      });
    }

    // F. 独立宽距实体选人按钮控制台（与圆台舒朗错开，不挤不挡）
    const consoleG = new THREE.Group();
    consoleG.position.set(-1.52, 0, 0.96);
    consoleG.rotation.y = 0.34;

    const cFoot = new THREE.Mesh(roundedBoxGeo(0.58, 0.10, 0.50, 0.04), clayMat(PAL.stoneDark, 0.88));
    cFoot.position.y = 0.05;
    const cPillar = new THREE.Mesh(roundedBoxGeo(0.42, 0.68, 0.36, 0.09), clayMat(PAL.cream, 0.85));
    cPillar.position.y = 0.43;
    const cBand = new THREE.Mesh(roundedBoxGeo(0.45, 0.10, 0.39, 0.03), clayMat(PAL.cobalt, 0.84));
    cBand.position.y = 0.51;

    const panelPivot = new THREE.Group();
    panelPivot.position.set(0, 0.80, 0.02);
    panelPivot.rotation.x = 0.38;

    const panelBody = new THREE.Mesh(roundedBoxGeo(0.56, 0.10, 0.42, 0.04), clayMat(PAL.cobaltMid, 0.84));
    const panelRim = new THREE.Mesh(roundedBoxGeo(0.58, 0.04, 0.44, 0.02), brass);
    panelRim.position.y = -0.02;

    const btnCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.045, 18), brass);
    btnCollar.position.set(0, 0.06, -0.02);
    const btnMat = new THREE.MeshStandardMaterial({
      color: PAL.red,
      emissive: 0xD63A2F,
      emissiveIntensity: 0.32,
      roughness: 0.52,
      metalness: 0.08,
    });
    const holoButtonMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.10, 0.065, 18), btnMat);
    holoButtonMesh.position.set(0, 0.095, -0.02);
    holoButtonMesh.userData.skipWhiteClay = true;

    const btnTagTex = makeSignTex(['换装 · 选小将 ★'], {
      w: 320, h: 84, bg: '#F7F1E5', fg: '#C94438', border: '#E6A83A', fs: 34, radius: 14,
    });
    const btnTag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.12),
      new THREE.MeshBasicMaterial({ map: btnTagTex, transparent: true, alphaTest: 0.05, toneMapped: false })
    );
    btnTag.rotation.x = -Math.PI / 2;
    btnTag.position.set(0, 0.054, 0.135);

    panelPivot.add(panelBody, panelRim, btnCollar, holoButtonMesh, btnTag);
    consoleG.add(cFoot, cPillar, cBand, panelPivot);
    g.add(consoleG);

    // G. 后侧弧形微缩花园石坎 + 2 盏暖光矮柱地灯 + 低矮鼠尾草花簇
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * 1.00 + (i / 6) * Math.PI * 0.90;
      const curb = new THREE.Mesh(roundedBoxGeo(0.40, 0.14, 0.22, 0.05), clayMat(PAL.stone, 0.88));
      curb.position.set(Math.cos(a) * 1.72, 0.07, Math.sin(a) * 1.72);
      curb.rotation.y = -a + Math.PI * 0.5;
      g.add(curb);
    }
    [[-1.42, -1.16, 0.26], [-0.96, -1.48, 0.22], [1.34, -1.18, 0.28], [1.66, -0.78, 0.21]].forEach(([bx, bz, br], bi) => {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(br, 10, 8), clayMat(bi % 2 ? PAL.sage : PAL.leaf, 0.86));
      bush.scale.set(1.08, 0.86, 1.05);
      bush.position.set(bx, br * 0.78, bz);
      g.add(bush);
    });
    addFlower(g, -1.34, 0.40, -1.10, PAL.butter, 0.95);
    addFlower(g, 1.40, 0.42, -1.12, PAL.pink, 0.95);

    [Math.PI * 0.96, Math.PI * 1.94].forEach((la) => {
      const bg = new THREE.Group();
      bg.position.set(Math.cos(la) * 1.68, 0, Math.sin(la) * 1.68);
      const bPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.34, 10), clayMat(PAL.parkGreen, 0.86));
      bPost.position.y = 0.17;
      const bGlow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.048, 0.10, 10),
        new THREE.MeshStandardMaterial({ color: 0xFBECC4, emissive: 0xF0C264, emissiveIntensity: 0.62, roughness: 0.48 })
      );
      bGlow.position.y = 0.38;
      bGlow.userData.skipWhiteClay = true;
      const bHat = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.075, 10), brass);
      bHat.position.y = 0.46;
      bg.add(bPost, bGlow, bHat);
      g.add(bg);
    });

    // 碰撞点击盒（点圆台或点实体按钮台均可触发五选一）
    const hitMain = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 2.25, 16), new THREE.MeshBasicMaterial({ visible: false }));
    hitMain.position.set(0, 1.12, 0);
    hitMain.userData.entranceAction = 'starter_picker';
    const hitBtn = new THREE.Mesh(new THREE.BoxGeometry(0.90, 1.20, 0.90), new THREE.MeshBasicMaterial({ visible: false }));
    hitBtn.position.set(-1.52, 0.60, 0.96);
    hitBtn.userData.entranceAction = 'starter_picker';
    g.add(hitMain, hitBtn);
    this.clickables.push(hitMain, hitBtn);

    this.holoStage = {
      group: g,
      reticleDisc,
      holoRoot,
      ids,
      avatars,
      dotMats,
      activeIdx: 0,
      cycleTimer: 0,
      scanRingGroup,
      scanRingMat,
      scanHaloMat,
      orbitRingA,
      orbitRingB,
      beamMats,
      coreBeamMat,
      particles,
      holoButtonMesh,
      btnMat,
      burst: 0,
      btnPress: 0,
    };

    if (this.pendingStarterModels) {
      this.setHoloStarterModels(this.pendingStarterModels);
      this.pendingStarterModels = null;
    }

    return g;
  }

  // ==========================================================================
  // 5. 前场右中轴黄金导览点：第一视角清晰可读的「南门导览图腾」
  // ==========================================================================
  buildDirectionSign() {
    const g = new THREE.Group();
    g.name = 'DirectionSignpost10th';
    const brass = metalMat(PAL.brass, 0.46, 0.18);

    const baseStone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.16, 14), clayMat(PAL.stoneDark, 0.88));
    baseStone.position.y = 0.08;
    const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.12, 12), brass);
    baseCollar.position.y = 0.20;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.092, 2.51, 12), clayMat(PAL.wood, 0.86));
    post.position.y = 1.375;
    g.add(baseStone, baseCollar, post);

    const lowerY = 1.78, upperY = 2.29;
    [lowerY, upperY].forEach((ry) => {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 12), brass);
      ring.position.y = ry;
      g.add(ring);
    });

    this.signWeathervane = new THREE.Group();
    this.signWeathervane.position.y = 2.73;
    const wCap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), brass);
    const wBall = new THREE.Mesh(
      createSoccerBallGeometry(0.115),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 })
    );
    wBall.position.y = 0.16;
    const wBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.56, 8), brass);
    wBar.rotation.z = Math.PI / 2;
    wBar.position.y = 0.04;
    const wTip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 8), clayMat(PAL.red, 0.82));
    wTip.rotation.z = -Math.PI / 2;
    wTip.position.set(0.30, 0.04, 0);
    this.signWeathervane.add(wCap, wBall, wBar, wTip);
    g.add(this.signWeathervane);

    const makeArrow = (label, compactLabel, colHex, bgStr, fg, y, rotY) => {
      const ag = new THREE.Group();
      ag.position.y = y;
      ag.rotation.y = rotY;
      // 箭牌置于立柱外侧（内边从 x=0.10 起），彻底避免中央木柱遮挡文字
      const body = new THREE.Mesh(makeArrowBladeGeo(1.60, 0.41, 0.085, 0.19), clayMat(colHex, 0.74));
      body.position.x = 0.90;
      const lettering = (text, fs) => makeSignTex([text], {
        w: 1024, h: 238, bg: bgStr, fg, border: '#FFF9E7', fs, radius: 62,
      });
      const tex = lettering(label, 114);
      const f1 = new THREE.Mesh(
        new THREE.PlaneGeometry(1.39, 0.33),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, toneMapped: false })
      );
      f1.position.set(0.84, 0, 0.052);
      const f2 = f1.clone();
      f2.position.z = -0.052;
      f2.rotation.y = Math.PI;
      // 正背面共享材质。窄屏由箭头直接提示方向，把位置留给地名。
      let compactTex;
      ag.setCompact = compact => {
        if (compact) compactTex ??= lettering(compactLabel, 144);
        f1.material.map = compact ? compactTex : tex;
      };
      ag.add(body, f1, f2);
      return ag;
    };

    // 箭头朝向贴合第一视角正面可读性：上牌向右指前/星光广场，下牌向左指 2034 赛场
    this.signArrowTop = makeArrow('直行↑ 星光抽卡广场', '↑星光抽卡广场', 0xffda88, '#FFE1A0', '#573411', upperY, 0.24);
    this.signArrowBot = makeArrow('左转← 2034赛场', '←2034赛场', 0xa1dcc2, '#ABE1C9', '#164336', lowerY, Math.PI + 0.24);
    g.add(this.signArrowTop, this.signArrowBot);

    const discBracket = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.09, 8), brass);
    discBracket.rotation.x = Math.PI / 2;
    discBracket.position.set(0, 0.84, 0.09);
    g.add(discBracket);

    this.signDisc = new THREE.Group();
    this.signDisc.position.set(0, 0.84, 0.145);
    this.signDisc.rotation.y = -0.08;
    const discRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.028, 10, 24), brass);
    const discMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 20), clayMat(PAL.redSoft, 0.84));
    discMesh.rotation.x = Math.PI / 2;
    const discTex = makeSignTex(['南门', 'SOUTH GATE'], {
      w: 220, h: 220, bg: '#C94438', fg: '#F7F1E5', fg2: '#F0D088', border: '#DFAC46', fs: 54, fs2: 24, radius: 96,
    });
    const df1 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.46),
      new THREE.MeshBasicMaterial({ map: discTex, transparent: true, alphaTest: 0.05, toneMapped: false })
    );
    df1.position.z = 0.036;
    const df2 = df1.clone();
    df2.position.z = -0.036;
    df2.rotation.y = Math.PI;
    this.signDisc.add(discRim, discMesh, df1, df2);
    g.add(this.signDisc);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      addFlower(g, Math.cos(a) * 0.36, 0.10, Math.sin(a) * 0.36, [PAL.pink, PAL.butter, PAL.lilac, PAL.creamBright, PAL.redSoft][i]);
    }

    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.60, 2.65, 1.50), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, 1.32, 0);
    hit.userData.entranceAction = 'guide';
    g.add(hit);
    this.clickables.push(hit);
    return g;
  }

  // ==========================================================================
  // 6. 左前独立树荫休憩角（彻底离开票亭前缘，独立成景）
  // ==========================================================================
  buildCozyBenchNook() {
    const g = new THREE.Group();
    g.name = 'CozyBenchNook';
    const frameMat = clayMat(PAL.parkGreen, 0.86);
    const woodMat = clayMat(PAL.woodLight, 0.86);
    const brass = metalMat(PAL.brass, 0.46, 0.18);

    [-0.12, 0, 0.12].forEach((sz) => {
      const slat = new THREE.Mesh(roundedBoxGeo(1.16, 0.045, 0.105, 0.018), woodMat);
      slat.position.set(0, 0.33, sz);
      g.add(slat);
    });
    [0.46, 0.60].forEach((by, bi) => {
      const bSlat = new THREE.Mesh(roundedBoxGeo(1.16, 0.10, 0.045, 0.018), woodMat);
      bSlat.position.set(0, by, -0.17 - bi * 0.02);
      bSlat.rotation.x = -0.15;
      g.add(bSlat);
    });

    [-0.48, 0.48].forEach((bx) => {
      const legF = new THREE.Mesh(makeCapsuleGeo(0.032, 0.30, 5, 10), frameMat);
      legF.position.set(bx, 0.185, 0.13);
      const legB = new THREE.Mesh(makeCapsuleGeo(0.032, 0.56, 5, 10), frameMat);
      legB.position.set(bx, 0.34, -0.16);
      legB.rotation.x = -0.10;
      const arm = new THREE.Mesh(roundedBoxGeo(0.06, 0.045, 0.36, 0.018), frameMat);
      arm.position.set(bx, 0.46, 0.0);
      const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), brass);
      bolt.position.set(bx, 0.46, 0.17);
      g.add(legF, legB, arm, bolt);
    });

    // 红金队巾
    const scarfTop = new THREE.Mesh(roundedBoxGeo(0.32, 0.04, 0.28, 0.016), clayMat(PAL.red, 0.84));
    scarfTop.position.set(0.24, 0.37, 0.02);
    scarfTop.rotation.y = 0.22;
    const scarfStripe = new THREE.Mesh(roundedBoxGeo(0.33, 0.044, 0.065, 0.01), clayMat(PAL.gold, 0.84));
    scarfStripe.position.set(0.24, 0.372, 0.04);
    scarfStripe.rotation.y = 0.22;
    const scarfTail = new THREE.Mesh(roundedBoxGeo(0.16, 0.18, 0.04, 0.014), clayMat(PAL.red, 0.84));
    scarfTail.position.set(0.28, 0.27, 0.18);
    scarfTail.rotation.x = -0.15;
    g.add(scarfTop, scarfStripe, scarfTail);

    // 椅旁 32 面体黏土小足球
    const ball = new THREE.Mesh(
      createSoccerBallGeometry(0.165),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0 })
    );
    ball.position.set(-0.78, 0.165, 0.20);
    ball.rotation.set(0.4, 0.8, 0.2);
    g.add(ball);

    // 椅后配一棵蓬松圆润小树形成树荫小景
    const tree = buildClayTree(0.92);
    tree.position.set(-0.82, 0, -0.78);
    g.add(tree);

    return g;
  }

  // ==========================================================================
  // 7. 复古 10 号园灯（独立外围落位，绝不遮挡任何建筑）
  // ==========================================================================
  buildVintageLamp10(side = 1) {
    const lg = new THREE.Group();
    const greenMat = clayMat(PAL.parkGreen, 0.86);
    const brass = metalMat(PAL.brass, 0.46, 0.18);
    const iron = metalMat(PAL.iron, 0.50, 0.16);
    const warmMat = new THREE.MeshStandardMaterial({
      color: 0xFBECC4, emissive: 0xF0C264, emissiveIntensity: 0.58, roughness: 0.48,
    });

    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.16, 12), greenMat);
    base1.position.y = 0.08;
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.16, 12), brass);
    base2.position.y = 0.22;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.055, 1.92, 10), greenMat);
    pole.position.y = 1.22;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.016, 8, 14), brass);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 2.06;
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), warmMat);
    globe.position.y = 2.26;
    globe.userData.skipWhiteClay = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.13, 14), clayMat(PAL.creamBright, 0.84));
    cap.position.y = 2.42;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), brass);
    finial.position.y = 2.51;

    const arm = new THREE.Mesh(roundedBoxGeo(0.32, 0.032, 0.032, 0.012), iron);
    arm.position.set(-side * 0.16, 1.76, 0);
    const badgePivot = new THREE.Group();
    badgePivot.position.set(-side * 0.20, 1.74, 0);

    const bRing = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.008, 8, 12), brass);
    bRing.position.y = -0.02;
    const badgeBrass = new THREE.Mesh(roundedBoxGeo(0.30, 0.36, 0.034, 0.016), brass);
    badgeBrass.position.y = -0.22;
    const badgeTex = makeSignTex(['10'], {
      w: 128, h: 156, bg: '#F7F1E5', fg: '#C94438', border: '#2854A8', fs: 76, radius: 18,
    });
    const badgeMat = new THREE.MeshBasicMaterial({ map: badgeTex, toneMapped: false });
    const badgeF = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.30), badgeMat);
    badgeF.position.set(0, -0.22, 0.021);
    const badgeB = badgeF.clone();
    badgeB.position.z = -0.021;
    badgeB.rotation.y = Math.PI;
    badgePivot.add(bRing, badgeBrass, badgeF, badgeB);

    this.swayingCharms.push({ obj: badgePivot, phase: side > 0 ? 1.8 : 0.3, amp: 0.10 });
    lg.add(base1, base2, pole, collar, globe, cap, finial, arm, badgePivot);
    return lg;
  }

  async init() {
    this.root.add(makeCrayonPadSprite(6.4, '#EFE6D2', 121));
    this.portalArrow = makePortalArrow(1.25);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.4, 2.2, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.12;
    this.root.add(this.portalHit);

    const S = SCALE_SPEC.IMPORT_110_TO_125;
    const normalizedRoot = new THREE.Group();
    normalizedRoot.scale.setScalar(S);
    this.house.add(normalizedRoot);

    // Always available at the gate after beginner tutorial finishes.
    const pickSign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.30, 1.06),
      new THREE.MeshBasicMaterial({
        map: makeSignTex(['点此选人 / 换人'], {
          w: 720, h: 182, fs: 108, radius: 88, fg: '#174D38', bg: '#FFF4D6', border: '#528967',
        }),
        transparent: true, depthWrite: false, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -2,
      })
    );
    pickSign.name = 'EntranceSelectionSign';
    pickSign.rotation.x = -Math.PI / 2;
    pickSign.position.set(3.93, 0.055, 1.97);
    pickSign.renderOrder = 7;
    pickSign.userData.entranceAction = 'starter_picker';
    this.house.add(pickSign);
    this.clickables.push(pickSign);
    this.pickSign = pickSign;

    // 搭配地面铭牌风格的跳动小箭头（仅新手教程结束后展示）
    const arrowCanvas = document.createElement('canvas');
    arrowCanvas.width = 160; arrowCanvas.height = 160;
    const actx = arrowCanvas.getContext('2d');
    actx.lineJoin = 'round';
    actx.lineCap = 'round';
    // 柔和底部圆影增强立体悬浮感
    actx.fillStyle = 'rgba(23, 77, 56, 0.16)';
    actx.beginPath();
    actx.ellipse(80, 140, 26, 9, 0, 0, Math.PI * 2);
    actx.fill();
    // 奶油暖黄填充 + 鼠尾草绿描边胖箭头（朝下指向选人台/铭牌）
    const drawArrowPath = () => {
      actx.beginPath();
      actx.moveTo(62, 30);
      actx.lineTo(98, 30);
      actx.lineTo(98, 76);
      actx.lineTo(122, 76);
      actx.lineTo(80, 126);
      actx.lineTo(38, 76);
      actx.lineTo(62, 76);
      actx.closePath();
    };
    drawArrowPath();
    actx.fillStyle = '#FFF4D6';
    actx.strokeStyle = '#3F7657';
    actx.lineWidth = 14;
    actx.stroke();
    actx.fill();
    // 内侧暖金高光小倒三角
    actx.beginPath();
    actx.moveTo(72, 46);
    actx.lineTo(88, 46);
    actx.lineTo(88, 84);
    actx.lineTo(103, 84);
    actx.lineTo(80, 110);
    actx.lineTo(57, 84);
    actx.lineTo(72, 84);
    actx.closePath();
    actx.fillStyle = '#F2C95D';
    actx.fill();
    const arrowTex = new THREE.CanvasTexture(arrowCanvas);
    arrowTex.colorSpace = THREE.SRGBColorSpace;
    const pickArrow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: arrowTex, transparent: true, depthWrite: false, toneMapped: false })
    );
    const arrowBaseY = 2.13 * 0.88 * S + 0.32;
    this.pickArrowBaseY = arrowBaseY;
    pickArrow.name = 'EntranceSelectionArrow';
    pickArrow.position.set(3.80 * S, arrowBaseY, -0.15 * S);
    pickArrow.scale.set(0.76, 0.76, 1);
    pickArrow.renderOrder = 26;
    this.house.add(pickArrow);
    this.pickArrow = pickArrow;

    this._syncPickerHints = () => {
      const show = !this.pickerSignSuspended && !this.inTutorial;
      if (this.pickSign) this.pickSign.visible = show;
      if (this.pickArrow) this.pickArrow.visible = show;
      if (!show) {
        this.holoHovered = false;
        this.hoverGlow = 0;
      }
    };
    this.setPickerSign = (active) => {
      this.pickerSignSuspended = Boolean(active);
      this._syncPickerHints();
    };
    this.setTutorialMode = (active) => {
      const next = Boolean(active);
      if (this.inTutorial !== next) {
        this.inTutorial = next;
        this._syncPickerHints();
      }
    };
    this.setHoverObject = (hitObj) => {
      const active = !this.inTutorial && !this.pickerSignSuspended
        && hitObj?.userData?.entranceAction === 'starter_picker';
      this.holoHovered = Boolean(active);
    };
    this._syncPickerHints();

    const scanIdleTex = makeScanTex(false);
    const scanOkTex = makeScanTex(true);
    const ticketTex = makeTicketTex();
    const brass = metalMat(PAL.brass, 0.46, 0.18);

    // 1. 北侧中央：十周年欢迎拱门（z = -1.75，贴合南门广场 OBB 且留出充沛前场空间）
    const arch = this.buildWelcomeArch();
    arch.position.set(0, 0, -1.75);
    arch.scale.setScalar(0.86);
    arch.userData.growStep = 0;
    arch.userData.growMode = 'rise';
    normalizedRoot.add(arch);

    // 2. 拱门下方：宽通道双检票闸机（±1.18）+ 中央纪念花坛岛
    const tsL = this.buildTurnstile(-1, scanIdleTex, scanOkTex);
    tsL.position.set(-1.18, 0, -1.75);
    tsL.scale.setScalar(0.88);
    tsL.userData.growStep = 1;
    normalizedRoot.add(tsL);

    const tsR = this.buildTurnstile(1, scanIdleTex, scanOkTex);
    tsR.position.set(1.18, 0, -1.75);
    tsR.scale.setScalar(0.88);
    tsR.userData.growStep = 1;
    normalizedRoot.add(tsR);

    const centerPlanter = new THREE.Group();
    centerPlanter.position.set(0, 0, -1.75);
    centerPlanter.scale.setScalar(0.86);
    const pBase = new THREE.Mesh(roundedBoxGeo(0.70, 0.14, 0.98, 0.05), clayMat(PAL.stone, 0.88));
    pBase.position.y = 0.07;
    const pBox = new THREE.Mesh(roundedBoxGeo(0.60, 0.38, 0.86, 0.09), clayMat(PAL.woodLight, 0.86));
    pBox.position.y = 0.30;
    const pBushA = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), clayMat(PAL.leaf, 0.86));
    pBushA.scale.set(1.08, 0.86, 1.15);
    pBushA.position.set(0, 0.62, 0.12);
    const pBushB = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), clayMat(PAL.sage, 0.86));
    pBushB.position.set(0.03, 0.59, -0.22);
    const miniPinPole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 8), brass);
    miniPinPole.position.set(0, 0.82, -0.02);
    const miniPinCrest = build3DBrassCrest(0.115);
    miniPinCrest.position.set(0, 1.06, -0.02);
    centerPlanter.add(pBase, pBox, pBushA, pBushB, miniPinPole, miniPinCrest);
    addFlower(centerPlanter, -0.11, 0.81, 0.22, PAL.pink);
    addFlower(centerPlanter, 0.12, 0.78, 0.04, PAL.butter);
    centerPlanter.userData.growStep = 1;
    normalizedRoot.add(centerPlanter);

    // 3. 左翼独立岛：复古手账十周年领票签到亭
    const kiosk = this.buildCheckInKiosk(ticketTex);
    kiosk.position.set(-3.25, 0, 0.05);
    kiosk.rotation.y = 0.36;
    kiosk.scale.setScalar(0.86);
    kiosk.userData.growStep = 2;
    kiosk.userData.growMode = 'pop';
    normalizedRoot.add(kiosk);

    // 4. 左前独立树荫休憩角（与票亭柜台舒朗分离）
    const benchNook = this.buildCozyBenchNook();
    benchNook.position.set(-3.35, 0, 1.65);
    benchNook.rotation.y = 0.56;
    benchNook.scale.setScalar(0.84);
    benchNook.userData.growStep = 3;
    benchNook.userData.growMode = 'pop';
    normalizedRoot.add(benchNook);

    // 5. 右翼独立岛：全息 5 角色自动轮播换装台（实机 5 模型半透明轮播替换提示，外移避开前场路牌）
    const holoStage = this.buildAvatarHoloStage();
    holoStage.position.set(3.80, 0, -0.15);
    holoStage.rotation.y = -0.42;
    holoStage.scale.setScalar(0.88);
    holoStage.userData.growStep = 2;
    holoStage.userData.growMode = 'pop';
    normalizedRoot.add(holoStage);

    // 6. 前场右中轴黄金位：南门导览图腾（立于路口右缘，不遮挡后方全息选人台）
    const dirSign = this.buildDirectionSign();
    dirSign.position.set(1.80, 0, 1.55);
    dirSign.rotation.y = -0.26;
    dirSign.scale.setScalar(0.84);
    dirSign.userData.growStep = 2;
    dirSign.userData.growMode = 'rise';
    normalizedRoot.add(dirSign);

    // 7. 拱门外侧舒朗矮围栏花箱 + 蓬松树簇（自然围合出主题乐园大前场）
    const hedgePostGeo = new THREE.CylinderGeometry(0.052, 0.058, 0.46, 10);
    const hedgePostCapGeo = new THREE.SphereGeometry(0.064, 10, 8);
    const makeWingFenceHedge = (len = 1.10) => {
      const hg = new THREE.Group();
      const box = new THREE.Mesh(roundedBoxGeo(len, 0.34, 0.46, 0.08), clayMat(PAL.woodLight, 0.86));
      box.position.y = 0.17;
      hg.add(box);
      [-len * 0.45, 0, len * 0.45].forEach((px) => {
        const p = new THREE.Mesh(hedgePostGeo, clayMat(PAL.creamBright, 0.85));
        p.position.set(px, 0.23, 0.25);
        const cap = new THREE.Mesh(hedgePostCapGeo, brass);
        cap.position.set(px, 0.48, 0.25);
        hg.add(p, cap);
      });
      const rail = new THREE.Mesh(roundedBoxGeo(len * 0.96, 0.06, 0.06, 0.02), clayMat(PAL.creamBright, 0.85));
      rail.position.set(0, 0.32, 0.25);
      hg.add(rail);
      [[-0.28, 0.44, 0.02, 0.24], [0.04, 0.50, -0.04, 0.28], [0.34, 0.42, 0.06, 0.21]].forEach(([fx, fy, fz, fr], fi) => {
        const b = new THREE.Mesh(new THREE.SphereGeometry(fr, 10, 8), clayMat(fi % 2 ? PAL.sage : PAL.leaf, 0.86));
        b.position.set(fx, fy, fz);
        hg.add(b);
      });
      addFlower(hg, -0.20, 0.68, 0.08, PAL.pink);
      addFlower(hg, 0.16, 0.72, -0.02, PAL.butter);
      return hg;
    };

    [[-2.85, -1.75, 0.14], [2.85, -1.75, -0.14]].forEach(([hx, hz, rot]) => {
      const fh = makeWingFenceHedge(0.95);
      fh.position.set(hx, 0, hz);
      fh.rotation.y = rot;
      fh.userData.growStep = 2;
      fh.userData.growMode = 'pop';
      normalizedRoot.add(fh);
    });

    // 两侧后景蓬松黏土树簇
    const backTrees = [
      [-3.95, -2.15, 0.96],
      [ 3.95, -2.15, 0.94],
    ].map(([tx, tz, ts]) => {
      const tr = buildClayTree(ts);
      tr.position.set(tx, 0, tz);
      tr.userData.growStep = 3;
      tr.userData.growMode = 'pop';
      normalizedRoot.add(tr);
      return tr;
    });

    // 8. 外围左右对称 10 号园灯 + 高空庆典彩旗
    const wingLamps = [
      { x: -4.05, z: 0.95, side: -1 },
      { x:  4.05, z: 0.95, side:  1 },
    ].map((lp) => {
      const lamp = this.buildVintageLamp10(lp.side);
      lamp.position.set(lp.x, 0, lp.z);
      lamp.scale.setScalar(0.90);
      lamp.userData.growStep = 3;
      lamp.userData.growMode = 'rise';
      normalizedRoot.add(lamp);
      return lamp;
    });

    const flagShape = new THREE.Shape();
    flagShape.moveTo(-0.09, 0);
    flagShape.lineTo(0.09, 0);
    flagShape.lineTo(0, -0.20);
    flagShape.closePath();
    const wingFlagGeo = new THREE.ShapeGeometry(flagShape);
    const wingFlagCols = [PAL.red, PAL.gold, PAL.cobaltMid, PAL.creamBright];
    const beadGeo = new THREE.SphereGeometry(0.032, 8, 6);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0xFBECC4, emissive: 0xF0C264, emissiveIntensity: 0.56, roughness: 0.5,
    });

    [
      [new THREE.Vector3(-2.65, 2.25, -1.75), new THREE.Vector3(-4.05, 1.98, 0.95)],
      [new THREE.Vector3( 2.65, 2.25, -1.75), new THREE.Vector3( 4.05, 1.98, 0.95)],
    ].forEach(([pA, pB], bi) => {
      const bg = new THREE.Group();
      const mid = new THREE.Vector3().lerpVectors(pA, pB, 0.5);
      mid.y -= 0.34;
      const curve = new THREE.CatmullRomCurve3([pA, mid, pB]);
      bg.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.012, 6, false), clayMat(PAL.cream, 0.86)));
      for (let i = 0; i < 8; i++) {
        const pt = curve.getPoint((i + 0.5) / 8);
        const fl = new THREE.Mesh(
          wingFlagGeo,
          new THREE.MeshStandardMaterial({ color: wingFlagCols[(i + bi) % wingFlagCols.length], roughness: 0.82, side: THREE.DoubleSide })
        );
        fl.position.copy(pt);
        fl.rotation.y = Math.atan2(pB.x - pA.x, pB.z - pA.z) + Math.PI * 0.5;
        bg.add(fl);
        this.wavingBunting.push({ mesh: fl, phase: i * 0.62 + bi });

        if (i % 2 === 1) {
          const bead = new THREE.Mesh(beadGeo, beadMat);
          bead.position.copy(curve.getPoint(i / 8));
          bead.position.y -= 0.026;
          bead.userData.skipWhiteClay = true;
          bead.castShadow = false;
          bg.add(bead);
        }
      }
      bg.userData.growStep = 3;
      bg.userData.growMode = 'pop';
      normalizedRoot.add(bg);
      this.detailParts.push(bg);
    });

    this.detailParts.push(tsL, tsR, centerPlanter, dirSign, ...wingLamps);
    this.overviewHideParts = [kiosk, benchNook];

    registerGrowSteps(this.anim, normalizedRoot, { stepInterval: 0.10, landmarkMaxStep: 1 });

    // 9. 注册入口子组件到 F2 Studio 可独立选中与拖拽列表（复用 sceneryProps 通道，坐标自动换算）
    this.root.updateMatrixWorld(true);
    const wpTmp = new THREE.Vector3();
    const lpTmp = new THREE.Vector3();
    const exposeSubProp = (id, title, group, colliderIndices = []) => {
      if (!group) return;
      const animPart = this.anim?.parts?.find((p) => p.obj === group);
      group.getWorldPosition(wpTmp);
      const initX = Math.round(wpTmp.x * 100) / 100;
      const initZ = Math.round(wpTmp.z * 100) / 100;
      const initRotDeg = Math.round(THREE.MathUtils.radToDeg(-(this.rotY + group.rotation.y)) * 10) / 10;
      const baseLocalScale = animPart ? (animPart.restScale.x || 1) : (group.scale.x || 1);
      const baseLocalRotY = group.rotation.y || 0;
      const baseLocalX = animPart ? animPart.restPos.x : group.position.x;
      const baseLocalY = animPart ? animPart.restPos.y : group.position.y;
      const baseLocalZ = animPart ? animPart.restPos.z : group.position.z;
      const linkedColliders = colliderIndices
        .map((idx) => this.colliders[idx])
        .filter(Boolean)
        .map((col) => ({
          col,
          offLx: col.lx - baseLocalX * S,
          offLz: col.lz - baseLocalZ * S,
          baseR: col.baseR ?? col.r,
        }));
      const ref = { cat: 'sceneryProps', id };
      group.traverse((o) => { o.userData.studioRef = ref; });

      const subRecord = {
        id,
        title,
        group,
        hidden: false,
        initX,
        initZ,
        initRotDeg,
        initScale: 1.0,
        syncTransform: null,
      };
      const syncTransform = (item) => {
        this.root.updateMatrixWorld(true);
        lpTmp.set(item.x ?? initX, 0, item.z ?? initZ);
        normalizedRoot.worldToLocal(lpTmp);
        group.position.set(lpTmp.x, baseLocalY, lpTmp.z);
        const targetRotY = THREE.MathUtils.degToRad(-(item.rotDeg ?? initRotDeg)) - this.rotY;
        group.rotation.y = targetRotY;
        const scMul = item.scale ?? 1.0;
        const hidden = Boolean(item.hidden);
        subRecord.hidden = hidden;
        group.userData.studioHidden = hidden;

        if (animPart) {
          animPart.restPos.set(lpTmp.x, baseLocalY, lpTmp.z);
          animPart.restScale.setScalar(baseLocalScale * scMul);
        }

        if (this.state !== 'dormant' || !animPart || animPart.isLandmark) {
          group.scale.setScalar(baseLocalScale * scMul);
          group.visible = !hidden;
        } else if (hidden) {
          group.visible = false;
        }

        if (linkedColliders.length > 0) {
          const dRot = targetRotY - baseLocalRotY;
          const cosR = Math.cos(dRot);
          const sinR = Math.sin(dRot);
          linkedColliders.forEach(({ col, offLx, offLz, baseR }) => {
            const rx = (offLx * cosR + offLz * sinR) * scMul;
            const rz = (-offLx * sinR + offLz * cosR) * scMul;
            col.lx = lpTmp.x * S + rx;
            col.lz = lpTmp.z * S + rz;
            col.r = baseR * scMul;
          });
          this.syncColliders(this.state === 'building' || this.state === 'ready');
        }
      };

      subRecord.syncTransform = syncTransform;
      this.studioSubProps.push(subRecord);
    };

    exposeSubProp('entrance_arch', '入园 · 欢迎拱门', arch, [0, 1]);
    exposeSubProp('entrance_kiosk', '入园 · 领票签到亭', kiosk, [2]);
    exposeSubProp('entrance_bench', '入园 · 树荫长椅角', benchNook, [3]);
    exposeSubProp('entrance_holo', '入园 · 全息换装台', holoStage, [4]);
    exposeSubProp('entrance_sign', '入园 · 南门导览牌', dirSign, [5]);
    exposeSubProp('entrance_lamp_l', '入园 · 左侧10号园灯', wingLamps[0]);
    exposeSubProp('entrance_lamp_r', '入园 · 右侧10号园灯', wingLamps[1]);
    exposeSubProp('entrance_tree_l', '入园 · 左侧黏土树', backTrees[0]);
    exposeSubProp('entrance_tree_r', '入园 · 右侧黏土树', backTrees[1]);

    this.loadRealStarterHolograms();
  }

  /** 异步加载 5 个实机小将 GLB，热替换全息台占位模型以半透明形态自动轮播提示换人 */
  async loadRealStarterHolograms() {
    const loader = new GLTFLoader();
    const defs = [
      { id: 'lyu',       url: './models/lyu.glb' },
      { id: 'lion',      url: './models/brava-lion.glb' },
      { id: 'rabbit',    url: './models/brava-rabbit.glb' },
      { id: 'mouse',     url: './models/miaomiao-mouse.glb' },
      { id: 'player_v2', url: './models/player-v2.glb' },
    ];
    try {
      const results = await Promise.all(
        defs.map(async (d) => {
          try {
            const gltf = await loader.loadAsync(d.url);
            const obj = gltf?.scene || gltf?.scenes?.[0];
            return obj ? { id: d.id, object3D: obj } : null;
          } catch (_) {
            return null;
          }
        })
      );
      const valid = results.filter(Boolean);
      if (valid.length > 0) {
        this.setHoloStarterModels(valid);
      }
    } catch (_) {}
  }

  triggerBuild() {
    this.anim.triggerBuild(() => sfx.rise?.());
  }

  triggerCollapse() {}

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.state = 'dormant';
    this.triggerBuild();
  }

  forceBuilt() {
    this.anim.forceBuilt();
  }

  handleClick(obj) {
    if (this.state === 'dormant') {
      this.triggerBuild();
      return true;
    }
    const act = obj?.userData?.entranceAction;
    if (act === 'turnstile') {
      obj.userData.turnstileRef?.triggerOpen?.();
      this.turnstiles.forEach((t) => t.triggerOpen());
      return true;
    }
    if (act === 'starter_picker') {
      if (this.holoStage) {
        this.holoStage.burst = 1.0;
        this.holoStage.btnPress = 1.0;
      }
      sfx.chime?.();
      sfx.boing?.(2);
      this.onOpenStarterPicker?.();
      return true;
    }
    if (act === 'checkin') {
      sfx.pop?.(2);
      const alreadyCheckedIn = Boolean(playerStore.profile?.rewardGrants?.includes('exp_entrance_checkin'));
      playerStore.ensureSerialNumber().then((serial) => {
        if (this.serialPlateFace) {
          this.serialPlateFace.material.map = makeSignTex([serial], {
            w: 384, h: 112, bg: '#F7F1E5', fg: '#C94438', border: '#E6A83A', fs: 54, radius: 16,
          });
          this.serialPlateFace.material.needsUpdate = true;
        }
        const dialogue = getStoryDialogueUI();
        const showTicketModal = typeof this.onOpenTicket === 'function'
          ? () => {
              dialogue.hideDialogue({ silent: true });
              this.onOpenTicket(serial, showAfterTicket);
            }
          : null;
        const showAfterTicket = () => {
          dialogue.showDialogue({
            speaker: '十周年南门票亭',
            html: `票根已收好 <span class="hl">${serial}</span>，点票亭随时可看可分享。<br/>穿过检票闸机，去星光抽卡广场逛逛吧！`,
            hint: '',
            buttons: [
              ...(showTicketModal ? [{ label: '再次查看票根', kind: 'gold', onClick: showTicketModal }] : []),
              { label: '继续探索乐园', kind: 'primary', onClick: () => dialogue.hideDialogue() },
            ],
          });
        };
        if (showTicketModal) {
          dialogue.showDialogue({
            speaker: '十周年南门票亭',
            html: alreadyCheckedIn
              ? `欢迎回到南门票亭！你的专属编号是 <span class="hl">${serial}</span>。<br/>要打开入园票根查看保存，还是继续探索乐园？`
              : `叮铃！签到盖章完成，已签发专属编号 <span class="hl">${serial}</span>。<br/>点击下方即可领取并分享你的专属入园票根！`,
            hint: '',
            buttons: [
              { label: alreadyCheckedIn ? '查看专属票根' : '领取专属票根', kind: 'primary', onClick: showTicketModal },
              { label: '继续探索乐园', kind: 'ghost', onClick: () => dialogue.hideDialogue() },
            ],
          });
        } else {
          dialogue.showDialogue({
            speaker: '十周年南门票亭',
            html: `叮铃！签到盖章完成！你的专属十周年纪念编号为 <span class="hl">${serial}</span>。<br/>前方穿过双检票闸机即可直达星光抽卡广场，畅游全园主题板块！`,
            hint: '点击继续游园 ▼',
          });
        }
      });
      return true;
    }
    if (act === 'guide') {
      this.signWobble.v += 4.6;
      sfx.pop?.(2);
      getStoryDialogueUI().showDialogue({
        speaker: '南门导览员 · 十周年探索乐园',
        speakerColor: '#D63A2F',
        html: '欢迎来到<b>中国足球小将十周年探索乐园</b>！<br/>直行穿过拱门进入<b>星光广场</b>可射门抽真球星卡；右侧<b>全息换装台</b>支持五位小将自动预览与随时换装；左转通往<b>2034 成长看台</b>！',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    return false;
  }

  update(dt, activeChar = null) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    this.syncColliders(this.state === 'building' || this.state === 'ready');
    this.anim.step(dt, (i) => sfx.pop?.(i));

    if (this.archBulbA && this.archBulbB) {
      const k = (Math.sin(this.time * 2.8) + 1) * 0.5;
      this.archBulbA.emissiveIntensity = 0.35 + k * 0.45;
      this.archBulbB.emissiveIntensity = 0.80 - k * 0.45;
    }
    if (this.archStar) {
      this.archStar.rotation.y = Math.sin(this.time * 1.15) * 0.38;
    }
    if (this.ticketStrip) {
      this.ticketStrip.rotation.x = -0.82 + Math.sin(this.time * 3.2) * 0.09;
    }
    if (this.wavingBunting?.length) {
      for (const wb of this.wavingBunting) {
        wb.mesh.rotation.x = Math.sin(this.time * 3.5 + wb.phase) * 0.22;
      }
    }
    if (this.swayingCharms?.length) {
      for (const ch of this.swayingCharms) {
        ch.obj.rotation.z = Math.sin(this.time * 2.1 + ch.phase) * ch.amp;
        ch.obj.rotation.x = Math.cos(this.time * 1.7 + ch.phase) * ch.amp * 0.45;
      }
    }

    const wobA = springStep(this.signWobble, 0, 90, 4.2, dt);
    const compactSigns = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight * 1.47) < 690;
    if (this.signArrowTop && this.compactSigns !== compactSigns) {
      this.compactSigns = compactSigns;
      this.signArrowTop.setCompact(compactSigns);
      this.signArrowBot.setCompact(compactSigns);
    }
    if (this.signArrowTop) this.signArrowTop.rotation.z = wobA * 0.14;
    if (this.signArrowBot) this.signArrowBot.rotation.z = -wobA * 0.11;
    if (this.signDisc) this.signDisc.rotation.y = -0.08 + wobA * 0.35;
    if (this.signWeathervane) this.signWeathervane.rotation.y += dt * (0.55 + Math.abs(wobA) * 3.2);

    // 全息 5 角色自动播放轮播 + 半透明呼吸 + 粒子扫描穿身 + 悬停高亮（教程态禁用）
    const glowTarget = (!this.inTutorial && !this.pickerSignSuspended && this.holoHovered) ? 1 : 0;
    this.hoverGlow += (glowTarget - this.hoverGlow) * Math.min(1, dt * 9);
    const hg = this.hoverGlow;
    if (this.pickArrow && this.pickArrow.visible) {
      const bob = Math.sin(this.time * 4.4);
      this.pickArrow.position.y = (this.pickArrowBaseY ?? 2.45) + bob * 0.08 + hg * 0.05;
      const sx = 0.76 + (bob < -0.5 ? (-0.5 - bob) * 0.10 : 0) + hg * 0.08;
      const sy = 0.76 - (bob < -0.5 ? (-0.5 - bob) * 0.08 : 0) + hg * 0.08;
      this.pickArrow.scale.set(sx, sy, 1);
    }
    if (this.pickSign && this.pickSign.visible) {
      const signScale = 1 + hg * 0.05;
      this.pickSign.scale.set(signScale, signScale, 1);
    }

    if (this.holoStage) {
      const hs = this.holoStage;
      hs.reticleDisc.rotation.z += dt * (0.42 + hg * 0.75);
      hs.orbitRingA.rotation.z += dt * (0.92 + hg * 0.65);
      hs.orbitRingB.rotation.z -= dt * (1.15 + hg * 0.65);

      hs.holoRoot.rotation.y += dt * (0.76 + hs.burst * 3.2 + hg * 0.55);
      hs.holoRoot.position.y = 0.56 + Math.sin(this.time * 2.4) * 0.04 + hg * 0.06;

      // 每 3.2 秒随扫描光环自动切换下一位角色（兼容占位低模与接入后的 5 个实机 GLB）
      hs.cycleTimer += dt;
      const cycleDur = 3.2;
      const phase = (hs.cycleTimer % cycleDur) / cycleDur;
      const scanWave = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
      hs.scanRingGroup.position.y = 0.58 + scanWave * 1.28;
      const ringScale = 0.92 + Math.sin(phase * Math.PI) * 0.16 + hs.burst * 0.18 + hg * 0.08;
      hs.scanRingGroup.scale.set(ringScale, 1, ringScale);

      if (hs.cycleTimer >= cycleDur && hs.avatars.length > 0) {
        hs.cycleTimer -= cycleDur;
        hs.activeIdx = (hs.activeIdx + 1) % hs.avatars.length;
        hs.avatars.forEach((av, i) => { av.visible = i === hs.activeIdx; });
        hs.burst = Math.max(hs.burst, 0.65);
        this._syncHoloDots();
      }

      // 切换瞬间全息透明闪烁与果冻弹性缩放 + 悬停微放大高亮
      hs.burst = Math.max(0, hs.burst - dt * 1.9);
      const morphPulse = (1 + Math.sin(hs.burst * Math.PI) * 0.14) * (1 + hg * 0.08);
      hs.holoRoot.scale.set(morphPulse, (1 + hg * 0.08) / Math.sqrt(1 + Math.sin(hs.burst * Math.PI) * 0.14), morphPulse);

      const curAv = hs.avatars[hs.activeIdx];
      if (curAv?.userData?._holoMaterials) {
        const shimmer = 0.72 + Math.sin(this.time * 4.5) * 0.06 + hs.burst * 0.18 + hg * 0.22;
        const glowEm = 0.22 + hs.burst * 0.35 + hg * 0.62;
        for (const hm of curAv.userData._holoMaterials) {
          hm.opacity = Math.min(0.98, shimmer);
          if ('emissiveIntensity' in hm) hm.emissiveIntensity = glowEm;
        }
      }

      if (hs.scanRingMat) hs.scanRingMat.opacity = Math.min(1, 0.90 + hg * 0.10);
      if (hs.scanHaloMat) hs.scanHaloMat.opacity = Math.min(0.85, 0.36 + hg * 0.28);
      hs.coreBeamMat.opacity = 0.055 + Math.sin(this.time * 2.6) * 0.015 + hs.burst * 0.10 + hg * 0.11;
      for (const bm of hs.beamMats) {
        bm.opacity = 0.065 + Math.sin(this.time * 3.1) * 0.015 + hs.burst * 0.10 + hg * 0.12;
      }

      for (const p of hs.particles) {
        p.y += dt * (p.speed + hs.burst * 0.9 + hg * 0.45);
        p.ang += dt * p.spin;
        if (p.y > 2.08) p.y = 0.56;
        const life = (p.y - 0.56) / 1.52;
        const rNow = p.rad * (1.0 - life * 0.18);
        p.mesh.position.set(Math.cos(p.ang) * rNow, p.y, Math.sin(p.ang) * rNow);
        p.mesh.rotation.y += dt * 2.4;
        p.mat.opacity = Math.min(1, Math.sin(life * Math.PI) * (0.82 + hs.burst * 0.18 + hg * 0.18));
      }

      hs.btnPress = Math.max(0, hs.btnPress - dt * 3.2);
      hs.holoButtonMesh.position.y = 0.095 - Math.sin(hs.btnPress * Math.PI) * 0.036;
      hs.btnMat.emissiveIntensity = 0.24 + (Math.sin(this.time * 3.4) * 0.5 + 0.5) * 0.30 + hs.burst * 0.42 + hg * 0.48;
    }

    // 角色靠近双检票闸机自动感应开闸
    if (activeChar?.position && this.state === 'ready') {
      const gateCenter = this.localToWorld(0, 0, -1.75 * SCALE_SPEC.IMPORT_110_TO_125);
      if (Math.hypot(activeChar.position.x - gateCenter.x, activeChar.position.z - gateCenter.z) < 2.65) {
        this.turnstiles.forEach((t) => {
          if (!t.open) t.triggerOpen();
          else t.timer = Math.max(t.timer, 1.2);
        });
      }
    }

    for (const ts of this.turnstiles) {
      if (ts.open) {
        ts.timer -= dt;
        if (ts.timer <= 0) {
          ts.open = false;
          ts.scrMat.map = ts.scanIdleTex;
          ts.scrMat.needsUpdate = true;
        }
      }
      ts.armPivot.rotation.z = springStep(ts.ang, ts.open ? ts.side * 1.36 : 0, 165, 8.5, dt);
      ts.starMat.emissiveIntensity += ((ts.open ? 1.05 : 0.12) - ts.starMat.emissiveIntensity) * Math.min(1, dt * 8);
      if (ts.ringMat) {
        ts.ringMat.emissiveIntensity += ((ts.open ? 0.95 : 0.22) - ts.ringMat.emissiveIntensity) * Math.min(1, dt * 8);
      }
      ts.pop = Math.max(0, ts.pop - dt * 2.2);
      ts.star.scale.setScalar(1 + Math.sin(ts.pop * Math.PI * 3) * ts.pop * 0.42);
      ts.star.rotation.y += dt * (ts.open ? 4.8 : 0.65);
    }

    return null;
  }

  setDetailLevel(factor = 1) {
    const f = THREE.MathUtils.clamp(factor, 0, 1);
    this.detailFactor = f;
    const show = f > 0.05;
    if (this.detailParts) {
      for (const part of this.detailParts) {
        if (!part) continue;
        const studioItem = this.studioSubProps?.find((s) => s.group === part);
        if (part.userData?.studioHidden || studioItem?.hidden) {
          part.visible = false;
          continue;
        }
        // 大角度下保留闸机、喷泉与路牌等核心入园设施，避免拱门下空洞
        part.visible = true;
      }
    }
    const showKiosk = f > 0.25;
    if (this.overviewHideParts) {
      for (const part of this.overviewHideParts) {
        if (!part) continue;
        const studioItem = this.studioSubProps?.find((s) => s.group === part);
        part.visible = !(part.userData?.studioHidden || studioItem?.hidden) && showKiosk;
      }
    }
    if (this.swayingCharms) {
      for (const ch of this.swayingCharms) {
        if (ch?.obj) ch.obj.visible = show;
      }
    }
    if (this.holoStage) {
      const hs = this.holoStage;
      if (hs.scanRingGroup) hs.scanRingGroup.visible = true;
      if (hs.orbitRingA) hs.orbitRingA.visible = true;
      if (hs.orbitRingB) hs.orbitRingB.visible = true;
      if (hs.holoRoot) hs.holoRoot.visible = true;
      if (hs.particles) hs.particles.forEach((p) => { if (p?.mesh) p.mesh.visible = show; });
    }
  }
}
