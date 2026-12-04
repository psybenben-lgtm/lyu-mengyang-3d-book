// ============================================================================
// 绘本世界声明式总清单（Book Manifest · V6 小星球绿茵游园重构版）
// 设计原则：
//   - 无缝延展的绿茵条纹草地底盘（无悬浮小岛边界、无高架过头铁路）
//   - 默认镜头角度锁定 Pitch 52° / Yaw -32° / Zoom 1.0，丝毫不改
//   - 由南侧「入园站」启程，沿自由踏石步道步入中央「星光广场·射门扭蛋塔」
//   - 环园贴地「九年远征列车」串联北方各年份站台与预留事件展区，东北融合 2026 冠军港双主舞台
//   - 全部 11 大模块化板块支持按 F2（或 ?studio=1）实时拖动、缩放、微调镜头与导出 JSON
// ============================================================================

const STORAGE_KEY = 'lyu_book_manifest_overrides_v6';

export const DEFAULT_MANIFEST = {
  version: '6.0.0',
  worldBounds: { limitX: 50, limitZ: 48, paperSize: 900, gridCell: 0.42 },
  groundArt: {
    turfColor: '#D1D9C3',
    turfStripeColor: '#BDC9AF',
    turfStripeWidth: 2.7,
    chalkColor: '#F3E8C9',
    midfieldLineWidth: 23,
    penaltyLineWidth: 16,
  },
  defaultCamera: { pitchDeg: 52, yawDeg: -32, zoom: 1.0 },
  spawn: { x: -12.0, z: 32.2 },
  companionSpawn: { x: -9.5, z: 31.6 },

  // 1. 11 大模块化 3D 场景板块（均实现 Scene Cartridge 标准契约，后续可独立热插拔替换模型）
  stages: [
    {
      id: 'entrance',
      title: '入园站 · 欢迎拱门',
      x: -10.2,
      z: 22.8,
      rotDeg: 22,
      scale: 1.0,
      triggerRadius: 7.5,
      focusRadius: 6.0,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 47, yawDeg: -32, zoom: 1.04, blend: 0.45 },
    },
    {
      id: 'gacha',
      title: '星光广场 · 射门扭蛋塔',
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
      title: '九年远征列车 · 环园铁路',
      x: 0.0,
      z: -30.5,
      rotDeg: 0,
      scale: 1.0,
      triggerRadius: 8.0,
      focusRadius: 6.0,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -32, zoom: 1.02, blend: 0.46 },
    },
    {
      id: 'italy_flip',
      title: '2026 冠军港 · 意大利夺冠空翻',
      x: 18.5,
      z: -14.5,
      rotDeg: -14,
      scale: 1.0,
      triggerRadius: 6.2,
      focusRadius: 7.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 40, yawDeg: -30, zoom: 1.08, blend: 0.58 },
    },
    {
      id: 'roman_port',
      title: '罗马中餐馆 · 奖杯驿站',
      x: 28.5,
      z: -6.5,
      rotDeg: 78,
      scale: 1.0,
      triggerRadius: 5.0,
      focusRadius: 5.5,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -38, zoom: 1.12, blend: 0.55 },
    },
    {
      id: 'pitch',
      title: '2026 冠军港 · Brava 点球舞台',
      x: 25.5,
      z: 4.5,
      rotDeg: -8,
      scale: 0.96,
      triggerRadius: 5.5,
      focusRadius: 6.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 45, yawDeg: -24, zoom: 1.08, blend: 0.62 },
    },
    {
      id: 'locker',
      title: '球队温馨更衣室',
      x: -12.8,
      z: -2.5,
      rotDeg: -16,
      scale: 0.80,
      triggerRadius: 4.5,
      focusRadius: 5.4,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -38, zoom: 1.08, blend: 0.64 },
    },
    {
      id: 'stadium_2034',
      title: '2034 杯 · 成长看台',
      x: -25.5,
      z: 4.5,
      rotDeg: 0,
      scale: 1.0,
      triggerRadius: 9.5,
      focusRadius: 10.5,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 46, yawDeg: -26, zoom: 0.92, blend: 0.54 },
    },
    {
      id: 'tsinghua',
      title: '清华园转角 · 隐藏彩蛋',
      x: -21.0,
      z: -15.5,
      rotDeg: 18,
      scale: 1.0,
      triggerRadius: 5.8,
      focusRadius: 6.4,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -24, zoom: 1.10, blend: 0.58 },
    },
    {
      id: 'brand_reserved',
      title: '同行者大道 · 品牌VI预留区',
      x: 17.5,
      z: 16.5,
      rotDeg: -42,
      scale: 1.0,
      triggerRadius: 7.5,
      focusRadius: 7.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 46, yawDeg: -34, zoom: 1.00, blend: 0.52 },
    },
    {
      id: 'dream_space',
      title: '全民共创 · 造梦空间',
      x: 3.5,
      z: 25.5,
      rotDeg: 0,
      scale: 1.0,
      triggerRadius: 7.8,
      focusRadius: 7.5,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 49, yawDeg: -32, zoom: 1.00, blend: 0.54 },
    },
  ],

  // 2. 树立在绿茵纸面上的微立面手绘倒影小道具立牌（错开所有建筑、站台与铁轨，零穿模）
  standees: [
    { id: 'stand_flag_e',   asset: 'prop_flag',    title: 'Brava 球场红黄角旗',   x: 20.6,  z: 2.2,   height: 1.44 },
    { id: 'stand_boots_e',  asset: 'prop_boots',   title: '冠军港球鞋足球立牌',   x: 21.8,  z: 7.8,   height: 1.12 },
    { id: 'stand_trophy_w', asset: 'prop_trophy',  title: '2034 通道金奖杯立牌',  x: -16.8, z: 3.2,   height: 1.30 },
    { id: 'stand_bottle_l', asset: 'prop_bottle',  title: '更衣室水壶毛巾立牌',   x: -15.6, z: -4.2,  height: 1.18 },
    { id: 'stand_scarf_n',  asset: '@stand_scarf', title: '远征始发助威围巾立牌', x: -17.5, z: -23.5, height: 1.32 },
    { id: 'stand_trophy_i', asset: 'prop_trophy',  title: '意大利冠军金杯立牌',   x: 13.8,  z: -10.8, height: 1.24 },
    { id: 'stand_flag_ent', asset: 'prop_flag',    title: '入园欢迎小角旗',       x: -6.8,  z: 22.8,  height: 1.30 },
  ],

  // 3. 平铺在绿茵草面上的手绘彩铅故事涂鸦与导览路标（保留原有小趣味，零模型重叠防屏闪）
  decals: [
    // 入园小径迎宾涂鸦
    { id: 'dec_ticket',     asset: '@doodle_ticket',  title: '入园纪念球票速写',     x: -9.8,  z: 18.8,  width: 2.35, rotDeg: -12,  react: true },
    { id: 'dec_arr_ent',    asset: '@arrow_red',      title: '入园向广场红箭头',     x: -7.2,  z: 14.5,  width: 1.42, rotDeg: -56,  react: false },
    { id: 'dec_star_ent',   asset: 'doodle_1',        title: '入园口小黄星',         x: -12.6, z: 20.6,  width: 0.70, rotDeg: 18,   react: false },

    // 中央星光广场外缘点缀
    { id: 'dec_hall_title', asset: '@hall_title',     title: '九周年展馆地面大标题', x: -0.6,  z: 9.2,   width: 5.20, rotDeg: 0,    react: true,  hubOnly: true },
    { id: 'dec_anniv10',    asset: '@doodle_anniv10', title: '九周年皇冠花环',       x: 6.2,   z: -6.2,  width: 2.35, rotDeg: -8,   react: true,  hubOnly: true },
    { id: 'dec_sun',        asset: 'doodle_0',        title: '广场橙色小太阳',       x: -7.8,  z: -6.4,  width: 1.02, rotDeg: 10,   react: false, hubOnly: true },
    { id: 'dec_cloud',      asset: 'doodle_3',        title: '广场淡蓝小云朵',       x: -6.0,  z: -7.4,  width: 1.24, rotDeg: -5,   react: false, hubOnly: true },
    { id: 'dec_ball_hub',   asset: 'doodle_5',        title: '广场小足球',           x: 4.8,   z: 5.6,   width: 0.68, rotDeg: -18,  react: true,  hubOnly: true },

    // 北向远征铁路导览涂鸦
    { id: 'dec_ch_sign',    asset: '@chronicle_sign', title: '九周年远征导览路标',   x: -5.4,  z: -12.5, width: 3.15, rotDeg: -10,  react: true },
    { id: 'dec_ch_paw1',    asset: 'doodle_7',        title: '远征爪印 1',           x: -4.2,  z: -15.4, width: 0.54, rotDeg: -22,  react: false },
    { id: 'dec_ch_paw2',    asset: 'doodle_8',        title: '远征爪印 2',           x: -3.2,  z: -16.8, width: 0.54, rotDeg: -16,  react: false },
    { id: 'dec_ch_paw3',    asset: 'doodle_7',        title: '远征爪印 3',           x: -2.4,  z: -18.4, width: 0.54, rotDeg: -24,  react: false },

    // 东北向 2026 冠军港走廊
    { id: 'dec_cheer',      asset: 'cheer_sketch',    title: '欢呼射门速写',         x: 11.2,  z: -7.6,  width: 2.55, rotDeg: -12,  react: true },
    { id: 'dec_tactics',    asset: '@tactics',        title: '手绘蜡笔战术板',       x: 13.8,  z: 2.2,   width: 2.65, rotDeg: -8,   react: true },
    { id: 'dec_pizza',      asset: '@doodle_pizza',   title: '意式披萨与围巾',       x: 23.2,  z: -9.8,  width: 2.20, rotDeg: 11,   react: true },
    { id: 'dec_arr_it',     asset: '@arrow_gold',     title: '冠军港引导金箭头',     x: 11.4,  z: -4.2,  width: 1.38, rotDeg: -28,  react: false },

    // 西线更衣室 → 2034 杯走廊
    { id: 'dec_twins',      asset: 'twins_fight',     title: '双胞胎炸毛抢球',       x: -9.8,  z: 4.8,   width: 2.55, rotDeg: 7,    react: true },
    { id: 'dec_nap',        asset: 'nap_box',         title: '纸箱打盹速写',         x: -17.4, z: -7.8,  width: 2.25, rotDeg: -6,   react: true },
    { id: 'dec_rainbow',    asset: '@doodle_rainbow', title: '雨后彩虹与创可贴',     x: -16.6, z: 11.8,  width: 2.35, rotDeg: -9,   react: true },
    { id: 'dec_whistle',    asset: 'doodle_6',        title: '银色小哨子',           x: -8.6,  z: -1.4,  width: 0.88, rotDeg: -18,  react: true },

    // 东南同行者大道 & 南方造梦空间
    { id: 'dec_slalom',     asset: '@doodle_slalom',  title: '绕桩盘带训练线',       x: 9.2,   z: 8.6,   width: 3.20, rotDeg: -36,  react: true },
    { id: 'dec_horn_s',     asset: '@doodle_horn',    title: '助威喇叭与音符',       x: 1.8,   z: 15.6,  width: 2.00, rotDeg: 14,   react: true },
    { id: 'dec_magic',      asset: '@doodle_magic',   title: '魔法礼帽三球速写',     x: 10.6,  z: 22.8,  width: 2.20, rotDeg: -10,  react: true },
    { id: 'dec_sub',        asset: '@doodle_sub',     title: '黄色小潜艇涂鸦',       x: 18.6,  z: -24.8, width: 2.20, rotDeg: 8,    react: true },
    { id: 'dec_heart',      asset: 'doodle_4',        title: '造梦空间小爱心',       x: -2.2,  z: 21.8,  width: 0.68, rotDeg: 14,   react: false },
  ],
};

export function loadManifest() {
  const clone = JSON.parse(JSON.stringify(DEFAULT_MANIFEST));
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return clone;
    const ov = JSON.parse(raw);
    if (ov.stages) {
      ov.stages.forEach((s) => {
        const target = clone.stages.find(it => it.id === s.id);
        if (target) Object.assign(target, s, { cam: { ...target.cam, ...(s.cam || {}) } });
      });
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
