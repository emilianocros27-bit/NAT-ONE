// Equipo de cada jefe: lo que lleva a la espalda, lo que flota a su lado y lo que se mueve solo.
// La silueta debe reconocerse en negro, sin ver la cara.
import * as THREE from 'three';
import { M, C as cone, S as ball, Cy as drum, Tor as hoop, add, noise } from './models.js';
import { boxGeo } from './sculpt.js';

// mismas piezas, con más caras y las aristas matadas
const B = (w, h, d) => { const g = boxGeo(w, h, d).toNonIndexed(), p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) * 0.4; uv[i * 2 + 1] = p.getY(i) * 0.4; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
const C = (r, h, n = 6) => cone(r, h, Math.max(6, n)), S = (r, a = 9, b = 6) => ball(r, Math.max(9, a), Math.max(6, b)), Cy = (a, b, h, n = 9) => drum(a, b, h, n === 4 ? 4 : Math.max(9, n)), Tor = (r, t, a = 5, n = 12) => hoop(r, t, Math.max(5, a), Math.max(12, n));

export function dressBoss(id, { body, head, z0, eye }) {
  const live = [];                                         // funciones (t, A, dt) que animan piezas
  const z = z0 - 6.6;                                      // justo detrás del cuerpo
  const mat = (c, d, l) => M(d ? { map: noise(c, d, l) } : { color: c });
  const group = (x, y, zz, parent = body) => { const g = new THREE.Group(); g.position.set(x, y, zz); parent.add(g); return g; };
  const two = fn => [-1, 1].forEach(fn);
  const wood = mat('#6a4428', '#553420', '#7e5636'), steel = mat('#9aa0b4', '#7c8296', '#b8bed0'), gold = mat('#d8a63c'), bone = mat('#e6dcc4', '#c8bca0', '#f6eeda'), ink = mat('#1e1828');
  const flame = (parent, x, y, zz, s, c1 = '#ff8a2a', c2 = '#ffe07a') => {
    const g = group(x, y, zz, parent);
    add(g, C(0.42 * s, 1.3 * s, 5), eye(c1), 0, 0.5 * s, 0); add(g, C(0.22 * s, 0.7 * s, 4), eye(c2), 0, 0.3 * s, 0.22 * s);
    const ph = Math.random() * 9;
    live.push((t, A) => { g.scale.set(1 + Math.sin(t * 13 + ph) * 0.1, 1 + Math.sin(t * 9 + ph) * 0.18 + A.rage * 0.35, 1); g.rotation.z = Math.sin(t * 6 + ph) * 0.12; });
    return g;
  };
  const flag = (x, y, c, sym, tilt) => {                   // estandarte rasgado que ondea
    const g = group(x, y, z - 0.4); g.rotation.z = tilt;
    add(g, Cy(0.11, 0.11, 6.4, 5), wood, 0, 0, 0); add(g, C(0.24, 0.7, 4), gold, 0, 3.5, 0); add(g, B(2, 0.16, 0.16), wood, 0, 2.8, 0.1);
    const rows = [0, 1, 2, 3].map(k => { const r = group(0, 2.7 - k * 0.72, 0.15, g); add(r, B(1.8 - (k === 3 ? 0.7 : 0), 0.74, 0.08), c, k === 3 ? -0.3 : 0, -0.36, 0); if (k === 1) add(r, B(0.62, 0.62, 0.1), sym, 0, -0.4, 0.05, 0, 0, Math.PI / 4); return r; });
    live.push(t => rows.forEach((r, k) => { r.position.x = Math.sin(t * 2.2 - k * 0.7 + x) * 0.07 * k; r.rotation.y = Math.sin(t * 2 - k * 0.6 + x) * 0.14 * k; }));
  };
  const orbit = (n, rx, ry, cy, make, speed = 0.5) => {     // cosas que giran alrededor de la cabeza
    const all = Array.from({ length: n }, (_, k) => { const g = group(0, cy, z0 - 4.4); make(g, k); return g; });
    live.push((t, A) => all.forEach((g, k) => { const a = t * speed * (1 + A.rage) + k * Math.PI * 2 / n; g.position.set(Math.cos(a) * rx, cy + Math.sin(a * 2) * 0.35 + Math.sin(a) * ry, z0 - 4.4 + Math.sin(a) * 2.1); g.rotation.y = Math.sin(t + k) * 0.6; }));
  };
  const skull = (g, s, glow) => { add(g, B(0.95 * s, 0.85 * s, 0.85 * s), bone, 0, 0, 0); add(g, B(0.6 * s, 0.32 * s, 0.6 * s), bone, 0, -0.52 * s, 0.08 * s); two(k => add(g, B(0.24 * s, 0.26 * s, 0.1), glow, k * 0.23 * s, 0.02, 0.43 * s)); };

  switch (id) {
    case 'goblin': {                                        // botín a cuestas y estandartes de la horda
      flag(-3.5, 4.2, mat('#8a2a34', '#6c1e28', '#a43a42'), gold, 0.24); flag(3.6, 4.4, mat('#8a2a34', '#6c1e28', '#a43a42'), gold, -0.2);
      add(body, S(2, 7, 5), mat('#8a6a44', '#73563a', '#a07e54'), 1.2, 4.7, z).scale.set(1.2, 1, 0.8);
      for (const [x, y] of [[0.3, 6.5], [1.1, 6.75], [1.9, 6.45]]) add(body, Cy(0.36, 0.36, 0.14, 8), gold, x, y, z + 0.6, 1.2, 0, x);
      two(k => { add(body, S(0.95, 6, 4), steel, k * 3.1, 4, z0 - 4); add(body, C(0.24, 0.9, 4), bone, k * 3.3, 5, z0 - 4, 0, 0, -k * 0.3); });
      break;
    }
    case 'ogro': {                                          // garrote con clavos y collar de cráneos
      const club = group(3.6, 6.6, z); club.rotation.z = -0.5;
      add(club, Cy(0.95, 0.42, 5, 7), wood, 0, 0.6, 0); add(club, Tor(0.93, 0.16, 4, 8), steel, 0, 2.1, 0, Math.PI / 2); add(club, Tor(0.8, 0.16, 4, 8), steel, 0, 0.9, 0, Math.PI / 2);
      for (let k = 0; k < 9; k++) { const a = k * 2.4; add(club, C(0.2, 0.75, 4), steel, Math.cos(a) * 1.05, 1.4 + (k % 3) * 0.7, Math.sin(a) * 1.05, 0, 0, -Math.cos(a) * 1.5); }
      live.push((t, A) => { club.rotation.z = -0.5 + Math.sin(t * 1.2) * 0.04 - A.lunge * 0.5; });
      for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) { const g = group(x, 3.5 - 0.35 * (2.2 - Math.abs(x)), z0 - 2.55); skull(g, 0.75, ink); }
      add(body, S(1.35, 6, 4), mat('#5a4a5a', '#463a48', '#70606e'), -4.3, 4.9, z0 - 4.2).scale.y = 0.7;
      break;
    }
    case 'bruja': {                                         // cuervo, faroles y frascos que hierven
      const crow = group(-3.3, 5.2, z0 - 3.8); add(crow, S(0.62, 6, 4), ink, 0, 0, 0).scale.set(0.85, 1.2, 1.2); add(crow, S(0.42, 6, 4), ink, 0, 0.85, 0.3); add(crow, C(0.16, 0.6, 4), gold, 0, 0.8, 0.85, Math.PI / 2); add(crow, B(0.1, 0.1, 0.1), eye('#ff5a4a'), 0.22, 0.98, 0.6); add(crow, B(0.5, 0.16, 1), ink, 0, -0.5, -0.7, 0.4);
      live.push(t => { crow.children[1].rotation.y = crow.children[2].rotation.z = Math.sin(t * 0.9) > 0.6 ? 0.8 : 0; crow.position.y = 5.2 + (Math.sin(t * 3.1) > 0.97 ? 0.16 : 0); });
      orbit(3, 4.6, 0.7, 7, (g, k) => { add(g, Cy(0.42, 0.42, 0.75, 6), mat(['#3a8a6a', '#7a4ab0', '#a03a5a'][k]), 0, 0, 0); add(g, Cy(0.18, 0.18, 0.42, 6), bone, 0, 0.55, 0); add(g, S(0.3, 6, 4), eye(['#8affc8', '#d09aff', '#ff8ab0'][k]), 0, -0.05, 0.3); }, 0.45);
      const broom = group(3.2, 5, z); broom.rotation.z = -0.35; add(broom, Cy(0.13, 0.13, 7, 5), wood, 0, 0, 0); add(broom, C(0.85, 2, 6), mat('#c09a50', '#a07e3c', '#d8b468'), 0, 4, 0, Math.PI);
      break;
    }
    case 'liche': {                                         // halo de hueso y libros que pasan páginas
      const halo = group(0, 7.4, z); add(halo, Tor(3.1, 0.16, 4, 20), gold, 0, 0, 0);
      for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; add(halo, C(0.2, k % 3 ? 0.8 : 1.5, 4), k % 3 ? bone : eye('#70e0ff'), Math.cos(a) * 3.4, Math.sin(a) * 3.4, 0, 0, 0, a - Math.PI / 2); }
      live.push((t, A) => { halo.rotation.z = t * (0.12 + A.rage * 0.4); });
      orbit(2, 4.7, 0.5, 5.6, (g, k) => { add(g, B(1.3, 0.16, 1), mat(k ? '#7a2a3a' : '#2a4a7a'), 0, -0.1, 0, 0.5); two(s => add(g, B(0.6, 0.12, 0.85), bone, s * 0.3, 0.05, 0, 0.5, 0, s * 0.2)); add(g, B(0.3, 0.05, 0.3), eye('#9ff3ff'), 0, 0.4, 0.2, 0.5); }, 0.35);
      two(k => add(body, S(1.05, 6, 4), mat('#2a3058', '#1e2446', '#3a426e'), k * 3, 4.1, z0 - 4.1).scale.set(1.2, 0.8, 1));
      break;
    }
    case 'hierro': {                                        // espadón a la espalda, capa y chimeneas
      const sw = group(2.7, 6.4, z - 0.2); sw.rotation.z = -0.55; add(sw, B(1, 6, 0.28), steel, 0, -2.4, 0); add(sw, B(2.9, 0.42, 0.5), gold, 0, 0.75, 0); add(sw, Cy(0.2, 0.2, 1.7, 6), ink, 0, 1.75, 0); add(sw, S(0.42, 6, 4), eye('#ff9f1c'), 0, 2.75, 0);
      const cape = [0, 1, 2, 3, 4].map(k => add(body, B(1.7, 6.4, 0.2), mat(k % 2 ? '#7a2424' : '#6a1e20'), -3.2 + k * 1.6, 1.5, z - 0.5));
      live.push(t => cape.forEach((c, k) => { c.rotation.x = 0.08 + Math.sin(t * 1.6 + k) * 0.05; }));
      two(k => { add(body, S(1.5, 7, 5), steel, k * 4, 4.2, z0 - 4.3).scale.y = 0.85; add(body, C(0.3, 1.4, 4), steel, k * 4.4, 5.7, z0 - 4.3, 0, 0, -k * 0.35); add(body, Cy(0.35, 0.42, 1.9, 6), ink, k * 1.9, 6, z); flame(body, k * 1.9, 6.9, z, 0.6); });
      break;
    }
    case 'dragon': {                                        // cresta de púas, cola y pecho de brasas
      for (let k = 0; k < 5; k++) add(body, C(0.5 - k * 0.04, 1.9 - k * 0.18, 4), ink, 0, 7.2 - k * 1.1, z - 0.2 - k * 0.15, -0.5);
      for (let k = 0; k < 3; k++) add(body, B(2 - k * 0.3, 0.2, 0.2), eye('#ffb030'), 0, 2.8 + k * 0.62, z0 - 2.55);
      const tail = Array.from({ length: 8 }, (_, k) => add(body, S(0.95 - k * 0.09, 6, 4), mat('#a83020', '#8a2418', '#c04028'), 0, 0, 0)); const tip = add(body, C(0.6, 1.4, 4), ink);
      live.push((t, A) => { tail.forEach((s, k) => s.position.set(-2.2 - k * 0.66, 2 + k * 0.72 + Math.sin(t * (1.4 + A.rage * 2) + k * 0.5) * 0.12 * k, z - 0.8)); tip.position.copy(tail[7].position); tip.position.y += 0.75; });
      two(k => { for (let i = 0; i < 3; i++) add(body, C(0.34, 1.2, 4), bone, k * (2.9 + i * 0.7), 4.9 - i * 0.35, z0 - 4.4, 0, 0, -k * (0.3 + i * 0.25)); });
      break;
    }
    case 'arana': {                                         // seis patas arqueadas y abdomen con reloj de arena
      const leg = mat('#4a3c5e', '#382c4a', '#604e78'), joint = eye('#ff4a5a');
      two(s => { for (let k = 0; k < 3; k++) { const g = group(s * 1.9, 3.7 + k * 0.5, z0 - 5 - k * 0.5); const a = add(g, B(0.42, 3.9, 0.42), leg, s * 1.35, 1.3, 0, 0, 0, -s * 0.85); const j = add(g, S(0.33, 5, 4), joint, s * 2.8, 2.6, 0); const b2 = add(g, C(0.3, 5.2, 4), leg, s * 3.5, 0.15, 0.2, 0, 0, Math.PI + s * 0.28);
        live.push((t, A) => { g.rotation.z = s * (Math.sin(t * (2.2 + A.rage * 5) + k * 1.9) * 0.07 + k * 0.17 - 0.12); }); } });
      const ab = add(body, S(3, 9, 6), mat('#2c2040', '#1e152e', '#3e3056'), 0, 6, z - 1.7); ab.scale.set(1, 0.95, 0.9);
      add(body, C(0.75, 1.1, 4), eye('#ff334d'), 0, 7.7, z + 0.8); add(body, C(0.75, 1.1, 4), eye('#ff334d'), 0, 6.9, z + 1, Math.PI);
      break;
    }
    case 'miconido': {                                      // colonia de setas luminosas en los hombros
      const cap = mat('#8a4ab0', '#70389a', '#a866cc');
      two(s => { [[2.6, 4.6, 0.95], [3.7, 4.2, 0.65], [3.1, 5.4, 0.5]].forEach(([x, y, r], k) => { const g = group(s * x, y, z0 - 4.6 - k * 0.4); add(g, Cy(r * 0.32, r * 0.42, r * 1.5, 6), bone, 0, 0, 0); add(g, C(r * 1.15, r, 7), cap, 0, r * 1.05, 0); add(g, S(r * 0.22, 5, 4), eye('#cbfc75'), r * 0.4, r * 1.05, r * 0.6); live.push(t => { g.rotation.z = Math.sin(t * 1.5 + k + s) * 0.09; g.scale.y = 1 + Math.sin(t * 2.4 + k * 2) * 0.05; }); }); });
      orbit(5, 4.8, 1.4, 6.4, g => add(g, S(0.16, 5, 4), eye('#d8ff8a'), 0, 0, 0), 0.3);
      break;
    }
    case 'harpia': {                                        // penacho de cola y plumas al viento
      const f1 = mat('#5a7aa0', '#486488', '#7494b8'), f2 = mat('#c8dcec', '#a8c0d6', '#e4f0fa');
      const fan = group(0, 3.2, z - 0.8); for (let k = -3; k <= 3; k++) { const g = group(0, 0, 0, fan); g.rotation.z = -k * 0.3; add(g, B(0.72, 5.4, 0.14), f1, 0, 3.8, -Math.abs(k) * 0.1); add(g, B(0.5, 1.3, 0.16), f2, 0, 6.2, -Math.abs(k) * 0.1); live.push(t => { g.rotation.z = -k * (0.3 + Math.sin(t * 1.4) * 0.025); }); }
      orbit(4, 5, 1.6, 5.6, g => add(g, B(0.2, 0.8, 0.06), f2, 0, 0, 0, 0, 0, 0.7), 0.7);
      two(s => add(body, Tor(0.5, 0.1, 4, 8), gold, s * 2.6, 3.9, z0 - 3, Math.PI / 2));
      break;
    }
    case 'kobold': {                                        // mochila de dinamita con la mecha encendida
      const pack = group(0, 4.4, z); add(pack, B(3.6, 3.4, 1.5), wood, 0, 0, 0); for (const y of [-0.9, 0.9]) add(pack, B(3.8, 0.35, 1.7), ink, 0, y, 0);
      for (let k = 0; k < 5; k++) { const g = group(-1.4 + k * 0.7, 2.5 + (k % 2) * 0.35, 0, pack); add(g, Cy(0.31, 0.31, 1.9, 6), mat('#c03a2c', '#a02c22', '#d85444'), 0, 0, 0); add(g, Cy(0.05, 0.05, 0.5, 4), bone, 0, 1.15, 0); }
      const sp = add(pack, S(0.26, 5, 4), eye('#ffe07a'), 0, 4.2, 0.1); live.push((t, A) => sp.scale.setScalar(0.7 + Math.random() * (0.7 + A.rage)));
      const wr = group(3.5, 5, z + 0.2); wr.rotation.z = -0.4; add(wr, B(0.42, 4.6, 0.3), steel, 0, 0, 0); two(s => add(wr, B(0.42, 1.1, 0.3), steel, s * 0.52, 2.7, 0, 0, 0, -s * 0.2));
      two(s => add(body, S(0.8, 6, 4), mat('#8a5a34', '#744a2a', '#a06e44'), s * 2.7, 3.7, z0 - 4).scale.y = 0.8);
      break;
    }
    case 'reina': {                                         // trono de carámbanos y copos que orbitan
      const ice = mat('#8ac8ea', '#6cb0d8', '#b8e6fa'), pale = mat('#d6f2ff', '#b8e0f4', '#f2fcff');
      for (let k = -4; k <= 4; k++) { const h = 7.6 - Math.abs(k) * 0.95 + (k % 2 ? 0 : 1); add(body, C(0.6, h, 4), k % 2 ? pale : ice, k * 0.95, 2.6 + h / 2, z - 0.6 - Math.abs(k) * 0.05, 0, 0, -k * 0.09); }
      orbit(5, 4.8, 1.1, 6.6, g => { for (let k = 0; k < 3; k++) add(g, B(0.75, 0.13, 0.08), pale, 0, 0, 0, 0, 0, k * Math.PI / 3); live.push(t => { g.rotation.z = t; }); }, 0.35);
      two(s => { for (let k = 0; k < 3; k++) add(body, C(0.3, 1.6 - k * 0.3, 4), ice, s * (2.5 + k * 0.55), 4.7 - k * 0.3, z0 - 4.2, 0, 0, -s * (0.4 + k * 0.3)); });
      break;
    }
    case 'mimico': {                                        // tesoro desbordado y monedas que flotan
      for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 0.9 + (k % 5) * 0.62; add(body, Cy(0.42, 0.42, 0.15, 8), gold, Math.cos(a) * r, 3.9 + (k % 4) * 0.22, z + Math.sin(a) * 0.7, 1 + (k % 3) * 0.4, 0, a); }
      two(s => { add(body, Cy(0.3, 0.42, 1.7, 6), gold, s * 2.8, 4.7, z + 0.3); add(body, S(0.62, 6, 4), gold, s * 2.8, 5.7, z + 0.3); add(body, B(0.55, 0.55, 0.55), eye(s < 0 ? '#ff5a8a' : '#5affc0'), s * 1.9, 4.8, z + 0.7, 0.6, 0.6); });
      orbit(6, 4.6, 1.2, 6.4, (g, k) => { add(g, Cy(0.36, 0.36, 0.12, 8), gold, 0, 0, 0, Math.PI / 2); live.push(t => { g.children[0].rotation.z = t * 3 + k; }); }, 0.55);
      break;
    }
    case 'nigromante': {                                    // cráneos que orbitan y lápidas a la espalda
      orbit(4, 4.7, 0.9, 6.7, g => skull(g, 0.9, eye('#9ff3a0')), 0.5);
      const st = mat('#4c5a54', '#3c4843', '#627068');
      [[-3.3, 0.16, 4.6], [3.4, -0.12, 4.2], [0, 0, 6]].forEach(([x, rz, h]) => { add(body, B(2.1, h, 0.6), st, x, h / 2 + 1.4, z - 0.6, 0, 0, rz); add(body, Cy(1.05, 1.05, 0.6, 10), st, x - rz * h / 2, h + 1.4, z - 0.6, Math.PI / 2); });
      for (let k = -2; k <= 2; k++) add(body, B(1.4 - Math.abs(k) * 0.14, 0.2, 0.2), bone, 0, 2.9 + k * 0.42, z0 - 2.4);
      break;
    }
    case 'titan': {                                         // columnas rotas, un árbol y runas que laten
      const st = mat('#8a8474', '#706a5c', '#a49e8c'), leaf = mat('#4c8a44', '#3a7036', '#66a45a');
      two(s => { const h = s < 0 ? 6.6 : 5; add(body, Cy(0.95, 1.05, h, 8), st, s * 3.4, 2.2 + h / 2, z - 0.5, 0, 0, -s * 0.07); add(body, B(2.6, 0.6, 2), st, s * 3.6, 2.5 + h, z - 0.5, 0, 0, -s * 0.07); add(body, S(1.8, 6, 4), st, s * 4.3, 4, z0 - 4.4).scale.y = 0.8; add(body, S(1.35, 6, 4), leaf, s * 4.3, 5.05, z0 - 4.4).scale.y = 0.45; });
      add(body, Cy(0.22, 0.36, 2, 5), wood, 4.3, 6.2, z0 - 4.6, 0, 0, -0.12); const tr = group(4.4, 7.4, z0 - 4.6); add(tr, S(1.15, 6, 5), leaf, 0, 0, 0); add(tr, S(0.75, 6, 4), leaf, -0.75, 0.55, 0.2); live.push(t => { tr.rotation.z = Math.sin(t * 1.1) * 0.06; });
      for (const [x, y] of [[-2.6, 2.2], [2.6, 2.2], [-3.2, 3.2], [3.2, 3.2]]) add(body, B(0.5, 0.5, 0.12), eye('#ffb84a'), x, y, z0 - 2.5, 0, 0, Math.PI / 4);
      break;
    }
    case 'verdugo': {                                       // cadenas, ganchos y capa oscura
      const cape = [0, 1, 2, 3].map(k => add(body, B(1.9, 6.6, 0.2), mat(k % 2 ? '#3a1420' : '#2e101a'), -2.8 + k * 1.87, 1.7, z - 0.4)); live.push(t => cape.forEach((c, k) => { c.rotation.x = 0.1 + Math.sin(t * 1.3 + k) * 0.06; }));
      two(s => { const g = group(s * 3.5, 9.6, z); for (let k = 0; k < 7; k++) add(g, Tor(0.26, 0.09, 4, 6), steel, 0, -k * 0.46, 0, 0, k % 2 ? Math.PI / 2 : 0); add(g, Tor(0.55, 0.13, 4, 8), steel, 0, -3.6, 0, 0, 0, 0.6); add(g, C(0.2, 0.7, 4), steel, 0.5, -3.3, 0); live.push((t, A) => { g.rotation.z = Math.sin(t * 1.4 + s) * (0.1 + A.rage * 0.18); }); });
      two(s => { add(body, S(1.15, 6, 4), ink, s * 3.4, 4.2, z0 - 4).scale.y = 0.75; for (let k = 0; k < 3; k++) add(body, C(0.17, 0.7, 4), steel, s * (2.9 + k * 0.5), 5.1 - k * 0.12, z0 - 4, 0, 0, -s * k * 0.25); });
      break;
    }
    case 'vacio': {                                         // anillos y rocas atrapadas en su gravedad
      const rk = mat('#5a4a78', '#463a60', '#74629a');
      [[4.7, 0.13, 1.2], [5.5, 0.09, 1.35]].forEach(([r, w, tilt], k) => { const g = group(0, 6.2, z0 - 5); g.rotation.x = tilt; add(g, Tor(r, w, 4, 28), eye(k ? '#7a5aff' : '#e0a0ff'), 0, 0, 0); live.push((t, A) => { g.rotation.z = Math.sin(t * 0.6 + k * 2) * 0.22; g.scale.setScalar(1 + Math.sin(t * 2 + k) * 0.03 * (1 + A.rage * 2)); }); });
      orbit(6, 5, 1.8, 6.4, (g, k) => { add(g, S(0.34 + (k % 3) * 0.17, 5, 4), rk, 0, 0, 0); live.push(t => { g.children[0].rotation.set(t, t * 0.7, 0); }); }, 0.42);
      break;
    }
    case 'kraken': {                                        // tentáculos altos con ventosas
      const sk = mat('#1e8a8a', '#187272', '#30a6a0'), su = mat('#e8b8c0', '#d09aa6', '#f6d4d8');
      two(s => { for (let j = 0; j < 2; j++) { let p = group(s * (3.1 + j * 1.35), 1.4, z - 0.5 - j * 0.4); const segs = [p]; for (let k = 0; k < 7; k++) { const r = 0.72 - k * 0.085; add(p, Cy(r - 0.08, r, 1.25, 7), sk, 0, 0.6, 0); add(p, S(r * 0.42, 5, 4), su, -s * r * 0.3, 0.6, r * 0.8); if (k < 6) { p = group(0, 1.12, 0, p); segs.push(p); } }
        live.push((t, A) => segs.forEach((q, k) => { q.rotation.z = s * (k > 3 ? 0.34 : -0.1) + Math.sin(t * (1.3 + A.rage * 2) - k * 0.6 + j * 2 + s) * 0.13; })); } });
      break;
    }
    case 'demonio': {                                       // corona de fuego, cadenas y grietas de lava
      for (let k = -2; k <= 2; k++) flame(head, k * 0.72, 2.3 - Math.abs(k) * 0.12, -0.3, 1.25 - Math.abs(k) * 0.2, '#ff4a1a');
      two(s => { flame(body, s * 4, 4.9, z0 - 4.6, 1.15, '#ff5a1a'); for (let k = 0; k < 6; k++) add(body, Tor(0.3, 0.1, 4, 6), steel, s * (0.35 + k * 0.5), 3.9 - (5 - k) * 0.32, z0 - 2.3, 0, k % 2 ? Math.PI / 2 : 0, s * 0.6); });
      add(body, B(0.9, 0.9, 0.3), eye('#ff7a2a'), 0, 1.9, z0 - 2.2, 0, 0, Math.PI / 4);
      break;
    }
    case 'polilla': orbit(9, 5.2, 1.9, 5.6, (g, k) => add(g, B(0.2, 0.2, 0.2), eye(k % 2 ? '#acefdd' : '#ffe4a5'), 0, 0, 0, 0.7, 0.7), 0.4);
      two(s => { const g = group(s * 0.9, 4.2, z0 - 3); add(g, S(0.85, 6, 4), bone, 0, 0, 0).scale.set(1.2, 0.7, 0.8); }); break;
    case 'cangrejo': {                                      // arrecife vivo sobre el caparazón
      const co = [mat('#ff8a6a'), mat('#f0b84a'), mat('#e05a9a')];
      [[-2.2, 1.7, 0], [-1.1, 2.5, 1], [0.2, 1.8, 2], [1.4, 2.7, 0], [2.4, 1.6, 1]].forEach(([x, h, c], k) => { const g = group(x, 6, z + 0.2); add(g, Cy(0.17, 0.3, h, 5), co[c], 0, h / 2, 0); two(s => add(g, Cy(0.11, 0.17, h * 0.5, 5), co[c], s * 0.33, h * 0.75, 0, 0, 0, -s * 0.7)); live.push(t => { g.rotation.z = Math.sin(t * 1.2 + k) * 0.07; }); });
      orbit(5, 4.7, 1.8, 6.8, g => add(g, S(0.2, 6, 4), mat('#bff0ff'), 0, 0, 0), 0.25); break;
    }
    case 'buho': {                                          // luna creciente y llaves del umbral
      const mo = group(0, 8.2, z - 0.8); for (let k = 0; k < 15; k++) { const a = -0.55 + k * 0.3, w = 0.28 + Math.sin(k / 14 * Math.PI) * 0.75; add(mo, B(w, 0.95, 0.3), eye('#ffe2a0'), Math.cos(a - 1) * 3.2, Math.sin(a - 1) * 3.2 - 0.4, 0, 0, 0, a - 1); }
      orbit(3, 4.7, 0.8, 5.4, g => { add(g, Tor(0.3, 0.1, 4, 8), gold, 0, 0.5, 0); add(g, B(0.14, 1, 0.14), gold, 0, -0.25, 0); add(g, B(0.36, 0.14, 0.14), gold, 0.2, -0.65, 0); }, 0.4); break;
    }
    case 'faraon': {                                        // obeliscos y escarabajo solar
      const sa = mat('#d8c8a0', '#c0ae84', '#ece0be');
      two(s => { add(body, Cy(0.5, 0.95, 7, 4), sa, s * 3.7, 4.8, z - 0.5); add(body, C(0.62, 1, 4), eye('#8affea'), s * 3.7, 8.8, z - 0.5); for (let k = 0; k < 3; k++) add(body, B(0.4, 0.18, 0.1), ink, s * 3.7, 4 + k * 1.1, z + 0.25); });
      const sc = group(0, 10.4, z); add(sc, S(0.85, 7, 5), eye('#ffc84a'), 0, 0.7, 0); two(s => { for (let k = 0; k < 3; k++) add(sc, B(1.5 - k * 0.25, 0.3, 0.14), k % 2 ? gold : mat('#2a8a94'), s * (1.4 + k * 0.1), 0.1 - k * 0.32, 0, 0, 0, s * 0.25); }); live.push(t => { sc.position.y = 10.4 + Math.sin(t * 1.3) * 0.2; }); break;
    }
    case 'reloj': {                                         // engranes que giran y péndulos
      const gear = (x, y, r, dir, m) => { const g = group(x, y, z - 0.4); add(g, Tor(r, r * 0.17, 4, 14), m, 0, 0, 0); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; add(g, B(r * 0.3, r * 0.28, 0.3), m, Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2, 0, 0, 0, a); } for (let k = 0; k < 2; k++) add(g, B(r * 1.9, r * 0.14, 0.16), m, 0, 0, 0, 0, 0, k * Math.PI / 2); live.push((t, A) => { g.rotation.z = dir * (Math.floor(t * (2 + A.rage * 3)) + Math.min(1, (t * (2 + A.rage * 3) % 1) * 5)) * Math.PI / 10 / r; }); };
      gear(-3.2, 6.8, 1.7, 1, gold); gear(3.3, 5.8, 2.1, -1, mat('#a87a4c')); gear(-4, 3.9, 1.1, -1.3, steel);
      two(s => { const g = group(s * 4.6, 8.4, z); add(g, B(0.1, 3.2, 0.1), gold, 0, -1.6, 0); add(g, Cy(0.5, 0.5, 0.2, 10), gold, 0, -3.3, 0, Math.PI / 2); live.push(t => { g.rotation.z = Math.sin(t * Math.PI) * 0.35; }); }); break;
    }
    case 'eclipse': {                                       // corona solar rota y planetas muertos
      const co = group(0, 6.3, z - 0.6); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; add(co, C(0.32, k % 2 ? 1.7 : 2.9, 4), k % 2 ? eye('#ff8a3a') : eye('#ffd98a'), Math.cos(a) * 4.3, Math.sin(a) * 4.3, 0, 0, 0, a - Math.PI / 2); } live.push((t, A) => { co.rotation.z = -t * (0.08 + A.rage * 0.3); co.scale.setScalar(1 + Math.sin(t * 1.7) * 0.03); });
      orbit(3, 5.2, 1.2, 6.2, (g, k) => { add(g, S(0.5 + k * 0.1, 7, 5), mat(['#6a5a8a', '#8a4a4a', '#4a6a8a'][k]), 0, 0, 0); if (k === 1) add(g, Tor(0.95, 0.07, 4, 14), gold, 0, 0, 0, 1.2); }, 0.35); break;
    }
  }
  return live;
}
