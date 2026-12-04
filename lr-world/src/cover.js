// 开场正俯视方格手账纸封面（严格对齐 ref_01 & ref_02：所有元素直接画在方格纸平面上，无 HTML 弹窗框）
import * as THREE from 'three';
import { FONT, crayonGrain, roughLine, subdivide, drawCheckbox, canvasTexture } from './textures.js';
import { tex, preloadTex, loadAspect } from './world.js';

// 绘制顶部可爱手绘彩虹双猫小徽章
function makeBadgeCanvas() {
  const c = document.createElement('canvas');
  c.width = 420; c.height = 220;
  const ctx = c.getContext('2d');
  const cx = 210, cy = 152;
  // 蜡笔彩虹三道弧
  const arcs = [
    { r: 78, col: '#F2796B' },
    { r: 66, col: '#F6C95E' },
    { r: 54, col: '#7EB3E6' },
  ];
  arcs.forEach((a, idx) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const ang = Math.PI + (i / 24) * Math.PI;
      pts.push([cx + Math.cos(ang) * a.r, cy + Math.sin(ang) * a.r]);
    }
    roughLine(ctx, pts, { color: a.col, width: 9, passes: 3, jitter: 1.4, seed: 10 + idx, alpha: 0.9 });
  });
  // 两只迷你小猫头简笔线稿
  const drawMiniCat = (ox, oy, tint) => {
    ctx.fillStyle = tint;
    ctx.beginPath(); ctx.ellipse(ox, oy, 22, 18, 0, 0, Math.PI * 2); ctx.fill();
    const earL = [[ox - 18, oy - 10], [ox - 22, oy - 26], [ox - 6, oy - 16]];
    const earR = [[ox + 6, oy - 16], [ox + 22, oy - 26], [ox + 18, oy - 10]];
    ctx.beginPath(); earL.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.fill();
    ctx.beginPath(); earR.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.fill();
    const ring = Array.from({ length: 21 }, (_, i) => [ox + Math.cos(i / 20 * 6.283) * 22, oy + Math.sin(i / 20 * 6.283) * 18]);
    roughLine(ctx, ring, { color: '#3b3632', width: 3.2, passes: 2, jitter: 0.8, seed: Math.round(ox) });
    roughLine(ctx, earL, { color: '#3b3632', width: 3.2, passes: 2, jitter: 0.8, seed: Math.round(ox) + 1 });
    roughLine(ctx, earR, { color: '#3b3632', width: 3.2, passes: 2, jitter: 0.8, seed: Math.round(ox) + 2 });
    ctx.fillStyle = '#3b3632';
    ctx.beginPath(); ctx.arc(ox - 7, oy - 1, 2.6, 0, Math.PI * 2); ctx.arc(ox + 7, oy - 1, 2.6, 0, Math.PI * 2); ctx.fill();
    roughLine(ctx, [[ox - 3, oy + 5], [ox, oy + 3], [ox + 3, oy + 5]], { color: '#D97B66', width: 2.6, passes: 2, seed: 3 });
  };
  drawMiniCat(cx - 21, cy + 4, '#ECEEF0');
  drawMiniCat(cx + 21, cy + 4, '#F7D794');
  // 两侧小十字闪星
  [[cx - 98, cy - 20], [cx + 98, cy - 20], [cx - 86, cy - 52], [cx + 88, cy - 50]].forEach(([sx, sy], i) => {
    roughLine(ctx, [[sx - 7, sy], [sx + 7, sy]], { color: i % 2 ? '#F29F58' : '#58524C', width: 3, passes: 2, seed: 40 + i });
    roughLine(ctx, [[sx, sy - 7], [sx, sy + 7]], { color: i % 2 ? '#F29F58' : '#58524C', width: 3, passes: 2, seed: 50 + i });
  });
  // 弧顶小字
  ctx.save();
  ctx.font = `400 24px ${FONT}`;
  ctx.fillStyle = '#4A443F';
  ctx.textAlign = 'center';
  ctx.fillText('2017–2026 · 九周年纪念绘本', cx, 42);
  ctx.restore();
  crayonGrain(ctx, c.width, c.height, 0.24, 15);
  return c;
}

// 绘制封面标题 + 副标题画布（中国足球小将九周年线上展馆）
function makeTitleCanvas() {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 390;
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 主标题两行（粗糙蜡笔重墨手写感）
  const mainLines = ['中国足球小将', '九周年线上展馆'];
  ctx.font = `400 92px ${FONT}`;
  mainLines.forEach((line, idx) => {
    const y = 78 + idx * 108;
    for (let p = 0; p < 4; p++) {
      ctx.globalAlpha = 0.52 + (p % 2) * 0.22;
      ctx.fillStyle = '#221F1D';
      ctx.fillText(line, 540 + (p - 1.5) * 1.4, y + ((p * 7) % 3 - 1) * 1.3);
    }
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#221F1D';
    ctx.strokeText(line, 540, y);
  });

  // 副标题两行（轻柔彩铅细字）
  ctx.globalAlpha = 0.88;
  ctx.font = `400 33px ${FONT}`;
  ctx.fillStyle = '#57514B';
  ctx.fillText('九年绿茵热血与远征记忆，全部画进这本立体手账里，', 540, 290);
  ctx.fillText('一听到开场哨声，小将们就会精神百倍出发！', 540, 340);

  crayonGrain(ctx, c.width, c.height, 0.25, 21);
  return c;
}

// 绘制睡觉头顶的手绘小气泡（mode = 1 个点 或 3 个点）
function drawSleepBubble(ctx, dots = 1) {
  ctx.clearRect(0, 0, 256, 180);
  // 白底椭圆气泡 + 小尖角
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.ellipse(128, 78, 76, 48, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(106, 120); ctx.lineTo(96, 150); ctx.lineTo(132, 123); ctx.closePath(); ctx.fill();

  const ring = Array.from({ length: 29 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    return [128 + Math.cos(a) * 76, 78 + Math.sin(a) * 48];
  });
  roughLine(ctx, ring, { color: '#262321', width: 7.5, passes: 3, jitter: 1.2, seed: 31, alpha: 0.95 });
  roughLine(ctx, subdivide([[106, 121], [96, 150], [130, 124]], 6), { color: '#262321', width: 7, passes: 2, jitter: 1.0, seed: 32, alpha: 0.95 });
  // 遮住接缝白块
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.ellipse(128, 78, 71, 43, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#262321';
  if (dots === 1) {
    ctx.beginPath(); ctx.arc(102, 78, 7.5, 0, Math.PI * 2); ctx.fill();
  } else {
    [-28, 0, 28].forEach((dx) => {
      ctx.beginPath(); ctx.arc(128 + dx, 78, 7.5, 0, Math.PI * 2); ctx.fill();
    });
  }
  crayonGrain(ctx, 256, 180, 0.16, 33);
}

// 绘制底部 Click □ 叫醒吕孟洋去球场？
function drawCheckRow(ctx, checkProgress = 0, hover = false) {
  const W = 820, H = 180;
  ctx.clearRect(0, 0, W, H);
  // 左上角轻微倾斜的浅灰铅笔小字 Click
  ctx.save();
  ctx.translate(148, 44);
  ctx.rotate(-0.28);
  ctx.font = `400 30px ${FONT}`;
  ctx.fillStyle = hover ? '#D95A48' : '#A9A39B';
  ctx.textAlign = 'center';
  ctx.fillText('Click', 0, 0);
  ctx.restore();

  // 手绘方框 □ 与红色蜡笔勾 ☑
  const bx = 152, by = 68, bs = 54;
  if (hover && checkProgress === 0) {
    ctx.fillStyle = 'rgba(238, 75, 54, 0.09)';
    ctx.fillRect(bx + 3, by + 3, bs - 6, bs - 6);
  }
  drawCheckbox(ctx, bx, by, bs, checkProgress);

  // 右侧手写文案
  ctx.font = `400 48px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  for (let p = 0; p < 3; p++) {
    ctx.globalAlpha = 0.55 + p * 0.15;
    ctx.fillStyle = '#2A2623';
    ctx.fillText('叫醒足球小将逛九周年展馆？', bx + bs + 22 + (p - 1) * 0.9, by + bs * 0.52 + (p % 2 - 0.5) * 0.9);
  }
  ctx.globalAlpha = 1;
  crayonGrain(ctx, W, H, 0.22, 41);
}

export class Cover {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.position.set(0, 0.004, 0);
    scene.add(this.group);
    this.checkProgress = 0;
    this.hovered = false;
    this.time = 0;
    this.awakened = false;
    this.mats = [];
  }

  async init() {
    const mkPlane = (map, w, h, x, z, order, lift = 0, rotDeg = 0) => {
      const mat = new THREE.MeshBasicMaterial({
        map, transparent: true, depthWrite: false, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      });
      this.mats.push(mat);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.rotation.x = -Math.PI / 2;
      const g = new THREE.Group();
      g.position.set(x, lift, z);
      g.rotation.y = THREE.MathUtils.degToRad(-rotDeg);
      m.renderOrder = order;
      g.add(m);
      this.group.add(g);
      return { g, m, mat };
    };

    // 1. 顶部双猫彩虹徽章
    const badgeC = makeBadgeCanvas();
    mkPlane(canvasTexture(badgeC), 2.15, 2.15 * (badgeC.height / badgeC.width), 0, -3.55, 8, 0.001);

    // 2. 主副标题
    const titleC = makeTitleCanvas();
    mkPlane(canvasTexture(titleC), 5.35, 5.35 * (titleC.height / titleC.width), 0, -2.05, 9, 0.002);

    // 预加载封面全部贴纸与中心熟睡插画，确保首帧 100% 完整呈现在手账纸上
    const [, , , , , heroAsp] = await Promise.all([
      preloadTex('cover_hero'),
      preloadTex('doodle_1'),
      preloadTex('doodle_2'),
      preloadTex('doodle_4'),
      preloadTex('doodle_5'),
      loadAspect('cover_hero'),
    ]);

    // 3. 标题旁迷你点缀小贴纸（小太阳、蓝星、黄星、小足球）
    mkPlane(tex('doodle_1'), 0.52, 0.52, -2.55, -3.25, 8, 0.001, -14);
    mkPlane(tex('doodle_2'), 0.46, 0.46, -2.85, -2.75, 8, 0.001, 12);
    mkPlane(tex('doodle_5'), 0.56, 0.56, 2.55, -1.25, 8, 0.001, 18);
    mkPlane(tex('doodle_4'), 0.44, 0.44, -2.35, -0.95, 8, 0.001, -16);

    // 4. 中心熟睡的吕孟洋插画
    const heroW = 3.55;
    this.hero = mkPlane(tex('cover_hero'), heroW, heroW / heroAsp, 0.15, 0.55, 10, 0.003);

    // 5. 熟睡头顶小气泡（点击后 1 点变 3 点）
    this.bubbleCanvas = document.createElement('canvas');
    this.bubbleCanvas.width = 256; this.bubbleCanvas.height = 180;
    this.bubbleCtx = this.bubbleCanvas.getContext('2d');
    drawSleepBubble(this.bubbleCtx, 1);
    this.bubbleTex = canvasTexture(this.bubbleCanvas);
    this.bubble = mkPlane(this.bubbleTex, 1.05, 1.05 * (180 / 256), -0.45, -0.78, 12, 0.005);

    // 6. 底部可点击勾选框 Click □ 叫醒吕孟洋去球场？
    this.checkCanvas = document.createElement('canvas');
    this.checkCanvas.width = 820; this.checkCanvas.height = 180;
    this.checkCtx = this.checkCanvas.getContext('2d');
    drawCheckRow(this.checkCtx, 0, false);
    this.checkTex = canvasTexture(this.checkCanvas);
    this.checkRow = mkPlane(this.checkTex, 4.35, 4.35 * (180 / 820), 0.05, 2.55, 12, 0.005);
    // 扩大一点隐形点击热区，手机端和桌面端都极好点中
    this.hitMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 1.35),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.hitMesh.rotation.x = -Math.PI / 2;
    this.hitMesh.position.set(0.05, 0.02, 2.55);
    this.group.add(this.hitMesh);
  }

  setHover(flag) {
    if (this.awakened || this.hovered === flag) return;
    this.hovered = flag;
    drawCheckRow(this.checkCtx, this.checkProgress, flag);
    this.checkTex.needsUpdate = true;
  }

  setCheckProgress(p) {
    this.checkProgress = p;
    drawCheckRow(this.checkCtx, p, false);
    this.checkTex.needsUpdate = true;
  }

  triggerAwaken() {
    if (this.awakened) return;
    this.awakened = true;
    drawSleepBubble(this.bubbleCtx, 3);
    this.bubbleTex.needsUpdate = true;
  }

  // 倾斜进入中央抽卡广场时平滑淡出封面，彻底让出中心坐标 (0, 0)
  setFade(alpha) {
    const a = THREE.MathUtils.clamp(alpha, 0, 1);
    for (const m of this.mats) m.opacity = a;
    this.group.visible = a > 0.01;
  }

  update(dt) {
    this.time += dt;
    if (this.bubble) {
      // 睡眠气泡轻轻呼吸缩放
      const s = 1 + Math.sin(this.time * 2.6) * 0.04;
      this.bubble.g.scale.set(s, 1, s);
    }
    if (this.hero && !this.awakened) {
      // 熟睡插画极轻微呼吸起伏
      const b = 1 + Math.sin(this.time * 2.0) * 0.015;
      this.hero.g.scale.set(b, 1, 2 - b);
    }
  }
}
