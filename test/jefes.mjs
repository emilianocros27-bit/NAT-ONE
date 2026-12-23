// Galería de jefes en el juego real: node test/jefes.mjs salida.png [id,id…] [columnas] [ancho|alto]
import { createRequire } from 'module'; import { writeFileSync } from 'fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [,, out = 'test/shots/jefes.png', pick = '', cols = 8] = process.argv, W = 390, H = 844, LANES = 4;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], got = {};
const open = async () => {
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(`file://${process.cwd()}/index.html`); await p.click('#splash', { position: { x: 40, y: 300 } }); await p.waitForSelector('#splash', { state: 'detached' });
  await p.evaluate(() => document.querySelector('[data-act=m-play]').click()); await p.evaluate(() => document.querySelector('[data-act=m-start]').click()); await p.waitForFunction(() => __game.state === 'pick');
  await p.addStyleTag({ content: 'body>*:not(#c):not(:has(#c)),#intro,#toasts,.toast,#ui{visibility:hidden!important}' });
  return p;
};
const pages = await Promise.all(Array.from({ length: LANES }, open)); for (const p of pages) p.first = true;
const ids = pick && pick !== 'todos' ? pick.split(',') : await pages[0].evaluate(() => __game.BOSSES.map(b => b.id)), queue = ids.slice();
await Promise.all(pages.map(async p => { for (let id; id = queue.shift();) { await p.evaluate(id => { __game.fightBoss(id, 5); __game.run.fams.length = 0; }, id).catch(e => errs.push(id + ': ' + e.message.split('\n')[0])); await p.waitForTimeout(p.first ? 2600 : 1300); p.first = false; got[id] = (await p.screenshot({ clip: { x: 0, y: 130, width: W, height: 310 } })).toString('base64'); } }));
const s = await b.newPage({ viewport: { width: cols * 260, height: Math.ceil(ids.length / cols) * 224 } });
await s.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${cols},260px);font:13px sans-serif;color:#fff">${ids.map(i => `<div style="height:224px;overflow:hidden"><img style="width:260px;display:block" src="data:image/png;base64,${got[i]}">${i}</div>`).join('')}`);
writeFileSync(out, await s.screenshot()); console.log(ids.length + ' jefes', errs.length ? [...new Set(errs)] : 'sin errores'); await b.close();
