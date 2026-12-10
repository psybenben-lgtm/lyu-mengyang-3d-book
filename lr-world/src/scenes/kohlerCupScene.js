// ============================================================================
// kohlerCupScene.js —— 「2020 科勒全国青少年足球挑战赛总决赛」场景卡槽
//
// 史实依据：2020-10-23~25 上海市民体育公园足球公园；主题「敢梦敢创，"袖"出未来」；
//           决赛中国足球小将 2:0 战胜壹天勇士联盟，夺得全国总冠军。
//
// 【接入步骤 · 共 6 处改动，全部在 lr-world/src/main.js】
//
// ① 顶部 import 区新增一行：
//      import { KohlerCupScene } from './kohlerCupScene.js';
//
// ② 在 viennaScene 创建之后新增：
//      const kohlerCfg = manifest.stages.find(s => s.id === 'kohler_cup');
//      const kohlerScene = new KohlerCupScene(scene, world, kohlerCfg.x, kohlerCfg.z, {
//        playerStore,
//        onUnlock: () => bagUI?.refreshBagIcon(),
//      });
//      kohlerScene.rotY = THREE.MathUtils.degToRad(-(kohlerCfg.rotDeg || 0));
//      kohlerScene.root.rotation.y = kohlerScene.rotY;
//      kohlerScene.scale = kohlerCfg.scale ?? 1.0;
//      kohlerScene.house.scale.setScalar(kohlerScene.scale);
//      kohlerScene.buildSpeed = kohlerCfg.buildSpeed ?? 1.0;
//
// ③ 白名单加上 'kohler_cup'。
//
// ④ 在 annivStages 声明之后新增一行：
//      annivStages.push({ cfg: kohlerCfg, inst: kohlerScene });
//
// ⑤ 镜头块新增一支（else if (overviewMode) 之前）：
//      } else if (kohlerScene.shot) {
//        const sc = kohlerScene.shot;
//        camRig.goalPitch = sc.pitchDeg; camRig.goalYaw = sc.yawDeg; camRig.goalZoom = sc.zoom;
//        camRig.goalTarget.copy(sc.target); damp = sc.damp || 3.0;
//      }
//
// ⑥ 通用更新循环需已改为 inst.update(dt, activeChar)（tsinghua 场景接入时已改）。
//
// 【bookManifest.js → DEFAULT_MANIFEST.stages 数组，粘贴这一块】
//      {
//        id: 'kohler_cup',
//        title: '东北 · 2020 科勒全国青少年足球挑战赛总决赛（全国总冠军）',
//        x: 26.0,
//        z: -13.0,
//        rotDeg: 5.0,
//        scale: 1.0,
//        triggerRadius: 4.4,
//        focusRadius: 5.6,
//        collapseRadius: 7.8,
//        collapsible: true,
//        buildSpeed: 1.0,
//        cam: { pitchDeg: 43, yawDeg: -28, zoom: 1.08, blend: 0.62 },
//      },
//
// 【需要部署的资源】
//      lr-world/public/photos/kohler_banner.jpg   （赛事横幅，960×408）
// ============================================================================

import * as THREE from 'three';
import {
  crayonShadowTexture, downArrowTexture, blobShadowTexture, canvasTexture,
  crayonGrain, roughLine, subdivide, crayonText, rng, FONT,
} from '../textures.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

const D = {
  FONT, rng, crayonGrain, roughLine, subdivide, crayonText,
  canvasTexture, crayonShadowTexture, downArrowTexture, blobShadowTexture, sfx,
  PHOTO_BASE: './photos/',
  loadImage: (url) => new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('图片加载失败：' + url));
    img.src = url;
  }),
  dialogue: {
    showDialogue: (o) => getStoryDialogueUI().showDialogue(o),
    hideDialogue: (o) => getStoryDialogueUI().hideDialogue(o),
    isOpen: () => getStoryDialogueUI().isOpen(),
  },
};

// ============================================================================
// 2020 科勒全国青少年足球挑战赛总决赛 —— 2.5D 方格手账立体书场景卡槽
//
// 史实依据（2020-10 公开报道）：
//   8月29日深圳开幕，历时2个月、6个城市、40支U10球队、600余位球员；
//   10月23–25日总决赛于上海市民体育公园足球公园举行，10支队伍进入总决赛；
//   赛事主题「敢梦敢创，"袖"出未来」/ BE BOLD, DARE TO PLAY.
//   决赛：中国足球小将 2:0 战胜壹天勇士联盟，夺得 2020 年科勒全国青少年足球挑战赛全国总冠军；
//   季军：太仓百川源源 4:1 湖南常德石门五小；朱广沪、刘越到场。
//
// 摆件：绿茵地台 + 冠军领奖台与冠军奖杯 + 比分牌（2:0）+ 赛场球门 + 3 枚奖牌 + 科勒赛事背景立牌
//
// 入场镜头：镜头聚焦奖杯，奖杯缓缓升起，金光淡开
//
// 交互：
//   1. 点击比分牌 → 两次进球动画（足球飞入球门 + 球网抖动），比分由 0:0 翻到 1:0 再到 2:0 并点亮
//   2. 点击奖杯 → 奖杯旋转，响起夺冠欢呼音效
//   3. 点击奖牌 → 3 枚奖牌依次浮动亮起
//   4. 点击背景立牌 → 立牌上方浮现 slogan，并在最下方单开对话框更清晰地显示
//   四项全部体验完 → 解锁本场景藏品「科勒挑战赛总冠军纪念徽章」
//
// 尺寸校准：与主程 ItalyFlipScene 同一基准（scene scale 1.0，主角 1.25m）。
// ============================================================================

const SLOGAN = '全力攻坚，拿下总冠军';

const PAL = {
  grass: 0x8FCB9B,
  grassDeep: 0x7DBE8B,
  line: 0xFFFDF6,
  podium: 0xFBF6EA,
  podiumEdge: 0xE9B84E,
  gold: 0xE9B84E,
  goldDeep: 0xC9922E,
  white: 0xFCFAF5,
  net: 0xFFFFFF,
  boardBody: 0x3E4A68,
  boardFace: 0xFFFDF6,
  wood: 0xB27C4C,
  ribbon: 0xD9483B,
  ball: 0xFCFAF5,
};

// 全部 3D 材质统一走哑光黏土/软胶铁律（roughness 0.80~0.86 / metalness 0.0）
function clay(hex, rough = 0.84, lift = 0.08) {
  const m = new THREE.MeshStandardMaterial({
    color: hex,
    roughness: Math.min(0.86, Math.max(0.80, rough)),
    metalness: 0.0,
  });
  if (lift > 0) { m.emissive = new THREE.Color(hex); m.emissiveIntensity = lift; }
  return m;
}

// ------------------------------ 缓动 ------------------------------
function clamp01(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }
function easeOutBack(x) { const c1 = 1.85, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
function easeInOutCubic(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
function easeOutElastic(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return Math.pow(2, -9 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
}
function easeOutBounce(x) {
  const n1 = 7.5625, d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}

// ------------------------------ 圆角几何体 ------------------------------
// 圆角盒：输出尺寸严格等于 (w, h, d)。ExtrudeGeometry 的 bevelSize 会把轮廓外扩 rad，
// 因此内部轮廓需先内缩 rad（lockerScene / italyFlipScene 的同名工具存在此偏差）。
function roundedBoxGeo(w, h, d, r = 0.05) {
  const rad = Math.max(0.001, Math.min(r, w * 0.25, h * 0.25, d * 0.42));
  const W = w - rad * 2, H = h - rad * 2;
  const shape = new THREE.Shape();
  const x = -W / 2 + rad, y = -H / 2 + rad;
  const iw = Math.max(0.0005, W - rad * 2), ih = Math.max(0.0005, H - rad * 2);
  shape.moveTo(x, y - rad);
  shape.lineTo(x + iw, y - rad);
  shape.quadraticCurveTo(x + iw + rad, y - rad, x + iw + rad, y);
  shape.lineTo(x + iw + rad, y + ih);
  shape.quadraticCurveTo(x + iw + rad, y + ih + rad, x + iw, y + ih + rad);
  shape.lineTo(x, y + ih + rad);
  shape.quadraticCurveTo(x - rad, y + ih + rad, x - rad, y + ih);
  shape.lineTo(x - rad, y);
  shape.quadraticCurveTo(x - rad, y - rad, x, y - rad);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, d - rad * 2),
    bevelEnabled: true, bevelThickness: rad, bevelSize: rad,
    bevelSegments: 5, curveSegments: 8,
  });
  geo.center();
  return geo;
}

function softCylGeo(r, h, bevel = 0.03, seg = 28) {
  const b = Math.min(bevel, r * 0.45, h * 0.45);
  const pts = [new THREE.Vector2(0.0001, -h / 2)];
  const N = 5;
  for (let i = 0; i <= N; i++) {
    const a = -Math.PI / 2 + (i / N) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, -h / 2 + b + Math.sin(a) * b));
  }
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, h / 2 - b + Math.sin(a) * b));
  }
  pts.push(new THREE.Vector2(0.0001, h / 2));
  return new THREE.LatheGeometry(pts, seg);
}

// 冠军奖杯杯身：Lathe 轮廓（底座 → 细腰 → 杯肚 → 杯口）
function trophyCupGeo() {
  const prof = [
    [0.0001, 0.00], [0.26, 0.00], [0.28, 0.04], [0.26, 0.09], [0.13, 0.14], [0.09, 0.22],
    [0.12, 0.28], [0.25, 0.41], [0.31, 0.57], [0.33, 0.71], [0.34, 0.79], [0.30, 0.79],
    [0.29, 0.70], [0.26, 0.56], [0.20, 0.42], [0.0001, 0.38],
  ];
  return new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 36);
}

function softSphereGeo(r, ws = 28, hs = 20) { return new THREE.SphereGeometry(r, ws, hs); }

function addM(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scl[0], scl[1], scl[2]);
  parent.add(m);
  return m;
}

function sprite(map, w, h, order = 40) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, toneMapped: false }));
  s.scale.set(w, h, 1);
  s.renderOrder = order;
  return s;
}

function blobShadow(D, w, d, opacity = 0.5) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: D.blobShadowTexture(), transparent: true, depthWrite: false, opacity, toneMapped: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 5;
  return m;
}

// ------------------------------ 2D 手绘贴图 ------------------------------

// 未触发态：纸面粗糙蜡笔色块底垫（对齐 ref_06 质感）
function makePatchTex(D) {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 640;
  const ctx = c.getContext('2d');
  const r = D.rng(2020);
  const main = [176, 214, 180], sub = [238, 214, 150];

  const pts = [];
  const N = 36;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const rad = 300 + Math.sin(a * 3 + 0.9) * 18 + Math.cos(a * 5) * 11;
    pts.push([384 + Math.cos(a) * rad, 320 + Math.sin(a) * rad * 0.84]);
  }
  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip();
  ctx.lineCap = 'round';
  for (let k = -24; k < 74; k++) {
    const y0 = k * 11;
    const rgb = k % 5 === 0 ? sub : main;
    ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${0.30 + r() * 0.22})`;
    ctx.lineWidth = 15 + r() * 12;
    ctx.beginPath();
    ctx.moveTo(30 + (r() - 0.5) * 30, y0 + 60);
    ctx.lineTo(740 + (r() - 0.5) * 30, y0 - 50);
    ctx.stroke();
  }
  ctx.restore();

  // 底垫上的 2D 简笔：球门 + 奖杯 + 中圈弧线（对齐 ref_06「底垫上已有简笔」的处理）
  ctx.save();
  ctx.globalAlpha = 0.72;
  // 球门
  D.roughLine(ctx, D.subdivide([[250, 380], [250, 268], [518, 268], [518, 380]], 10),
    { color: '#6E7A6E', width: 6, passes: 3, jitter: 1.3, seed: 11, alpha: 0.7 });
  for (let i = 1; i < 8; i++) {
    D.roughLine(ctx, D.subdivide([[250 + i * 33.5, 268], [250 + i * 33.5, 380]], 10),
      { color: '#8A9488', width: 2.5, passes: 2, jitter: 0.8, seed: 20 + i, alpha: 0.4 });
  }
  // 奖杯
  ctx.fillStyle = 'rgba(233, 184, 78, 0.42)';
  ctx.beginPath();
  ctx.moveTo(352, 200); ctx.lineTo(416, 200); ctx.lineTo(404, 250); ctx.lineTo(364, 250); ctx.closePath(); ctx.fill();
  ctx.fillRect(372, 250, 24, 26);
  ctx.fillRect(356, 276, 56, 12);
  D.roughLine(ctx, D.subdivide([[352, 200], [416, 200], [404, 250], [404, 276], [416, 276], [416, 288], [356, 288], [356, 276], [368, 276], [368, 250], [352, 200]], 9),
    { color: '#8A6A2E', width: 4, passes: 2, jitter: 1.1, seed: 31, alpha: 0.62 });
  // 中圈弧线
  ctx.strokeStyle = 'rgba(255, 253, 246, 0.6)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(384, 452, 46, Math.PI, 0, false); ctx.stroke();
  ctx.restore();

  const t = D.crayonText(['2020'], { size: 52, color: '#5E6E5C', grain: 0.34 });
  ctx.globalAlpha = 0.6;
  ctx.drawImage(t, 384 - t.width / 2, 468);
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const feather = ctx.createRadialGradient(384, 320, 205, 384, 320, 330);
  feather.addColorStop(0, 'rgba(0,0,0,0)');
  feather.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = feather;
  ctx.fillRect(0, 0, 768, 640);
  ctx.restore();

  D.crayonGrain(ctx, 768, 640, 0.16, 2020);
  return D.canvasTexture(c);
}

// 金光光晕（入场时淡开）
function makeGlowTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
  g.addColorStop(0, 'rgba(255, 240, 190, 0.95)');
  g.addColorStop(0.35, 'rgba(250, 214, 120, 0.55)');
  g.addColorStop(0.7, 'rgba(244, 190, 90, 0.18)');
  g.addColorStop(1, 'rgba(244, 190, 90, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  else if ('encoding' in t) t.encoding = THREE.sRGBEncoding;
  return t;
}

// 比分牌牌面（可重绘：home : away，lit 控制是否点亮）
function drawScore(ctx, W, H, home, away, lit) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = lit ? '#FFF9E4' : '#F4F1EA';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = lit ? 'rgba(201, 150, 60, 0.95)' : 'rgba(120, 112, 100, 0.5)';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  const cy = H * 0.50;
  const cellW = W * 0.30;
  const gap = W * 0.06;
  const x0 = (W - cellW * 2 - gap) / 2;

  const cell = (x, digit) => {
    ctx.fillStyle = lit ? '#3E4A68' : '#8A8F9A';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, H * 0.14, cellW, H * 0.72, 18) : ctx.rect(x, H * 0.14, cellW, H * 0.72);
    ctx.fill();
    ctx.fillStyle = lit ? '#FFE9A6' : '#F4F1EA';
    ctx.font = `800 ${Math.round(H * 0.56)}px "Arial Rounded MT Bold", "Microsoft YaHei UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(digit), x + cellW / 2, cy + H * 0.02);
  };
  cell(x0, home);
  cell(x0 + cellW + gap, away);

  // 中间冒号
  ctx.fillStyle = lit ? '#C9922E' : '#8A8F9A';
  [cy - H * 0.10, cy + H * 0.10].forEach(yy => {
    ctx.beginPath(); ctx.arc(W / 2, yy, H * 0.045, 0, Math.PI * 2); ctx.fill();
  });

  // 队伍小字
  ctx.fillStyle = lit ? '#8A5A1E' : '#8A8278';
  ctx.font = `700 ${Math.round(H * 0.10)}px ${D_FONT_FOR_SCORE}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('小将', x0 + cellW / 2, H * 0.90);
  ctx.fillText('勇士', x0 + cellW + gap + cellW / 2, H * 0.90);
}
const D_FONT_FOR_SCORE = '"ZCOOL KuaiLe", "YouYuan", "Microsoft YaHei UI", sans-serif';

// 足球贴图（经典五边形块）
function makeSoccerTex(D) {
  const W = 512, H = 256;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FCFAF5';
  ctx.fillRect(0, 0, W, H);
  const pent = (cx, cy, r, rot) => {
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = rot + k * (Math.PI * 2 / 5);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
  };
  ctx.fillStyle = '#2E2A28';
  [[64, 64], [192, 64], [320, 64], [448, 64], [128, 192], [256, 192], [384, 192], [0, 192], [512, 192]]
    .forEach(([x, y], i) => pent(x, y, 34, -Math.PI / 2 + (i % 2) * 0.2));
  ctx.strokeStyle = 'rgba(46,42,40,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 64, 0); ctx.lineTo(i * 64 + 32, 256); ctx.stroke(); }
  return D.canvasTexture(c);
}

// 奖牌贴图（金牌正面）
function makeMedalTex(D) {
  const W = 256, H = 256;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#E9B84E';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255, 246, 210, 0.75)';
  ctx.beginPath(); ctx.arc(128, 128, 96, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#E9B84E';
  ctx.beginPath(); ctx.arc(128, 128, 84, 0, Math.PI * 2); ctx.fill();
  // 足球
  ctx.fillStyle = '#FFFDF6';
  ctx.beginPath(); ctx.arc(128, 112, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2E2A28';
  ctx.beginPath();
  for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; ctx.lineTo(128 + Math.cos(a) * 16, 112 + Math.sin(a) * 16); }
  ctx.closePath(); ctx.fill();
  const t = D.crayonText(['冠军'], { size: 34, color: '#8A5A1E', grain: 0.16 });
  ctx.drawImage(t, 128 - t.width / 2, 164);
  return D.canvasTexture(c);
}

// 背景立牌贴图：直接使用用户提供的赛事横幅照片（外加一圈手绘纸边）
function makeBannerTex(D, img) {
  const W = 960, H = 408;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFDF6';
  ctx.fillRect(0, 0, W, H);
  if (img) {
    ctx.drawImage(img, 0, 0, W, H);
  } else {
    ctx.fillStyle = '#B23A2E';
    ctx.fillRect(0, 0, W, H);
    const t = D.crayonText(['横幅加载中…'], { size: 40, color: '#FFFDF6', grain: 0.2 });
    ctx.drawImage(t, W / 2 - t.width / 2, H / 2 - t.height / 2);
  }
  return D.canvasTexture(c);
}

// slogan 贴纸（点击背景立牌后浮现在立牌上方）
function makeSloganTex(D) {
  const txt = D.crayonText([SLOGAN], { size: 82, color: '#8A2A20', grain: 0.24 });
  const W = txt.width + 96, H = txt.height + 56;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(255, 252, 244, 0.95)';
  const rr = 34;
  ctx.beginPath();
  ctx.moveTo(rr, 6); ctx.lineTo(W - rr, 6);
  ctx.quadraticCurveTo(W - 6, 6, W - 6, rr);
  ctx.lineTo(W - 6, H - rr);
  ctx.quadraticCurveTo(W - 6, H - 6, W - rr, H - 6);
  ctx.lineTo(rr, H - 6);
  ctx.quadraticCurveTo(6, H - 6, 6, H - rr);
  ctx.lineTo(6, rr);
  ctx.quadraticCurveTo(6, 6, rr, 6);
  ctx.closePath(); ctx.fill();
  D.roughLine(ctx, D.subdivide([[rr, 6], [W - rr, 6], [W - 6, rr], [W - 6, H - rr], [W - rr, H - 6], [rr, H - 6], [6, H - rr], [6, rr], [rr, 6]], 14),
    { color: '#D9483B', width: 6, passes: 3, jitter: 1.4, seed: 61, alpha: 0.85 });
  ctx.drawImage(txt, 48, 28);
  D.crayonGrain(ctx, W, H, 0.05, 62);
  return D.canvasTexture(c);
}

// 藏品徽章
function makeBadgeTex(D) {
  const c = document.createElement('canvas');
  c.width = c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFDF6';
  ctx.beginPath(); ctx.arc(160, 160, 150, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(217, 72, 59, 0.92)';
  ctx.beginPath(); ctx.arc(160, 160, 132, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(233, 184, 78, 0.95)';
  ctx.beginPath(); ctx.arc(160, 160, 106, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFDF6';
  ctx.beginPath(); ctx.arc(160, 160, 92, 0, Math.PI * 2); ctx.fill();
  // 奖杯
  ctx.fillStyle = '#E9B84E';
  ctx.beginPath();
  ctx.moveTo(126, 96); ctx.lineTo(194, 96); ctx.lineTo(182, 150); ctx.lineTo(138, 150); ctx.closePath(); ctx.fill();
  ctx.fillRect(150, 150, 20, 24);
  ctx.fillRect(134, 174, 52, 12);
  const t = D.crayonText(['2:0'], { size: 34, color: '#B23A2E', grain: 0.2 });
  ctx.drawImage(t, 160 - t.width / 2, 196);
  D.roughLine(ctx, D.subdivide(Array.from({ length: 41 }, (_, i) => [160 + Math.cos(i / 40 * 6.283) * 150, 160 + Math.sin(i / 40 * 6.283) * 150]), 8),
    { color: '#3A302B', width: 6, passes: 3, jitter: 1.2, seed: 6, alpha: 0.8 });
  D.crayonGrain(ctx, 320, 320, 0.05, 12);
  return D.canvasTexture(c);
}

// ============================================================================
export class KohlerCupScene {
  constructor(scene, world, cx = 0, cz = 0, opts = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.scale = opts.scale ?? 1.0;
    this.rotY = THREE.MathUtils.degToRad(-(opts.rotDeg || 0));
    this.buildSpeed = opts.buildSpeed ?? 1.0;
    this.focusRadius = opts.focusRadius ?? 5.6;

    this.playerStore = opts.playerStore || null;
    this.onUnlock = opts.onUnlock || null;
    this.onInteract = opts.onInteract || null;
    this.bannerUrl = opts.bannerUrl || (D.PHOTO_BASE + 'kohler_banner.jpg');

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    scene.add(this.root);

    this.house = new THREE.Group();
    this.house.scale.setScalar(this.scale);
    this.house.position.y = 0.08;
    this.root.add(this.house);

    this.state = 'dormant';
    this.buildTime = 0;
    this.time = 0;
    this.groups = [];
    this.clickables = [];
    this.clayMats = [];
    this.colliders = [];

    // 交互状态
    this.scoreDone = false;
    this.trophyDone = false;
    this.medalDone = false;
    this.bannerDone = false;
    this.unlocked = false;
    this.unlockT = -1;

    this.scoreT = -1;          // 比分牌交互计时
    this.scoreHome = 0;        // 当前主队比分
    this.scoreLit = 0;         // 比分牌点亮进度
    this.trophyT = -1;         // 奖杯旋转计时
    this.medalT = -1;          // 奖牌依次亮起计时
    this.bannerT = -1;         // 背景立牌 slogan 计时
    this.sloganPop = 0;
    this.goalT = -1;           // 单次进球动画计时
    this.goalIdx = 0;
    this.netShake = 0;
    this.trophyRise = 0;       // 入场奖杯升起进度
    this.glowK = 0;            // 金光强度

    this.qaHold = false;
    this.playerNear = false;
    this.shot = null;
    this.camYawDeg = -30;
    this.BUILD_END = 3.40;
  }

  toWorld(lx, ly, lz) {
    const v = new THREE.Vector3(lx * this.scale, ly * this.scale, lz * this.scale);
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + v.x, 0.08 + v.y, this.cz + v.z);
  }

  get standSpot() {
    const w = this.toWorld(-0.60, 0, 2.85);
    w.y = 0;
    return w;
  }
  get focusTarget() { return this.toWorld(-0.20, 1.25, -0.30); }
  get trophyFocus() { return this.toWorld(-0.20, 1.45, -0.30); }

  async init() {
    const patchTex = makePatchTex(D);
    const asp = patchTex.image.width / patchTex.image.height;

    const patch = new THREE.Mesh(
      new THREE.PlaneGeometry(10.0, 10.0 / asp),
      new THREE.MeshBasicMaterial({
        map: patchTex, transparent: true, depthWrite: false, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      })
    );
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(0, 0.003, 0.1);
    patch.scale.setScalar(this.scale);
    patch.renderOrder = 3;
    patch.userData.isCrayonPad = true;
    this.patchMesh = patch;
    this.root.add(patch);

    this.portalArrow = sprite(D.downArrowTexture(), 0.56, 0.62, 45);
    this.portalArrow.position.set(0, 1.15, 0);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.9, 2.9, 1.6, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.set(0, 0.8, 0);
    this.root.add(this.portalHit);

    this.crayonShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 8.0),
      new THREE.MeshBasicMaterial({
        map: D.crayonShadowTexture(28), transparent: true, depthWrite: false, opacity: 0, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      })
    );
    this.crayonShadow.rotation.x = -Math.PI / 2;
    this.crayonShadow.position.set(0.24, 0.005, 0.06);
    this.crayonShadow.scale.setScalar(this.scale);
    this.crayonShadow.renderOrder = 4;
    this.crayonShadow.userData.isCrayonPad = true;
    this.root.add(this.crayonShadow);

    let bannerImg = null;
    if (typeof D.loadImage === 'function') {
      try { bannerImg = await D.loadImage(this.bannerUrl); }
      catch (e) { console.warn('[科勒赛事] 横幅图片未加载：', e && e.message); }
    }
    this.bannerImg = bannerImg;

    this.buildProps();
    this.applyTimeline(0, false);

    this.localCircles = [
      { lx: -2.35, lz: -1.35, r: 0.80 },
      { lx: -0.20, lz: -0.30, r: 0.86 },
      { lx: 1.95,  lz: -1.55, r: 0.50 },
      { lx: -2.05, lz: 1.15,  r: 0.55 },
      { lx: 1.25,  lz: 1.45,  r: 0.65 },
    ].map((c) => {
      const w = this.toWorld(c.lx, 0, c.lz);
      const ref = { x: w.x, z: w.z, r: c.r * this.scale, enabled: false };
      this.world.circles.push(ref);
      return { ...c, ref };
    });
    this.colliders = this.localCircles.map((c) => c.ref);

    const inv = this.playerStore?.profile?.inventory || [];
    if (inv.some(x => x.id === 'kohler_cup_2020')) {
      this.unlocked = true;
      this.scoreDone = this.trophyDone = this.medalDone = this.bannerDone = true;
    }
  }

  buildProps() {
    const reg = (m) => { this.clayMats.push(m); return m; };
    const M = {
      grass: reg(clay(PAL.grass, 0.86)),
      grassDeep: reg(clay(PAL.grassDeep, 0.86)),
      line: reg(clay(PAL.line, 0.86)),
      podium: reg(clay(PAL.podium, 0.86)),
      podiumEdge: reg(clay(PAL.podiumEdge, 0.80)),
      gold: reg(clay(PAL.gold, 0.80)),
      goldDeep: reg(clay(PAL.goldDeep, 0.82)),
      white: reg(clay(PAL.white, 0.84)),
      boardBody: reg(clay(PAL.boardBody, 0.84)),
      wood: reg(clay(PAL.wood, 0.84)),
      ribbon: reg(clay(PAL.ribbon, 0.84)),
    };
    this.M = M;

    const regGroup = (id, pivot, delay, duration, effect, slideDir) => {
      const g = new THREE.Group();
      g.position.set(pivot[0], pivot[1], pivot[2]);
      this.house.add(g);
      const item = {
        id, group: g,
        basePos: new THREE.Vector3(pivot[0], pivot[1], pivot[2]),
        slideDir: new THREE.Vector3(slideDir[0], slideDir[1], slideDir[2]),
        delay, duration, effect, sfxPlayed: false,
      };
      this.groups.push(item);
      return g;
    };
    const markClick = (obj, kind) => {
      obj.traverse(ch => { if (ch.isMesh) { ch.userData.kohlerAction = kind; this.clickables.push(ch); } });
    };

    // 1. 绿茵地台 + 白色手绘边线
    const gPitch = regGroup('pitch', [0, 0, -0.10], 0.00, 0.62, 'rise', [0, -1, 0]);
    addM(gPitch, roundedBoxGeo(6.6, 0.14, 4.8, 0.06), M.grass, [0, 0.07, 0]);
    for (let i = 0; i < 7; i++) {
      addM(gPitch, roundedBoxGeo(0.94, 0.02, 0.86, 0.01), M.grassDeep, [-2.82 + i * 0.94, 0.145, -0.10]);
    }
    addM(gPitch, roundedBoxGeo(6.3, 0.02, 0.10, 0.008), M.line, [0, 0.15, 2.15]);
    addM(gPitch, roundedBoxGeo(6.3, 0.02, 0.10, 0.008), M.line, [0, 0.15, -2.20]);
    addM(gPitch, roundedBoxGeo(0.10, 0.02, 4.35, 0.008), M.line, [-3.15, 0.15, -0.02]);
    addM(gPitch, roundedBoxGeo(0.10, 0.02, 4.35, 0.008), M.line, [3.15, 0.15, -0.02]);

    // 2. 冠军领奖台 + 冠军奖杯（入场时缓缓升起 + 金光淡开）
    const gTrophy = regGroup('trophy', [-0.20, 0.14, -0.30], 0.55, 0.62, 'rise', [0, -1, 0]);
    addM(gTrophy, softCylGeo(0.84, 0.16, 0.05, 36), M.podiumEdge, [0, 0.08, 0]);
    addM(gTrophy, softCylGeo(0.76, 0.30, 0.06, 36), M.podium, [0, 0.31, 0]);
    const shPod = blobShadow(D, 2.0, 1.5, 0.44);
    shPod.position.set(0.05, 0.02, 0.06);
    gTrophy.add(shPod);
    // 金光光晕（放在奖杯后方）
    this.glow = sprite(makeGlowTex(), 3.4, 3.4, 30);
    this.glow.position.set(0, 1.25, -0.25);
    this.glow.material.opacity = 0;
    this.glow.material.depthTest = true;
    gTrophy.add(this.glow);
    // 奖杯本体（可旋转 + 入场升起）
    this.cup = new THREE.Group();
    this.cup.position.set(0, 0.46, 0);
    gTrophy.add(this.cup);
    addM(this.cup, trophyCupGeo(), M.gold, [0, 0, 0]);
    addM(this.cup, softCylGeo(0.34, 0.10, 0.03, 32), M.goldDeep, [0, 0.05, 0]);
    [-1, 1].forEach(sx => {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 12, 26), M.gold);
      h.position.set(sx * 0.33, 0.58, 0);
      h.rotation.y = Math.PI / 2;
      this.cup.add(h);
    });
    addM(this.cup, softSphereGeo(0.08, 18, 14), M.gold, [0, 0.84, 0]);
    const trophyHit = addM(gTrophy, new THREE.BoxGeometry(1.5, 1.9, 1.5), new THREE.MeshBasicMaterial({ visible: false }), [0, 0.95, 0]);
    trophyHit.userData.kohlerAction = 'trophy';
    this.clickables.push(trophyHit);
    markClick(gTrophy, 'trophy');

    // 3. 赛场球门（白色门框 + 球网）
    const gGoal = regGroup('goal', [-2.35, 0.14, -1.35], 1.05, 0.56, 'clatter', [-1, 0, -1]);
    const GW = 1.90, GH = 1.15, GD = 0.60;
    [-1, 1].forEach(sx => {
      addM(gGoal, softCylGeo(0.055, GH, 0.02, 18), M.white, [sx * GW / 2, GH / 2, 0]);
      addM(gGoal, softCylGeo(0.045, GD, 0.016, 16), M.white, [sx * GW / 2, 0.05, -GD / 2], [Math.PI / 2, 0, 0]);
    });
    addM(gGoal, softCylGeo(0.055, GW + 0.11, 0.02, 18), M.white, [0, GH, 0], [0, 0, Math.PI / 2]);
    // 球网（线条网格）
    const netPts = [];
    const step = 0.19;
    for (let x = -GW / 2; x <= GW / 2 + 1e-6; x += step) {
      netPts.push(x, GH, 0, x, GH, -GD, x, 0, -GD, x, GH, -GD);
    }
    for (let y = 0; y <= GH + 1e-6; y += step) {
      netPts.push(-GW / 2, y, 0, -GW / 2, y, -GD, GW / 2, y, 0, GW / 2, y, -GD);
    }
    for (let z = 0; z >= -GD - 1e-6; z -= step) {
      netPts.push(-GW / 2, GH, z, GW / 2, GH, z);
      netPts.push(-GW / 2, 0, z, -GW / 2, GH, z);
      netPts.push(GW / 2, 0, z, GW / 2, GH, z);
    }
    const netGeo = new THREE.BufferGeometry();
    netGeo.setAttribute('position', new THREE.Float32BufferAttribute(netPts, 3));
    this.netMat = new THREE.LineBasicMaterial({ color: PAL.net, transparent: true, opacity: 0.55 });
    this.net = new THREE.LineSegments(netGeo, this.netMat);
    this.net.position.set(0, 0, 0);
    gGoal.add(this.net);
    const shGoal = blobShadow(D, 2.3, 1.0, 0.38);
    shGoal.position.set(0.04, 0.02, -0.25);
    gGoal.add(shGoal);

    // 4. 比分牌（0:0 → 1:0 → 2:0，点击后点亮）
    const gScore = regGroup('score', [-2.05, 0.14, 1.15], 1.60, 0.56, 'clatter', [-1, 0, 1]);
    addM(gScore, roundedBoxGeo(1.16, 0.12, 0.52, 0.04), M.boardBody, [0, 0.06, 0]);
    [-1, 1].forEach(sx => addM(gScore, softCylGeo(0.045, 1.06, 0.016, 16), M.wood, [sx * 0.44, 0.60, -0.06]));
    this.scoreCanvas = document.createElement('canvas');
    this.scoreCanvas.width = 640; this.scoreCanvas.height = 340;
    this.scoreCtx = this.scoreCanvas.getContext('2d');
    drawScore(this.scoreCtx, 640, 340, 0, 0, false);
    this.scoreTex = D.canvasTexture(this.scoreCanvas);
    this.scoreMat = new THREE.MeshStandardMaterial({
      map: this.scoreTex, roughness: 0.84, metalness: 0.0,
      emissive: new THREE.Color(0xFFE9A6), emissiveIntensity: 0.0,
    });
    this.scoreBoard = addM(gScore, roundedBoxGeo(1.30, 0.76, 0.10, 0.04), M.boardBody, [0, 1.28, 0]);
    addM(gScore, new THREE.PlaneGeometry(1.16, 0.62), this.scoreMat, [0, 1.28, 0.056]);
    const shScore = blobShadow(D, 1.4, 0.8, 0.42);
    shScore.position.set(0.04, 0.02, 0.05);
    gScore.add(shScore);
    const scoreHit = addM(gScore, new THREE.BoxGeometry(1.5, 1.9, 0.9), new THREE.MeshBasicMaterial({ visible: false }), [0, 0.95, 0]);
    scoreHit.userData.kohlerAction = 'score';
    this.clickables.push(scoreHit);
    markClick(gScore, 'score');

    // 5. 三枚奖牌（点击后依次浮动亮起）
    const gMedals = regGroup('medals', [0, 0.14, 1.45], 2.05, 0.54, 'pop', [0, 0, 1]);
    this.medals = [];
    const medalTex = makeMedalTex(D);
    [0.55, 1.25, 1.95].forEach((mx, i) => {
      const mg = new THREE.Group();
      mg.position.set(mx, 0.24, 0);
      gMedals.add(mg);
      // 小木托
      addM(mg, roundedBoxGeo(0.52, 0.10, 0.30, 0.03), M.wood, [0, -0.19, 0]);
      // 绶带
      addM(mg, roundedBoxGeo(0.10, 0.34, 0.03, 0.012), M.ribbon, [-0.09, 0.24, -0.02], [0, 0, 0.20]);
      addM(mg, roundedBoxGeo(0.10, 0.34, 0.03, 0.012), M.ribbon, [0.09, 0.24, -0.02], [0, 0, -0.20]);
      const mat = reg(new THREE.MeshStandardMaterial({
        map: medalTex, roughness: 0.82, metalness: 0.0,
        emissive: new THREE.Color(0xFFE9A6), emissiveIntensity: 0.0,
      }));
      const disc = addM(mg, softCylGeo(0.21, 0.06, 0.022, 34), M.gold, [0, 0, 0], [Math.PI / 2, 0, 0]);
      addM(mg, new THREE.CircleGeometry(0.19, 36), mat, [0, 0, 0.032]);
      const sh = blobShadow(D, 0.62, 0.4, 0.40);
      sh.position.set(0.02, -0.23, 0.02);
      mg.add(sh);
      this.medals.push({ g: mg, mat, baseY: 0.24, k: 0, i });
    });
    const medalHit = addM(gMedals, new THREE.BoxGeometry(2.2, 0.9, 0.8), new THREE.MeshBasicMaterial({ visible: false }), [1.25, 0.4, 0]);
    medalHit.userData.kohlerAction = 'medal';
    this.clickables.push(medalHit);
    markClick(gMedals, 'medal');

    // 6. 科勒赛事背景立牌（2D 立牌，使用用户提供的横幅照片）
    const gBanner = regGroup('banner', [1.95, 0.14, -1.55], 2.50, 0.56, 'pop', [1, 0, -1]);
    this.bannerTex = makeBannerTex(D, this.bannerImg);
    const cardW = 2.60, cardH = 2.60 * (408 / 960);
    this.bannerMat = new THREE.MeshBasicMaterial({ map: this.bannerTex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, toneMapped: false });
    addM(gBanner, new THREE.PlaneGeometry(cardW, cardH), this.bannerMat, [0, cardH * 0.52, -cardH * 0.20], [-0.55, 0, 0]).renderOrder = 20;
    addM(gBanner, new THREE.PlaneGeometry(cardW, cardH), new THREE.MeshBasicMaterial({ map: this.bannerTex, transparent: true, alphaTest: 0.04, color: 0xd9d2c6, toneMapped: false }),
      [0.025, cardH * 0.52 - 0.01, -cardH * 0.20 - 0.035], [-0.55, 0, 0]);
    const shBanner = blobShadow(D, cardW * 1.05, cardW * 0.42, 0.5);
    shBanner.position.set(-0.12, 0.012, -0.05);
    gBanner.add(shBanner);
    const bannerHit = addM(gBanner, new THREE.BoxGeometry(cardW + 0.3, cardH + 0.4, 0.7), new THREE.MeshBasicMaterial({ visible: false }), [0, cardH * 0.5, -0.15]);
    bannerHit.userData.kohlerAction = 'banner';
    this.clickables.push(bannerHit);
    markClick(gBanner, 'banner');

    // 7. slogan 贴纸（点击背景立牌后浮现）
    const sloganTex = makeSloganTex(D);
    this.sloganAspect = sloganTex.image.width / sloganTex.image.height;
    this.slogan = sprite(sloganTex, 0.1, 0.1, 44);
    this.slogan.position.set(1.95, 2.30, -1.30);
    this.slogan.visible = false;
    this.house.add(this.slogan);

    // 8. 进球动画用球（仅在交互时出现，不作为常驻摆件）
    this.ballMat = reg(new THREE.MeshStandardMaterial({ map: makeSoccerTex(D), roughness: 0.82, metalness: 0.0 }));
    this.ball = new THREE.Mesh(softSphereGeo(0.24, 26, 20), this.ballMat);
    this.ball.visible = false;
    this.house.add(this.ball);

    // 9. 藏品徽章
    this.badgeTex = makeBadgeTex(D);
    this.badge = sprite(this.badgeTex, 0.1, 0.1, 46);
    this.badge.visible = false;
    this.house.add(this.badge);

    this.clayMats.forEach(m => { m.userData = m.userData || {}; m.userData.baseLift = m.emissiveIntensity || 0; });
  }

  setCamYaw(yawDeg) { this.camYawDeg = yawDeg; }
  enableColliders(flag = true) { this.syncColliders(flag); }
  syncColliders(flag = true) {
    if (this.patchMesh) this.patchMesh.scale.setScalar(this.scale);
    if (this.crayonShadow) this.crayonShadow.scale.setScalar(this.scale);
    if (this.localCircles) {
      for (const c of this.localCircles) {
        const w = this.toWorld(c.lx, 0, c.lz);
        c.ref.x = w.x;
        c.ref.z = w.z;
        c.ref.r = c.r * this.scale;
        c.ref.enabled = flag;
      }
    } else {
      this.colliders.forEach(c => { c.enabled = flag; });
    }
  }

  triggerBuild() {
    if (this.state === 'building' || this.state === 'ready') return;
    const wasCollapsing = this.state === 'collapsing';
    this.state = 'building';
    if (!wasCollapsing) {
      this.buildTime = 0;
      this.groups.forEach(g => { g.sfxPlayed = false; });
    }
    this.enableColliders(true);
  }

  triggerCollapse() {
    if (this.state !== 'ready' && this.state !== 'building') return;
    this.state = 'collapsing';
    this.enableColliders(false);
    this.resetInteractions();
    D.sfx.collapse();
  }

  resetInteractions() {
    this.scoreT = -1; this.trophyT = -1; this.medalT = -1; this.bannerT = -1;
    this.goalT = -1; this.goalIdx = 0; this.netShake = 0;
    this.scoreHome = 0; this.scoreLit = 0; this.sloganPop = 0;
    this.setScore(0, 0, false);
    this.ball.visible = false;
    this.slogan.visible = false;
    this.medals.forEach(m => { m.k = 0; m.g.position.y = m.baseY; m.g.rotation.set(0, 0, 0); m.mat.emissiveIntensity = 0; });
    if (this.cup) { this.cup.rotation.set(0, 0, 0); }
  }

  replayBuild(speed = 1.0) {
    this.buildSpeed = speed;
    this.state = 'building';
    this.buildTime = 0;
    this.groups.forEach(g => { g.sfxPlayed = false; });
    this.resetInteractions();
    this.applyTimeline(0, false);
  }

  forceBuilt() {
    this.state = 'ready';
    this.buildTime = this.BUILD_END + 0.2;
    this.portalArrow.visible = false;
    this.enableColliders(true);
    this.applyTimeline(this.BUILD_END + 0.2, false);
  }

  getClickAction(hitMesh) {
    if (this.state !== 'ready') return null;
    return hitMesh?.userData?.kohlerAction || null;
  }

  handleClick(hitMesh) {
    const act = this.getClickAction(hitMesh);
    if (!act) return false;
    if (act === 'score') this.startScore();
    else if (act === 'trophy') this.startTrophy();
    else if (act === 'medal') this.startMedals();
    else if (act === 'banner') this.startBanner();
    return true;
  }

  // 交互 1：比分牌 → 两次进球动画，比分 0:0 → 1:0 → 2:0 并点亮
  startScore() {
    if (this.state !== 'ready') return;
    this.scoreT = 0;
    this.goalIdx = 0;
    this.goalT = 0;
    this.ball.visible = true;
    D.sfx.kick();
    this.markDone('score');
  }

  // 交互 2：奖杯旋转 + 夺冠欢呼音效
  startTrophy() {
    if (this.state !== 'ready') return;
    this.trophyT = 0;
    D.sfx.cheer();
    D.sfx.fanfare();
    this.markDone('trophy');
  }

  // 交互 3：奖牌依次浮动亮起
  startMedals() {
    if (this.state !== 'ready') return;
    this.medalT = 0;
    this.medals.forEach((m, i) => { m.k = -0.35 * i; });
    D.sfx.chime(0);
    this.markDone('medal');
  }

  // 交互 4：背景立牌 → 展示 slogan + 最下方对话框
  startBanner() {
    if (this.state !== 'ready') return;
    this.bannerT = 0;
    this.slogan.visible = true;
    D.sfx.sparkle();
    if (D.dialogue && typeof D.dialogue.showDialogue === 'function') {
      D.dialogue.showDialogue({
        speaker: '2020 科勒全国青少年足球挑战赛',
        text: SLOGAN,
        hint: '点击关闭 ▼',
      });
    }
    this.markDone('banner');
  }

  markDone(kind) {
    if (kind === 'score') this.scoreDone = true;
    if (kind === 'trophy') this.trophyDone = true;
    if (kind === 'medal') this.medalDone = true;
    if (kind === 'banner') this.bannerDone = true;
    this.onInteract?.(kind);
    if (this.scoreDone && this.trophyDone && this.medalDone && this.bannerDone && !this.unlocked) {
      this.unlocked = true;
      this.unlockT = 0;
      D.sfx.treasure();
      this.emitCollect();
    }
  }

  emitCollect() {
    const item = {
      id: 'kohler_cup_2020',
      name: '科勒挑战赛总冠军纪念徽章',
      category: 'souvenir',
      meta: { date: '2020-10-25', stage: 'kohler_cup', note: '决赛 2:0 战胜壹天勇士联盟，全国总冠军' },
    };
    const worldPos = this.toWorld(-0.20, 1.8, -0.30);
    const done = () => { this.onUnlock?.({ item, worldPos }); };
    if (this.playerStore?.collectItem) {
      Promise.resolve(this.playerStore.collectItem(item)).then(done, done);
    } else {
      done();
    }
  }

  setScore(home, away, lit) {
    drawScore(this.scoreCtx, 640, 340, home, away, lit);
    this.scoreTex.needsUpdate = true;
    this.scoreHome = home;
  }

  applyTimeline(t, triggerSfx = false) {
    const shP = clamp01(t / 0.55);
    this.crayonShadow.visible = shP > 0;
    this.crayonShadow.material.opacity = shP * 0.66;

    this.groups.forEach((it, idx) => {
      const p = (t - it.delay) / Math.max(0.1, it.duration);
      const g = it.group;
      if (p <= 0) { g.visible = false; return; }
      g.visible = true;
      const cl = Math.min(1, Math.max(0, p));

      if (triggerSfx && !it.sfxPlayed) {
        const hitAt = (it.effect === 'clatter' || it.effect === 'spin') ? 0.35 : 0.06;
        if (cl >= hitAt) {
          it.sfxPlayed = true;
          if (it.effect === 'clatter') D.sfx.clack(idx % 5);
          else if (it.effect === 'pop') D.sfx.pop(idx % 5);
          else if (it.effect === 'spin') D.sfx.chime(idx % 4);
          else D.sfx.rise();
        }
      }

      g.position.copy(it.basePos);
      g.rotation.set(0, 0, 0);
      g.scale.set(1, 1, 1);
      if (cl >= 1) return;

      if (it.effect === 'pop') {
        const s = Math.max(0.001, easeOutElastic(cl));
        const wob = Math.sin(cl * Math.PI * 3) * (1 - cl) * 0.15;
        g.scale.set(s * (1 + wob), s * (1 - wob * 0.8), s * (1 + wob));
      } else if (it.effect === 'clatter') {
        const b = easeOutBounce(cl);
        g.position.y = it.basePos.y + (1 - b) * 2.6;
        const imp = cl > 0.34 && cl < 0.56 ? Math.sin(((cl - 0.34) / 0.22) * Math.PI) : 0;
        g.scale.set(1 + imp * 0.11, 1 - imp * 0.15, 1 + imp * 0.11);
        const tilt = cl > 0.34 ? Math.sin((cl - 0.34) * 24) * (1 - cl) * 0.10 : (1 - cl) * 0.07;
        g.rotation.z = tilt * (idx % 2 === 0 ? 1 : -1);
      } else if (it.effect === 'spin') {
        const b = easeOutBounce(cl);
        g.position.y = it.basePos.y + (1 - b) * 2.2;
        const sp = 1 - Math.pow(1 - cl, 3);
        g.rotation.y = (1 - sp) * Math.PI * 2;
        const s = Math.min(1, 0.25 + cl * 1.2);
        g.scale.set(s, s, s);
      } else {
        const e = easeOutBack(cl);
        g.position.y = it.basePos.y - (1 - e) * 1.1;
        g.scale.set(1, Math.max(0.04, Math.min(1.06, e)), 1);
      }
    });
  }

  update(dt, lyu) {
    this.time += dt;

    let near = this.playerNear;
    if (lyu && typeof lyu === 'object' && lyu.position) {
      near = Math.hypot(lyu.position.x - this.cx, lyu.position.z - this.cz) < this.focusRadius;
      this.playerNear = near;
    } else if (typeof lyu === 'boolean') {
      near = lyu; this.playerNear = lyu;
    }

    if (this.state === 'dormant') {
      this.portalArrow.visible = true;
      this.portalArrow.position.y = 1.15 + Math.sin(this.time * 3.2 + 1.2) * 0.12;
      this.house.position.y = 0.08;
      this.clayMats.forEach(m => { m.emissiveIntensity = m.userData?.baseLift || 0; });
      this.cup.position.y = 0.46 - 0.9;
      this.glow.material.opacity = 0;
      this.shot = null;
      return null;
    }

    if (this.portalArrow.visible) {
      const s = Math.max(0, this.portalArrow.scale.x - dt * 2.5);
      this.portalArrow.scale.set(s, s * 1.1, 1);
      if (s <= 0.01) this.portalArrow.visible = false;
    }

    if (this.state === 'building') {
      this.buildTime += dt * (this.buildSpeed || 1.0);
      this.applyTimeline(this.buildTime, true);
      if (this.buildTime >= this.BUILD_END) {
        this.state = 'ready';
        this.applyTimeline(this.BUILD_END + 0.2, false);
      }
    } else if (this.state === 'collapsing') {
      this.buildTime -= dt * (this.buildSpeed || 1.0) * 1.85;
      if (this.buildTime <= 0) {
        this.buildTime = 0;
        this.state = 'dormant';
        this.applyTimeline(0, false);
        this.portalArrow.visible = true;
        this.portalArrow.scale.set(0.68, 0.74, 1);
        this.shot = null;
        return null;
      }
      this.applyTimeline(this.buildTime, false);
    }

    // 入场「缓缓上浮 + 点亮」
    const bt = this.buildTime;
    const lift = 1 - easeOutCubic(clamp01(bt / 1.9));
    this.house.position.y = 0.08 - lift * 0.12;
    const glow = clamp01((bt - 0.15) / 1.05) * (1 - clamp01((bt - 2.6) / 1.3));
    this.clayMats.forEach(m => { m.emissiveIntensity = (m.userData?.baseLift || 0) + glow * 0.16; });

    // 入场镜头要求：奖杯缓缓升起 + 金光淡开
    const rise = easeOutCubic(clamp01((bt - 0.55) / 1.6));
    this.cup.position.y = 0.46 - (1 - rise) * 0.9;
    const gk = clamp01((bt - 0.9) / 0.9) * (1 - clamp01((bt - 2.2) / 1.4));
    this.glow.material.opacity = 0.42 + gk * 0.50;
    this.glow.scale.set(3.4 + gk * 1.6, 3.4 + gk * 1.6, 1);

    if (!this.qaHold) {
      // ---- 交互 1：比分牌 + 进球动画 ----
      if (this.scoreT >= 0) {
        this.scoreT += dt;
        // 两次进球：每次 1.1s
        const idx = Math.floor(this.scoreT / 1.1);
        const local = this.scoreT - idx * 1.1;
        if (idx < 2) {
          if (idx !== this.goalIdx) {
            this.goalIdx = idx;
            this.ball.visible = true;
            D.sfx.kick();
          }
          const k = clamp01(local / 0.62);
          // 足球从场外飞向球门（弧线）
          this.ball.position.set(
            -0.30 - 1.65 * k,
            0.55 + Math.sin(k * Math.PI) * 0.55 - 0.12 * k,
            1.60 - 2.60 * k
          );
          this.ball.rotation.x -= dt * 9;
          this.ball.rotation.z -= dt * 6;
          if (k >= 1) {
            this.ball.visible = false;
            this.netShake = 1;
            if (this.scoreHome < idx + 1) {
              this.setScore(idx + 1, 0, false);
              D.sfx.net();
              D.sfx.cheer();
            }
          }
        } else {
          this.ball.visible = false;
          // 全部进球完成 → 比分点亮
          this.scoreLit = clamp01((this.scoreT - 2.2) / 0.6);
          if (this.scoreHome !== 2) this.setScore(2, 0, true);
          else this.setScore(2, 0, this.scoreLit > 0.3);
          this.scoreMat.emissiveIntensity = 0.55 * this.scoreLit;
        }
      }
      if (this.netShake > 0) {
        this.netShake = Math.max(0, this.netShake - dt * 1.8);
        this.net.position.z = -0.10 * Math.sin(this.netShake * 22) * this.netShake;
        this.netMat.opacity = 0.55 + 0.4 * this.netShake;
      } else {
        this.net.position.z = 0;
        this.netMat.opacity = 0.55;
      }

      // ---- 交互 2：奖杯旋转 ----
      if (this.trophyT >= 0) {
        this.trophyT += dt;
        const k = clamp01(this.trophyT / 2.6);
        this.cup.rotation.y = easeInOutCubic(k) * Math.PI * 4;
        this.cup.position.y = 0.46 + Math.sin(k * Math.PI) * 0.16;
        if (k >= 1) { this.trophyT = -1; this.cup.rotation.y = 0; this.cup.position.y = 0.46; }
      }

      // ---- 交互 3：奖牌依次浮动亮起 ----
      if (this.medalT >= 0) {
        this.medalT += dt;
        let all = true;
        this.medals.forEach((m) => {
          m.k += dt / 0.9;
          if (m.k < 0) { all = false; return; }
          if (m.k >= 1) { m.k = 1; } else { all = false; }
          const kk = clamp01(m.k);
          m.g.position.y = m.baseY + Math.sin(kk * Math.PI) * 0.20 + 0.06 * kk;
          m.g.rotation.z = Math.sin(kk * Math.PI * 2) * 0.12 * (1 - kk);
          m.mat.emissiveIntensity = 0.55 * kk;
        });
        if (all && this.medalT > 3.0) this.medalT = -1;
      }

      // ---- 交互 4：背景立牌 slogan ----
      if (this.bannerT >= 0) {
        this.bannerT += dt;
        this.sloganPop = clamp01(this.bannerT / 0.7);
        const s = 2.40 * easeOutBack(this.sloganPop);
        this.slogan.scale.set(s, s / this.sloganAspect, 1);
        this.slogan.material.opacity = clamp01(this.bannerT / 0.35);
      }

      // ---- 藏品徽章 ----
      if (this.unlockT >= 0) {
        this.unlockT += dt;
        const k = clamp01(this.unlockT / 0.9);
        const out = clamp01((this.unlockT - 1.5) / 0.5);
        this.badge.visible = out < 1;
        const s = 0.66 * easeOutBack(k);
        this.badge.scale.set(s, s, 1);
        this.badge.position.set(-0.20, 1.85 + easeOutCubic(k) * 1.10, -0.30);
        this.badge.material.opacity = 1 - out;
        if (out >= 1) this.unlockT = -1;
      }
    }

    // 专属运镜：入场聚焦奖杯；点击比分牌/背景立牌时各自对准
    if (!near) { this.shot = null; return null; }
    if (this.bannerT >= 0 && this.bannerT < 6.0) {
      this.shot = { target: this.toWorld(1.95, 1.30, -1.55), pitchDeg: 48, yawDeg: -30, zoom: 1.48, damp: 3.2 };
    } else if (this.scoreT >= 0 && this.scoreT < 5.0) {
      this.shot = { target: this.toWorld(-1.30, 1.10, 0.10), pitchDeg: 46, yawDeg: -30, zoom: 1.24, damp: 3.2 };
    } else {
      this.shot = { target: this.trophyFocus, pitchDeg: 42, yawDeg: -27, zoom: 1.16, damp: 2.6 };
    }
    return this.shot;
  }
}
