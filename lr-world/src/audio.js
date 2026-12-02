// WebAudio 合成音效：零外部资源
let ctx = null;
let enabled = true;
let master = null;

export function initAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = enabled ? 0.8 : 0; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export function setSound(on) { enabled = on; if (master) master.gain.value = on ? 0.8 : 0; }
export function soundOn() { return enabled; }

function tone(type, f0, f1, dur, vol = 0.1, delay = 0) {
  if (!ctx || !enabled) return;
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
  if (!ctx || !enabled) return;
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

export const sfx = {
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
    // 治愈系手绘寻宝五声上行琶音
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
};
