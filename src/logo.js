// Logo de NAT ONE: el d20 clásico en blanco y negro, dibujado pixel por pixel, y el nombre en bloques.

// vértices del dado sobre una cuadrícula de 100
const V = { a: [33, 2], b: [84, 13], c: [98, 56], d: [68, 99], e: [27, 87], g: [1, 41], p: [42, 29], q: [86, 65], r: [30, 83] };
const FACES = [['a', 'b', 'p', 0], ['a', 'p', 'g', 0], ['p', 'b', 'q', 0], ['p', 'q', 'r', 0], ['p', 'r', 'g', 0], ['b', 'c', 'q', 0], ['g', 'r', 'e', 1], ['r', 'q', 'd', 1], ['q', 'c', 'd', 1], ['r', 'd', 'e', 1]];
// trazos de cada cifra en una caja de 1x1
const DIGIT = {
  0: [[.25, 0, .75, 0, 1, .25, 1, .75, .75, 1, .25, 1, 0, .75, 0, .25, .25, 0]], 1: [[.15, .25, .55, 0, .55, 1], [.15, 1, .95, 1]],
  2: [[0, .25, .25, 0, .75, 0, 1, .25, 0, 1, 1, 1]], 4: [[.75, 1, .75, 0, 0, .65, 1, .65]],
  8: [[.25, .47, 0, .25, .25, 0, .75, 0, 1, .25, .75, .47, .25, .47, 0, .74, .25, 1, .75, 1, 1, .74, .75, .47]], 9: [[1, .4, .3, .55, 0, .28, .3, 0, .75, 0, 1, .3, .8, 1]]
};
// [cifras, centro, eje x de una cifra, eje y]
const MARKS = [['2', 53, 14, 13, 3, -3, 9], ['20', 71, 36, 10, 6, -5, 13], ['8', 53, 61, 11, -4, 3, 15], ['10', 23, 55, 8, 3, -3, 14], ['19', 24, 28, 6, -8, 7, 7], ['4', 91, 47, 3, 6, 0, 12], ['18', 62, 84, 9, -4, 4, 8]];

const cache = {};
export function dieLogo(N = 64) {
  if (cache[N]) return cache[N];
  const px = Array.from({ length: N }, () => new Array(N).fill(null)), k = (N - 7) / 100, at = ([x, y]) => [x * k + 3, y * k + 3];
  const dot = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (px[y] && x >= 0 && x < N) px[y][x] = c; };
  const line = (x0, y0, x1, y1, c) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) dot(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); };
  for (const [a, b, c, dark] of FACES) {
    const P = [a, b, c].map(v => at(V[v])), side = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const s = [side(P[0], P[1], x, y), side(P[1], P[2], x, y), side(P[2], P[0], x, y)];
      if (s.every(v => v >= 0) || s.every(v => v <= 0)) px[y][x] = dark ? '#85828c' : '#ffffff';
    }
  }
  const ink = '#0b0912';
  for (const f of FACES) for (let i = 0; i < 3; i++) line(...at(V[f[i]]), ...at(V[f[(i + 1) % 3]]), ink);
  if (N >= 48) for (const [txt, cx, cy, ux, uy, vx, vy] of MARKS) [...txt].forEach((ch, i) => {
    const o = i - txt.length / 2 + 0.5, w = txt.length > 1 ? 0.74 : 0.9;
    const map = (x, y) => at([cx + ux * (o + (x - 0.5) * w) + vx * (y - 0.5), cy + uy * (o + (x - 0.5) * w) + vy * (y - 0.5)]);
    for (const s of DIGIT[ch]) for (let j = 0; j + 3 < s.length; j += 2) line(...map(s[j], s[j + 1]), ...map(s[j + 2], s[j + 3]), ink);
  });
  // filo blanco alrededor, como una calcomanía: se lee sobre cualquier fondo
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), solid = (x, y) => px[y] && px[y][x];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const col = px[y][x] || ([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(([i, j]) => solid(x + i, y + j)) ? '#ffffff' : null);
    if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
  }
  return cache[N] = c.toDataURL();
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
