// Prueba de humo: node test/smoke.mjs [parte]   (sin parte corre todas a la vez)
import { createRequire } from 'module'; import { spawn } from 'child_process'; import { mkdirSync } from 'fs'; import { fileURLToPath } from 'url'; import { dirname, join } from 'path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const part = process.argv[2], PARTS = [...Array.from({ length: 10 }, (_, k) => 'jefes' + k), 'guardado', 'reto', 'finales', 'pantallas', 'sonido', 'pociones', 'libros', 'alforja', 'pisos', 'maldiciones'];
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
  const shop = q => q.evaluate(() => JSON.stringify([__game.state, __game.run.gold, __game.run.foes, __game.shopSlots.map(s => [s.id, !!s.sold])]));
  const s = await shop(p); await shot(p, 'tienda'); await p.close(); p = await open(0, 0, ctx); await act(p, 'm-resume'); await p.waitForTimeout(400);
  ok(s === await shop(p), 'la tienda retomada no coincide: ' + s + ' / ' + await shop(p));
  await act(p, 'next'); await act(p, 'fight'); await p.waitForFunction(() => __game.state === 'play');
  await p.evaluate(() => { __game.run.hearts = 1; __game.fight.tiradas = 1; __game.setHp(9999); }); await roll(p);
  await p.waitForFunction(() => __game.state === 'end', null, { timeout: 25000 }); ok(!await p.evaluate(() => __game.load()), 'quedó guardada una partida terminada');
  await p.waitForTimeout(900); await shot(p, 'derrota');
}
if (part === 'pociones') {
  const p = await open(); await start(p);
  // lanza de verdad el primer frasco: arrastra desde la mano hasta un punto de la mesa (o al jefe)
  const toss = async (id, traps, to, foe = 'goblin') => {
    await p.evaluate(([id, traps, foe]) => { const g = __game; g.prof.opt.speed = 3; g.run.brews = [id, 'lluvia']; g.run.nextTraps = null; g.fightBoss(foe, 3); g.setHp(100); g.fight.maxHp = 100; if (traps) g.fight.traps = traps; }, [id, traps, foe]);
    await p.waitForTimeout(900);
    const [a, z] = await p.evaluate(to => { const g = __game, f = g.flaskScreen(0), q = g.zones().find(z => z.type === to), s = to === 'jefe' ? { x: innerWidth / 2, y: 300 } : q ? g.tableScreen(q.x, q.z) : g.tableScreen(...to); return [f, s]; }, to);
    await p.mouse.move(a.x, a.y); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(a.x + (z.x - a.x) * k / 8, a.y + (z.y - a.y) * k / 8); await p.waitForTimeout(160); await p.mouse.move(z.x, z.y); await p.waitForTimeout(130); await p.mouse.up();
    await p.waitForFunction(() => __game.run.brews.length === 1, null, { timeout: 6000 }).catch(() => errs.push(id + ': el frasco no se rompió'));
    await p.waitForTimeout(250); await shot(p, 'pocion-' + id);
    return p.evaluate(() => ({ hp: __game.fight.hp, fx: __game.fight.fx, traps: __game.fight.traps, frozen: __game.fight.frozen, stars: __game.fight.stars.length, pool: !!__game.fight.pool, runes: __game.zones().filter(z => z.type === 'rune').length, brews: __game.run.brews, state: __game.state }));
  };
  const turn = async () => { await roll(p); await p.waitForFunction(() => __game.state === 'play' && __game.fight.throws >= 1 || __game.state === 'end', null, { timeout: 25000 }).catch(() => errs.push('la tirada con poción no terminó')); };
  let r = await toss('lluvia', null, [0, 0]); ok(r.fx.lluvia, 'la lluvia no quedó activa'); await p.evaluate(() => __game.setHp(5000)); await turn(); ok(!await p.evaluate(() => __game.fight.fx.lluvia), 'la lluvia no se apagó');
  r = await toss('arena', null, [0, 0]); ok(r.fx.arena, 'la arena no quedó activa'); await p.evaluate(() => __game.setHp(5000)); await turn();
  r = await toss('acido', ['pinchos', 'robo'], [0, 0]); ok(r.traps.length === 1, 'el ácido no disolvió una trampa: ' + r.traps);
  r = await toss('veneno', null, 'jefe'); ok(r.hp === 88, 'el veneno dejó al jefe en ' + r.hp);
  r = await toss('hielo', null, [0, 0]); ok(r.frozen, 'el jefe no se congeló'); const h = await p.evaluate(() => { __game.setHp(5000); __game.fight.tiradas = 1; return __game.run.hearts; }); await turn(); ok(h === await p.evaluate(() => __game.run.hearts) && !await p.evaluate(() => __game.fight.frozen), 'el jefe congelado atacó');
  r = await toss('estrella', [], [0, -1]); ok(r.runes === 3 && r.stars === 1, 'la estrella no creó la runa');
  r = await toss('oro', [], [0, -1]); ok(r.pool, 'no hay charco de oro');
  await p.evaluate(() => { __game.run.brews = ['veneno']; __game.fightBoss('goblin', 2); __game.fight.maxHp = 100; __game.setHp(5); }); await p.waitForTimeout(700);
  const f = await p.evaluate(() => __game.flaskScreen(0)); await p.mouse.move(f.x, f.y); await p.mouse.down(); await p.mouse.move(195, 320, { steps: 8 }); await p.waitForTimeout(200); await p.mouse.up();
  await p.waitForFunction(() => __game.state === 'shop', null, { timeout: 20000 }).catch(() => errs.push('el veneno no remató al jefe'));
  await shot(p, 'botin'); const want = await p.evaluate(() => __game.run.loot[0]); await act(p, 'loot'); ok(await p.evaluate(w => __game.run.brews.join() === w && !__game.run.loot, want), 'no se guardó la poción elegida');
}
if (part === 'alforja') {
  // cerrar y volver: poción activa, charco, runa, botín sin elegir y libros; y una partida guardada antes de que existieran
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  let p = await open(0, 0, ctx); await start(p);
  await p.evaluate(() => { const g = __game; g.prof.opt.speed = 3; g.run.brews = ['oro', 'veneno']; g.run.ench = ['eco', null, 'brasa', null]; g.run.books = [{ id: 'iman', used: true }]; g.fightBoss('goblin', 3); g.give('dado_gemelo'); Object.assign(g.fight, { fx: { lluvia: 1, used: 1 }, stars: [{ x: 0, z: -2 }], pool: { x: 2, z: 0 }, frozen: 1 }); g.setHp(500); g.hud(); });
  const snap = q => q.evaluate(() => JSON.stringify([__game.state, __game.run.brews, __game.run.ench, __game.run.books, __game.run.loot, __game.state === 'play' ? [__game.fight.fx, __game.fight.stars, __game.fight.pool, __game.fight.frozen] : 0]));
  const again = async (what) => { const a = await snap(p); await p.close(); p = await open(0, 0, ctx); await act(p, 'm-resume'); await p.waitForTimeout(500); ok(a === await snap(p), what + ': ' + a + ' / ' + await snap(p)); };
  await again('pelea con pociones'); ok(await p.evaluate(() => ['gold', 'rune'].every(t => __game.zones().some(z => z.type === t))), 'faltan el charco o la runa al volver');
  await shot(p, 'alforja-pelea');
  await p.evaluate(() => { __game.fight.stars = []; __game.setHp(1); }); await roll(p); await p.waitForFunction(() => __game.state === 'shop', null, { timeout: 25000 });
  await again('tienda con botín'); ok(await p.evaluate(() => __game.run.loot.length === 2 && !!document.querySelector('[data-act=loot]')), 'el botín no volvió a salir');
  await act(p, 'lootskip'); ok(!await p.evaluate(() => __game.run.loot), 'no se pudo dejar el botín');
  await act(p, 'next'); await act(p, 'fight'); await p.waitForFunction(() => __game.state === 'play');
  await p.waitForTimeout(500); const old = await p.evaluate(() => { const s = JSON.parse(localStorage['nat-one-partida-v1']); for (const k of ['brews', 'ench', 'books', 'dry', 'loot']) delete s.run[k]; for (const k of ['fx', 'stars', 'pool', 'frozen']) delete s.fight[k]; return JSON.stringify(s); });
  await p.close(); p = await open(0, 0, ctx); await p.evaluate(v => { localStorage['nat-one-partida-v1'] = v; }, old); await p.close();
  p = await open(0, 0, ctx); await act(p, 'm-resume'); await p.waitForTimeout(400); await roll(p); await p.waitForFunction(() => __game.fight.throws >= 1 && __game.state !== 'resolve' || __game.state === 'shop', null, { timeout: 25000 }).catch(() => errs.push('una partida guardada vieja no se puede jugar'));
  // 4 dados y 3 frascos: nada se encima, en vertical y horizontal
  for (const [w, h] of [[390, 844], [360, 640], [844, 390], [1280, 720]]) {
    const q = await open(w, h); await start(q); await q.evaluate(() => { const g = __game; g.give('dado_gemelo'); g.run.brews = ['acido', 'hielo', 'oro']; g.run.ench = ['escarcha', 'iman', 'eco', 'codicia']; g.fightBoss('goblin', 3); g.hud(); }); await q.waitForTimeout(1800);
    await shot(q, `alforja-${w}`); const F = await q.evaluate(() => [0, 1, 2].map(k => __game.flaskScreen(k)));
    ok(F.every(f => f.x > 12 && f.x < w - 12 && f.y > 0 && f.y < h - 12), `frascos fuera de la pantalla ${w}: ` + JSON.stringify(F)); await q.close();
  }
}
if (part === 'pisos') {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  let p = await open(0, 0, ctx); await start(p);
  const S = () => p.evaluate(() => { const g = __game, r = g.run; return { st: g.state, f: r.floor, k: r.step, g: r.gold, h: r.hearts, rage: r.rage, foes: JSON.stringify(r.foes), tir: g.fight?.tiradas, brews: r.brews.length, books: r.books.length }; });
  const win = async to => { for (let n = 0; n < 8 && await p.evaluate(() => __game.state === 'play'); n++) { await p.evaluate(() => { __game.fight.traps = []; __game.fight.curse = null; __game.run.hearts = 3; __game.setHp(1); }); await roll(p); await p.waitForTimeout(400); await p.waitForFunction(() => ['shop', 'path', 'end'].includes(__game.state) || __game.state === 'play' && __game.dice.slice(0, 3).every(d => d.state === 'idle'), null, { timeout: 25000 }).catch(async () => errs.push('atorado: ' + await p.evaluate(() => JSON.stringify([__game.state, __game.fight.hp, __game.fight.k, __game.fight.fx, __game.dice.map(d => d.state)])))); } const st = await p.evaluate(() => __game.state); ok(st === to, `esperaba ${to} y hay ${st}`); };
  await p.evaluate(() => { __game.prof.opt.speed = 3; document.querySelector('[data-act=preview]')?.click(); }); await p.waitForTimeout(200); await act(p, 'pick'); await p.waitForTimeout(400);
  let s = await S(); ok(s.st === 'path' && s.f === 1 && s.k === 0, 'tras el regalo: ' + JSON.stringify(s)); await shot(p, 'piso-1');
  await p.close(); p = await open(0, 0, ctx); await act(p, 'm-resume'); await p.waitForTimeout(400); let q = await S(); ok(q.st === 'path' && q.foes === s.foes, 'el piso no se retomó igual');
  await p.evaluate(() => { __game.prof.opt.speed = 3; }); await act(p, 'fight'); await p.waitForTimeout(1500); await shot(p, 'guardia'); ok((await S()).tir >= 2, 'tiradas de la Guardia');
  let g0 = (await S()).g; await win('path'); s = await S(); ok(s.k === 1, 'no pasó al Campeón'); await p.waitForTimeout(300); await shot(p, 'piso-2');
  await act(p, 'fight'); await p.waitForTimeout(1500); await shot(p, 'campeon'); ok(await p.evaluate(() => !!__game.fight.curse), 'Campeón sin maldición');
  await win('shop'); await p.waitForTimeout(300); await shot(p, 'tienda-campeon'); ok(!await p.evaluate(() => __game.run.loot), 'el Campeón dio botín');
  await act(p, 'next'); await act(p, 'next'); s = await S(); ok(s.st === 'path' && s.k === 2, 'no llegó al Jefe'); await act(p, 'fight'); await p.waitForTimeout(1500); s = await S(); await shot(p, 'jefe'); ok(s.tir >= 5, 'el Jefe da ' + s.tir + ' tiradas');
  await win('shop'); ok(await p.evaluate(() => !!__game.run.loot), 'el Jefe no dio botín'); await act(p, 'lootskip'); await act(p, 'next'); s = await S(); ok(s.f === 2 && s.k === 0, 'no pasó de piso ' + JSON.stringify(s));
  // saltar a los dos: premio, y el jefe crece
  for (const [k, prize] of [[0, ['pocion', 'oro']], [1, ['libro', 'eco']]]) { await p.evaluate(([k, z]) => { if (!k) __game.run.brews = []; __game.run.foes.list[k].prize = z; __game.path(); }, [k, prize]); if (k) await shot(p, 'piso-salto'); await act(p, 'skip'); }
  s = await S(); ok(s.k === 2 && s.brews === 1 && s.books === 1 && Math.abs(s.rage - 0.55) < 1e-9, 'saltar: ' + JSON.stringify(s)); await shot(p, 'piso-ira');
  await act(p, 'fight'); ok(await p.evaluate(() => __game.fight.maxHp === Math.round(__game.TIERS[2].hp[1] * 1.55 * (__game.fight.B.hp || 1))), 'el jefe no creció con los saltos'); await win('shop'); ok(!(await S()).rage, 'la vida extra pasó al piso siguiente');
}
if (part === 'maldiciones') {
  // cada maldición en una tirada real
  const p = await open(); await start(p); await p.evaluate(() => { __game.prof.opt.speed = 3; });
  for (const c of await p.evaluate(() => Object.keys(__game.CURSES))) {
    const r0 = await p.evaluate(c => { const g = __game; g.run.fams = ['cuervo']; g.run.gold = 5; g.run.hearts = 3; g.run.brews = ['oro']; g.run.ench = ['escarcha', null, null, null]; g.fightBoss('goblin', 3, 1, c, []); g.fight.maxHp = 4000; g.setHp(3000); return { tir: g.fight.tiradas, mute: g.fight.mute }; }, c);
    ok(c !== 'prisa' || r0.tir === 2, 'prisa: ' + r0.tir); ok(c !== 'silencio' || r0.mute === 'cuervo', 'silencio no calló nada');
    await roll(p); await p.waitForFunction(() => __game.state === 'play' && __game.fight.throws === 1, null, { timeout: 25000 }).catch(() => errs.push(c + ': la tirada no terminó'));
    const r = await p.evaluate(() => ({ g: __game.run.gold, hp: __game.fight.hp })); ok(c !== 'peaje' || r.g === 4, 'peaje: ' + r.g); ok(c !== 'costra' || r.hp > 3000 - 200 + 100, 'costra: ' + r.hp);
  }
  for (const [w, h] of [[360, 640], [844, 390], [1280, 720]]) { const z = await open(w, h); await start(z); await z.evaluate(() => { __game.run.floor = 5; __game.run.step = 1; __game.run.rage = .2; __game.path(); }); await z.waitForTimeout(400); await shot(z, 'piso-' + w); const o = await over(z); ok(!o.length, `se sale en ${w}: ` + o); await z.close(); }
}
if (part === 'libros') {
  const p = await open(); await start(p);
  await p.evaluate(() => { __game.run.gold = 40; __game.run.loot = null; __game.fightBoss('goblin', 1); __game.openShop(0, 0); __game.setTome('brasa'); }); await p.waitForTimeout(700);
  const q = await p.evaluate(() => __game.tomeScreen()); await p.mouse.click(q.x, q.y); await p.waitForTimeout(300); await shot(p, 'libro'); await act(p, 'buytome');
  const S = () => p.evaluate(() => ({ g: __game.run.gold, e: __game.run.ench[0], b: __game.run.books }));
  let s = await S(); ok(s.g === 32 && s.b.length === 1, 'compra del libro: ' + JSON.stringify(s));
  await act(p, 'ench'); s = await S(); ok(s.e === 'brasa' && s.g === 32 && !s.b.length, 'encantar por primera vez: ' + JSON.stringify(s)); await shot(p, 'dados');
  await act(p, 'unench'); s = await S(); ok(!s.e && s.g === 27 && s.b[0]?.used, 'sacar el libro: ' + JSON.stringify(s));
  await act(p, 'ench'); s = await S(); ok(s.g === 26 && s.e === 'brasa', 'volver a encantar: ' + JSON.stringify(s));
  await act(p, 'unench'); await act(p, 'sellbook'); s = await S(); ok(s.g === 21 && !s.b.length, 'el libro usado se vendió por algo: ' + JSON.stringify(s));
  await p.evaluate(() => { __game.run.ench[0] = 'eco'; __game.diceScreen(); }); await act(p, 'burn'); s = await S(); ok(s.g === 20 && !s.e && !s.b.length, 'romper el encantamiento: ' + JSON.stringify(s));
  // dados encantados en una pelea con todas las trampas de la mesa
  for (const set of [['brasa', 'escarcha', 'iman'], ['espectro', 'eco', 'codicia']]) {
    await p.evaluate(set => { __game.prof.opt.speed = 3; __game.run.ench = [...set, null]; __game.run.nextTraps = ['foso', 'pinchos', 'lava', 'niebla', 'robo']; __game.run.hearts = 3; document.querySelector('[data-act=close]')?.click(); const n = __game.run.nextTraps; __game.fightBoss('bruja', 4); __game.fight.traps = n; __game.setHp(9000); }, set);
    for (let k = 1; k <= 2; k++) { await roll(p); await p.waitForFunction(k => __game.state === 'play' && __game.fight.throws === k, k, { timeout: 25000 }).catch(() => errs.push('tirada con ' + set)); }
    await shot(p, 'ench-' + set[0]);
  }
}
if (part === 'reto') {
  const seen = [];
  for (let k = 0; k < 2; k++) { const p = await open(); await act(p, 'm-daily'); const names = await p.evaluate(() => [...document.querySelectorAll('.foes span')].map(e => e.textContent).join()); await act(p, 'm-dstart'); await p.waitForFunction(() => __game.state === 'pick'); ok(names === await p.evaluate(() => __game.run.order.map(i => __game.BOSSES.find(b => b.id === i).name).join()), 'el reto anuncia otros jefes: ' + names); seen.push(await p.evaluate(() => JSON.stringify([__game.run.order, __game.shopSlots.map(s => s.id)]))); await p.close(); }
  ok(seen[0] === seen[1], 'el reto del día cambia entre jugadores: ' + seen.join(' / '));
}
if (part === 'finales') {
  const p = await open(); await start(p);
  await p.evaluate(() => { __game.prof.opt.speed = 3; __game.fightBoss('dragon', 8); __game.fight.traps = []; __game.setHp(1); }); await roll(p);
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
