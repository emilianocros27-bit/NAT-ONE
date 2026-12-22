// reel de 15 s: todo se dibuja a 270x480 y sale x4
const {THREE,bossModel,caveArt,iconOf,buildCandle,relicIcon,renderer,postMat,postScene,postCam,rt,scene,BG,paletteOf,wordmark,paintDie,turner,makeHeart,dice,DIFFS,points}=__reel;
const W=270,H=480,cv=document.createElement('canvas');cv.width=W;cv.height=H;const G=cv.getContext('2d',{willReadFrequently:true});G.imageSmoothingEnabled=false;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;return [c,g]};
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,sm=k=>{k=cl(k);return k*k*(3-2*k)},back=k=>{k=cl(k)-1;return 1+2.7*k*k*k+1.7*k*k},out=k=>1-(1-cl(k))**3;
const hash=n=>{const s=Math.sin(n*127.1+3.7)*43758.5453;return s-Math.floor(s)};
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],bay=(x,y)=>(BAY[(y&3)*4+(x&3)]+.5)/16;
const hx=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const img=u=>new Promise(r=>{const i=new Image;i.onload=()=>r(i);i.src=u});
const CAVES={},A={};
const caveOf=id=>CAVES[id]||(CAVES[id]=caveArt(id,.72).map(t=>t.image));
export async function load(){
  A.word=await img(wordmark());
  A.off=await img(iconOf(buildCandle(1,'#efe6d2',false),110,[.16,.3,0],.52));A.on=await img(iconOf(buildCandle(1,'#efe6d2',true),110,[.16,.3,0],.52));
  A.heart=await img(iconOf(makeHeart(true),64,[.15,.35,0],.56));
  for(const id of ['cuervo','gato','hongo','espada','cofre_peq','llave_maestra','caliz_midas','maneki','rata','escarabajo'])A[id]=await img(relicIcon(id));
  // caras de los jefes para la oscuridad y el final
  for(const id of FACES){const m=bossModel(id).head.clone();m.position.set(0,0,0);A['f_'+id]=await img(iconOf(m,84,[.08,0,0],.56))}
  await document.fonts.load('24px M6');
  postMat.uniforms.crt.value=0;
}
export const FACES=['goblin','polilla','dragon','buho','demonio','miconido','faraon','reina'];
/* ---- capas ---- */
function cave(id,zf,zn,cx=W/2,cy=190,dy=0,near=true){const [f,n]=caveOf(id),s=H/270;
  for(const [im,z] of near?[[f,zf],[n,zn]]:[[f,zf]]){const w=im.width*s*z,h=H*z;G.drawImage(im,Math.round(W/2-(w/2)-(cx-W/2)*(z-1)),Math.round(dy-(cy)*(z-1)),Math.round(w),Math.round(h))}}
const [mc,mg]=mk(W,H),[sc2,sg]=mk(W,H);
// boca de cueva dentada: por ella se asoma la escena que sigue
function hole(r,pal,seed,draw,cx=W/2,cy=190){ if(r<=0)return; const N=22,R=i=>1+.22*(hash(seed+(i%N))-.5)*2;
  const im=mg.createImageData(W,H),d=im.data,edge=G.getImageData(0,0,W,H),e=edge.data,c1=hx(pal[2]),c2=hx(pal[1]);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=x-cx,dy=(y-cy)*.8,a=(Math.atan2(dy,dx)/6.28318+.5)*N,i=Math.floor(a),q=a-i,rr=r*lerp(R(i),R(i+1),q),D=Math.hypot(dx,dy),k=(y*W+x)*4,w=5+r*.09;
    if(D<rr)d[k+3]=255;else if(D<rr+2||D>rr+w&&D<rr+w+2){e[k]=11;e[k+1]=9;e[k+2]=18;e[k+3]=255}else if(D<=rr+w){const c=(D-rr)/w>bay(x,y)?c2:c1;e[k]=c[0];e[k+1]=c[1];e[k+2]=c[2];e[k+3]=255}}
  G.putImageData(edge,0,0);mg.putImageData(im,0,0);
  const keep=mk(W,H);keep[1].drawImage(cv,0,0);G.clearRect(0,0,W,H);draw();
  mg.globalCompositeOperation='source-in';mg.drawImage(cv,0,0);mg.globalCompositeOperation='source-over';G.drawImage(keep[0],0,0);G.drawImage(mc,0,0)}
/* ---- dado del logo ---- */
const INK=[11,9,18];
function die(x,y,R,spin,flash=0){const s=Math.ceil(R*2.6),[c,g]=mk(s,s),im=g.createImageData(s,s),d=im.data,m=s/2|0;
  const put=(X,Y,k)=>{if(X<0||Y<0||X>=s||Y>=s)return;const i=(Y*s+X)*4;for(let j=0;j<3;j++)d[i+j]=k[j]+(255-k[j])*flash;d[i+3]=255};
  for(const [i,j] of [[2,0],[-2,0],[0,2],[0,-2],[1,1],[-1,1],[1,-1],[-1,-1]])paintDie((X,Y)=>put(X+i,Y+j,INK),m,m,R,spin);
  paintDie(put,m,m,R,spin);g.putImageData(im,0,0);G.drawImage(c,Math.round(x-m),Math.round(y-m))}
/* ---- cuadritos ---- */
const SP=[['#5b2a86','#a060e8'],['#a87010','#ffd23f'],['#2f6b3a','#86ec6a']];
function cube(x,y,n,k){n=Math.round(n);if(n<1)return;x=Math.round(x);y=Math.round(y);G.fillStyle='#0b0912';G.fillRect(x-1,y,n+2,n);G.fillRect(x,y-1,n,n+2);G.fillStyle=SP[k%3][0];G.fillRect(x,y,n,n);G.fillStyle=SP[k%3][1];G.fillRect(x,y,n,Math.ceil(n/2))}
function burst(t,x,y,n,sp,seed,g=260,life=1.1){if(t<0||t>life)return;for(let i=0;i<n;i++){const a=hash(seed+i)*6.283,v=sp*(.35+hash(seed+i+.5)*.8),dr=(1-Math.exp(-2.2*t))/2.2;cube(x+Math.cos(a)*v*dr,y+Math.sin(a)*v*dr+g*t*t*.5,(3+hash(i+seed*3)*5)*(1-t/life),i)}}
// chispas que pasan junto a la cámara: dan la velocidad del vuelo
function rush(t,n,sp,cy=190){for(let i=0;i<n;i++){const p=(hash(i*3.3)+t*sp)%1,a=hash(i*7.7)*6.283,r=12+330*p*p*p;cube(W/2+Math.cos(a)*r,cy+Math.sin(a)*r,1+7*p*p,i)}}
/* ---- oscuridad con luz ---- */
function dark(x,y,r,amt=1,tint=[8,5,18]){const im=G.getImageData(0,0,W,H),d=im.data;for(let Y=0;Y<H;Y++)for(let X=0;X<W;X++){const D=Math.hypot(X-x,(Y-y)*.92)/Math.max(1,r),v=cl((D-.45)/.75)*amt,q=Math.floor(v*6+bay(X,Y))/6,i=(Y*W+X)*4;for(let j=0;j<3;j++)d[i+j]+=(tint[j]-d[i+j])*q}G.putImageData(im,0,0)}
/* ---- la mesa y los jefes en 3D ---- */
const cam=new THREE.PerspectiveCamera(52,W/H,.1,120),bt=new THREE.WebGLRenderTarget(W,H),pix=new Uint8Array(W*H*4),[tc,tg]=mk(W,H);
const anim=o=>({rage:0,pain:0,roar:0,bored:0,side:1,look:null,flash:0,shake:0,lunge:0,dying:0,rise:0,slamY:0,...o});
const clocks={};
function table(id,t,an,pos,look,dd,fov=52){
  for(const k in __reel.bossList)__reel.bossList[k].root.visible=k===id;
  const m=bossModel(id);m.root.visible=true;m.update(clocks[id]===undefined?0:cl(t-clocks[id],0,.1),t,anim(an));clocks[id]=t;
  dice.forEach((d,i)=>{const p=dd&&dd[i];d.mesh.visible=!!p;if(p){d.mesh.position.set(...p.p);d.mesh.rotation.set(...p.r);d.mesh.scale.setScalar(p.s||1)}});
  if(points)points.visible=false;
  cam.fov=fov;cam.position.set(...pos);cam.lookAt(...look);cam.updateProjectionMatrix();
  rt.setSize(W,H);const U=postMat.uniforms;renderer.setClearColor(0,0);renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam);
  U.tex.value=rt.texture;U.depth.value=rt.depthTexture;U.keepA.value=1;U.ink.value=1;U.res.value.set(W,H);U.pain.value=0;renderer.setRenderTarget(bt);renderer.clear();renderer.render(postScene,postCam);
  renderer.readRenderTargetPixels(bt,0,0,W,H,pix);const im=tg.createImageData(W,H);for(let y=0;y<H;y++)im.data.set(pix.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);
  for(let i=3;i<im.data.length;i+=4)im.data[i]=im.data[i]>40?255:0;tg.putImageData(im,0,0);G.drawImage(tc,0,0)}
/* ---- letra cantada ---- */
const [xc,xg]=mk(W,60);
function text(s,x,y,size,col,ink='#0b0912',sc=1){xg.clearRect(0,0,W,60);xg.font=size+'px M6';xg.textBaseline='top';xg.fillStyle='#fff';xg.fillText(s,4,4);const w=Math.ceil(xg.measureText(s).width)+8,im=xg.getImageData(0,0,w,60),[c,g]=mk(w,60),A0=im.data,o=g.createImageData(w,60),C=hx(col),K=hx(ink);
  const on=(X,Y)=>X>=0&&Y>=0&&X<w&&Y<60&&A0[(Y*w+X)*4+3]>110;
  for(let Y=0;Y<60;Y++)for(let X=0;X<w;X++){const i=(Y*w+X)*4;let k=null;if(on(X,Y))k=C;else{for(let a=-2;a<=2&&!k;a++)for(let b=-4;b<=2;b++)if(Math.abs(a)+Math.abs(b)<5&&on(X+a,Y+b)){k=K;break}}if(k){o.data[i]=k[0];o.data[i+1]=k[1];o.data[i+2]=k[2];o.data[i+3]=255}}
  g.putImageData(o,0,0);G.drawImage(c,Math.round(x-w*sc/2),Math.round(y-(size/2+4)*sc),Math.round(w*sc),Math.round(60*sc));return w}
const width=(s,z)=>(xg.font=z+'px M6',xg.measureText(s).width);
// palabras: aparecen cuando se cantan; la que suena va en color
function lyrics(t){for(const L of LINES){if(t<L.w[0][1]-.05||t>L.end)continue;const z=24,rows=[[]];let acc=0;for(const w of L.w){const q=width(w[0]+' ',z);if(acc+q>222){rows.push([]);acc=0}rows.at(-1).push([w[0],w[1],q]);acc+=q}
  rows.forEach((r,j)=>{let x=W/2-r.reduce((a,w)=>a+w[2],0)/2;r.forEach((w,i)=>{const k=(t-w[1])/.16;if(k>0){const nx=L.w.findIndex(v=>v[1]===w[1]&&v[0]===w[0]),nt=L.w[nx+1]?.[1]??L.end,cur=t<nt;text(w[0],x+(w[2]-4)/2,(L.y||372)+j*31+(1-back(k))*14+(cur?-2:0),z,cur?(L.c||'#ffd23f'):'#fff6dc')}x+=w[2]})})}}
/* ---- escenas ---- */
const T=CUE;       // tiempos sacados de la canción
const tumble=(t,s)=>turner(t*s,t*s*.7,t*s*.4);
function s1(t){ // la vela
  const lit=cl((t-T.vela)/.25),z=1+.05*t; cave('title',z,z*1.04,W/2,220);
  const fl=1+.05*Math.sin(t*23)+.04*Math.sin(t*37);
  dark(W/2,205,lerp(70,lerp(205,235,cl((t-T.vela)/1.5)),out(lit))*fl,lerp(.97,.9,lit));
  // repisa de roca
  G.fillStyle='#0b0912';G.fillRect(48,318,174,9);G.fillStyle='#3a2a58';G.fillRect(50,320,170,6);G.fillStyle='#6a4a92';G.fillRect(52,320,166,2);for(let i=0;i<17;i++){G.fillStyle=i%2?'#241a3c':'#2f2150';G.fillRect(54+i*10,326,10,6+hash(i)*22*(1-Math.abs(i-8)/9))}
  const im=lit>0?A.on:A.off,p=lit>0&&lit<1?1.06:1,sz=165*p;G.drawImage(im,Math.round(W/2-sz/2),Math.round(320-sz*.955),sz,sz);
  burst(t-T.vela,W/2,190,26,190,5,60,.8);
  // tres dados caen y rebotan
  [[62,.0,3],[212,.13,5],[96,.26,8]].forEach(([x,d,sd],i)=>{const q=t-T.dados+.12-d;if(q<0)return;const fall=.26,Y=296-(i===2?-16:0);let y,rr;if(q<fall){y=lerp(-50,Y,(q/fall)**2)}else{const b=q-fall;const h=[34,14,5],l=[.3,.2,.12];let a=b,k=0;while(k<3&&a>l[k]){a-=l[k];k++}y=k<3?Y-h[k]*4*(a/l[k])*(1-a/l[k]):Y}
    rr=Math.min(q,.85);const e=1-(1-rr/.85)**2;die(x,y,i===2?17:20,turner((1-e)*(9+i*2)+sd*.35,(1-e)*7+i*.3,(1-e)*4-.2+i*.2))});
}
const DIVE=['goblin','miconido','kraken','bruja','demonio'];
const ITEMS=['cuervo','caliz_midas','hongo','espada','cofre_peq','gato','llave_maestra','maneki','escarabajo','rata'];
function flying(t,t0,n,sp){for(let i=0;i<n;i++){const id=ITEMS[i%ITEMS.length],q=(t-t0)*sp-i*.25;if(q<0||q>1)continue;const p=q*q,a=[2.5,.55,3.6,-.6,1.9,-2.4][i%6],r=16+210*p,s=Math.round(56*(.3+2.5*p));G.save();G.translate(Math.round(W/2+Math.cos(a)*r),Math.round(200+Math.sin(a)*r));G.rotate(Math.round(Math.sin(i*4+t*5)*3)*.12);G.drawImage(A[id],-s/2,-s/2,s,s);G.restore()}}
function dive(i,t){const a=T.dive[i],b=T.dive[i+1],k=(t-a)/(b-a);const id=DIVE[i];cave(id,1.02+.3*cl(k,-1,2)+.5*cl(k-.55)**2*4,1.05+.9*cl(k,-.05,2)**2+3*cl(k-.5)**2)}
const SIT=['polilla','goblin','dragon','buho','faraon'];
function sit(t){let i=0;while(i<SIT.length-1&&t>=T.sit[i+1])i++;const id=SIT[i],q=t-T.sit[i],tot=(t-T.sit[0])/(T.out-T.sit[0]);
  cave(id,1.12+.05*q,1,W/2,170,0,false);
  const s=i%2?1:-1,sw=(1-out(q/.5)),px=s*(2.4-q*1.8),go=cl((t-T.dados2)/.75);
  const dd=[0,1,2].map(j=>{const g2=cl(go*1.15-j*.07);const x0=(j-1)*2.5+px*.35,home=[x0,1.05,3.6-Math.abs(j-1)*.5];if(t<T.dados2)return {p:[home[0],home[1]+Math.abs(Math.sin(t*9+j))*.25,home[2]],r:[t*1.2+j,t*.9+j*2,0]};
    return {p:[lerp(x0,(j-1)*4.2,g2),1+Math.sin(Math.min(1,g2)*Math.PI)*6.5+0,lerp(3.6,-13,g2)],r:[-g2*16+j,g2*9,j],s:1}});
  table(id,t,{rise:cl(1-back(q/.28),-.05,1),roar:cl(1-Math.abs(q-.34)/.25),rage:.4,lunge:0},[px,6.6-sw*1.2,17.2-q*1.5],[px*.2,4.1,-6],dd,50);
}
function suspense(t){const q=t-T.uno0,land=T.uno-T.uno0,k=cl(q/land);cave('vacio',1.1+.12*q,1.2+.3*q);dark(W/2,195,150-20*k,1);
  // caras que miran desde lo oscuro
  [['demonio',46,86],['reina',226,92],['miconido',40,300],['faraon',232,304]].forEach(([id,x,y],i)=>{const r=out((q-.1-i*.12)/.3);if(r<=0)return;const s=78;G.save();G.globalAlpha=1;G.drawImage(A['f_'+id],Math.round(x-s/2+(x<W/2?-1:1)*(1-r)*60),Math.round(y-s/2+Math.sin(t*4+i)*2),s,s);G.restore()});
  dark(W/2,195,118,.62);
  burst(q-land,W/2,195,60,620,9,120,.9);const e=(1-k)**2.2,x=W/2,R=62+8*sm(k)+(q>land?6*Math.exp(-(q-land)*9):0);die(x,195+Math.round(Math.sin(t*3)*2),R,turner(.05+e*17,.03+e*11,.09+e*3),q>land?cl(1-(q-land)/.12):0);}
function title(t){const q=t-T.nat,im=G.createImageData(W,H),d=im.data,C=['#1c0f36','#38206a','#5a34a0'].map(hx),J=['#0f2f3c','#17606a','#2a9a90'].map(hx);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=x-W/2,dy=y-178,D=Math.hypot(dx,dy),a=Math.floor((Math.atan2(dy,dx)/6.28318+1)*16+t*.9),P=a%2?C:J,v=cl(2.9-D/118+.35*Math.exp(-q*5)*6,0,2.99),n=Math.min(2,Math.floor(v)+(v%1>bay(x,y)?1:0)),c=P[n],i=(y*W+x)*4;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255}
  G.putImageData(im,0,0);
  // los jefes se asoman por la orilla de abajo y bailan
  const F=[['reina',30,372,72],['faraon',240,372,72],['miconido',92,388,74],['demonio',180,388,74],['polilla',40,436,92],['dragon',232,436,92],['goblin',102,450,96],['buho',172,450,96]];
  F.forEach(([id,x,y,s],i)=>{const r=back((q-.12-i*.045)/.32),b=Math.abs(Math.sin((t-T.nat)*Math.PI*T.bps/1+i%2*1.57))*6;G.drawImage(A['f_'+id],Math.round(x-s/2),Math.round(y-s/2+(1-r)*170-b),s,s)});
  rush(t,26,.55,178);
  const ring=q*1.5;for(let i=0;i<34;i++){const a=i/34*6.283+ring,r=84+hash(i)*16,z=Math.sin(a);if(z>0)continue;cube(W/2+Math.cos(a)*r*Math.cos(-.38)-z*r*.36*Math.sin(-.38),126+Math.cos(a)*r*Math.sin(-.38)+z*r*.36,(2+hash(i*2)*4)*out(q/.4),i)}
  const spin=q<.9?1-out(q/.9):0;die(W/2,126+Math.sin(t*3)*3-(1-back(q/.25))*-10,60+22*Math.exp(-q*8),turner(.05+spin*6.283,.03+Math.sin(t*2)*.08,.09+Math.sin(t*2.6)*.06),cl(1-q/.1));
  for(let i=0;i<34;i++){const a=i/34*6.283+ring,r=84+hash(i)*16,z=Math.sin(a);if(z<=.2)continue;cube(W/2+Math.cos(a)*r*Math.cos(-.38)-z*r*.36*Math.sin(-.38),126+Math.cos(a)*r*Math.sin(-.38)+z*r*.36,(2+hash(i*2)*4)*out(q/.4),i)}
  // NAT cae, luego ONE
  const w=A.word.width,h=A.word.height,sw=252,sh=Math.round(h*sw/w),cut=.505;[[0,cut,0],[cut,1-cut,T.one-T.nat]].forEach(([a,b,dl])=>{const k=(q-dl)/.16;if(k<=0)return;const z=lerp(2.6,1,out(k)),ww=sw*b,cx=W/2-sw/2+sw*a+ww/2,cy=252;G.drawImage(A.word,w*a,0,w*b,h,Math.round(cx-ww*z/2),Math.round(cy-sh*z/2),Math.round(ww*z),Math.round(sh*z))});
  burst(q,W/2,250,50,420,21,200,1.1);burst(t-T.one,190,252,30,300,33,200,.9);
  if(t>T.tag){const s='donde el 1 también cuenta',n=Math.floor((t-T.tag)*34);if(n>0)text(s.slice(0,n),W/2,300,16,'#fff6dc')}
}
export function draw(t){G.setTransform(1,0,0,1,0,0);G.clearRect(0,0,W,H);
  const D=T.dive;
  if(t<D[0]+0)s1(t);
  if(t>=D[0]&&t<D[DIVE.length]){let i=0;while(i<DIVE.length-1&&t>=D[i+1])i++;dive(i,t)}
  // agujeros entre escenas: la siguiente se abre antes de que acabe la actual
  const O=.34;for(let i=0;i<DIVE.length;i++){const k=(t-(D[i]-O))/O;if(k>0&&k<1)hole(300*k**2.6+6*k,paletteOf(i?DIVE[i-1]:'title'),i*31+7,()=>{G.save();const z=lerp(.55,1,k);G.translate(W/2,190);G.scale(z,z);G.translate(-W/2,-190);dive(i,D[i]+(k-1)*.05);G.restore()})}
  if(t>=D[0]-.1&&t<D[DIVE.length]){rush(t,34,1.25);flying(t,D[0]-.3,14,1.15);
    const h=t-T.vida;if(h>0){burst(h,W/2,195,40,420,55,80,.8);const b=back(h/.2),s=Math.round(128*b*(1+.12*Math.abs(Math.sin(h*7))));G.drawImage(A.heart,Math.round(W/2-s/2),Math.round(195-s/2),s,s)}}
  {const k=(t-(T.sit[0]-O))/O;if(k>0&&k<1)hole(300*k**2.6+6*k,paletteOf(DIVE.at(-1)),77,()=>sit(T.sit[0]+.0))}
  if(t>=T.sit[0]&&t<T.out)sit(t);
  if(t>=T.out&&t<T.nat){suspense(t);if(t<T.out+.12){G.fillStyle='#fff6dc';G.fillRect(0,0,W,H)*0}}
  if(t>=T.nat)title(t);
  if(t<T.nat)lyrics(t);
  // sacudidas en los golpes
  let sh=0;for(const [s,p] of [[T.nat,9],[T.one,7],[T.uno,5],...T.sit.map(s=>[s+.1,3])])if(t>=s)sh+=p*Math.exp(-(t-s)*11);
  const X=Math.round(Math.sin(t*91)*sh),Y=Math.round(Math.cos(t*77)*sh);if(X||Y){sg.drawImage(cv,0,0);G.drawImage(sc2,X,Y)}
  if(t<.12){G.fillStyle='#0b0912';G.globalAlpha=1-t/.12;G.fillRect(0,0,W,H);G.globalAlpha=1}
  return cv}
