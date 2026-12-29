// ============================================================================
// audioDirector.js — 纯逻辑背景音乐分区路由、教程锁歌隔离与防打架仲裁器
// 零浏览器/WebAudio 依赖，便于 node --test 确定性回归测试
// ============================================================================

export const BGM_TRACKS = ['morning', 'memoir', 'meadow'];

export const ZONE_TO_BGM = Object.freeze({
  // A. 轻松主园组（01_晨光草坪）
  entrance: 'morning',
  gacha: 'morning',
  brand_reserved: 'morning',
  dream_space: 'morning',
  home: 'morning',
  overview: 'morning',
  // B. 回忆故事组（02_星光手账）
  recruit: 'memoir',
  star_cup: 'memoir',
  italy_flip: 'memoir',
  lamasia_2026: 'memoir',
  pitch: 'memoir',
  espanyol_2026: 'memoir',
  porta_festa: 'memoir',
  surf_cup: 'memoir',
  locker: 'memoir',
  trophy_gallery: 'memoir',
  // C. 赛场远航组（03_绿茵晨风）
  stadium_2034: 'meadow',
  cup2034: 'meadow',
  sea_bay: 'meadow',
});

export function resolveZoneBgm(zoneId) {
  if (!zoneId || typeof zoneId !== 'string') return 'morning';
  return ZONE_TO_BGM[zoneId] || 'morning';
}

export function createAudioDirector({
  dwellMs = 1500,
  modalDuck = 0.55,
  cheerDuck = 0.26,
  stingerDuck = 0.45,
} = {}) {
  let currentTrack = 'morning';
  let pendingTrack = null;
  let pendingSince = 0;
  let modalOpen = false;
  let ambienceActive = false;
  let ambienceFactor = 1;
  let cheerUntil = 0;
  let stingerUntil = 0;
  let manualDuck = null;

  function computeDuckFactor(now) {
    let f = 1;
    if (modalOpen) f = Math.min(f, modalDuck);
    if (ambienceActive) f = Math.min(f, ambienceFactor);
    if (now < cheerUntil) f = Math.min(f, cheerDuck);
    if (now < stingerUntil) f = Math.min(f, stingerDuck);
    if (manualDuck !== null) f = Math.min(f, manualDuck);
    return Math.max(0.05, Math.min(1, f));
  }

  function nextDuckChangeAt(now) {
    let next = Infinity;
    if (now < cheerUntil) next = Math.min(next, cheerUntil);
    if (now < stingerUntil) next = Math.min(next, stingerUntil);
    return Number.isFinite(next) ? next : null;
  }

  function evaluate({ zoneId = 'entrance', locked = false, modalOpen: nextModal = false, immediate = false, now = Date.now() } = {}) {
    modalOpen = Boolean(nextModal);
    const desired = locked ? 'morning' : resolveZoneBgm(zoneId);
    let changed = false;

    if (desired === currentTrack) {
      pendingTrack = null;
      pendingSince = 0;
    } else if (immediate || locked) {
      // 显式过场（如进出家园）或进入教程/导览锁定态时，直接顺滑切换，避免顶着上一区曲子讲教程
      currentTrack = desired;
      pendingTrack = null;
      pendingSince = 0;
      changed = true;
    } else {
      if (pendingTrack !== desired) {
        pendingTrack = desired;
        pendingSince = now;
      } else if (now - pendingSince >= dwellMs) {
        currentTrack = desired;
        pendingTrack = null;
        pendingSince = 0;
        changed = true;
      }
    }

    return {
      track: currentTrack,
      desired,
      changed,
      locked: Boolean(locked),
      pendingTrack,
      duckFactor: computeDuckFactor(now),
      nextDuckAt: nextDuckChangeAt(now),
    };
  }

  function setAmbience(active, intensity = 0) {
    ambienceActive = Boolean(active);
    const clamped = Math.max(0, Math.min(1, Number(intensity) || 0));
    ambienceFactor = ambienceActive ? (clamped > 0.35 ? 0.28 : 0.42) : 1;
  }

  function triggerCheer(now = Date.now(), durationMs = 2600) {
    cheerUntil = Math.max(cheerUntil, now + Math.max(200, durationMs));
  }

  function clearCheer() {
    cheerUntil = 0;
  }

  function triggerStinger(now = Date.now(), durationMs = 1400) {
    stingerUntil = Math.max(stingerUntil, now + Math.max(200, durationMs));
  }

  function setManualDuck(factor = null) {
    manualDuck = factor === null ? null : Math.max(0.05, Math.min(1, Number(factor) || 1));
  }

  function reset() {
    currentTrack = 'morning';
    pendingTrack = null;
    pendingSince = 0;
    modalOpen = false;
    ambienceActive = false;
    ambienceFactor = 1;
    cheerUntil = 0;
    stingerUntil = 0;
    manualDuck = null;
  }

  return {
    evaluate,
    setAmbience,
    triggerCheer,
    clearCheer,
    triggerStinger,
    setManualDuck,
    computeDuckFactor,
    nextDuckChangeAt,
    getCurrentTrack: () => currentTrack,
    getPendingTrack: () => pendingTrack,
    reset,
  };
}
