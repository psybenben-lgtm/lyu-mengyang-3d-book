// ============================================================================
// 2018·08 · 德国广域星空杯（Star Movement）夺冠（XJ-006）— Scene Cartridge
// 叙事内核：远赴德国韦尼格罗德，五战全胜，决赛 4:1 再胜多特蒙德梯队，
//           最后时刻邝兆镭角球头球锁定胜局，拿下队史首个欧洲冠军
// Slogan：角球头球锁定胜局，欧洲赛场捧起冠军
// 摆件组合（按用户指定调整）：
//   - 冠军球队大巴（红白蓝涂装，替代迷你德国大巴）
//   - Q 版黏土风星空杯奖杯（流光缓慢流动，点击一圈金色星光环绕旋转）
//   - 角球发球点 + 头球姿态小人（邝兆镭）+ 球门 + 足球（点击开角球 -> 头球攻门 -> 4:1 全队夺冠庆祝动作！）
//   - 增加夺冠后全队庆祝动作交互（点击队友/奖杯/足球可触发欢呼跃起与礼花彩带）
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignTex, makePortalArrow,
  makeMiniCritter, makeFlagMesh,
} from './clayHelpers.js';
import { player, pose } from './exhibitPlayers.js';
import { netGoal, cupSculpture } from './exhibitFootballProps.js';
import { blobShadowTexture, rng } from '../textures.js';
import { makeDribbleBallTexture } from '../dribbleSystem.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

export const STAR_MOVEMENT_COLLECTIBLE = {
  id: 'star_movement_cup_2018',
  name: '广域星空杯欧洲首冠徽章 (2018·08)',
  category: 'trophy',
  meta: {
    year: '2018',
    month: '08',
    code: 'XJ-006',
    tier: 'S · 国际赛事首冠',
    spot: '德国·韦尼格罗德',
    slogan: '角球头球锁定胜局，欧洲赛场捧起冠军',
  },
};

export class StarMovementScene {
  constructor(scene, world, cx = -7.2, cz = -26.5, {
    rotDeg = 4,
    scale = 1.0,
    buildSpeed = 1.0,
    store = null,
    onAward = null,
  } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.store = store;
    this.onAward = onAward;

    this.state = 'ready';
    this.time = 0;
    this.buildT = 1;

    this.ballAction = null; // null | 'kick'
    this.ballT = 0;
    this.ballDone = false;

    this.cupSpinT = 0;
    this.cupDone = false;

    this.celebT = 0;
    this.celebDone = false;
    this.scoreDone = false;
    this.awarded = false;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.ball = null;
    this.headerPlayer = null;
    this.goalNet = null;
    this.cupGroup = null;
    this.cupGoldMat = null;
    this.cupStars = [];
    this.teammates = [];
    this.confetti = [];
    this.scoreFace = null;
    this.busGroup = null;
    this.clickables = [];
    this.portalArrow = null;
    this.portalHit = null;

    this.colliders = [
      { x: cx, z: cz, r: 2.35 * scale, enabled: true },
    ];
    this.colliders.forEach((c) => world?.circles?.push(c));
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, 4.3 * this.scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.15 * this.scale, this.cz);
  }

  toWorld(lx, ly, lz) {
    return new THREE.Vector3(lx * this.scale, ly * this.scale, lz * this.scale)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY)
      .add(new THREE.Vector3(this.cx, 0, this.cz));
  }

  updateScoreboard(scored) {
    if (!this.scoreFace) return;
    this.scoreFace.material.map = makeSignTex(
      scored ? ['决赛  4 : 1', '五战全胜捧杯！'] : ['决赛  3 : 1', '最后角球时刻'],
      {
        w: 360, h: 160, radius: 16,
        bg: '#1D3354', fg: scored ? '#FFE07A' : '#FFFFFF', fg2: '#FFF3D1',
        border: '#F2C85B', fs: 52, fs2: 26,
      }
    );
    this.scoreFace.material.needsUpdate = true;
  }

  async init() {
    this.portalArrow = makePortalArrow(1.25);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.2, 2.2, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.0;
    this.root.add(this.portalHit);

    const h = this.house;

    // 1. 德国绿茵球场微缩草坪台
    const turfBase = new THREE.Mesh(roundedBoxGeo(5.8, 0.16, 4.0, 0.08), clayMat(0x8FBA7C, 0.88));
    turfBase.position.y = 0.08;
    const turfTrim = new THREE.Mesh(roundedBoxGeo(5.92, 0.06, 4.12, 0.03), clayMat(0xFAF3E6, 0.85));
    turfTrim.position.y = 0.05;
    h.add(turfBase, turfTrim);

    // 白色禁区粉笔线 & 角球弧线
    const lineMat = clayMat(0xFFFBE8, 0.9);
    const goalLine = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.07), lineMat);
    goalLine.rotation.x = -Math.PI / 2;
    goalLine.position.set(0, 0.165, -1.55);
    const cornerArc = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.52, 16, 1, Math.PI * 0.5, Math.PI * 0.5), lineMat);
    cornerArc.rotation.x = -Math.PI / 2;
    cornerArc.position.set(-2.25, 0.165, -1.55);
    const cornerFlagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.82, 8), clayMat(0xF5D25B, 0.78));
    cornerFlagPole.position.set(-2.25, 0.55, -1.55);
    const cornerPennant = makeFlagMesh('cn', 0.46, 0.28);
    cornerPennant.position.set(-2.02, 0.85, -1.55);
    h.add(goalLine, cornerArc, cornerFlagPole, cornerPennant);

    // 2. 精细球网真实球门（exhibitFootballProps netGoal，随球入网弹颤）
    const goal = new THREE.Group();
    goal.position.set(0.35, 0.16, -1.55);
    this.goalNet = netGoal(goal);
    h.add(goal);

    // 3. 比分牌（展示 3:1 -> 4:1 vs 多特蒙德梯队）
    const sbGroup = new THREE.Group();
    sbGroup.position.set(1.95, 0.16, -1.35);
    sbGroup.rotation.y = -0.35;
    [-0.45, 0.45].forEach((px) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.85, 8), clayMat(0x8D745A, 0.85));
      leg.position.set(px, 0.42, 0);
      sbGroup.add(leg);
    });
    const sbFrame = new THREE.Mesh(roundedBoxGeo(1.75, 0.82, 0.14, 0.06), clayMat(0x1D3354, 0.82));
    sbFrame.position.y = 1.08;
    this.scoreFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.62, 0.70),
      new THREE.MeshBasicMaterial({ map: null, toneMapped: false })
    );
    this.scoreFace.position.set(0, 1.08, 0.08);
    this.updateScoreboard(false);
    sbGroup.add(sbFrame, this.scoreFace);
    h.add(sbGroup);

    // 4. 冠军球队大巴（红白蓝中国小将涂装，替换德国大巴）
    this.busGroup = new THREE.Group();
    this.busGroup.position.set(-1.65, 0.16, 0.75);
    this.busGroup.rotation.y = 0.42;
    const busBody = new THREE.Mesh(roundedBoxGeo(2.25, 0.98, 1.02, 0.20), clayMat(0xD94E44, 0.82));
    busBody.position.y = 0.62;
    const busStripe = new THREE.Mesh(roundedBoxGeo(2.27, 0.20, 1.04, 0.05), clayMat(0xFAF3E6, 0.84));
    busStripe.position.y = 0.60;
    const busNavy = new THREE.Mesh(roundedBoxGeo(2.26, 0.18, 1.03, 0.04), clayMat(0x28478A, 0.84));
    busNavy.position.y = 0.28;
    const busWin = new THREE.Mesh(roundedBoxGeo(1.65, 0.34, 1.05, 0.06), clayMat(0xCFE4EE, 0.48));
    busWin.position.set(0.10, 0.88, 0);
    // 车侧冠军金色大字标牌
    const busBadge = new THREE.Mesh(
      new THREE.PlaneGeometry(1.50, 0.24),
      new THREE.MeshBasicMaterial({
        map: makeSignTex(['CHAMPIONS · 小将冠军大巴'], {
          w: 440, h: 72, radius: 12, bg: '#28478A', fg: '#FFE07A', border: '#F2C85B', fs: 24,
        }),
        toneMapped: false,
      })
    );
    busBadge.position.set(0, 0.60, 0.53);
    this.busGroup.add(busBody, busStripe, busNavy, busWin, busBadge);
    [-0.68, 0.68].forEach((wx) => [-0.48, 0.48].forEach((wz) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.12, 12), clayMat(0x36312E, 0.82));
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.20, wz);
      this.busGroup.add(wheel);
    }));
    const busHit = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.2, 1.15), new THREE.MeshBasicMaterial({ visible: false }));
    busHit.position.y = 0.6;
    busHit.userData.smAction = 'cheer';
    this.busGroup.add(busHit);
    this.clickables.push(busHit);
    h.add(this.busGroup);

    // 5. 精致车削金杯（exhibitFootballProps cupSculpture + 金色星光环绕旋转）
    this.cupGroup = new THREE.Group();
    this.cupGroup.position.set(1.88, 0.16, 0.68);
    const cupPlinth = new THREE.Mesh(roundedBoxGeo(1.08, 0.28, 1.08, 0.08), clayMat(0x28478A, 0.84));
    cupPlinth.position.y = 0.14;
    const cupWrap = new THREE.Group();
    cupWrap.position.y = 0.28;
    cupWrap.scale.setScalar(1.08);
    this.cupGoldMat = cupSculpture(cupWrap, 'STAR MOVEMENT');
    const cupHit = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.6, 12), new THREE.MeshBasicMaterial({ visible: false }));
    cupHit.position.y = 0.8;
    cupHit.userData.smAction = 'cup';
    this.cupGroup.add(cupPlinth, cupWrap, cupHit);
    this.clickables.push(cupHit);

    // 环绕奖杯的 7 颗金色星光（点击触发公转）
    const starGeo = new THREE.OctahedronGeometry(0.11, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xFFD966, toneMapped: false });
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Mesh(starGeo, starMat);
      s.visible = false;
      this.cupGroup.add(s);
      this.cupStars.push(s);
    }
    h.add(this.cupGroup);

    // 6. 真实绑骨 3D 头球攻门主角（邝兆镭）+ 队友欢呼小将（替代粗糙原始胶囊体）
    try {
      this.headerRig = await player(h, 'v1', 0.96);
      pose(this.headerRig, -0.25, -0.35, -0.24, -0.15, 0.06, 0.3, 0.55, 0);
      this.headerPlayer = this.headerRig.root;
      this.headerPlayer.userData.basePos = this.headerPlayer.position.clone();
      const headHit = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.25, 10), new THREE.MeshBasicMaterial({ visible: false }));
      headHit.position.y = 0.95;
      headHit.userData.smAction = 'cheer';
      this.headerPlayer.add(headHit);
      this.clickables.push(headHit);

      const tCoords = [[0.78, 0.48, -0.35], [-0.55, 0.92, 0.32]];
      for (let i = 0; i < tCoords.length; i++) {
        const [tx, tz, yaw] = tCoords[i];
        const rig = await player(h, i === 0 ? 'v2' : 'v1', 0.88);
        pose(rig, tx, tz, -0.24, yaw, 0, 0.2, 0.7, 0);
        rig.root.userData.rig = rig;
        rig.root.userData.basePos = rig.root.position.clone();
        rig.root.userData.tx = tx;
        rig.root.userData.tz = tz;
        rig.root.userData.yaw = yaw;
        rig.root.userData.phase = i * 1.4;
        const th = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 10), new THREE.MeshBasicMaterial({ visible: false }));
        th.position.y = 0.9;
        th.userData.smAction = 'cheer';
        rig.root.add(th);
        this.clickables.push(th);
        this.teammates.push(rig.root);
      }
    } catch (_) {
      this.headerPlayer = makeMiniCritter('lion', 0xD94E44, 0.72);
      this.headerPlayer.position.set(-0.25, 0.16, -0.35);
      this.headerPlayer.userData.basePos = this.headerPlayer.position.clone();
      h.add(this.headerPlayer);
    }

    // 足球放在角球发球点（点击发射角球弧线 -> 头球入网）
    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.20, 16, 12),
      new THREE.MeshStandardMaterial({ map: makeDribbleBallTexture(), roughness: 0.80 })
    );
    this.ball.position.set(-1.95, 0.36, -1.25);
    this.ball.userData.smAction = 'kick';
    const ballHit = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
    ballHit.userData.smAction = 'kick';
    this.ball.add(ballHit);
    this.clickables.push(this.ball, ballHit);
    h.add(this.ball);

    // 7. 礼花彩带粒子（夺冠庆祝）
    const rand = rng(201808);
    const confColors = [0xFFD65A, 0xE65C52, 0xFFF4D4, 0x6296DA];
    const confGeo = new THREE.PlaneGeometry(0.08, 0.14);
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(confGeo, new THREE.MeshBasicMaterial({ color: confColors[i % confColors.length], side: THREE.DoubleSide, toneMapped: false }));
      m.visible = false;
      m.userData = {
        vx: (rand() - 0.5) * 3.2,
        vy: 2.2 + rand() * 1.8,
        vz: (rand() - 0.5) * 2.6,
        spin: 3 + rand() * 5,
      };
      this.confetti.push(m);
      h.add(m);
    }

    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 5.2),
      new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.30 })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.008;
    sh.renderOrder = 3;
    h.add(sh);

    if (this.portalArrow) this.portalArrow.visible = false;
    this.house.scale.setScalar(this.scale);
  }

  triggerBuild() {
    this.state = 'ready';
    this.buildT = 1;
    if (this.portalArrow) this.portalArrow.visible = false;
    this.house.scale.setScalar(this.scale);
  }

  triggerCollapse() {}

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.state = 'ready';
  }

  forceBuilt() {
    this.state = 'ready';
    this.buildT = 1;
    if (this.portalArrow) this.portalArrow.visible = false;
    this.house.scale.setScalar(this.scale);
  }

  checkAward() {
    if (this.awarded || !this.ballDone || !this.cupDone) return;
    this.awarded = true;
    const item = STAR_MOVEMENT_COLLECTIBLE;
    if (this.store && !this.store.profile?.inventory?.some((it) => it.id === item.id)) {
      this.store.collectItem(item).then((ok) => {
        if (ok) this.onAward?.(this.toWorld(1.88, 1.4, 0.68));
      }).catch(() => {});
    }
  }

  handleClick(obj) {
    if (this.state === 'dormant') {
      this.triggerBuild();
    }
    const action = obj?.userData?.smAction;
    if (action === 'kick') {
      this.ballAction = 'kick';
      this.ballT = 0;
      this.ballDone = true;
      this.scoreDone = false;
      this.updateScoreboard(false);
      sfx.kick?.();
      this.checkAward();
      getStoryDialogueUI().showDialogue({
        speaker: '2018·08 德国广域星空杯决赛（XJ-006）',
        speakerColor: '#28478A',
        html: '<b>最后时刻角球开出！</b> 邝兆镭禁区内高高跃起甩头攻门，皮球直窜网窝，<b>4 : 1 锁定胜局</b>！中国足球小将 2009 级五战全胜拿下队史首个欧洲冠军！<br>🏆 <i>Slogan：角球头球锁定胜局，欧洲赛场捧起冠军！</i>',
        hint: this.cupDone ? '🎉 已完成本区全部体验，欧洲首冠徽章藏品已解锁！' : '提示：再点击冠军奖杯，召唤金色星光环绕奖杯！',
      });
      return true;
    }
    if (action === 'cup') {
      this.cupSpinT = 2.8;
      this.cupDone = true;
      this.celebT = Math.max(this.celebT, 2.2);
      sfx.cupSettle?.();
      sfx.confettiPop?.();
      this.checkAward();
      getStoryDialogueUI().showDialogue({
        speaker: 'Star Movement 欧洲首冠奖杯',
        speakerColor: '#D98B2A',
        html: '金色星光环绕冠军奖杯旋转！<b>2018年8月25日至26日</b>，德国韦尼格罗德广域星空杯，小将们小组赛 2:1、决赛 4:1 两胜多特蒙德梯队，五战全胜荣耀归国！',
        hint: this.ballDone ? '🎉 已完成本区全部体验，欧洲首冠徽章藏品已解锁！' : '提示：点击角球点上的足球，可观看角球头球 4:1 制胜动画！',
      });
      return true;
    }
    if (action === 'cheer') {
      this.celebT = 2.6;
      this.celebDone = true;
      sfx.cheer?.();
      sfx.confettiPop?.();
      getStoryDialogueUI().showDialogue({
        speaker: '冠军大巴与全队夺冠庆祝',
        speakerColor: '#D94E44',
        html: '小将们在<b>冠军球队大巴</b>旁欢呼跃起、张开双臂环绕庆贺！队员们用五场全胜把中国少年的名字刻在德国星空杯历史榜上。',
        hint: '提示：点击角球足球体验头球破门，点击奖杯点亮星光！',
      });
      return true;
    }

    getStoryDialogueUI().showDialogue({
      speaker: '2018·08 · 德国广域星空杯夺冠（XJ-006）',
      speakerColor: '#28478A',
      html: '<b>时间</b>：2018年8月25–26日 ｜ <b>地点</b>：德国韦尼格罗德。<br><b>画面说明</b>：红白蓝冠军球队大巴停在球场边，左前方角球点停着待开的足球，球门前是准备跃起头球的邝兆镭与队友，右侧金色星空杯奖杯闪烁流光。<br>👉 点击<b>足球</b>重演角球头球 4:1，点击<b>奖杯或大巴</b>开启夺冠庆祝！',
      hint: '点击继续游览 ▼',
    });
    return true;
  }

  update(dt, activeChar) {
    this.time += dt;
    this.colliders[0].x = this.cx;
    this.colliders[0].z = this.cz;
    this.colliders[0].enabled = true;

    if (this.portalArrow) this.portalArrow.visible = false;

    // 奖杯平时柔和流光 & 点击金色星光环绕
    if (this.cupGoldMat) {
      this.cupGoldMat.emissive?.setHex?.(0xFFC24A);
      this.cupGoldMat.emissiveIntensity = 0.18 + 0.14 * Math.sin(this.time * 2.6);
    }
    if (this.cupSpinT > 0) {
      this.cupSpinT = Math.max(0, this.cupSpinT - dt);
      this.cupGroup.rotation.y += dt * 3.8;
      const fade = Math.min(1, this.cupSpinT * 1.4);
      this.cupStars.forEach((s, i) => {
        s.visible = true;
        const a = this.time * 4.2 + (i / 7) * Math.PI * 2;
        s.position.set(Math.cos(a) * 0.62, 0.72 + Math.sin(this.time * 5 + i) * 0.16, Math.sin(a) * 0.62);
        s.scale.setScalar(0.85 * fade);
      });
    } else {
      this.cupStars.forEach((s) => { s.visible = false; });
      this.cupGroup.rotation.y = Math.sin(this.time * 0.9) * 0.15;
    }

    // 角球开出 -> 邝兆镭头球攻门 -> 4:1 全队庆祝
    if (this.ballAction === 'kick') {
      this.ballT += dt;
      if (this.ballT < 0.78) {
        // 角球飞行：(-1.95, 0.36, -1.25) -> (-0.25, 1.05, -0.35)
        const u = this.ballT / 0.78;
        this.ball.position.set(
          THREE.MathUtils.lerp(-1.95, -0.25, u),
          0.36 + 0.72 * Math.sin(u * Math.PI * 0.75) + 0.28 * u,
          THREE.MathUtils.lerp(-1.25, -0.35, u)
        );
        // 邝兆镭蓄力跳起准备头球
        const jump = Math.sin(u * Math.PI * 0.85);
        this.headerPlayer.position.y = 0.16 + jump * 0.56;
        this.headerPlayer.rotation.x = -jump * 0.25;
      } else if (this.ballT < 1.32) {
        // 头球甩头直挂球网！(-0.25, 1.05, -0.35) -> (0.35, 0.72, -1.72)
        const u = (this.ballT - 0.78) / 0.54;
        if (!this.scoreDone && u > 0.15) {
          this.scoreDone = true;
          this.updateScoreboard(true);
          sfx.net?.();
          sfx.cheer?.();
          this.celebT = 2.6;
        }
        this.ball.position.set(
          THREE.MathUtils.lerp(-0.25, 0.42, u),
          THREE.MathUtils.lerp(1.05, 0.72, u) + Math.sin(u * Math.PI) * 0.12,
          THREE.MathUtils.lerp(-0.35, -1.72, u)
        );
        this.headerPlayer.position.y = 0.16 + Math.max(0, 1 - u * 1.4) * 0.42;
        this.headerPlayer.rotation.x = Math.sin(u * Math.PI) * 0.32;
        this.goalNet.scale.z = 1 + Math.sin(Math.min(1, u * 1.4) * Math.PI * 3) * 0.16;
      } else if (this.ballT < 2.6) {
        this.goalNet.scale.z = 1;
        this.ball.position.set(0.42, 0.36, -1.65);
        this.headerPlayer.rotation.x = 0;
      } else {
        this.ballAction = null;
        this.ball.position.set(-1.95, 0.36, -1.25);
        this.headerPlayer.position.copy(this.headerPlayer.userData.basePos);
      }
      this.ball.rotation.x -= dt * 10;
    } else {
      // 柔和浮动角球提示
      this.ball.position.y = 0.36 + (this.state === 'ready' ? Math.abs(Math.sin(this.time * 2.5)) * 0.06 : 0);
    }

    // 夺冠后庆祝动作（欢呼跳跃 + 礼花彩带）
    if (this.celebT > 0) {
      this.celebT = Math.max(0, this.celebT - dt);
      const tAnim = 2.6 - this.celebT;
      if (!this.ballAction || this.ballT >= 1.2) {
        this.headerPlayer.position.y = 0.16 + Math.abs(Math.sin(this.time * 8.5)) * 0.32;
        this.headerPlayer.rotation.y = Math.sin(this.time * 4.5) * 0.45;
      }
      this.teammates.forEach((tm) => {
        tm.position.y = 0.16 + Math.abs(Math.sin(this.time * 8.0 + tm.userData.phase)) * 0.28;
        tm.rotation.z = Math.sin(this.time * 10 + tm.userData.phase) * 0.16;
      });
      this.busGroup.rotation.z = Math.sin(this.time * 12) * 0.025;
      this.confetti.forEach((c) => {
        const age = tAnim;
        const py = 1.1 + c.userData.vy * age - 2.6 * age * age;
        c.visible = py > 0.22 && this.celebT > 0.15;
        if (c.visible) {
          c.position.set(0.3 + c.userData.vx * age, py, c.userData.vz * age);
          c.rotation.set(age * c.userData.spin, age * 4, 0);
        }
      });
    } else {
      this.confetti.forEach((c) => { c.visible = false; });
      if (!this.ballAction) {
        this.headerPlayer.rotation.y = 0;
        this.headerPlayer.rotation.x = 0;
      }
      this.teammates.forEach((tm) => {
        tm.position.y = 0.16 + Math.max(0, Math.sin(this.time * 2.4 + tm.userData.phase)) * 0.04;
        tm.rotation.z = 0;
      });
      this.busGroup.rotation.z = 0;
    }

    if (activeChar && this.state === 'dormant') {
      const d = Math.hypot(activeChar.position.x - this.cx, activeChar.position.z - this.cz);
      if (d < 6.4) this.triggerBuild();
    }

    return null;
  }
}
