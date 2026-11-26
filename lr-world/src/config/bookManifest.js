// ============================================================================
// 绘本世界声明式总清单（Book Manifest）
// 作用：将画布上的贴纸、微立面纸牌、3D 互动场景板块的坐标/缩放/旋转/相机微调全部数据化。
// 后续新增 B/C/D 场景或微调布局，只需修改此清单或通过 ?studio=1（快捷键 F2）可视化导出覆盖。
// ============================================================================

const STORAGE_KEY = 'lyu_book_manifest_overrides_v1';

export const DEFAULT_MANIFEST = {
  version: '1.0.0',
  worldBounds: { limitX: 22, limitZ: 20, paperSize: 600, gridCell: 0.42 },
  defaultCamera: { pitchDeg: 52, yawDeg: -32, zoom: 1.0 },
  spawn: { x: -2.15, z: 1.05 },

  // 1. 3D 互动场景板块（支持外部制作好后按统一契约挂载）
  stages: [
    {
      id: 'pitch',
      title: '绿茵点球舞台',
      x: 12.4,
      z: -6.8,
      rotDeg: -6.9,          // 轻微手账歪角
      scale: 1.0,
      triggerRadius: 3.65,   // 踩入自动触发生长的半径
      focusRadius: 5.0,      // 保持专属微调视角的半径（走出自动恢复 52°/-32°）
      buildSpeed: 1.0,       // 0→1 生长节拍倍率（越小越慢越从容）
      cam: { pitchDeg: 46, yawDeg: -24, zoom: 1.08, blend: 0.62 },
    },
    {
      id: 'locker',
      title: '球队温馨更衣室',
      x: -12.2,
      z: 7.6,
      rotDeg: 0,
      scale: 0.72,
      triggerRadius: 3.65,
      focusRadius: 5.2,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -38, zoom: 1.10, blend: 0.68 },
    },
  ],

  // 2. 树立在纸面上的微立面手绘纸牌（自动带地面柔和倒影 + 接触阴影 + 靠近Q弹反馈）
  standees: [
    { id: 'stand_flag',   asset: 'prop_flag',   title: '红黄角旗立牌', x: 8.6,   z: -4.6, height: 1.48 },
    { id: 'stand_boots',  asset: 'prop_boots',  title: '球鞋足球立牌', x: 9.2,   z: -1.2, height: 1.08 },
    { id: 'stand_trophy', asset: 'prop_trophy', title: '金奖杯立牌',   x: -8.2,  z: 3.8,  height: 1.30 },
    { id: 'stand_bottle', asset: 'prop_bottle', title: '水壶毛巾立牌', x: -15.4, z: 9.2,  height: 1.20 },
  ],

  // 3. 平铺在方格手账纸上的彩铅故事涂鸦贴纸
  decals: [
    { id: 'dec_nap',      asset: 'nap_box',       title: '纸箱打盹速写',   x: -5.2, z: -2.0, width: 2.35, rotDeg: -6,   react: true },
    { id: 'dec_twins',    asset: 'twins_fight',   title: '双胞胎炸毛抢球', x: -4.6, z: 2.8,  width: 2.70, rotDeg: 7,    react: true },
    { id: 'dec_sun',      asset: 'doodle_0',      title: '橙色小太阳',     x: 4.3,  z: -3.4, width: 1.05, rotDeg: 8,    react: false },
    { id: 'dec_cloud',    asset: 'doodle_3',      title: '淡蓝小云朵',     x: 5.4,  z: -2.9, width: 1.25, rotDeg: -4,   react: false },
    { id: 'dec_paw1',     asset: 'doodle_7',      title: '橘猫爪印 1',     x: 3.4,  z: -0.4, width: 0.52, rotDeg: 26,   react: false },
    { id: 'dec_paw2',     asset: 'doodle_8',      title: '橘猫爪印 2',     x: 4.2,  z: -1.1, width: 0.50, rotDeg: 38,   react: false },
    { id: 'dec_paw3',     asset: 'doodle_7',      title: '橘猫爪印 3',     x: 5.0,  z: -1.8, width: 0.52, rotDeg: 28,   react: false },
    { id: 'dec_arr_p',    asset: '@arrow_orange', title: '球场引导橙箭头', x: 6.3,  z: -2.8, width: 1.35, rotDeg: 28,   react: false },
    { id: 'dec_tactics',  asset: '@tactics',      title: '手绘蜡笔战术板', x: 6.3,  z: 0.8,  width: 2.65, rotDeg: -11,  react: true },
    { id: 'dec_cheer',    asset: 'cheer_sketch',  title: '欢呼射门速写',   x: 8.0,  z: -7.2, width: 2.55, rotDeg: -8,   react: true },
    { id: 'dec_star_y',   asset: 'doodle_1',      title: '黄色小星星',     x: 9.6,  z: -2.4, width: 0.62, rotDeg: 15,   react: false },
    { id: 'dec_ball',     asset: 'doodle_5',      title: '涂鸦小足球',     x: 4.6,  z: 2.3,  width: 0.68, rotDeg: -20,  react: true },
    { id: 'dec_arr_l',    asset: '@arrow_blue',   title: '更衣室引导蓝箭头', x: -7.2, z: 4.8, width: 1.35, rotDeg: -152, react: false },
    { id: 'dec_whistle',  asset: 'doodle_6',      title: '银色小哨子',     x: -5.6, z: 0.9,  width: 0.88, rotDeg: -18,  react: true },
    { id: 'dec_star_b',   asset: 'doodle_2',      title: '蓝色小星星',     x: -8.5, z: 2.8,  width: 0.62, rotDeg: -12,  react: false },
    { id: 'dec_heart',    asset: 'doodle_4',      title: '粉色小爱心',     x: -8.0, z: 9.8,  width: 0.62, rotDeg: 14,   react: false },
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
