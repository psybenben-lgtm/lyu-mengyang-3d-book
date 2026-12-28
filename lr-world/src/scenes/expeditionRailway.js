// ============================================================================
// 十年远征列车 · 贴地环园铁路与外环 16 站大事件（expeditionRailway.js）
// 核心升级：
//   1. 全程贴地波形闭合铁轨（无高架桥！南门 108° + 军工码头 46° 双贴地木板平交道口）
//   2. 外环 16 座顺时针站点（5 大站 + 11 轻站）均落于铁轨外侧，正面朝向园内，绝不穿内区
//   3. 5 座大站参考图 1 车站精致细节：暖砖红双层斜顶雨棚、扇贝檐、立体年份牌、复古圆钟、
//      出发铜铃、行李箱与盆栽、随风实时摆动的彩色三角拉绳彩旗、10 号绿杆暖光路灯
//   4. 100% 保留原有精美小火车模型与 2024 风车 / 2025 黄潜微缩展区联动
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignTex, makeSignBoard,
  makeCrayonPadSprite, makePortalArrow, makeMiniCritter, makeMiniTrophy,
  makeFlagMesh, easeOutBack,
} from './clayHelpers.js';
import { canvasTexture, FONT } from '../textures.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

const STATION_DEFS = [
  {
    id: 'st_01', num: '01', year: '2017·08', title: '2017·08 一纸招募 · 始发大站',
    thDeg: 133, stageId: 'recruit_origin', prop: 'origin_2017', tier: 'major',
    speaker: '01 始发大站 · 2017·08 一纸招募', speakerColor: '#C27460',
    storyHtml: '<b>2017 年 8 月</b>，董路在线上发布一纸招募，首批 2009 级中国足球小将跨城集结，十年远征正式启程！',
  },
  {
    id: 'st_02', num: '02', year: '2018·08', title: '2018·08 · 德国星空杯首冠',
    thDeg: 153, stageId: 'star_movement', prop: 'flag_only', tier: 'light',
    speaker: '02 站台 · 2018·08 德国星空杯首冠', speakerColor: '#28478A',
    storyHtml: '<b>2018 年 8 月</b>，2009 级远赴德国韦尼格罗德五战全胜，决赛 4:1 再胜多特蒙德梯队，拿下队史首个欧洲冠军！',
  },
  {
    id: 'st_03', num: '03', year: '2018·12', title: '2018·12 · 清华附中签约大站',
    thDeg: 173, stageId: 'tsinghua', prop: 'compact_marker', tier: 'major',
    speaker: '03 大站 · 2018·12 清华附中马约翰班', speakerColor: '#74508C',
    storyHtml: '<b>2018 年 12 月 28 日</b>，首批 8 名 2009 级小将签约入读清华附中马约翰班，踏上体教融合之路！',
  },
  {
    id: 'st_04', num: '04', year: '2019·06', title: '2019·06 · 维也纳奥地利世冠杯',
    thDeg: -167, stageId: 'vienna_cup', prop: 'flag_only', tier: 'light',
    speaker: '04 站台 · 2019·06 维也纳奥地利世冠杯', speakerColor: '#D9483B',
    storyHtml: '<b>2019 年 6 月</b>，14 名中国足球小将远征奥地利维也纳世冠杯 U10 全球总决赛，3:1 逆转利物浦收获冠军组第 5 名！',
  },
  {
    id: 'st_05', num: '05', year: '2020·10', title: '2020·10 · 科勒全国总冠军',
    thDeg: -146, stageId: 'kohler_cup', prop: 'flag_only', tier: 'light',
    speaker: '05 站台 · 2020·10 科勒全国青少年总决赛', speakerColor: '#2E7D4A',
    storyHtml: '<b>2020 年 10 月</b>上海市民体育公园总决赛，中国足球小将 2:0 战胜对手夺得科勒全国总冠军！',
  },
  {
    id: 'st_06', num: '06', year: '2021·10', title: '2021·10 · 陶都杯点球夺冠',
    thDeg: -125, stageId: 'taodu_cup', prop: 'flag_only', tier: 'light',
    speaker: '06 站台 · 2021·10 陶都体彩杯点球夺冠', speakerColor: '#B85D3B',
    storyHtml: '<b>2021 年 10 月</b>江苏宜兴陶都体彩杯决赛点球大战，小将与门将联手以 4:3 战胜恒大虎队捧起冠军奖杯！',
  },
  {
    id: 'st_07', num: '07', year: '2023·04', title: '2023·04 · 达姆 U14 留洋大站',
    thDeg: -104, prop: 'compact_marker', tier: 'major',
    speaker: '07 大站 · 2023·04 达姆 U14 留洋', speakerColor: '#D95448',
    storyHtml: '<b>2023 年 4 月</b>，邝兆镭加盟西班牙达姆 U14。',
  },
  {
    id: 'st_08', num: '08', year: '2024·05', title: '2024·05 · 荷兰风车远征',
    thDeg: -83, prop: 'diorama_2024', tier: 'light',
    speaker: '08 站台 · 2024 荷兰 Marveld 杯', speakerColor: '#3B7A69',
    storyHtml: '<b>2024 年 5 月</b>荷兰 Marveld 国际杯 2:0 胜多特蒙德、1:1 战平巴萨，内侧对应荷兰风车展台！',
  },
  {
    id: 'st_09', num: '09', year: '2025', title: '2025 · 西甲黄潜征程',
    thDeg: -62, prop: 'diorama_2025', tier: 'light',
    speaker: '09 站台 · 2025 西甲比利亚雷亚尔', speakerColor: '#B88435',
    storyHtml: '<b>2025 年</b>小将梯队接连登陆西班牙高水平青训体系。',
  },
  {
    id: 'st_10', num: '10', year: '2026·04', title: '2026·04 · 意大利Sigismondi Cup杯大站',
    thDeg: -41, stageId: 'italy_flip', prop: 'compact_marker', tier: 'major',
    speaker: '10 大站 · 2026·04 意大利Sigismondi Cup杯', speakerColor: '#3554A8',
    storyHtml: '<b>2026 年 4 月</b>，小将夺得意大利Sigismondi Cup杯冠军，金志轩经典空翻点燃内侧意大利广场！',
  },
  {
    id: 'st_11', num: '11', year: '2026·05', title: '2026·05 · 拉玛西亚交流',
    thDeg: -21, prop: 'flag_only', tier: 'light',
    speaker: '11 站台 · 2026·05 拉玛西亚交流', speakerColor: '#A8324C',
    storyHtml: '<b>2026 年 5 月</b>，李昊炎签约巴萨拉玛西亚青训体系，站台内侧可体验拉玛西亚红蓝拱门变身！',
  },
  {
    id: 'st_12', num: '12', year: '2026·06', title: '2026·06 · 杭州女足选拔',
    thDeg: -1, stageId: 'hangzhou_tryout', prop: 'flag_only', tier: 'light',
    speaker: '12 站台 · 2026·06 杭州女足选拔', speakerColor: '#C95D48',
    storyHtml: '<b>2026 年 6 月</b>，中国足球小将杭州女足首批选拔启幕，更多女孩站上绿茵舞台！',
  },
  {
    id: 'st_13', num: '13', year: '2026·07', title: '2026·07 · Brava 点球舞台大站',
    thDeg: 19, stageId: 'pitch', prop: 'port_terminal', tier: 'major',
    speaker: '13 大站 · 2026·07 Brava 点球舞台', speakerColor: '#3554A8',
    storyHtml: '<b>2026 年 7 月</b>，内侧即为 Brava 射门点球舞台，一脚劲射记录高光时刻！',
  },
  {
    id: 'st_14', num: '14', year: '2026·08', title: '2026·08 · 西班牙人梯队',
    thDeg: 37, prop: 'flag_only', tier: 'light',
    speaker: '14 站台 · 2026·08 西班牙人梯队', speakerColor: '#2E6CB8',
    storyHtml: '<b>2026 年 8 月</b>，吕孟洋加盟皇家西班牙人青训，站台内侧支持西班牙人球衣变身体验！',
  },
  {
    id: 'st_15', num: '15', year: '2026·10', title: '2026·10 · 日本 PORTA 双冠终点',
    thDeg: 66, stageId: 'porta_festa', prop: 'flag_only', tier: 'light',
    speaker: '15 终点站 · 2026·10 日本 PORTA 双冠', speakerColor: '#C95D48',
    storyHtml: '<b>2026 年 10 月</b>，2016 级在日本 PORTA FESTA ELITE 两天连夺两冠，绕环十周年旅程在此圆满呼应南门！',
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
      rx: railwayConfig?.rx ?? 32.8,
      rz: railwayConfig?.rz ?? 30.2,
      wave: railwayConfig?.wave ?? 0.02,
      bedHalfWidth: railwayConfig?.bedHalfWidth ?? 1.05,
      flat: true,
      crossingDeg: railwayConfig?.crossingDeg ?? 108,
      pierCrossingDeg: railwayConfig?.pierCrossingDeg ?? 51,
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
    this.wavingFlags = [];
    this.clockHands = [];
    this.bellClappers = [];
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
    this.onBoardStateChange?.(true);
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
    this.onBoardStateChange?.(false);
    return { rider, x: outX, z: outZ };
  }

  updateRideBanner() {
    if (!this.ridingPlayer) return;
    if (this.tourActive || getStoryDialogueUI().isOpen()) {
      if (this.rideBar) this.rideBar.style.display = 'none';
      return;
    }
    if (!this.rideBar) {
      this.rideBar = document.createElement('div');
      this.rideBar.id = 'train-ride-bar';
      this.rideBar.style.cssText = `
        position: fixed; bottom: max(76px, env(safe-area-inset-bottom, 76px)); left: 50%;
        transform: translateX(-50%); z-index: 41; display: flex; align-items: center; gap: 8px;
        flex-wrap: wrap; justify-content: center; max-width: min(94vw, 820px);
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
      tourBtn.textContent = '✨ 小将历史全线巡礼';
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
        if (typeof this.onAlightRequest === 'function') {
          this.onAlightRequest();
        } else {
          const res = this.alightTrain();
          if (res?.rider) {
            res.rider.setPosition(res.x, res.z);
          }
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

    // 4. 双平交道口：南口入园大道 (108°) + 军工跨海木栈桥道口 (46°)，均贴地平铺（高 <= 0.08u，0 视线遮挡）
    const buildFlatCrossing = (deg, plankW = 5.4) => {
      const crossU = this.angleToU(deg);
      const crossP = this.railCurve.getPointAt(crossU);
      const crossT = this.railCurve.getTangentAt(crossU).normalize();
      const crossYaw = Math.atan2(-crossT.z, crossT.x);
      const crossingGrp = new THREE.Group();
      crossingGrp.position.set(crossP.x, 0, crossP.z);
      crossingGrp.rotation.y = crossYaw;

      const plankMatA = clayMat(0xD8B486, 0.88);
      const plankMatB = clayMat(0xC9A172, 0.88);
      for (let pi = -3; pi <= 3; pi++) {
        const plank = new THREE.Mesh(
          roundedBoxGeo(plankW, 0.055, 0.30, 0.018),
          pi % 2 === 0 ? plankMatA : plankMatB
        );
        plank.position.set(0, 0.036, pi * 0.33);
        crossingGrp.add(plank);
      }
      const bollardGeo = new THREE.CylinderGeometry(0.08, 0.10, 0.38, 10);
      const stripeGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.09, 10);
      const capGeo = new THREE.SphereGeometry(0.085, 10, 8);
      const creamMat = clayMat(0xFAF3E6, 0.84);
      const coralMat = clayMat(0xE0675A, 0.82);
      const goldMat = clayMat(0xF2C866, 0.78);
      const bxOff = plankW * 0.5 + 0.42;
      [[-bxOff, -1.35], [bxOff, -1.35], [-bxOff, 1.35], [bxOff, 1.35]].forEach(([bx, bz]) => {
        const post = new THREE.Mesh(bollardGeo, creamMat);
        post.position.set(bx, 0.19, bz);
        const band = new THREE.Mesh(stripeGeo, coralMat);
        band.position.set(bx, 0.27, bz);
        const cap = new THREE.Mesh(capGeo, goldMat);
        cap.position.set(bx, 0.39, bz);
        crossingGrp.add(post, band, cap);
      });
      this.root.add(crossingGrp);
    };
    buildFlatCrossing(this.railwayConfig.crossingDeg ?? 108, 5.4);
    buildFlatCrossing(this.railwayConfig.pierCrossingDeg ?? 46, 3.8);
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

  getStationWorldPositions() {
    return this.stations.map((st) => ({
      id: st.def.id,
      x: st.stGrp.position.x,
      z: st.stGrp.position.z,
      r: st.isMajor ? 4.8 : 3.2,
    }));
  }

  _buildStationClock(bgMat, darkMat, coralMat, trimMat) {
    const clock = new THREE.Group();
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 20), trimMat);
    bezel.rotation.x = Math.PI / 2;
    const cc = document.createElement('canvas');
    cc.width = 128;
    cc.height = 128;
    const ctx = cc.getContext('2d');
    ctx.fillStyle = '#FBF5E9';
    ctx.beginPath(); ctx.arc(64, 64, 58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5A4638';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.arc(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44, i % 3 ? 2.5 : 5, 0, Math.PI * 2);
      ctx.fill();
    }
    const faceTex = canvasTexture(cc);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.30, 0.30),
      new THREE.MeshBasicMaterial({ map: faceTex, toneMapped: false })
    );
    face.position.z = 0.036;
    const hh = new THREE.Group();
    hh.position.z = 0.044;
    const hHand = new THREE.Mesh(roundedBoxGeo(0.024, 0.09, 0.012, 0.004), darkMat);
    hHand.position.y = 0.04;
    hh.add(hHand);
    const mh = new THREE.Group();
    mh.position.z = 0.048;
    const mHand = new THREE.Mesh(roundedBoxGeo(0.016, 0.12, 0.012, 0.004), coralMat);
    mHand.position.y = 0.055;
    mh.add(mHand);
    clock.add(bezel, face, hh, mh);
    this.clockHands.push({ hh, mh });
    return clock;
  }

  _buildWavingBunting(len = 4.6, yHang = 1.92) {
    const g = new THREE.Group();
    const half = len * 0.5;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-half, yHang, 0),
      new THREE.Vector3(0, yHang - 0.34, 0.06),
      new THREE.Vector3(half, yHang, 0)
    );
    const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.014, 6, false), clayMat(0xE6DBC4, 0.88));
    g.add(rope);
    const flagShape = new THREE.Shape();
    flagShape.moveTo(-0.12, 0);
    flagShape.lineTo(0.12, 0);
    flagShape.lineTo(0, -0.24);
    flagShape.closePath();
    const flagGeo = new THREE.ExtrudeGeometry(flagShape, { depth: 0.012, bevelEnabled: false });
    const cols = [0xE59482, 0xF3D58C, 0x8AA5CF, 0xA9D2C1, 0xF2BCB2, 0xFBF5E9];
    const count = Math.max(5, Math.round(len / 0.42));
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count;
      const pt = curve.getPoint(u);
      const tan = curve.getTangent(u);
      const pv = new THREE.Group();
      pv.position.copy(pt);
      pv.rotation.z = Math.atan2(tan.y, tan.x);
      const m = new THREE.Mesh(flagGeo, clayMat(cols[i % cols.length], 0.84));
      m.position.y = -0.005;
      pv.add(m);
      g.add(pv);
      this.wavingFlags.push({ pv, phase: i * 0.72 + this.wavingFlags.length * 0.3 });
    }
    return g;
  }

  _buildStationLamp10(bannerCol = 0xE59482) {
    const g = new THREE.Group();
    const poleMat = clayMat(0x6F8C7A, 0.82);
    const goldMat = clayMat(0xF3D58C, 0.78);
    const base = new THREE.Mesh(roundedBoxGeo(0.36, 0.14, 0.36, 0.05), poleMat);
    base.position.y = 0.07;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.55, 10), poleMat);
    pole.position.y = 0.88;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.02, 6, 12), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.65;
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xFFF3D2, emissive: 0xFFD98A, emissiveIntensity: 0.78, roughness: 0.55 })
    );
    globe.position.y = 1.72;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.12, 12), poleMat);
    cap.position.y = 1.88;
    const arm = new THREE.Mesh(roundedBoxGeo(0.30, 0.03, 0.03, 0.01), poleMat);
    arm.position.set(0.15, 1.42, 0);
    const plate = new THREE.Mesh(roundedBoxGeo(0.26, 0.42, 0.03, 0.04), clayMat(bannerCol, 0.84));
    plate.position.set(0.22, 1.18, 0);
    const tex10 = makeSignTex(['10', 'TH'], {
      w: 112, h: 176, bg: '#FBF5E9', fg: '#5A4638', fg2: '#C2604F', border: '#E59482', fs: 62, fs2: 24, radius: 18,
    });
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.30), new THREE.MeshBasicMaterial({ map: tex10, toneMapped: false }));
    f1.position.set(0.22, 1.18, 0.019);
    const f2 = f1.clone();
    f2.position.z = -0.019;
    f2.rotation.y = Math.PI;
    g.add(base, pole, collar, globe, cap, arm, plate, f1, f2);
    return g;
  }

  buildStations() {
    const stationAccentCols = [
      0xC27460, 0xD97B56, 0xC9704C, 0x8C6B52, 0x28478A, 0x74508C, 0xC9704C, 0x7A7268,
      0xD95448, 0x5B8EC9, 0x3B7A69, 0xB88435, 0x3554A8, 0xA8324C, 0x3554A8, 0xC95D48,
    ];
    const brickMat = clayMat(0xC27460, 0.84);
    const woodMat = clayMat(0xB98C66, 0.86);
    const woodLightMat = clayMat(0xDDBF98, 0.86);
    const creamMat = clayMat(0xFBF5E9, 0.85);
    const milkMat = clayMat(0xD5BA98, 0.85);
    const darkMat = clayMat(0x5A4638, 0.86);
    const coralMat = clayMat(0xE59482, 0.84);
    const butterMat = clayMat(0xF3D58C, 0.82);

    STATION_DEFS.forEach((def, idx) => {
      const u = this.angleToU(def.thDeg);
      const p = this.railCurve.getPointAt(u);
      const t = this.railCurve.getTangentAt(u);
      const inward = new THREE.Vector3(-p.x, 0, -p.z).normalize();
      const outward = inward.clone().negate();
      const accent = stationAccentCols[idx % stationAccentCols.length];

      // 全部 16 座车站建于铁轨外侧，局部 +Z 正面朝向铁轨与园内，彻底避免内圈穿模
      const isMajor = def.tier === 'major';
      const stOffset = isMajor ? 2.85 : 2.35;
      const stGrp = new THREE.Group();
      stGrp.position.set(p.x + outward.x * stOffset, 0, p.z + outward.z * stOffset);
      stGrp.rotation.y = Math.atan2(-t.z, t.x);

      const platLen = isMajor ? 5.4 : 2.9;
      const platDepth = isMajor ? 2.05 : 1.38;
      const platZ = isMajor ? -0.55 : -0.32;

      // 木甲板站台 + 黄色安全线 + 台阶
      const deck = new THREE.Mesh(roundedBoxGeo(platLen, 0.34, platDepth, 0.08), woodMat);
      deck.position.set(0, 0.17, platZ);
      const plankStrip = new THREE.Mesh(roundedBoxGeo(platLen - 0.18, 0.04, platDepth - 0.24, 0.03), woodLightMat);
      plankStrip.position.set(0, 0.35, platZ);
      const safetyLine = new THREE.Mesh(roundedBoxGeo(platLen - 0.16, 0.045, 0.12, 0.02), butterMat);
      safetyLine.position.set(0, 0.36, platZ + platDepth * 0.5 - 0.16);
      stGrp.add(deck, plankStrip, safetyLine);

      // 两侧暖木迎宾台阶
      [-1, 1].forEach((s) => {
        const stp = new THREE.Mesh(roundedBoxGeo(0.46, 0.16, 0.96, 0.04), woodLightMat);
        stp.position.set(s * (platLen * 0.5 + 0.22), 0.08, platZ + 0.15);
        stGrp.add(stp);
      });

      if (isMajor) {
        // 5 座大站：对标图 1 精致车站（红砖/主题斜顶雨棚、扇贝檐、背墙售票窗海报、立体标题、圆钟、摇铃、长椅、行李箱、飘动彩旗、10号路灯）
        const roofCol = def.prop === 'origin_2017' ? 0xC27460 : accent;
        const roofMat = clayMat(roofCol, 0.83);
        const roofW = platLen - 0.42;

        // 6 根奶咖木立柱 + 砖红底座
        [-roofW * 0.44, 0, roofW * 0.44].forEach((px) => {
          [platZ + 0.56, platZ - 0.68].forEach((pz) => {
            const pBase = new THREE.Mesh(roundedBoxGeo(0.22, 0.12, 0.22, 0.04), brickMat);
            pBase.position.set(px, 0.42, pz);
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 1.85, 12), milkMat);
            post.position.set(px, 1.32, pz);
            stGrp.add(pBase, post);
          });
        });

        // 奶咖与砖红双层斜顶雨棚 + 扇贝波浪檐
        const eave = new THREE.Mesh(roundedBoxGeo(roofW + 0.32, 0.14, 1.72, 0.06), milkMat);
        eave.position.set(0, 2.28, platZ - 0.06);
        const capRoof = new THREE.Mesh(roundedBoxGeo(roofW + 0.06, 0.16, 1.32, 0.07), roofMat);
        capRoof.position.set(0, 2.42, platZ - 0.10);
        stGrp.add(eave, capRoof);

        const halfDiscGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.045, 12, 1, false, -Math.PI / 2, Math.PI);
        halfDiscGeo.rotateX(Math.PI / 2);
        const nSc = 15;
        for (let si = 0; si < nSc; si++) {
          const sc = new THREE.Mesh(halfDiscGeo, si % 2 ? creamMat : roofMat);
          sc.position.set(-roofW * 0.46 + (si / (nSc - 1)) * roofW * 0.92, 2.18, platZ + 0.78);
          stGrp.add(sc);
        }

        // 背墙 + 售票窗 + 十周年海报（仅限十周年主视觉）
        const backZ = platZ - 0.86;
        const backWall = new THREE.Mesh(roundedBoxGeo(roofW, 1.85, 0.12, 0.05), clayMat(0xF3E8D3, 0.86));
        backWall.position.set(0, 1.28, backZ);
        const wainscot = new THREE.Mesh(roundedBoxGeo(roofW + 0.04, 0.48, 0.15, 0.04), roofMat);
        wainscot.position.set(0, 0.60, backZ);
        const winFrame = new THREE.Mesh(roundedBoxGeo(0.86, 0.64, 0.06, 0.05), clayMat(0xA98260, 0.85));
        winFrame.position.set(-1.32, 1.38, backZ + 0.07);
        const winGlass = new THREE.Mesh(roundedBoxGeo(0.70, 0.48, 0.04, 0.04), clayMat(0xCFE0E6, 0.72));
        winGlass.position.set(-1.32, 1.38, backZ + 0.09);
        const ticketLbl = new THREE.Mesh(
          new THREE.PlaneGeometry(0.72, 0.18),
          new THREE.MeshBasicMaterial({ map: makeSignTex(['售票 TICKET'], { w: 280, h: 72, bg: '#F3D58C', fg: '#5A4638', border: '#E59482', fs: 34, radius: 12 }), toneMapped: false })
        );
        ticketLbl.position.set(-1.32, 1.84, backZ + 0.075);
        const posterTex = makeSignTex(['十周年 · 时光列车', `${def.year} · 2017→2026`], {
          w: 260, h: 300, bg: '#EAF1F5', fg: '#3554A8', fg2: '#C27460', border: '#8AA5CF', fs: 32, fs2: 26, radius: 22,
        });
        const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.64), new THREE.MeshBasicMaterial({ map: posterTex, toneMapped: false }));
        poster.position.set(1.15, 1.42, backZ + 0.075);
        stGrp.add(backWall, wainscot, winFrame, winGlass, ticketLbl, poster);

        // 雨棚顶大招牌（年份 + 两侧金星）
        const roofSign = new THREE.Group();
        roofSign.position.set(0, 2.84, platZ + 0.05);
        const rsOut = new THREE.Mesh(roundedBoxGeo(2.26, 0.72, 0.14, 0.16), creamMat);
        const rsIn = new THREE.Mesh(roundedBoxGeo(2.08, 0.56, 0.16, 0.12), roofMat);
        const rsFace = new THREE.Mesh(
          new THREE.PlaneGeometry(1.92, 0.44),
          new THREE.MeshBasicMaterial({
            map: makeSignTex([def.year], { w: 360, h: 96, bg: `#${roofCol.toString(16).padStart(6, '0')}`, fg: '#FBF5E9', border: '#F3D58C', fs: 58, radius: 14 }),
            toneMapped: false,
          })
        );
        rsFace.position.z = 0.088;
        const rsFaceBack = rsFace.clone();
        rsFaceBack.position.z = -0.088;
        rsFaceBack.rotation.y = Math.PI;
        roofSign.add(rsOut, rsIn, rsFace, rsFaceBack);
        [-1.24, 1.24].forEach((sx) => {
          const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), butterMat);
          st.position.set(sx, 0.04, 0.02);
          roofSign.add(st);
        });
        stGrp.add(roofSign);

        // 悬挂站名牌 + 复古圆钟 + 随风飘动三角彩旗
        const hangBoard = new THREE.Mesh(roundedBoxGeo(1.56, 0.28, 0.05, 0.06), creamMat);
        hangBoard.position.set(-1.35, 1.96, platZ + 0.64);
        const hangFace = new THREE.Mesh(
          new THREE.PlaneGeometry(1.44, 0.23),
          new THREE.MeshBasicMaterial({
            map: makeSignTex([def.title.split('·')[1]?.trim() || def.title], { w: 480, h: 86, bg: '#FBF5E9', fg: '#5A4638', border: '#E59482', fs: 34, radius: 12 }),
            toneMapped: false,
          })
        );
        hangFace.position.set(-1.35, 1.96, platZ + 0.67);
        stGrp.add(hangBoard, hangFace);

        const clock = this._buildStationClock(creamMat, darkMat, coralMat, roofMat);
        clock.position.set(0, 1.94, platZ + 0.60);
        stGrp.add(clock);

        const bunt = this._buildWavingBunting(roofW * 0.94, 1.92);
        bunt.position.set(0, 0, platZ + 0.58);
        stGrp.add(bunt);

        // 候车长椅 + 行李箱 + 盆栽 + 老式出发摇铃 + 站旁 10 号暖光路灯
        const bench = new THREE.Mesh(roundedBoxGeo(1.12, 0.22, 0.38, 0.05), clayMat(0xC99A6B, 0.85));
        bench.position.set(-0.55, 0.46, platZ + 0.26);
        const benchBack = new THREE.Mesh(roundedBoxGeo(1.12, 0.26, 0.07, 0.03), clayMat(0x8AA5CF, 0.84));
        benchBack.position.set(-0.55, 0.66, platZ + 0.10);
        stGrp.add(bench, benchBack);

        const lug1 = new THREE.Mesh(roundedBoxGeo(0.42, 0.44, 0.20, 0.06), coralMat);
        lug1.position.set(-1.95, 0.56, platZ + 0.32);
        const lug2 = new THREE.Mesh(roundedBoxGeo(0.32, 0.28, 0.18, 0.05), clayMat(0xA9D2C1, 0.84));
        lug2.position.set(-1.92, 0.90, platZ + 0.32);
        stGrp.add(lug1, lug2);

        const bellPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 1.48, 10), clayMat(0x5D6F96, 0.84));
        bellPost.position.set(2.15, 1.08, platZ + 0.36);
        const bellArm = new THREE.Mesh(roundedBoxGeo(0.42, 0.05, 0.05, 0.02), clayMat(0x5D6F96, 0.84));
        bellArm.position.set(1.96, 1.78, platZ + 0.36);
        const bellPivot = new THREE.Group();
        bellPivot.position.set(1.80, 1.75, platZ + 0.36);
        const bellBody = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.26, 14), clayMat(0xE6BE6E, 0.72));
        bellBody.position.y = -0.14;
        bellPivot.add(bellBody);
        this.bellClappers.push(bellPivot);
        stGrp.add(bellPost, bellArm, bellPivot);

        const lamp10 = this._buildStationLamp10(roofCol);
        lamp10.position.set(platLen * 0.5 + 0.55, 0, platZ + 0.35);
        stGrp.add(lamp10);

        // 上车指示小牌
        const rideSign = makeSignBoard(['🚂 乘车站台', '点击上车游览'], {
          w: 1.25, h: 0.52, postH: 0.44, bg: '#FFF8E2', border: '#E0675A', fg: '#C94D40', fs: 24, fs2: 18,
        });
        rideSign.position.set(1.42, 0.34, platZ + 0.46);
        const rideHit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.5, 1.2), new THREE.MeshBasicMaterial({ visible: false }));
        rideHit.position.set(1.42, 0.9, platZ + 0.46);
        rideHit.userData.rideStationIdx = idx;
        stGrp.add(rideSign, rideHit);
        this.clickables.push(rideHit);
      } else {
        // 11 座轻站：简洁木台 + 轻量小棚/站牌 + 短彩旗 + 盆栽
        const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 1.48, 8), milkMat);
        postL.position.set(-0.92, 1.06, platZ - 0.16);
        const postR = postL.clone();
        postR.position.x = 0.92;
        const smallRoof = new THREE.Mesh(roundedBoxGeo(2.15, 0.12, 1.08, 0.05), clayMat(accent, 0.83));
        smallRoof.position.set(0, 1.84, platZ - 0.12);
        const smallTrim = new THREE.Mesh(roundedBoxGeo(2.24, 0.06, 1.14, 0.03), creamMat);
        smallTrim.position.set(0, 1.76, platZ - 0.12);
        const sb = makeSignBoard([def.year, def.title.split('·')[1]?.trim() || '远征站'], {
          w: 1.65, h: 0.62, postH: 0.52, border: def.speakerColor || '#3554A8',
          fg: def.speakerColor || '#2C3E70', fs: 28, fs2: 18,
        });
        sb.position.set(0.38, 0.34, platZ + 0.06);
        const miniBunt = this._buildWavingBunting(1.75, 1.66);
        miniBunt.position.set(0, 0, platZ + 0.34);
        stGrp.add(postL, postR, smallRoof, smallTrim, sb, miniBunt);
      }

      // 站台编号指示立柱 (#01 ~ #16) + 跨轨木质过街连廊（连接外站台与内侧平行事件区）
      const numBadge = new THREE.Mesh(
        new THREE.PlaneGeometry(0.46, 0.46),
        new THREE.MeshBasicMaterial({
          map: makeSignTex([def.num || String(idx + 1).padStart(2, '0')], {
            w: 128, h: 128, bg: '#FFF7E2', fg: `#${accent.toString(16).padStart(6, '0')}`, border: `#${accent.toString(16).padStart(6, '0')}`, fs: 64, radius: 60,
          }),
          toneMapped: false, transparent: true, alphaTest: 0.05,
        })
      );
      numBadge.position.set(-(platLen * 0.5 + 0.36), 1.08, platZ + 0.48);
      const numBack = numBadge.clone();
      numBack.rotation.y = Math.PI;
      const numPost = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.92, 8), milkMat);
      numPost.position.set(-(platLen * 0.5 + 0.36), 0.46, platZ + 0.48);
      stGrp.add(numPost, numBadge, numBack);

      // 贴地木质过轨接驳道板：连接外环站台与铁轨内侧平行事件区
      const crossDistStart = stOffset - platZ - platDepth * 0.5;
      for (let cs = 0; cs < 5; cs++) {
        const zC = platZ + platDepth * 0.5 + 0.25 + cs * 0.72;
        if (Math.abs(zC - stOffset) < 0.75) continue;
        const plank = new THREE.Mesh(roundedBoxGeo(1.42, 0.032, 0.36, 0.015), cs % 2 ? woodMat : woodLightMat);
        plank.position.set(0, 0.018, zC);
        stGrp.add(plank);
      }
      void crossDistStart;

      // 站长小熊/小灰熊
      const master = makeMiniCritter(idx % 2 ? 'bear' : 'greybear', accent, 0.48);
      master.position.set(isMajor ? 0.58 : -0.68, 0.34, platZ + 0.28);
      stGrp.add(master);

      // 内侧平行铁轨事件区位置计算（优先对齐 manifestStages 中的对应展区，否则生成预留里程碑展位）
      const linkedManifestStage = def.prop === 'diorama_2024'
        ? this.manifestStages.find((s) => s.id === 'holland_2024')
        : (def.prop === 'diorama_2025' ? this.manifestStages.find((s) => s.id === 'villarreal_2025') : null);
      const areaX = linkedManifestStage ? linkedManifestStage.x : (p.x + inward.x * 5.6);
      const areaZ = linkedManifestStage ? linkedManifestStage.z : (p.z + inward.z * 5.6);
      const eventGroup = new THREE.Group();
      eventGroup.position.set(areaX, 0, areaZ);
      eventGroup.rotation.y = linkedManifestStage
        ? THREE.MathUtils.degToRad(-(linkedManifestStage.rotDeg || 0))
        : Math.atan2(inward.x, inward.z);
      const clearingPad = null;

      if (def.prop === 'diorama_2024' || def.prop === 'diorama_2025') {
        if (!this.dioramaStages) this.dioramaStages = new Map();
        const stageKey = def.prop === 'diorama_2024' ? 'holland_2024' : 'villarreal_2025';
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

      if (def.prop === 'diorama_2024') {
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
      } else if (def.prop === 'diorama_2025') {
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
      } else if (def.reservedSlot) {
        // 4 处内环预留事件里程碑展位（长边严格平行铁轨，含编号碑、长椅与可点击展牌）
        const pad = new THREE.Mesh(roundedBoxGeo(3.9, 0.12, 2.7, 0.08), clayMat(0xEFE3CC, 0.88));
        pad.position.y = 0.06;
        const rim = new THREE.Mesh(roundedBoxGeo(3.65, 0.03, 2.45, 0.06), clayMat(accent, 0.86));
        rim.position.y = 0.125;
        const stone = makeSignBoard([`${def.num} · ${def.year}`, def.title.split('·')[1]?.trim() || '预留事件位'], {
          w: 2.15, h: 0.82, postH: 0.44, border: def.speakerColor || '#8C7A68', fg: def.speakerColor || '#5A4638', fs: 26, fs2: 19,
        });
        stone.position.set(-0.35, 0.14, -0.35);
        const miniBench = new THREE.Mesh(roundedBoxGeo(1.08, 0.24, 0.36, 0.04), woodLightMat);
        miniBench.position.set(1.05, 0.24, 0.35);
        const lampOrb = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 10, 8),
          new THREE.MeshStandardMaterial({ color: 0xFFF3C8, emissive: 0xFFD98A, emissiveIntensity: 0.65, roughness: 0.5 })
        );
        lampOrb.position.set(-1.35, 0.95, 0.55);
        const lampCol = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.045, 0.72, 8), clayMat(0x526A58, 0.86));
        lampCol.position.set(-1.35, 0.48, 0.55);
        const slotHit = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.5, 2.4), new THREE.MeshBasicMaterial({ visible: false }));
        slotHit.position.y = 0.75;
        slotHit.userData.stationIdx = idx;
        this.clickables.push(slotHit);
        eventGroup.add(pad, rim, stone, miniBench, lampCol, lampOrb, slotHit);
      }

      if (isMajor) {
        const orb = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.22, 0),
          new THREE.MeshStandardMaterial({ color: 0xFFD84D, emissive: 0xF59E0B, emissiveIntensity: 0.52, roughness: 0.35 })
        );
        orb.position.set(0, 3.25, platZ);
        stGrp.add(orb);
        this.starOrbs.push({ orb, year: def.year, idx, baseY: 3.25 });
      }

      eventGroup.visible = true;
      eventGroup.scale.setScalar(1);
      stGrp.visible = true;
      stGrp.scale.setScalar(1);

      const hit = new THREE.Mesh(
        new THREE.CylinderGeometry(2.8, 2.8, 2.6, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(stGrp.position.x, 1.2, stGrp.position.z);
      hit.userData.stationIdx = idx;
      this.root.add(hit);
      this.clickables.push(hit);

      const stId = `station_${String(idx + 1).padStart(2, '0')}`;
      const stRotDeg = Math.round(-THREE.MathUtils.radToDeg(stGrp.rotation.y));
      stGrp.traverse((o) => {
        o.userData.studioRef = { cat: 'stations', id: stId };
      });

      this.root.add(stGrp);
      this.root.add(eventGroup);
      this.stations.push({
        id: stId,
        title: `${stId} · ${def.year} ${def.title.split('·')[1]?.trim() || def.title}`,
        def,
        idx,
        u,
        isMajor,
        areaX,
        areaZ,
        stGrp,
        eventGroup,
        clearingPad,
        hit,
        initX: Number(stGrp.position.x.toFixed(2)),
        initZ: Number(stGrp.position.z.toFixed(2)),
        initRotDeg: stRotDeg,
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
    st.stGrp.visible = !st.stGrp.userData?.studioHidden;
    st.eventGroup.visible = true;
    const targetScale = st.stGrp.userData?.studioScale ?? 1;
    if (instant) {
      st.popT = 1;
      st.stGrp.scale.setScalar(targetScale);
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
    if (this.rideBar) this.rideBar.style.display = 'none';
    if (getStoryDialogueUI().isOpen()) {
      if (this.tourBanner) this.tourBanner.style.display = 'none';
      return;
    }
    if (!this.tourBanner) {
      this.tourBanner = document.createElement('div');
      this.tourBanner.style.cssText = `
        position: fixed; bottom: max(84px, env(safe-area-inset-bottom, 84px)); left: 50%; transform: translateX(-50%);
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
    if (this.ridingPlayer && this.rideBar) this.rideBar.style.display = 'flex';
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
        if (typeof this.onAlightRequest === 'function') {
          this.onAlightRequest();
        } else {
          const res = this.alightTrain();
          if (res?.rider) res.rider.setPosition(res.x, res.z);
        }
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
    this.wavingFlags.forEach((f) => {
      f.pv.rotation.x = Math.sin(this.time * 2.2 + f.phase) * 0.24 + Math.sin(this.time * 3.8 + f.phase * 1.3) * 0.08 + 0.08;
    });
    this.clockHands.forEach((ch, ci) => {
      ch.mh.rotation.z = -(this.time * 0.42 + ci * 0.5);
      ch.hh.rotation.z = -(this.time * 0.035 + ci * 0.5);
    });
    this.bellClappers.forEach((bc, bi) => {
      bc.rotation.z = Math.sin(this.time * 1.8 + bi * 1.1) * (this.train.dwellTimer > 0.1 ? 0.22 : 0.04);
    });

    // 未收集星章的漂浮金星提示
    const inv = this.playerStore?.profile?.inventory || [];
    this.starOrbs.forEach((so, k) => {
      const has = inv.some((it) => it.id === `chronicle_${so.year}`);
      so.orb.visible = !has;
      if (so.orb.visible) {
        so.orb.rotation.y += dt * 2.4;
        so.orb.position.y = (so.baseY || 3.25) + Math.sin(this.time * 3.0 + k) * 0.14;
      }
    });

    if (this.portalArrow) this.portalArrow.visible = false;

    // 站台与事件空地的 0→1 生长动画
    this.stations.forEach((st) => {
      if (st.built && st.popT < 1) {
        st.popT = Math.min(1, st.popT + dt * 2.0);
        const s = Math.max(0.001, easeOutBack(st.popT));
        st.stGrp.scale.setScalar(s * (st.stGrp.userData?.studioScale ?? 1));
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
            if (targetSt.def.id === 'st_14' || targetSt.def.id === 'st_11') {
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
