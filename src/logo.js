// Logo de NAT ONE: un d20 en pixeles que gira dentro de su aura y siempre cae en 1, y el nombre en bloques.

/* ---------- el dado: icosaedro dibujado a mano sobre una cuadrícula chica ---------- */
const G = (1 + Math.sqrt(5)) / 2, norm = v => { const l = Math.hypot(...v); return v.map(c => c / l); };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const VERT = [[-1, G, 0], [1, G, 0], [-1, -G, 0], [1, -G, 0], [0, -1, G], [0, 1, G], [0, -1, -G], [0, 1, -G], [G, 0, -1], [G, 0, 1], [-G, 0, -1], [-G, 0, 1]].map(norm);
const TRI = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
const NUM = [1, 13, 7, 17, 9, 15, 19, 11, 3, 5, 18, 14, 10, 4, 6, 2, 16, 8, 12, 20];
// base local de cada cara: hacia dónde quedan derecha y arriba de su número
const FACE = TRI.map((t, i) => {
  const [a, b, c] = t.map(k => VERT[k]), o = [0, 1, 2].map(k => (a[k] + b[k] + c[k]) / 3), n = norm(o), up = norm(a.map((v, k) => v - o[k]));
  return { t, o, n, up, right: cross(up, n), num: String(NUM[i]) };
});
// la cara del 1, derecha y mirando al frente
const BASE = [FACE[0].right, FACE[0].up, FACE[0].n], toBase = v => BASE.map(r => dot3(r, v));
const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001010010', '111101111101111', '111101111001111'];
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const TONE = ['#ffffff', '#ded8ee', '#a99fc6', '#6c608f', '#40365f'].map(hex), RED = ['#f0525a', '#d33c4a', '#a32a3e', '#701f38', '#4a1630'].map(hex);
const INK = hex('#0b0912'), CREAM = hex('#fff3d6');
const LIGHT = norm([-0.45, 0.75, 0.65]);

function paintDie(put, cx, cy, R, ang, tilt, glow) {
  const c = Math.cos(ang), s = Math.sin(ang), ax = norm([0.35, 1, 0.12]);                 // gira sobre un eje inclinado
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const spin = v0 => {
    const v = toBase(v0), k = dot3(ax, v) * (1 - c), x = cross(ax, v);
    const w = [0, 1, 2].map(i => v[i] * c + x[i] * s + ax[i] * k);
    return [w[0] * ct - w[1] * st, w[0] * st + w[1] * ct, w[2]];
  };
  const P = VERT.map(v => { const w = spin(v); return [cx + w[0] * R, cy - w[1] * R]; }), lines = [];
  for (const f of FACE) {
    const n = spin(f.n); if (n[2] <= 0.02) continue;
    const [A, B, C] = f.t.map(k => P[k]), den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(den) < 1) continue;
    const o = spin(f.o), r = spin(f.right), u = spin(f.up), det = r[0] * u[1] - r[1] * u[0];
    const lit = dot3(n, LIGHT), pal = f.num === '1' ? RED : TONE, tone = lit > 0.8 ? 0 : lit > 0.5 ? 1 : lit > 0.15 ? 2 : lit > -0.2 ? 3 : 4, tint = pal[Math.max(0, tone - (glow > 0.5 && f.num === '1' ? 1 : 0))];
    const y0 = Math.floor(Math.min(A[1], B[1], C[1])), y1 = Math.ceil(Math.max(A[1], B[1], C[1])), x0 = Math.floor(Math.min(A[0], B[0], C[0])), x1 = Math.ceil(Math.max(A[0], B[0], C[0]));
    const wide = f.num.length * 4 - 1, cell = f.num === '1' ? 0.105 : 0.075;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const a = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / den, b = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / den;
      if (a < 0 || b < 0 || a + b > 1) continue;
      const dx = (x - cx) / R - o[0], dy = (cy - y) / R - o[1];
      const gx = Math.floor((dx * u[1] - dy * u[0]) / det / cell + wide / 2), gy = Math.floor(2.9 - (dy * r[0] - dx * r[1]) / det / cell);
      const on = gy >= 0 && gy < 5 && gx >= 0 && gx < wide && gx % 4 < 3 && DIGITS[f.num[gx >> 2]][gy * 3 + gx % 4] === '1';
      put(x, y, on ? (f.num === '1' ? CREAM : INK) : tint);
    }
    lines.push([A, B], [B, C], [C, A]);
  }
  for (const [a, b] of lines) { const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1)); for (let i = 0; i <= n; i++) put(Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n), INK); }
}

/* ---------- el aura ---------- */
const N = 112, HALF = N / 2, R = 27, CYCLE = 5.2;
const COOL = ['#2b1a5e', '#5b34b4', '#8a5cf0', '#43d6c0', '#c8fff0'].map(hex), HOT = ['#4a1638', '#9c2a48', '#e2464f', '#ffb04a', '#fff3c4'].map(hex);
let img = null;
export function drawSpin(canvas, time) {
  const t = time / 1000, g = canvas.getContext('2d');
  if (!img) img = g.createImageData(N, N);
  const px = img.data; px.fill(0);
  const put = (x, y, c, a = 255) => { if (x < 0 || y < 0 || x >= N || y >= N) return; const i = (y * N + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = a; };
  // tres vueltas que aceleran, frenan y caen en 1
  const p = (t % CYCLE) / CYCLE, q = Math.min(1, p / 0.7), ease = q < 0.5 ? 4 * q ** 3 : 1 - (2 - 2 * q) ** 3 / 2;
  const ang = ease * Math.PI * 6 + (p > 0.7 ? Math.sin((p - 0.7) * 40) * 0.12 * Math.exp(-(p - 0.7) * 22) : 0);
  const speed = q < 1 ? 1 - Math.abs(2 * q - 1) : 0, hit = p > 0.67 ? Math.exp(-(p - 0.67) * 7) : 0;
  const cy = HALF + 1 + Math.sin(t * 1.7) * 1.4, ramp = hit > 0.22 ? HOT : COOL, reach = 13 + speed * 9 + hit * 13;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - HALF, dy = y - cy, r = Math.hypot(dx, dy); if (r < R - 6 || r > HALF - 1) continue;
    const a = Math.atan2(dy, dx), swirl = a - r * 0.05 + t * (1.1 + speed * 0.6);
    // llamas que suben y se enroscan con el giro
    const lick = 0.5 + 0.22 * Math.sin(swirl * 5 + t * 2.3) + 0.17 * Math.sin(swirl * 9 - t * 3.7) + 0.11 * Math.sin(swirl * 16 + t * 5.9 - r * 0.3);
    let v = 1 - (r - R + 2) / (reach * (0.45 + lick * 1.15 + Math.max(0, -dy / r) * 0.4));
    const ray = Math.sin(a * 8 + t * 0.5) > 0.82 ? 0.16 * (1 - (r - R) / 28) * (1 + hit * 2) : 0;
    v = Math.max(v, ray) + ((x + y) % 2 ? 0.035 : -0.035);                                  // tramado de consola vieja
    if (v > 0.06) put(x, y, ramp[Math.min(4, Math.floor(v * 5.2))], v < 0.2 ? 130 : v < 0.4 ? 200 : 255);
  }
  if (hit > 0.05) { const w = R + (1 - hit) * 30; for (let a = 0; a < 6.283; a += 0.02) if (w < HALF - 2) put(Math.round(HALF + Math.cos(a) * w), Math.round(cy + Math.sin(a) * w), HOT[4], 255 * Math.min(1, hit * 1.6)); }
  // chispas en órbita: pasan por detrás y por delante del dado
  const sparks = front => { for (let k = 0; k < 3; k++) for (let j = 0; j < 9; j++) {
    const a = t * (2.1 + k * 0.35) + k * 2.1 - j * 0.085, z = Math.sin(a); if (z > 0 !== front) continue;
    const ox = Math.cos(a) * 43, oy = z * 11, tl = k * 1.05 - 0.9, x = Math.round(HALF + ox * Math.cos(tl) - oy * Math.sin(tl)), y = Math.round(cy + ox * Math.sin(tl) + oy * Math.cos(tl)), c = j < 2 ? ramp[4] : j < 5 ? ramp[3] : ramp[2];
    put(x, y, c); if (j < 3) { put(x + 1, y, c); put(x, y + 1, c); put(x + 1, y + 1, c); }
  } };
  sparks(false);
  paintDie((x, y, c) => put(x, y, c), HALF, cy, R, ang, Math.sin(t * 0.9) * 0.1, hit);
  sparks(true);
  g.putImageData(img, 0, 0);
}
export const spinTag = '<canvas class="spin" width="112" height="112" aria-hidden="true"></canvas>';

// el mismo dado quieto, para avisos e icono
let still = '';
export function dieIcon() {
  if (still) return still;
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d');
  paintDie((x, y, k) => { g.fillStyle = `rgb(${k})`; g.fillRect(x, y, 1, 1); }, 16, 16, 15, 0, 0.12, 1);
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
