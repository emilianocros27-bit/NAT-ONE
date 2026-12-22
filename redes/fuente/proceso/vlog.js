// video hablado: se dibuja a 540x960 (las escenas de pixel a 270x480 x2)
const C=document.createElement('canvas');C.width=540;C.height=960;const X=C.getContext('2d');X.imageSmoothingEnabled=false;
const V={shots:{},ids:__reel.BOSSES.map(b=>b.id),rel:[]};
for(const [k,u] of Object.entries(window.__shots))V.shots[k]=await img(u);
for(const id of V.ids){const m=bossModel(id).head.clone();m.position.set(0,0,0);V['b_'+id]=await img(iconOf(m,84,[.08,0,0],.56))}
for(const it of __reel.ITEMS.slice(0,150)){V.rel.push(await img(relicIcon(it.id)))}
const lay=()=>{G.setTransform(1,0,0,1,0,0);G.clearRect(0,0,W,H)};
const flush=()=>X.drawImage(cv,0,0,540,960);
function photo(im,t,t0,z0=1,z1=1.05,cx=270,cy=420,dur=2){const z=lerp(z0,z1,cl((t-t0)/dur))*(1+.07*(1-out((t-t0)/.22)));X.drawImage(im,cx-cx*z,cy-cy*z,540*z,960*z)}
function sticker(t,t0,s,y,col='#ffd23f',size=24){const k=(t-t0)/.2;if(k<0)return;const b=back(k),w=width(s,size)+22,h=size+16;G.save();G.translate(W/2,y);G.rotate(-.035);G.scale(b,b);G.fillStyle='#0b0912';G.fillRect(-w/2-3,-h/2-3,w+6,h+6);G.fillStyle='#2a1c4a';G.fillRect(-w/2,-h/2,w,h);G.fillStyle=col;G.fillRect(-w/2,h/2-3,w,3);G.restore();if(k>.3)text(s,W/2,y-2,size,col)}
/* ---- subtítulos ---- */
const P=[];{let cur=[];for(const w of window.__words){cur.push(w);const n=cur.map(v=>v[0]).join(' ').length;if(/[.!?,:…]$/.test(w[0])&&n>11||n>24||/[.!?]$/.test(w[0])){P.push(cur);cur=[]}}if(cur.length)P.push(cur)}
const colOf=s=>/veinticuatro|ciento|cincuenta|veinte|tres/i.test(s)?'#86ec6a':/Balatro|Nat|One|amor/i.test(s)?'#f294ff':'#ffd23f';
function subs(t){let i=-1;for(let j=0;j<P.length;j++)if(t>=P[j][0][1]-.06)i=j;if(i<0)return;const L=P[i];if(t>L.at(-1)[2]+.7)return;const z=24,rows=[[]];let acc=0;for(const w of L){const q=width(w[0]+' ',z);if(acc+q>232&&acc){rows.push([]);acc=0}rows.at(-1).push([w,q]);acc+=q}
 rows.forEach((r,j)=>{let x=W/2-r.reduce((a,w)=>a+w[1],0)/2;r.forEach(([w,q])=>{const k=(t-w[1]+.05)/.14;if(k>0){const n=window.__words[window.__words.indexOf(w)+1],cur=!n||t<n[1]-.05||n[1]>L.at(-1)[2];text(w[0],x+(q-4)/2,366+j*30+(1-back(k))*10,z,cur&&t<w[2]+.25?colOf(w[0]):'#fff6dc')}x+=q})})}
/* ---- escenas ---- */
function faces(t,t0){cave('vacio',1.15,1.25);dark(W/2,230,190,.7);const n=V.ids.length;V.ids.forEach((id,i)=>{const k=(t-t0-i*.035)/.18;if(k<0)return;const s=62*back(k),x=40+(i%4)*63.5,y=92+Math.floor(i/4)*44+(i%2)*3;G.drawImage(V['b_'+id],Math.round(x-s/2),Math.round(y-s/2+Math.sin(t*5+i)*1.5),s,s)})}
function relics(t,t0){cave('title',1.1,1.18);dark(W/2,230,200,.75);V.rel.forEach((im,i)=>{const col=i%10,row=Math.floor(i/10),q=t-t0-hash(i)*.55-(14-row)*.018;if(q<0)return;const y=lerp(-30,34+row*21,back(cl(q/.34)));G.drawImage(im,6+col*26,Math.round(y),25,25)})}
function escena(t){
 const set=o=>Object.assign(CUE,o);
 if(t<2.9){set({dados:.55,vela:1.05});s1(t);return}
 if(t<4.55){set({nat:3.55,one:3.92,tag:99});if(t<3.55){set({dados:.55,vela:1.05});s1(t)}else title(t);return}
 if(t<12.05){const n=Math.round((t-4.55)*30)+1;photo(window.__vf,t,4.55,1,1.04,270,520,7);return}
 if(t<13.65){photo(V.shots.v1,t,12.05);sticker(t,12.3,'primera versión',322,'#ff8a86');return}
 if(t<17.65){const S=[['da',13.65,'logo v1'],['e8',14.8,'logo v2'],['ee',15.7,'logo v3'],['now',16.45,'logo de ahora']];let i=0;while(i<3&&t>=S[i+1][1])i++;const [k,t0,l]=S[i];photo(V.shots[k],t,t0,1.12,1.18,270,250);sticker(t,t0,l,62,i<3?'#fff6dc':'#86ec6a');return}
 if(t<18.6){const id=['goblin','miconido','kraken','bruja','demonio'][Math.floor((t-17.65)/.19)%5];cave(id,1.05+(t-17.65)*.25,1.1+(t-17.65)*.5);sticker(t,17.75,'las cuevas',140);return}
 if(t<19.5){photo(V.shots.shop,t,18.6,1,1.06);sticker(t,18.7,'la tienda',318);return}
 if(t<21.0){set({sit:[19.5,20.0,20.5,21.5,22.5],out:23,dados2:99});sit(t);sticker(t,19.6,'jefes en 3D',90,'#86ec6a');return}
 if(t<23.5){set({dados:21.45,vela:21.25});s1(t);sticker(t,21.9,'calabozos y dragones',80,'#f294ff',20);return}
 if(t<28.8){photo(window.__vf,t,23.5,1.06,1.16,270,470,5);return}
 if(t<30.55){faces(t,28.95);sticker(t,29.3,'24 jefes',60,'#86ec6a',32);return}
 if(t<32.55){relics(t,30.6);sticker(t,31.2,'150 reliquias',200,'#86ec6a',32);return}
 if(t<34.75){cave('demonio',1.1+(t-32.5)*.03,1.2);dark(W/2,180,150,.8);const b=back((t-33.0)/.3),s=Math.round(150*b*(1+.09*Math.abs(Math.sin((t-33)*5.2))));if(t>33){burst(t-33.3,W/2,180,50,380,61,120,1.2);G.drawImage(A.heart,Math.round(W/2-s/2),Math.round(180-s/2),s,s)}return}
 if(t<38.5){set({sit:[34.75,35.55,36.35,37.15,37.85],out:39,dados2:99});sit(t);sticker(t,35.3,'si te gusta lo indie…',80,'#fff6dc',20);return}
 set({nat:38.5,one:38.8,tag:99});title(t);
}
function draw2(t){lay();X.fillStyle='#0b0912';X.fillRect(0,0,540,960);
 const video=(t>=4.55&&t<12.05)||(t>=23.5&&t<28.8),shot=(t>=12.05&&t<17.65)||(t>=18.6&&t<19.5);
 escena(t);
 if(video||shot){const g=X.createLinearGradient(0,660,0,860);g.addColorStop(0,'#0b091200');g.addColorStop(.3,'#0b0912e0');g.addColorStop(.7,'#0b0912e0');g.addColorStop(1,'#0b091200');X.fillStyle=g;X.fillRect(0,660,540,200)}
 if(t>=39.0){sticker(t,39.0,'déjanos tus ideas',300,'#ffd23f',22);sticker(t,39.6,'en los comentarios',332,'#86ec6a',18)}
 subs(t);flush();
 if(t<.12){X.fillStyle='#0b0912';X.globalAlpha=1-t/.12;X.fillRect(0,0,540,960);X.globalAlpha=1}
 return C}
window.__draw2=draw2;
