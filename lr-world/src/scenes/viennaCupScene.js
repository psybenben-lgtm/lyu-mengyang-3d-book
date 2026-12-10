// ============================================================================
// viennaCupScene.js —— 「2019 奥地利世冠杯 · 14 人远征维也纳」场景卡槽
//
// 史实依据：2019-06-11 出发，6/14-16 维也纳世冠杯 U10 全球总决赛（128 队），
//           14 人大名单，最终获冠军组第 5 名（中国球队该赛事历史最好成绩）。
//
// 【接入步骤 · 共 6 处改动，全部在 lr-world/src/main.js】
//
// ① 顶部 import 区新增一行：
//      import { ViennaCupScene } from './viennaCupScene.js';
//
// ② 在 tsinghuaScene 创建之后新增：
//      const viennaCfg = manifest.stages.find(s => s.id === 'vienna_cup');
//      const viennaScene = new ViennaCupScene(scene, world, viennaCfg.x, viennaCfg.z, {
//        playerStore,
//        onUnlock: () => bagUI?.refreshBagIcon(),
//      });
//      viennaScene.rotY = THREE.MathUtils.degToRad(-(viennaCfg.rotDeg || 0));
//      viennaScene.root.rotation.y = viennaScene.rotY;
//      viennaScene.scale = viennaCfg.scale ?? 1.0;
//      viennaScene.house.scale.setScalar(viennaScene.scale);
//      viennaScene.buildSpeed = viennaCfg.buildSpeed ?? 1.0;
//
// ③ 白名单加上 'vienna_cup'：
//      if (['pitch', 'locker', 'chronicle', 'gacha', 'italy_flip', 'recruit_origin', 'tsinghua_sign', 'vienna_cup'].includes(cfg.id)) continue;
//
// ④ 在 annivStages 声明之后新增一行：
//      annivStages.push({ cfg: viennaCfg, inst: viennaScene });
//
// ⑤ 镜头块新增一支（else if (overviewMode) 之前）：
//      } else if (viennaScene.shot) {
//        const sc = viennaScene.shot;
//        camRig.goalPitch = sc.pitchDeg; camRig.goalYaw = sc.yawDeg; camRig.goalZoom = sc.zoom;
//        camRig.goalTarget.copy(sc.target); damp = sc.damp || 3.0;
//      }
//
// ⑥ 通用更新循环需已改为 inst.update(dt, activeChar)（tsinghua 场景接入时已改）。
//
// 【bookManifest.js → DEFAULT_MANIFEST.stages 数组，粘贴这一块】
//      {
//        id: 'vienna_cup',
//        title: '东南 · 2019 奥地利世冠杯（14 人远征维也纳）',
//        x: 24.5,
//        z: 22.0,
//        rotDeg: -5.0,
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
//      lr-world/public/photos/vienna_team.jpg   （机场合影，1280×960）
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
  // 合影图片路径（与主程 './models/xxx.glb' 同级的 public 资源约定）
  PHOTO_BASE: './photos/',
  loadImage: (url) => new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('图片加载失败：' + url));
    img.src = url;
  }),
  // 底部对话框：复用主程既有的故事对话框组件（不新增 UI 污染）
  dialogue: {
    showDialogue: (o) => getStoryDialogueUI().showDialogue(o),
    hideDialogue: (o) => getStoryDialogueUI().hideDialogue(o),
    isOpen: () => getStoryDialogueUI().isOpen(),
  },
};

// ============================================================================
// 2019 奥地利世冠杯 · 14 人远征维也纳 —— 2.5D 方格手账立体书场景卡槽
//
// 史实依据（2019-06 公开报道）：
//   6月11日中国足球小将踏上前往奥地利参加世冠杯的征程；
//   6月14日 2019 奥地利世冠杯 U10 全球总决赛在维也纳开幕，128 支球队参赛；
//   14 人大名单：吕孟洋、毛永彬、魏子轩、杜重逢、姜景祺、孙臣曦、赵松源、
//                李显文、邝兆镭、南子勋、黄禹超、戴宥哲、孔令容、朱尼奥；
//   战绩 9 胜 3 平 1 负，3-1 逆转卫冕冠军利物浦，1/4 决赛点球 3-4 惜败最终冠军桑德兰，
//   最终获冠军组第 5 名（中国球队在该赛事的历史最好成绩）。
//
// 摆件：公路地台 + Q 版黏土大巴 + 奥地利地图小立牌 + 足球 + 队服徽章 + 奖杯底座
//
// 入场镜头：镜头缓缓推进到大巴，车身轻微晃动模拟行驶
//
// 交互：
//   1. 点击大巴 → 弹出机场合影 → 缓慢向下滚动拉出 14 人名单 → 大巴启程颠簸动画
//   2. 点击奥地利地图立牌 → 地图亮起，维也纳位置浮现突出一层并标记
//   3. 点击足球 → 足球轻弹来回滚动，伴随赛场欢呼音效
//   4. 点击奖杯 → 底座 slogan 亮起，并在最下方单开对话框更清晰地显示
//   四项全部体验完 → 解锁本场景藏品「奥地利世冠杯纪念徽章」
//
// 尺寸校准：与主程 ItalyFlipScene 同一基准（scene scale 1.0，主角 1.25m）。
// ============================================================================

const ROSTER = [
  '吕孟洋', '毛永彬', '魏子轩', '杜重逢', '姜景祺', '孙臣曦', '赵松源',
  '李显文', '邝兆镭', '南子勋', '黄禹超', '戴宥哲', '孔令容', '朱尼奥',
];
const SLOGAN = '远赴异国，为热爱奔赴';

const PAL = {
  road: 0xC9C0B2,
  roadLine: 0xFFFDF8,
  busBody: 0xD9483B,       // 小将红
  busStripe: 0xFBF5EA,
  busWindow: 0xBFE0F2,
  busRoof: 0xF2EDE2,
  tire: 0x4A4846,
  hub: 0xFBF5EA,
  lamp: 0xF2C24E,
  ballWhite: 0xFCFAF5,
  badgeBase: 0x3E4A68,
  trophyWood: 0xB27C4C,
  trophyWoodDeep: 0x8E5E38,
  trophyGold: 0xE9B84E,
  pinRed: 0xE5483A,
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

// 奖杯杯身：Lathe 轮廓（底座 → 细腰 → 杯肚 → 杯口）
function trophyCupGeo() {
  const prof = [
    [0.0001, 0.00], [0.20, 0.00], [0.22, 0.03], [0.20, 0.07], [0.10, 0.11], [0.07, 0.17],
    [0.09, 0.22], [0.19, 0.32], [0.24, 0.45], [0.25, 0.56], [0.26, 0.62], [0.23, 0.62],
    [0.22, 0.55], [0.20, 0.44], [0.15, 0.33], [0.0001, 0.30],
  ];
  return new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 32);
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
  const r = D.rng(2019);
  const main = [226, 214, 196], sub = [198, 208, 190];

  const pts = [];
  const N = 36;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const rad = 300 + Math.sin(a * 3 + 1.4) * 18 + Math.cos(a * 5) * 11;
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

  // 底垫上的 2D 简笔：一辆小巴 + 飞机 + 跑道虚线（对齐 ref_06「底垫上已有简笔」的处理）
  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.fillStyle = 'rgba(217, 72, 59, 0.30)';
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(232, 268, 210, 82, 18) : ctx.rect(232, 268, 210, 82);
  ctx.fill();
  D.roughLine(ctx, D.subdivide([[232, 350], [232, 286], [252, 268], [424, 268], [442, 286], [442, 350], [232, 350]], 9),
    { color: '#7A6552', width: 5, passes: 3, jitter: 1.3, seed: 11, alpha: 0.68 });
  [[268, 312], [316, 312], [364, 312], [412, 312]].forEach(([wx, wy], i) => {
    ctx.fillStyle = 'rgba(191, 224, 242, 0.55)';
    ctx.fillRect(wx - 16, wy - 16, 32, 26);
    D.roughLine(ctx, D.subdivide([[wx - 16, wy - 16], [wx + 16, wy - 16], [wx + 16, wy + 10], [wx - 16, wy + 10], [wx - 16, wy - 16]], 8),
      { color: '#7A6552', width: 3.5, passes: 2, jitter: 0.9, seed: 20 + i, alpha: 0.55 });
  });
  // 小飞机
  ctx.fillStyle = 'rgba(255, 251, 240, 0.62)';
  ctx.beginPath();
  ctx.moveTo(560, 216); ctx.lineTo(650, 196); ctx.lineTo(664, 204); ctx.lineTo(604, 232);
  ctx.lineTo(626, 262); ctx.lineTo(612, 268); ctx.lineTo(578, 240); ctx.lineTo(548, 246);
  ctx.closePath(); ctx.fill();
  D.roughLine(ctx, D.subdivide([[560, 216], [650, 196], [664, 204], [604, 232], [626, 262], [612, 268], [578, 240], [548, 246], [560, 216]], 9),
    { color: '#7A6552', width: 4, passes: 2, jitter: 1.1, seed: 31, alpha: 0.58 });
  // 跑道虚线
  for (let i = 0; i < 6; i++) {
    D.roughLine(ctx, D.subdivide([[210 + i * 62, 428], [250 + i * 62, 424]], 8),
      { color: '#8C8278', width: 6, passes: 2, jitter: 1.0, seed: 40 + i, alpha: 0.5 });
  }
  ctx.restore();

  const t = D.crayonText(['2019'], { size: 52, color: '#7A6552', grain: 0.34 });
  ctx.globalAlpha = 0.6;
  ctx.drawImage(t, 384 - t.width / 2, 446);
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const feather = ctx.createRadialGradient(384, 320, 205, 384, 320, 330);
  feather.addColorStop(0, 'rgba(0,0,0,0)');
  feather.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = feather;
  ctx.fillRect(0, 0, 768, 640);
  ctx.restore();

  D.crayonGrain(ctx, 768, 640, 0.16, 2019);
  return D.canvasTexture(c);
}

// 奥地利轮廓（经纬度近似折线，逆时针），归一化到 0~1
const AUSTRIA = [
  [9.53, 47.02], [10.10, 47.30], [10.50, 47.55], [11.10, 47.40], [11.50, 47.60], [12.20, 47.80],
  [12.90, 47.75], [13.00, 48.20], [13.40, 48.35], [13.80, 48.75], [14.30, 48.55], [14.90, 48.95],
  [15.30, 48.95], [15.90, 48.75], [16.40, 48.70], [16.90, 48.60], [17.10, 48.00], [17.15, 47.75],
  [16.90, 47.55], [16.50, 47.20], [16.10, 46.85], [15.60, 46.70], [15.00, 46.65], [14.50, 46.60],
  [13.90, 46.55], [13.40, 46.60], [12.80, 46.60], [12.20, 46.70], [11.70, 46.75], [11.10, 46.75],
  [10.60, 46.75], [10.10, 46.85], [9.60, 47.00],
];
const AT_LON = [9.53, 17.15], AT_LAT = [46.55, 48.95];
// 维也纳 48.21°N, 16.37°E
const VIENNA = { lon: 16.37, lat: 48.21 };

function austriaPoint(lon, lat, W, H, pad) {
  const x = pad + ((lon - AT_LON[0]) / (AT_LON[1] - AT_LON[0])) * (W - pad * 2);
  const y = pad + ((AT_LAT[1] - lat) / (AT_LAT[1] - AT_LAT[0])) * (H - pad * 2);
  return [x, y];
}

// 奥地利地图立牌贴图：lit=false 淡彩铅未点亮；lit=true 点亮（暖色填充 + 加深轮廓 + 维也纳红点）
function makeAustriaTex(D, lit) {
  const W = 640, H = 420;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFDF6';
  ctx.fillRect(0, 0, W, H);

  const pad = 34;
  const pts = AUSTRIA.map(([lo, la]) => austriaPoint(lo, la, W, H, pad));
  const [vx, vy] = austriaPoint(VIENNA.lon, VIENNA.lat, W, H, pad);

  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip();
  // 彩铅斜向排线填充
  ctx.lineCap = 'round';
  const r = D.rng(lit ? 71 : 70);
  const cols = lit
    ? ['rgba(244, 196, 96, 0.42)', 'rgba(236, 168, 84, 0.36)', 'rgba(248, 214, 130, 0.40)']
    : ['rgba(206, 212, 198, 0.40)', 'rgba(196, 204, 190, 0.34)', 'rgba(214, 218, 206, 0.38)'];
  for (let k = -30; k < 60; k++) {
    ctx.strokeStyle = cols[Math.floor(r() * cols.length)];
    ctx.lineWidth = 13 + r() * 10;
    ctx.beginPath();
    ctx.moveTo(-20 + (r() - 0.5) * 24, k * 11 + 50);
    ctx.lineTo(W + 20 + (r() - 0.5) * 24, k * 11 - 40);
    ctx.stroke();
  }
  ctx.restore();

  // 轮廓手绘线
  D.roughLine(ctx, D.subdivide([...pts, pts[0]], 10),
    { color: lit ? '#9A5A2E' : '#8A8278', width: lit ? 7 : 5, passes: 3, jitter: 1.4, seed: 81, alpha: lit ? 0.9 : 0.62 });

  // 标题
  const title = D.crayonText(['奥地利'], { size: 44, color: lit ? '#9A5A2E' : '#8A8278', grain: 0.26 });
  ctx.globalAlpha = lit ? 0.95 : 0.6;
  ctx.drawImage(title, 40, 16);
  ctx.globalAlpha = 1;
  const sub = D.crayonText(['AUSTRIA'], { size: 26, color: '#A09688', grain: 0.26 });
  ctx.globalAlpha = 0.7;
  ctx.drawImage(sub, W - sub.width - 36, 22);
  ctx.globalAlpha = 1;

  // 维也纳红点（点亮版才明显）
  ctx.fillStyle = lit ? '#E5483A' : 'rgba(200, 120, 110, 0.45)';
  ctx.beginPath(); ctx.arc(vx, vy, lit ? 15 : 9, 0, Math.PI * 2); ctx.fill();
  if (lit) {
    ctx.strokeStyle = '#FFFDF6'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(vx, vy, 15, 0, Math.PI * 2); ctx.stroke();
  }

  D.crayonGrain(ctx, W, H, 0.05, lit ? 91 : 90);
  const t = D.canvasTexture(c);
  t.userData = { viennaUV: [vx / W, 1 - vy / H] };
  return t;
}

// 维也纳标记标签（2D 手绘小旗）
function makeViennaLabelTex(D) {
  const txt = D.crayonText(['维也纳'], { size: 58, color: '#B23A2E', grain: 0.22 });
  const W = txt.width + 64, H = txt.height + 34;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(255, 252, 244, 0.96)';
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(6, 6, W - 12, H - 12, 20) : ctx.rect(6, 6, W - 12, H - 12);
  ctx.fill();
  D.roughLine(ctx, D.subdivide([[26, 6], [W - 26, 6], [W - 6, 26], [W - 6, H - 26], [W - 26, H - 6], [26, H - 6], [6, H - 26], [6, 26], [26, 6]], 12),
    { color: '#E5483A', width: 5, passes: 3, jitter: 1.2, seed: 95, alpha: 0.85 });
  ctx.drawImage(txt, 32, 17);
  D.crayonGrain(ctx, W, H, 0.05, 96);
  return D.canvasTexture(c);
}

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

// 队服徽章贴图（盾形 + 足球 + 2009）
function makeCrestTex(D) {
  const W = 384, H = 384;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFDF6';
  ctx.beginPath(); ctx.arc(192, 192, 186, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#D9483B';
  ctx.beginPath(); ctx.arc(192, 192, 168, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFDF6';
  ctx.beginPath(); ctx.arc(192, 192, 146, 0, Math.PI * 2); ctx.fill();
  // 盾形
  ctx.fillStyle = '#3E4A68';
  ctx.beginPath();
  ctx.moveTo(192, 62); ctx.lineTo(288, 92); ctx.lineTo(288, 196);
  ctx.quadraticCurveTo(288, 268, 192, 316);
  ctx.quadraticCurveTo(96, 268, 96, 196);
  ctx.lineTo(96, 92); ctx.closePath(); ctx.fill();
  // 盾内足球
  ctx.fillStyle = '#FFFDF6';
  ctx.beginPath(); ctx.arc(192, 168, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2E2A28';
  ctx.beginPath();
  for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; ctx.lineTo(192 + Math.cos(a) * 20, 168 + Math.sin(a) * 20); }
  ctx.closePath(); ctx.fill();
  const t = D.crayonText(['2009'], { size: 44, color: '#FFFDF6', grain: 0.16 });
  ctx.drawImage(t, 192 - t.width / 2, 236);
  D.roughLine(ctx, D.subdivide(Array.from({ length: 41 }, (_, i) => [192 + Math.cos(i / 40 * 6.283) * 186, 192 + Math.sin(i / 40 * 6.283) * 186]), 8),
    { color: '#3A302B', width: 7, passes: 3, jitter: 1.2, seed: 6, alpha: 0.8 });
  D.crayonGrain(ctx, W, H, 0.05, 12);
  return D.canvasTexture(c);
}

// 奖杯底座铭牌：lit=false 空白待刻；lit=true 显示 slogan
function makePlateTex(D, lit) {
  const W = 768, H = 200;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = lit ? '#FFF9E8' : '#F4ECDC';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = lit ? 'rgba(201, 150, 60, 0.9)' : 'rgba(160, 140, 110, 0.5)';
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, W - 32, H - 32);
  if (lit) {
    const t = D.crayonText([SLOGAN], { size: 64, color: '#8A5A1E', grain: 0.22 });
    ctx.drawImage(t, W / 2 - t.width / 2, H / 2 - t.height / 2);
  } else {
    // 未点亮：仅两道手绘占位横线
    D.roughLine(ctx, D.subdivide([[120, 84], [W - 120, 84]], 14), { color: '#C9BDA6', width: 6, passes: 2, jitter: 1.2, seed: 55, alpha: 0.6 });
    D.roughLine(ctx, D.subdivide([[180, 124], [W - 180, 124]], 14), { color: '#C9BDA6', width: 6, passes: 2, jitter: 1.2, seed: 56, alpha: 0.5 });
  }
  D.crayonGrain(ctx, W, H, 0.05, lit ? 61 : 60);
  return D.canvasTexture(c);
}

// 队伍名单贴图：14 个名字竖排（贴图比显示窗口长，靠 UV 向下滚动依次露出）
function makeRosterTex(D) {
  const W = 600, H = 14 * 130 + 60;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFBF0';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(217, 72, 59, 0.7)';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, W - 36, H - 36);
  ROSTER.forEach((name, i) => {
    const y = 30 + i * 130 + 65;
    ctx.fillStyle = i % 2 === 0 ? '#D9483B' : '#E9B84E';
    ctx.beginPath(); ctx.arc(74, y, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFDF6';
    ctx.font = `700 30px ${D.FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), 74, y + 1);
    const t = D.crayonText([name], { size: 72, color: '#4A3A30', grain: 0.18 });
    ctx.drawImage(t, 126, y - t.height / 2);
    if (i < ROSTER.length - 1) {
      D.roughLine(ctx, D.subdivide([[120, y + 65], [W - 40, y + 65]], 14),
        { color: '#D9CFBE', width: 3, passes: 2, jitter: 0.9, seed: 200 + i, alpha: 0.55 });
    }
  });
  D.crayonGrain(ctx, W, H, 0.05, 300);
  return D.canvasTexture(c);
}

// 机场合影拍立得相框（照片由 D.loadImage 异步载入后画进来）
function makePhotoFrameTex(D, img) {
  const W = 800, H = 660;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFFDF6';
  ctx.fillRect(0, 0, W, H);
  // 照片区（4:3）
  const pw = 720, ph = 540, px = 40, py = 34;
  if (img) {
    ctx.drawImage(img, px, py, pw, ph);
  } else {
    ctx.fillStyle = '#EFE8DC';
    ctx.fillRect(px, py, pw, ph);
    const t = D.crayonText(['合影加载中…'], { size: 40, color: '#A09688', grain: 0.2 });
    ctx.drawImage(t, W / 2 - t.width / 2, py + ph / 2 - t.height / 2);
  }
  // 相纸下缘手写说明
  const cap = D.crayonText(['2019.6.11 出发 · 14 人远征维也纳'], { size: 34, color: '#6E5A48', grain: 0.24 });
  ctx.drawImage(cap, W / 2 - cap.width / 2, py + ph + 8);
  D.roughLine(ctx, D.subdivide([[10, 10], [W - 10, 10], [W - 10, H - 10], [10, H - 10], [10, 10]], 16),
    { color: '#C9BDA6', width: 5, passes: 2, jitter: 1.3, seed: 77, alpha: 0.6 });
  D.crayonGrain(ctx, W, H, 0.04, 78);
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
  // 小飞机 + 足球
  ctx.fillStyle = '#3E4A68';
  ctx.beginPath();
  ctx.moveTo(118, 132); ctx.lineTo(206, 108); ctx.lineTo(214, 118); ctx.lineTo(168, 144);
  ctx.lineTo(186, 168); ctx.lineTo(174, 174); ctx.lineTo(146, 152); ctx.lineTo(120, 158);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(160, 196, 24, 0, Math.PI * 2); ctx.fill();
  D.roughLine(ctx, D.subdivide(Array.from({ length: 25 }, (_, i) => [160 + Math.cos(i / 24 * 6.283) * 24, 196 + Math.sin(i / 24 * 6.283) * 24]), 6),
    { color: '#3A302B', width: 4, passes: 2, seed: 5 });
  ctx.fillStyle = '#3A302B';
  ctx.beginPath();
  for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; ctx.lineTo(160 + Math.cos(a) * 9, 196 + Math.sin(a) * 9); }
  ctx.closePath(); ctx.fill();
  D.roughLine(ctx, D.subdivide(Array.from({ length: 41 }, (_, i) => [160 + Math.cos(i / 40 * 6.283) * 150, 160 + Math.sin(i / 40 * 6.283) * 150]), 8),
    { color: '#3A302B', width: 6, passes: 3, jitter: 1.2, seed: 6, alpha: 0.8 });
  D.crayonGrain(ctx, 320, 320, 0.05, 12);
  return D.canvasTexture(c);
}

// ============================================================================
export class ViennaCupScene {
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
    this.photoUrl = opts.photoUrl || (D.PHOTO_BASE + 'vienna_team.jpg');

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
    this.busDone = false;
    this.mapDone = false;
    this.ballDone = false;
    this.trophyDone = false;
    this.unlocked = false;
    this.unlockT = -1;

    this.busT = -1;          // 大巴交互计时（<0 未触发）
    this.mapT = -1;          // 地图点亮进度计时
    this.mapLit = 0;         // 0 未点亮 → 1 点亮
    this.viennaLift = 0;     // 维也纳标记凸起进度
    this.ballT = -1;         // 足球弹跳滚动计时
    this.trophyT = -1;       // 奖杯底座铭牌点亮计时
    this.rosterScroll = 0;   // 名单向下滚动进度
    this.photoPop = 0;       // 合影相框弹出进度
    this.rosterPull = 0;     // 名单拉出进度

    this.qaHold = false;
    this.playerNear = false;
    this.shot = null;
    this.camYawDeg = -30;
    this.BUILD_END = 3.30;
  }

  toWorld(lx, ly, lz) {
    const v = new THREE.Vector3(lx * this.scale, ly * this.scale, lz * this.scale);
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + v.x, 0.08 + v.y, this.cz + v.z);
  }

  get standSpot() {
    const w = this.toWorld(-0.30, 0, 2.55);
    w.y = 0;
    return w;
  }
  get focusTarget() { return this.toWorld(-0.30, 1.05, -0.10); }
  get busFocus() { return this.toWorld(-0.55, 2.15, 0.15); }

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

    // 异步载入机场合影（失败则显示占位，不阻塞场景）
    let photoImg = null;
    if (typeof D.loadImage === 'function') {
      try { photoImg = await D.loadImage(this.photoUrl); }
      catch (e) { console.warn('[维也纳] 合影图片未加载：', e && e.message); }
    }
    this.photoImg = photoImg;

    this.buildProps();
    this.applyTimeline(0, false);

    this.localCircles = [
      { lx: -1.35, lz: 0.10, r: 0.72 },
      { lx: 0.35,  lz: 0.10, r: 0.72 },
      { lx: 2.05,  lz: -1.10, r: 0.42 },
      { lx: 1.55,  lz: 1.35, r: 0.55 },
      { lx: -2.25, lz: 1.20, r: 0.36 },
      { lx: 0.55,  lz: 2.05, r: 0.40 },
    ].map((c) => {
      const w = this.toWorld(c.lx, 0, c.lz);
      const ref = { x: w.x, z: w.z, r: c.r * this.scale, enabled: false };
      this.world.circles.push(ref);
      return { ...c, ref };
    });
    this.colliders = this.localCircles.map((c) => c.ref);

    const inv = this.playerStore?.profile?.inventory || [];
    if (inv.some(x => x.id === 'vienna_cup_2019')) {
      this.unlocked = true;
      this.busDone = this.mapDone = this.ballDone = this.trophyDone = true;
    }
  }

  buildProps() {
    const reg = (m) => { this.clayMats.push(m); return m; };
    const M = {
      road: reg(clay(PAL.road, 0.86)),
      roadLine: reg(clay(PAL.roadLine, 0.86)),
      busBody: reg(clay(PAL.busBody, 0.82)),
      busStripe: reg(clay(PAL.busStripe, 0.84)),
      busWindow: reg(clay(PAL.busWindow, 0.80)),
      busRoof: reg(clay(PAL.busRoof, 0.86)),
      tire: reg(clay(PAL.tire, 0.84)),
      hub: reg(clay(PAL.hub, 0.84)),
      lamp: reg(clay(PAL.lamp, 0.80)),
      ballWhite: reg(clay(PAL.ballWhite, 0.82)),
      badgeBase: reg(clay(PAL.badgeBase, 0.84)),
      trophyWood: reg(clay(PAL.trophyWood, 0.84)),
      trophyWoodDeep: reg(clay(PAL.trophyWoodDeep, 0.84)),
      trophyGold: reg(clay(PAL.trophyGold, 0.80)),
      pinRed: reg(clay(PAL.pinRed, 0.82)),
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
      obj.traverse(ch => { if (ch.isMesh) { ch.userData.viennaAction = kind; this.clickables.push(ch); } });
    };

    // 1. 公路地台（柏油灰 + 白色车道虚线）
    const gRoad = regGroup('road', [0, 0, -0.20], 0.00, 0.62, 'rise', [0, -1, 0]);
    addM(gRoad, roundedBoxGeo(6.4, 0.14, 4.6, 0.06), M.road, [0, 0.07, 0]);
    for (let i = 0; i < 6; i++) {
      addM(gRoad, roundedBoxGeo(0.56, 0.02, 0.16, 0.008), M.roadLine, [-2.55 + i * 1.02, 0.145, 1.35]);
    }
    addM(gRoad, roundedBoxGeo(6.2, 0.02, 0.12, 0.008), M.roadLine, [0, 0.145, -1.72]);

    // 2. Q 版黏土大巴（车头朝 -X，迎向镜头）
    const gBus = regGroup('bus', [-0.50, 0.14, 0.10], 0.40, 0.66, 'clatter', [0, 0, 1]);
    this.busBody = new THREE.Group();
    gBus.add(this.busBody);
    const B = this.busBody;
    addM(B, roundedBoxGeo(3.40, 1.16, 1.30, 0.16), M.busBody, [0, 0.86, 0]);
    addM(B, roundedBoxGeo(3.44, 0.20, 1.34, 0.08), M.busStripe, [0, 0.52, 0]);
    addM(B, roundedBoxGeo(3.10, 0.12, 1.10, 0.05), M.busRoof, [0, 1.48, 0]);
    // 车窗（侧面 5 扇 + 前挡风）
    for (let i = 0; i < 5; i++) {
      addM(B, roundedBoxGeo(0.46, 0.40, 0.06, 0.05), M.busWindow, [-1.18 + i * 0.60, 1.02, 0.63]);
      addM(B, roundedBoxGeo(0.46, 0.40, 0.06, 0.05), M.busWindow, [-1.18 + i * 0.60, 1.02, -0.63]);
    }
    addM(B, roundedBoxGeo(0.06, 0.50, 1.02, 0.05), M.busWindow, [-1.70, 1.00, 0]);
    // 车灯
    [-1, 1].forEach(sz => addM(B, softSphereGeo(0.085, 18, 14), M.lamp, [-1.72, 0.56, sz * 0.42]));
    // 车轮（可转动）
    this.wheels = [];
    [[-1.05, 0.66], [1.05, 0.66], [-1.05, -0.66], [1.05, -0.66]].forEach(([wx, wz]) => {
      const w = new THREE.Group();
      w.position.set(wx, 0.30, wz);
      addM(w, softCylGeo(0.30, 0.20, 0.05, 26), M.tire, [0, 0, 0], [Math.PI / 2, 0, 0]);
      addM(w, softCylGeo(0.15, 0.22, 0.03, 20), M.hub, [0, 0, 0], [Math.PI / 2, 0, 0]);
      B.add(w);
      this.wheels.push(w);
    });
    const shBus = blobShadow(D, 3.9, 1.9, 0.46);
    shBus.position.set(0.05, 0.02, 0.06);
    gBus.add(shBus);
    const busHit = addM(gBus, new THREE.BoxGeometry(3.7, 1.8, 1.6), new THREE.MeshBasicMaterial({ visible: false }), [0, 0.85, 0]);
    busHit.userData.viennaAction = 'bus';
    this.clickables.push(busHit);
    markClick(gBus, 'bus');

    // 3. 奥地利地图小立牌（2D 彩铅立牌：微仰迎向斜俯视相机 + 地面接触影）
    const gMap = regGroup('map', [2.05, 0.14, -1.10], 1.20, 0.52, 'pop', [1, 0, -1]);
    this.mapTexDim = makeAustriaTex(D, false);
    this.mapTexLit = makeAustriaTex(D, true);
    this.mapMat = new THREE.MeshBasicMaterial({ map: this.mapTexDim, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, toneMapped: false });
    const cardW = 1.90, cardH = 1.25;
    this.mapCard = addM(gMap, new THREE.PlaneGeometry(cardW, cardH), this.mapMat, [0, cardH * 0.52, -cardH * 0.20], [-0.55, 0, 0]);
    this.mapCard.renderOrder = 20;
    addM(gMap, new THREE.PlaneGeometry(cardW, cardH), new THREE.MeshBasicMaterial({ map: this.mapTexDim, transparent: true, alphaTest: 0.04, color: 0xd9d2c6, toneMapped: false }),
      [0.025, cardH * 0.52 - 0.01, -cardH * 0.20 - 0.035], [-0.55, 0, 0]);
    const shMap = blobShadow(D, cardW * 1.05, cardW * 0.42, 0.5);
    shMap.position.set(-0.12, 0.012, -0.05);
    gMap.add(shMap);
    // 维也纳凸起层（点击后从地图表面浮起）
    const vu = this.mapTexLit.userData?.viennaUV || [0.86, 0.68];
    const vx = (vu[0] - 0.5) * cardW, vy = (vu[1] - 0.5) * cardH;
    this.viennaGroup = new THREE.Group();
    // 记录地图平面上的落点与法线，凸起时沿法线抬离地图表面
    this.viennaBase = new THREE.Vector3(vx, cardH * 0.52 + vy * Math.cos(0.55), -cardH * 0.20 - vy * Math.sin(0.55));
    this.viennaNormal = new THREE.Vector3(0, Math.sin(0.55), Math.cos(0.55));
    this.viennaGroup.position.copy(this.viennaBase);
    this.viennaGroup.rotation.x = -0.55;
    this.viennaGroup.visible = false;
    gMap.add(this.viennaGroup);
    // 只保留放大的红点（已去掉白底方块与针杆）
    addM(this.viennaGroup, softSphereGeo(0.20, 30, 22), M.pinRed, [0, 0, 0.03], [0, 0, 0], [1, 1, 0.42]);
    this.viennaLabel = sprite(makeViennaLabelTex(D), 0.62, 0.62 * 0.34, 43);
    this.viennaLabel.position.set(0, 0.42, 0.12);
    this.viennaLabel.visible = false;
    this.viennaGroup.add(this.viennaLabel);
    const mapHit = addM(gMap, new THREE.BoxGeometry(cardW + 0.3, cardH + 0.4, 0.7), new THREE.MeshBasicMaterial({ visible: false }), [0, cardH * 0.5, -0.15]);
    mapHit.userData.viennaAction = 'map';
    this.clickables.push(mapHit);
    markClick(gMap, 'map');

    // 4. 足球（点击后轻弹 + 来回滚动）
    const gBall = regGroup('ball', [-2.25, 0.14, 1.20], 1.60, 0.52, 'pop', [0, 0, 1]);
    this.ballMat = reg(new THREE.MeshStandardMaterial({ map: makeSoccerTex(D), roughness: 0.82, metalness: 0.0 }));
    this.ball = addM(gBall, softSphereGeo(0.34, 30, 24), this.ballMat, [0, 0.34, 0]);
    const shBall = blobShadow(D, 0.78, 0.56, 0.44);
    shBall.position.set(0.02, 0.012, 0.02);
    gBall.add(shBall);
    const ballHit = addM(gBall, new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshBasicMaterial({ visible: false }), [0, 0.4, 0]);
    ballHit.userData.viennaAction = 'ball';
    this.clickables.push(ballHit);
    markClick(gBall, 'ball');

    // 5. 队服徽章（斜靠在小底座上的圆章）
    const gBadge = regGroup('badge', [0.55, 0.14, 2.05], 1.95, 0.54, 'spin', [0, 0, 1]);
    addM(gBadge, roundedBoxGeo(0.86, 0.10, 0.40, 0.04), M.badgeBase, [0, 0.05, 0]);
    this.crestMat = reg(new THREE.MeshStandardMaterial({ map: makeCrestTex(D), roughness: 0.82, metalness: 0.0 }));
    const crest = new THREE.Group();
    crest.position.set(0, 0.52, 0);
    crest.rotation.x = -0.30;
    addM(crest, softCylGeo(0.42, 0.09, 0.03, 34), M.badgeBase, [0, 0, 0], [Math.PI / 2, 0, 0]);
    addM(crest, new THREE.CircleGeometry(0.40, 40), this.crestMat, [0, 0, 0.048]);
    gBadge.add(crest);
    const shBadge = blobShadow(D, 0.92, 0.5, 0.42);
    shBadge.position.set(0.02, 0.012, 0.04);
    gBadge.add(shBadge);

    // 6. 奖杯底座（点击后底座铭牌亮起显示 slogan）
    const gTrophy = regGroup('trophy', [1.55, 0.14, 1.35], 2.30, 0.58, 'rise', [1, 0, 1]);
    addM(gTrophy, roundedBoxGeo(1.30, 0.42, 0.90, 0.06), M.trophyWoodDeep, [0, 0.21, 0]);
    addM(gTrophy, roundedBoxGeo(1.14, 0.10, 0.76, 0.04), M.trophyWood, [0, 0.47, 0]);
    this.plateTexDim = makePlateTex(D, false);
    this.plateTexLit = makePlateTex(D, true);
    this.plateMat = new THREE.MeshStandardMaterial({ map: this.plateTexDim, roughness: 0.84, metalness: 0.0, emissive: new THREE.Color(0xFFE9B8), emissiveIntensity: 0.06 });
    addM(gTrophy, new THREE.PlaneGeometry(1.06, 0.28), this.plateMat, [0, 0.22, 0.455]);
    const gCup = new THREE.Group();
    gCup.position.set(0, 0.52, 0);
    gTrophy.add(gCup);
    this.cup = gCup;
    addM(gCup, trophyCupGeo(), M.trophyGold, [0, 0, 0]);
    [-1, 1].forEach(sx => {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 12, 24), M.trophyGold);
      h.position.set(sx * 0.25, 0.44, 0);
      h.rotation.y = Math.PI / 2;
      gCup.add(h);
    });
    addM(gCup, softSphereGeo(0.06, 16, 12), M.trophyGold, [0, 0.66, 0]);
    const shTrophy = blobShadow(D, 1.6, 1.1, 0.44);
    shTrophy.position.set(0.05, 0.02, 0.06);
    gTrophy.add(shTrophy);
    const trophyHit = addM(gTrophy, new THREE.BoxGeometry(1.5, 1.5, 1.1), new THREE.MeshBasicMaterial({ visible: false }), [0, 0.7, 0]);
    trophyHit.userData.viennaAction = 'trophy';
    this.clickables.push(trophyHit);
    markClick(gTrophy, 'trophy');

    // 7. 机场合影拍立得（点击大巴后从车顶弹起）
    this.photoTex = makePhotoFrameTex(D, this.photoImg);
    this.photo = sprite(this.photoTex, 0.1, 0.1, 44);
    this.photo.position.set(-1.50, 2.78, 0.15);
    this.photo.visible = false;
    this.house.add(this.photo);

    // 8. 队伍名单（点击大巴后向下拉出，并缓慢向下滚动）
    this.rosterTex = makeRosterTex(D);
    this.rosterAspect = this.rosterTex.image.width / this.rosterTex.image.height;
    this.rosterWinH = 1.90;                       // 显示窗口高度（约同时显示 7 行）
    this.rosterWinW = 1.25;
    this.rosterMat = new THREE.MeshBasicMaterial({ map: this.rosterTex, transparent: true, toneMapped: false, side: THREE.DoubleSide });
    this.roster = new THREE.Mesh(new THREE.PlaneGeometry(this.rosterWinW, this.rosterWinH), this.rosterMat);
    this.roster.position.set(0.42, 2.78, 0.15);
    this.roster.visible = false;
    this.roster.renderOrder = 43;
    this.house.add(this.roster);

    // 9. 藏品徽章
    this.badgeTex = makeBadgeTex(D);
    this.badge = sprite(this.badgeTex, 0.1, 0.1, 46);
    this.badge.visible = false;
    this.house.add(this.badge);

    this.clayMats.forEach(m => { m.userData = m.userData || {}; m.userData.baseLift = m.emissiveIntensity || 0; });
    this.applyMapState(0);
    this.applyPlateState(0);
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
    this.busT = -1; this.mapT = -1; this.ballT = -1; this.trophyT = -1;
    this.mapLit = 0; this.viennaLift = 0;
    this.photoPop = 0; this.rosterPull = 0; this.rosterScroll = 0;
    this.photo.visible = false;
    this.roster.visible = false;
    this.viennaGroup.visible = false;
    this.viennaLabel.visible = false;
    this.applyMapState(0);
    this.applyPlateState(0);
    if (this.busBody) { this.busBody.position.set(0, 0, 0); this.busBody.rotation.set(0, 0, 0); }
    if (this.ball) { this.ball.position.set(0, 0.34, 0); this.ball.rotation.set(0, 0, 0); }
    if (this.cup) { this.cup.position.set(0, 0.52, 0); this.cup.rotation.set(0, 0, 0); }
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
    return hitMesh?.userData?.viennaAction || null;
  }

  handleClick(hitMesh) {
    const act = this.getClickAction(hitMesh);
    if (!act) return false;
    if (act === 'bus') this.startBus();
    else if (act === 'map') this.startMap();
    else if (act === 'ball') this.startBall();
    else if (act === 'trophy') this.startTrophy();
    return true;
  }

  // 交互 1：大巴 → 合影弹出 → 名单向下拉出并缓慢滚动 → 启程颠簸
  startBus() {
    if (this.state !== 'ready') return;
    this.busT = 0;
    this.photo.visible = true;
    this.roster.visible = true;
    D.sfx.pop(2);
    this.markDone('bus');
  }

  // 交互 2：地图亮起，维也纳位置浮现突出一层并标记
  startMap() {
    if (this.state !== 'ready') return;
    this.mapT = 0;
    D.sfx.chime(1);
    this.markDone('map');
  }

  // 交互 3：足球轻弹来回滚动 + 赛场欢呼音效
  startBall() {
    if (this.state !== 'ready') return;
    this.ballT = 0;
    D.sfx.kick();
    D.sfx.cheer();
    this.markDone('ball');
  }

  // 交互 4：奖杯底座 slogan 亮起 + 最下方对话框更清晰显示
  startTrophy() {
    if (this.state !== 'ready') return;
    this.trophyT = 0;
    D.sfx.sparkle();
    if (D.dialogue && typeof D.dialogue.showDialogue === 'function') {
      D.dialogue.showDialogue({
        speaker: '2019 奥地利世冠杯',
        text: SLOGAN,
        hint: '点击关闭 ▼',
      });
    }
    this.markDone('trophy');
  }

  markDone(kind) {
    if (kind === 'bus') this.busDone = true;
    if (kind === 'map') this.mapDone = true;
    if (kind === 'ball') this.ballDone = true;
    if (kind === 'trophy') this.trophyDone = true;
    this.onInteract?.(kind);
    if (this.busDone && this.mapDone && this.ballDone && this.trophyDone && !this.unlocked) {
      this.unlocked = true;
      this.unlockT = 0;
      D.sfx.treasure();
      this.emitCollect();
    }
  }

  emitCollect() {
    const item = {
      id: 'vienna_cup_2019',
      name: '奥地利世冠杯纪念徽章',
      category: 'souvenir',
      meta: { date: '2019-06-14', stage: 'vienna_cup', note: '14 人远征维也纳，冠军组第 5 名' },
    };
    const worldPos = this.toWorld(-0.6, 1.6, 0.2);
    const done = () => { this.onUnlock?.({ item, worldPos }); };
    if (this.playerStore?.collectItem) {
      Promise.resolve(this.playerStore.collectItem(item)).then(done, done);
    } else {
      done();
    }
  }

  // 地图：0 未点亮 → 1 点亮（两张贴图交叉淡入）
  applyMapState(k) {
    const dim = this.mapMat;
    if (k <= 0.001) { dim.map = this.mapTexDim; dim.opacity = 1; dim.emissive && dim.emissive.setHex(0x000000); }
    else if (k >= 0.999) { dim.map = this.mapTexLit; dim.opacity = 1; }
    else { dim.map = k > 0.5 ? this.mapTexLit : this.mapTexDim; dim.opacity = 1; }
    dim.needsUpdate = true;
    // 维也纳凸起层
    const lift = this.viennaLift;
    this.viennaGroup.visible = lift > 0.001;
    this.viennaGroup.scale.setScalar(0.6 + 0.4 * easeOutBack(clamp01(lift)));
    this.viennaGroup.position.copy(this.viennaBase)
      .addScaledVector(this.viennaNormal, 0.03 + 0.11 * easeOutCubic(clamp01(lift)));
    this.viennaLabel.visible = lift > 0.35;
  }

  // 奖杯底座铭牌：0 空白 → 1 显示 slogan
  applyPlateState(k) {
    const m = this.plateMat;
    m.map = k > 0.5 ? this.plateTexLit : this.plateTexDim;
    m.emissiveIntensity = 0.06 + 0.34 * clamp01(k);
    m.needsUpdate = true;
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

    // 入场镜头要求：车身轻微晃动模拟行驶（常驻微动）
    if (this.busBody && this.state !== 'collapsing') {
      const sway = 0.012 * Math.sin(this.time * 2.6) + 0.006 * Math.sin(this.time * 5.1 + 1.3);
      this.busBody.rotation.z = sway;
      this.busBody.position.y = Math.abs(Math.sin(this.time * 4.4)) * 0.012;
    }

    if (!this.qaHold) {
      // ---- 交互 1：大巴 ----
      if (this.busT >= 0) {
        this.busT += dt;
        const t = this.busT;
        // a) 合影相框弹出（0 ~ 0.55s）
        this.photoPop = clamp01(t / 0.55);
        const ps = 2.05 * easeOutBack(this.photoPop);
        this.photo.scale.set(ps, ps * (660 / 800), 1);
        this.photo.position.y = 2.50 + 0.28 * easeOutCubic(this.photoPop);
        // b) 名单向下拉出（0.45s 起，约 1.4s 拉满），随后内容缓慢向下滚动
        this.rosterPull = clamp01((t - 0.45) / 1.4);
        this.roster.scale.set(1, Math.max(0.001, easeOutCubic(this.rosterPull)), 1);
        this.roster.position.y = 2.78 + this.rosterWinH * 0.5 * (1 - easeOutCubic(this.rosterPull));
        if (t > 1.9) {
          // 缓慢向下滚动：贴图总高 / 窗口高 = 可滚动比例
          const total = this.rosterTex.image.height / this.rosterTex.image.width * this.rosterWinW;
          const maxOff = Math.max(0, total - this.rosterWinH);
          const k = clamp01((t - 1.9) / 11.0);
          this.rosterScroll = maxOff * k;
          this.rosterTex.repeat.y = this.rosterWinH / total;
          this.rosterTex.offset.y = 1 - this.rosterTex.repeat.y - (this.rosterScroll / total);
        } else {
          this.rosterTex.repeat.y = this.rosterWinH / (this.rosterTex.image.height / this.rosterTex.image.width * this.rosterWinW);
          this.rosterTex.offset.y = 1 - this.rosterTex.repeat.y;
        }
        // c) 大巴启程颠簸（0.6s ~ 3.4s）
        if (t > 0.6 && t < 3.4) {
          const k = (t - 0.6) / 2.8;
          const amp = Math.sin(k * Math.PI);
          this.busBody.position.y = Math.abs(Math.sin(t * 15)) * 0.05 * amp;
          this.busBody.rotation.z = Math.sin(t * 11) * 0.03 * amp;
          this.busBody.position.x = -0.16 * Math.sin(k * Math.PI * 0.5) * amp;
          this.wheels.forEach(w => { w.rotation.z += dt * 9 * amp; });
          if (!this._busSfx && t > 0.7) { this._busSfx = true; D.sfx.whoosh(); }
        } else if (t >= 3.4) {
          this.busBody.position.x = 0;
          this._busSfx = false;
        }
      }

      // ---- 交互 2：地图亮起 + 维也纳凸起标记 ----
      if (this.mapT >= 0) {
        this.mapT += dt;
        this.mapLit = clamp01(this.mapT / 0.8);
        this.viennaLift = clamp01((this.mapT - 0.35) / 0.7);
        this.applyMapState(this.mapLit);
      }

      // ---- 交互 3：足球轻弹 + 来回滚动 ----
      if (this.ballT >= 0) {
        this.ballT += dt;
        const t = this.ballT;
        if (t < 2.6) {
          const k = t / 2.6;
          const amp = 1 - k;
          this.ball.position.y = 0.34 + Math.abs(Math.sin(t * 6.2)) * 0.42 * amp;
          this.ball.position.x = Math.sin(t * 3.4) * 0.55 * amp;
          this.ball.rotation.z = -this.ball.position.x / 0.34;
          this.ball.rotation.x = t * 2.2 * amp;
        } else {
          this.ball.position.set(0, 0.34, 0);
          this.ball.rotation.set(0, 0, 0);
          this.ballT = -1;
        }
      }

      // ---- 交互 4：奖杯底座铭牌亮起 ----
      if (this.trophyT >= 0) {
        this.trophyT += dt;
        this.applyPlateState(clamp01(this.trophyT / 0.8));
        const k = clamp01(this.trophyT / 0.9);
        this.cup.position.y = 0.52 + Math.sin(k * Math.PI) * 0.10;
        this.cup.rotation.y = (1 - easeOutCubic(k)) * Math.PI * 1.2;
      }

      // ---- 藏品徽章 ----
      if (this.unlockT >= 0) {
        this.unlockT += dt;
        const k = clamp01(this.unlockT / 0.9);
        const out = clamp01((this.unlockT - 1.5) / 0.5);
        this.badge.visible = out < 1;
        const s = 0.66 * easeOutBack(k);
        this.badge.scale.set(s, s, 1);
        this.badge.position.set(-0.6, 1.45 + easeOutCubic(k) * 1.20, 0.2);
        this.badge.material.opacity = 1 - out;
        if (out >= 1) this.unlockT = -1;
      }
    }

    // 专属运镜：入场缓缓推进到大巴；大巴交互时上移看合影与名单
    if (!near) { this.shot = null; return null; }
    if (this.mapT >= 0 && this.mapT < 6.0) {
      this.shot = { target: this.toWorld(2.15, 1.15, -1.10), pitchDeg: 48, yawDeg: -30, zoom: 1.48, damp: 3.2 };
    } else if (this.busT >= 0 && this.busT < 9.0) {
      this.shot = { target: this.busFocus, pitchDeg: 50, yawDeg: -30, zoom: 1.42, damp: 3.2 };
    } else {
      this.shot = { target: this.focusTarget, pitchDeg: 42, yawDeg: -27, zoom: 1.14, damp: 2.6 };
    }
    return this.shot;
  }
}
