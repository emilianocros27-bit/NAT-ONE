// node shoot.mjs sheet t1,t2 archivo | node shoot.mjs part i0 i1
import { createRequire } from 'module'; import {writeFileSync,readFileSync,mkdirSync,readdirSync} from 'fs'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [mode,a,b2]=process.argv.slice(2);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:270,height:480}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/stage.html');await p.waitForFunction(()=>window.__reel,null,{timeout:30000});
await p.evaluate(()=>{window.requestAnimationFrame=()=>0});await p.waitForTimeout(150);
await p.evaluate(([o,w])=>{window.__old=o;window.__words=w},[Object.fromEntries(readdirSync('old').map(f=>[f.slice(0,-4),'data:image/png;base64,'+readFileSync('old/'+f,'base64')])),JSON.parse(readFileSync('words.json'))]);
const lib=readFileSync('reel.js','utf8').replace(/^export /gm,'');
await p.evaluate(`(async()=>{const CUE={dados:.55,vela:1.05,dive:[0,0,0,0,0,0],vida:99,sit:[0,1,2,3,4],dados2:99,out:99,uno0:99,uno:99,nat:99,one:99,tag:99,bps:1.67},LINES=[];`+lib+';await load();'+readFileSync('vid.js','utf8')+'})()');
if(mode==='keys'){writeFileSync('keys.json',JSON.stringify(await p.evaluate(()=>({K:__K,SC:__SC}))))}
else if(mode==='sheet'){const ts=a.split(',').map(Number),t0=Date.now();const u=await p.evaluate(ts=>{const n=ts.length,k=Math.min(n,8),c=document.createElement('canvas');c.width=k*274;c.height=Math.ceil(n/k)*484;const g=c.getContext('2d');ts.forEach((t,i)=>{__draw(Math.max(0,t-.033));g.drawImage(__draw(t),(i%k)*274,Math.floor(i/k)*484);g.fillStyle='#fff';g.font='14px sans-serif';g.fillText(t.toFixed(2),(i%k)*274+4,Math.floor(i/k)*484+14)});return c.toDataURL()},ts);writeFileSync(b2,Buffer.from(u.split(',')[1],'base64'));console.log((Date.now()-t0)/ts.length/2,'ms/cuadro')}
else{mkdirSync('fr',{recursive:true});for(let f=Math.max(0,+a-3);f<+b2;f++){const u=await p.evaluate(t=>__draw(t).toDataURL(),f/30);if(f>=+a)writeFileSync(`fr/${String(f).padStart(4,'0')}.png`,Buffer.from(u.split(',')[1],'base64'))}}
await b.close();
