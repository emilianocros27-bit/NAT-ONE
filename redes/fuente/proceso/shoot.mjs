import { createRequire } from 'module'; import {writeFileSync,readFileSync,mkdirSync,existsSync} from 'fs'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [mode,a,b2]=process.argv.slice(2);const url=f=>`data:image/${f.endsWith('png')?'png':'jpeg'};base64,`+readFileSync(f,'base64');
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:540,height:960}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/stage.html');await p.waitForFunction(()=>window.__reel,null,{timeout:30000});
await p.evaluate(()=>{window.requestAnimationFrame=()=>0});await p.waitForTimeout(150);
const O='../reel/old/';
await p.evaluate(([s,w])=>{window.__shots=s;window.__words=w},[{v1:url(O+'8904d8a_a.png'),da:url(O+'da55afd_a.png'),e8:url(O+'e8e78ee_a.png'),ee:url(O+'0376752_b.png'),now:url(O+'HEAD_a.png'),shop:url('s_shop.png')},JSON.parse(readFileSync('words.json'))]);
const lib=readFileSync('../reel/reel.js','utf8').replace(/^export /gm,'');
await p.evaluate(`(async()=>{const CUE={dados:.55,vela:1.05,dive:[0,0,0,0,0,0],vida:99,sit:[0,1,2,3,4],dados2:99,out:99,uno0:99,uno:99,nat:99,one:99,tag:99,bps:1.67},LINES=[];`+lib+';await load();'+readFileSync('vlog.js','utf8')+'})()');
const frame=async t=>{ // cuadro del video real de la tirada según la escena
 const s=t>=23.5?4.2+(t-23.5):t-4.55;const n=Math.max(1,Math.min(372,Math.round(s*30)+1));const f=`vf/${String(n).padStart(4,'0')}.jpg`;
 const vid=(t>=4.55&&t<12.05)||(t>=23.5&&t<28.8);
 return p.evaluate(async([t,u])=>{if(u){window.__vf=new Image;__vf.src=u;await __vf.decode()}return __draw2(t).toDataURL('image/jpeg',.93)},[t,vid?url(f):null])};
const save=(f,u)=>writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));
if(mode==='sheet'){mkdirSync('sh',{recursive:true});let i=0;for(const t of a.split(',').map(Number)){await frame(Math.max(0,t-.033));save(`sh/${String(i++).padStart(2,'0')}.jpg`,await frame(t))}}
else{mkdirSync('fr',{recursive:true});for(let f=+a;f<+b2;f++)save(`fr/${String(f).padStart(4,'0')}.jpg`,await frame(f/30))}
await b.close();
