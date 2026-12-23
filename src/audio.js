import { ROSTER } from './roster.js';
// Todo el sonido del juego se sintetiza aquí: no hay archivos de audio.
// Música por capas (colchón, bajo, arpegio, melodía, batería) que entran y salen según lo que pasa en la mesa.

let ctx = null, master, musicBus, musicTone, sfxBus, wet, noiseBuf, pulse;
let vol = { music: 0.6, sfx: 0.8 };
const LAYERS = ['pad', 'bass', 'arp', 'lead', 'drums', 'dark'];
const layer = {};
const mtof = m => 440 * 2 ** ((m - 69) / 12);
const now = () => ctx.currentTime;

/* ---------- arranque ---------- */
export function startAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 5; comp.release.value = 0.2;
  master = ctx.createGain(); master.gain.value = 0.9;
  master.connect(comp).connect(ctx.destination);
  meter = ctx.createAnalyser(); meter.fftSize = 2048; comp.connect(meter);

  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const re = new Float32Array(24), im = new Float32Array(24);                 // onda de pulso al 25 %, de consola vieja
  for (let n = 1; n < 24; n++) re[n] = 2 / (n * Math.PI) * Math.sin(n * Math.PI * 0.25);
  pulse = ctx.createPeriodicWave(re, im);

  // eco de cueva: respuesta al impulso generada
  const ir = ctx.createBuffer(2, ctx.sampleRate * 1.7, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const a = ir.getChannelData(c);
    for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 3.2;
  }
  const rev = ctx.createConvolver(); rev.buffer = ir;
  wet = ctx.createGain(); wet.gain.value = 0.32;
  wet.connect(rev).connect(master);

  musicTone = ctx.createBiquadFilter(); musicTone.type = 'lowpass'; musicTone.frequency.value = 9000;
  musicBus = ctx.createGain(); musicBus.gain.value = 0;
  musicTone.connect(musicBus).connect(master);
  sfxBus = ctx.createGain(); sfxBus.connect(master);
  for (const k of LAYERS) {
    layer[k] = ctx.createGain(); layer[k].gain.value = 0; layer[k].connect(musicTone);
    if (k !== 'bass' && k !== 'drums') { const s = ctx.createGain(); s.gain.value = 0.35; layer[k].connect(s).connect(wet); }
  }
  setVolumes(vol.music, vol.sfx);
  setInterval(schedule, 45);
}
export function setVolumes(music, sfx) {
  vol = { music, sfx };
  if (!ctx) return;
  musicBus.gain.setTargetAtTime(music * 1.1, now(), 0.08);
  sfxBus.gain.setTargetAtTime(sfx, now(), 0.03);
  wet.gain.setTargetAtTime(0.32 * Math.max(music, sfx), now(), 0.05);
}
// en pausa la música se oye «detrás de una puerta»
export function muffle(on) { if (!ctx) return; musicTone.frequency.cancelScheduledValues(now()); musicTone.frequency.setTargetAtTime(on ? 420 : 9000, now(), 0.12); }
// te quitaron un corazón: la música se hunde un momento y vuelve
export function wound() {
  if (!ctx) return;
  const f = musicTone.frequency, t = now();
  f.cancelScheduledValues(t); f.setTargetAtTime(260, t, 0.05); f.setTargetAtTime(9000, t + 1.1, 0.7);
}
export function duck(sec = 0.6, to = 0.25) {
  if (!ctx) return;
  const g = musicBus.gain, v = vol.music * 1.1, t = now();
  g.cancelScheduledValues(t);
  g.setTargetAtTime(v * to, t, 0.03); g.setTargetAtTime(v, t + sec, 0.35);
}

/* ---------- partituras ----------
   Cada tema: 4 compases de 16 pasos. Los números son grados de la escala; '.' silencio, '-' sostiene. */
const MIN = [0, 2, 3, 5, 7, 8, 10], PHR = [0, 1, 3, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], HAR = [0, 2, 3, 5, 7, 8, 11], HIJ = [0, 1, 4, 5, 7, 8, 10];
const p = s => s.trim().split(/\s+/);
const THEMES = {
  title: { bpm: 76, root: 50, scale: MIN, chords: [0, 5, 3, 4], arpWave: 'bell',
    arp: p('0 . . 2 . . 4 . 7 . 4 . 2 . . .'), bass: p('0 - - - - - - - . . . . 4 . . .'), drums: ['k.......h.......', '................'],
    lead: p('7 - - - 6 - 4 - - - . . 2 - 4 -  5 - - - 4 - 2 - - - . . . . . .  3 - - - 4 - 5 - - - 7 - 5 - 4 -  4 - - - - - - - . . . . . . . .') },
  // variantes del inicio: misma cueva y misma tonalidad, otra melodía
  title2: { bpm: 70, root: 50, scale: MIN, chords: [0, 3, 6, 4], arpWave: 'bell',
    arp: p('0 . . . 4 . . 2 . . 7 . . . 4 .'), bass: p('0 - - - - - - - 4 - - - . . . .'), drums: ['k...............', '........h.......'],
    lead: p('4 - - - - - 2 - 3 - - - 4 - - -  5 - - - 3 - - - 2 - - - . . . .  6 - - - 8 - 6 - 5 - - - 4 - - -  4 - - - 2 - - - . . . . . . . .') },
  title3: { bpm: 80, root: 50, scale: DOR, chords: [0, 6, 5, 0], arpWave: 'pluck',
    arp: p('0 . 4 . 7 . 4 . 2 . 4 . 9 . 7 .'), bass: p('0 - - - . . 4 - - - . . 0 - . .'), drums: ['k.......k.......', '....h.......h...'],
    lead: p('. . 4 - 5 - 7 - - - - - 5 - 4 -  . . 3 - 5 - 6 - - - 4 - . . . .  . . 5 - 7 - 9 - - - 8 - 7 - 5 -  4 - - - 2 - 0 - - - - - . . . .') },
  shop: { bpm: 92, root: 53, scale: DOR, chords: [0, 3, 0, 4], arpWave: 'pluck',
    arp: p('. . 2 . . . 4 . . . 2 . . 4 . .'), bass: p('0 . . . 4 . . . 0 . . . 4 . 2 .'), drums: ['k...h...k...h.h.', '....s.......s...'],
    lead: p('4 . 5 4 . . 2 - . . 0 . 2 - - .  3 . 4 3 . . 1 - . . 3 . 5 - - .  7 . 6 5 . . 4 - . . 2 . 4 - - .  3 - 1 - 4 - - - . . . . . . . .') },
  bosque: { bpm: 108, root: 48, scale: DOR, chords: [0, 6, 3, 0], arpWave: 'pluck',
    arp: p('0 . 2 4 . 2 7 . 4 . 2 4 . 7 4 2'), bass: p('0 . . 0 . . 0 . 4 . . 4 . 0 . .'), drums: ['k..h..k.h..kh.h.', '....s.......s..t'],
    lead: p('0 - 2 - 3 - 4 - - - 2 - 4 - - -  6 - 5 - 4 - 1 - - - . . 1 - 3 -  5 - 4 - 3 - 5 - 7 - 5 - 3 - - -  4 - - 2 - - 0 - - - - - . . . .') },
  coral: { bpm: 126, root: 45, scale: HIJ, chords: [0, 1, 0, 6], arpWave: 'pulse',
    arp: p('0 4 7 4 0 4 7 4 1 4 8 4 0 4 7 4'), bass: p('0 . 0 0 . 0 . 0 0 . 0 0 . 0 4 .'), drums: ['k.h.k.h.k.hkk.h.', '....s..s....s.ss'],
    lead: p('7 - - 8 7 - 4 - - - 2 - 4 - - -  5 - - 4 1 - 3 - - - - - . . . .  7 - - 8 9 - 8 - 7 - 5 - 4 - 2 -  1 - - 2 1 - 0 - - - - - . . . .') },
  oro: { bpm: 98, root: 43, scale: HAR, chords: [0, 0, 5, 4], arpWave: 'pluck',
    arp: p('0 . . 4 . . 2 . . 4 . . 7 . 4 .'), bass: p('0 - . 0 . . 0 - . . 4 - . . 2 .'), drums: ['k..k....k..k..h.', '....t...s...t..s'],
    lead: p('0 - - - 4 - - - 3 - 2 - 0 - - -  2 - - - 4 - - - 6 - 5 - 4 - - -  5 - - - 7 - - - 5 - 4 - 2 - - -  1 - - - 4 - - - - - - - . . . .') },
  bruma: { bpm: 104, root: 47, scale: MIN, chords: [0, 5, 6, 4], arpWave: 'bell',
    arp: p('7 . 4 . 2 . 4 . 9 . 7 . 4 . 2 .'), bass: p('0 - - - 0 . 0 . 0 - - - 4 . . .'), drums: ['k...h...k.k.h...', '....s.......s...'],
    lead: p('4 - - - - - 7 - 6 - - - 4 - - -  5 - - - - - 7 - 9 - - - 7 - - -  8 - - - 7 - 6 - - - 5 - 6 - - -  4 - - - - - - - . . . . . . . .') },
  umbra: { bpm: 112, root: 44, scale: PHR, chords: [0, 1, 6, 0], arpWave: 'pulse',
    arp: p('0 . 7 . 1 . 7 . 0 . 5 . 4 . 1 .'), bass: p('0 . 0 . . 0 . 0 . . 0 . 1 . 0 .'), drums: ['k.h.h.k.h.h.k.h.', '....s.......s.t.'],
    lead: p('7 - 8 - 7 - - - 4 - - - 5 - 4 -  1 - - - 3 - 1 - 0 - - - . . . .  6 - 7 - 8 - 6 - 5 - 4 - 3 - - -  1 - - - 0 - - - - - - - . . . .') },
  final: { bpm: 138, root: 41, scale: HAR, chords: [0, 5, 3, 4], arpWave: 'pulse',
    arp: p('0 2 4 7 4 2 0 2 4 7 9 7 4 2 4 2'), bass: p('0 0 . 0 0 . 0 . 0 0 . 0 4 . 6 .'), drums: ['k.hkk.h.k.hkk.hk', '....s..t....s.ts'],
    lead: p('7 - - - 9 - 8 - 7 - - 6 7 - - -  5 - - - 7 - 9 - 12 - - - 11 - 9 -  10 - - - 9 - 8 - 7 - 5 - 3 - 5 -  6 - - - 8 - - - 11 - - - - - . .') }
};
// qué capas suenan con cada intensidad
const MIX = [
  { pad: 0.9, bass: 0.0, arp: 0.5, lead: 0, drums: 0 },
  { pad: 0.8, bass: 0.8, arp: 0.6, lead: 0, drums: 0.45 },
  { pad: 0.7, bass: 0.9, arp: 0.7, lead: 0.75, drums: 0.75 },
  { pad: 0.8, bass: 1.0, arp: 0.9, lead: 1.0, drums: 1.0 }
];
let theme = null, pending = null, step = 0, nextT = 0, level = 1, tension = 0, pace = 1, bars = 0;
const TITLES = ['title', 'title2', 'title3'];
let titleN = -1;
const isTitle = id => TITLES.includes(id);
function nextTitle() {                                    // cada visita, y cada tres vueltas, toca otra variante
  if (titleN < 0) { try { titleN = +localStorage.getItem('natTitle') || 0; } catch { titleN = 0; } }
  titleN = (titleN + 1) % TITLES.length;
  try { localStorage.setItem('natTitle', titleN); } catch { /* sin memoria */ }
  return TITLES[titleN];
}
export function playTheme(id, lvl = 1) {
  setIntensity(lvl);
  const cur = pending || theme;
  if (cur === id || id === 'title' && isTitle(cur)) return;
  pending = id === 'title' ? nextTitle() : id;
}
export function setIntensity(l) {
  level = Math.max(0, Math.min(3, l));
  if (ctx) mix(0.6);
}
// 0 entero, 1 herido, 2 último corazón. Solo la usan los jefes: inicio y tienda siempre van en 0
export function setTension(n) { if (n === tension) return; tension = n; if (ctx) mix(1.2); }
const PACE = [1, 1.04, 1.1], DARK = [0, 0.7, 1];
const mix = k => { for (const n of LAYERS) layer[n].gain.setTargetAtTime(!theme ? 0 : n === 'dark' ? DARK[tension] : MIX[level][n] * (tension === 2 && n === 'lead' ? 0.55 : 1), now(), k); };

const degree = (T, d) => T.root + 12 * Math.floor(d / 7) + T.scale[((d % 7) + 7) % 7];
function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  if (!theme && !pending) return;
  if (nextT < now() - 0.2) nextT = now() + 0.05;          // la pestaña estuvo dormida
  while (nextT < now() + 0.16) {
    if (pending && (!theme || step % 8 === 0)) {          // cambia de tema a tiempo, no a media nota
      theme = pending; pending = null; step = 0; bars = 0; pace = PACE[tension]; mix(0.35);
    }
    if (step % 16 === 0) pace += (PACE[tension] - pace) * 0.5;      // el pulso sube poco a poco, nunca de golpe
    const T = THEMES[theme], s16 = 60 / (T.bpm * pace) / 4;
    if (vol.music > 0) playStep(T, step, nextT, s16);
    nextT += s16; step = (step + 1) % 64;
    if (step === 0 && ++bars % 3 === 0 && isTitle(theme) && !pending) pending = nextTitle();
  }
}
function playStep(T, s, at, s16) {
  const i = s % 16, bar = s >> 4, ch = T.chords[bar];
  if (i === 0) for (const o of [0, 2, 4]) pad(mtof(degree(T, ch + o)), at, s16 * 16);
  const hold = (seq, k) => { let n = 1; while (seq[k + n] === '-') n++; return n; };
  const b = T.bass[i];
  if (b !== '.' && b !== '-') bass(mtof(degree(T, ch + +b) - 12), at, s16 * hold(T.bass, i) * 0.9);
  const a = T.arp[i];
  if (a !== '.' && level > 0 | isTitle(theme)) ARP[T.arpWave](mtof(degree(T, ch + +a) + 12), at, s16);
  // la melodía descansa una vuelta de cada tres para no cansar
  const l = T.lead[s];
  if (l !== '.' && l !== '-' && bars % 3 !== 2 && level > 1 | isTitle(theme) | theme === 'shop') lead(mtof(degree(T, +l) + 12), at, s16 * hold(T.lead, s) * 0.95);
  const [d1, d2] = T.drums;
  if (level > 0) { drum(d1[i], at); drum(d2[i], at); }
  if (tension && i === 0) drone(mtof(degree(T, ch) - 24), at, s16 * 16);
  if (tension === 2) {
    if (i === 0 || i === 3) thump(at, i ? 0.35 : 0.5);                     // latido
    if (i === 6 || i === 14 && bar % 2) chime(mtof(degree(T, ch) + (i === 6 ? 37 : 36)), at);   // campana lejana que roza la nota
  }
}
function env(g, at, a, peak, dur, rel = 0.05) {
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(peak, at + a);
  g.gain.setValueAtTime(peak, at + Math.max(a, dur - rel));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur + rel);
}
function osc(type, f, at, end, dest, det = 0) {
  const o = ctx.createOscillator();
  if (type === 'pulse') o.setPeriodicWave(pulse); else o.type = type;
  o.frequency.setValueAtTime(f, at); o.detune.value = det;
  o.connect(dest); o.start(at); o.stop(end);
  return o;
}
function pad(f, at, dur) {
  const g = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, at); lp.frequency.linearRampToValueAtTime(900, at + dur * 0.5); lp.frequency.linearRampToValueAtTime(350, at + dur);
  env(g, at, dur * 0.3, 0.05, dur, 0.4);
  osc('sawtooth', f, at, at + dur + 0.5, lp, -7); osc('sawtooth', f, at, at + dur + 0.5, lp, 7);
  lp.connect(g).connect(layer.pad);
}
// tensión ambiental: un fondo grave que respira y una campana con mucho eco
function drone(f, at, dur) {
  const g = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(140, at); lp.frequency.linearRampToValueAtTime(tension > 1 ? 520 : 340, at + dur * 0.6); lp.frequency.linearRampToValueAtTime(140, at + dur);
  env(g, at, dur * 0.25, 0.13, dur, 0.5);
  osc('sawtooth', f * 2, at, at + dur + 0.6, lp, -9); osc('sawtooth', f * 2, at, at + dur + 0.6, lp, 9); osc('triangle', f * 3, at, at + dur + 0.6, lp);
  lp.connect(g).connect(layer.dark);
}
function chime(f, at) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.03, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.8);
  osc('sine', f, at, at + 1.85, g); g.connect(layer.dark);
}
function bass(f, at, dur) {
  const g = ctx.createGain();
  env(g, at, 0.006, 0.26, dur, 0.04);
  osc('triangle', f, at, at + dur + 0.1, g);
  const g2 = ctx.createGain(); g2.gain.value = 0.18;
  osc('pulse', f, at, at + dur + 0.1, g2); g2.connect(g);
  g.connect(layer.bass);
}
const pluckBy = (wave, peak, k) => (f, at, s16) => {
  const g = ctx.createGain();
  g.gain.setValueAtTime(peak, at); g.gain.exponentialRampToValueAtTime(0.0001, at + s16 * k);
  osc(wave, f, at, at + s16 * k, g); g.connect(layer.arp);
};
const ARP = {
  pluck: pluckBy('triangle', 0.15, 2.4), pulse: pluckBy('pulse', 0.055, 1.3),
  bell(f, at) {
    const g = ctx.createGain(), m = ctx.createGain();
    m.gain.setValueAtTime(f * 1.6, at); m.gain.exponentialRampToValueAtTime(1, at + 0.5);
    g.gain.setValueAtTime(0.075, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.3);
    const c = osc('sine', f, at, at + 1.35, g);
    osc('sine', f * 3.5, at, at + 1.35, m); m.connect(c.frequency);
    g.connect(layer.arp);
  }
};
function lead(f, at, dur) {
  const g = ctx.createGain(), v = ctx.createGain();
  env(g, at, 0.015, 0.075, dur, 0.09);
  const o = osc('pulse', f, at, at + dur + 0.15, g);
  v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(f * 0.009, at + 0.35);
  osc('sine', 5.4, at, at + dur + 0.15, v); v.connect(o.frequency);
  g.connect(layer.lead);
}
function noise(at, dur, type, f, q, peak, dest) {
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true;
  fl.type = type; fl.frequency.setValueAtTime(f, at); fl.Q.value = q;
  g.gain.setValueAtTime(peak, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(fl).connect(g).connect(dest);
  s.start(at, Math.random() * 0.8); s.stop(at + dur);
  return fl;
}
function sweep(wave, f0, f1, at, dur, peak, dest) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(peak, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc(wave, f0, at, at + dur, g).frequency.exponentialRampToValueAtTime(f1, at + dur);
  g.connect(dest);
  return g;
}
const thump = (at, v) => sweep('sine', 74, 38, at, 0.22, v, musicTone);
function drum(k, at) {
  const D = layer.drums;
  if (k === 'k') sweep('sine', 140, 40, at, 0.2, 0.5, D);
  else if (k === 's') { noise(at, 0.13, 'bandpass', 1900, 0.7, 0.26, D); sweep('triangle', 210, 120, at, 0.09, 0.16, D); }
  else if (k === 'h') noise(at, 0.035, 'highpass', 7500, 0.7, 0.07, D);
  else if (k === 't') sweep('sine', 190, 80, at, 0.2, 0.3, D);
}

/* ---------- efectos ---------- */
const PENTA = [0, 3, 5, 7, 10];
const note = n => mtof(57 + 12 * Math.floor(n / 5) + PENTA[n % 5]);
const r = (a, b) => a + Math.random() * (b - a);
let S = null;                                            // salida del efecto en curso
const tone = (w, f0, f1, dur, v, dly = 0) => sweep(w, f0, f1, now() + dly, dur, v, S);
const hiss = (type, f, q, dur, v, dly = 0) => noise(now() + dly, dur, type, f, q, v, S);
const echo = v => { const g = ctx.createGain(); g.gain.value = v; S.connect(g).connect(wet); };

const FX = {
  // el dado contra el tapete: golpe sordo con un chasquido de hueso; más fuerte cuanto más cae
  dice({ v = 8 }) { const k = Math.min(1, v / 22) + 0.12; hiss('bandpass', r(650, 950), 2.2, 0.05, 0.75 * k); tone('sine', r(165, 210), 70, 0.09, 0.5 * k); hiss('highpass', 3800, 1, 0.014, 0.35 * k); },
  rim({ v = 8 }) { const k = Math.min(1, v / 20) + 0.15; tone('triangle', r(330, 400), 190, 0.08, 0.4 * k); hiss('bandpass', 1500, 5, 0.05, 0.6 * k); },
  clack({ v = 8 }) { const k = Math.min(1, v / 16) + 0.2; hiss('bandpass', r(2500, 3200), 7, 0.035, 0.9 * k); tone('square', r(1300, 1700), 900, 0.018, 0.09 * k); },
  whoosh() { const f = hiss('bandpass', 420, 1.4, 0.32, 0.34); f.frequency.exponentialRampToValueAtTime(2100, now() + 0.14); f.frequency.exponentialRampToValueAtTime(300, now() + 0.32); },
  grab() { tone('triangle', 260, 430, 0.07, 0.14); hiss('highpass', 3000, 1, 0.02, 0.1); },
  settle({ n = 10 }) { tone('triangle', note(Math.floor(n / 2)), note(Math.floor(n / 2)), 0.16, 0.16); },
  // cada paso de la cuenta sube una nota: se oye crecer el daño
  step({ n = 0 }) { const f = note(Math.min(n, 19)); tone('pulse', f, f, 0.13, 0.12); tone('sine', f * 2, f * 2, 0.2, 0.09); },
  mult({ n = 0 }) { const f = note(Math.min(n + 3, 19)); tone('sawtooth', f / 2, f, 0.13, 0.1); tone('pulse', f, f, 0.24, 0.11, 0.05); tone('pulse', f * 1.5, f * 1.5, 0.24, 0.08, 0.05); echo(0.4); },
  relic() { const f = note(Math.floor(r(9, 13))); tone('sine', f, f, 0.3, 0.12); tone('sine', f * 2.76, f * 2.7, 0.14, 0.05); echo(0.4); },
  bolt() { tone('sawtooth', 240, 1500, 0.42, 0.06); const f = hiss('bandpass', 500, 3, 0.45, 0.25); f.frequency.exponentialRampToValueAtTime(3400, now() + 0.42); },
  hit({ p = 0.3 }) { const k = 0.35 + p * 0.65; tone('sine', 150, 34, 0.2 + p * 0.4, 0.8 * k); hiss('lowpass', 900 + p * 2600, 0.8, 0.14 + p * 0.3, 0.6 * k); tone('square', 190, 45, 0.14, 0.14 * k); if (p > 0.45) { hiss('highpass', 2400, 0.7, 0.4, 0.16, 0.05); echo(0.6 * p); } },
  whiff() { hiss('bandpass', 700, 1, 0.2, 0.2); tone('triangle', 190, 110, 0.24, 0.13); },
  slam() { tone('sine', 105, 26, 0.5, 0.95); hiss('lowpass', 480, 0.8, 0.3, 0.7); hiss('bandpass', 1700, 1.4, 0.16, 0.22, 0.02); echo(0.55); },
  hurt() { tone('sawtooth', 330, 52, 0.5, 0.2); tone('square', 233, 41, 0.55, 0.1); hiss('lowpass', 1300, 1, 0.24, 0.45); echo(0.5); },
  heal() { [0, 2, 4].forEach((n, i) => tone('sine', note(7 + n), note(7 + n), 0.32, 0.13, i * 0.07)); echo(0.4); },
  coin({ n = 0 }) { const f = 1180 * 1.06 ** Math.min(n, 9); tone('square', f, f, 0.05, 0.06); tone('square', f * 1.5, f * 1.5, 0.2, 0.06, 0.05); tone('sine', f * 3, f * 3, 0.1, 0.025, 0.05); },
  buy() { FX.coin({}); [0, 2, 4, 5].forEach((n, i) => tone('pulse', note(9 + n), note(9 + n), 0.14, 0.09, 0.08 + i * 0.05)); echo(0.3); },
  deny() { tone('square', 150, 146, 0.09, 0.11); tone('square', 118, 112, 0.15, 0.11, 0.1); },
  pop() { tone('triangle', 520, 780, 0.05, 0.14); },
  ui() { tone('triangle', 430, 640, 0.045, 0.15); hiss('highpass', 5000, 1, 0.012, 0.07); },
  back() { tone('triangle', 520, 340, 0.06, 0.14); },
  swallow() { tone('sine', 420, 38, 0.7, 0.35); const f = hiss('lowpass', 1500, 3, 0.7, 0.25); f.frequency.exponentialRampToValueAtTime(90, now() + 0.7); echo(0.5); },
  portal() { tone('sine', 300, 1250, 0.17, 0.16); tone('sine', 1250, 520, 0.26, 0.13, 0.15); echo(0.7); },
  boing() { tone('sine', 175, 440, 0.11, 0.35); tone('sine', 440, 240, 0.15, 0.22, 0.1); },
  boom() { tone('sine', 125, 22, 0.8, 1); const f = hiss('lowpass', 3800, 0.7, 0.8, 0.95); f.frequency.exponentialRampToValueAtTime(120, now() + 0.7); echo(0.8); },
  clang() { for (const f of [523, 871, 1290, 1760]) tone('square', f, f * 0.99, 0.36, 0.035); hiss('highpass', 3500, 1, 0.05, 0.3); echo(0.4); },
  squelch() { tone('sine', 230, 85, 0.17, 0.3); hiss('bandpass', 520, 4, 0.14, 0.4); },
  glass() { hiss('highpass', 3800, 1, 0.09, 0.7); for (let k = 0; k < 6; k++) { const f = r(2100, 4600); tone('sine', f, f * 0.97, 0.14, 0.07, 0.02 + k * 0.035); } hiss('bandpass', 1400, 2, 0.16, 0.35, 0.02); echo(0.4); },
  rain() { hiss('highpass', 2600, 0.7, 1.1, 0.22); const f = hiss('bandpass', 700, 0.8, 1.2, 0.25); f.frequency.exponentialRampToValueAtTime(1800, now() + 0.6); echo(0.3); },
  freeze() { for (let k = 0; k < 7; k++) tone('sine', note(12 + k), note(12 + k) * 1.01, 0.3, 0.06, k * 0.05); hiss('highpass', 4200, 2, 0.5, 0.2); tone('triangle', 900, 180, 0.4, 0.1, 0.1); echo(0.6); },
  page() { const f = hiss('bandpass', 1200, 1.2, 0.16, 0.3); f.frequency.exponentialRampToValueAtTime(3200, now() + 0.14); },
  enchant() { FX.page(); [0, 3, 5, 8, 11].forEach((n, i) => { tone('sine', note(5 + n), note(5 + n), 0.5, 0.1, 0.1 + i * 0.07); tone('pulse', note(5 + n), note(5 + n), 0.16, 0.05, 0.1 + i * 0.07); }); echo(0.7); },
  bell() { [1, 2.01, 2.99, 4.2].forEach((m, i) => tone('sine', 990 * m, 988 * m, 0.95 - i * 0.18, 0.15 / (i + 1))); echo(0.6); },
  chest() { tone('sawtooth', 68, 112, 0.42, 0.13); hiss('bandpass', 750, 6, 0.38, 0.18); [0, 1, 2, 4, 5, 7].forEach((n, i) => tone('sine', note(9 + n), note(9 + n), 0.42, 0.09, 0.4 + i * 0.06)); echo(0.7); },
  unlock() { [0, 2, 4, 7].forEach((n, i) => tone('pulse', note(7 + n), note(7 + n), 0.24, 0.09, i * 0.09)); echo(0.5); },
  die20() { duck(1.1); [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => { const f = mtof(62 + n); tone('pulse', f, f, 0.5 - i * 0.03, 0.1, i * 0.055); tone('sine', f * 2, f * 2, 0.6, 0.06, i * 0.055); }); hiss('highpass', 6000, 0.7, 0.9, 0.09, 0.3); echo(0.9); },
  // la firma del juego: el tritono que cae cuando sale un 1
  die1() { duck(1.2); [[62, 0], [56, 0.17], [50, 0.34]].forEach(([m, t]) => { tone('pulse', mtof(m), mtof(m) * 0.985, 0.36, 0.15, t); tone('sawtooth', mtof(m - 12), mtof(m - 12) * 0.97, 0.36, 0.09, t); }); tone('sine', 72, 24, 1, 0.65, 0.5); hiss('lowpass', 320, 1, 0.8, 0.45, 0.5); echo(0.9); },
  death() { duck(1.8); tone('sawtooth', 310, 26, 1.5, 0.2); tone('square', 155, 20, 1.5, 0.12, 0.08); for (let i = 0; i < 6; i++) hiss('lowpass', 1500 - i * 190, 0.8, 0.26, 0.5, i * 0.18); echo(0.8); },
  win() { duck(3, 0.1); [0, 4, 7, 12, 7, 12, 16, 19].forEach((n, i) => { const f = mtof(57 + n); tone('pulse', f, f, 0.42, 0.13, i * 0.15); tone('triangle', f / 2, f / 2, 0.42, 0.2, i * 0.15); }); for (const n of [0, 4, 7, 12, 24]) tone('sawtooth', mtof(57 + n), mtof(57 + n), 1.9, 0.05, 1.25); echo(0.9); },
  lose() { duck(3.2, 0.05); [12, 8, 7, 3, 2, 0].forEach((n, i) => { const f = mtof(50 + n); tone('pulse', f, f * 0.995, 0.5, 0.13, i * 0.25); tone('triangle', f / 2, f / 2, 0.55, 0.25, i * 0.25); }); echo(0.9); },
  // sello de NAT ONE
  logo() { hiss('bandpass', 800, 3, 0.05, 0.6); tone('sine', 190, 70, 0.1, 0.5); hiss('bandpass', 1000, 3, 0.04, 0.4, 0.2); hiss('bandpass', 900, 3, 0.04, 0.3, 0.33); FX_at(0.55); }
};
function FX_at(d) { for (const [m, t] of [[50, 0], [56, 0.12], [62, 0.24], [74, 0.24]]) tone('pulse', mtof(m), mtof(m), 0.8, 0.09, d + t); echo(0.9); }

// los sonidos cortos necesitan más cuerpo para oírse en la bocina de un celular
const LOUD = { page: 2, glass: 1.6, freeze: 2, enchant: 1.6, ui: 2.4, back: 1.6, pop: 2, grab: 2.2, settle: 2, step: 2, coin: 2.6, buy: 1.8, deny: 1.8, bolt: 2.4, whoosh: 2.2, clack: 1.6, relic: 1.4, unlock: 1.6, chest: 1.6, die20: 2, die1: 1.8, boom: 0.8 };
export function sfx(name, o = {}) {
  if (!ctx || !vol.sfx || !FX[name]) return;
  S = ctx.createGain(); S.gain.value = 0.8 * (LOUD[name] || 1);
  if (o.pan && ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = Math.max(-0.8, Math.min(0.8, o.pan)); S.connect(pn).connect(sfxBus); }
  else S.connect(sfxBus);
  FX[name](o);
}

/* ---------- la voz de cada jefe ---------- */
// [tono, formante, aspereza, aire, duración, ondulación]
const VOICE = {
  goblin: [185, 1300, 32, 0.2, 0.5, 1.5], arana: [430, 3100, 48, 0.6, 0.6, 0.8], miconido: [92, 520, 9, 0.35, 0.8, 0.8], ogro: [66, 480, 24, 0.3, 0.95, 0.7],
  harpia: [620, 2500, 19, 0.3, 0.7, 1.7], kobold: [270, 1700, 38, 0.2, 0.42, 1.8], bruja: [330, 1500, 13, 0.25, 0.85, 1.4], reina: [510, 2100, 6, 0.4, 1, 0.75],
  mimico: [110, 850, 42, 0.45, 0.6, 1.5], liche: [98, 700, 6, 0.65, 1.2, 0.8], nigromante: [86, 610, 8, 0.6, 1.1, 1.2], titan: [42, 330, 17, 0.5, 1.4, 0.7],
  hierro: [76, 1150, 55, 0.25, 0.9, 0.85], verdugo: [80, 560, 20, 0.35, 0.8, 0.7], vacio: [58, 900, 4, 0.55, 1.3, 2.4], dragon: [54, 640, 30, 0.6, 1.4, 0.6],
  kraken: [48, 420, 11, 0.55, 1.4, 1.6], demonio: [50, 700, 36, 0.45, 1.3, 0.65], polilla: [380, 2700, 60, 0.5, 0.75, 1.2], cangrejo: [150, 2000, 28, 0.4, 0.5, 0.8],
  buho: [290, 560, 5, 0.2, 0.9, 0.7], faraon: [104, 800, 7, 0.55, 1.1, 1.1], reloj: [220, 2300, 16, 0.2, 0.8, 0.5], eclipse: [44, 950, 5, 0.6, 1.5, 2]
};
export function roar(id, mood = 1) {                     // mood: 1 entrada, 0.6 dolor, 1.3 furia
  if (!ctx || !vol.sfx) return;
  const [f, fo, am, air, d0, bend] = VOICE[id] || ROSTER[id]?.voice || VOICE.ogro;
  const at = now(), dur = d0 * (mood < 1 ? 0.42 : mood), k = mood < 1 ? 1.35 : 1;
  const out = ctx.createGain(), trem = ctx.createGain(), depth = ctx.createGain();
  env(out, at, 0.04, 0.5, dur, dur * 0.35);
  trem.gain.value = 0.6; depth.gain.value = 0.4;
  osc('square', am, at, at + dur * 1.5, depth); depth.connect(trem.gain);
  for (const [q, mul, v] of [[5, 1, 1], [7, 2.3, 0.5]]) {
    const b = ctx.createBiquadFilter(), g = ctx.createGain();
    b.type = 'bandpass'; b.Q.value = q; g.gain.value = v * 1.5;
    b.frequency.setValueAtTime(fo * mul * 0.7, at); b.frequency.linearRampToValueAtTime(fo * mul * 1.15, at + dur * 0.35); b.frequency.linearRampToValueAtTime(fo * mul * 0.6, at + dur);
    for (const det of [0, 14]) osc('sawtooth', f * k, at, at + dur * 1.5, b, det).frequency.exponentialRampToValueAtTime(f * k * bend, at + dur);
    const n = ctx.createBufferSource(), ng = ctx.createGain();
    n.buffer = noiseBuf; n.loop = true; ng.gain.value = air; n.connect(ng).connect(b); n.start(at); n.stop(at + dur * 1.5);
    b.connect(g).connect(trem);
  }
  if (f < 120) { const lo = ctx.createGain(); lo.gain.value = 0.55; osc('sine', f, at, at + dur * 1.5, lo).frequency.exponentialRampToValueAtTime(f * 0.6, at + dur); lo.connect(trem); }
  const e = ctx.createGain(); e.gain.value = 0.5;
  trem.connect(out); out.connect(sfxBus); out.connect(e).connect(wet);
}
let meter = null;
export const audioInfo = () => ({ on: !!ctx, meter, state: ctx?.state, theme, level, step, tension, pace, now: ctx ? now() : 0, themes: Object.keys(THEMES), fx: Object.keys(FX), lens: Object.fromEntries(Object.entries(THEMES).map(([k, T]) => [k, [T.lead.length, T.arp.length, T.bass.length, T.drums[0].length, T.drums[1].length]])) });
