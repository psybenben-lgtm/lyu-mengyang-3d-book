// WebAudio 统一音频总线：
//   - 3 组原创循环 MP3 BGM（首屏仅加载 morning，其余空闲后台预加载）
//   - 双通道交叉淡入淡出（deckGain）+ 独立让位压低总线（bgmDuckGain）+ 总静音/前后台（master）
//   - 教程/导览锁歌隔离 + 1.5s 漫游停留防抖 + 高光音效/球场氛围自动压低让位
//   - 兼容原有全部 sfx / taoduAmbience / taoduCheer / duckBgm 接口，MP3 加载失败时优雅回退合成音乐盒
import { createAudioDirector } from './audioDirector.js';

const MASTER_ON_GAIN = 0.8;
const BGM_BASE_GAIN = 0.24;
const CROSSFADE_SEC = 1.4;

const BGM_URLS = {
  morning: new URL('./assets/bgm/park_morning.mp3', import.meta.url),
  memoir: new URL('./assets/bgm/park_memoir.mp3', import.meta.url),
  meadow: new URL('./assets/bgm/park_meadow.mp3', import.meta.url),
};

const director = createAudioDirector({
  dwellMs: 1500,
  modalDuck: 0.55,
  cheerDuck: 0.26,
  stingerDuck: 0.45,
});

let ctx = null;
let enabled = true;
let pageHidden = false;
let master = null;
let bgmDuckGain = null;
let activeDeck = null; // { key, source, gain }
let retiringDecks = new Set();
let bgmBuffers = new Map();
let bgmLoading = new Map();
let switchSeq = 0;
let currentDuckTarget = 1;
let duckTimer = null;
let scheduledDuckAt = null;
let prefetchTimer = null;
let prefetchStarted = false;
let desiredTrack = 'morning';
let fallbackTimer = null;
let fallbackStep = 0;
let fallbackActive = false;

// 仅在 MP3 加载/解码全部失败时作为兜底的柔和五声音乐盒
const BGM_MELODY = [
  523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25,
  440.00, 0, 523.25, 659.25, 587.33, 0, 392.00, 0,
  523.25, 659.25, 783.99, 1046.5, 880.00, 0, 783.99, 659.25,
  587.33, 0, 659.25, 523.25, 523.25, 0, 0, 0,
];
const BGM_BASS = [
  261.63, 0, 0, 0, 196.00, 0, 0, 0,
  220.00, 0, 0, 0, 196.00, 0, 0, 0,
  174.61, 0, 0, 0, 261.63, 0, 0, 0,
  196.00, 0, 0, 0, 261.63, 0, 0, 0,
];

function ensureNodes() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = enabled && !pageHidden ? MASTER_ON_GAIN : 0;
    master.connect(ctx.destination);
    bgmDuckGain = ctx.createGain();
    bgmDuckGain.gain.value = currentDuckTarget;
    bgmDuckGain.connect(master);
  }
  return true;
}

function playFallbackTick() {
  if (!ctx || !enabled || pageHidden || !bgmDuckGain) return;
  const t = ctx.currentTime;
  const idx = fallbackStep % BGM_MELODY.length;
  fallbackStep++;
  const mel = BGM_MELODY[idx];
  if (mel > 0) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(mel, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16 * BGM_BASE_GAIN, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);
    o.connect(g);
    g.connect(bgmDuckGain);
    o.start(t);
    o.stop(t + 0.72);
  }
  const bass = BGM_BASS[idx];
  if (bass > 0) {
    const ob = ctx.createOscillator();
    const gb = ctx.createGain();
    ob.type = 'triangle';
    ob.frequency.setValueAtTime(bass, t);
    gb.gain.setValueAtTime(0.0001, t);
    gb.gain.linearRampToValueAtTime(0.11 * BGM_BASE_GAIN, t + 0.08);
    gb.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);
    ob.connect(gb);
    gb.connect(bgmDuckGain);
    ob.start(t);
    ob.stop(t + 1.5);
  }
}

function startFallbackBgm() {
  if (fallbackTimer || !ctx || !enabled || pageHidden) return;
  fallbackActive = true;
  fallbackTimer = setInterval(playFallbackTick, 395);
}

function stopFallbackBgm() {
  fallbackActive = false;
  if (fallbackTimer) {
    clearInterval(fallbackTimer);
    fallbackTimer = null;
  }
}

function rampDuckTo(factor, rampSec = 0.25) {
  const safe = Math.max(0.05, Math.min(1, factor));
  currentDuckTarget = safe;
  if (!ctx || !bgmDuckGain) return;
  const now = ctx.currentTime;
  try {
    bgmDuckGain.gain.cancelScheduledValues(now);
    bgmDuckGain.gain.setValueAtTime(Math.max(0.0001, bgmDuckGain.gain.value), now);
    bgmDuckGain.gain.linearRampToValueAtTime(safe, now + rampSec);
  } catch {
    bgmDuckGain.gain.value = safe;
  }
}

function scheduleDuckRefresh(nowMs = Date.now()) {
  const nextAt = director.nextDuckChangeAt(nowMs);
  if (nextAt === null) {
    if (duckTimer) {
      clearTimeout(duckTimer);
      duckTimer = null;
    }
    scheduledDuckAt = null;
    return;
  }
  if (scheduledDuckAt === nextAt && duckTimer) return;
  if (duckTimer) {
    clearTimeout(duckTimer);
    duckTimer = null;
  }
  scheduledDuckAt = nextAt;
  const waitMs = Math.max(40, nextAt - nowMs + 25);
  duckTimer = setTimeout(() => {
    duckTimer = null;
    scheduledDuckAt = null;
    applyDuckNow(Date.now(), 0.75);
  }, waitMs);
}

function applyDuckNow(nowMs = Date.now(), releaseSec = 0.65) {
  const next = director.computeDuckFactor(nowMs);
  const rampSec = next < currentDuckTarget ? 0.18 : releaseSec;
  if (Math.abs(next - currentDuckTarget) > 0.005) {
    rampDuckTo(next, rampSec);
  }
  scheduleDuckRefresh(nowMs);
}

function loadBgmBuffer(key) {
  if (bgmBuffers.has(key)) return Promise.resolve(bgmBuffers.get(key));
  if (bgmLoading.has(key)) return bgmLoading.get(key);
  const url = BGM_URLS[key];
  if (!url || !ctx) return Promise.resolve(null);
  const p = fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(`BGM HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .then((ab) => ctx.decodeAudioData(ab))
    .then((buf) => {
      bgmBuffers.set(key, buf);
      bgmLoading.delete(key);
      return buf;
    })
    .catch(() => {
      bgmLoading.delete(key);
      return null;
    });
  bgmLoading.set(key, p);
  return p;
}

function schedulePrefetchOthers() {
  if (prefetchStarted || prefetchTimer || !enabled || pageHidden) return;
  prefetchStarted = true;
  prefetchTimer = setTimeout(() => {
    prefetchTimer = null;
    if (!ctx || !enabled || pageHidden) {
      prefetchStarted = false;
      return;
    }
    void loadBgmBuffer('memoir').then(() => {
      if (ctx && enabled && !pageHidden) void loadBgmBuffer('meadow');
    });
  }, 2400);
}

function retireDeck(deck, fadeSec = CROSSFADE_SEC) {
  if (!deck || !ctx) return;
  retiringDecks.add(deck);
  const now = ctx.currentTime;
  const dur = Math.max(0.05, fadeSec);
  try {
    deck.gain.gain.cancelScheduledValues(now);
    deck.gain.gain.setValueAtTime(Math.max(0, deck.gain.gain.value), now);
    deck.gain.gain.linearRampToValueAtTime(0, now + dur);
    deck.source.stop(now + dur + 0.06);
  } catch {
    try { deck.source.stop(); } catch {}
    try { deck.source.disconnect(); } catch {}
    try { deck.gain.disconnect(); } catch {}
    retiringDecks.delete(deck);
  }
}

function activateDeck(key, buffer, fadeSec = CROSSFADE_SEC) {
  if (!ctx || !bgmDuckGain || !buffer) return;
  stopFallbackBgm();
  if (activeDeck?.key === key) return;

  const prev = activeDeck;
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  source.loop = true;
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(BGM_BASE_GAIN, now + Math.max(0.08, fadeSec));
  source.connect(gain);
  gain.connect(bgmDuckGain);

  const deck = { key, source, gain };
  source.onended = () => {
    try { source.disconnect(); } catch {}
    try { gain.disconnect(); } catch {}
    retiringDecks.delete(deck);
    if (activeDeck === deck) activeDeck = null;
  };
  source.start(now);
  activeDeck = deck;

  if (prev) retireDeck(prev, fadeSec);
  schedulePrefetchOthers();
}

function switchToBgm(key, fadeSec = CROSSFADE_SEC) {
  desiredTrack = key;
  if (!ctx || !enabled || pageHidden) return;
  if (activeDeck?.key === key) {
    switchSeq++;
    return;
  }
  const mySeq = ++switchSeq;
  const cached = bgmBuffers.get(key);
  if (cached) {
    activateDeck(key, cached, fadeSec);
    return;
  }
  void loadBgmBuffer(key).then((buf) => {
    if (mySeq !== switchSeq || !ctx || !enabled || pageHidden) return;
    if (buf) {
      activateDeck(key, buf, fadeSec);
    } else if (!activeDeck) {
      startFallbackBgm();
    }
  });
}

function stopAllDecks(fadeSec = 0.2) {
  switchSeq++;
  stopFallbackBgm();
  if (activeDeck) {
    const d = activeDeck;
    activeDeck = null;
    retireDeck(d, fadeSec);
  }
}

export function startBgm(trackKey) {
  if (!ctx || !enabled || pageHidden) return;
  const target = trackKey || desiredTrack || director.getCurrentTrack() || 'morning';
  switchToBgm(target, activeDeck ? CROSSFADE_SEC : 0.9);
}

export function stopBgm() {
  stopAllDecks(0.2);
}

export function duckBgm(factor = 0.35) {
  director.setManualDuck(factor);
  applyDuckNow(Date.now(), 0.22);
}

export function syncMusicContext({ zoneId = 'entrance', locked = false, modalOpen = false, immediate = false } = {}) {
  const now = Date.now();
  const res = director.evaluate({ zoneId, locked, modalOpen, immediate, now });
  desiredTrack = res.track;
  if (ctx && enabled && !pageHidden) {
    if (res.changed || !activeDeck) {
      switchToBgm(res.track, immediate ? 1.1 : CROSSFADE_SEC);
    }
    applyDuckNow(now, 0.55);
  }
  return res;
}

export function setAudioHidden(hidden) {
  const next = Boolean(hidden);
  if (pageHidden === next) return;
  pageHidden = next;
  if (!ctx || !master) return;
  if (next) {
    try {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0, master.gain.value), now);
      master.gain.linearRampToValueAtTime(0, now + 0.12);
    } catch {
      master.gain.value = 0;
    }
    setTimeout(() => {
      if (pageHidden && ctx && ctx.state === 'running') {
        void ctx.suspend().catch(() => {});
      }
    }, 150);
  } else if (enabled) {
    void ctx.resume().then(() => {
      if (pageHidden || !enabled || !master) return;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0, master.gain.value), now);
      master.gain.linearRampToValueAtTime(MASTER_ON_GAIN, now + 0.35);
      if (!activeDeck) startBgm(desiredTrack);
      applyDuckNow(Date.now(), 0.45);
    }).catch(() => {});
  }
}

export function initAudio() {
  if (!ensureNodes()) return;
  if (enabled && !pageHidden) {
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    try {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(MASTER_ON_GAIN, now);
    } catch {
      master.gain.value = MASTER_ON_GAIN;
    }
    startBgm(desiredTrack);
  }
}

export function setSound(on) {
  enabled = Boolean(on);
  if (master && ctx) {
    const now = ctx.currentTime;
    try {
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0, master.gain.value), now);
      master.gain.linearRampToValueAtTime(enabled && !pageHidden ? MASTER_ON_GAIN : 0, now + 0.12);
    } catch {
      master.gain.value = enabled && !pageHidden ? MASTER_ON_GAIN : 0;
    }
  }
  if (enabled) {
    if (!ensureNodes()) return;
    if (!pageHidden) {
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
      startBgm(desiredTrack);
    }
  } else {
    fadeTaoduCheer();
    director.setAmbience(false, 0);
    if (stadiumBed && ctx) {
      stadiumBed.target = 0;
      stadiumBed.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    }
    stopBgm();
  }
}

export function soundOn() { return enabled; }

export function getAudioDebugState() {
  return {
    enabled,
    pageHidden,
    ctxState: ctx?.state || 'none',
    activeTrack: activeDeck?.key || null,
    desiredTrack,
    directorTrack: director.getCurrentTrack(),
    pendingTrack: director.getPendingTrack(),
    duckTarget: Number(currentDuckTarget.toFixed(3)),
    cachedTracks: [...bgmBuffers.keys()],
    fallbackActive,
  };
}

function tone(type, f0, f1, dur, vol = 0.1, delay = 0) {
  if (!ctx || !enabled || pageHidden) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, vol = 0.1, freq = 1200, q = 0.8, delay = 0, type = 'bandpass') {
  if (!ctx || !enabled || pageHidden) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t);
}

function pulseStingerDuck(durationMs = 1350) {
  if (!enabled || pageHidden) return;
  const now = Date.now();
  director.triggerStinger(now, durationMs);
  applyDuckNow(now, 0.7);
}

export const sfx = {
  tryoutWhistle() {
    noise(0.12, 0.023, 2840, 0.9);
    tone('sine', 1920, 2280, 0.12, 0.069);
    tone('sine', 2260, 2110, 0.30, 0.067, 0.085);
    tone('sine', 2310, 2160, 0.24, 0.025, 0.095);
  },
  pencil() { noise(0.18, 0.08, 3200, 1.5); noise(0.12, 0.05, 4200, 2, 0.12); },
  pop(p = 0) { tone('sine', 330 + p * 40, 760 + p * 60, 0.12, 0.12); },
  boing(p = 0) { tone('triangle', 220 + p * 20, 520 + p * 30, 0.18, 0.1); tone('sine', 520 + p * 30, 300, 0.2, 0.05, 0.08); },
  rise() { tone('triangle', 180, 420, 0.35, 0.08); noise(0.3, 0.04, 800, 0.6); },
  clack(p = 0) { tone('triangle', 520 + p * 28, 340, 0.08, 0.1); tone('triangle', 690 + p * 28, 450, 0.08, 0.07, 0.1); },
  lightOn() { noise(0.06, 0.18, 2400, 1.2); tone('square', 120, 90, 0.08, 0.04); tone('sine', 880, 880, 0.4, 0.03, 0.04); },
  whoosh() { noise(0.45, 0.12, 900, 0.7, 0, 'bandpass'); },
  kick() { tone('sine', 160, 50, 0.16, 0.25); noise(0.05, 0.2, 1800, 1); },
  net() { noise(0.35, 0.12, 500, 0.6, 0, 'lowpass'); tone('sine', 120, 70, 0.2, 0.1); },
  cheer() {
    pulseStingerDuck(1700);
    noise(1.6, 0.09, 1100, 0.4);
    [0, 0.15, 0.3].forEach((d, i) => tone('triangle', 520 + i * 130, 660 + i * 130, 0.18, 0.06, d));
  },
  step() { noise(0.04, 0.025, 600, 1.4); },
  sprintStep(side) {
    tone('sine', side ? 136 : 116, 57, 0.085, 0.085);
    noise(0.068, 0.095, side ? 1740 : 1350, 0.85, 0.012);
  },
  cupSettle() {
    tone('sine', 1397, 1389, 0.40, 0.085);
    tone('triangle', 698, 690, 0.27, 0.05, 0.06);
    noise(0.06, 0.08, 460, 0.8);
  },
  fabric() { noise(0.23, 0.12, 2150, 0.52); },
  pressShutter(index) {
    noise(0.025, 0.23, 2900 + index * 190, 0.8);
    tone('square', 240 + index * 12, 115, 0.035, 0.028);
    noise(0.044, 0.15, 1750, 0.9, 0.052);
  },
  flipLift() {
    noise(0.28, 0.17, 1350, 0.7);
    tone('sine', 260, 820, 0.40, 0.055, 0.06);
    tone('sine', 1244, 1318, 0.42, 0.038, 0.46);
  },
  confettiPop() {
    tone('sine', 148, 54, 0.15, 0.17);
    noise(0.09, 0.20, 1830, 0.72);
    noise(0.32, 0.075, 4200, 0.52, 0.06);
  },
  championshipLanding() {
    pulseStingerDuck(2200);
    tone('sine', 158, 42, 0.26, 0.31);
    noise(0.17, 0.25, 820, 0.7);
    for (const delay of [0.025, 0.14]) {
      noise(0.09, 0.25, 2400, 0.64, delay);
      noise(0.54, 0.09, 4600, 0.62, delay + 0.07);
    }
    sfx.cheer();
    [392, 523.25, 659.25, 783.99].forEach((f, i) => {
      tone('triangle', f * 0.98, f, i === 3 ? 0.7 : 0.26, 0.077, 0.15 + i * 0.14);
      tone('sine', f * 1.5, null, 0.38, 0.035, 0.17 + i * 0.14);
    });
  },
  chime(p = 0) { tone('sine', 660 + p * 60, null, 0.35, 0.06); tone('sine', 990 + p * 60, null, 0.3, 0.04, 0.06); },
  tick() { tone('sine', 1200, 1500, 0.05, 0.05); },
  doorOpen() {
    tone('triangle', 320, 210, 0.09, 0.09);
    tone('sine', 420, 620, 0.22, 0.07, 0.06);
  },
  treasure() {
    pulseStingerDuck(1200);
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      tone('triangle', f, f * 1.01, 0.36, 0.09, i * 0.075);
      tone('sine', f * 2, null, 0.24, 0.035, i * 0.075 + 0.02);
    });
  },
  bagZip() {
    tone('sine', 680, 340, 0.14, 0.09);
    tone('triangle', 520, 880, 0.16, 0.10, 0.10);
  },
  dribbleTap(p = 0) {
    tone('sine', 195 + p * 18, 72, 0.10, 0.14);
    noise(0.035, 0.09, 1450, 1.2);
  },
  collapse() {
    tone('triangle', 520, 220, 0.24, 0.08);
    tone('sine', 360, 180, 0.20, 0.05, 0.06);
  },
  swap() {
    tone('triangle', 440, 660, 0.12, 0.09);
    tone('sine', 660, 880, 0.14, 0.08, 0.07);
  },
  poolSwap() {
    [440, 554.37, 659.25, 880].forEach((f, i) => tone('triangle', f, f * 1.03, 0.16, 0.08, i * 0.045));
  },
  tearStep(ratio = 0.5) {
    noise(0.055, 0.08, 1800 + ratio * 1400, 1.4);
    tone('triangle', 320 + ratio * 380, 420 + ratio * 400, 0.06, 0.05);
  },
  tearRip() {
    noise(0.28, 0.16, 2400, 0.9);
    tone('sawtooth', 260, 740, 0.22, 0.08);
    tone('sine', 784, 1175, 0.24, 0.09, 0.10);
  },
  sparkle() {
    [784, 987.77, 1174.66, 1567.98].forEach((f, i) => {
      tone('sine', f, f * 1.02, 0.28, 0.07, i * 0.05);
    });
  },
  fanfare() {
    pulseStingerDuck(1300);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone('triangle', f, f * 1.01, 0.42, 0.10, i * 0.07);
      tone('sine', f * 2, null, 0.30, 0.04, i * 0.07 + 0.02);
    });
  },
  stampCollect(idx = 0) {
    const base = 523.25 + (idx % 5) * 65;
    tone('triangle', base, base * 1.25, 0.18, 0.10);
    tone('sine', base * 1.5, base * 2.0, 0.24, 0.08, 0.07);
  },
  trainWhistle() {
    tone('triangle', 440, 446, 0.22, 0.085);
    tone('sine', 554.37, 560, 0.22, 0.06);
    tone('triangle', 440, 434, 0.34, 0.09, 0.28);
    tone('sine', 554.37, 548, 0.34, 0.065, 0.28);
  },
  zipTick(progress = 0) {
    const step = Math.floor(progress * 18);
    tone('triangle', 560 + step * 28, 240, 0.032, 0.065);
  },
  boxPop() {
    pulseStingerDuck(1200);
    tone('sine', 175, 660, 0.24, 0.16);
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      tone('sine', freq, null, 0.55, 0.055, 0.06 + i * 0.045);
    });
  },
  cardFlip() {
    tone('sine', 320, 860, 0.22, 0.11);
    noise(0.08, 0.05, 2200, 1.0);
  },
  starDetent(starIdx = 1) {
    const baseFreqs = [587.33, 783.99, 1046.5];
    const f = baseFreqs[Math.min(2, Math.max(0, starIdx - 1))];
    noise(0.08 + starIdx * 0.02, 0.12 + starIdx * 0.03, 1900 + starIdx * 500, 1.1);
    tone('triangle', f * 0.5, f, 0.14, 0.11);
    tone('sine', f, f * 1.5, 0.34, 0.12, 0.03);
    if (starIdx === 3) {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
        tone('sine', freq, freq * 1.02, 0.45, 0.09, 0.04 + i * 0.035);
      });
    }
  },
  cardSwoosh() {
    noise(0.32, 0.14, 1400, 0.65);
    tone('sine', 280, 740, 0.28, 0.09);
    tone('triangle', 560, 1120, 0.26, 0.06, 0.08);
  },
  scanSweep() {
    tone('sine', 220, 960, 1.15, 0.08);
    tone('triangle', 440, 1320, 0.9, 0.035, 0.12);
  },
  tileNote(idx = 0) {
    const notes = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.5, 1396.91];
    const f = notes[idx % notes.length];
    tone('triangle', f, f * 1.005, 0.44, 0.09);
    tone('sine', f * 2, null, 0.30, 0.03, 0.02);
  },
  schoolBell() {
    [0, 0.14, 0.28, 0.42].forEach((d) => {
      tone('sine', 1174.66, 1168, 0.36, 0.075, d);
      tone('triangle', 1760, null, 0.22, 0.03, d + 0.02);
    });
  },
  taoduApplause(level, duration = 1.2) {
    pulseStingerDuck(Math.max(1000, duration * 1000));
    for (let i = 0; i < Math.ceil(duration * 15); i++) {
      const delay = i / 15 + Math.random() * 0.045;
      const swell = 0.40 + 0.60 * Math.sin(Math.PI * Math.min(1, delay / duration));
      noise(0.075, level * swell * 0.68, 1450 + (i % 5) * 220, 0.65, delay);
      noise(0.046, level * swell * 0.31, 2350, 0.7, delay + 0.019);
    }
  },
  supporterDrum() {
    [0, 0.22, 0.48].forEach((delay, i) => {
      tone('sine', i === 2 ? 143 : 119, 54, 0.18, 0.16, delay);
      noise(0.085, 0.09, 960, 0.75, delay);
    });
  },
};

let stadiumBed;
// 改用 MP3 兼容旧版 iPhone Safari / 微信 WebView
const standsUrls = [
  new URL('./assets/taodu/goal.mp3', import.meta.url),
  new URL('./assets/taodu/ovation.mp3', import.meta.url),
];
const standsBuffers = [];
let standsLoading = false;
let standsVoice;

function loadStands() {
  if (standsLoading || !ctx) return;
  standsLoading = true;
  Promise.all(
    standsUrls.map(async (url, i) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error('stadium audio');
      standsBuffers[i] = await ctx.decodeAudioData(await response.arrayBuffer());
    })
  ).catch(() => {
    standsLoading = false;
  });
}

export function fadeTaoduCheer() {
  director.clearCheer();
  applyDuckNow(Date.now(), 0.75);
  if (!standsVoice || !ctx) return;
  const { source, gain } = standsVoice;
  try {
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.037);
    source.stop(ctx.currentTime + 0.17);
  } catch {}
  standsVoice = null;
}

export function taoduCheer(level, champions = false) {
  if (!ctx || !enabled || pageHidden) return;
  const buffer = standsBuffers[champions ? 1 : 0];
  if (!buffer) {
    sfx.taoduApplause(level);
    return;
  }
  fadeTaoduCheer();
  const durMs = Math.min(6000, Math.max(1800, Math.round(buffer.duration * 1000)));
  const nowMs = Date.now();
  director.triggerCheer(nowMs, durMs);
  applyDuckNow(nowMs, 0.8);

  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  gain.gain.value = level;
  source.connect(gain);
  gain.connect(master);
  source.onended = () => {
    try { source.disconnect(); } catch {}
    try { gain.disconnect(); } catch {}
    if (standsVoice?.source === source) {
      standsVoice = null;
      director.clearCheer();
      applyDuckNow(Date.now(), 0.85);
    }
  };
  source.start();
  standsVoice = { source, gain };
}

export function taoduAmbience(active, intensity = 0) {
  director.setAmbience(Boolean(active && enabled && !pageHidden), intensity);
  applyDuckNow(Date.now(), 0.65);

  if (!ctx || (!stadiumBed && (!active || !enabled))) return;
  if (active && enabled && !standsLoading) loadStands();
  if (!active) fadeTaoduCheer();
  if (!stadiumBed) {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      samples[i] = (Math.random() * 2 - 1) * (0.77 + 0.23 * Math.sin((i / length) * Math.PI * 4));
    }
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = 690;
    filter.Q.value = 0.72;
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
    stadiumBed = { gain, target: 0 };
  }
  const target = active && enabled && !pageHidden ? 0.035 + 0.045 * intensity : 0;
  if (stadiumBed.target !== target) {
    stadiumBed.target = target;
    stadiumBed.gain.gain.setTargetAtTime(target, ctx.currentTime, 0.18);
  }
}
