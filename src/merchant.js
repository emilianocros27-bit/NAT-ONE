/* El mercader: un viejo encapuchado con la tienda entera a la espalda. */
import * as THREE from 'three';
import { M, add } from './models.js';
import { sculptor, limbGeo, elbowGeo, carveHand, sides, times } from './sculpt.js';

export function buildMerchant(z0, rim) {
  const root = new THREE.Group(), head = new THREE.Group(), z = z0 - 2.2, PI = Math.PI;
  const eye = c => M({ color: c, emissive: c, emissiveIntensity: 0.9 });
  const kit = sculptor(eye), b = kit.on(root), h = kit.on(head), m = kit.mat, g = kit.glow;
  const robe = m('#246058', 'tela'), dk = m('#17423e', 'tela'), gold = m('#e0b030', 'metal'), fur = m('#6e4650', 'pelo'), skin = m('#a8a488', 'piel'), wart = m('#7e7a62', 'piel'), white = m('#e8e2d6', 'pelo'), wood = m('#7a4c2a', 'madera'), wine = m('#8a2c48', 'tela'), paper = m('#f0e2bc', 'venda'), iron = m('#5a5868', 'metal');
  // túnica, cuello de piel, collar con un d20
  b.loft(robe, [[-2.6, 3.4, 1.7], [0, 3.1, 1.7], [1.5, 3.25, 1.75], [2.6, 2.7, 1.55], [3.4, 1.5, 1.1]], { at: [0, 0, z], sq: 2.5, fold: 0.05, folds: 9, n: 26 });
  b.loft(wine, [[-2.6, 0.95, 0.3], [0.4, 0.85, 0.35], [2.4, 0.6, 0.3]], { at: [0, 0, z + 1.6], sq: 3 }); sides(s => b.tube(gold, [[s * 0.98, -2.4, z + 1.8], [s * 0.88, 0.4, z + 1.9], [s * 0.62, 2.4, z + 1.75]], 0.09));
  times(13, (k, f) => { const a = (f - 0.5) * 4.1; b.blob(fur, Math.sin(a) * 2.75, 2.65 + Math.cos(a * 2) * 0.12, z + Math.cos(a) * 1.55, 0.66, 0.56, 0.6, { n: 8 }); });
  b.tube(gold, [[-1.7, 2.6, z + 1.6], [-1, 1.7, z + 2.05], [0, 1.25, z + 2.2], [1, 1.7, z + 2.05], [1.7, 2.6, z + 1.6]], 0.1, { seg: 16 });
  const D = b.sub(0, 1.0, z + 2.3, (o, t) => { o.rotation.set(0, t * 0.8, Math.sin(t * 1.3) * 0.12); }); D.d20(g('#3ad0b4'), 0.19, 0.3); D.tor(gold, 0, 0.42, 0, 0.16, 0.06);
  // mochila: rollos, manta, ollas y un farol colgado del bastón
  b.box(wood, 0, 3.6, z - 1.7, 5.2, 4.2, 1.4); b.cyl(wine, 0, 5.2, z - 1.5, 0.75, 0.75, 6, 0, 0, PI / 2, 12); sides(s => { b.tor(gold, s * 1.7, 5.2, z - 1.5, 0.78, 0.13, 0, PI / 2, 0, 12); b.tor(fur, s * 3.02, 5.2, z - 1.5, 0.42, 0.16, 0, PI / 2, 0, 10); });
  [[-3.1, 4.9, 0.28], [-2.6, 5.4, 0.12], [-3.6, 4.4, 0.45]].forEach(([x, y, r]) => { b.cyl(paper, x, y, z - 0.9, 0.27, 0.27, 2.7, 0, 0, r); b.tor(wine, x, y, z - 0.9, 0.3, 0.09, PI / 2, r, 0, 10); });
  b.blob(iron, -3.5, 2.9, z - 0.7, 0.75, 0.7, 0.6); b.tor(iron, -3.5, 3.45, z - 0.7, 0.55, 0.12, PI / 2, 0, 0, 12);
  b.tube(wood, [[3.1, -1, z - 0.8], [3.35, 3, z - 0.7], [3.5, 5.1, z - 0.5], [4, 5.6, z], [4.3, 5.1, z + 0.4]], [0.2, 0.2, 0.18, 0.16, 0.1], { seg: 14 });
  const L = b.sub(4.3, 5.1, z + 0.4, (o, t) => { o.rotation.z = Math.sin(t * 1.5) * 0.14; }); L.tor(iron, 0, -0.15, 0, 0.17, 0.06); L.cone(iron, 0, -0.55, 0, 0.62, 0.5, 0, 0, 0, 6); L.cyl(g('#ffc84a'), 0, -1.15, 0, 0.36, 0.36, 0.75, 0, 0, 0, 6); L.cyl(iron, 0, -1.62, 0, 0.56, 0.6, 0.2, 0, 0, 0, 6); times(6, k => { const a = k * PI / 3; L.cyl(iron, Math.cos(a) * 0.45, -1.15, Math.sin(a) * 0.45, 0.06, 0.06, 0.85, 0, 0, 0, 4); });
  // capucha: bulto, punta caída con cascabel, abertura oscura y ribete
  head.position.set(0, 3.55, z0 - 1.45); head.scale.setScalar(0.86); root.add(head);
  h.blob(robe, 0, 0.2, -0.75, 2.2, 2.35, 1.75, { n: 14 }); h.tube(robe, [[0, 1.4, -0.9], [0.7, 2.35, -1], [1.9, 2.3, -0.8], [2.55, 1.3, -0.5]], [1.55, 1.1, 0.62, 0.2], { n: 10, seg: 9 });
  const J = h.sub(2.6, 1.15, -0.45, (o, t) => { o.rotation.z = Math.sin(t * 2.1) * 0.25; }); J.blob(gold, 0, -0.3, 0, 0.34, 0.34, 0.34, { n: 9 }); J.box(kit.ink, 0, -0.42, 0.3, 0.3, 0.08, 0.1);
  h.blob(kit.ink, 0, -0.05, 0.25, 1.62, 1.85, 0.8, { n: 12 });
  const ring = r => Array.from({ length: 13 }, (_, k) => { const a = k / 12 * PI * 2; return [Math.sin(a) * 1.72 * r, Math.cos(a) * 1.95 * r - 0.05, 0.62 + Math.cos(a) * 0.2]; });
  h.tube(dk, ring(1), 0.36, { seg: 26 }); h.tube(gold, ring(1.17).map(([x, y, q]) => [x, y, q + 0.08]), 0.1, { seg: 26, n: 5 });
  // cara: nariz ganchuda, cejas y barba trenzada con cuentas, monóculo
  h.skull(skin, 1.12, 1.35, 0.85, { jaw: 0.85, chin: 0.7, sq: 2.4, top: 0.7, z: 0.35, cheek: 0.36 });
  h.eyes(0.5, 0.18, 1.12, 0.31, { c: '#ffd23f', pupil: 'punto', lid: wart, tilt: -0.14, back: 0.15 }); h.tor(gold, 0.52, 0.18, 1.42, 0.5, 0.09, 0, 0.1, 0, 14); h.tube(gold, [[1, 0.05, 1.35], [1.3, -0.7, 1.2], [1.5, -1.4, 0.9]], 0.05, { n: 4 });
  h.tube(skin, [[0, 0.2, 1.1], [0, 0.02, 1.75], [0, -0.42, 2.12], [0, -0.82, 1.98]], [0.24, 0.34, 0.36, 0.08], { n: 8 }); h.blob(wart, 0.24, -0.12, 1.95, 0.12); h.blob(wart, -0.75, -0.45, 1.1, 0.13);
  sides(s => { h.tube(white, [[s * 0.18, 0.62, 1.32], [s * 0.65, 0.8, 1.35], [s * 1.25, 0.6, 1.15]], [0.13, 0.24, 0.05]); h.tube(white, [[s * 0.12, -0.72, 1.55], [s * 0.7, -0.82, 1.55], [s * 1.35, -1.25, 1.35], [s * 1.6, -1.75, 1.3]], [0.2, 0.3, 0.2, 0.04]); });
  const B = h.sub(0, -1.1, 1, (o, t) => { o.rotation.x = Math.sin(t * 1.1) * 0.05; o.rotation.z = Math.sin(t * 0.8) * 0.05; });
  B.loft(white, [[-1.7, 0.3, 0.24, 0, 0.35], [-0.9, 0.72, 0.4, 0, 0.3], [0, 0.98, 0.5]], { sq: 2, fold: 0.1, folds: 5, n: 15 }); B.tor(gold, 0, -1.55, 0.35, 0.33, 0.13, PI / 2, 0, 0, 10); B.blob(white, 0, -1.95, 0.4, 0.32, 0.42, 0.26); sides(s => { B.tube(white, [[s * 0.72, -0.1, 0.25], [s * 0.82, -0.8, 0.4], [s * 0.72, -1.3, 0.4]], [0.24, 0.2, 0.06]); B.blob(g('#3ad0b4'), s * 0.79, -0.95, 0.5, 0.17); });
  // manos con anillos
  const hands = [-1, 1].map(s => {
    const o = carveHand(kit, skin, m('#3a3024'), { bony: true }), q = kit.on(o); o.scale.set(-s, 1, 1); o.position.set(s * 3.3, rim + 0.27, z0 - 0.55); root.add(o);
    q.tor(gold, -0.23, 0, 0.97, 0.19, 0.07, PI / 2, 0, 0, 9); q.gem(g(s < 0 ? '#ff4a5a' : '#5ab0ff'), -0.23, 0.08, 1.2, 0.15, 0.15, 0.1); q.tor(gold, 0.67, -0.2, 0.97, 0.19, 0.07, PI / 2, 0, 0, 9);
    q.tor(fur, 0, 0.16, -0.75, 0.62, 0.3, 0, 0, 0, 12); q.tor(gold, 0, 0.16, -0.48, 0.52, 0.09, 0, 0, 0, 12); return o;
  });
  const S0 = new THREE.Vector3(), W = new THREE.Vector3(), E = new THREE.Vector3(), geo = [limbGeo('manga', 0), limbGeo('manga', 1)];
  sides(s => {
    S0.set(s * 2.5, 2.3, z + 0.1); W.copy(hands[s < 0 ? 0 : 1].position).add(E.set(0, 0.12, -0.7)); E.copy(S0).add(W).multiplyScalar(0.5).add(new THREE.Vector3(s * 1.2, 0.5, -0.4));
    [[S0, E, 1.05], [E, W, 0.82]].forEach(([p, q, w], k) => { const a = add(root, geo[k], robe); a.position.copy(p).add(q).multiplyScalar(0.5); a.lookAt(q); a.scale.set(w, w, p.distanceTo(q) + w * 0.4); });
    add(root, elbowGeo('manga'), robe, E.x, E.y, E.z);
  });
  kit.flush();
  let lx = 0, ly = 0, nod = 0;
  return {
    root, head, cheer() { nod = 1; },
    // mira lo que tocas y asiente cuando compras
    update(dt, t, target) {
      const k = 1 - Math.exp(-dt * 4); lx += ((target ? target.x * 0.13 : Math.sin(t * 0.4) * 0.12) - lx) * k; ly += ((target ? 0.12 : 0) - ly) * k; nod = Math.max(0, nod - dt * 0.9);
      head.rotation.set(0.06 + ly + Math.sin(t * 0.6) * 0.03 + Math.sin(nod * 14) * nod * 0.16, lx, Math.sin(t * 0.5) * 0.04); head.position.y = 3.55 + Math.sin(t * 1.4) * 0.05;
      hands.forEach((o, i) => { o.rotation.z = Math.max(0, Math.sin(t * 5 + i * 2)) * Math.max(0, Math.sin(t * 0.45 + i * 3)) * 0.12; });
      for (const f of kit.live) f(t, { rage: 0, roar: 0, lunge: 0 });
    }
  };
}
