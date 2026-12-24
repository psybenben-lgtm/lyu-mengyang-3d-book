// ============================================================================
// 2034 杯 · 成长看台 + 东侧检票迎宾门庭（stadium2034Scene.js）
// 设计原则：
//   - 彻底清理内圈冗余（rIn = 5.45u，东开口 314°..46°），100% 留给 cup2034Scene 7届立体赛历
//   - 外缘紧凑贴合 bookManifest.js footprint (16.5 × 16.5u)，零越界、零与抽卡广场穿模
//   - 2021→2026 四阶彩色成长看台 + InstancedMesh 彩色观众真·墨西哥人浪 + 顶檐彩旗
//   - 东侧 2034 杯检票拱门 + 三通道旋转闸机 + 历届冠军道旗 + 训练标志桶 + 助威大鼓/复古收音机
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignTex, makePortalArrow,
} from './clayHelpers.js';
import {
  STADIUM_PAL, buildTicketArchProp, buildThreeLaneTurnstilesProp,
  buildCheerDrumAndRadioProp, buildChampionBannerProp,
} from './stadium2034Props.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

export class Stadium2034Scene {
  constructor(scene, world, cx = -19.2, cz = 3.6, { rotDeg = 0, scale = 1.0, buildSpeed = 1.0 } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.state = 'dormant';
    this.time = 0;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.yearParts = [];
    this.fanSpecs = [];
    this.fanYears = [];
    this.fanBodyIM = null;
    this.fanHeadIM = null;
    this.rimPennants = [];
    this.banners = [];
    this.medals = [];
    this.curYear = 2021;
    this.clickables = [];
    this.portalArrow = null;
    this.portalHit = null;

    this.turnstiles = null;
    this.cheerDrum = null;
    this.gateAutoCd = 0;

    // 观众墨西哥人浪状态
    this.waveT = -1;
    this.waveLaps = 0;
    this.cheerBoost = 0;
    this._dummy = new THREE.Object3D();

    // 环状外圈碰撞体（留出正东开口供玩家自由穿闸机步入内场）
    this.colliders = [];
    for (let a = 54; a <= 306; a += 42) {
      const rad = THREE.MathUtils.degToRad(a);
      const col = { x: cx, z: cz, r: 1.55, lx: Math.cos(rad) * 7.2, lz: -Math.sin(rad) * 7.2, enabled: false };
      this.colliders.push(col);
      world?.circles?.push(col);
    }
  }

  get standSpot() {
    const local = new THREE.Vector3(5.2 * this.scale, 0, 2.2 * this.scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx + 0.8, 1.9 * this.scale, this.cz + 0.2);
  }

  syncColliders(enabled) {
    this.colliders.forEach((c) => {
      const wp = new THREE.Vector3(c.lx * this.scale, 0, c.lz * this.scale)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
      c.x = this.cx + wp.x;
      c.z = this.cz + wp.z;
      c.r = 1.55 * this.scale;
      c.enabled = enabled;
    });
  }

  makeArcGeo(rIn, rOut, h, a0Deg, a1Deg, yOffset = 0) {
    const a0 = THREE.MathUtils.degToRad(a0Deg);
    const a1 = THREE.MathUtils.degToRad(a1Deg);
    const s = new THREE.Shape();
    s.absarc(0, 0, rOut, a0, a1, false);
    s.absarc(0, 0, rIn, a1, a0, true);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: h,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.04,
      bevelSegments: 2,
      curveSegments: 36,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.04 + yOffset, 0);
    return g;
  }

  triggerStadiumWave() {
    this.cheerBoost = 1.8;
    if (this.waveT < 0) {
      this.waveT = 0;
      this.waveLaps = 2;
    } else {
      this.waveLaps = Math.min(this.waveLaps + 1, 4);
    }
    this.cheerDrum?.userData?.beat?.();
    sfx.cheer?.();
  }

  async init() {
    this.portalArrow = makePortalArrow(1.4);
    this.portalArrow.visible = false;
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(3.0, 3.0, 2.2, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.1;
    this.root.add(this.portalHit);

    const reg = (obj, year, order = 0) => {
      obj.userData.s0 = obj.scale.clone();
      obj.visible = false;
      this.yearParts.push({ obj, year, order, animP: 0, wantShow: false });
      this.house.add(obj);
      return obj;
    };

    const A0 = 46;
    const A1 = 314;

    // 2021：基础首层矮看台环场底座（rIn = 5.45u，完全留空给内场 cup2034Scene）
    const baseTerrace = new THREE.Mesh(this.makeArcGeo(5.45, 6.12, 0.34, A0, A1), clayMat(0xEFE3CE, 0.88));
    reg(baseTerrace, 2021, 0);

    // 2024：东北角训练标志桶 + 助威大鼓与复古收音机（2021–2023 保持低环底座形态）
    const props22 = reg(new THREE.Group(), 2024, 1);
    this.props22 = props22;
    this.cheerDrum = buildCheerDrumAndRadioProp();
    this.cheerDrum.position.set(6.45, 0, -3.75);
    this.cheerDrum.rotation.y = -0.58;
    props22.add(this.cheerDrum);
    this.clickables.push(this.cheerDrum.userData.hitMesh);

    // 软胶足球训练标志桶（4 个）
    [[5.55, -2.55, 0xDC6B56], [5.85, -2.15, 0xF2C866], [5.55, -1.75, 0xDC6B56], [5.95, -2.85, 0x5A73A2]].forEach(([cx, cz, col]) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);
      const cb = new THREE.Mesh(roundedBoxGeo(0.28, 0.06, 0.28, 0.02), clayMat(col, 0.84));
      cb.position.y = 0.03;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 12), clayMat(col, 0.84));
      cone.position.y = 0.22;
      cg.add(cb, cone);
      props22.add(cg);
    });

    // 2023–2026：四阶色彩鲜明的马蹄形大看台（rOut 最大 8.05u，外墙 8.20u → 直径 16.40u，精准匹配 16.5u footprint）
    const tierDef = [
      [5.45, 6.10, 0.66],
      [6.10, 6.75, 1.30],
      [6.75, 7.40, 1.94],
      [7.40, 8.05, 2.58],
    ];
    const segs = [
      [0, 140, 220, 2024],
      [0, A0,  140, 2024],
      [0, 220, A1,  2024],
      [1, 140, 220, 2024],
      [1, A0,  140, 2025],
      [1, 220, A1,  2025],
      [2, A0,  A1,  2025],
      [3, A0,  A1,  2026],
    ];
    segs.forEach(([ti, a0, a1, yr], k) => {
      const [ri, ro, h] = tierDef[ti];
      const grp = new THREE.Group();
      const body = new THREE.Mesh(this.makeArcGeo(ri, ro, h, a0, a1), clayMat(ti % 2 ? 0xFAF3E6 : 0xEFE4CC, 0.88));
      const strip = new THREE.Mesh(
        this.makeArcGeo(ri + 0.08, ri + 0.28, 0.06, a0 + 0.5, a1 - 0.5, h),
        clayMat(ti % 2 ? STADIUM_PAL.navySoft : STADIUM_PAL.redSoft, 0.84)
      );
      grp.add(body, strip);
      reg(grp, yr, k + 2);

      // 观众席点位（留出间距，保证视觉灵动丰满）
      const rMid = ri + (ro - ri) * 0.56;
      const stepRad = 0.62 / rMid;
      for (let rad = THREE.MathUtils.degToRad(a0 + 2); rad < THREE.MathUtils.degToRad(a1 - 2); rad += stepRad) {
        const deg = THREE.MathUtils.radToDeg(rad);
        this.fanSpecs.push({
          x: Math.cos(rad) * rMid,
          z: -Math.sin(rad) * rMid,
          y: h + 0.08,
          ry: rad + Math.PI / 2,
          u: (deg - A0) / (A1 - A0),
          ph: (this.fanSpecs.length * 1.37) % (Math.PI * 2),
          yr,
        });
      }
    });
    this.fanSpecs.sort((a, b) => a.yr - b.yr);

    // InstancedMesh 彩色观众（圆润身躯 + 暖色小头，支持墨西哥人浪！）
    const N = this.fanSpecs.length;
    const bodyGeo = new THREE.CapsuleGeometry(0.115, 0.12, 4, 8);
    const headGeo = new THREE.SphereGeometry(0.115, 10, 8);
    this.fanBodyIM = new THREE.InstancedMesh(bodyGeo, clayMat(0xffffff, 0.85), N);
    this.fanHeadIM = new THREE.InstancedMesh(headGeo, clayMat(0xF6D9BA, 0.86), N);
    const fanCols = [0xDC6B56, 0x5A73A2, 0xF2C866, 0xFAF3E6, 0x7FB7A8, 0xE9907C, 0x9DC3E0];
    const tmpCol = new THREE.Color();
    this.fanSpecs.forEach((f, i) => {
      this.fanBodyIM.setColorAt(i, tmpCol.setHex(fanCols[i % fanCols.length]));
      this.fanYears.push(f.yr);
    });
    if (this.fanBodyIM.instanceColor) this.fanBodyIM.instanceColor.needsUpdate = true;
    this.fanBodyIM.frustumCulled = false;
    this.fanHeadIM.frustumCulled = false;
    this.fanBodyIM.visible = false;
    this.fanHeadIM.visible = false;
    this.house.add(this.fanBodyIM, this.fanHeadIM);

    // 2024：东侧 2034杯检票拱门 + 三通道旋转闸机（位于 x=7.45, z=-0.72，与赛历书留足清爽间距！）
    const gateGrp = reg(new THREE.Group(), 2024, 6);
    gateGrp.position.set(7.45, 0, -0.72);
    const archProp = buildTicketArchProp();
    this.turnstiles = buildThreeLaneTurnstilesProp();
    gateGrp.add(archProp, this.turnstiles);
    this.clickables.push(archProp.userData.hitMesh);

    // 2025：外围顶墙 + 海军蓝压顶 + 双侧球场高杆照明灯塔
    const rimWallGrp = reg(new THREE.Group(), 2025, 8);
    const backWall = new THREE.Mesh(this.makeArcGeo(7.96, 8.20, 2.86, A0, A1), clayMat(STADIUM_PAL.cream, 0.86));
    const rimCap = new THREE.Mesh(this.makeArcGeo(7.90, 8.24, 0.14, A0, A1, 2.86), clayMat(STADIUM_PAL.navySoft, 0.84));
    rimWallGrp.add(backWall, rimCap);

    // 开口两侧双灯塔（高度 4.5u，紧凑落在 r = 8.05u 上）
    [52, 308].forEach((deg) => {
      const rad = THREE.MathUtils.degToRad(deg);
      const ft = new THREE.Group();
      ft.position.set(Math.cos(rad) * 8.02, 0, -Math.sin(rad) * 8.02);
      ft.rotation.y = rad + Math.PI / 2;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.14, 16), clayMat(STADIUM_PAL.navySoft, 0.86));
      base.position.y = 0.07;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.1, 10), clayMat(STADIUM_PAL.cream, 0.84));
      mast.position.y = 2.12;
      const head = new THREE.Mesh(roundedBoxGeo(1.05, 0.50, 0.22, 0.06), clayMat(STADIUM_PAL.navyDeep, 0.82));
      head.position.set(0, 4.28, 0);
      head.rotation.x = 0.30;
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(0.88, 0.36),
        new THREE.MeshBasicMaterial({ color: 0xFFF4CE, side: THREE.DoubleSide, toneMapped: false })
      );
      glow.position.set(0, 4.24, 0.12);
      glow.rotation.x = 0.30;
      ft.add(base, mast, head, glow);
      rimWallGrp.add(ft);
    });

    // 2026：顶檐迎风小三角旗 + 历届冠军迎风道旗 + 北侧 2034 苏州主场记分牌
    const f26 = reg(new THREE.Group(), 2026, 10);

    const penShape = new THREE.Shape();
    penShape.moveTo(0, 0); penShape.lineTo(0.28, -0.09); penShape.lineTo(0, -0.18); penShape.closePath();
    const penGeo = new THREE.ExtrudeGeometry(penShape, { depth: 0.015, bevelEnabled: false });
    const penCols = [STADIUM_PAL.red, STADIUM_PAL.gold, STADIUM_PAL.sky, STADIUM_PAL.navySoft];
    this.rimPoles = [];
    let pIdx = 0;
    for (let deg = A0 + 8; deg < A1 - 6; deg += 14) {
      const rad = THREE.MathUtils.degToRad(deg);
      const px = Math.cos(rad) * 8.08;
      const pz = -Math.sin(rad) * 8.08;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 6), clayMat(STADIUM_PAL.cream, 0.84));
      pole.position.set(px, 3.26, pz);
      const fg = new THREE.Group();
      fg.position.set(px, 3.50, pz);
      fg.rotation.y = rad + Math.PI / 2;
      fg.add(new THREE.Mesh(penGeo, clayMat(penCols[pIdx % penCols.length], 0.82)));
      f26.add(pole, fg);
      this.rimPoles.push(pole);
      this.rimPennants.push(fg);
      pIdx++;
    }

    // 4 面历届冠军迎风道旗（立于东北/东南入口两翼外沿，严格 ≤ 8.2u 半径且避开赛历书）
    const bannerSpecs = [
      { x: 6.25, z: -5.10, yr: '2021', bg: '#DC6B56', ac: '#F7DD93' },
      { x: 7.45, z: -4.25, yr: '2023', bg: '#5A73A2', ac: '#F7DD93' },
      { x: 7.65, z: 2.35,  yr: '2024', bg: '#638F5A', ac: '#F7DD93' },
      { x: 6.55, z: 4.85,  yr: '2026', bg: '#D29C3E', ac: '#FFFDF7' },
    ];
    bannerSpecs.forEach((bs, i) => {
      const b = buildChampionBannerProp(bs.yr, bs.bg, bs.ac, i);
      b.position.set(bs.x, 0, bs.z);
      b.rotation.y = -0.5;
      f26.add(b);
      this.banners.push(b);
    });

    // 北侧记分牌（紧贴北墙外沿 z = -8.05，含 6 颗冠军奖牌灯珠）
    const sb = new THREE.Group();
    sb.position.set(0, 0, -8.05);
    [-1.45, 1.45].forEach((lx) => {
      const leg = new THREE.Mesh(roundedBoxGeo(0.20, 3.85, 0.20, 0.05), clayMat(STADIUM_PAL.navySoft, 0.84));
      leg.position.set(lx, 1.92, 0);
      sb.add(leg);
    });
    const sbPanel = new THREE.Mesh(roundedBoxGeo(3.95, 1.46, 0.24, 0.10), clayMat(STADIUM_PAL.navyDeep, 0.82));
    sbPanel.position.y = 4.08;
    const sbTex = makeSignTex(['2034 杯 · 苏州主场', 'SINCE 2024 · 小将 3冠 1亚 2季'], {
      w: 560, h: 170, bg: '#FFFBF2', fg: '#5470A8', fg2: '#DC6B56', border: '#F2C866', fs: 42, fs2: 24, radius: 18,
    });
    const sbFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.62, 1.06),
      new THREE.MeshBasicMaterial({ map: sbTex, toneMapped: false })
    );
    sbFace.position.set(0, 4.16, 0.135);
    sb.add(sbPanel, sbFace);

    const medalCols = [0xE8C25A, 0xC9CCD2, 0xE8C25A, 0xC98A5A, 0xE8C25A, 0xC98A5A];
    for (let k = 0; k < 6; k++) {
      const mMat = new THREE.MeshStandardMaterial({ color: 0x555B6E, emissive: 0x000000, roughness: 0.55 });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mMat);
      orb.position.set(-1.15 + k * 0.46, 3.52, 0.14);
      sb.add(orb);
      this.medals.push({ mat: mMat, col: medalCols[k] });
    }
    f26.add(sb);

    const sbHit = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.0, 1.0), new THREE.MeshBasicMaterial({ visible: false }));
    sbHit.position.set(0, 4.0, -8.05);
    sbHit.userData.stadiumAction = 'scoreboard';
    this.house.add(sbHit);
    this.clickables.push(sbHit);
  }

  setYear(Y, animate = true) {
    const prevY = this.curYear;
    this.curYear = Y;
    this.yearParts.forEach((p) => {
      const show = p.year <= Y;
      p.wantShow = show;
      if (show) {
        if (!p.obj.visible) {
          p.obj.visible = true;
          if (animate) {
            p.animP = 0.02;
            p.obj.scale.copy(p.obj.userData.s0).multiplyScalar(0.02);
          } else {
            p.animP = 1;
            p.obj.scale.copy(p.obj.userData.s0);
          }
        } else if (!animate) {
          p.animP = 1;
          p.obj.scale.copy(p.obj.userData.s0);
        }
      } else if (!animate) {
        p.animP = 0;
        p.obj.visible = false;
      }
    });

    if (this.fanBodyIM && this.fanHeadIM) {
      const cnt = this.fanYears.filter((y) => y <= Y).length;
      const showFans = cnt > 0 && (this.detailFactor ?? 1) > 0.05;
      this.fanBodyIM.visible = showFans;
      this.fanHeadIM.visible = showFans;
      this.fanBodyIM.count = cnt;
      this.fanHeadIM.count = cnt;
      if (cnt > 0) this.syncFanInstances(0);
    }

    this.medals.forEach((md, k) => {
      const on = 2021 + k <= Y;
      md.mat.color.setHex(on ? md.col : 0x555B6E);
      md.mat.emissive.setHex(on ? md.col : 0x000000);
      md.mat.emissiveIntensity = on ? 0.34 : 0;
    });

    if (animate && prevY !== Y) sfx.pop?.(Y - 2021);
  }

  syncFanInstances(dt = 0) {
    if (!this.fanBodyIM || !this.fanHeadIM || !this.fanBodyIM.visible) return;
    this.cheerBoost = Math.max(0, this.cheerBoost - dt);
    let front = -9;
    if (this.waveT >= 0) {
      this.waveT += dt;
      const dur = 2.4;
      const prog = this.waveT / dur;
      const lap = Math.floor(prog);
      const p = prog - lap;
      front = -0.15 + p * 1.3;
      if (lap % 2 === 1) front = 1 - front;
      if (prog >= this.waveLaps) this.waveT = -1;
    }
    const dummy = this._dummy;
    const cnt = this.fanBodyIM.count;
    for (let i = 0; i < cnt; i++) {
      const f = this.fanSpecs[i];
      const dist = (f.u - front) / 0.07;
      let jump = this.waveT >= 0 ? 0.36 * Math.exp(-dist * dist) : 0;
      jump += this.cheerBoost > 0
        ? Math.max(0, Math.sin(this.time * 8.5 + f.ph)) * 0.08 * Math.min(1, this.cheerBoost)
        : Math.max(0, Math.sin(this.time * 1.8 + f.ph)) * 0.025;
      dummy.position.set(f.x, f.y + 0.17 + jump, f.z);
      dummy.rotation.set(0, f.ry, 0);
      dummy.scale.set(1, 1 + jump * 0.3, 1);
      dummy.updateMatrix();
      this.fanBodyIM.setMatrixAt(i, dummy.matrix);

      dummy.position.set(f.x, f.y + 0.44 + jump * 1.12, f.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      this.fanHeadIM.setMatrixAt(i, dummy.matrix);
    }
    this.fanBodyIM.instanceMatrix.needsUpdate = true;
    this.fanHeadIM.instanceMatrix.needsUpdate = true;
  }

  playYears() {
    this.state = 'ready';
    this.setYear(this.curYear || 2021, true);
  }

  triggerBuild() {
    if (this.state === 'ready') return;
    this.state = 'ready';
    if (this.portalArrow) this.portalArrow.visible = false;
    this.setYear(this.curYear || 2026, true);
    sfx.rise?.();
  }

  triggerCollapse() {}

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.state = 'ready';
    this.setYear(this.curYear || 2026, true);
  }

  forceBuilt(targetYear = null) {
    this.state = 'ready';
    if (this.portalArrow) this.portalArrow.visible = false;
    this.setYear(targetYear ?? this.curYear ?? 2026, false);
  }

  handleClick(hitObj) {
    if (this.state === 'dormant') {
      this.triggerBuild();
      return true;
    }
    const act = hitObj?.userData?.stadiumAction;
    if (act === 'cheer_drum') {
      this.triggerStadiumWave();
      getStoryDialogueUI().showDialogue({
        speaker: '2034 杯 · 助威大鼓',
        speakerColor: '#DC6B56',
        html: '敲响助威大鼓，全看台观众瞬间掀起 <b>2034 杯人浪</b> 为小将加油。',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    if (act === 'turnstiles') {
      this.turnstiles?.userData?.spinAll?.();
      sfx.pop?.(2);
      getStoryDialogueUI().showDialogue({
        speaker: '2034 杯 · 东侧检票口',
        speakerColor: '#5470A8',
        html: '检票通过！走进场内翻动《2034杯赛历书》，即可按年份查看 2034 杯成长看台。',
        hint: '点击继续漫步 ▼',
      });
      return true;
    }
    this.triggerStadiumWave();
    getStoryDialogueUI().showDialogue({
      speaker: '2034 杯 · 苏州成长看台',
      speakerColor: '#C9704C',
      html: '翻动场前<b>《2034杯赛历书》</b>即可按年份见证看台扩建：2021–2023 底座起步，2024 年起展开多层苏州奥体主场看台。',
      hint: '点击继续漫步 ▼',
    });
    return true;
  }

  update(dt, activeChar) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    this.syncColliders(this.state === 'building' || this.state === 'ready');

    if (this.portalArrow && this.state === 'dormant') {
      this.portalArrow.visible = true;
      this.portalArrow.position.y = 1.4 + Math.sin(this.time * 3.2) * 0.14;
    }

    this.yearParts.forEach((p) => {
      if (p.wantShow) {
        if (!p.obj.visible) p.obj.visible = true;
        if (p.animP < 1) {
          p.animP = Math.min(1, p.animP + dt * 2.4);
          const ease = 1 - Math.pow(1 - p.animP, 3);
          p.obj.scale.copy(p.obj.userData.s0).multiplyScalar(Math.max(0.01, ease));
        }
      } else if (p.obj.visible) {
        p.animP = Math.max(0, p.animP - dt * 3.2);
        if (p.animP <= 0.01) {
          p.animP = 0;
          p.obj.visible = false;
        } else {
          p.obj.scale.copy(p.obj.userData.s0).multiplyScalar(p.animP * p.animP);
        }
      }
    });

    // 玩家穿过东侧闸机自动旋转放行
    if (this.gateAutoCd > 0) this.gateAutoCd = Math.max(0, this.gateAutoCd - dt);
    if (activeChar && this.state === 'ready' && this.gateAutoCd <= 0) {
      const lp = this.root.worldToLocal(activeChar.position.clone());
      if (Math.hypot(lp.x - 7.45, lp.z + 0.45) < 2.2) {
        this.turnstiles?.userData?.spinAll?.();
        this.gateAutoCd = 2.6;
      }
    }

    this.turnstiles?.userData?.update?.(dt);
    this.cheerDrum?.userData?.update?.(dt, this.time);
    this.banners.forEach((b) => b.userData?.update?.(this.time));
    this.rimPennants.forEach((p, i) => {
      p.rotation.z = Math.sin(this.time * 2.6 + i) * 0.14;
    });

    // 观众席自然呼吸 + 助威人浪
    this.syncFanInstances(dt);

    return null;
  }

  setDetailLevel(factor = 1) {
    const f = THREE.MathUtils.clamp(factor, 0, 1);
    this.detailFactor = f;
    // 大鸟瞰保留 2034 看台外观壳体，中/近景切换展示新版 04_2034杯_六届赛历 完整场景
    this.root.visible = !this.root.userData?.studioHidden && f <= 0.25;
    const show = f > 0.15;
    if (this.fanBodyIM) this.fanBodyIM.visible = this.fanBodyIM.count > 0;
    if (this.fanHeadIM) this.fanHeadIM.visible = this.fanHeadIM.count > 0;
    if (this.props22) this.props22.visible = show;
    if (this.turnstiles) this.turnstiles.visible = show;
    this.banners.forEach((b) => { b.visible = true; });
    this.rimPennants.forEach((p) => { p.visible = true; });
    if (this.rimPoles) this.rimPoles.forEach((p) => { p.visible = true; });
  }
}
