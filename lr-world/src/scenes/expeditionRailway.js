// ============================================================================
// 十年远征列车 · 贴地环园铁路与逐站展开大事件场地（expeditionRailway.js）
// 核心升级：
//   1. 全程贴地波形闭合铁轨（无头顶高架桥！南侧入园路口设可爱平交道口木板与红白栏杆）
//   2. 列车站点与大事件展区空地深度融合：每个北方年份站台旁均预留独立活动草坪，
//      当前以旧大事记微缩模型占位，2026 冠军港直接衔接意大利空翻与 Brava 点球双主舞台
//   3. 保留并升级「十周年列车展开动效」：列车鸣笛驶过各站，依次生长展开站台与对应展区，
//      支持点击站点弹出故事卡片并收集十周年星章兑换抽卡券！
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
    year: '2017·08',
    title: '2017·08 始发站 · 一纸招募',
    thDeg: -162,
    stageId: 'recruit_origin',
    prop: 'compact_marker',
    speaker: '2017·08 始发站 · 一纸招募',
    speakerColor: '#D95448',
    storyHtml: '<b>2017 年 8 月</b>，董路在线上发布一纸招募，首批 2009 级中国足球小将跨城集结，十年远征正式启程！站台旁即是「一纸招募」互动展区。',
  },
  {
    id: 'st_2018_12',
    year: '2018·12',
    title: '2018·12 · 清华附中签约',
    thDeg: -138,
    stageId: 'tsinghua',
    prop: 'compact_marker',
    speaker: '2018·12 站台 · 清华附中',
    speakerColor: '#74508C',
    storyHtml: '<b>2018 年 12 月 28 日</b>，首批 8 名 2009 级小将签约入读清华附中马约翰班，踏上兼顾学业与足球的体教融合之路！',
  },
  {
    id: 'st_2018_08',
    year: '2018·08',
    title: '2018·08 · 德国广域星空杯',
    thDeg: -114,
    stageId: 'star_movement',
    prop: 'compact_marker',
    speaker: '2018·08 站台 · 德国首冠',
    speakerColor: '#28478A',
    storyHtml: '<b>2018 年 8 月</b>，2009 级远赴德国韦尼格罗德五战全胜，决赛 4:1 再胜多特蒙德梯队，拿下队史首个欧洲冠军！',
  },
  {
    id: 'st_2019',
    year: '2019',
    title: '2019 · 欧洲拉练站',
    thDeg: -102,
    prop: 'flag_only',
    speaker: '2019 站台 · 欧洲历练',
    speakerColor: '#C9704C',
    storyHtml: '<b>2019 年</b>小将们持续征战欧洲高水平青少年邀请赛，积累实战经验。',
  },
  {
    id: 'st_2020_22',
    year: '2020–22',
    title: '2020–2022 · 留白坚守站',
    thDeg: -95,
    prop: 'flag_only',
    speaker: '2020–2022 · 留白坚守',
    speakerColor: '#7A7268',
    storyHtml: '<b>2020–2022</b> 三年特殊时期依然在绿茵场日复一日打磨基本功，积蓄爆发力量。',
  },
  {
    id: 'st_2023',
    year: '2023·04',
    title: '2023·04 · 留洋启程 · 达姆 U14',
    thDeg: -88,
    prop: 'compact_marker',
    speaker: '2023·04 站台 · 达姆 U14',
    speakerColor: '#D95448',
    storyHtml: '<b>2023 年 4 月</b>，邝兆镭加盟西班牙达姆 U14，站台旁可体验红白球衣变身！',
  },
  {
    id: 'st_2024',
    year: '2024',
    title: '2024 · 荷兰 Marveld 杯',
    thDeg: -66,
    prop: 'flag_only',
    speaker: '2024 站台 · 荷兰风车',
    speakerColor: '#3B7A69',
    storyHtml: '<b>2024 年</b>荷兰 Marveld 国际杯 2:0 胜多特蒙德、1:1 战平巴萨，展现中国少年风采。',
  },
  {
    id: 'st_2025',
    year: '2025',
    title: '2025 · 逐梦西甲 · 黄潜启航',
    thDeg: -46,
    prop: 'flag_only',
    speaker: '2025 站台 · 西甲启航',
    speakerColor: '#B88435',
    storyHtml: '<b>2025 年</b>小将梯队接连登陆西班牙高水平青训体系，站台旁可体验黄潜球衣变身！',
  },
  {
    id: 'st_2026',
    year: '2026',
    title: '2026 · 小将的今年荣耀站',
    thDeg: -14,
    stageId: 'italy_flip',
    prop: 'port_terminal',
    speaker: '2026 · 小将的今年荣耀站',
    speakerColor: '#3554A8',
    storyHtml: '<b>2026 小将的今年荣耀！</b>沿时间线直通意大利空翻、Brava 点球、拉玛西亚、杭州女足、西班牙人及日本两天两冠六大事件展区！',
  },
  {
    id: 'st_2034',
    year: '2034',
    title: '2034 终点站 · 苏州成长看台',
    thDeg: 173,
    stageId: 'stadium_2034',
    prop: 'terminal_2034',
    speaker: '2034 终点站 · 苏州主场',
    speakerColor: '#C9704C',
    storyHtml: '<b>顺时针九站压轴总终点！</b>列车绕过南半环护送奖杯抵达正西 2034 杯成长看台，翻开场前立体赛历，一览七届逐梦历程！',
  },
];

export class ExpeditionRailway {
  constructor(scene, world, cx = 0, cz = -31.0, {
    playerStore = null,
    italyFlipScene = null,
    pitchScene = null,
    railwayConfig = null,
    manifestStages = null,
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

    this.railwayConfig = {
      rx: railwayConfig?.rx ?? 35.8,
      rz: railwayConfig?.rz ?? 32.2,
      wave: railwayConfig?.wave ?? 0.025,
      bedHalfWidth: railwayConfig?.bedHalfWidth ?? 1.05,
      flat: true,
      crossingDeg: railwayConfig?.crossingDeg ?? 108,
    };
    this.manifestStages = manifestStages || [];

    this.playerStore = playerStore;
    this.italyFlipScene = italyFlipScene;
    this.pitchScene = pitchScene;
    this.onCollectStarShowcase = onCollectStarShowcase;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.railCurve = null;
    this.yieldForPicker = false;
    this.train = {
      u: 0.72,
      cars: [],
      couplers: [],
      puffs: [],
      speed: 1 / 72,
      curSpeed: 1 / 72,
      dwellTimer: 0,
      dwellStationIdx: -1,
      lastDwellIdx: -1,
      seatAnchor: null,
    };
    this.ridingPlayer = null;
    this.rideBar = null;
    this.windmills = [];
    this.subPropellers = [];
    this.starOrbs = [];
    this.stations = [];
    this.clickables = [];
    this.spinners = [];
    this.qSprites = [];
    this.portalArrow = null;
    this.portalHit = null;

    // 列车十周年巡礼展开演出状态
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
    // 全程完全贴地平铺环园椭圆铁轨（bridgeY 恒为 0，绝无高架桥遮挡入口视线！）
    const { rx, rz, wave: waveAmp } = this.railwayConfig;
    const wave = 1 + waveAmp * Math.sin(3 * thRad);
    return new THREE.Vector3(rx * Math.cos(thRad) * wave, 0, rz * Math.sin(thRad) * wave);
  }

  uToAngleDeg(u) {
    const nu = ((u % 1) + 1) % 1;
    return nu * 360 - 180;
  }

  /**
   * 南门选人礼让开关：启用时，列车若位于或驶近南口平交道口则礼让停靠在道口外侧，绝不横穿画面遮挡选人
   */
  setYieldForPicker(active, { clearImmediate = false } = {}) {
    this.yieldForPicker = !!active;
    if (this.yieldForPicker && clearImmediate) {
      const cDeg = this.railwayConfig.crossingDeg ?? 108;
      const headDeg = this.uToAngleDeg(this.train.u);
      // 列车含 5 节车厢，尾端约滞后 ~22°；若车头在 [cDeg-18, cDeg+34] 则移至道口东侧安全等候位
      if (headDeg >= cDeg - 18 && headDeg <= cDeg + 34) {
        this.train.u = this.angleToU(cDeg - 26);
        this.train.curSpeed = 0;
      }
    }
  }

  isRiding() {
    return !!this.ridingPlayer;
  }

  getTrainRiderWorldPos() {
    if (!this.train.seatAnchor) return null;
    const v = new THREE.Vector3();
    this.train.seatAnchor.getWorldPosition(v);
    return v;
  }

  boardTrain(activeChar, targetStationIdx = -1) {
    if (!activeChar) return;
    if (targetStationIdx >= 0 && this.stations[targetStationIdx]) {
      this.train.u = this.stations[targetStationIdx].u;
      this.train.dwellTimer = 2.6;
      this.train.dwellStationIdx = targetStationIdx;
    }
    this.ridingPlayer = activeChar;
    sfx.trainWhistle?.();
    this.updateRideBanner();
  }

  alightTrain() {
    if (!this.ridingPlayer) return null;
    const st = this.stations[this.train.dwellStationIdx >= 0 ? this.train.dwellStationIdx : 0];
    const tp = this.getTrainPose();
    let outX = tp ? tp.pos.x * 0.86 : (st?.areaX ?? 0);
    let outZ = tp ? tp.pos.z * 0.86 : (st?.areaZ ?? -24);
    if (st && Math.hypot(tp.pos.x - st.stGrp.position.x, tp.pos.z - st.stGrp.position.z) < 5.5) {
      outX = st.areaX;
      outZ = st.areaZ;
    }
    const rider = this.ridingPlayer;
    this.ridingPlayer = null;
    this.hideRideBanner();
    sfx.pop?.(2);
    return { rider, x: outX, z: outZ };
  }

  updateRideBanner() {
    if (!this.ridingPlayer) return;
    if (!this.rideBar) {
      this.rideBar = document.createElement('div');
      this.rideBar.style.cssText = `
        position: fixed; bottom: max(76px, env(safe-area-inset-bottom, 76px)); left: 50%;
        transform: translateX(-50%); z-index: 41; display: flex; align-items: center; gap: 8px;
        flex-wrap: wrap; justify-content: center;
        background: rgba(252, 248, 238, 0.96); color: #3A322C;
        border: 2.5px solid #3A322C; border-radius: 999px; padding: 7px 14px;
        font-family: ${FONT}; font-size: 13px; box-shadow: 0 4px 0 #3A322C, 0 10px 24px rgba(0,0,0,0.18);
      `;
      this.rideText = document.createElement('span');
      const nextBtn = document.createElement('button');
      nextBtn.textContent = '⏭ 发车去下一站';
      nextBtn.style.cssText = `border:1.5px solid #3A322C;background:#F2C866;color:#3A322C;border-radius:999px;padding:4px 11px;font-family:${FONT};font-size:12px;cursor:pointer;`;
      nextBtn.onclick = (e) => {
        e.stopPropagation();
        this.train.dwellTimer = 0;
        this.train.lastDwellIdx = this.train.dwellStationIdx;
        sfx.trainWhistle?.();
      };
      const tourBtn = document.createElement('button');
      tourBtn.textContent = '✨ 十周年全线巡礼';
      tourBtn.style.cssText = `border:1.5px solid #3A322C;background:#3554A8;color:#FFFDF8;border-radius:999px;padding:4px 11px;font-family:${FONT};font-size:12px;cursor:pointer;`;
      tourBtn.onclick = (e) => {
        e.stopPropagation();
        this.startTrainTour();
      };
      const exitBtn = document.createElement('button');
      exitBtn.textContent = '🚶 下车探索该站';
      exitBtn.style.cssText = `border:1.5px solid #3A322C;background:#E0675A;color:#FFFDF8;border-radius:999px;padding:4px 11px;font-family:${FONT};font-size:12px;cursor:pointer;`;
      exitBtn.onclick = (e) => {
        e.stopPropagation();
        const res = this.alightTrain();
        if (res?.rider) {
          res.rider.setPosition(res.x, res.z);
        }
      };
      this.rideBar.addEventListener('pointerdown', (e) => e.stopPropagation());
      this.rideBar.append(this.rideText, nextBtn, tourBtn, exitBtn);
      document.body.appendChild(this.rideBar);
    }
    const pose = this.getTrainPose();
    const isStopped = this.train.dwellTimer > 0.05 && this.train.dwellStationIdx >= 0;
    const stName = this.stations[this.train.dwellStationIdx]?.def?.title || pose?.title || '十年远征列车';
    this.rideText.innerHTML = isStopped
      ? `🚉 已停靠 <b>${stName}</b> · 拖动画面自由环顾 · 按 <b>F</b> 下车`
      : `🚂 驶向 <b>${pose?.title || '下一站'}</b> · 拖动画面自由环顾 · 按 <b>F</b> 下车`;
    this.rideBar.style.display = 'flex';
  }

  setTrainToAngle(thDeg) {
    this.train.u = this.angleToU(thDeg);
    this.train.dwellTimer = 0;
  }

  getNearestStation(pos, maxDist = 7.5) {
    if (!pos || !this.stations.length) return null;
    let best = null;
    let bestD = maxDist;
    this.stations.forEach((st, idx) => {
      const d = Math.hypot(pos.x - st.stGrp.position.x, pos.z - st.stGrp.position.z);
      if (d < bestD) { bestD = d; best = { st, idx, dist: d }; }
    });
    return best;
  }

  getAlightTarget() {
    const tp = this.getTrainPose();
    let bestIdx = this.train.dwellStationIdx >= 0 ? this.train.dwellStationIdx : 0;
    if (tp?.pos) {
      let bestD = Infinity;
      this.stations.forEach((st, idx) => {
        const d = Math.hypot(tp.pos.x - st.stGrp.position.x, tp.pos.z - st.stGrp.position.z);
        if (d < bestD) { bestD = d; bestIdx = idx; }
      });
    }
    const st = this.stations[bestIdx];
    return { st, idx: bestIdx, x: st?.areaX ?? 0, z: st?.areaZ ?? -24, stageId: st?.def?.stageId || null };
  }

  hideRideBanner() {
    if (this.rideBar) this.rideBar.style.display = 'none';
  }

  getTrainPose() {
    if (!this.railCurve || !this.train.cars.length) return null;
    const u = ((this.train.u % 1) + 1) % 1;
    const pos = this.railCurve.getPointAt(u);
    const tangent = this.railCurve.getTangentAt(u).normalize();
    let nearest = null;
    let bestD = Infinity;
    for (const st of this.stations) {
      let d = Math.abs(st.u - u);
      if (d > 0.5) d = 1 - d;
      if (d < bestD) { bestD = d; nearest = st; }
    }
    return {
      pos: pos.clone(),
      tangent,
      u,
      title: nearest?.def?.title || '十年远征列车',
      year: nearest?.def?.year || '',
    };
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

    // 1. 碎石路基色带（全程完全贴地，宽由 manifest.railway.bedHalfWidth 控制）
    const pos = [], idx = [];
    const halfW = this.railwayConfig.bedHalfWidth ?? 1.05;
    for (let i = 0; i < sp.length; i++) {
      const a = sp[(i - 1 + sp.length) % sp.length];
      const b = sp[(i + 1) % sp.length];
      let tx = b.x - a.x, tz = b.z - a.z;
      const len = Math.hypot(tx, tz) || 1;
      tx /= len; tz /= len;
      const nx = -tz, nz = tx;
      const py = sp[i].y + 0.008;
      pos.push(
        sp[i].x + nx * halfW, py, sp[i].z + nz * halfW,
        sp[i].x - nx * halfW, py, sp[i].z - nz * halfW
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

    // 2. 双条平滑钢轨（紧贴桥面与路基 y + 0.14）
    const railMat = clayMat(0x9C9086, 0.65, 0.15);
    [-0.42, 0.42].forEach((off) => {
      const railPts = [];
      for (let i = 0; i < 360; i++) {
        const u = i / 360;
        const p = this.railCurve.getPointAt(u);
        const t = this.railCurve.getTangentAt(u);
        railPts.push(new THREE.Vector3(p.x - t.z * off, p.y + 0.14, p.z + t.x * off));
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
      dummy.position.set(p.x, p.y + 0.055, p.z);
      dummy.rotation.set(0, Math.atan2(-t.z, t.x) + Math.PI / 2, 0);
      dummy.updateMatrix();
      ties.setMatrixAt(i, dummy.matrix);
    }
    ties.instanceMatrix.needsUpdate = true;
    ties.frustumCulled = false;
    this.root.add(ties);

    // 4. 南口入园大道交叉处：完全贴地（高 <= 0.08u）的手绘木板平交道口 + 两侧低矮警示桩（绝不立高杆/拱门挡镜头！）
    const crossCenterDeg = this.railwayConfig.crossingDeg ?? 108;
    const crossU = this.angleToU(crossCenterDeg);
    const crossP = this.railCurve.getPointAt(crossU);
    const crossT = this.railCurve.getTangentAt(crossU).normalize();
    const crossYaw = Math.atan2(-crossT.z, crossT.x);
    const crossingGrp = new THREE.Group();
    crossingGrp.position.set(crossP.x, 0, crossP.z);
    crossingGrp.rotation.y = crossYaw;

    // 7 条紧贴铁轨平铺的暖色木板（总高度 0.065u <= 0.08u，与入园大道齐平过渡）
    const plankMatA = clayMat(0xD8B486, 0.88);
    const plankMatB = clayMat(0xC9A172, 0.88);
    const plankW = 5.4;
    for (let pi = -3; pi <= 3; pi++) {
      const plank = new THREE.Mesh(
        roundedBoxGeo(plankW, 0.055, 0.30, 0.018),
        pi % 2 === 0 ? plankMatA : plankMatB
      );
      plank.position.set(0, 0.036, pi * 0.33);
      crossingGrp.add(plank);
    }
    // 两侧低矮圆头警示木桩（高度仅 0.44u，且退至道口左右边缘外，0 视线遮挡）
    const bollardGeo = new THREE.CylinderGeometry(0.085, 0.105, 0.40, 10);
    const stripeGeo = new THREE.CylinderGeometry(0.092, 0.092, 0.10, 10);
    const capGeo = new THREE.SphereGeometry(0.09, 10, 8);
    const creamMat = clayMat(0xFAF3E6, 0.84);
    const coralMat = clayMat(0xE0675A, 0.82);
    const goldMat = clayMat(0xF2C866, 0.78);
    [[-3.15, -1.35], [3.15, -1.35], [-3.15, 1.35], [3.15, 1.35]].forEach(([bx, bz]) => {
      const post = new THREE.Mesh(bollardGeo, creamMat);
      post.position.set(bx, 0.20, bz);
      const band = new THREE.Mesh(stripeGeo, coralMat);
      band.position.set(bx, 0.28, bz);
      const cap = new THREE.Mesh(capGeo, goldMat);
      cap.position.set(bx, 0.41, bz);
      crossingGrp.add(post, band, cap);
    });
    this.root.add(crossingGrp);
  }

  buildTrain() {
    this.train.couplers = [];
    const loco = new THREE.Group();
    loco.rotation.order = 'YZX';
    const chassis = new THREE.Mesh(roundedBoxGeo(2.35, 0.34, 1.12, 0.10), clayMat(0x2C3E70, 0.84));
    chassis.position.y = 0.34;
    const cowcatcher = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.52, 4), clayMat(0xC94D40, 0.84));
    cowcatcher.rotation.set(0, Math.PI / 4, -Math.PI / 2);
    cowcatcher.position.set(1.25, 0.28, 0);
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.38, 18), clayMat(0xE0675A, 0.82));
    boiler.rotation.z = Math.PI / 2;
    boiler.position.set(0.32, 0.92, 0);
    const boilerBand = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 8, 22), clayMat(0xF2C866, 0.72));
    boilerBand.rotation.y = Math.PI / 2;
    boilerBand.position.set(0.55, 0.92, 0);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), new THREE.MeshStandardMaterial({ color: 0xFFF2C8, emissive: 0xF5D27A, emissiveIntensity: 0.65, roughness: 0.5 }));
    lamp.position.set(1.06, 0.92, 0);
    const cab = new THREE.Mesh(roundedBoxGeo(0.92, 1.06, 1.08, 0.12), clayMat(0xE0675A, 0.82));
    cab.position.set(-0.66, 1.02, 0);
    const roof = new THREE.Mesh(roundedBoxGeo(1.12, 0.15, 1.24, 0.05), clayMat(0xFAF3E6, 0.84));
    roof.position.set(-0.66, 1.62, 0);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.55, 12), clayMat(0x3A322C, 0.84));
    stack.position.set(0.72, 1.48, 0);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), clayMat(0xF2C866, 0.70));
    bell.position.set(0.18, 1.44, 0);
    loco.add(chassis, cowcatcher, boiler, boilerBand, lamp, cab, roof, stack, bell);

    [-0.74, 0, 0.74].forEach((wx) => {
      [-0.56, 0.56].forEach((wz) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.11, 14), clayMat(0x3A322C, 0.82));
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.22, wz);
        loco.add(w);
      });
    });

    const driver = makeMiniCritter('bear', 0x3554A8, 0.56);
    driver.position.set(-0.64, 0.98, 0);
    driver.rotation.y = Math.PI / 2;
    loco.add(driver);

    const puffGeo = new THREE.SphereGeometry(0.24, 10, 8);
    for (let i = 0; i < 4; i++) {
      const pf = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.85 }));
      pf.userData.ph = i / 4;
      loco.add(pf);
      this.train.puffs.push(pf);
    }

    const locoHit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.9, 1.3), new THREE.MeshBasicMaterial({ visible: false }));
    locoHit.position.y = 0.9;
    locoHit.userData.trainRideHit = true;
    loco.add(locoHit);
    this.clickables.push(locoHit);

    this.root.add(loco);
    this.train.cars.push(loco);

    // 4 节开放式绘本观光乘客车厢（带蓬顶、支柱、真实座椅区域，车厢间用褶皱风琴连廊衔接！）
    const carCols = [0xF2C866, 0x9DC3E0, 0x7FB7A8, 0xF2B6C6];
    for (let i = 0; i < 4; i++) {
      const car = new THREE.Group();
      car.rotation.order = 'YZX';
      const base = new THREE.Mesh(roundedBoxGeo(1.88, 0.26, 1.04, 0.08), clayMat(0x2C3E70, 0.84));
      base.position.y = 0.28;
      const sideTrim = new THREE.Mesh(roundedBoxGeo(1.82, 0.30, 1.00, 0.08), clayMat(carCols[i], 0.83));
      sideTrim.position.y = 0.54;
      // 前后木质乘客长椅
      const seatA = new THREE.Mesh(roundedBoxGeo(0.44, 0.14, 0.80, 0.04), clayMat(0xC99A6B, 0.85));
      seatA.position.set(-0.42, 0.68, 0);
      const seatB = seatA.clone();
      seatB.position.x = 0.42;
      // 四角立柱 + 游乐园遮阳雨棚顶
      [[-0.78, -0.44], [0.78, -0.44], [-0.78, 0.44], [0.78, 0.44]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.90, 8), clayMat(0xFAF3E6, 0.84));
        post.position.set(px, 1.04, pz);
        car.add(post);
      });
      const canopy = new THREE.Mesh(roundedBoxGeo(1.88, 0.12, 1.12, 0.06), clayMat(i % 2 ? 0xFAF3E6 : carCols[i], 0.82));
      canopy.position.y = 1.50;
      car.add(base, sideTrim, seatA, seatB, canopy);

      [-0.58, 0.58].forEach((wx) => {
        [-0.52, 0.52].forEach((wz) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 12), clayMat(0x3A322C, 0.82));
          w.rotation.x = Math.PI / 2;
          w.position.set(wx, 0.18, wz);
          car.add(w);
        });
      });

      if (i === 0) {
        // 第1节乘客观光车厢：预留专属乘车座位点，玩家上车后直接坐入车厢挥手观景！
        const anchor = new THREE.Object3D();
        anchor.position.set(0.32, 0.55, 0);
        car.add(anchor);
        this.train.seatAnchor = anchor;
        const cup = makeMiniTrophy(0.88);
        cup.position.set(-0.48, 0.72, 0);
        car.add(cup);
      } else {
        const p1 = makeMiniCritter(i % 2 ? 'rabbit' : 'bear', i === 1 ? 0xE0675A : 0x3554A8, 0.48);
        p1.position.set(-0.42, 0.66, 0);
        p1.rotation.y = Math.PI / 2;
        const p2 = makeMiniCritter(i % 2 ? 'cat' : 'lion', 0x7FB7A8, 0.48);
        p2.position.set(0.42, 0.66, 0);
        p2.rotation.y = Math.PI / 2;
        car.add(p1, p2);
      }

      const carHit = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.7, 1.2), new THREE.MeshBasicMaterial({ visible: false }));
      carHit.position.y = 0.85;
      carHit.userData.trainRideHit = true;
      car.add(carHit);
      this.clickables.push(carHit);

      this.root.add(car);
      this.train.cars.push(car);
    }

    // 车厢之间实心贯通风琴连廊 + 底盘通道板 + 双侧金属缓冲拉杆（彻底消除积木分离感！）
    for (let k = 0; k < this.train.cars.length - 1; k++) {
      const linkGrp = new THREE.Group();
      // 三道风琴褶皱贯通道
      [-0.24, 0, 0.24].forEach((ox) => {
        const rib = new THREE.Mesh(roundedBoxGeo(0.24, 0.68, 0.86, 0.06), clayMat(0x3F3934, 0.86));
        rib.position.set(ox, 0.68, 0);
        linkGrp.add(rib);
      });
      const deckBridge = new THREE.Mesh(roundedBoxGeo(1.08, 0.16, 0.92, 0.04), clayMat(0x2C3E70, 0.84));
      deckBridge.position.y = 0.28;
      [-0.28, 0.28].forEach((oz) => {
        const drawbar = new THREE.Mesh(roundedBoxGeo(1.16, 0.10, 0.12, 0.03), clayMat(0xE8C664, 0.72));
        drawbar.position.set(0, 0.28, oz);
        linkGrp.add(drawbar);
      });
      linkGrp.add(deckBridge);
      this.root.add(linkGrp);
      this.train.couplers.push(linkGrp);
    }
  }

  buildStations() {
    const majorIds = new Set(['st_2017', 'st_2018_12', 'st_2018_08', 'st_2023', 'st_2024', 'st_2025', 'st_2026', 'st_2034']);
    const stationAccentCols = [0xD95448, 0x74508C, 0x28478A, 0xC9704C, 0x7A7268, 0xD95448, 0x3B7A69, 0xC8922A, 0x3554A8, 0xC9704C];

    STATION_DEFS.forEach((def, idx) => {
      const u = this.angleToU(def.thDeg);
      const p = this.railCurve.getPointAt(u);
      const t = this.railCurve.getTangentAt(u);
      const inward = new THREE.Vector3(-p.x, 0, -p.z).normalize();
      const accent = stationAccentCols[idx % stationAccentCols.length];

      // 绘本火车站建筑主体（高台+安全线+台阶+striped雨棚+候车长椅+车站名牌+上车呼唤牌）
      const stGrp = new THREE.Group();
      stGrp.position.set(p.x + inward.x * 2.3, 0, p.z + inward.z * 2.3);
      stGrp.rotation.y = Math.atan2(-t.z, t.x);

      const isTerminal = def.prop === 'port_terminal' || def.prop === 'terminal_2034';
      const isMajor = majorIds.has(def.id);
      const platLen = isTerminal ? 5.6 : isMajor ? 4.4 : 3.2;

      const deck = new THREE.Mesh(roundedBoxGeo(platLen, 0.36, 1.75, 0.08), clayMat(0xFAF3E6, 0.86));
      deck.position.y = 0.18;
      // 靠铁轨一侧黄色安全停靠线
      const safetyLine = new THREE.Mesh(roundedBoxGeo(platLen - 0.14, 0.04, 0.14, 0.02), clayMat(0xF2C866, 0.80));
      safetyLine.position.set(0, 0.37, -0.72);
      // 站台内侧迎宾台阶（通向各自展区）
      const step = new THREE.Mesh(roundedBoxGeo(1.85, 0.16, 0.44, 0.04), clayMat(0xE8D8BA, 0.88));
      step.position.set(0, 0.08, 0.96);
      stGrp.add(deck, safetyLine, step);

      if (isMajor) {
        // 四根木柱 + 彩条斜顶候车雨棚 + 暖灯
        const roofW = platLen * 0.68;
        const roofCol = isTerminal ? 0xE0675A : accent;
        [[-roofW * 0.42, -0.46], [roofW * 0.42, -0.46], [-roofW * 0.42, 0.46], [roofW * 0.42, 0.46]].forEach(([px, pz]) => {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 1.68, 8), clayMat(0x8C6B52, 0.86));
          post.position.set(px, 1.18, pz);
          stGrp.add(post);
        });
        const canopy = new THREE.Mesh(roundedBoxGeo(roofW, 0.18, 1.48, 0.06), clayMat(roofCol, 0.82));
        canopy.position.set(0, 2.08, 0);
        const canopyTrim = new THREE.Mesh(roundedBoxGeo(roofW + 0.12, 0.10, 1.56, 0.03), clayMat(0xFAF3E6, 0.84));
        canopyTrim.position.set(0, 1.98, 0);
        const lamp = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 10, 8),
          new THREE.MeshStandardMaterial({ color: 0xFFF2C8, emissive: 0xF5D27A, emissiveIntensity: 0.65, roughness: 0.5 })
        );
        lamp.position.set(0, 1.82, 0);
        stGrp.add(canopy, canopyTrim, lamp);

        // 站台候车长椅
        const bench = new THREE.Mesh(roundedBoxGeo(1.15, 0.26, 0.42, 0.05), clayMat(0xC99A6B, 0.86));
        bench.position.set(0.15, 0.48, 0.34);
        stGrp.add(bench);

        // 交互式「🚂 乘车/停靠」提示牌（点击直接呼叫或登上列车！）
        const rideSign = makeSignBoard(['🚂 乘车站台', '点此上车/游览'], {
          w: 1.35, h: 0.56, postH: 0.48, bg: '#FFF8E2', border: '#E0675A', fg: '#C94D40', fs: 24, fs2: 18,
        });
        rideSign.position.set(-platLen * 0.34, 0.36, 0.48);
        const rideHit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.1), new THREE.MeshBasicMaterial({ visible: false }));
        rideHit.position.set(-platLen * 0.34, 0.9, 0.48);
        rideHit.userData.rideStationIdx = idx;
        stGrp.add(rideSign, rideHit);
        this.clickables.push(rideHit);
      }

      const sb = makeSignBoard([def.year, def.title.split('·')[1]?.trim() || '远征站'], {
        w: 1.95, h: 0.74, postH: 0.74, border: def.speakerColor || '#3554A8',
        fg: def.speakerColor || '#2C3E70', fs: 32, fs2: 20,
      });
      sb.position.set(platLen * 0.34, 0.36, 0.42);
      stGrp.add(sb);

      const master = makeMiniCritter(idx % 2 ? 'bear' : 'greybear', accent, 0.52);
      master.position.set(-platLen * 0.16, 0.36, -0.18);
      stGrp.add(master);

      // 站台内侧事件展区锚点（2024 荷兰风车战绩 + 2025 黄潜潜水艇优先对齐 bookManifest 坐标）
      const inwardDist = def.id === 'st_2024' ? 6.2 : (def.id === 'st_2025' ? 6.0 : 5.2);
      const linkedManifestStage = def.id === 'st_2024'
        ? this.manifestStages.find((s) => s.id === 'holland_2024')
        : (def.id === 'st_2025' ? this.manifestStages.find((s) => s.id === 'villarreal_2025') : null);
      const areaX = linkedManifestStage ? linkedManifestStage.x : (p.x + inward.x * inwardDist);
      const areaZ = linkedManifestStage ? linkedManifestStage.z : (p.z + inward.z * inwardDist);
      const eventGroup = new THREE.Group();
      eventGroup.position.set(areaX, 0, areaZ);
      eventGroup.rotation.y = linkedManifestStage
        ? THREE.MathUtils.degToRad(-(linkedManifestStage.rotDeg || 0))
        : ((def.id === 'st_2024' || def.id === 'st_2025')
          ? Math.atan2(inward.x, inward.z)
          : Math.atan2(-inward.x, -inward.z));
      const clearingPad = null;

      if (def.id === 'st_2024' || def.id === 'st_2025') {
        if (!this.dioramaStages) this.dioramaStages = new Map();
        const stageKey = def.id === 'st_2024' ? 'holland_2024' : 'villarreal_2025';
        const proxy = {
          root: eventGroup,
          cx: areaX,
          cz: areaZ,
          rotY: eventGroup.rotation.y,
          scale: 1.0,
          setTransform({ x, z, rotDeg, scale }) {
            if (x !== undefined) { this.cx = x; eventGroup.position.x = x; }
            if (z !== undefined) { this.cz = z; eventGroup.position.z = z; }
            if (rotDeg !== undefined) { this.rotY = THREE.MathUtils.degToRad(-rotDeg); eventGroup.rotation.y = this.rotY; }
            if (scale !== undefined) { this.scale = scale; eventGroup.scale.setScalar(scale); }
          },
        };
        this.dioramaStages.set(stageKey, proxy);
      }

      if (def.id === 'st_2024') {
        // 2024 荷兰 Marveld 杯 · 可旋转红砖风车 + 郁金香花槽 + 2:0 多特 / 1:1 巴萨 战绩板
        const mound = new THREE.Mesh(roundedBoxGeo(4.8, 0.16, 3.6, 0.10), clayMat(0x8FBA7C, 0.88));
        mound.position.y = 0.08;
        const millBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.72, 1.85, 12), clayMat(0xC9704C, 0.85));
        millBody.position.set(-1.05, 1.04, -0.5);
        const millRoof = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.56, 12), clayMat(0x2E4368, 0.84));
        millRoof.position.set(-1.05, 2.20, -0.5);
        const sails = new THREE.Group();
        sails.position.set(-1.05, 1.82, 0.08);
        for (let b = 0; b < 4; b++) {
          const arm = new THREE.Group();
          arm.rotation.z = (b * Math.PI) / 2;
          const spar = new THREE.Mesh(roundedBoxGeo(0.08, 1.15, 0.04, 0.01), clayMat(0xFAF3E6, 0.84));
          spar.position.y = 0.58;
          const sail = new THREE.Mesh(roundedBoxGeo(0.28, 0.78, 0.02, 0.01), clayMat(0xF6D988, 0.82));
          sail.position.set(0.14, 0.70, 0.02);
          arm.add(spar, sail);
          sails.add(arm);
        }
        this.windmills.push(sails);

        const board = makeSignBoard(['2024 荷兰 Marveld 杯', '2:0 胜多特 · 1:1 平巴萨'], {
          w: 2.35, h: 0.92, postH: 0.55, border: '#3B7A69', fg: '#2C5C4F', fs: 28, fs2: 20,
        });
        board.position.set(0.95, 0.16, -0.25);
        const mascot = makeMiniCritter('cat', 0xE0675A, 0.58);
        mascot.position.set(0.95, 0.16, 0.82);
        // 精致风车门窗与郁金香花槽细节
        const millDoor = new THREE.Mesh(roundedBoxGeo(0.38, 0.58, 0.10, 0.04), clayMat(0x5E3E2A, 0.85));
        millDoor.position.set(-1.05, 0.45, 0.16);
        const millWin = new THREE.Mesh(roundedBoxGeo(0.28, 0.28, 0.08, 0.03), clayMat(0xFFF6DC, 0.72));
        millWin.position.set(-1.05, 1.24, 0.08);
        const tulipBed = new THREE.Group();
        const tulipCols = [0xE0675A, 0xF2C866, 0xE89BB5, 0xF08C4B];
        for (let ti = 0; ti < 6; ti++) {
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 6), clayMat(0x5F8D54, 0.85));
          stem.position.set(-1.9 + ti * 0.28, 0.30, 1.18);
          const bud = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), clayMat(tulipCols[ti % tulipCols.length], 0.75));
          bud.position.set(-1.9 + ti * 0.28, 0.46, 1.18);
          tulipBed.add(stem, bud);
        }
        eventGroup.add(mound, millBody, millRoof, millDoor, millWin, tulipBed, sails, board, mascot);
      } else if (def.id === 'st_2025') {
        // 2025 比利亚雷亚尔 · 黄色潜水艇 + 铜色舷窗/浪花圈/潜望镜螺旋桨 + 西甲 #9 公告牌
        const base = new THREE.Mesh(roundedBoxGeo(4.8, 0.16, 3.6, 0.10), clayMat(0x9DC3E0, 0.86));
        base.position.y = 0.08;
        const subHull = new THREE.Mesh(new THREE.CapsuleGeometry(0.56, 1.35, 8, 16), clayMat(0xFAD542, 0.80));
        subHull.rotation.z = Math.PI / 2;
        subHull.position.set(-0.35, 0.78, -0.2);
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 0.65, 12), clayMat(0x2A5290, 0.82));
        tower.position.set(-0.35, 1.42, -0.2);
        const periscope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8), clayMat(0xFAF3E6, 0.80));
        periscope.position.set(-0.35, 1.92, -0.2);
        const scopeHead = new THREE.Mesh(roundedBoxGeo(0.22, 0.12, 0.12, 0.03), clayMat(0x2A5290, 0.78));
        scopeHead.position.set(-0.26, 2.18, -0.2);
        // 3 枚两侧铜框圆形舷窗 + 水面浪花环
        const portholes = new THREE.Group();
        [-0.82, -0.35, 0.12].forEach((px) => {
          [-0.55, 0.55].forEach((pz) => {
            const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), clayMat(0xC99A48, 0.55));
            rim.rotation.x = Math.PI / 2;
            rim.position.set(px, 0.80, -0.2 + pz);
            const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.08, 12), clayMat(0xBCE4FA, 0.25));
            glass.rotation.x = Math.PI / 2;
            glass.position.set(px, 0.80, -0.2 + pz);
            portholes.add(rim, glass);
          });
        });
        const wakeRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.055, 8, 28), clayMat(0xEDF7FF, 0.75));
        wakeRing.rotation.x = Math.PI / 2;
        wakeRing.scale.set(1.25, 0.75, 1);
        wakeRing.position.set(-0.35, 0.19, -0.2);
        const prop = new THREE.Group();
        prop.position.set(-1.38, 0.78, -0.2);
        for (let k = 0; k < 3; k++) {
          const blade = new THREE.Mesh(roundedBoxGeo(0.05, 0.42, 0.14, 0.02), clayMat(0xE0675A, 0.82));
          blade.rotation.x = (k * Math.PI * 2) / 3;
          prop.add(blade);
        }
        this.subPropellers.push(prop);
        const board = makeSignBoard(['2025 · 黄潜启航', '刘凯源签约比利亚雷亚尔 #9'], {
          w: 2.35, h: 0.90, postH: 0.50, border: '#2A5290', fg: '#2A5290', fs: 28, fs2: 19,
        });
        board.position.set(1.25, 0.16, 0.45);
        eventGroup.add(base, subHull, tower, periscope, scopeHead, portholes, wakeRing, prop, board);
      } else if (def.prop === 'flag_only') {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.75, 8), clayMat(0xB89368, 0.86));
        pole.position.set(0, 0.88, 0);
        const pennant = makeFlagMesh('cn', 0.68, 0.36);
        pennant.position.set(0.36, 1.52, 0);
        eventGroup.add(pole, pennant);
      } else if (def.prop === 'port_terminal') {
        const gateBoard = makeSignBoard(['2026 小将的今年荣耀', '右侧六大事件 · 沿南环赴 2034 →'], {
          w: 2.35, h: 0.84, postH: 0.58, border: '#3554A8', fs: 28, fs2: 20,
        });
        gateBoard.position.set(0, 0, -0.4);
        eventGroup.add(gateBoard);
      } else if (def.prop === 'terminal_2034') {
        const trophy = makeMiniTrophy(1.05);
        trophy.position.set(-0.9, 0.36, 0);
        const endBoard = makeSignBoard(['2034 终点站', '苏州成长看台 · 压轴主场'], {
          w: 2.1, h: 0.78, postH: 0.55, border: '#C9704C', fg: '#A34832', fs: 34, fs2: 20,
        });
        endBoard.position.set(0.55, 0, -0.35);
        eventGroup.add(trophy, endBoard);
      }

      // 站台旁悬浮闪光收集星星图标（提示玩家交互收集十周年星章兑换抽卡券！）
      if (isMajor) {
        const orb = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.24, 0),
          new THREE.MeshStandardMaterial({ color: 0xFFD84D, emissive: 0xF59E0B, emissiveIntensity: 0.52, roughness: 0.35 })
        );
        orb.position.set(0, 2.55, 0);
        stGrp.add(orb);
        this.starOrbs.push({ orb, year: def.year, idx });
      }

      // 默认展开站台与基础设施（避免整片空旷，保证远近都有精致火车站可看可坐！）
      eventGroup.visible = true;
      eventGroup.scale.setScalar(1);
      stGrp.visible = true;
      stGrp.scale.setScalar(1);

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
        isMajor,
        areaX,
        areaZ,
        stGrp,
        eventGroup,
        clearingPad,
        built: true,
        popT: 1,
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

  handleClick(obj, activeChar = null) {
    if (this.state === 'dormant') {
      this.state = 'ready';
    }
    if (obj?.userData?.trainRideHit) {
      if (this.ridingPlayer) {
        const res = this.alightTrain();
        if (res?.rider) res.rider.setPosition(res.x, res.z);
      } else {
        this.boardTrain(activeChar);
      }
      return true;
    }
    const rideIdx = obj?.userData?.rideStationIdx;
    if (typeof rideIdx === 'number' && this.stations[rideIdx]) {
      this.boardTrain(activeChar, rideIdx);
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
    this.windmills.forEach((w) => { w.rotation.z -= dt * 1.45; });
    this.subPropellers.forEach((p) => { p.rotation.x += dt * 4.5; });
    this.qSprites.forEach((q, i) => { q.position.y = 2.55 + Math.sin(this.time * 2.4 + i) * 0.16; });

    // 未收集星章的漂浮金星提示
    const inv = this.playerStore?.profile?.inventory || [];
    this.starOrbs.forEach((so, k) => {
      const has = inv.some((it) => it.id === `chronicle_${so.year}`);
      so.orb.visible = !has;
      if (so.orb.visible) {
        so.orb.rotation.y += dt * 2.4;
        so.orb.position.y = 2.55 + Math.sin(this.time * 3.0 + k) * 0.14;
      }
    });

    if (this.portalArrow) this.portalArrow.visible = false;

    // 站台与事件空地的 0→1 生长动画
    this.stations.forEach((st) => {
      if (st.built && st.popT < 1) {
        st.popT = Math.min(1, st.popT + dt * 2.0);
        const s = Math.max(0.001, easeOutBack(st.popT));
        st.stGrp.scale.setScalar(s);
        st.eventGroup.scale.setScalar(s);
      }
    });

    // 列车行驶（支持站台自动减速停靠 + 乘客上下车 + 十周年全线巡礼）
    if (this.railCurve && this.train.cars.length) {
      if (this.tourActive) {
        this.tourTime += dt;
        const targetSt = this.stations[this.tourNextIdx];
        if (targetSt) {
          this.train.u = (this.train.u + dt * 0.044) % 1;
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
        // 南门选人礼让：列车驶近南口平交道口时自动减速停靠在道口外礼让，绝不横穿遮挡
        const cDeg = this.railwayConfig.crossingDeg ?? 108;
        const headDeg = this.uToAngleDeg(this.train.u);
        const shouldYieldAtCrossing = this.yieldForPicker && headDeg >= cDeg - 26 && headDeg <= cDeg - 12;

        // 站点停靠检测与加减速
        if (shouldYieldAtCrossing) {
          this.train.curSpeed = THREE.MathUtils.lerp(this.train.curSpeed, 0, Math.min(1, dt * 8));
        } else if (this.train.dwellTimer > 0) {
          this.train.dwellTimer = Math.max(0, this.train.dwellTimer - dt);
          this.train.curSpeed = THREE.MathUtils.lerp(this.train.curSpeed, 0, Math.min(1, dt * 8));
        } else {
          this.train.curSpeed = THREE.MathUtils.lerp(this.train.curSpeed, this.train.speed, Math.min(1, dt * 3));
          for (const st of this.stations) {
            if (!st.isMajor || st.idx === this.train.lastDwellIdx) continue;
            let d = Math.abs(st.u - this.train.u);
            if (d > 0.5) d = 1 - d;
            if (d < 0.005) {
              this.train.dwellTimer = 3.0;
              this.train.dwellStationIdx = st.idx;
              this.train.lastDwellIdx = st.idx;
              break;
            }
          }
        }
        this.train.u = (this.train.u + dt * this.train.curSpeed) % 1;
      }

      if (this.ridingPlayer) this.updateRideBanner();

      // 定位各节车厢（贴合跨线桥起伏坡度 y & pitch）
      const carFrontPts = [];
      const carRearPts = [];
      this.train.cars.forEach((car, i) => {
        const u = ((this.train.u - i * 0.0155) % 1 + 1) % 1;
        const p = this.railCurve.getPointAt(u);
        const t = this.railCurve.getTangentAt(u).normalize();
        car.position.set(p.x, p.y + 0.08, p.z);
        car.rotation.y = Math.atan2(-t.z, t.x);
        car.rotation.z = Math.asin(THREE.MathUtils.clamp(t.y, -0.5, 0.5));
        const halfL = i === 0 ? 1.15 : 0.94;
        carFrontPts.push(p.clone().addScaledVector(t, halfL));
        carRearPts.push(p.clone().addScaledVector(t, -halfL));
      });

      // 动态更新车厢间的褶皱风琴连廊与拉杆（按真实车距自适应拉伸，无缝连接）
      this.train.couplers.forEach((link, k) => {
        const a = carRearPts[k];
        const b = carFrontPts[k + 1];
        if (!a || !b) return;
        const gap = a.distanceTo(b);
        link.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + 0.04, (a.z + b.z) * 0.5);
        link.rotation.y = Math.atan2(-(a.z - b.z), a.x - b.x);
        link.scale.set(Math.max(1.0, gap / 0.85), 1, 1);
      });

      const movingRatio = this.train.dwellTimer > 0.05 ? 0.35 : 1.0;
      this.train.puffs.forEach((pf) => {
        const k = (this.time * 0.65 * movingRatio + pf.userData.ph) % 1;
        pf.position.set(0.72 - k * 1.45, 1.88 + k * 1.05, 0);
        pf.scale.setScalar(0.45 + k * 1.05);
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

    // 十周年列车展开期间返回流畅跟随相机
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
