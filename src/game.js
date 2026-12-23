import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { tinta, oro, inkOf } from './ink.js';
import { arenaTile, arenaModel } from './arena.js';
import { BOSSES, TRAPS, FLOORS, TIERS, CURSES, DIFFS, SKINS, tileArt, pixelArt } from './data.js';
import { ITEMS, ITEM } from './items.js';
import { buildBoss, buildStand, buildCoin, buildHeart, buildPotion, buildBell, buildChest, buildHazard, abyssRoster, tex } from './models.js';
import { buildRelic, buildCandle, RELIC_IDS } from './relics.js';
import { startAudio, setVolumes, playTheme, setIntensity, setTension, wound, muffle, roar, sfx as playSfx, audioInfo } from './audio.js';
import { PALETTES, landmark } from './caves.js';
import { dieGem, dieIcon, drawSpin, spinHand, spinTag, wordmark, lockIcon } from './logo.js';
import { LORE, FEATS, COACH } from './lore.js';
import { ROSTER } from './roster.js';
import { buildMerchant } from './merchant.js';
import { BREWS, TOMES, DIE_SKIN, buildFlask, buildTome } from './alchemy.js';

/* ---------- constantes ---------- */
const R = 1.18;                                // radio del d20
const T = { hw: 6, z0: -10, z1: 7.6 };          // área de juego de la mesa
const PIXEL_HS = [190, 250, 330];               // altura de render (efecto pixel-art): gruesa, normal, fina
const BG = 0x140f1f;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- piel de la interfaz: 9-slice de pixel con esquinas redondeadas y sombra sólida ---------- */
// cada pixel de arte mide 2px; las esquinas (5 pixeles) no se estiran, el centro sí
function ninePatch({ fill, edge, light, dark, shadow, pressed = false, inset = false }) {
  const u = 2, A = 14, c = document.createElement('canvas');
  c.width = c.height = A * u;
  const g = c.getContext('2d');
  const box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x * u, y * u, w * u, h * u); };
  const rr = (x0, y0, x1, y1, col) => {            // rectángulo con esquinas escalonadas de 2 pixeles
    box(x0 + 2, y0, x1 - x0 - 4, y1 - y0, col);
    box(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2, col);
    box(x0, y0 + 2, x1 - x0, y1 - y0 - 4, col);
  };
  const bottom = inset || pressed ? A : A - 2;
  if (!inset && !pressed) rr(0, 2, A, A, shadow);  // sombra sólida debajo
  rr(0, 0, A, bottom, edge);
  rr(1, 1, A - 1, bottom - 1, fill);
  if (inset) box(2, 1, A - 4, 1, dark);              // borde interior oscuro: se ve hundido
  else {
    if (light) box(3, 1, A - 6, 1, light);           // brillo arriba
    if (dark) box(3, bottom - 2, A - 6, 1, dark);     // sombra interior abajo
  }
  return `url(${c.toDataURL()})`;
}
{
  let i = document.documentElement.style;
  i.setProperty('--np-panel', ninePatch({
    fill: '#211f38',
    edge: '#0d0915',
    light: '#484362',
    dark: '#141126',
    shadow: 'rgba(0,0,0,.6)'
  })), i.setProperty('--np-inset', ninePatch({
    fill: '#100e21',
    edge: '#0d0915',
    dark: '#06040a',
    inset: !0
  })), i.setProperty('--np-off', ninePatch({
    fill: '#3a3446',
    edge: '#14101c',
    shadow: 'rgba(0,0,0,.5)'
  }));
  let e = (t, n, s, a, r, o) => {
    i.setProperty(`--np-${t}`, ninePatch({
      fill: n,
      edge: s,
      light: a,
      dark: r,
      shadow: o
    })), i.setProperty(`--np-${t}-p`, ninePatch({
      fill: n,
      edge: s,
      light: a,
      dark: r,
      pressed: !0
    }));
  };
  e('slate', '#34364e', '#151a28', '#575e79', '#25283e', '#07080d'), e('red', '#d74840', '#4a0c0c', '#ff9069', '#9c2837', '#2a0606'), e('blue', '#334566', '#101225', '#607499', '#24304c', '#090918'), e('gold', '#e3a020', '#4a2e06', '#ffd45c', '#b87c10', '#2a1a02'), e('purple', '#66488b', '#24103e', '#9d7bc7', '#492e71', '#140822'), e('green', '#36a25c', '#0a3018', '#66d48a', '#27804a', '#041a0c');
}
// marcos de la interfaz: esquinas redondas en pixel, canto grueso, brillo y sombra proyectada
function frameSkin(name, { rim, face, low, lip, hollow }) {
  const N = 32, u = 2, c = document.createElement('canvas'); c.width = c.height = N * u;
  const g = c.getContext('2d');
  const blob = (x0, y0, x1, y1, r, col) => {
    g.fillStyle = col;
    for (let y = y0; y < y1; y++) { const d = Math.max(0, r - (y - y0) - 0.5, r - (y1 - y) + 0.5), q = Math.round(r - Math.sqrt(Math.max(0, r * r - d * d))); g.fillRect((x0 + q) * u, y * u, (x1 - x0 - 2 * q) * u, u); }
  };
  if (!hollow) blob(0, 5, N, N, 6, 'rgba(5,3,14,.5)');
  if (!hollow) blob(0, 2, N, N - 2, 6, lip);
  const b = hollow ? N : N - 5;
  blob(0, 0, N, b, 6, rim);
  blob(1, 1, N - 1, b - 1, 5, low);
  blob(1, hollow ? 3 : 1, N - 1, hollow ? b - 1 : b - 2, 5, face);
  document.documentElement.style.setProperty('--frame-' + name, `url(${c.toDataURL()})`);
}
frameSkin('panel', { rim: '#6d5790', face: '#241e3c', low: '#17122a', lip: '#0d091a' });
frameSkin('gold', { rim: '#d2a06a', face: '#271f3d', low: '#191229', lip: '#5e3d34' });
frameSkin('card', { rim: '#4d3f6e', face: '#30274c', low: '#211a38', lip: '#120d22' });
frameSkin('well', { rim: '#2e2549', face: '#130f24', low: '#090615', hollow: true });
// rebote corto cuando cambia un número
const bumpEl = el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); };

/* ---------- perfil: progreso y opciones (en este dispositivo y, si se puede, en tu cuenta) ---------- */
const SAVE_KEY = 'dados-abismo-v1';
const PROFILE0 = () => ({ v: 1, t: 0, stats: {}, seen: {}, beat: {}, told: {}, skin: 'hueso', diff: 1,
  daily: {}, hist: [],
  opt: { vol: 80, mus: 60, mute: 0, vib: 1, speed: 1, shake: 1, parts: 1, crt: 1, pix: 1 } });
function mergeProf(a, b) {
  const o = PROFILE0();
  for (const k of ['stats', 'seen', 'beat', 'told']) {
    o[k] = { ...a[k] };
    for (const [key, v] of Object.entries(b[k] || {})) o[k][key] = Math.max(o[k][key] || 0, +v || 0);
  }
  const newer = (b.t || 0) > (a.t || 0) ? b : a;
  o.skin = newer.skin || a.skin; o.diff = newer.diff || a.diff; o.opt = { ...o.opt, ...a.opt, ...(newer.opt || {}) };
  o.daily = { ...a.daily };
  for (const [d, v] of Object.entries(b.daily || {})) if (!o.daily[d] || v.dealt > o.daily[d].dealt) o.daily[d] = v;
  const runs = new Map([...(a.hist || []), ...(b.hist || [])].map(h => [h.t, h]));
  o.hist = [...runs.values()].sort((x, y) => y.t - x.t).slice(0, 12);
  o.t = Math.max(a.t || 0, b.t || 0);
  return o;
}
// en la versión web los guardados van firmados: si alguien los edita a mano, se ignoran
const firma = t => { let h = 2166136261; for (const c of 'nat1' + t + 'd20') h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };
const guardar = (k, o) => { const t = JSON.stringify(o); localStorage.setItem(k, __PROD__ ? firma(t) + '.' + t : t); };
const leer = k => {
  const v = localStorage.getItem(k);
  if (!__PROD__ || !v) return JSON.parse(v);
  const i = v.indexOf('.'), t = v.slice(i + 1);
  return firma(t) === v.slice(0, i) ? JSON.parse(t) : null;
};
let prof = PROFILE0();
try { const j = leer(SAVE_KEY); if (j && j.v === 1) prof = mergeProf(prof, j); } catch { /* sin almacenamiento */ }
let dbDoc = null, dbTimer = 0;
function saveProf() {
  prof.t = Date.now();
  try { guardar(SAVE_KEY, prof); } catch { /* sin almacenamiento */ }
  if (dbDoc) { clearTimeout(dbTimer); dbTimer = setTimeout(() => dbDoc.set({ p: JSON.stringify(prof) }).catch(() => {}), 2500); }
}
(async () => {                                    // sincroniza con tu cuenta (si el artefacto lo permite)
  try {
    const use = window.claude && window.claude.use;
    if (!use) return;
    const [db, user] = await Promise.all([use('db'), use('user')]);
    if (!db || !user) return;
    const id = await user.id();
    if (!id) return;
    const doc = db.doc(`data/users/${id}/perfil`);
    const snap = await doc.get();
    if (snap.exists && snap.data().p) prof = mergeProf(prof, JSON.parse(snap.data().p));
    dbDoc = doc;
    saveProf();
    if (state === 'title') refreshMenu();
  } catch { /* se queda solo en este dispositivo */ }
})();
const opt = () => prof.opt;
const unlocked = it => !it.un || (prof.stats[it.un[0]] || 0) >= it.un[1];
const newsQueue = [];
function stat(key, n = 1, max = false) {
  const old = prof.stats[key] || 0;
  prof.stats[key] = max ? Math.max(old, n) : old + n;
  if (prof.stats[key] !== old) checkUnlocks();
}
function checkUnlocks() {
  for (const it of [...ITEMS, ...SKINS, ...FEATS]) if (it.un && unlocked(it) && !prof.told[it.id]) {
    prof.told[it.id] = 1;
    newsQueue.push(it);
  }
  saveProf();
}
function seeItem(id) { if (!prof.seen[id]) { prof.seen[id] = 1; saveProf(); } }
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- render ---------- */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setClearColor(BG);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(BG, 45, 80);
const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 120);

/* post-proceso retro: paleta reducida + dither Bayer + scanlines + viñeta */
const rt = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
rt.depthTexture = new THREE.DepthTexture(1, 1);
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMat = new THREE.ShaderMaterial({
  uniforms: { tex: { value: rt.texture }, res: { value: new THREE.Vector2(1, 1) }, keepA: { value: 0 }, crt: { value: 1 },
    depth: { value: rt.depthTexture }, ink: { value: 1 }, nf: { value: new THREE.Vector2(0.1, 120) }, pain: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `
    uniform sampler2D tex, depth; uniform vec2 res, nf; uniform float keepA, crt, ink, pain; varying vec2 vUv;
    const float B[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
    float dist(vec2 o){                                      // distancia real a la cámara
      float z = texture2D(depth, vUv + o / res).r * 2. - 1.;
      return 2. * nf.x * nf.y / (nf.y + nf.x - z * (nf.y - nf.x));
    }
    void main(){
      vec2 uv = vUv;
      if (pain > 0.) uv.x += pain * 0.012 * sin(floor(vUv.y * res.y / 3.) * 12.9 + pain * 40.);   // tirón de imagen (pifia, golpe)
      vec3 c = texture2D(tex, uv).rgb;
      if (pain > 0.) c.r = mix(c.r, texture2D(tex, uv + vec2(3. * pain, 0.) / res).r, 0.8);
      c = pow(max(c, 0.), vec3(1. / 2.2));
      vec2 px = floor(vUv * res);
      if (ink > 0.) {                                        // contorno de tinta de 1 pixel donde un objeto tapa a otro
        float d = dist(vec2(0.)), l = dist(vec2(-1., 0.)), r = dist(vec2(1., 0.)), a = dist(vec2(0., 1.)), b = dist(vec2(0., -1.));
        float ex = l < r ? d - l - (r - d) : d - r - (l - d), ey = a < b ? d - a - (b - d) : d - b - (a - d);   // un plano da 0
        if (max(ex, ey) > 0.35 + d * 0.03) c = mix(c, vec3(0.045, 0.03, 0.085), 0.88 * ink);
      }
      float bay = B[int(mod(px.x, 4.)) + int(mod(px.y, 4.)) * 4] / 16. - 0.5;
      const float L = 15.;
      c = floor(c * L + 0.5 + bay * 0.42) / L;
      c = mix(c, c * vec3(0.9, 0.86, 1.05), 1. - smoothstep(0.1, 0.45, dot(c, vec3(.3,.59,.11))));  // sombras moradas
      c *= 1. - crt * (0.045 - 0.045 * mod(px.y, 2.));       // scanlines
      vec2 q = vUv - 0.5; c *= 1. - dot(q, q) * 0.8 * crt;  // viñeta CRT
      gl_FragColor = vec4(c, mix(1., texture2D(tex, vUv).a, keepA));
    }`
});
const postScene = new THREE.Scene();
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));
const TARGET = new THREE.Vector3(0, 3.4, -4.5);
const BASE_POS = new THREE.Vector3(0, 11.5, 13);
let handDist = 9;

scene.add(new THREE.HemisphereLight(0xfff4e0, 0x3a2f4a, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(-6, 17, 7);
sun.target.position.set(0, 0, -3);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 17, bottom: -17, near: 1, far: 50 });
sun.shadow.bias = -0.002;
scene.add(sun, sun.target);
// luz de recorte: separa la silueta del jefe del fondo con el color de su cueva
const rimLight = new THREE.DirectionalLight(0xffffff, 1.5);
rimLight.position.set(5, 9, -30);
rimLight.target.position.set(0, 4, -12);
scene.add(rimLight, rimLight.target);

const grad = new THREE.DataTexture(new Uint8Array([60, 150, 255]), 3, 1, THREE.RedFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter;
grad.needsUpdate = true;

/* ---------- mesa ---------- */
function woodTex(cols, base, alt, dark, light, rx, ry) {
  const S = 128, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'), pw = S / cols;
  for (let i = 0; i < cols; i++) {
    g.fillStyle = i % 2 ? base : alt;
    g.fillRect(i * pw, 0, pw, S);
    for (let k = 0; k < 20; k++) {
      g.fillStyle = rnd() < 0.55 ? dark : light;
      g.fillRect(Math.floor(i * pw + 2 + rnd() * (pw - 4)), Math.floor(rnd() * S), 1, 4 + Math.floor(rnd() * 26));
    }
    g.fillStyle = dark;
    g.fillRect(i * pw, 0, 1, S);
    g.fillRect(i * pw, Math.floor(rnd() * S), pw, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapNearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const W = T.hw * 2, D = T.z1 - T.z0, ZC = (T.z0 + T.z1) / 2, RIM = 0.8;
const top = new THREE.Mesh(new THREE.BoxGeometry(W + RIM * 2, 1.2, D + RIM * 2), new THREE.MeshToonMaterial({
  map: woodTex(4, '#825038', '#764532', '#583128', '#955c40', 3.4, 6.2),
  gradientMap: grad
}));
// Tapete tejido sobre el tablero original. La superficie física sigue en y=0.
{
  const cloth = document.createElement('canvas');
  cloth.width = 256;
  cloth.height = 320;
  const ctx = cloth.getContext('2d');
  const dye = ctx.createRadialGradient(128, 135, 8, 128, 140, 205);
  dye.addColorStop(0, '#34535c');
  dye.addColorStop(0.7, '#284149');
  dye.addColorStop(1, '#1c2e37');
  ctx.fillStyle = dye;
  ctx.fillRect(0, 0, 256, 320);
  {                                                   // emblema de NAT ONE bordado: un d20 que muestra el 1
    const cx = 128, cy = 150, r = 62, V = [0, 1, 2, 3, 4, 5].map(k => [cx + Math.sin(k * Math.PI / 3) * r, cy - Math.cos(k * Math.PI / 3) * r]);
    const I = [[cx, cy - 34], [cx + 33, cy + 22], [cx - 33, cy + 22]];
    const seg = (a, b) => { ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); };
    ctx.strokeStyle = '#7fa6a03a'; ctx.lineWidth = 3;
    V.forEach((v, k) => seg(v, V[(k + 1) % 6]));
    I.forEach((v, k) => seg(v, I[(k + 1) % 3]));
    [[0, 0], [1, 0], [5, 0], [1, 1], [2, 1], [3, 1], [3, 2], [4, 2], [5, 2]].forEach(([a, b]) => seg(V[a], I[b]));
    ctx.fillStyle = '#7fa6a052';
    ctx.fillRect(cx - 3, cy - 14, 7, 29); ctx.fillRect(cx - 9, cy - 9, 6, 6); ctx.fillRect(cx - 9, cy + 11, 19, 5);
    ctx.lineWidth = 1;
  }
  for (let d of [5, 9]) {
    ctx.strokeStyle = d === 5 ? '#b48a55' : '#726343';
    ctx.strokeRect(d + 0.5, d + 0.5, 255 - 2 * d, 319 - 2 * d);
  }
  for (let x of [14, 242]) for (let y of [14, 306]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#bc9057';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.fillStyle = '#243841';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
  }
  const fabric = new THREE.CanvasTexture(cloth);
  const clothDefault = ctx.getImageData(0, 0, 256, 320);
  top.userData.paint = pattern => {
    ctx.putImageData(clothDefault, 0, 0);
    const line = (x, y, w, h) => {
      ctx.fillStyle = '#ebc38a';
      ctx.fillRect(x, y, w, h);
    };
    ctx.fillStyle = '#bc4d776e';
    if (pattern === 'lunar') {
      ctx.fillRect(6, 6, 244, 154);
      line(6, 159, 244, 2);
    }
    if (pattern === 'tenazas') {
      ctx.fillRect(6, 6, 78, 308);
      ctx.fillRect(172, 6, 78, 308);
    }
    if (pattern === 'tenazas' || pattern === 'sal') {
      line(84, 6, 2, 308);
      line(170, 6, 2, 308);
    }
    if (pattern === 'left' || pattern === 'right') {
      ctx.fillStyle = '#140626ae';
      ctx.fillRect(pattern === 'left' ? 6 : 128, 6, 122, 308);
      line(127, 6, 2, 308);
    }
    fabric.needsUpdate = true;
  };
  fabric.colorSpace = THREE.SRGBColorSpace;
  fabric.magFilter = THREE.NearestFilter;
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.25, D - 0.25), new THREE.MeshToonMaterial({
    map: fabric,
    gradientMap: grad
  }));
  mat.rotation.x = -Math.PI / 2;
  mat.position.set(0, 0.003, ZC);
  mat.receiveShadow = true;
  mat.renderOrder = top.renderOrder = -3;                  // primero que todo: los hoyos de arena.js se abren encima
  scene.add(mat);
  top.userData.cloth = mat.material;
}
top.position.set(0, -0.6, ZC);
top.receiveShadow = true;
scene.add(top);
const rimMat = new THREE.MeshToonMaterial({ map: woodTex(2, '#5e341b', '#56301a', '#3a1f10', '#7a4626', 1, 6), gradientMap: grad });
for (const [sx, sz, x, z] of [
  [W + RIM * 2, RIM, 0, T.z0 - RIM / 2], [W + RIM * 2, RIM, 0, T.z1 + RIM / 2],
  [RIM, D, -T.hw - RIM / 2, ZC], [RIM, D, T.hw + RIM / 2, ZC]]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, RIM, sz), rimMat);
  m.position.set(x, RIM / 2, z);
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
}
/* fondo: humo del abismo que se arremolina (cambia de color con cada jefe) */
const bgScene = new THREE.Scene(), bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const SMOKE = {
  title: ['#09091c', '#22173e', '#57306a', '#c65267'],
  shop: ['#100b1f', '#291733', '#462344', '#b65f36'],
  goblin: ['#08120c', '#183420', '#3e2260', '#78c04a'],
  ogro: ['#140c08', '#3a2010', '#6a3418', '#d08a3a'],
  bruja: ['#06120f', '#123430', '#3a1848', '#6ad0a8'],
  liche: ['#060a18', '#10203e', '#26488a', '#70e0ff'],
  hierro: ['#0e0e12', '#26262e', '#5a3818', '#ff9f1c'],
  dragon: ['#160404', '#42100c', '#8a2810', '#ffb030'],
  arana: ['#0a0a0e', '#1e1a26', '#3a2a4a', '#c8c8d8'],
  miconido: ['#0c0a10', '#28163a', '#5a2a5e', '#e05a8a'],
  harpia: ['#0a0e14', '#1c2a3a', '#3a5a7a', '#c8e0f0'],
  kobold: ['#120a06', '#34180c', '#6a3010', '#ff7a2a'],
  reina: ['#060c16', '#122a44', '#2a5a8a', '#bff4ff'],
  mimico: ['#100a04', '#2e1c0a', '#5a3a14', '#ffd23f'],
  nigromante: ['#06100a', '#12281a', '#2a4a2a', '#9ff3a0'],
  titan: ['#0e0c0a', '#2a241e', '#4e4436', '#d8c8a0'],
  verdugo: ['#120606', '#2e0e0e', '#5a1a1a', '#c8c8d8'],
  vacio: ['#04020a', '#140a2a', '#3a1a6a', '#c890ff'],
  kraken: ['#020a10', '#06283a', '#0a4a5a', '#4ff0c8'],
  demonio: ['#100204', '#3a060a', '#7a0e10', '#ff4a2a']
};
const bgMat = new THREE.ShaderMaterial({
  depthWrite: !1,
  depthTest: !1,
  uniforms: {
    t: {
      value: 0
    },
    res: {
      value: new THREE.Vector2(1, 1)
    },
    swirl: {
      value: 1.6
    },
    calm: {
      value: 0
    },
    cave: {
      value: null
    },
    near: { value: null },
    sway: { value: new THREE.Vector2() },
    spark: {
      value: new THREE.Color()
    },
    c: {
      value: [0, 1, 2, 3].map(k => new THREE.Color(SMOKE.title[k]))
    }
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `    varying vec2 vUv;
    uniform sampler2D cave;
    uniform sampler2D near;
    uniform vec2 sway;
    float hump(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(fract(sin(dot(i,vec2(12.7,71.3)))*4375.),fract(sin(dot(i+vec2(1,0),vec2(12.7,71.3)))*4375.),f.x),mix(fract(sin(dot(i+vec2(0,1),vec2(12.7,71.3)))*4375.),fract(sin(dot(i+vec2(1,1),vec2(12.7,71.3)))*4375.),f.x),f.y);}
    uniform float t;
    uniform vec2 res;
    uniform vec3 spark;
    uniform float calm;
    float seeded(vec2 q){return fract(sin(dot(q,vec2(112.7,311.3)))*43758.5);}
    void main(){
      vec2 uv=vUv;
      vec3 col=texture2D(cave,(uv-.5)*.95+.5+sway*.012).rgb;
      // bancos de niebla en escalones, entre el paisaje y las rocas cercanas
      vec2 m=vec2(uv.x*res.x/res.y*3.2+t*.05+sway.x*.05,uv.y*7.);
      float haze=hump(m)*.65+hump(m*2.3-t*.04)*.35;
      col+=spark*.13*floor(max(0.,haze-.42)*7.)/3.*smoothstep(.72,.45,uv.y)*smoothstep(.1,.3,uv.y);
      vec4 fore=texture2D(near,(uv-.5)*.92+.5+sway*.034);
      col=mix(col,fore.rgb,fore.a);
      vec2 tile=uv*vec2(res.x/res.y,1.)*10.;
      tile.y-=t*.097;
      vec2 cell=floor(tile);
      float key=seeded(cell);
      vec2 ofs=fract(tile)-vec2(.5+.33*sin(key*83.+t*.67),.1+.8*key);
      float fleck=1.-smoothstep(.018,.052,length(ofs));
      col+=spark*fleck*max(0.,sin(t*1.7+key*85.))*.85;
      col+=spark*.024*pow(max(0.,1.-abs(uv.y-.47)*7.),2.)*(.6+.4*sin(9.*uv.x+t*.3));
      // durante la pelea el fondo se apaga: el contraste es para el jefe y los dados
      float grey=dot(col,vec3(.3,.59,.11));
      vec3 quiet=mix(col,vec3(grey),.2)*.5;
      quiet+=spark*.05*exp(-dot((uv-vec2(.5,.62))*vec2(2.6,3.4),(uv-vec2(.5,.62))*vec2(2.6,3.4)));
      gl_FragColor=vec4(mix(col,quiet,calm),1.);
    }
`
});
const vaults = {
  nacar: ['#100e24', '#2b204b', '#326681', '#7afadd', '#bb8eff'],
  bosque: ['#0b1321', '#122e38', '#347677', '#aafcc5', '#73bde3'],
  coral: ['#170f22', '#462039', '#853747', '#ffac7a', '#f67497'],
  bruma: ['#0f1229', '#1f2951', '#385e93', '#83edff', '#9285ff'],
  oro: ['#1a1123', '#39243e', '#82505b', '#ffdb8e', '#ce77ba'],
  umbra: ['#100e23', '#2b1d50', '#623885', '#cca0ff', '#7ee9da']
};
// tinte del tapete en cada cueva
const CLOTH = { nacar: '#ffffff', bosque: '#e2ffdc', coral: '#ffd9cf', bruma: '#dfe8ff', oro: '#fff0d2', umbra: '#ecdcff' };
function cavernTheme(id) {
  if (ROSTER[id]) return ROSTER[id].theme;
  if (['goblin', 'miconido', 'bruja', 'nigromante', 'polilla'].includes(id)) return 'bosque';
  if (['dragon', 'demonio', 'verdugo', 'cangrejo', 'eclipse'].includes(id)) return 'coral';
  if (['ogro', 'hierro', 'titan', 'mimico', 'shop', 'buho'].includes(id)) return 'oro';
  if (['harpia', 'liche', 'reina', 'kraken', 'faraon'].includes(id)) return 'bruma';
  return id === 'title' ? 'nacar' : 'umbra';
}
const paletteOf = id => PALETTES[id] || vaults[cavernTheme(id)];
// dos planos: el paisaje del fondo y las rocas cercanas, que se mueven distinto y dan profundidad
function caveArt(id, aspect) {
  const width = Math.round(270 * Math.min(3.5, Math.max(0.4, aspect))),
    height = 270;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const near = canvas.cloneNode();
  let ctx = canvas.getContext('2d');
  const [rock, shade, fog, gem, second] = paletteOf(id);
  let seed = 1381;
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt()) % 2147483647;
  const rng = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const poly = (fill, ...xy) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let i = 0; i < xy.length; i += 2) ctx.lineTo(Math.round(xy[i]), Math.round(xy[i + 1]));
    ctx.closePath();
    ctx.fill();
  };
  const box = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
  };
  const aura = (x, y, r, c) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, c.slice(0, 7) + '00');
    box(g, x - r, y - r, r * 2, r * 2);
  };
  const sky = ctx.createLinearGradient(0, 0, 0, 270);
  [[0, rock], [0.31, shade], [0.57, fog], [0.72, shade], [1, rock]].forEach(([t, c]) => sky.addColorStop(t, c));
  box(sky, 0, 0, width, 270);
  aura(width / 2, 122, 136, gem + '5b');
  for (let j = 0; j < 55; j++) {
    let x = rng() * width;
    box(gem + '0b', x, 0, 2 + rng() * 9, 100 + rng() * 80);
  }
  for (let j = 0; j < 115; j++) {
    let x = rng() * width,
      y = rng() * 150;
    box(gem + '83', x, y, 1, 1);
    if (rng() > 0.9) {
      box(gem + '88', x - 1, y, 3, 1);
      box(gem + '88', x, y - 2, 1, 5);
    }
  }
  for (let depth = 0; depth < 3; depth++) {
    if (depth === 1) { landmark(id, { width, rng, poly, box, aura, rock, shade, fog, gem, second }); const mist = ctx.createLinearGradient(0, 120, 0, 215); mist.addColorStop(0, fog + '00'); mist.addColorStop(1, fog + '59'); box(mist, 0, 120, width, 150); }
    let x = -10;
    while (x < width) {
      const w = 8 + rng() * 23,
        y = 128 + depth * 30 + rng() * 52 - 35 * Math.abs(2 * x / width - 1),
        c = [shade + '9e', shade, rock][depth];
      poly(c, x - 3, 270, x, y + 25, x + w * 0.24, y + 24, x + w * 0.36, y + 8, x + w * 0.63, y, x + w, y + 27, x + w + 8, 270);
      box(fog + '6b', x + w * 0.43, y + 13, 2, 32);
      x += w * 0.84;
    }
  }
  if (id !== 'title') box('#07091a38', 0, 0, width, height);
  ctx = near.getContext('2d');
  function shard(x, y, h, w, lean, col) {
    const tip = x + lean,
      b = y - h,
      p = tip - w * 0.8,
      q = tip + w * 0.72;
    aura(tip, b + h * 0.25, h * 0.8, col + '27');
    poly(shade, x - w, y, p, b + h * 0.25, tip, b, q, b + h * 0.28, x + w, y);
    poly(col + 'ae', p, b + h * 0.25, tip, b, tip + 1, b + h * 0.35, x - w * 0.31, y, x - w, y);
    poly(col + '4d', tip, b, q, b + h * 0.28, x + w, y, x, y, tip + 1, b + h * 0.35);
    poly(col, tip, b, p, b + h * 0.25, tip, b + h * 0.35);
    poly(col + 'd5', tip, b, tip + 2, b + 5, q, b + h * 0.28);
    poly(col + '85', x - w, y, p, b + h * 0.25, p + 1, b + h * 0.3);
  }
  for (const side of [1, -1]) {
    ctx.save();
    if (side < 0) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    const span = Math.min(width * 0.27, 124);
    for (let layer = 0; layer < 2; layer++) {
      for (let x = 0; x < width * 0.5;) {
        const w = 4 + rng() * 18,
          y = (6 + rng() * 49) * (1.12 - x / (width * 0.52)) + (x < span * 0.35 ? 29 : 0);
        poly(layer ? rock : shade, x - 3, 0, x + w * 0.48, y, x + w * 0.83, y * 0.32, x + w + 4, 0);
        x += w * 0.85;
      }
    }
    for (let j = 0; j < 8; j++) {
      const x = rng() * span * 0.87,
        y = 182 + rng() * 61;
      shard(x, y, 18 + rng() * 45, 4 + rng() * 8, 3 + rng() * 12, j % 3 ? gem : second);
    }
    poly(rock, 0, 0, span * 0.13, 0, span * 0.23, 52, span * 0.13, 107, span * 0.21, 157, span * 0.13, 175, span * 0.67, 220, span, 270, 0, 270);
    for (let j = 0; j < 6; j++) {
      const x = rng() * span * 0.68;
      shard(x, 261 + 16 * rng(), 24 + 56 * rng(), 5 + 8 * rng(), 3 + rng() * 21, j % 2 ? second : gem);
    }
    for (let j = 0; j < 2; j++) {
      const x = span * (0.32 + 0.43 * j),
        y = 30 + Math.floor(rng() * 34) + 21 * (1 - j);
      for (let yy = 0; yy < y; yy += 5) {
        box('#090c1a', x - 1, yy, 3, 6);
        box('#65536a', x, yy, 1, 3);
      }
      aura(x, y + 4, 20, second + '55');
      poly(second, x, y - 3, x + 4, y + 4, x, y + 14, x - 4, y + 4);
      poly(gem, x, y - 3, x, y + 14, x - 4, y + 4);
    }
    ctx.restore();
  }
  return [tex(canvas), tex(near)];
}
// la cueva se asoma según el dedo o el ratón
const lean = { x: 0, y: 0 };
addEventListener('pointermove', e => { lean.x = e.clientX / innerWidth * 2 - 1; lean.y = 1 - e.clientY / innerHeight * 2; }, { passive: true });
let caveKey = '';
function paintCave() {
  const ratio = innerWidth / Math.max(innerHeight, 1),
    key = smokeKey + '-' + Math.round(ratio * 270);
  if (key === caveKey) return;
  caveKey = key;
  const { cave, near } = bgMat.uniforms;
  cave.value?.dispose(); near.value?.dispose();
  [cave.value, near.value] = caveArt(smokeKey, ratio);
  bgMat.uniforms.spark.value.set(paletteOf(smokeKey)[3]);
  document.body.dataset.cave = cavernTheme(smokeKey);
  rimLight.color.set(paletteOf(smokeKey)[3]);
  top.userData.cloth.color.set(CLOTH[cavernTheme(smokeKey)]);
}
for (const [id,,,,,,, accent] of abyssRoster) SMOKE[id] = ['#0a0922', '#201232', '#614986', accent];
for (const id in ROSTER) { const [a, b, c, d] = ROSTER[id].pal; SMOKE[id] = [a, b, c, d]; }
bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat));
let smokeKey = 'title';
const smokeTmp = new THREE.Color();
function updateSmoke(dt) {
  paintCave();
  const cu = bgMat.uniforms.calm;
  cu.value += ((state === 'title' ? 0 : 1) - cu.value) * Math.min(1, dt * 3);
  bgMat.uniforms.t.value += dt;
  const sw = bgMat.uniforms.sway.value, k0 = Math.min(1, dt * 2.5);
  sw.x += ((lean.x + Math.sin(bgMat.uniforms.t.value * 0.23) * 0.5) - sw.x) * k0; sw.y += ((lean.y + Math.sin(bgMat.uniforms.t.value * 0.17) * 0.3) - sw.y) * k0;
  let k = 1 - Math.exp(-dt * 2.5);
  bgMat.uniforms.c.value.forEach((col, i) => col.lerp(smokeTmp.set(SMOKE[smokeKey][i]), k));
}
const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: 0x1c1529 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -6;
floor.visible = false;   // la mesa flota sobre el humo
scene.add(floor);

/* ---------- dado d20 ---------- */
const geo = new THREE.IcosahedronGeometry(R, 0);
const pos = geo.attributes.position;
const faces = [];
for (let f = 0; f < 20; f++) {
  const vs = [0, 1, 2].map(i => new THREE.Vector3().fromBufferAttribute(pos, f * 3 + i));
  const n = new THREE.Vector3().subVectors(vs[1], vs[0]).cross(new THREE.Vector3().subVectors(vs[2], vs[0])).normalize();
  faces.push({ vs, n });
}
// números: caras opuestas suman 21
const numbers = new Array(20).fill(0);
const order = [...Array(20).keys()].sort(() => rnd() - 0.5);
let nn = 1;
for (const f of order) {
  if (numbers[f]) continue;
  const g = faces.findIndex((o, i) => i !== f && o.n.dot(faces[f].n) < -0.99);
  numbers[f] = nn; numbers[g] = 21 - nn; nn++;
}
// atlas de texturas: 5x4 celdas de 128px (se repinta al cambiar el aspecto de los dados)
const CELL = 128, atlas = document.createElement('canvas');
atlas.width = CELL * 5; atlas.height = CELL * 4;
const ag = atlas.getContext('2d');
const TRI = [[64, 10], [6, 110], [122, 110]];
const uv = new Float32Array(20 * 6);
function paintAtlas(g, skin, fog) {
  let seed = 11; const rnd2 = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let f = 0; f < 20; f++) {
    const ox = (f % 5) * CELL, oy = Math.floor(f / 5) * CELL;
    g.fillStyle = skin.bg;
    g.fillRect(ox, oy, CELL, CELL);
    if (skin.deco) { g.save(); g.beginPath(); g.rect(ox, oy, CELL, CELL); g.clip(); skin.deco(g, ox, oy, rnd2); g.restore(); }
    g.beginPath();
    TRI.forEach(([x, y], i) => i ? g.lineTo(ox + x, oy + y) : g.moveTo(ox + x, oy + y));
    g.closePath();
    if (fog) { g.fillStyle = '#cfd2d8'; g.fill(); }
    g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = skin.fg; g.globalAlpha = 0.6; g.stroke(); g.globalAlpha = 1;
    const label = fog ? '?' : String(numbers[f]);
    g.fillStyle = fog ? '#6a6e78' : skin.fg;
    g.font = `900 ${label.length > 1 ? 58 : 70}px Arial, Helvetica, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, ox + 64, oy + 82, 66);
    if (skin.deco) { g.lineWidth = 9; g.strokeStyle = skin.bg; g.strokeText(label, ox + 64, oy + 82, 66); g.fillText(label, ox + 64, oy + 82, 66); }   // el número siempre se lee
    if (!fog && (label === '6' || label === '9')) g.fillRect(ox + 50, oy + 104, 28, 5);
  }
}
const skinOf = id => SKINS.find(s => s.id === id) || SKINS[0];
paintAtlas(ag, skinOf(prof.skin));
for (let f = 0; f < 20; f++) {
  const ox = (f % 5) * CELL, oy = Math.floor(f / 5) * CELL;
  TRI.forEach(([x, y], i) => { uv[f * 6 + i * 2] = (ox + x) / atlas.width; uv[f * 6 + i * 2 + 1] = 1 - (oy + y) / atlas.height; });
}
geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
geo.computeVertexNormals();
const dieTex = new THREE.CanvasTexture(atlas);
dieTex.colorSpace = THREE.SRGBColorSpace;
dieTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
const dieMat = new THREE.MeshToonMaterial({ map: dieTex, gradientMap: grad });
// en la mano se dibuja siempre encima (el d20 es convexo, así que no se rompe)
const handMat = dieMat.clone();
handMat.depthFunc = THREE.AlwaysDepth;

// forma física convexa a partir de los mismos vértices
const uniq = [], idx = new Map();
const faceIdx = faces.map(({ vs }) => vs.map(v => {
  const k = v.toArray().map(x => x.toFixed(4)).join();
  if (!idx.has(k)) { idx.set(k, uniq.length); uniq.push(new CANNON.Vec3(v.x, v.y, v.z)); }
  return idx.get(k);
}));
const dieShape = new CANNON.ConvexPolyhedron({ vertices: uniq, faces: faceIdx });

/* ---------- física ---------- */
const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -38, 0) });
world.allowSleep = true;
world.solver.iterations = 14;
const mDie = new CANNON.Material('die'), mTable = new CANNON.Material('table'), mWall = new CANNON.Material('wall');
world.addContactMaterial(new CANNON.ContactMaterial(mDie, mTable, { friction: 0.32, restitution: 0.42 }));
world.addContactMaterial(new CANNON.ContactMaterial(mDie, mWall, { friction: 0.2, restitution: 0.55 }));
world.addContactMaterial(new CANNON.ContactMaterial(mDie, mDie, { friction: 0.2, restitution: 0.5 }));
function plane(mat, x, y, z, ex, ey) {
  const b = new CANNON.Body({ mass: 0, material: mat, shape: new CANNON.Plane() });
  b.position.set(x, y, z);
  b.quaternion.setFromEuler(ex, ey, 0);
  world.addBody(b);
}
plane(mTable, 0, 0, 0, -Math.PI / 2, 0);            // mesa
plane(mWall, -T.hw, 0, 0, 0, Math.PI / 2);          // izquierda
plane(mWall, T.hw, 0, 0, 0, -Math.PI / 2);          // derecha
plane(mWall, 0, 0, T.z0, 0, 0);                     // fondo
plane(mWall, 0, 0, T.z1, 0, Math.PI);               // frente

/* ---------- sonido ---------- */
const sfx = (name, o) => { if (!halted) playSfx(name, o); };
const buzz = p => { if (opt().vib && navigator.vibrate && !halted) try { navigator.vibrate(p); } catch { /* sin vibración */ } };
const onTable = () => !!(run && fight) && !inShop() && state !== 'title' && state !== 'end';   // los dados solo suenan frente a un jefe
function applyVolume() { const o = opt(); setVolumes(o.mute ? 0 : o.mus / 100, o.mute ? 0 : o.vol / 100); }
// elige tema e intensidad según lo que pasa en la mesa
function tune() {
  if (state === 'title') { playTheme('title', 1); setTension(0); return; }
  if (inShop()) { playTheme('shop', 1); setTension(0); return; }
  if (state === 'path') { setTension(0); return; }
  if (!fight || !run) return;
  if (state === 'end' || state === 'dying') { setTension(0); setIntensity(0); return; }
  setTension(run.hearts === 1 ? 2 : fight.hurt ? 1 : 0);           // herido, o con el último corazón
  playTheme(fight.B.final ? 'final' : cavernTheme(fight.B.id), bossAnim.furious || fight.B.final && fight.hp < fight.maxHp * 0.7 ? 3 : fight.throws || fight.B.final ? 2 : 1);
}

/* ---------- partículas pixeladas ---------- */
const PMAX = 5000;
const pPos = new Float32Array(PMAX * 3), pCol = new Float32Array(PMAX * 3), pSize = new Float32Array(PMAX);
const pVel = new Float32Array(PMAX * 3), pLife = new Float32Array(PMAX), pMaxL = new Float32Array(PMAX);
const pBase = new Float32Array(PMAX), pGrav = new Float32Array(PMAX), pDrag = new Float32Array(PMAX);
const pC1 = new Float32Array(PMAX * 3), pC2 = new Float32Array(PMAX * 3), pShape = new Float32Array(PMAX);
let pHead = 0;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('pcolor', new THREE.BufferAttribute(pCol, 3).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('psize', new THREE.BufferAttribute(pSize, 1).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('pshape', new THREE.BufferAttribute(pShape, 1).setUsage(THREE.DynamicDrawUsage));
const points = new THREE.Points(pGeo, new THREE.ShaderMaterial({
  vertexShader: `attribute float psize; attribute vec3 pcolor; attribute float pshape; varying vec3 vC; varying float vS;
    void main(){ vC = pcolor; vS = pshape; vec4 mv = modelViewMatrix * vec4(position, 1.);
      gl_Position = psize <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * mv;   // muertas: fuera de pantalla
      gl_PointSize = psize <= 0. ? 0. : max(1., floor(psize * clamp(16. / -mv.z, 0.6, 2.5) + 0.5)); }`,
  fragmentShader: `varying vec3 vC; varying float vS;
    void main(){
      vec2 c = gl_PointCoord - 0.5;
      if (vS > 0.5 && vS < 1.5 && abs(c.x) > 0.17 && abs(c.y) > 0.17) discard;          // cruz
      if (vS > 1.5 && vS < 2.5 && abs(c.x) + abs(c.y) > 0.5) discard;                    // rombo
      if (vS > 2.5) { float r = length(c); if (r > 0.5 || r < 0.26) discard; }           // anillo (runa)
      gl_FragColor = vec4(vC, 1.);
    }`,
  depthWrite: false, transparent: true
}));
points.renderOrder = 5;
points.frustumCulled = false;
scene.add(points);
const C = h => new THREE.Color(h);
const PAL = {
  ember:  [C(0xb83a14), C(0x7a1e0c), C(0xe0661a)],
  stone:  [C(0x4a4248), C(0x2e2a30), C(0x6a5f5a)],
  shadow: [C(0x1a1420), C(0x2a1f33), C(0x3d2f45)],
  arcane: [C(0x5b2a86), C(0x2d1452), C(0x8a4fd0)],
  fel:    [C(0x2f6b3a), C(0x173a22), C(0x6fae3a)],
  blood:  [C(0x8a0f12), C(0x4f070a), C(0xc21a1a)],
  ash:    [C(0x55505a), C(0x37333b), C(0x77707a)],
  gold:   [C(0xb8860b), C(0x8a5a00), C(0xe0b040)],
  nat20:  [C(0x18b89a), C(0x0c6a6e), C(0x7affd8)],
  nat1:   [C(0xd01c6a), C(0x6a0c3c), C(0xff5a9a)]
};
const pick = a => a[(Math.random() * a.length) | 0];
function emit(x, y, z, o) {
  const n = (o.n * [0.35, 1, 1.6][opt().parts]) | 0;
  for (let k = 0; k < n; k++) {
    const i = pHead; pHead = (pHead + 1) % PMAX;
    const sp = o.speed * (0.35 + Math.random() * 0.65);
    let vx = (Math.random() - 0.5) * 2, vy = (Math.random() - 0.5) * 2, vz = (Math.random() - 0.5) * 2;
    const l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l;
    const sp3 = o.spread ?? 0;
    pPos[i * 3] = x + (Math.random() - 0.5) * sp3;
    pPos[i * 3 + 1] = y + (Math.random() - 0.5) * sp3;
    pPos[i * 3 + 2] = z + (Math.random() - 0.5) * sp3;
    pVel[i * 3] = vx * sp + (o.vx || 0);
    pVel[i * 3 + 1] = Math.abs(vy) * sp * (o.upBias ?? 1) + (o.vy || 0);
    pVel[i * 3 + 2] = vz * sp + (o.vz || 0);
    const life = Math.min(1.3, o.life * (0.6 + Math.random() * 0.6));   // nada se queda
    pLife[i] = pMaxL[i] = life;
    pBase[i] = o.size * (0.7 + Math.random() * 0.6);
    pGrav[i] = o.grav ?? 20; pDrag[i] = o.drag ?? 1.5; pShape[i] = o.shape ?? 0;
    const c1 = pick(o.pal), c2 = pick(o.pal);
    pC1[i * 3] = c1.r; pC1[i * 3 + 1] = c1.g; pC1[i * 3 + 2] = c1.b;
    pC2[i * 3] = c2.r; pC2[i * 3 + 1] = c2.g; pC2[i * 3 + 2] = c2.b;
  }
}
function updateParticles(dt) {
  for (let i = 0; i < PMAX; i++) {
    if (pLife[i] <= 0) { pSize[i] = 0; continue; }
    pLife[i] -= dt;
    const j = i * 3, f = Math.exp(-pDrag[i] * dt);
    pVel[j + 1] -= pGrav[i] * dt;
    pVel[j] *= f; pVel[j + 1] *= f; pVel[j + 2] *= f;
    pPos[j] += pVel[j] * dt; pPos[j + 1] += pVel[j + 1] * dt; pPos[j + 2] += pVel[j + 2] * dt;
    if (pPos[j + 1] < 0.05 && Math.abs(pPos[j]) < T.hw && pPos[j + 2] > T.z0 && pPos[j + 2] < T.z1) {
      pPos[j + 1] = 0.05; pVel[j + 1] = 0; pLife[i] = Math.min(pLife[i], 0.12);    // se apaga al tocar la mesa
    }
    const k = pLife[i] / pMaxL[i];
    pSize[i] = pLife[i] <= 0 ? 0 : pBase[i] * (k > 0.5 ? 1 : Math.ceil(k * 6) / 3);     // se encoge a saltos
    const c = Math.random() < 0.15 ? pC2 : pC1;                                          // parpadeo retro
    const dim = k < 0.25 ? 0.55 : 1;
    pCol[j] = c[j] * dim; pCol[j + 1] = c[j + 1] * dim; pCol[j + 2] = c[j + 2] * dim;
  }
  pGeo.attributes.position.needsUpdate = pGeo.attributes.pcolor.needsUpdate = pGeo.attributes.psize.needsUpdate = pGeo.attributes.pshape.needsUpdate = true;
}
function impact(contact, body, v) {
  const p = contact.bi === body ? contact.bi.position.vadd(contact.ri) : contact.bj.position.vadd(contact.rj);
  const s = clamp(v / 12, 0.3, 1.6);
  emit(p.x, p.y + 0.1, p.z, { n: 10 * s + 3, speed: 8 * s, life: 0.3, size: 2, grav: 30, drag: 2, pal: PAL.ember, upBias: 1.2 });
  emit(p.x, p.y + 0.15, p.z, { n: 12 * s + 3, speed: 3 * s, life: 0.5, size: 3, grav: -1, drag: 4, pal: PAL.stone, upBias: 0.6, spread: 0.5 });
  if (v > 14) emit(p.x, p.y + 0.2, p.z, { n: 24, speed: 11, life: 0.35, size: 3, grav: 0, drag: 5, pal: PAL.shadow, upBias: 0.08 });
}
// 1 y 20 naturales: sonido, vibración y su propio color de partículas
let spunAt = 0;
let hitStop = 0;
function moment(v) {
  if (v !== 1 && v !== 20) { sfx('settle', { n: v }); return; }
  sfx(v === 1 ? 'die1' : 'die20');
  if (v === 20) stat('nat20');
  buzz(v === 1 ? [70, 50, 160] : [20, 30, 20, 30, 90]);
  camShake = Math.max(camShake, v === 1 ? 0.7 : 0.45);
}
let painFx = 0;                                       // tirón de imagen
// partículas distintas según la puntuación
function celebrate(d) {
  const { x, y, z } = d.mesh.position, v = d.value;
  if (state !== 'title') moment(v);
  if (v === 20) {                     // 20 natural: destellos turquesa, el único número con ese color
    emit(x, y + 0.4, z, { n: 90, speed: 8, life: 1, size: 4, grav: 6, drag: 2, pal: PAL.nat20, upBias: 2, shape: 1 });
    emit(x, y, z, { n: 50, speed: 2, vy: 5, life: 1, size: 3, grav: -2, drag: 1.5, pal: PAL.nat20, spread: 1.2 });
  } else if (v >= 16) {               // gran éxito: destellos dorados y brasas
    emit(x, y + 0.4, z, { n: 70, speed: 8, life: 0.9, size: 4, grav: 6, drag: 2, pal: PAL.gold, upBias: 2, shape: 1 });
    emit(x, y, z, { n: 40, speed: 2, vy: 4, life: 0.9, size: 2, grav: -2, drag: 1.5, pal: PAL.ember, spread: 1.2 });
  } else if (v >= 11) {               // éxito: runas arcanas que suben
    emit(x, y, z, { n: 24, speed: 1, vy: 4, life: 1.1, size: 5, grav: -1, drag: 1.5, pal: PAL.arcane, spread: 1.8, shape: 3 });
    emit(x, y + 0.3, z, { n: 30, speed: 4, life: 0.7, size: 2, grav: 0, drag: 3, pal: PAL.arcane, shape: 2 });
  } else if (v >= 6) {                // normal: brasas tenues
    emit(x, y, z, { n: 30, speed: 1.5, vy: 3, life: 0.9, size: 2, grav: -1, drag: 1.5, pal: PAL.ember, spread: 1.2 });
  } else if (v >= 2) {                // fallo: ceniza que cae
    emit(x, y + 1.6, z, { n: 40, speed: 0.8, life: 1.1, size: 3, grav: 3, drag: 2, pal: PAL.ash, spread: 2.2 });
  } else {                            // 1 natural: magenta
    emit(x, y + 0.4, z, { n: 90, speed: 7, life: 0.9, size: 4, grav: 14, drag: 1.5, pal: PAL.nat1, upBias: 1.4, shape: 1 });
    emit(x, y, z, { n: 40, speed: 1.5, vy: 2.5, life: 1.1, size: 3, grav: -1, drag: 1.5, pal: PAL.nat1, spread: 1.5 });
  }
}

/* ---------- dados ---------- */
let N = 3;                                       // dados en juego (el Dado gemelo agrega un 4.º)
const dice = [0, 1, 2, 3].map(i => {
  const mesh = new THREE.Mesh(geo, dieMat);
  mesh.castShadow = true;
  mesh.quaternion.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6));
  scene.add(mesh);
  return { i, mesh, body: null, state: 'idle', value: null, restT: 0, curve: 0, curveT: 0, curveDir: new THREE.Vector3(),
    lastTick: 0, hitDie: false, hitWall: false, label: null, sink: 0 };
});
const live = () => dice.slice(0, N);
const camDir = new THREE.Vector3();
function slotPos(i, out = new THREE.Vector3()) {
  const aspect = camera.aspect;
  const sx = (aspect < 1 ? 0.66 : clamp(0.5 / aspect, 0.18, 0.5)) * (N > 3 ? 0.68 : 1);
  const slim = aspect < 1 && run?.brews.length;
  const ndc = new THREE.Vector3(slim ? -0.2 + (i - (N - 1) / 2) * (N > 3 ? 0.37 : 0.49) : (i - (N - 1) / 2) * sx, -0.62, 0.5).unproject(camera);
  const dir = ndc.sub(camera.position).normalize();
  camera.getWorldDirection(camDir);
  return out.copy(camBase).addScaledVector(dir, handDist / dir.dot(camDir));
}

// atlas "niebla": caras sin número
const fogAtlas = document.createElement('canvas');
fogAtlas.width = atlas.width; fogAtlas.height = atlas.height;
paintAtlas(fogAtlas.getContext('2d'), skinOf(prof.skin), true);
const fogTex = new THREE.CanvasTexture(fogAtlas);
fogTex.colorSpace = THREE.SRGBColorSpace;
let D20 = '';
function setSkin(id) {
  prof.skin = id;
  const sk = skinOf(id);
  paintAtlas(ag, sk); paintAtlas(fogAtlas.getContext('2d'), sk, true);
  dieTex.needsUpdate = fogTex.needsUpdate = true;
  D20 = iconOf(new THREE.Mesh(geo, dieMat), 12, [0.35, 0.5, 0], 0.56);
}
// un dado encantado cambia de material; se pinta la primera vez que hace falta
const enchLooks = {};
let fogOn = false;
function enchLook(id) {
  if (!enchLooks[id]) {
    const sk = DIE_SKIN[id], [tex1, tex2] = [false, true].map(fog => {
      const c = document.createElement('canvas'); c.width = atlas.width; c.height = atlas.height;
      paintAtlas(c.getContext('2d'), sk, fog);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    });
    const mat = new THREE.MeshToonMaterial({ map: tex1, gradientMap: grad, emissive: '#ffffff', emissiveMap: tex1, emissiveIntensity: sk.glow * 0.45, transparent: !!sk.alpha, opacity: sk.alpha || 1 }), hand = mat.clone();
    hand.depthFunc = THREE.AlwaysDepth;
    enchLooks[id] = { tex: tex1, fog: tex2, mat, hand };
    fogLook(enchLooks[id]);
  }
  return enchLooks[id];
}
function fogLook(l) { for (const m of [l.mat, l.hand]) { m.map = m.emissiveMap = fogOn ? l.fog : l.tex; m.needsUpdate = true; } }
const cursed = k => !!(run && fight && fight.curse === k && !inShop() && state !== 'title');
const enchOf = d => run && state !== 'title' && !cursed('antimagia') && run.ench[d.i] || null;
const ghost = d => enchOf(d) === 'espectro';
const ENCH_PAL = Object.fromEntries(Object.entries(TOMES).map(([k, o]) => [k, [C(o.color), C(DIE_SKIN[k].bg), C(0xffffff)]]));
function setFogDice(on) {
  fogOn = on; Object.values(enchLooks).forEach(fogLook);
  dieMat.map = handMat.map = on ? fogTex : dieTex;
  dieMat.needsUpdate = handMat.needsUpdate = true;
  scene.fog.near = on ? 14 : 45; scene.fog.far = on ? 46 : 80;
}

/* ---------- sonido extra ---------- */
function ensureAudio() { startAudio(); applyVolume(); }
addEventListener('pointerdown', ensureAudio, true);
addEventListener('keydown', ensureAudio, true);

/* ---------- utilidades de pantalla ---------- */
function screenOf(v) {
  const p = v.clone().project(camera);
  return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, behind: p.z > 1 };
}
function toast(text, ms = 1300) {
  const el = $('toast');
  el.textContent = text;
  el.style.animationDuration = ms + 'ms';
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
const sleep = ms => new Promise(r => gameDelay(r, ms));
const floats = [];
function floatText(text, pos, o = {}) {
  const el = document.createElement('div');
  el.className = 'float ' + (o.cls || '');
  el.textContent = text;
  if (o.color) el.style.color = o.color;
  $('floats').appendChild(el);
  const f = { el, pos: pos.clone(), t: 0, life: o.life ?? 1.2, rise: o.rise ?? 1.4, follow: o.follow };
  floats.push(f);
  return f;
}
function killFloat(f) { if (!f) return; f.life = 0; }
function clearTable() { collectAll(); floats.forEach(killFloat); $('panel').classList.remove('on'); }
function updateFloats(dt) {
  for (let k = floats.length - 1; k >= 0; k--) {
    const f = floats[k];
    f.t += dt;
    if (f.t >= f.life) { f.el.remove(); floats.splice(k, 1); continue; }
    const p = (f.follow ? f.follow() : f.pos).clone(); p.y += f.rise * Math.min(f.t, 1.5);
    const s = screenOf(p);
    f.el.style.transform = `translate(${s.x.toFixed(0)}px, ${s.y.toFixed(0)}px) translate(-50%, -50%)`;
    f.el.style.opacity = f.life !== Infinity && f.t > f.life - 0.3 ? (f.life - f.t) / 0.3 : 1;
  }
}

/* ---------- texturas ---------- */
function spriteTex(cnv) {
  const t = new THREE.CanvasTexture(cnv);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// icono: un modelo 3D renderizado a SxS con el mismo post-proceso (fondo transparente)
function iconOf(obj, S = 32, rot = [0.3, 0.6, 0], fit = 0.53) {
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xfff4e0, 0x3a2f4a, 1.1));
  const l = new THREE.DirectionalLight(0xffffff, 2); l.position.set(-3, 4, 6); sc.add(l);
  obj.rotation.set(...rot);
  sc.add(obj);
  const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  const r = Math.max(sz.x, sz.y) * fit;
  const cam = new THREE.OrthographicCamera(c.x - r, c.x + r, c.y + r, c.y - r, -10, 10);
  const a = new THREE.WebGLRenderTarget(S, S), b = new THREE.WebGLRenderTarget(S, S);
  const U = postMat.uniforms, oldRes = U.res.value.clone();
  renderer.setClearColor(0x000000, 0);
  renderer.setRenderTarget(a); renderer.render(sc, cam);
  U.tex.value = a.texture; U.keepA.value = 1; U.ink.value = 0; U.res.value.set(S, S);
  renderer.setRenderTarget(b); renderer.render(postScene, postCam);
  const px = new Uint8Array(S * S * 4);
  renderer.readRenderTargetPixels(b, 0, 0, S, S, px);
  renderer.setRenderTarget(null); renderer.setClearColor(BG, 1);
  U.tex.value = rt.texture; U.keepA.value = 0; U.ink.value = 1; U.res.value.copy(oldRes);
  a.dispose(); b.dispose();
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) img.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
  if (S >= 16) {                                               // contorno oscuro de 1 pixel, como los objetos en la mesa
    const D = img.data, solid = (x, y) => x >= 0 && y >= 0 && x < S && y < S && D[(y * S + x) * 4 + 3] > 200;
    const edge = [];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) edge.push((y * S + x) * 4);
    for (const i of edge) { D[i] = 13; D[i + 1] = 8; D[i + 2] = 22; D[i + 3] = 254; }
  }
  g.putImageData(img, 0, 0);
  return cv.toDataURL();
}
const iconCache = {};
const relicIcon = id => iconCache[id] || (iconCache[id] = iconOf(buildRelic(id, false).group, 48, [0.22, 0.42, 0], 0.54));
const candleIcon = d => { const lit = diffOpen(d.id), k = 'vela' + d.id + lit; return iconCache[k] || (iconCache[k] = iconOf(buildCandle(d.id, d.color, lit), 56, [0.16, 0.3, 0], 0.52)); };
const FAM = new Proxy({}, { get: (_, id) => ITEM[id] && { ...ITEM[id], url: relicIcon(id) } });
const HEART = [iconOf(buildHeart(false), 12, [0.15, 0.35, 0], 0.56), iconOf(buildHeart(true), 12, [0.15, 0.35, 0], 0.56)];
const COIN = iconOf(buildCoin(), 16, [0.2, -0.55, 0], 0.56);
setSkin(prof.skin);
const COIN_S = iconOf(buildCoin(), 12, [0.2, -0.55, 0], 0.56);
const coinTag = n => `<img class="ci" src="${COIN}" alt="">${n}`;
const priceTag = n => `<img class="cs" src="${COIN_S}" alt=""><span>${n}</span>`;
$('coin').src = COIN_S;

/* ---------- jefe 3D (detrás de la mesa, agarrando el borde) ---------- */
const BOSS_MODELS = {};
function bossModel(id) {
  if (!BOSS_MODELS[id]) {
    const m = buildBoss(id, T.z0, RIM);
    m.root.visible = false;
    scene.add(m.root);
    BOSS_MODELS[id] = m;
  }
  return BOSS_MODELS[id];
}
let bossM = bossModel('goblin');
const bossAnim = { rage: 0, furious: false, pain: 0, roar: 0, bored: 0, side: 1, look: null, flash: 0, shake: 0, lunge: 0, slamT: -1, onSlam: null, dying: 0, rise: 0, slamY: 0 };
const bossFocus = () => bossM.head.getWorldPosition(new THREE.Vector3());
let camShake = 0;
function bossSlam(onImpact) { bossAnim.slamT = 0; bossAnim.onSlam = onImpact; }

/* ---------- la mesa del jefe: runas y trampas (casillas, objetos con física y fuerzas) ---------- */
const TILE_TEX = Object.fromEntries(['rune'].map(k => [k, spriteTex(tileArt[k]())]));
const zoneGroup = new THREE.Group();
scene.add(zoneGroup);
let zones = [];
const mHaz = new CANNON.Material('haz');
world.addContactMaterial(new CANNON.ContactMaterial(mDie, mHaz, { friction: 0.1, restitution: 0.6 }));
const hz = { bodies: [], wind: 0, tilt: 0, pend: null, tents: [], magnet: null, t: 0 };
const MAGNET = new THREE.Vector3(-T.hw + 1, 0.5, T.z0 + 1);
const TILE_SIZE = { rune: 3.0, spikes: 2.4, pit: 3.2, web: 3.0, ice: 3.4, lava: 2.8, portalA: 2.4, portalB: 2.4 };
const OBJ_R = { hongo: 1.1, muro: 1.8, bomba: 0.8, tentaculo: 1.6 };
// trampa activa: el jefe la trae y no tienes nada que la anule
const trapOn = k => !!(run && fight && fight.traps.includes(k) && !modOf('exile') && !immune(k));
function clearHazards() {
  top.userData.paint('');
  for (let b of hz.bodies) world.removeBody(b);
  hz.bodies = [], hz.tents = [], hz.pend = null, hz.magnet = null, zoneGroup.clear(), zones = [], world.gravity.set(0, -38, 0);
}
// Tintes del tapete para las habilidades que dependen de la posición.
// Tintes del tapete para las habilidades que dependen de la posición.
function markBoard() {
  if (!fight || !run || modOf('exile')) return;
  const pattern = trapOn('polvoLunar') ? 'lunar' : trapOn('tenazas') ? 'tenazas' : trapOn('sal') ? 'sal' : trapOn('penumbra') ? (tirMax() - fight.tiradas) % 2 ? 'right' : 'left' : '';
  if (pattern) top.userData.paint(pattern);
}
// las runas y el charco de oro son marcas en el tapete: van planas
function layFlat(type, tex, x, z, size) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02 + zones.length * 0.001, z); m.renderOrder = 1;
  zoneGroup.add(m); zones.push({ type, x, z, mesh: m, half: size / 2 });
}
const layRune = (x, z, size) => layFlat('rune', TILE_TEX.rune, x, z, size);
const POOL_TEX = spriteTex(pixelArt(28, 28, P => { for (const [x, y, r] of [[14, 14, 11], [7, 9, 5], [21, 8, 5], [21, 20, 6], [8, 21, 5]]) P.ell(x, y, r, r, '#b87810'); for (const [x, y, r] of [[14, 14, 9.5], [7, 9, 3.6], [21, 8, 3.6], [21, 20, 4.6], [8, 21, 3.6]]) P.ell(x, y, r, r, '#f0b82a'); P.ell(11, 11, 4, 2.4, '#ffe98a'); P.ell(19, 18, 2.4, 1.5, '#ffe98a'); P.px(20, 9, '#fffbe0'); P.px(7, 8, '#fffbe0'); }));
const layPool = () => layFlat('gold', POOL_TEX, fight.pool.x, fight.pool.z, 4.6);
function placeTable() {
  if (clearHazards(), !run || !fight) return;
  markBoard();
  let tr = modOf('exile') ? [] : fight.traps,
    want = [['rune', 2 + modOf('runes')]],
    T2 = k => tr.includes(k) && !immune(k);
  T2('pinchos') && want.push(['spikes', T2('foso') ? 2 : 3]), T2('foso') && want.push(['pit', 1]), T2('telarana') && want.push(['web', 2]), T2('hielo') && want.push(['ice', 2]), T2('lava') && want.push(['lava', 2]), T2('portales') && want.push(['portalA', 1], ['portalB', 1]), T2('hongos') && want.push(['hongo', 3]), T2('muros') && want.push(['muro', 2]), T2('bombas') && want.push(['bomba', 3]), T2('tentaculo') && want.push(['tentaculo', 2]);
  let taken = [],
    free = (x, z, r) => taken.every(o => Math.hypot(o.x - x, o.z - z) > o.r + r),
    spot = (r, zMin = T.z0 + 1.6, zMax = T.z1 - 4.6) => {
      let x,
        z,
        tries = 0;
      do x = (Math.random() * 2 - 1) * (T.hw - 1.4), z = zMin + Math.random() * (zMax - zMin); while (!free(x, z, r) && ++tries < 80);
      return taken.push({
        x: x,
        z: z,
        r
      }), [x, z];
    };
  for (const q of fight.stars) { taken.push({ x: q.x, z: q.z, r: 2 }); layRune(q.x, q.z, 4.2); }
  if (fight.pool) { taken.push({ ...fight.pool, r: 1.4 }); layPool(); }
  T2('pendulo') && taken.push({
    x: 0,
    z: ZC - 1.5,
    r: 0
  });
  for (let [type, n] of want) for (let k = 0; k < n; k++) {
    if (TILE_SIZE[type]) {
      let size = TILE_SIZE[type] * (type === 'rune' && modOf('runeSize') || 1),
        [x, z] = spot(size / 2 + 0.2),
        m, tick;
      if (type === 'rune') { layRune(x, z, size); continue; }
      ({ group: m, tick } = arenaTile(type, k)); m.position.set(x, 0, z);
      zoneGroup.add(m);
      zones.push({
        type: type,
        x: x,
        z: z,
        mesh: m,
        tick,
        half: size / 2
      });
      continue;
    }
    let [x2, z2] = spot(OBJ_R[type]),
      obj = buildHazard(type);
    obj.position.set(x2, 0, z2), zoneGroup.add(obj);
    let body;
    if (type === 'hongo') body = new CANNON.Body({
      mass: 0,
      material: mHaz,
      shape: new CANNON.Cylinder(0.75, 0.75, 1.3, 8),
      position: new CANNON.Vec3(x2, 0.65, z2)
    });else if (type === 'muro') {
      let yaw = (Math.random() - 0.5) * 1.6;
      obj.rotation.y = yaw, body = new CANNON.Body({
        mass: 0,
        material: mHaz,
        shape: new CANNON.Box(new CANNON.Vec3(1.5, 0.75, 0.25)),
        position: new CANNON.Vec3(x2, 0.75, z2)
      }), body.quaternion.setFromEuler(0, yaw, 0);
    } else type === 'bomba' ? body = new CANNON.Body({
      mass: 0,
      material: mHaz,
      shape: new CANNON.Sphere(0.48),
      position: new CANNON.Vec3(x2, 0.45, z2)
    }) : type === 'tentaculo' && (body = new CANNON.Body({
      type: CANNON.Body.KINEMATIC,
      material: mHaz,
      shape: new CANNON.Cylinder(0.45, 0.45, 3.2, 6),
      position: new CANNON.Vec3(x2, 1.6, z2)
    }), hz.tents.push({
      body: body,
      obj: obj,
      x: x2,
      z: z2,
      ph: Math.random() * 6
    }), obj.position.set(x2, 0, z2));
    body.userData = {
      kind: type,
      obj: obj
    }, body.collisionFilterGroup = 2, world.addBody(body), hz.bodies.push(body);
  }
  if (T2('pendulo')) {
    let obj = buildHazard('pendulo');
    zoneGroup.add(obj);
    let body = new CANNON.Body({
      type: CANNON.Body.KINEMATIC,
      material: mHaz,
      shape: new CANNON.Box(new CANNON.Vec3(1.3, 0.65, 0.12)),
      position: new CANNON.Vec3(0, 0.75, ZC - 1.5)
    });
    body.userData = {
      kind: 'pendulo',
      obj: obj
    }, body.collisionFilterGroup = 2, world.addBody(body), hz.bodies.push(body), hz.pend = {
      body: body,
      obj: obj
    };
  }
  T2('iman') && (hz.magnet = buildHazard('iman'), hz.magnet.position.set(MAGNET.x, 0, MAGNET.z), hz.magnet.rotation.y = Math.PI / 4, zoneGroup.add(hz.magnet)), hz.wind = T2('viento') ? Math.random() < 0.5 ? -1 : 1 : 0, hz.tilt = T2('inclina') ? Math.random() < 0.5 ? -1 : 1 : 0, hz.tilt && trapOn('inclina') && world.gravity.set(hz.tilt * 6, -38, 0), hz.wind && trapOn('viento') && toast(`Viento hacia la ${hz.wind < 0 ? 'izquierda' : 'derecha'}`, 1100), hz.tilt && trapOn('inclina') && toast(`\xA1La mesa se inclina a la ${hz.tilt < 0 ? 'izquierda' : 'derecha'}!`, 1200);
}
function zoneAt(type, x, z) {
  return zones.find(o => o.type === type && (type === 'spikes'
    ? Math.abs(x - o.x) < o.half && Math.abs(z - o.z) < o.half
    : Math.hypot(x - o.x, z - o.z) < o.half * 0.92));
}
// golpe de un objeto de la mesa a un dado
function hazardHit(d, kind, bodyH) {
  let b = d.body;
  if (!b) return;
  let p = b.position;
  if (kind === 'hongo') {
    let dx = p.x - bodyH.position.x,
      dz = p.z - bodyH.position.z,
      l = Math.hypot(dx, dz) || 1;
    b.velocity.set(dx / l * 13, 7, dz / l * 13), d.bumped = !0, sfx('boing'), emit(bodyH.position.x, 1.4, bodyH.position.z, {
      n: 30,
      speed: 5,
      life: 0.5,
      size: 3,
      grav: 6,
      drag: 2,
      pal: PAL.blood.concat(PAL.gold),
      shape: 2
    });
  } else if (kind === 'bomba') {
    if (bodyH.userData.gone) return;
    bodyH.userData.gone = !0, gameDelay(() => {
      world.removeBody(bodyH), zoneGroup.remove(bodyH.userData.obj);
    }, 0);
    let f = modOf('boom') ? 2 : 1;
    for (let o of live()) if (o.body && o.state === 'rolling' && !ghost(o)) {
      let q = o.body.position,
        dx = q.x - bodyH.position.x,
        dz = q.z - bodyH.position.z,
        l = Math.hypot(dx, dz) || 1;
      if (l > 5) continue;
      o.body.wakeUp(), o.body.velocity.set(dx / l * 14 * f, 11 * f, dz / l * 14 * f), o.body.angularVelocity.set((Math.random() - 0.5) * 25, (Math.random() - 0.5) * 25, (Math.random() - 0.5) * 25), o.bumped = o.bombed = !0, o.restT = 0;
    }
    let {
      x: x,
      z: z
    } = bodyH.position;
    emit(x, 0.8, z, {
      n: 140,
      speed: 14,
      life: 0.7,
      size: 4,
      grav: 8,
      drag: 2,
      pal: PAL.ember.concat(PAL.gold),
      upBias: 1.2
    }), emit(x, 0.8, z, {
      n: 70,
      speed: 4,
      life: 1.1,
      size: 6,
      grav: -3,
      drag: 2,
      pal: PAL.shadow,
      spread: 1.5
    }), camShake = 0.9, sfx('boom'), buzz(60), toast('¡BUM!', 700);
  } else (kind === 'pendulo' || kind === 'tentaculo') && (d.bumped = !0, b.velocity.y = Math.max(b.velocity.y, 5), performance.now() - (d.lastHz || 0) > 300 && (d.lastHz = performance.now(), sfx(kind === 'pendulo' ? 'clang' : 'squelch'), emit(p.x, p.y, p.z, {
    n: 25,
    speed: 7,
    life: 0.4,
    size: 3,
    grav: 10,
    drag: 2,
    pal: kind === 'pendulo' ? PAL.stone : PAL.fel
  })));
}
// fuerzas que las trampas aplican a cada paso de la física
function hazardStep(h) {
  hz.t += h;
  if (hz.pend) {
    const w = 1.35, A = T.hw - 1.4, x = Math.sin(hz.t * w) * A;
    hz.pend.body.position.x = x; hz.pend.body.velocity.set(Math.cos(hz.t * w) * A * w, 0, 0);
  }
  for (const tn of hz.tents) {
    const a = hz.t * 2.2 + tn.ph, x = tn.x + Math.cos(a) * 1.1, z = tn.z + Math.sin(a) * 1.1;
    tn.body.velocity.set((x - tn.body.position.x) / h, 0, (z - tn.body.position.z) / h);
    tn.body.position.set(x, 1.6, z);
  }
  for (const d of live()) {
    const b = d.body;
    if (!b || d.state !== 'rolling') continue;
    const p = b.position, low = p.y < 1.7;
    const pull = enchOf(d) === 'iman' ? 15 : fight.fx.arena ? 17 : modOf('runeMagnet') ? 9 : 0;
    if (pull && b.velocity.length() < (pull > 9 ? 8 : 5)) {
      let best = null, bd = pull > 9 ? 9 : 6;
      for (const z of zones) if (z.type === 'rune') { const l = Math.hypot(z.x - p.x, z.z - p.z); if (l < bd) { bd = l; best = z; } }
      if (best && bd > 0.3) b.applyForce(new CANNON.Vec3((best.x - p.x) / bd * pull, 0, (best.z - p.z) / bd * pull));
    }
    if (ghost(d)) { if (world.gravity.x) b.applyForce(new CANNON.Vec3(-world.gravity.x, 0, 0)); continue; }
    if (hz.magnet && trapOn('iman')) {
      mv.set(MAGNET.x - p.x, 0, MAGNET.z - p.z);
      mv.scale(13 / (mv.length() || 1), mv);
      b.applyForce(mv);
    }
    if (hz.wind && trapOn('viento')) b.applyForce(new CANNON.Vec3(hz.wind * 12, 0, 0));
    if (low && trapOn('hielo') && zoneAt('ice', p.x, p.z)) {
      const sp = Math.hypot(b.velocity.x, b.velocity.z);
      if (sp > 0.25) b.applyForce(new CANNON.Vec3(b.velocity.x / sp * 10, 0, b.velocity.z / sp * 10));
      else b.velocity.x += (Math.random() - 0.5) * 2;
      d.restT = 0;
    }
    if (low && trapOn('telarana') && zoneAt('web', p.x, p.z)) {
      b.velocity.scale(0.82, b.velocity); b.angularVelocity.scale(0.8, b.angularVelocity);
      if (!d.webbed) { d.webbed = true; emit(p.x, 0.5, p.z, { n: 20, speed: 2, life: 0.6, size: 2, grav: 1, drag: 3, pal: PAL.ash }); }
    }
    if (low && trapOn('portales') && (d.portCd || 0) < hz.t) {
      const za = zoneAt('portalA', p.x, p.z) || zoneAt('portalB', p.x, p.z);
      if (za) {
        const other = zones.find(o => o.type === (za.type === 'portalA' ? 'portalB' : 'portalA'));
        emit(p.x, 0.5, p.z, { n: 40, speed: 4, life: 0.5, size: 3, grav: -2, drag: 3, pal: PAL.arcane, shape: 2 });
        b.position.set(other.x, 1.4, other.z);
        d.portCd = hz.t + 1.2; d.ported = true;
        emit(other.x, 0.8, other.z, { n: 40, speed: 5, life: 0.5, size: 3, grav: -2, drag: 3, pal: PAL.gold, shape: 2 });
        sfx('portal');
      }
    }
  }
}
function updateHazards(dt, t) {
  if (hz.pend) { const p = hz.pend.body.position; hz.pend.obj.position.set(p.x, 0.1, p.z); hz.pend.obj.rotation.z = -Math.cos(hz.t * 1.35) * 0.35; }
  for (const tn of hz.tents) {
    tn.obj.position.set(tn.body.position.x, 0, tn.body.position.z);
    tn.obj.userData.segs.forEach((s, k) => { s.rotation.z = Math.sin(t * 3 + k * 0.7 + tn.ph) * 0.22; s.rotation.x = Math.cos(t * 2.4 + k * 0.6 + tn.ph) * 0.18; });
  }
  for (const b of hz.bodies) if (b.userData.kind === 'bomba' && b.userData.obj.userData.spark) b.userData.obj.userData.spark.scale.setScalar(0.7 + Math.random() * 0.8);
  if (hz.wind && trapOn('viento') && Math.random() < dt * 30) {
    const z = T.z0 + Math.random() * (T.z1 - T.z0), x = -hz.wind * (T.hw + 1);
    emit(x, 0.6 + Math.random() * 2.5, z, { n: 1, speed: 0, vx: hz.wind * 16, life: 0.9, size: 2, grav: 0, drag: 0, pal: PAL.ash });
  }
  for (const z of zones) {
    if (z.type === 'lava' && Math.random() < dt * 6) emit(z.x + (Math.random() - 0.5) * 2, 0.2, z.z + (Math.random() - 0.5) * 2, { n: 2, speed: 1, vy: 3, life: 0.6, size: 2, grav: 2, drag: 1, pal: PAL.ember });
    z.tick?.(t);
  }
  // mesa inclinada: la cámara se ladea un poco hacia el lado bajo
  const roll = hz.tilt && trapOn('inclina') && camera.aspect >= 1 ? -hz.tilt * 0.03 : 0;
  camera.up.lerp(new THREE.Vector3(Math.sin(roll), Math.cos(roll), 0), 1 - Math.exp(-dt * 3));
}

/* ---------- estante con reliquias colgadas (escena aparte, mismo post-proceso) ---------- */
const shelfScene = new THREE.Scene();
const shelfCam = new THREE.OrthographicCamera(0, 1, 0, -1, -50, 50);
shelfScene.add(new THREE.HemisphereLight(0xfff4e0, 0x5a4f6a, 1.7));
const shelfSun = new THREE.DirectionalLight(0xffffff, 2);
shelfSun.position.set(-3, 4, 6);
shelfScene.add(shelfSun);
const shelf = new THREE.Group();
shelf.rotation.x = 0.28;
shelfScene.add(shelf);
const SLOT = 1.3, SHELF_W = 5 * SLOT + 0.3;
{
  const wood = new THREE.MeshToonMaterial({ map: woodTex(6, '#6a4428', '#5e3c22', '#3a2412', '#8a6440', 1, 0.2), gradientMap: grad });
  const iron = new THREE.MeshToonMaterial({ color: 0x5a5466, gradientMap: grad });
  const plank = new THREE.Mesh(new THREE.BoxGeometry(SHELF_W, 0.3, 0.55), wood);
  plank.position.y = 0.15;
  shelf.add(plank);
  for (const x of [-SHELF_W / 2 + 0.2, SHELF_W / 2 - 0.2]) {        // cadenas que sostienen el estante
    for (let k = 0; k < 6; k++) {
      const l = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 3, 6), iron);
      l.position.set(x, 0.42 + k * 0.2, 0);
      l.rotation.y = k % 2 ? Math.PI / 2 : 0;
      shelf.add(l);
    }
  }
  for (let k = 0; k < 5; k++) {                                       // ganchos
    const x = (k - 2) * SLOT;
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.06), iron);
    h.position.set(x, -0.07, 0);
    shelf.add(h);
  }
}
const relicSlots = Array.from({ length: 5 }, (_, k) => {
  const pivot = new THREE.Group();
  pivot.position.set((k - 2) * SLOT, -0.14, 0);
  shelf.add(pivot);
  return { pivot, id: null, mats: [], swing: 0, glow: 0 };
});
let shelfBox = { cx: 0, cy: 0, u: 1 };
const shortPhone = matchMedia('(max-height:550px) and (min-aspect-ratio:3/2)');
const sideLayout = matchMedia('(min-width:920px) and (min-aspect-ratio:7/5)');
function layoutShelf() {
  $('shophead').style.top = ($('bar').getBoundingClientRect().bottom + 14).toFixed(0) + 'px';
  $('news').style.top = inShop() && innerWidth < innerHeight ? ($('shophead').getBoundingClientRect().bottom + 10).toFixed(0) + 'px' : '';   // los avisos no tapan la ficha
  let w = innerWidth,
    h = innerHeight,
    portrait = w < h;
  Object.assign(shelfCam, {
    left: 0,
    right: w,
    top: 0,
    bottom: -h
  }), shelfCam.updateProjectionMatrix();
  let side = (w - $('bar').offsetWidth) / 2 - 28,
    uSide = Math.min(clamp(h * 0.078, 30, 64), side / SHELF_W),
    left = !portrait && uSide >= 30,
    u = left ? uSide : Math.min(w / (SHELF_W + 0.6), h * 0.058),
    anchor = inShop() ? $('shophead') : $('hint'),
    top = left ? 26 : anchor.getBoundingClientRect().bottom + 6,
    cx = left ? 16 + SHELF_W * u / 2 : w / 2;
  if (sideLayout.matches) {
    left = true;
    const edge = $('bar').getBoundingClientRect();
    u = Math.min(64, (w * 0.225 - 20) / SHELF_W);
    cx = w - 22 - u * SHELF_W / 2;
    top = innerHeight > 520 ? 30 : 15;
  }
  if (!sideLayout.matches && w < h && w < 680) {
    left = false;
    u = Math.min(w / 8.7, h * 0.047);
    cx = w / 2;
    top = inShop() ? $('shophead').getBoundingClientRect().bottom + 9 : $('hud').getBoundingClientRect().bottom + 7;
  }
  if (shortPhone.matches) {
    left = true;
    u = Math.min(42, w * 0.19 / SHELF_W);
    cx = 12 + u * SHELF_W / 2;
    top = inShop() ? $('shophead').getBoundingClientRect().bottom + 12 : 19;
  }
  shelf.position.set(cx, -(top + 0.3 * u), 0), shelf.scale.setScalar(u), shelfBox = {
    cx: cx,
    cy: top + 0.3 * u + 0.75 * u,
    u: u,
    bottom: top + 2.3 * u,
    left: left
  };
}
function rebuildFams() {
  relicSlots.forEach((s, k) => {
    const id = run.fams[k] || null;
    if (s.id === id) return;
    s.pivot.clear();
    s.id = id; s.mats = []; s.swing = 0;
    if (!id) return;
    const r = buildRelic(id);
    r.group.scale.setScalar(1.3);
    s.pivot.add(r.group);
    s.mats = r.mats;
  });
}
function relicAt(x, y) {
  const { cx, cy, u } = shelfBox;
  return relicSlots.find((s, k) => s.id && Math.hypot(x - (cx + (k - 2) * SLOT * u), y - cy) < 0.75 * u);
}
function famTrigger(id, text, color = '#ffd23f') {
  let s = relicSlots.find(o => o.id === id);
  if (!s) return;
  s.swing = 1, s.glow = 0.35;
  let k = relicSlots.indexOf(s),
    {
      cx: cx,
      cy: cy,
      u: u
    } = shelfBox,
    el = document.createElement('div');
  el.className = 'float small', el.textContent = text, el.style.color = inkOf(text) || color, el.style.left = (cx + (k - 2) * SLOT * u).toFixed(0) + 'px', el.style.top = (cy + (0.9 + k % 2 * 0.55) * u).toFixed(0) + 'px', el.style.animation = 'relicpop 1.1s steps(6) forwards', $('floats').appendChild(el), gameDelay(() => el.remove(), 1150), sfx('relic');
}
let shelfT = 0;
function updateShelf(dt, t) {
  shelf.visible = !!run && run.fams.length > 0, (shelfT += dt) > 0.5 && (shelfT = 0, layoutShelf(), layoutShop()), relicSlots.forEach((s, k) => {
    s.swing = Math.max(0, s.swing - dt * 0.9), s.glow = Math.max(0, s.glow - dt), s.pivot.rotation.z = Math.sin(t * 1.3 + k * 1.7) * 0.05 + s.swing * s.swing * Math.sin(t * 11) * 0.55;
    let g = s.pivot.children[0];
    g && (g.rotation.y = 0.5 + Math.sin(t * 0.7 + k) * 0.45 + s.swing * 6);
    for (let m of s.mats) m.userData.e || m.emissive.setScalar(s.glow > 0 ? 0.6 : 0);
  });
}

/* ---------- estado de la partida ---------- */
const MAX_FAM = 5;
const SPEEDS = [0.75, 1, 1.6, 2.4];
const wait = ms => sleep(ms / SPEEDS[opt().speed]);
let run, fight, state = 'title', overlayOpen = false, cur = null, fightSeq = 0;
const fmt = m => String(Math.round(m * 100) / 100);
// reliquias efectivas: las que copian (Capa, Máscara del espejo) toman el efecto de otra
function famList() {
  if (!run) return [];
  return run.fams.map((id, k) => {
    const it = ITEM[id];
    if (!it.copy) return { id, eff: id, key: id };
    const t = it.copy === 'right' ? run.fams[k + 1] : run.fams[0];
    if (!t || ITEM[t].copy) return null;
    return { id, eff: t, key: id + '>' + t };
  }).filter(f => f && !(f.id === fight?.mute && cursed('silencio')));
}
const MAXMODS = ['runeMult', 'runeSize', 'interestCap', 'potionHeal', 'runeReach'];
function modOf(k) {
  let v = 0;
  for (const f of famList()) {
    const m = ITEM[f.eff].mods;
    if (!m || m[k] === undefined) continue;
    if (typeof m[k] !== 'number') v = v || m[k];
    else v = MAXMODS.includes(k) ? Math.max(v, m[k]) : v + m[k];
  }
  return v;
}
const immune = k => famList().some(f => (ITEM[f.eff].mods?.immune || []).includes(k));
function hook(name, call) {
  for (const f of famList()) {
    const fn = ITEM[f.eff][name];
    if (!fn || !run.fams.includes(f.id)) continue;
    cur = f.id;
    call(fn, run.ist[f.key] || (run.ist[f.key] = {}), ITEM[f.eff]);
  }
  cur = null;
}
const tirMax = () => Math.max(1, TIERS[fight ? fight.k : 2].tir + modOf('tir') - (cursed('prisa') ? 1 : 0));
const diffAt = n => run && run.diff >= n;
function refreshMaxHearts() {
  run.maxHearts = clamp(3 + modOf('hearts') - (diffAt(5) ? 1 : 0), 1, 7);
  run.hearts = Math.min(run.hearts, run.maxHearts);
}
// azar con semilla para el reto del día (los dados siempre son física real)
const rr = () => { if (!run || !run.rng) return Math.random(); run.rng = run.rng * 16807 % 2147483647; return run.rng / 2147483647; };
const rpick = a => a[(rr() * a.length) | 0];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// mitad clásicos, mitad nuevos: varias reliquias se abren venciendo a un clásico concreto
function eraOf(pool) {
  const old = rr() < 0.5, era = pool.filter(b => !ROSTER[b.id] === old);
  return era.length ? era : pool;
}
function genOrder() {
  const used = new Set(), order = [];
  for (let f = 1; f < FLOORS; f++) {
    let pool = BOSSES.filter(b => !b.final && !used.has(b.id) && b.piso[0] <= f && f <= b.piso[1]);
    if (!pool.length) pool = BOSSES.filter(b => !b.final && !used.has(b.id));
    const b = rpick(eraOf(pool));
    used.add(b.id); order.push(b.id);
  }
  order.push(rpick(eraOf(BOSSES.filter(b => b.final))).id);
  return order;
}
function seedRun(day) { run.rng = 7; for (const ch of day) run.rng = (run.rng * 131 + ch.charCodeAt(0)) % 2147483646 + 1; for (let k = 0; k < 9; k++) rr(); }
// los jefes que tocan ese día, sin empezar la partida
function dailyOrder(day) {
  const keep = run;
  run = { rng: 0 }; seedRun(day);
  const order = genOrder();
  run = keep;
  return order;
}
function newRun(diff = 1, daily = null) {
  run = { floor: 1, diff, hearts: 3, maxHearts: 3, gold: 4, fams: [], ist: {}, order: [], brews: [], ench: [null, null, null, null], books: [], dry: 0, loot: null,
    step: 0, rage: 0, met: [], foes: null,
    throwsTotal: 0, dealt: 0, kills: 0, minis: 0, lost: 0, best: 0, endless: false, daily, rng: 0, t0: Date.now() };
  if (daily) seedRun(daily);
  run.order = genOrder();
  run.brews = [rpick(['lluvia', 'veneno', 'estrella'])];
  refreshMaxHearts();
  run.hearts = run.maxHearts;
  fight = null;
  rebuildFams();
  setDiceCount();
  stat('runs');
}
const bossOf = f => BOSSES.find(b => b.id === run.order[f - 1]);
function floorHp(f, B, k = 2) {
  const H = TIERS[k].hp, base = f <= FLOORS ? H[f - 1] : H[FLOORS - 1] * 1.6 ** (f - FLOORS);
  return Math.round(base * (k === 2 ? 1 + run.rage : 1) * (B.hp || 1) * (diffAt(2) ? 1.2 : 1) * (diffAt(6) ? 1.35 : 1));
}
function trapsFor(f, B) {
  const t = B.traps.slice();
  let extra = f <= FLOORS ? [0, 0, 1, 1, 1, 2, 2, 1][f - 1] : 3;
  if (diffAt(4)) extra++;
  const pool = Object.keys(TRAPS).filter(k => TRAPS[k].board && !t.includes(k));
  while (extra-- > 0 && pool.length) t.push(pool.splice((rr() * pool.length) | 0, 1)[0]);
  return t;
}
// los tres rivales de un piso se sortean juntos, para poder verlos antes de decidir
function foesFor(f) {
  if (run.foes?.f === f) return run.foes.list;
  while (f > run.order.length) run.order.push(rpick(BOSSES).id);
  const boss = bossOf(f), here = new Set([...run.order, ...run.met]);
  const mini = () => {
    let pool = BOSSES.filter(b => !b.final && !here.has(b.id) && (f > FLOORS || b.piso[0] <= f + 1 && f - 1 <= b.piso[1]));
    if (!pool.length) pool = BOSSES.filter(b => !b.final && b.id !== boss.id);
    const b = rpick(pool); here.add(b.id); run.met.push(b.id); return b;
  };
  const g = mini(), c = mini(), curse = rpick(Object.keys(CURSES).filter(curseFits));
  const late = f >= 5 && !boss.final ? rpick(Object.keys(CURSES).filter(k => k !== curse && k !== 'prisa' && curseFits(k))) : null;
  run.foes = { f, list: [
    { id: g.id, traps: f < 3 && !diffAt(4) ? [] : g.traps.slice(0, 1), curse: null, prize: rr() < 0.65 ? ['pocion', rpick(Object.keys(BREWS))] : ['oro', 2] },
    { id: c.id, traps: c.traps.slice(), curse, prize: rpick([['vida', 1], ['oro', 4], ['libro', rpick(Object.keys(TOMES))]]) },
    { id: boss.id, traps: trapsFor(f, boss), curse: late }
  ] };
  return run.foes.list;
}
// no sale una maldición que no te haría nada
const curseFits = k => k === 'silencio' ? run.fams.some(mutable) : k === 'sed' ? run.brews.length > 0 : k === 'antimagia' ? run.ench.some(Boolean) : true;
const mutable = id => !ITEM[id].mods && !ITEM[id].copy;
function setDiceCount() {
  const n = clamp(3 + modOf('dice'), 3, 4);
  if (n === N) return;
  N = n;
  dice.forEach(d => { d.mesh.visible = d.i < N; d.state = d.i < N ? 'idle' : 'off'; });
}
const R_API = () => ({
  run, fight,
  gold: n => { run.gold += n; famTrigger(cur, `+${n} óbolos`); sfx('coin'); },
  say: t => famTrigger(cur, t),
  breakMe: t => breakRelic(cur, t),
  eatRight: () => {
    const k = run.fams.indexOf(cur), id = run.fams[k + 1];
    if (!id) return 0;
    breakRelic(id, '¡Devorada!');
    return ITEM[id].p || 3;
  },
  cut: f => { const n = Math.round(fight.maxHp * f); fight.hp = Math.max(1, fight.hp - n); famTrigger(cur, `-${n}`); updateHud(); }
});
// quita una reliquia del estante (rota, devorada o vendida) y avisa a las que crecen con eso
function breakRelic(id, text) {
  if (run.fams.indexOf(id) < 0) return;
  famTrigger(id, text, '#ff6a4a'), gameDelay(() => {
    let i = run.fams.indexOf(id);
    i >= 0 && (run.fams.splice(i, 1), stat('broken'), rebuildFams(), refreshMaxHearts(), setDiceCount(), updateHud());
  }, 700);
  let keep = cur;
  hook('onSell', (fn, S) => fn(R_API(), S, id)), cur = keep;
}
function startFight() {
  let f = run.floor;
  const k = run.step, foe = foesFor(f)[k], muted = run.fams.filter(mutable);
  let B = BOSSES.find(b => b.id === foe.id);
  let hp = floorHp(f, B, k);
  fight = {
    id: ++fightSeq,
    B: B,
    hp: hp,
    maxHp: hp,
    k, curse: foe.curse, mute: foe.curse === 'silencio' && muted.length ? pick(muted) : null,
    tiradas: 1,
    throws: 0,
    round: 1,
    hurt: !1,
    slammed: !1,
    fx: {},
    stars: [],
    pool: null,
    frozen: 0,
    traps: foe.traps.slice(),
    roundId: fightSeq * 100 + 1
  };
  state = 'play'; fight.tiradas = tirMax();
  enterFight(true);
}
// pone en escena la pelea que ya está en `fight` (nueva o recuperada)
function enterFight(fresh) {
  const { B } = fight, f = run.floor;
  smokeKey = SMOKE[B.id] ? B.id : 'title';
  bossM.root.visible = !1, bossM = bossModel(B.id), Object.assign(bossAnim, {
    flash: 0,
    shake: 0,
    lunge: 0,
    slamT: -1,
    dying: 0,
    rise: 1,
    slamY: 0
  }), setDiceCount(), collectAll(), placeTable(), setFogDice(trapOn('niebla')), state = 'play', stat('floor', f, !0), fresh && fight.k === 2 && hook('onFight', (fn, S) => fn(R_API(), S));
  bossAnim.furious = fight.hp < fight.maxHp * 0.35; bossAnim.rage = 0; bossAnim.pain = 0;
  updateHud(), introCard(B), sfx('slam'), camShake = 0.5;
  gameDelay(() => { if (state === 'play') { roar(B.id); bossAnim.roar = 1; buzz([30, 40, 60]); } }, 620);
  if (fresh && fight.mute) gameDelay(() => famTrigger(fight.mute, 'Silenciada', '#c86aff'), 700);
  idleT = 0; coach(f === 1 && !fight.k ? 'tirar' : null);
}

/* ---------- tarjeta de presentación, consejos y mapa del descenso ---------- */
const curseTag = k => k ? `<span class="tag curse" data-curse="${k}">${CURSES[k].name}</span>` : '';
let introT = 0, idleT = 0, coachKey = null;
function introCard(B) {
  const el = $('intro'), fresh = [];
  const chips = fight.traps.map(k => { if (!prof.told['tr_' + k] && trapOn(k)) { fresh.push(k); prof.told['tr_' + k] = 1; } return `<span class="tag${trapOn(k) ? '' : ' off'}">${TRAPS[k].name}</span>`; }).join('');
  el.innerHTML = `<small>${run.floor > FLOORS ? 'Infinito · ' : ''}${B.final && fight.k === 2 ? 'Jefe final' : TIERS[fight.k].name} · Piso ${run.floor}</small><b>${B.name}</b><i>${LORE[B.id][0]}</i><div class="chips">${modOf('exile') ? '<span class="tag off">Sin trampas</span>' : chips}${curseTag(fight.curse)}</div>${fight.curse ? `<p><u class="cur">${CURSES[fight.curse].name}.</u> ${tinta(CURSES[fight.curse].desc)}</p>` : ''}${fresh.length ? `<p>${fresh.slice(0, 2).map(k => `<u>${TRAPS[k].name}.</u> ${tinta(TRAPS[k].desc)}`).join('<br>')}</p>` : ''}`;
  el.className = ''; void el.offsetWidth; el.className = 'on';
  clearTimeout(introT); introT = setTimeout(() => { el.className = 'on out'; }, fresh.length || fight.curse ? 5200 : 2600);
  if (fresh.length) saveProf();
}
function hideIntro() { clearTimeout(introT); if ($('intro').className === 'on') $('intro').className = 'on out'; }
function coach(key) {
  const el = $('hint');
  coachKey = key && !prof.told['c_' + key] ? key : null;
  el.classList.toggle('off', !coachKey);
  if (coachKey) el.innerHTML = tinta(COACH[coachKey]);
}
function coachNext() { coach(['tirar', 'runa', ...(run.brews.length ? ['frasco'] : []), 'combo', 'tiradas', 'estante'].find(k => !prof.told['c_' + k])); }
function coachDone() { if (coachKey) { prof.told['c_' + coachKey] = 1; coachKey = null; saveProf(); } $('hint').classList.add('off'); }
let mapKey = '';
function renderMap() {
  const key = run && state !== 'title' ? `${run.floor}|${run.step}|${state === 'shop'}|${run.endless}` : '';
  if (key === mapKey) return;
  mapKey = key;
  if (!key) { $('map').innerHTML = ''; return; }
  const f = run.floor, won = run.step + (state === 'shop' ? 1 : 0), clear = won > 2;
  const pips = f ? `<span class="pips">${TIERS.map((_, k) => `<u class="${k < won ? 'done' : k === won ? 'now' : ''}"></u>`).join('')}</span>` : '';
  $('map').innerHTML = f > FLOORS ? `<span class="inf">∞ ${f}</span>${pips}` : Array.from({ length: FLOORS }, (_, k) => `<i class="${k + 1 < f || (k + 1 === f && clear) ? 'done' : k + 1 === f ? 'now' : ''}${k + 1 === FLOORS ? ' last' : ''}"></i>${k + 1 === f && !clear ? pips : ''}`).join('');
  $('map').setAttribute('aria-label', `Piso ${f} de ${FLOORS}, ${clear ? 'superado' : TIERS[Math.min(won, 2)].name}`);
}

/* ---------- partida guardada: se retoma donde la dejaste ---------- */
const RUN_KEY = 'nat-one-partida-v1';
let shopInfo = [0, 0];
function saveRun() {
  if (!run || box || flasks.some(f => f.state === 'fly')) return;
  let s = null;
  if (state === 'play' && fight && live().every(d => d.state === 'idle')) s = { kind: 'fight', fight: { ...fight, B: fight.B.id } };
  else if (state === 'path') s = { kind: 'path' };
  else if (inShop()) s = { kind: state, shop: { ids: shopSlots.map(o => o.id), sold: shopSlots.map(o => o.sold), rerollCost, boxUsed, freeBoxDone, info: shopInfo, tome: shopTome } };
  if (s) try { guardar(RUN_KEY, { v: 1, seq: fightSeq, run, ...s }); } catch { /* sin almacenamiento */ }
}
function clearSave() { try { localStorage.removeItem(RUN_KEY); } catch { /* sin almacenamiento */ } }
function loadRun() {
  try {
    const s = leer(RUN_KEY);
    const boss = id => BOSSES.some(b => b.id === id);
    if (s && s.v === 1 && s.run.fams.every(id => ITEM[id]) && s.run.order.every(boss) && (s.kind !== 'fight' || boss(s.fight.B))) return s;
  } catch { /* guardado dañado: se ignora */ }
  return null;
}
function resumeRun(s) {
  document.body.classList.remove('title'); $('ov').classList.remove('menuov');
  hideOverlay(); collectAll();
  run = { brews: [], ench: [null, null, null, null], books: [], dry: 0, loot: null, step: 2, rage: 0, met: [], foes: null, minis: 0, ...s.run }; fight = null; fightSeq = s.seq;
  rebuildFams(); setDiceCount();
  if (s.kind === 'fight') { fight = { fx: {}, stars: [], pool: null, frozen: 0, k: 2, curse: null, mute: null, ...s.fight, B: BOSSES.find(b => b.id === s.fight.B), slammed: false }; enterFight(false); }
  else if (s.kind === 'path') pathScreen();
  else enterShop(s.kind, s.shop.info[0], s.shop.info[1], s.shop);
}

/* ---------- HUD ---------- */
const hudPrev = {};
function updateHud() {
  syncFlasks();
  syncControls();
  tune();
  saveRun();
  renderMap();
  $('edict').innerHTML = tinta(bossRule());
  $('edict').hidden = !$('edict').textContent;
  document.body.classList.toggle('hasEdict', !!$('edict').textContent && !inShop() && state !== 'end');
  document.body.dataset.mode = state;
  if (newsQueue.length && (state === 'play' || inShop())) showNews();
  if (fight?.B) document.documentElement.style.setProperty('--enemy', SMOKE[fight.B.id]?.[3] || '#ffc874');
  if ($('hud').classList.toggle('idle', !run || state === 'title' || state === 'end'), $('hud').classList.toggle('shop', inShop() || state === 'path'), document.body.classList.toggle('shop', inShop()), !run || ($('hearts').innerHTML = Array.from({
    length: run.maxHearts
  }, (_, k) => `<img src="${HEART[k < run.hearts ? 1 : 0]}" alt="">`).join(''), hudPrev.hearts !== void 0 && hudPrev.hearts !== run.hearts && bumpEl($('lifebox')), hudPrev.gold !== void 0 && hudPrev.gold !== run.gold && bumpEl($('gold')), hudPrev.hearts = run.hearts, hudPrev.gold = run.gold, $('gold').textContent = run.gold, stat('gold', run.gold, !0), !fight)) return;
  let B = fight.B;
  $('levelVal').textContent = run.floor;
  $('roundVal').textContent = fight.round;
  $('rollVal').textContent = fight.tiradas;
  $('bossbox').dataset.round = fight.round;
  if ($('portrait').dataset.foe !== B.id) {
    $('portrait').src = portraitBoss(B.id);
    $('portrait').dataset.foe = B.id;
  }
  if (!fight.throws) showResult(0, 1, 0, false);
  $('bossname').textContent = B.name, $('bossnum').textContent = run.floor <= FLOORS ? `${run.floor}/${FLOORS}` : `\u221E${run.floor}`, $('hpfill').style.width = 100 * fight.hp / fight.maxHp + '%', $('hpbar').style.setProperty('--hp', 100 * fight.hp / fight.maxHp + '%'), $('hptext').textContent = `${fight.hp} / ${fight.maxHp}`, $('traps').innerHTML = curseTag(fight.curse) + (modOf('exile') ? '<span class="tag off">Sin trampas</span>' : (() => {
    let keep = innerWidth < 600 && fight.traps.length + !!fight.curse > 2 ? 1 : 3,
      tags = fight.traps.slice(0, keep).map(k => `<span class="tag${trapOn(k) ? '' : ' off'}" data-trap="${k}">${TRAPS[k].name}</span>`);
    return fight.traps.length > keep && tags.push(`<span class="tag">+${fight.traps.length - keep}</span>`), tags.join('');
  })()), hudPrev.tir !== void 0 && hudPrev.tir !== fight.tiradas && bumpEl($('tiradas')), hudPrev.hp !== void 0 && hudPrev.hp !== fight.hp && bumpEl($('hptext')), hudPrev.tir = fight.tiradas, hudPrev.hp = fight.hp, $('tiradas').innerHTML = Array.from({
    length: Math.max(tirMax(), fight.tiradas)
  }, (_, k) => `<img src="${D20}" class="${k < fight.tiradas ? '' : 'used'}" alt="">`).join(''), $('all').disabled = state !== 'play' || !live().some(d => d.state === 'idle');
}
const qTmp = new THREE.Vector3();
function topFace(q) {
  let best = -2, bi = 0;
  faces.forEach((f, i) => { const y = qTmp.copy(f.n).applyQuaternion(q).y; if (y > best) { best = y; bi = i; } });
  return { face: bi, up: best };
}

/* ---------- lanzar ---------- */
function launch(d, sx, sy, curl = 0) {
  if (state !== 'play' && state !== 'title') { d.state = 'idle'; return; }
  const fwd = new THREE.Vector3();
  camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0));
  const p = clamp(sy, 0.6, 5);
  const speed = 4 + p * 2.6;
  const v = fwd.clone().multiplyScalar(speed).addScaledVector(right, clamp(sx * 5, -9, 9));
  v.y = 5 + p * 1.1;
  const b = new CANNON.Body({ mass: 1, shape: dieShape, material: mDie, linearDamping: 0.08, angularDamping: 0.18,
    allowSleep: true, sleepSpeedLimit: 0.2, sleepTimeLimit: 0.5 });
  b.position.copy(d.mesh.position);
  if (ghost(d)) b.collisionFilterMask = ~2;      // atraviesa los objetos de las trampas
  b.position.x = clamp(b.position.x, -T.hw + R, T.hw - R);
  b.position.z = clamp(b.position.z, T.z0 + R, T.z1 - R);
  b.quaternion.copy(d.mesh.quaternion);
  b.velocity.set(v.x, v.y, v.z);
  const spin = right.clone().multiplyScalar(-speed * 0.9);
  b.angularVelocity.set(spin.x + (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, spin.z + (Math.random() - 0.5) * 14);
  b.addEventListener('collide', e => {
    d.curveT = 0;
    const kind = e.body.userData && e.body.userData.kind;
    if (kind) hazardHit(d, kind, e.body);
    if (e.body.material === mWall) d.hitWall = true;
    if (e.body.material === mDie) { d.hitDie = true; if (performance.now() - (d.lastDie || 0) > 150) { d.lastDie = performance.now(); d.hits++; } }
    if (e.body.material === mTable) {
      if (performance.now() - (d.lastBounce || 0) > 120) {
        d.lastBounce = performance.now(); d.bounces++;
        if (d.bounces === 2 && modOf('medusa')) { b.linearDamping = 0.92; b.angularDamping = 0.95; emit(b.position.x, 0.6, b.position.z, { n: 30, speed: 3, life: 0.6, size: 3, grav: 0, drag: 3, pal: PAL.stone }); }
      }
      onTableHit();
    }
    const iv = Math.abs(e.contact.getImpactVelocityAlongNormal());
    if (iv > 1.5 && performance.now() - d.lastTick > 50) {
      d.lastTick = performance.now();
      const v = state === 'title' ? iv * 0.3 : iv;
      if (onTable()) sfx(e.body.material === mWall ? 'rim' : e.body.material === mDie ? 'clack' : 'dice', { v, pan: b.position.x / T.hw * 0.6 });
      if (iv > 9 && state !== 'title') buzz(Math.min(18, iv));
    }
    if (iv > 2) impact(e.contact, b, iv);
  });
  world.addBody(b);
  if (onTable()) { sfx('whoosh', { pan: v.x * 0.05 }); buzz(12); }
  emit(b.position.x, b.position.y, b.position.z, { n: 30, speed: 6, life: 0.35, size: 3, grav: 0, drag: 6, pal: PAL.shadow });
  Object.assign(d, { body: b, state: 'rolling', value: null, restT: 0, rollT: 0, hitDie: false, hitWall: false, hits: 0, bounces: 0,
    curved: false, bumped: false, bombed: false, ported: false, webbed: false, portCd: 0 });
  if (Math.abs(curl) > 4.5) {
    d.curve = 11; d.curveT = 1.3; d.curved = true;
    d.curveDir.copy(right).multiplyScalar(Math.sign(curl));
    toast('¡Lanzamiento curvo!'); if (state === 'play') stat('curves');
    emit(b.position.x, b.position.y, b.position.z, { n: 60, speed: 9, life: 0.5, size: 3, grav: 0, drag: 4, pal: PAL.fel, shape: 1 });
  } else d.curveT = 0;
  if (state === 'play') { coachDone(); hideIntro(); idleT = 0; }
  updateHud();
}
function onTableHit() {
  !trapOn('puno') || fight.slammed || state !== 'play' || (fight.slammed = !0, gameDelay(() => bossSlam(() => {
    for (let d of live()) if (d.state === 'rolling' && d.body && !ghost(d)) {
      let b = d.body;
      b.wakeUp(), b.velocity.set(b.velocity.x + (Math.random() - 0.5) * 7, 9 + Math.random() * 4, b.velocity.z + (Math.random() - 0.5) * 7), b.angularVelocity.set((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20), d.restT = 0;
    }
  }), 220));
}
function swallow(d) {
  world.removeBody(d.body); d.body = null;
  d.state = 'gone'; d.value = 0; d.sink = 1;
  const p = d.mesh.position;
  emit(p.x, 0.4, p.z, { n: 40, speed: 4, life: 0.6, size: 4, grav: -2, drag: 3, pal: PAL.shadow, shape: 2 });
  floatText('¡AL FOSO!', p, { color: '#a070ff' });
  sfx('swallow');
  checkAllDone();
}
function collectAll() {
  for (const d of dice) {
    if (d.body) world.removeBody(d.body);
    killFloat(d.label);
    Object.assign(d, { body: null, state: d.i < N ? 'idle' : 'off', value: null, label: null, sink: 0 });
    d.mesh.visible = d.i < N; d.mesh.scale.setScalar(1);
  }
  if (fight) fight.slammed = false;
}

/* ---------- resolución de la tirada: el motor de las reliquias ---------- */
function checkAllDone() {
  if (state === 'play' && live().every(d => d.state === 'done' || d.state === 'gone')) resolve();
}
function makeC(rolls) {
  const C = { rolls, live: [], evs: [], lines: [], _flat: 0, _mult: 1, _gold: 0, combo: {}, nCombo: 0, total: 0,
    run, fight, fightId: fight.id, roundId: fight.roundId, throwN: tirMax() - fight.tiradas + 1, left: fight.tiradas - 1,
    nFams: run.fams.length, traps: modOf('exile') ? [] : fight.traps, bossId: fight.B.id, floor: run.floor,
    hpFrac: fight.hp / fight.maxHp, nRunes: zones.filter(z => z.type === 'rune').length };
  C.ev = (r, text) => C.evs.push({ die: r.d, text, fam: cur });
  C.add = (r, n) => { if (!n) return; r.dmg += n; C.evs.push({ die: r.d, text: (n > 0 ? '+' : '') + n, fam: cur }); };
  C.mul = (r, m) => { if (m === 1) return; r.dmg *= m; C.evs.push({ die: r.d, text: 'x' + fmt(m), fam: cur }); };
  C.flat = n => { if (!n) return; C._flat += n; C.lines.push({ text: (n > 0 ? '+' : '') + n, fam: cur }); };
  C.x = m => { if (m === 1) return; C._mult *= m; C.lines.push({ text: 'x' + fmt(m), fam: cur }); };
  C.gold = n => { C._gold += n; famTrigger(cur, `+${n} óbolos`); };
  C.heal = n => { if (run.hearts >= run.maxHearts) return false; run.hearts = Math.min(run.maxHearts, run.hearts + n); famTrigger(cur, `+${n} ♥`, '#ff6a6a'); return true; };
  C.say = t => famTrigger(cur, t);
  C.breakMe = t => breakRelic(cur, t);
  C.maxBy = fn => C.live.slice().sort((a, b) => fn(b) - fn(a))[0];
  C.minBy = fn => C.live.slice().sort((a, b) => fn(a) - fn(b))[0];
  const gaps = () => { const g = []; C.live.forEach((a, i) => C.live.slice(i + 1).forEach(b => g.push(Math.hypot(a.x - b.x, a.z - b.z)))); return g; };
  C.minGap = () => Math.min(...gaps());
  C.maxGap = () => Math.max(...gaps());
  return C;
}
// castigos de los guardianes que dependen de dónde quedó cada dado
function guardianDamage(ctx) {
  const list = ctx.live;
  const top = list.reduce((a, d) => !a || d.v > a.v ? d : a, null);
  for (const d of list) {
    if (d.safe) continue;
    let minus = 0,
      mark = '';
    if (trapOn('polvoLunar') && d.far) {
      minus = 2;
      mark = 'POLVO';
    }
    if (trapOn('tenazas') && d.col !== 1) {
      minus = 3;
      mark = 'TENAZAS';
    }
    if (trapOn('vigilia') && d === top && !d.rune) {
      minus = 5;
      mark = 'VIGILIA';
    }
    if (trapOn('sal') && !list.some(v => v !== d && v.col === d.col)) {
      minus = 4;
      mark = 'SAL';
    }
    if (trapOn('compas') && ctx.throwN % 2 === 0 && !d.wall) {
      minus = 5;
      mark = 'COMPÁS';
    }
    if (trapOn('penumbra') && (ctx.throwN % 2 === 1 ? d.x < 0 : d.x >= 0)) {
      minus = Math.ceil(d.dmg / 2);
      mark = 'SOMBRA';
    }
    if (minus > 0 && d.dmg > 0) {
      const cost = Math.min(minus, d.dmg);
      d.dmg -= cost;
      ctx.evs.push({
        die: d.d,
        text: mark + ' -' + cost,
        color: '#ffb398'
      });
    }
  }
}
function computeDamage() {
  const noRunes = cursed('eclipse');
  let rolls = live().map(d => {
      let {
          x: x,
          z: z
        } = d.mesh.position,
        rz = zoneAt('rune', x, z) || modOf('runeReach') && zones.find(o => o.type === 'rune' && Math.hypot(o.x - x, o.z - z) < o.half + modOf('runeReach'));
      return {
        d: d,
        nat: d.value,
        v: d.value,
        dmg: 0,
        dead: !1,
        x: x,
        z: z,
        far: z < ZC,
        back: z < T.z0 + 1.8,
        center: Math.abs(x) < 1.6,
        col: x < -2 ? 0 : x > 2 ? 2 : 1,
        wall: d.hitWall,
        hitDie: d.hitDie,
        hits: d.hits,
        rune: !!rz && !noRunes,
        curve: d.curved,
        bounces: d.bounces,
        bumped: d.bumped,
        bombed: d.bombed,
        ported: d.ported,
        ench: enchOf(d),
        safe: ghost(d)
      };
    }),
    C = makeC(rolls),
    kill = (r, text, color = '#ff3b3b') => {
      r.dead = !0, C.evs.push({
        die: r.d,
        text: text,
        color: color
      });
    };
  for (let r of rolls) r.d.state === 'gone' && kill(r, 'PERDIDO', '#a070ff');
  for (let r of rolls) !r.dead && !r.safe && trapOn('espejo') && (r.v = 21 - r.v, C.evs.push({
    die: r.d,
    text: `ESPEJO ${r.nat}\u2192${r.v}`,
    color: '#9ff3ff'
  }));
  for (let r of rolls) r.dead || hook('val', fn => fn(r, C));
  const spell = (r, text, color = TOMES[r.ench].color) => C.evs.push({ die: r.d, text, color });
  for (const r of rolls) if (!r.dead && r.ench === 'escarcha' && r.v < 8) { spell(r, `ESCARCHA ${r.v}\u21928`); r.v = 8; }
  const echo = Math.max(0, ...rolls.filter(r => !r.dead && r.ench !== 'eco').map(r => r.v));
  for (const r of rolls) if (!r.dead && r.ench === 'eco' && r.v < echo) { spell(r, `ECO ${r.v}\u2192${echo}`); r.v = echo; }
  if (cursed('desprecio')) for (const r of rolls) if (!r.dead && r.v < 6) kill(r, 'DESPRECIO', '#c86aff');
  if (trapOn('robo')) {
    let t = rolls.filter(r => !r.dead && !r.safe).sort((a, b) => b.v - a.v)[0];
    t && (kill(t, 'ROBADO', '#ffb030'), t.d.state = 'stolen', t.d.flyT = 0, killFloat(t.d.label), t.d.label = null);
  }
  let sp = fight.traps.includes('pinchos') && !modOf('exile'),
    tame = modOf('tame');
  for (let r of rolls) if (!r.dead) {
    if (sp && !r.safe && zoneAt('spikes', r.x, r.z)) if (tame) r.tamed = !0;else if (modOf('halfSpikes')) r.half = !0, C.evs.push({
      die: r.d,
      text: 'PINCHADO ½',
      color: '#ff9f1c'
    });else {
      kill(r, 'ANULADO');
      continue;
    }
    if (trapOn('lava') && !r.safe && zoneAt('lava', r.x, r.z)) if (tame) r.tamed = !0;else {
      let o = r.v;
      r.v = Math.max(1, Math.ceil(r.v / 2)), C.evs.push({
        die: r.d,
        text: `QUEMADO ${o}\u2192${r.v}`,
        color: '#ff6a2a'
      });
    }
    if (trapOn('telarana') && !r.safe && zoneAt('web', r.x, r.z) && (tame ? r.tamed = !0 : (r.half = !0, C.evs.push({
      die: r.d,
      text: 'ATRAPADO ½',
      color: '#c8c8d8'
    }))), r.v === 1) if (modOf('fumbleDmg')) r.fumble = !0, C.evs.push({
      die: r.d,
      text: 'PIFIA',
      color: '#ff9f1c'
    });else {
      kill(r, 'PIFIA');
      continue;
    }
  }
  C.live = rolls.filter(r => !r.dead);
  for (let r of C.live) r.dmg = r.fumble ? modOf('fumbleDmg') : r.v, r.tamed && (r.dmg += 15, C.evs.push({
    die: r.d,
    text: 'DOMADO +15',
    fam: run.fams.find(id => ITEM[id].mods?.tame)
  }));
  if (fight.fx.lluvia) for (const r of C.live) { r.dmg += 10; C.evs.push({ die: r.d, text: '+10' }); }
  for (let r of C.live) hook('die', (fn, S, it) => {
    it.late || fn(r, C, S);
  });
  let rm = Math.max(2, modOf('runeMult'));
  for (let r of C.live) r.rune && (r.dmg *= rm, C.evs.push({
    die: r.d,
    text: `RUNA x${rm}`,
    color: '#c890ff',
    fam: rm > 2 ? run.fams.find(id => ITEM[id].mods?.runeMult === rm) : null
  }));
  for (const r of C.live) {
    if (r.ench === 'brasa' && r.v >= 11) { r.dmg *= 2; spell(r, 'x2'); }
    if (r.ench === 'codicia' && r.v >= 15) { C._gold += 2; spell(r, '+2 óbolos'); }
    if (fight.pool && zoneAt('gold', r.x, r.z)) { C._gold += 3; C.evs.push({ die: r.d, text: '+3 óbolos', color: '#ffc02a' }); }
  }
  guardianDamage(C);
  for (const r of C.live) if (cursed('pares') && r.v % 2 === 0 || cursed('nones') && r.v % 2) { r.dmg = Math.floor(r.dmg / 2); C.evs.push({ die: r.d, text: 'MALDITO ½', color: '#c86aff' }); }
  for (let r of C.live) r.half && (r.dmg = Math.floor(r.dmg / 2));
  for (let r of C.live) hook('die', (fn, S, it) => {
    it.late && fn(r, C, S);
  });
  hook('dice', (fn, S) => fn(C, S));
  for (let r of C.live) r.dmg = Math.max(0, Math.round(r.dmg));
  let Rl = {
    pair: 1.5,
    trio: 3,
    straightFlat: 15,
    straightX: 1,
    parityFlat: 10,
    parityX: 1,
    critFlat: 10,
    critX: 1,
    gap: 1
  };
  hook('rules', fn => fn(Rl, C));
  let vals = C.live.map(r => r.v),
    counts = {};
  vals.forEach(v => counts[v] = (counts[v] || 0) + 1);
  let maxSame = Math.max(0, ...Object.values(counts)),
    uniq = [...new Set(vals)].sort((a, b) => a - b),
    run3 = !1;
  for (let i = 0; i + 2 < uniq.length; i++) {
    let a = uniq[i + 1] - uniq[i],
      b = uniq[i + 2] - uniq[i + 1];
    a >= 1 && a <= Rl.gap && b >= 1 && b <= Rl.gap && (run3 = !0);
  }
  let cb = C.combo = {
      trio: maxSame >= 3,
      pair: maxSame === 2,
      straight: run3,
      crits: vals.filter(v => v === 20).length,
      parity: vals.length >= 3 && (vals.every(v => v % 2 === 0) || vals.every(v => v % 2 === 1))
    },
    sum = (cursed('discordia') && Object.assign(cb, { trio: false, pair: false, straight: false, crits: 0, parity: false }), C.live.reduce((s, r) => s + r.dmg, 0)),
    lines = [{
      text: `Dados: ${sum}`
    }],
    flat = 0,
    mult = 1;
  if (cb.trio ? (mult *= Rl.trio, lines.push({
    text: `TR\xCDO  x${fmt(Rl.trio)}`,
    color: '#ffd23f'
  })) : cb.pair && (mult *= Rl.pair, lines.push({
    text: `PAR  x${fmt(Rl.pair)}`,
    color: '#ffd23f'
  })), cb.straight && (Rl.straightX > 1 ? (mult *= Rl.straightX, lines.push({
    text: `ESCALERA  x${Rl.straightX}`,
    color: '#ffd23f'
  })) : (flat += Rl.straightFlat, lines.push({
    text: `ESCALERA  +${Rl.straightFlat}`,
    color: '#ffd23f'
  }))), cb.parity) {
    let nm = vals[0] % 2 === 0 ? 'TODOS PARES' : 'TODOS IMPARES';
    Rl.parityX > 1 ? (mult *= Rl.parityX, lines.push({
      text: `${nm}  x${Rl.parityX}`,
      color: '#ffd23f'
    })) : (flat += Rl.parityFlat, lines.push({
      text: `${nm}  +${Rl.parityFlat}`,
      color: '#ffd23f'
    }));
  }
  if (cb.crits) if (Rl.critX > 1) {
    let m = Rl.critX ** cb.crits;
    mult *= m, lines.push({
      text: `${cb.crits > 1 ? cb.crits + ' CR\xCDTICOS' : 'CR\xCDTICO'}  x${fmt(m)}`,
      color: '#ff9f1c'
    });
  } else flat += Rl.critFlat * cb.crits, lines.push({
    text: `${cb.crits > 1 ? cb.crits + ' CR\xCDTICOS' : 'CR\xCDTICO'}  +${Rl.critFlat * cb.crits}`,
    color: '#ff9f1c'
  });
  return C.nCombo = (cb.trio || cb.pair ? 1 : 0) + (cb.straight ? 1 : 0) + (cb.parity ? 1 : 0), hook('tot', (fn, S) => fn(C, S)), cursed('coraza') && fight.throws === 1 && (C._mult *= 0.5, C.lines.push({ text: 'CORAZA  x0.5' })), flat += C._flat, mult *= C._mult, lines.push(...C.lines), C.total = Math.max(0, Math.round((sum + flat) * mult)), C.displayBase = sum + flat, C.displayMult = mult, {
    C: C,
    rolls: rolls,
    ev: C.evs,
    lines: lines,
    total: C.total
  };
}
function showResult(base, mult, total, pop) {
  for (const [id, value] of [['baseVal', base], ['mulVal', mult], ['damageVal', total]]) {
    const el = $(id);
    el.textContent = fmt(value);
    el.style.fontSize = el.textContent.length > 5 ? '1.15em' : '';
    if (pop) bumpEl(el);
  }
}
function panelLine(text, big) {
  while ($('panel').children.length > 4) $('panel').firstChild.remove();
  const el = document.createElement('div');
  el.className = 'pl' + (big ? ' big' : '');
  el.innerHTML = tinta(text);
  $('panel').appendChild(el);
  $('panel').classList.add('on');
}
async function resolve() {
  state = 'resolve'; updateHud();
  run.throwsTotal++; fight.throws++; stat('throws');
  if (cursed('peaje') && run.gold > 0) { run.gold--; floatText('-1 óbolo', bossFocus(), { color: '#c86aff', cls: 'small' }); updateHud(); }
  if (trapOn('niebla')) {
    setFogDice(false);
    live().forEach(d => { if (d.state === 'done') { d.label.el.textContent = d.value; celebrate(d); } });
    await wait(500);
  }
  const R0 = computeDamage(), C = R0.C;
  $('panel').innerHTML = '';
  // cada paso suena una nota más arriba y va un poco más rápido que el anterior
  let n = 0;
  const beat = (kind, ms) => { sfx(kind, { n: n++ }); return wait(Math.max(ms * 0.4, ms * 0.9 ** n)); };
  for (const e of R0.ev) {
    const p = e.die.mesh.position.clone(); p.y += 2.1;
    if (e.fam) famTrigger(e.fam, FAM[e.fam].name);
    floatText(e.text, p, { color: inkOf(e.text) || e.color || '#ffd23f', cls: 'small' });
    await beat(/^x|RUNA/.test(e.text) ? 'mult' : 'step', 330);
  }
  let base = 0, mult = 1;
  for (const r of C.live) {                                   // los dados entran a la cuenta uno por uno
    base += r.dmg;
    if (r.d.label) { r.d.label.el.textContent = r.dmg; r.d.label.el.classList.add('count'); }
    showResult(base, 1, base, true);
    await beat('step', 190);
  }
  for (const l of R0.lines.slice(1)) {
    if (l.fam) { famTrigger(l.fam, l.text); panelLine(`${ITEM[l.fam].name} ${l.text}`); }
    else panelLine(l.text);
    const m = /([x+-])([\d.]+)$/.exec(l.text);
    if (m) { if (m[1] === 'x') mult *= +m[2]; else base += (m[1] === '-' ? -1 : 1) * m[2]; }
    showResult(base, mult, Math.max(0, base * mult), true);
    await beat(m && m[1] === 'x' ? 'mult' : 'step', 320);
  }
  if (C.combo.trio) stat('trios');
  if (C.combo.straight) stat('straights');
  showResult(C.displayBase, C.displayMult, R0.total, true);
  document.body.classList.add('strike');
  gameDelay(() => document.body.classList.remove('strike'), 900);
  if (R0.total > 0) sfx('bolt');
  await wait(260);
  const target = bossFocus();
  for (let r of C.live) {
    let p = r.d.mesh.position,
      dir = target.clone().sub(p);
    for (let k = 0; k < 4; k++) gameDelay(() => emit(p.x, p.y + 0.5, p.z, {
      n: 10,
      speed: 0.6,
      vx: dir.x / 0.45,
      vy: dir.y / 0.45,
      vz: dir.z / 0.45,
      life: 0.45,
      size: 4,
      grav: 0,
      drag: 0,
      pal: r.v >= 16 ? PAL.gold : PAL.arcane,
      shape: 2
    }), k * 50);
  }
  R0.total > 0 && (await wait(460)), hitBoss(R0.total), C.combo.pair && stat('pairs'), C.nCombo && stat('combos', C.nCombo);
  let fum = C.rolls.filter(r => r.nat === 1).length;
  fum && stat('fumbles', fum);
  let sev = C.rolls.filter(r => r.nat === 7).length;
  sev && stat('sevens', sev);
  let rn = C.live.filter(r => r.rune).length;
  if (rn && stat('runes', rn), stat('dmg', R0.total, !0), run.best = Math.max(run.best, R0.total), hook('end', (fn, S) => fn(C, S)), C._gold && (run.gold += C._gold, sfx('coin')), updateHud(), await wait(900), $('panel').classList.remove('on'), fight.hp <= 0) return bossDefeated();
  if (cursed('costra')) { const n = Math.min(Math.round(fight.maxHp * 0.05), fight.maxHp - fight.hp); if (n) { fight.hp += n; floatText(`+${n} de vida`, bossFocus(), { color: '#7ae06a', cls: 'small' }); } }
  if (fight.tiradas--, fight.tiradas <= 0) {
    if (await bossAttack(), run.hearts <= 0) return gameOver();
    fight.tiradas = tirMax(), fight.round++, fight.roundId++, hook('onRound', (fn, S) => fn(R_API(), S)), toast(`Recuperas ${tirMax()} tiradas`, 1500);
  }
  if (fight.pool && C._gold && C.live.some(r => zoneAt('gold', r.x, r.z))) fight.pool = null;
  fight.fx = {};
  collectAll(), trapOn('niebla') && setFogDice(!0), placeTable(), state = 'play', updateHud();
  idleT = 0; coachNext();
}
function hitBoss(dmg) {
  fight.hp = Math.max(0, fight.hp - dmg);
  run.dealt += dmg;
  if (dmg <= 0) { floatText('SIN DAÑO', bossFocus(), { color: '#8a8494' }); sfx('whiff'); return; }
  const p01 = clamp(dmg / fight.maxHp * 1.6, 0.12, 1);
  bossAnim.flash = 0.18; bossAnim.shake = 0.6; camShake = Math.min(1, 0.25 + dmg / 120);
  bossAnim.pain = 0.4 + p01 * 0.6; bossAnim.side = Math.random() < 0.5 ? -1 : 1;
  hitStop = 0.05 + p01 * 0.09;
  buzz(20 + p01 * 60);
  if (fight.hp > 0) {
    const angry = fight.hp < fight.maxHp * 0.35 && !bossAnim.furious;
    if (angry) bossAnim.furious = true;
    gameDelay(() => { if (fight && fight.hp > 0) { roar(fight.B.id, angry ? 1.3 : 0.6); if (angry) { bossAnim.roar = 1; camShake = 0.6; tune(); } } }, angry ? 420 : 130);
  }
  const p = bossFocus();
  emit(p.x, p.y, p.z + 1, { n: 30 + Math.min(120, dmg), speed: 10, life: 0.7, size: 4, grav: 12, drag: 1.5, pal: PAL.blood.concat(PAL.ember), upBias: 1.2, spread: 3 });
  floatText(`-${dmg}`, p.clone().add(new THREE.Vector3(0, 2, 2)), { cls: 'dmg' + (p01 > 0.6 ? ' huge' : '') });
  sfx('hit', { p: p01 });
}
async function bossAttack() {
  if (fight.frozen) {
    fight.frozen = 0; toast(`${fight.B.name} no puede atacar`, 1500); sfx('freeze');
    const p = bossFocus(); emit(p.x, p.y, p.z + 1, { n: 120, speed: 9, life: 0.9, size: 4, grav: 14, drag: 1.4, pal: BREW_PAL.hielo, spread: 5 });
    updateHud(); await wait(1200); return;
  }
  toast(`¡${fight.B.name} ataca!`, 1500);
  bossAnim.lunge = 1; roar(fight.B.id, 1); bossAnim.roar = 0.6;
  await wait(350);
  bossSlam(() => {});
  await wait(320);
  run.hearts--; run.lost++; fight.hurt = true;
  $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on');
  sfx('hurt'); if (!halted) wound(); buzz([120, 60, 120]); painFx = 1;
  if (diffAt(8)) { fight.hp = Math.min(fight.maxHp, fight.hp + Math.round(fight.maxHp * 0.1)); toast('Tu rival recupera vida', 1200); }
  if (run.hearts <= 0) {
    const bones = run.fams.find(id => ITEM[id].mods?.bones), ankh = run.fams.find(id => ITEM[id].mods?.ankh);
    if (bones && fight.hp <= fight.maxHp * 0.25) { run.hearts = 1; cur = bones; breakRelic(bones, '¡Te salvó!'); cur = null; }
    else if (ankh) { run.hearts = Math.min(2, run.maxHearts); cur = ankh; breakRelic(ankh, '¡Reviviste!'); cur = null; }
  }
  updateHud();
  await wait(900);
}
async function bossDefeated() {
  state = 'dying', sfx('death'), bossAnim.dying = 0.001;
  let p = bossFocus();
  for (let k = 0; k < 6; k++) gameDelay(() => {
    emit(p.x + (Math.random() - 0.5) * 8, p.y + (Math.random() - 0.5) * 6, p.z + 1, {
      n: 80,
      speed: 12,
      life: 1,
      size: 4,
      grav: 8,
      drag: 1.2,
      pal: PAL.gold.concat(PAL.ember, PAL.shadow),
      upBias: 1.4,
      shape: k % 3
    }), camShake = 0.8;
  }, k * 180);
  toast(`\xA1${fight.B.name} derrotado!`, 2000);
  if (fight.k < 2) {                                         // Guardia y Campeón: paga corta, sin botín ni intereses
    run.minis++; stat('minis'); tune();
    const pay = TIERS[fight.k].gold;
    await wait(1200); run.gold += pay; sfx('coin');
    if (fight.k === 1) return openShop(pay, 0);
    run.step++; return pathScreen();
  }
  run.kills++, prof.beat[fight.B.id] || (prof.beat[fight.B.id] = 1, stat('bosses', Object.keys(prof.beat).length, !0)), stat('beat_' + fight.B.id), fight.hurt || stat('flawless'), fight.throws === 1 && stat('oneshot'), tune(), hook('onBoss', (fn, S) => fn(R_API(), S));
  let reward = Math.max(1, TIERS[2].gold + fight.tiradas - 1 + modOf('reward') - (diffAt(3) ? 2 : 0)),
    interest = Math.min(Math.floor(run.gold / 5), Math.max(4, modOf('interestCap')));
  if (await wait(1900), run.gold += reward + interest, sfx('coin'), run.floor === FLOORS && !run.endless) return victory();
  run.loot = lootBrews();
  openShop(reward, interest);
}

/* ---------- pantallas (menú, tienda, fin) ---------- */
let offers = [], rerollCost = 1, shopSel = null, box = null, boxUsed = false, freeBoxDone = false;
const POTION = { name: 'Elixir de sangre', price: 4, url: iconOf(buildPotion(), 32, [0.2, 0.5, 0]) };
const potionHeal = () => Math.max(1, modOf('potionHeal'));
const BELL = { name: 'Campana del mercader', desc: 'Cambia las 3 reliquias de la mesa por otras.', url: iconOf(buildBell().group, 32, [0.25, 0.5, 0]) };
const BOX = { name: 'Caja del mercader', desc: 'Ábrela y elige 1 de 3 reliquias. Algunas solo salen aquí.', url: iconOf(buildChest().group, 32, [0.3, 0.6, 0]) };
const boxPrice = () => Math.max(1, 4 - modOf('boxDisc') + (diffAt(7) ? 1 : 0));
const priceOf = id => Math.max(0, ITEM[id].p + (diffAt(7) ? 1 : 0) - modOf('discount'));
const sellOf = id => ITEM[id].f === 4 ? 5 : modOf('sellFull') ? ITEM[id].p : Math.floor(ITEM[id].p / 2);
function showOverlay(html) {
  const ov = $('ov');
  if (!ov.classList.contains('menuov') || !ov.querySelector('.book') || !html.includes('menu book')) ov.scrollTop = 0;
  $('ov').innerHTML = html, $('ov').classList.remove('hidden', 'menuov'), overlayOpen = !0;
}
function hideOverlay() { $('ov').classList.add('hidden'); overlayOpen = false; }
// todo es azar puro desde el primer piso: solo cuenta la frecuencia de cada reliquia, nunca el momento de la partida
const SHOP_W = { 1: 70, 2: 25, 3: 5 }, BOX_W = { 1: 50, 2: 35, 3: 15 };
function drawItems(n, W, legend = 0) {
  const taken = new Set([...run.fams, ...offers, ...(box ? box.ids : [])]);
  const pool = ITEMS.filter(it => it.f < 4 && unlocked(it) && !taken.has(it.id));
  const out = [];
  while (out.length < n && pool.length) {
    const tot = pool.reduce((s, it) => s + W[it.f], 0);
    let r = rr() * tot, k = 0;
    while ((r -= W[pool[k].f]) > 0) k++;
    out.push(pool.splice(k, 1)[0].id);
  }
  if (legend && rr() < legend) {
    const L = ITEMS.filter(it => it.f === 4 && !taken.has(it.id));
    if (L.length) out[(rr() * out.length) | 0] = rpick(L).id;
  }
  return out;
}
const pickOffers = n => { offers = []; return drawItems(n, SHOP_W); };
function afterFams() {
  const old = run.maxHearts;
  rebuildFams(); refreshMaxHearts(); setDiceCount();
  if (run.maxHearts > old) run.hearts += run.maxHearts - old;
  updateHud();
}

/* ---------- la tienda: la mesa del mercader, en 3D ---------- */
const inShop = () => state === 'shop' || state === 'pick';
const shopScene = new THREE.Scene();
const shopCam = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
shopScene.add(new THREE.HemisphereLight(0xfff4e0, 0x3a2f4a, 1.0));
const shopSun = new THREE.DirectionalLight(0xffe8d0, 1.8);
shopSun.position.set(-5, 12, 8);
shopSun.castShadow = true;
shopSun.shadow.mapSize.set(1024, 1024);
Object.assign(shopSun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
shopSun.shadow.bias = -0.002;
shopScene.add(shopSun);
const ST = { hw: 4.6, z0: -3.9, z1: 4.6, rim: 0.5 };
{
  let i = ST.hw * 2,
    e = ST.z1 - ST.z0,
    t = (ST.z0 + ST.z1) / 2,
    n = ST.rim,
    s = new THREE.Mesh(new THREE.BoxGeometry(i + n * 2, 1, e + n * 2), new THREE.MeshToonMaterial({
      map: woodTex(4, '#8a5530', '#7e4d2b', '#5a3218', '#a06a40', 2.6, 3.4),
      gradientMap: grad
    }));
  s.position.set(0, -0.5, t), s.receiveShadow = !0, shopScene.add(s);
  for (let [l, c, h, u] of [[i + n * 2, n, 0, ST.z0 - n / 2], [i + n * 2, n, 0, ST.z1 + n / 2], [n, e, -ST.hw - n / 2, t], [n, e, ST.hw + n / 2, t]]) {
    let d = new THREE.Mesh(new THREE.BoxGeometry(l, n, c), rimMat);
    d.position.set(h, n / 2, u), d.castShadow = d.receiveShadow = !0, shopScene.add(d);
  }
  let a = new THREE.Mesh(new THREE.BoxGeometry(i - 0.8, 0.04, e - 1.4), new THREE.MeshToonMaterial({
    map: woodTex(1, '#372748', '#39294a', '#261e39', '#514064', 1, 1),
    gradientMap: grad
  }));
  a.position.set(0, 0.02, t), a.receiveShadow = !0, shopScene.add(a);
  let r = new THREE.Mesh(new THREE.BoxGeometry(i - 0.8, 0.05, 0.1), new THREE.MeshToonMaterial({
      color: 14725168,
      gradientMap: grad
    })),
    o = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, e - 1.4), r.material);
  for (let l of [ST.z0 + 0.7, ST.z1 - 0.7]) {
    let c = r.clone();
    c.position.set(0, 0.03, l), shopScene.add(c);
  }
  for (let l of [-ST.hw + 0.4, ST.hw - 0.4]) {
    let c = o.clone();
    c.position.set(l, 0.03, t), shopScene.add(c);
  }
}
const merchant = buildMerchant(ST.z0, ST.rim);
shopScene.add(merchant.root);
merchant.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
// velas en las esquinas, con luz cálida que parpadea
const candles = [[-ST.hw + 0.5, ST.z0 + 0.5], [ST.hw - 0.5, ST.z0 + 0.5], [-ST.hw + 0.5, ST.z1 - 0.5], [ST.hw - 0.5, ST.z1 - 0.5]].map(([x, z]) => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.7, 6), new THREE.MeshToonMaterial({ color: 0xe8e0c8, gradientMap: grad })));
  g.children[0].position.y = 0.35;
  const f = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 4), new THREE.MeshBasicMaterial({ color: 0xffc040 }));
  f.position.y = 0.85;
  g.add(f);
  const l = new THREE.PointLight(0xffa040, 9, 7, 2);
  l.position.y = 1.1;
  g.add(l);
  g.position.set(x, 0, z);
  shopScene.add(g);
  return { g, f, l };
});
// tres exhibidores atrás, poción y campana adelante
const shopSlots = [0, 1, 2].map(k => {
  const root = new THREE.Group();
  shopScene.add(root);
  return { root, stand: null, item: null, id: null, sold: false, itemY: 1.5, mats: [], spin: null, k };
});
const potionM = buildPotion(), bellB = buildBell();
const potionSlot = { root: new THREE.Group(), item: potionM, itemY: 0, kind: 'potion' };
potionSlot.root.add(potionM);
const bellSlot = { root: new THREE.Group(), item: bellB.group, itemY: 0, kind: 'bell' };
bellSlot.root.add(bellB.group);
// el libro raro va en un atril que solo aparece cuando hay uno
const tomeSlot = { root: new THREE.Group(), item: null, itemY: 0, kind: 'tome', model: null };
let shopTome = null;
function setTome(id) {
  shopTome = id; tomeSlot.root.clear(); tomeSlot.model = tomeSlot.item = null;
  if (!id) return;
  const wood = new THREE.MeshToonMaterial({ map: woodTex(5, '#6a4428', '#5e3c22', '#3a2412', '#8a6440', 1, 0.4), gradientMap: grad }), T0 = buildTome(id), box3 = (w, h, d, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.rotation.x = rx; tomeSlot.root.add(m); };
  box3(1, 0.12, 0.7, 0, 0.06, 0); box3(0.16, 0.5, 0.16, 0, 0.3, -0.12); box3(0.95, 0.09, 0.3, 0, 0.42, 0.2, -0.35);
  T0.group.position.set(0, 0.98, 0.02); T0.group.rotation.x = -0.32;
  tomeSlot.root.add(T0.group); tomeSlot.model = T0; tomeSlot.item = T0.group;
  tomeSlot.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
}
shopScene.add(potionSlot.root, bellSlot.root, tomeSlot.root);
[potionM, bellB.group].forEach(o => o.traverse(m => { if (m.isMesh) m.castShadow = true; }));
// flecha que marca lo que tocaste
const selArrow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 4), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
selArrow.rotation.x = Math.PI;
shopScene.add(selArrow);

// la caja del mercader: un cofre morado con herrajes de oro que se abre y deja flotar las reliquias
const chest = buildChest();
chest.group.traverse(m => { if (m.isMesh) m.castShadow = true; });
const chestSlot = { root: new THREE.Group(), item: chest.group, itemY: 0, kind: 'chest' };
chest.group.scale.setScalar(1.15);
chestSlot.root.add(chest.group);
shopScene.add(chestSlot.root);
const boxLight = new THREE.PointLight(0xc890ff, 0, 7);
const chestLamp = new THREE.PointLight(0xffc890, 6, 4);
chestLamp.position.set(0, 2.2, 1.4);
chestSlot.root.add(chestLamp);
boxLight.position.set(0, 1.4, 0);
chestSlot.root.add(boxLight);

function relicHolder(id, scale) {
  const r = buildRelic(id, false);
  r.group.scale.setScalar(scale);
  const c = new THREE.Box3().setFromObject(r.group).getCenter(new THREE.Vector3());
  r.group.position.sub(c);
  const holder = new THREE.Group();
  holder.add(r.group);
  return { holder, mats: r.mats };
}
function fillSlot(sl, id) {
  sl.root.clear();
  sl.id = id; sl.sold = false; sl.item = null; sl.mats = []; sl.spin = null;
  if (!id) return;
  seeItem(id);
  const st = buildStand(ITEM[id].s);
  st.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  sl.root.add(st.group);
  sl.itemY = st.itemY; sl.spin = st.spin;
  const { holder, mats } = relicHolder(id, 1.25);
  holder.position.y = st.itemY;
  sl.root.add(holder);
  sl.item = holder; sl.mats = mats;
}
function setOffers(ids) { offers = ids; shopSlots.forEach((sl, k) => fillSlot(sl, ids[k] || null)); }

// cámara: vista general de la mesa, o zoom al objeto tocado; siempre centrada en el hueco libre
const shopView = { pos: new THREE.Vector3(), tgt: new THREE.Vector3(), snap: true };
let shopFrame = { free: 1, centerY: 0, portrait: true };
function placeShopSlots(portrait) {
  const L = portrait
    ? { offers: [[-1.95, -1.9], [1.95, -1.9], [0, 0.7]], potion: [-2.6, 3.0], bell: [2.6, 3.0], chest: [0, 3.2], tome: [0, -2.2] }
    : { offers: [[-3.0, -1.4], [0, -1.4], [3.0, -1.4]], potion: [-3.2, 2.4], bell: [3.2, 2.4], chest: [0, 2.5], tome: [1.6, 0.6] };
  shopSlots.forEach((sl, k) => sl.root.position.set(L.offers[k][0], 0, L.offers[k][1]));
  potionSlot.root.position.set(L.potion[0], 0, L.potion[1]);
  bellSlot.root.position.set(L.bell[0], 0, L.bell[1]);
  chestSlot.root.position.set(L.chest[0], 0, L.chest[1]);
  tomeSlot.root.position.set(L.tome[0], 0, L.tome[1]);
}
function layoutShop() {
  let w = innerWidth,
    h = innerHeight;
  if (!w || !h) return;
  let portrait = w < h;
  portrait !== shopFrame.portrait && placeShopSlots(portrait), shopCam.aspect = w / h;
  let top = Math.max(shelfBox.left ? 0 : shelfBox.bottom || 0, $('shophead').getBoundingClientRect().bottom),
    bottom = Math.min(h, $('sel').getBoundingClientRect().top || h) - 8;
  if (portrait && !run?.fams.length) top = $('shophead').getBoundingClientRect().bottom + 7;
  if (shortPhone.matches) {
    top = h * 0.14;
    bottom = h * 0.92;
  } else if (sideLayout.matches) {
    top = h * 0.157;
    bottom = h * 0.908;
  } else if (!portrait) {
    top = Math.max(top, h * 0.145);
    bottom = Math.min(bottom, h * 0.92);
  }
  shopFrame = {
    free: clamp((bottom - top) / h, 0.3, 1),
    centerY: (top + bottom) / 2,
    portrait: portrait
  }, shopCam.setViewOffset(w, h, 0, h / 2 - shopFrame.centerY, w, h), shopCam.updateProjectionMatrix();
}
placeShopSlots(true);
function shopGoal() {
  let tanV = Math.tan(THREE.MathUtils.degToRad(shopCam.fov / 2)),
    {
      free: free,
      portrait: portrait
    } = shopFrame,
    aspect = shopCam.aspect;
  if (box) {
    let tgt = chestSlot.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
      dist = Math.max(2.1 / (tanV * free), 2.7 / (tanV * aspect));
    return {
      tgt: tgt,
      pos: tgt.clone().addScaledVector(new THREE.Vector3(0, 0.35, 0.95).normalize(), dist)
    };
  }
  let tsl = selSlot();
  if (tsl) {
    let tgt = itemPos(tsl);
    tgt.y += tsl.kind ? 0.1 : 0.35;
    let dist = Math.max(2 / (tanV * free), 1.7 / (tanV * aspect));
    return {
      tgt: tgt,
      pos: tgt.clone().addScaledVector(new THREE.Vector3(0, 0.42, 0.9).normalize(), dist)
    };
  }
  let tgt2 = new THREE.Vector3(0, 0.9, portrait ? 0.4 : 0.5),
    dir = portrait ? new THREE.Vector3(0, 0.77, 0.64) : new THREE.Vector3(0, 0.66, 0.75),
    dist2 = Math.max((portrait ? 5 : 4.55) / (tanV * free), (shortPhone.matches ? 8.8 : sideLayout.matches ? 7.4 : 5.55) / (tanV * aspect));
  return {
    tgt: tgt2,
    pos: tgt2.clone().addScaledVector(dir.normalize(), dist2)
  };
}
function updateShopCam(dt) {
  const g = shopGoal(), k = shopView.snap ? 1 : 1 - Math.exp(-dt * 5);
  shopView.snap = false;
  shopView.pos.lerp(g.pos, k); shopView.tgt.lerp(g.tgt, k);
  shopCam.position.copy(shopView.pos);
  shopCam.lookAt(shopView.tgt);
}
const SLOT_OF = { potion: potionSlot, bell: bellSlot, chest: chestSlot, tome: tomeSlot };
const selSlot = () => !shopSel ? null : shopSel.kind === 'offer' ? (shopSlots[shopSel.k].item ? shopSlots[shopSel.k] : null)
  : shopSel.kind === 'boxitem' ? box && box.slots[shopSel.k] : SLOT_OF[shopSel.kind] || null;
const camOf = (v, cam) => {
  const p = v.clone().project(cam);
  return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight };
};
function shopTargets() {
  if (box) return box.open ? box.slots.map((sl, k) => ({ sl, kind: 'boxitem', k })) : [];
  const list = shopSlots.filter(sl => sl.id && !sl.sold).map(sl => ({ sl, kind: 'offer' }));
  if (state === 'shop') {
    list.push({ sl: potionSlot, kind: 'potion' }, { sl: bellSlot, kind: 'bell' });
    if (!boxUsed) list.push({ sl: chestSlot, kind: 'chest' });
    if (shopTome) list.push({ sl: tomeSlot, kind: 'tome' });
  }
  return list;
}
const itemPos = sl => sl.kind === 'boxitem' ? sl.holder.getWorldPosition(new THREE.Vector3())
  : sl.root.position.clone().add(new THREE.Vector3(0, sl.kind === 'tome' ? 1 : sl.kind ? 0.6 : sl.itemY, 0));
const tagKey = tg => tg.kind === 'offer' ? tg.sl.k : tg.kind === 'boxitem' ? 'b' + tg.k : tg.kind;
function renderTags() {
  dicePanel();
  const tags = shopTargets().map(tg => {
    const { sl, kind } = tg;
    let txt, cls = '';
    if (kind === 'offer') {
      const F = ITEM[sl.id], pr = priceOf(sl.id);
      if (state === 'pick') { txt = '<span>GRATIS</span>'; cls = 'free'; }
      else { txt = priceTag(pr) + (F.heart ? '<span class="ht">-1♥</span>' : ''); if (run.gold < pr) cls = 'no'; }
    } else if (kind === 'boxitem') {
      txt = '<span>ELIGE</span>'; cls = 'free';
    } else if (kind === 'potion') { txt = priceTag(POTION.price); if (run.gold < POTION.price || run.hearts >= run.maxHearts) cls = 'no'; }
    else if (kind === 'chest') { txt = priceTag(boxPrice()); if (run.gold < boxPrice()) cls = 'no'; }
    else if (kind === 'tome') { txt = priceTag(tomePrice()); if (run.gold < tomePrice()) cls = 'no'; }
    else { txt = priceTag(rerollCost); if (run.gold < rerollCost) cls = 'no'; }
    return `<div class="ptag ${cls}" data-k="${tagKey(tg)}">${txt}</div>`;
  });
  if (!box) shopSlots.filter(sl => sl.sold).forEach(sl => tags.push(`<div class="ptag sold" data-k="${sl.k}">VENDIDO</div>`));
  $('ptags').innerHTML = tags.join('');
}
function offerList() {
  return '<div class="wares">' + shopSlots.filter(item => item.id && !item.sold).map(item => {
    const relic = ITEM[item.id],
      price = priceOf(item.id);
    return `<button data-act="preview" data-k="${item.k}"><img alt="" src="${relicIcon(item.id)}"><span>${relic.name}</span><small>${state === 'pick' ? 'Gratis' : coinTag(price) + (relic.heart ? ' + ♥' : '')}</small></button>`;
  }).join('') + '</div>';
}
function selectShop(sel) {
  shopSel = sel;
  let box_ = $('sel');
  requestAnimationFrame(() => {
    if (inShop()) layoutShop();
  });
  if (!sel) {
    box_.innerHTML = box ? `<p class="selhint">${box.open ? 'Toca una reliquia de la caja para verla.' : 'Abriendo la caja…'}</p>${box.open ? '<button data-act="skipbox" class="go">Saltar</button>' : ''}` : `${offerList()}<p class="selhint">${state === 'pick' ? 'Toca una reliquia para ver su efecto.' : 'Elige un objeto de la mesa para verlo o una reliquia del estante para venderla.'}</p>`;
    return;
  }
  let icon, name, desc, btn;
  if (sel.kind === 'offer' || sel.kind === 'boxitem') {
    let id = sel.kind === 'offer' ? shopSlots[sel.k].id : box.slots[sel.k].id,
      F = FAM[id];
    icon = F.url, name = F.name, desc = F.desc;
    let full = run.fams.length >= MAX_FAM;
    if (sel.kind === 'boxitem') btn = `<button data-act="takebox" data-k="${sel.k}" class="go green" ${full ? 'disabled' : ''}>${full ? 'Estante lleno' : 'Tomar'}</button>`;else if (state === 'pick') btn = `<button data-act="pick" data-id="${id}" class="go green">Elegir</button>`;else {
      let pr = priceOf(id),
        poor = run.gold < pr,
        weak = F.heart && run.hearts <= F.heart,
        why = full ? 'Estante lleno' : weak ? 'Te falta vida' : poor ? 'Te faltan óbolos' : '';
      btn = `<button data-act="buy" data-id="${id}" class="go ${F.heart ? 'red' : 'gold'}" ${why ? 'disabled' : ''}>${why || (F.heart ? 'Firmar ' : 'Comprar ') + coinTag(pr)}</button>`;
    }
  } else if (sel.kind === 'potion') {
    icon = POTION.url, name = POTION.name, desc = `Recupera ${potionHeal()} coraz\xF3n${potionHeal() > 1 ? 'es' : ''}.`;
    let why = run.hearts >= run.maxHearts ? 'Vida llena' : run.gold < POTION.price ? 'Te faltan óbolos' : '';
    btn = `<button data-act="potion" class="go red" ${why ? 'disabled' : ''}>${why || 'Beber ' + coinTag(POTION.price)}</button>`;
  } else if (sel.kind === 'tome') {
    const T1 = TOMES[shopTome], why = run.books.length >= MAX_BOOKS ? 'Ya llevas 2 libros' : run.gold < tomePrice() ? 'Te faltan óbolos' : '';
    icon = tomeIcon(shopTome), name = T1.name, desc = T1.desc;
    btn = `<button data-act="buytome" class="go gold" ${why ? 'disabled' : ''}>${why || 'Comprar ' + coinTag(tomePrice())}</button>`;
  } else if (sel.kind === 'bell') icon = BELL.url, name = BELL.name, desc = BELL.desc, btn = `<button data-act="reroll" class="go blue" ${run.gold < rerollCost ? 'disabled' : ''}>Tocar ${coinTag(rerollCost)}</button>`;else if (sel.kind === 'chest') icon = BOX.url, name = BOX.name, desc = BOX.desc + (modOf('boxN') ? ` Con tus reliquias trae ${3 + modOf('boxN')}.` : ''), btn = `<button data-act="box" class="go purple" ${run.gold < boxPrice() ? 'disabled' : ''}>Abrir ${coinTag(boxPrice())}</button>`;else {
    let F = FAM[sel.id];
    icon = F.url, name = F.name, desc = F.desc + ' (tuya)', btn = `<button data-act="sell" data-id="${F.id}" class="go purple">Vender +${coinTag(sellOf(F.id))}</button>`;
  }
  box_.innerHTML = `<img src="${icon}" alt=""><div class="st"><b>${name}</b><p>${tinta(desc)}</p></div>${btn.replace('Te faltan óbolos', oro)}<button class="x" data-act="unsel" aria-label="Volver">\u2715</button>`;
}
function openBox(free = false) {
  const n = 3 + modOf('boxN');
  box = { ids: [], slots: [], t: 0, open: false, free, closing: 0 };
  box.ids = drawItems(n, BOX_W, 0.07);
  box.slots = box.ids.map((id, k) => {
    seeItem(id);
    const { holder, mats } = relicHolder(id, 1.2);
    const g = new THREE.Group();
    g.add(holder);
    g.position.set(0, 0.5, 0); g.scale.setScalar(0.01);
    chestSlot.root.add(g);
    return { kind: 'boxitem', id, holder: g, mats, k, sx: (k - (n - 1) / 2) * (n > 3 ? 1.2 : 1.5) };
  });
  stat('boxes');
  boxUsed = true;
  sfx('buy');
  $('nextbtn').style.display = 'none';
  selectShop(null);
  renderTags();
}
function closeBox() {
  if (!box) return;
  box.slots.forEach(sl => chestSlot.root.remove(sl.holder));
  const free = box.free;
  box = null;
  chest.glow.visible = false; boxLight.intensity = 0;
  if (free) return goNext();
  $('nextbtn').style.display = '';
  selectShop(null); renderTags();
}
function updateBox(dt, t) {
  const lidT = box ? Math.min(1, box.t / 0.6) : 0;
  chest.lid.rotation.x += (-lidT * 1.9 - chest.lid.rotation.x) * (1 - Math.exp(-dt * 12));
  chest.ring.rotation.y = t * 0.9;
  chest.gem.rotation.y = t * 2;
  chestSlot.root.visible = state === 'shop' && (!boxUsed || !!box);
  if (!box) { chest.group.position.y = Math.abs(Math.sin(t * 1.6)) * 0.04; return; }
  box.t += dt;
  const sh = box.t < 0.45 ? (Math.random() - 0.5) * 0.06 : 0;        // tiembla antes de abrirse
  chest.group.position.set(sh, 0, 0);
  if (box.t > 0.4 && !box.lit) { box.lit = true; sfx('chest'); buzz(40); }
  chest.glow.visible = box.t > 0.4;
  if (chest.glow.visible) chest.glow.scale.setScalar(1 + Math.sin(t * 7) * 0.1);
  boxLight.intensity = box.t > 0.4 ? 8 + Math.sin(t * 9) * 2 : 0;
  box.slots.forEach((sl, k) => {
    const u = clamp((box.t - 0.55 - k * 0.12) / 0.7, 0, 1), e = 1 - (1 - u) ** 3;
    const sel = shopSel && shopSel.kind === 'boxitem' && shopSel.k === k;
    sl.holder.position.set(sl.sx * e, 0.5 + e * (1.55 + Math.abs(sl.sx) * -0.12) + Math.sin(t * 2 + k) * 0.06 * e + (sel ? 0.15 : 0), 0.2 * e);
    sl.holder.scale.setScalar(0.01 + e * (sel ? 1.1 : 1));
    sl.holder.children[0].rotation.y = Math.sin(t * (sel ? 2.6 : 1.1) + k * 1.7) * (sel ? 0.75 : 0.5);   // se mece de frente: siempre se entiende qué es
    const em = sel ? 0.25 + Math.sin(t * 6) * 0.15 : 0;
    for (const m of sl.mats) if (!m.userData.e) m.emissive.setScalar(em);
  });
  if (!box.open && box.t > 1.6) { box.open = true; selectShop(null); renderTags(); }
}
// a quién toca enfrentar al salir de la tienda
const nextUp = () => state === 'pick' || run.step === 2 ? { f: run.floor + 1, k: 0 } : { f: run.floor, k: run.step + 1 };
// ficha del jefe que sigue: retrato, vida, trampas y qué hace la suya
function foeCard({ f, k }, side = '') {
  const foe = foesFor(f)[k], B = BOSSES.find(b => b.id === foe.id), own = foe.traps[0];
  return `<span class="foecard"><img src="${portraitBoss(B.id)}" alt=""><span class="who"><small>${TIERS[k].name} · piso ${f}${f <= FLOORS ? '/' + FLOORS : ''}</small><b>${B.name}</b><span class="life"><i>${floorHp(f, B, k)}</i> de vida</span></span>${side}</span><span class="tdesc">${curseTag(foe.curse)} ${foe.traps.map(t => `<i class="tag">${TRAPS[t].name}</i>`).join(' ')} ${foe.curse ? tinta(CURSES[foe.curse].desc) : own ? tinta(TRAPS[own].desc) : 'Sin trampas.'}</span>`;
}
function enterShop(mode, reward = 0, interest = 0, saved = null) {
  shopInfo = [reward, interest];
  if (state = mode, hideOverlay(), rerollCost = modOf('freeReroll') ? 0 : 1, boxUsed = !1, freeBoxDone = !1, box = null, setOffers(saved ? saved.ids : pickOffers(3)), potionSlot.root.visible = bellSlot.root.visible = mode === 'shop', setTome(saved ? saved.tome || null : mode === 'shop' ? rollTome() : null), $('shophead').querySelector('.store-sign').textContent = mode === 'pick' ? 'REGALO' : 'TIENDA', $('shoptitle').textContent = mode === 'pick' ? 'El mercader' : 'El mercader', mode === 'pick') $('shopsub').innerHTML = `<span class="say">Elige una reliquia gratis para empezar el descenso.</span>${foeCard(nextUp())}`;else {
    if (run.step === 2) run.rage = 0;
    $('shopsub').innerHTML = foeCard(nextUp(), reward ? `<span class="won"><small>Botín</small><b>${coinTag('+' + reward)}</b>${interest ? `<small>Interés</small><b>${coinTag('+' + interest)}</b>` : ''}</span>` : '');
  }
  $('shophead').classList.toggle('pick', mode === 'pick');
  if (saved) {
    rerollCost = saved.rerollCost; boxUsed = saved.boxUsed; freeBoxDone = saved.freeBoxDone;
    shopSlots.forEach((sl, k) => { if (saved.sold[k]) { sl.sold = true; sl.root.clear(); sl.item = null; sl.mats = []; } });
  }
  hideIntro(); coach(null);
  clearTable(), clearHazards(), smokeKey = 'shop', shopView.snap = !0, $('shopui').classList.remove('hidden'), $('nextbtn').style.display = mode === 'shop' ? '' : 'none', updateHud(), layoutShelf(), layoutShop(), selectShop(null), renderTags();
  if (mode === 'shop' && run.loot) lootScreen();
}
function leaveShop() { $('shopui').classList.add('hidden'); $('ptags').innerHTML = ''; if (box) { box.slots.forEach(sl => chestSlot.root.remove(sl.holder)); box = null; } }
function pickScreen() { run.floor = run.step = 0; enterShop('pick'); }
function openShop(reward, interest) { enterShop('shop', reward, interest); }
function goNext() {
  if (state !== 'shop') return;                              // un segundo toque no se brinca una pelea
  leaveShop(); hideOverlay(); run.loot = null;
  if (run.step === 2) { run.floor++; run.step = 0; run.rage = 0; } else run.step++;
  pathScreen();
}
/* ---------- el piso: Guardia, Campeón y Jefe. Se pelea o se salta por un premio ---------- */
// el premio siempre sirve: si no cabe, se paga en óbolos
function prizeOf(foe) {
  const [kind, v] = foe.prize;
  if (kind === 'pocion' && run.brews.length < MAX_BREWS) return { kind, v, icon: brewIcon(v), text: BREWS[v].name };
  if (kind === 'libro' && run.books.length < MAX_BOOKS) return { kind, v, icon: tomeIcon(v), text: TOMES[v].name };
  if (kind === 'vida' && run.hearts < run.maxHearts) return { kind, v, icon: HEART[1], text: '+1 corazón' };
  const n = kind === 'oro' ? v : kind === 'pocion' ? 2 : 4;
  return { kind: 'oro', v: n, icon: COIN, text: `+${n} óbolos` };
}
function pathScreen() {
  state = 'path'; hideIntro(); $('toast').classList.remove('show'); coach(null); clearTable(); clearHazards();
  const f = run.floor, list = foesFor(f);
  const card = (foe, k) => {
    const B = BOSSES.find(b => b.id === foe.id), T0 = TIERS[k], now = k === run.step, done = k < run.step, pz = now && k < 2 && prizeOf(foe);
    return `<div class="card rival ${now ? 'on' : done ? 'past' : ''}"><img src="${portraitBoss(foe.id)}" alt=""><div><small>${B.final && k === 2 ? 'Jefe final' : T0.name}${done ? ' · superado' : ''}</small><b>${B.name}</b>${done ? '' : `<p><i>${floorHp(f, B, k)}</i> de vida${k === 2 && run.rage ? ` <em>+${Math.round(run.rage * 100)}%</em>` : ''} · ${T0.tir} tiradas <span>· ${coinTag('+' + T0.gold)}</span></p>`}</div>${done ? '' : `
      <div class="wide">${curseTag(foe.curse)}${foe.traps.map(t => `<span class="tag">${TRAPS[t].name}</span>`).join('')}${foe.curse ? `<p>${tinta(CURSES[foe.curse].desc)}</p>` : foe.traps.length ? '' : '<span class="tag off">Sin trampas</span>'}</div>`}${now ? `
      <div class="${pz ? 'two' : 'wide'}"><button class="green" data-act="fight">Pelear</button>${pz ? `<button data-act="skip"><img src="${pz.icon}" alt=""><small>Saltar y tomar</small><span>${pz.text}</span></button>` : ''}</div>${pz ? `<p class="wide warn">Si saltas, el jefe del piso tendrá ${Math.round(T0.rage * 100)}% más de vida${k === 1 ? ' y no habrá tienda' : ''}.</p>` : ''}` : ''}</div>`;
  };
  showOverlay(`<div class="alq path"><h2>Piso ${f}${f <= FLOORS ? ' de ' + FLOORS : ''}</h2><div class="trio">${list.map(card).join('')}</div><button class="big" data-act="menu">Guardar y salir</button></div>`);
  tune(); updateHud();
}
function skipFoe() {
  if (state !== 'path' || run.step > 1) return;
  const p = prizeOf(foesFor(run.floor)[run.step]);
  if (p.kind === 'pocion') run.brews.push(p.v); else if (p.kind === 'libro') run.books.push({ id: p.v, used: false }); else if (p.kind === 'vida') run.hearts++; else run.gold += p.v;
  sfx(p.kind === 'oro' ? 'coin' : p.kind === 'libro' ? 'page' : 'heal');
  run.rage += TIERS[run.step].rage; run.step++; stat('skips');
  pathScreen();
}
function shopTap(x, y) {
  const r = relicAt(x, y);
  if (r && state === 'shop' && !box) { selectShop({ kind: 'owned', id: r.id }); r.swing = 0.7; sfx('pop'); return; }
  let best = null, bd = Math.max(46, innerHeight * 0.07);
  for (const tg of shopTargets()) {
    const s = camOf(itemPos(tg.sl), shopCam), d = Math.hypot(s.x - x, s.y - y);
    if (d < bd) { bd = d; best = tg; }
  }
  if (!best) { if (shopSel) { selectShop(null); sfx('pop'); } return; }
  selectShop(best.kind === 'offer' ? { kind: 'offer', k: best.sl.k } : best.kind === 'boxitem' ? { kind: 'boxitem', k: best.k } : { kind: best.kind });
  sfx('pop');
}
function updateShop(dt, t) {
  updateShopCam(dt);
  for (let sl of shopSlots) {
    if (sl.item) {
      let sel = shopSel && shopSel.kind === 'offer' && shopSel.k === sl.k;
      sl.item.position.y = sl.itemY + Math.sin(t * 2 + sl.k) * 0.08 + (sel ? 0.15 : 0), sl.item.rotation.set(-0.72, Math.sin(t * (sel ? 2.6 : 1.1) + sl.k * 1.7) * (sel ? 0.75 : 0.5), 0);
      let e = sel ? 0.25 + Math.sin(t * 6) * 0.15 : 0;
      for (let m of sl.mats) m.userData.e || m.emissive.setScalar(e);
    }
    sl.spin && (sl.spin.rotation.z = t * 0.8);
  }
  updateBox(dt, t), bellB.bell.rotation.z = shopSel && shopSel.kind === 'bell' ? Math.sin(t * 14) * 0.15 : 0, potionM.rotation.y = t * 0.6, candles.forEach((c, k) => {
    let f = 0.85 + Math.sin(t * 17 + k * 3) * 0.08 + Math.sin(t * 7.3 + k) * 0.07;
    c.l.intensity = 9 * f, c.f.scale.y = f;
  });
  tomeSlot.model?.update(t);
  let tsl = selSlot();
  merchant.update(dt, t, tsl && itemPos(tsl));
  if (selArrow.visible = !!tsl, tsl) {
    let p = itemPos(tsl);
    selArrow.position.set(p.x, p.y + (tsl.kind === 'boxitem' ? 0.75 : tsl.kind ? 0.95 : 1.05) + Math.abs(Math.sin(t * 4)) * 0.12, p.z), selArrow.rotation.y = t * 2;
  }
  for (let el of $('ptags').children) {
    let k = el.dataset.k,
      sl = k[0] === 'b' && k !== 'bell' ? box && box.slots[+k.slice(1)] : SLOT_OF[k] || shopSlots[+k];
    if (!sl) continue;
    let p = itemPos(sl);
    p.y += sl.kind === 'boxitem' ? -0.7 : sl.kind === 'chest' ? -0.55 : sl.kind === 'tome' ? -1.05 : sl.kind ? -0.75 : -sl.itemY + 0.02;
    let s = camOf(p, shopCam);
    el.style.left = s.x.toFixed(0) + 'px', el.style.top = s.y.toFixed(0) + 'px', el.style.opacity = !tsl || sl === tsl || sl.kind === 'boxitem' ? 1 : 0;
  }
}
/* ---------- pociones: frascos junto a los dados que se arrastran y se rompen en la mesa ---------- */
const MAX_BREWS = 3, MAX_BOOKS = 2;
const BREW_PAL = { lluvia: [C(0x3a8ae8), C(0x8ad0ff), C(0xe0f4ff)], arena: [C(0xc89040), C(0xe8c078), C(0x9a6a2a)], acido: [C(0x6ac81e), C(0xc8ff5a), C(0x2f6a10)], veneno: [C(0x8a3ad0), C(0xc87aff), C(0x4a1a7a)],
  hielo: [C(0xa8ecff), C(0xffffff), C(0x5ab0e0)], estrella: [C(0xffe07a), C(0xfff8d0), C(0x8a7af0)], oro: [C(0xffc02a), C(0xffe98a), C(0xa86a10)] };
const FLASK_K = 0.105;                                    // tamaño del frasco según lo lejos que está de la cámara
const flasks = Array.from({ length: MAX_BREWS }, (_, i) => {
  const mesh = new THREE.Group(); mesh.visible = false; scene.add(mesh);
  return { i, brew: true, id: null, mesh, model: null, state: 'idle', t: 0 };
});
const brewIcon = id => iconCache['p_' + id] || (iconCache['p_' + id] = iconOf(buildFlask(id).group, 48, [0.15, 0.3, 0], 0.55));
const tomeIcon = id => iconCache['l_' + id] || (iconCache['l_' + id] = iconOf(buildTome(id).group, 48, [0.12, 0.42, 0], 0.55));
const enchIcon = id => { const k = 'd_' + (id || prof.skin); return iconCache[k] || (iconCache[k] = iconOf(new THREE.Mesh(geo, id ? enchLook(id).mat : dieMat), 48, [0.35, 0.5, 0], 0.56)); };
const brewRoom = () => state === 'play' && !cursed('sed') && !fight.fx.used && live().every(d => d.state === 'idle') && !flasks.some(f => f.state === 'fly');
function syncFlasks() {
  flasks.forEach((f, i) => {
    const id = run && run.brews[i] || null;
    if (f.id === id) return;
    f.id = id; f.mesh.clear(); f.model = null; f.state = 'idle';
    if (!id) return;
    f.model = buildFlask(id); f.mesh.add(f.model.group);
    flaskPos(i, f.mesh.position);
  });
}
function flaskPos(i, out = new THREE.Vector3()) {
  const tall = camera.aspect < 1, D = handDist * 0.72;
  const ndc = tall ? new THREE.Vector3(0.83, -0.33 - i * 0.17, 0.5) : new THREE.Vector3(clamp(0.5 / camera.aspect, 0.18, 0.5) * 1.78 + i * 0.25 / camera.aspect, -0.62, 0.5);
  const dir = ndc.unproject(camera).sub(camera.position).normalize();
  camera.getWorldDirection(camDir);
  return out.copy(camBase).addScaledVector(dir, D / dir.dot(camDir));
}
function flaskAt(x, y, reach) {
  if (state !== 'play') return null;
  let best = null, bd = Math.min(reach, 46);
  for (const f of flasks) if (f.id && f.state === 'idle') { const s = screenOf(f.mesh.position), d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = f; } }
  if (best && !brewRoom()) { toast(cursed('sed') ? 'La maldición no te deja usar pociones' : fight.fx.used ? 'Solo una poción por tirada' : 'Lánzala antes que los dados', 1300); sfx('deny'); return null; }
  return best;
}
// dónde caería: un punto de la mesa, el jefe, o nada si sigue sobre tu mano
function aimAt(x, y) {
  ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  const o = ray.ray.origin, v = ray.ray.direction, z = v.y < 0 ? o.z - v.z * o.y / v.y : -99;
  if (z < T.z0 + 0.2) return { boss: true, x: 0, z: T.z0 };
  if (z > T.z1 - 2.2) return null;
  return { x: clamp(o.x - v.x * o.y / v.y, -T.hw + 1, T.hw - 1), z };
}
const aimRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.05, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthWrite: false, transparent: true, opacity: 0.85 }));
aimRing.rotation.x = -Math.PI / 2; aimRing.renderOrder = 3; aimRing.visible = false; scene.add(aimRing);
function showAim(a) {
  aimRing.visible = !!a;
  if (!a) return;
  aimRing.material.color.set(BREWS[held.id].color);
  if (a.boss) { const p = bossFocus(); aimRing.position.set(p.x, p.y, p.z + 3); aimRing.rotation.x = 0; aimRing.scale.setScalar(2.6); }
  else { aimRing.position.set(a.x, 0.06, a.z); aimRing.rotation.x = -Math.PI / 2; aimRing.scale.setScalar({ acido: 3, estrella: 2, oro: 2.2 }[held.id] || 1.2); }
}
function releaseFlask(f, e, sx, sy) {
  f.state = 'idle'; aimRing.visible = false;
  if (Math.hypot(e.clientX - samples[0].x, e.clientY - samples[0].y) < 14) {
    $('info').innerHTML = `<img src="${brewIcon(f.id)}" alt=""><div><b>${BREWS[f.id].name}</b><p>${tinta(BREWS[f.id].desc)}</p></div>`;
    $('info').classList.add('on'); clearTimeout(infoTimer); infoTimer = setTimeout(() => $('info').classList.remove('on'), 3200); sfx('pop');
    return;
  }
  const a = aimAt(e.clientX + sx * innerHeight * 0.1, e.clientY - sy * innerHeight * 0.1);
  if (!a || !brewRoom()) return;
  if (f.id === 'acido' && !fight.traps.some(trapOn)) { toast('No hay trampas que disolver', 1300); sfx('deny'); return; }
  $('info').classList.remove('on'); hideIntro(); if (coachKey === 'frasco') coachDone();
  Object.assign(f, { state: 'fly', t: 0, aim: a, from: f.mesh.position.clone(), s0: f.mesh.scale.x, to: a.boss ? bossFocus() : new THREE.Vector3(a.x, 0.4, a.z) });
  idleT = 0; sfx('whoosh'); updateHud();
}
function updateFlasks(dt, t) {
  const on = !!run && (state === 'play' || state === 'resolve');
  for (const f of flasks) {
    f.mesh.visible = on && !!f.id;
    if (!f.mesh.visible) continue;
    f.model.update(t);
    if (f.state === 'fly') {
      f.t = Math.min(1, f.t + dt / 0.5);
      f.mesh.position.lerpVectors(f.from, f.to, f.t); f.mesh.position.y += Math.sin(f.t * Math.PI) * 2.4;
      f.mesh.scale.setScalar(f.s0 + (1.5 - f.s0) * f.t); f.mesh.rotation.set(-f.t * 7, 0, f.t * 2);
      emit(f.mesh.position.x, f.mesh.position.y, f.mesh.position.z, { n: 3, speed: 1, life: 0.4, size: 3, grav: 0, drag: 2, pal: BREW_PAL[f.id] });
      if (f.t >= 1) breakFlask(f);
      continue;
    }
    const s = handDist * 0.72 * FLASK_K * (camera.aspect < 1 ? 0.95 : 1.05), ready = brewRoom() || f.state === 'held';
    if (f.state === 'idle') { const p = flaskPos(f.i); p.y += Math.sin(t * 1.9 + f.i * 1.7) * 0.05; f.mesh.position.lerp(p, 1 - Math.exp(-dt * 10)); }
    f.mesh.scale.setScalar(s * (f.state === 'held' ? 1.3 : ready ? 1 : 0.82));
    f.mesh.rotation.set(0.1, Math.sin(t * 0.9 + f.i) * 0.35, f.state === 'held' ? Math.sin(t * 10) * 0.12 : 0);
  }
  if (aimRing.visible) { if (!held) aimRing.visible = false; aimRing.rotation.z = t * 1.5; }
  weather(dt, t);
}
function breakFlask(f) {
  const { id, aim: a, to: p } = f;
  f.state = 'idle'; f.mesh.rotation.set(0, 0, 0);
  if (!run || state !== 'play') return;
  run.brews.splice(f.i, 1); flasks.forEach(o => { o.id = null; }); fight.fx.used = 1;
  sfx('glass'); buzz(40); camShake = 0.45; stat('brews');
  emit(p.x, p.y + 0.3, p.z, { n: 90, speed: 9, life: 0.8, size: 4, grav: 12, drag: 1.4, pal: BREW_PAL[id], upBias: 1.3 });
  emit(p.x, p.y + 0.3, p.z, { n: 40, speed: 6, life: 0.6, size: 2, grav: 16, drag: 1, pal: BREW_PAL.hielo, upBias: 1.2 });
  toast(BREWS[id].name, 1200);
  BREW_FX[id](a);
  updateHud();
}
const ZONE_TRAP = { spikes: 'pinchos', pit: 'foso', web: 'telarana', ice: 'hielo', lava: 'lava', portalA: 'portales', portalB: 'portales', hongo: 'hongos', muro: 'muros', bomba: 'bombas', tentaculo: 'tentaculo', pendulo: 'pendulo' };
function dissolve(k) {
  fight.traps = fight.traps.filter(o => o !== k);
  const puff = (x, z) => emit(x, 0.5, z, { n: 50, speed: 3, vy: 2, life: 0.9, size: 4, grav: -1, drag: 2, pal: BREW_PAL.acido, spread: 1.8, shape: 2 });
  zones = zones.filter(z => { if (ZONE_TRAP[z.type] !== k) return true; zoneGroup.remove(z.mesh); puff(z.x, z.z); return false; });
  hz.bodies = hz.bodies.filter(b => { if (ZONE_TRAP[b.userData.kind] !== k) return true; world.removeBody(b); zoneGroup.remove(b.userData.obj); puff(b.position.x, b.position.z); return false; });
  if (k === 'tentaculo') hz.tents = [];
  if (k === 'pendulo') hz.pend = null;
  if (k === 'iman' && hz.magnet) { zoneGroup.remove(hz.magnet); hz.magnet = null; puff(MAGNET.x, MAGNET.z); }
  if (k === 'viento') hz.wind = 0;
  if (k === 'inclina') { hz.tilt = 0; world.gravity.set(0, -38, 0); }
  if (k === 'niebla') setFogDice(false);
  top.userData.paint(''); markBoard();
  floatText(`${TRAPS[k].name} fuera`, bossFocus(), { color: '#c8ff5a', life: 1.6 });
}
const BREW_FX = {
  lluvia() { fight.fx.lluvia = 1; sfx('rain'); },
  arena() { fight.fx.arena = 1; sfx('rain'); },
  acido(a) {
    const r = 3.2, near = (x, z) => !a.boss && Math.hypot(x - a.x, z - a.z) < r, hitK = new Set();
    for (const z of zones) if (ZONE_TRAP[z.type] && near(z.x, z.z)) hitK.add(ZONE_TRAP[z.type]);
    for (const b of hz.bodies) if (near(b.position.x, b.position.z)) hitK.add(ZONE_TRAP[b.userData.kind]);
    if (hz.magnet && near(MAGNET.x, MAGNET.z)) hitK.add('iman');
    const alive = [...hitK].filter(trapOn);
    (alive.length ? alive : [pick(fight.traps.filter(trapOn))]).forEach(dissolve);
    sfx('squelch');
  },
  veneno(a) {
    hitBoss(Math.round(fight.maxHp * (a.boss ? 0.12 : 0.05))); sfx('squelch');
    const p = bossFocus(); emit(p.x, p.y, p.z + 1, { n: 90, speed: 3, vy: 2, life: 1.3, size: 5, grav: -1, drag: 1.5, pal: BREW_PAL.veneno, spread: 5, shape: 2 });
    if (fight.hp <= 0) bossDefeated();
  },
  hielo() { fight.frozen = 1; sfx('freeze'); },
  estrella(a) { const x = clamp(a.x, -T.hw + 2, T.hw - 2), z = clamp(a.z, T.z0 + 2, T.z1 - 3.4); fight.stars.push({ x, z }); layRune(x, z, 4.2); sfx('portal'); },
  oro(a) { fight.pool = { x: clamp(a.x, -T.hw + 2, T.hw - 2), z: clamp(a.z, T.z0 + 2, T.z1 - 3.4) }; layPool(); sfx('coin'); }
};
// el ambiente cambia mientras dura la poción: lluvia, arena, hielo sobre el jefe
const skyLight = new THREE.HemisphereLight(0xffffff, 0x20183a, 0); scene.add(skyLight);
const iceRim = new THREE.Group(); scene.add(iceRim);
{
  const ice = [0xa8ecff, 0xdff8ff, 0x6ab8e8].map(c => new THREE.MeshToonMaterial({ color: c, gradientMap: grad, emissive: c, emissiveIntensity: 0.18 }));
  for (let k = 0; k < 17; k++) { const h = 1 + rnd() * 2.1, m = new THREE.Mesh(new THREE.ConeGeometry(0.42 + rnd() * 0.25, h, 5), ice[k % 3]); m.position.set(-T.hw - 0.4 + k * (T.hw * 2 + 0.8) / 16, RIM + h / 2 - 0.2, T.z0 - 0.5 + rnd() * 0.5); m.rotation.set((rnd() - 0.5) * 0.4, rnd() * 3, (rnd() - 0.5) * 0.7); m.castShadow = true; iceRim.add(m); }
}
function weather(dt, t) {
  const F = run && fight && (state === 'play' || state === 'resolve') ? fight.fx : {}, cold = !!(run && fight && fight.frozen && !inShop() && state !== 'title');
  const c = F.lluvia ? 0x4a9aff : F.arena ? 0xffb050 : cold ? 0x9ae4ff : 0;
  if (c) skyLight.color.lerp(C(c), 1 - Math.exp(-dt * 6));
  skyLight.intensity += ((c ? 1.3 : 0) - skyLight.intensity) * (1 - Math.exp(-dt * 4));
  iceRim.visible = cold || iceRim.scale.y > 0.05; iceRim.scale.y += ((cold ? 1 : 0.01) - iceRim.scale.y) * (1 - Math.exp(-dt * 9));
  const X = () => (Math.random() * 2 - 1) * T.hw, Z = () => T.z0 + Math.random() * (T.z1 - T.z0);
  if (F.lluvia) for (let k = 0; k < 3; k++) { emit(X(), 9, Z(), { n: 2, speed: 0, vy: -17, life: 0.55, size: 3, grav: 0, drag: 0, pal: BREW_PAL.lluvia }); if (Math.random() < 0.5) emit(X(), 0.15, Z(), { n: 3, speed: 2, life: 0.25, size: 2, grav: 8, drag: 1, pal: BREW_PAL.lluvia, upBias: 1.4 }); }
  if (F.arena) for (const z of zones) if (z.type === 'rune') for (let k = 0; k < 3; k++) { const a = Math.random() * 6.3, r = 1.5 + Math.random() * 4; emit(z.x + Math.cos(a) * r, 0.3 + Math.random() * 1.6, z.z + Math.sin(a) * r, { n: 2, speed: 0.3, vx: (-Math.cos(a) - Math.sin(a) * 1.6) * r * 1.6, vz: (-Math.sin(a) + Math.cos(a) * 1.6) * r * 1.6, life: 0.5, size: 3, grav: 0, drag: 0.5, pal: BREW_PAL.arena }); }
  if (cold && Math.random() < dt * 20) { const h = bossFocus(); emit(h.x + (Math.random() - 0.5) * 8, h.y + 2, h.z + 1, { n: 1, speed: 0.4, vy: -2, life: 1.3, size: 3, grav: 0, drag: 0.5, pal: BREW_PAL.hielo, shape: 1 }); }
  if (fight?.pool && Math.random() < dt * 8) emit(fight.pool.x + X() * 0.25, 0.2, fight.pool.z + X() * 0.25, { n: 1, speed: 0.2, vy: 2, life: 0.7, size: 2, grav: 0, drag: 1, pal: BREW_PAL.oro });
}

/* ---------- botín del jefe: una poción de dos ---------- */
function lootBrews() {
  const all = Object.keys(BREWS), a = rpick(all);
  return [a, rpick(all.filter(k => k !== a))];
}
const brewCard = (id, btn) => `<div class="card"><img src="${brewIcon(id)}" alt=""><div><b>${BREWS[id].name}</b><p>${tinta(BREWS[id].desc)}</p></div>${btn}</div>`;
function lootScreen() {
  const full = run.brews.length >= MAX_BREWS;
  showOverlay(`<div class="alq"><h2>Botín del jefe</h2><p class="sub">${full ? 'Ya llevas 3 pociones. Tira una para tomar otra.' : 'Elige una poción.'}</p>
    ${run.loot.map(id => brewCard(id, `<button class="big green" data-act="loot" data-id="${id}" ${full ? 'disabled' : ''}>Tomar</button>`)).join('')}
    ${run.brews.length ? `<p class="sub">Tu bolsa</p><div class="bag">${run.brews.map((id, k) => `<div><img src="${brewIcon(id)}" alt=""><span>${BREWS[id].name}</span>${full ? `<button data-act="dropbrew" data-k="${k}">Tirar</button>` : ''}</div>`).join('')}</div>` : ''}
    <button class="big" data-act="lootskip">No tomar ninguna</button></div>`);
}
function lootAct(act, id, k) {
  if (!run.loot) return;
  if (act === 'dropbrew') { run.brews.splice(k, 1); sfx('back'); saveRun(); return lootScreen(); }
  if (act === 'loot') { if (run.brews.length >= MAX_BREWS || !run.loot.includes(id)) return; run.brews.push(id); sfx('heal'); }
  run.loot = null; hideOverlay(); updateHud();
}

/* ---------- libros: encantar y desencantar dados ---------- */
const PUT = 1, OUT = 5, BURN = 1;                          // volver a poner un libro usado, sacarlo entero, romperlo
let bookSelected = 0;
const tomePrice = () => Math.max(1, TOMES[shopTome].p + (diffAt(7) ? 1 : 0) - modOf('discount'));
const putCost = b => b.used ? PUT : 0;
const bookSale = b => b.used ? 0 : Math.floor(TOMES[b.id].p / 2);
// raro: sale en 1 de cada 3 tiendas, y nunca faltan más de 2 seguidas
function rollTome() {
  if (rr() < 0.34 || run.dry >= 2) { run.dry = 0; return rpick(Object.keys(TOMES)); }
  run.dry++; return null;
}
function diceScreen() {
  const B = run.books, b = B[bookSelected] || B[bookSelected = 0], full = B.length >= MAX_BOOKS;
  const cost = n => n ? coinTag(n) : 'gratis';
  showOverlay(`<div class="alq"><h2>Tus dados</h2>
    <div class="dados">${live().map((d, k) => { const id = run.ench[k], o = TOMES[id]; return `<div class="card die"><img src="${enchIcon(id)}" alt=""><div><b>Dado ${k + 1}${o ? ' · ' + o.word : ''}</b><p>${o ? tinta(o.desc) : 'Sin encantar.'}</p></div>${
      o ? `<div class="two"><button data-act="unench" data-k="${k}" ${full || run.gold < OUT ? 'disabled' : ''}>Sacar libro ${coinTag(OUT)}</button><button class="red" data-act="burn" data-k="${k}" ${run.gold < BURN ? 'disabled' : ''}>Romperlo ${coinTag(BURN)}</button></div>`
        : b ? `<button class="big green" data-act="ench" data-k="${k}" ${run.gold < putCost(b) ? 'disabled' : ''}>Poner ${TOMES[b.id].word} · ${cost(putCost(b))}</button>` : ''}</div>`; }).join('')}</div>
    ${B.length ? `<p class="sub">Tus libros</p>${B.map((q, k) => `<div class="card ${q === b ? 'on' : ''}"><img src="${tomeIcon(q.id)}" alt=""><div><b>${TOMES[q.id].name}</b><p>${tinta(TOMES[q.id].desc)}</p></div><div class="two"><button data-act="usebook" data-k="${k}" ${q === b ? 'disabled' : ''}>${q === b ? 'Elegido' : 'Elegir'}</button><button data-act="sellbook" data-k="${k}">Vender +${coinTag(bookSale(q))}</button></div></div>`).join('')}` : ''}
    <button class="big blue" data-act="close">Volver a la tienda</button></div>`);
  dicePanel();
}
function dicePanel() { $('dicebtn').hidden = !(run && state === 'shop' && (run.books.length || run.ench.some(Boolean))); }
function enchantAct(act, k) {
  if (state !== 'shop') return;
  const b = run.books[act === 'sellbook' ? k : bookSelected], id = run.ench[k];
  if (act === 'ench') {
    if (!b || id || k >= N || run.gold < putCost(b)) return;
    run.gold -= putCost(b); run.ench[k] = b.id; run.books.splice(bookSelected, 1); stat('ench'); sfx('enchant'); buzz(30); merchant.cheer();
  } else if (act === 'unench') {
    if (!id || run.gold < OUT || run.books.length >= MAX_BOOKS) return;
    run.gold -= OUT; run.ench[k] = null; run.books.push({ id, used: true }); sfx('page');
  } else if (act === 'burn') {
    if (!id || run.gold < BURN) return;
    run.gold -= BURN; run.ench[k] = null; sfx('glass');
  } else { if (!b) return; run.gold += bookSale(b); run.books.splice(k, 1); sfx(b.used ? 'back' : 'coin'); }
  updateHud(); renderTags(); diceScreen();
}
function endStats() {
  return `<div class="endstats">
    <div><b>${Math.min(run.floor, FLOORS)}${run.floor > FLOORS ? '+' + (run.floor - FLOORS) : ''}</b><span>piso</span></div>
    <div><b>${run.kills + (run.minis || 0)}</b><span>rivales</span></div>
    <div><b>${run.dealt}</b><span>daño total</span></div>
    <div><b>${run.best}</b><span>mejor tirada</span></div>
    <div><b>${run.throwsTotal}</b><span>tiradas</span></div>
    <div><b>${DIFFS[run.diff - 1].name}</b><span>vela</span></div></div>
    <div class="endfams">${run.fams.map(id => `<img src="${relicIcon(id)}" alt="${ITEM[id].name}" title="${ITEM[id].name}">`).join('')}</div>`;
}
// cierra la cuenta: historial y reto del día
function logRun(win) {
  clearSave();
  const floor = win ? FLOORS : run.floor, h = { t: run.t0, floor, diff: run.diff, win: !!(win || run.endless), foe: fight.B.id, fams: run.fams.slice(), best: run.best, dealt: run.dealt, daily: run.daily || 0 };
  prof.hist = [h, ...(prof.hist || []).filter(o => o.t !== h.t)].slice(0, 12);
  if (run.daily) {
    const old = prof.daily[run.daily];
    if (!old) stat('dailies');
    if (!old || run.dealt > old.dealt) prof.daily[run.daily] = { floor, win: h.win, dealt: run.dealt, best: run.best };
  }
  saveProf();
}
const shareText = () => { const h = prof.hist[0]; return `NAT ONE\n${h.daily ? 'Reto del ' + h.daily : DIFFS[h.diff - 1].name}\n${'◆'.repeat(Math.min(h.floor - (h.win ? 0 : 1), FLOORS))}${'◇'.repeat(Math.max(0, FLOORS - h.floor + (h.win ? 0 : 1)))} ${h.win ? 'Vencí al abismo' : 'Caí ante ' + BOSSES.find(b => b.id === h.foe).name}\nMejor tirada: ${h.best}`; };
async function share(btn) {
  const text = shareText();
  try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); btn.textContent = 'Copiado'; } }
  catch (e) { if (e.name !== 'AbortError') btn.textContent = 'No se pudo compartir'; }
}
function victory() {
  state = 'end'; logRun(true); tune(); sfx('win'); buzz([40, 40, 40, 40, 200]);
  clearTable(); clearHazards();
  stat('wins');
  for (let n = 1; n <= run.diff; n++) stat('win_d' + n);
  showOverlay(`<div class="end win"><p class="brand">${D20SVG}NAT ONE</p><h1>¡Victoria!</h1><p class="sub">Venciste al abismo con la ${DIFFS[run.diff - 1].name}.</p>${endStats()}
    <button data-act="endless" class="big blue">Seguir: modo infinito</button><div class="pair"><button data-act="share" class="big">Compartir</button><button data-act="menu" class="big">Menú</button></div></div>`);
  showNews();
}
function gameOver() {
  state = 'end'; logRun(false); tune(); sfx('lose');
  clearTable(); clearHazards();
  if (!run.endless) stat('loss');
  showOverlay(`<div class="end"><p class="brand">${D20SVG}NAT ONE</p><h1>${run.endless ? 'Fin del infinito' : 'La casa gana'}</h1>
    <div class="slayer"><img src="${portraitBoss(fight.B.id)}" alt=""><p>Caíste ante <b>${fight.B.name}</b>${fight.hp < fight.maxHp * 0.25 ? `<small>Le faltaban solo ${fight.hp} de vida.</small>` : `<small>${LORE[fight.B.id][0]}</small>`}</p></div>${endStats()}
    <button data-act="again" class="big blue">Otra partida</button><div class="pair"><button data-act="share" class="big">Compartir</button><button data-act="menu" class="big">Menú</button></div></div>`);
  showNews();
}
document.addEventListener('click', i => {
  let e = i.target.closest('#ov button[data-act], #shopui button[data-act]');
  if (!e || e.disabled) return;
  ensureAudio();
  let t = e.dataset.id;
  switch (e.dataset.act) {
    case 'preview':
      {
        const index = Number(e.dataset.k);
        if (inShop() && !box && shopSlots[index]?.id && !shopSlots[index].sold) {
          selectShop({
            kind: 'offer',
            k: index
          });
          sfx('pop');
        }
        return;
      }
    case 'pick':
      run.fams.push(t), afterFams(), famTrigger(t, '¡Tuya!'), leaveShop(), run.floor = 1, run.step = 0, pathScreen(), sfx('buy');
      break;
    case 'buy':
      {
        let n = ITEM[t],
          s = priceOf(t),
          a = shopSlots.find(r => r.id === t && !r.sold);
        a && run.gold >= s && run.fams.length < MAX_FAM && !(n.heart && run.hearts <= n.heart) ? (run.gold -= s, n.heart && (run.hearts -= n.heart, $('flash').classList.remove('on'), $('flash').offsetWidth, $('flash').classList.add('on')), run.fams.push(t), afterFams(), famTrigger(t, '¡Tuya!'), a.sold = !0, a.root.clear(), a.item = null, a.mats = [], sfx('buy'), selectShop(null)) : sfx('deny'), renderTags();
        break;
      }
    case 'sell':
      {
        if (!run.fams.includes(t)) break;
        run.gold += sellOf(t), run.fams = run.fams.filter(n => n !== t), afterFams(), stat('sold'), hook('onSell', (n, s) => n(R_API(), s, t)), sfx('coin'), selectShop(null), renderTags();
        break;
      }
    case 'reroll':
      if (run.gold < rerollCost) break;
      run.gold -= rerollCost, rerollCost++, setOffers(pickOffers(3)), sfx('bell'), selectShop({
        kind: 'bell'
      }), renderTags();
      break;
    case 'potion':
      if (run.gold < POTION.price || run.hearts >= run.maxHearts) break;
      run.gold -= POTION.price, run.hearts = Math.min(run.maxHearts, run.hearts + potionHeal()), sfx('buy'), sfx('heal'), selectShop({
        kind: 'potion'
      }), renderTags();
      break;
    case 'box':
      if (run.gold < boxPrice() || boxUsed) break;
      run.gold -= boxPrice(), openBox();
      break;
    case 'takebox':
      {
        let n = box && box.slots[+e.dataset.k];
        if (!n || run.fams.length >= MAX_FAM) break;
        run.fams.push(n.id), afterFams(), famTrigger(n.id, '¡Tuya!'), ITEM[n.id].f === 4 && stat('legend'), sfx('buy'), closeBox();
        break;
      }
    case 'buytome':
      if (!shopTome || run.gold < tomePrice() || run.books.length >= MAX_BOOKS) break;
      run.gold -= tomePrice(); run.books.push({ id: shopTome, used: false }); setTome(null); selectShop(null); renderTags(); sfx('buy'); merchant.cheer(); bookSelected = run.books.length - 1; diceScreen();
      break;
    case 'dice': bookSelected = 0; diceScreen(); sfx('page'); break;
    case 'usebook': bookSelected = +e.dataset.k; diceScreen(); sfx('page'); break;
    case 'ench': case 'unench': case 'burn': case 'sellbook': enchantAct(e.dataset.act, +e.dataset.k); break;
    case 'loot': case 'lootskip': case 'dropbrew': lootAct(e.dataset.act, e.dataset.id, +e.dataset.k); break;
    case 'skipbox':
      closeBox();
      break;
    case 'fight': if (state === 'path') { hideOverlay(); startFight(); } break;
    case 'skip': skipFoe(); break;
    case 'next':
      if (modOf('freeBox') && !freeBoxDone && !box) {
        freeBoxDone = !0, openBox(!0);
        break;
      }
      goNext();
      break;
    case 'endless':
      run.endless = !0, hideOverlay(), openShop(0, 0);
      break;
    case 'share': share(e); return;
    case 'again':
      hideOverlay(), newRun(run.diff, run.daily), pickScreen();
      break;
    case 'menu':
      leaveShop(), titleScreen();
      break;
    case 'close':
      hideOverlay();
      break;
    case 'unsel':
      selectShop(null);
      break;
  }
  updateHud();
});
$('help').addEventListener('click', () => {
  if (state === 'title') return;
  openPause('guide');
});

/* ---------- menú principal, opciones y libro ---------- */
let menuView = 'main', bookTab = 'items', bookPage = 0, bookSel = null, pickDiff = 1, wipeArm = 0, demoT = 1;
const diffOpen = n => n === 1 || (prof.stats['win_d' + (n - 1)] || 0) > 0;
const skinOpen = s => !s.un || (prof.stats[s.un[0]] || 0) >= s.un[1];
function progress() {
  const parts = [
    [ITEMS.filter(it => prof.seen[it.id]).length, ITEMS.length],
    [BOSSES.filter(b => prof.beat[b.id]).length, BOSSES.length],
    [DIFFS.filter(d => prof.stats['win_d' + d.id]).length, DIFFS.length],
    [SKINS.filter(skinOpen).length, SKINS.length],
    [FEATS.filter(skinOpen).length, FEATS.length]
  ];
  const got = parts.reduce((s, p) => s + p[0], 0), all = parts.reduce((s, p) => s + p[1], 0);
  return { pct: Math.floor(100 * got / all), parts };
}
// sello de NAT ONE en chico
const D20SVG = `<img class="seal" src="${dieIcon()}" alt="">`;
const lockIco = '<i class="lk"></i>';
const dieChip = (s, sel) => `<button class="gem ${sel ? 'on' : ''}" data-act="skin" data-id="${s.id}" aria-label="${s.name}${skinOpen(s) ? '' : ', bloqueado'}" aria-pressed="${!!sel}" style="--c:${s.bg}"><img src="${dieGem(s.id, s.bg, s.seam, !skinOpen(s))}" alt=""></button>`;
function titleScreen() {
  state = 'title';
  leaveShop();
  clearTable(); clearHazards();
  run = null; fight = null;
  smokeKey = 'title';
  menuView = 'main';
  demoT = 0.8;
  document.body.classList.add('title');
  updateHud();
  refreshMenu();
  showNews();
}
function refreshMenu() {
  if (state !== 'title') return;
  let P = progress(),
    html;
  const saved = menuView === 'main' && loadRun(), day = today(), done = prof.daily[day];
  if (menuView === 'main') html = `<div class="menu main"><h1 class="logo" aria-label="NAT ONE">${spinTag}<img class="word" src="${wordmark()}" alt=""></h1>
       <div class="mbtns">
       ${saved ? `<button data-act="m-resume" class="big blue">Continuar <small>${saved.kind === 'fight' ? `piso ${saved.run.floor} · ${BOSSES.find(b => b.id === saved.fight.B).name}` : saved.kind === 'pick' ? 'recién sentado' : saved.kind === 'path' ? `piso ${saved.run.floor} · ${TIERS[saved.run.step].name}` : `tienda del piso ${saved.run.floor}`}</small></button>` : ''}
       <button data-act="m-play" class="big ${saved ? 'alt' : 'blue'}">${saved ? 'Partida nueva' : 'Jugar'}</button>
       <button data-act="m-daily" class="big daily">Reto del día <small>${done ? (done.win ? 'superado' : 'piso ' + done.floor) : day.slice(8) + '/' + day.slice(5, 7)}</small></button>
       <button data-act="m-opts" class="big gold">Opciones</button>
       <button data-act="m-book" class="big green">Colección <small>${P.pct}%</small></button>
       </div></div>`;else if (menuView === 'play') {
    diffOpen(pickDiff) || (pickDiff = 1);
    let D = DIFFS[pickDiff - 1];
    html = `<div class="menu"><h2>Nueva partida</h2>
      <div class="np panel box"><h3>Dificultad</h3>
        <div class="candles">${DIFFS.map(d => `<button class="vela ${d.id === pickDiff ? 'on' : ''} ${diffOpen(d.id) ? '' : 'locked'}" data-act="diff" data-id="${d.id}" style="--c:${d.color}" aria-label="${d.name}${diffOpen(d.id) ? '' : ', bloqueada'}" aria-pressed="${d.id === pickDiff}">
          <img src="${candleIcon(d)}" alt="">${diffOpen(d.id) ? '' : `<i style="background-image:url(${lockIcon})"></i>`}${prof.stats['win_d' + d.id] ? '<b class="won">✓</b>' : ''}</button>`).join('')}</div>
        <p class="dname" style="color:${D.color}">${D.name}</p>
        <ul class="dlist">${DIFFS.slice(0, pickDiff).map(d => `<li style="--c:${d.color}">${tinta(d.desc)}</li>`).join('')}</ul>
      </div>
      <div class="np panel box"><h3>Tus dados</h3><div class="skins">${SKINS.map(s => dieChip(s, s.id === prof.skin)).join('')}</div>
        <p class="skinhint" id="skinhint"></p></div>
      <button data-act="m-start" class="big blue">Comenzar</button>
      <button data-act="m-back" class="big gold">Volver</button></div>`;
  } else if (menuView === 'daily') {
    const foes = dailyOrder(day).map(id => BOSSES.find(b => b.id === id)), last = foes[foes.length - 1];
    html = `<div class="menu"><h2>Reto del día</h2>
      <div class="np panel box"><h3>El reto de hoy · ${day.slice(8)}/${day.slice(5, 7)}</h3>
        <p class="goal">Vence a estos ${foes.length} jefes, cada uno con su Guardia y su Campeón, hasta <b>${last.name}</b>.</p>
        <ol class="foes">${foes.map((b, k) => `<li class="${b.final ? 'last' : ''}"><img src="${portraitBoss(b.id)}" alt=""><span>${b.name}</span><i>${k + 1}</i></li>`).join('')}</ol></div>
      <div class="np panel box"><h3>Cómo funciona</h3>
        <ul class="dlist" style="--c:#ffd23f"><li>Hoy a todos les tocan los mismos jefes. Mañana cambian.</li><li>Empiezas de cero, con la dificultad de la vela blanca.</li><li>Tu marca es el daño total que hagas en la partida.</li><li>Puedes repetirlo: solo cuenta tu mejor intento.</li></ul>
        <p class="mark">${done ? `Tu marca de hoy: <b>${done.dealt}</b> de daño · ${done.win ? 'superado' : 'piso ' + done.floor}` : 'Todavía no lo juegas hoy.'}</p>
        ${loadRun() ? '<p class="warn">Tienes una partida guardada: al empezar el reto se pierde.</p>' : ''}</div>
      <button data-act="m-dstart" class="big blue">${done ? 'Intentar otra vez' : 'Aceptar el reto'}</button>
      <button data-act="m-back" class="big gold">Volver</button></div>`;
  } else if (menuView === 'opts') {
    let o = opt(),
      seg = (k, labels) => `<div class="seg">${labels.map((l, i) => `<button class="${o[k] === i ? 'on' : ''}" data-act="opt" data-k="${k}" data-v="${i}">${l}</button>`).join('')}</div>`;
    html = `<div class="menu"><h2>Opciones</h2><div class="np panel box opts">
      ${VOLS.map(([k, n]) => `<label>${n} <b id="${k}v">${o[k]}</b></label><input type="range" min="0" max="100" step="5" value="${o[k]}" id="${k}" aria-label="${n}">`).join('')}
      <label>Vibración</label>${seg('vib', ['No', 'Sí'])}
      <label>Velocidad del juego</label>${seg('speed', ['Lenta', 'Normal', 'Rápida', 'Turbo'])}
      <label>Sacudida de c\xE1mara</label>${seg('shake', ['No', 'Poca', 'Mucha'])}
      <label>Part\xEDculas</label>${seg('parts', ['Pocas', 'Normal', 'Muchas'])}
      <label>Pixeles</label>${seg('pix', ['Grandes', 'Medianos', 'Finos'])}
      <label>Efecto CRT (l\xEDneas de TV)</label>${seg('crt', ['No', 'Sí'])}
      </div>
      <small class="credit">Tipografía m6x11plus · Daniel Linssen</small><button data-act="wipe" class="big ${wipeArm ? 'red' : 'erase'}">${wipeArm ? '¿Seguro? Toca otra vez' : 'Borrar progreso'}</button>
      <button data-act="m-back" class="big gold">Volver</button></div>`;
  } else html = bookHtml(P);
  showOverlay(html), $('ov').classList.add('menuov');
  document.querySelectorAll('canvas.spin').forEach(c => drawSpin(c, spunAt));       // el logo nunca parpadea al cambiar de menú
  bindVols();
}
const VOLS = [['mus', 'Música'], ['vol', 'Efectos']];
function bindVols() {
  for (const [k] of VOLS) { const v = $(k); if (v) v.oninput = () => { opt()[k] = +v.value; opt().mute = 0; $(k + 'v').textContent = v.value; applyVolume(); syncControls(); saveProf(); }; if (v && k === 'vol') v.onchange = () => sfx('settle', { n: 14 }); }
}
const TABS = [['items', 'Reliquias'], ['bosses', 'Jefes'], ['mesa', 'Mesa'], ['diffs', 'Velas'], ['skins', 'Dados'], ['feats', 'Logros'], ['stats', 'Récords']];
// objetos de la mesa: [trampa, casilla de arena.js o nada si es un objeto, nombre, descripción]
const BOARD = [['runa', 'rune', 'Runa', 'Un dado que se detenga sobre una runa vale el doble.'], ['pinchos', 'spikes'], ['foso', 'pit'], ['telarana', 'web'], ['hielo', 'ice'], ['lava', 'lava'], ['portales', 'portalA'], ['hongos', ''], ['muros', ''], ['bombas', ''], ['pendulo', ''], ['tentaculo', ''], ['iman', '']];
const boardIcon = (k, tile) => iconCache['mesa' + k] || (iconCache['mesa' + k] = iconOf(boardModel(k, tile), 64, [0.62, 0.35, 0], 0.5));
function boardModel(k, tile) {
  if (k === 'runa') { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: TILE_TEX.rune, alphaTest: 0.5 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; const g = new THREE.Group(); g.add(m); return arenaModel(null, g); }
  if (tile) return arenaModel(tile);
  const o = buildHazard({ hongos: 'hongo', muros: 'muro', bombas: 'bomba' }[k] || k);
  if (k === 'pendulo') { o.children.slice().forEach(c => c.position.y > 3 && o.remove(c)); return o; }
  if (k === 'hongos') o.scale.setScalar(1.5); if (k === 'bombas') o.scale.setScalar(1.7);
  return arenaModel(null, o);
}
const PER_PAGE = 30;
const portraits = new Map();
function portraitBoss(id) {
  if (!portraits.has(id)) {
    const temp = !BOSS_MODELS[id], body = temp ? buildBoss(id, T.z0, RIM) : BOSS_MODELS[id], model = body.head.clone();
    model.position.set(0, 0, 0);
    portraits.set(id, iconOf(model, 56, [0.08, -0.19, 0], 0.54));
    if (temp) body.root.traverse(o => o.geometry?.dispose());
  }
  return portraits.get(id);
}
// en el libro los retratos aparecen de a uno, para no congelar la pantalla
let filling = 0;
function latePortrait(id) {
  if (portraits.has(id)) return `<img alt="" src="${portraits.get(id)}">`;
  filling ||= setTimeout(function next() {
    const im = document.querySelector('img[data-foe-late]');
    if (!im) return void (filling = 0);
    im.src = portraitBoss(im.dataset.foeLate); im.removeAttribute('data-foe-late');
    filling = setTimeout(next, 16);
  }, 60);
  return `<img alt="" data-foe-late="${id}">`;
}
function bookHtml(P) {
  let body = '';
  if (bookTab === 'items') {
    let pages = Math.ceil(ITEMS.length / PER_PAGE);
    bookPage = clamp(bookPage, 0, pages - 1);
    let list = ITEMS.slice(bookPage * PER_PAGE, (bookPage + 1) * PER_PAGE);
    body = `<p class="bsub">${P.parts[0][0]} / ${ITEMS.length} vistas \xB7 las reliquias se registran al verlas en la tienda o en una caja</p>
      <div class="grid">${list.map(it => {
      let seen = prof.seen[it.id],
        open = unlocked(it);
      return `<button aria-label="${seen ? it.name : open ? 'Reliquia sin descubrir' : 'Reliquia bloqueada'}" class="cell ${bookSel === it.id ? 'on' : ''} ${seen ? '' : 'unseen'}" data-act="bk-item" data-id="${it.id}">
          ${seen ? `<img src="${relicIcon(it.id)}" alt="">` : open ? '<span class="q">?</span>' : lockIco}</button>`;
    }).join('')}</div>
      <div class="pager"><button data-act="bk-page" data-v="-1" ${bookPage ? '' : 'disabled'}>\u25C0</button><span>${bookPage + 1} / ${pages}</span><button data-act="bk-page" data-v="1" ${bookPage < pages - 1 ? '' : 'disabled'}>\u25B6</button></div>
      <div class="np inset detail">${bookDetail()}</div>`;
  } else if (bookTab === 'bosses') body = `<p class="bsub">${P.parts[1][0]} / ${BOSSES.length} derrotados</p><div class="blist">${BOSSES.map(b => {
    let won = prof.beat[b.id];
    return `<div class="brow foe ${won ? '' : 'dim'}"><div class="portrait">${won ? latePortrait(b.id) : '?'}</div><b>${won ? b.name : '???'}</b><span>${b.final ? 'Jefe final · piso 8' : `Pisos ${b.piso[0]}-${b.piso[1]}`}</span>
        <small>${won ? b.traps.map(k => TRAPS[k].name).join(' + ') : 'Derrótalo para registrarlo'}</small>${won ? `<p><em>${LORE[b.id][0]}.</em> ${LORE[b.id][1]}</p>` : ''}</div>`;
  }).join('')}</div>`;else if (bookTab === 'mesa') body = `<p class="bsub">Lo que te puede salir en la mesa de cada jefe.</p><div class="blist">${BOARD.map(([k, tile, name, desc]) => `<div class="brow foe thing"><div class="portrait"><img src="${boardIcon(k, tile)}" alt=""></div><b>${name || TRAPS[k].name}</b><small>${tinta(desc || TRAPS[k].desc)}</small><p><em>${k === 'runa' ? 'En todas las mesas.' : BOSSES.filter(b => b.traps.includes(k)).map(b => b.name).join(' · ')}</em></p></div>`).join('')}</div>`;else if (bookTab === 'diffs') body = `<p class="bsub">Gana con una vela para encender la siguiente. Los efectos se suman.</p><div class="blist">${DIFFS.map(d => `<div class="brow foe candle ${diffOpen(d.id) ? '' : 'off'}"><div class="portrait"><img src="${candleIcon(d)}" alt=""></div><b style="color:${d.id === 4 ? '#a99cc0' : d.color}">${d.name}</b><span>${prof.stats['win_d' + d.id] ? 'Ganada ✓' : diffOpen(d.id) ? 'Encendida' : 'Bloqueada'}</span><small>${tinta(d.desc)}</small></div>`).join('')}</div>`;else if (bookTab === 'feats') body = `<p class="bsub">${P.parts[4][0]} / ${FEATS.length} logros</p><div class="blist">${FEATS.map(f => { const v = Math.min(prof.stats[f.un[0]] || 0, f.un[1]), ok = v >= f.un[1]; return `<div class="brow feat ${ok ? '' : 'dim'}"><b>${ok ? '◆' : '◇'} ${f.name}</b><span>${ok ? '' : `${v}/${f.un[1]}`}</span><small>${oro(f.desc)}</small></div>`; }).join('')}</div>`;else if (bookTab === 'skins') body = `<div class="skins">${SKINS.map(s => dieChip(s, s.id === prof.skin)).join('')}</div>
      <div class="blist">${SKINS.filter(s => s.un).map(s => `<div class="brow ${skinOpen(s) ? '' : 'dim'}"><b>${s.name} ${skinOpen(s) ? '✓' : ''}</b><small>${s.un[2]}</small></div>`).join('')}</div>`;else {
    let S = prof.stats;
    body = `<div class="blist stats">${[['Partidas', S.runs], ['Victorias', S.wins], ['Piso más alto', S.floor], ['Jefes derrotados', S.bosses], ['Guardias y campeones', S.minis || 0], ['Tiradas', S.throws], ['Mejor tirada', S.dmg], ['Combos', S.combos], ['Runas pisadas', S.runes], ['Cajas abiertas', S.boxes], ['Piezas únicas', S.legend], ['Reliquias vendidas', S.sold], ['Sietes', S.sevens], ['Pifias', S.fumbles], ['Veintes naturales', S.nat20], ['Jefes sin daño', S.flawless], ['Retos del día', S.dailies]].map(([k, v]) => `<div class="brow"><b>${k}</b><span>${v || 0}</span></div>`).join('')}</div>
      ${prof.hist.length ? `<h3>Últimas partidas</h3><div class="blist">${prof.hist.map(h => `<div class="brow run"><img src="${portraitBoss(h.foe)}" alt=""><b>${h.win ? 'Victoria' : 'Piso ' + h.floor}</b><span>${h.daily ? 'Reto ' + h.daily.slice(5) : DIFFS[h.diff - 1].name}</span><small>Mejor tirada ${h.best} · ${h.fams.length} reliquias</small></div>`).join('')}</div>` : ''}
      <p class="bsub">Libro al ${P.pct}%: reliquias ${P.parts[0][0]}/${P.parts[0][1]} \xB7 jefes ${P.parts[1][0]}/${P.parts[1][1]} \xB7 velas ${P.parts[2][0]}/${P.parts[2][1]} \xB7 dados ${P.parts[3][0]}/${P.parts[3][1]}</p>`;
  }
  return `<div class="menu book"><h2>Libro del abismo <small>${P.pct}%</small></h2>
    <div class="tabs">${TABS.map(([k, n]) => `<button class="${bookTab === k ? 'on' : ''}" data-act="bk-tab" data-id="${k}">${n}</button>`).join('')}</div>
    <div class="np panel box">${body}</div><button data-act="m-back" class="big gold">Volver</button></div>`;
}
function bookDetail() {
  const it = bookSel && ITEM[bookSel];
  if (!it) return '<p class="bsub">Toca una casilla.</p>';
  if (!prof.seen[it.id]) return unlocked(it) ? `<b>???</b><p>${it.f === 4 ? 'Solo sale en cajas del mercader.' : 'Aún no la has visto.'}</p>`
    : `<b>Bloqueada</b><p>${oro(it.un[2])} <span class="pg">(${Math.min(prof.stats[it.un[0]] || 0, it.un[1])}/${it.un[1]})</span></p>`;
  return `<b>${it.name}</b><p>${tinta(it.desc)}</p>`;
}
// de uno en uno: nunca tapan la mesa
let newsBusy = false;
function showNews() {
  if (!newsQueue.length || newsBusy) return;
  newsBusy = true;
  const box = $('news');
  {
    const it = newsQueue.shift();
    const el = document.createElement('div');
    el.className = 'np panel newsitem';
    const isSkin = SKINS.includes(it);
    if (it.feat) el.innerHTML = `${D20SVG}<div><small>Logro</small><b>${it.name}</b></div>`; else el.innerHTML = isSkin ? `<span class="hex sm" style="--bg:${it.bg};--fg:${it.fg}">20</span><div><small>Nuevo aspecto</small><b>${it.name}</b></div>`
      : `<img src="${relicIcon(it.id)}" alt=""><div><small>Nueva reliquia en el mazo</small><b>${it.name}</b></div>`;
    box.appendChild(el);
    sfx('unlock');
    setTimeout(() => { el.remove(); newsBusy = false; showNews(); }, newsQueue.length > 3 ? 1300 : 2200);
  }
}
// fondo del menú: los dados ruedan solos sobre la mesa
function demoTick(dt) {
  const ds = live();
  if (ds.every(d => d.state === 'idle')) {
    if ((demoT -= dt) <= 0) ds.forEach((d, k) => setTimeout(() => state === 'title' && d.state === 'idle' && launch(d, (Math.random() - 0.5) * 0.5, 1.6 + Math.random() * 1.6), k * 160));
  } else if (ds.every(d => d.state === 'done' || d.state === 'gone')) {
    if ((demoT -= dt) <= -2.2) { collectAll(); demoT = 1.2; }
  }
}
document.addEventListener('click', e => {
  const b = e.target.closest('#ov button[data-act]');
  if (!b || b.disabled || state !== 'title') return;
  const id = b.dataset.id;
  switch (b.dataset.act) {
    case 'm-play': menuView = 'play'; pickDiff = clamp(prof.diff || 1, 1, 8); break;
    case 'm-resume': { const s = loadRun(); if (s) { sfx('buy'); resumeRun(s); } else refreshMenu(); return; }
    case 'm-daily': menuView = 'daily'; break;
    case 'm-dstart':
      document.body.classList.remove('title'); $('ov').classList.remove('menuov');
      collectAll(); newRun(1, today()); pickScreen(); toast('Reto del día', 1600); sfx('buy'); return;
    case 'm-book': menuView = 'book'; break;
    case 'm-opts': menuView = 'opts'; wipeArm = 0; break;
    case 'm-back': menuView = 'main'; break;
    case 'diff': if (!diffOpen(+id)) { sfx('deny'); toast('Gana con la vela anterior', 1000); return; } pickDiff = +id; prof.diff = pickDiff; saveProf(); break;
    case 'skin': {
      const s = SKINS.find(o => o.id === id);
      if (!skinOpen(s)) { sfx('deny'); const h = $('skinhint'); if (h) h.textContent = s.un[2]; else toast(s.un[2], 1400); return; }
      prof.skin = id; saveProf(); setSkin(id); updateHud(); break;
    }
    case 'm-start':
      document.body.classList.remove('title');
      $('ov').classList.remove('menuov');
      collectAll();
      newRun(pickDiff); pickScreen(); sfx('buy'); return;
    case 'opt': opt()[b.dataset.k] = +b.dataset.v; saveProf(); resize(); break;
    case 'wipe':
      if (!wipeArm) { wipeArm = 1; break; }
      prof = PROFILE0(); saveProf(); setSkin(prof.skin); wipeArm = 0; resize(); toast('Progreso borrado', 1200); break;
    case 'bk-tab': bookTab = id; bookSel = null; break;
    case 'bk-page': bookPage += +b.dataset.v; bookSel = null; break;
    case 'bk-item': bookSel = id; break;
    default: return;
  }
  sfx(b.dataset.act === 'm-back' ? 'back' : 'ui');
  const sc = $('ov').scrollTop;
  refreshMenu();
  $('ov').scrollTop = sc;
});

/* ---------- entrada: agarrar y lanzar ---------- */
let held = null, grabOff = new THREE.Vector3(), samples = [], pid = null;
const ray = new THREE.Raycaster(), hp = new THREE.Plane(), hit = new THREE.Vector3();
function pointerOnPlane(x, y) {
  ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  return ray.ray.intersectPlane(hp, hit);
}
let infoTimer = 0;
canvas.addEventListener('pointerdown', i => {
  if (held || overlayOpen || halted) return;
  if (inShop()) {
    ensureAudio(), shopTap(i.clientX, i.clientY);
    return;
  }
  let e = null,
    t = Math.max(70, innerHeight * 0.13);
  if (state === 'play' && !flasks.some(f => f.state === 'fly')) for (let n of dice) {
    if (n.state !== 'idle') continue;
    let s = screenOf(n.mesh.position),
      a = Math.hypot(s.x - i.clientX, s.y - i.clientY);
    a < t && (t = a, e = n);
  }
  const fl = flaskAt(i.clientX, i.clientY, t);
  if (fl) e = fl;
  if (!e) {
    let n = run && relicAt(i.clientX, i.clientY);
    if (n) {
      let s = FAM[n.id];
      $('info').innerHTML = `<img src="${s.url}" alt=""><div><b>${s.name}</b><p>${tinta(s.desc)}</p></div>`, $('info').classList.add('on'), clearTimeout(infoTimer), infoTimer = setTimeout(() => $('info').classList.remove('on'), 3200), n.swing = 0.7, sfx('pop');
    }
    return;
  }
  held = e, held.state = 'held', sfx('grab'), buzz(8), pid = i.pointerId, canvas.setPointerCapture(i.pointerId), camera.getWorldDirection(camDir), hp.setFromNormalAndCoplanarPoint(camDir, held.mesh.position), pointerOnPlane(i.clientX, i.clientY) && grabOff.subVectors(held.mesh.position, hit), samples = [{
    t: performance.now(),
    x: i.clientX,
    y: i.clientY
  }];
});
canvas.addEventListener('pointermove', e => {
  if (!held || e.pointerId !== pid) return;
  samples.push({ t: performance.now(), x: e.clientX, y: e.clientY });
  if (samples.length > 160) samples.shift();
  if (pointerOnPlane(e.clientX, e.clientY)) held.mesh.position.copy(hit).add(grabOff);
  if (held.brew) return void showAim(aimAt(e.clientX, e.clientY));
  held.charged = Math.abs(curlOf(performance.now(), 0)) > 4.5;
});
// giro acumulado del dedo alrededor de su centro (para la curva)
function curlOf(now, skip) {
  const sw = samples.filter(s => now - s.t < 1600 && now - s.t > skip);
  if (sw.length < 8) return 0;
  const cx = sw.reduce((s, p) => s + p.x, 0) / sw.length, cy = sw.reduce((s, p) => s + p.y, 0) / sw.length;
  let curl = 0;
  for (let i = 1; i < sw.length; i++) {
    let da = Math.atan2(sw[i].y - cy, sw[i].x - cx) - Math.atan2(sw[i - 1].y - cy, sw[i - 1].x - cx);
    if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    curl += da;
  }
  return curl;
}
function release(e) {
  if (!held || e.pointerId !== pid) return;
  const d = held; held = null; pid = null;
  const now = performance.now();
  samples.push({ t: now, x: e.clientX, y: e.clientY });
  const recent = samples.filter(s => now - s.t < 110);
  const a = recent[0], b = recent[recent.length - 1];
  const dt = Math.max(0.016, (b.t - a.t) / 1000);
  const sx = (b.x - a.x) / dt / innerHeight, sy = -(b.y - a.y) / dt / innerHeight;
  const moved = (samples[0].y - b.y) / innerHeight;
  const curl = curlOf(now, 120);   // sin el tirón final
  d.charged = false;
  if (d.brew) return releaseFlask(d, e, sx, sy);
  if (sy > 0.6 || moved > 0.12) launch(d, sx, Math.max(sy, 0.6), curl);
  else d.state = 'idle';     // vuelve a la mano
}
$('all').addEventListener('click', () => {
  if (halted || overlayOpen || held || flasks.some(f => f.state === 'fly')) return;
  state === 'play' && dice.filter(i => i.state === 'idle').forEach((i, e) => gameDelay(() => {
    i.state === 'idle' && launch(i, (Math.random() - 0.5) * 1.2 - (i.i - 1) * 0.25, 1.1 + Math.random() * 1.5);
  }, e * 140));
});
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);

/* ---------- tamaño ---------- */
const camBase = new THREE.Vector3();
function resize() {
  const w = innerWidth, h = innerHeight, aspect = w / h;
  postMat.uniforms.crt.value = opt().crt;
  const ps = Math.max(1, Math.round(h / PIXEL_HS[opt().pix]));
  const rw = Math.round(w / ps), rh = Math.round(h / ps);
  renderer.setSize(rw, rh, false);
  rt.setSize(rw, rh);
  postMat.uniforms.res.value.set(rw, rh);
  bgMat.uniforms.res.value.set(rw, rh);
  camera.aspect = aspect;
  camera.fov = aspect < 1 ? 50 + (1 - aspect) * 34 : 50;
  let k = aspect < 1 ? 1 + (1 - aspect) * 0.3 : 1;
  const edge = new THREE.Vector3();
  for (let i = 0; i < 40; i++) {                 // en vertical, aleja la cámara hasta que se vean las dos orillas de la mesa
    camBase.copy(TARGET).addScaledVector(BASE_POS.clone().sub(TARGET), k);
    camera.position.copy(camBase);
    camera.lookAt(TARGET);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    if (edge.set(T.hw + 0.3, 0.6, 1).project(camera).x < 0.97) break;
    k += 0.03;
  }
  handDist = 9 * k * (aspect < 1 ? 1.3 : 1);
  camera.updateProjectionMatrix();
  layoutShelf();
  layoutShop();
}
addEventListener('resize', resize);
resize();
dice.forEach(d => slotPos(d.i, d.mesh.position));

/* ---------- bucle ---------- */
let last = performance.now(), acc = 0, t = 0;
const slot = new THREE.Vector3(), qSpin = new THREE.Quaternion(), axis = new THREE.Vector3(), mv = new CANNON.Vec3();
// Guardias y Campeones son más chicos: encogen hacia el borde de la mesa para seguir agarrándola
function tierSize() {
  const s = fight ? TIERS[fight.k].size : 1, r = bossM.root;
  r.scale.setScalar(s); r.position.z = T.z0 * (1 - s); r.position.y += RIM * (1 - s);
}
function frameBoss(model) {
  const head = model.head,
    data = head.userData;
  if (data.abismoY === undefined) data.abismoY = head.position.y;
  const tall = {
    eclipse: 1.8,
    buho: 0.7,
    reloj: 0.65,
    polilla: 0.8,
    faraon: 0.45,
    bruja: 2.4,
    kraken: 2.2,
    vacio: 1.5,
    liche: 0.8,
    reina: 1.1,
    dragon: 0.9,
    demonio: 1.55,
    hierro: 1.15,
    nigromante: 0.6,
    titan: 0.5
  }[smokeKey] || 0;
  const tight = !sideLayout.matches && innerWidth / innerHeight > 0.79;
  head.position.y = data.abismoY - (tight ? tall * 0.55 : 0);
  head.scale.setScalar(tight ? 1 - tall * 0.076 : 1);
}
function frame(now) {
  if (halted) {
    last = now;
    requestAnimationFrame(frame);
    return;
  }
  let dt = Math.min(0.05, (now - last) / 1000);
  if (state === 'title' && now - spunAt > 14) { spunAt = now; document.querySelectorAll('canvas.spin').forEach(c => drawSpin(c, now)); }
  if (hitStop > 0) { hitStop -= dt; dt *= 0.06; }              // el golpe congela la imagen un instante
  painFx = Math.max(0, painFx - dt * 2.6);
  postMat.uniforms.pain.value = opt().shake ? painFx * painFx : 0;
  postMat.uniforms.nf.value.y = inShop() ? shopCam.far : camera.far;
  last = now, t += dt, acc += dt;
  let magnet = hz.magnet && trapOn('iman');
  for (; acc >= 1 / 60;) {
    (state === 'play' || state === 'resolve') && hazardStep(1 / 60);
    for (let d of dice) d.body && d.state === 'rolling' && d.curveT > 0 && (d.curveT -= 1 / 60, d.body.applyForce(new CANNON.Vec3(d.curveDir.x * d.curve, 0, d.curveDir.z * d.curve)));
    world.step(1 / 60), acc -= 1 / 60;
  }
  if (magnet && Math.random() < dt * 40) {
    let a = Math.random() * Math.PI * 2,
      r0 = 2.2;
    emit(MAGNET.x + Math.cos(a) * r0, 0.3, MAGNET.z + Math.sin(a) * r0, {
      n: 1,
      speed: 0,
      vx: -Math.cos(a) * 4 - Math.sin(a) * 3,
      vz: -Math.sin(a) * 4 + Math.cos(a) * 3,
      life: 0.5,
      size: 2,
      grav: 0,
      drag: 0,
      pal: PAL.stone.concat(PAL.ember)
    });
  }
  for (let d of dice) {
    if (d.state === 'off') {
      d.mesh.visible = !1;
      continue;
    }
    let inHand = d.state === 'idle' || d.state === 'held';
    const en = enchOf(d), look = en && enchLook(en);
    if (en && Math.random() < dt * 5) { const q = d.mesh.position; emit(q.x, q.y, q.z, { n: 2, speed: 0.7, vy: en === 'escarcha' ? -0.8 : 1.4, life: 0.7, size: 2, grav: 0, drag: 1.5, pal: ENCH_PAL[en], spread: R * 1.8 }); }
    if (d.mesh.material = look ? (inHand ? look.hand : look.mat) : inHand ? handMat : dieMat, d.mesh.renderOrder = inHand ? 10 : 0, d.state === 'idle') slotPos(d.i, slot), slot.y += Math.sin(t * 2.2 + d.i * 2) * 0.12, d.mesh.position.lerp(slot, 1 - Math.exp(-dt * 10)), axis.set(Math.sin(d.i + 1), 1, Math.cos(d.i)).normalize(), d.mesh.quaternion.premultiply(qSpin.setFromAxisAngle(axis, dt * 0.8));else if (d.state === 'held') {
      axis.set(1, 0.4, 0).normalize(), d.mesh.quaternion.premultiply(qSpin.setFromAxisAngle(axis, dt * (d.charged ? 12 : 2.5)));
      let a = t * 9,
        m = d.mesh.position;
      emit(m.x + Math.cos(a) * R * 1.3, m.y + Math.sin(a * 1.3) * R, m.z + Math.sin(a) * R * 1.3, {
        n: d.charged ? 3 : 1,
        speed: 1,
        life: 0.4,
        size: d.charged ? 4 : 2,
        grav: 0,
        drag: 2,
        pal: d.charged ? PAL.fel : PAL.arcane,
        shape: d.charged ? 1 : 0
      });
    } else if (d.state === 'stolen') d.flyT = Math.min(1, d.flyT + dt * 1.1), d.mesh.position.lerp(bossFocus(), 1 - Math.exp(-dt * 4)), d.mesh.scale.setScalar(Math.max(0, 1 - d.flyT)), d.mesh.quaternion.premultiply(qSpin.setFromAxisAngle(axis.set(0, 1, 0), dt * 14)), d.flyT >= 1 && (d.mesh.visible = !1);else if (d.state === 'gone') d.sink = Math.max(0, d.sink - dt * 2.5), d.mesh.scale.setScalar(d.sink), d.mesh.position.y -= dt * 2, d.sink <= 0 && (d.mesh.visible = !1);else if (d.body) {
      let b = d.body;
      d.mesh.position.copy(b.position), d.mesh.quaternion.copy(b.quaternion);
      let sp = b.velocity.length();
      if (sp > 3 && emit(b.position.x, b.position.y, b.position.z, {
        n: Math.min(4, sp / 4),
        speed: 0.5,
        life: 0.3,
        size: 3,
        grav: -1,
        drag: 3,
        spread: R * 1.1,
        pal: d.curveT > 0 ? PAL.fel : PAL.shadow.concat(PAL.arcane)
      }), b.position.y < -3 && (b.position.set(0, 6, -3), b.velocity.set(0, 0, 0), b.wakeUp()), d.state === 'rolling' && trapOn('foso') && !ghost(d) && b.position.y < 2.2 && zoneAt('pit', b.position.x, b.position.z)) {
        swallow(d);
        continue;
      }
      if (d.state === 'rolling') {
        // un dado recargado en otro o jalado por el imán puede no quedarse quieto nunca: tras unos segundos vale la cara de arriba
        d.rollT += dt;
        const forced = d.rollT > 12 || d.rollT > 7 && sp < 1.5;
        let still = forced || b.sleepState === CANNON.Body.SLEEPING || sp < 0.15 && b.angularVelocity.length() < 0.3;
        if (d.restT = still ? d.restT + dt : 0, d.restT > 0.4) {
          let {
            face: face,
            up: up
          } = topFace(d.mesh.quaternion);
          if (up < 0.93 && !forced) b.wakeUp(), b.applyImpulse(new CANNON.Vec3((Math.random() - 0.5) * 2, 3, (Math.random() - 0.5) * 2)), d.restT = 0;else {
            d.state = 'done', d.value = numbers[face];
            let fog = trapOn('niebla');
            fog ? sfx('settle', { n: 8 }) : celebrate(d);
            let dd = d;
            d.label = floatText(fog ? '?' : String(d.value), d.mesh.position, {
              life: 1 / 0,
              rise: 0,
              cls: 'dielabel',
              follow: () => dd.mesh.position.clone().add(new THREE.Vector3(0, 1.9, 0))
            }), checkAllDone();
          }
        }
      }
    }
  }
  for (let z of zones) z.type === 'rune' && (z.mesh.rotation.z = t * 0.4, z.mesh.scale.setScalar(1 + Math.sin(t * 3) * 0.04));
  updateFlasks(dt, t);
  let A = bossAnim;
  A.flash = Math.max(0, A.flash - dt), A.shake = Math.max(0, A.shake - dt * 1.5), A.lunge = Math.max(0, A.lunge - dt * 1.4), A.rise = Math.max(0, A.rise - dt * 0.9), A.dying > 0 && (A.dying = Math.min(1, A.dying + dt * 0.55));
  A.pain = Math.max(0, A.pain - dt * 2.4); A.roar = Math.max(0, A.roar - dt * 1.1);
  A.rage += ((A.furious ? 1 : 0) - A.rage) * Math.min(1, dt * 2);
  const seen = held || dice.find(d => d.state === 'rolling');
  A.look = seen ? seen.mesh.position : null;
  idleT = state === 'play' && !seen && !overlayOpen ? idleT + dt : 0;
  A.bored += ((idleT > 7 ? 1 : 0) - A.bored) * Math.min(1, dt * 2);
  if (A.furious && fight && state !== 'dying' && Math.random() < dt * 14) { const h = bossFocus(); emit(h.x + (Math.random() - 0.5) * 6, h.y - 2 + Math.random() * 3, h.z, { n: 1, speed: 0.4, vy: 3.4, life: 1, size: 3, grav: -2, drag: 0.6, pal: PAL.ember }); }
  let slamY = 0;
  if (A.slamT >= 0 && (A.slamT += dt / 0.55, slamY = A.slamT < 0.65 ? A.slamT / 0.65 * 2.2 : 2.2 * (1 - (A.slamT - 0.65) / 0.35), A.slamT >= 1 && (A.slamT = -1, slamY = 0, camShake = 0.9, sfx('slam'), bossM.hands.forEach(h => emit(h.userData.base.x, RIM, h.userData.base.z + 0.8, {
    n: 40,
    speed: 7,
    life: 0.6,
    size: 3,
    grav: 14,
    drag: 2,
    pal: PAL.stone.concat(PAL.ember),
    upBias: 1.3
  })), A.onSlam))) {
    let f = A.onSlam;
    A.onSlam = null, f();
  }
  A.slamY = slamY, bossM.root.visible = !!(run && fight) && A.dying < 1, bossM.root.position.x = (Math.random() - 0.5) * A.shake * 0.8 + (A.dying ? (Math.random() - 0.5) * 0.6 : 0), bossM.root.visible && bossM.update(dt, t, A), tierSize(), bossM.root.visible && frameBoss(bossM), updateHazards(dt, t), updateShelf(dt, t), inShop() && updateShop(dt, t), state === 'title' && demoTick(dt), camShake = Math.max(0, camShake - dt * 2.2);
  let cs = camShake * [0, 0.5, 1][opt().shake];
  camera.position.copy(camBase), camera.lookAt(TARGET), camera.position.add(new THREE.Vector3((Math.random() - 0.5) * cs, (Math.random() - 0.5) * cs, 0)), updateParticles(dt), updateFloats(dt), renderer.setRenderTarget(rt), updateSmoke(dt), renderer.render(bgScene, bgCam), renderer.autoClear = !1, inShop() ? renderer.render(shopScene, shopCam) : renderer.render(scene, camera), renderer.render(shelfScene, shelfCam), renderer.autoClear = !0, renderer.setRenderTarget(null), renderer.render(postScene, postCam), requestAnimationFrame(frame);
}
// Los temporizadores del combate se congelan junto con la simulación.
const gameTimers = new Set();
let halted = false;
let pauseView = '';
let focusBefore = null;
function armTimer(slot) {
  slot.started = performance.now();
  slot.handle = setTimeout(() => {
    gameTimers.delete(slot);
    slot.run();
  }, slot.ms);
}
function gameDelay(run, ms) {
  const slot = {
    run,
    ms
  };
  gameTimers.add(slot);
  if (!halted) armTimer(slot);
  return slot;
}
function freezeGame() {
  halted = true;
  for (const slot of gameTimers) {
    clearTimeout(slot.handle);
    slot.ms = Math.max(0, slot.ms - performance.now() + slot.started);
  }
  if (held) {
    held.state = 'idle';
    held = null;
    pid = null;
    samples = [];
  }
  document.body.classList.add('hold');
  muffle(true);
}
function thawGame() {
  halted = false;
  last = performance.now();
  for (const slot of gameTimers) armTimer(slot);
  document.body.classList.remove('hold');
  muffle(false);
}
const pauseSheet = $('interlude');
const util = $('tools');
const speaker = $('audioToggle');
function syncControls() {
  speaker.dataset.quiet = opt().mute ? 'yes' : 'no';
  speaker.setAttribute('aria-label', opt().mute ? 'Activar sonido' : 'Silenciar');
  speaker.title = speaker.getAttribute('aria-label');
  $('expand').hidden = !document.fullscreenEnabled;
  $('expand').title = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
  $('expand').setAttribute('aria-label', $('expand').title);
  $('expand').classList.toggle('expanded', !!document.fullscreenElement);
}
function toggleSound() {
  opt().mute = opt().mute ? 0 : 1;
  applyVolume();
  saveProf();
  syncControls();
  sfx('ui');
}
async function toggleScreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();else await document.documentElement.requestFullscreen();
  } catch {
    toast('Pantalla completa no disponible');
  }
}
function closePause(discard = false) {
  if (!halted) return;
  if (discard) {
    for (const slot of gameTimers) clearTimeout(slot.handle);
    gameTimers.clear();
  }
  pauseSheet.close();
  thawGame();
  pauseView = '';
  if (!discard && focusBefore?.isConnected) focusBefore.focus({
    preventScroll: true
  });
}
function bossRule() {
  if (!fight || !run || inShop() || state === 'path') return '';
  const own = guardRule(), c = fight.curse;
  return c ? `<b>${CURSES[c].name}.</b> ${c === 'silencio' && fight.mute ? `${ITEM[fight.mute].name} no funciona.` : CURSES[c].desc}${own ? ' ' + own : ''}` : own;
}
function guardRule() {
  const key = fight.B.traps[0];
  if (!abyssRoster.some(a => a[3] === key) || !trapOn(key)) return '';
  if (key === 'penumbra') return 'Sombra ' + ((tirMax() - fight.tiradas) % 2 ? 'derecha' : 'izquierda') + ' · Daño a la mitad';
  if (key === 'compas') return (tirMax() - fight.tiradas) % 2 ? 'Toca una pared para evitar el castigo.' : 'Compás inactivo en esta tirada.';
  return TRAPS[key].desc;
}
function openPause(view = 'pause') {
  if (!halted) {
    if (!run || state === 'end' || state === 'title' || overlayOpen) return;
    focusBefore = document.activeElement;
    freezeGame();
    pauseSheet.showModal();
  }
  pauseView = view;
  const btn = (key, label, cls = '') => `<button class="${cls}" data-cmd="${key}">${label}</button>`;
  const back = btn('pause', 'Volver');
  const restart = view === 'restart';
  if (view === 'pause') {
    pauseSheet.innerHTML = `<h2>Pausa</h2><p>${inShop() ? 'El mercader' : fight.B.name + ' · ' + TIERS[fight.k].name + ' del piso ' + run.floor}</p>
   ${btn('resume', 'Continuar', 'primary')}
   <div class="pair">${btn('guide', 'Cómo jugar')}${btn('settings', 'Ajustes')}</div>
   ${btn('restart', 'Reiniciar partida')}${btn('exit', 'Salir al menú', 'danger')}`;
  } else if (view === 'settings') {
    pauseSheet.innerHTML = `<h2>Ajustes</h2>
   ${VOLS.map(([k, n]) => `<label for="${k}">${n} <b id="${k}v">${opt()[k]}</b></label><input id="${k}" type="range" min="0" max="100" step="5" value="${opt()[k]}">`).join('')}
   ${btn('mute', opt().mute ? 'Activar sonido' : 'Silenciar')}
   ${btn('vib', 'Vibración · ' + ['No', 'Sí'][opt().vib])}
   ${btn('speed', 'Velocidad · ' + ['Lenta', 'Normal', 'Rápida', 'Turbo'][opt().speed])}
   ${btn('shake', 'Sacudida · ' + ['No', 'Poca', 'Mucha'][opt().shake])}
   ${document.fullscreenEnabled ? btn('fullscreen', document.fullscreenElement ? 'Usar ventana' : 'Pantalla completa') : ''}
   ${back}`;
    bindVols();
  } else if (view === 'guide') {
    pauseSheet.innerHTML = `<h2>Cómo jugar</h2><div class="manual"><p>Desliza cada dado hacia arriba o pulsa Lanzar para tirar todos. Gira el dedo en círculos antes de soltar para dar efecto.</p>
  <p>${tinta('Usa las runas para multiplicar el daño. Un 1 es una pifia. Un par da x1.5, un trío x3 y una escalera suma 15.')}</p>
  <p>Cada jefe suelta una poción. Arrástrala desde el lado de tus dados y suéltala sobre la mesa antes de lanzar: importa dónde cae. Solo una por tirada.</p>
  <p>Los libros raros de la tienda encantan un dado. Sacar el libro cuesta más que romper el encantamiento, y un libro ya usado no se puede vender.</p>
  <p>Cada piso tiene tres peleas: Guardia, Campeón y Jefe. El Campeón siempre trae una maldición que cambia una regla. Puedes saltarte a los dos primeros por un premio, pero el jefe se vuelve más fuerte. La tienda abre después del Campeón y del Jefe.</p>
  <p>Si agotas las tiradas, tu rival te quita un corazón. Toca las reliquias del estante para consultar sus efectos.</p>
  ${!inShop() && fight.curse ? '<p><b>' + CURSES[fight.curse].name + '</b> ' + tinta(CURSES[fight.curse].desc) + '</p>' : ''}${!inShop() ? fight.traps.map(t => '<p><b>' + TRAPS[t].name + (trapOn(t) ? '' : ' (inactiva)') + '</b> ' + tinta(TRAPS[t].desc) + '</p>').join('') : '<p>Selecciona un objeto para inspeccionarlo. La campana renueva las ofertas.</p>'}
  <p class="keyhelp">P o Esc para pausar · M para sonido · F para pantalla completa · Espacio para lanzar</p></div>${back}`;
  } else {
    pauseSheet.innerHTML = `<h2>${restart ? '¿Reiniciar partida?' : '¿Salir al menú?'}</h2><p>${restart ? 'Perderás la partida actual. Tu colección y tus desbloqueos se conservan.' : 'Tu partida se queda guardada. Retómala con Continuar.'}</p>${btn('pause', 'Cancelar', 'primary')}${btn(restart ? 'again' : 'home', restart ? 'Reiniciar' : 'Salir al menú', 'danger')}`;
  }
  pauseSheet.scrollTop = 0;
  pauseSheet.querySelector('button')?.focus({
    preventScroll: true
  });
}
function leaveRun(restart) {
  const { diff, daily } = run;
  hideIntro(); bossAnim.furious = false;
  saveProf();
  closePause(true);
  if (box) box.slots.forEach(s => chestSlot.root.remove(s.holder));
  box = null;
  shopSel = null;
  $('toast').classList.remove('show');
  $('info').classList.remove('on');
  Object.assign(bossAnim, {
    dying: 0,
    flash: 0,
    lunge: 0,
    shake: 0,
    slamT: -1,
    onSlam: null,
    rise: 0,
    slamY: 0
  });
  $('floats').replaceChildren();
  camShake = 0;
  setFogDice(false);
  clearHazards();
  clearTable();
  leaveShop();
  fight = null;
  for (const die of dice) {
    die.state = die.i < 3 ? 'idle' : 'off';
    die.mesh.visible = die.i < 3;
    die.curveT = 0;
    die.charged = false;
  }
  N = 3;
  if (restart) {
    newRun(diff, daily);
    pickScreen();
  } else titleScreen();
}
function toolAction(cmd) {
  switch (cmd) {
    case 'resume':
      closePause();
      break;
    case 'home':
    case 'again':
      leaveRun(cmd === 'again');
      break;
    case 'mute':
      toggleSound();
      if (halted) openPause('settings');
      break;
    case 'fullscreen':
      toggleScreen();
      break;
    case 'vib':
    case 'shake':
    case 'speed':
      opt()[cmd] = (opt()[cmd] + 1) % { vib: 2, shake: 3, speed: 4 }[cmd];
      saveProf();
      openPause('settings');
      break;
    default:
      openPause(cmd);
  }
}
for (const el of [util, pauseSheet]) el.addEventListener('click', e => {
  const btn = e.target.closest('button[data-cmd]');
  if (btn) toolAction(btn.dataset.cmd);
});
pauseSheet.addEventListener('cancel', e => {
  e.preventDefault();
  pauseView === 'pause' ? closePause() : openPause();
});
document.addEventListener('fullscreenchange', () => {
  syncControls();
  if (halted && pauseView === 'settings') openPause('settings');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !halted && run && !overlayOpen) openPause();
});
document.addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.altKey || e.ctrlKey || e.target.tagName === 'INPUT') return;
  const key = e.key.toLowerCase();
  if (key === 'm') return toolAction('mute');
  if (key === 'f' && document.fullscreenEnabled) return toolAction('fullscreen');
  if (key === 'p' || key === 'escape') {
    if (halted && key === 'escape') return;
    e.preventDefault();
    if (halted) closePause();else if (overlayOpen && state !== 'title' && $('ov').querySelector('[data-act=close]')) hideOverlay();else openPause();
    return;
  }
  if (!halted && !overlayOpen && key === ' ' && state === 'play' && !held && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    $('all').click();
  }
});
// quien ya traía progreso no recibe una lluvia de avisos
for (const f of FEATS) if (unlocked(f)) prof.told[f.id] = 1;
syncControls();
requestAnimationFrame(frame);
titleScreen();

/* ---------- portada: es el mismo logo del menú, más cerca; al tocar se hace para atrás y se acomoda ---------- */
document.querySelector('link[rel=icon]').href = dieIcon();
// el dado del logo se rueda con el dedo; al soltarlo sigue con inercia y vuelve a su giro
{
  let on = null;
  document.addEventListener('pointerdown', e => {
    const c = document.querySelector('canvas.spin');
    if (on || e.target !== c) return;
    e.stopPropagation(); e.preventDefault();
    on = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, far: 0 };
    spinHand.grab(); sfx('grab'); buzz(8);
  }, true);
  document.addEventListener('pointermove', e => {
    if (!on || e.pointerId !== on.id) return;
    const c = document.querySelector('canvas.spin'), dx = e.clientX - on.x, dy = e.clientY - on.y, dt = Math.max(0.004, (e.timeStamp - on.t) / 1000);
    on.far += Math.hypot(dx, dy); on.x = e.clientX; on.y = e.clientY; on.t = e.timeStamp;
    if (c) spinHand.move(c, dx, dy, dt);
  }, true);
  const end = e => {
    if (!on || e.pointerId !== on.id) return;
    const speed = spinHand.release(e.timeStamp - on.t > 90), tap = on.far < 8; on = null;
    if (speed > 5) { sfx('whoosh'); buzz(10); }
    if (tap && e.type === 'pointerup' && document.body.classList.contains('intro')) $('splash').click();       // un toque simple también abre
  };
  document.addEventListener('pointerup', end, true); document.addEventListener('pointercancel', end, true);
}
{
  const sp = $('splash'), cls = document.body.classList;
  const go = e => {
    if (sp.classList.contains('open')) return;
    e?.preventDefault();
    ensureAudio(); sp.classList.add('open'); cls.remove('intro'); cls.add('settle'); sfx('logo'); buzz(12);
    setTimeout(() => { sp.remove(); cls.remove('settle'); tune(); }, 950);
  };
  sp.addEventListener('click', go);
  addEventListener('keydown', go, { once: true });
}

// acceso para pruebas
if (!__PROD__) window.__game = {   // panel de pruebas: no existe en la versión web
  get state() { return state; }, get run() { return run; }, get fight() { return fight; }, dice, zones: () => zones,
  slotScreen: i => screenOf(dice[i].mesh.position), shelf: () => shelfBox, shopSlots, shopTap, itemScreen: k => camOf(itemPos(shopSlots[k]), shopCam), potionScreen: () => camOf(itemPos(potionSlot), shopCam), startFight, openShop, rebuildFams, setHp: v => { fight.hp = v; updateHud(); },
  TIERS, CURSES, path: pathScreen, damage: () => computeDamage().total, foes: f => foesFor(f),
  fightBoss: (id, f, k = 2, curse = null, traps = null) => { if (k === 2) run.order[f - 1] = id; run.floor = f; run.step = k; run.rage = 0; run.foes = null; const l = foesFor(f); Object.assign(l[k], { id, curse }, k < 2 || traps ? { traps: traps || BOSSES.find(b => b.id === id).traps.slice() } : 0); leaveShop(); hideOverlay(); startFight(); },
  give: id => { run.fams.push(id); afterFams(); }, get prof() { return prof; }, chestScreen: () => camOf(itemPos(chestSlot), shopCam),
  hand: spinHand, icon: relicIcon, relicIds: RELIC_IDS, boxScreen: k => camOf(itemPos(box.slots[k]), shopCam), box: () => box && { ids: box.ids, open: box.open }, ITEMS, BREWS, TOMES, flasks, flaskScreen: k => screenOf(flasks[k].mesh.position), tableScreen: (x, z) => screenOf(new THREE.Vector3(x, 0, z)), setTome: id => { setTome(id); renderTags(); }, tomeScreen: () => camOf(itemPos(tomeSlot), shopCam), diceScreen: () => diceScreen(), iconOf: (kind, id, S = 96) => iconOf((kind === 'flask' ? buildFlask : buildTome)(id).group, S, [0.15, 0.3, 0], 0.55), hud: updateHud, mod: modOf, audio: audioInfo, tune, celebrate, sfx, roar, moment, BOSSES, victory, gameOver, load: loadRun
};
