// Capturas de todas las pantallas: node test/tour.mjs phone|desk grupo
import { createRequire } from 'module'; import { mkdirSync } from 'fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [,, dev = 'phone', group = 'menu', extra = ''] = process.argv;
mkdirSync('test/shots', { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: dev === 'phone' ? { width: 390, height: 844 } : { width: 1280, height: 720 }, hasTouch: dev === 'phone' });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
const S = n => p.screenshot({ path: `test/shots/${dev}-${n}.png` });
const W = ms => p.waitForTimeout(ms);
const act = a => p.evaluate(a => document.querySelector(`button[data-act="${a}"]`)?.click(), a);
await p.goto(`file://${process.cwd()}/index.html`); await W(1500); if (group === 'menu') await S('splash'); await p.click('#splash', { position: { x: 40, y: 300 } }); await W(1500);
const start = async () => { await act('m-play'); await W(200); await act('m-start'); await W(900); };
if (group === 'menu') {
  await S('title'); await act('m-play'); await W(300); await S('new'); await act('m-back');
  await act('m-opts'); await W(300); await S('opts'); await act('m-back'); await act('m-book'); await W(300); await S('book'); await act('m-back');
  await start(); await S('pick');
}
if (group === 'shop') {
  await start(); await p.evaluate(() => { __game.run.gold = 40; for (const i of ['cuervo', 'gato', 'dragoncito']) __game.give(i); __game.fightBoss('goblin', 1); }); await W(1500);
  await p.evaluate(() => { __game.setHp(1); document.querySelector('#all').click(); });
  await p.waitForFunction(() => __game.state === 'shop', null, { timeout: 40000 }); await W(900); await S('shop');
  const c = await p.evaluate(() => __game.chestScreen()); await p.mouse.click(c.x, c.y); await W(700); await S('chest');
  await act('box'); await p.waitForFunction(() => __game.box()?.open, null, { timeout: 15000 }); await W(700); await S('box');
}
if (group === 'boss') {
  await start();
  for (const id of extra.split(',')) { await p.evaluate(id => __game.fightBoss(id, 5), id); await W(700); await p.evaluate(() => { document.querySelector('#intro').className = ''; __game.run.fams.length = 0; }); await W(900); await S("b-" + id); }
}
if (group === 'fight') {
  await start(); await p.evaluate(() => { for (const i of ['cuervo', 'gato', 'golem', 'hongo', 'espada']) __game.give(i); __game.fightBoss('ogro', 3); }); await W(2500); await S('fight0');
  await p.evaluate(() => document.querySelector('#all').click()); await W(900); await S('fight1');
  await p.waitForFunction(() => __game.state === 'resolve', null, { timeout: 40000 }); await W(1500); await S('fight2'); await W(1500); await S('fight3');
}
console.log(dev, group, extra, errs.length ? errs : 'sin errores'); await b.close();
