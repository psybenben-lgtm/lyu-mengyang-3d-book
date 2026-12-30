import * as THREE from 'three';
import { ACTIVE_DISPLAY_FONT } from '../config/fontTheme.js';
import { RedPlayer } from '../character.js';
import { blobShadowTexture, downArrowTexture, canvasTexture, roughLine, subdivide } from '../textures.js';
import { sfx } from '../audio.js';
import { playerStore } from '../services/playerStore.js';
import { ItalyAwards, buildMedalFlags } from './italyAwards.js';
import { ExhibitStory } from '../ui/exhibitStory.js';
import { italyStory } from './italyStory.js';
import { buildFlipTrace } from './italyExhibit.js';
import { ItalyCelebration } from './italyCelebration.js';
import { enableClayShadows } from './chibiFigures.js';

const ITEMS = {
  trophy: { id: 'trophy_2014_sigismondi', name: '2014级意大利Sigismondi Cup奖杯', category: 'trophy' },
  scarf: { id: 'scarf_2014_sigismondi', name: '2014级意大利Sigismondi Cup围巾', category: 'scarf' },
};
const SCENE_ID = 'italy_flip';
const MAIL = [-4.28, 0, 1.48];
const POSE = [-1.16, 0, 1.07];
const BUILD_DURATION = 1.7;
const LAP_DURATION = 1.96;
const TAKEOFF = 0.24;
const TOUCHDOWN = 1.48;
const FLIP_START = new THREE.Vector3(-0.65, 0, -0.90);
const HOME = new THREE.Vector3(-1.30, 0, 0.58);
const AWARDS_POS = new THREE.Vector3(3.22, 0, 1.12);
const up = new THREE.Vector3(0, 1, 0);
const degree = THREE.MathUtils.degToRad;
const clamp01 = (t) => THREE.MathUtils.clamp(t, 0, 1);
const smooth = (t) => THREE.MathUtils.smoothstep(t, 0, 1);
const easeOut = (t) => 1 - (1 - clamp01(t)) ** 3;

// 纯 3D 哑光黏土材质工厂（roughness 0.80~0.86, metalness 0.0，无塑料高光、无粗黑描边）
function clay(hex, rough = 0.88) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: THREE.MathUtils.clamp(rough, 0.84, 0.92),
    metalness: 0.0,
  });
}

// 圆角倒角柔和方块几何体
function roundedBoxGeo(w, h, d, r = 0.05) {
  const rad = Math.min(r, w * 0.42, h * 0.42, d * 0.42);
  const shape = new THREE.Shape();
  const x = -w / 2 + rad, y = -h / 2 + rad;
  const iw = w - rad * 2, ih = h - rad * 2;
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
    depth: Math.max(0.01, d - rad * 2),
    bevelEnabled: true,
    bevelThickness: rad,
    bevelSize: rad,
    bevelSegments: 3,
    curveSegments: 5,
  });
  geo.center();
  return geo;
}

function makeChampionsBannerTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 140;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#415984';
  ctx.fillRect(0, 0, 512, 140);

  // 柔和内描边
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 492, 120);

  ctx.fillStyle = '#FFFFFF';
  const label = 'Sigismondi Cup';
  let fs = 56;
  ctx.font = `800 ${fs}px ${ACTIVE_DISPLAY_FONT}`;
  while (fs > 28 && ctx.measureText(label).width > 456) {
    fs -= 2;
    ctx.font = `800 ${fs}px ${ACTIVE_DISPLAY_FONT}`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 72);
  return canvasTexture(c);
}

// 4. 充气拱门左右立柱正面：白色简约 SIGISMONDI 徽标
function makeSigismondiLogoTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = '#FFFFFF';
  ctx.fillStyle = '#FFFFFF';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 简约流畅的 SIGISMONDI 羽翼波浪 S 徽标
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(128, 128, 56, Math.PI * 0.18, Math.PI * 1.12, false);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(128, 128, 36, Math.PI * 1.15, Math.PI * 2.02, false);
  ctx.stroke();

  // 左右延展流线小翼
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(42, 118);
  ctx.quadraticCurveTo(84, 110, 112, 128);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(214, 134);
  ctx.quadraticCurveTo(172, 142, 144, 124);
  ctx.stroke();

  // 顶部简约小足球星点
  ctx.beginPath();
  ctx.arc(128, 106, 11, 0, Math.PI * 2);
  ctx.fill();

  return canvasTexture(c);
}

function mesh(parent, geometry, material, x, y, z) {
  const obj = new THREE.Mesh(geometry, material);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}

function connect(parent, from, to, radius, material) {
  const a = new THREE.Vector3(...from);
  const d = new THREE.Vector3(...to).sub(a);
  const rod = mesh(parent, new THREE.CylinderGeometry(radius, radius, d.length(), 10), material, ...a.addScaledVector(d, 0.5));
  rod.quaternion.setFromUnitVectors(up, d.normalize());
  return rod;
}

function makeSideline() {
  const out = document.createElement('canvas');
  out.width = 768;
  out.height = 64;
  roughLine(out.getContext('2d'), subdivide([[16, 31], [752, 31]], 50),
    { color: '#faf4de', width: 12, passes: 3, seed: 214, jitter: 2.2, alpha: 0.55 });
  const ctx = out.getContext('2d');
  ctx.globalCompositeOperation = 'destination-in';
  const fade = ctx.createLinearGradient(0, 0, out.width, 0);
  fade.addColorStop(0, 'transparent');
  fade.addColorStop(0.08, 'black');
  fade.addColorStop(0.92, 'black');
  fade.addColorStop(1, 'transparent');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, out.width, out.height);
  return canvasTexture(out);
}

function makeClubPanel() {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3e5677';
  ctx.fillRect(0, 0, 768, 160);
  ['#be5657', '#f3e7d4', '#568174'].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(22, 63 + i * 8, 129, 8);
  });
  ctx.fillStyle = '#f8ebd4';
  ctx.font = 'bold condensed 52px Arial';
  ctx.textBaseline = 'middle';
  ctx.fillText('LODIGIANI CALCIO 1972', 172, 83, 561);
  return canvasTexture(c);
}

function buildFieldFurniture(g) {
  const charcoal = clay(0x41454d);
  const grey = clay(0xb6bcc0);
  const rubber = clay(0x3d424b);
  const caseGroup = new THREE.Group();
  caseGroup.position.set(-3.05, 0, -0.97);
  caseGroup.rotation.y = 0.18;
  g.add(caseGroup);
  mesh(caseGroup, roundedBoxGeo(0.65, 0.41, 0.51, 0.035), charcoal, 0, 0.28, 0);
  for (const y of [0.09, 0.47]) {
    mesh(caseGroup, roundedBoxGeo(0.69, 0.048, 0.55, 0.018), grey, 0, y, 0);
  }
  for (const x of [-0.25, 0.25]) {
    const wheel = mesh(caseGroup, new THREE.CylinderGeometry(0.061, 0.061, 0.043, 14), rubber, x, 0.064, 0.16);
    wheel.rotation.z = Math.PI / 2;
    mesh(caseGroup, roundedBoxGeo(0.12, 0.085, 0.026, 0.012), grey, x, 0.37, 0.265);
  }
  const head = new THREE.Group();
  head.rotation.z = -0.36;
  head.position.set(0, 0.50, -0.06);
  caseGroup.add(head);
  mesh(head, new THREE.CylinderGeometry(0.106, 0.112, 0.54, 20), charcoal, 0, 0.27, 0);
  const rim = mesh(head, new THREE.TorusGeometry(0.093, 0.013, 10, 24), grey, 0, 0.545, 0);
  rim.rotation.x = Math.PI / 2;
  mesh(head, new THREE.CylinderGeometry(0.09, 0.09, 0.01, 18), rubber, 0, 0.545, 0);
  const cable = mesh(caseGroup, new THREE.TorusGeometry(0.10, 0.019, 8, 18), rubber, -0.13, 0.24, 0.29);
  cable.scale.y = 1.21;

  const board = new THREE.Group();
  board.position.set(3.22, 0, -3.29);
  board.rotation.y = -0.18;
  g.add(board);
  mesh(board, roundedBoxGeo(2.83, 0.50, 0.09, 0.027), grey, 0, 0.39, 0);
  mesh(board, new THREE.PlaneGeometry(2.68, 0.40), new THREE.MeshStandardMaterial({
    map: makeClubPanel(), roughness: 0.89,
  }), 0, 0.39, 0.057);
  for (const x of [-1.07, 1.07]) {
    connect(board, [x, 0.035, -0.26], [x, 0.55, -0.046], 0.027, grey);
    mesh(board, roundedBoxGeo(0.26, 0.055, 0.47, 0.021), grey, x, 0.031, 0);
  }

  for (const [parent, width, depth] of [[caseGroup, 0.92, 0.67], [board, 3.18, 0.65]]) {
    const shadow = mesh(parent, new THREE.PlaneGeometry(width, depth), new THREE.MeshBasicMaterial({
      map: blobShadowTexture(), transparent: true, opacity: 0.20, depthWrite: false,
    }), 0, 0.009, 0);
    shadow.rotation.x = -Math.PI / 2;
  }
  enableClayShadows(g, { cast: true, receive: true });
}

class TournamentPlayer extends RedPlayer {
  async load(url) {
    await super.load(url);
    const mesh = this.model.getObjectByProperty('isSkinnedMesh',true);
    for (const bone of mesh.skeleton.bones) this.parts[bone.name] = bone;
    this.limbs = ['L','R'].map((suffix,index) => ({
      side: index === 0 ? 1 : -1,
      arm: this.parts['Arm'+suffix], elbow: this.parts['Forearm'+suffix], wrist: this.parts['Hand'+suffix],
      thigh: this.parts['Leg'+suffix], shin: this.parts['Shin'+suffix], foot: this.parts['Foot'+suffix],
    }));
  }

  update(dt, moving, speedNorm, camYaw) {
    super.update(dt,moving,speedNorm,camYaw);
    for (const {arm,side,elbow,wrist,thigh,shin,foot} of this.limbs) {
      // The Tripo meshes have outstretched arms. Lower them at rest and swing them forward at the shoulder.
      const swing = arm.rotation.x;
      arm.rotation.set(0.42*swing,side*0.78*swing,-side*(0.55+Math.min(0,swing)*0.62),'YXZ');
      elbow.rotation.set(0,-side*(0.12+this.walkW*0.24),0);
      wrist.quaternion.identity();
      shin.rotation.x = Math.max(0,thigh.rotation.x)*0.63;
      foot.rotation.x = -0.31*shin.rotation.x;
    }
  }
}

export class ItalyFlipScene {
  constructor(scene, world, cx, cz, { rotY = 0, scale = 1, buildSpeed = 1, focusRadius = 5.9, onCollectReward } = {}) {
    this.cx = cx;
    this.cz = cz;
    this.rotY = rotY;
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.focusRadius = focusRadius;
    this.story = new ExhibitStory(italyStory);
    this.onCollectReward = onCollectReward;
    this.world = world;
    this.root = new THREE.Group();
    this.root.name = 'SIGISMONDI CUP';
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = rotY;
    this.root.scale.setScalar(scale);
    scene.add(this.root);
    this.state = 'dormant';
    this.time = 0;
    this.buildTime = 0;
    this.performanceTime = 0;
    this.groups = [];
    this.claiming = null;
    this.colliders = [];
    this.onlookersActive = false;
    this.lap = new THREE.CatmullRomCurve3([
      HOME.clone(),
      new THREE.Vector3(-2.45, 0, 0.56),
      new THREE.Vector3(-3.71, 0, -0.18),
      new THREE.Vector3(-3.54, 0, -2.6),
      new THREE.Vector3(-1.96, 0, -3.07),
      new THREE.Vector3(-0.74, 0, -2.76),
      new THREE.Vector3(-0.65, 0, -1.52),
      FLIP_START.clone(),
    ], false, 'centripetal');
    this.lap.getLengths();
    this.runPoint = new THREE.Vector3();
    this.mengHitList = [];
  }

  toWorld(x, y, z) {
    return this.root.localToWorld(new THREE.Vector3(x, y, z));
  }

  get standSpot() { return this.toWorld(-.52, 0, 3.12); }
  get focusTarget() { return this.toWorld(-.68, 1.58, .46); }

  get clickables() {
    if (this.state !== 'ready' || !this.onlookersActive || this.isStoryBusy()) return [];
    const rewards = this.awards.ready
      ? this.awards.clickables.filter((obj) => obj.visible && !this.ownsReward(obj.userData.action))
      : [];
    const actors = [this.reader.hit];
    if (!this.awards.root.visible || this.awards.ready) {
      actors.push(...this.mengHitList.filter(obj => obj.visible));
    }
    return [...actors, ...rewards];
  }

  async init() {
    this.portalArrow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: downArrowTexture(), transparent: true, depthTest: false, toneMapped: false,
    }));
    this.portalArrow.position.set(0, 1.25, -0.05);
    this.portalArrow.scale.set(0.55, 0.62, 1);
    this.portalArrow.renderOrder = 45;
    this.root.add(this.portalArrow);
    this.portalHit = mesh(this.root, new THREE.CylinderGeometry(2.65, 2.65, 1.60, 16),
      new THREE.MeshBasicMaterial({ visible: false }), 0, 0.8, 0);

    const sideline = mesh(this.root, new THREE.PlaneGeometry(9.0, 0.53), new THREE.MeshBasicMaterial({
      map: makeSideline(), transparent: true, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    }), -0.50, 0.009, -1.36);
    sideline.rotation.x = -Math.PI / 2;
    sideline.rotation.z = 0.15;
    sideline.renderOrder = 5;

    buildFieldFurniture(this.regGroup('sideline equipment', [0, 0, 0], 0.44, 0.58, 'settle'));
    buildMedalFlags(this.regGroup('medal ceremony flags', [0, 0, 0], 0.31, 0.71, 'settle'));
    this.buildGroup2ChampionsArch();
    const reader = this.regGroup('赛事图文', MAIL, .58, .68, 'settle');
    this.reader = this.story.mountAlbum(reader);
    this.traceAnchor = this.regGroup('空翻轨迹', POSE, .98, .64, 'settle');
    this.trace = buildFlipTrace(this.traceAnchor);
    const actors = this.regGroup('Meng · 2014', [0, 0, 0], 0.77, 0.62, 'settle');
    this.meng = new TournamentPlayer(actors);
    await this.meng.load('./models/meng-backflip.glb');
    this.meng.setMainProtagonist(false);
    this.meng.root.name = '孟新艺';
    this.meng.root.visible = true;
    this.meng.model.traverse(part => {
      if (!part.isMesh) return;
      part.material.vertexColors = !!part.geometry.getAttribute('color');
      part.material.emissiveIntensity = .008;
      part.material.roughness = .90;
      part.castShadow = true;
      part.receiveShadow = true;
    });
    if (this.meng.shadow?.material) this.meng.shadow.material.opacity = 0.22;
    this.resetMeng();
    this.hitHeight = this.meng.hitMesh.position.y;
    this.previewPose(0);
    this.meng.hitMesh.userData.action = 'meng';
    this.mengHitList.push(this.meng.hitMesh);
    this.meng.model.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.action = 'meng';
        this.mengHitList.push(obj);
      }
    });
    this.awards = new ItalyAwards();
    this.awards.root.position.copy(AWARDS_POS);
    this.awards.root.rotation.y = -0.10;
    this.root.add(this.awards.root);
    this.celebration = new ItalyCelebration(this.root, this.awards.root);
    this.setupColliders();
    this.applyTimeline(0);
  }

  regGroup(name, pivot, delay, duration, effect) {
    const group = new THREE.Group();
    group.name = name;
    group.position.set(...pivot);
    this.root.add(group);
    this.groups.push({ group, delay, duration, effect, voiced: false });
    return group;
  }

  buildGroup2ChampionsArch() {
    const g = this.regGroup('champions_arch', [-0.65, 0, -1.45], 0.20, 0.93, 'inflate');

    const blueMat = clay(0x4d6b99, 0.88);
    const blueDeepMat = clay(0x3b5378, 0.90);
    const bannerMat = new THREE.MeshStandardMaterial({
      map: makeChampionsBannerTexture(),
      roughness: 0.82,
      metalness: 0.0,
    });
    const logoMat = new THREE.MeshStandardMaterial({
      map: makeSigismondiLogoTexture(),
      transparent: true,
      roughness: 0.82,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });

    const addPart = (geo, mat, pos, rot = [0, 0, 0], scl = [1, 1, 1]) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos);
      m.rotation.set(...rot);
      m.scale.set(...scl);
      g.add(m);
      return m;
    };

    // 圆润充气柱拼接造型：底部双圆润立柱 + 45° 斜角肩部 + 顶部饱满横梁（总高 ≈ 3.38）
    const R = 0.43;
    const halfSpan = 1.48;
    const legH = 1.92;
    const topY = 2.94; // 顶部中轴 2.94 + R 0.43 = 3.37 (2.7x lyu.height!)

    // 左右圆润立柱与充气底座
    for (const sx of [-1, 1]) {
      // 充气底座缓冲垫
      addPart(new THREE.CylinderGeometry(R * 1.06, R * 1.12, 0.24, 24), blueDeepMat, [sx * halfSpan, 0.12, 0]);
      // 垂直充气主柱
      addPart(new THREE.CylinderGeometry(R, R * 1.03, legH, 24), blueMat, [sx * halfSpan, 0.24 + legH / 2, 0]);
      // 充气缝合腰带凹环感（微凸圆润软垫）
      addPart(new THREE.TorusGeometry(R * 0.99, 0.035, 10, 24), blueDeepMat, [sx * halfSpan, 1.18, 0], [Math.PI / 2, 0, 0]);
      // 下肩球形圆润转角
      addPart(new THREE.SphereGeometry(R * 1.01, 20, 16), blueMat, [sx * halfSpan, 0.24 + legH, 0]);

      // 斜角肩梁（连接到顶部横梁）
      const p0 = new THREE.Vector3(sx * halfSpan, 0.24 + legH, 0);
      const p1 = new THREE.Vector3(sx * 0.88, topY, 0);
      const dir = new THREE.Vector3().subVectors(p1, p0);
      const len = dir.length();
      const mid = new THREE.Vector3().addVectors(p0, p1).multiplyScalar(0.5);
      const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.98, R * 0.98, len, 22), blueMat);
      shoulder.position.copy(mid);
      shoulder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      g.add(shoulder);

      // 上肩球形圆润转角
      addPart(new THREE.SphereGeometry(R * 0.99, 20, 16), blueMat, [sx * 0.88, topY, 0]);

      // 立柱正面白色简约 SIGISMONDI 徽标
      addPart(new THREE.PlaneGeometry(0.56, 0.56), logoMat, [sx * halfSpan, 0.82, R + 0.025]);
    }

    // 顶部饱满圆润横梁
    addPart(new THREE.CylinderGeometry(R * 0.99, R * 0.99, 1.76, 24), blueMat, [0, topY, 0], [0, 0, Math.PI / 2]);

    // 顶部中央深蓝 CHAMPIONS 展板（圆角厚实软胶牌）
    addPart(roundedBoxGeo(1.76, 0.50, 0.14, 0.05), blueDeepMat, [0, topY - 0.02, R * 0.86]);
    addPart(new THREE.PlaneGeometry(1.62, 0.42), bannerMat, [0, topY - 0.02, R * 0.86 + 0.075]);

    // 两侧拉绳和压袋位于跑道外侧。
    for (const side of [-1, 1]) {
      const end = [side * 2.39, 0.08, 0.36];
      connect(g, [side * 1.76, 1.64, 0.22], end, 0.012, clay(0xeee6d6));
      const bag = addPart(roundedBoxGeo(0.38, 0.13, 0.27, 0.045), clay(0x8c8e90), end, [0, side * 0.24, 0]);
      bag.name = '拱门压袋';
    }

    // 拱门双脚接触影
    for (const sx of [-1, 1]) {
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.25, 1.05),
        new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.22, toneMapped: false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(sx * halfSpan, 0.008, 0.05);
      g.add(sh);
    }
    enableClayShadows(g, { cast: true, receive: true });
  }

  setupColliders() {
    this.colliderDefs = [
      [MAIL[0], MAIL[2], this.reader.radius, false],
      [-2.13, -1.45, 0.49, false],
      [0.83, -1.45, 0.49, false],
      [-3.05, -0.97, 0.37, false],
      [-1.04, -0.06, 0.63, true],
      [-0.02, 0, 0.66, true],
      [0.98, 0.12, 0.63, true],
      [1.64, 0.06, 0.49, true],
      [-0.13, 0.99, 0.52, true],
    ];
    this.colliders = this.colliderDefs.map(() => ({ x: 0, z: 0, r: 0, enabled: false }));
    this.world.circles.push(...this.colliders);
    this.syncColliders();
  }

  syncColliders() {
    this.colliders.forEach((col, i) => {
      const [x, z, r, reward] = this.colliderDefs[i];
      const point = reward ? this.awards.root.localToWorld(new THREE.Vector3(x, 0, z)) : this.toWorld(x, 0, z);
      col.x = point.x;
      col.z = point.z;
      col.r = r * this.scale;
      col.enabled = reward ? !!this.awards?.ready : this.state !== 'dormant' && this.state !== 'building';
    });
  }

  triggerBuild() {
    if (this.state !== 'dormant') return;
    this.replayBuild(this.buildSpeed);
  }

  replayBuild(speed = 1) {
    this.buildSpeed = speed;
    this.state = 'building';
    this.buildTime = 0;
    this.story.reset();
    this.awards.reset();
    this.celebration.reset();
    this.resetMeng();
    this.previewPose(0);
    this.groups.forEach((item) => { item.voiced = false; });
    this.applyTimeline(0);
    this.syncColliders();
  }

  forceBuilt() {
    if (this.state !== 'dormant' && this.state !== 'building') return;
    this.state = 'ready';
    this.buildTime = BUILD_DURATION;
    this.applyTimeline(BUILD_DURATION);
    this.syncColliders();
  }

  applyTimeline(time, sound = false) {
    this.portalArrow.visible = this.state === 'dormant';
    for (const item of this.groups) {
      const p = clamp01((time - item.delay) / item.duration);
      item.group.visible = p > 0;
      if (!item.group.visible) continue;
      if (sound && !item.voiced && p > 0.16) {
        item.voiced = true;
        if (item.effect === 'inflate') sfx.rise();
        else sfx.pop(1);
      }
      const bounce = 0.08 * Math.sin(p * Math.PI * 2) * p * (1 - p);
      const lift = easeOut(p) + bounce;
      const span = item.effect === 'inflate' ? 0.91 + 0.09 * smooth(p) : 0.78 + 0.22 * lift;
      item.group.scale.set(span, Math.max(0.01, lift), span);
    }
  }

  resetMeng() {
    this.meng.root.scale.setScalar(1);
    this.meng.body.position.z = 0;
    this.meng.setPosition(HOME.x, HOME.z);
    this.meng.heading = this.meng.targetHeading = 0.24;
    this.meng.gesture = null;
    this.meng.walkW = 0;
    this.meng.update(0, false, 0, 0);
  }

  ownsReward(action) {
    return playerStore.profile?.inventory.some(({ id }) => id === ITEMS[action]?.id) ?? false;
  }

  startRewardStage() {
    for (const action of Object.keys(ITEMS)) {
      this.awards.setClaimed(action, this.ownsReward(action));
    }
    this.awards.reveal();
    this.onComplete?.(this.toWorld(0, 1.2, 0));
  }

  async claimReward(action) {
    if (this.state !== 'ready' || !this.awards.ready || !ITEMS[action] || this.ownsReward(action) || this.claiming) return;
    this.claiming = action;
    try {
      const created = await playerStore.collectItem({
        ...ITEMS[action], scene: SCENE_ID, meta: { scene: SCENE_ID, tournament: 'SIGISMONDI Cup' },
      });
      if (!created) return;
      sfx.treasure();
      await this.onCollectReward?.({ action, worldPos: this.awards.worldPosition(action) });
    } finally {
      this.awards.setClaimed(action, this.ownsReward(action));
      this.claiming = null;
    }
  }

  isStoryBusy() {
    return this.state === 'lap' || this.state === 'backflip' || this.story.busy || !!this.claiming;
  }

  handleClick(hitObj, actor) {
    const action = hitObj?.userData?.action;
    if (!action || this.state !== 'ready' || !this.onlookersActive || this.isStoryBusy()) return false;
    if (action === 'mail') {
      this.story.open();
      this.onComplete?.(this.toWorld(MAIL[0], 1.2, MAIL[2]));
      return true;
    }
    if (action === 'meng') {
      return this.interactWithMeng(actor);
    }
    if (Object.hasOwn(ITEMS, action) && this.awards?.ready && !this.ownsReward(action)) {
      this.claimReward(action).catch(console.error);
      return true;
    }
    return false;
  }

  interactWithMeng(lyu) {
    if (this.state !== 'ready' || !this.onlookersActive || this.isStoryBusy()) return false;
    const point = this.meng.root.getWorldPosition(new THREE.Vector3());
    lyu?.faceTowards(point.x - lyu.position.x, point.z - lyu.position.z);
    this.meng.gesture = null;
    this.lap.points[0].copy(this.meng.root.position);
    this.lap.updateArcLengths();
    this.state = 'lap';
    this.landed = false;
    this.celebration.start(this.meng.root.position);
    // Unwind the suspended pose into the run-up, using the same rig.
    this.performanceTime = this.awards.root.visible ? 0 : -.52;
    this.story.beginPerformance();
    this.lastStep = -1;
    sfx.chime(2);
    return true;
  }

  startBackflip() {
    this.state = 'backflip';
    this.performanceTime = 0;
    this.meng.gesture = null;
    this.meng.root.position.copy(FLIP_START);
    this.meng.root.scale.setScalar(1);
    this.meng.hitMesh.position.y = this.hitHeight;
    this.trace.update(this.time, 0, 0);
    this.meng.heading = this.meng.targetHeading = 0;
    this.meng.root.rotation.y = 0;
    this.flipWhooshed = false;
    this.landed = false;
  }

  previewPose(dt, release = 0) {
    const weight = 1 - smooth(release);
    const actor = this.meng;
    const moment = .68 + .017 * Math.sin(this.time * 1.82);
    this.poseFlip(dt, THREE.MathUtils.lerp(moment, TOUCHDOWN, release));
    actor.root.position.set(...POSE);
    actor.root.rotation.y = actor.heading = actor.targetHeading = -3.07 + 1.27 * smooth(release);
    actor.parts.Head.rotation.x -= .135 * weight;
    actor.root.scale.setScalar(1 + .48 * weight);
    actor.body.position.y += .046 * Math.sin(this.time * 2.2) * weight;
    actor.hitMesh.position.y = this.hitHeight + 1.01 * weight;
    this.traceAnchor.position.set(...POSE);
    // The shared UI provides the idle ring. Only the airborne turn draws a 3D trail.
    this.trace.update(this.time, 0, 0);
  }

  updateLap(dt) {
    if (this.performanceTime < 0) {
      this.previewPose(dt, 1 + this.performanceTime / .52);
      return;
    }
    this.trace.update(this.time, 0, 0);
    this.meng.root.scale.setScalar(1);
    this.meng.hitMesh.position.y = this.hitHeight;
    this.meng.body.position.z = 0;
    const progress = clamp01(this.performanceTime / LAP_DURATION);
    const distanceFraction = progress - Math.sin(progress * Math.PI) * 0.12;
    this.lap.getPointAt(distanceFraction, this.runPoint);
    const tangent = this.lap.getTangentAt(distanceFraction);
    this.meng.root.position.copy(this.runPoint);
    this.meng.faceTowards(tangent.x, tangent.z);
    this.meng.update(dt, true, 1.15 + Math.sin(progress * Math.PI) * 0.35, 0);
    this.meng.body.rotation.x += 0.10;
    const step = Math.floor(distanceFraction * this.lap.getLength() / 0.63);
    if (step !== this.lastStep) {
      this.lastStep = step;
      const pos = this.toWorld(this.runPoint.x,0,this.runPoint.z);
      this.world.stepFootprints(pos, this.meng.heading + this.root.rotation.y, 1, 'shoe');
      sfx.sprintStep(step % 2);
    }
    if (progress >= 1) this.startBackflip();
  }

  poseFlip(dt, t) {
    const actor = this.meng;
    const { ArmL, ArmR, LegL, LegR, Head } = actor.parts;
    actor.update(dt, false, 0, 0);
    const gather = Math.sin(clamp01(t / TAKEOFF) * Math.PI);
    const beat = clamp01((t - TAKEOFF) / (TOUCHDOWN - TAKEOFF));
    // Ease the flight clock around its apex, then accelerate into contact.
    const p = beat + 0.108 * Math.sin(2 * Math.PI * beat);
    const flight = 4 * p * (1 - p);
    const turn = -2 * Math.PI * (p - Math.sin(2 * Math.PI * p) * 0.085);
    const land = Math.sin(clamp01((t - TOUCHDOWN) / 0.32) * Math.PI);
    const pivot = 0.55;
    actor.root.position.z = FLIP_START.z + smooth(p) * 0.53 + smooth((t - TOUCHDOWN) / 0.32) * 0.10;
    actor.body.rotation.set(turn + 0.25 * gather + 0.35 * land, 0, 0);
    actor.body.position.set(0, 1.09 * flight + pivot * (1 - Math.cos(turn)) - 0.11 * gather - 0.12 * land, -pivot * Math.sin(turn));
    actor.body.scale.setScalar(1);
    actor.shadow.scale.set(0.95 - flight * 0.28, 0.75 - flight * 0.23, 1);
    actor.shadow.material.opacity = 0.24 - flight * 0.14;
    const armUp = Math.sin(clamp01((t - 0.10) / 0.29) * Math.PI) * 1.88;
    const tuck = Math.pow(flight, 1.6);
    const armAngle = -0.52+armUp*0.83+0.26*land;
    ArmL.rotation.set(-0.35*tuck,-0.60*tuck,armAngle);
    ArmR.rotation.set(-0.35*tuck,0.60*tuck,-armAngle);
    for (const {elbow,side,shin,foot} of actor.limbs) {
      elbow.rotation.y = -side*(0.12+0.77*tuck);
      shin.rotation.x = 1.12*tuck+0.32*land;
      foot.rotation.x = -0.20*tuck;
    }
    LegL.rotation.x = -1.70 * tuck - 0.39 * gather - 0.56 * land;
    LegR.rotation.x = -1.46 * tuck - 0.30 * gather - 0.51 * land;
    Head.rotation.x = 0.30 * tuck + 0.12 * land;
    return p;
  }

  updateBackflip(dt) {
    const actor = this.meng;
    const t = this.performanceTime;
    const p = this.poseFlip(dt, t);
    // Turn side-on during the takeoff so the tuck reads in silhouette.
    actor.heading = actor.targetHeading = actor.root.rotation.y = .63 * smooth(t / TAKEOFF);
    if (!this.landed) {
      const flight = 4 * p * (1 - p);
      this.traceAnchor.position.copy(actor.root.position);
      this.trace.update(this.time, .8 * smooth(flight / .85), .55 + 1.09 * flight, p);
    }
    if (p > 0 && !this.flipWhooshed) {
      this.flipWhooshed = true;
      sfx.flipLift();
    }
    if (t >= TOUCHDOWN && !this.landed) {
      this.landed = true;
      this.startRewardStage();
      this.celebration.land(actor.root.position.x, actor.root.position.z);
    }
    if (t >= TOUCHDOWN + 0.34) {
      this.state = 'ready';
      this.meng.playGesture('wave', 1.28);
      this.story.completePerformance(2.13);
    }
  }

  update(dt, lyu) {
    this.time += dt;
    if (this.state === 'dormant') {
      this.portalArrow.position.y = 1.25 + Math.sin(this.time * 2.8) * 0.11;
      return null;
    }
    if (this.state === 'building') {
      this.buildTime += dt * this.buildSpeed;
      this.applyTimeline(this.buildTime, true);
      if (this.buildTime >= BUILD_DURATION) this.forceBuilt();
      return null;
    }

    const near = !!lyu && Math.hypot(lyu.position.x-this.cx, lyu.position.z-this.cz) < this.focusRadius;
    this.story.update(dt, near);
    const rewardWasReady = this.awards.ready;
    this.awards.update(dt);
    if (rewardWasReady !== this.awards.ready) this.syncColliders();
    if (this.state === 'lap' || this.state === 'backflip') {
      this.performanceTime += dt;
      if (this.state === 'lap') this.updateLap(dt);
      else this.updateBackflip(dt);
      const at = this.meng.root.position;
      this.celebration.update(dt, at, this.state==='lap', true);
      if (this.state === 'backflip' && !this.landed) {
        const focus = smooth(this.performanceTime/0.43);
        return { target:this.toWorld(at.x,1.04+0.72*focus,at.z), pitchDeg:35-9*focus, yawDeg:0, zoom:1.18+0.43*focus, damp:7.4 };
      }
      if (this.landed && this.state !== 'lap') return this.awardCamera();
      return { target: this.toWorld(at.x * 0.44, 1.45, at.z * 0.35 - 0.34), pitchDeg: 39, yawDeg: 0, zoom: 1.04, damp: 4.6 };
    }

    const point = this.meng.root.getWorldPosition(new THREE.Vector3());
    this.celebration.update(dt,this.meng.root.position,false,!!lyu && lyu.position.distanceTo(point) < 9*this.scale);
    if (!this.awards.root.visible) {
      this.onlookersActive = near;
      this.previewPose(dt);
      return null;
    }
    if (near) {
      const toPlayer = this.root.worldToLocal(lyu.position.clone());
      this.meng.faceTowards(toPlayer.x - this.meng.root.position.x, toPlayer.z - this.meng.root.position.z);
      if (!this.onlookersActive) this.meng.playGesture('wave', 1.40);
    }
    this.onlookersActive = near;
    this.meng.update(dt, false, 0, 0);
    this.meng.parts.Head.rotation.x -= .18;
    if (near) return this.awardCamera();
    return null;
  }

  drawExhibit(camera, focused) {
    const visible = focused && this.state === 'ready' && this.onlookersActive && !this.isStoryBusy();
    if (!visible) return this.story.draw(camera, false);
    const after = this.awards.root.visible;
    const at = this.meng.root.position;
    const center = this.toWorld(at.x + (after ? 0 : .095), after ? .70 : 2.20 + .046 * Math.sin(this.time * 2.2), at.z);
    this.story.draw(camera, true, center, (after ? .88 : 1.08) * this.root.scale.x, after);
  }

  awardCamera() {
    return { target:this.toWorld(.20,1.36,.70), pitchDeg:32, yawDeg:0, zoom:1.02, damp:4.4 };
  }
}

export { ITEMS as ITALY_REWARDS };
