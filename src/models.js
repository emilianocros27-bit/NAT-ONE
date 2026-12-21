/* Modelos 3D low-poly con texturas pixeladas: jefes y reliquias.
   Misma receta que los dados: primero geometría facetada, luego textura de pixeles y sombreado escalonado. */
import * as THREE from 'three';
import { pixelArt, BOSSES, TRAPS } from './data.js';
import { dressBoss } from './gear.js';

const grad = new THREE.DataTexture(new Uint8Array([60, 150, 255]), 3, 1, THREE.RedFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter;
grad.needsUpdate = true;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function tex(cnv) {
  const t = new THREE.CanvasTexture(cnv);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const paint = (w, h, draw) => tex(pixelArt(w, h, draw, null));
export function noise(base, dark, light, n = 16, amount = 0.3) {
  return paint(n, n, P => {
    P.rect(0, 0, n, n, base);
    for (let k = 0; k < n * n * amount; k++) P.px(rnd() * n, rnd() * n, rnd() < 0.6 ? dark : light);
  });
}
export const M = o => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
const facet = g => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };
export function add(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  parent.add(m);
  return m;
}
export const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const C = (r, h, s = 4) => facet(new THREE.ConeGeometry(r, h, s));
export const S = (r, ws = 6, hs = 4) => facet(new THREE.SphereGeometry(r, ws, hs));
export const Cy = (rt, rb, h, s = 6) => facet(new THREE.CylinderGeometry(rt, rb, h, s));
export const Tor = (r, t, rs = 4, ts = 8) => facet(new THREE.TorusGeometry(r, t, rs, ts));
// caja con textura sólo en la cara frontal (+z, la que mira a la cámara)
const faceMats = (side, face) => [side, side, side, side, face, side];

/* ---------- mano que agarra el borde de la mesa ---------- */
function makeHand(skin, nail, o = {}) {
  const h = new THREE.Group();
  add(h, B(1.8, 0.55, 1.1), skin);
  const fw = o.bony ? 0.22 : 0.32;
  for (let i = 0; i < 4; i++) {
    const x = -0.66 + i * 0.44;
    add(h, B(fw, 0.34, 0.45), skin, x, 0.02, 0.62);             // sobre el borde
    add(h, B(fw, 0.75, 0.28), skin, x, -0.36, 0.78);            // bajando por dentro
    if (o.claws) add(h, C(fw * 0.55, 0.42, 4), nail, x, -0.92, 0.78, Math.PI, 0, 0);
    else add(h, B(fw, 0.12, 0.06), nail, x, -0.66, 0.93);
  }
  add(h, B(0.36, 0.32, 0.75), skin, 0.98, -0.05, 0.25, 0, -0.5, 0);   // pulgar
  return h;
}

/* ---------- jefes ---------- */
const SPECS = {
  goblin({ body, head, z0, eye }) {
    const skin = M({ map: noise('#5a9a3a', '#4a8030', '#6aaa48') });
    const cloak = M({ map: noise('#6a2a8a', '#4a1a66', '#8a4aaa') });
    const gold = M({ color: '#e0b030' });
    add(body, B(6.2, 6, 3), cloak, 0, 1.4, z0 - 4.2);
    add(body, Tor(2.1, 0.5, 4, 8), M({ map: noise('#e8e0d0', '#c8c0b0', '#ffffff', 8) }), 0, 4.4, z0 - 4, Math.PI / 2, 0, 0);
    add(body, B(1.6, 1.2, 1.4), skin, 0, 4.9, z0 - 3.8);
    head.position.set(0, 6.4, z0 - 3.6);
    const face = M({ map: paint(32, 28, P => {
      P.rect(0, 0, 32, 28, '#5a9a3a'); P.rect(0, 23, 32, 5, '#4a8030'); P.rect(0, 0, 32, 2, '#4a8030');
      P.line(3, 6, 12, 9, '#2a4a1a', 2); P.line(28, 6, 19, 9, '#2a4a1a', 2);
      P.ell(8.5, 12, 4, 2.7, '#ffd23f'); P.ell(23.5, 12, 4, 2.7, '#ffd23f');
      P.rect(8, 10, 2, 4, '#c0201a'); P.rect(23, 10, 2, 4, '#c0201a');
      P.rect(5, 19, 22, 5, '#2a0a0a');
      for (const x of [6, 9, 12, 18, 21, 24]) P.rect(x, 19, 2, 2, '#f4efe6');
      P.rect(8, 22, 2, 2, '#f4efe6'); P.rect(22, 22, 2, 2, '#f4efe6');
    }) });
    add(head, B(4, 3.4, 3.2), faceMats(skin, face));
    add(head, C(0.45, 1.3, 4), skin, 0, -0.1, 2.2, Math.PI / 2, 0, 0);               // nariz
    const ea = Math.PI / 2 - 0.35;
    add(head, C(0.85, 3.2, 4), skin, -3.3, 0.7, -0.2, 0, 0, ea);                      // orejas
    add(head, C(0.85, 3.2, 4), skin, 3.3, 0.7, -0.2, 0, 0, -ea);
    add(head, Cy(1.55, 1.65, 0.8, 8), gold, 0, 2.1, 0);                              // corona
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2;
      add(head, C(0.3, 0.9, 4), gold, Math.sin(a) * 1.55, 2.9, Math.cos(a) * 1.55);
    }
    add(head, B(0.4, 0.4, 0.2), eye('#ff3b3b'), 0, 2.1, 1.65);
    add(head, B(0.3, 0.3, 0.2), eye('#4ff0ff'), -0.9, 2.1, 1.4);
    add(head, B(0.3, 0.3, 0.2), eye('#4ff0ff'), 0.9, 2.1, 1.4);
    return { shX: 3.2, shY: 3.7, shZ: z0 - 4, armMat: skin, armW: 0.9, handMat: skin, nailMat: M({ color: '#e8d8b8' }), handOpts: { claws: true } };
  },

  ogro({ body, head, z0 }) {
    const skin = M({ map: noise('#b08a5a', '#9a7848', '#c8a070') });
    const leather = M({ color: '#5a3a20' });
    add(body, B(8.4, 6.4, 3.4), skin, 0, 1.2, z0 - 4.4);
    add(body, B(1.0, 8.6, 0.25), leather, 0, 1.6, z0 - 2.6, 0, 0, 0.65);           // correa
    add(body, S(1.7, 6, 4), skin, -4.2, 3.9, z0 - 4.2);
    add(body, S(1.7, 6, 4), skin, 4.2, 3.9, z0 - 4.2);
    add(body, B(2.6, 1.4, 2), skin, 0, 4.9, z0 - 4);
    head.position.set(0, 6.6, z0 - 3.8);
    const face = M({ map: paint(32, 26, P => {
      P.rect(0, 0, 32, 26, '#b08a5a'); P.rect(0, 0, 32, 3, '#9a7848');
      P.rect(5, 8, 22, 3, '#3a2a1a');
      P.rect(8, 12, 4, 3, '#f4efe6'); P.rect(9, 13, 2, 2, '#141018');
      P.rect(20, 12, 4, 3, '#f4efe6'); P.rect(21, 13, 2, 2, '#141018');
      P.line(6, 2, 12, 12, '#7a3a2a');
      P.ell(6, 19, 2, 1.4, '#c07a5a'); P.ell(26, 19, 2, 1.4, '#c07a5a');
    }) });
    add(head, B(5, 4, 3.8), faceMats(skin, face));
    const jawFace = M({ map: paint(32, 10, P => {
      P.rect(0, 0, 32, 10, '#b08a5a'); P.rect(0, 0, 32, 2, '#3a1a10');
      for (let x = 3; x < 30; x += 4) P.rect(x, 2, 2, 2, '#f4efe6');
    }) });
    add(head, B(4.6, 1.5, 3.6), faceMats(skin, jawFace), 0, -2.4, 0.4);
    add(head, C(0.34, 1.3, 4), M({ color: '#f4efe6' }), -1.6, -1.2, 2.0);          // colmillos
    add(head, C(0.34, 1.3, 4), M({ color: '#f4efe6' }), 1.6, -1.2, 2.0);
    add(head, B(1.2, 1.1, 0.8), M({ color: '#9a7040' }), 0, -0.5, 2.2);
    add(head, S(0.7, 5, 4), skin, -2.7, 0, 0); add(head, S(0.7, 5, 4), skin, 2.7, 0, 0);
    add(head, Tor(0.3, 0.07, 4, 6), M({ color: '#e0b030' }), -2.9, -0.9, 0.2);
    return { shX: 4.2, shY: 3.9, shZ: z0 - 4.2, armMat: skin, armW: 1.3, handMat: skin, nailMat: M({ color: '#e8d8b8' }), handX: 4.6, handScale: 1.15 };
  },

  bruja({ body, head, z0 }) {
    const skin = M({ map: noise('#7aa05a', '#6a9048', '#8ab06a') });
    const robe = M({ map: noise('#2a1236', '#1a0a24', '#3a1a4a') });
    const hat = M({ map: noise('#3a1a4a', '#2a1236', '#4a2a5a', 8) });
    const hair = M({ map: noise('#c8c8d8', '#a8a8b8', '#e8e8f4', 8) });
    add(body, Cy(1.9, 3.6, 6.2, 6), robe, 0, 1.3, z0 - 4.2);
    add(body, B(1.2, 1, 1.2), skin, 0, 4.7, z0 - 3.9);
    head.position.set(0, 6.3, z0 - 3.6);
    const face = M({ map: paint(28, 32, P => {
      P.rect(0, 0, 28, 32, '#7aa05a'); P.rect(0, 0, 28, 4, '#5a8040');
      P.line(5, 10, 11, 11, '#2a3a1a'); P.line(23, 10, 17, 11, '#2a3a1a');
      P.ell(8, 13.5, 2.6, 1.8, '#ffd23f'); P.ell(20, 13.5, 2.6, 1.8, '#ffd23f');
      P.rect(8, 12, 1, 3, '#141018'); P.rect(20, 12, 1, 3, '#141018');
      P.line(4, 17, 7, 18, '#4a6a30'); P.line(24, 17, 21, 18, '#4a6a30');
      P.line(8, 25, 20, 24, '#2a0a14', 2); P.px(11, 26, '#f4efe6'); P.px(17, 26, '#f4efe6');
    }) });
    add(head, B(3.2, 3.8, 3), faceMats(skin, face));
    add(head, C(0.32, 1.8, 4), skin, 0, -0.5, 2.1, Math.PI / 2 + 0.45, 0, 0);       // narizota
    add(head, S(0.16, 4, 3), M({ color: '#3a5a20' }), 0.2, -0.75, 2.6);             // verruga
    add(head, B(0.7, 3.6, 2.6), hair, -1.9, -0.7, -0.3); add(head, B(0.7, 3.6, 2.6), hair, 1.9, -0.7, -0.3);
    add(head, B(3.4, 3.8, 0.6), hair, 0, -0.7, -1.7);
    add(head, Cy(3.1, 3.1, 0.2, 10), hat, 0, 2.0, 0);                                 // ala
    add(head, C(1.75, 3.4, 6), hat, 0, 3.8, -0.1, -0.1, 0, 0);                       // copa
    add(head, C(0.62, 1.7, 5), hat, 0.75, 5.75, -0.4, 0, 0, -0.95);                  // punta doblada
    add(head, Cy(1.6, 1.7, 0.45, 6), M({ color: '#a070ff' }), 0, 2.35, -0.05);
    add(head, B(0.6, 0.5, 0.12), M({ color: '#e0b030' }), 0, 2.35, 1.62);
    return { shX: 2.9, shY: 3.9, shZ: z0 - 4.2, armMat: robe, armW: 0.85, handMat: skin, nailMat: M({ color: '#2a1236' }), handOpts: { claws: true } };
  },

  liche({ body, head, z0, eye }) {
    const robe = M({ map: noise('#1e2a4a', '#10162a', '#2e4070') });
    const bone = M({ map: noise('#d8d0c0', '#c0b8a8', '#ece4d4', 8) });
    const iron = M({ color: '#8a8aa0' });
    add(body, B(6.8, 6.4, 3.2), robe, 0, 1.3, z0 - 4.4);
    add(body, Cy(3.2, 3.8, 1, 6), robe, 0, 4.4, z0 - 4.2);
    head.position.set(0, 6.6, z0 - 3.8);
    const hood = add(head, S(2.9, 6, 5), robe, 0, 0, -0.4);
    hood.scale.set(1, 1.15, 1);
    const skull = M({ map: paint(24, 28, P => {
      P.rect(0, 0, 24, 28, '#d8d0c0'); P.rect(0, 24, 24, 4, '#b8b0a0');
      P.ell(7, 11, 3.6, 4, '#0a0a12'); P.ell(17, 11, 3.6, 4, '#0a0a12');
      P.tri(12, 15, 10, 19, 14, 19, '#0a0a12');
      P.rect(5, 21, 14, 4, '#e8e0d0');
      for (const x of [7, 10, 13, 16]) P.rect(x, 21, 1, 4, '#0a0a12');
      P.line(3, 3, 6, 8, '#a8a090');
    }) });
    add(head, B(2.4, 2.8, 2.2), faceMats(bone, skull), 0, -0.3, 1.6);
    add(head, Tor(1.75, 0.38, 4, 8), robe, 0, -0.2, 2.35);                            // borde de la capucha
    add(head, B(0.4, 0.4, 0.1), eye('#4ff0ff'), -0.6, 0.05, 2.72);
    add(head, B(0.4, 0.4, 0.1), eye('#4ff0ff'), 0.6, 0.05, 2.72);
    add(head, Cy(1.95, 2.05, 0.5, 8), iron, 0, 2.8, -0.4);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7 - 0.5) * Math.PI * 1.4;
      add(head, C(0.28, 1.1, 4), iron, Math.sin(a) * 1.95, 3.5, -0.4 + Math.cos(a) * 1.95);
    }
    add(head, B(0.35, 0.35, 0.2), eye('#4ff0ff'), 0, 2.8, 1.6);
    return { shX: 3.5, shY: 3.9, shZ: z0 - 4.4, armMat: robe, armW: 1.0, handMat: bone, nailMat: eye('#4ff0ff'), handOpts: { claws: true, bony: true } };
  },

  hierro({ body, head, z0, eye }) {
    const metal = M({ map: noise('#7a7a8a', '#6a6a78', '#8a8a9a') });
    const dark = M({ color: '#4a4a58' });
    const ivory = M({ color: '#e8e0d0' });
    const chest = M({ map: paint(32, 26, P => {
      P.rect(0, 0, 32, 26, '#6a6a78'); P.rect(0, 0, 32, 2, '#8a8a9a');
      P.rect(10, 6, 4, 12, '#c0302a'); P.rect(18, 6, 4, 12, '#c0302a'); P.rect(10, 15, 12, 5, '#c0302a');
      P.rect(10, 6, 4, 3, '#d8d8e8'); P.rect(18, 6, 4, 3, '#d8d8e8');
      for (const [x, y] of [[2, 3], [29, 3], [2, 22], [29, 22]]) P.px(x, y, '#d8d8e8');
    }) });
    add(body, B(7.6, 6.4, 3.4), faceMats(metal, chest), 0, 1.3, z0 - 4.4);
    for (const sx of [-1, 1]) {
      const p = add(body, S(1.9, 6, 4), metal, sx * 3.9, 4.2, z0 - 4.2);
      p.scale.set(1.25, 0.8, 1.1);
      add(body, B(0.3, 0.3, 0.3), M({ color: '#d8d8e8' }), sx * 3.9, 5.0, z0 - 3.0);
    }
    add(body, B(2.4, 1.2, 2), dark, 0, 4.9, z0 - 4);
    head.position.set(0, 6.9, z0 - 3.8);
    const helm = M({ map: paint(32, 34, P => {
      P.rect(0, 0, 32, 34, '#7a7a8a'); P.rect(0, 0, 32, 3, '#aaaab8'); P.rect(15, 0, 2, 34, '#8a8a9a');
      P.rect(3, 12, 26, 5, '#141018');
      for (let x = 6; x <= 26; x += 3) P.rect(x, 24, 1, 3, '#141018');
      for (const [x, y] of [[3, 4], [28, 4], [3, 29], [28, 29], [3, 20], [28, 20]]) P.px(x, y, '#d8d8e8');
      P.rect(0, 31, 32, 3, '#4a4a58');
    }) });
    add(head, B(4.2, 4.6, 3.8), faceMats(metal, helm));
    add(head, B(3.2, 0.3, 0.1), eye('#ff9f1c'), 0, 0.55, 1.93);                       // visor encendido
    add(head, B(0.4, 0.6, 3.6), M({ color: '#aaaab8' }), 0, 2.5, 0);
    for (const sx of [-1, 1]) {
      add(head, C(0.55, 2.4, 5), ivory, sx * 2.9, 1.7, 0, 0, 0, -sx * 1.05);
      add(head, C(0.32, 1.4, 5), ivory, sx * 4.0, 3.2, 0, 0, 0, -sx * 0.2);
    }
    return { shX: 3.9, shY: 4.0, shZ: z0 - 4.2, armMat: metal, armW: 1.2, handMat: metal, nailMat: eye('#ff9f1c'), handScale: 1.1 };
  },

  dragon({ body, head, z0, eye }) {
    const scales = M({ map: noise('#b8302a', '#9a2420', '#d0402a') });
    const darkRed = M({ color: '#7a1a18' });
    const ivory = M({ color: '#e8dcc0' });
    const belly = M({ map: paint(32, 24, P => {
      P.rect(0, 0, 32, 24, '#b8302a'); P.rect(10, 0, 12, 24, '#e0a050');
      for (let y = 3; y < 24; y += 4) P.rect(10, y, 12, 1, '#b87a30');
    }) });
    add(body, B(8, 6, 3.6), faceMats(scales, belly), 0, 0.8, z0 - 4.8);
    // alas: membranas triangulares detrás de los hombros
    const wingMat = M({ map: noise('#5a1410', '#4a0e0a', '#7a1a18', 8), side: THREE.DoubleSide });
    for (const sx of [-1, 1]) {
      const g = new THREE.BufferGeometry();
      const v = [sx * 3.4, 4, z0 - 5.4, sx * 10, 10, z0 - 7, sx * 9, 2.5, z0 - 6.6,
                 sx * 3.4, 4, z0 - 5.4, sx * 9, 2.5, z0 - 6.6, sx * 5.2, 0.6, z0 - 6];
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0.5, 0], 2));
      g.computeVertexNormals();
      add(body, g, wingMat);
      add(body, B(0.25, 0.25, 7.6), darkRed, sx * 6.7, 7, z0 - 6.2, 0, 0, 0).lookAt(sx * 10, 10, z0 - 7);
    }
    const neck = add(body, B(2.8, 3.6, 2.4), faceMats(scales, belly), 0, 4.6, z0 - 4.2, -0.25, 0, 0);
    neck.castShadow = true;
    head.position.set(0, 7.2, z0 - 3.4);
    const face = M({ map: paint(32, 22, P => {
      P.rect(0, 0, 32, 22, '#b8302a');
      for (let y = 2; y < 22; y += 4) for (let x = (y % 8 ? 0 : 3); x < 32; x += 6) P.px(x, y, '#7a1a18');
      P.line(3, 9, 13, 12, '#5a0a08', 2); P.line(28, 9, 18, 12, '#5a0a08', 2);
    }) });
    add(head, B(4.4, 3, 3.4), faceMats(scales, face));
    const snout = M({ map: paint(24, 14, P => {
      P.rect(0, 0, 24, 14, '#c8402a'); P.rect(6, 4, 3, 2, '#3a0a08'); P.rect(15, 4, 3, 2, '#3a0a08');
      P.rect(0, 12, 24, 2, '#3a0a08');
    }) });
    add(head, B(3.0, 1.8, 2.6), faceMats(scales, snout), 0, -0.8, 2.6);
    add(head, B(2.8, 0.6, 2.4), darkRed, 0, -2.0, 2.4);
    for (let k = 0; k < 6; k++) add(head, C(0.13, 0.4, 4), ivory, -1.2 + k * 0.48, -1.85, 3.8, Math.PI, 0, 0);
    for (const sx of [-1, 1]) {
      add(head, B(0.85, 0.35, 0.12), eye('#ffd23f'), sx * 1.05, 0.35, 1.72, 0, 0, sx * 0.25);
      add(head, B(0.12, 0.35, 0.14), M({ color: '#141018' }), sx * 1.05, 0.35, 1.76);
      add(head, B(1.4, 0.35, 0.5), darkRed, sx * 1.1, 0.85, 1.55, 0, 0, sx * 0.3);
      add(head, C(0.55, 3.4, 5), ivory, sx * 1.6, 2.0, -1.1, -0.95, 0, -sx * 0.35);   // cuernos
      add(head, C(0.4, 1.6, 4), darkRed, sx * 2.6, -0.2, -0.6, 0, 0, -sx * 1.9);      // aletas
    }
    return { shX: 4.2, shY: 3.6, shZ: z0 - 4.6, armMat: scales, armW: 1.3, handMat: scales, nailMat: ivory, handOpts: { claws: true }, handX: 4.6, handScale: 1.15 };
  },

  arana({ body, head, z0, eye }) {
    const chit = M({ map: noise('#2a2236', '#1a1424', '#3e3250') });
    const red = M({ color: '#a01828' });
    add(body, S(3.6, 7, 5), chit, 0, 1.6, z0 - 5.4).scale.set(1.2, 0.95, 1);           // abdomen
    add(body, B(1.4, 1.4, 0.3), red, 0, 2.6, z0 - 2.3, 0.3, 0, Math.PI / 4);              // marca roja
    add(body, S(2.1, 6, 4), chit, 0, 3.2, z0 - 3.0);                                     // tórax
    head.position.set(0, 4.9, z0 - 2.4);
    add(head, S(1.9, 6, 5), chit, 0, 0, 0).scale.set(1.15, 0.95, 1);
    for (const [x, y, s] of [[-0.6, 0.55, 0.34], [0.6, 0.55, 0.34], [-1.15, 0.2, 0.24], [1.15, 0.2, 0.24], [-0.35, 1.05, 0.2], [0.35, 1.05, 0.2], [-0.9, 0.95, 0.16], [0.9, 0.95, 0.16]])
      add(head, S(s, 5, 4), eye('#ff3b3b'), x, y, 1.65);
    for (const sx of [-1, 1]) add(head, C(0.3, 1.4, 4), M({ color: '#141018' }), sx * 0.45, -1.2, 1.4, Math.PI - 0.3, 0, sx * 0.2);   // quelíceros
    // patas traseras arqueadas
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) {
      const up = add(body, B(0.5, 4.2, 0.5), chit, sx * (3.8 + k * 0.4), 3.3, z0 - 4.6 + k * 0.6, 0.2, 0, -sx * 0.9);
      add(body, B(0.45, 3.6, 0.45), chit, sx * (5.6 + k * 0.4), 2.2, z0 - 4.2 + k * 0.6, 0, 0, sx * 0.35);
      up.castShadow = true;
    }
    return { shX: 2.0, shY: 3.4, shZ: z0 - 3.2, armMat: chit, armW: 0.6, handMat: chit, nailMat: red, handOpts: { claws: true, bony: true } };
  },

  miconido({ body, head, z0, eye }) {
    const stem = M({ map: noise('#e8dcc0', '#c8bca0', '#fff4dc') });
    const cap = M({ map: paint(16, 16, P => { P.rect(0, 0, 16, 16, '#7a3aa0'); for (let k = 0; k < 10; k++) P.rect(rnd() * 14, rnd() * 14, 2, 2, '#e0f0a0'); }) });
    add(body, Cy(2.6, 3.4, 6, 7), stem, 0, 1.2, z0 - 4.4);
    for (const sx of [-1, 1]) add(body, S(1.3, 6, 4), M({ color: '#c070e0', emissive: '#401060' }), sx * 3.2, 0.5, z0 - 3.2);
    head.position.set(0, 5.3, z0 - 4.0);
    const face = M({ map: paint(24, 16, P => {
      P.rect(0, 0, 24, 16, '#e8dcc0'); P.ell(7, 6, 2.5, 3, '#141018'); P.ell(17, 6, 2.5, 3, '#141018');
      P.px(7, 5, '#c0ff60'); P.px(17, 5, '#c0ff60'); P.rect(9, 12, 6, 2, '#5a3a2a');
    }) });
    add(head, B(3.2, 2.2, 2.6), faceMats(stem, face), 0, 0, 1.2);
    add(head, facet(new THREE.SphereGeometry(4.4, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2)), cap, 0, 1.0, 0).scale.set(1, 0.72, 1);
    add(head, Cy(4.35, 4.35, 0.25, 9), M({ color: '#e0c8f0' }), 0, 1.0, 0);
    for (let k = 0; k < 5; k++) add(head, C(0.2, 0.9, 4), M({ color: '#c0ff60', emissive: '#4a8020' }), Math.cos(k * 1.2) * 2.6, 3.5, Math.sin(k * 1.2) * 2.2 - 0.4);
    return { shX: 2.6, shY: 3.4, shZ: z0 - 4.2, armMat: stem, armW: 0.9, handMat: stem, nailMat: M({ color: '#7a3aa0' }) };
  },

  harpia({ body, head, z0, eye }) {
    const feather = M({ map: noise('#5a6a8a', '#3e4a66', '#8a9ab8') });
    const skin = M({ map: noise('#d8b898', '#c0a080', '#e8c8a8') });
    const gold = M({ color: '#e0b030' });
    add(body, B(4.6, 5.6, 2.8), feather, 0, 1.6, z0 - 4.4);
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++)                                 // alas abiertas
      add(body, B(4.4 - k * 0.6, 0.35, 1.2), feather, sx * (4.4 + k * 0.5), 5.4 - k * 1.2, z0 - 5.2, 0, 0, sx * (0.5 + k * 0.08));
    head.position.set(0, 5.9, z0 - 3.8);
    const face = M({ map: paint(24, 28, P => {
      P.rect(0, 0, 24, 28, '#d8b898'); P.rect(0, 0, 24, 6, '#3e4a66');
      P.ell(7, 12, 3, 2.2, '#ffd23f'); P.ell(17, 12, 3, 2.2, '#ffd23f'); P.rect(6, 11, 2, 3, '#141018'); P.rect(16, 11, 2, 3, '#141018');
      P.line(3, 8, 10, 10, '#3e4a66', 2); P.line(21, 8, 14, 10, '#3e4a66', 2);
    }) });
    add(head, B(2.8, 3.2, 2.6), faceMats(skin, face));
    add(head, C(0.5, 1.6, 4), gold, 0, -0.6, 1.9, Math.PI / 2 + 0.6, 0, 0);               // pico
    for (let k = 0; k < 6; k++) add(head, C(0.4, 2.4, 4), feather, (k - 2.5) * 0.55, 2.0, -0.6, -0.4, 0, (k - 2.5) * -0.2);   // cresta
    return { shX: 2.4, shY: 3.6, shZ: z0 - 4.2, armMat: feather, armW: 0.7, handMat: M({ color: '#c8a050' }), nailMat: M({ color: '#141018' }), handOpts: { claws: true, bony: true } };
  },

  kobold({ body, head, z0, eye }) {
    const scale = M({ map: noise('#c06a2a', '#a05620', '#d8803a') });
    const leather = M({ color: '#4a3020' });
    add(body, B(4.8, 4.8, 2.6), M({ map: noise('#6a4a2a', '#4e361e', '#86603a') }), 0, 0.9, z0 - 4.0);
    add(body, B(5.0, 0.5, 2.7), leather, 0, 1.2, z0 - 4.0);
    for (let k = 0; k < 4; k++) {                                                          // cinturón de bombas
      add(body, S(0.42, 6, 4), M({ color: '#2a2433' }), -1.5 + k, 1.2, z0 - 2.55);
      add(body, B(0.08, 0.25, 0.08), M({ color: '#ffb030', emissive: '#ff6a20' }), -1.5 + k, 1.7, z0 - 2.55);
    }
    head.position.set(0, 4.4, z0 - 3.6);
    const face = M({ map: paint(28, 20, P => {
      P.rect(0, 0, 28, 20, '#c06a2a'); P.rect(2, 4, 24, 6, '#3a2a1a');
      P.ell(8, 7, 3, 3, '#c8e8ff'); P.ell(20, 7, 3, 3, '#c8e8ff'); P.rect(7, 6, 2, 2, '#141018'); P.rect(19, 6, 2, 2, '#141018');
      P.rect(6, 15, 16, 2, '#3a0a0a'); for (const x of [7, 11, 16, 20]) P.px(x, 15, '#f4efe6');
    }) });
    add(head, B(3.2, 2.4, 2.4), faceMats(scale, face));
    add(head, B(2.0, 1.2, 1.8), scale, 0, -0.5, 1.8);                                      // hocico
    for (const sx of [-1, 1]) add(head, C(0.4, 1.6, 4), M({ color: '#e8d8b8' }), sx * 1.1, 1.7, -0.3, -0.5, 0, sx * -0.35);
    return { shX: 2.6, shY: 2.8, shZ: z0 - 3.8, armMat: scale, armW: 0.75, handMat: scale, nailMat: M({ color: '#e8d8b8' }), handOpts: { claws: true }, handX: 3.6, handScale: 0.85 };
  },

  reina({ body, head, z0, eye }) {
    const ice = M({ map: noise('#a8d8f0', '#80b8e0', '#e0f4ff'), emissive: '#103048' });
    const robe = M({ map: noise('#e8f0ff', '#c0d0e8', '#ffffff') });
    const skin = M({ color: '#c8dcf0' });
    add(body, Cy(2.2, 3.8, 6.4, 6), robe, 0, 1.3, z0 - 4.3);
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++)                                // hombreras de hielo
      add(body, C(0.5, 2.4 - k * 0.4, 4), ice, sx * (2.4 + k * 0.6), 4.8 + k * 0.2, z0 - 4.0, 0, 0, sx * -0.4);
    add(body, B(1.1, 1, 1.1), skin, 0, 4.7, z0 - 3.9);
    head.position.set(0, 6.3, z0 - 3.6);
    const face = M({ map: paint(24, 30, P => {
      P.rect(0, 0, 24, 30, '#c8dcf0'); P.rect(0, 0, 24, 4, '#e8f4ff');
      P.ell(7, 13, 2.8, 1.6, '#4ff0ff'); P.ell(17, 13, 2.8, 1.6, '#4ff0ff'); P.px(7, 13, '#ffffff'); P.px(17, 13, '#ffffff');
      P.line(4, 10, 10, 10, '#6a8aa8'); P.line(20, 10, 14, 10, '#6a8aa8');
      P.rect(9, 23, 6, 1, '#4a5a9a');
    }) });
    add(head, B(2.8, 3.4, 2.6), faceMats(skin, face));
    add(head, B(3.4, 3.8, 0.6), M({ color: '#f0f8ff' }), 0, -0.6, -1.5);
    for (let k = 0; k < 7; k++) {                                                          // corona de carámbanos
      const a = (k / 6 - 0.5) * 1.8;
      add(head, C(0.32, 1.6 + (k === 3 ? 1.2 : Math.abs(k - 3) === 1 ? 0.5 : 0), 4), ice, Math.sin(a) * 1.5, 2.6 + (k === 3 ? 0.6 : 0), Math.cos(a) * 0.8 - 0.2);
    }
    add(head, B(0.4, 0.4, 0.2), eye('#4ff0ff'), 0, 2.0, 0.9);
    return { shX: 2.6, shY: 3.9, shZ: z0 - 4.2, armMat: robe, armW: 0.8, handMat: skin, nailMat: ice, handOpts: { claws: true, bony: true } };
  },

  mimico({ body, head, z0, eye }) {
    const wood = M({ map: noise('#7a4a2a', '#5a361e', '#9a6038') });
    const gold = M({ color: '#e0b030' });
    const tongue = M({ color: '#c0305a' });
    add(body, B(6.6, 4.2, 4.2), wood, 0, 0.4, z0 - 4.2);
    for (const x of [-2.2, 2.2]) add(body, B(0.5, 4.3, 4.3), gold, x, 0.4, z0 - 4.2);
    head.position.set(0, 2.6, z0 - 6.2);                                                    // la tapa es la cabeza
    const lidFront = M({ map: paint(32, 12, P => {
      P.rect(0, 0, 32, 12, '#7a4a2a'); P.ell(10, 6, 3, 3, '#ffd23f'); P.ell(22, 6, 3, 3, '#ffd23f'); P.rect(9, 4, 2, 4, '#141018'); P.rect(21, 4, 2, 4, '#141018');
    }) });
    add(head, B(6.8, 1.6, 4.4), faceMats(wood, lidFront), 0, 1.1, 2.1, -0.55, 0, 0);
    for (let k = 0; k < 9; k++) {                                                          // dientes
      add(head, C(0.28, 0.9, 4), M({ color: '#f4efe6' }), -2.8 + k * 0.7, 0.05, 3.9, Math.PI - 0.3, 0, 0);
      add(body, C(0.28, 0.8, 4), M({ color: '#f4efe6' }), -2.8 + k * 0.7, 2.75, z0 - 2.2);
    }
    add(body, B(1.6, 0.4, 3.0), tongue, 0, 2.6, z0 - 1.6, 0.25, 0, 0);
    add(body, B(0.8, 0.9, 0.2), gold, 0, 1.6, z0 - 2.05);
    return { shX: 3.0, shY: 1.6, shZ: z0 - 3.4, armMat: tongue, armW: 0.7, handMat: tongue, nailMat: M({ color: '#f4efe6' }), handOpts: { claws: true } };
  },

  nigromante({ body, head, z0, eye }) {
    const robe = M({ map: noise('#2a1a2a', '#1a0e1a', '#3e2a3e') });
    const bone = M({ map: noise('#e8e0d0', '#c8c0b0', '#f8f0e0', 8) });
    const green = M({ color: '#60ff90', emissive: '#30c060', emissiveIntensity: 0.8 });
    add(body, B(6.4, 6.2, 3.2), robe, 0, 1.3, z0 - 4.4);
    for (let k = 0; k < 7; k++) add(body, B(0.55, 0.55, 0.55), bone, -2.4 + k * 0.8, 4.1 + Math.sin(k) * 0.15, z0 - 2.9);   // collar de cráneos
    head.position.set(0, 6.6, z0 - 3.8);
    add(head, C(2.6, 4.6, 6), robe, 0, 0.8, -0.3);
    const face = M({ map: paint(20, 24, P => {
      P.rect(0, 0, 20, 24, '#1a0e1a'); P.ell(6, 10, 2.2, 2.2, '#60ff90'); P.ell(14, 10, 2.2, 2.2, '#60ff90'); P.rect(6, 18, 8, 1, '#60ff90');
    }) });
    add(head, B(2.4, 2.8, 1.0), faceMats(robe, face), 0, -0.1, 1.5);
    add(head, B(0.4, 0.4, 0.1), eye('#60ff90'), -0.6, 0.1, 2.05); add(head, B(0.4, 0.4, 0.1), eye('#60ff90'), 0.6, 0.1, 2.05);
    // báculo con calavera
    add(body, Cy(0.15, 0.15, 9, 5), M({ color: '#3a2a1a' }), 4.2, 3.4, z0 - 3.2, 0, 0, -0.1);
    add(body, B(0.9, 0.9, 0.9), bone, 4.65, 8.0, z0 - 3.2);
    add(body, S(0.35, 5, 4), green, 4.65, 8.8, z0 - 3.2);
    return { shX: 3.2, shY: 3.9, shZ: z0 - 4.4, armMat: robe, armW: 0.9, handMat: bone, nailMat: green, handOpts: { claws: true, bony: true } };
  },

  titan({ body, head, z0, eye }) {
    const stone = M({ map: noise('#8a8478', '#6a6458', '#a8a294') });
    const moss = M({ map: noise('#4a7a3a', '#3a6a2a', '#6a9a4a', 8) });
    const rune = M({ color: '#ffb030', emissive: '#ff8a10', emissiveIntensity: 0.9 });
    add(body, B(10, 7.4, 4.4), stone, 0, 1.4, z0 - 5.4);
    add(body, B(10.2, 1.2, 4.5), moss, 0, 5.0, z0 - 5.4);
    for (const sx of [-1, 1]) add(body, B(3.4, 3.2, 3.4), stone, sx * 5.6, 4.2, z0 - 5.0, 0.2, 0, sx * 0.2);
    add(body, B(0.6, 3.2, 0.2), rune, 0, 2.2, z0 - 3.15); add(body, B(2.4, 0.6, 0.2), rune, 0, 3.0, z0 - 3.15);
    head.position.set(0, 7.6, z0 - 4.6);
    const face = M({ map: paint(32, 24, P => {
      P.rect(0, 0, 32, 24, '#8a8478'); P.rect(0, 0, 32, 4, '#4a7a3a');
      P.rect(5, 9, 8, 3, '#ffb030'); P.rect(19, 9, 8, 3, '#ffb030'); P.rect(2, 7, 12, 2, '#5a5448'); P.rect(18, 7, 12, 2, '#5a5448');
      P.rect(8, 17, 16, 3, '#3a3428'); P.line(14, 2, 18, 22, '#6a6458');
    }) });
    add(head, B(5.0, 3.8, 3.6), faceMats(stone, face));
    add(head, B(0.5, 0.4, 0.1), eye('#ffb030'), -1.4, 0.1, 1.82); add(head, B(0.5, 0.4, 0.1), eye('#ffb030'), 1.4, 0.1, 1.82);
    return { shX: 5.2, shY: 4.2, shZ: z0 - 5.0, armMat: stone, armW: 1.6, handMat: stone, nailMat: moss, handX: 4.9, handScale: 1.3 };
  },

  verdugo({ body, head, z0, eye }) {
    const skin = M({ map: noise('#c8987a', '#b08068', '#d8a88a') });
    const hood = M({ map: noise('#1a1418', '#100c10', '#2a2228', 8) });
    const leather = M({ color: '#3a2a1a' });
    add(body, B(7.6, 6.4, 3.4), skin, 0, 1.2, z0 - 4.4);
    add(body, B(7.8, 2.6, 3.5), leather, 0, -0.6, z0 - 4.4);
    add(body, B(0.9, 8, 0.3), leather, 0, 1.8, z0 - 2.65, 0, 0, -0.6);
    head.position.set(0, 6.4, z0 - 3.8);
    const face = M({ map: paint(24, 28, P => {
      P.rect(0, 0, 24, 28, '#1a1418'); P.ell(7, 12, 2.6, 2, '#0a0608'); P.ell(17, 12, 2.6, 2, '#0a0608');
      P.rect(6, 12, 2, 1, '#ff3b3b'); P.rect(16, 12, 2, 1, '#ff3b3b'); P.rect(4, 22, 16, 6, '#c8987a');
    }) });
    add(head, B(3.4, 3.8, 3.0), faceMats(hood, face));
    add(head, C(1.9, 2.4, 4), hood, 0, 2.9, -0.2, 0, Math.PI / 4, 0);
    // hacha enorme al hombro
    add(body, Cy(0.2, 0.2, 9, 5), M({ color: '#5a3a20' }), -4.4, 4.0, z0 - 3.6, 0, 0, 0.5);
    add(body, B(3.0, 2.4, 0.25), M({ color: '#b8b8c8', emissive: '#202028' }), -6.2, 7.0, z0 - 3.6, 0, 0, 0.5);
    return { shX: 3.9, shY: 3.9, shZ: z0 - 4.3, armMat: skin, armW: 1.2, handMat: skin, nailMat: leather, handX: 4.4, handScale: 1.1 };
  },

  vacio({ body, head, z0, eye }) {
    const flesh = M({ map: noise('#5a2a6a', '#3e1a4e', '#7a3a8a') });
    head.position.set(0, 4.8, z0 - 4.4);
    add(head, S(3.8, 8, 6), flesh);
    const iris = M({ map: paint(24, 24, P => {
      P.rect(0, 0, 24, 24, '#f4efe6'); P.ell(12, 12, 8, 8, '#c03aff'); P.ell(12, 12, 4, 6.5, '#141018'); P.rect(8, 7, 2, 2, '#ffffff');
    }), emissive: '#301040' });
    add(head, Cy(2.4, 2.4, 0.6, 12), [flesh, iris, flesh], 0, 0, 3.4, Math.PI / 2, 0, 0);
    add(head, Tor(2.5, 0.35, 4, 12), flesh, 0, 0, 3.5);
    // tallos con ojitos
    for (let k = 0; k < 8; k++) {
      const a = (k / 7 - 0.5) * 2.6, x = Math.sin(a) * 3.0, y = 2.2 + Math.cos(a) * 1.2;
      add(head, Cy(0.18, 0.25, 2.6, 5), flesh, x * 1.1, y + 1.4, -0.3, 0, 0, -a * 0.6);
      add(head, S(0.42, 5, 4), M({ color: '#f4efe6' }), x * 1.1 + Math.sin(a) * 1.3, y + 2.6, -0.3);
      add(head, B(0.22, 0.22, 0.1), eye('#c03aff'), x * 1.1 + Math.sin(a) * 1.3, y + 2.6, 0.12);
    }
    add(body, Cy(1.2, 2.0, 3, 6), flesh, 0, 1.0, z0 - 4.4);
    return { shX: 2.6, shY: 3.0, shZ: z0 - 4.2, armMat: flesh, armW: 0.7, handMat: flesh, nailMat: M({ color: '#c03aff' }), handOpts: { claws: true, bony: true } };
  },

  kraken({ body, head, z0, eye }) {
    const skin = M({ map: noise('#2a7a7a', '#1a5a5a', '#3a9a90') });
    const sucker = M({ color: '#e0a0b0' });
    head.position.set(0, 5.6, z0 - 5.2);
    add(head, S(4.4, 8, 6), skin).scale.set(1, 1.45, 1);
    for (const sx of [-1, 1]) {
      add(head, S(0.9, 6, 4), M({ color: '#ffd23f' }), sx * 2.0, -1.4, 3.7);
      add(head, B(0.3, 1.0, 0.2), M({ color: '#141018' }), sx * 2.0, -1.4, 4.55);
      add(head, B(0.4, 0.2, 0.1), eye('#ffd23f'), sx * 2.0, -0.6, 4.4);
    }
    for (let k = 0; k < 6; k++) {                                                          // tentáculos sobre la mesa de fondo
      const x = -6.5 + k * 2.6, up = k === 0 || k === 5;
      for (let s = 0; s < 4; s++) add(body, S(0.9 - s * 0.15, 6, 4), skin, x + Math.sin(s + k) * 0.5, 0.6 + s * (up ? 1.4 : 0.7), z0 - 2.6 + (up ? 0 : s * 0.25));
      add(body, S(0.25, 4, 3), sucker, x, 0.9, z0 - 1.9);
    }
    return { shX: 3.6, shY: 2.4, shZ: z0 - 4.4, armMat: skin, armW: 1.1, handMat: skin, nailMat: sucker, handOpts: { claws: true }, handX: 4.6, handScale: 1.15 };
  },

  demonio({ body, head, z0, eye }) {
    const skin = M({ map: noise('#3a1a1a', '#260e0e', '#5a2a22') });
    const lava = M({ color: '#ff6a10', emissive: '#ff4a00', emissiveIntensity: 0.9 });
    const horn = M({ color: '#1a1014' });
    add(body, B(9, 6.8, 3.8), skin, 0, 1.2, z0 - 4.8);
    for (let k = 0; k < 6; k++) add(body, B(0.25, 2.4, 0.2), lava, -3 + k * 1.2, 1.6 + (k % 2) * 0.8, z0 - 2.85, 0, 0, (k % 2 ? 0.4 : -0.4));   // grietas de lava
    for (const sx of [-1, 1]) {
      add(body, S(2.0, 6, 4), skin, sx * 4.6, 4.3, z0 - 4.6);
      add(body, C(1.6, 7, 3), M({ color: '#5a1a1a', side: THREE.DoubleSide }), sx * 6.4, 7.6, z0 - 6.4, 0.3, 0, sx * -0.9).scale.set(1, 1, 0.2);   // alas
    }
    head.position.set(0, 7.0, z0 - 4.0);
    const face = M({ map: paint(32, 28, P => {
      P.rect(0, 0, 32, 28, '#3a1a1a'); P.line(3, 8, 13, 12, '#141018', 2); P.line(29, 8, 19, 12, '#141018', 2);
      P.ell(9, 13, 3, 2, '#ffb030'); P.ell(23, 13, 3, 2, '#ffb030');
      P.rect(6, 20, 20, 5, '#ff6a10'); for (let x = 7; x < 26; x += 3) P.rect(x, 20, 2, 2, '#f4efe6');
    }) });
    add(head, B(4.6, 4.0, 3.6), faceMats(skin, face));
    for (const sx of [-1, 1]) {
      add(head, C(0.7, 3.0, 5), horn, sx * 2.6, 2.2, -0.2, 0, 0, -sx * 0.8);
      add(head, C(0.45, 2.0, 5), horn, sx * 3.6, 3.9, -0.2, 0, 0, -sx * 0.1);
      add(head, B(0.5, 0.35, 0.1), eye('#ffb030'), sx * 1.15, 0.45, 1.82);
    }
    return { shX: 4.6, shY: 4.0, shZ: z0 - 4.6, armMat: skin, armW: 1.35, handMat: skin, nailMat: lava, handOpts: { claws: true }, handX: 4.7, handScale: 1.2 };
  },
};
export const abyssRoster = [['polilla', 'Polilla de Nácar', [1, 3], 'polvoLunar', 'Polvo lunar', 'Los dados que acaban junto al jefe, en la mitad lejana, pierden 2 de daño. Apunta cerca de ti.', 0.92, '#acefdd'], ['cangrejo', 'Tenazas de Coral', [2, 4], 'tenazas', 'Tenazas', 'Cada dado que termina en las franjas laterales pierde 3 de daño. Busca el centro.', 0.95, '#ff9481'], ['buho', 'Búho del Umbral', [3, 5], 'vigilia', 'Vigilia', 'Resta 5 al daño del dado más alto si no está sobre una runa.', 1, '#fdd795'], ['faraon', 'Faraona de Sal', [4, 6], 'sal', 'Sal', 'Cada dado que acaba solo en su columna pierde 4 de daño. Agrúpalos en la misma columna.', 1, '#7ff3ec'], ['reloj', 'Custodio del Tiempo', [5, 7], 'compas', 'Compás', 'En las tiradas pares, los dados que no tocan una pared pierden 5 de daño.', 1, '#d4a0ff'], ['eclipse', 'Sol Devorado', null, 'penumbra', 'Penumbra', 'La sombra alterna entre izquierda y derecha en cada tirada. Los dados en la mitad oscura hacen la mitad de daño. Empieza a la izquierda.', 1, '#ffba5d']];
for (const [id, name, piso, trap, label, desc, hp, gem] of abyssRoster) {
  TRAPS[trap] = {
    name: label,
    desc
  };
  BOSSES.push({
    id,
    name,
    ...(piso ? {
      piso
    } : {
      final: 1
    }),
    hp,
    traps: [trap]
  });
  SPECS[id] = ({
    body,
    head,
    z0,
    eye
  }) => carveGuardian(id, body, head, z0, eye, gem);
}
function carveGuardian(id, body, h, z, eye, gem) {
  const color = c => M({
      color: c
    }),
    ink = color('#1c172c'),
    dusk = color('#362746'),
    gold = color('#d69b4f'),
    light = color('#ffe4a5'),
    bone = color('#fff1cb'),
    jade = color('#248994'),
    coral = color('#d54b48'),
    plum = color('#7b509e'),
    sea = color('#15515c'),
    shine = eye(gem);
  let skin = {
    polilla: sea,
    cangrejo: coral,
    buho: dusk,
    faraon: jade,
    reloj: plum,
    eclipse: ink
  }[id];
  const cube = (m, x, y, d, w, l, b, rot = 0, parent = h) => add(parent, B(w, l, b), m, x, y, d, 0, 0, rot);
  const orb = (m, x, y, d, r, s = 1, parent = h) => add(parent, S(r, 9, 6), m, x, y, d).scale.set(1, s, 1);
  const spike = (m, x, y, d, r, l, rot = 0, parent = h) => add(parent, C(r, l, 5), m, x, y, d, 0, 0, rot);
  const ring = (m, x, y, d, r, b = 0.12) => add(h, Tor(r, b, 4, 16), m, x, y, d);
  const coin = (m, x, y, d, r, depth = 0.25) => add(h, Cy(r, r, depth, 16), m, x, y, d, Math.PI / 2);
  const gemAt = (m, x, y, d, s, parent = h) => cube(m, x, y, d, s, s, 0.24, Math.PI / 4, parent);
  const sides = fn => [-1, 1].forEach(fn);
  h.position.set(0, 6, z - 3.65);
  add(body, Cy(2.75, 3.8, 5.6, 8), skin, 0, 1.35, z - 4.5);
  add(body, Cy(2.98, 3.16, 0.55, 8), gold, 0, 3.47, z - 4.5);
  gemAt(gold, 0, 2.55, z - 1.33, 1.15, body);
  gemAt(shine, 0, 2.55, z - 1.13, 0.64, body);
  sides(s => {
    orb(skin, s * 3.18, 3.59, z - 4, 1.08, 0.96, body);
    cube(gold, s * 1.73, 3.08, z - 1.8, 2.5, 0.27, 0.28, s * 0.38, body);
  });
  if (id === 'polilla') {
    sides(s => {
      for (let j = 0; j < 2; j++) {
        const wing = new THREE.Group();
        body.add(wing);
        wing.position.set(s * 2.12, 4.83, z - 5);
        wing.rotation.z = s * (j ? -0.91 : 0.73);
        const radius = j ? 2 : 2.45;
        const patch = (m, x, y, t, a, b) => add(wing, S(1, 8, 5), m, s * x, y, t).scale.set(a, b, 0.36);
        patch(ink, radius, 0, 0, radius + 0.3, 1.9);
        patch(j ? plum : jade, radius, 0, 0.23, radius, 1.61);
        patch(bone, radius + 0.56, 0, 0.44, 0.94, 0.94);
        patch(dusk, radius + 0.56, 0, 0.56, 0.65, 0.65);
        patch(shine, radius + 0.56, 0, 0.7, 0.28, 0.28);
        wing.userData.beat = s;
      }
    });
    orb(sea, 0, 0, 0, 2, 1.02);
    sides(s => {
      orb(ink, s * 1.08, 0.15, 1.39, 0.73, 1.3);
      orb(shine, s * 1.1, 0.28, 1.94, 0.33, 1.5);
      cube(gold, s * 1.13, 2, 0, 0.14, 2.26, 0.17, -s * 0.59);
      orb(shine, s * 1.8, 2.94, 0, 0.26);
      spike(bone, s * 0.79, -1.38, 1.14, 0.47, 1.47, Math.PI - s * 0.4);
    });
    gemAt(light, 0, 1.14, 1.7, 0.55);
  } else if (id === 'cangrejo') {
    h.position.y = 4.92;
    add(h, S(1, 10, 6), coral).scale.set(3.65, 1.93, 2.23);
    cube(ink, 0, -0.51, 2.1, 2.48, 0.51, 0.25);
    sides(s => {
      cube(coral, s * 1.43, 1.8, 0.4, 0.57, 2.07, 0.65, -s * 0.3);
      orb(ink, s * 1.7, 2.71, 0.55, 0.86);
      orb(light, s * 1.7, 2.74, 0.93, 0.66);
      orb(ink, s * 1.63, 2.69, 1.46, 0.34, 1.35);
      for (let j = 0; j < 3; j++) spike(j === 0 ? light : coral, s * (2.26 + j * 0.61), 1.31 - j * 0.55, 0.11, 0.42, 1.68, -s * (0.64 + j * 0.4));
      orb(coral, s * 5.1, 1.05, -0.33, 1.28, 1.22);
      cube(coral, s * 4.15, 0.04, -0.45, 2.37, 0.76, 0.95, s * 0.47);
      spike(coral, s * 5.86, 2.42, -0.47, 0.78, 2.7, s * 0.14);
      spike(light, s * 4.7, 2.35, -0.33, 0.5, 1.95, s * 0.11);
      spike(bone, s * 0.87, -0.48, 2.36, 0.19, 0.65, Math.PI);
    });
  } else if (id === 'buho') {
    orb(dusk, 0, 0, 0, 2.68, 1.02);
    sides(s => {
      spike(dusk, s * 2.1, 1.9, 0, 0.93, 2.84, -s * 0.53);
      coin(bone, s * 1.21, 0.07, 1.91, 1.47);
      ring(gold, s * 1.21, 0.07, 2.08, 1.23, 0.19);
      coin(ink, s * 1.21, 0.07, 2.22, 1);
      coin(shine, s * 1.21, 0.07, 2.37, 0.7);
      coin(ink, s * 1.21, 0.07, 2.52, 0.39);
      cube(dusk, s * 1.31, 1.15, 2.63, 3.23, 0.54, 0.4, s * 0.31);
      for (let j = 0; j < 4; j++) spike(j % 2 ? plum : dusk, s * (3.37 + j * 0.62), 3.72 - j * 0.28, z - 4, 0.79, 4.14, Math.PI + s * 0.37, body);
    });
    spike(gold, 0, -0.76, 2.44, 0.63, 1.78, Math.PI);
  } else if (id === 'faraon') {
    cube(ink, 0, 0, 0, 3.55, 4.04, 3.16);
    cube(gold, 0, 1.99, 0, 4.87, 1, 3.4);
    coin(gold, 0, 2.67, 0.22, 1.04);
    coin(shine, 0, 2.67, 0.38, 0.73);
    sides(s => {
      for (let j = 0; j < 9; j++) cube(j % 2 ? gold : sea, s * (2.07 + 0.065 * j), 1.55 - j * 0.49, 0.18, 1.1, 0.5, 2.87);
      cube(shine, s * 0.84, 0.29, 1.64, 1.05, 0.23, 0.24, s * 0.17);
      cube(gold, s * 0.97, 0.76, 1.65, 1.37, 0.17, 0.28, s * 0.16);
      cube(jade, s * 0.96, -0.2, 1.66, 0.17, 0.72, 0.23);
    });
    gemAt(gold, 0, 1.44, 1.81, 0.71);
    gemAt(shine, 0, 1.44, 1.99, 0.38);
    for (let j = 0; j < 5; j++) cube(j % 2 ? jade : gold, 0, -1.49 - j * 0.34, 1.62, 0.78 - j * 0.08, 0.33, 0.77);
  } else if (id === 'reloj') {
    coin(dusk, 0, 0, 0, 2.89, 2.1);
    coin(light, 0, 0, 1.11, 2.53);
    ring(gold, 0, 0, 1.31, 2.63, 0.26);
    for (let j = 0; j < 12; j++) {
      let a = j * Math.PI / 6;
      cube(gold, Math.sin(a) * 2.98, Math.cos(a) * 2.98, 0, 0.67, 0.73, 1.04, -a);
      cube(ink, Math.sin(a) * 2.09, Math.cos(a) * 2.09, 1.34, 0.18, j % 3 ? 0.4 : 0.75, 0.12, -a);
    }
    const pivot = new THREE.Group();
    h.add(pivot);
    pivot.userData.clock = true;
    cube(plum, 0, 0.79, 1.69, 0.21, 2.3, 0.15, 0, pivot);
    cube(ink, 0.64, 0.26, 1.55, 1.72, 0.25, 0.22, 0.44);
    orb(shine, 0, 0, 1.85, 0.36);
    sides(s => {
      cube(ink, s * 0.87, -0.62, 1.35, 0.79, 0.46, 0.18, s * 0.33);
      gemAt(shine, s * 0.87, -0.63, 1.5, 0.23);
    });
  } else {
    h.position.y = 5.71;
    coin(ink, 0, 0, 0, 3.06, 1.77);
    ring(shine, 0, 0, 0.61, 3.09, 0.18);
    const rays = new THREE.Group();
    h.add(rays);
    rays.userData.sun = true;
    for (let j = 0; j < 18; j++) {
      let a = j * Math.PI / 9;
      spike(j % 2 ? gold : coral, Math.sin(a) * 3.72, Math.cos(a) * 3.72, -0.14, 0.42, j % 2 ? 2 : 1.17, -a, rays);
    }
    add(h, S(1, 8, 5), light, 0, 0.1, 1).scale.set(2.61, 1.16, 0.4);
    coin(coral, 0, 0.1, 1.41, 1.02);
    coin(ink, 0, 0.1, 1.6, 0.64);
    orb(shine, -0.27, 0.44, 1.84, 0.23);
    for (let j = -2; j <= 2; j++) spike(gold, j * 0.64, -1.59 + Math.abs(j) * 0.12, 1, 0.19, 1.08 - Math.abs(j) * 0.2, Math.PI);
  }
  return {
    shX: 3.3,
    shY: 3.7,
    shZ: z - 4,
    armMat: skin,
    armW: 1.07,
    handMat: skin,
    nailMat: gold,
    handOpts: {
      claws: true
    }
  };
}
function forgeBoss(id, head, body, glow) {
  const metal = color => M({
      color
    }),
    gold = metal('#e8aa49'),
    bronze = metal('#995034'),
    bone = metal('#ffdfab'),
    steel = metal('#9ba9bf'),
    ink = metal('#282039');
  const jewel = glow({
    goblin: '#ff4140',
    arana: '#ff334d',
    miconido: '#cbfc75',
    ogro: '#ffb44c',
    harpia: '#a6edff',
    kobold: '#ff782e',
    bruja: '#90ffc8',
    reina: '#80edff',
    mimico: '#ffc442',
    liche: '#54e9ff',
    nigromante: '#6aff96',
    titan: '#ffb038',
    hierro: '#ff973c',
    verdugo: '#ff3842',
    vacio: '#e590ff',
    dragon: '#ff872e',
    kraken: '#60ffdb',
    demonio: '#ff522a'
  }[id]);
  const box = (m, x, y, z, w, h, d, rz = 0, rx = 0) => add(head, B(w, h, d), m, x, y, z, rx, 0, rz);
  const diamond = (m, x, y, z, r) => box(m, x, y, z, r, r, 0.17, Math.PI / 4);
  const horn = (m, x, y, z, w, h, rz, rx = 0) => add(head, C(w, h, 5), m, x, y, z, rx, 0, rz);
  const loop = (m, x, y, z, r) => add(head, Tor(r, 0.085, 4, 8), m, x, y, z);
  const pair = fn => {
    for (const sign of [-1, 1]) fn(sign);
  };
  switch (id) {
    case 'goblin':
      box(bronze, 0, 1.8, 1.55, 2.85, 0.17, 0.23);
      diamond(gold, 0, 2.23, 1.78, 0.72);
      diamond(jewel, 0, 2.23, 1.91, 0.46);
      pair(s => {
        box(ink, s * 0.99, 0.72, 1.67, 1.25, 0.2, 0.19, s * 0.3);
        horn(bone, s * 1.19, -0.94, 1.75, 0.18, 0.68, -s * 0.18);
      });
      loop(gold, -2.86, 0.1, 0.55, 0.32);
      box(bronze, 0, -2.65, 1.43, 0.27, 1.12, 0.24);
      diamond(gold, 0, -2.25, 1.68, 0.65);
      diamond(jewel, 0, -2.25, 1.83, 0.32);
      break;
    case 'ogro':
      loop(gold, 0, -1.14, 2.68, 0.39);
      pair(s => {
        box(bronze, s * 1.65, -1.65, 2.06, 0.71, 0.18, 0.64);
        box(ink, s * 1.24, 0.81, 1.99, 1.6, 0.31, 0.24, s * 0.19);
      });
      for (let a = 0; a < 3; a++) box(bone, -1.85 + a * 0.25, 1.44, 1.96, 0.09, 0.47, 0.08, -0.33);
      break;
    case 'bruja':
      diamond(gold, 0, 2.43, 1.75, 0.79);
      diamond(jewel, 0, 2.43, 1.89, 0.47);
      pair(s => {
        loop(gold, s * 1.88, -0.38, 1.14, 0.27);
        horn(jewel, s * 1.88, -1.02, 1.15, 0.22, 0.78, Math.PI);
      });
      break;
    case 'liche':
      pair(s => {
        box(gold, s * 1.38, 0, 2.12, 0.18, 3.41, 0.23, s * 0.09);
        horn(steel, s * 1.55, -1.89, 2.23, 0.28, 1.02, Math.PI);
      });
      diamond(gold, 0, 2.74, 1.74, 0.77);
      diamond(jewel, 0, 2.75, 1.9, 0.45);
      for (let a = -2; a <= 2; a++) box(bone, a * 0.31, -1.35, 2.75, 0.22, 0.52 - 0.065 * Math.abs(a), 0.14);
      break;
    case 'hierro':
      pair(s => {
        box(ink, s * 0.98, 1.01, 2.01, 2.14, 0.27, 0.27, s * 0.17);
        box(bronze, s * 1.88, -0.64, 1.94, 0.27, 2.73, 0.26);
        for (let a = 0; a < 3; a++) box(steel, s * 1.88, -1.65 + a * 0.87, 2.12, 0.18, 0.18, 0.14);
      });
      diamond(gold, 0, 1.6, 2.06, 0.53);
      break;
    case 'dragon':
      pair(s => {
        horn(ink, s * 0.78, 0.12, 3.83, 0.23, 0.48, s * 0.23, 0.48);
        horn(bone, s * 1.24, -1.93, 3.88, 0.22, 0.89, Math.PI + s * 0.13);
        for (let a = 0; a < 3; a++) horn(bronze, s * (2.15 + a * 0.22), 0.65 - a * 0.58, 0.36, 0.33, 1.44, -s * 1.04);
      });
      horn(gold, 0, 1.74, 1.12, 0.38, 1.34, 0.03, 0.44);
      break;
    case 'arana':
      pair(s => {
        horn(bone, s * 0.64, -1.09, 1.53, 0.24, 1.16, Math.PI - s * 0.34);
        horn(gold, s * 1.25, 1.68, 0.14, 0.2, 1.2, -s * 0.54);
      });
      diamond(gold, 0, 1.67, 0.85, 0.65);
      diamond(jewel, 0, 1.7, 1, 0.4);
      break;
    case 'miconido':
      for (let a = -3; a <= 3; a++) {
        const x = a * 1.04,
          z = Math.sqrt(17 - x * x);
        horn(bone, x, 0.83, z, 0.17, 0.58 + a % 2 * 0.24, Math.PI);
        add(head, S(0.13, 5, 4), jewel, x, 0.49 - a % 2 * 0.12, z);
      }
      pair(s => {
        box(bone, s * 1.62, 2.51, 3.49, 0.67, 0.42, 0.32, 0.2 * s);
        box(bone, s * 2.32, 2.11, 3.34, 0.32, 0.32, 0.29);
      });
      break;
    case 'harpia':
      pair(s => {
        for (let a = 0; a < 3; a++) horn(a === 1 ? steel : ink, s * (1.59 + a * 0.26), 0.92 - a * 0.43, 0.38, 0.32, 1.87, -s * (0.67 + a * 0.18));
        loop(gold, s * 1.37, -0.92, 1.31, 0.25);
      });
      diamond(gold, 0, 1.12, 1.37, 0.52);
      diamond(jewel, 0, 1.12, 1.51, 0.29);
      break;
    case 'kobold':
      box(bronze, 0, 1.07, 0.37, 3.41, 0.46, 1.94);
      pair(s => {
        add(head, Cy(0.53, 0.53, 0.25, 8), ink, s * 0.69, 1.12, 1.41, Math.PI / 2);
        loop(gold, s * 0.69, 1.12, 1.58, 0.51);
        box(jewel, s * 0.69 - 0.12, 1.24, 1.6, 0.19, 0.25, 0.1, -0.51);
      });
      break;
    case 'reina':
      pair(s => {
        for (let a = 0; a < 3; a++) horn(a == 1 ? jewel : steel, s * (1.53 + a * 0.27), 0.22 - a * 0.46, 0.29, 0.19, 1.38, -s * (0.56 + a * 0.16));
        horn(jewel, s * 1.45, -1.35, 1.36, 0.18, 1.09, Math.PI);
        box(steel, s * 0.69, 1.46, 1.36, 1.5, 0.15, 0.17, s * 0.25);
      });
      diamond(jewel, 0, 1.23, 1.51, 0.4);
      break;
    case 'mimico':
      pair(s => {
        box(gold, s * 2.57, 1.09, 2.1, 0.46, 1.76, 4.55, 0, -0.55);
        for (let a = 0; a < 3; a++) box(bronze, s * 2.58, 1.93 + a * 0.49, 4.3 - a * 0.3, 0.22, 0.22, 0.21, 0, -0.55);
      });
      box(gold, 0, 1.69, 4.38, 0.86, 0.86, 0.22, 0, -0.55);
      box(ink, 0, 1.69, 4.57, 0.24, 0.44, 0.17, 0, -0.55);
      break;
    case 'nigromante':
      pair(s => {
        horn(bone, s * 1.6, 1.45, 0.1, 0.46, 2.44, -s * 0.58);
        horn(bone, s * 2.24, 2.74, 0.12, 0.26, 1.26, s * 0.18);
        box(bronze, s * 1.27, -0.26, 2, 0.14, 2.71, 0.23, s * 0.08);
      });
      diamond(jewel, 0, 1.05, 2.08, 0.38);
      break;
    case 'titan':
      pair(s => {
        box(ink, s * 1.31, 0.64, 1.94, 2.15, 0.48, 0.51, s * 0.11);
        box(metal('#557a48'), s * 1.85, 1.92, 0.32, 1.61, 0.41, 3.13);
        box(bronze, s * 1.88, -1.15, 1.93, 0.49, 0.93, 0.28, s * 0.29);
      });
      diamond(ink, 0, 1.25, 1.92, 0.75);
      diamond(jewel, 0, 1.25, 2.07, 0.39);
      break;
    case 'verdugo':
      pair(s => {
        box(bronze, s * 1.45, 0, 1.56, 0.19, 3.65, 0.14);
        for (let a = 0; a < 4; a++) box(steel, s * 1.46, 1.4 - a * 0.92, 1.7, 0.19, 0.19, 0.12);
      });
      for (let a = -2; a <= 2; a++) box(steel, a * 0.32, -1.04, 1.62, 0.12, 0.46, 0.13, 0.28);
      break;
    case 'vacio':
      loop(ink, 0, 0, 3.83, 2.45);
      for (let a = 0; a < 12; a++) {
        let r = a * Math.PI / 6;
        diamond(a % 3 ? gold : jewel, Math.cos(r) * 2.68, Math.sin(r) * 2.68, 3.65, a % 3 ? 0.17 : 0.37);
      }
      break;
    case 'kraken':
      pair(s => {
        box(ink, s * 2, -0.54, 4.02, 1.98, 0.32, 0.37, s * 0.25);
        for (let a = 0; a < 3; a++) add(head, S(0.19 - a * 0.03, 5, 4), jewel, s * (1.25 + a * 0.55), 1.22 + a * 0.33, 4.08 - a * 0.34);
      });
      horn(bone, 0, -2.32, 4.28, 0.47, 1.47, Math.PI, -0.31);
      break;
    case 'demonio':
      pair(s => {
        box(ink, s * 1.17, 0.91, 1.92, 1.78, 0.34, 0.35, s * 0.35);
        horn(bone, s * 1.44, -1.13, 1.91, 0.22, 1.01, Math.PI + s * 0.14);
        for (let a = 0; a < 2; a++) box(gold, s * (2.52 + a * 0.33), 2.12 + a * 0.31, -0.17, 1.26 - a * 0.16, 0.17, 1.21, -s * 0.8);
      });
      diamond(ink, 0, 1.4, 1.91, 0.78);
      diamond(jewel, 0, 1.4, 2.03, 0.44);
      break;
  }
}

// carácter de cada jefe: [velocidad, amplitud] de su respiración y sus gestos
const TEMPER = {
  goblin: [1.7, 1.1], arana: [2, 0.7], miconido: [0.8, 1.2], ogro: [0.75, 1.5], harpia: [1.6, 1.3], kobold: [2.2, 1.2], bruja: [1, 1], reina: [0.6, 0.6],
  mimico: [1.5, 1.4], liche: [0.7, 1.6], nigromante: [0.8, 1.3], titan: [0.45, 1.6], hierro: [0.7, 0.7], verdugo: [0.8, 1], vacio: [0.7, 2.6], dragon: [0.9, 1.4],
  kraken: [0.7, 2], demonio: [1, 1.4], polilla: [1.8, 1.6], cangrejo: [1.5, 1], buho: [0.8, 0.8], faraon: [0.5, 0.7], reloj: [1, 0.5], eclipse: [0.6, 2.4]
};
export function buildBoss(id, z0, rim) {
  let root = new THREE.Group(),
    body = new THREE.Group(),
    head = new THREE.Group();
  root.add(body), body.add(head);
  let eyeMats = [],
    eye = color => {
      let m = M({
        color: color,
        emissive: color,
        emissiveIntensity: 1
      });
      return eyeMats.push(m), m;
    },
    spec = SPECS[id]({
      root: root,
      body: body,
      head: head,
      z0: z0,
      rim: rim,
      eye: eye
    }),
    hs = spec.handScale || 1,
    hands = [-1, 1].map(sx => {
      let h = makeHand(spec.handMat, spec.nailMat, spec.handOpts || {});
      return h.scale.set(-sx * hs, hs, hs), h.position.set(sx * (spec.handX || 4.2), rim + 0.27 * hs, z0 - 0.55), h.userData.base = h.position.clone(), root.add(h), h;
    }),
    arms = [0, 1].map(() => [add(root, B(1, 1, 1), spec.armMat), add(root, B(1, 1, 1), spec.armMat)]),
    shoulders = [-1, 1].map(sx => new THREE.Vector3(sx * spec.shX, spec.shY, spec.shZ)),
    flashMats = new Set();
  if (!abyssRoster.some(entry => entry[0] === id)) forgeBoss(id, head, body, eye);
  const gear = dressBoss(id, { body, head, z0, eye });
  const mood = TEMPER[id] || [1, 1];
  const look = new THREE.Vector2(), aim = new THREE.Vector3();
  let clock = 0;
  const ornaments = [];
  body.traverse(part => {
    if (part.userData.clock || part.userData.sun || part.userData.beat) ornaments.push(part);
  });
  root.traverse(o => {
    if (o.isMesh) for (let m of [].concat(o.material)) eyeMats.includes(m) || flashMats.add(m);
  });
  let S0 = new THREE.Vector3(),
    W0 = new THREE.Vector3(),
    E0 = new THREE.Vector3(),
    mid = new THREE.Vector3();
  function place(seg, a, b, w) {
    mid.copy(a).add(b).multiplyScalar(0.5), seg.position.copy(root.worldToLocal(mid.clone())), seg.lookAt(b), seg.scale.set(w, w, a.distanceTo(b) + w * 0.4);
  }
  function update(dt, t0, A) {
    const rage = A.rage || 0, bored = A.bored || 0, pain = A.pain || 0;
    clock += dt * mood[0] * (1 + rage * 0.9);
    const t = clock, amp = mood[1];
    let lk = Math.sin(A.lunge * Math.PI);
    // sigue con la mirada el dado que más se mueve
    let lx = 0, ly = 0;
    if (A.look) { aim.copy(A.look); lx = Math.max(-0.5, Math.min(0.5, aim.x * 0.075)); ly = Math.max(-0.12, Math.min(0.32, (aim.z - z0) * 0.02)); }
    look.x += (lx - look.x) * Math.min(1, dt * 5); look.y += (ly - look.y) * Math.min(1, dt * 5);
    for (const g of gear) g(t0, { rage, lunge: lk }, dt);
    for (const part of ornaments) {
      if (part.userData.beat) part.rotation.y = Math.sin(t0 * 3) * 0.32 * part.userData.beat;else part.rotation.z = part.userData.clock ? -Math.floor(t0 * 2) * Math.PI / 6 : t0 * 0.18;
    }
    root.position.y = -A.rise * A.rise * 14 - A.dying * 11, root.rotation.x = -A.dying * 0.3, body.position.set(Math.sin(t * 0.8) * 0.1 * amp, -1.3 + Math.sin(t * 1.6) * 0.13 * amp + lk * 0.6 - pain * 0.5, lk * 2.4 - pain * 1.3), body.rotation.set(lk * 0.1 - pain * 0.1, look.x * 0.18, Math.sin(t * 0.8) * 0.012 * amp),
    head.rotation.set(-lk * 0.25 + Math.sin(t * 0.7) * 0.03 + look.y - pain * 0.5 - (A.roar || 0) * 0.38, Math.sin(t * 0.5) * 0.07 + look.x, Math.sin(t * 0.9) * 0.035 * amp + pain * 0.22 * A.side + bored * 0.16), hands.forEach((h, k) => {
      // si te tardas, tamborilea con los dedos sobre el borde
      const tap = bored * Math.max(0, Math.sin(t0 * 9 + k * Math.PI)) * 0.28;
      h.position.copy(h.userData.base), h.position.y += A.slamY + Math.max(0, Math.sin(t * 3 + k * 2)) * 0.05 + tap, h.rotation.z = tap * 0.5 * (k ? 1 : -1);
    });
    let f = A.flash > 0 ? 0.9 : 0;
    const heat = f ? 0 : rage * (0.05 + Math.max(0, Math.sin(t0 * 5)) * 0.09);
    flashMats.forEach(m => m.emissive.setRGB(f + heat, f, f)), eyeMats.forEach(m => {
      m.emissiveIntensity = 0.8 + Math.sin(t * 5) * 0.25 + f + rage * 0.7;
    }), root.updateMatrixWorld(!0), [-1, 1].forEach((sx, k) => {
      body.localToWorld(S0.copy(shoulders[k])), hands[k].localToWorld(W0.set(0, 0.15, -0.6)), E0.copy(S0).add(W0).multiplyScalar(0.5).add(new THREE.Vector3(sx * 1.3, 0.9, -0.8)), place(arms[k][0], S0, E0, spec.armW), place(arms[k][1], E0, W0, spec.armW * 0.85);
    });
  }
  return update(0, 0, {
    flash: 0,
    lunge: 0,
    slamY: 0,
    rise: 0,
    dying: 0
  }), {
    root: root,
    update: update,
    hands: hands,
    head: head
  };
}

/* ---------- reliquias (cuelgan desde y=0 hacia abajo) ---------- */
export function buildRelic(id, k) {
  const g = new THREE.Group();
  const mats = [];
  const m = o => { const x = M(o); if (o.emissive) x.userData.e = 1; mats.push(x); return x; };
  const gold = m({ color: '#e0b030' });
  const ring = (y = -0.08) => add(g, Tor(0.08, 0.03, 4, 8), gold, 0, y, 0);
  const disc = (r, y, side, face, z = 0) => add(g, Cy(r, r, 0.08, 12), [side, face, side], 0, y, z, Math.PI / 2, 0, 0);
  switch (id) {
    case 'cuervo': {                                                     // pluma de cuervo
      ring();
      const fe = add(g, S(0.2, 6, 6), m({ map: noise('#2a2433', '#14101c', '#5a4a78', 8, 0.4) }), 0.1, -0.75, 0, 0, 0, 0.25);
      fe.scale.set(1.1, 3.4, 0.3);
      add(g, B(0.04, 1.15, 0.04), m({ color: '#c8c0d0' }), 0.08, -0.7, 0.06, 0, 0, 0.25);
      break;
    }
    case 'hongo': {                                                      // hongo seco
      add(g, Cy(0.16, 0.22, 0.5, 6), m({ map: noise('#e8d8b8', '#c8b898', '#f8ecd0', 8) }), 0, -0.85, 0);
      const cap = paint(16, 8, P => {
        P.rect(0, 0, 16, 8, '#b8202a');
        for (const [x, y] of [[2, 2], [8, 1], [12, 4], [5, 5], [14, 1]]) P.rect(x, y, 2, 2, '#f4efe6');
      });
      add(g, facet(new THREE.SphereGeometry(0.5, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)), m({ map: cap }), 0, -0.62, 0);
      add(g, Cy(0.49, 0.49, 0.06, 8), m({ color: '#e8c8a8' }), 0, -0.63, 0);
      break;
    }
    case 'gato': {                                                       // amuleto del gato negro
      ring();
      const black = m({ color: '#221c2a' });
      const face = m({ map: paint(16, 16, P => {
        P.rect(0, 0, 16, 16, '#221c2a');
        P.rect(3, 6, 4, 2, '#ffd23f'); P.rect(9, 6, 4, 2, '#ffd23f'); P.px(5, 6, '#141018'); P.px(10, 6, '#141018');
        P.px(7, 10, '#e07a9a'); P.px(8, 10, '#e07a9a');
      }) });
      disc(0.4, -0.55, black, face);
      add(g, Tor(0.42, 0.05, 4, 12), gold, 0, -0.55, 0);
      add(g, C(0.13, 0.28, 4), black, -0.24, -0.16, 0, 0, 0, 0.3);
      add(g, C(0.13, 0.28, 4), black, 0.24, -0.16, 0, 0, 0, -0.3);
      break;
    }
    case 'diablillo': {                                                  // tridente infernal
      ring(-0.05);
      const metal = m({ color: '#8a2418' });
      const ember = m({ color: '#ff6a2a', emissive: '#ff4a1a', emissiveIntensity: 0.7 });
      add(g, B(0.08, 1.0, 0.08), metal, 0, -0.55, 0);
      add(g, B(0.6, 0.09, 0.09), metal, 0, -1.05, 0);
      for (const x of [-0.26, 0, 0.26]) {
        add(g, B(0.07, 0.15, 0.07), metal, x, -1.15, 0);
        add(g, C(0.075, 0.34, 4), ember, x, -1.38, 0, Math.PI, 0, 0);
      }
      break;
    }
    case 'golem': {                                                      // corazón de gólem
      const rune = P => { P.rect(7, 3, 2, 10, '#4ff0ff'); P.rect(4, 7, 8, 2, '#4ff0ff'); };
      const st = paint(16, 16, P => {
        P.rect(0, 0, 16, 16, '#6a6470');
        for (let k = 0; k < 50; k++) P.px(rnd() * 16, rnd() * 16, rnd() < 0.6 ? '#4a4450' : '#8a8490');
        rune(P);
      });
      const em = paint(16, 16, P => { P.rect(0, 0, 16, 16, '#000000'); rune(P); });
      add(g, B(0.56, 0.56, 0.56), m({ map: st, emissive: '#ffffff', emissiveMap: em }), 0, -0.62, 0, 0.5, 0.7, 0.3);
      add(g, B(0.04, 0.3, 0.04), m({ color: '#3a3440' }), 0, -0.2, 0);
      break;
    }
    case 'buho': {                                                       // monóculo del búho
      ring(-0.06);
      const lens = m({ map: paint(16, 16, P => {
        P.rect(0, 0, 16, 16, '#3a1a5a'); P.ell(8, 8, 6, 6, '#ffb020'); P.ell(8, 8, 3, 3, '#141018'); P.px(6, 6, '#ffffff');
      }) });
      disc(0.32, -0.5, m({ color: '#5b2a86' }), lens);
      add(g, Tor(0.34, 0.06, 4, 12), gold, 0, -0.5, 0);
      add(g, B(0.06, 0.45, 0.06), gold, 0.32, -0.92, 0, 0, 0, 0.55);
      add(g, B(0.03, 0.12, 0.03), gold, 0, -0.14, 0);
      break;
    }
    case 'rata': {                                                       // bolsa de la rata
      const cloth = m({ map: noise('#7a5634', '#4f3620', '#a07a50', 8, 0.35) });
      add(g, S(0.42, 7, 5), cloth, 0, -0.78, 0).scale.set(1, 0.85, 1);
      add(g, Cy(0.13, 0.22, 0.24, 6), cloth, 0, -0.34, 0);
      add(g, Tor(0.16, 0.045, 4, 8), gold, 0, -0.38, 0, Math.PI / 2, 0, 0);
      add(g, Cy(0.15, 0.15, 0.05, 8), gold, 0.34, -0.98, 0.24, Math.PI / 2, 0, 0.4);
      add(g, Cy(0.13, 0.13, 0.05, 8), gold, -0.24, -1.1, 0.3, Math.PI / 2.3, 0, -0.3);
      add(g, B(0.03, 0.2, 0.03), m({ color: '#b89a6a' }), 0, -0.12, 0);
      break;
    }
    case 'sapo': {                                                       // ídolo de jade
      ring();
      const jade = m({ map: noise('#3a9a6a', '#246a44', '#6ad0a0', 8, 0.3) });
      add(g, S(0.38, 7, 5), jade, 0, -0.7, 0).scale.set(1.25, 0.8, 1.05);
      for (const sx of [-1, 1]) {
        add(g, S(0.13, 5, 4), jade, sx * 0.2, -0.48, 0.22);
        add(g, B(0.06, 0.08, 0.04), m({ color: '#141018' }), sx * 0.2, -0.46, 0.34);
      }
      add(g, B(0.42, 0.03, 0.04), m({ color: '#143014' }), 0, -0.72, 0.42);
      add(g, B(0.09, 0.09, 0.06), m({ color: '#ff3b3b', emissive: '#a01010' }), 0, -0.56, 0.38);
      break;
    }
    case 'esqueleto': {                                                  // calavera antigua
      ring(-0.06);
      const bone = m({ map: noise('#e8e0d0', '#d0c8b8', '#f8f0e0', 8) });
      const skull = m({ emissive: '#ffffff', map: paint(16, 16, P => {
        P.rect(0, 0, 16, 16, '#e8e0d0'); P.rect(2, 5, 5, 4, '#141018'); P.rect(9, 5, 5, 4, '#141018');
        P.px(4, 6, '#ff3b3b'); P.px(11, 6, '#ff3b3b'); P.rect(7, 10, 2, 2, '#141018');
        for (const x of [4, 7, 10]) P.rect(x, 13, 2, 2, '#b8b0a0');
      }), emissiveMap: paint(16, 16, P => { P.rect(0, 0, 16, 16, '#000000'); P.px(4, 6, '#ff3b3b'); P.px(11, 6, '#ff3b3b'); }) });
      add(g, B(0.56, 0.5, 0.5), faceMats(bone, skull), 0, -0.48, 0);
      add(g, B(0.42, 0.14, 0.42), bone, 0, -0.8, 0.02);
      break;
    }
    case 'dragoncito': {                                                 // colmillo de dragón
      add(g, B(0.03, 0.22, 0.03), gold, 0, -0.11, 0);
      add(g, Cy(0.13, 0.15, 0.16, 6), m({ color: '#8a1c1c' }), 0, -0.3, 0);
      add(g, Tor(0.15, 0.035, 4, 8), gold, 0, -0.24, 0, Math.PI / 2, 0, 0);
      add(g, C(0.14, 0.9, 6), m({ map: noise('#e8dcc0', '#c8bca0', '#fff4dc', 8) }), 0.05, -0.82, 0, Math.PI, 0, 0.12);
      break;
    }
    case 'murcielago': {                                                 // cáliz vampírico
      const pts = [[0, 0], [0.24, 0], [0.24, 0.05], [0.06, 0.12], [0.06, 0.42], [0.3, 0.55], [0.33, 0.85], [0.29, 0.85], [0.25, 0.6], [0, 0.53]]
        .map(([x, y]) => new THREE.Vector2(x, y));
      add(g, facet(new THREE.LatheGeometry(pts, 8)), m({ color: '#b8b8c8' }), 0, -1.22, 0);
      add(g, Cy(0.28, 0.28, 0.03, 8), m({ color: '#c21a1a', emissive: '#5a0a0a' }), 0, -0.43, 0);
      add(g, B(0.1, 0.1, 0.06), m({ color: '#ff3b3b', emissive: '#a01010' }), 0, -0.6, 0.31);
      add(g, B(0.025, 0.36, 0.025), gold, 0, -0.18, 0);
      break;
    }
    case 'ojo': {                                                        // orbe errante
      ring(-0.06);
      const purple = m({ map: noise('#7a3a8a', '#4a1e5a', '#a060b8', 8, 0.3) });
      add(g, S(0.36, 8, 6), purple, 0, -0.62, 0);
      const iris = m({ map: paint(16, 16, P => {
        P.rect(0, 0, 16, 16, '#f4efe6'); P.ell(8, 8, 5, 5, '#2a9a4a'); P.rect(7, 5, 2, 6, '#141018'); P.px(6, 6, '#ffffff');
      }) });
      disc(0.2, -0.62, purple, iris, 0.32);
      add(g, Tor(0.43, 0.035, 4, 14), gold, 0, -0.62, 0, Math.PI / 2 + 0.3, 0, 0);
      break;
    }
    case 'espada': {                                                     // espada angelical
      ring(-0.06);
      const holy = m({ color: '#ffe27a', emissive: '#806010' });
      const steel = m({ color: '#e8f4ff', emissive: '#3a5a8a' });
      add(g, S(0.08, 5, 4), holy, 0, -0.18, 0);
      add(g, B(0.07, 0.3, 0.07), m({ color: '#f4efe6' }), 0, -0.38, 0);
      add(g, B(0.5, 0.07, 0.1), holy, 0, -0.55, 0);
      for (const sx of [-1, 1]) add(g, S(0.16, 5, 4), m({ color: '#ffffff', emissive: '#505068' }), sx * 0.36, -0.47, 0).scale.set(1.5, 0.6, 0.3);
      add(g, B(0.14, 0.78, 0.04), steel, 0, -0.98, 0);
      add(g, C(0.1, 0.22, 4), steel, 0, -1.48, 0, Math.PI, Math.PI / 4, 0).scale.set(1, 1, 0.35);
      break;
    }
    case 'aureola': {                                                    // aureola
      add(g, B(0.03, 0.3, 0.03), gold, 0, -0.15, 0);
      add(g, Tor(0.36, 0.06, 4, 12), m({ color: '#ffe27a', emissive: '#a08020' }), 0, -0.5, 0, Math.PI / 2 - 0.3, 0, 0);
      for (const sx of [-1, 1]) {
        const w = add(g, S(0.2, 5, 4), m({ color: '#ffffff', emissive: '#606070' }), sx * 0.5, -0.45, -0.05, 0, 0, sx * 0.4);
        w.scale.set(1.4, 0.7, 0.25);
      }
      break;
    }
    case 'pacto': {                                                      // pacto infernal
      ring();
      const parch = m({ map: paint(16, 16, P => {
        P.rect(0, 0, 16, 16, '#e0c890');
        for (let y = 2; y < 10; y += 2) P.rect(3, y, 10, 1, '#7a3a2a');
        P.ell(8, 12.5, 2.6, 2.6, '#a01818'); P.px(8, 12, '#ff6a4a');
      }) });
      add(g, B(0.6, 0.7, 0.03), parch, 0, -0.62, 0);
      for (const y of [-0.26, -0.98]) add(g, Cy(0.07, 0.07, 0.7, 6), m({ color: '#c8a868' }), 0, y, 0, 0, 0, Math.PI / 2);
      add(g, B(0.03, 0.34, 0.03), m({ color: '#a01818' }), 0.2, -1.12, 0.02);
      break;
    }
    default: kit(g, m, gold, k || ['orbe', '#a070ff', '#ffffff']);
  }
  g.traverse(o => { o.castShadow = false; });
  return { group: g, mats };
}

/* ---------- kit de reliquias: ~80 plantillas con dos colores y un emblema pixelado ---------- */
const FONT = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
  5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111',
  '%': '101001010100101', P: '110101110100100', x: '000101010101000', '+': '000010111010000'
};
function emblem(name, fg, bg) {
  return paint(16, 16, P => {
    P.rect(0, 0, 16, 16, bg);
    const glyph = {
      mas: () => { P.rect(7, 3, 2, 10, fg); P.rect(3, 7, 10, 2, fg); },
      x: () => { P.line(3, 3, 12, 12, fg, 2); P.line(12, 3, 3, 12, fg, 2); },
      sol: () => { P.ell(8, 8, 3.5, 3.5, fg); for (let a = 0; a < 8; a++) P.px(8 + Math.cos(a * 0.785) * 6, 8 + Math.sin(a * 0.785) * 6, fg); },
      ancla: () => { P.rect(7, 2, 2, 11, fg); P.rect(4, 4, 8, 2, fg); P.line(3, 10, 7, 13, fg, 2); P.line(12, 10, 8, 13, fg, 2); },
      cor: () => { P.ell(5.5, 6.5, 2.6, 2.6, fg); P.ell(10.5, 6.5, 2.6, 2.6, fg); P.tri(2.8, 7.5, 13.2, 7.5, 8, 13.5, fg); },
      ojo: () => { P.ell(8, 8, 6, 3.5, fg); P.ell(8, 8, 2.2, 2.2, bg); P.px(8, 8, fg); },
      cal: () => { P.ell(8, 7, 5, 4.5, fg); P.rect(5, 10, 6, 3, fg); P.rect(5, 6, 2, 2, bg); P.rect(9, 6, 2, 2, bg); P.px(8, 9, bg); }
    }[name];
    if (glyph) return glyph();
    const chars = String(name).split(''), w = chars.length * 4 - 1, x0 = Math.floor((16 - w * 2) / 2);
    const sc = chars.length > 2 ? 1 : 2, ox = sc === 2 ? x0 : Math.floor((16 - w) / 2), oy = sc === 2 ? 3 : 6;
    chars.forEach((ch, i) => {
      const f = FONT[ch];
      if (f) for (let k = 0; k < 15; k++) if (f[k] === '1') P.rect(ox + (i * 4 + k % 3) * sc, oy + Math.floor(k / 3) * sc, sc, sc, fg);
    });
  });
}
function kit(g, m, gold, [t, a = '#a070ff', b = '#ffffff', e]) {
  const A = m({ color: a }), Bm = m({ color: b });
  const glow = c => m({ color: c, emissive: c, emissiveIntensity: 0.6 });
  const ring = (y = -0.08) => add(g, Tor(0.08, 0.03, 4, 8), gold, 0, y, 0);
  const hang = (len = 0.3, mat = m({ color: '#3a2a1a' })) => add(g, B(0.03, len, 0.03), mat, 0, -len / 2, 0);
  const disc = (r, y, side, face, z = 0) => add(g, Cy(r, r, 0.08, 12), [side, face, side], 0, y, z, Math.PI / 2, 0, 0);
  const lathe = (pts, mat, y) => add(g, facet(new THREE.LatheGeometry(pts.map(([x, yy]) => new THREE.Vector2(x, yy)), 8)), mat, 0, y, 0);
  const em = (bg = a, fg = b) => m({ map: emblem(e || 'mas', fg, bg) });
  const arc = (r, tube, ang, mat, y, rz = 0) => add(g, facet(new THREE.TorusGeometry(r, tube, 4, 10, ang)), mat, 0, y, 0, 0, 0, rz);
  switch (t) {
    case 'colmillo': case 'diente':
      hang(0.22); add(g, Cy(0.13, 0.15, 0.16, 6), Bm, 0, -0.3, 0);
      add(g, C(0.15, 0.85, 6), A, 0.05, -0.8, 0, Math.PI, 0, 0.12); break;
    case 'gema': {
      ring(); add(g, Tor(0.3, 0.06, 4, 10), Bm, 0, -0.55, 0);
      add(g, facet(new THREE.OctahedronGeometry(0.3)), m({ color: a, emissive: a, emissiveIntensity: 0.25 }), 0, -0.55, 0).scale.set(0.9, 1.3, 0.6);
      break;
    }
    case 'mascara': {
      ring(-0.05);
      const face = m({ map: paint(16, 16, P => {
        P.rect(0, 0, 16, 16, a); P.rect(3, 5, 4, 3, '#141018'); P.rect(9, 5, 4, 3, '#141018');
        P.rect(4, 11, 8, 2, b); P.px(3, 10, b); P.px(12, 10, b);
      }) });
      add(g, B(0.72, 0.62, 0.14), faceMats(A, face), 0, -0.5, 0);
      add(g, C(0.12, 0.32, 4), Bm, -0.3, -0.12, 0, 0, 0, 0.5); add(g, C(0.12, 0.32, 4), Bm, 0.3, -0.12, 0, 0, 0, -0.5);
      break;
    }
    case 'dadito': {
      hang(0.25, gold);
      const face = m({ map: paint(16, 16, P => { P.rect(0, 0, 16, 16, a); for (const [x, y] of [[3, 3], [11, 3], [7, 7], [3, 11], [11, 11]]) P.rect(x, y, 3, 3, b); }) });
      add(g, B(0.5, 0.5, 0.5), face, 0, -0.55, 0, 0.5, 0.6, 0.2); break;
    }
    case 'moneda': ring(); disc(0.38, -0.5, A, em(a, b)); add(g, Tor(0.38, 0.04, 4, 12), m({ color: b }), 0, -0.5, 0); break;
    case 'amuleto': ring(); disc(0.36, -0.52, A, em(b, a)); add(g, Tor(0.38, 0.05, 4, 12), A, 0, -0.52, 0); break;
    case 'saco': case 'bolsa': {
      const cloth = m({ map: noise(a, b, '#ffffff', 8, 0.15) });
      add(g, S(0.4, 7, 5), cloth, 0, -0.75, 0).scale.set(1, 0.9, 1);
      add(g, Cy(0.12, 0.2, 0.24, 6), cloth, 0, -0.33, 0);
      add(g, Tor(0.15, 0.045, 4, 8), t === 'bolsa' ? gold : Bm, 0, -0.38, 0, Math.PI / 2, 0, 0);
      add(g, B(0.03, 0.2, 0.03), Bm, 0, -0.12, 0); break;
    }
    case 'vela':
      ring(); add(g, Tor(0.3, 0.04, 4, 8), gold, 0, -0.25, 0, Math.PI / 2, 0, 0);
      for (const x of [-0.28, 0.28]) add(g, B(0.03, 0.55, 0.03), gold, x, -0.5, 0);
      add(g, Cy(0.3, 0.3, 0.06, 8), gold, 0, -0.78, 0);
      add(g, Cy(0.12, 0.13, 0.45, 6), A, 0, -0.52, 0);
      add(g, C(0.07, 0.18, 4), glow(b), 0, -0.2, 0); break;
    case 'reloj':
      hang(0.15); add(g, Cy(0.3, 0.3, 0.06, 6), A, 0, -0.2, 0); add(g, Cy(0.3, 0.3, 0.06, 6), A, 0, -1.0, 0);
      for (let k = 0; k < 3; k++) add(g, B(0.04, 0.8, 0.04), A, Math.cos(k * 2.1) * 0.26, -0.6, Math.sin(k * 2.1) * 0.26);
      add(g, C(0.22, 0.38, 6), m({ color: '#c8e0ff', transparent: true, opacity: 0.55 }), 0, -0.42, 0, Math.PI, 0, 0);
      add(g, C(0.22, 0.38, 6), m({ color: b }), 0, -0.78, 0); break;
    case 'flor':
      hang(0.3, m({ color: '#2a6a2a' }));
      for (let k = 0; k < 4; k++) add(g, S(0.2, 5, 4), A, Math.cos(k * 1.57) * 0.22, -0.6 + Math.sin(k * 1.57) * 0.22, 0).scale.set(1, 1, 0.4);
      add(g, S(0.12, 5, 4), Bm, 0, -0.6, 0.05); break;
    case 'herradura':
      hang(0.12, gold); arc(0.32, 0.08, Math.PI * 1.3, A, -0.52, -Math.PI * 0.15 + Math.PI);
      for (let k = 0; k < 4; k++) add(g, B(0.05, 0.05, 0.12), m({ color: '#5a5464' }), Math.cos(Math.PI * (0.3 + k * 0.15)) * 0.32, -0.52 - Math.sin(Math.PI * (0.3 + k * 0.15)) * 0.32, 0);
      break;
    case 'brujula': {
      ring(-0.06);
      const face = m({ map: paint(16, 16, P => { P.rect(0, 0, 16, 16, '#f4efe6'); P.tri(8, 2, 6, 8, 10, 8, b); P.tri(8, 14, 6, 8, 10, 8, '#3a3440'); P.px(8, 8, '#141018'); }) });
      disc(0.34, -0.5, A, face); add(g, Tor(0.36, 0.06, 4, 12), A, 0, -0.5, 0); break;
    }
    case 'cuerno':
      hang(0.15);
      for (let k = 0; k < 5; k++) {
        const r0 = 0.2 - k * 0.035;
        add(g, Cy(r0 * 0.85, r0, 0.22, 6), k % 2 ? Bm : A, Math.sin(k * 0.5) * 0.25, -0.3 - k * 0.18, 0, 0, 0, -0.3 - k * 0.25);
      }
      add(g, C(0.06, 0.18, 5), A, 0.5, -1.1, 0, 0, 0, -1.6); break;
    case 'tarro':
      hang(0.15); add(g, Cy(0.28, 0.28, 0.6, 8), m({ color: a, transparent: true, opacity: 0.5 }), 0, -0.6, 0);
      add(g, Cy(0.3, 0.3, 0.1, 8), m({ color: '#8a5a30' }), 0, -0.26, 0);
      for (let k = 0; k < 5; k++) add(g, B(0.06, 0.06, 0.06), glow(b), Math.cos(k * 1.3) * 0.13, -0.45 - (k % 3) * 0.13, Math.sin(k * 1.3) * 0.13);
      break;
    case 'muneco':
      hang(0.15); add(g, S(0.22, 6, 4), A, 0, -0.33, 0);
      add(g, B(0.36, 0.45, 0.2), A, 0, -0.72, 0);
      for (const sx of [-1, 1]) { add(g, B(0.3, 0.1, 0.1), A, sx * 0.3, -0.62, 0); add(g, B(0.1, 0.32, 0.1), A, sx * 0.1, -1.08, 0); }
      for (const [x, y] of [[-0.08, -0.3], [0.08, -0.3]]) add(g, B(0.06, 0.06, 0.04), m({ color: '#141018' }), x, y, 0.2);
      for (const [x, y] of [[0.1, -0.7], [-0.12, -0.8]]) { add(g, B(0.025, 0.025, 0.35), m({ color: '#c8c8d8' }), x, y, 0.15); add(g, S(0.05, 4, 3), Bm, x, y, 0.33); }
      break;
    case 'orbe': ring(-0.06); add(g, S(0.34, 8, 6), m({ color: a, emissive: a, emissiveIntensity: 0.2 }), 0, -0.55, 0); add(g, Tor(0.4, 0.035, 4, 14), Bm, 0, -0.55, 0, Math.PI / 2 + 0.3, 0, 0); break;
    case 'garra':
      ring(); add(g, B(0.5, 0.3, 0.3), A, 0, -0.35, 0);
      for (let k = 0; k < 3; k++) add(g, C(0.07, 0.5, 4), Bm, (k - 1) * 0.16, -0.72, 0.05, Math.PI + 0.25, 0, (k - 1) * 0.15);
      break;
    case 'hueso':
      hang(0.3); add(g, Cy(0.07, 0.07, 0.8, 5), A, 0, -0.4, 0, 0, 0, Math.PI / 2);
      for (const sx of [-1, 1]) for (const dy of [-0.08, 0.08]) add(g, S(0.1, 5, 4), A, sx * 0.42, -0.4 + dy, 0);
      if (b !== '#ffffff') add(g, B(0.1, 0.12, 0.16), m({ color: b }), 0, -0.4, 0);
      break;
    case 'huevo': {
      hang(0.15);
      const sh = m({ map: paint(16, 16, P => { P.rect(0, 0, 16, 16, a); for (let k = 0; k < 9; k++) P.rect(rnd() * 14, rnd() * 14, 2, 2, b); }) });
      add(g, S(0.3, 7, 6), sh, 0, -0.58, 0).scale.set(1, 1.3, 1); break;
    }
    case 'pergamino': case 'mapa': {
      ring();
      const parch = m({ map: paint(16, 16, P => {
        P.rect(0, 0, 16, 16, a);
        if (t === 'mapa') { P.line(2, 12, 6, 6, b); P.line(6, 6, 11, 9, b); P.line(10, 2, 14, 6, '#c0302a', 1); P.line(14, 2, 10, 6, '#c0302a', 1); }
        else for (let y = 2; y < 13; y += 2) P.rect(3, y, 10, 1, b);
      }) });
      add(g, B(0.6, 0.7, 0.03), parch, 0, -0.62, 0);
      for (const y of [-0.26, -0.98]) add(g, Cy(0.07, 0.07, 0.7, 6), m({ color: '#c8a868' }), 0, y, 0, 0, 0, Math.PI / 2);
      break;
    }
    case 'caja':
      ring(); add(g, B(0.6, 0.38, 0.4), A, 0, -0.62, 0); add(g, B(0.62, 0.14, 0.42), Bm, 0, -0.4, 0);
      add(g, B(0.08, 0.12, 0.04), gold, 0, -0.5, 0.22); add(g, B(0.62, 0.05, 0.42), Bm, 0, -0.75, 0); break;
    case 'espejo':
      ring(-0.05); add(g, Cy(0.3, 0.3, 0.06, 10), [Bm, m({ color: a, emissive: a, emissiveIntensity: 0.4 }), Bm], 0, -0.45, 0, Math.PI / 2, 0, 0);
      add(g, Tor(0.31, 0.05, 4, 12), Bm, 0, -0.45, 0); add(g, B(0.08, 0.42, 0.06), Bm, 0, -0.95, 0); break;
    case 'linterna':
      ring(); add(g, Cy(0.18, 0.28, 0.12, 4), A, 0, -0.25, 0, 0, Math.PI / 4, 0);
      add(g, B(0.3, 0.42, 0.3), glow(b), 0, -0.55, 0);
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(g, B(0.05, 0.46, 0.05), A, x * 0.16, -0.55, z * 0.16);
      add(g, Cy(0.28, 0.2, 0.1, 4), A, 0, -0.82, 0, 0, Math.PI / 4, 0); break;
    case 'bota':
      hang(0.15); add(g, B(0.28, 0.6, 0.3), A, 0, -0.5, 0); add(g, B(0.3, 0.22, 0.55), A, 0, -0.88, 0.12);
      add(g, B(0.32, 0.06, 0.58), Bm, 0, -1.0, 0.12); add(g, B(0.3, 0.06, 0.32), Bm, 0, -0.22, 0); break;
    case 'guante':
      hang(0.12); add(g, B(0.4, 0.2, 0.22), Bm, 0, -0.22, 0); add(g, B(0.42, 0.42, 0.18), A, 0, -0.52, 0);
      for (let k = 0; k < 4; k++) add(g, B(0.08, 0.3, 0.12), A, -0.15 + k * 0.1, -0.88, 0);
      add(g, B(0.08, 0.24, 0.12), A, 0.26, -0.6, 0, 0, 0, 0.6); break;
    case 'antorcha':
      hang(0.1); add(g, Cy(0.05, 0.07, 0.7, 5), A, 0, -0.65, 0, 0, 0, 0.15);
      add(g, Cy(0.12, 0.08, 0.16, 6), m({ color: '#3a2a1a' }), -0.04, -0.3, 0);
      add(g, C(0.14, 0.36, 5), glow(b), -0.04, -0.12, 0); break;
    case 'frasco':
      ring(-0.05); add(g, S(0.32, 7, 5), m({ color: a, emissive: a, emissiveIntensity: 0.3 }), 0, -0.72, 0);
      add(g, Cy(0.1, 0.12, 0.25, 6), m({ color: '#c8d0e0' }), 0, -0.33, 0);
      add(g, Cy(0.12, 0.1, 0.1, 6), Bm, 0, -0.18, 0); break;
    case 'casco':
      hang(0.12); add(g, facet(new THREE.SphereGeometry(0.34, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2)), A, 0, -0.5, 0);
      add(g, B(0.7, 0.08, 0.7), Bm, 0, -0.5, 0); add(g, B(0.08, 0.3, 0.06), Bm, 0, -0.62, 0.33);
      add(g, B(0.14, 0.1, 0.1), A, 0.2, -0.25, 0.1, 0, 0, 0.6); break;
    case 'red':
      hang(0.15); add(g, S(0.36, 6, 5), m({ color: a, wireframe: true }), 0, -0.6, 0);
      add(g, S(0.12, 5, 4), Bm, 0.3, -0.85, 0.15); break;
    case 'escudo': {
      ring(-0.05);
      const face = em(a, b);
      add(g, B(0.6, 0.55, 0.1), faceMats(Bm, face), 0, -0.48, 0);
      add(g, C(0.42, 0.35, 4), Bm, 0, -0.93, 0, Math.PI, Math.PI / 4, 0).scale.set(1, 1, 0.24); break;
    }
    case 'dedal': hang(0.2, gold); add(g, Cy(0.18, 0.24, 0.36, 8), m({ map: noise(a, '#8a8a9a', '#ffffff', 8, 0.3) }), 0, -0.4, 0); add(g, S(0.18, 8, 3), A, 0, -0.58, 0).scale.y = 0.4; break;
    case 'runa': ring(); add(g, B(0.55, 0.68, 0.16), faceMats(m({ map: noise(a, '#4a4450', '#8a8490', 8) }), m({ map: emblem(e || 'mas', b, a), emissive: '#202020' })), 0, -0.55, 0); break;
    case 'abaco':
      ring(); add(g, B(0.7, 0.06, 0.08), A, 0, -0.25, 0); add(g, B(0.7, 0.06, 0.08), A, 0, -0.85, 0);
      for (const x of [-0.33, 0.33]) add(g, B(0.06, 0.66, 0.08), A, x, -0.55, 0);
      for (let r = 0; r < 3; r++) { add(g, B(0.6, 0.02, 0.02), gold, 0, -0.4 - r * 0.15, 0); for (let k = 0; k < 3; k++) add(g, S(0.05, 5, 3), Bm, -0.18 + k * 0.1 + (r % 2) * 0.12, -0.4 - r * 0.15, 0); }
      break;
    case 'campana':
      hang(0.12, gold); lathe([[0, 0.6], [0.1, 0.58], [0.2, 0.45], [0.25, 0.22], [0.36, 0.04], [0.37, 0]], m({ color: a, side: THREE.DoubleSide }), -0.75);
      add(g, S(0.08, 5, 4), Bm, 0, -0.78, 0); break;
    case 'carta':
      ring(); add(g, B(0.5, 0.72, 0.03), faceMats(m({ color: '#3a1a4a' }), m({ map: paint(16, 24, P => {
        P.rect(0, 0, 16, 24, b); P.rect(1, 1, 14, 22, a); P.rect(2, 2, 12, 20, b);
        const f = FONT[e]; if (f) for (let k = 0; k < 15; k++) if (f[k] === '1') P.rect(5 + (k % 3) * 2, 7 + Math.floor(k / 3) * 2, 2, 2, a);
      }) })), 0, -0.55, 0); break;
    case 'corcho': hang(0.2); add(g, Cy(0.18, 0.22, 0.42, 7), m({ map: noise(a, '#a07a40', '#e0b878', 8, 0.5) }), 0, -0.45, 0); break;
    case 'pluma': {
      ring(); const fe = add(g, S(0.2, 6, 6), m({ color: a }), 0.1, -0.75, 0, 0, 0, 0.25); fe.scale.set(1.1, 3.4, 0.3);
      add(g, B(0.04, 1.15, 0.04), Bm, 0.08, -0.7, 0.06, 0, 0, 0.25); break;
    }
    case 'ajo':
      hang(0.2, m({ color: '#c8a868' }));
      for (let k = 0; k < 3; k++) { const x = (k - 1) * 0.26, y = -0.5 - (k % 2) * 0.22; add(g, S(0.16, 6, 4), A, x, y, 0).scale.set(1, 0.9, 1); add(g, C(0.06, 0.15, 4), Bm, x, y + 0.18, 0); }
      break;
    case 'pez':
      hang(0.3); add(g, Tor(0.06, 0.02, 3, 6, Math.PI * 1.5), gold, 0, -0.32, 0);
      add(g, S(0.22, 6, 4), A, 0, -0.62, 0).scale.set(1, 1.7, 0.5);
      add(g, C(0.15, 0.25, 3), A, 0, -1.0, 0, Math.PI, 0, 0).scale.set(1, 1, 0.3);
      add(g, B(0.06, 0.06, 0.05), Bm, 0.06, -0.45, 0.1); break;
    case 'plomada': hang(0.35, m({ color: b })); add(g, C(0.2, 0.55, 6), A, 0, -0.65, 0, Math.PI, 0, 0); add(g, Cy(0.2, 0.2, 0.08, 6), A, 0, -0.38, 0); break;
    case 'cristal': ring(-0.06); for (const [x, s, rz] of [[0, 1, 0], [-0.17, 0.65, 0.35], [0.17, 0.7, -0.3]]) add(g, C(0.14 * s + 0.05, 0.7 * s, 5), m({ color: a, emissive: b, emissiveIntensity: 0.25 }), x, -0.55, 0, Math.PI, 0, rz); break;
    case 'hucha':
      hang(0.15); add(g, S(0.32, 7, 5), A, 0, -0.55, 0).scale.set(1.3, 1, 1);
      add(g, Cy(0.11, 0.11, 0.1, 6), Bm, 0.45, -0.55, 0, 0, 0, Math.PI / 2);
      for (const z of [-0.14, 0.14]) add(g, C(0.08, 0.15, 3), A, 0.22, -0.28, z);
      for (const [x, z] of [[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.15], [0.2, 0.15]]) add(g, Cy(0.06, 0.06, 0.16, 5), Bm, x, -0.85, z);
      add(g, B(0.16, 0.03, 0.04), m({ color: '#141018' }), 0, -0.24, 0); break;
    case 'tiza': hang(0.2); add(g, Cy(0.08, 0.08, 0.6, 6), A, 0, -0.55, 0, 0, 0, 0.3); add(g, Cy(0.081, 0.081, 0.12, 6), glow(b), -0.1, -0.83, 0, 0, 0, 0.3); break;
    case 'anillo': hang(0.2, gold); add(g, Tor(0.25, 0.07, 4, 12), A, 0, -0.5, 0); add(g, facet(new THREE.OctahedronGeometry(0.12)), glow(b), 0, -0.22, 0); break;
    case 'collar':
      arc(0.42, 0.025, Math.PI, Bm, -0.1, Math.PI);
      for (let k = 0; k < 6; k++) { const an = Math.PI * (0.12 + k * 0.152); add(g, C(0.06, 0.24, 4), A, Math.cos(an) * 0.42, -0.1 - Math.sin(an) * 0.42 - 0.1, 0, Math.PI, 0, 0); }
      break;
    case 'idolo':
      hang(0.1); add(g, C(0.28, 0.6, 5), A, 0, -0.65, 0); add(g, S(0.18, 6, 4), A, 0, -0.25, 0);
      add(g, B(0.06, 0.05, 0.04), glow(b), -0.07, -0.25, 0.17); add(g, B(0.06, 0.05, 0.04), glow(b), 0.07, -0.25, 0.17); break;
    case 'calavera': {
      ring(-0.06);
      const sk = m({ emissive: '#ffffff', map: paint(16, 16, P => { P.rect(0, 0, 16, 16, a); P.rect(2, 5, 5, 4, '#141018'); P.rect(9, 5, 5, 4, '#141018'); P.px(4, 6, b); P.px(11, 6, b); P.rect(7, 10, 2, 2, '#141018'); }),
        emissiveMap: paint(16, 16, P => { P.rect(0, 0, 16, 16, '#000000'); P.px(4, 6, b); P.px(11, 6, b); }) });
      add(g, B(0.56, 0.5, 0.5), faceMats(A, sk), 0, -0.48, 0); add(g, B(0.42, 0.14, 0.42), A, 0, -0.8, 0.02); break;
    }
    case 'daga':
      ring(-0.06); add(g, B(0.07, 0.25, 0.07), Bm, 0, -0.3, 0); add(g, B(0.36, 0.06, 0.08), gold, 0, -0.45, 0);
      add(g, B(0.12, 0.55, 0.04), m({ color: a, emissive: '#202030' }), 0, -0.75, 0); add(g, C(0.085, 0.18, 4), A, 0, -1.11, 0, Math.PI, Math.PI / 4, 0).scale.set(1, 1, 0.35); break;
    case 'cetro':
      hang(0.1, gold); add(g, Cy(0.05, 0.05, 0.9, 5), A, 0, -0.65, 0);
      add(g, S(0.16, 6, 4), glow(b), 0, -0.2, 0); add(g, Tor(0.15, 0.03, 4, 8), gold, 0, -0.2, 0, Math.PI / 2, 0, 0);
      add(g, S(0.07, 5, 3), gold, 0, -1.1, 0); break;
    case 'corona':
      hang(0.12, gold); add(g, Cy(0.32, 0.3, 0.22, 8), A, 0, -0.55, 0);
      for (let k = 0; k < 6; k++) { const an = k / 6 * Math.PI * 2; add(g, C(0.07, 0.22, 4), A, Math.sin(an) * 0.3, -0.34, Math.cos(an) * 0.3); add(g, B(0.07, 0.07, 0.04), glow(b), Math.sin(an) * 0.32, -0.55, Math.cos(an) * 0.32, 0, an, 0); }
      break;
    case 'hacha':
      hang(0.1); add(g, Cy(0.045, 0.045, 1.0, 5), Bm, 0, -0.6, 0);
      add(g, B(0.42, 0.32, 0.05), A, 0.22, -0.3, 0); add(g, C(0.16, 0.2, 3), A, 0.43, -0.3, 0, 0, 0, -Math.PI / 2).scale.set(1, 1, 0.3); break;
    case 'libro':
      ring(); add(g, B(0.56, 0.7, 0.18), faceMats(A, m({ map: emblem(e || 'mas', b, a) })), 0, -0.55, 0);
      add(g, B(0.5, 0.64, 0.12), m({ color: '#f0e8d0' }), 0.04, -0.55, 0); add(g, B(0.06, 0.72, 0.2), Bm, -0.27, -0.55, 0); break;
    case 'gorro':
      hang(0.08); add(g, C(0.3, 0.75, 6), A, 0, -0.45, 0, 0, 0, 0.2); add(g, Cy(0.45, 0.45, 0.05, 8), A, 0, -0.82, 0);
      add(g, B(0.1, 0.1, 0.05), glow(b), 0.04, -0.5, 0.25); break;
    case 'lente':
      ring(-0.05); add(g, Tor(0.28, 0.05, 4, 12), A, 0, -0.45, 0);
      add(g, Cy(0.27, 0.27, 0.03, 10), m({ color: b, transparent: true, opacity: 0.5 }), 0, -0.45, 0, Math.PI / 2, 0, 0);
      add(g, B(0.08, 0.4, 0.07), m({ color: '#5a3a20' }), 0.2, -0.85, 0, 0, 0, 0.45); break;
    case 'totem': {
      hang(0.12);
      const f = m({ map: paint(16, 16, P => { P.rect(0, 0, 16, 16, a); P.rect(3, 4, 3, 3, b); P.rect(10, 4, 3, 3, b); P.rect(5, 10, 6, 2, '#141018'); }) });
      for (let k = 0; k < 3; k++) add(g, B(0.36, 0.3, 0.36), faceMats(A, f), 0, -0.3 - k * 0.3, 0, 0, k * 0.5, 0); break;
    }
    case 'bandera':
      hang(0.08, gold); add(g, Cy(0.03, 0.03, 1.0, 5), m({ color: '#5a3a20' }), -0.25, -0.55, 0);
      add(g, B(0.5, 0.36, 0.02), A, 0.02, -0.3, 0); add(g, C(0.12, 0.2, 3), A, 0.02, -0.55, 0, Math.PI, 0, 0).scale.set(2, 1, 0.1);
      add(g, B(0.1, 0.1, 0.03), Bm, 0.02, -0.3, 0); break;
    case 'estrella': {
      ring(-0.05);
      const sh = new THREE.Shape();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.16 : 0.38, an = k / 10 * Math.PI * 2; k ? sh.lineTo(Math.sin(an) * r, Math.cos(an) * r) : sh.moveTo(0, r); }
      const geo = facet(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false })); geo.center();
      add(g, geo, m({ color: a, emissive: b, emissiveIntensity: 0.35 }), 0, -0.52, 0); break;
    }
    case 'raiz':
      hang(0.05); for (let k = 0; k < 3; k++) add(g, C(0.05, 0.25, 3), Bm, (k - 1) * 0.08, -0.12, 0, 0, 0, (k - 1) * 0.4);
      add(g, C(0.2, 0.8, 5), A, 0, -0.65, 0, Math.PI, 0, 0.1);
      add(g, B(0.04, 0.04, 0.04), m({ color: '#141018' }), -0.06, -0.38, 0.17); add(g, B(0.04, 0.04, 0.04), m({ color: '#141018' }), 0.06, -0.38, 0.17); break;
    case 'semilla':
      hang(0.15); add(g, S(0.24, 6, 5), A, 0, -0.62, 0).scale.set(1, 1.25, 1);
      for (const sx of [-1, 1]) add(g, S(0.11, 5, 3), glow(b), sx * 0.13, -0.3, 0, 0, 0, sx * 0.6).scale.set(1.5, 0.5, 0.3);
      break;
    case 'pipa':
      hang(0.2); add(g, Cy(0.14, 0.11, 0.3, 6), A, 0.18, -0.5, 0); add(g, B(0.5, 0.06, 0.06), Bm, -0.1, -0.6, 0, 0, 0, -0.2);
      add(g, S(0.09, 4, 3), m({ color: '#c8c0d0', transparent: true, opacity: 0.6 }), 0.22, -0.25, 0); break;
    case 'gato':
      hang(0.1); add(g, S(0.26, 6, 5), A, 0, -0.72, 0).scale.set(1, 1.1, 0.9); add(g, S(0.22, 6, 5), A, 0, -0.33, 0);
      for (const sx of [-1, 1]) add(g, C(0.07, 0.15, 3), A, sx * 0.13, -0.15, 0);
      add(g, B(0.1, 0.3, 0.1), A, 0.27, -0.5, 0.05, 0, 0, -0.3); add(g, Tor(0.13, 0.03, 4, 8), Bm, 0, -0.5, 0, Math.PI / 2, 0, 0);
      add(g, S(0.05, 4, 3), gold, 0, -0.55, 0.13); break;
    case 'llave':
      hang(0.12, gold); add(g, Tor(0.16, 0.05, 4, 8), A, 0, -0.28, 0); add(g, B(0.07, 0.65, 0.07), A, 0, -0.75, 0);
      add(g, B(0.18, 0.07, 0.07), A, 0.1, -1.0, 0); add(g, B(0.12, 0.07, 0.07), A, 0.07, -0.88, 0); break;
    case 'luna': hang(0.15); arc(0.3, 0.1, Math.PI * 1.25, m({ color: a, emissive: b, emissiveIntensity: 0.3 }), -0.55, Math.PI * 0.4); break;
    case 'sol':
      ring(); disc(0.24, -0.55, A, m({ color: b, emissive: b, emissiveIntensity: 0.4 }));
      for (let k = 0; k < 8; k++) { const an = k / 8 * Math.PI * 2; add(g, C(0.07, 0.2, 3), m({ color: b }), Math.sin(an) * 0.36, -0.55 + Math.cos(an) * 0.36, 0, 0, 0, -an); }
      break;
    case 'incensario':
      for (const sx of [-1, 1]) add(g, B(0.02, 0.4, 0.02), Bm, sx * 0.12, -0.2, 0, 0, 0, sx * 0.3);
      add(g, S(0.26, 7, 5), A, 0, -0.55, 0); add(g, C(0.1, 0.2, 6), A, 0, -0.32, 0);
      for (let k = 0; k < 3; k++) add(g, S(0.07, 4, 3), m({ color: '#c8c0d0', transparent: true, opacity: 0.5 }), (k - 1) * 0.1, -0.15 + k * 0.05, 0.15);
      break;
    case 'sombrero':
      hang(0.12); add(g, Cy(0.24, 0.24, 0.5, 8), A, 0, -0.45, 0); add(g, Cy(0.42, 0.42, 0.05, 8), A, 0, -0.72, 0);
      add(g, Cy(0.245, 0.245, 0.1, 8), Bm, 0, -0.62, 0); break;
    case 'arpa':
      ring(); arc(0.35, 0.05, Math.PI * 0.9, A, -0.55, Math.PI * 0.55); add(g, B(0.06, 0.7, 0.06), A, -0.3, -0.6, 0);
      for (let k = 0; k < 5; k++) add(g, B(0.015, 0.45 - k * 0.05, 0.015), Bm, -0.2 + k * 0.1, -0.62, 0); break;
    case 'cadena': for (let k = 0; k < 5; k++) add(g, Tor(0.12, 0.035, 3, 6), A, 0, -0.12 - k * 0.2, 0, 0, k % 2 ? Math.PI / 2 : 0, 0); add(g, Tor(0.2, 0.05, 4, 8), A, 0, -1.2, 0); break;
    case 'escarabajo':
      hang(0.15); add(g, facet(new THREE.SphereGeometry(0.3, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2)), m({ color: a, emissive: a, emissiveIntensity: 0.2 }), 0, -0.6, 0, -Math.PI / 2, 0, 0).scale.set(1, 1.3, 0.6);
      add(g, S(0.12, 5, 4), Bm, 0, -0.25, 0.05);
      for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) add(g, B(0.2, 0.03, 0.03), Bm, sx * 0.3, -0.45 - k * 0.15, 0, 0, 0, sx * 0.4);
      break;
    case 'peon': hang(0.1); lathe([[0, 0.8], [0.12, 0.78], [0.14, 0.66], [0.08, 0.55], [0.1, 0.5], [0.08, 0.45], [0.16, 0.2], [0.24, 0.06], [0.24, 0]], A, -0.95); add(g, Cy(0.25, 0.25, 0.05, 8), Bm, 0, -0.95, 0); break;
    case 'bomba': hang(0.12); add(g, S(0.32, 7, 5), A, 0, -0.55, 0); add(g, Cy(0.08, 0.08, 0.12, 6), m({ color: '#5a5464' }), 0, -0.2, 0); add(g, S(0.06, 4, 3), glow(b), 0.06, -0.12, 0); break;
    case 'trompeta':
      hang(0.1); add(g, Cy(0.045, 0.045, 0.8, 5), A, 0, -0.55, 0, 0, 0, 0.2);
      add(g, C(0.2, 0.32, 8), A, 0.08, -1.0, 0, 0, 0, 0.2); add(g, B(0.25, 0.2, 0.02), Bm, -0.12, -0.55, 0.05); break;
    case 'caliz':
      lathe([[0, 0], [0.24, 0], [0.24, 0.05], [0.06, 0.12], [0.06, 0.42], [0.3, 0.55], [0.33, 0.85], [0.29, 0.85], [0.25, 0.6], [0, 0.53]], A, -1.22);
      add(g, Cy(0.28, 0.28, 0.03, 8), glow(b), 0, -0.43, 0); add(g, B(0.025, 0.36, 0.025), gold, 0, -0.18, 0); break;
    case 'martillo': hang(0.1); add(g, Cy(0.05, 0.05, 0.9, 5), Bm, 0, -0.6, 0); add(g, B(0.6, 0.28, 0.28), A, 0, -0.25, 0); break;
    case 'ankh':
      hang(0.08, gold); add(g, Tor(0.16, 0.06, 4, 8), A, 0, -0.3, 0).scale.y = 1.3;
      add(g, B(0.5, 0.1, 0.1), A, 0, -0.55, 0); add(g, B(0.1, 0.6, 0.1), A, 0, -0.88, 0); add(g, B(0.1, 0.1, 0.06), glow(b), 0, -0.55, 0.06); break;
    case 'corazon': {
      ring(-0.05);
      const s = new THREE.Shape();
      s.moveTo(0, -0.4); s.lineTo(-0.4, 0.04); s.quadraticCurveTo(-0.45, 0.35, -0.2, 0.36); s.quadraticCurveTo(-0.04, 0.36, 0, 0.16);
      s.quadraticCurveTo(0.04, 0.36, 0.2, 0.36); s.quadraticCurveTo(0.45, 0.35, 0.4, 0.04); s.lineTo(0, -0.4);
      const geo = facet(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 2 })); geo.center();
      add(g, geo, m({ color: a, emissive: a, emissiveIntensity: 0.3 }), 0, -0.52, 0); add(g, Tor(0.12, 0.03, 4, 8), m({ color: b }), 0, -0.2, 0); break;
    }
    case 'capa':
      hang(0.1); add(g, C(0.42, 0.95, 6), A, 0, -0.62, 0).scale.set(1, 1, 0.4);
      add(g, S(0.08, 5, 4), glow(b), 0, -0.22, 0.12); break;
    case 'serpiente':
      ring();
      for (let k = 0; k < 7; k++) add(g, S(0.1 - k * 0.006, 5, 4), A, Math.sin(k * 0.9) * 0.22, -0.2 - k * 0.13, 0);
      add(g, B(0.04, 0.04, 0.04), glow(b), -0.05, -0.2, 0.09); add(g, B(0.04, 0.04, 0.04), glow(b), 0.05, -0.2, 0.09); break;
    case 'iman':
      hang(0.12); arc(0.28, 0.1, Math.PI, A, -0.45, Math.PI);
      for (const sx of [-1, 1]) add(g, B(0.2, 0.2, 0.2), Bm, sx * 0.28, -0.52, 0); break;
    case 'guadana':
      hang(0.08); add(g, Cy(0.04, 0.04, 1.1, 5), Bm, 0, -0.62, 0, 0, 0, 0.1);
      arc(0.38, 0.04, Math.PI * 0.6, m({ color: a, emissive: '#202030' }), -0.22, Math.PI * 0.2).scale.set(1, 0.6, 1); break;
    default:
      ring(-0.06); add(g, S(0.34, 8, 6), A, 0, -0.55, 0);
  }
}

/* ---------- tienda: exhibidores, mercader, moneda, corazón y objetos ---------- */
// cada reliquia se exhibe según lo que es: mesita con cojín, pilar de cristal, altar sagrado o jaula infernal
export function buildStand(type) {
  const g = new THREE.Group();
  const gold = M({ color: '#e0b030' });
  let itemY = 1.5, spin = null;
  if (type === 'mesa') {
    const wood = M({ map: noise('#6a4428', '#4e301a', '#86603a', 8) });
    add(g, Cy(0.42, 0.55, 0.5, 8), wood, 0, 0.25, 0);
    add(g, Cy(0.62, 0.62, 0.1, 8), wood, 0, 0.55, 0);
    add(g, B(0.9, 0.2, 0.9), M({ map: noise('#6a1a3a', '#4a0e28', '#8a2a4a', 8) }), 0, 0.7, 0, 0, Math.PI / 4, 0);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; add(g, B(0.09, 0.16, 0.09), gold, Math.sin(a) * 0.62, 0.6, Math.cos(a) * 0.62); }
    itemY = 1.45;
  } else if (type === 'cristal') {
    const stone = M({ map: noise('#3a3448', '#2a2436', '#4a4458', 8) });
    add(g, Cy(0.6, 0.7, 0.2, 6), stone, 0, 0.1, 0);
    add(g, Cy(0.3, 0.38, 0.8, 6), stone, 0, 0.6, 0);
    add(g, Cy(0.5, 0.4, 0.15, 6), stone, 0, 1.05, 0);
    const cry = M({ color: '#4ff0ff', emissive: '#1a7a8a' });
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * Math.PI * 2;
      add(g, C(0.12, 0.55 + (k % 2) * 0.35, 4), cry, Math.sin(a) * 0.62, 0.35, Math.cos(a) * 0.62, Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35);
    }
    spin = add(g, Tor(0.72, 0.03, 3, 16), M({ color: '#a070ff', emissive: '#7040ff' }), 0, 1.75, 0, Math.PI / 2, 0, 0);
    itemY = 1.8;
  } else if (type === 'altar') {
    const marble = M({ map: noise('#e8e4f0', '#c8c4d8', '#ffffff', 8) });
    add(g, B(1.3, 0.2, 1.0), marble, 0, 0.1, 0);
    add(g, B(1.0, 0.6, 0.75), marble, 0, 0.5, 0);
    add(g, B(1.04, 0.08, 0.79), gold, 0, 0.62, 0);
    add(g, B(1.2, 0.12, 0.9), marble, 0, 0.86, 0);
    for (const sx of [-1, 1]) {
      add(g, Cy(0.08, 0.08, 0.36, 6), M({ color: '#f4efe6' }), sx * 0.46, 1.1, 0.28);
      add(g, C(0.06, 0.16, 4), M({ color: '#ffd23f', emissive: '#ffb020' }), sx * 0.46, 1.36, 0.28);
      add(g, S(0.26, 5, 4), M({ color: '#ffffff', emissive: '#606070' }), sx * 0.62, 1.05, -0.36, 0, 0, sx * 0.5).scale.set(1.6, 0.7, 0.25);
    }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.85, 4.4, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = 3.1;
    g.add(beam);
    spin = add(g, Tor(0.32, 0.04, 3, 12), M({ color: '#ffe27a', emissive: '#a08020' }), 0, 2.55, 0, Math.PI / 2, 0, 0);
    itemY = 1.8;
  } else {                                                    // jaula
    const iron = M({ color: '#3a3442' });
    add(g, Cy(0.85, 0.9, 0.22, 10), iron, 0, 0.11, 0);
    add(g, Cy(0.62, 0.62, 0.24, 10), M({ color: '#5a0a0a', emissive: '#a01010' }), 0, 0.13, 0);
    for (let k = 0; k < 10; k++) {
      const a = (k + 0.5) / 10 * Math.PI * 2;
      add(g, B(0.06, 1.85, 0.06), iron, Math.sin(a) * 0.74, 1.15, Math.cos(a) * 0.74);
    }
    for (const y of [0.35, 2.05]) add(g, Tor(0.74, 0.045, 3, 10), iron, 0, y, 0, Math.PI / 2, 0, 0);
    add(g, C(0.8, 0.5, 10), iron, 0, 2.33, 0);
    add(g, Tor(0.12, 0.04, 3, 6), iron, 0, 2.66, 0);
    for (let k = 0; k < 4; k++) add(g, C(0.05, 0.22, 3), M({ color: '#ff6a2a', emissive: '#ff3a10' }), Math.sin(k * 1.6) * 0.4, 0.33, Math.cos(k * 1.6) * 0.4);
    const l = new THREE.PointLight('#ff3020', 7, 3.2, 2);
    l.position.y = 1.1;
    g.add(l);
    itemY = 1.15;
  }
  return { group: g, itemY, spin };
}

// el mercader encapuchado, con las manos sobre el borde de su mesa
export function buildMerchant(z0, rim) {
  const root = new THREE.Group(), head = new THREE.Group();
  const cloak = M({ map: noise('#3a2a20', '#2a1c14', '#4a3a2a') });
  const skin = M({ map: noise('#8a9a7a', '#7a8a6a', '#9aaa8a', 8) });
  add(root, B(5.4, 5, 2.4), cloak, 0, -0.3, z0 - 2.2);
  add(root, Cy(2.3, 2.8, 0.9, 6), cloak, 0, 2.5, z0 - 2.1);
  head.position.set(0, 3.9, z0 - 1.9);
  root.add(head);
  add(head, S(1.8, 6, 5), cloak, 0, 0, -0.2).scale.set(1, 1.2, 1);
  add(head, C(0.8, 1.6, 4), cloak, 0, 1.9, -0.8, -0.6, 0, 0);
  add(head, B(1.9, 1.8, 0.4), M({ color: '#0a0810' }), 0, -0.15, 1.4);
  add(head, Tor(1.1, 0.28, 4, 8), cloak, 0, -0.15, 1.45);
  const eye = M({ color: '#ffd23f', emissive: '#ffb020', emissiveIntensity: 1.2 });
  for (const sx of [-1, 1]) add(head, B(0.34, 0.14, 0.1), eye, sx * 0.42, 0.1, 1.66, 0, 0, sx * -0.15);
  add(head, C(0.17, 0.7, 4), skin, 0, -0.35, 1.8, Math.PI / 2 + 0.5, 0, 0);
  add(head, C(0.55, 1.6, 5), M({ map: noise('#b8b4c0', '#98949f', '#d8d4e0', 8) }), 0, -1.6, 1.4, Math.PI, 0, 0);
  const hands = [-1, 1].map(sx => {
    const h = makeHand(skin, M({ color: '#2a2018' }), { bony: true });
    h.scale.set(-sx, 1, 1);
    h.position.set(sx * 3.3, rim + 0.27, z0 - 0.55);
    root.add(h);
    return h;
  });
  const a = new THREE.Vector3(), b = new THREE.Vector3(), mid = new THREE.Vector3();
  [-1, 1].forEach((sx, k) => {
    a.set(sx * 2.5, 2.4, z0 - 2.1);
    b.copy(hands[k].position).add(new THREE.Vector3(0, 0.15, -0.6));
    const e = a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(sx * 1.1, 0.6, -0.6));
    for (const [p, q, w] of [[a, e, 0.95], [e, b, 0.8]]) {
      const seg = add(root, B(1, 1, 1), cloak);
      seg.position.copy(mid.copy(p).add(q).multiplyScalar(0.5));
      seg.lookAt(q);
      seg.scale.set(w, w, p.distanceTo(q) + w * 0.4);
    }
  });
  const coin = M({ color: '#e0b030' });
  for (let k = 0; k < 7; k++) add(root, Cy(0.22, 0.22, 0.07, 8), coin, -3.6 + Math.sin(k) * 0.15, 0.04 + k * 0.075, z0 + 0.9 + Math.cos(k * 2) * 0.1);
  return { root, head };
}

// óbolo del abismo: la moneda del juego
export function buildCoin() {
  const g = new THREE.Group();
  const face = M({ map: paint(16, 16, P => {
    P.rect(0, 0, 16, 16, '#c08a18');
    P.ell(8, 8, 6.6, 6.6, '#f0c840');
    P.tri(8, 3, 2.6, 12.4, 13.4, 12.4, '#8a5a10');
    P.tri(8, 5.6, 4.9, 11, 11.1, 11, '#f0c840');
    P.rect(7, 8, 2, 2, '#5b2a86');
  }) });
  add(g, Cy(0.5, 0.5, 0.14, 8), [M({ color: '#a87818' }), face, face], 0, 0, 0, Math.PI / 2, 0, 0);
  return g;
}

// corazón de cristal facetado (lleno o vacío)
export function buildHeart(full) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.55); s.lineTo(-0.55, 0.05);
  s.quadraticCurveTo(-0.62, 0.48, -0.28, 0.5); s.quadraticCurveTo(-0.05, 0.5, 0, 0.22);
  s.quadraticCurveTo(0.05, 0.5, 0.28, 0.5); s.quadraticCurveTo(0.62, 0.48, 0.55, 0.05); s.lineTo(0, -0.55);
  const geo = facet(new THREE.ExtrudeGeometry(s, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.07, bevelSegments: 1, curveSegments: 2 }));
  geo.center();
  const g = new THREE.Group();
  add(g, geo, full ? M({ color: '#e02a3a', emissive: '#3a0008' }) : M({ color: '#3a2a46' }));
  if (full) add(g, B(0.14, 0.12, 0.05), M({ color: '#ffd0d0', emissive: '#ffa0a0' }), -0.27, 0.2, 0.26);
  return g;
}

export function buildPotion() {
  const g = new THREE.Group();
  add(g, S(0.42, 7, 5), M({ color: '#d02040', emissive: '#500010' }), 0, 0.42, 0);
  add(g, Cy(0.13, 0.16, 0.35, 6), M({ color: '#c8d0e0' }), 0, 0.92, 0);
  add(g, Cy(0.15, 0.12, 0.14, 6), M({ color: '#8a5a30' }), 0, 1.14, 0);
  add(g, B(0.1, 0.1, 0.06), M({ color: '#ffffff', emissive: '#ffffff' }), -0.16, 0.58, 0.38);
  return g;
}

export function buildBell() {
  const g = new THREE.Group();
  const pts = [[0, 0.75], [0.12, 0.72], [0.24, 0.58], [0.3, 0.3], [0.44, 0.06], [0.46, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  const bell = add(g, facet(new THREE.LatheGeometry(pts, 8)), M({ color: '#e0b030', side: THREE.DoubleSide }), 0, 0.12, 0);
  add(g, Cy(0.6, 0.65, 0.12, 8), M({ map: noise('#6a4428', '#4e301a', '#86603a', 8) }), 0, 0.06, 0);
  add(g, Cy(0.06, 0.08, 0.3, 6), M({ color: '#5a3a20' }), 0, 1.0, 0);
  add(g, S(0.1, 5, 4), M({ color: '#5a3a20' }), 0, 1.2, 0);
  return { group: g, bell };
}

// caja del mercader: cofre tallado con esquinas de oro, cerradura con ojo que brilla y runas que orbitan
export function buildChest() {
  const g = new THREE.Group();
  const wood = M({ map: noise('#5a2a4a', '#3e1a32', '#7a3a62', 8, 0.35) });
  const iron = M({ color: '#3a3446' });
  const gold = M({ color: '#e0b030' });
  const W = 1.5, H = 0.8, D = 1.0;
  add(g, B(W, H, D), wood, 0, H / 2 + 0.12, 0);
  add(g, B(W + 0.12, 0.12, D + 0.12), M({ map: noise('#3a2433', '#2a1626', '#4a2e40', 8) }), 0, 0.06, 0);      // zócalo
  for (const x of [-0.45, 0.45]) add(g, B(0.12, H + 0.02, D + 0.04), iron, x, H / 2 + 0.12, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, B(0.2, 0.2, 0.2), gold, sx * (W / 2 - 0.04), 0.2, sz * (D / 2 - 0.04));
  // frente: placa con calavera de d20
  const plate = M({ map: paint(16, 16, P => {
    P.rect(0, 0, 16, 16, '#e0b030'); P.rect(1, 1, 14, 14, '#a87818');
    P.tri(8, 3, 3, 12, 13, 12, '#5a3a10'); P.tri(8, 5, 5, 11, 11, 11, '#e0b030'); P.rect(7, 8, 2, 2, '#5b2a86');
  }) });
  add(g, B(0.5, 0.42, 0.06), [gold, gold, gold, gold, plate, gold], 0, H / 2 + 0.06, D / 2 + 0.03);
  const gem = add(g, facet(new THREE.OctahedronGeometry(0.11)), M({ color: '#c070ff', emissive: '#a040ff', emissiveIntensity: 0.9 }), 0, H + 0.08, D / 2 + 0.08);
  // tapa con bisagra atrás
  const lid = new THREE.Group();
  lid.position.set(0, H + 0.12, -D / 2);
  g.add(lid);
  add(lid, facet(new THREE.CylinderGeometry(D / 2, D / 2, W, 6, 1, false, 0, Math.PI)), wood, 0, 0, D / 2, 0, 0, Math.PI / 2);
  for (const x of [-0.45, 0.45]) add(lid, facet(new THREE.CylinderGeometry(D / 2 + 0.03, D / 2 + 0.03, 0.12, 6, 1, false, 0, Math.PI)), iron, x, 0, D / 2, 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) add(lid, B(0.08, 0.22, D + 0.06), gold, sx * (W / 2 - 0.02), 0.1, D / 2);
  add(lid, B(0.18, 0.12, 0.12), gold, 0, 0.18, D + 0.02);
  // luz interior (se ve al abrir)
  const glow = add(g, B(W - 0.2, 0.05, D - 0.2), M({ color: '#ffe080', emissive: '#ffc040', emissiveIntensity: 1 }), 0, H + 0.08, 0);
  glow.visible = false;
  // anillo de runas flotando
  const ring = new THREE.Group();
  ring.position.y = 0.55;
  g.add(ring);
  const runeMat = M({ color: '#b070ff', emissive: '#8040e0', emissiveIntensity: 0.8 });
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2;
    add(ring, B(0.1, 0.18, 0.03), runeMat, Math.cos(a) * 1.15, Math.sin(k * 1.7) * 0.08, Math.sin(a) * 0.85, 0, -a + Math.PI / 2, 0);
  }
  return { group: g, lid, glow, ring, gem };
}

/* ---------- objetos de las trampas sobre la mesa ---------- */
export function buildHazard(type) {
  const g = new THREE.Group();
  switch (type) {
    case 'hongo': {                                    // hongo saltarín (radio 0.75)
      add(g, Cy(0.32, 0.42, 0.9, 7), M({ map: noise('#e8dcc0', '#c8bca0', '#fff4dc', 8) }), 0, 0.45, 0);
      const cap = paint(16, 8, P => { P.rect(0, 0, 16, 8, '#d02a6a'); for (const [x, y] of [[2, 2], [8, 1], [12, 4], [5, 5], [14, 1]]) P.rect(x, y, 2, 2, '#f4efe6'); });
      add(g, facet(new THREE.SphereGeometry(0.8, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2)), M({ map: cap, emissive: '#300818' }), 0, 0.85, 0).scale.y = 0.75;
      add(g, Cy(0.78, 0.78, 0.08, 9), M({ color: '#f0d0e0' }), 0, 0.86, 0);
      break;
    }
    case 'muro': {                                     // muro de huesos 3 x 1.2 x 0.5
      const bone = M({ map: noise('#e8e0d0', '#c8c0b0', '#a8a090', 8, 0.4) });
      add(g, B(3, 1.2, 0.5), bone, 0, 0.6, 0);
      for (let k = 0; k < 4; k++) add(g, B(0.5, 0.42, 0.52), M({ map: paint(8, 8, P => { P.rect(0, 0, 8, 8, '#e8e0d0'); P.rect(1, 2, 2, 2, '#141018'); P.rect(5, 2, 2, 2, '#141018'); P.rect(3, 5, 2, 1, '#141018'); }) }), -1.1 + k * 0.73, 1.0, 0.02);
      break;
    }
    case 'bomba': {                                    // bomba con mecha (radio 0.45)
      add(g, S(0.45, 7, 5), M({ color: '#2a2433' }), 0, 0.45, 0);
      add(g, Cy(0.12, 0.12, 0.16, 6), M({ color: '#5a5464' }), 0, 0.92, 0);
      add(g, B(0.05, 0.25, 0.05), M({ color: '#c8a050' }), 0.05, 1.1, 0, 0, 0, -0.4);
      g.userData.spark = add(g, S(0.09, 4, 3), M({ color: '#ffd040', emissive: '#ff8a20', emissiveIntensity: 1 }), 0.12, 1.24, 0);
      add(g, B(0.12, 0.12, 0.05), M({ color: '#ffffff', emissive: '#808080' }), -0.18, 0.6, 0.38);
      break;
    }
    case 'pendulo': {                                  // hacha colgando de una cadena (filo abajo, ~2.6 ancho)
      const steel = M({ color: '#c8c8d8', emissive: '#202028' });
      for (let k = 0; k < 10; k++) add(g, Tor(0.18, 0.06, 3, 6), M({ color: '#5a5464' }), 0, 2.0 + k * 0.42, 0, 0, k % 2 ? Math.PI / 2 : 0, 0);
      add(g, B(0.25, 1.4, 0.25), M({ color: '#5a3a20' }), 0, 1.3, 0);
      add(g, facet(new THREE.CylinderGeometry(1.3, 1.3, 0.16, 10, 1, false, Math.PI * 0.5, Math.PI)), steel, 0, 0.65, 0, Math.PI / 2, 0, 0);
      add(g, B(0.12, 0.12, 0.2), M({ color: '#a01818' }), 0.5, 0.2, 0.06);
      break;
    }
    case 'tentaculo': {                                // tentáculo que sale de un hoyo
      const skin = M({ map: noise('#2a7a7a', '#1a5a5a', '#3a9a90', 8) });
      const suck = M({ color: '#e0a0b0' });
      add(g, Cy(0.95, 0.95, 0.05, 10), M({ color: '#0a1414' }), 0, 0.03, 0);
      const segs = [];
      let parent = g;
      for (let k = 0; k < 6; k++) {
        const s = new THREE.Group();
        s.position.y = k ? 0.55 : 0.1;
        parent.add(s);
        add(s, Cy(0.42 - k * 0.06, 0.48 - k * 0.06, 0.6, 6), skin, 0, 0.3, 0);
        add(s, S(0.08, 4, 3), suck, 0, 0.3, 0.42 - k * 0.06);
        segs.push(s); parent = s;
      }
      add(parent, C(0.12, 0.5, 5), skin, 0, 0.85, 0);
      g.userData.segs = segs;
      break;
    }
    case 'iman': {                                     // imán gigante en la esquina
      const red = M({ color: '#c0302a' });
      add(g, facet(new THREE.TorusGeometry(0.8, 0.32, 4, 10, Math.PI)), red, 0, 1.2, 0, 0, 0, Math.PI);
      for (const sx of [-1, 1]) add(g, B(0.64, 0.5, 0.64), M({ color: '#d8d8e8' }), sx * 0.8, 1.15, 0);
      add(g, B(2.3, 0.3, 0.9), M({ color: '#3a3446' }), 0, 0.15, 0);
      break;
    }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
