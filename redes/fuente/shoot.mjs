// node shoot.mjs sheet t1,t2,...   |  node shoot.mjs part i n
import { createRequire } from 'module'; import {writeFileSync,readFileSync,mkdirSync} from 'fs'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [mode,a,b2]=process.argv.slice(2),cue=readFileSync('cue.json','utf8');
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:270,height:480}}); p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text()));
await p.goto('file://'+process.cwd()+'/stage.html'); await p.waitForFunction(()=>window.__reel,null,{timeout:30000});
await p.evaluate(()=>{window.requestAnimationFrame=()=>0});await p.waitForTimeout(150);
const js=`(async()=>{const {CUE,LINES}=${cue};`+readFileSync('reel.js','utf8').replace(/^export /gm,'')+`;await load();window.__draw=draw})()`;
await p.evaluate(js);
if(mode==='sheet'){const ts=a.split(',').map(Number),u=await p.evaluate(ts=>{const n=ts.length,k=Math.min(n,8),c=document.createElement('canvas');c.width=k*274;c.height=Math.ceil(n/k)*484;const g=c.getContext('2d');ts.forEach((t,i)=>{__draw(Math.max(0,t-.033));g.drawImage(__draw(t),(i%k)*274,Math.floor(i/k)*484)});return c.toDataURL()},ts);writeFileSync('sheet.png',Buffer.from(u.split(',')[1],'base64'))}
else{mkdirSync('fr',{recursive:true});const i0=+a,i1=+b2;for(let f=Math.max(0,i0-3);f<i1;f++){const u=await p.evaluate(t=>__draw(t).toDataURL(),f/30);if(f>=i0)writeFileSync(`fr/${String(f).padStart(4,'0')}.png`,Buffer.from(u.split(',')[1],'base64'))}}
await b.close();
