/** Synthesised sound effects (no audio files): crunchy rolling, soft thumps, pops. */
let ac: AudioContext | null = null;
let master: GainNode | null = null;
let rollGain: GainNode | null = null, rollSrc: AudioBufferSourceNode | null = null, rollFilter: BiquadFilterNode | null = null;
let noise: AudioBuffer | null = null;
const KEY = 'snowman-muted';
let muted = (() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } })();
export const isMuted = () => muted;

export function unlockAudio() {
  if (!ac) {
    const AC = window.AudioContext || (window as any).webkitAudioContext; if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const ch = noise.getChannelData(0);
    // grainy noise: random clicks over a hiss read as packed-snow crunch
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (Math.random() < 0.06 ? 1 : 0.25);
    rollFilter = ac.createBiquadFilter(); rollFilter.type = 'bandpass'; rollFilter.frequency.value = 900; rollFilter.Q.value = 0.9;
    rollGain = ac.createGain(); rollGain.gain.value = 0;
    rollSrc = ac.createBufferSource(); rollSrc.buffer = noise; rollSrc.loop = true;
    rollSrc.connect(rollFilter).connect(rollGain).connect(master); rollSrc.start();
  }
  if (ac.state === 'suspended') ac.resume();
}
export function setMuted(m: boolean) {
  muted = m;
  try { localStorage.setItem(KEY, m ? '1' : '0'); } catch { /* ignore */ }
  if (ac && master) master.gain.setTargetAtTime(m ? 0 : 0.8, ac.currentTime, 0.02);
}

/** Called every frame with the rolling speed (world units / s). */
export function setRollSpeed(speed: number) {
  if (!ac || !rollGain || !rollSrc || !rollFilter) return;
  const v = Math.min(1, speed / 6);
  rollGain.gain.setTargetAtTime(v * 0.55, ac.currentTime, 0.05);
  rollSrc.playbackRate.setTargetAtTime(0.7 + v * 0.5 + Math.random() * 0.1, ac.currentTime, 0.05);
  rollFilter.frequency.setTargetAtTime(700 + v * 600, ac.currentTime, 0.08);
}

function burst(t: number, dur: number, freq: number, gain: number) {
  if (!ac || !master || !noise) return;
  const s = ac.createBufferSource(); s.buffer = noise;
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
  const g = ac.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur);
}
/** a tiny bandpassed grain; many of them in a row read as snow squeaking underfoot */
function crunch(t: number, freq: number, dur: number, gain: number, q = 2.5) {
  if (!ac || !master || !noise) return;
  const s = ac.createBufferSource(); s.buffer = noise;
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ac.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 1.5); s.stop(t + dur);
}
/** snow squeaking: narrow band noise whose pitch slides down */
function squeak(t: number, freq: number, dur: number, gain: number) {
  if (!ac || !master || !noise) return;
  const s = ac.createBufferSource(); s.buffer = noise;
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 9;
  f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.7, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 1.5); s.stop(t + dur);
}
function tone(t: number, f0: number, f1: number, dur: number, gain: number, type: OscillatorType = 'sine') {
  if (!ac || !master) return;
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  /** a snowball landing; size 0..1.4 makes it deeper and louder */
  thump(size: number) {
    if (!ac) return; const t = ac.currentTime, k = Math.min(1, size / 1.2);
    tone(t, 150 - k * 40, 50, 0.25 + k * 0.15, 0.35 + k * 0.4);
    burst(t, 0.18 + k * 0.1, 900, 0.3 + k * 0.3);
  },
  pop() { if (!ac) return; const t = ac.currentTime; tone(t, 520, 900, 0.09, 0.25, 'triangle'); burst(t, 0.05, 3000, 0.12); },
  /** one boot pressing into packed snow: a heavy low squash, a run of mid grains and a short squeak (뽀드득) */
  step() {
    if (!ac) return; const t = ac.currentTime;
    burst(t, 0.16, 450 + Math.random() * 150, 0.32);
    const n = 6 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) crunch(t + 0.005 + i * (0.016 + Math.random() * 0.014), 900 + Math.random() * 1300, 0.035 + Math.random() * 0.03, 0.16 + Math.random() * 0.1, 3);
    squeak(t + 0.02, 1500 + Math.random() * 500, 0.12, 0.1);
  },
  shutter() { if (!ac) return; const t = ac.currentTime; burst(t, 0.04, 6000, 0.3); burst(t + 0.07, 0.05, 4000, 0.25); },
  /** a thrown snowball leaving the hand: a faint whoosh */
  toss() { if (!ac) return; const t = ac.currentTime; burst(t, 0.12, 2400, 0.08); tone(t, 320, 620, 0.09, 0.04, 'sine'); },
  /** a snowball going splat; k 0..1.2 (ground 0.5, anything else 1, me 1.2, quieter far away) */
  splat(k: number) {
    if (!ac || k <= 0.01) return; const t = ac.currentTime;
    burst(t, 0.16, 1100, 0.26 * k); tone(t, 190, 70, 0.13, 0.2 * k);
  },
};
