/* Pociones que se lanzan a la mesa y libros que encantan los dados: textos, precios, texturas y modelos.
   Se esculpen en grande con el mismo kit de los jefes y se encogen, para que el pixel quede parejo. */
import * as THREE from 'three';
import { M } from './models.js';
import { sculptor, loftGeo, sides, times } from './sculpt.js';

export const BREWS = {
  lluvia:   { name: 'Lluvia mágica', color: '#5ab0ff', desc: '+10 a cada dado en esta tirada.' },
  arena:    { name: 'Tormenta de arena', color: '#e8b860', desc: 'En esta tirada, el viento empuja tus dados hacia las runas.' },
  acido:    { name: 'Ácido', color: '#9af03a', desc: 'Disuelve para toda la pelea cada trampa que toque. Si no toca ninguna, disuelve una al azar.' },
  veneno:   { name: 'Veneno', color: '#b05af0', desc: 'Lánzala al jefe: pierde el 12% de su vida. Si cae en la mesa, solo el 5%.' },
  hielo:    { name: 'Aliento de hielo', color: '#a8ecff', desc: 'Congela al jefe: se salta su próximo ataque.' },
  estrella: { name: 'Estrella fugitiva', color: '#ffe07a', desc: 'Crea una runa grande donde caiga. Dura toda la pelea.' },
  oro:      { name: 'Oro líquido', color: '#ffc02a', desc: 'Deja un charco de oro. Cada dado que termine encima te da 3 óbolos.' }
};
export const TOMES = {
  brasa:    { name: 'Libro de la brasa', word: 'Brasa', p: 8, color: '#ff7a2a', desc: 'Ese dado hace x2 si saca 11 o más.' },
  escarcha: { name: 'Libro de la escarcha', word: 'Escarcha', p: 6, color: '#8adcff', desc: 'Ese dado nunca saca menos de 8.' },
  iman:     { name: 'Libro del imán', word: 'Imán', p: 7, color: '#ff5a5a', desc: 'Las runas atraen a ese dado mientras rueda.' },
  espectro: { name: 'Libro del espectro', word: 'Espectro', p: 6, color: '#58e0a0', desc: 'Ese dado atraviesa las trampas: ninguna le hace nada.' },
  eco:      { name: 'Libro del eco', word: 'Eco', p: 9, color: '#c8b8ff', desc: 'Ese dado copia el número de tu dado más alto.' },
  codicia:  { name: 'Libro de la codicia', word: 'Codicia', p: 6, color: '#ffd23f', desc: 'Si ese dado saca 15 o más, te da 2 óbolos.' }
};

/* ---------- piel de los dados encantados: celda de 128 px pintada en bloques de 8 ---------- */
const dots = (g, x, y, r, n, cols, w = 8) => { for (let k = 0; k < n; k++) { g.fillStyle = cols[k % cols.length]; g.fillRect(x + ((r() * 16) | 0) * 8, y + ((r() * 16) | 0) * 8, w, w); } };
const crack = (g, x, y, r, n, cols) => { for (let k = 0; k < n; k++) { let a = (r() * 16) | 0, b = (r() * 16) | 0; for (let j = 0; j < 9; j++) { g.fillStyle = cols[j % 3 ? 0 : 1]; g.fillRect(x + (a & 15) * 8, y + (b & 15) * 8, 8, 8); r() < 0.5 ? a += r() < 0.5 ? 1 : -1 : b++; } } };
export const DIE_SKIN = {
  brasa:    { bg: '#2c1214', fg: '#ffe0a0', glow: 0.75, deco: (g, x, y, r) => { dots(g, x, y, r, 26, ['#43201c', '#1c0a10']); crack(g, x, y, r, 5, ['#ff6a1a', '#ffc040']); } },
  escarcha: { bg: '#8fd4ee', fg: '#0f3566', glow: 0.25, deco: (g, x, y, r) => { dots(g, x, y, r, 34, ['#b8ecfb', '#6ab8e0', '#ffffff']); crack(g, x, y, r, 3, ['#ffffff', '#dff8ff']); } },
  iman:     { bg: '#4c5266', fg: '#ffffff', glow: 0.15, deco: (g, x, y, r) => { dots(g, x, y, r, 30, ['#3a3f50', '#6a7288']); g.fillStyle = '#c8323c'; g.fillRect(x, y + 104, 128, 16); g.fillStyle = '#ff6a6a'; g.fillRect(x, y + 104, 128, 5); } },
  espectro: { bg: '#1c6650', fg: '#eafff2', glow: 0.6, alpha: 0.72, deco: (g, x, y, r) => { dots(g, x, y, r, 30, ['#2f9470', '#124638']); crack(g, x, y, r, 3, ['#4ed69a', '#a8ffd8']); } },
  eco:      { bg: '#b8bfe4', fg: '#2e1c66', glow: 0.25, deco: (g, x, y) => { for (let k = 0; k < 16; k++) for (let j = 0; j < 16; j++) { const q = (k + j) % 9; if (q < 3) { g.fillStyle = q === 1 ? '#ffffff' : '#d9deff'; g.fillRect(x + k * 8, y + j * 8, 8, 8); } } } },
  codicia:  { bg: '#d49a1c', fg: '#401c00', glow: 0.3, deco: (g, x, y, r) => { dots(g, x, y, r, 36, ['#f4cc48', '#a86e10', '#ffe98a']); } }
};

/* ---------- frascos ---------- */
const eye = c => M({ color: c, emissive: c, emissiveIntensity: 0.75 });
function finishModel(kit, big, scale, live) {
  kit.flush();
  big.scale.setScalar(scale);
  const g = new THREE.Group(); g.add(big);
  return { group: g, update: t => { for (const f of kit.live) f(t, { rage: 0, roar: 0, lunge: 0 }); live?.(t); } };
}
const GLASS = new Map();
const glass = c => { if (!GLASS.has(c)) GLASS.set(c, M({ color: c, transparent: true, opacity: 0.3, depthWrite: false })); return GLASS.get(c); };
// vidrio por fuera, líquido por dentro
const shell = (big, rings, color, o) => { const g = loftGeo(rings, o).toNonIndexed(); g.computeVertexNormals(); const m = new THREE.Mesh(g, glass(color)); m.renderOrder = 2; big.add(m); };
const cork = (b, m, y, r = 0.62, rim = '#e6eef8') => {
  const lip = m(rim, 'liso'), ck = m('#a87440', 'madera');
  b.cyl(lip, 0, y, 0, r, r * 1.1, 1.1); b.tor(lip, 0, y + 0.55, 0, r * 1.06, 0.2, Math.PI / 2, 0, 0, 12); b.cyl(ck, 0, y + 1, 0, r * 0.9, r * 0.72, 0.8);
};
const rope = (b, m, y, r, c = '#c8a468') => { const t = m(c, 'venda'); b.tor(t, 0, y, 0, r, 0.15, Math.PI / 2, 0, 0, 12); b.tor(t, 0, y - 0.24, 0, r, 0.15, Math.PI / 2, 0, 0, 12); };
const rise = (kit, b, c, pts) => pts.forEach(([x, z, r, ph]) => { const s = b.sub(x, 0, z, (o, t) => { const q = (t * 0.45 + ph) % 1; o.position.y = -1.5 + q * 2.4; o.scale.setScalar(Math.sin(q * Math.PI) + 0.01); }); s.blob(kit.glow(c), 0, 0, 0, r, r, r, { n: 6 }); });

const FLASK = {
  lluvia({ b, m, g, kit, big }) {
    const R = [[-2.2, 1.1, 1.1], [-1.7, 1.75, 1.75], [-0.6, 2.05, 2.05], [0.5, 1.6, 1.6], [1.3, 0.8, 0.8], [1.8, 0.6, 0.6]], liq = m('#2f78e0', 'lunar', '#7ac0ff'), cl = m('#e8eefc', 'lunar', '#ffffff');
    b.loft(liq, R.slice(0, 4).map(([y, r]) => [y, r * 0.9, r * 0.9]), { sq: 2 }); shell(big, R, '#cfe6ff', { sq: 2 }); cork(b, m, 2.1);
    const C = b.sub(0, 0.4, 0, (o, t) => { o.rotation.y = Math.sin(t * 0.7) * 0.5; });
    [[-1.15, 0, 1.2, 0.66], [-0.3, 0.28, 1.55, 0.82], [0.7, 0.05, 1.45, 0.7], [1.45, -0.12, 0.9, 0.5]].forEach(([x, y, z, r]) => C.blob(cl, x, y, z, r, r * 0.78, r * 0.7));
    times(4, k => { const d = b.sub(-1.05 + k * 0.7, 0, 1.95, (o, t) => { o.position.y = -0.35 - ((t * 0.9 + k * 0.37) % 1) * 1.5; }); d.gem(g('#9ae0ff'), 0, 0, 0, 0.14, 0.32, 0.14); });
  },
  arena({ b, m, big }) {
    const wood = m('#8a5630', 'madera'), sand = m('#e8b860', 'piel', '#ffe2a0'), gold = m('#e0b030', 'metal'), R = [[-2.3, 1.5, 1.5], [-1.4, 1.5, 1.5], [-0.5, 0.8, 0.8], [0, 0.32, 0.32], [0.5, 0.8, 0.8], [1.4, 1.5, 1.5], [2.3, 1.5, 1.5]];
    b.loft(sand, [[-2.2, 1.36, 1.36], [-1.5, 1.32, 1.32], [-1, 0.5, 0.5], [-0.75, 0.1, 0.1]], { sq: 2 }); b.loft(sand, [[0.1, 0.2, 0.2], [0.6, 0.76, 0.76], [1.2, 1.24, 1.24], [1.5, 1.1, 1.1]], { sq: 2 }); b.cyl(sand, 0, -0.3, 0, 0.08, 0.08, 1.2);
    shell(big, R, '#fff2d0', { sq: 2 }); sides(s => { b.cyl(wood, 0, s * 2.55, 0, 2, 2, 0.5); b.tor(gold, 0, s * 2.3, 0, 1.75, 0.14, Math.PI / 2, 0, 0, 14); });
    times(4, k => { const a = k * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 1.72, z = Math.sin(a) * 1.72; b.cyl(wood, x, 0, z, 0.17, 0.17, 4.7); b.blob(gold, x, 0, z, 0.3, 0.3, 0.3, { n: 7 }); });
    const w = b.sub(0, 0.2, 0, (o, t) => { o.rotation.y = -t * 2.2; }); times(7, k => { const a = k * 0.9; w.blob(sand, Math.cos(a) * 2.35, Math.sin(k * 1.7) * 0.7, Math.sin(a) * 2.35, 0.2 - k * 0.015, 0.14, 0.2, { n: 6 }); });
  },
  acido({ b, m, g, kit, big }) {
    const liq = m('#6ac81e', 'lunar', '#c8ff5a'), goo = g('#a8f03a'), R = [[-2.3, 2.1, 2.1], [-1.9, 2.25, 2.25], [0.2, 1.15, 1.15], [1.3, 0.6, 0.6], [1.8, 0.6, 0.6]];
    b.loft(liq, [[-2.2, 1.95, 1.95], [-1.85, 2.05, 2.05], [-0.4, 1.35, 1.35], [-0.25, 1.2, 1.2]], { sq: 2 }); shell(big, R, '#e4ffd0', { sq: 2 }); cork(b, m, 2.1);
    rise(kit, b, '#e8ff9a', [[-0.8, 1.6, 0.26, 0], [0.5, 1.75, 0.34, 0.4], [1.2, 1.25, 0.2, 0.7], [0, 1.9, 0.18, 0.85]]);
    b.tube(goo, [[0.5, 2.7, 0.45], [0.75, 2.1, 0.6], [0.8, 1.2, 0.75]], [0.26, 0.2, 0.26]); b.tube(goo, [[-0.3, 2.65, 0.6], [-0.4, 2.1, 0.8]], [0.22, 0.24]);
    b.plate(m('#f2e6c0', 'venda'), [[-0.75, -0.6], [0.75, -0.6], [0.6, 0.6], [-0.6, 0.6]], 0.08, 0, -0.95, 2.02, -0.42); b.plate(m('#3a2a18', 'liso'), [[0, 0.42], [-0.42, -0.32], [0.42, -0.32]], 0.06, 0, -0.95, 2.1, -0.42);
  },
  veneno({ b, m, g, kit }) {
    const bone = m('#ece0c4', 'hueso'), v = g('#c060ff'), ink = kit.ink, liq = m('#6a2ab0', 'lunar', '#b05af0');
    b.skull(bone, 1.95, 1.7, 1.7, { jaw: 0.72, chin: 0.56, sq: 2.6, top: 0.7, cheek: 0.4, y: -0.3 }); sides(s => { b.blob(ink, s * 0.82, -0.25, 1.5, 0.62, 0.66, 0.45, { n: 9 }); const e = b.sub(s * 0.82, -0.28, 1.85, (o, t) => o.scale.setScalar(0.85 + Math.sin(t * 4 + s) * 0.2)); e.blob(v, 0, 0, 0, 0.34, 0.36, 0.22, { n: 8 }); });
    b.cone(ink, 0, -0.95, 1.78, 0.22, 0.5, 0, 0, 0, 3); b.teeth(bone, -0.8, 0.8, -1.95, 1.45, 5, 0.55); b.cyl(m('#4a3a5a', 'metal'), 0, 1.55, 0, 0.95, 1.2, 0.5); cork(b, m, 2.1, 0.62, '#b8a8d0');
    b.tube(liq, [[0.75, 1.5, 0.95], [1, 0.7, 1.5], [0.95, 0.2, 1.75]], [0.2, 0.24, 0.1]); rope(b, m, 1.95, 0.85, '#7a4a9a'); const S = b.sub(1.3, 1.5, 0.6, (o, t) => { o.rotation.z = Math.sin(t * 2) * 0.2; }); S.tube(bone, [[0, 0, 0], [0, -0.7, 0.2]], 0.1); S.blob(bone, 0, -0.85, 0.2, 0.26);
  },
  hielo({ b, m, g, big }) {
    const ice = m('#6ac8f0', 'lunar', '#d8f8ff'), snow = m('#f2fbff', 'lunar', '#ffffff'), lt = g('#c8f6ff'), R = [[-2.2, 1.2, 1.2], [-1.2, 1.9, 1.9], [0.4, 1.7, 1.7], [1.4, 0.7, 0.7], [1.8, 0.6, 0.6]];
    b.loft(ice, [[-2.1, 1, 1], [-1.2, 1.65, 1.65], [0.2, 1.5, 1.5], [0.7, 1, 1]], { sq: 2, n: 6 }); shell(big, R, '#e8fbff', { sq: 2, n: 6 }); cork(b, m, 2.1);
    times(7, k => { const a = k * 0.9 + 0.4, h = 1.1 + (k % 3) * 0.55; b.cone(k % 2 ? ice : snow, Math.cos(a) * 1.7, -1.9 + h / 2, Math.sin(a) * 1.7, 0.36, h, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35, 5); });
    b.blob(snow, 0, 1.35, 0, 1.15, 0.36, 1.15); times(5, k => b.cone(snow, -0.9 + k * 0.45, 0.95 - (k % 2) * 0.15, 0.95, 0.14, 0.8, Math.PI, 0, 0, 5));
    const F = b.sub(0, -0.5, 1.75, (o, t) => { o.rotation.z = t * 0.5; }); times(3, k => F.box(lt, 0, 0, 0, 0.18, 1.7, 0.16, 0, 0, k * Math.PI / 3)); times(6, k => { const a = k * Math.PI / 3; F.gem(lt, Math.sin(a) * 0.85, Math.cos(a) * 0.85, 0, 0.2, 0.2, 0.12); });
  },
  estrella({ b, m, g, big }) {
    const night = m('#2a2470', 'lunar', '#8a7af0'), gold = m('#e0b030', 'metal'), st = g('#ffe98a'), R = [[-2, 1, 1], [-1.4, 1.75, 1.75], [-0.3, 2, 2], [0.8, 1.5, 1.5], [1.5, 0.65, 0.65], [1.9, 0.6, 0.6]];
    b.loft(night, R.slice(0, 5).map(([y, r]) => [y, r * 0.9, r * 0.9]), { sq: 2 }); shell(big, R, '#d8d0ff', { sq: 2 }); cork(b, m, 2.1, 0.62, '#e8c860');
    const star = (r1, r2) => Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5, r = k % 2 ? r2 : r1; return [Math.sin(a) * r, Math.cos(a) * r]; });
    const S = b.sub(0, -0.35, 1.9, (o, t) => { o.rotation.z = Math.sin(t * 1.6) * 0.25; o.scale.setScalar(1 + Math.sin(t * 5) * 0.08); }); S.plate(st, star(1.05, 0.48), 0.24);
    const O = b.sub(0, -0.3, 0, (o, t) => { o.rotation.set(0.35, t * 1.1, 0.25); }); O.tor(gold, 0, 0, 0, 2.55, 0.13, Math.PI / 2, 0, 0, 20); O.gem(st, 2.55, 0, 0, 0.34, 0.44, 0.34); O.gem(st, -2.55, 0, 0, 0.24, 0.32, 0.24);
  },
  oro({ b, m, g }) {
    const jar = m('#8a3a24', 'piel', '#b85a34'), gold = m('#ffc83a', 'metal'), lit = g('#ffd84a'), dk = m('#5a2014', 'liso');
    b.loft(jar, [[-2.3, 0.9, 0.9], [-1.8, 1.5, 1.5], [-0.4, 2.05, 2.05], [0.7, 1.7, 1.7], [1.3, 1, 1], [1.9, 1.05, 1.05]], { sq: 2 }); b.tor(gold, 0, 1.95, 0, 1.12, 0.22, Math.PI / 2, 0, 0, 14); b.tor(gold, 0, -0.35, 0, 2.06, 0.13, Math.PI / 2, 0, 0, 18); b.tor(gold, 0, 0.45, 0, 1.86, 0.1, Math.PI / 2, 0, 0, 18);
    sides(s => b.tube(dk, [[s * 1, 1.6, 0], [s * 2.2, 1.5, 0], [s * 2.3, 0.6, 0], [s * 1.8, 0.1, 0]], [0.2, 0.24, 0.24, 0.2])); b.blob(lit, 0, 2, 0, 0.95, 0.45, 0.95);
    b.tube(lit, [[-0.5, 2.1, 0.75], [-0.65, 1.6, 1.25], [-0.7, 0.6, 1.8], [-0.7, 0.1, 2]], [0.34, 0.26, 0.24, 0.32]); b.tube(lit, [[0.35, 2.1, 0.8], [0.45, 1.5, 1.15], [0.45, 1.1, 1.45]], [0.26, 0.22, 0.28]);
    [[0.35, 2.5, 0.2, 0.5], [-0.35, 2.55, -0.1, -0.6]].forEach(([x, y, z, r]) => b.cyl(gold, x, y, z, 0.6, 0.6, 0.18, Math.PI / 2 - 0.4, 0, r)); b.gem(lit, 0.75, -0.95, 1.85, 0.42, 0.55, 0.2);
  }
};
// frasco centrado de 1 unidad de alto
export function buildFlask(id) {
  const kit = sculptor(eye), big = new THREE.Group(), b = kit.on(big);
  FLASK[id]({ b, m: kit.mat, g: kit.glow, kit, big });
  return finishModel(kit, big, 0.18);
}

/* ---------- libros ---------- */
const EMBLEM = {
  brasa({ b, g }) { b.fire(0, -0.75, 0.95, 1.25, '#ff6a1a', '#ffe07a'); sides(s => b.fire(s * 1.2, 2.35, 0, 0.5)); b.fire(0, 2.4, 0, 0.75); },
  escarcha({ b, g, m }) { const lt = g('#dcfaff'), sn = m('#f2fbff', 'lunar'); times(3, k => b.box(lt, 0, 0, 0.85, 0.24, 2.5, 0.2, 0, 0, k * Math.PI / 3)); times(6, k => { const a = k * Math.PI / 3; b.gem(lt, Math.sin(a) * 1.15, Math.cos(a) * 1.15, 0.88, 0.28, 0.28, 0.16); }); b.box(sn, 0, 2.5, 0, 3.7, 0.4, 1.5); times(6, k => b.cone(sn, -1.55 + k * 0.62, 2.05 - (k % 2) * 0.2, 0.72, 0.17, 0.9, Math.PI, 0, 0, 5)); },
  iman({ b, g, m }) { const red = m('#d0323c', 'metal'), st = m('#e8ecf4', 'metal'); b.tube(red, [[-0.75, 0.35, 0.95], [-0.75, -0.45, 0.95], [0, -1.1, 0.95], [0.75, -0.45, 0.95], [0.75, 0.35, 0.95]], 0.36, { seg: 14 }); sides(s => { b.cyl(st, s * 0.75, 0.7, 0.95, 0.38, 0.38, 0.7); const Z = b.sub(s * 0.75, 1.35, 1, (o, t) => { o.visible = Math.sin(t * 9 + s * 2) > -0.2; o.rotation.z = Math.sin(t * 23) * 0.4; }); Z.plate(g('#8ae8ff'), [[-0.1, 0.5], [0.2, 0.1], [0.02, 0.05], [0.12, -0.35], [-0.2, 0], [-0.02, 0.05]], 0.08, 0, 0, 0); }); },
  espectro({ b, g, kit }) { const v = g('#8affc8'); const G = b.sub(0, 0.1, 1, (o, t) => { o.position.y = 0.1 + Math.sin(t * 1.8) * 0.16; o.rotation.z = Math.sin(t * 1.1) * 0.1; }); G.loft(v, [[-1.1, 0.75, 0.3], [-0.3, 0.85, 0.42], [0.5, 0.82, 0.42], [1, 0.45, 0.3]], { sq: 2 }); times(3, k => G.cone(v, -0.5 + k * 0.5, -1.35, 0, 0.27, 0.7, Math.PI, 0, 0, 5)); sides(s => { G.blob(kit.ink, s * 0.32, 0.35, 0.42, 0.18, 0.26, 0.12, { n: 7 }); G.blob(v, s * 0.95, -0.1, 0.1, 0.26, 0.2, 0.2); }); G.blob(kit.ink, 0, -0.2, 0.44, 0.15, 0.22, 0.1, { n: 7 }); },
  eco({ b, g, m }) { const q = m('#dfe4ff', 'metal'), v = g('#b8a0ff'); b.gem(q, -0.55, 0, 0.95, 0.75, 1.35, 0.3); b.gem(v, 0.55, 0, 0.95, 0.75, 1.35, 0.3); [1.25, 1.6].forEach((r, k) => { const O = b.sub(0, 0, 0.85, (o, t) => o.scale.setScalar(0.9 + ((t * 0.5 + k * 0.5) % 1) * 0.25)); O.tor(k ? q : v, 0, 0, 0, r, 0.09, 0, 0, 0, 16); }); },
  codicia({ b, g, m, kit }) { const gold = m('#ffd04a', 'metal'); b.eyes(0, 0.35, 0.8, 0.85, { c: '#ffd23f', pupil: 'raya', one: true, sock: kit.ink }); b.teeth(m('#fff4d8', 'hueso'), -1.2, 1.2, -0.95, 0.85, 7, 0.6, false, 0); b.teeth(m('#fff4d8', 'hueso'), -1.05, 1.05, -1.6, 0.85, 6, 0.55, true, 0); [[-1, 2.55, 0.1], [0.1, 2.65, 0.5], [1, 2.5, -0.1]].forEach(([x, y, r]) => b.cyl(gold, x, y, 0.1, 0.5, 0.5, 0.17, Math.PI / 2 - 0.35, 0, r)); }
};
const COVER = { brasa: ['#5a1a18', '#8a5a2a'], escarcha: ['#2f6aa8', '#d8ecf8'], iman: ['#3c4258', '#a8b0c4'], espectro: ['#17443a', '#7ab89a'], eco: ['#5a4a9a', '#d8dcf4'], codicia: ['#4a2a5a', '#e0b030'] };
export function buildTome(id) {
  const kit = sculptor(eye), big = new THREE.Group(), b = kit.on(big), m = kit.mat, [skin, metal] = COVER[id];
  const cov = m(skin, 'piel'), mt = m(metal, 'metal'), pg = m('#f0e2bc', 'venda');
  sides(s => b.box(cov, 0, 0, s * 0.58, 3.7, 4.9, 0.26)); b.box(pg, 0.12, 0, 0, 3.3, 4.5, 0.94); b.loft(cov, [[-2.45, 0.42, 0.72], [2.45, 0.42, 0.72]], { at: [-1.8, 0, 0], sq: 2.2, n: 10 });
  times(3, k => b.loft(mt, [[-0.14, 0.52, 0.82], [0.14, 0.52, 0.82]], { at: [-1.8, -1.6 + k * 1.6, 0], sq: 2.2, n: 10 }));
  for (const x of [-1.35, 1.55]) for (const y of [-2.15, 2.15]) b.box(mt, x, y, 0.6, 0.8, 0.72, 0.46);
  b.box(mt, 1.9, 0, 0, 0.26, 0.9, 1.5); b.box(cov, 1.5, 0, 0.78, 0.8, 0.5, 0.14); b.tube(m('#c02a3a', 'tela'), [[0.4, -2.2, 0.1], [0.5, -2.9, 0.25], [0.35, -3.3, 0.2]], [0.16, 0.2, 0.14], { flat: 0.4 });
  EMBLEM[id]({ b, m, g: kit.glow, kit });
  return finishModel(kit, big, 0.2);
}
