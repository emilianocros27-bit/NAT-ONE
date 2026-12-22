// Suelos especiales de la mesa del jefe, en 3D: hoyos con fondo de verdad, lava hundida, hielo con grosor…
// Nada de esto cambia la física: el dado sigue rodando sobre el mismo plano; aquí solo se dibuja.
import * as THREE from 'three';
import { M, B, C, S, Cy, Tor, add, noise, paint, facet } from './models.js';
import { fuse } from './relics.js';

const TAU = Math.PI * 2, r = (a, b) => a + Math.random() * (b - a);
// orden: tapete (-3), máscara que borra su profundidad dentro del círculo (-2), interior del hoyo (-1) y luego todo lo demás
const maskMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthFunc: THREE.AlwaysDepth,
  vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'void main(){ gl_FragColor = vec4(0., 0., 0., 1.); gl_FragDepth = 1.; }' });
function hole(g, rad, seg = 14) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(rad, seg), maskMat);
  m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = -2; g.add(m);
}
const deep = o => { o.traverse(m => { m.renderOrder = -1; m.castShadow = false; }); return o; };   // va dentro del hoyo
// pared de roca que se oscurece hacia el fondo
function well(g, r0, r1, h, rock, seg = 14) {
  const geo = new THREE.CylinderGeometry(r0, r1, h, seg, 4, true), p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let k = 0; k < p.count; k++) { const f = ((p.getY(k) + h / 2) / h) ** 2.6 * 0.5 + 0.02; c.set([f, f, f], k * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.Mesh(facet(geo), M({ map: rock, vertexColors: true, side: THREE.BackSide })); m.position.y = -h / 2; g.add(deep(m));
}
// corona de piedras rotas alrededor de un hoyo
function rocks(g, rad, n, mats, size = 0.3) {
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU + r(-0.1, 0.1), s = size * r(0.75, 1.3);
    add(g, facet(new THREE.DodecahedronGeometry(s, 0)), mats[k % mats.length], Math.cos(a) * rad, s * 0.12, Math.sin(a) * rad, r(0, 3), r(0, 3), r(0, 3)).scale.y = 0.75;
  }
}
// junta lo que no se mueve en una malla por material
function still(g, build) {
  const s = new THREE.Group(); build(s);
  for (const { mat, geo } of fuse(s)) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); }
}
const stick = (g, a, b, w, mat) => {                      // tira entre dos puntos
  const d = new THREE.Vector3().subVectors(b, a), m = add(g, B(w, w, d.length() + w * 0.5), mat);
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize());
};

const TILE = {
  pit(g) {
    const rock = noise('#6e5c78', '#4e4058', '#94829c');
    hole(g, 1.42); well(g, 1.45, 1.15, 2.6, rock);
    const end = new THREE.Mesh(new THREE.CircleGeometry(1.3, 12), new THREE.MeshBasicMaterial({ color: 0x050308 })); end.rotation.x = -Math.PI / 2; end.position.y = -2.5; g.add(deep(end));
    still(g, s => rocks(s, 1.5, 15, [M({ map: rock }), M({ map: noise('#84728c', '#645470', '#aa98b0') })], 0.25));
    // picos que salen de la pared y algo que te mira desde abajo
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3; g.add(deep(add(new THREE.Group(), C(0.16, 0.7, 4), M({ color: '#54465c' }), Math.cos(a) * 1.02, -0.9 - (k % 3) * 0.45, Math.sin(a) * 1.02, -Math.sin(a) * 1.2, 0, Math.cos(a) * 1.2))); }
    const eyes = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color: 0xc070ff });
    for (const x of [-0.22, 0.22]) add(eyes, S(0.12, 6, 4), glow, x, 0, 0);
    eyes.position.set(0, -1.05, -0.5); g.add(deep(eyes));
    return t => { const c = t % 5; eyes.scale.y = c < 0.15 || c > 3.4 ? 0.05 : 1; eyes.position.x = Math.sin(t * 0.7) * 0.25; };
  },
  lava(g) {
    const crust = M({ map: noise('#3a2028', '#26141c', '#5a3034') });
    hole(g, 1.27); well(g, 1.3, 1.2, 0.5, noise('#8a2a14', '#5a1810', '#d05a20'));
    const tex = paint(32, 32, P => { P.rect(0, 0, 32, 32, '#d8400e'); for (let k = 0; k < 26; k++) P.ell(Math.random() * 32, Math.random() * 32, r(2, 5), r(1, 3), k % 3 ? '#ff7a1c' : '#ffc832'); });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.3, 14), new THREE.MeshBasicMaterial({ map: tex })); pool.rotation.x = -Math.PI / 2; pool.position.y = -0.2; g.add(deep(pool));
    still(g, s => rocks(s, 1.33, 14, [crust, M({ map: noise('#4e2a2c', '#341a20', '#74403a') }), crust], 0.25));
    const plates = [0, 1, 2, 3].map(k => { const p = add(g, Cy(r(0.2, 0.32), 0.2, 0.12, 6), crust, 0, 0, 0); deep(p); p.userData = { a: k * 1.6, d: 0.45 + (k % 2) * 0.38 }; return p; });
    const hot = new THREE.MeshBasicMaterial({ color: 0xffa028 }), bub = [0, 1, 2, 3].map(k => { const b = add(g, S(0.2, 7, 5), hot); deep(b); b.userData = { o: k * 0.27, x: 0, z: 0, n: -1 }; return b; });
    return t => {
      tex.offset.set(Math.sin(t * 0.2) * 0.15, t * 0.03);
      for (const p of plates) { const a = p.userData.a + t * 0.12; p.position.set(Math.cos(a) * p.userData.d, -0.17 + Math.sin(t * 1.4 + a) * 0.03, Math.sin(a) * p.userData.d); p.rotation.set(Math.sin(t + a) * 0.1, a, 0); }
      for (const b of bub) {                               // burbujas: crecen, revientan y nacen en otro lado
        const u = t * 0.6 + b.userData.o * 3, n = Math.floor(u), f = u - n;
        if (n !== b.userData.n) { const a = r(0, TAU), d = r(0.1, 0.85); b.userData.n = n; b.position.set(Math.cos(a) * d, -0.2, Math.sin(a) * d); }
        b.scale.setScalar(f < 0.85 ? 0.15 + f * 1.1 : 0.001);
      }
    };
  },
  ice(g) {
    const cold = M({ map: paint(32, 32, P => { P.rect(0, 0, 32, 32, '#9ad4f0'); for (let k = 0; k < 60; k++) P.px(Math.random() * 32, Math.random() * 32, k % 2 ? '#c4ecff' : '#7ab8e0'); for (const [a, b, c, d] of [[2, 8, 15, 15], [15, 15, 29, 9], [15, 15, 12, 30], [15, 15, 26, 27]]) P.line(a, b, c, d, '#f4fdff'); }), emissive: '#16384e' });
    const shard = M({ color: '#c8f0ff', emissive: '#205878' }), snow = M({ map: noise('#eef8ff', '#cfe4f4', '#ffffff') });
    still(g, s => {
      const sh = new THREE.Shape(); for (let k = 0; k < 13; k++) { const a = k / 13 * TAU, d = 1.55 + (k * 7 % 5 - 2) * 0.07; k ? sh.lineTo(Math.cos(a) * d, Math.sin(a) * d) : sh.moveTo(Math.cos(a) * d, Math.sin(a) * d); }
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.05, bevelSegments: 1 }), uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 3.4 + 0.5, uv.getY(k) / 3.4 + 0.5);
      add(s, facet(geo), cold, 0, 0.01, 0, -Math.PI / 2);
      for (const a of [0.5, 2.3, 3.9, 5.2]) for (let k = 0; k < 3; k++) { const b = a + (k - 1) * 0.2, h = [0.4, 0.75, 0.5][k]; add(s, C(0.15, h, 5), shard, Math.cos(b) * 1.62, h * 0.42, Math.sin(b) * 1.62, Math.sin(b) * 0.35, k, -Math.cos(b) * 0.35); }
      for (const a of [1.4, 3.1, 4.6, 6.1]) add(s, S(0.26, 7, 4), snow, Math.cos(a) * 1.6, 0.03, Math.sin(a) * 1.6).scale.set(1.3, 0.55, 1);
    });
  },
  web(g) {
    const silk = M({ color: '#f0f0fa', emissive: '#50506a' }), peg = M({ map: noise('#e0d6c0', '#b8ac94', '#fff8e4', 8) });
    const P = (a, d) => new THREE.Vector3(Math.cos(a) * d, 0.13 + (d / 1.42) ** 2 * 0.3, Math.sin(a) * d);
    still(g, s => {
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * TAU, b = (k + 1) / 7 * TAU;
        for (const [d, e] of [[0, 0.7], [0.7, 1.42]]) stick(s, P(a, d), P(a, e), 0.09, silk);
        for (const d of [0.62, 1.12]) { const m = P((a + b) / 2, d * 0.86); m.y -= 0.02; stick(s, P(a, d), m, 0.085, silk); stick(s, m, P(b, d), 0.085, silk); }
        const q = P(a, 1.45); add(s, C(0.13, 0.66, 5), peg, q.x, 0.3, q.z, Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);   // colmillos que la tensan
      }
      for (const [a, d] of [[1.35, 1.2]]) { const q = P(a, d); add(s, S(0.17, 7, 5), silk, q.x, q.y + 0.08, q.z).scale.z = 1.5; }   // presas envueltas
    });
    const sp = new THREE.Group(), ink = M({ map: noise('#3a2a4a', '#261a34', '#5a4470', 8) }), eye = new THREE.MeshBasicMaterial({ color: 0xff4a4a });
    add(sp, S(0.2, 7, 5), ink, 0, 0.12, -0.16); add(sp, S(0.13, 6, 4), ink, 0, 0.1, 0.1);
    for (const s of [-1, 1]) { add(sp, B(0.05, 0.05, 0.03), eye, s * 0.05, 0.15, 0.22); for (let k = 0; k < 4; k++) add(sp, B(0.3, 0.04, 0.04), ink, s * 0.24, 0.13, 0.14 - k * 0.1, 0, s * (k - 1.5) * 0.35, s * -0.35); }
    g.add(sp);
    return t => { const u = t * 0.35, n = Math.floor(u), f = Math.min(1, (u - n) * 4), a = n * 2.4, b = a + 2.4 * f, d = 0.75; sp.position.copy(P(b, d)); sp.position.y += 0.02; sp.rotation.y = -b + (f < 1 ? 0 : Math.sin(t * 9) * 0.05); };
  },
  spikes(g) {
    const iron = M({ map: noise('#4a4458', '#363044', '#625c72') }), dark = M({ color: '#1c1626' }), steel = M({ map: noise('#b8b4c8', '#8e8aa0', '#e4e0f0', 8) });
    still(g, s => {
      add(s, B(2.4, 0.1, 2.4), iron, 0, 0.03, 0);
      for (const k of [-1, 1]) { add(s, B(2.5, 0.16, 0.16), iron, 0, 0.08, k * 1.18); add(s, B(0.16, 0.16, 2.5), iron, k * 1.18, 0.08, 0); for (const j of [-1, 1]) add(s, S(0.14, 6, 4), steel, k * 1.18, 0.17, j * 1.18); }
      for (const [x, z, h] of [[-0.6, -0.6, 0.85], [0.6, -0.6, 0.75], [0, 0, 1.05], [-0.6, 0.6, 0.75], [0.6, 0.6, 0.85]]) {   // cinco picos gruesos: se leen mejor que nueve finos
        add(s, Cy(0.44, 0.46, 0.06, 8), dark, x, 0.1, z); add(s, C(0.38, h, 4), steel, x, 0.1 + h / 2, z, 0, 0.5);
      }
    });
  },
  portal(g, hot) {
    const [c1, c2, c3] = hot ? ['#ffb040', '#a04410', '#ffe6a0'] : ['#c070ff', '#5b2a96', '#f0d0ff'], dir = hot ? -1 : 1;
    hole(g, 0.98); well(g, 1, 0.55, 1.7, noise(c2, '#1c0c34', c1, 16, 0.18));
    const glow = new THREE.MeshBasicMaterial({ color: c1 }), lite = new THREE.MeshBasicMaterial({ color: c3 }), stone = M({ map: noise('#6a6478', '#4c465c', '#8a8498') });
    still(g, s => { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; add(s, B(0.56, 0.26, 0.3), stone, Math.cos(a) * 1.12, 0.1, Math.sin(a) * 1.12, 0, -a + Math.PI / 2); if (k % 2) add(s, B(0.14, 0.05, 0.12), glow, Math.cos(a) * 1.12, 0.24, Math.sin(a) * 1.12, 0, -a); } });
    // aros que giran cada vez más abajo, como un remolino
    const rings = [0, 1, 2, 3].map(k => { const o = new THREE.Group(), R = 0.86 - k * 0.17; for (let j = 0; j < 3; j++) add(o, facet(new THREE.TorusGeometry(R, 0.05, 4, 6, 1.35)), k % 2 ? lite : glow, 0, 0, 0, Math.PI / 2, 0, j * TAU / 3); o.position.y = -0.14 - k * 0.34; g.add(deep(o)); return o; });
    g.add(deep(add(new THREE.Group(), S(0.24, 8, 5), lite, 0, -1.5, 0)));
    const bits = [0, 1, 2, 3, 4].map(k => add(g, facet(new THREE.OctahedronGeometry(0.09)), k % 2 ? lite : glow));
    return t => {
      rings.forEach((o, k) => o.rotation.y = dir * t * (1.2 + k * 0.7) + k);
      bits.forEach((b, k) => { const a = dir * t * 0.9 + k * TAU / 5, f = (t * 0.3 + k * 0.2) % 1; b.position.set(Math.cos(a) * (1.05 - f * 0.5), 0.25 + f * 1.1, Math.sin(a) * (1.05 - f * 0.5)); b.scale.setScalar(1 - f * 0.8); b.rotation.y = t * 3; });
    };
  }
};
// las piezas se arman una vez y se vuelven a usar en cada pelea
const POOL = {};
export function arenaTile(type, k) {
  const id = type + k;
  if (!POOL[id]) { const g = new THREE.Group(), kind = type.startsWith('portal') ? 'portal' : type; POOL[id] = { group: g, tick: TILE[kind](g, type === 'portalB') }; }
  const o = POOL[id];
  if (type !== 'spikes') o.group.rotation.y = type === 'pit' ? 0 : Math.random() * TAU;
  return o;
}
// maqueta de una trampa sobre su pedazo de mesa, para la Colección
export function arenaModel(kind, build) {
  const g = new THREE.Group();
  if (kind) {
    const { group, tick } = arenaTile(kind, 'maqueta'); tick?.(4);
    group.rotation.y = 0; group.children.forEach(o => { if (o.renderOrder === -1) { o.position.y *= 0.3; o.scale.y *= 0.3; } });
    g.add(group);
  } else g.add(build);
  const base = (geo, mat, y) => { const m = add(g, geo, mat, 0, y, 0); m.renderOrder = -3; };
  base(Cy(2, 2, 0.1, 10), M({ map: noise('#2c5a54', '#224844', '#3c7068') }), -0.05); base(Cy(2.08, 1.85, 0.95, 10), M({ map: noise('#7a4626', '#5e341b', '#965a34') }), -0.58);
  return g;
}
