# NAT ONE

Roguelike de dados 3D en pixel art. Lanzas tres d20 sobre una mesa, esquivas las trampas del jefe y compras reliquias entre pelea y pelea. Pensado primero para celular.

**Jugar:** abre `index.html`. Es un solo archivo y funciona sin internet.

## Desarrollo

```
npm install
npm run build     # genera index.html
npm run dev       # lo regenera al guardar
npm test          # 74 jefes, guardado, reto del día, finales, pantallas, sonido, pociones, libros, pisos y maldiciones
```

`npm test` necesita Playwright con Chromium.

| Archivo | Qué contiene |
|---|---|
| `src/game.js` | reglas, física, cámara, HUD, menús, guardado |
| `src/data.js` | jefes, trampas, vida y pago de cada pelea, maldiciones, dificultades, aspectos de dados |
| `src/items.js` | las 150 reliquias y sus efectos |
| `src/lore.js` | historias de los jefes, logros y consejos |
| `src/caves.js` | paleta y paisaje de la cueva de cada jefe |
| `src/relics.js` | los 150 modelos de las reliquias y las velas de dificultad |
| `src/sculpt.js` | herramientas de escultura: cuerpos, cráneos, ojos, alas, manos y texturas |
| `src/foes.js`, `src/foes2.js` | esculturas de los 24 jefes clásicos y de los 50 nuevos |
| `src/roster.js` | datos de los 50 jefes nuevos: pisos, trampas, voz, cueva e historia |
| `src/models.js` | modelos 3D y texturas, todo generado por código |
| `src/alchemy.js` | pociones y libros de encantamiento: textos, precios, modelos y piel de los dados encantados |
| `src/merchant.js` | modelo del mercader |
| `src/gear.js` | equipo animado de los jefes clásicos |
| `src/logo.js` | el dado y el nombre del logo |
| `src/audio.js` | música por capas, efectos y voces, todo sintetizado |
| `src/style.css`, `src/nat.css` | interfaz base; identidad NAT ONE y HUD de celular |

`node test/tour.mjs phone boss goblin,kraken` guarda capturas en `test/shots/`. `node test/jefes.mjs salida.png todos 10` arma una galería con todos los jefes.

## Créditos

Tipografía [m6x11plus](https://managore.itch.io/m6x11), de Daniel Linssen. Motor: [three.js](https://threejs.org) y [cannon-es](https://github.com/pmndrs/cannon-es).

## Versión web
`npm run build` genera `web/index.html` (sin panel de pruebas y con guardados firmados). Se sirve desde un Worker de Cloudflare (`nat-one`), que lo guarda en KV.
