// ============================================================================
// 绘本世界声明式总清单（Book Manifest · 7大分区全景沙盘版）
// 布局原则：
//   - 围绕星光抽卡广场 (0, 1.0) 构建七大清晰分区：
//     01 入园欢迎站 (0, 14.8) · 02 星光抽卡 (0, 1.0) · 03 2034杯成长看台 (-15.2, 0.2)
//     04 远征列车北弧 (z≈-12, 6大实机事件) · 05 同行者荣誉 (12.4, 9.8)
//     06 军工造梦营 (-12.2, 10.6) · 07 出海码头右翼海湾 (29.0, -0.2)
//   - 仅 ?studio=1 模式才读取 localStorage 覆盖，确保代码调整立即生效
// ============================================================================

const STORAGE_KEY = 'lyu_book_manifest_overrides_v13_0';

// 保留演化节拍常量供兼容模块引用
export const OUTFIT_SHOW_TIMING = {
  takeoff: 0.17,
  revealStart: 0.32,
  burst: 0.49,
  revealEnd: 0.60,
  land: 0.82,
  duration: 1.58,
};

export const ENTRY_STOMP_TIMING = {
  impact: 0.36,
  reveal: 0.44,
  release: 0.68,
  effectEnd: 1.05,
};

export const DEFAULT_MANIFEST = {
  version: '13.0.0',
  worldBounds: { limitX: 54, limitZ: 46, discRadius: 36.0, walkRadius: 31.5, paperSize: 600, gridCell: 0.42 },
  railway: {
    controlPoints: [
      [-21.8, -16.2],
      [-14.4, -18.4],
      [-7.0, -19.8],
      [0.0, -20.3],
      [7.0, -19.8],
      [14.4, -18.4],
      [19.8, -16.4],
      [22.2, -19.6],
      [17.4, -23.0],
      [7.8, -24.2],
      [-7.8, -24.2],
      [-18.6, -23.0],
      [-24.4, -19.4],
    ],
  },
  seaBay: {
    id: 'sea_bay',
    title: '07 出海码头 · 远征海湾',
    cx: 29.0,
    cz: -0.2,
    bayRadius: 12.6,
    pierStart: [12.6, -0.2],
    pierCross: [15.4, -0.2],
    pierEnd: [19.2, -0.2],
    dockPos: [19.8, -0.2],
    dockYaw: 1.57,
    triggerRadius: 14.5,
    focusRadius: 11.5,
  },
  groundArt: {
    turfColor: '#B8CA9E',
    turfStripeColor: '#B0C494',
    turfStripeWidth: 2.8,
    chalkColor: '#F3EDE2',
    midfieldLineWidth: 22,
    penaltyLineWidth: 16,
  },
  defaultCamera: { pitchDeg: 32, yawDeg: -7, zoom: 0.92 },
  spawn: { x: 1.4, z: 19.2 },
  companionSpawn: { x: 3.0, z: 18.8 },

  // 核心 3D 场景板块清单（7 大主题分区 + 6 大远征列车实机事件站台）
  stages: [
    {
      id: 'entrance',
      title: '01 入园欢迎站 · 十周年迎宾拱门',
      tier: 'L',
      footprint: { w: 8.6, d: 4.4 },
      x: 1.4,
      z: 16.4,
      rotDeg: 0,
      scale: 1.0,
      triggerRadius: 7.5,
      focusRadius: 6.2,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 30, yawDeg: -6, zoom: 1.04, blend: 0.48 },
    },
    {
      id: 'gacha',
      title: '02 星光抽卡广场 · 射门扭蛋塔',
      tier: 'XL',
      footprint: { w: 8.4, d: 8.4 },
      x: 0.0,
      z: 1.0,
      rotDeg: 0,
      scale: 1.08,
      triggerRadius: 8.5,
      focusRadius: 7.5,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 21, yawDeg: -14, zoom: 0.68, blend: 0.90 },
    },
    {
      id: 'stadium_2034',
      title: '03 2034杯【远景壳体】· 成长看台',
      tier: 'XL',
      footprint: { w: 11.4, d: 11.4 },
      x: -15.2,
      z: 0.2,
      rotDeg: 18,
      scale: 0.68,
      triggerRadius: 9.8,
      focusRadius: 10.5,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 36, yawDeg: -2, zoom: 0.76, blend: 0.96 },
    },
    {
      id: 'locker',
      title: '隐藏彩蛋 · 球队更衣室',
      tier: 'S',
      footprint: { w: 4.2, d: 3.8 },
      x: -21.2,
      z: -8.0,
      rotDeg: 28,
      scale: 0.78,
      triggerRadius: 4.2,
      focusRadius: 4.6,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 30, yawDeg: -14, zoom: 1.12, blend: 0.64 },
    },
    {
      id: 'trophy_gallery',
      title: '08 荣耀纪念台 · 荣耀喷泉庭院',
      tier: 'L',
      footprint: { w: 11.0, d: 8.6 },
      x: 9.8,
      z: -5.8,
      rotDeg: 6,
      scale: 1.28,
      triggerRadius: 8.2,
      focusRadius: 8.0,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 32, yawDeg: -6, zoom: 0.80, blend: 0.88 },
    },
    {
      id: 'brand_reserved',
      title: '05 小将品牌馆',
      tier: 'L',
      footprint: { w: 9.2, d: 6.6 },
      x: 13.4,
      z: 9.8,
      rotDeg: 10,
      scale: 1.0,
      triggerRadius: 6.8,
      focusRadius: 6.8,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 31, yawDeg: -10, zoom: 0.94, blend: 0.86 },
    },
    {
      id: 'dream_space',
      title: '06 军工造梦营 · 露营共创基地',
      tier: 'L',
      footprint: { w: 12.8, d: 8.6 },
      x: -13.6,
      z: 13.8,
      rotDeg: -12,
      scale: 1.0,
      triggerRadius: 8.8,
      focusRadius: 8.6,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 31, yawDeg: -8, zoom: 0.80, blend: 0.62 },
    },
    // 04 远征列车北弧 · 2017 一纸招募 + 2018 星空杯 + 2026 年 6 大实机事件站台（北移留出中东侧奖杯荣耀大展区）
    {
      id: 'recruit',
      title: '04-1【近景交互】2017 一纸招募',
      tier: 'M',
      footprint: { w: 4.8, d: 3.8 },
      x: -18.6,
      z: -14.6,
      rotDeg: 14,
      scale: 0.90,
      thumbScale: 1.48,
      triggerRadius: 4.4,
      focusRadius: 4.6,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 44, yawDeg: -30, zoom: 1.42, blend: 0.96 },
    },
    {
      id: 'star_cup',
      title: '04-2【近景交互】2018 星空杯',
      tier: 'M',
      footprint: { w: 4.8, d: 3.8 },
      x: -13.4,
      z: -16.2,
      rotDeg: 10,
      scale: 0.80,
      thumbScale: 1.48,
      triggerRadius: 4.4,
      focusRadius: 4.6,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 34, yawDeg: -10, zoom: 1.42, blend: 0.96 },
    },
    {
      id: 'italy_flip',
      title: '04-3【近景交互】2026 意大利Sigismondi Cup杯',
      tier: 'M',
      footprint: { w: 4.8, d: 3.8 },
      x: -8.2,
      z: -17.1,
      rotDeg: 6,
      scale: 0.90,
      thumbScale: 1.48,
      triggerRadius: 4.4,
      focusRadius: 4.6,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 34, yawDeg: -6, zoom: 1.46, blend: 0.96 },
    },
    {
      id: 'lamasia_2026',
      title: '04-4【近景交互】2026 拉玛西亚',
      tier: 'M',
      footprint: { w: 4.8, d: 3.8 },
      x: -3.0,
      z: -17.4,
      rotDeg: 2,
      scale: 0.96,
      thumbScale: 1.48,
      triggerRadius: 4.4,
      focusRadius: 4.6,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 34, yawDeg: -58, zoom: 1.14, blend: 0.96 },
    },
    {
      id: 'pitch',
      title: '04-5【近景交互】2026 Brava 点球',
      tier: 'M',
      footprint: { w: 4.8, d: 3.8 },
      x: 2.2,
      z: -17.3,
      rotDeg: -2,
      scale: 0.94,
      thumbScale: 1.48,
      triggerRadius: 4.4,
      focusRadius: 4.6,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 34, yawDeg: 2, zoom: 1.46, blend: 0.96 },
    },
    {
      id: 'espanyol_2026',
      title: '04-6【近景交互】2026 西班牙人',
      tier: 'M',
      footprint: { w: 4.8, d: 3.8 },
      x: 7.4,
      z: -16.7,
      rotDeg: -6,
      scale: 0.98,
      thumbScale: 1.48,
      triggerRadius: 4.4,
      focusRadius: 4.6,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 34, yawDeg: -131, zoom: 1.18, blend: 0.96 },
    },
    {
      id: 'porta_festa',
      title: '04-7【近景交互】2026 日本两天两冠',
      tier: 'M',
      footprint: { w: 4.8, d: 3.8 },
      x: 12.6,
      z: -15.6,
      rotDeg: -10,
      scale: 0.80,
      thumbScale: 1.48,
      triggerRadius: 4.4,
      focusRadius: 4.6,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 34, yawDeg: 10, zoom: 1.40, blend: 0.96 },
    },
    {
      id: 'surf_cup',
      title: '04-8【近景交互】2026 冲浪杯',
      tier: 'M',
      footprint: { w: 4.8, d: 3.8 },
      x: 17.8,
      z: -14.0,
      rotDeg: -14,
      scale: 0.80,
      thumbScale: 1.48,
      triggerRadius: 4.4,
      focusRadius: 4.6,
      collapseRadius: 99,
      collapsible: false,
      buildSpeed: 1.0,
      cam: { pitchDeg: 34, yawDeg: 14, zoom: 1.42, blend: 0.96 },
    },
  ],

  outfitStations: [],
  standees: [],
  decals: [],
  stations: [],
  groundTitles: [],
  sceneryProps: [],
  customProps: [],
};

export function loadManifest() {
  const clone = JSON.parse(JSON.stringify(DEFAULT_MANIFEST));
  try {
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    // 仅 ?studio=1 工作室调参模式才允许读取 localStorage 覆盖，杜绝旧缓存劫持布局
    if (!params || params.get('studio') !== '1' || typeof localStorage === 'undefined') return clone;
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
