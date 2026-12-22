// Logo de NAT ONE: un d20 en pixeles que gira en 3D entre chispas en órbita y se puede rodar con el dedo, y el nombre en bloques.

/* ---------- el dado: icosaedro dibujado a mano sobre una cuadrícula chica ---------- */
const G = (1 + Math.sqrt(5)) / 2, norm = v => { const l = Math.hypot(...v); return v.map(c => c / l); };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const VERT = [[-1, G, 0], [1, G, 0], [-1, -G, 0], [1, -G, 0], [0, -1, G], [0, 1, G], [0, -1, -G], [0, 1, -G], [G, 0, -1], [G, 0, 1], [-G, 0, -1], [-G, 0, 1]].map(norm);
const TRI = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
const NUM = [1, 13, 7, 17, 9, 15, 19, 11, 3, 5, 18, 14, 10, 4, 6, 2, 16, 8, 12, 20];
// base local de cada cara: hacia dónde quedan derecha y arriba de su número
const FACE = TRI.map((t, i) => {
  const [a, b, c] = t.map(k => VERT[k]), o = [0, 1, 2].map(k => (a[k] + b[k] + c[k]) / 3), n = norm(o), up = norm(a.map((v, k) => v - o[k]));
  return { t, o, n, up, right: cross(up, n), flat: [a, b, c].map(p => { const d = p.map((v, k) => v - o[k]); return [dot3(d, cross(up, n)), dot3(d, up)]; }), num: String(NUM[i]) };
});
// la cara del 1, derecha y mirando al frente
const BASE = [FACE[0].right, FACE[0].up, FACE[0].n], toBase = v => BASE.map(r => dot3(r, v));
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001010010', '111101111101111', '111101111001111'];
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const TONE = ['#ffffff', '#ebe6f6', '#cdc5e2', '#a89ec6', '#8277a6', '#5f5485', '#443a66'].map(hex), RED = ['#ff6a68', '#ee4f58', '#d63f4c', '#b43344', '#8f2a3e', '#6c2038', '#4e1a32'].map(hex);
const INK = hex('#0b0912'), CREAM = hex('#fff3d6'), CAM = 4.2;                              // qué tan cerca está la cámara: da la perspectiva
const LIGHT = norm([-0.45, 0.75, 0.65]);

// giro acumulado en dos ejes, para que rueden todas las caras
const turner = (yaw, pitch, roll) => {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  return v0 => {
    const v = toBase(v0), x = v[0] * cy + v[2] * sy, z = v[2] * cy - v[0] * sy, y = v[1] * cp - z * sp, w = v[1] * sp + z * cp;
    return [x * cr - y * sr, x * sr + y * cr, w];
  };
};
function paintDie(put, cx, cy, R, spin, gem) {
  const P = VERT.map(v => { const w = spin(v), k = R * (CAM - 0.5) / (CAM - w[2]); return [cx + w[0] * k, cy - w[1] * k]; }), lines = [];
  for (const f of FACE) {
    const n = spin(f.n), o = spin(f.o); if (n[2] * CAM - dot3(n, o) <= 0.02) continue;
    const [A, B, C] = f.t.map(k => P[k]), den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(den) < 1) continue;
    const one = f.num === '1', pal = gem ? gem.pal : one ? RED : TONE, lit = Math.max(0, Math.min(5.99, (0.95 - dot3(n, LIGHT)) * 3.6)), t0 = Math.floor(lit), mix = lit - t0;
    const y0 = Math.floor(Math.min(A[1], B[1], C[1])), y1 = Math.ceil(Math.max(A[1], B[1], C[1])), x0 = Math.floor(Math.min(A[0], B[0], C[0])), x1 = Math.ceil(Math.max(A[0], B[0], C[0]));
    const wide = f.num.length * 4 - 1, cell = one ? 0.105 : 0.075, [fa, fb, fc] = f.flat;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const a = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / den, b = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / den, c = 1 - a - b;
      if (a < 0 || b < 0 || c < 0) continue;
      if (gem) { put(x, y, pal[t0 + (mix > ((x + y) % 2 ? 0.66 : 0.33) ? 1 : 0)]); continue; }
      const gx = Math.floor((a * fa[0] + b * fb[0] + c * fc[0]) / cell + wide / 2), gy = Math.floor(2.7 - (a * fa[1] + b * fb[1] + c * fc[1]) / cell);
      const on = gy >= 0 && gy < 5 && gx >= 0 && gx < wide && gx % 4 < 3 && DIGITS[f.num[gx >> 2]][gy * 3 + gx % 4] === '1';
      put(x, y, on ? (one ? CREAM : INK) : pal[t0 + (mix > ((x + y) % 2 ? 0.66 : 0.33) ? 1 : 0)]);
    }
    lines.push([A, B], [B, C], [C, A]);
  }
  for (const [a, b] of lines) { const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1)); for (let i = 0; i <= n; i++) put(Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n), gem ? gem.seam : INK); }
}

/* ---------- el dado del logo: gira solo, y con el dedo lo ruedas tú ---------- */
const N = 144, HALF = N / 2, R = 42;
const qmul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
const qnorm = q => { const l = Math.hypot(...q); return q.map(c => c / l); };
const qrot = ([w, x, y, z], v) => { const u = [x, y, z], t = cross(u, v).map(c => 2 * c), s = cross(u, t); return [0, 1, 2].map(i => v[i] + w * t[i] + s[i]); };
// `turn` es lo que el dedo le sumó al giro propio; `vx, vy` la inercia al soltarlo
const hand = { held: false, turn: [1, 0, 0, 0], vx: 0, vy: 0, auto: 1, clock: 0 };
const roll = (dx, dy) => { const a = Math.hypot(dx, dy); if (a > 1e-5) { const s = Math.sin(a / 2) / a; hand.turn = qnorm(qmul([Math.cos(a / 2), dy * s, dx * s, 0], hand.turn)); } };
export const spinHand = {
  grab() { hand.held = true; hand.vx = hand.vy = 0; },
  // en radianes: el punto que tocas se queda bajo el dedo
  move(c, dx, dy, dt) { const k = N / R / c.getBoundingClientRect().width; dx *= k; dy *= k; roll(dx, dy); const m = Math.min(1, dt * 18); hand.vx += (dx / dt - hand.vx) * m; hand.vy += (dy / dt - hand.vy) * m; },
  release(still) { hand.held = false; if (still) hand.vx = hand.vy = 0; const s = Math.hypot(hand.vx, hand.vy), m = s > 26 ? 26 / s : 1; hand.vx *= m; hand.vy *= m; return s; },
  get angle() { return 2 * Math.acos(Math.min(1, Math.abs(hand.turn[0]))); }
};
function stepHand(dt) {
  hand.auto += ((hand.held ? 0 : 1) - hand.auto) * Math.min(1, dt * (hand.held ? 14 : 1.6));
  hand.clock += dt * hand.auto;
  if (hand.held) { if (dt) { hand.vx *= Math.exp(-dt * 6); hand.vy *= Math.exp(-dt * 6); } return; }
  roll(hand.vx * dt, hand.vy * dt);
  hand.vx *= Math.exp(-dt * 1.5); hand.vy *= Math.exp(-dt * 1.5);
  // ya que casi se detuvo, regresa suave a su rotación de siempre
  const calmness = Math.max(0, 1 - Math.hypot(hand.vx, hand.vy) / 2.2), k = 1 - Math.exp(-dt * 1.7 * calmness), s = hand.turn[0] < 0 ? -1 : 1;
  hand.turn = qnorm(hand.turn.map((c, i) => c + ((i ? 0 : s) - c) * k));
}

/* ---------- chispas: los mismos cuadritos que sueltan los dados, en una órbita inclinada y dispareja ---------- */
// morado, dorado y verde de los efectos de la mesa: [detrás, cuerpo, brillo]
const SPARK = [['#2d1452', '#5b2a86', '#8a4fd0'], ['#8a5a00', '#b8860b', '#e0b040'], ['#173a22', '#2f6b3a', '#6fae3a']].map(p => p.map(hex)), rnd = (a, b) => a + Math.random() * (b - a);
const birth = (s = {}, old) => { const life = rnd(2.5, 6.5); return Object.assign(s, { a: rnd(0, 6.283), r: rnd(47, 60) + Math.random() ** 3 * 12, h: (Math.random() + Math.random() - 1) * 13, lean: rnd(-0.2, 0.2), flat: rnd(0.2, 0.4), wob: rnd(0.6, 2.4), amp: rnd(1, 5), kx: 0, ky: 0, vx: 0, vy: 0, age: old ? rnd(0, life) : 0, life, size: Math.random() < 0.3 ? 4 : Math.random() < 0.6 ? 3 : 2, c: SPARK[(Math.random() * 3) | 0] }); };
let sparks = null, img = null, before = 0;
export function drawSpin(canvas, time) {
  const g = canvas.getContext('2d'), dt = Math.max(0, Math.min(0.05, (time - before) / 1000)); before = time;
  if (!img) { img = g.createImageData(N, N); sparks = Array.from({ length: 64 }, () => birth({}, true)); }
  stepHand(dt);
  const px = img.data; px.fill(0);
  const put = (x, y, c, a = 255) => { if (x < 0 || y < 0 || x >= N || y >= N) return; const i = (y * N + x) * 4; if (a < 255 && px[i + 3] === 255) { const k = a / 255; for (let j = 0; j < 3; j++) px[i + j] += (c[j] - px[i + j]) * k; return; } px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = a; };
  const push = Math.min(1, Math.hypot(hand.vx, hand.vy) / 14);
  for (const s of sparks) {
    s.age += dt; if (s.age > s.life) birth(s);
    s.a += dt * 1.25 * (52 / s.r) ** 1.5 * (1 + push * 2.5);                                 // las de adentro corren más, como en Saturno
    const wave = Math.sin(s.age * s.wob + s.r), r = s.r + wave * s.amp, tilt = -0.32 + s.lean, ox = Math.cos(s.a) * r, oy = Math.sin(s.a) * r * s.flat + s.h + wave * 2;
    s.z = Math.sin(s.a);
    // al rodar el dado salen aventadas y luego vuelven a su órbita
    s.vx += (hand.vx * push * 16 - s.kx * 5 - s.vx * 2.4) * dt; s.vy += (hand.vy * push * 16 - s.ky * 5 - s.vy * 2.4) * dt; s.kx += s.vx * dt; s.ky += s.vy * dt;
    s.x = HALF + ox * Math.cos(tilt) - oy * Math.sin(tilt) + s.kx; s.y = HALF + ox * Math.sin(tilt) + oy * Math.cos(tilt) + s.ky;
  }
  const float = front => { for (const s of sparks) if (s.z > 0 === front) {
    // nacen y mueren encogiéndose, igual que en la mesa; las de atrás van más chicas y oscuras
    const n = Math.round(s.size * Math.min(1, s.age * 2.5, (s.life - s.age) * 1.6) * (front ? 1 : 0.8)); if (n < 1) continue;
    const x = Math.round(s.x - n / 2), y = Math.round(s.y - n / 2), body = s.c[front ? 1 : 0], top = s.c[front ? 2 : 1]; if (y > HALF + R + 18) continue;
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) { const rim = i < 0 || j < 0 || i === n || j === n; if (rim && (i < 0 || i === n) && (j < 0 || j === n)) continue; put(x + i, y + j, rim ? INK : j < n / 2 ? top : body, rim ? 150 : 255); }
  } };
  float(false);
  const t = hand.clock, own = turner(-t * 1.5, t * 0.62, Math.sin(t * 0.7) * 0.25);
  paintDie((x, y, c) => put(x, y, c), HALF, HALF + Math.round(Math.sin(time / 660) * 1.4), R, v => qrot(hand.turn, own(v)));
  float(true);
  g.putImageData(img, 0, 0);
}
export const spinTag = '<canvas class="spin" width="144" height="144" aria-hidden="true"></canvas>';

// el mismo dado quieto, para avisos e icono
let still = '';
export function dieIcon() {
  if (still) return still;
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d');
  paintDie((x, y, k) => { g.fillStyle = `rgb(${k})`; g.fillRect(x, y, 1, 1); }, 16, 16, 14, turner(0, 0, 0.12));
  return still = c.toDataURL();
}

const cache = {};
// un dado tallado en su puro color, para elegir aspecto; bajo llave sale apagado y con candado
const LOCK = ['..####..', '.##..##.', '.#....#.', '########', '########', '###..###', '###..###', '########'];
export function dieGem(id, color, seam, locked) {
  const key = id + (locked ? '-' : '+'); if (cache[key]) return cache[key];
  const W = 44, c = document.createElement('canvas'); c.width = c.height = W;
  const g = c.getContext('2d'), base = hex(color), mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), dark = [18, 8, 38], dim = v => locked ? mix(v, [26, 20, 44], 0.6) : v;
  const pal = [mix(base, [255, 255, 255], 0.62), mix(base, [255, 255, 255], 0.3), base, mix(base, dark, 0.2), mix(base, dark, 0.4), mix(base, dark, 0.58), mix(base, dark, 0.72)].map(dim);
  const put = (x, y, k) => { g.fillStyle = `rgb(${k})`; g.fillRect(x, y, 1, 1); }, spin = turner(0.12, 0.2, 0.1);
  for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) paintDie((x, y) => put(x + i, y + j, INK), 22, 22, 19, spin, { pal, seam: INK });     // borde de tinta
  paintDie(put, 22, 22, 19, spin, { pal, seam: dim(seam ? hex(seam) : mix(base, dark, 0.78)) });
  if (locked) LOCK.forEach((r, y) => [...r].forEach((v, x) => { if (v === '#') { g.fillStyle = '#0b0912'; g.fillRect(17 + x, 18 + y, 3, 3); } })), LOCK.forEach((r, y) => [...r].forEach((v, x) => v === '#' && put(18 + x, 19 + y, y < 3 ? [150, 138, 176] : [205, 192, 224])));
  return cache[key] = c.toDataURL();
}
const GLYPH = {
  N: ['###..###', '###..###', '####.###', '####.###', '########', '########', '###.####', '###.####', '###..###', '###..###', '###..###'],
  A: ['..####..', '.######.', '###..###', '###..###', '###..###', '########', '########', '###..###', '###..###', '###..###', '###..###'],
  T: ['########', '########', '..####..', '..####..', '..####..', '..####..', '..####..', '..####..', '..####..', '..####..', '..####..'],
  O: ['.######.', '########', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '########', '.######.'],
  E: ['########', '########', '###.....', '###.....', '######..', '######..', '###.....', '###.....', '###.....', '########', '########']
};
// el nombre: NAT en oro viejo y ONE en jade, con canto y contorno
export function wordmark() {
  if (cache.word) return cache.word;
  const W = 61, H = 17, S = 4, c = document.createElement('canvas'); c.width = W * S; c.height = H * S;
  const g = c.getContext('2d'), cells = [];
  let x = 2;
  for (const ch of 'NAT ONE') { if (ch === ' ') { x += 4; continue; } GLYPH[ch].forEach((row, j) => [...row].forEach((v, i) => v === '#' && cells.push([x + i, 2 + j, j, x < 30]))); x += 9; }
  const put = (cx, cy, w, h, col) => { g.fillStyle = col; g.fillRect(cx * S, cy * S, w * S, h * S); };
  for (const [i, j] of cells) put(i - 1, j - 1, 3, 5, '#0d0a18');
  for (const [i, j, , nat] of cells) put(i, j, 1, 2.5, nat ? '#8a4a3c' : '#14605f');
  for (const [i, j, r, nat] of cells) put(i, j, 1, 1, nat ? ['#fffbe8', '#fff3cb', '#ffe9b0', '#ffdb97', '#ffdb97', '#ffd389', '#ffd389', '#f8c67c', '#f8c67c', '#e6a966', '#d8965a'][r] : ['#f0fff8', '#ccffee', '#a8ffe6', '#7cffe0', '#7cffe0', '#62f0d2', '#62f0d2', '#4cdcc2', '#4cdcc2', '#38bfae', '#2ca69b'][r]);
  return cache.word = c.toDataURL();
}

export const lockIcon = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 10; const g = c.getContext('2d');
  for (const [o, f] of [[1, '#0b0912'], [0, '']]) LOCK.forEach((r, y) => [...r].forEach((v, x) => { if (v !== '#') return; g.fillStyle = f || (y < 3 ? '#968ab0' : '#cdc0e0'); g.fillRect(x + 1 - o, y + 1 - o, 1 + 2 * o, 1 + 2 * o); }));
  return c.toDataURL();
})();
