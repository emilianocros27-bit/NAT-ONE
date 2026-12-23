// Prueba de humo: node test/smoke.mjs [parte]   (sin parte corre todas a la vez)
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync } from 'fs'; import { fileURLToPath } from 'url'; import { dirname, join } from 'path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const part = process.argv[2], PARTS = [...Array.from({ length: 10 }, (_, k) => 'jefes' + k), 'guardado', 'reto', 'finales', 'pantallas', 'sonido'];
if (!part) {
  let bad = 0;
  const run = p => new Promise(r => spawn(process.execPath, [fileURLToPath(import.meta.url), p], { stdio: 'inherit' }).on('exit', c => { bad += c ? 1 : 0; r(); }));
  for (let k = 0; k < PARTS.length; k += 4) await Promise.all(PARTS.slice(k, k + 4).map(run));
  console.log(bad ? `${bad} partes con fallas` : 'Todo bien'); process.exit(bad ? 1 : 0);
}
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const { chromium } = pw;
mkdirSync(join(root, 'test/shots'), { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errs = [], ok = (c, m) => { if (!c) errs.push(m); };
const open = async (w = 390, h = 844, ctx) => {
  ctx ||= await b.newContext({ viewport: { width: w, height: h }, hasTouch: true });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + join(root, 'index.html')); await p.click('#splash', { position: { x: 40, y: 300 } }); await p.waitForSelector('#splash', { state: 'detached' });
  return p;
};
const act = (p, a) => p.evaluate(a => { const e = document.querySelector(`button[data-act="${a}"]`); if (!e) throw Error('falta el botón ' + a); e.click(); }, a);
const start = async p => { await act(p, 'm-play'); await act(p, 'm-start'); await p.waitForFunction(() => __game.state === 'pick'); };
const shot = (p, n) => p.screenshot({ path: join(root, `test/shots/s-${n}.png`) });
const roll = p => p.evaluate(() => document.querySelector('#all').click());
const over = p => p.evaluate(() => [...document.querySelectorAll('button,#bossbox,#lifebox,#goldbox,#sel,#shophead,#intro,.rail-readout')].filter(e => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility !== 'hidden' && (r.left < -2 || r.right > innerWidth + 2); }).map(e => e.id || e.textContent.slice(0, 20)));

if (part.startsWith('jefes')) {
  const p = await open(); await start(p);
  const ids = await p.evaluate(() => { __game.prof.opt.speed = 3; return __game.BOSSES.map(b => b.id); });
  ok(ids.length === 74, 'hay ' + ids.length + ' jefes');
  for (const id of ids.slice(+part[5] * 8, +part[5] * 8 + 8)) {
    await p.evaluate(id => { __game.fightBoss(id, 5); __game.setHp(5000); }, id);
    await roll(p);
    await p.waitForFunction(() => __game.state === 'play' && __game.fight.throws === 1 || __game.state === 'end', null, { timeout: 25000 }).catch(() => errs.push(id + ': la tirada no terminó'));
  }
}
if (part === 'guardado') {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  let p = await open(0, 0, ctx); await start(p);
  await p.evaluate(() => { __game.prof.opt.speed = 3; __game.give('cuervo'); __game.fightBoss('reina', 3); __game.setHp(900); });
  await roll(p); await p.waitForFunction(() => __game.state === 'play' && __game.fight.throws === 1, null, { timeout: 25000 });
  const snap = q => q.evaluate(() => JSON.stringify([__game.state, __game.run.floor, __game.run.gold, __game.run.hearts, __game.run.fams, __game.run.order, __game.fight?.hp, __game.fight?.tiradas, __game.fight?.B.id, __game.fight?.traps]));
  const a = await snap(p); await p.close(); p = await open(0, 0, ctx); await shot(p, 'continuar'); await act(p, 'm-resume'); await p.waitForTimeout(400);
  ok(a === await snap(p), 'la pelea retomada no coincide: ' + a + ' / ' + await snap(p));
  await p.evaluate(() => __game.setHp(1)); await roll(p); await p.waitForFunction(() => __game.state === 'shop', null, { timeout: 25000 });
  const shop = q => q.evaluate(() => JSON.stringify([__game.state, __game.run.gold, __game.run.nextTraps, __game.shopSlots.map(s => [s.id, !!s.sold])]));
  const s = await shop(p); await shot(p, 'tienda'); await p.close(); p = await open(0, 0, ctx); await act(p, 'm-resume'); await p.waitForTimeout(400);
  ok(s === await shop(p), 'la tienda retomada no coincide: ' + s + ' / ' + await shop(p));
  await act(p, 'next'); await p.waitForFunction(() => __game.state === 'play');
  await p.evaluate(() => { __game.run.hearts = 1; __game.fight.tiradas = 1; __game.setHp(9999); }); await roll(p);
  await p.waitForFunction(() => __game.state === 'end', null, { timeout: 25000 }); ok(!await p.evaluate(() => __game.load()), 'quedó guardada una partida terminada');
  await p.waitForTimeout(900); await shot(p, 'derrota');
}
if (part === 'reto') {
  const seen = [];
  for (let k = 0; k < 2; k++) { const p = await open(); await act(p, 'm-daily'); const names = await p.evaluate(() => [...document.querySelectorAll('.foes span')].map(e => e.textContent).join()); await act(p, 'm-dstart'); await p.waitForFunction(() => __game.state === 'pick'); ok(names === await p.evaluate(() => __game.run.order.map(i => __game.BOSSES.find(b => b.id === i).name).join()), 'el reto anuncia otros jefes: ' + names); seen.push(await p.evaluate(() => JSON.stringify([__game.run.order, __game.shopSlots.map(s => s.id)]))); await p.close(); }
  ok(seen[0] === seen[1], 'el reto del día cambia entre jugadores: ' + seen.join(' / '));
}
if (part === 'finales') {
  const p = await open(); await start(p);
  await p.evaluate(() => { __game.prof.opt.speed = 3; __game.fightBoss('dragon', 8); __game.setHp(1); }); await roll(p);
  await p.waitForFunction(() => __game.state === 'end', null, { timeout: 25000 }); await p.waitForTimeout(900); await shot(p, 'victoria');
  await act(p, 'endless'); await p.waitForFunction(() => __game.state !== 'end', null, { timeout: 9000 });
  await p.evaluate(() => { __game.fightBoss('goblin', 1); __game.moment(1); }); await p.waitForTimeout(350); await shot(p, 'nat1');
  await p.evaluate(() => __game.moment(20)); await p.waitForTimeout(350); await shot(p, 'nat20');
}
if (part === 'pantallas') for (const [w, h] of [[390, 844], [360, 640], [430, 932], [844, 390], [768, 1024], [1280, 720]]) {
  const p = await open(w, h), n = `${w}x${h}`;
  await shot(p, n + '-titulo'); for (const e of await over(p)) errs.push(n + ' título se sale: ' + e);
  await start(p); await p.waitForTimeout(300); for (const e of await over(p)) errs.push(n + ' tienda se sale: ' + e); await shot(p, n + '-tienda');
  await p.evaluate(() => { __game.give('gato'); __game.fightBoss('titan', 5); }); await p.waitForTimeout(500); for (const e of await over(p)) errs.push(n + ' pelea se sale: ' + e);
  await p.evaluate(() => { document.querySelector('#intro').className = ''; }); await p.waitForTimeout(400); await shot(p, n + '-pelea'); await p.context().close();
}
if (part === 'sonido') {
  const p = await open(); const out = {};
  for (const [n, fn] of [['title', () => {}], ['shop', () => { document.querySelector('[data-act=m-play]').click(); document.querySelector('[data-act=m-start]').click(); }], ['bosque', () => __game.fightBoss('goblin', 1)], ['bruma', () => __game.fightBoss('liche', 5)], ['final', () => __game.fightBoss('demonio', 8)]]) {
    await p.evaluate(fn); await p.waitForTimeout(2600);
    out[n] = await p.evaluate(async () => { const a = __game.audio(); let pk = 0, sum = 0, c = 0; const buf = new Float32Array(2048); for (let t = 0; t < 45; t++) { a.meter.getFloatTimeDomainData(buf); for (const v of buf) { pk = Math.max(pk, Math.abs(v)); sum += v * v; c++; } await new Promise(r => setTimeout(r, 60)); } return { theme: a.theme, pico: +pk.toFixed(2), rms: +Math.sqrt(sum / c).toFixed(3) }; });
    ok(out[n].rms > 0.004, 'silencio en ' + n); ok(out[n].pico < 0.99, 'satura en ' + n);
  }
  ok(out.shop.theme === 'shop', 'la tienda no cambia de tema'); ok(out.title.theme.startsWith('title'), 'el inicio no suena');
  // la música reacciona a la vida solo contra jefes
  const tn = h => p.evaluate(h => { __game.run.hearts = h; __game.tune(); return __game.audio().tension; }, h);
  await p.evaluate(() => __game.fightBoss('goblin', 1)); ok(await tn(3) === 0, 'tensión con la vida llena'); ok(await tn(1) === 2, 'sin tensión con un corazón');
  await p.waitForTimeout(3500); const v = await p.evaluate(() => { const a = __game.audio(); let k = 0; const b = new Float32Array(2048); a.meter.getFloatTimeDomainData(b); for (const x of b) k = Math.max(k, Math.abs(x)); return [k, a.pace]; });
  ok(v[0] < 0.99 && v[1] > 1.02 && v[1] <= 1.1, 'tensión: ' + v);
  const L = await p.evaluate(() => __game.audio().lens); for (const k in L) ok(L[k].join() === '64,16,16,16,16', 'compás mal contado en ' + k + ': ' + L[k]);
  console.log(JSON.stringify(out));
}
console.log(part, errs.length ? errs : 'bien'); await b.close(); process.exit(errs.length ? 1 : 0);
