import * as THREE from 'three';
import { RedPlayer } from '../character.js';
import { blobShadowTexture, downArrowTexture, canvasTexture, roughLine, subdivide, FONT } from '../textures.js';
import { sfx } from '../audio.js';
import { playerStore } from '../services/playerStore.js';
import { ItalyAwards, buildMedalFlags } from './italyAwards.js';
import { ItalyCelebration } from './italyCelebration.js';

const ITEMS = {
  trophy: { id: 'trophy_2014_sigismondi', name: '2014级意大利夺冠奖杯', category: 'trophy' },
  scarf: { id: 'scarf_2014_sigismondi', name: '2014级意大利夺冠围巾', category: 'scarf' },
};
const SCENE_ID = 'italy_flip';
const GUIDE_RANGE = 4.4;
const BUILD_DURATION = 1.7;
const LAP_DURATION = 2.38;
const TAKEOFF = 0.24;
const TOUCHDOWN = 1.48;
const FLIP_START = new THREE.Vector3(-0.65, 0, -0.90);
const HOME = new THREE.Vector3(-1.30, 0, 0.58);
const JINZI_HOME = new THREE.Vector3(0.25, 0, 4.15);
const AWARDS_POS = new THREE.Vector3(3.22, 0, 1.12);
const up = new THREE.Vector3(0, 1, 0);
const degree = THREE.MathUtils.degToRad;
const clamp01 = (t) => THREE.MathUtils.clamp(t, 0, 1);
const smooth = (t) => THREE.MathUtils.smoothstep(t, 0, 1);
const easeOut = (t) => 1 - (1 - clamp01(t)) ** 3;

// 纯 3D 哑光黏土材质工厂（roughness 0.80~0.86, metalness 0.0，无塑料高光、无粗黑描边）
function clay(hex, rough = 0.83) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: THREE.MathUtils.clamp(rough, 0.80, 0.86),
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
  ctx.fillStyle = '#1E469A';
  ctx.fillRect(0, 0, 512, 140);

  // 柔和内描边
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 492, 120);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 62px "Arial Rounded MT Bold", "Trebuchet MS", "Microsoft YaHei UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CHAMPIONS', 256, 74);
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

function guideSprite() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 168;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff3d5';
  ctx.strokeStyle = '#d9ad6c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(9, 8, 494, 132, 26);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(243, 135);
  ctx.lineTo(268, 135);
  ctx.lineTo(256, 155);
  ctx.closePath();
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8d453d';
  ctx.font = '42px ' + FONT;
  ctx.fillText('孟新艺 · 7战7胜', 256, 43);
  ctx.fillStyle = '#484760';
  ctx.font = 'bold 49px ' + FONT;
  ctx.fillText('点我庆祝夺冠', 256, 102);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: canvasTexture(c), transparent: true, depthWrite: false, depthTest: false, toneMapped: false,
  }));
  sprite.scale.set(2.56, 0.84, 1);
  sprite.position.set(0, 1.63, 0);
  sprite.renderOrder = 44;
  sprite.visible = false;
  return sprite;
}

function hushBubble() {
  const c = document.createElement('canvas');
  c.width = 240;
  c.height = 152;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff5df';
  ctx.strokeStyle = '#bb8b5a';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(51,12);
  ctx.quadraticCurveTo(14,12,14,50);
  ctx.lineTo(14,73);
  ctx.quadraticCurveTo(14,109,51,109);
  ctx.lineTo(78,109);
  ctx.lineTo(67,136);
  ctx.lineTo(108,109);
  ctx.lineTo(187,109);
  ctx.quadraticCurveTo(226,109,226,73);
  ctx.lineTo(226,50);
  ctx.quadraticCurveTo(226,12,187,12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#66423c';
  ctx.font = 'bold 64px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('嘘~',120,63);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: canvasTexture(c), transparent: true, depthWrite: false, toneMapped: false,
  }));
  sprite.visible = false;
  sprite.center.set(0.32,0.1);
  sprite.position.set(0,1.37,0);
  return sprite;
}

function buildFieldFurniture(g) {
  const charcoal = clay(0x393d45);
  const grey = clay(0xa4abb2);
  const rubber = clay(0x333741);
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
      map: blobShadowTexture(), transparent: true, opacity: 0.42, depthWrite: false,
    }), 0, 0.009, 0);
    shadow.rotation.x = -Math.PI / 2;
  }
}

// The imported toy has mitten hands. A small index finger extends from the
// original fist for this gesture; the actual painted sleeve and arm follow it.
function makeHushArm(actor) {
  const shoulder = actor.parts.ArmR;
  const elbow = actor.parts.ForearmR;
  const wrist = actor.parts.HandR;
  const head = actor.parts.Head;
  const upperRest = elbow.position.clone();
  const lowerRest = wrist.position.clone();
  const upperLength = upperRest.length(), lowerLength = lowerRest.length();
  const fingerBase = new THREE.Vector3(-0.077, 0.044, 0.049);
  const fingerTip = new THREE.Vector3(-0.153, 0.081, 0.049);
  const axis = fingerTip.clone().sub(fingerBase).normalize();
  const finger = mesh(wrist,new THREE.CapsuleGeometry(0.018, fingerTip.distanceTo(fingerBase)-0.036,5,12),
    clay(0xf5bf89),0,0,0);
  finger.position.copy(fingerTip).lerp(fingerBase,0.5);
  finger.quaternion.setFromUnitVectors(up,axis);
  const handPose = new THREE.Quaternion().setFromUnitVectors(fingerTip.clone().normalize(),
    new THREE.Vector3(0.18,0.97,0.14).normalize());
  const offset = fingerTip.clone().applyQuaternion(handPose);
  const target = new THREE.Vector3(), reach = new THREE.Vector3(), pole = new THREE.Vector3();
  const armDir = new THREE.Vector3(), forearmDir = new THREE.Vector3();
  const armPose = new THREE.Quaternion(), forearmPose = new THREE.Quaternion(), localPose = new THREE.Quaternion();
  const armAxis = upperRest.clone().normalize(), forearmAxis = lowerRest.clone().normalize();
  return strength => {
    finger.visible = strength > 0.02;
    if (!finger.visible) return;
    finger.scale.setScalar(strength);
    // Both shoulder and head are children of Torso. Solve the two-link chain in that space.
    target.set(0,0.074,0.278).applyQuaternion(head.quaternion).add(head.position).sub(offset);
    reach.subVectors(target,shoulder.position);
    const distance = THREE.MathUtils.clamp(reach.length(),Math.abs(upperLength-lowerLength)+0.0001,
      upperLength+lowerLength-0.0001);
    reach.normalize();
    pole.set(-0.85,-0.62,0.40);
    pole.addScaledVector(reach,-pole.dot(reach)).normalize();
    const along = (upperLength**2-lowerLength**2+distance**2)/(2*distance);
    armDir.copy(reach).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,upperLength**2-along**2)));
    forearmDir.copy(reach).multiplyScalar(distance).sub(armDir).normalize();
    armPose.setFromUnitVectors(armAxis,armDir.normalize());
    forearmPose.setFromUnitVectors(forearmAxis,forearmDir);
    shoulder.quaternion.slerp(armPose,strength);
    elbow.quaternion.slerp(localPose.copy(armPose).invert().multiply(forearmPose),strength);
    wrist.quaternion.slerp(localPose.copy(forearmPose).invert().multiply(handPose),strength);
  };
}

const ZERO_BONE = () => ({ rotation: { x: 0, y: 0, z: 0, set() {} }, quaternion: new THREE.Quaternion() });

class TournamentPlayer extends RedPlayer {
  async load(url) {
    await super.load(url);
    const mesh = this.model.getObjectByProperty('isSkinnedMesh', true);
    if (mesh?.skeleton) {
      for (const bone of mesh.skeleton.bones) this.parts[bone.name] = bone;
    }
    this.isMascot = !this.parts.ForearmL;
    this.limbs = ['L', 'R'].map((suffix, index) => ({
      side: index === 0 ? 1 : -1,
      arm: this.parts['Arm' + suffix] || ZERO_BONE(),
      elbow: this.parts['Forearm' + suffix] || ZERO_BONE(),
      wrist: this.parts['Hand' + suffix] || ZERO_BONE(),
      thigh: this.parts['Leg' + suffix] || ZERO_BONE(),
      shin: this.parts['Shin' + suffix] || ZERO_BONE(),
      foot: this.parts['Foot' + suffix] || ZERO_BONE(),
    }));
  }

  update(dt, moving, speedNorm, camYaw) {
    super.update(dt, moving, speedNorm, camYaw);
    for (const { arm, side, elbow, wrist, thigh, shin, foot } of this.limbs) {
      const swing = arm.rotation.x;
      if (this.isMascot) {
        arm.rotation.set(-0.78 * swing, 0, side * (0.08 + Math.max(0, swing) * 0.25), 'XZY');
        wrist.rotation.x = -0.08 * this.walkW;
        thigh.rotation.x = -thigh.rotation.x * 0.82;
        foot.rotation.x = Math.max(0, -thigh.rotation.x) * 0.34;
      } else {
        // The Tripo meshes have outstretched arms. Lower them at rest and swing them forward at the shoulder.
        arm.rotation.set(0.42 * swing, side * 0.78 * swing, -side * (0.55 + Math.min(0, swing) * 0.62), 'YXZ');
        elbow.rotation.set(0, -side * (0.12 + this.walkW * 0.24), 0);
        wrist.quaternion.identity();
        shin.rotation.x = Math.max(0, thigh.rotation.x) * 0.63;
        foot.rotation.x = -0.31 * shin.rotation.x;
      }
    }
  }
}

export class ItalyFlipScene {
  constructor(scene, world, cx, cz, { rotY = 0, scale = 1, buildSpeed = 1, onCollectReward } = {}) {
    this.cx = cx;
    this.cz = cz;
    this.rotY = rotY;
    this.scale = scale;
    this.buildSpeed = buildSpeed;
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
    this.walkStart = 0;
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

  get standSpot() { return this.toWorld(-1.25, 0, 2.72); }
  get focusTarget() { return this.toWorld(0.36, 0.72, -0.47); }

  get clickables() {
    if (this.state !== 'ready' || this.claiming) return [];
    const rewards = this.awards.ready
      ? this.awards.clickables.filter((obj) => obj.visible && !this.ownsReward(obj.userData.action))
      : [];
    const actors = [this.jinzi.hitMesh];
    if (this.onlookersActive && (!this.awards.root.visible || this.awards.ready)) {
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
    const actors = this.regGroup('2014 teammates', [0, 0, 0], 0.77, 0.62, 'settle');
    this.meng = new TournamentPlayer(actors);
    this.jinzi = new TournamentPlayer(actors);
    await Promise.all([[this.meng, './models/brava-lion.glb'], [this.jinzi, './models/sigismondi-player-v2.glb']].map(async ([actor, url]) => {
      await actor.load(url);
      actor.setMainProtagonist(false);
      actor.root.visible = true;
      actor.model.traverse((part) => {
        if (part.isMesh && part.material) part.material.emissiveIntensity = actor.isMascot ? 0.28 : 0.13;
      });
    }));
    this.meng.root.name = '孟新艺';
    this.jinzi.root.name = '小金子';
    this.jinzi.hitMesh.userData.action = 'jinzi';
    this.bubble = hushBubble();
    this.jinzi.root.add(this.bubble);
    this.jinzi.setPosition(JINZI_HOME.x, JINZI_HOME.z);
    this.jinzi.heading = this.jinzi.targetHeading = 0.12;
    this.poseHush = makeHushArm(this.jinzi);
    this.poseHush(0);
    this.resetMeng();
    this.guide = guideSprite();
    this.meng.root.add(this.guide);
    this.meng.hitMesh.userData.action = 'meng';
    this.mengHitList.push(this.meng.hitMesh);
    this.meng.model.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.action = 'meng';
        this.mengHitList.push(obj);
      }
    });
    this.guide.userData.action = 'meng';
    this.mengHitList.push(this.guide);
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

    const blueMat = clay(0x2856B6, 0.82);
    const blueDeepMat = clay(0x203E82, 0.84);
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
      const bag = addPart(roundedBoxGeo(0.38, 0.13, 0.27, 0.045), clay(0x7c8185), end, [0, side * 0.24, 0]);
      bag.name = '拱门压袋';
    }

    // 拱门双脚接触影
    for (const sx of [-1, 1]) {
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.25, 1.05),
        new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.45, toneMapped: false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(sx * halfSpan, 0.008, 0.05);
      g.add(sh);
    }
  }

  setupColliders() {
    this.colliderDefs = [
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
    this.bubble.visible = false;
    this.buildTime = 0;
    this.awards.reset();
    this.celebration.reset();
    this.resetMeng();
    this.groups.forEach((item) => { item.voiced = false; });
    this.applyTimeline(0);
    this.syncColliders();
  }

  forceBuilt() {
    if (this.state !== 'dormant' && this.state !== 'building') return;
    this.state = 'ready';
    this.buildTime = BUILD_DURATION;
    this.walkStart = this.time;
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
  }

  async claimReward(action) {
    if (this.state !== 'ready' || !this.awards.ready || !ITEMS[action] || this.ownsReward(action) || this.claiming) return;
    this.claiming = action;
    try {
      const created = await playerStore.collectItem({
        ...ITEMS[action], scene: SCENE_ID, meta: { scene: SCENE_ID, tournament: 'SIGISMONDI Cup' },
      });
      if (!created) return;
      // 保留旧版围巾附带的一次性球星券。
      const grantedTicket = action === 'scarf' && !!(await playerStore.grantGachaTicket(1, 'italy_flip_scarf').catch(() => false));
      sfx.treasure();
      await this.onCollectReward?.({ action, worldPos: this.awards.worldPosition(action), grantedTicket });
    } finally {
      this.awards.setClaimed(action, this.ownsReward(action));
      this.claiming = null;
    }
  }

  isStoryBusy() {
    return this.state === 'lap' || this.state === 'backflip' || !!this.claiming;
  }

  interactWithMeng(lyu) {
    if (this.state !== 'ready') return false;
    const point = this.meng.root.getWorldPosition(new THREE.Vector3());
    if (lyu && lyu.position.distanceTo(point) > GUIDE_RANGE * this.scale) return false;
    lyu?.faceTowards(point.x - lyu.position.x, point.z - lyu.position.z);
    this.meng.gesture = null;
    this.lap.points[0].copy(this.meng.root.position);
    this.lap.updateArcLengths();
    this.state = 'lap';
    this.landed = false;
    this.celebration.start(this.meng.root.position);
    this.performanceTime = 0;
    this.lastStep = -1;
    this.guide.visible = false;
    sfx.chime(2);
    return true;
  }

  startBackflip() {
    this.state = 'backflip';
    this.performanceTime = 0;
    this.meng.gesture = null;
    this.meng.root.position.copy(FLIP_START);
    this.meng.heading = this.meng.targetHeading = 0;
    this.meng.root.rotation.y = 0;
    this.flipWhooshed = false;
    this.landed = false;
  }

  updateLap(dt) {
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

  updateBackflip(dt) {
    const t = this.performanceTime;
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
    actor.shadow.material.opacity = 0.5 - flight * 0.26;
    const armUp = Math.sin(clamp01((t - 0.10) / 0.29) * Math.PI) * 1.88;
    const tuck = Math.pow(flight, 1.6);
    const armAngle = -0.52+armUp*0.83+0.26*land;
    if (actor.isMascot) {
      ArmL.rotation.set(-0.65 * tuck - armUp * 0.55, 0, 0.14 + armUp * 0.22);
      ArmR.rotation.set(-0.65 * tuck - armUp * 0.55, 0, -(0.14 + armUp * 0.22));
    } else {
      ArmL.rotation.set(-0.35*tuck,-0.60*tuck,armAngle);
      ArmR.rotation.set(-0.35*tuck,0.60*tuck,-armAngle);
    }
    for (const {elbow,side,shin,foot} of actor.limbs) {
      elbow.rotation.y = -side*(0.12+0.77*tuck);
      shin.rotation.x = 1.12*tuck+0.32*land;
      foot.rotation.x = -0.20*tuck;
    }
    LegL.rotation.x = -1.70 * tuck - 0.39 * gather - 0.56 * land;
    LegR.rotation.x = -1.46 * tuck - 0.30 * gather - 0.51 * land;
    Head.rotation.x = 0.30 * tuck + 0.12 * land;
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
    }
  }

  greetJinzi() {
    this.bubble.visible = true;
    this.bubbleAge = 0;
    this.bubble.material.opacity = 1;
    this.bubble.scale.set(0.64,0.41,1);
  }

  updateTeammate(dt) {
    if (this.bubble.visible) {
      this.bubbleAge += dt;
      const size = 0.58 + 0.42*easeOut(this.bubbleAge/0.18)
        + 0.09*Math.sin(Math.PI*clamp01(this.bubbleAge/0.23));
      this.bubble.scale.set(1.13*size,0.715*size,1);
      this.bubble.material.opacity = 1-smooth((this.bubbleAge-1.35)/0.35);
      this.bubble.visible = this.bubbleAge < 1.70;
    }
    const actor = this.jinzi;
    const travel = 3.25, pause = 0.46, leg = travel + pause;
    const t = (this.time - this.walkStart) % (leg * 2);
    const forward = t < leg;
    const phase = t % leg;
    const progress = smooth(phase / travel);
    const along = forward ? progress : 1-progress;
    actor.setPosition(JINZI_HOME.x + 3.55 * along, JINZI_HOME.z - 0.26 * along);
    const facingRight = Math.atan2(3.55, -0.26);
    actor.heading = actor.targetHeading = facingRight;
    const moving = phase < travel;
    const walk = actor.walkPhase;
    actor.update(dt, moving, 0.45, 0);
    if (!forward) {
      actor.walkPhase = walk - (actor.walkPhase-walk);
      const swing = Math.sin(actor.walkPhase) * actor.walkW * 0.53;
      actor.parts.LegL.rotation.x = -swing;
      actor.parts.LegR.rotation.x = swing;
      actor.parts.LegL.position.y = actor.parts.LegL.userData.restY + 0.041*Math.max(0,swing);
      actor.parts.LegR.position.y = actor.parts.LegR.userData.restY + 0.041*Math.max(0,-swing);
    }
    const hush = forward ? 0 : smooth(phase/0.25)*(1-smooth((phase-travel)/pause));
    actor.parts.Head.rotation.order = 'YXZ';
    actor.parts.Head.rotation.y = -0.22 - 0.89*hush;
    actor.parts.Head.rotation.x = -0.12 - 0.36*hush;
    this.poseHush(hush);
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

    const rewardWasReady = this.awards.ready;
    this.awards.update(dt);
    if (rewardWasReady !== this.awards.ready) this.syncColliders();
    this.updateTeammate(dt);
    if (this.state === 'lap' || this.state === 'backflip') {
      this.performanceTime += dt;
      if (this.state === 'lap') this.updateLap(dt);
      else this.updateBackflip(dt);
      const at = this.meng.root.position;
      this.celebration.update(dt, at, this.state==='lap', true);
      if (this.state === 'backflip' && !this.landed) {
        const focus = smooth(this.performanceTime/0.43);
        return { target:this.toWorld(at.x,0.91+0.42*focus,at.z), pitchDeg:35-9*focus, yawDeg:-30, zoom:1.24+0.48*focus, damp:7.4 };
      }
      if (this.landed && this.state !== 'lap') return this.awardCamera();
      return { target: this.toWorld(at.x * 0.32, 0.82, at.z * 0.35 - 0.54), pitchDeg: 39, yawDeg: -32, zoom: 1.04, damp: 4.6 };
    }

    const point = this.meng.root.getWorldPosition(new THREE.Vector3());
    const near = !!lyu && lyu.position.distanceTo(point) < GUIDE_RANGE * this.scale;
    this.celebration.update(dt,this.meng.root.position,false,!!lyu && lyu.position.distanceTo(point) < 9*this.scale);
    if (near) {
      const toPlayer = this.root.worldToLocal(lyu.position.clone());
      this.meng.faceTowards(toPlayer.x - this.meng.root.position.x, toPlayer.z - this.meng.root.position.z);
      if (!this.onlookersActive) this.meng.playGesture('wave', 1.40);
    }
    this.onlookersActive = near;
    this.meng.update(dt, false, 0, 0);
    const awaitingRewards = this.awards.root.visible && (!this.ownsReward('trophy') || !this.ownsReward('scarf'));
    this.guide.visible = near && !this.claiming && !awaitingRewards && (!this.awards.root.visible || this.awards.ready);
    this.guide.position.y = 1.76 + 0.035 * Math.sin(this.time * 2.8);
    if (this.awards.root.visible && near && (awaitingRewards || !this.awards.ready || this.celebration.burstTime >= 0)) {
      return this.awardCamera();
    }
    return null;
  }

  awardCamera() {
    return { target:this.toWorld(1.50,0.91,0.70), pitchDeg:32, yawDeg:-22, zoom:1.09, damp:4.4 };
  }
}

export { ITEMS as ITALY_REWARDS };
