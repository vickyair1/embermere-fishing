// Tiny synthesized soundscape: water, casts, bites, reels and a dusk melody.
// No audio files; everything is oscillators and filtered noise.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = 0;
let noteStep = 0;

const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const MELODY = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 2, -1];

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWater();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function startWater() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(3);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.045;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(gain).connect(master);
  osc.start();
  osc.stop(ctx.currentTime + dur + 0.02);
}

function splash(vol, freq) {
  if (!ctx || muted) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(0.35);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(freq * 0.4, ctx.currentTime + 0.3);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
  src.connect(filter).connect(gain).connect(master);
  src.start();
}

export const sfx = {
  cast() { tone(700, 0.35, 'sine', 0.05, 180); },
  plop() { splash(0.16, 900); tone(320, 0.18, 'sine', 0.08, 90); },
  nibble() { tone(880, 0.07, 'triangle', 0.05); },
  bite() { tone(1180, 0.12, 'triangle', 0.12); setTimeout(() => tone(1180, 0.12, 'triangle', 0.12), 110); splash(0.1, 1400); },
  hook() { tone(520, 0.15, 'triangle', 0.1, 980); },
  reelTick() { tone(1500 + Math.random() * 300, 0.03, 'square', 0.018); },
  strain() { tone(140, 0.2, 'sawtooth', 0.035, 110); },
  snap() { splash(0.2, 2000); tone(900, 0.25, 'sawtooth', 0.07, 120); },
  caught(stars) {
    splash(0.22, 700);
    const base = [523.25, 659.25, 783.99, 1046.5];
    base.forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.09), i * 95));
    if (stars >= 2) setTimeout(() => tone(1318.5, 0.6, 'sine', 0.09), 420);
  },
  coin() { tone(1568, 0.09, 'square', 0.04); setTimeout(() => tone(2093, 0.16, 'square', 0.04), 70); },
  buy() { sfx.coin(); setTimeout(() => tone(1046.5, 0.25, 'triangle', 0.08), 140); },
  errand() { [392, 523.25, 659.25].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.08), i * 120)); },
  ui() { tone(660, 0.06, 'triangle', 0.045); },
};

// Gentle plucked melody, sparser after dark.
export function updateMusic(dt, hour) {
  if (!ctx || muted) return;
  musicTimer -= dt;
  if (musicTimer > 0) return;
  const night = hour > 19.5 || hour < 5.5;
  musicTimer = night ? 1.15 : 0.72;
  const step = MELODY[noteStep % MELODY.length];
  noteStep++;
  if (step < 0) return;
  tone(SCALE[step] / 2, 1.1, 'triangle', 0.035);
  if (noteStep % 4 === 0) tone(SCALE[0] / 4, 1.8, 'sine', 0.045);
}
