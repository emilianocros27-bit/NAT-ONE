/* Modelos 3D low-poly con texturas pixeladas: jefes y reliquias.
   Misma receta que los dados: primero geometría facetada, luego textura de pixeles y sombreado escalonado. */
import * as THREE from 'three';
import { pixelArt, BOSSES, TRAPS } from './data.js';
import { dressBoss } from './gear.js';
import { sculptor, limbGeo, elbowGeo, carveHand } from './sculpt.js';
import { FOES } from './foes.js';
import { NEW_FOES } from './foes2.js';
import { ROSTER } from './roster.js';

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
export const paint = (w, h, draw) => tex(pixelArt(w, h, draw, null));
export function noise(base, dark, light, n = 16, amount = 0.3) {
  return paint(n, n, P => {
    P.rect(0, 0, n, n, base);
    for (let k = 0; k < n * n * amount; k++) P.px(rnd() * n, rnd() * n, rnd() < 0.6 ? dark : light);
  });
}
export const M = o => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
export const facet = g => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };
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

/* ---------- jefes ---------- */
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
}
for (const [id, r] of Object.entries(ROSTER)) BOSSES.push({ id, name: r.name, ...(r.piso ? { piso: r.piso } : { final: 1 }), hp: r.hp || 1, traps: r.traps });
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
    kit = sculptor(eye),
    b = kit.on(body),
    h = kit.on(head),
    spec = (FOES[id] || NEW_FOES[id])({ b, h, H: head, z: z0, m: kit.mat, g: kit.glow, ink: kit.ink }),
    style = spec.style || 'musculo',
    hs = spec.hs || 1,
    hands = [-1, 1].map(sx => {
      let h = carveHand(kit, spec.hand, spec.nail, spec.opts);
      return h.scale.set(-sx * hs, hs, hs), h.position.set(sx * (spec.hx || 4.2), rim + 0.27 * hs, z0 - 0.55), h.userData.base = h.position.clone(), root.add(h), h;
    }),
    limb = [limbGeo(style, 0), limbGeo(style, 1)], joint = elbowGeo(style),
    arms = [0, 1].map(() => [add(root, limb[0], spec.arm), add(root, limb[1], spec.arm), add(root, joint, spec.arm)]),
    shoulders = [-1, 1].map(sx => new THREE.Vector3(sx * spec.sh[0], spec.sh[1], spec.sh[2])),
    flashMats = new Set();
  kit.flush();
  const gear = kit.live.concat(dressBoss(id, { body, head, z0, eye }));
  const mood = TEMPER[id] || ROSTER[id].temper;
  const look = new THREE.Vector2(), aim = new THREE.Vector3();
  let clock = 0;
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
    const roar = A.roar || 0;
    for (const g of gear) g(t0, { rage, lunge: lk, roar }, dt);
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
      body.localToWorld(S0.copy(shoulders[k])), hands[k].localToWorld(W0.set(0, 0.15, -0.6)), E0.copy(S0).add(W0).multiplyScalar(0.5).add(new THREE.Vector3(sx * 1.3, 0.9, -0.8)), place(arms[k][0], S0, E0, spec.aw), place(arms[k][1], E0, W0, spec.aw * 0.92), arms[k][2].position.copy(root.worldToLocal(mid.copy(E0))), arms[k][2].scale.setScalar(spec.aw);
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
    const kit = sculptor(), h = carveHand(kit, skin, M({ color: '#2a2018' }), { bony: true }); kit.flush();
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
      const stem = M({ map: noise('#e8dcc0', '#c8bca0', '#fff4dc', 8) }), cap = M({ map: noise('#d8286a', '#b01c54', '#f04a88'), emissive: '#300818' }), dot = M({ color: '#fff4e0', emissive: '#403830' });
      add(g, facet(new THREE.LatheGeometry([[0.44, 0], [0.34, 0.2], [0.29, 0.5], [0.36, 0.92]].map(p => new THREE.Vector2(...p)), 9)), stem);
      add(g, facet(new THREE.LatheGeometry([[0.3, 0.72], [0.8, 0.8], [0.86, 0.94], [0.74, 1.2], [0.46, 1.42], [0, 1.52]].map(p => new THREE.Vector2(...p)), 11)), cap);
      add(g, Cy(0.5, 0.36, 0.09, 10), M({ color: '#f4d8c8' }), 0, 0.6, 0);                                 // falda
      for (let k = 0; k < 12; k++) add(g, B(0.44, 0.07, 0.03), stem, Math.cos(k * 0.524) * 0.54, 0.74, Math.sin(k * 0.524) * 0.54, 0, -k * 0.524, 0.12);   // laminillas
      for (const [a, y, r, s] of [[0.4, 1.12, 0.78, 0.17], [1.7, 1.2, 0.73, 0.2], [2.9, 1.08, 0.8, 0.15], [4.1, 1.18, 0.74, 0.19], [5.3, 1.1, 0.79, 0.16], [1, 1.42, 0.42, 0.15], [3.5, 1.43, 0.4, 0.16], [5, 1.44, 0.36, 0.12]]) add(g, S(s, 7, 5), dot, Math.cos(a) * r, y, Math.sin(a) * r).scale.y = 0.7;
      const kid = new THREE.Group(); kid.position.set(0.52, 0, 0.42); kid.rotation.z = -0.25; g.add(kid);
      add(kid, Cy(0.08, 0.11, 0.3, 6), stem, 0, 0.15, 0); add(kid, facet(new THREE.SphereGeometry(0.22, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2)), cap, 0, 0.27, 0);
      break;
    }
    case 'muro': {                                     // muro de huesos 3 x 1.5 x 0.5
      const bone = M({ map: noise('#e8e0d0', '#c8c0b0', '#fff8e8', 8, 0.35) }), old = M({ map: noise('#c4b89c', '#a0947c', '#dcd0b4', 8, 0.35) }), ink = M({ color: '#160e1e' });
      const femur = (x, y, z, l, m, rz = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.z = rz; g.add(o); add(o, Cy(0.09, 0.09, l, 6), m, 0, 0, 0, 0, 0, Math.PI / 2); for (const s of [-1, 1]) for (const v of [-1, 1]) add(o, S(0.13, 6, 4), m, s * l / 2, v * 0.09, 0); };
      for (const [y, off] of [[0.14, 0], [0.38, 0.3], [0.62, -0.2]]) for (const z of [-0.14, 0.14]) { femur(-0.78 + off * 0.6, y, z, 1.25, z > 0 ? bone : old, 0.04); femur(0.74 + off * 0.6, y, z, 1.25, z > 0 ? old : bone, -0.05); }
      for (let k = 0; k < 4; k++) {                    // fila de calaveras arriba
        const o = new THREE.Group(); o.position.set(-1.1 + k * 0.73, 1.0, 0.03); o.rotation.set(0.05, (k * 7 % 5 - 2) * 0.12, (k % 2 ? 1 : -1) * 0.07); g.add(o);
        const m = k % 2 ? old : bone;
        add(o, S(0.33, 9, 6), m, 0, 0.12, -0.02).scale.set(1, 0.95, 1.05); add(o, B(0.36, 0.2, 0.3), m, 0, -0.16, 0.1);
        for (const s of [-1, 1]) add(o, S(0.095, 6, 4), ink, s * 0.13, 0.08, 0.27);
        add(o, C(0.05, 0.11, 3), ink, 0, -0.03, 0.31); for (const s of [-1, 0, 1]) add(o, B(0.025, 0.12, 0.03), ink, s * 0.09, -0.2, 0.25);
      }
      for (const s of [-1, 1]) { add(g, Cy(0.13, 0.17, 1.3, 6), old, s * 1.5, 0.65, 0); add(g, C(0.15, 0.45, 6), bone, s * 1.5, 1.5, 0); }
      break;
    }
    case 'bomba': {                                    // bomba con mecha (radio 0.45)
      const iron = M({ map: noise('#34304a', '#262238', '#4a4664') }), brass = M({ map: noise('#c89030', '#986818', '#f0c868', 8) });
      add(g, S(0.48, 10, 7), iron, 0, 0.47, 0); add(g, Tor(0.48, 0.05, 4, 12), brass, 0, 0.47, 0, Math.PI / 2);
      for (let k = 0; k < 6; k++) add(g, S(0.065, 5, 4), brass, Math.cos(k * 1.047) * 0.5, 0.47, Math.sin(k * 1.047) * 0.5);
      add(g, Cy(0.15, 0.19, 0.17, 8), brass, 0, 0.95, 0);
      for (const [x, y, a] of [[0.02, 1.08, -0.15], [0.07, 1.19, -0.6], [0.16, 1.26, -1.1]]) add(g, Cy(0.035, 0.035, 0.15, 5), M({ color: '#d8b060' }), x, y, 0, 0, 0, a);
      g.userData.spark = add(g, facet(new THREE.OctahedronGeometry(0.13)), M({ color: '#ffd040', emissive: '#ff8a20', emissiveIntensity: 1 }), 0.25, 1.3, 0);
      const o = new THREE.Group(); o.position.set(0, 0.62, 0.4); o.rotation.x = -0.35; g.add(o);          // calavera grabada
      const w = M({ color: '#f0e8d4', emissive: '#383028' }), ink = M({ color: '#160e1e' });
      add(o, S(0.16, 7, 5), w, 0, 0.02, 0).scale.z = 0.55; add(o, B(0.16, 0.09, 0.09), w, 0, -0.13, 0.03); for (const s of [-1, 1]) add(o, B(0.06, 0.07, 0.04), ink, s * 0.065, 0.02, 0.085);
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
      const plank = M({ map: noise('#3a5a5a', '#264444', '#5a7c78') });
      add(g, Cy(0.72, 0.72, 0.05, 10), M({ color: '#040a0c' }), 0, 0.03, 0);
      for (let k = 0; k < 11; k++) { const a = k * 0.571, s = 0.2 + (k * 5 % 4) * 0.04; add(g, facet(new THREE.DodecahedronGeometry(s, 0)), plank, Math.cos(a) * 0.82, 0.06, Math.sin(a) * 0.82, k, k * 2, 0); }   // tapete roto
      const segs = [];
      let parent = g;
      for (let k = 0; k < 6; k++) {
        const s = new THREE.Group();
        s.position.y = k ? 0.55 : 0.1;
        parent.add(s);
        add(s, Cy(0.42 - k * 0.06, 0.48 - k * 0.06, 0.6, 6), skin, 0, 0.3, 0);
        for (const v of [0.16, 0.42]) for (const h of [-0.13, 0.13]) add(s, Tor(0.075, 0.035, 4, 6), suck, h * (1 - k * 0.12), v, 0.44 - k * 0.058);
        segs.push(s); parent = s;
      }
      add(parent, C(0.12, 0.5, 5), skin, 0, 0.85, 0);
      g.userData.segs = segs;
      break;
    }
    case 'iman': {                                     // imán gigante en la esquina, sobre su base de hierro
      const red = M({ map: noise('#d03428', '#a82018', '#f05a48') }), tip = M({ map: noise('#d8d8e8', '#b0b0c4', '#ffffff', 8) }), iron = M({ map: noise('#4a4458', '#363044', '#625c72') });
      add(g, facet(new THREE.TorusGeometry(0.8, 0.32, 6, 12, Math.PI)), red, 0, 1.15, 0, 0, 0, Math.PI);
      for (const sx of [-1, 1]) { add(g, Cy(0.32, 0.32, 0.4, 8), red, sx * 0.8, 1.33, 0); add(g, Cy(0.35, 0.35, 0.42, 8), tip, sx * 0.8, 1.72, 0); }
      add(g, Cy(1.05, 1.2, 0.24, 8), iron, 0, 0.12, 0); add(g, Cy(0.62, 0.8, 0.2, 8), iron, 0, 0.32, 0);
      for (let k = 0; k < 8; k++) add(g, S(0.08, 5, 4), tip, Math.cos(k * 0.785 + 0.39) * 0.98, 0.26, Math.sin(k * 0.785 + 0.39) * 0.98);
      const arc = M({ color: '#a8f4ff', emissive: '#40c8ff' });                                             // chispa entre los polos
      [[-0.5, 1.95, 0.5], [-0.18, 1.88, -0.6], [0.14, 1.96, 0.55], [0.46, 1.88, -0.45]].forEach(([x, y, a]) => add(g, B(0.38, 0.06, 0.06), arc, x, y, 0, 0, 0, a));
      break;
    }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
