// ============================================================================
// 绘本世界声明式总清单（Book Manifest · V10 十周年平铺铁轨 + 紧凑布局版）
// 设计原则：
//   - 全程贴地平铺环园铁轨（flat: true，无 2.65u 高架桥，南口手绘木板平交道口）
//   - 南门前预留 6u × 4.5u 开阔平坦选人广场，西南跟拍视线 100% 零遮挡
//   - 每个 stage / outfitStation 严格声明 footprint { w, d } 与 tier，受 validate-layout.mjs 门禁保护
//   - 仅 ?studio=1 模式才读取 localStorage 覆盖，确保代码调整立即生效
// ============================================================================

const STORAGE_KEY = 'lyu_book_manifest_overrides_v10';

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
  version: '10.0.0',
  worldBounds: { limitX: 46, limitZ: 43, discRadius: 50.0, walkRadius: 43.0, paperSize: 900, gridCell: 0.42 },
  railway: {
    rx: 35.8,
    rz: 32.2,
    wave: 0.025,
    bedHalfWidth: 1.05,
    flat: true,
    crossingDeg: 108,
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
  spawn: { x: -10.4, z: 25.4 },
  companionSpawn: { x: -8.6, z: 25.0 },

  // 模块化 3D 场景板块清单（每个板块含 tier 与旋转 OBB footprint）
  stages: [
    {
      id: 'entrance',
      title: '入园站 · 十周年欢迎拱门',
      tier: 'L',
      footprint: { w: 8.8, d: 4.3 },
      x: -8.8,
      z: 21.8,
      rotDeg: 26,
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
      z: -31.0,
      rotDeg: 0,
      scale: 1.0,
      triggerRadius: 8.0,
      focusRadius: 6.0,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -32, zoom: 1.02, blend: 0.46 },
    },
    // 2017·08 始发站节点：一纸招募
    {
      id: 'recruit_origin',
      title: '2017·08 一纸招募',
      tier: 'M',
      footprint: { w: 4.8, d: 4.2 },
      x: -25.8,
      z: -10.2,
      rotDeg: 36,
      scale: 0.88,
      triggerRadius: 5.5,
      focusRadius: 5.8,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 45, yawDeg: -30, zoom: 1.24, blend: 0.62 },
    },
    // 2018·12 节点：清华附中签约马约翰班
    {
      id: 'tsinghua',
      title: '2018·12 清华附中签约',
      tier: 'M',
      footprint: { w: 5.4, d: 4.6 },
      x: -19.8,
      z: -18.2,
      rotDeg: 22,
      scale: 1.0,
      triggerRadius: 5.8,
      focusRadius: 6.4,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 43, yawDeg: -26, zoom: 1.22, blend: 0.60 },
    },
    // 2018·08 节点：德国广域星空杯夺冠
    {
      id: 'star_movement',
      title: '2018·08 德国星空杯夺冠',
      tier: 'M',
      footprint: { w: 5.4, d: 4.6 },
      x: -11.2,
      z: -23.0,
      rotDeg: 10,
      scale: 1.0,
      triggerRadius: 5.8,
      focusRadius: 6.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 42, yawDeg: -30, zoom: 1.20, blend: 0.60 },
    },
    // 2026 小将的今年荣耀（4月→10月时间线紧凑串联）
    {
      id: 'italy_flip',
      title: '2026·04 意大利夺冠空翻',
      tier: 'M',
      footprint: { w: 5.6, d: 5.2 },
      x: 14.2,
      z: -9.8,
      rotDeg: -24,
      scale: 1.0,
      triggerRadius: 6.0,
      focusRadius: 6.8,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 40, yawDeg: -30, zoom: 1.08, blend: 0.58 },
    },
    {
      id: 'hangzhou_tryout',
      title: '2026·08 杭州女足首批选拔',
      tier: 'M',
      footprint: { w: 5.4, d: 4.6 },
      x: 26.2,
      z: -6.8,
      rotDeg: -16,
      scale: 0.86,
      triggerRadius: 5.5,
      focusRadius: 6.0,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 43, yawDeg: -28, zoom: 1.12, blend: 0.60 },
    },
    {
      id: 'pitch',
      title: '小将的今年荣耀 · Brava 点球舞台',
      tier: 'M',
      footprint: { w: 6.4, d: 5.4 },
      x: 16.4,
      z: -2.2,
      rotDeg: -12,
      scale: 0.90,
      triggerRadius: 5.5,
      focusRadius: 6.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 45, yawDeg: -24, zoom: 1.08, blend: 0.62 },
    },
    {
      id: 'porta_festa',
      title: '2026·10 日本两天两冠',
      tier: 'M',
      footprint: { w: 5.6, d: 5.0 },
      x: 23.4,
      z: 8.6,
      rotDeg: -20,
      scale: 0.88,
      triggerRadius: 5.5,
      focusRadius: 6.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 42, yawDeg: -28, zoom: 1.10, blend: 0.60 },
    },
    {
      id: 'holland_2024',
      title: '2024·05 荷兰风车 Marveld 杯',
      tier: 'M',
      footprint: { w: 5.2, d: 4.0 },
      x: 9.8,
      z: -24.2,
      rotDeg: -14,
      scale: 1.0,
      triggerRadius: 5.5,
      focusRadius: 6.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -24, zoom: 1.08, blend: 0.60 },
    },
    {
      id: 'villarreal_2025',
      title: '2025 西甲 黄潜潜水艇',
      tier: 'M',
      footprint: { w: 5.2, d: 4.0 },
      x: 19.6,
      z: -17.6,
      rotDeg: -24,
      scale: 1.0,
      triggerRadius: 5.5,
      focusRadius: 6.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -28, zoom: 1.08, blend: 0.60 },
    },
    // 西北侧：球队温馨更衣室（紧凑小巧彩蛋屋，距 2034 看台与广场均保持清爽净距）
    {
      id: 'locker',
      title: '球队温馨更衣室',
      tier: 'S',
      footprint: { w: 4.2, d: 3.8 },
      x: -8.8,
      z: -9.6,
      rotDeg: -16,
      scale: 0.62,
      triggerRadius: 4.0,
      focusRadius: 4.8,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -38, zoom: 1.12, blend: 0.64 },
    },
    // 正西压轴终点：2034 杯 · 成长看台（宏观看台环抱 7 届立体赛历球场）
    {
      id: 'stadium_2034',
      title: '2034 杯 · 成长看台',
      tier: 'XL',
      footprint: { w: 16.5, d: 16.5 },
      x: -19.2,
      z: 3.6,
      rotDeg: 0,
      scale: 1.00,
      triggerRadius: 11.5,
      focusRadius: 13.0,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 38, yawDeg: -26, zoom: 0.72, blend: 0.72 },
    },
    // 东南：同行者大道 · 品牌VI展区（面向西南主镜头，双狮与画架正对游客！）
    {
      id: 'brand_reserved',
      title: '同行者大道 · 品牌VI展区',
      tier: 'L',
      footprint: { w: 8.0, d: 7.0 },
      x: 16.4,
      z: 16.8,
      rotDeg: 22,
      scale: 1.0,
      triggerRadius: 7.5,
      focusRadius: 7.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 46, yawDeg: -34, zoom: 1.00, blend: 0.52 },
    },
    // 正南：全民共创 · 造梦空间
    {
      id: 'dream_space',
      title: '全民共创 · 造梦空间',
      tier: 'L',
      footprint: { w: 7.8, d: 6.4 },
      x: 3.4,
      z: 21.4,
      rotDeg: 0,
      scale: 1.0,
      triggerRadius: 7.5,
      focusRadius: 7.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 48, yawDeg: -32, zoom: 1.00, blend: 0.54 },
    },
  ],

  // 球衣变身节点（带 footprint 与 tier 门禁）
  outfitStations: [
    { id: 'damm',       title: '2023·04 邝兆镭加盟达姆U14',       tier: 'S', footprint: { w: 2.8, d: 2.4 }, x: -0.6, z: -24.6, rotDeg: 0 },
    { id: 'villarreal', title: '2025 刘凯源加盟比利亚雷亚尔 #9',  tier: 'S', footprint: { w: 2.8, d: 2.4 }, x: 12.8, z: -18.6, rotDeg: -26 },
    { id: 'lamasia',    title: '2026·06 李昊炎签约拉玛西亚',       tier: 'S', footprint: { w: 2.8, d: 2.4 }, x: 25.4, z: -13.2, rotDeg: -26 },
    { id: 'espanyol',   title: '2026·09 吕孟洋加盟皇家西班牙人',   tier: 'S', footprint: { w: 2.8, d: 2.4 }, x: 27.2, z: 1.6,   rotDeg: -14 },
  ],

  // 2. 微立面手绘倒影小道具立牌（高度严格控制在 1.05 ~ 1.25u，避开路网与入口视线）
  standees: [
    { id: 'stand_flag_e',   asset: 'prop_flag',    title: 'Brava 球场小角旗',     x: 12.6,  z: 1.2,   height: 1.15 },
    { id: 'stand_boots_e',  asset: 'prop_boots',   title: '荣耀区球鞋足球立牌',   x: 12.4,  z: -5.2,  height: 1.05 },
    { id: 'stand_trophy_w', asset: 'prop_trophy',  title: '2034 通道金奖杯立牌',  x: -10.2, z: 3.0,   height: 1.18 },
    { id: 'stand_bottle_l', asset: 'prop_bottle',  title: '更衣室水壶毛巾立牌',   x: -11.6, z: -8.2,  height: 1.08 },
    { id: 'stand_scarf_n',  asset: '@stand_scarf', title: '远征始发助威围巾立牌', x: -18.4, z: -14.2, height: 1.16 },
    { id: 'stand_trophy_i', asset: 'prop_trophy',  title: '意大利冠军金杯立牌',   x: 10.8,  z: -10.8, height: 1.12 },
    { id: 'stand_flag_ent', asset: 'prop_flag',    title: '入园欢迎小角旗',       x: -4.2,  z: 18.2,  height: 1.16 },
  ],

  // 3. 纯净草坪涂鸦点缀
  decals: [
    { id: 'dec_ticket',     asset: '@doodle_ticket',  title: '入园纪念球票速写',     x: -6.2,  z: 16.5,  width: 2.0,  rotDeg: -12,  react: true },
    { id: 'dec_star_ent',   asset: 'doodle_1',        title: '入园口小黄星',         x: -5.2,  z: 18.6,  width: 0.65, rotDeg: 18,   react: false },
    { id: 'dec_sun',        asset: 'doodle_0',        title: '广场橙色小太阳',       x: -6.8,  z: -5.8,  width: 0.95, rotDeg: 10,   react: false, hubOnly: true },
    { id: 'dec_cloud',      asset: 'doodle_3',        title: '广场淡蓝小云朵',       x: -5.2,  z: -6.8,  width: 1.15, rotDeg: -5,   react: false, hubOnly: true },
    { id: 'dec_ball_hub',   asset: 'doodle_5',        title: '广场小足球',           x: 4.8,   z: 5.4,   width: 0.64, rotDeg: -18,  react: true,  hubOnly: true },
    { id: 'dec_ch_paw1',    asset: 'doodle_7',        title: '远征爪印 1',           x: -3.8,  z: -14.2, width: 0.50, rotDeg: -22,  react: false },
    { id: 'dec_ch_paw2',    asset: 'doodle_8',        title: '远征爪印 2',           x: -2.8,  z: -15.6, width: 0.50, rotDeg: -16,  react: false },
    { id: 'dec_ch_paw3',    asset: 'doodle_7',        title: '远征爪印 3',           x: -2.0,  z: -17.2, width: 0.50, rotDeg: -24,  react: false },
    { id: 'dec_cheer',      asset: 'cheer_sketch',    title: '欢呼射门速写',         x: 10.4,  z: -7.8,  width: 2.15, rotDeg: -12,  react: true },
    { id: 'dec_tactics',    asset: '@tactics',        title: '手绘蜡笔战术板',       x: 10.8,  z: 2.2,   width: 2.25, rotDeg: -8,   react: true },
    { id: 'dec_twins',      asset: 'twins_fight',     title: '双胞胎炸毛抢球',       x: -8.6,  z: 5.8,   width: 2.15, rotDeg: 7,    react: true },
    { id: 'dec_whistle',    asset: 'doodle_6',        title: '银色小哨子',           x: -7.2,  z: -2.4,  width: 0.82, rotDeg: -18,  react: true },
    { id: 'dec_slalom',     asset: '@doodle_slalom',  title: '绕桩盘带训练线',       x: 8.6,   z: 8.8,   width: 2.65, rotDeg: -36,  react: true },
    { id: 'dec_heart',      asset: 'doodle_4',        title: '造梦空间小爱心',       x: -1.6,  z: 18.6,  width: 0.64, rotDeg: 14,   react: false },
  ],
};

export function loadManifest() {
  const clone = JSON.parse(JSON.stringify(DEFAULT_MANIFEST));
  try {
    const isStudio =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('studio') === '1';
    if (!isStudio || typeof localStorage === 'undefined') return clone;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return clone;
    const ov = JSON.parse(raw);
    if (ov.stages) {
      ov.stages.forEach((s) => {
        const target = clone.stages.find(it => it.id === s.id);
        if (target) Object.assign(target, s, { cam: { ...target.cam, ...(s.cam || {}) } });
      });
    }
    if (Array.isArray(ov.outfitStations)) {
      for (const override of ov.outfitStations) {
        const station = clone.outfitStations.find(item => item.id === override?.id);
        if (!station) continue;
        if (Number.isFinite(override.x)) station.x = override.x;
        if (Number.isFinite(override.z)) station.z = override.z;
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
  } catch (_) {}
  return clone;
}

export function saveManifestOverrides(manifest) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(manifest));
}

export function clearManifestOverrides() {
  localStorage.removeItem(STORAGE_KEY);
}
