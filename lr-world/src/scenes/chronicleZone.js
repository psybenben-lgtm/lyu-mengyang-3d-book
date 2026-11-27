// ============================================================================
// 「九周年大事记 · 曲水游园漫步道 (2017–2026)」(chronicleZone.js)
// 彻底告别封闭围栏与均质排排坐，采用三幕开放式游园景群设计：
//   1. 流动水彩游园带（无僵硬封闭围框！）：顺着 Z-S 灵动波浪动线轻柔晕染暖米嫩绿水彩底带 + 零星手绘爪印与小足球
//   2. 非均质大中小主次岛屿：2017 嫩绿草坡、2021 暖金中庭主角岛、2026 意大利空翻巅峰舞台形成稳固三幕视觉三角，
//      搭配 4 种有机差异化轮廓（草坡 / 云朵 / 水滴 / 水彩斑），告别工业均质感
//   3. 非对称点睛氛围道具：仅在中庭主角与巅峰舞台背侧轻盈点缀 2 段彩旗、2 块低矮赛事牌、2 只小喇叭、2 台复古小电视
//   4. 全员人物名称云朵对话框（dialogueBox.js）：点击任意年份小动物/道具均弹出暖奶油云朵对话卡（底部零遮挡）
//   5. 进场低视角巡礼运镜：Pitch 30° 依次扫过 2017→2024→2026 意大利空翻主秀 → 平滑回退起点 → 弹出小将讲解员对话！
// ============================================================================
import * as THREE from 'three';
import { downArrowTexture, blobShadowTexture, roughLine, subdivide, crayonGrain, canvasTexture, rng, FONT } from '../textures.js';
import { initAudio, sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

function easeOutBack(x) {
  const c1 = 1.72, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeInOutCubic(u) {
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function clayMat(hex, roughness = 0.85, metalness = 0.0) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness, metalness });
}

// 绘制沿曲水波浪动线自然流淌的「开放式水彩游园流带」（绝无封闭围栏框与僵硬大字水印！）
function makeWindingParkRibbonTex(pathPoints, bounds) {
  const c = document.createElement('canvas');
  c.width = 1400; c.height = 920;
  const ctx = c.getContext('2d');
  const rand = rng(201709);

  const { minX, maxX, minZ, maxZ } = bounds;
  const toXY = (lx, lz) => [
    ((lx - minX) / (maxX - minX)) * c.width,
    ((lz - minZ) / (maxZ - minZ)) * c.height,
  ];

  // 采样一条丝滑的波浪样条曲线
  const vecs = pathPoints.map(p => new THREE.Vector3(p.dx, 0, p.dz));
  const curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.55);
  const samples = curve.getPoints(90).map(v => toXY(v.x, v.z));

  // 1. 柔和有机水彩流动底带（随三幕节奏自然变宽变窄：起点/中庭/巅峰舒展，过渡弯道轻盈收束）
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const washColors = [
    { col: 'rgba(218, 236, 204, 0.22)', w: 230 },
    { col: 'rgba(248, 238, 208, 0.24)', w: 170 },
    { col: 'rgba(232, 240, 218, 0.16)', w: 120 },
  ];
  washColors.forEach((layer, li) => {
    for (let i = 0; i < samples.length - 1; i++) {
      const u = i / (samples.length - 1);
      // 在 2017(u≈0)、2021(u≈0.5)、2026(u≈1) 三个主剧场位置水彩自然晕得更宽
      const swell = 0.82 + 0.36 * Math.abs(Math.cos(u * Math.PI * 2));
      ctx.strokeStyle = layer.col;
      ctx.lineWidth = layer.w * swell + (rand() - 0.5) * 18;
      ctx.beginPath();
      ctx.moveTo(samples[i][0] + (li - 1) * 8, samples[i][1] + (li - 1) * 6);
      ctx.lineTo(samples[i + 1][0] + (li - 1) * 8, samples[i + 1][1] + (li - 1) * 6);
      ctx.stroke();
    }
  });

  // 2. 在 3 幕主聚落底部各晕一团羽化极柔的淡彩水彩云（营造自然区域整体感，毫无围墙拘束！）
  const clusters = [
    { lx: 2.0,  lz: -3.4,  r: 235, col: 'rgba(186, 224, 174, 0.16)' }, // 第一幕：启航坡
    { lx: 13.0, lz: -5.2,  r: 260, col: 'rgba(250, 226, 154, 0.17)' }, // 第二幕：荣耀中庭
    { lx: 22.0, lz: -12.6, r: 255, col: 'rgba(188, 212, 242, 0.16)' }, // 第三幕：巅峰夺冠台
  ];
  clusters.forEach((cl) => {
    const [cx, cy] = toXY(cl.lx, cl.lz);
    const g = ctx.createRadialGradient(cx, cy, 24, cx, cy, cl.r);
    g.addColorStop(0, cl.col);
    g.addColorStop(0.68, cl.col.replace(/0\.\d+\)/, '0.07)'));
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, cl.r, 0, Math.PI * 2);
    ctx.fill();
  });

  // 3. 沿游园路径外侧零星点缀几串手绘猫爪印与迷你小足球（致敬参考图 3 的灵动手账趣味！）
  const drawMiniPaw = (x, y, rot) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(142, 122, 102, 0.42)';
    ctx.beginPath(); ctx.ellipse(0, 3, 6.5, 5, 0, 0, Math.PI * 2); ctx.fill();
    [[-6, -4], [0, -6.5], [6, -4]].forEach(([tx, ty]) => {
      ctx.beginPath(); ctx.arc(tx, ty, 2.7, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  };
  const drawMiniBall = (x, y) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#FFFDF9';
    ctx.strokeStyle = 'rgba(72, 66, 60, 0.62)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(68, 64, 60, 0.72)';
    ctx.beginPath(); ctx.arc(0, 0, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  for (let i = 6; i < samples.length - 6; i += 11) {
    const [x0, y0] = samples[i];
    const [x1, y1] = samples[i + 1];
    const ang = Math.atan2(y1 - y0, x1 - x0);
    const side = (i % 2 === 0 ? 1 : -1) * (48 + (i % 3) * 16);
    const px = x0 - Math.sin(ang) * side;
    const py = y0 + Math.cos(ang) * side;
    if (i % 22 === 6) {
      drawMiniBall(px, py);
    } else {
      drawMiniPaw(px, py, ang + Math.PI / 2);
      drawMiniPaw(px + Math.cos(ang) * 18, py + Math.sin(ang) * 18, ang + Math.PI / 2 + 0.14);
    }
  }
  ctx.restore();

  crayonGrain(ctx, c.width, c.height, 0.15, 202609);
  return canvasTexture(c);
}

// 绘制单个年份节点的差异化有机蜡笔岛屿贴图 + 手写年份字（4 种非均质形态：hill / cloud / drop / splash）
function makeNodeCrayonIslandTex({ yearText, subText = '', rgbA, rgbB = null, shape = 'hill', seed = 1 }) {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 680;
  const ctx = c.getContext('2d');
  const rand = rng(seed);

  ctx.save();
  ctx.beginPath();
  const cx = 384, cy = 326;
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    let rx = 328, ry = 248, wob = 1;
    if (shape === 'cloud') {
      // 柔和蓬松云朵波浪轮廓（适合 2019 巴士、2021 金杯大岛、2022 飞机）
      rx = 334; ry = 252;
      wob = 1 + Math.sin(a * 5 + seed) * 0.065 + Math.cos(a * 3 - 0.6) * 0.045;
    } else if (shape === 'drop') {
      // 倾斜水滴/鹅卵石轮廓（适合 2018、2024）
      rx = 322; ry = 238;
      wob = 1 + Math.cos(a - 0.5) * 0.08 + Math.sin(a * 3 + seed) * 0.05;
    } else if (shape === 'splash') {
      // 不规则手绘水彩斑块（适合 2020）
      rx = 316; ry = 258;
      wob = 1 + Math.sin(a * 4 + seed) * 0.07 + Math.cos(a * 2 + 0.8) * 0.055;
    } else {
      // 宽润手绘草坡轮廓（适合 2017、2023）
      rx = 338; ry = 258;
      wob = 1 + Math.sin(a * 3 + seed) * 0.05 + Math.cos(a * 2 - 0.4) * 0.06;
    }
    const px = cx + Math.cos(a) * rx * wob;
    const py = cy + Math.sin(a) * ry * wob;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.clip();

  ctx.lineCap = 'round';
  for (let i = -24; i < 64; i++) {
    const t = (i + 24) / 88;
    const rgb = (rgbB && t > 0.48) ? rgbB : rgbA;
    const alpha = 0.36 + rand() * 0.24;
    ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
    ctx.lineWidth = 18 + rand() * 14;
    const x0 = -120 + i * 18 + (rand() - 0.5) * 18;
    const y0 = 640 + (rand() - 0.5) * 20;
    const x1 = x0 + 430 + (rand() - 0.5) * 24;
    const y1 = 20 + (rand() - 0.5) * 20;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  const g = ctx.createRadialGradient(cx, cy - 10, 40, cx, cy, 330);
  g.addColorStop(0, `rgba(${rgbA}, 0.36)`);
  g.addColorStop(1, `rgba(${rgbB || rgbA}, 0.04)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 68px "Arial Rounded MT Bold", ${FONT}`;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(253, 251, 247, 0.90)';
  ctx.strokeText(yearText, cx, 526);
  ctx.fillStyle = '#2E2925';
  ctx.fillText(yearText, cx, 526);

  if (subText) {
    ctx.font = `400 34px ${FONT}`;
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(253, 251, 247, 0.92)';
    ctx.strokeText(subText, cx, 594);
    ctx.fillStyle = '#47403A';
    ctx.fillText(subText, cx, 594);
  }
  ctx.restore();

  crayonGrain(ctx, c.width, c.height, 0.22, seed + 7);
  return canvasTexture(c);
}

// 节点间彩色手绘虚线弯弧箭头贴图
function makeDashedConnectorTex(colorHex = '#88B884', curveSign = 1, seed = 11) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 220;
  const ctx = c.getContext('2d');
  const cy = 110;
  const arch = -curveSign * 42;

  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24;
    pts.push([44 + u * 412, cy + Math.sin(u * Math.PI) * arch]);
  }
  for (let i = 0; i < pts.length - 1; i += 2) {
    roughLine(ctx, [pts[i], pts[i + 1]], { color: colorHex, width: 7.5, passes: 3, jitter: 1.3, seed: seed + i });
  }
  const tip = pts[pts.length - 1];
  const prev = pts[pts.length - 3];
  const ang = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]);
  const head = [
    [tip[0] - Math.cos(ang - 0.58) * 32, tip[1] - Math.sin(ang - 0.58) * 32],
    tip,
    [tip[0] - Math.cos(ang + 0.58) * 32, tip[1] - Math.sin(ang + 0.58) * 32],
  ];
  roughLine(ctx, subdivide(head, 6), { color: colorHex, width: 8, passes: 3, jitter: 1.2, seed: seed + 99 });
  crayonGrain(ctx, c.width, c.height, 0.18, seed + 55);
  return canvasTexture(c);
}

// 起点珊瑚燕尾旗面无痕透明文字贴图
function makePennantLabelTex(text = '九周年大事记') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 180;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.font = `400 64px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(182, 86, 68, 0.35)';
  ctx.strokeText(text, 240, 92);
  ctx.fillStyle = '#FDF6EC';
  ctx.fillText(text, 240, 92);
  return canvasTexture(c);
}

// 赛事小围挡广告板贴面
function makeBarrierBoardTex(label, bgHex, accentHex, seed = 1) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(16, 16, 480, 128);
  ctx.font = `400 38px ${FONT}`;
  ctx.fillStyle = '#FFFDF8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 82);
  crayonGrain(ctx, 512, 160, 0.18, seed);
  return canvasTexture(c);
}

// 通用圆润黏土小动物讲解员 / 球迷生成器（身高按 1.22m 与主角吕孟洋 & 孟新艺严格统一比例！）
function buildCuteAnimalFan({ species = 'bear', furHex = 0x9C6B49, shirtHex = 0xD84B3E, stripeHex = 0xFFFDF8, scale = 1.0, waveBoth = false, whistle = false }) {
  const g = new THREE.Group();
  const furMat = clayMat(furHex, 0.85);
  const shirtMat = clayMat(shirtHex, 0.84);
  const stripeMat = clayMat(stripeHex, 0.84);
  const darkMat = clayMat(0x2F2A27, 0.82);
  const muzzleMat = clayMat(0xFBF4EA, 0.86);
  const blushMat = clayMat(0xF29B8E, 0.88);

  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.16, 8, 12), furMat);
  legL.position.set(-0.14, 0.17, 0);
  const legR = legL.clone();
  legR.position.set(0.14, 0.17, 0);
  g.add(legL, legR);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.24, 12, 18), shirtMat);
  torso.position.y = 0.49;
  g.add(torso);
  if (stripeHex !== shirtHex) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.53), stripeMat);
    stripe.position.y = 0.49;
    g.add(stripe);
  }
  if (whistle) {
    // 复刻参考图小熊讲解员胸前银色小哨子挂绳！
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.015, 8, 20), clayMat(0xEFEAE0, 0.85));
    cord.rotation.x = Math.PI * 0.42;
    cord.position.set(0, 0.63, 0.10);
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 12), clayMat(0xDCE2E8, 0.72));
    wh.rotation.z = Math.PI / 2;
    wh.position.set(0, 0.50, 0.26);
    g.add(cord, wh);
  }

  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.20, 8, 12), furMat);
  armL.position.set(-0.32, waveBoth ? 0.68 : 0.63, 0.05);
  armL.rotation.z = 0.72;
  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.20, 8, 12), furMat);
  armR.position.set(0.32, waveBoth ? 0.68 : 0.47, 0.05);
  armR.rotation.z = waveBoth ? -0.72 : -0.35;
  g.add(armL, armR);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 22, 18), furMat);
  head.scale.set(1.06, 0.95, 0.98);
  head.position.y = 0.96;
  g.add(head);

  if (species === 'cat' || species === 'leopard') {
    const earGeo = new THREE.ConeGeometry(0.13, 0.24, 12);
    const earL = new THREE.Mesh(earGeo, furMat);
    earL.position.set(-0.23, 1.25, 0);
    earL.rotation.z = 0.28;
    const earR = new THREE.Mesh(earGeo, furMat);
    earR.position.set(0.23, 1.25, 0);
    earR.rotation.z = -0.28;
    g.add(earL, earR);
  } else {
    const earGeo = new THREE.SphereGeometry(0.12, 14, 12);
    const earL = new THREE.Mesh(earGeo, furMat);
    earL.position.set(-0.25, 1.22, 0);
    const earR = earL.clone();
    earR.position.set(0.25, 1.22, 0);
    g.add(earL, earR);
  }

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), muzzleMat);
  muzzle.scale.set(1.2, 0.85, 0.7);
  muzzle.position.set(0, 0.90, 0.29);
  g.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), darkMat);
  nose.position.set(0, 0.94, 0.37);
  g.add(nose);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), darkMat);
  eyeL.position.set(-0.13, 0.99, 0.31);
  const eyeR = eyeL.clone();
  eyeR.position.set(0.13, 0.99, 0.31);
  g.add(eyeL, eyeR);

  const blL = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), blushMat);
  blL.scale.set(1.2, 0.7, 0.4);
  blL.position.set(-0.21, 0.91, 0.28);
  const blR = blL.clone();
  blR.position.set(0.21, 0.91, 0.28);
  g.add(blL, blR);

  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.88),
    new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.42, toneMapped: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.008;
  g.add(sh);

  g.scale.setScalar(scale);
  return g;
}

function createRoundedStarMesh(outerR = 0.24, innerR = 0.12, depth = 0.09, hex = 0xF4C44E) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.36,
    bevelSize: outerR * 0.12,
    bevelSegments: 3,
  });
  geo.center();
  return new THREE.Mesh(geo, clayMat(hex, 0.76, 0.0));
}

export class ChronicleZone {
  constructor(scene, world, cx = -11.4, cz = -12.6, { playerStore, italyFlipScene = null, onJumpToGacha, onCollectStarShowcase = null } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx; // 以 2017 起点作为园区左下锚点
    this.cz = cz;
    this.rotY = 0;
    this.scale = 1.0;
    this.buildSpeed = 1.0;
    this.state = 'dormant'; // 'dormant' | 'building' | 'ready'
    this.playerStore = playerStore;
    this.italyFlipScene = italyFlipScene;
    this.onJumpToGacha = onJumpToGacha;
    this.onCollectStarShowcase = onCollectStarShowcase;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.scene.add(this.root);

    this.nodes = [];
    this.buntingCordGroups = [];
    this.megaphoneCones = [];
    this.tvScreens = [];
    this.clickables = [];
    this.colliders = [];

    this.portalArrow = null;
    this.portalHit = null;
    this.startFlagGroup = null;
    this.startFlagCloth = null;

    this.tourActive = false;
    this.tourTime = 0;
    this.tourPlayedOnce = false;
    this.tourCurve = null;
    this.time = 0;

    this.dialogueUI = getStoryDialogueUI();
    this.initDOM();
  }

  // 三幕曲水开放式游园动线（大中小非均质节奏 + 图3启发的波浪起伏线路）：
  // 2017(大草坡) → 2018(小岛) → 2019(左上蓝云巴士) → 2020(小拐角) → 2021(中庭暖金大主角) → 2022(小云) → 2023(看台) → 2024(战旗) → 2026(东北巅峰空翻主秀场!)
  static NODE_DEFS = [
    {
      year: '2017', title: '梦想启航', sub: '2017起点',
      dx: 0.0, dz: 0.0, padW: 6.0, padD: 4.9, shape: 'hill', rotDeg: -22, rgbA: '146, 206, 134', rgbB: '166, 222, 178',
      speaker: '小将讲解员', speakerColor: '#E8823E',
      storyHtml: '欢迎来到<b class="hl">2017起点</b>！这里是中国足球小将梦想启航的地方，听完故事就送你<b class="hl">纪念徽章</b>哦~',
    },
    {
      year: '2018', title: '初露锋芒', sub: '',
      dx: 5.2, dz: -3.2, padW: 4.1, padD: 3.5, shape: 'drop', rotDeg: -12, rgbA: '158, 214, 194', rgbB: null,
      speaker: '2018 集结教练', speakerColor: '#4E82C6',
      storyHtml: '2018 年小将们第一次全国集结出征，用<b class="hl">绕桩苦练与拼搏</b>打出漂亮开局！这枚<b class="hl">2018纪念徽章</b>送给你~',
    },
    {
      year: '2019', title: '远征巴士', sub: '',
      dx: 1.6, dz: -8.2, padW: 5.1, padD: 4.1, shape: 'cloud', rotDeg: -30, rgbA: '154, 200, 238', rgbB: null,
      speaker: '2019 远征领队', speakerColor: '#DF8544',
      storyHtml: '嘀嘀！2019 年我们坐着<b class="hl">大巴车南征北战</b>，横跨大半个中国切磋球技，收好这枚<b class="hl">远征纪念徽章</b>吧！',
    },
    {
      year: '2020', title: '星夜坚守', sub: '',
      dx: 8.4, dz: -9.2, padW: 4.1, padD: 3.5, shape: 'splash', rotDeg: -18, rgbA: '176, 218, 164', rgbB: null,
      speaker: '2020 夜训队长', speakerColor: '#5B9A76',
      storyHtml: '哪怕 2020 年赛程波折，球场边的<b class="hl">暖光路灯与战术板</b>也从未熄灭！坚持热爱的<b class="hl">2020徽章</b>归你啦~',
    },
    {
      year: '2021', title: '首夺金杯', sub: '',
      dx: 12.6, dz: -3.6, padW: 6.3, padD: 5.2, shape: 'cloud', rotDeg: -26, rgbA: '250, 224, 116', rgbB: '252, 234, 148',
      speaker: '捧杯小粉猫', speakerColor: '#E27A94',
      storyHtml: '耶！！2021 年我们一起举起了闪闪发光的<b class="hl">冠军金杯</b>！快收下这枚带着欢呼声的<b class="hl">荣耀金杯徽章</b>~',
    },
    {
      year: '2022', title: '留洋远航', sub: '',
      dx: 19.4, dz: -1.8, padW: 4.4, padD: 3.6, shape: 'cloud', rotDeg: -16, rgbA: '188, 192, 240', rgbB: null,
      speaker: '留洋小飞手', speakerColor: '#6C7EC9',
      storyHtml: '2022 年小将们拉着行李箱<b class="hl">飞向欧洲赛场</b>，与世界强队正面交锋！这枚<b class="hl">远航徽章</b>见证勇气！',
    },
    {
      year: '2023', title: '主场山呼', sub: '',
      dx: 23.8, dz: -7.2, padW: 5.2, padD: 4.2, shape: 'hill', rotDeg: -34, rgbA: '248, 198, 154', rgbB: null,
      speaker: '主场鼓手小豹', speakerColor: '#D95D4E',
      storyHtml: '咚咚咚！2023 年看台上的<b class="hl">呐喊与战鼓声</b>响彻球场，感谢每一位陪小将奔跑的球迷！送你<b class="hl">主场徽章</b>~',
    },
    {
      year: '2024', title: '荣耀战旗', sub: '',
      dx: 17.2, dz: -11.6, padW: 5.1, padD: 4.2, shape: 'drop', rotDeg: -22, rgbA: '246, 184, 134', rgbB: null,
      speaker: '荣誉掌旗手', speakerColor: '#C8483C',
      storyHtml: '红金战旗猎猎飘扬！前面东北高地就是 <b class="hl">2026 意大利夺冠空翻主秀场</b> 啦，快去找孟新艺看后空翻并领围巾吧~',
    },
  ];

  // 2026 意大利夺冠空翻主秀场在游园动线中的巅峰相对坐标（对应世界 (+11.0, -25.7)）
  static FINALE_2026_LOCAL = { dx: 24.5, dz: -14.2 };

  get standSpot() {
    return new THREE.Vector3(this.cx - 1.2, 0, this.cz + 2.4);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx + 0.3, 0.75, this.cz - 0.2);
  }

  syncColliders() {
    this.colliders.forEach((col) => {
      col.x = this.cx + col.lx * this.scale;
      col.z = this.cz + col.lz * this.scale;
    });
  }

  initDOM() {
    const style = document.createElement('style');
    style.textContent = `
      .chronicle-tour-bar {
        position: fixed;
        top: max(18px, env(safe-area-inset-top, 18px));
        left: 50%;
        transform: translateX(-50%) translateY(-14px);
        z-index: 38;
        display: flex;
        align-items: center;
        gap: 10px;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.28s ease, transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
        font-family: ${FONT};
      }
      .chronicle-tour-bar.visible {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
        pointer-events: auto;
      }
      .chronicle-year-pill {
        background: #FFFDF8;
        color: #342E29;
        border: 2.5px solid #3A332E;
        border-radius: 999px;
        padding: 7px 20px;
        font-size: 15.5px;
        box-shadow: 0 4px 0 #3A332E, 0 8px 20px rgba(45, 38, 30, 0.16);
        white-space: nowrap;
      }
      .chronicle-skip-btn {
        background: rgba(252, 251, 247, 0.94);
        color: #5C5248;
        border: 2px solid #3A332E;
        border-radius: 999px;
        padding: 6px 14px;
        font-family: ${FONT};
        font-size: 13px;
        cursor: pointer;
        box-shadow: 0 2px 0 #3A332E;
        white-space: nowrap;
        flex-shrink: 0;
      }
      @media (max-width: 640px) {
        .chronicle-tour-bar {
          top: max(70px, calc(env(safe-area-inset-top, 14px) + 56px));
          left: 14px;
          right: 14px;
          transform: translateY(-14px);
          justify-content: center;
          gap: 6px;
        }
        .chronicle-tour-bar.visible { transform: translateY(0); }
        .chronicle-year-pill {
          font-size: 13px;
          padding: 6px 12px;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .chronicle-skip-btn { font-size: 12px; padding: 5px 10px; }
      }

      .chronicle-toast {
        position: fixed;
        top: max(68px, env(safe-area-inset-top, 68px));
        left: 50%;
        transform: translateX(-50%) translateY(-10px);
        z-index: 39;
        background: #FFFDF8;
        border: 2.5px solid #3A332E;
        border-radius: 999px;
        padding: 8px 18px;
        font-family: ${FONT};
        font-size: 14px;
        color: #342E29;
        box-shadow: 0 4px 0 #3A332E, 0 10px 22px rgba(0,0,0,0.14);
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.25s ease, transform 0.25s ease;
        white-space: nowrap;
      }
      .chronicle-toast.visible {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    `;
    document.head.appendChild(style);

    this.tourBarEl = document.createElement('div');
    this.tourBarEl.className = 'chronicle-tour-bar';
    this.tourBarEl.innerHTML = `
      <div class="chronicle-year-pill" id="ch-year-pill">🚩 2017 · 梦想启航</div>
      <button type="button" class="chronicle-skip-btn" id="ch-skip-tour">跳过巡礼 ›</button>
    `;
    document.body.appendChild(this.tourBarEl);

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'chronicle-toast';
    document.body.appendChild(this.toastEl);

    this.tourBarEl.querySelector('#ch-skip-tour').addEventListener('click', (e) => {
      e.stopPropagation();
      this.finishTourAndOpenDialog();
    });
  }

  showToast(msg) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('visible');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toastEl.classList.remove('visible'), 2900);
  }

  // 扫镜回退起点后弹出参考图同款「小将讲解员」暖奶油云朵对话框（零遮挡底栏！）
  openQuestDialog() {
    const stamps = this.playerStore?.getChronicleStampsCount?.() ?? 0;
    const tickets = this.playerStore?.getGachaTickets?.() ?? 1;
    sfx.chime?.(2);
    this.dialogueUI.showDialogue({
      speaker: '小将讲解员',
      speakerColor: '#E8823E',
      html: `欢迎来到<b class="hl">九周年大事记游园步道</b>！顺着曲水路线和各位小将聊聊、收集<b class="hl">纪念徽章（${stamps}/8）</b>与 <b class="hl">2026意大利夺冠围巾</b>，就能回中央广场抽球星卡哦（当前券 ×${tickets}）~`,
      buttons: [
        {
          label: '开始探索园区！',
          kind: 'primary',
          onClick: () => {
            sfx.pop?.(2);
            this.dialogueUI.hideDialogue();
          },
        },
        {
          label: '前往中央抽卡台 →',
          kind: 'gold',
          onClick: () => {
            sfx.boing?.(2);
            this.dialogueUI.hideDialogue();
            this.onJumpToGacha?.();
          },
        },
      ],
    });
  }

  isDialogOpen() {
    return this.dialogueUI.isOpen();
  }

  async init() {
    const defs = ChronicleZone.NODE_DEFS;
    const ownedIds = new Set((this.playerStore?.profile?.inventory || []).map(x => x.id));

    const pathPoints = [...defs.map(d => ({ dx: d.dx, dz: d.dz })), ChronicleZone.FINALE_2026_LOCAL];

    // 0. 铺设顺着 Z-S 曲水波浪动线自然流淌的开放式水彩游园流带（彻底告别僵硬封闭围栏框！）
    const ribbonBounds = { minX: -5.5, maxX: 30.5, minZ: -19.5, maxZ: 4.5 };
    const ribbonW = ribbonBounds.maxX - ribbonBounds.minX;
    const ribbonH = ribbonBounds.maxZ - ribbonBounds.minZ;
    const districtPad = new THREE.Mesh(
      new THREE.PlaneGeometry(ribbonW, ribbonH),
      new THREE.MeshBasicMaterial({
        map: makeWindingParkRibbonTex(pathPoints, ribbonBounds),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    districtPad.rotation.x = -Math.PI / 2;
    districtPad.position.set((ribbonBounds.minX + ribbonBounds.maxX) * 0.5, 0.002, (ribbonBounds.minZ + ribbonBounds.maxZ) * 0.5);
    districtPad.renderOrder = 2;
    this.root.add(districtPad);

    // 1. 构建 2017–2024 八大差异化年份蜡笔岛 + 3D 微缩场景 + 悬浮星章 + 互动热区
    defs.forEach((def, idx) => {
      const nodeGroup = new THREE.Group();
      nodeGroup.position.set(def.dx, 0, def.dz);
      this.root.add(nodeGroup);

      const islandTex = makeNodeCrayonIslandTex({
        yearText: def.year,
        subText: def.sub,
        rgbA: def.rgbA,
        rgbB: def.rgbB,
        shape: def.shape || 'hill',
        seed: 200 + idx * 17,
      });
      const pad = new THREE.Mesh(
        new THREE.PlaneGeometry(def.padW, def.padD),
        new THREE.MeshBasicMaterial({
          map: islandTex,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.rotation.z = THREE.MathUtils.degToRad(def.rotDeg ?? -24);
      pad.position.y = 0.003;
      pad.renderOrder = 3;
      nodeGroup.add(pad);

      const slotGroup = new THREE.Group();
      slotGroup.rotation.y = THREE.MathUtils.degToRad(-24);
      const diorama = this.buildDefaultMilestoneModel(def.year, idx);
      slotGroup.add(diorama);
      slotGroup.scale.setScalar(0.001);
      slotGroup.visible = false;
      nodeGroup.add(slotGroup);

      const stampId = `chronicle_${def.year}`;
      const collected = ownedIds.has(stampId);
      const tokenGroup = new THREE.Group();
      tokenGroup.position.set(def.padW * 0.25, 1.38, def.padD * 0.16);
      tokenGroup.add(createRoundedStarMesh(0.22, 0.11, 0.08, 0xF5C64C));
      tokenGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.024, 10, 26), clayMat(0xFFF3B8, 0.65)));
      tokenGroup.visible = false;
      nodeGroup.add(tokenGroup);

      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.75, 1.75, 2.3, 14),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.set(0, 1.05, 0);
      hitMesh.userData.chronicleNodeIndex = idx;
      nodeGroup.add(hitMesh);
      this.clickables.push(hitMesh);

      const col = { lx: def.dx, lz: def.dz - 0.15, x: this.cx + def.dx, z: this.cz + def.dz - 0.15, r: 1.05, enabled: false };
      if (this.world?.circles) this.world.circles.push(col);
      this.colliders.push(col);

      this.nodes.push({
        idx, def, stampId, collected, nodeGroup, slotGroup, diorama, tokenGroup, hitMesh, col,
        built: false, buildProg: 0, bounce: 0,
      });
    });

    // 2. 地面彩色虚线弧形导向箭头：灵动串联 2017→2018→...→2024→2026（ItalyFlipScene）波浪曲线动线！
    const arrowPalette = ['#88C082', '#7BAEDB', '#7BAEDB', '#8BC48A', '#E4B854', '#989CE0', '#E89B68', '#E57A58'];
    for (let i = 0; i < pathPoints.length - 1; i++) {
      const a = pathPoints[i], b = pathPoints[i + 1];
      const mx = (a.dx + b.dx) * 0.5;
      const mz = (a.dz + b.dz) * 0.5;
      const dist = Math.hypot(b.dx - a.dx, b.dz - a.dz);
      const ang = Math.atan2(b.dz - a.dz, b.dx - a.dx);
      const connLen = Math.max(2.0, dist - 3.3);
      const tex = makeDashedConnectorTex(arrowPalette[i % arrowPalette.length], i % 2 === 0 ? 1 : -1, 40 + i * 7);
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(connLen, connLen * (220 / 512)),
        new THREE.MeshBasicMaterial({
          map: tex, transparent: true, depthWrite: false, toneMapped: false,
          polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
        })
      );
      m.rotation.x = -Math.PI / 2;
      const holder = new THREE.Group();
      holder.position.set(mx, 0.0035, mz);
      holder.rotation.y = -ang;
      holder.add(m);
      m.renderOrder = 4;
      this.root.add(holder);
    }

    // 3. 2017 起点珊瑚红燕尾旗 + 浮动 ⇩ 箭头
    this.buildStartPennantFlag();

    const arrowMat = new THREE.SpriteMaterial({
      map: downArrowTexture(), transparent: true, depthWrite: false, toneMapped: false,
    });
    this.portalArrow = new THREE.Sprite(arrowMat);
    this.portalArrow.scale.set(0.80, 0.88, 1);
    this.portalArrow.position.set(0, 1.35, 0);
    this.portalArrow.renderOrder = 25;
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.4, 2.4, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.set(-0.6, 1.0, 0.5);
    this.root.add(this.portalHit);

    // 4. 沿园区外弧布置松弛灵动的嘉年华氛围道具（彩旗串 + 赛事小围挡 + 3D 小喇叭 + 复古小电视）
    this.buildFestivalPerimeter();

    // 5. 巡礼样条曲线：顺次穿过 2017→...→2024 最终定格在 2026 意大利夺冠空翻主秀场！
    const pts = pathPoints.map(d => new THREE.Vector3(d.dx, 0.85, d.dz));
    this.tourCurve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
  }

  // 图3同款起点小旗子：圆木底座 + 木旗杆 + 圆润 3D 金星顶冠 + 无痕文字珊瑚红燕尾旗
  buildStartPennantFlag() {
    const g = new THREE.Group();
    g.position.set(-2.95, 0, 1.25);
    g.rotation.y = THREE.MathUtils.degToRad(-28);

    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 1.45),
      new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.48, toneMapped: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.006;
    g.add(sh);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.20, 26), clayMat(0xCDB59E, 0.86));
    base.position.y = 0.10;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.112, 2.24, 18), clayMat(0xC5AB92, 0.85));
    pole.position.y = 1.26;
    g.add(base, pole);

    const topStar = createRoundedStarMesh(0.30, 0.15, 0.10, 0xF3C350);
    topStar.position.set(0, 2.48, 0);
    const innerStar = createRoundedStarMesh(0.14, 0.07, 0.125, 0xDC9834);
    innerStar.position.set(0, 2.48, 0);
    g.add(topStar, innerStar);

    const flagShape = new THREE.Shape();
    flagShape.moveTo(0, -0.42);
    flagShape.lineTo(1.86, -0.38);
    flagShape.lineTo(1.52, 0);
    flagShape.lineTo(1.86, 0.38);
    flagShape.lineTo(0, 0.42);
    flagShape.closePath();

    const flagGeo = new THREE.ExtrudeGeometry(flagShape, {
      depth: 0.055, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2,
    });
    const flagMesh = new THREE.Mesh(flagGeo, clayMat(0xE68570, 0.84));

    const frontFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.48, 0.52),
      new THREE.MeshBasicMaterial({ map: makePennantLabelTex('九周年大事记'), transparent: true, depthWrite: false, toneMapped: false })
    );
    frontFace.position.set(0.78, 0, 0.082);

    const clothPivot = new THREE.Group();
    clothPivot.position.set(0.06, 1.84, -0.028);
    clothPivot.add(flagMesh, frontFace);
    g.add(clothPivot);
    this.startFlagCloth = clothPivot;

    const flagHit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.92, 2.7, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    flagHit.position.set(0.45, 1.35, 0);
    flagHit.userData.isStartFlag = true;
    g.add(flagHit);
    this.clickables.push(flagHit);

    this.startFlagGroup = g;
    this.root.add(g);
  }

  // 非围合、非对称的点睛嘉年华轻点缀（只在核心舞台背侧自然散布，绝不围成一圈栅栏！）
  buildFestivalPerimeter() {
    // 仅保留 2 组高空点睛彩旗：1 组烘托 2021 金杯中庭背侧，1 组点缀 2026 夺冠巅峰背侧
    const buntingSpans = [
      [11.0, -7.2, 16.6, -7.6],
      [21.0, -17.6, 28.2, -16.8],
    ];
    const pennantColors = [0xEA6E59, 0xF4C44E, 0x6FA9DF, 0x7EC696, 0xF39E68];
    const postMat = clayMat(0xC6AD94, 0.86);
    const cordMat = clayMat(0x8C7B6B, 0.9);

    buntingSpans.forEach(([x0, z0, x1, z1], sIdx) => {
      const grp = new THREE.Group();
      [[x0, z0], [x1, z1]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.076, 1.88, 12), postMat);
        post.position.set(px, 0.94, pz);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 10), clayMat(0xF4C44E, 0.8));
        knob.position.set(px, 1.92, pz);
        grp.add(post, knob);
      });

      const cordGroup = new THREE.Group();
      const ropePts = [];
      for (let r = 0; r <= 12; r++) {
        const u = r / 12;
        ropePts.push(new THREE.Vector3(
          THREE.MathUtils.lerp(x0, x1, u),
          1.82 - Math.sin(u * Math.PI) * 0.24,
          THREE.MathUtils.lerp(z0, z1, u)
        ));
      }
      cordGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ropePts), 16, 0.017, 6, false), cordMat));

      const count = 7;
      for (let k = 1; k < count; k++) {
        const u = k / count;
        const px = THREE.MathUtils.lerp(x0, x1, u);
        const pz = THREE.MathUtils.lerp(z0, z1, u);
        const py = 1.82 - Math.sin(u * Math.PI) * 0.24;
        const tri = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 0.32, 3),
          clayMat(pennantColors[(sIdx + k) % pennantColors.length], 0.84)
        );
        tri.position.set(px, py - 0.15, pz);
        tri.rotation.x = Math.PI;
        tri.rotation.y = Math.atan2(x1 - x0, z1 - z0);
        cordGroup.add(tri);
      }
      grp.add(cordGroup);
      this.buntingCordGroups.push({ cordGroup, phase: sIdx * 1.1 });
      this.root.add(grp);
    });

    // 仅保留 2 块不对称低矮赛事牌（起点入口一侧 + 2026 巅峰高地侧旁）
    const barriers = [
      { x: 3.8,  z: 1.8,   rot: -24, label: '★ 9TH 足球小将 ★',    bg: '#5B8EC9', acc: '#F5C856' },
      { x: 20.6, z: -15.6, rot: -16, label: '★ 2026 意大利冠军 ★', bg: '#2B5BB8', acc: '#F5C856' },
    ];
    barriers.forEach((b, idx) => {
      const bg = new THREE.Group();
      bg.position.set(b.x, 0, b.z);
      bg.rotation.y = THREE.MathUtils.degToRad(b.rot);
      const boardBody = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.54, 0.17), clayMat(0xFAF4E8, 0.86));
      boardBody.position.y = 0.28;
      boardBody.rotation.x = -0.14;
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(1.94, 0.46),
        new THREE.MeshBasicMaterial({ map: makeBarrierBoardTex(b.label, b.bg, b.acc, 90 + idx), toneMapped: false })
      );
      face.position.set(0, 0.29, 0.09);
      face.rotation.x = -0.14;
      bg.add(boardBody, face);
      this.root.add(bg);
    });

    // 2 只三脚架 3D 助威小喇叭（起点迎宾 + 2026 夺冠欢呼）
    const horns = [
      { x: -3.2, z: -2.4,  rot: 34 },
      { x: 28.6, z: -12.6, rot: -42 },
    ];
    horns.forEach((h, idx) => {
      const hg = new THREE.Group();
      hg.position.set(h.x, 0, h.z);
      hg.rotation.y = THREE.MathUtils.degToRad(h.rot);

      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.26, 0.68, 12), clayMat(0x6E5D50, 0.88));
      stand.position.y = 0.34;
      hg.add(stand);

      const conePivot = new THREE.Group();
      conePivot.position.set(0, 0.78, 0);
      conePivot.rotation.x = -0.20;
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.095, 0.60, 22, 1, false), clayMat(0xE46C58, 0.82));
      cone.rotation.x = Math.PI / 2;
      cone.position.z = 0.20;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.042, 10, 22), clayMat(0xFAF3E6, 0.84));
      rim.position.set(0, 0, 0.50);
      const innerDark = new THREE.Mesh(new THREE.CircleGeometry(0.29, 18), clayMat(0x4A3832, 0.9));
      innerDark.position.set(0, 0, 0.505);
      const rear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), clayMat(0xF4C44E, 0.82));
      rear.position.set(0, 0, -0.09);
      conePivot.add(cone, rim, innerDark, rear);
      hg.add(conePivot);

      this.megaphoneCones.push({ conePivot, phase: idx * 1.6 });
      this.root.add(hg);
    });

    // 2 台兔耳天线 3D 复古小电视（错落点缀在 2019 拐角与 2023 主场旁）
    const tvs = [
      { x: 4.8,  z: -10.8, rot: -26, shell: 0x89B5E2 },
      { x: 26.8, z: -4.8,  rot: -32, shell: 0xF2C66D },
    ];
    tvs.forEach((tv, idx) => {
      const tg = new THREE.Group();
      tg.position.set(tv.x, 0, tv.z);
      tg.rotation.y = THREE.MathUtils.degToRad(tv.rot);

      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.26, 18), clayMat(0xC4A88E, 0.88));
      stool.position.y = 0.13;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.68, 0.58), clayMat(tv.shell, 0.82));
      box.position.y = 0.60;
      const screenMat = new THREE.MeshStandardMaterial({
        color: 0x9BE0B8, emissive: 0x4CB888, emissiveIntensity: 0.35, roughness: 0.45,
      });
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.46), screenMat);
      scr.position.set(-0.05, 0.61, 0.296);
      tg.add(stool, box, scr);
      this.tvScreens.push({ mat: screenMat, phase: idx * 1.3 });

      [-1, 1].forEach((side) => {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), clayMat(0x5A524C, 0.8));
        ant.position.set(side * 0.15, 1.10, 0);
        ant.rotation.z = -side * 0.48;
        tg.add(ant);
      });
      this.root.add(tg);
    });
  }

  // 构建 2017–2024 八大年份微缩立体场景（尺度与 2026 ItalyFlipScene 的 1.24m 小熊严格统一！）
  buildDefaultMilestoneModel(year) {
    const g = new THREE.Group();

    if (year === '2017') {
      // 参考图 2017 起点：迷你球门 + 红衣带银哨小熊「小将讲解员」+ 足球 + 角旗！
      const postMat = clayMat(0xFAF7F0, 0.82);
      const goalG = new THREE.Group();
      goalG.position.set(-0.82, 0, -0.45);
      goalG.rotation.y = 0.28;
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.28, 12), postMat);
      pL.position.set(-1.0, 0.64, 0);
      const pR = pL.clone(); pR.position.set(1.0, 0.64, 0);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.08, 12), postMat);
      bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.28, 0);
      const backBar = bar.clone(); backBar.position.set(0, 0.06, -0.62);
      goalG.add(pL, pR, bar, backBar);
      for (let k = -4; k <= 4; k++) {
        const net = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.38, 6), clayMat(0xE2DDD4, 0.9));
        net.position.set(k * 0.22, 0.66, -0.31);
        net.rotation.x = 0.45;
        goalG.add(net);
      }
      g.add(goalG);

      // 参考图红球衣+小哨子的可爱棕熊讲解员！
      const bear = buildCuteAnimalFan({
        species: 'bear', furHex: 0x9C6B49, shirtHex: 0xD64E3E, stripeHex: 0xD64E3E, scale: 1.02, whistle: true,
      });
      bear.position.set(0.86, 0, 0.12);
      bear.rotation.y = -0.35;
      g.add(bear);

      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), clayMat(0xFFFDF8, 0.8));
      ball.position.set(-0.22, 0.22, 0.48);
      g.add(ball);
    } else if (year === '2018') {
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.98, 0.20), clayMat(0x486A94, 0.84));
      board.position.set(-0.32, 0.76, -0.30);
      const leg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.72, 10), clayMat(0xC2A58A, 0.86));
      leg1.position.set(-0.85, 0.36, -0.30);
      const leg2 = leg1.clone(); leg2.position.set(0.20, 0.36, -0.30);
      const cardL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.64, 0.24), clayMat(0xFFFDF8, 0.82));
      cardL.position.set(-0.68, 0.78, -0.30);
      const cardR = cardL.clone(); cardR.position.set(0.02, 0.78, -0.30);
      g.add(board, leg1, leg2, cardL, cardR);

      [[-0.88, 0.52], [-0.12, 0.68], [0.62, 0.48]].forEach(([cx, cz]) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 16), clayMat(0xEA7E48, 0.84));
        cone.position.set(cx, 0.26, cz);
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.036, 8, 16), clayMat(0xFFFDF8, 0.84));
        band.rotation.x = Math.PI / 2; band.position.set(cx, 0.26, cz);
        g.add(cone, band);
      });
      const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.38, 10, 14), clayMat(0x7DB5E6, 0.82));
      boot.rotation.z = Math.PI / 2; boot.position.set(1.06, 0.26, -0.05);
      g.add(boot);
    } else if (year === '2019') {
      const bus = new THREE.Group();
      bus.rotation.y = -0.32;
      const lower = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.68, 1.18), clayMat(0xE88D4F, 0.84));
      lower.position.y = 0.54;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.62, 1.12), clayMat(0xFAF3E6, 0.84));
      upper.position.y = 1.12;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.13, 0.88), clayMat(0xE8C688, 0.86));
      roof.position.y = 1.48;
      bus.add(lower, upper, roof);

      const winMat = clayMat(0x9BC4E2, 0.65);
      const frontWin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.92), winMat);
      frontWin.position.set(-1.06, 1.10, 0);
      bus.add(frontWin);
      [-0.58, 0, 0.58].forEach((wx) => {
        const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 1.15), winMat);
        sideWin.position.set(wx, 1.10, 0);
        bus.add(sideWin);
      });
      [[-0.68, 0.56], [0.68, 0.56], [-0.68, -0.56], [0.68, -0.56]].forEach(([wx, wz]) => {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.20, 18), clayMat(0x3E3834, 0.88));
        wheel.rotation.x = Math.PI / 2; wheel.position.set(wx, 0.26, wz);
        bus.add(wheel);
      });
      g.add(bus);
    } else if (year === '2020') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 2.15, 14), clayMat(0x525B66, 0.84));
      pole.position.set(-0.82, 1.08, -0.22);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.68, 10), clayMat(0x525B66, 0.84));
      arm.rotation.z = Math.PI / 2; arm.position.set(-0.50, 2.10, -0.22);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 16, 14),
        new THREE.MeshStandardMaterial({ color: 0xFFF4B8, emissive: 0xF5C856, emissiveIntensity: 0.72, roughness: 0.45 })
      );
      bulb.position.set(-0.18, 1.96, -0.22);
      g.add(pole, arm, bulb);

      const easel = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.90, 0.13), clayMat(0x5B9279, 0.85));
      easel.position.set(0.42, 0.88, -0.08); easel.rotation.x = -0.15;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.02, 0.09), clayMat(0xC9A882, 0.86));
      frame.position.set(0.42, 0.88, -0.11); frame.rotation.x = -0.15;
      const eLeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.08, 8), clayMat(0xC9A882, 0.86));
      eLeg1.position.set(-0.02, 0.48, -0.08);
      const eLeg2 = eLeg1.clone(); eLeg2.position.set(0.86, 0.48, -0.08);
      g.add(frame, easel, eLeg1, eLeg2);
    } else if (year === '2021') {
      const trophy = new THREE.Group();
      trophy.position.set(-0.52, 0, -0.05);
      const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.60, 0.22, 24), clayMat(0x6D523E, 0.86));
      ped1.position.y = 0.11;
      const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.20, 24), clayMat(0x8B6950, 0.86));
      ped2.position.y = 0.30;
      const goldMat = clayMat(0xF3BE4C, 0.74, 0.0);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.44, 18), goldMat);
      stem.position.y = 0.58;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.28, 0.82, 26), goldMat);
      bowl.position.y = 1.18;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 12, 28), goldMat);
      rim.rotation.x = Math.PI / 2; rim.position.y = 1.58;
      [-1, 1].forEach((s) => {
        const ear = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 10, 20, Math.PI), goldMat);
        ear.position.set(s * 0.52, 1.20, 0); ear.rotation.z = s * (-Math.PI / 2);
        trophy.add(ear);
      });
      trophy.add(ped1, ped2, stem, bowl, rim);
      g.add(trophy);

      const pinkCat = buildCuteAnimalFan({
        species: 'cat', furHex: 0xF5A8BA, shirtHex: 0x84B4E4, stripeHex: 0xFFFDF8, scale: 1.05, waveBoth: true,
      });
      pinkCat.position.set(0.84, 0, 0.12); pinkCat.rotation.y = -0.25;
      g.add(pinkCat);
    } else if (year === '2022') {
      const cloudMat = clayMat(0xFAF8F4, 0.9);
      [[-0.45, 0.24, 0, 0.48], [0.05, 0.30, -0.08, 0.58], [0.56, 0.22, 0.06, 0.42]].forEach(([cx, cy, cz, r]) => {
        const cl = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), cloudMat);
        cl.scale.set(1.2, 0.72, 1.0); cl.position.set(cx - 0.26, cy, cz);
        g.add(cl);
      });
      const plane = new THREE.Group();
      plane.position.set(-0.18, 1.10, -0.04); plane.rotation.set(-0.12, 0.35, 0.24);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.30, 1.08, 12, 18), clayMat(0xFAF4E8, 0.82));
      body.rotation.z = Math.PI / 2;
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.085, 1.92), clayMat(0xE46D58, 0.84));
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.095), clayMat(0xE46D58, 0.84));
      tail.position.set(-0.58, 0.26, 0);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), clayMat(0x5E96D2, 0.8));
      nose.position.set(0.68, 0.05, 0);
      plane.add(body, wing, tail, nose);
      g.add(plane);

      const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.54, 0.40), clayMat(0xD89B56, 0.86));
      trunk.position.set(0.98, 0.27, 0.32); trunk.rotation.y = -0.35;
      g.add(trunk);
    } else if (year === '2023') {
      [0, 1, 2].forEach((tier) => {
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(2.30 - tier * 0.16, 0.30, 0.52),
          clayMat(tier % 2 === 0 ? 0x6E9ED6 : 0xFAF3E6, 0.86)
        );
        step.position.set(-0.22, 0.15 + tier * 0.28, -0.14 - tier * 0.38);
        g.add(step);
      });
      const fanA = buildCuteAnimalFan({ species: 'leopard', furHex: 0xCFD5DC, shirtHex: 0xE26252, stripeHex: 0xFFFDF8, scale: 0.84, waveBoth: true });
      fanA.position.set(-0.72, 0.58, -0.52);
      const fanB = buildCuteAnimalFan({ species: 'bear', furHex: 0xE8BA5A, shirtHex: 0x5B8EC9, stripeHex: 0xFFFDF8, scale: 0.84, waveBoth: true });
      fanB.position.set(0.28, 0.58, -0.52);
      g.add(fanA, fanB);

      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.48, 22), clayMat(0xD65346, 0.82));
      drum.rotation.x = Math.PI / 3; drum.position.set(1.02, 0.42, 0.40);
      const drumFace = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.51, 22), clayMat(0xFAF3E2, 0.85));
      drumFace.rotation.x = Math.PI / 3; drumFace.position.set(1.02, 0.42, 0.40);
      g.add(drum, drumFace);
    } else {
      // 2024 荣耀战旗
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.66, 0.20, 26), clayMat(0xB89474, 0.86));
      base.position.y = 0.10;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 2.15, 18), clayMat(0xA68060, 0.86));
      post.position.y = 1.16;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.08, 18), clayMat(0x9C7556, 0.86));
      bar.rotation.z = Math.PI / 2; bar.position.y = 2.16;
      g.add(base, post, bar);

      [-0.54, 0.54].forEach((bx) => {
        const banner = new THREE.Group();
        banner.position.set(bx, 1.48, 0.06);
        const redCloth = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.24, 0.055), clayMat(0xC83E34, 0.82));
        const goldBorder = new THREE.Mesh(new THREE.BoxGeometry(0.80, 1.32, 0.038), clayMat(0xE8B84B, 0.78));
        const star = createRoundedStarMesh(0.14, 0.07, 0.048, 0xF6CF57);
        star.position.set(0, 0.15, 0.048);
        banner.add(goldBorder, redCloth, star);
        for (let t = -3; t <= 3; t++) {
          const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.18, 6), clayMat(0xE8B84B, 0.8));
          tassel.position.set(t * 0.105, -0.74, 0);
          banner.add(tassel);
        }
        g.add(banner);
      });
    }
    return g;
  }

  replaceNodeModel(yearStr, customObject3D) {
    const node = this.nodes.find(n => n.def.year === String(yearStr));
    if (!node) return false;
    node.slotGroup.remove(node.diorama);
    node.diorama = customObject3D;
    node.slotGroup.add(customObject3D);
    return true;
  }

  startTour() {
    if (this.tourActive) return;
    initAudio();
    this.dialogueUI.hideDialogue();
    this.state = 'building';
    this.tourActive = true;
    this.tourPlayedOnce = true;
    this.tourTime = 0;
    if (this.portalArrow) this.portalArrow.visible = false;
    this.tourBarEl.classList.add('visible');
    sfx.rise?.();
  }

  finishTourAndOpenDialog() {
    this.tourActive = false;
    this.tourBarEl.classList.remove('visible');
    this.forceBuilt();
    this.openQuestDialog();
  }

  triggerBuild() {
    if (!this.tourPlayedOnce) {
      this.startTour();
      return;
    }
    this.forceBuilt();
  }

  replayBuild(speed = 1.0) {
    this.buildSpeed = speed;
    this.nodes.forEach((n) => {
      n.built = false;
      n.buildProg = 0;
      n.slotGroup.scale.setScalar(0.001);
      n.slotGroup.visible = false;
      n.tokenGroup.visible = false;
      n.col.enabled = false;
    });
    this.tourPlayedOnce = false;
    this.startTour();
  }

  forceBuilt() {
    this.state = 'ready';
    if (this.portalArrow) this.portalArrow.visible = false;
    this.nodes.forEach((n) => {
      n.built = true;
      n.buildProg = 1;
      n.slotGroup.visible = true;
      n.slotGroup.scale.setScalar(1);
      n.tokenGroup.visible = !n.collected;
      n.col.enabled = true;
    });
    this.syncColliders();
  }

  async collectNodeStamp(node, { openCharacterDialogue = false } = {}) {
    const wasCollected = node.collected;
    node.bounce = 1.15;

    const showNodeDialogue = () => {
      sfx.pop?.(2);
      const count = this.playerStore?.getChronicleStampsCount?.() ?? 0;
      this.dialogueUI.showDialogue({
        speaker: node.def.speaker,
        speakerColor: node.def.speakerColor,
        html: node.def.storyHtml,
        hint: wasCollected ? `已收录徽章 (${count}/8) · 点击继续 ▼` : `获得「${node.def.year}纪念星章」✓ · 点击继续 ▼`,
      });
    };

    if (!wasCollected) {
      // 隐藏前先读取星星 3D 世界坐标，用于「星星从场景弹出 → 屏幕中央闪光 → 飞入右下角小背包」动画！
      const starWorldPos = new THREE.Vector3();
      node.tokenGroup.updateWorldMatrix(true, false);
      node.tokenGroup.getWorldPosition(starWorldPos);

      node.collected = true;
      node.tokenGroup.visible = false;
      sfx.stampCollect?.(node.idx);

      let count = 1;
      let grantedTicket = false;
      if (this.playerStore) {
        await this.playerStore.collectItem({
          id: node.stampId,
          name: `${node.def.year}·${node.def.title}徽章`,
          category: 'chronicle_stamp',
          meta: { year: node.def.year, title: node.def.title },
        });
        count = this.playerStore.getChronicleStampsCount();
        if (count === 1 || count === 3 || count === 6 || count === 8) {
          grantedTicket = !!(await this.playerStore.grantGachaTicket(1, `chronicle_milestone_${count}`));
        }
      }

      if (this.onCollectStarShowcase) {
        this.onCollectStarShowcase({
          year: node.def.year,
          title: node.def.title,
          count,
          grantedTicket,
          worldPos: starWorldPos,
          onComplete: () => {
            if (openCharacterDialogue) showNodeDialogue();
          },
        });
        return;
      }

      if (grantedTicket) {
        sfx.treasure?.();
        this.showToast(`🎉 收集「${node.def.year}·${node.def.title}」星章（${count}/8）！获赠抽卡券 +1 🎟️`);
      } else {
        this.showToast(`⭐ 已收集「${node.def.year}·${node.def.title}」星章（${count}/8）！`);
      }
    } else if (!openCharacterDialogue) {
      sfx.pop?.(node.idx);
    }

    if (openCharacterDialogue) {
      showNodeDialogue();
    }
  }

  handleClick(hitObj) {
    if (!hitObj) return false;
    if (hitObj.userData?.isStartFlag) {
      if (this.tourActive) return true;
      this.startTour();
      return true;
    }
    const idx = hitObj.userData?.chronicleNodeIndex;
    if (typeof idx === 'number' && this.nodes[idx]) {
      const node = this.nodes[idx];
      if (!node.built) this.forceBuilt();
      this.collectNodeStamp(node, { openCharacterDialogue: true });
      return true;
    }
    return false;
  }

  update(dt, activeChar) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.root.scale.setScalar(this.scale);
    this.syncColliders();

    if (this.portalArrow && this.state === 'dormant') {
      this.portalArrow.position.y = 1.30 + Math.sin(this.time * 3.2) * 0.14;
    }

    if (this.startFlagCloth) {
      this.startFlagCloth.rotation.y = Math.sin(this.time * 2.8) * 0.08;
      this.startFlagCloth.rotation.z = Math.sin(this.time * 2.1) * 0.025;
    }

    this.buntingCordGroups.forEach((b) => {
      b.cordGroup.rotation.z = Math.sin(this.time * 2.4 + b.phase) * 0.028;
    });
    this.megaphoneCones.forEach((m) => {
      const p = Math.max(0, Math.sin(this.time * 3.6 + m.phase));
      const s = 1 + p * 0.09;
      m.conePivot.scale.set(s, s, 1 - p * 0.05);
    });
    this.tvScreens.forEach((tv) => {
      tv.mat.emissiveIntensity = 0.28 + 0.18 * Math.sin(this.time * 3.0 + tv.phase);
    });

    this.nodes.forEach((n, i) => {
      if (n.built && n.buildProg < 1) {
        n.buildProg = Math.min(1, n.buildProg + dt * 2.3 * this.buildSpeed);
        const s = Math.max(0.01, easeOutBack(n.buildProg));
        n.slotGroup.scale.setScalar(s);
        if (n.buildProg >= 1 && !n.collected) n.tokenGroup.visible = true;
      } else if (n.built && n.bounce > 0) {
        n.bounce = Math.max(0, n.bounce - dt * 2.6);
        const sq = Math.sin((1 - n.bounce) * Math.PI * 3) * n.bounce * 0.11;
        n.slotGroup.scale.set(1 + sq, 1 - sq, 1 + sq);
      }

      if (n.tokenGroup.visible) {
        n.tokenGroup.rotation.y = this.time * 1.9 + i * 0.6;
        n.tokenGroup.position.y = 1.38 + Math.sin(this.time * 3.0 + i) * 0.14;
      }

      // 玩家漫步靠近节点时自动收集星章，并在 2017 起点首次靠近时贴心弹出参考图同款讲解员对话！
      if (activeChar && n.built && !n.collected && !this.tourActive && !this.dialogueUI.isOpen()) {
        const wx = this.cx + n.def.dx * this.scale;
        const wz = this.cz + n.def.dz * this.scale;
        if (Math.hypot(activeChar.position.x - wx, activeChar.position.z - wz) < 2.6) {
          this.collectNodeStamp(n, { openCharacterDialogue: i === 0 });
        }
      }
    });

    // 首次步入 2017 起点旗子附近自动触发低视角 9 年巡礼扫镜
    if (activeChar && !this.tourPlayedOnce && !this.tourActive) {
      const dStart = Math.hypot(activeChar.position.x - (this.cx - 0.8), activeChar.position.z - (this.cz + 1.0));
      if (dStart < 4.1) {
        this.startTour();
      }
    }

    // ==================== 低视角扫过 2017→2024→2026 意大利空翻主秀场 ====================
    if (this.tourActive && this.tourCurve) {
      this.tourTime += dt * this.buildSpeed;
      const t = this.tourTime;

      if (t < 0.90) {
        if (!this.nodes[0].built) {
          this.nodes[0].built = true;
          this.nodes[0].slotGroup.visible = true;
          this.nodes[0].col.enabled = true;
          sfx.pop?.(0);
        }
        this.tourBarEl.querySelector('#ch-year-pill').textContent = '🚩 2017 · 梦想启航（起点）';
        return {
          target: new THREE.Vector3(this.cx - 0.4, 0.85, this.cz + 0.3),
          pitchDeg: 30,
          yawDeg: -30,
          zoom: 1.22,
          damp: 4.8,
        };
      }

      if (t < 8.10) {
        const sweepU = Math.min(1, (t - 0.90) / 6.50);
        const eU = easeInOutCubic(sweepU);
        const localPt = this.tourCurve.getPointAt(eU);
        const activeIdx = Math.min(8, Math.floor(eU * 8.99));

        for (let k = 0; k <= Math.min(7, activeIdx + 1); k++) {
          if (!this.nodes[k].built) {
            this.nodes[k].built = true;
            this.nodes[k].slotGroup.visible = true;
            this.nodes[k].col.enabled = true;
            sfx.pop?.(k % 5);
          }
        }
        // 镜头扫到 2024~2026 时同步唤醒 2026 意大利夺冠空翻主秀场！
        if (activeIdx >= 7 && this.italyFlipScene && this.italyFlipScene.state === 'dormant') {
          this.italyFlipScene.triggerBuild();
        }

        const caption = activeIdx === 8
          ? '★ 2026 · 意大利夺冠空翻主秀场'
          : `★ ${ChronicleZone.NODE_DEFS[activeIdx].year} · ${ChronicleZone.NODE_DEFS[activeIdx].title}`;
        this.tourBarEl.querySelector('#ch-year-pill').textContent = caption;

        return {
          target: new THREE.Vector3(
            this.cx + localPt.x * this.scale,
            0.90,
            this.cz + localPt.z * this.scale
          ),
          pitchDeg: activeIdx === 8 ? 32 : 30,
          yawDeg: -30,
          zoom: activeIdx === 8 ? 1.16 : 1.18,
          damp: 5.8,
        };
      }

      if (t < 9.35) {
        const backU = easeInOutCubic((t - 8.10) / 1.25);
        const endPt = ChronicleZone.FINALE_2026_LOCAL;
        const tx = THREE.MathUtils.lerp(this.cx + endPt.dx * this.scale, this.cx - 0.8, backU);
        const tz = THREE.MathUtils.lerp(this.cz + endPt.dz * this.scale, this.cz + 1.0, backU);
        this.tourBarEl.querySelector('#ch-year-pill').textContent = '🚩 回到 2017 起点 · 开启园区探索！';
        return {
          target: new THREE.Vector3(tx, 0.72, tz),
          pitchDeg: THREE.MathUtils.lerp(32, 46, backU),
          yawDeg: -32,
          zoom: THREE.MathUtils.lerp(1.16, 1.04, backU),
          damp: 6.5,
        };
      }

      this.finishTourAndOpenDialog();
    }

    return null;
  }
}
