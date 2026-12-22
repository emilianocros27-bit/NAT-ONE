// Logo de NAT ONE: un d20 en pixeles que gira en 3D dentro de su aura, y el nombre en bloques.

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
function paintDie(put, cx, cy, R, spin) {
  const P = VERT.map(v => { const w = spin(v), k = R * (CAM - 0.5) / (CAM - w[2]); return [cx + w[0] * k, cy - w[1] * k]; }), lines = [];
  for (const f of FACE) {
    const n = spin(f.n), o = spin(f.o); if (n[2] * CAM - dot3(n, o) <= 0.02) continue;
    const [A, B, C] = f.t.map(k => P[k]), den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(den) < 1) continue;
    const one = f.num === '1', pal = one ? RED : TONE, lit = Math.max(0, Math.min(5.99, (0.95 - dot3(n, LIGHT)) * 3.6)), t0 = Math.floor(lit), mix = lit - t0;
    const y0 = Math.floor(Math.min(A[1], B[1], C[1])), y1 = Math.ceil(Math.max(A[1], B[1], C[1])), x0 = Math.floor(Math.min(A[0], B[0], C[0])), x1 = Math.ceil(Math.max(A[0], B[0], C[0]));
    const wide = f.num.length * 4 - 1, cell = one ? 0.105 : 0.075, [fa, fb, fc] = f.flat;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const a = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / den, b = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / den, c = 1 - a - b;
      if (a < 0 || b < 0 || c < 0) continue;
      const gx = Math.floor((a * fa[0] + b * fb[0] + c * fc[0]) / cell + wide / 2), gy = Math.floor(2.7 - (a * fa[1] + b * fb[1] + c * fc[1]) / cell);
      const on = gy >= 0 && gy < 5 && gx >= 0 && gx < wide && gx % 4 < 3 && DIGITS[f.num[gx >> 2]][gy * 3 + gx % 4] === '1';
      put(x, y, on ? (one ? CREAM : INK) : pal[t0 + (mix > ((x + y) % 2 ? 0.66 : 0.33) ? 1 : 0)]);
    }
    lines.push([A, B], [B, C], [C, A]);
  }
  for (const [a, b] of lines) { const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1)); for (let i = 0; i <= n; i++) put(Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n), INK); }
}

/* ---------- el aura: brazos que giran y brasas que se escapan con ellos ---------- */
const N = 144, HALF = N / 2, R = 37, TURN = 1.15;                                           // radianes por segundo
const RAMP = ['#24184f', '#43299a', '#6d47d6', '#3fb9b4', '#9af0dc'].map(hex);
// se apaga hacia abajo para no pelear con el nombre
const calm = y => Math.max(0, Math.min(1, (HALF + R + 21 - y) / 20));
let img = null, polar = null;
export function drawSpin(canvas, time) {
  const t = time / 1000, g = canvas.getContext('2d');
  if (!img) {
    img = g.createImageData(N, N); polar = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = x - HALF, dy = y - HALF, r = Math.hypot(dx, dy); if (r > R - 9 && r < HALF - 1) polar.push([x, y, r, Math.atan2(dy, dx) - r * 0.045, calm(y)]); }
  }
  const px = img.data; px.fill(0);
  const put = (x, y, c, a = 255) => { if (x < 0 || y < 0 || x >= N || y >= N) return; const i = (y * N + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = a; };
  const spun = t * TURN;
  for (const [x, y, r, a, k] of polar) {
    if (!k) continue;
    const w = a + spun, arm = 0.5 + 0.34 * Math.sin(w * 5) + 0.16 * Math.sin(w * 11 + 1.3 + Math.sin(t) * 0.5);
    const v = (1 - (r - R + 4) / (7 + arm * 27)) * k + ((x + y) % 2 ? 0.04 : -0.04);
    if (v > 0.08) put(x, y, RAMP[Math.min(4, Math.floor(v * 4.6))], v < 0.22 ? 110 : v < 0.42 ? 175 : 230);
  }
  // brasas: nacen junto al dado y salen en espiral con los brazos
  for (let j = 0; j < 30; j++) {
    const seed = (j * 0.618034) % 1, life = (t * (0.2 + seed * 0.16) + j * 0.37) % 1, r = R - 2 + life * 34, a = j * 2.39996 - spun * 1.25 + life * 0.9;
    const x = Math.round(HALF + Math.cos(a) * r), y = Math.round(HALF + Math.sin(a) * r), k = calm(y) * Math.min(1, (1 - life) * 2.5); if (k < 0.12) continue;
    const c = life < 0.4 ? CREAM : life < 0.72 ? RAMP[4] : RAMP[2], s = life < 0.55 ? 2 : 1;
    for (let q = 0; q < s; q++) for (let p = 0; p < s; p++) put(x + p, y + q, c, 255 * k);
  }
  // dos luces en órbita: pasan por detrás y por delante, y marcan la profundidad
  const orbit = front => { for (let k = 0; k < 2; k++) for (let j = 11; j >= 0; j--) {
    const a = t * 1.9 + k * Math.PI - j * 0.07, z = Math.sin(a); if (z > 0 !== front) continue;
    const ox = Math.cos(a) * 53, oy = z * 12, x = Math.round(HALF + ox * 0.94 + oy * 0.34), y = Math.round(HALF - ox * 0.34 + oy * 0.94), c = j < 2 ? CREAM : j < 6 ? RAMP[4] : RAMP[3];
    put(x, y, c); if (j < 4) { put(x + 1, y, c); put(x, y + 1, c); put(x + 1, y + 1, c); }
  } };
  orbit(false);
  paintDie((x, y, c) => put(x, y, c), HALF, HALF + Math.round(Math.sin(t * 1.5) * 1.4), R, turner(-t * 1.5, t * 0.62, Math.sin(t * 0.7) * 0.25));
  orbit(true);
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
