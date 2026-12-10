import * as THREE from 'three';
import { AnniversaryStage } from './anniversaryScenes.js';
import { player, pose } from './exhibitPlayers.js';
import { netGoal, cupSculpture, starShape } from './starCupProps.js';
import { cue, piece, box } from './exhibitProps.js';
import { blobShadowTexture, rng } from '../textures.js';
import { makeDribbleBallTexture } from '../dribbleSystem.js';
import { sfx } from '../audio.js';
import { ENTRY_STOMP_TIMING } from '../config/bookManifest.js';
import { buildTurf, storyBoard, portaDrawing, portaEntryInk, FLOOR, PORTA_SCARF } from './portaFestaArt.js';

const GOAL_X = 1.38;
const GOAL_Z = -1.42;
const BOARD_X = -1.60;
const BOARD_Z = -1.28;
const CUP_X = 2.28;
const CUP_Z = .72;
const REVEAL = { field: .12, goal: .42, board: .67, players: .86, cup: 1.07 };
const BALL_Y = FLOOR + .155;
const step = (t, from, to) => THREE.MathUtils.clamp((t - from) / (to - from), 0, 1);

const BALL_START = new THREE.Vector3(.22, BALL_Y, .86);
const SHOTS = [
  new THREE.QuadraticBezierCurve3(
    BALL_START, new THREE.Vector3(.42, BALL_Y + .025, -.48),
    new THREE.Vector3(GOAL_X - .52, BALL_Y, GOAL_Z - .40),
  ),
  new THREE.QuadraticBezierCurve3(
    BALL_START, new THREE.Vector3(.95, BALL_Y + .92, -.31),
    new THREE.Vector3(GOAL_X + .60, BALL_Y + .29, GOAL_Z - .40),
  ),
];
const KICK_TIME = .62;
const NET_TIME = [.98, 1.15];
const ACTION_END = { shot: 1.94, cheer: 2.47, cup: 1.37 };
const bell = (t, from, to) => Math.sin(Math.PI * step(t, from, to));
const smooth = (t, from, to) => THREE.MathUtils.smoothstep(t, from, to);

export class PortaFestaScene extends AnniversaryStage {
  constructor(scene, world, options, store, onAward) {
    super(scene, world, options);
    this.store = store;
    this.onAward = onAward;
    this.tags = [];
    this.drawings = [];
    this.day = 0;
    this.visits = new Set();
    this.awarding = false;
    this.action = null;
    this.elapsed = 0;
    this.effectTime = Infinity;
    this.entry = null;
  }

  get standSpot() { return this.toWorld(1.84, 0, 3.02); }
  get focusTarget() { return this.toWorld(0, .79, .10); }

  async init() {
    await super.init();
    this.totalDuration = 1.86;
    const { board, kit } = this.buildField();
    this.buildCup();
    this.buildDongLuCoach(kit);
    this.buildIllustration();
    this.buildEntryEffects();
    this.celebrant = await player(kit, 'rabbit', .86);
    this.shadows.push(this.makeShadow(this.celebrant.root));
    this.addControl('board', board, kit, '切换两日战报', [BOARD_X, 2.00, BOARD_Z], 1.67);
    this.addControl('shot', this.ball, kit, '让小将射门', [.22, .87, .86], 1.39);
    this.addControl('cheer', this.celebrant.root, kit, '董路撒水庆祝', [-1.83, 1.69, .92]);
    this.addControl('cup', this.cup, kit, '敲亮双冠奖杯', [CUP_X, 1.75, CUP_Z], 1.39);
    this.buildPlayEffects(kit);
    this.animate(0, 0);
    this.applyTimeline(0);
  }

  assemble(id, x, y, z, delay, effect = 'rise') {
    return this.addAssemblyGroup(id, [x, y, z], delay, .62, effect);
  }

  buildField() {
    this.field = this.assemble('field', 0, 0, 0, REVEAL.field);
    buildTurf(this.field);
    this.net = netGoal(this.assemble('goal', GOAL_X, FLOOR, GOAL_Z, REVEAL.goal, 'pop'));
    const board = this.assemble('board', BOARD_X, FLOOR, BOARD_Z, REVEAL.board, 'pop');
    this.setBoard = storyBoard(board);
    this.addLocalCollider(BOARD_X, BOARD_Z, .70);
    this.addLocalCollider(GOAL_X - 1.02, GOAL_Z, .17);
    this.addLocalCollider(GOAL_X + 1.02, GOAL_Z, .17);

    const kit = this.assemble('players', 0, 0, 0, REVEAL.players, 'pop');
    this.ball = piece(kit, new THREE.SphereGeometry(.155, 24, 16),
      new THREE.MeshStandardMaterial({ map: makeDribbleBallTexture(), roughness: .83 }), 0, BALL_Y, 0);
    const shadow = blobShadowTexture();
    this.makeShadow = target => {
      const mesh = piece(kit, new THREE.PlaneGeometry(1, .66),
        new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }), 0, FLOOR + .012, 0);
      mesh.rotation.x = -Math.PI / 2;
      mesh.renderOrder = 4;
      return { mesh, target };
    };
    this.shadows = [this.makeShadow(this.ball)];
    this.buildConfetti(kit);
    return { board, kit };
  }

  buildCup() {
    const group = this.assemble('cup', CUP_X, FLOOR, CUP_Z, REVEAL.cup, 'pop');
    // 双冠奖杯奶油展示底座
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0xFAF1DC, roughness: 0.84 });
    box(group, plinthMat, 0, 0.08, 0, 1.48, 0.16, 0.78, 0.06);
    this.cup = new THREE.Group();
    group.add(this.cup);
    const cupLeft = new THREE.Group();
    cupLeft.position.set(-0.36, 0.16, 0);
    cupLeft.scale.setScalar(0.84);
    const cupRight = new THREE.Group();
    cupRight.position.set(0.36, 0.16, 0);
    cupRight.scale.setScalar(0.88);
    this.cup.add(cupLeft, cupRight);
    const g1 = cupSculpture(cupLeft, 'DAY1');
    const g2 = cupSculpture(cupRight, 'DAY2');
    [g1, g2].forEach((gold) => {
      gold.emissive.set(0xffc460);
      gold.emissiveIntensity = .14;
      gold.metalness = .10;
    });
    this.addLocalCollider(CUP_X, CUP_Z, .55);
  }

  buildDongLuCoach(kit) {
    const clay = (col, rough = 0.82) => new THREE.MeshStandardMaterial({ color: col, roughness: rough });
    const navy = clay(0x2B3F6B);
    const skin = clay(0xF0BA92);
    const white = clay(0xFBF6EB);
    const red = clay(0xD93B34);
    const water = new THREE.MeshStandardMaterial({ color: 0xC6EEFA, transparent: true, opacity: 0.82, roughness: 0.28 });
    const dark = clay(0x2A2525);

    const coach = new THREE.Group();
    coach.position.set(1.22, FLOOR, 1.02);
    coach.rotation.y = -0.45;
    kit.add(coach);

    // 腿脚 + 运动外套身躯
    [-0.10, 0.10].forEach((lx) => {
      const leg = piece(coach, new THREE.CylinderGeometry(0.06, 0.055, 0.30, 10), navy, lx, 0.15, 0);
      const shoe = piece(coach, new THREE.BoxGeometry(0.11, 0.08, 0.16), white, lx, 0.04, 0.03);
      void leg; void shoe;
    });
    piece(coach, new THREE.CapsuleGeometry(0.19, 0.24, 6, 12), navy, 0, 0.48, 0);
    // 左臂叉腰/挥手
    const armL = piece(coach, new THREE.CapsuleGeometry(0.055, 0.22, 4, 10), navy, -0.24, 0.50, 0.02);
    armL.rotation.z = 0.38;

    // 头部枢纽（便于仰头豪饮与欢呼）
    const headGrp = new THREE.Group();
    headGrp.position.set(0, 0.78, 0);
    coach.add(headGrp);
    piece(headGrp, new THREE.SphereGeometry(0.21, 16, 12), skin, 0, 0.10, 0);
    // 标志性棒球帽 + 眼镜框
    const cap = piece(headGrp, new THREE.SphereGeometry(0.218, 16, 10, 0, Math.PI * 2, 0, 1.55), clay(0x232E47), 0, 0.13, -0.01);
    cap.rotation.x = -0.15;
    box(headGrp, clay(0x232E47), 0, 0.17, 0.18, 0.22, 0.03, 0.16, 0.01);
    [-0.075, 0.075].forEach((ex) => {
      const rim = piece(headGrp, new THREE.TorusGeometry(0.045, 0.010, 6, 14), dark, ex, 0.10, 0.195);
      void rim;
    });
    box(headGrp, dark, 0, 0.10, 0.195, 0.04, 0.012, 0.012);

    // 右臂枢纽：高举红标农夫山泉矿泉水瓶！
    const armRGrp = new THREE.Group();
    armRGrp.position.set(0.22, 0.62, 0.04);
    coach.add(armRGrp);
    const armMesh = piece(armRGrp, new THREE.CapsuleGeometry(0.055, 0.22, 4, 10), navy, 0.05, 0.12, 0.06);
    armMesh.rotation.z = -0.45;
    armMesh.rotation.x = -0.65;

    // 农夫山泉矿泉水瓶（透明瓶身 + 招牌红标 + 红瓶盖）
    const bottle = new THREE.Group();
    bottle.position.set(0.11, 0.27, 0.16);
    bottle.rotation.x = -0.35;
    piece(bottle, new THREE.CylinderGeometry(0.048, 0.048, 0.19, 12), water, 0, 0, 0);
    piece(bottle, new THREE.CylinderGeometry(0.050, 0.050, 0.075, 12), red, 0, 0.0, 0);
    piece(bottle, new THREE.CylinderGeometry(0.022, 0.042, 0.045, 10), water, 0, 0.115, 0);
    piece(bottle, new THREE.CylinderGeometry(0.025, 0.025, 0.025, 10), red, 0, 0.145, 0);
    armRGrp.add(bottle);

    // 喷洒水花粒子
    const splashMat = new THREE.MeshBasicMaterial({ color: 0x99E5FF, transparent: true, opacity: 0.85, toneMapped: false });
    const drops = Array.from({ length: 9 }, () => {
      const d = piece(coach, new THREE.SphereGeometry(0.028, 6, 6), splashMat, 0.3, 1.0, 0.2);
      d.visible = false;
      return d;
    });

    this.dongLu = { coach, headGrp, armRGrp, drops };
  }

  buildEntryEffects() {
    const geometry = new THREE.PlaneGeometry(1, 1);
    const ring = portaEntryInk('ring');
    this.entryRings = [ring, ring.clone()].map(material => {
      const mesh = piece(this.scene, geometry, material, 0, .047, 0);
      mesh.rotation.x = -Math.PI / 2;
      mesh.renderOrder = 10;
      mesh.visible = false;
      return mesh;
    });
    this.entryPath = new THREE.Group();
    this.scene.add(this.entryPath);
    this.entryLine = piece(this.entryPath, geometry, portaEntryInk('line'), 0, .050, 0);
    this.entryLine.rotation.x = -Math.PI / 2;
    this.entryLine.renderOrder = 11;
    this.entryLine.visible = false;
  }

  triggerBuild(actor) {
    if (this.entry) return false;
    if (!actor || this.state !== 'dormant') {
      super.triggerBuild();
      return false;
    }

    const dx = this.cx - actor.position.x;
    const dz = this.cz - actor.position.z;
    const heading = Math.hypot(dx, dz) > .10 ? Math.atan2(dx, dz) : actor.heading;
    actor.faceTowards(dx, dz);
    actor.gesture = null;
    actor.dribbleFlick = null;
    const pose = { type: 'entryStomp', t: 0 };
    actor.forced = pose;

    const x = actor.position.x + Math.sin(heading) * .26 + Math.cos(heading) * .11;
    const z = actor.position.z + Math.cos(heading) * .26 - Math.sin(heading) * .11;
    for (const ring of this.entryRings) ring.position.set(x, ring.position.y, z);
    this.entryPath.position.set(x, 0, z);
    this.entryPath.rotation.y = Math.atan2(this.cx - x, this.cz - z);
    this.entry = { actor, pose, time: 0, length: Math.hypot(this.cx - x, this.cz - z) };
    this.action = 'entry';
    return true;
  }

  clearEntry() {
    if (!this.entry) return;
    const { actor, pose } = this.entry;
    if (actor.forced === pose) actor.forced = null;
    for (const ring of this.entryRings) ring.visible = false;
    this.entryLine.visible = false;
    if (this.action === 'entry') this.action = null;
    this.entry = null;
  }

  forceBuilt() {
    this.clearEntry();
    super.forceBuilt();
  }

  replayBuild(speed) {
    this.clearEntry();
    super.replayBuild(speed);
  }

  updateEntry(dt) {
    if (!this.entry) return;
    const { actor, pose, time: before, length } = this.entry;
    const time = before + dt;
    this.entry.time = time;
    pose.t = time;
    const { impact, reveal, release, effectEnd } = ENTRY_STOMP_TIMING;
    if (before < impact && time >= impact) {
      sfx.step();
      sfx.pencil();
    }
    if (before < reveal && time >= reveal) super.triggerBuild();
    if (before < release && time >= release) {
      if (actor.forced === pose) actor.forced = null;
      if (this.action === 'entry') this.action = null;
    }

    this.entryRings.forEach((ring, index) => {
      const age = time - impact - index * .08;
      const p = step(age, 0, .46);
      ring.visible = age >= 0 && p < 1;
      ring.scale.setScalar(.15 + (1 - (1 - p) ** 2) * (index ? 1.85 : 1.37));
      ring.material.opacity = (1 - p) * (index ? .70 : .92);
    });
    const ink = step(time, impact, impact + .29);
    const extent = Math.max(.001, length * ink);
    this.entryLine.visible = ink > 0 && time < effectEnd;
    this.entryLine.position.z = extent * .5;
    this.entryLine.scale.set(.33, extent, 1);
    this.entryLine.material.opacity = 1 - smooth(time, impact + .12, effectEnd);
    if (time >= effectEnd) this.clearEntry();
  }

  buildIllustration() {
    const field = piece(this.house, new THREE.PlaneGeometry(6.62, 4.68), portaDrawing('field'), 0, .041, 0);
    field.rotation.x = -Math.PI / 2;
    field.renderOrder = 5;
    this.fieldDrawing = field;

    const sketches = [
      { id: 'goal', x: GOAL_X, z: GOAL_Z, width: 2.24, height: 1.25 },
      { id: 'board', x: BOARD_X, z: BOARD_Z, width: 2.48, height: 1.57 },
      { id: 'cup', x: CUP_X, z: CUP_Z, width: 1.39, height: 1.12 },
    ];
    for (const { id, x, z, width, height } of sketches) {
      const hinge = new THREE.Group();
      hinge.position.set(x, .054, z);
      this.house.add(hinge);
      const ink = piece(hinge, new THREE.PlaneGeometry(width, height), portaDrawing(id), 0, height / 2, 0);
      ink.renderOrder = 6;
      this.drawings.push({ hinge, ink, delay: REVEAL[id] });
    }
  }

  applyTimeline(t, triggerSfx) {
    super.applyTimeline(t, triggerSfx);
    if (!this.fieldDrawing) return;
    const surface = this.field.visible ? this.field.position.y + FLOOR * this.field.scale.y : 0;
    const base = Math.max(.026, surface + .009);
    this.fieldDrawing.position.y = base;
    this.fieldDrawing.material.opacity = 1 - THREE.MathUtils.smoothstep(t, .12, .48);
    this.fieldDrawing.visible = this.fieldDrawing.material.opacity > 0;

    // Keep each paper shape rooted to the same spot as its 3D replacement.
    for (const { hinge, ink, delay } of this.drawings) {
      const lift = THREE.MathUtils.smoothstep(t, delay - .25, delay + .14);
      hinge.rotation.x = -(1 - lift) * Math.PI / 2;
      hinge.position.y = base + .008;
      ink.material.opacity = 1 - THREE.MathUtils.smoothstep(t, delay + .03, delay + .34);
      hinge.visible = ink.material.opacity > 0;
    }
    this.syncControls();
  }

  addControl(name, object, kit, text, [x, y, z], width = 1.22) {
    const tag = cue(kit, text, x, y, z, width);
    const activate = () => { if (!this.action) this.start(name); };
    tag.userData.onStageClick = activate;
    this.clickables.push(tag);
    this.markClickable(object, activate);
    this.tags.push(tag);
  }

  syncControls() {
    for (const tag of this.tags) tag.visible = this.state === 'ready' && !this.action;
  }

  play(name) {
    this.action = name;
    this.elapsed = 0;
    this.syncControls();
  }

  stop() {
    this.action = null;
    this.syncControls();
  }

  async award() {
    if (this.awarding || this.store.profile.inventory.some(item => item.id === PORTA_SCARF.id)) return;
    this.awarding = true;
    try {
      if (await this.store.collectItem(PORTA_SCARF)) this.onAward?.(this.toWorld(2.35, 1.50, .70));
    } catch (error) {
      console.error('展项藏品保存失败', this.id, error);
    } finally {
      this.awarding = false;
    }
  }

  buildConfetti(parent) {
    const random = rng(613);
    const colors = [0xffcb57, 0xff8a7a, 0xffe8a7, 0x70c6dd, 0x75ca9a];
    const materials = colors.map(color => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false }));
    const geometry = new THREE.PlaneGeometry(.069, .139);
    this.confetti = Array.from({ length: 40 }, (_, i) => {
      const mesh = piece(parent, geometry, materials[i % materials.length], 0, 0, 0);
      mesh.visible = false;
      return {
        mesh,
        x: (random() - .5) * 3.7,
        y: 2 + random() * 2.1,
        z: (random() - .5) * 2.25,
        turn: 3 + random() * 7,
      };
    });
  }

  celebrate() {
    this.effectTime = 0;
    sfx.confettiPop();
    sfx.championshipLanding();
  }

  update(dt) {
    this.updateEntry(dt);
    super.update(dt);
    if (this.action === 'entry' && this.state === 'dormant') {
      this.portalArrow.visible = this.entry.time < .28;
      this.portalArrow.material.opacity = 1 - smooth(this.entry.time, .06, .28);
    }
    if (this.state !== 'ready') return null;
    const previous = this.elapsed;
    if (this.action) this.elapsed += dt;
    this.animate(this.elapsed, previous);
    this.effectTime += dt;
    const t = this.effectTime;
    for (const { mesh, x, y, z, turn } of this.confetti) {
      const height = 1.18 + y * t - 3.1 * t * t;
      mesh.visible = t < 1.8 && height > FLOOR;
      if (mesh.visible) {
        mesh.position.set(CUP_X + (x - 1.05) * t, height, CUP_Z + z * t);
        mesh.rotation.set(t * turn, t * .7 * turn, x + t * 3);
      }
    }
    for (const { mesh, target } of this.shadows) {
      const isBall = target === this.ball;
      mesh.position.x = target.position.x;
      mesh.position.z = target.position.z;
      mesh.scale.setScalar(isBall ? .43 : .82);
      mesh.material.opacity = THREE.MathUtils.clamp(.68 - (target.position.y - FLOOR) * .32, .2, .68);
      mesh.visible = target.visible;
    }
    return null;
  }

  record(name) {
    this.visits.add(name);
    if (['board', 'shot', 'cheer'].every(id => this.visits.has(id))) void this.award();
  }

  start(name) {
    if (name === 'board') {
      this.day = 1 - this.day;
      this.setBoard(this.day);
      sfx.clack(1);
      this.record(name);
      return;
    }
    this.play(name);
    if (name === 'shot') sfx.sprintStep(0);
    if (name === 'cheer') sfx.sprintStep(1);
    if (name === 'cup') sfx.cupSettle();
  }

  buildPlayEffects(kit) {
    this.goalStamp = cue(kit, '好球！', GOAL_X, 1.87, GOAL_Z, 1.05);
    const star = starShape();
    const gold = new THREE.MeshBasicMaterial({ color: 0xffc34e, toneMapped: false });
    const butter = new THREE.MeshBasicMaterial({ color: 0xfff0b3, toneMapped: false });
    this.cupStars = Array.from({ length: 7 }, (_, i) => piece(kit, star, i % 2 ? gold : butter, 0, 0, 0));
  }

  animatePlayer(t) {
    if (this.action === 'shot') {
      const run = smooth(t, 0, .52);
      const back = smooth(t, 1.20, 1.94);
      const kick = bell(t, .42, .82);
      const feet = Math.sin(step(t, 0, .52) * Math.PI * 4) * .55 * (1 - kick);
      const x = THREE.MathUtils.lerp(-1.83, -.06, run * (1 - back));
      const z = THREE.MathUtils.lerp(.92, 1.16, run * (1 - back));
      const yaw = THREE.MathUtils.lerp(-.24, 2.68, smooth(t, 0, .42) * (1 - back));
      pose(this.celebrant, x, z, -.18 + Math.abs(feet) * .065, yaw, .22 * kick, feet, .43 + .6 * kick);
      const leg = this.celebrant.limbs[0];
      leg.thigh.rotation.x -= 1.16 * kick;
      leg.shin.rotation.x += .32 * kick;
      return;
    }

    const cheering = this.action === 'cheer';
    const travel = cheering ? smooth(t, .03, .96) - smooth(t, 1.84, 2.47) : 0;
    const jump = cheering ? bell(t, .91, 1.58) : 0;
    const running = cheering && (t < .95 || t > 1.84);
    const stride = running ? Math.sin(t * 27) * .52 * (1 - jump) : 0;
    const x = -1.83 + 3.36 * travel;
    const z = .92 + .48 * Math.sin(Math.PI * travel);
    const yaw = travel > .98 ? -.32 : cheering ? (t < .96 ? 1.45 : -1.52) : -.24;
    pose(this.celebrant, x, z, -.18 + .46 * jump + Math.abs(stride) * .05, yaw,
      -.22 * jump, stride, .34 + 1.65 * jump, .12 * jump);

    if (this.dongLu) {
      const { coach, headGrp, armRGrp, drops } = this.dongLu;
      const party = cheering || this.action === 'cup';
      const hop = party ? Math.abs(Math.sin(t * 9.5)) * 0.22 : Math.max(0, Math.sin(this.time * 2.2)) * 0.03;
      coach.position.y = FLOOR + hop;
      headGrp.rotation.x = party ? -0.45 - Math.sin(t * 7) * 0.14 : -0.05;
      armRGrp.rotation.x = party ? -0.75 + Math.sin(t * 14) * 0.25 : 0;
      armRGrp.rotation.z = party ? -0.25 : 0;
      drops.forEach((d, idx) => {
        if (!party) {
          d.visible = false;
          return;
        }
        const phase = (t * 2.4 + idx * 0.12) % 1;
        d.visible = true;
        const ang = idx * 0.7;
        d.position.set(
          0.32 + Math.cos(ang) * phase * 0.48,
          0.95 + Math.sin(phase * Math.PI) * 0.45 - phase * 0.25,
          0.20 + Math.sin(ang) * phase * 0.42
        );
        d.scale.setScalar(1.0 - phase * 0.5);
      });
    }
  }

  animateShot(t, previous) {
    const netTime = NET_TIME[this.day];
    const travel = step(t, KICK_TIME, netTime);
    SHOTS[this.day].getPoint(this.day === 0 ? 1 - (1 - travel) ** 2 : travel, this.ball.position);
    this.ball.rotation.x = -travel * 14;
    const tremble = step(t, netTime, netTime + .44);
    this.net.scale.z = 1 + Math.sin(tremble * Math.PI * 3) * (1 - tremble) * .21;
    this.goalStamp.visible = t >= netTime && t < 1.75;
    this.goalStamp.position.y = 1.78 + smooth(t, netTime, netTime + .24) * .22;
    if (previous < KICK_TIME && t >= KICK_TIME) sfx.kick();
    if (previous < netTime && t >= netTime) { sfx.net(); sfx.chime(2); }
  }

  animateCup(t) {
    const tapping = this.action === 'cup';
    const p = tapping ? step(t, 0, ACTION_END.cup) : 0;
    this.cup.rotation.y = tapping ? Math.PI * 2 * smooth(t, .05, 1.26) : 0;
    this.cup.rotation.z = tapping ? Math.sin(t * 35) * .15 * (1 - p) ** 2 : 0;
    this.cup.position.y = tapping ? .10 * bell(t, .02, .39) : 0;
    this.cupStars.forEach((star, i) => {
      const u = step(t, .11 + i * .035, .92 + i * .035);
      star.visible = tapping && u > 0 && u < 1;
      if (!star.visible) return;
      const a = i * 2.4 + u * 2.9;
      const radius = .17 + .54 * u;
      star.position.set(CUP_X + radius * Math.cos(a), 1.04 + u * .89, CUP_Z + radius * Math.sin(a));
      star.rotation.set(u * 4, a, u * 3);
      star.scale.setScalar(.049 + .081 * Math.sin(Math.PI * u));
    });
  }

  animate(t, previous) {
    this.animatePlayer(t);
    this.animateCup(t);
    if (this.action === 'shot') this.animateShot(t, previous);
    else {
      this.ball.position.copy(BALL_START);
      this.ball.rotation.set(0, 0, 0);
      this.net.scale.setScalar(1);
      this.goalStamp.visible = false;
    }
    if (this.action === 'cheer' && previous < 1.02 && t >= 1.02) this.celebrate();

    const end = ACTION_END[this.action];
    if (end && t >= end) {
      const finished = this.action;
      this.stop();
      this.record(finished);
    }
  }
}