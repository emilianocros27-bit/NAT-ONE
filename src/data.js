/* Arte pixel por código + datos del juego (reliquias, jefes, trampas). */

const OUT = '#0d0a14';
const rgbCache = {};
function rgb(hex) {
  if (!rgbCache[hex]) {
    const n = parseInt(hex.slice(1), 16);
    rgbCache[hex] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  return rgbCache[hex];
}

/* Dibuja en un búfer de pixeles con primitivas simples y añade contorno oscuro de 1px. */
export function pixelArt(w, h, draw, outline = OUT) {
  let buf = new Array(w * h).fill(null);
  const set = (x, y, c) => {
    x = Math.floor(x); y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < w && y < h) buf[y * w + x] = c;
  };
  const edge = (ax, ay, bx, by, px, py) => (bx - ax) * (py - ay) - (by - ay) * (px - ax);
  const P = {
    w, h,
    px: set,
    rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) set(x + i, y + j, c); },
    ell(cx, cy, rx, ry, c) {
      for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++)
        for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
          const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1) set(x, y, c);
        }
    },
    tri(x1, y1, x2, y2, x3, y3, c) {
      for (let y = Math.floor(Math.min(y1, y2, y3)); y <= Math.ceil(Math.max(y1, y2, y3)); y++)
        for (let x = Math.floor(Math.min(x1, x2, x3)); x <= Math.ceil(Math.max(x1, x2, x3)); x++) {
          const px = x + 0.5, py = y + 0.5;
          const a = edge(x1, y1, x2, y2, px, py), b = edge(x2, y2, x3, y3, px, py), d = edge(x3, y3, x1, y1, px, py);
          if ((a >= 0 && b >= 0 && d >= 0) || (a <= 0 && b <= 0 && d <= 0)) set(x, y, c);
        }
    },
    line(x0, y0, x1, y1, c, t = 1) {
      const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1;
      for (let i = 0; i <= n; i++) {
        const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
        for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) set(x + a, y + b, c);
      }
    },
    // bola sombreada: sombra, color base desplazado y brillo
    ball(cx, cy, rx, ry, base, dark, light) {
      P.ell(cx, cy, rx, ry, dark);
      P.ell(cx - rx * 0.12, cy - ry * 0.14, rx * 0.86, ry * 0.84, base);
      if (light) P.ell(cx - rx * 0.38, cy - ry * 0.42, rx * 0.28, ry * 0.22, light);
    }
  };
  draw(P);
  if (outline) {
    const o = buf.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (buf[i]) continue;
      if ((x > 0 && buf[i - 1]) || (x < w - 1 && buf[i + 1]) || (y > 0 && buf[i - w]) || (y < h - 1 && buf[i + w])) o[i] = outline;
    }
    buf = o;
  }
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d'), img = g.createImageData(w, h);
  buf.forEach((col, i) => {
    if (!col) return;
    const [r, gg, b] = rgb(col);
    img.data.set([r, gg, b, 255], i * 4);
  });
  g.putImageData(img, 0, 0);
  return c;
}

/* ---------------- trampas (board: ponen algo en la mesa y pueden salir como trampa extra en pisos altos) ---------------- */
export const TRAPS = {
  pinchos:  { name: 'Pinchos',  board: 1, desc: 'Un dado que caiga en una casilla de pinchos se anula.' },
  puno:     { name: 'Puño',     board: 1, desc: 'El jefe golpea la mesa cuando el primer dado cae, y los dados saltan.' },
  espejo:   { name: 'Espejo',   desc: 'Los números se invierten: un 20 vale 1 y un 1 vale 20.' },
  niebla:   { name: 'Niebla',   desc: 'No ves los números de los dados hasta que termina la tirada.' },
  iman:     { name: 'Imán',     board: 1, desc: 'Un imán jala los dados hacia una esquina mientras ruedan.' },
  foso:     { name: 'Foso',     board: 1, desc: 'El dado que pase por el foso cae y se pierde.' },
  telarana: { name: 'Telaraña', board: 1, desc: 'Las telarañas frenan los dados en seco. Un dado atrapado hace la mitad.' },
  hielo:    { name: 'Hielo',    board: 1, desc: 'Sobre el hielo los dados resbalan sin frenar.' },
  lava:     { name: 'Lava',     board: 1, desc: 'Un dado que se detenga en la lava se quema: su número baja a la mitad.' },
  hongos:   { name: 'Hongos',   board: 1, desc: 'Hongos saltarines que rebotan los dados con fuerza.' },
  muros:    { name: 'Muros',    board: 1, desc: 'Muros de hueso que estorban en la mesa.' },
  bombas:   { name: 'Bombas',   board: 1, desc: 'Si un dado toca una bomba, explota y lanza a todos los dados cercanos.' },
  portales: { name: 'Portales', board: 1, desc: 'Un dado que cae en un portal sale por el otro.' },
  pendulo:  { name: 'Péndulo',  board: 1, desc: 'Un hacha gigante cruza la mesa de lado a lado y golpea a los dados.' },
  tentaculo:{ name: 'Tentáculos', board: 1, desc: 'Tentáculos salen de la mesa y barren a los dados.' },
  viento:   { name: 'Viento',   board: 1, desc: 'Una ráfaga empuja los dados hacia un lado mientras ruedan.' },
  inclina:  { name: 'Mesa inclinada', board: 1, desc: 'El jefe levanta un lado de la mesa y los dados resbalan hacia el otro.' },
  robo:     { name: 'Robo',     desc: 'El jefe se roba tu dado más alto en cada tirada.' }
};

/* ---------------- jefes (modelos 3D en models.js, mismo id) ----------------
   piso: en qué pisos puede salir · final: solo sale en el piso 8 · hp: multiplicador de vida */
export const BOSSES = [
  { id: 'goblin',     name: 'Rey Goblin',          piso: [1, 3], traps: ['pinchos'] },
  { id: 'arana',      name: 'Araña Reina',         piso: [1, 3], traps: ['telarana'] },
  { id: 'miconido',   name: 'Micónido Rey',        piso: [1, 4], traps: ['hongos'] },
  { id: 'ogro',       name: 'Ogro de las Cavernas', piso: [2, 4], traps: ['puno'] },
  { id: 'harpia',     name: 'Harpía de la Tormenta', piso: [2, 5], traps: ['viento'] },
  { id: 'kobold',     name: 'Kobold Artificiero',  piso: [2, 5], traps: ['bombas'] },
  { id: 'bruja',      name: 'Bruja del Pantano',   piso: [3, 5], traps: ['espejo', 'foso'] },
  { id: 'reina',      name: 'Reina de Hielo',      piso: [3, 6], traps: ['hielo'] },
  { id: 'mimico',     name: 'Mímico',              piso: [3, 6], traps: ['robo', 'pinchos'], hp: 0.9 },
  { id: 'liche',      name: 'Liche Velado',        piso: [4, 6], traps: ['niebla', 'muros'] },
  { id: 'nigromante', name: 'Nigromante',          piso: [4, 7], traps: ['muros', 'telarana'] },
  { id: 'titan',      name: 'Titán de Piedra',     piso: [4, 7], traps: ['inclina'], hp: 1.1 },
  { id: 'hierro',     name: 'Señor del Hierro',    piso: [5, 7], traps: ['iman'] },
  { id: 'verdugo',    name: 'Verdugo',             piso: [5, 7], traps: ['pendulo'] },
  { id: 'vacio',      name: 'Ojo del Vacío',       piso: [5, 7], traps: ['portales'] },
  { id: 'dragon',     name: 'Dragón Rojo Antiguo', final: 1, traps: ['foso', 'lava'] },
  { id: 'kraken',     name: 'Kraken del Abismo',   final: 1, traps: ['tentaculo', 'foso'] },
  { id: 'demonio',    name: 'Diablo de Lava',      final: 1, traps: ['lava', 'bombas'] }
];
export const FLOORS = 8;
export const FLOOR_HP = [40, 85, 140, 210, 300, 400, 520, 680];

/* ---------------- dificultades (los efectos se suman) ---------------- */
export const DIFFS = [
  { id: 1, name: 'Vela blanca',  color: '#f4efe6', desc: 'La partida base.' },
  { id: 2, name: 'Vela roja',    color: '#e0443a', desc: 'Los jefes tienen +20% de vida.' },
  { id: 3, name: 'Vela verde',   color: '#36a25c', desc: 'El botín de cada jefe da 2 óbolos menos.' },
  { id: 4, name: 'Vela negra',   color: '#3a3446', desc: 'Cada jefe trae 1 trampa extra.' },
  { id: 5, name: 'Vela azul',    color: '#2f7fd8', desc: 'Empiezas con 1 corazón menos.' },
  { id: 6, name: 'Vela morada',  color: '#8a4ad0', desc: 'La vida de los jefes crece más rápido (+35% más).' },
  { id: 7, name: 'Vela naranja', color: '#e3802a', desc: 'Todo en la tienda cuesta 1 óbolo más.' },
  { id: 8, name: 'Vela dorada',  color: '#e3a020', desc: 'Los jefes recuperan 10% de vida al atacarte.' }
];

/* ---------------- aspectos de los dados ---------------- */
export const SKINS = [
  { id: 'hueso',     name: 'Hueso',     bg: '#f2f0ea', fg: '#141018' },
  { id: 'rubi',      name: 'Rubí',      bg: '#c8283a', fg: '#fff4e8' },
  { id: 'zafiro',    name: 'Zafiro',    bg: '#2a62c8', fg: '#f0f4ff' },
  { id: 'ambar',     name: 'Ámbar',     bg: '#f0b828', fg: '#2a1406' },
  { id: 'jade',      name: 'Jade',      bg: '#2a9a5a', fg: '#eafff0', un: ['wins', 1, 'Gana una partida.'] },
  { id: 'amatista',  name: 'Amatista',  bg: '#7a3ac8', fg: '#f4e8ff', un: ['boxes', 3, 'Abre 3 cajas del mercader.'] },
  { id: 'obsidiana', name: 'Obsidiana', bg: '#1e1a26', fg: '#ffd23f', seam: '#a87a1e', un: ['bosses', 18, 'Derrota a 18 jefes distintos.'] },
  { id: 'oro',       name: 'Oro',       bg: '#e8b830', fg: '#7a1010', seam: '#8a1c14', un: ['win_d8', 1, 'Gana en la Vela dorada.'] }
];

const portalArt = (c1, c2) => pixelArt(32, 32, P => {
  P.ell(16, 16, 15.5, 15.5, c2); P.ell(16, 16, 13, 13, '#140a24');
  for (let k = 0; k < 40; k++) { const a = k * 0.45, r = 2 + k * 0.28; P.rect(16 + Math.cos(a) * r, 16 + Math.sin(a) * r, 2, 2, k % 2 ? c1 : c2); }
}, null);

/* casillas de la mesa (32x32) */
export const tileArt = {
  rune: () => pixelArt(32, 32, P => {
    P.ell(16, 16, 15, 15, '#8a4fd0'); P.ell(16, 16, 13, 13, null); P.ell(16, 16, 12, 12, '#5b2a86'); P.ell(16, 16, 10.5, 10.5, null);
    P.line(16, 6, 16, 26, '#a070ff', 2); P.line(9, 12, 23, 20, '#a070ff', 2); P.line(9, 20, 23, 12, '#a070ff', 2);
    for (const [x, y] of [[16, 1], [16, 30], [1, 16], [30, 16]]) P.rect(x - 1, y - 1, 2, 2, '#e0c0ff');
  }, null),
  spikes: () => pixelArt(32, 32, P => {
    P.rect(0, 0, 32, 32, '#2a2430'); P.rect(1, 1, 30, 30, '#3a3440');
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
      const cx = 6 + x * 10, cy = 6 + y * 10;
      P.tri(cx - 4, cy + 4, cx + 4, cy + 4, cx, cy - 5, '#8a8494');
      P.tri(cx, cy + 4, cx + 4, cy + 4, cx, cy - 5, '#5a5464');
      P.px(cx, cy - 4, '#d8d0e0');
    }
    P.px(4, 26, '#7a1a18'); P.px(5, 26, '#7a1a18'); P.px(25, 14, '#7a1a18');
  }, null),
  web: () => pixelArt(32, 32, P => {
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; P.line(16, 16, 16 + Math.cos(a) * 15, 16 + Math.sin(a) * 15, '#d8d8e8'); }
    for (const r of [4, 8, 12]) for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2, b = (k + 1) / 8 * Math.PI * 2;
      P.line(16 + Math.cos(a) * r, 16 + Math.sin(a) * r, 16 + Math.cos(b) * r, 16 + Math.sin(b) * r, '#b8b8c8');
    }
  }, null),
  ice: () => pixelArt(32, 32, P => {
    P.ell(16, 16, 15.5, 15.5, '#a8d8f0'); P.ell(15, 15, 12, 12, '#c8ecff');
    P.line(6, 10, 16, 16, '#ffffff'); P.line(16, 16, 26, 12, '#ffffff'); P.line(16, 16, 14, 28, '#80b8e0'); P.line(16, 16, 22, 26, '#80b8e0');
    P.rect(9, 7, 2, 2, '#ffffff'); P.rect(22, 20, 2, 2, '#ffffff');
  }, null),
  lava: () => pixelArt(32, 32, P => {
    P.ell(16, 16, 15.5, 15.5, '#3a1008'); P.ell(16, 16, 13, 13, '#c83a10'); P.ell(15, 15, 9, 9, '#ff7a20'); P.ell(14, 14, 5, 4, '#ffd040');
    for (const [x, y] of [[8, 20], [22, 9], [20, 22]]) P.ell(x, y, 2, 2, '#ffd040');
    for (const [x, y] of [[5, 13], [25, 18], [13, 26]]) P.rect(x, y, 3, 2, '#3a1008');
  }, null),
  portalA: () => portalArt('#c070ff', '#5b2a86'),
  portalB: () => portalArt('#ffb040', '#8a3a10'),
  pit: () => pixelArt(32, 32, P => {
    P.ell(16, 16, 15.5, 15.5, '#3a2a1a'); P.ell(16, 16, 13.5, 13.5, '#2d1452');
    P.ell(16, 16, 11, 11, '#140a24'); P.ell(16, 16, 7, 7, '#050308');
  }, null)
};

export const heartArt = full => pixelArt(9, 8, P => {
  const c = full ? '#d0202a' : '#3a2a40', l = full ? '#ff6a6a' : '#4a3a50';
  P.rect(1, 0, 3, 1, c); P.rect(5, 0, 3, 1, c); P.rect(0, 1, 9, 3, c);
  P.rect(1, 4, 7, 1, c); P.rect(2, 5, 5, 1, c); P.rect(3, 6, 3, 1, c); P.px(4, 7, c);
  P.px(1, 1, l); P.px(2, 1, l);
}, null);
