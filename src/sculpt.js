/* Kit para esculpir jefes: volúmenes facetados con textura de pixeles del mismo tamaño en todo el cuerpo.
   Las piezas quietas del mismo material se funden en una sola malla, así que más detalle no cuesta más dibujado. */
import * as THREE from 'three';
import { pixelArt } from './data.js';
import { M, tex } from './models.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const sides = fn => { fn(-1); fn(1); };
export const times = (n, fn) => { for (let k = 0; k < n; k++) fn(k, n > 1 ? k / (n - 1) : 0); };
// aclara (f > 0) u oscurece (f < 0) un color; la sombra tira a morado, como el resto del juego
export function tone(hex, f) {
  const n = parseInt(hex.slice(1), 16), to = f > 0 ? [255, 244, 214] : [22, 8, 40], a = Math.abs(f);
  return '#' + [16, 8, 0].map((s, i) => Math.round(((n >> s) & 255) * (1 - a) + to[i] * a).toString(16).padStart(2, '0')).join('');
}

/* ---------- texturas: 32 pixeles que se repiten ---------- */
const TEX = new Map();
const PATTERN = {
  piel(P, r, d, l) { for (let k = 0; k < 70; k++) { const x = r() * 32, y = r() * 32, c = r() < 0.6 ? d : l; P.px(x, y, c); if (r() < 0.5) P.px((x + 1) % 32, y, c); } },
  escama(P, r, d, l) { for (let y = 0; y < 32; y += 4) for (let x = 0; x < 32; x += 8) { const o = y % 8 ? 4 : 0, X = i => (x + o + i) % 32; for (const i of [0, 7]) P.px(X(i), y, d); for (const i of [1, 6]) P.px(X(i), y + 1, d); for (const i of [2, 3, 4, 5]) P.px(X(i), y + 2, d); P.px(X(3), y, l); P.px(X(4), y, l); } },
  pelo(P, r, d, l) { for (let k = 0; k < 74; k++) { const x = r() * 32, y = r() * 32, c = r() < 0.6 ? d : l, n = 2 + r() * 4; for (let j = 0; j < n; j++) P.px((x + (j > 2 ? 1 : 0)) % 32, (y + j) % 32, c); } },
  tela(P, r, d, l) { for (let x = 0; x < 32; x += 1) { const q = r(); if (q < 0.24) for (let y = 0; y < 32; y++) r() < 0.8 && P.px(x, y, q < 0.16 ? d : l); } for (let k = 0; k < 22; k++) P.px(r() * 32, r() * 32, d); },
  piedra(P, r, d, l) { for (let k = 0; k < 26; k++) { const x = r() * 30, y = r() * 30; P.rect(x, y, 1 + r() * 3, 1 + r() * 2, r() < 0.6 ? d : l); } for (let k = 0; k < 4; k++) { let x = r() * 32, y = r() * 32; for (let j = 0; j < 9; j++) { P.px(((x % 32) + 32) % 32, y % 32, tone(d, -0.4)); x += r() < 0.5 ? 1 : -1; y += r() < 0.8 ? 1 : 0; } } },
  metal(P, r, d, l) { for (let k = 0; k < 20; k++) { const x = r() * 32, y = r() * 32, n = 2 + r() * 6; for (let j = 0; j < n; j++) P.px((x + j) % 32, y, r() < 0.55 ? l : d); } P.rect(0, 0, 32, 1, d); P.rect(0, 1, 32, 1, l); for (const x of [4, 20]) { P.px(x, 4, l); P.px(x, 5, d); } },
  madera(P, r, d, l) { for (let x = 0; x < 32; x++) { if (r() < 0.4) { const c = r() < 0.65 ? d : l, y0 = r() * 32, n = 8 + r() * 22; for (let j = 0; j < n; j++) P.px(x, (y0 + j) % 32, c); } } P.ell(9, 12, 2.4, 3.4, d); P.ell(9, 12, 1.2, 2, l); P.ell(24, 25, 2, 2.6, d); },
  hueso(P, r, d, l) { for (let k = 0; k < 26; k++) P.px(r() * 32, r() * 32, r() < 0.6 ? d : l); for (let k = 0; k < 3; k++) { let x = r() * 32, y = r() * 32; for (let j = 0; j < 5; j++) P.px((x += r() < 0.5 ? 1 : 0) % 32, (y + j) % 32, d); } },
  pluma(P, r, d, l) { for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x += 8) { const o = y % 16 ? 4 : 0, X = i => (x + o + i) % 32; for (let j = 0; j < 6; j++) P.px(X(3), y + j, l); for (const [i, j] of [[0, 4], [1, 6], [2, 7], [3, 7], [4, 7], [5, 6], [6, 4], [7, 2]]) P.px(X(i), y + j, d); } },
  liso(P, r, d, l) { for (let k = 0; k < 12; k++) P.px(r() * 32, r() * 32, k % 2 ? d : l); },
  venda(P, r, d, l) { for (let y = 0; y < 32; y += 4) { P.rect(0, y, 32, 1, d); P.rect(0, y + 1, 32, 1, l); for (let k = 0; k < 3; k++) P.px(r() * 32, y + 2, d); } },
  lunar(P, r, d, l) { for (let k = 0; k < 11; k++) { const x = 3 + r() * 26, y = 3 + r() * 26, q = 1 + r() * 2.2; P.ell(x, y, q, q, l); } for (let k = 0; k < 24; k++) P.px(r() * 32, r() * 32, d); }
};
function pattern(hex, kind, spot) {
  const key = hex + kind + (spot || '');
  if (!TEX.has(key)) {
    let s = 7; for (const c of key) s = (s * 31 + c.charCodeAt(0)) % 2147483646 + 1;
    const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    TEX.set(key, tex(pixelArt(32, 32, P => { P.rect(0, 0, 32, 32, hex); PATTERN[kind](P, r, tone(hex, -0.24), spot || tone(hex, 0.2)); }, null)));
  }
  return TEX.get(key);
}

/* ---------- geometría ---------- */
const TEXEL = 0.2;                                         // 32 pixeles cada 5 unidades
function finish(g, m) {                                    // caras planas, uv por proyección y sombra pintada por cara
  if (g.index) g = g.toNonIndexed();
  if (m) g.applyMatrix4(m);
  if (m && m.determinant() < 0) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let j = 0; j < 3; j++) { const q = p[i + 3 + j]; p[i + 3 + j] = p[i + 6 + j]; p[i + 6 + j] = q; } }
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    const nx = Math.abs(n.getX(i)), y = n.getY(i), ny = Math.abs(y), nz = Math.abs(n.getZ(i));
    const j = Math.sin(p.getX(i) * 12.9 + p.getY(i) * 78.2 + p.getZ(i) * 37.7) * 0.045;
    const f = (y > 0.6 ? 1.1 : y < -0.35 ? 0.7 : y < -0.05 ? 0.86 : 1) + j;
    for (let k = i; k < i + 3; k++) {
      const X = p.getX(k), Y = p.getY(k), Z = p.getZ(k);
      uv[k * 2] = (nx > ny && nx > nz ? Z : X) * TEXEL; uv[k * 2 + 1] = (ny > nx && ny > nz ? Z : Y) * TEXEL;
      col[k * 3] = f; col[k * 3 + 1] = f * (f < 0.9 ? 0.95 : 1); col[k * 3 + 2] = f * (f < 0.9 ? 1.08 : 1);
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;
function skinRings(rings, n) {                             // une anillos de puntos y tapa las puntas
  const pos = [], idx = [], mid = r => r.reduce((a, q) => a.add(q), V(0, 0, 0)).divideScalar(n);
  rings.forEach(r => r.forEach(q => pos.push(q.x, q.y, q.z)));
  for (let i = 0; i + 1 < rings.length; i++) for (let a = 0; a < n; a++) { const b = (a + 1) % n, p = i * n + a, q = i * n + b, u = p + n, w = q + n; idx.push(p, u, q, q, u, w); }
  const c0 = mid(rings[0]), c1 = mid(rings[rings.length - 1]), k = rings.length * n, L = k - n;
  pos.push(c0.x, c0.y, c0.z, c1.x, c1.y, c1.z);
  for (let a = 0; a < n; a++) { const b = (a + 1) % n; idx.push(k, a, b, k + 1, L + b, L + a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return g;
}
// torre de secciones [y, rx, rz, cx, cz]; sq = 2 redonda, 4 casi cuadrada; fold = pliegues
export function loftGeo(rings, { n = 12, sq = 2.6, fold = 0, folds = 6 } = {}) {
  return skinRings(rings.map(([y, rx, rz, cx = 0, cz = 0], i) => Array.from({ length: n }, (_, a) => {
    const t = (a + 0.5) / n * Math.PI * 2, f = 1 + fold * Math.cos(t * folds) * (1 - i / rings.length);
    return V(cx + pw(Math.cos(t), 2 / sq) * rx * f, y, cz + pw(Math.sin(t), 2 / sq) * rz * f);
  })), n);
}
export function blobGeo(rx, ry, rz, { n = 10, sq = 2 } = {}) {
  const rows = Math.max(4, Math.round(n * 0.6)), R = [];
  for (let i = 0; i <= rows; i++) { const t = -Math.PI / 2 + (i + (i === 0 ? 0.22 : i === rows ? -0.22 : 0)) / rows * Math.PI; const c = pw(Math.cos(t), 2 / sq); R.push([pw(Math.sin(t), 2 / sq) * ry, rx * c, rz * c]); }
  return loftGeo(R, { n, sq });
}
// tubo por una curva: r es un número o la lista de radios de punta a punta; flat aplasta el frente
export function tubeGeo(pts, r, { n = 7, seg, flat = 1 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), N = seg || Math.max(3, (pts.length - 1) * 3), R = [].concat(r), out = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, f = t * (R.length - 1), a = Math.min(R.length - 1, f | 0), q = Math.max(0.02, R[a] + ((R[a + 1] ?? R[a]) - R[a]) * (f - a));
    const p = c.getPoint(t), T = c.getTangent(t), S = V(0, 0, 1); if (Math.abs(T.z) > 0.92) S.set(0, 1, 0);
    const s = T.clone().cross(S).normalize(), u = s.clone().cross(T);
    out.push(Array.from({ length: n }, (_, k) => { const g = (k + 0.5) / n * Math.PI * 2; return p.clone().addScaledVector(s, Math.cos(g) * q).addScaledVector(u, Math.sin(g) * q * flat); }));
  }
  return skinRings(out, n);
}
export function boxGeo(w, h, d, b = Math.min(w, h, d) * 0.22) {      // caja con aristas matadas
  const ring = (y, k) => { const X = w / 2 - k, Z = d / 2 - k, c = Math.min(b, X * 0.9, Z * 0.9); return [[X, -Z + c], [X, Z - c], [X - c, Z], [-X + c, Z], [-X, Z - c], [-X, -Z + c], [-X + c, -Z], [X - c, -Z]].map(([x, z]) => V(x, y, z)); };
  return skinRings([ring(-h / 2, b), ring(-h / 2 + b, 0), ring(h / 2 - b, 0), ring(h / 2, b)], 8);
}
export function plateGeo(pts, d = 0.2, bevel = 0.07) {               // silueta recortada con canto
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, steps: 1 });
  g.translate(0, 0, -d / 2); return g;
}

/* ---------- constructor ---------- */
export function sculptor(eye) {
  const live = [], mats = new Map(), batches = [];
  const mat = (hex, kind = 'piel', spot) => {
    const key = hex + kind + (spot || '');
    if (!mats.has(key)) mats.set(key, M({ map: pattern(hex, kind, spot), vertexColors: true }));
    return mats.get(key);
  };
  const glows = new Map(), glow = c => { if (!glows.has(c)) glows.set(c, eye(c)); return glows.get(c); };
  const ink = mat('#17111f', 'liso');
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), ONE = V(1, 1, 1);
  const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = ONE) => new THREE.Matrix4().compose(V(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), s);

  function on(parent) {
    const batch = new Map(); batches.push([parent, batch]);
    const put = (m, g, mx) => { if (!batch.has(m)) batch.set(m, []); batch.get(m).push(finish(g, mx)); return b; };
    const b = {
      parent, put,
      loft: (m, rings, o = {}) => put(m, loftGeo(rings, o), o.at && at(...o.at)),
      blob: (m, x, y, z, rx, ry = rx, rz = rx, o = {}) => put(m, blobGeo(rx, ry, rz, o), at(x, y, z, ...(o.rot || []))),
      tube: (m, pts, r, o) => put(m, tubeGeo(pts, r, o)),
      box: (m, x, y, z, w, h, d, rx, ry, rz) => put(m, boxGeo(w, h, d), at(x, y, z, rx, ry, rz)),
      cone: (m, x, y, z, r, h, rx, ry, rz, n = 6) => put(m, new THREE.ConeGeometry(r, h, n), at(x, y, z, rx, ry, rz)),
      cyl: (m, x, y, z, rt, rb, h, rx, ry, rz, n = 10) => put(m, new THREE.CylinderGeometry(rt, rb, h, n), at(x, y, z, rx, ry, rz)),
      tor: (m, x, y, z, r, t, rx, ry, rz, n = 14) => put(m, new THREE.TorusGeometry(r, t, 5, n), at(x, y, z, rx, ry, rz)),
      d20: (m, r, tilt) => put(m, new THREE.IcosahedronGeometry(r * Math.sqrt(1 + ((1 + Math.sqrt(5)) / 2) ** 2)), at(0, 0, 0, tilt)),
      gem: (m, x, y, z, r, h = r * 1.3, d = r * 0.6) => put(m, new THREE.OctahedronGeometry(1), at(x, y, z, 0, 0, 0, V(r, h, d))),
      plate: (m, pts, d, x = 0, y = 0, z = 0, rx, ry, rz, bevel) => put(m, plateGeo(pts, d, bevel), at(x, y, z, rx, ry, rz)),
      // pieza articulada: fn(grupo, t, A)
      sub(x, y, z, fn) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); if (fn) live.push((t, A) => fn(g, t, A)); return on(g); },
      // hilera de dientes de x0 a x1 que se curva hacia atrás
      teeth(m, x0, x1, y, z, n, size, up = false, curve = 0.12, r = size * 0.34) { times(n, (k, f) => { const x = x0 + (x1 - x0) * f; b.cone(m, x, y, z - x * x * curve, r, size * (k % 2 ? 0.8 : 1), up ? 0 : Math.PI, 0, 0, 4); }); return b; },
      // par de ojos con cuenca, globo, pupila y párpado; parpadean solos
      eyes(x, y, z, r, { c = '#ffd23f', pupil = 'raya', lid, tilt = 0.32, open = 1, sock = ink, one = false, back = 0.12, look = 0 } = {}) {
        const ph = r * 7 + x * 3 + y; let last = 1;
        const g = b.sub(0, y, 0, (o, t) => { const q = (t + ph) % 4.3; const s = q < 0.13 ? 0.12 : 1; if (s !== last) o.scale.y = last = s; });
        const put1 = s => {
          const X = one ? x : s * x, ry = one ? 0 : s * back;
          b.blob(sock, X, y, z, r * 1.32, r * 1.22, r * 0.5, { n: 9, rot: [0, ry, 0] });
          g.blob(glow(c), X, 0, z + r * 0.3, r, r * open, r * 0.55, { n: 9, rot: [0, ry, 0] });
          const px = X - (one ? 0 : s * look * r), pz = z + r * 0.84;
          if (pupil === 'raya') g.box(ink, px, 0, pz, r * 0.42, r * 1.35 * open, r * 0.3);
          if (pupil === 'punto') g.blob(ink, px, 0, pz - r * 0.1, r * 0.48, r * 0.52, r * 0.25, { n: 7 });
          if (pupil === 'barra') g.box(ink, px, 0, pz, r * 1.2, r * 0.36, r * 0.3);
          if (pupil && r > 0.42) g.box(glow('#fffdf0'), px - r * 0.34, r * 0.36, pz + r * 0.12, r * 0.24, r * 0.24, r * 0.1);
          if (lid) b.box(lid, X, y + r * (0.92 * open), z + r * 0.38, r * 2.75, r * 0.72, r * 1.1, 0, ry, (one ? 0 : s) * tilt);
        };
        one ? put1(1) : sides(put1);
        return g;
      },
      // cabeza de bloque redondeado: medias medidas; devuelve z del frente para pegar rasgos
      skull(m, w, h, d, { jaw = 0.8, chin = 0.62, sq = 3.2, top = 0.6, y = 0, z = 0, brow, cheek = 0, n = 14 } = {}) {
        b.loft(m, [[y - h, w * chin * 0.7, d * 0.62, 0, z + d * 0.22], [y - h * 0.78, w * chin, d * 0.8, 0, z + d * 0.16], [y - h * 0.4, w * jaw, d * 0.92, 0, z + d * 0.06], [y, w * 0.98, d * 0.96, 0, z], [y + h * 0.4, w, d, 0, z], [y + h * 0.78, w * 0.9, d * 0.92, 0, z - d * 0.04], [y + h, w * top, d * top, 0, z - d * 0.08]], { sq, n });
        if (cheek) sides(s => b.blob(m, s * w * 0.62, y - h * 0.18, z + d * 0.78, w * cheek, h * cheek * 0.7, d * 0.3));
        if (brow) b.tube(brow, [[-w * 0.92, y + h * 0.46, z + d * 0.72], [-w * 0.45, y + h * 0.36, z + d * 1.02], [0, y + h * 0.2, z + d * 1.08], [w * 0.45, y + h * 0.36, z + d * 1.02], [w * 0.92, y + h * 0.46, z + d * 0.72]], [h * 0.09, h * 0.17, h * 0.13, h * 0.17, h * 0.09], { n: 6 });
        return z + d;
      },
      // mandíbula que respira y se abre al rugir
      jaw(y, z, fn, open = 1) { const j = b.sub(0, y, z, (g, t, A) => { g.rotation.x = (0.05 + Math.sin(t * 1.5) * 0.045 + A.roar * 0.42 + A.lunge * 0.3) * open; }); fn(j); return j; },
      // tronco con hombros, pecho y cuello
      torso(m, z, { w = 3.3, y = 3.8, d = 1.6, waist = 0.8, neck = 1, neckY = 1.5, pecs = 0, belly = 0, sq = 2.8, del = 0, fold = 0, folds = 6, n = 16 } = {}) {
        b.loft(m, [[-2.6, w * waist * 1.02, d], [0.2, w * waist, d * (1 + belly * 0.4), 0, belly * 0.4], [y - 2.2, w * (waist + 1) / 2, d * (1.08 + belly * 0.3), 0, belly * 0.3], [y - 1, w * 0.98, d * 1.12], [y - 0.1, w * 0.95, d], [y + 0.55, w * 0.55, d * 0.8, 0, -0.1]], { at: [0, 0, z], sq, fold, folds, n });
        if (neck) b.loft(m, [[y + 0.2, neck * 1.5, neck * 1.25], [y + 0.8, neck * 1.05, neck], [y + neckY, neck, neck, 0, 0.25]], { at: [0, 0, z + 0.1], n: 10 });
        if (pecs) sides(s => b.blob(m, s * w * 0.4, y - 1.1, z + d * 0.86, w * 0.4, 0.95 * pecs, 0.62 * pecs, { sq: 2.5, rot: [0.1, 0, s * 0.12] }));
        if (del) sides(s => b.blob(m, s * (w + del * 0.35), y - 0.25, z, del, del * 0.95, del, { n: 10 }));
        return b;
      },
      // ala de murciélago: dedos de hueso y membrana festoneada, en un grupo que aletea
      batWing(s, m, bone, x, y, z, L, H, { flap = 0.12, speed = 1.6, n = 3, claw } = {}) {
        const w = b.sub(s * x, y, z, (g, t, A) => { g.rotation.y = s * (0.18 + Math.sin(t * (speed + A.rage * 2)) * flap); g.rotation.z = s * Math.sin(t * speed + 0.6) * flap * 0.4; });
        const wrist = [L * 0.42, H * 0.78], tips = Array.from({ length: n + 1 }, (_, k) => { const a = 0.72 - k * (1.75 / n); return [wrist[0] + Math.cos(a) * L * (0.62 - k * 0.02), wrist[1] + Math.sin(a) * H * 0.85]; });
        const P = [[0, 0], wrist]; tips.forEach((q, k) => { P.push(q); const nx = tips[k + 1]; if (nx) P.push([(q[0] + nx[0]) / 2 - L * 0.1, (q[1] + nx[1]) / 2 + H * 0.05]); }); P.push([L * 0.2, -H * 0.42], [0, -H * 0.3]);
        w.plate(m, P.map(([a, c]) => [a * s, c]), 0.06, 0, 0, 0, 0, 0, 0, 0.03);
        w.tube(bone, [[0, 0, 0.1], [wrist[0] * 0.5 * s, wrist[1] * 0.62, 0.22], [wrist[0] * s, wrist[1], 0.16]], [0.34, 0.24, 0.26], { n: 6 });
        tips.forEach(q => w.tube(bone, [[wrist[0] * s, wrist[1], 0.14], [(wrist[0] + q[0]) / 2 * s, (wrist[1] + q[1]) / 2 + 0.16, 0.2], [q[0] * s, q[1], 0.08]], [0.2, 0.14, 0.05], { n: 5 }));
        w.cone(claw || bone, wrist[0] * s, wrist[1] + 0.5, 0.2, 0.2, 0.9, 0, 0, -s * 0.2);
        return w;
      },
      // ala de plumas en capas
      wing(s, m, tip, x, y, z, L, n, a0, a1, { flap = 0.1, speed = 1.5, arm = m } = {}) {
        const w = b.sub(s * x, y, z, (g, t, A) => { g.rotation.z = s * Math.sin(t * (speed + A.rage * 2)) * flap; g.rotation.y = s * (0.15 + Math.cos(t * speed) * flap * 0.6); });
        const quill = (mm, a, l, r, q, zz) => { const c = Math.cos(a), k = Math.sin(a), px = c * r, py = k * r; w.tube(mm, [[s * px, py, zz], [s * (px + c * l * 0.55), py + k * l * 0.55, zz + 0.08], [s * (px + c * l), py + k * l - 0.12, zz]], [q * 0.6, q, q * 0.16], { n: 6, flat: 0.28, seg: 4 }); };
        times(n, (k, f) => { const a = a0 + (a1 - a0) * f; quill(k % 2 ? m : tip, a, L * (1 - f * 0.34), L * 0.18, L * 0.085, -0.1); });
        times(n - 1, (k, f) => { const a = a0 + (a1 - a0) * (f * 0.92 + 0.04); quill(m, a, L * (0.56 - f * 0.16), L * 0.1, L * 0.095, 0.14); });
        times(n - 2, (k, f) => { const a = a0 + (a1 - a0) * (f * 0.86 + 0.07); quill(tip, a, L * 0.27, L * 0.06, L * 0.085, 0.34); });
        w.tube(arm, [[-s * 0.4, -0.3, 0.2], [s * Math.cos(a0) * L * 0.22, Math.sin(a0) * L * 0.24 + 0.1, 0.36], [s * Math.cos(a0) * L * 0.5, Math.sin(a0) * L * 0.5, 0.26]], [0.5, 0.36, 0.14]);
        return w;
      },
      crown(m, y, z, r, n, h, jewel, rz = r) {
        b.loft(m, [[y - 0.38, r * 1.02, rz * 1.02], [y - 0.22, r * 1.1, rz * 1.1], [y + 0.16, r, rz], [y + 0.36, r * 1.08, rz * 1.08], [y + 0.44, r * 0.98, rz * 0.98]], { at: [0, 0, z], sq: 2, n: 14 });
        times(n, k => { const a = k / n * Math.PI * 2, x = Math.sin(a) * r * 1.04, q = Math.cos(a) * rz * 1.04, H = h * (k ? 1 : 1.35); b.cone(m, x, y + 0.4 + H / 2, z + q, r * 0.2, H, q * 0.06, 0, -x * 0.06, 4); if (jewel) b.gem(k % 2 ? glow(jewel) : m, x, y + 0.45 + H, z + q, 0.15, 0.2, 0.15); });
        if (jewel) sides(s => b.gem(glow(jewel), s * r * 0.55, y, z + rz * 0.95, 0.18));
        if (jewel) b.gem(glow(jewel), 0, y, z + rz * 1.12, 0.3);
        return b;
      },
      // llamas que tiemblan
      fire(x, y, z, s, c1 = '#ff7a2a', c2 = '#ffe07a') {
        const ph = x * 3 + z, g = b.sub(x, y, z, (o, t, A) => { o.scale.set(1 + Math.sin(t * 13 + ph) * 0.1, 1 + Math.sin(t * 9 + ph) * 0.18 + A.rage * 0.35, 1); o.rotation.z = Math.sin(t * 6 + ph) * 0.12; });
        g.tube(glow(c1), [[0, -0.1 * s, 0], [0.06 * s, 0.45 * s, 0], [-0.1 * s, 0.9 * s, 0], [0.12 * s, 1.45 * s, 0]], [0.28 * s, 0.42 * s, 0.24 * s, 0.03], { n: 6 });
        g.tube(glow(c2), [[0, 0, 0.24 * s], [0.04 * s, 0.35 * s, 0.28 * s], [0, 0.78 * s, 0.16 * s]], [0.17 * s, 0.22 * s, 0.02], { n: 5 });
        return b;
      }
    };
    return b;
  }
  function flush() {
    for (const [parent, batch] of batches) for (const [m, list] of batch) {
      const g = new THREE.BufferGeometry();
      for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
        const out = new Float32Array(list.reduce((a, q) => a + q.attributes[name].array.length, 0)); let k = 0;
        for (const q of list) { out.set(q.attributes[name].array, k); k += q.attributes[name].array.length; }
        g.setAttribute(name, new THREE.BufferAttribute(out, size));
      }
      const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; parent.add(mesh);
    }
    batches.length = 0;
  }
  return { on, mat, glow, ink, live, flush };
}

/* ---------- brazos y manos ---------- */
// [radio] de hombro a muñeca, para el brazo y el antebrazo; el ancho 1 equivale a armW
const ARM = {
  musculo: [[0.6, 0.72, 0.64, 0.5, 0.46], [0.5, 0.68, 0.62, 0.46, 0.4]],
  fino: [[0.5, 0.5, 0.4, 0.38], [0.4, 0.5, 0.36, 0.32]],
  hueso: [[0.52, 0.3, 0.26, 0.3, 0.46], [0.46, 0.28, 0.24, 0.26, 0.4]],
  manga: [[0.62, 0.64, 0.6, 0.58], [0.58, 0.66, 0.78, 0.98, 1.02]],
  placa: [[0.78, 0.74, 0.54, 0.52], [0.66, 0.76, 0.6, 0.56, 0.7]],
  insecto: [[0.3, 0.52, 0.56, 0.34], [0.56, 0.42, 0.34, 0.28]],
  roca: [[0.7, 0.66, 0.72, 0.6], [0.62, 0.8, 0.76, 0.66]]
};
export function limbGeo(style, k) {
  const R = ARM[style][k], n = style === 'roca' ? 6 : 8, L = 3;
  const g = finish(tubeGeo(R.map((_, i) => [0, 0, (i / (R.length - 1) - 0.5) * L]), R.map(r => r * 0.95), { n, seg: (R.length - 1) * 2 }));
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) / L);
  return g;
}
export const elbowGeo = style => finish(style === 'roca' ? boxGeo(1.2, 1.2, 1.2) : blobGeo(...(style === 'insecto' || style === 'hueso' ? [0.46, 0.46, 0.46] : [0.56, 0.56, 0.56]), { n: 8 }));

export function carveHand(kit, skin, nail, { claws, bony, type = 'mano' } = {}) {
  const g = new THREE.Group(), h = kit.on(g);
  if (type === 'pinza') {                                  // tenaza de cangrejo o alacrán
    h.blob(skin, 0, 0.25, -0.1, 0.95, 0.62, 0.8, { sq: 2.4 });
    h.tube(skin, [[-0.5, 0.2, 0.4], [-0.85, 0.1, 1], [-0.4, -0.5, 1.35]], [0.42, 0.36, 0.06]); h.tube(skin, [[0.45, 0.2, 0.4], [0.7, 0.05, 0.95], [0.15, -0.5, 1.3]], [0.34, 0.27, 0.05]);
    for (const [x, y, z] of [[-0.6, 0.05, 1.12], [-0.45, 0, 0.85], [0.42, 0, 0.9]]) h.blob(nail, x, y - 0.1, z, 0.12);
    return g;
  }
  if (type === 'tentaculo') {
    h.tube(skin, [[0, 0.1, -0.7], [0.1, 0.25, 0.1], [0, 0.05, 0.8], [-0.1, -0.7, 0.95], [-0.5, -1.1, 0.8], [-0.7, -0.75, 0.85]], [0.6, 0.56, 0.46, 0.34, 0.2, 0.08], { n: 8 });
    times(4, k => h.blob(nail, 0.02 - k * 0.05, 0.02 - k * 0.24, 1.22 - k * 0.02, 0.17 - k * 0.02, 0.13, 0.12, { n: 7 }));
    h.tube(skin, [[0.4, 0, -0.5], [0.95, 0.2, 0.1], [1.15, 0, 0.7], [1, -0.4, 0.8]], [0.36, 0.3, 0.2, 0.05]);
    return g;
  }
  if (type === 'garra') {                                  // pata de fiera
    h.blob(skin, 0, 0.12, 0.05, 1, 0.52, 0.85, { sq: 2.5 });
    times(4, k => { const x = -0.69 + k * 0.46; h.blob(skin, x, 0.02, 0.72, 0.29, 0.32, 0.4, { n: 8 }); h.tube(nail, [[x, 0.08, 0.98], [x, -0.12, 1.18], [x, -0.52, 1.12]], [0.13, 0.12, 0.02], { n: 5 }); });
    return g;
  }
  if (type === 'pezuna') { h.loft(skin, [[-0.4, 0.75, 0.8], [0.1, 0.8, 0.85], [0.6, 0.6, 0.6]], { sq: 2.4 }); sides(s => h.box(nail, s * 0.4, -0.2, 0.62, 0.7, 0.7, 0.7)); return g; }
  h.loft(skin, [[-0.26, 0.82, 0.5], [-0.1, 0.92, 0.6], [0.16, 0.9, 0.58], [0.34, 0.66, 0.42]], { sq: 3.2 });
  if (!bony) h.blob(skin, 0, 0.12, -0.42, 0.62, 0.34, 0.5);
  const q = bony ? 0.13 : 0.19;
  times(4, k => {
    const x = -0.68 + k * 0.45, long = [0, 0.1, 0.07, -0.08][k];
    h.blob(skin, x, 0.18, 0.5, q * 1.35, q * 1.25, q * 1.35, { n: 7 });                                           // nudillo
    h.tube(skin, [[x, 0.14, 0.5], [x, 0.12, 0.84], [x, -0.12, 0.98]], [q * 1.05, q * (bony ? 0.75 : 1), q * 1.12], { n: 6 });
    h.tube(skin, [[x, -0.08, 0.96], [x, -0.42, 0.97], [x, -0.72 - long, 0.88]], [q * 1.1, q * (bony ? 0.72 : 0.98), q * 0.72], { n: 6 });
    if (claws) h.tube(nail, [[x, -0.62 - long, 0.92], [x, -0.86 - long, 0.98], [x, -1.2 - long, 0.84]], [q * 0.86, q * 0.7, 0.02], { n: 5 });
    else h.box(nail, x, -0.6 - long, 1 + q * 0.3, q * 1.4, 0.24, 0.12);
  });
  h.tube(skin, [[0.72, 0, -0.1], [1.08, 0.04, 0.24], [1.02, -0.02, 0.62]], [q * 1.4, q * 1.3, q * 0.8], { n: 6 });
  if (claws) h.cone(nail, 0.98, -0.06, 0.84, q * 0.7, 0.4, Math.PI / 2, 0, 0, 5);
  return g;
}
