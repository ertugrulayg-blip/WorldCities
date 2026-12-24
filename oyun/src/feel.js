// Ses ve titreşim. Sesler dosya değil, anında üretiliyor.
import { store } from './store.js';
let ctx;
function audio() {
  if (!store.sound) return null;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}
function tone(freq, at, len, vol = 0.12, type = 'triangle') {
  const c = audio(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + 0.02);
}
let noise;
function scratch(at, len, freq) {
  const c = audio(); if (!c) return;
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + at;
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + len * 0.3); g.gain.linearRampToValueAtTime(0, t + len);
  s.connect(f).connect(g).connect(c.destination); s.start(t, Math.random() * 0.5, len);
}
const buzz = (p) => { if (store.haptic) { try { navigator.vibrate?.(p); } catch { /* desteklenmiyor */ } } };

export const feel = {
  key() { scratch(0, 0.05, 3200); buzz(6); },
  write() { [0, 0.07, 0.14].forEach((t, i) => scratch(t, 0.06, 2600 + i * 500)); buzz(12); },
  no() { tone(160, 0, 0.16, 0.12, 'square'); buzz([20, 40, 20]); },
  result(b, c) {
    for (let i = 0; i < b; i++) tone(660 + i * 80, 0.18 + i * 0.09, 0.18);
    for (let i = 0; i < c; i++) tone(440, 0.18 + (b + i) * 0.09, 0.14, 0.08);
    if (!b && !c) tone(220, 0.18, 0.25, 0.1);
  },
  fold() { scratch(0, 0.22, 1400); scratch(0.16, 0.2, 900); buzz(20); },
  joker() { [880, 1175, 1568].forEach((f, i) => tone(f, i * 0.07, 0.25, 0.09)); buzz(20); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, 0.4, 0.14)); buzz([30, 40, 30, 40, 80]); },
  lose() { [392, 349, 294].forEach((f, i) => tone(f, i * 0.18, 0.4, 0.11)); buzz(80); },
};
