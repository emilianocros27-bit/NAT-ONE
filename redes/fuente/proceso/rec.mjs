import { createRequire } from 'module'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const G='file:///home/user/nat-one/index.html';
const open=async(o)=>{const c=await b.newContext({viewport:{width:390,height:693},hasTouch:true,...o});const p=await c.newPage();p.on('pageerror',e=>console.log(e.message));await p.goto(G);await p.click('#splash',{position:{x:40,y:200}});await p.waitForSelector('#splash',{state:'detached'});return [c,p]};
const act=(p,a)=>p.evaluate(a=>document.querySelector(`[data-act=${a}]`).click(),a);
const start=async p=>{await act(p,'m-play');await act(p,'m-start');await p.waitForFunction(()=>__game.state==='pick')};
const fight=async(p,id,f)=>{await p.evaluate(([id,f])=>{for(const i of ['cuervo','gato','golem','hongo','espada'])__game.give(i);__game.fightBoss(id,f);__game.setHp(900)},[id,f])};
await Promise.all([(async()=>{ // video de una tirada
  const [c,p]=await open({recordVideo:{dir:'vid',size:{width:390,height:693}}});const t0=Date.now();await start(p);await fight(p,'goblin',2);await p.waitForTimeout(4500);
  console.log('roll',(Date.now()-t0)/1000);await p.evaluate(()=>document.querySelector('#all').click());await p.waitForTimeout(11000);await c.close()})(),
 (async()=>{ // fotos nítidas
  const [c,p]=await open({deviceScaleFactor:2});await start(p);await p.waitForTimeout(800);await p.screenshot({path:'s_pick.png'});
  await fight(p,'reina',3);await p.waitForTimeout(5500);await p.screenshot({path:'s_fight.png'});
  await p.evaluate(()=>{__game.run.gold=30;__game.openShop()});await p.waitForTimeout(2500);await p.screenshot({path:'s_shop.png'});await c.close()})()]);
await b.close();
