// ============================================================================
// 九年远征列车 · 贴地环园铁路与逐站展开大事件场地（expeditionRailway.js）
// 核心升级：
//   1. 全程贴地波形闭合铁轨（无头顶高架桥！南侧入园路口设可爱平交道口木板与红白栏杆）
//   2. 列车站点与大事件展区空地深度融合：每个北方年份站台旁均预留独立活动草坪，
//      当前以旧大事记微缩模型占位，2026 冠军港直接衔接意大利空翻与 Brava 点球双主舞台
//   3. 保留并升级「九周年列车展开动效」：列车鸣笛驶过各站，依次生长展开站台与对应展区，
//      支持点击站点弹出故事卡片并收集九周年星章兑换抽卡券！
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignTex, makeSignBoard,
  makeCrayonPadSprite, makePortalArrow, makeMiniCritter, makeMiniTrophy,
  makeFlagMesh, easeOutBack,
} from './clayHelpers.js';
import { FONT } from '../textures.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

const STATION_DEFS = [
  {
    id: 'st_2017',
    year: '2017',
    title: '2017 始发站 · 上海集结',
    thDeg: -138,
    prop: 'starter_pitch',
    speaker: '2017 起点 · 哨声小熊',
    speakerColor: '#D95448',
    storyHtml: '<b>2017 年 8 月</b>，首批 2009 级中国足球小将在上海集结，踏上九年远征之旅。铁轨始发站旁的小球场与珊瑚红燕尾旗，记录着一切梦想的起点！',
  },
  {
    id: 'st_2018',
    year: '2018',
    title: '2018 · 德国星空杯 & 奈良',
    thDeg: -120,
    prop: 'germany',
    speaker: '2018 站台 · 远征战绩牌',
    speakerColor: '#3554A8',
    storyHtml: '<b>2018 年</b>德国广域星空杯五战全胜捧杯（决赛 4:1），并在日本奈良收获东亚首冠；同年 12 月首批小将签约入读清华附中马约翰班！',
  },
  {
    id: 'st_2019',
    year: '2019',
    title: '2019 · 奥地利世冠杯 & 巴萨试训',
    thDeg: -102,
    prop: 'austria_bus',
    speaker: '2019 站台 · 远征大巴',
    speakerColor: '#C9704C',
    storyHtml: '<b>2019 年</b>小将大巴跨过阿尔卑斯山征战奥地利世冠杯，小将们开始在欧洲强队青训营面前展现中国少年的脚下技术。',
  },
  {
    id: 'st_2020_22',
    year: '2020–22',
    title: '2020–2022 · 留白共创站台',
    thDeg: -84,
    prop: 'blank_scaffold',
    speaker: '2020–2022 · 记忆留白信箱',
    speakerColor: '#7A7268',
    storyHtml: '<b>2020–2022</b> 三年特殊时期虽缺少海外出征，但国内星夜坚守从未停歇。站台暂以脚手架留白，等待南侧「造梦空间」的纸飞机为你补全记忆！',
  },
  {
    id: 'st_2023',
    year: '2023',
    title: '2023 · 留洋启程 · 达姆 U14',
    thDeg: -66,
    prop: 'spain_suitcase',
    speaker: '2023 站台 · 西班牙出征站',
    speakerColor: '#D95448',
    storyHtml: '<b>2023 年</b>邝兆镭奔赴西班牙加泰罗尼亚达姆 U14，开启新一代足球小将整建制高水平留洋序幕！',
  },
  {
    id: 'st_2024',
    year: '2024',
    title: '2024 · 荷兰 Marveld 杯',
    thDeg: -48,
    prop: 'windmill',
    speaker: '2024 站台 · 荷兰风车角',
    speakerColor: '#3B7A69',
    storyHtml: '<b>2024 年</b>荷兰 Marveld 国际杯 2:0 力克多特蒙德、1:1 战平巴塞罗那，绿色风车旁的比分牌见证小将与世界名门同场竞技！',
  },
  {
    id: 'st_2025',
    year: '2025',
    title: '2025 · 黄色潜水艇启航',
    thDeg: -32,
    prop: 'submarine',
    speaker: '2025 站台 · 比利亚雷亚尔',
    speakerColor: '#B88435',
    storyHtml: '<b>2025 年</b>刘凯源签约西甲比利亚雷亚尔梯队，铁轨旁可爱的黄色潜水艇站亭正是小将们逐梦西甲的生动注脚！',
  },
  {
    id: 'st_2026',
    year: '2026',
    title: '2026 冠军港 · 枢纽终点站',
    thDeg: -14,
    prop: 'port_terminal',
    speaker: '2026 冠军港 · 下一站苏州 →',
    speakerColor: '#3554A8',
    storyHtml: '<b>2026 年海外五冠辉煌汇流！</b>本站直接连通东侧<b>意大利 Sigismondi 杯空翻主秀</b>与 <b>Brava 点球舞台</b>，护送奖杯沿南半环直抵 2034 杯苏州主场！',
  },
];

export class ExpeditionRailway {
  constructor(scene, world, cx = 0, cz = -30.5, {
    playerStore = null,
    italyFlipScene = null,
    pitchScene = null,
    onCollectStarShowcase = null,
  } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = 0;
    this.scale = 1.0;
    this.buildSpeed = 1.0;
    this.state = 'dormant';
    this.time = 0;
    this.buildTime = 0;

    this.playerStore = playerStore;
    this.italyFlipScene = italyFlipScene;
    this.pitchScene = pitchScene;
    this.onCollectStarShowcase = onCollectStarShowcase;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.railCurve = null;
    this.train = { u: 0.72, cars: [], puffs: [], speed: 1 / 68 };
    this.stations = [];
    this.clickables = [];
    this.spinners = [];
    this.qSprites = [];
    this.portalArrow = null;
    this.portalHit = null;

    // 列车九周年巡礼展开演出状态
    this.tourActive = false;
    this.tourTime = 0;
    this.tourU = 0;
    this.tourNextIdx = 0;
    this.tourHoldTime = 0;
    this.tourBanner = null;
    this.tourSkipBtn = null;
  }

  get standSpot() {
    const first = this.stations[0];
    if (first) return new THREE.Vector3(first.areaX, 0, first.areaZ + 3.2);
    return new THREE.Vector3(-20, 0, -24);
  }

  get focusTarget() {
    if (this.tourActive && this.train.cars[0]) {
      const p = this.train.cars[0].position;
      return new THREE.Vector3(p.x, 1.1, p.z);
    }
    return new THREE.Vector3(this.cx, 1.0, this.cz);
  }

  railPoint(thRad) {
    // 全程贴地 y = 0 波形环线：宽阔平稳地绕过各大展区外缘，绝不穿模也不过头高架！
    const rx = 36.0;
    const rz = 32.0;
    const wave = 1 + 0.045 * Math.sin(3 * thRad);
    return new THREE.Vector3(rx * Math.cos(thRad) * wave, 0, rz * Math.sin(thRad) * wave);
  }

  // 把角度 [-PI..PI] 映射到闭合曲线的归一化 u ∈ [0..1]
  angleToU(thDeg) {
    const rad = THREE.MathUtils.degToRad(thDeg);
    return ((rad + Math.PI) / (Math.PI * 2) + 1) % 1;
  }

  buildTrack() {
    const pts = [];
    for (let i = 0; i < 360; i++) {
      const th = -Math.PI + (i / 360) * Math.PI * 2;
      pts.push(this.railPoint(th));
    }
    this.railCurve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
    const sp = this.railCurve.getSpacedPoints(720);

    // 1. 碎石路基色带（贴地 y = 0.005，防止屏闪）
    const pos = [], idx = [];
    const halfW = 1.05;
    for (let i = 0; i < sp.length; i++) {
      const a = sp[(i - 1 + sp.length) % sp.length];
      const b = sp[(i + 1) % sp.length];
      let tx = b.x - a.x, tz = b.z - a.z;
      const len = Math.hypot(tx, tz) || 1;
      tx /= len; tz /= len;
      const nx = -tz, nz = tx;
      pos.push(
        sp[i].x + nx * halfW, 0.005, sp[i].z + nz * halfW,
        sp[i].x - nx * halfW, 0.005, sp[i].z - nz * halfW
      );
      if (i < sp.length - 1) {
        const k = i * 2;
        idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    }
    const bedGeo = new THREE.BufferGeometry();
    bedGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bedGeo.setIndex(idx);
    bedGeo.computeVertexNormals();
    const bedMat = new THREE.MeshStandardMaterial({
      color: 0xE2D6BF,
      roughness: 0.94,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const bedMesh = new THREE.Mesh(bedGeo, bedMat);
    bedMesh.renderOrder = 3;
    this.root.add(bedMesh);

    // 2. 双条平滑钢轨（贴地 y = 0.14）
    const railMat = clayMat(0x9C9086, 0.65, 0.15);
    [-0.42, 0.42].forEach((off) => {
      const railPts = [];
      for (let i = 0; i < 360; i++) {
        const u = i / 360;
        const p = this.railCurve.getPointAt(u);
        const t = this.railCurve.getTangentAt(u);
        railPts.push(new THREE.Vector3(p.x - t.z * off, 0.14, p.z + t.x * off));
      }
      const rc = new THREE.CatmullRomCurve3(railPts, true);
      const rm = new THREE.Mesh(new THREE.TubeGeometry(rc, 480, 0.055, 6, true), railMat);
      this.root.add(rm);
    });

    // 3. InstancedMesh 枕木（240 根）
    const tieCount = 240;
    const tieGeo = roundedBoxGeo(1.42, 0.09, 0.28, 0.03);
    const tieMat = clayMat(0x8C6B52, 0.88);
    const ties = new THREE.InstancedMesh(tieGeo, tieMat, tieCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tieCount; i++) {
      const u = i / tieCount;
      const p = this.railCurve.getPointAt(u);
      const t = this.railCurve.getTangentAt(u);
      dummy.position.set(p.x, 0.055, p.z);
      dummy.rotation.set(0, Math.atan2(-t.z, t.x) + Math.PI / 2, 0);
      dummy.updateMatrix();
      ties.setMatrixAt(i, dummy.matrix);
    }
    ties.instanceMatrix.needsUpdate = true;
    ties.frustumCulled = false;
    this.root.add(ties);

    // 4. 南侧入园平交道口木栈板 + 红白栏杆柱（彻底取代高架桥！）
    const crossTh = THREE.MathUtils.degToRad(110);
    const cp = this.railPoint(crossTh);
    const ct = this.railCurve.getTangentAt(this.angleToU(110));
    const crossGrp = new THREE.Group();
    crossGrp.position.set(cp.x, 0, cp.z);
    crossGrp.rotation.y = Math.atan2(-ct.z, ct.x);
    const planks = new THREE.Mesh(roundedBoxGeo(3.6, 0.11, 1.5, 0.03), clayMat(0xC99A6B, 0.88));
    planks.position.y = 0.06;
    crossGrp.add(planks);
    [-1.9, 1.9].forEach((px) => {
      [-0.95, 0.95].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.85, 10), clayMat(0xE0675A, 0.82));
        post.position.set(px, 0.42, pz);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), clayMat(0xFAF3E6, 0.82));
        cap.position.set(px, 0.88, pz);
        crossGrp.add(post, cap);
      });
    });
    this.root.add(crossGrp);
  }

  buildTrain() {
    const loco = new THREE.Group();
    loco.rotation.order = 'YZX';
    const chassis = new THREE.Mesh(roundedBoxGeo(2.2, 0.36, 1.10, 0.10), clayMat(0x2C3E70, 0.84));
    chassis.position.y = 0.36;
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 1.32, 18), clayMat(0xE0675A, 0.82));
    boiler.rotation.z = Math.PI / 2;
    boiler.position.set(0.32, 0.92, 0);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), clayMat(0xF2C866, 0.70));
    lamp.position.set(1.02, 0.92, 0);
    const cab = new THREE.Mesh(roundedBoxGeo(0.84, 1.02, 1.06, 0.12), clayMat(0xE0675A, 0.82));
    cab.position.set(-0.62, 1.02, 0);
    const roof = new THREE.Mesh(roundedBoxGeo(1.04, 0.14, 1.22, 0.05), clayMat(0xFAF3E6, 0.84));
    roof.position.set(-0.62, 1.60, 0);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.52, 12), clayMat(0x3A322C, 0.84));
    stack.position.set(0.68, 1.48, 0);
    loco.add(chassis, boiler, lamp, cab, roof, stack);

    [-0.72, 0, 0.72].forEach((wx) => {
      [-0.56, 0.56].forEach((wz) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.11, 14), clayMat(0x3A322C, 0.82));
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.22, wz);
        loco.add(w);
      });
    });

    const driver = makeMiniCritter('bear', 0x3554A8, 0.56);
    driver.position.set(-0.62, 0.96, 0);
    driver.rotation.y = Math.PI / 2;
    loco.add(driver);

    const puffGeo = new THREE.SphereGeometry(0.24, 10, 8);
    for (let i = 0; i < 4; i++) {
      const pf = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.85 }));
      pf.userData.ph = i / 4;
      loco.add(pf);
      this.train.puffs.push(pf);
    }

    this.root.add(loco);
    this.train.cars.push(loco);

    const carCols = [0xF2C866, 0x9DC3E0, 0x7FB7A8, 0xF2B6C6];
    for (let i = 0; i < 4; i++) {
      const car = new THREE.Group();
      car.rotation.order = 'YZX';
      const base = new THREE.Mesh(roundedBoxGeo(1.75, 0.28, 1.00, 0.08), clayMat(0x2C3E70, 0.84));
      base.position.y = 0.30;
      const body = new THREE.Mesh(roundedBoxGeo(1.66, 0.52, 0.96, 0.12), clayMat(carCols[i], 0.83));
      body.position.y = 0.66;
      car.add(base, body);

      [-0.55, 0.55].forEach((wx) => {
        [-0.50, 0.50].forEach((wz) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 12), clayMat(0x3A322C, 0.82));
          w.rotation.x = Math.PI / 2;
          w.position.set(wx, 0.18, wz);
          car.add(w);
        });
      });

      if (i === 0) {
        const cup = makeMiniTrophy(0.95);
        cup.position.set(0, 0.92, 0);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 8), clayMat(0x8A7E72, 0.8));
        pole.position.set(0.45, 1.55, 0);
        const umbrella = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.38, 14), clayMat(0xE0675A, 0.83));
        umbrella.position.set(0.45, 2.25, 0);
        car.add(cup, pole, umbrella);
      } else {
        const p1 = makeMiniCritter(i % 2 ? 'rabbit' : 'bear', i === 1 ? 0xE0675A : 0x3554A8, 0.50);
        p1.position.set(-0.34, 0.72, 0);
        p1.rotation.y = Math.PI / 2;
        const p2 = makeMiniCritter(i % 2 ? 'cat' : 'lion', 0x7FB7A8, 0.50);
        p2.position.set(0.36, 0.72, 0);
        p2.rotation.y = Math.PI / 2;
        car.add(p1, p2);
      }
      this.root.add(car);
      this.train.cars.push(car);
    }
  }

  buildStations() {
    STATION_DEFS.forEach((def, idx) => {
      const u = this.angleToU(def.thDeg);
      const p = this.railCurve.getPointAt(u);
      const t = this.railCurve.getTangentAt(u);
      const inward = new THREE.Vector3(-p.x, 0, -p.z).normalize();

      // 站台紧贴铁轨内侧，背后留出宽阔大事件展区空地（areaX/areaZ）
      const stGrp = new THREE.Group();
      stGrp.position.set(p.x + inward.x * 2.2, 0, p.z + inward.z * 2.2);
      stGrp.rotation.y = Math.atan2(-t.z, t.x);

      const isBlank = def.prop === 'blank_scaffold';
      const isTerminal = def.prop === 'port_terminal';
      const platLen = isTerminal ? 5.6 : 3.8;
      const deck = new THREE.Mesh(
        roundedBoxGeo(platLen, 0.36, 1.45, 0.08),
        clayMat(isBlank ? 0xE4DFD3 : 0xFAF3E6, 0.86)
      );
      deck.position.y = 0.18;
      const trim = new THREE.Mesh(
        roundedBoxGeo(platLen - 0.12, 0.05, 0.16, 0.02),
        clayMat(isBlank ? 0xCFC8B8 : 0xF2C866, 0.82)
      );
      trim.position.set(0, 0.37, -0.58);
      stGrp.add(deck, trim);

      const sb = makeSignBoard([def.year, def.title.split('·')[1]?.trim() || '远征站'], {
        w: 1.85, h: 0.72, postH: 0.72, border: isTerminal ? '#E0675A' : '#3554A8',
        fg: isTerminal ? '#C94D40' : '#2C3E70', fs: 34, fs2: 20,
      });
      sb.position.set(platLen * 0.32, 0.36, 0.35);
      stGrp.add(sb);

      if (!isBlank) {
        const master = makeMiniCritter(idx % 2 ? 'bear' : 'greybear', 0x3554A8, 0.52);
        master.position.set(-platLen * 0.34, 0.36, 0);
        stGrp.add(master);
      }

      // 站台内侧延展的大事件展区空地（距离站台内移 4.6m）
      const areaX = p.x + inward.x * 6.4;
      const areaZ = p.z + inward.z * 6.4;
      const eventGroup = new THREE.Group();
      eventGroup.position.set(areaX, 0, areaZ);
      eventGroup.rotation.y = Math.atan2(-inward.x, -inward.z);

      const clearingPad = makeCrayonPadSprite(3.6, isBlank ? '#C9D3D9' : '#B8D4A6', 800 + idx, `${def.year} 事件展区`);
      this.root.add(clearingPad);
      clearingPad.position.set(areaX, 0.008, areaZ);

      // 根据年份放入对应的精致微缩事件模型（结构完全解耦，后期可一键替换大模型）
      if (def.prop === 'starter_pitch') {
        const turf = new THREE.Mesh(roundedBoxGeo(3.6, 0.08, 2.4, 0.04), clayMat(0xB8CE9E, 0.90));
        turf.position.y = 0.04;
        const goal = new THREE.Group();
        goal.position.set(0, 0.08, -0.8);
        [-0.85, 0.85].forEach((gx) => {
          const gPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 8), clayMat(0xFFFFFF, 0.8));
          gPost.position.set(gx, 0.42, 0);
          goal.add(gPost);
        });
        const gBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.78, 8), clayMat(0xFFFFFF, 0.8));
        gBar.rotation.z = Math.PI / 2;
        gBar.position.y = 0.85;
        goal.add(gBar);

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 10), clayMat(0xC99A6B, 0.86));
        pole.position.set(-1.5, 1.2, 0.5);
        const pennant = makeFlagMesh('cn', 1.05, 0.55);
        pennant.position.set(-0.92, 2.05, 0.5);
        const starTop = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), clayMat(0xF2C85B, 0.65));
        starTop.position.set(-1.5, 2.52, 0.5);
        const coach = makeMiniCritter('bear', 0xE0675A, 0.72);
        coach.position.set(1.2, 0.08, 0.4);
        eventGroup.add(turf, goal, pole, pennant, starTop, coach);
      } else if (def.prop === 'germany') {
        const pod = new THREE.Mesh(roundedBoxGeo(1.8, 0.55, 1.1, 0.10), clayMat(0x2C3E70, 0.84));
        pod.position.y = 0.28;
        const cup = makeMiniTrophy(1.2);
        cup.position.set(0, 0.55, 0);
        const sb2 = makeSignBoard(['4 : 1', '五战全胜捧杯'], { w: 1.35, h: 0.58, postH: 0.45, bg: '#2C3E70', fg: '#FFFFFF', fg2: '#F2C866', fs: 38, fs2: 22 });
        sb2.position.set(1.6, 0, 0);
        const blTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 0.9, 8), clayMat(0x8F6B56, 0.88));
        blTrunk.position.set(-1.6, 0.45, 0.2);
        const blCrown = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), clayMat(0xF3BCC8, 0.84));
        blCrown.position.set(-1.6, 1.2, 0.2);
        eventGroup.add(pod, cup, sb2, blTrunk, blCrown);
      } else if (def.prop === 'austria_bus') {
        const bus = new THREE.Mesh(roundedBoxGeo(2.5, 1.15, 1.15, 0.22), clayMat(0xE0675A, 0.83));
        bus.position.y = 0.78;
        const stripe = new THREE.Mesh(roundedBoxGeo(2.52, 0.24, 1.18, 0.06), clayMat(0xFAF3E6, 0.84));
        stripe.position.y = 0.82;
        const win = new THREE.Mesh(roundedBoxGeo(1.6, 0.38, 1.20, 0.06), clayMat(0xCFE3EC, 0.55));
        win.position.set(0.1, 1.06, 0);
        [-0.75, 0.75].forEach((wx) => [-0.56, 0.56].forEach((wz) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12), clayMat(0x3A322C, 0.82));
          w.rotation.x = Math.PI / 2;
          w.position.set(wx, 0.22, wz);
          eventGroup.add(w);
        }));
        const fl = makeFlagMesh('cn', 0.65, 0.42);
        fl.position.set(-1.6, 1.4, 0);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 8), clayMat(0x8A7E72, 0.82));
        pole.position.set(-1.92, 0.85, 0);
        eventGroup.add(bus, stripe, win, fl, pole);
      } else if (def.prop === 'blank_scaffold') {
        [-1.0, 0, 1.0].forEach((px) => [-0.42, 0.42].forEach((pz) => {
          const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.85, 8), clayMat(0xB9A88E, 0.86));
          p1.position.set(px, 0.92, pz);
          eventGroup.add(p1);
        }));
        const tarp = new THREE.Mesh(roundedBoxGeo(2.3, 0.82, 0.08, 0.03), clayMat(0xC9D3D9, 0.88));
        tarp.position.set(0, 1.05, -0.44);
        const postbox = new THREE.Mesh(roundedBoxGeo(0.46, 0.65, 0.36, 0.08), clayMat(0xE0675A, 0.84));
        postbox.position.set(1.55, 0.55, 0.25);
        const qSp = new THREE.Sprite(new THREE.SpriteMaterial({
          map: makeSignTex(['?'], { w: 128, h: 128, radius: 64, bg: '#FFFFFF', fg: '#9A9284', border: '#D8D2C3', fs: 82 }),
          transparent: true,
        }));
        qSp.scale.set(1.0, 1.0, 1);
        qSp.position.set(0, 2.55, 0);
        this.qSprites.push(qSp);
        eventGroup.add(tarp, postbox, qSp);
      } else if (def.prop === 'spain_suitcase') {
        const player = makeMiniCritter('lion', 0xFFFFFF, 0.78);
        player.position.set(-0.6, 0, 0);
        const bag = new THREE.Mesh(roundedBoxGeo(0.62, 0.68, 0.36, 0.10), clayMat(0xF2C866, 0.84));
        bag.position.set(0.25, 0.34, 0.1);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.85, 8), clayMat(0x8A7E72, 0.82));
        pole.position.set(1.1, 0.92, 0);
        const fl = makeFlagMesh('es', 0.65, 0.42);
        fl.position.set(1.42, 1.62, 0);
        eventGroup.add(player, bag, pole, fl);
      } else if (def.prop === 'windmill') {
        const mill = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.82, 1.85, 16), clayMat(0xFAF3E6, 0.86));
        mill.position.y = 0.92;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.78, 16), clayMat(0xE0675A, 0.84));
        cap.position.y = 2.22;
        const hub = new THREE.Group();
        hub.position.set(0, 1.65, 0.68);
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2;
          const b = new THREE.Mesh(roundedBoxGeo(0.20, 1.15, 0.04, 0.02), clayMat(0xFFFFFF, 0.82));
          b.position.set(Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0);
          b.rotation.z = a - Math.PI / 2;
          hub.add(b);
        }
        this.spinners.push(hub);
        const sc = makeSignBoard(['2:0 多特', '1:1 巴萨'], { w: 1.35, h: 0.62, postH: 0.45, fs: 34, fs2: 28 });
        sc.position.set(1.5, 0, 0.2);
        eventGroup.add(mill, cap, hub, sc);
      } else if (def.prop === 'submarine') {
        const sub = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.1, 8, 16), clayMat(0xF2C866, 0.82));
        sub.rotation.z = Math.PI / 2;
        sub.position.y = 0.68;
        const tower = new THREE.Mesh(roundedBoxGeo(0.55, 0.55, 0.46, 0.12), clayMat(0xF2C866, 0.82));
        tower.position.set(0.15, 1.15, 0);
        [-0.38, 0.38].forEach((wx) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), clayMat(0xCFE3EC, 0.45));
          w.rotation.x = Math.PI / 2;
          w.position.set(wx, 0.72, 0.52);
          eventGroup.add(w);
        });
        eventGroup.add(sub, tower);
      } else if (def.prop === 'port_terminal') {
        const roof = new THREE.Group();
        for (let k = 0; k < 5; k++) {
          const awning = new THREE.Mesh(roundedBoxGeo(0.92, 0.14, 1.7, 0.04), clayMat(k % 2 ? 0xFAF3E6 : 0xE0675A, 0.84));
          awning.position.set(-1.84 + k * 0.92, 2.15, 0);
          roof.add(awning);
        }
        [-2.0, 2.0].forEach((px) => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.05, 8), clayMat(0xFFFFFF, 0.8));
          col.position.set(px, 1.02, 0.6);
          roof.add(col);
        });
        const gateBoard = makeSignBoard(['2026 冠军港', '下一站：苏州 2034 →'], {
          w: 2.0, h: 0.78, postH: 0.55, border: '#3554A8', fs: 34, fs2: 24,
        });
        gateBoard.position.set(0, 0, -0.9);
        eventGroup.add(roof, gateBoard);
      }

      // 初始先将每个站点的事件区收敛至休眠态（待列车驶过或玩家触发再 0→1 展开）
      eventGroup.visible = false;
      eventGroup.scale.setScalar(0.001);
      stGrp.visible = false;
      stGrp.scale.setScalar(0.001);

      const hit = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 3.2, 2.6, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(areaX, 1.2, areaZ);
      hit.userData.stationIdx = idx;
      this.root.add(hit);
      this.clickables.push(hit);

      this.root.add(stGrp);
      this.root.add(eventGroup);
      this.stations.push({
        def,
        idx,
        u,
        areaX,
        areaZ,
        stGrp,
        eventGroup,
        clearingPad,
        built: false,
        popT: 0,
      });
    });
  }

  async init() {
    this.buildTrack();
    this.buildTrain();
    this.buildStations();

    this.portalArrow = makePortalArrow(1.3);
    this.portalArrow.position.set(this.stations[0].areaX, 1.3, this.stations[0].areaZ);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 2.2, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.set(this.stations[0].areaX, 1.0, this.stations[0].areaZ);
    this.root.add(this.portalHit);
  }

  unfoldStation(st, instant = false) {
    if (st.built && !instant) return;
    st.built = true;
    st.stGrp.visible = true;
    st.eventGroup.visible = true;
    if (instant) {
      st.popT = 1;
      st.stGrp.scale.setScalar(1);
      st.eventGroup.scale.setScalar(1);
    } else {
      st.popT = 0.001;
      sfx.pop?.(st.idx);
    }
    if (st.idx === 0 && this.portalArrow) this.portalArrow.visible = false;
  }

  startTrainTour() {
    if (this.tourActive) return;
    this.state = 'building';
    this.tourActive = true;
    this.tourTime = 0;
    this.tourNextIdx = 0;
    this.tourHoldTime = 0;
    this.train.u = Math.max(0.02, this.stations[0].u - 0.035);
    sfx.trainWhistle?.();
    this.showTourBanner('🚂 远征列车鸣笛发车 · 2017 → 2026 逐站展开中...');
  }

  stopTrainTour(complete = false) {
    this.tourActive = false;
    this.hideTourBanner();
    if (complete) {
      this.stations.forEach((st) => this.unfoldStation(st, false));
      this.italyFlipScene?.triggerBuild?.();
      this.pitchScene?.triggerBuild?.();
      this.state = 'ready';
    }
  }

  showTourBanner(txt) {
    if (!this.tourBanner) {
      this.tourBanner = document.createElement('div');
      this.tourBanner.style.cssText = `
        position: fixed; bottom: 26px; left: 50%; transform: translateX(-50%);
        z-index: 40; display: flex; align-items: center; gap: 10px;
        background: rgba(252, 248, 238, 0.94); color: #3A322C;
        border: 2.5px solid #3A322C; border-radius: 999px; padding: 8px 18px;
        font-family: ${FONT}; font-size: 14px; box-shadow: 0 4px 0 #3A322C;
      `;
      const span = document.createElement('span');
      this.tourBannerText = span;
      const btn = document.createElement('button');
      btn.textContent = '跳过巡游';
      btn.style.cssText = `
        border: 1.5px solid #3A322C; background: #F2C866; color: #3A322C;
        border-radius: 999px; padding: 3px 11px; font-family: ${FONT}; font-size: 12px; cursor: pointer;
      `;
      btn.onclick = () => this.stopTrainTour(true);
      this.tourBanner.append(span, btn);
      document.body.appendChild(this.tourBanner);
    }
    this.tourBannerText.textContent = txt;
    this.tourBanner.style.display = 'flex';
  }

  hideTourBanner() {
    if (this.tourBanner) this.tourBanner.style.display = 'none';
  }

  triggerBuild() {
    if (this.state === 'building' || this.state === 'ready') return;
    this.startTrainTour();
  }

  triggerCollapse() {}

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.stations.forEach((st) => {
      st.built = false;
      st.popT = 0;
      st.stGrp.visible = false;
      st.eventGroup.visible = false;
    });
    this.state = 'dormant';
    this.startTrainTour();
  }

  forceBuilt() {
    this.tourActive = false;
    this.hideTourBanner();
    this.state = 'ready';
    if (this.portalArrow) this.portalArrow.visible = false;
    this.stations.forEach((st) => this.unfoldStation(st, true));
  }

  openStationStory(st) {
    sfx.pop?.(2);
    const { def } = st;
    getStoryDialogueUI().showDialogue({
      speaker: def.speaker,
      speakerColor: def.speakerColor,
      html: def.storyHtml,
      hint: '点击收集该站纪念星章 ▼',
      onClose: async () => {
        if (!this.playerStore) return;
        const added = await this.playerStore.collectItem({
          id: `chronicle_${def.year}`,
          name: `${def.year} · ${def.title.split('·')[1]?.trim() || '远征印记'}`,
          category: 'chronicle_stamp',
          meta: { year: def.year },
        });
        if (added) {
          const count = this.playerStore.getChronicleStampsCount();
          let grantedTicket = false;
          if (count % 2 === 0) {
            grantedTicket = await this.playerStore.grantMilestoneTicket(`expedition_${count}`, 1);
          }
          this.onCollectStarShowcase?.({
            year: def.year,
            title: def.title,
            count,
            grantedTicket,
          });
        }
      },
    });
  }

  handleClick(obj) {
    if (this.state === 'dormant') {
      this.startTrainTour();
      return true;
    }
    const idx = obj?.userData?.stationIdx;
    if (typeof idx === 'number' && this.stations[idx]) {
      const st = this.stations[idx];
      if (!st.built) this.unfoldStation(st, false);
      this.openStationStory(st);
      return true;
    }
    return false;
  }

  update(dt, activeChar) {
    this.time += dt;
    this.spinners.forEach((sp) => { sp.rotation.z += dt * 0.85; });
    this.qSprites.forEach((q, i) => { q.position.y = 2.55 + Math.sin(this.time * 2.4 + i) * 0.16; });

    if (this.portalArrow && this.state === 'dormant') {
      this.portalArrow.visible = true;
      this.portalArrow.position.y = 1.3 + Math.sin(this.time * 3.2) * 0.14;
    }

    // 站台与事件空地的 0→1 生长动画
    this.stations.forEach((st) => {
      if (st.built && st.popT < 1) {
        st.popT = Math.min(1, st.popT + dt * 2.0);
        const s = Math.max(0.001, easeOutBack(st.popT));
        st.stGrp.scale.setScalar(s);
        st.eventGroup.scale.setScalar(s);
      }
    });

    // 列车行驶（九周年展开巡礼时加速，常规漫游时悠闲巡航）
    if (this.railCurve && this.train.cars.length) {
      if (this.tourActive) {
        this.tourTime += dt;
        const targetSt = this.stations[this.tourNextIdx];
        if (targetSt) {
          this.train.u = (this.train.u + dt * 0.044) % 1;
          // 列车抵达对应站台区间时逐站触发展开！
          let diff = targetSt.u - this.train.u;
          if (diff < -0.5) diff += 1;
          if (diff <= 0.015 || diff > 0.65) {
            this.unfoldStation(targetSt, false);
            this.showTourBanner(`🚂 抵达「${targetSt.def.title}」`);
            if (targetSt.def.id === 'st_2026') {
              this.italyFlipScene?.triggerBuild?.();
              this.pitchScene?.triggerBuild?.();
            }
            this.tourNextIdx++;
          }
        } else {
          this.tourHoldTime += dt;
          if (this.tourHoldTime > 1.3) {
            this.stopTrainTour(true);
          }
        }
      } else {
        this.train.u = (this.train.u + dt * this.train.speed) % 1;
      }

      this.train.cars.forEach((car, i) => {
        const u = ((this.train.u - i * 0.0155) % 1 + 1) % 1;
        const p = this.railCurve.getPointAt(u);
        const t = this.railCurve.getTangentAt(u);
        car.position.set(p.x, 0.08, p.z);
        car.rotation.y = Math.atan2(-t.z, t.x);
      });

      this.train.puffs.forEach((pf) => {
        const k = (this.time * 0.65 + pf.userData.ph) % 1;
        pf.position.set(0.68 - k * 1.45, 1.85 + k * 1.05, 0);
        pf.scale.setScalar(0.5 + k * 1.1);
        pf.material.opacity = 0.85 * (1 - k);
      });
    }

    // 常规漫游靠近任一站台事件区时也自动温柔展开该站
    if (activeChar && !this.tourActive && this.state !== 'dormant') {
      this.stations.forEach((st) => {
        if (!st.built && Math.hypot(activeChar.position.x - st.areaX, activeChar.position.z - st.areaZ) < 6.2) {
          this.unfoldStation(st, false);
        }
      });
    }

    // 九周年列车展开期间返回流畅跟随相机
    if (this.tourActive && this.train.cars[0]) {
      const tp = this.train.cars[0].position;
      return {
        target: new THREE.Vector3(tp.x * 0.82, 0.9, tp.z * 0.82),
        pitchDeg: 43,
        yawDeg: -32,
        zoom: 0.96,
        damp: 4.5,
      };
    }

    return null;
  }
}
