/**
 * 🏠 足球小将 · 3D 家园陈列与建造目录 (V10.4 高精绘本黏土工坊版)
 *
 * 严格遵循 AGENTS.md / VISUAL_DESIGN_GUIDE.md 材质与比例规范：
 * - 全部物件采用哑光黏土（clayMat, roughness 0.80–0.88, metalness 0）+ 圆润倒角几何体
 * - 多部件拆分、手绘 Canvas 纹理（露营迷彩蓬、球网网格、铭牌标识）、底部接触柔影
 * - 所有尺寸严格控制在格网单元与视角比例内，拒绝原始单块低模
 */

import * as THREE from 'three';
import { ACTIVE_DISPLAY_FONT } from '../config/fontTheme.js';
import { clayMat, roundedBoxGeo, makeSignTex } from '../scenes/clayHelpers.js';
import { MIXED_GACHA_CARDS } from '../ui/gachaOverlay.js';
import { blobShadowTexture, canvasTexture } from '../textures.js';

// ======================== 12 件家园建造与陈列道具目录 ========================
export const HOME_PROPS_CATALOG = [
  {
    id: 'card_pedestal',
    name: '星光球星卡台',
    cat: 'display',
    catLabel: '荣耀陈列',
    icon: '🃏',
    desc: '双层胡桃木星光展台，陈列你抽到的珍藏球星卡，自带柔和追光与绕行星芒。',
    unlockHint: '初始赠送 · 可自由摆放多张',
    supportsCard: true,
    defaultRot: 0,
  },
  {
    id: 'trophy_gold',
    name: '10TH 金靴奖杯柱',
    cat: 'honor',
    catLabel: '冠军纪念',
    icon: '🏆',
    desc: '鎏金黏土质感冠军奖杯与浮雕奖柱，铭刻十年远征荣耀。',
    unlockHint: '探索「2034 成长看台」解锁',
    unlockStage: 'stadium_2034',
    defaultRot: 0,
  },
  {
    id: 'bench_wood',
    name: '橡木观景长椅',
    cat: 'furniture',
    catLabel: '家园家具',
    icon: '🪑',
    desc: '奶油橡木弧形靠背长椅，配棉麻抱枕与可乐易拉罐，适合放在家园花径旁。',
    unlockHint: '初始赠送 · 开局即可布置',
    defaultRot: 0,
  },
  {
    id: 'lamp_10',
    name: '10号暖光球灯',
    cat: 'decor',
    catLabel: '园区造景',
    icon: '💡',
    desc: '带有「10」号暖白灯罩旗帜的复古铜绿庭院灯，为小院点亮夜晚温柔光晕。',
    unlockHint: '探索「入园欢迎站」解锁',
    unlockStage: 'entrance',
    defaultRot: 0,
  },
  {
    id: 'tree_clay',
    name: '黏土春樱团树',
    cat: 'nature',
    catLabel: '绿植花境',
    icon: '🌸',
    desc: '三层揉捏奶油绿与粉樱圆冠树，枝头点缀小果粒，打造梦幻花园角落。',
    unlockHint: '初始赠送 · 开局即可栽种',
    defaultRot: 0,
  },
  {
    id: 'mini_gacha',
    name: '迷你扭蛋小铺',
    cat: 'interact',
    catLabel: '趣味装置',
    icon: '🎰',
    desc: '在家园也能赏玩的迷你黏土星光扭蛋柜，透明圆穹内塞满缤纷卡包。',
    unlockHint: '探访「星光抽卡广场」自动解锁',
    unlockStage: 'gacha',
    defaultRot: 0,
  },
  {
    id: 'camp_tent',
    name: '造梦迷彩露营帐',
    cat: 'camp',
    catLabel: '造梦露营',
    icon: '⛺',
    desc: '手绘迷彩帆布 A 字尖顶露营帐，附卷帘门襟、编织圆毯与铜木地钉。',
    unlockHint: '探访「全民造梦空间」自动解锁',
    unlockStage: 'dream_space',
    defaultRot: 0,
  },
  {
    id: 'campfire',
    name: '暖意木柴篝火',
    cat: 'camp',
    catLabel: '造梦露营',
    icon: '🔥',
    desc: '鹅卵石围圈、交叉原木柴堆与跳动黏土火苗，夜里会泛出暖橙光。',
    unlockHint: '探访「全民造梦空间」自动解锁',
    unlockStage: 'dream_space',
    defaultRot: 0,
  },
  {
    id: 'mini_goal',
    name: '庭院迷你球门',
    cat: 'sport',
    catLabel: '足球天地',
    icon: '🥅',
    desc: '红白斑马纹立柱搭配细密编织球网与草坪上的黑白经典足球。',
    unlockHint: '探访「Brava 球场」打卡解锁',
    unlockStage: 'pitch',
    defaultRot: 0,
  },
  {
    id: 'mini_lighthouse',
    name: '海湾小灯塔模型',
    cat: 'honor',
    catLabel: '军工记忆',
    icon: '🗼',
    desc: '复刻东海灯塔岛的红白相间陶瓷灯塔微缩版，顶部投射柔和旋转光束。',
    unlockHint: '前往「军工海域」灯塔岛解锁',
    unlockStage: 'sea_bay',
    defaultRot: 0,
  },
  {
    id: 'jersey_rack',
    name: '10号球衣展示架',
    cat: 'display',
    catLabel: '荣耀陈列',
    icon: '👕',
    desc: '实木衣架陈列中国红 10 号主场球衣、队长袖标与小将铭牌，荣耀随行。',
    unlockHint: '探访「同行者大道」解锁',
    unlockStage: 'brand_reserved',
    defaultRot: 0,
  },
  {
    id: 'flower_box',
    name: '绘本波斯菊花坛',
    cat: 'nature',
    catLabel: '绿植花境',
    icon: '🌼',
    desc: '拼接栅格木框里绽放着红黄蓝三色小花，还有小蜂鸟般振翅的白蝴蝶。',
    unlockHint: '初始赠送 · 可成排拼接围成花境',
    defaultRot: 0,
  },
];

// 初始玩家即可自由使用的入门道具
export const STARTER_UNLOCKED_HOME_PROPS = [
  'card_pedestal',
  'bench_wood',
  'tree_clay',
  'flower_box',
];

// 家园初始化时的默认精装陈设布局
export const STARTER_HOME_ITEMS = [
  { uid: 'starter_pedestal_0', propId: 'card_pedestal', gx: 0, gz: -1, rot: 0, cardId: null },
  { uid: 'starter_bench_0', propId: 'bench_wood', gx: -2, gz: 0, rot: Math.PI / 2 },
  { uid: 'starter_tree_0', propId: 'tree_clay', gx: -3, gz: -3, rot: 0.4 },
  { uid: 'starter_flower_0', propId: 'flower_box', gx: 2, gz: -2, rot: 0 },
  { uid: 'starter_flower_1', propId: 'flower_box', gx: 2, gz: 1, rot: Math.PI / 2 },
];

// ======================== 共用贴图与接触柔影工具 ========================
let _sharedShadowTex = null;
function getShadowTex() {
  if (!_sharedShadowTex) _sharedShadowTex = blobShadowTexture();
  return _sharedShadowTex;
}

function addContactShadow(group, sx, sz, opacity = 0.32) {
  const mat = new THREE.MeshBasicMaterial({
    map: getShadowTex(),
    transparent: true,
    opacity,
    depthWrite: false,
    toneMapped: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  m.userData.noShadow = true;
  group.add(m);
  return m;
}

function makeCamoCanopyTex() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#4B6B4F';
  ctx.fillRect(0, 0, 256, 256);
  const patches = [
    ['#6A8A65', 38, 42, 48, 28, 0.3],
    ['#2E4735', 142, 34, 54, 30, -0.4],
    ['#C8B288', 95, 118, 44, 24, 0.25],
    ['#6A8A65', 202, 110, 42, 32, -0.2],
    ['#2E4735', 52, 185, 56, 30, 0.5],
    ['#C8B288', 175, 200, 46, 24, -0.3],
    ['#6A8A65', 120, 224, 38, 20, 0.15],
  ];
  for (const [col, x, y, rx, ry, rot] of patches) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = canvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeGoalNetTex() {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(255, 252, 244, 0.88)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 128; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  const tex = canvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function makePlaque(lines, w, h, opts = {}) {
  const tex = makeSignTex(lines, { w: 512, h: Math.round((512 * h) / w), ...opts });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
  );
  return m;
}

function makeSoccerBallMesh(r = 0.14) {
  const g = new THREE.Group();
  const whiteBall = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), clayMat(0xfdfbf7, 0.78));
  g.add(whiteBall);
  const darkPatchMat = clayMat(0x283242, 0.82);
  const dirs = [
    [0, 1, 0],
    [0.85, 0.45, 0.25],
    [-0.82, 0.48, 0.3],
    [0.25, 0.45, 0.86],
    [-0.3, 0.4, -0.86],
    [0.65, -0.5, -0.55],
  ];
  for (const [dx, dy, dz] of dirs) {
    const patch = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.28, r * 0.28, r * 0.14, 5), darkPatchMat);
    const v = new THREE.Vector3(dx, dy, dz).normalize();
    patch.position.copy(v).multiplyScalar(r * 0.9);
    patch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
    g.add(patch);
  }
  return g;
}

// ======================== 高精 3D 球星卡展台（双面 + 追光 + 绕行星芒） ========================
const _cardTexCache = new Map();
function buildCardFaceTexture(cardObj) {
  const key = cardObj ? cardObj.id : '__empty__';
  if (_cardTexCache.has(key)) return _cardTexCache.get(key);

  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 360;
  const ctx = cv.getContext('2d');

  if (!cardObj) {
    const g = ctx.createLinearGradient(0, 0, 256, 360);
    g.addColorStop(0, '#FFF6DE');
    g.addColorStop(1, '#F1DFB6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 360);
    ctx.strokeStyle = '#CFA562';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 232, 336);
    ctx.fillStyle = '#8F6A30';
    ctx.font = 'bold 28px ' + ACTIVE_DISPLAY_FONT;
    ctx.textAlign = 'center';
    ctx.fillText('虚位以待', 128, 165);
    ctx.font = '18px ' + ACTIVE_DISPLAY_FONT;
    ctx.fillText('建造模式点选换卡', 128, 206);
  } else {
    const rarityColors = {
      UR: ['#4D2D12', '#E8AF44', '#FFF5D0'],
      SSR: ['#6E1F2A', '#E86A78', '#FFE8EC'],
      SR: ['#1F3B6E', '#5790E8', '#E5F0FF'],
      R: ['#234F3A', '#62B383', '#E8F9EF'],
    };
    const [bgDark, accent, light] = rarityColors[cardObj.rarity] || rarityColors.SR;
    const grad = ctx.createLinearGradient(0, 0, 0, 360);
    grad.addColorStop(0, bgDark);
    grad.addColorStop(1, '#1C2232');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 360);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 236, 340);

    ctx.fillStyle = light;
    ctx.fillRect(24, 52, 208, 212);

    ctx.fillStyle = accent;
    ctx.font = '900 22px ' + ACTIVE_DISPLAY_FONT;
    ctx.textAlign = 'left';
    ctx.fillText(cardObj.rarity || 'STAR', 24, 38);
    ctx.textAlign = 'right';
    ctx.fillText('10TH', 232, 38);

    ctx.fillStyle = '#FFFDF8';
    ctx.font = 'bold 24px ' + ACTIVE_DISPLAY_FONT;
    ctx.textAlign = 'center';
    ctx.fillText((cardObj.name || '足球小将').slice(0, 8), 128, 300);
    ctx.fillStyle = accent;
    ctx.font = '16px ' + ACTIVE_DISPLAY_FONT;
    ctx.fillText(cardObj.grade ? `${cardObj.grade} 珍藏` : '中国足球小将', 128, 330);

    if (cardObj.cardImg) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(24, 52, 208, 212);
        ctx.clip();
        ctx.drawImage(img, 24, 52, 208, 212);
        ctx.restore();
        tex.needsUpdate = true;
      };
      img.src = cardObj.cardImg;
    }
  }

  const tex = canvasTexture(cv);
  _cardTexCache.set(key, tex);
  return tex;
}

function buildCardPedestal(cardId) {
  const g = new THREE.Group();
  const walnutMat = clayMat(0x6c4c34, 0.84);
  const creamMat = clayMat(0xf4ead4, 0.85);
  const goldMat = clayMat(0xe5b146, 0.72);

  addContactShadow(g, 1.38, 1.38, 0.34);

  // 八角石阶底座
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.14, 10), clayMat(0xd9ceb8, 0.88));
  plinth.position.y = 0.07;
  g.add(plinth);

  const walnutBase = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.43, 0.22, 12), walnutMat);
  walnutBase.position.y = 0.25;
  g.add(walnutBase);

  const goldCollar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.024, 8, 24), goldMat);
  goldCollar.rotation.x = Math.PI / 2;
  goldCollar.position.y = 0.36;
  g.add(goldCollar);

  // 中央柱与托盘
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.48, 12), creamMat);
  pillar.position.y = 0.6;
  g.add(pillar);

  const tray = new THREE.Mesh(roundedBoxGeo(0.84, 0.08, 0.52, 0.03), walnutMat);
  tray.position.y = 0.86;
  g.add(tray);

  const rim = new THREE.Mesh(roundedBoxGeo(0.76, 0.04, 0.44, 0.02), goldMat);
  rim.position.y = 0.91;
  g.add(rim);

  // 底部铭牌（贴于斜前方）
  const plaque = makePlaque(['★ 球星卡展台 ★'], 0.66, 0.18, {
    bg: '#3B281B',
    border: '#E5B146',
    fg: '#FFF5D6',
    fs: 30,
  });
  plaque.position.set(0, 0.25, 0.44);
  g.add(plaque);

  // 柔和透明光锥
  const glowCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.85, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffe49c,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  glowCone.position.y = 1.32;
  glowCone.userData.noShadow = true;
  g.add(glowCone);

  const cardObj = cardId ? (MIXED_GACHA_CARDS.find((c) => c.id === cardId || c.id === `ani_${cardId}`) || null) : null;
  const cardPivot = new THREE.Group();
  cardPivot.position.y = 1.48;

  const frame = new THREE.Mesh(roundedBoxGeo(0.76, 1.06, 0.05, 0.02), goldMat);
  cardPivot.add(frame);

  const tex = buildCardFaceTexture(cardObj);
  const faceGeo = new THREE.PlaneGeometry(0.68, 0.96);
  const faceMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide });
  const frontFace = new THREE.Mesh(faceGeo, faceMat);
  frontFace.position.z = 0.028;
  cardPivot.add(frontFace);

  const backFace = new THREE.Mesh(faceGeo, faceMat);
  backFace.position.z = -0.028;
  backFace.rotation.y = Math.PI;
  cardPivot.add(backFace);

  // 3 颗绕行小星芒
  const starGroup = new THREE.Group();
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffdf7a });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), starMat);
    st.position.set(Math.cos(a) * 0.56, Math.sin(a * 2) * 0.16, Math.sin(a) * 0.56);
    st.userData.noShadow = true;
    starGroup.add(st);
  }
  cardPivot.add(starGroup);
  g.add(cardPivot);

  g.userData.updateAnim = (t) => {
    cardPivot.rotation.y = t * 0.95;
    cardPivot.position.y = 1.48 + Math.sin(t * 2.2) * 0.06;
    starGroup.rotation.y = -t * 1.4;
  };
  return g;
}

// ======================== 其余 11 款 A+ 高精黏土小道具 ========================
function buildTrophyGold() {
  const g = new THREE.Group();
  addContactShadow(g, 1.24, 1.24, 0.34);

  const stoneMat = clayMat(0xe8dec9, 0.87);
  const crimsonMat = clayMat(0xc8574b, 0.84);
  const goldMat = clayMat(0xebb542, 0.72);
  const woodMat = clayMat(0x704e36, 0.85);

  const base = new THREE.Mesh(roundedBoxGeo(0.82, 0.14, 0.82, 0.04), stoneMat);
  base.position.y = 0.07;
  g.add(base);

  const step2 = new THREE.Mesh(roundedBoxGeo(0.64, 0.44, 0.64, 0.04), woodMat);
  step2.position.y = 0.36;
  g.add(step2);

  const collar = new THREE.Mesh(roundedBoxGeo(0.7, 0.08, 0.7, 0.03), crimsonMat);
  collar.position.y = 0.61;
  g.add(collar);

  const plaque = makePlaque(['10TH 冠军杯'], 0.54, 0.18, {
    bg: '#3B281B',
    border: '#EBB542',
    fg: '#FFF5D6',
    fs: 32,
  });
  plaque.position.set(0, 0.36, 0.33);
  g.add(plaque);

  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.14, 14), goldMat);
  foot.position.y = 0.72;
  g.add(foot);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.24, 12), goldMat);
  stem.position.y = 0.91;
  g.add(stem);

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 0.44, 16), goldMat);
  cup.position.y = 1.24;
  g.add(cup);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.028, 8, 22), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.46;
  g.add(rim);

  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 8, 16, Math.PI * 1.1), goldMat);
    ear.position.set(s * 0.25, 1.24, 0);
    ear.rotation.z = s > 0 ? -Math.PI * 0.48 : Math.PI * 0.48;
    if (s < 0) ear.rotation.y = Math.PI;
    g.add(ear);
  }

  const topStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), clayMat(0xffdf72, 0.7));
  topStar.position.y = 1.62;
  g.add(topStar);

  g.userData.updateAnim = (t) => {
    topStar.rotation.y = t * 1.8;
    topStar.position.y = 1.62 + Math.sin(t * 2.5) * 0.03;
  };
  return g;
}

function buildBenchWood() {
  const g = new THREE.Group();
  addContactShadow(g, 1.75, 0.95, 0.28);
  const woodMat = clayMat(0xc49563, 0.85);
  const darkWood = clayMat(0x7c573c, 0.86);
  const ironMat = clayMat(0x3a4856, 0.82);

  // 4 根铁艺支架腿 + 扶手
  for (const sx of [-0.56, 0.56]) {
    const legF = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.28, 4, 8), ironMat);
    legF.position.set(sx, 0.16, 0.18);
    g.add(legF);
    const legB = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.62, 4, 8), ironMat);
    legB.position.set(sx, 0.34, -0.2);
    legB.rotation.x = -0.14;
    g.add(legB);
    const arm = new THREE.Mesh(roundedBoxGeo(0.06, 0.05, 0.42, 0.02), darkWood);
    arm.position.set(sx, 0.48, -0.01);
    g.add(arm);
    const armPost = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.16, 4, 8), ironMat);
    armPost.position.set(sx, 0.39, 0.18);
    g.add(armPost);
  }

  // 座面 3 根圆润木条
  for (let i = 0; i < 3; i++) {
    const plank = new THREE.Mesh(roundedBoxGeo(1.32, 0.05, 0.12, 0.02), woodMat);
    plank.position.set(0, 0.33, -0.12 + i * 0.13);
    g.add(plank);
  }
  // 靠背 2 根木条
  for (let i = 0; i < 2; i++) {
    const backPlank = new THREE.Mesh(roundedBoxGeo(1.32, 0.11, 0.045, 0.015), woodMat);
    backPlank.position.set(0, 0.52 + i * 0.15, -0.22 - i * 0.02);
    backPlank.rotation.x = -0.14;
    g.add(backPlank);
  }

  // 小抱枕与可乐易拉罐装饰
  const cushion = new THREE.Mesh(roundedBoxGeo(0.28, 0.1, 0.24, 0.04), clayMat(0xe57a68, 0.88));
  cushion.position.set(-0.34, 0.4, -0.04);
  cushion.rotation.y = 0.25;
  g.add(cushion);

  const soda = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.11, 10), clayMat(0xcf4b3e, 0.75));
  soda.position.set(0.42, 0.41, 0.08);
  g.add(soda);
  return g;
}

function buildLamp10() {
  const g = new THREE.Group();
  addContactShadow(g, 0.9, 0.9, 0.28);
  const tealMetal = clayMat(0x2d5b54, 0.82);
  const brassMat = clayMat(0xdca84c, 0.78);

  const stoneFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.14, 10), clayMat(0xd6ccb6, 0.88));
  stoneFoot.position.y = 0.07;
  g.add(stoneFoot);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.26, 12), tealMetal);
  base.position.y = 0.27;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 1.48, 12), tealMetal);
  pole.position.y = 1.12;
  g.add(pole);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 16), brassMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.68;
  g.add(ring);

  // 挂旗杆 + 10号小旗
  const flagBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 8), brassMat);
  flagBar.rotation.z = Math.PI / 2;
  flagBar.position.set(0.18, 1.42, 0);
  g.add(flagBar);

  const flag = makePlaque(['10'], 0.28, 0.32, {
    bg: '#C84B3E',
    border: '#FFF4DC',
    fg: '#FFFDF8',
    fs: 78,
  });
  flag.position.set(0.22, 1.24, 0.01);
  g.add(flag);

  // 暖光玻璃灯笼
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffefc0 })
  );
  bulb.position.y = 1.98;
  g.add(bulb);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.18, 12), tealMetal);
  cap.position.y = 2.18;
  g.add(cap);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), brassMat);
  finial.position.y = 2.29;
  g.add(finial);
  return g;
}

function buildTreeClay() {
  const g = new THREE.Group();
  addContactShadow(g, 1.65, 1.65, 0.34);
  const trunkMat = clayMat(0x7c563a, 0.87);

  // 环形木围边花坛底座
  const curb = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.14, 14), clayMat(0xcbbca3, 0.88));
  curb.position.y = 0.07;
  g.add(curb);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.15, 14), clayMat(0x6d503a, 0.9));
  soil.position.y = 0.075;
  g.add(soil);

  // 微弯树干 + 侧枝
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.92, 12), trunkMat);
  trunk.position.y = 0.56;
  g.add(trunk);
  const branch = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.36, 4, 8), trunkMat);
  branch.position.set(0.18, 0.82, 0.05);
  branch.rotation.z = -0.68;
  g.add(branch);

  // 4 团高低错落揉捏树冠（绿樱渐变）
  const crownSpecs = [
    [0, 1.24, 0, 0.56, 0x7cb077],
    [-0.3, 1.06, 0.22, 0.4, 0x8ec184],
    [0.32, 1.1, -0.18, 0.38, 0xf2b5c4],
    [0.08, 1.62, 0.06, 0.36, 0xf6cad6],
  ];
  for (const [x, y, z, r, hex] of crownSpecs) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), clayMat(hex, 0.87));
    c.scale.set(1, 0.88, 1);
    c.position.set(x, y, z);
    g.add(c);
  }
  // 小花果粒点缀
  const dotMat = clayMat(0xfff1a6, 0.82);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), dotMat);
    dot.position.set(Math.cos(a) * 0.44, 1.2 + (i % 2) * 0.24, Math.sin(a) * 0.44);
    g.add(dot);
  }
  return g;
}

function buildMiniGacha() {
  const g = new THREE.Group();
  addContactShadow(g, 1.32, 1.32, 0.34);
  const blueMat = clayMat(0x4065ad, 0.84);
  const creamMat = clayMat(0xf7efe0, 0.85);
  const redMat = clayMat(0xd65448, 0.82);
  const goldMat = clayMat(0xe8b548, 0.74);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.12, 14), creamMat);
  plinth.position.y = 0.06;
  g.add(plinth);

  const body = new THREE.Mesh(roundedBoxGeo(0.76, 0.82, 0.68, 0.06), blueMat);
  body.position.y = 0.52;
  g.add(body);

  // 取卡出货槽 + 红色旋钮
  const slot = new THREE.Mesh(roundedBoxGeo(0.36, 0.22, 0.08, 0.03), clayMat(0x283244, 0.85));
  slot.position.set(0, 0.32, 0.34);
  g.add(slot);
  const knobPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 14), creamMat);
  knobPlate.rotation.x = Math.PI / 2;
  knobPlate.position.set(0, 0.64, 0.35);
  g.add(knobPlate);
  const knobBar = new THREE.Mesh(roundedBoxGeo(0.18, 0.045, 0.06, 0.015), redMat);
  knobBar.position.set(0, 0.64, 0.38);
  g.add(knobBar);

  // 透明蛋舱 + 内部五彩胶囊与小卡包
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 18, 14),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.34,
      roughness: 0.25,
      metalness: 0,
    })
  );
  glass.position.y = 1.24;
  glass.userData.noShadow = true;
  g.add(glass);

  const capCols = [0xe86b5c, 0xf2be4b, 0x5ea8d8, 0x7bc286, 0xd888c8, 0xeb9b52];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), clayMat(capCols[i], 0.8));
    ball.position.set(Math.cos(a) * 0.18, 1.15 + (i % 2) * 0.14, Math.sin(a) * 0.18);
    g.add(ball);
  }

  // 顶部星冠
  const domeRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.14, 14), redMat);
  domeRoof.position.y = 1.66;
  g.add(domeRoof);
  const starFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), goldMat);
  starFinial.position.y = 1.82;
  g.add(starFinial);
  return g;
}

function buildCampTent() {
  const g = new THREE.Group();
  addContactShadow(g, 2.05, 2.05, 0.32);

  // 编织圆地垫
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.94, 0.04, 24), clayMat(0xeedab8, 0.88));
  rug.position.y = 0.02;
  g.add(rug);
  const rugTrim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.022, 6, 28), clayMat(0xc85c48, 0.85));
  rugTrim.rotation.x = Math.PI / 2;
  rugTrim.position.y = 0.04;
  g.add(rugTrim);

  // 迷彩主帐篷主体（三棱柱型）
  const camoTex = makeCamoCanopyTex();
  const tentBody = new THREE.Mesh(
    new THREE.ConeGeometry(0.84, 1.12, 4),
    new THREE.MeshStandardMaterial({ map: camoTex, roughness: 0.86, metalness: 0 })
  );
  tentBody.position.y = 0.6;
  tentBody.rotation.y = Math.PI / 4;
  g.add(tentBody);

  // 4 根斜插木支柱 + 铜地钉
  const poleMat = clayMat(0x7c573c, 0.86);
  const pegMat = clayMat(0xdca84c, 0.78);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.14, 8), pegMat);
    peg.position.set(Math.cos(a) * 0.88, 0.07, Math.sin(a) * 0.88);
    g.add(peg);
  }
  const topPole = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.24, 4, 8), poleMat);
  topPole.position.y = 1.2;
  g.add(topPole);

  // 前门卷帘与内侧暖灯
  const doorArch = new THREE.Mesh(roundedBoxGeo(0.42, 0.56, 0.06, 0.02), clayMat(0x2a241f, 0.9));
  doorArch.position.set(0, 0.32, 0.56);
  doorArch.rotation.x = -0.35;
  g.add(doorArch);
  for (const sx of [-1, 1]) {
    const rolledFlap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.54, 10), clayMat(0xd6c39a, 0.86));
    rolledFlap.position.set(sx * 0.24, 0.32, 0.58);
    rolledFlap.rotation.set(-0.35, 0, sx * 0.25);
    g.add(rolledFlap);
  }
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffdf88 }));
  lantern.position.set(0, 0.76, 0.44);
  g.add(lantern);
  return g;
}

function buildCampfire() {
  const g = new THREE.Group();
  addContactShadow(g, 1.3, 1.3, 0.3);

  const ashBed = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.05, 16), clayMat(0x4b4440, 0.92));
  ashBed.position.y = 0.025;
  g.add(ashBed);

  // 10 颗鹅卵石围圈
  const stoneCols = [0x9a9186, 0xb2a89b, 0x857c72];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.1 + (i % 2) * 0.02, 0),
      clayMat(stoneCols[i % 3], 0.89)
    );
    stone.scale.set(1.15, 0.72, 1);
    stone.position.set(Math.cos(a) * 0.38, 0.08, Math.sin(a) * 0.38);
    stone.rotation.y = a;
    g.add(stone);
  }

  // 交叉原木柴堆
  const logMat = clayMat(0x6b442b, 0.88);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.2;
    const log = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.4, 4, 8), logMat);
    log.position.set(Math.cos(a) * 0.12, 0.14, Math.sin(a) * 0.12);
    log.rotation.set(0.95, a, 0.12);
    g.add(log);
  }

  // 三层暖橙黏土火苗
  const flameOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.48, 10),
    new THREE.MeshBasicMaterial({ color: 0xff7b28 })
  );
  flameOuter.position.y = 0.34;
  flameOuter.userData.noShadow = true;
  g.add(flameOuter);

  const flameMid = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.36, 10),
    new THREE.MeshBasicMaterial({ color: 0xffb830 })
  );
  flameMid.position.set(0.02, 0.31, 0.02);
  flameMid.userData.noShadow = true;
  g.add(flameMid);

  const flameCore = new THREE.Mesh(
    new THREE.ConeGeometry(0.065, 0.22, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff5a8 })
  );
  flameCore.position.y = 0.26;
  flameCore.userData.noShadow = true;
  g.add(flameCore);

  g.userData.updateAnim = (t) => {
    const pulse = 1 + Math.sin(t * 7.5) * 0.13;
    flameOuter.scale.set(1, pulse, 1);
    flameMid.scale.set(1, 1 + Math.cos(t * 9) * 0.16, 1);
    flameOuter.rotation.y = t * 1.4;
  };
  return g;
}

function buildMiniGoal() {
  const g = new THREE.Group();
  addContactShadow(g, 1.95, 1.15, 0.28);

  const whiteMat = clayMat(0xfdfbf7, 0.8);
  const redMat = clayMat(0xd45244, 0.82);

  // 草皮底垫条
  const turfPad = new THREE.Mesh(roundedBoxGeo(1.72, 0.04, 0.96, 0.02), clayMat(0x88b976, 0.88));
  turfPad.position.y = 0.02;
  g.add(turfPad);

  // 红白相间立柱 + 横梁
  for (const sx of [-0.74, 0.74]) {
    const postLow = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.48, 10), whiteMat);
    postLow.position.set(sx, 0.26, 0.28);
    g.add(postLow);
    const postHigh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.48, 10), redMat);
    postHigh.position.set(sx, 0.72, 0.28);
    g.add(postHigh);
    // 后支撑杆
    const backArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.72, 4, 8), whiteMat);
    backArm.position.set(sx, 0.48, -0.08);
    backArm.rotation.x = 0.65;
    g.add(backArm);
    const groundRail = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.6, 4, 8), whiteMat);
    groundRail.position.set(sx, 0.06, -0.05);
    groundRail.rotation.x = Math.PI / 2;
    g.add(groundRail);
  }
  const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.54, 12), whiteMat);
  crossBar.rotation.z = Math.PI / 2;
  crossBar.position.set(0, 0.96, 0.28);
  g.add(crossBar);

  const backBottomBar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.48, 10), whiteMat);
  backBottomBar.rotation.z = Math.PI / 2;
  backBottomBar.position.set(0, 0.06, -0.36);
  g.add(backBottomBar);

  // 球网网格（三面透明网面）
  const netMat = new THREE.MeshBasicMaterial({
    map: makeGoalNetTex(),
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const backNet = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.06), netMat);
  backNet.position.set(0, 0.51, -0.05);
  backNet.rotation.x = -0.58;
  backNet.userData.noShadow = true;
  g.add(backNet);

  // 门前黑白经典足球
  const ball = makeSoccerBallMesh(0.14);
  ball.position.set(0.24, 0.17, 0.42);
  g.add(ball);
  return g;
}

function buildMiniLighthouse() {
  const g = new THREE.Group();
  addContactShadow(g, 1.4, 1.4, 0.34);

  const rockMat = clayMat(0x9a9187, 0.88);
  const sandMat = clayMat(0xe8d9b8, 0.87);
  const whiteMat = clayMat(0xf8f3e8, 0.83);
  const redMat = clayMat(0xc85245, 0.82);
  const darkMat = clayMat(0x283442, 0.84);

  // 礁石沙滩底座
  const rock = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, 0.14, 14), rockMat);
  rock.position.y = 0.07;
  g.add(rock);
  const sand = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.1, 14), sandMat);
  sand.position.y = 0.18;
  g.add(sand);

  // 红白条纹灯塔塔身
  const stripes = [
    [0.24, 0.3, 0.27, 0.32, whiteMat],
    [0.52, 0.24, 0.23, 0.27, redMat],
    [0.76, 0.26, 0.2, 0.23, whiteMat],
    [1.02, 0.24, 0.17, 0.2, redMat],
    [1.24, 0.22, 0.15, 0.17, whiteMat],
  ];
  for (const [y, h, rt, rb, mat] of stripes) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 14), mat);
    seg.position.y = y;
    g.add(seg);
  }

  // 观景平台栏杆
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.07, 16), darkMat);
  gallery.position.y = 1.38;
  g.add(gallery);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 6, 18), whiteMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 1.46;
  g.add(rail);

  // 暖光灯室 + 红帽塔顶
  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.22, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe48e })
  );
  lanternGlass.position.y = 1.52;
  g.add(lanternGlass);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.22, 14), redMat);
  roof.position.y = 1.72;
  g.add(roof);

  // 旋转透明光束（\n#include <colorspace_fragment>\n）
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 1.52;
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(0xffe69c) } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float fade = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.25, 1.0, vUv.y));
        float edge = sin(vUv.x * 3.14159265);
        gl_FragColor = vec4(uColor, fade * edge * 0.42);
      \n#include <colorspace_fragment>\n
      }
    `,
  });
  const coneGeo = new THREE.ConeGeometry(0.32, 1.45, 16, 1, true);
  coneGeo.translate(0, -0.725, 0);
  coneGeo.rotateZ(Math.PI / 2);
  const beam = new THREE.Mesh(coneGeo, beamMat);
  beam.userData.noShadow = true;
  beamPivot.add(beam);
  g.add(beamPivot);

  g.userData.updateAnim = (t) => {
    beamPivot.rotation.y = t * 1.15;
  };
  return g;
}

function buildJerseyRack() {
  const g = new THREE.Group();
  addContactShadow(g, 1.38, 0.88, 0.3);

  const woodMat = clayMat(0x845d40, 0.85);
  const redMat = clayMat(0xc93b32, 0.82);
  const goldMat = clayMat(0xf0c14a, 0.78);

  const base = new THREE.Mesh(roundedBoxGeo(0.96, 0.08, 0.46, 0.03), woodMat);
  base.position.y = 0.04;
  g.add(base);

  for (const sx of [-0.38, 0.38]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 1.24, 10), woodMat);
    post.position.set(sx, 0.66, 0);
    g.add(post);
  }
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.86, 10), goldMat);
  rail.rotation.z = Math.PI / 2;
  rail.position.y = 1.26;
  g.add(rail);

  // 衣架钩 + 中国红10号球衣
  const hanger = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12, Math.PI * 1.4), goldMat);
  hanger.position.y = 1.24;
  g.add(hanger);

  const torso = new THREE.Mesh(roundedBoxGeo(0.46, 0.56, 0.13, 0.04), redMat);
  torso.position.y = 0.88;
  g.add(torso);

  for (const sx of [-1, 1]) {
    const sleeve = new THREE.Mesh(roundedBoxGeo(0.18, 0.18, 0.12, 0.03), redMat);
    sleeve.position.set(sx * 0.28, 1.04, 0);
    sleeve.rotation.z = sx * -0.42;
    g.add(sleeve);
  }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 14), goldMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.16;
  g.add(collar);

  const numPlaque = makePlaque(['10'], 0.28, 0.26, {
    bg: '#C93B32',
    border: '#F0C14A',
    fg: '#FFF7E0',
    fs: 96,
  });
  numPlaque.position.set(0, 0.88, 0.072);
  g.add(numPlaque);
  return g;
}

function buildFlowerBox() {
  const g = new THREE.Group();
  addContactShadow(g, 1.44, 0.86, 0.28);

  const woodMat = clayMat(0xc49562, 0.86);
  const trimMat = clayMat(0x88613f, 0.87);
  const soilMat = clayMat(0x5f4330, 0.92);
  const leafMat = clayMat(0x6da65d, 0.86);

  const box = new THREE.Mesh(roundedBoxGeo(1.18, 0.26, 0.54, 0.03), woodMat);
  box.position.y = 0.13;
  g.add(box);
  const rim = new THREE.Mesh(roundedBoxGeo(1.24, 0.06, 0.6, 0.025), trimMat);
  rim.position.y = 0.26;
  g.add(rim);
  const soil = new THREE.Mesh(roundedBoxGeo(1.06, 0.04, 0.44, 0.015), soilMat);
  soil.position.y = 0.28;
  g.add(soil);

  // 绿叶丛 + 红黄蓝三色小花
  const flowerCols = [0xe86b5c, 0xf2be4b, 0x5ea8d8, 0xf296b4, 0xf7df6d];
  for (let i = 0; i < 6; i++) {
    const x = -0.44 + i * 0.175;
    const z = (i % 2 === 0 ? 1 : -1) * 0.09;
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), leafMat);
    bush.scale.set(1, 0.82, 1);
    bush.position.set(x, 0.34, z);
    g.add(bush);

    const fHead = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.03, 0.05, 6), clayMat(flowerCols[i % 5], 0.82));
    fHead.position.set(x, 0.46, z);
    g.add(fHead);

    const center = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), clayMat(0xfff1a6, 0.8));
    center.position.set(x, 0.49, z);
    g.add(center);
  }

  // 一只小蝴蝶轻轻扇动停在花丛上方
  const bfGroup = new THREE.Group();
  bfGroup.position.set(0.18, 0.64, 0.04);
  const wingMat = clayMat(0xfff5d6, 0.8);
  const wL = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.08), wingMat);
  wL.position.x = -0.05;
  wL.userData.noShadow = true;
  const wR = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.08), wingMat);
  wR.position.x = 0.05;
  wR.userData.noShadow = true;
  bfGroup.add(wL, wR);
  g.add(bfGroup);

  g.userData.updateAnim = (t) => {
    const flap = Math.sin(t * 9) * 0.55;
    wL.rotation.y = flap;
    wR.rotation.y = -flap;
    bfGroup.position.y = 0.64 + Math.sin(t * 3.1) * 0.04;
  };
  return g;
}

// ======================== 统一构建入口 ========================
export function buildHomePropMesh(propId, { cardId = null } = {}) {
  let g;
  switch (propId) {
    case 'card_pedestal':
      g = buildCardPedestal(cardId);
      break;
    case 'trophy_gold':
      g = buildTrophyGold();
      break;
    case 'bench_wood':
      g = buildBenchWood();
      break;
    case 'lamp_10':
      g = buildLamp10();
      break;
    case 'tree_clay':
      g = buildTreeClay();
      break;
    case 'mini_gacha':
      g = buildMiniGacha();
      break;
    case 'camp_tent':
      g = buildCampTent();
      break;
    case 'campfire':
      g = buildCampfire();
      break;
    case 'mini_goal':
      g = buildMiniGoal();
      break;
    case 'mini_lighthouse':
      g = buildMiniLighthouse();
      break;
    case 'jersey_rack':
      g = buildJerseyRack();
      break;
    case 'flower_box':
    default:
      g = buildFlowerBox();
      break;
  }

  g.traverse((o) => {
    if (o.isMesh) {
      if (o.userData.noShadow) {
        o.castShadow = false;
        o.receiveShadow = false;
      } else {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    }
  });
  return g;
}
