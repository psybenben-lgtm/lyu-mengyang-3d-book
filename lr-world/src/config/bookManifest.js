// ============================================================================
// 绘本世界声明式总清单（Book Manifest · V4 游戏探索地图全局规划）
// 设计原则：
//   - 以「3D球星抽卡孵化台 (0, 0)」作为中央枢纽广场，6 条手绘彩铅导览步道呈星形辐射至各大展区
//   - 正北「九年大事记主题园区」兼具柔和边界感与 U-S 洄游线性导向，终点无缝衔接「2026意大利夺冠空翻主秀场」
//   - 全部 9 大 3D 场景板块尺寸均以 ItalyFlipScene (scale 1.0, 角色 1.24m) 为基准精确校准，零重叠、节奏舒朗
//   - 全部坐标/缩放/旋转/镜头参数均支持按 F2（或 ?studio=1）实时微调、保存或导出 JSON
// ============================================================================

const STORAGE_KEY = 'lyu_book_manifest_overrides_v5';

export const DEFAULT_MANIFEST = {
  version: '5.0.0',
  worldBounds: { limitX: 32, limitZ: 31, paperSize: 600, gridCell: 0.42 },
  groundArt: {
    turfColor: '#D1D9C3',
    turfStripeColor: '#BDC9AF',
    turfStripeWidth: 2.7,
    chalkColor: '#F3E8C9',
    midfieldLineWidth: 23,
    penaltyLineWidth: 16,
  },
  defaultCamera: { pitchDeg: 52, yawDeg: -32, zoom: 1.0 },
  spawn: { x: -3.4, z: 3.1 },
  companionSpawn: { x: 3.1, z: 3.0 },

  // 1. 9 大 3D 互动场景板块（中央抽卡枢纽 + 北部九周年曲水游园 & 2026空翻巅峰 + 东/西/西南/南/东南五大主题岛）
  stages: [
    {
      id: 'gacha',
      title: '中央球星抽卡孵化台',
      x: 0.0,
      z: 0.0,
      rotDeg: 0,
      scale: 0.96,
      triggerRadius: 4.4,
      focusRadius: 5.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 42, yawDeg: -26, zoom: 1.12, blend: 0.56 },
    },
    {
      id: 'chronicle',
      title: '九周年大事记游园 (2017起点)',
      x: -13.5,
      z: -11.5,
      rotDeg: 0,
      scale: 1.0,
      triggerRadius: 4.5,
      focusRadius: 5.6,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -32, zoom: 1.04, blend: 0.48 },
    },
    {
      id: 'italy_flip',
      title: '2026 意大利夺冠空翻主秀场',
      x: 11.0,
      z: -25.7,
      rotDeg: -6.0,
      scale: 1.0,
      triggerRadius: 4.6,
      focusRadius: 5.9,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 40, yawDeg: -30, zoom: 1.08, blend: 0.58 },
    },
    {
      id: 'pitch',
      title: '东翼 · 绿茵点球舞台',
      x: 18.5,
      z: -1.0,
      rotDeg: -6.5,
      scale: 0.96,
      triggerRadius: 3.85,
      focusRadius: 5.2,
      collapseRadius: 7.4,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 45, yawDeg: -24, zoom: 1.08, blend: 0.62 },
    },
    {
      id: 'spain',
      kind: 'spain',
      title: '西翼 · 西班牙黄昏替补席',
      x: -19.0,
      z: -1.5,
      rotDeg: -6.0,
      scale: 0.92,
      triggerRadius: 3.85,
      focusRadius: 5.2,
      collapseRadius: 7.2,
      collapsible: true,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -36, zoom: 1.08, blend: 0.64 },
    },
    {
      id: 'locker',
      title: '西南 · 球队温馨更衣室',
      x: -16.2,
      z: 12.6,
      rotDeg: 0,
      scale: 0.78,
      triggerRadius: 3.85,
      focusRadius: 5.3,
      collapseRadius: 7.4,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -38, zoom: 1.08, blend: 0.66 },
    },
    {
      id: 'suzhou',
      kind: 'suzhou',
      title: '南翼 · 苏州奥体看台',
      x: 0.0,
      z: 14.5,
      rotDeg: 4.5,
      scale: 0.88,
      triggerRadius: 3.95,
      focusRadius: 5.4,
      collapseRadius: 7.4,
      collapsible: true,
      buildSpeed: 1.0,
      cam: { pitchDeg: 43, yawDeg: -28, zoom: 1.06, blend: 0.64 },
    },
    {
      id: 'italy',
      kind: 'italy',
      title: '东南 · 意大利围巾小木屋',
      x: 16.5,
      z: 11.8,
      rotDeg: -6.0,
      scale: 0.92,
      triggerRadius: 3.85,
      focusRadius: 5.2,
      collapseRadius: 7.2,
      collapsible: true,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -26, zoom: 1.08, blend: 0.64 },
    },
    {
      id: 'lamasia',
      kind: 'lamasia',
      title: '南偏东 · 拉玛西亚红蓝拱门',
      x: 8.2,
      z: 20.6,
      rotDeg: 5.0,
      scale: 0.92,
      triggerRadius: 3.85,
      focusRadius: 5.2,
      collapseRadius: 7.2,
      collapsible: true,
      buildSpeed: 1.0,
      cam: { pitchDeg: 43, yawDeg: -30, zoom: 1.08, blend: 0.65 },
    },
  ],

  // 2. 树立在纸面上的微立面手绘倒影纸牌（围绕中央枢纽与各大展区入口形成精致视觉锚点）
  standees: [
    { id: 'stand_flag_e',   asset: 'prop_flag',    title: '东翼球场红黄角旗',   x: 11.4,  z: -2.8,  height: 1.48 },
    { id: 'stand_boots_e',  asset: 'prop_boots',   title: '东翼球鞋足球立牌',   x: 11.8,  z: 1.1,   height: 1.10 },
    { id: 'stand_trophy_w', asset: 'prop_trophy',  title: '更衣室金奖杯立牌',   x: -10.4, z: 7.2,   height: 1.32 },
    { id: 'stand_bottle_l', asset: 'prop_bottle',  title: '更衣室水壶毛巾立牌', x: -19.2, z: 14.4,  height: 1.20 },
    { id: 'stand_scarf_n',  asset: '@stand_scarf', title: '大事记助威围巾立牌', x: -7.2,  z: -8.6,  height: 1.32 },
    { id: 'stand_trophy_i', asset: 'prop_trophy',  title: '东南意式金杯立牌',   x: 11.4,  z: 8.4,   height: 1.24 },
    { id: 'stand_bottle_s', asset: 'prop_bottle',  title: '西翼场边补给立牌',   x: -12.6, z: -3.2,  height: 1.16 },
    { id: 'stand_flag_lm',  asset: 'prop_flag',    title: '拉玛西亚红蓝角旗',   x: 5.4,   z: 16.8,  height: 1.36 },
  ],

  // 3. 平铺在方格手账纸上的彩铅故事涂鸦与放射探索路标
  decals: [
    // 【中央枢纽广场 (0, 0) 专属组】开场封面期自动隐身，切入 2.5D 漫游后与中央抽卡机一同亮相！
    { id: 'dec_hub_ring',   asset: '@hub_plaza_ring', title: '中央抽卡广场手绘中圈', x: 0.0,   z: 0.0,   width: 8.40, rotDeg: 0,    react: false, hubOnly: true },
    { id: 'dec_hall_title', asset: '@hall_title',     title: '九周年展馆地面大标题', x: 0.8,   z: -5.3,  width: 5.40, rotDeg: 0,    react: true,  hubOnly: true },
    { id: 'dec_anniv10',    asset: '@doodle_anniv10', title: '九周年皇冠花环',       x: 5.6,   z: -4.4,  width: 2.35, rotDeg: -6,   react: true,  hubOnly: true },
    { id: 'dec_sun',        asset: 'doodle_0',        title: '橙色小太阳',           x: -7.4,  z: -5.6,  width: 1.02, rotDeg: 10,   react: false, hubOnly: true },
    { id: 'dec_cloud',      asset: 'doodle_3',        title: '淡蓝小云朵',           x: -5.8,  z: -6.2,  width: 1.24, rotDeg: -5,   react: false, hubOnly: true },
    { id: 'dec_ball_hub',   asset: 'doodle_5',        title: '广场小足球',           x: 0.8,   z: 4.9,   width: 0.68, rotDeg: -18,  react: true,  hubOnly: true },
    { id: 'dec_star_hub',   asset: 'doodle_1',        title: '广场小黄星',           x: -4.2,  z: 5.4,   width: 0.68, rotDeg: 16,   react: false, hubOnly: true },

    // 【北线走廊】：中央广场 → 九周年大事记曲水游园 (2017起点)
    { id: 'dec_ch_sign',    asset: '@chronicle_sign', title: '九周年大事记导览路标', x: -6.2,  z: -6.4,  width: 3.15, rotDeg: -12,  react: true },
    { id: 'dec_arr_ch',     asset: '@arrow_red',      title: '北向游园红箭头',       x: -9.6,  z: -8.8,  width: 1.42, rotDeg: -140, react: false },
    { id: 'dec_ch_paw1',    asset: 'doodle_7',        title: '游园入口爪印 1',       x: -7.4,  z: -7.6,  width: 0.54, rotDeg: -42,  react: false },
    { id: 'dec_ch_paw2',    asset: 'doodle_8',        title: '游园入口爪印 2',       x: -8.4,  z: -8.2,  width: 0.54, rotDeg: -34,  react: false },
    { id: 'dec_ch_paw3',    asset: 'doodle_7',        title: '游园入口爪印 3',       x: -10.8, z: -9.8,  width: 0.54, rotDeg: -40,  react: false },
    { id: 'dec_ch_star',    asset: 'doodle_1',        title: '游园入口小黄星',       x: -11.6, z: -8.4,  width: 0.72, rotDeg: 14,   react: false },
    { id: 'dec_ch_ball',    asset: 'doodle_5',        title: '游园入口小足球',       x: -16.8, z: -10.0, width: 0.70, rotDeg: 22,   react: true },

    // 【东线走廊】：中央广场 → 绿茵点球舞台 (17.5, -1.5)
    { id: 'dec_paw_e1',     asset: 'doodle_7',        title: '东向猫爪印 1',         x: 5.4,   z: -0.6,  width: 0.52, rotDeg: 82,   react: false },
    { id: 'dec_paw_e2',     asset: 'doodle_8',        title: '东向猫爪印 2',         x: 6.6,   z: -0.9,  width: 0.52, rotDeg: 92,   react: false },
    { id: 'dec_arr_p',      asset: '@arrow_orange',   title: '球场引导橙箭头',       x: 9.2,   z: -1.4,  width: 1.40, rotDeg: 8,    react: false },
    { id: 'dec_tactics',    asset: '@tactics',        title: '手绘蜡笔战术板',       x: 8.6,   z: 1.8,   width: 2.65, rotDeg: -10,  react: true },
    { id: 'dec_cheer',      asset: 'cheer_sketch',    title: '欢呼射门速写',         x: 12.6,  z: -5.4,  width: 2.55, rotDeg: -8,   react: true },
    { id: 'dec_star_e',     asset: 'doodle_1',        title: '东侧黄色小星星',       x: 13.4,  z: 2.4,   width: 0.64, rotDeg: 15,   react: false },

    // 【西线走廊】：中央广场 → 西班牙黄昏替补席 (-18.5, -1.8)
    { id: 'dec_nap',        asset: 'nap_box',         title: '纸箱打盹速写',         x: -8.6,  z: -1.6,  width: 2.35, rotDeg: -6,   react: true },
    { id: 'dec_arr_es',     asset: '@arrow_green',    title: '黄昏席引导绿箭头',     x: -11.4, z: -1.4,  width: 1.38, rotDeg: 174,  react: false },
    { id: 'dec_rainbow',    asset: '@doodle_rainbow', title: '雨后彩虹与创可贴',     x: -13.6, z: -5.6,  width: 2.45, rotDeg: -9,   react: true },
    { id: 'dec_cloud_es',   asset: 'doodle_3',        title: '西翼小云朵',           x: -15.2, z: 2.2,   width: 1.32, rotDeg: 6,    react: false },
    { id: 'dec_whistle',    asset: 'doodle_6',        title: '银色小哨子',           x: -7.8,  z: 0.9,   width: 0.88, rotDeg: -18,  react: true },

    // 【西南线走廊】：中央广场 → 球队温馨更衣室 (-16.2, 12.6)
    { id: 'dec_twins',      asset: 'twins_fight',     title: '双胞胎炸毛抢球',       x: -8.8,  z: 8.0,   width: 2.65, rotDeg: 7,    react: true },
    { id: 'dec_arr_l',      asset: '@arrow_blue',     title: '更衣室引导蓝箭头',     x: -10.8, z: 9.2,   width: 1.38, rotDeg: -142, react: false },
    { id: 'dec_star_b',     asset: 'doodle_2',        title: '西南蓝色小星星',       x: -12.6, z: 6.4,   width: 0.64, rotDeg: -12,  react: false },
    { id: 'dec_heart',      asset: 'doodle_4',        title: '更衣室粉色小爱心',     x: -11.2, z: 14.8,  width: 0.66, rotDeg: 14,   react: false },

    // 【正南线走廊】：中央广场 → 苏州奥体看台 (0.0, 14.5)
    { id: 'dec_arr_sz',     asset: '@arrow_red',      title: '奥体引导红箭头',       x: 0.2,   z: 7.4,   width: 1.38, rotDeg: 90,   react: false },
    { id: 'dec_ticket',     asset: '@doodle_ticket',  title: '奥体纪念球票速写',     x: -3.6,  z: 9.8,   width: 2.35, rotDeg: -9,   react: true },
    { id: 'dec_horn_s',     asset: '@doodle_horn',    title: '助威喇叭与音符',       x: 4.0,   z: 9.6,   width: 2.05, rotDeg: 14,   react: true },
    { id: 'dec_star_sz',    asset: 'doodle_1',        title: '南侧小金星',           x: -5.4,  z: 14.2,  width: 0.68, rotDeg: 22,   react: false },

    // 【东南线走廊】：中央广场 → 意大利围巾小木屋 (16.5, 11.8) & 拉玛西亚拱门 (8.2, 20.6)
    { id: 'dec_slalom',     asset: '@doodle_slalom',  title: '绕桩盘带训练线',       x: 8.6,   z: 5.4,   width: 3.50, rotDeg: -34,  react: true },
    { id: 'dec_arr_it',     asset: '@arrow_gold',     title: '夺冠角引导金箭头',     x: 11.6,  z: 8.6,   width: 1.38, rotDeg: -36,  react: false },
    { id: 'dec_pizza',      asset: '@doodle_pizza',   title: '意式披萨与围巾',       x: 10.6,  z: 12.6,  width: 2.35, rotDeg: 9,    react: true },
    { id: 'dec_paw_it1',    asset: 'doodle_7',        title: '东南橘猫爪印 1',       x: 12.6,  z: 6.4,   width: 0.50, rotDeg: -42,  react: false },
    { id: 'dec_paw_it2',    asset: 'doodle_8',        title: '东南橘猫爪印 2',       x: 13.6,  z: 7.4,   width: 0.50, rotDeg: -32,  react: false },
    { id: 'dec_heart_it',   asset: 'doodle_4',        title: '夺冠粉爱心',           x: 20.0,  z: 9.6,   width: 0.68, rotDeg: -15,  react: false },

    { id: 'dec_arr_lm',     asset: '@arrow_purple',   title: '拉玛西亚引导紫箭头',   x: 5.8,   z: 15.2,  width: 1.36, rotDeg: 58,   react: false },
    { id: 'dec_magic',      asset: '@doodle_magic',   title: '魔法礼帽三球速写',     x: 3.4,   z: 19.6,  width: 2.25, rotDeg: -10,  react: true },
    { id: 'dec_sub',        asset: '@doodle_sub',     title: '黄色小潜艇涂鸦',       x: 13.4,  z: 18.8,  width: 2.30, rotDeg: 8,    react: true },
    { id: 'dec_star_lm',    asset: 'doodle_2',        title: '拱门旁蓝星星',         x: 4.8,   z: 22.8,  width: 0.66, rotDeg: -18,  react: false },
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
