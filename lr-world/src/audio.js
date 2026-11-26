// WebAudio 合成音效：零外部资源
let ctx = null;
let enabled = true;
let master = null;

export function initAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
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
  chime(p = 0) { tone('sine', 660 + p * 60, null, 0.35, 0.06); tone('sine', 990 + p * 60, null, 0.3, 0.04, 0.06); },
  tick() { tone('sine', 1200, 1500, 0.05, 0.05); },
};
