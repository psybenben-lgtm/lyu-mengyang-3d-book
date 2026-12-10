// ============================================================================
// 绘本世界声明式总清单（Book Manifest · V10.2 缩圈外16站对应内16事件 + 扩大造梦/品牌/外海版）
// 设计原则：
//   - 全程贴地平铺环园铁轨（flat: true，rx=32.8 / rz=30.2，南口 108° + 码头 51° 双平交道口）
//   - 外环 16 站顺时针一一对应铁轨内侧 16 块长边平行铁轨的事件区块（含 4 处预留里程碑位）
//   - 中央抽卡广场、2034杯、同行者奖杯大道、军工造梦大营地齐聚缩圈后充实的中庭
//   - 东南外海 seaBay 扩大至 bayRadius=20.0，与土地无缝衔接，零长方形硬底垫
//   - 仅 ?studio=1 模式才读取 localStorage 覆盖，确保代码调整立即生效
// ============================================================================

const STORAGE_KEY = 'lyu_book_manifest_overrides_v10_5';

// 四个球衣变身节点共用同一套演出节拍（秒）
export const OUTFIT_SHOW_TIMING = {
  takeoff: 0.17,
  revealStart: 0.32,
  burst: 0.49,
  revealEnd: 0.60,
  land: 0.82,
  duration: 1.58,
};

// 日本双冠展区入场踏步节拍（秒）
export const ENTRY_STOMP_TIMING = {
  impact: 0.36,
  reveal: 0.44,
  release: 0.68,
  effectEnd: 1.05,
};

export const DEFAULT_MANIFEST = {
  version: '10.5.0',
  worldBounds: { limitX: 68, limitZ: 60, discRadius: 46.0, walkRadius: 39.8, paperSize: 600, gridCell: 0.42 },
  railway: {
    rx: 32.8,
    rz: 30.2,
    wave: 0.02,
    bedHalfWidth: 1.05,
    flat: true,
    crossingDeg: 108,
    pierCrossingDeg: 51,
  },
  seaBay: {
    id: 'sea_bay',
    title: '军工外海 · 自由探索海湾',
    cx: 45.2,
    cz: 35.8,
    bayRadius: 20.0,
    pierStart: [16.2, 16.8],
    pierCross: [20.8, 23.7],
    pierEnd: [27.8, 34.0],
    dockPos: [28.4, 34.9],
    dockYaw: -0.62,
    triggerRadius: 21.0,
    focusRadius: 16.0,
  },
  groundArt: {
    turfColor: '#D1D9C3',
    turfStripeColor: '#BDC9AF',
    turfStripeWidth: 2.7,
    chalkColor: '#F3E8C9',
    midfieldLineWidth: 23,
    penaltyLineWidth: 16,
  },
  defaultCamera: { pitchDeg: 52, yawDeg: -32, zoom: 1.06 },
  spawn: { x: -8.6, z: 24.8 },
  companionSpawn: { x: -6.8, z: 24.4 },

  // 模块化 3D 场景板块清单（每个板块含 tier 与旋转 OBB footprint，外环 16 事件长边严格平行铁轨）
  stages: [
    {
      id: 'entrance',
      title: '入园站 · 十周年欢迎拱门',
      tier: 'L',
      footprint: { w: 8.8, d: 4.3 },
      x: -7.2,
      z: 21.4,
      rotDeg: 20,
      scale: 1.0,
      triggerRadius: 7.5,
      focusRadius: 6.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 47, yawDeg: -32, zoom: 1.04, blend: 0.45 },
    },
    {
      id: 'gacha',
      title: '星光广场 · 射门扭蛋塔',
      tier: 'XL',
      footprint: { w: 10.6, d: 10.6 },
      x: 0.0,
      z: 0.0,
      rotDeg: 0,
      scale: 1.0,
      triggerRadius: 8.5,
      focusRadius: 7.5,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 45, yawDeg: -30, zoom: 1.05, blend: 0.52 },
    },
    {
      id: 'expedition',
      title: '十年远征列车 · 环园铁路',
      tier: 'XL',
      footprint: { w: 6.0, d: 4.0 },
      x: 0.0,
      z: -28.0,
      rotDeg: 0,
      scale: 1.0,
      triggerRadius: 8.0,
      focusRadius: 6.0,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -32, zoom: 1.02, blend: 0.46 },
    },
    // #01 (133°) 2017·08 一纸招募（紧贴铁轨内侧平行朝向园心）
    {
      id: 'recruit_origin',
      title: '01 · 2017·08 一纸招募',
      tier: 'M',
      footprint: { w: 4.8, d: 4.0 },
      x: -18.7,
      z: 17.8,
      rotDeg: -139,
      scale: 0.86,
      triggerRadius: 5.5,
      focusRadius: 5.8,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 45, yawDeg: -30, zoom: 1.24, blend: 0.62 },
    },
    // #02 (153°) 2018·08 德国星空杯首冠
    {
      id: 'star_movement',
      title: '02 · 2018·08 德国星空杯',
      tier: 'M',
      footprint: { w: 5.0, d: 4.2 },
      x: -24.3,
      z: 11.0,
      rotDeg: -119,
      scale: 0.90,
      triggerRadius: 5.6,
      focusRadius: 6.0,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 42, yawDeg: -30, zoom: 1.20, blend: 0.60 },
    },
    // #03 (173°) 2018·12 清华附中签约
    {
      id: 'tsinghua',
      title: '03 · 2018·12 清华附中签约',
      tier: 'M',
      footprint: { w: 5.0, d: 4.2 },
      x: -27.0,
      z: 2.9,
      rotDeg: -98,
      scale: 0.90,
      triggerRadius: 5.6,
      focusRadius: 6.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 43, yawDeg: -26, zoom: 1.22, blend: 0.60 },
    },
    // #04 (-167°) 2019·06 奥地利维也纳世冠杯
    {
      id: 'vienna_cup',
      title: '04 · 2019·06 奥地利维也纳世冠杯',
      tier: 'M',
      footprint: { w: 5.2, d: 3.8 },
      x: -26.5,
      z: -5.4,
      rotDeg: -76,
      scale: 0.80,
      triggerRadius: 5.5,
      focusRadius: 5.8,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 43, yawDeg: -28, zoom: 1.12, blend: 0.62 },
    },
    // #05 (-146°) 2020·10 科勒全国总冠军
    {
      id: 'kohler_cup',
      title: '05 · 2020·10 科勒全国总冠军',
      tier: 'M',
      footprint: { w: 5.2, d: 3.8 },
      x: -22.3,
      z: -13.4,
      rotDeg: -54,
      scale: 0.78,
      triggerRadius: 5.5,
      focusRadius: 5.8,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 43, yawDeg: -28, zoom: 1.12, blend: 0.62 },
    },
    // #06 (-125°) 2021·10 陶都体彩杯点球夺冠
    {
      id: 'taodu_cup',
      title: '06 · 2021·10 陶都杯点球夺冠',
      kind: 'taodu_cup',
      tier: 'M',
      footprint: { w: 6.2, d: 4.0 },
      x: -15.8,
      z: -20.0,
      rotDeg: -33,
      scale: 0.58,
      triggerRadius: 5.6,
      focusRadius: 6.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 38, yawDeg: -24, zoom: 1.12, blend: 0.68 },
    },
    // #08 (-83°) 2024·05 荷兰风车 Marveld 杯
    {
      id: 'holland_2024',
      title: '08 · 2024·05 荷兰风车',
      tier: 'M',
      footprint: { w: 5.0, d: 3.8 },
      x: 3.4,
      z: -24.4,
      rotDeg: 6,
      scale: 0.92,
      triggerRadius: 5.5,
      focusRadius: 6.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -24, zoom: 1.08, blend: 0.60 },
    },
    // #09 (-62°) 2025 西甲 黄潜潜水艇
    {
      id: 'villarreal_2025',
      title: '09 · 2025 西甲黄潜',
      tier: 'M',
      footprint: { w: 5.0, d: 3.8 },
      x: 12.9,
      z: -21.6,
      rotDeg: 26,
      scale: 0.92,
      triggerRadius: 5.5,
      focusRadius: 6.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -28, zoom: 1.08, blend: 0.60 },
    },
    // #10 (-41°) 2026·04 意大利夺冠空翻
    {
      id: 'italy_flip',
      title: '10 · 2026·04 意大利夺冠',
      tier: 'M',
      footprint: { w: 5.4, d: 4.6 },
      x: 20.1,
      z: -15.5,
      rotDeg: 47,
      scale: 0.92,
      triggerRadius: 5.8,
      focusRadius: 6.5,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 40, yawDeg: -30, zoom: 1.08, blend: 0.58 },
    },
    // #12 (-1°) 2026·06 杭州女足首批选拔
    {
      id: 'hangzhou_tryout',
      title: '12 · 2026·06 杭州女足选拔',
      tier: 'M',
      footprint: { w: 5.2, d: 4.4 },
      x: 26.9,
      z: -0.4,
      rotDeg: 89,
      scale: 0.84,
      triggerRadius: 5.5,
      focusRadius: 6.0,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 43, yawDeg: -28, zoom: 1.12, blend: 0.60 },
    },
    // #13 (19°) 2026·07 Brava 点球舞台
    {
      id: 'pitch',
      title: '13 · 2026·07 Brava 点球',
      tier: 'M',
      footprint: { w: 6.0, d: 4.8 },
      x: 25.8,
      z: 7.9,
      rotDeg: 111,
      scale: 0.86,
      triggerRadius: 5.5,
      focusRadius: 6.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 45, yawDeg: -24, zoom: 1.08, blend: 0.62 },
    },
    // #15 (66°) 2026·10 日本 PORTA 双冠
    {
      id: 'porta_festa',
      title: '15 · 2026·10 日本两冠',
      tier: 'M',
      footprint: { w: 5.2, d: 4.4 },
      x: 11.0,
      z: 22.1,
      rotDeg: 158,
      scale: 0.84,
      triggerRadius: 5.5,
      focusRadius: 6.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 42, yawDeg: -28, zoom: 1.10, blend: 0.60 },
    },
    // 西北侧：球队温馨更衣室（紧凑小巧彩蛋屋）
    {
      id: 'locker',
      title: '球队温馨更衣室',
      tier: 'S',
      footprint: { w: 4.2, d: 3.8 },
      x: -10.8,
      z: -12.8,
      rotDeg: 35,
      scale: 0.62,
      triggerRadius: 4.0,
      focusRadius: 4.8,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -38, zoom: 1.12, blend: 0.64 },
    },
    // 中庭西翼：2034 杯 · 成长看台
    {
      id: 'stadium_2034',
      title: '2034 杯 · 成长看台',
      tier: 'XL',
      footprint: { w: 12.4, d: 12.4 },
      x: -15.6,
      z: 1.4,
      rotDeg: 6,
      scale: 0.76,
      triggerRadius: 9.5,
      focusRadius: 10.8,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 38, yawDeg: -26, zoom: 0.82, blend: 0.72 },
    },
    // 中庭东北：扩建版 同行者大道 · 奖杯打卡长廊
    {
      id: 'brand_reserved',
      title: '同行者大道 · 奖杯打卡廊',
      tier: 'L',
      footprint: { w: 7.4, d: 10.6 },
      x: 12.1,
      z: -8.8,
      rotDeg: 59,
      scale: 1.0,
      triggerRadius: 8.4,
      focusRadius: 8.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 45, yawDeg: -32, zoom: 0.92, blend: 0.52 },
    },
    // 中庭东南：扩建版 全民造梦大营地（可走入营地 + 售卖机/篝火/望远镜 + 跨海栈桥起点）
    {
      id: 'dream_space',
      title: '军工文创 · 造梦大营地',
      tier: 'L',
      footprint: { w: 10.2, d: 7.4 },
      x: 11.6,
      z: 10.6,
      rotDeg: -38,
      scale: 1.0,
      triggerRadius: 8.6,
      focusRadius: 8.4,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 45, yawDeg: -34, zoom: 0.92, blend: 0.54 },
    },
  ],

  // 球衣变身节点（随外环对应车站顺时针排布，带 footprint 与 tier 门禁）
  outfitStations: [
    { id: 'damm',       title: '07 · 2023·04 邝兆镭加盟达姆U14',     tier: 'S', footprint: { w: 4.0, d: 3.6 }, x: -6.7,  z: -23.8, rotDeg: -13 },
    { id: 'villarreal', title: '09 · 2025 刘凯源加盟黄潜 #9',        tier: 'S', footprint: { w: 3.4, d: 3.2 }, x: 9.6,   z: -17.3, rotDeg: 26 },
    { id: 'lamasia',    title: '11 · 2026·05 李昊炎签约拉玛西亚',    tier: 'S', footprint: { w: 4.0, d: 3.6 }, x: 25.5,  z: -8.7,  rotDeg: 67 },
    { id: 'espanyol',   title: '14 · 2026·08 吕孟洋加盟西班牙人',    tier: 'S', footprint: { w: 4.0, d: 3.6 }, x: 21.9,  z: 14.6,  rotDeg: 129 },
  ],

  // 2. 微立面手绘倒影小道具立牌
  standees: [
    { id: 'stand_flag_e',   asset: 'prop_flag',    title: 'Brava 球场小角旗',     x: 22.8,  z: 7.2,   height: 1.15 },
    { id: 'stand_boots_e',  asset: 'prop_boots',   title: '荣耀区球鞋足球立牌',   x: 15.8,  z: -5.2,  height: 1.05 },
    { id: 'stand_trophy_w', asset: 'prop_trophy',  title: '2034 通道金奖杯立牌',  x: -8.6,  z: 2.2,   height: 1.18 },
    { id: 'stand_bottle_l', asset: 'prop_bottle',  title: '更衣室水壶毛巾立牌',   x: -11.4, z: -9.8,  height: 1.08 },
    { id: 'stand_scarf_n',  asset: '@stand_scarf', title: '远征始发助威围巾立牌', x: -15.6, z: -15.2, height: 1.16 },
    { id: 'stand_trophy_i', asset: 'prop_trophy',  title: '意大利冠军金杯立牌',   x: 17.8,  z: -12.4, height: 1.12 },
    { id: 'stand_flag_ent', asset: 'prop_flag',    title: '入园欢迎小角旗',       x: -3.8,  z: 18.0,  height: 1.16 },
  ],

  // 3. 纯净草坪涂鸦点缀
  decals: [
    { id: 'dec_ticket',     asset: '@doodle_ticket',  title: '入园纪念球票速写',     x: -5.4,  z: 16.2,  width: 2.0,  rotDeg: -12,  react: true },
    { id: 'dec_star_ent',   asset: 'doodle_1',        title: '入园口小黄星',         x: -4.6,  z: 18.2,  width: 0.65, rotDeg: 18,   react: false },
    { id: 'dec_sun',        asset: 'doodle_0',        title: '广场橙色小太阳',       x: -5.6,  z: -5.2,  width: 0.95, rotDeg: 10,   react: false, hubOnly: true },
    { id: 'dec_cloud',      asset: 'doodle_3',        title: '广场淡蓝小云朵',       x: -4.4,  z: -6.2,  width: 1.15, rotDeg: -5,   react: false, hubOnly: true },
    { id: 'dec_ball_hub',   asset: 'doodle_5',        title: '广场小足球',           x: 4.6,   z: 5.0,   width: 0.64, rotDeg: -18,  react: true,  hubOnly: true },
    { id: 'dec_ch_paw1',    asset: 'doodle_7',        title: '远征爪印 1',           x: -1.8,  z: -13.2, width: 0.50, rotDeg: -22,  react: false },
    { id: 'dec_ch_paw2',    asset: 'doodle_8',        title: '远征爪印 2',           x: -1.2,  z: -14.8, width: 0.50, rotDeg: -16,  react: false },
    { id: 'dec_ch_paw3',    asset: 'doodle_7',        title: '远征爪印 3',           x: -1.0,  z: -16.4, width: 0.50, rotDeg: -24,  react: false },
    { id: 'dec_cheer',      asset: 'cheer_sketch',    title: '欢呼射门速写',         x: 8.6,   z: -4.8,  width: 2.05, rotDeg: -12,  react: true },
    { id: 'dec_tactics',    asset: '@tactics',        title: '手绘蜡笔战术板',       x: 9.2,   z: 3.4,   width: 2.15, rotDeg: -8,   react: true },
    { id: 'dec_twins',      asset: 'twins_fight',     title: '双胞胎炸毛抢球',       x: -7.8,  z: 5.2,   width: 2.05, rotDeg: 7,    react: true },
    { id: 'dec_whistle',    asset: 'doodle_6',        title: '银色小哨子',           x: -6.8,  z: -2.2,  width: 0.82, rotDeg: -18,  react: true },
    { id: 'dec_slalom',     asset: '@doodle_slalom',  title: '绕桩盘带训练线',       x: 7.4,   z: 8.2,   width: 2.45, rotDeg: -36,  react: true },
    { id: 'dec_heart',      asset: 'doodle_4',        title: '造梦空间小爱心',       x: 0.4,   z: 17.6,  width: 0.64, rotDeg: 14,   react: false },
  ],
  stations: [],
  groundTitles: [],
  sceneryProps: [],
  customProps: [],
};

export function loadManifest() {
  const clone = JSON.parse(JSON.stringify(DEFAULT_MANIFEST));
  try {
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const skipLocalOverrides = Boolean(params && params.has('qa') && params.get('studio') !== '1');
    if (skipLocalOverrides || typeof localStorage === 'undefined') return clone;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return clone;
    const ov = JSON.parse(raw);
    if (ov.stages) {
      ov.stages.forEach((s) => {
        const target = clone.stages.find(it => it.id === s.id);
        if (target) Object.assign(target, s, { cam: { ...target.cam, ...(s.cam || {}) } });
      });
    }
    if (ov.seaBay) {
      Object.assign(clone.seaBay, ov.seaBay);
    }
    if (Array.isArray(ov.outfitStations)) {
      for (const override of ov.outfitStations) {
        const station = clone.outfitStations.find(item => item.id === override?.id);
        if (!station) continue;
        if (Number.isFinite(override.x)) station.x = override.x;
        if (Number.isFinite(override.z)) station.z = override.z;
        if (Number.isFinite(override.rotDeg)) station.rotDeg = override.rotDeg;
      }
    }
    if (ov.standees) {
      ov.standees.forEach((s) => {
        const target = clone.standees.find(it => it.id === s.id);
        if (target) Object.assign(target, s);
      });
    }
    if (ov.decals) {
      ov.decals.forEach((d) => {
        const target = clone.decals.find(it => it.id === d.id);
        if (target) Object.assign(target, d);
      });
    }
    if (Array.isArray(ov.stations)) clone.stations = ov.stations;
    if (Array.isArray(ov.groundTitles)) clone.groundTitles = ov.groundTitles;
    if (Array.isArray(ov.sceneryProps)) clone.sceneryProps = ov.sceneryProps;
    if (Array.isArray(ov.customProps)) clone.customProps = ov.customProps;
  } catch (_) {}
  return clone;
}

export function saveManifestOverrides(manifest) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(manifest));
}

export function clearManifestOverrides() {
  localStorage.removeItem(STORAGE_KEY);
}
