/* actualización del día: 270x480, sale x4. Cada escena se engancha a la palabra que suena */
const OLD={};for(const [k,u] of Object.entries(window.__old))OLD[k]=await img(u);
const F={},IDS=__reel.BOSSES.map(b=>b.id).filter(i=>i!=='armadura');
const face=async id=>{const m=bossModel(id).head.clone();m.position.set(0,0,0);m.visible=true;return img(iconOf(m,64,[.08,0,0],.56))};
for(const id of IDS)F[id]=await face(id);
const CLASSIC=IDS.filter(i=>!__reel.ROSTER[i]),NEW=IDS.filter(i=>__reel.ROSTER[i]);
const HEART=A.heart;
/* ---- tiempos ---- */
const WD=window.__words,norm=s=>s.toLowerCase().replace(/[^a-záéíóúñü0-9.]/g,'').replace(/\.+$/,'');
const w=(s,n=0,k=1)=>{let c=0;for(const x of WD)if(norm(x[0])===s&&c++===n)return x[k];throw Error('palabra '+s)};
const K={matar:w('matar'),pero:w('pero'),act:w('actualización'),estoy:w('estoy'),video:w('videojuego'),nat:w('nat'),one:w('one'),lanzas:w('lanzas'),monst:w('monstruos'),
 y1:w('estos')-.08,much:w('muchísimo'),prim:w('primero',1),pers:w('personajes'),mej:w('mejoramos'),tresd:w('3d'),px:w('pixeleados'),antes:w('antes'),v24:w('veinticuatro'),v74:w('setenta'),
 tamb:w('también'),enc:w('encantamientos'),libro:w('libro'),dado:w('dado'),ese:w('ese',1),normal:w('normal'),poc:w('pociones'),avi:w('avientas'),mesa:w('mesa'),pase:w('pase'),pasar:w('pasar'),
 neta:w('neta')-.25,mod:w('modelo'),opus:w('opus'),poreso:w('por'),dias:w('días',1),ahora:w('ahora',1),vamp:w('vampiro',2),david:w('david'),recom:w('recomendándonos'),pues:w('pues'),deseos:w('deseos'),ord:w('órdenes'),
 les:w('les',1),conde:w('conde'),carm:w('carmesí'),niebla:w('niebla'),llena:w('llena'),roba:w('roba'),casa:w('casa'),gana:w('gana'),suya:w('suya'),
 tod:w('todavía')-.08,est:w('estamos'),arm:w('armadura'),pos:w('poseída'),dentro:w('adentro'),mueve:w('mueve'),sera:w('será'),prox:w('próximamente'),ytu:w('tú')-.1,que:w('qué'),dej:w('déjamelo'),mejor:w('mejor'),nos:w('nos',2),fin:WD.at(-1)[2]};
window.__K=K;
/* ---- 3D libre: jefe opcional, dados, objetos sueltos ---- */
const props={};const prop=(k,mk)=>{if(!props[k]){props[k]=mk();const g=props[k].group;scene.add(g);g.visible=false}return props[k]};
const book=id=>prop('b_'+id,()=>__reel.buildTome(id)),flask=id=>prop('p_'+id,()=>__reel.buildFlask(id));
const wireM=new THREE.MeshBasicMaterial({color:'#5affc0',wireframe:true});
function view(t,{boss,an={},pos,look,fov=50,dd=[],items=[],wire,keep,shade,to=G,roll=0}){
  for(const k in __reel.bossList)__reel.bossList[k].root.visible=k===boss;
  let undo=[];
  if(boss){const m=bossModel(boss),c=clocks[boss];m.root.visible=true;m.update(c===undefined?0:cl(t-c,0,.1),t,anim(an));clocks[boss]=t;
    if(wire)m.root.traverse(o=>{if(o.isMesh){undo.push([o,o.material]);o.material=wireM}})}
  dice.forEach((d,i)=>{const p=dd[i];d.mesh.visible=!!p;d.mesh.material=p&&p.skin?__reel.enchLook(p.skin).mat:__reel.dieMat;if(p){d.mesh.position.set(...p.p);d.mesh.rotation.set(...p.r);d.mesh.scale.setScalar(p.s||1)}});
  for(const k in props)props[k].group.visible=false;
  for(const {o,p,r=[0,0,0],s=1} of items){o.group.visible=true;o.group.position.set(...p);o.group.rotation.set(...r);o.group.scale.setScalar(s);o.update(t)}
  if(points)points.visible=false;
  cam.fov=fov;cam.position.set(...pos);cam.lookAt(...look);cam.rotateZ(roll);cam.updateProjectionMatrix();
  rt.setSize(W,H);const U=postMat.uniforms;renderer.setClearColor(0,0);renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam);
  U.tex.value=rt.texture;U.depth.value=rt.depthTexture;U.keepA.value=1;U.ink.value=wire?0:1;U.res.value.set(W,H);U.pain.value=0;renderer.setRenderTarget(bt);renderer.clear();renderer.render(postScene,postCam);
  renderer.readRenderTargetPixels(bt,0,0,W,H,pix);const im=tg.createImageData(W,H),d=im.data;for(let y=0;y<H;y++)d.set(pix.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);
  const S=shade&&hx(shade[0]);
  for(let i=0;i<d.length;i+=4){d[i+3]=d[i+3]>40?255:0;if(S&&!(keep&&keep(d[i],d[i+1],d[i+2])))for(let j=0;j<3;j++)d[i+j]+=(S[j]-d[i+j])*shade[1]}
  tg.putImageData(im,0,0);to.drawImage(tc,0,0);undo.forEach(([o,m])=>o.material=m)}
/* ---- adornos ---- */
const flashS=(k,c='#fff6dc')=>{if(k<=0||k>1)return;const im=G.getImageData(0,0,W,H),d=im.data,C=hx(c);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(bay(x,y)<k){const i=(y*W+x)*4;d[i]=C[0];d[i+1]=C[1];d[i+2]=C[2]}G.putImageData(im,0,0)};
function sticker(t,t0,s,y,col='#ffd23f',size=24,off=99){const k=(t-t0)/.2;if(k<0||t>off)return;const b=back(k),q=width(s,size)+22,h=size+16;G.save();G.translate(W/2,y);G.rotate(-.035);G.scale(b,b);G.fillStyle='#0b0912';G.fillRect(-q/2-3,-h/2-3,q+6,h+6);G.fillStyle='#2a1c4a';G.fillRect(-q/2,-h/2,q,h);G.fillStyle=col;G.fillRect(-q/2,h/2-3,q,3);G.restore();if(k>.3)text(s,W/2,y-2,size,col)}
function box(x,y,q,h,c='#241a3c',b='#6a4a92'){x=Math.round(x);y=Math.round(y);q=Math.round(q);h=Math.round(h);G.fillStyle='#0b0912';G.fillRect(x-3,y-1,q+6,h+2);G.fillRect(x-1,y-3,q+2,h+6);G.fillStyle=b;G.fillRect(x-1,y-1,q+2,h+2);G.fillStyle=c;G.fillRect(x+1,y+1,q-2,h-2)}
function bubble(t,t0,x,y,draw,q=66,h=44,off=99){let k=back((t-t0)/.22);if(t<t0||t>off)return;G.save();G.translate(Math.round(x),Math.round(y+Math.sin(t*3+x)*2));G.scale(k,k);box(-q/2,-h/2,q,h,'#fff6dc','#c8b8e8');G.fillStyle='#0b0912';G.fillRect(-12,h/2+1,14,8);G.fillStyle='#fff6dc';G.fillRect(-9,h/2-2,8,8);draw();G.restore()}
function bat(x,y,s,t){const f=Math.sin(t*16+x)>0?1:0;G.fillStyle='#17111f';const r=(a,b,c,d)=>G.fillRect(Math.round(x+a*s),Math.round(y+b*s),Math.ceil(c*s),Math.ceil(d*s));r(-1,-1,2,3);r(-1.5,-2,1,1);r(.5,-2,1,1);r(-4,f?-2:0,3,1.5);r(1,f?-2:0,3,1.5);r(-6,f?-3:1,2,1.5);r(4,f?-3:1,2,1.5);G.fillStyle='#ff4a5a';r(-.8,-.6,.6,.6);r(.3,-.6,.6,.6)}
const bats=(t,t0,n,seed=1)=>{for(let i=0;i<n;i++){const q=(t-t0)*(.55+hash(i+seed)*.5)-hash(i*2.7+seed)*.35;if(q<0||q>1)continue;const a=hash(i*9.1+seed)*6.283,r=20+q*q*330;bat(W/2+Math.cos(a)*r,190+Math.sin(a)*r*.9,1.2+q*5,t+i)}};
function fog(t,k,col='#b98ab8'){if(k<=0)return;const im=G.getImageData(0,0,W,H),d=im.data,C=hx(col);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const n=Math.sin(x*.035+t*1.7)+Math.sin(x*.021-y*.05+t*1.1)+Math.sin(y*.06+x*.012-t*.9),v=(y/H*1.5-.65+n*.17)*k;if(v>bay(x,y)*.9){const i=(y*W+x)*4;for(let j=0;j<3;j++)d[i+j]+=(C[j]-d[i+j])*.72}}G.putImageData(im,0,0)}
const wipe=(k,pal,seed,draw)=>{if(k>0&&k<1)hole(320*k**2.4+6*k,paletteOf(pal),seed,draw,W/2,200)};
const rays=(t,P1,P2,cy=190)=>{const im=G.createImageData(W,H),d=im.data;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=x-W/2,dy=y-cy,D=Math.hypot(dx,dy),a=Math.floor((Math.atan2(dy,dx)/6.28318+1)*16+t*.9),P=a%2?P1:P2,v=cl(2.9-D/118,0,2.99),n=Math.min(2,Math.floor(v)+(v%1>bay(x,y)?1:0)),c=P[n],i=(y*W+x)*4;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255}G.putImageData(im,0,0)};
const PU=['#1c0f36','#38206a','#5a34a0'].map(hx),TE=['#0f2f3c','#17606a','#2a9a90'].map(hx),RE=['#1c0a14','#4a1428','#8a2440'].map(hx),DK=['#120812','#2a1020','#4a1a30'].map(hx);
const redEyes=(r,g,b)=>r>170&&g<120&&b<130, ghost=(r,g,b)=>g>165&&g>r*1.35;
const heartAt=(x,y,s)=>G.drawImage(HEART,Math.round(x-s/2),Math.round(y-s/2),Math.round(s),Math.round(s));
/* ---- escenas ---- */
function hook(t){ // silueta con ojos rojos; en MATAR se lanza
  const q=t-K.matar+.06,L=q>0?back(q/.22):0,z=1.16+.02*t;cave('vampiro',z,z*1.05,W/2,170);dark(W/2,190,lerp(120,240,L),lerp(.68,.25,L));
  const push=t*.42;view(t,{boss:'vampiro',an:{roar:q>0?1:0,rage:q>0?1:.2,lunge:q>0?cl(1-Math.abs(q-.3)/.5):0},pos:[Math.sin(t*.7)*.7,7.2,lerp(12.4-push,5.6,cl(L,0,1.05))],look:[0,lerp(6,6.7,cl(L)),-6],fov:50,shade:['#12081a',lerp(.8,.0,cl(L))],keep:redEyes});
  if(q<0){bats(t,.1,16);bubble(t,.12,86,92,()=>{bat(0,-2,4.2,t)},76,50,K.matar-.12);bubble(t,w('comentarios')-.05,196,128,()=>{text('¿vampiro?',0,0,16,'#b01e34','#fff6dc')},92,34,K.matar-.12)}
  else{burst(q,W/2,190,40,460,3,120,.9);bats(t,K.matar-.2,24,5);flashS(1-q/.12,'#ff4a5a')}}
function actual(t){const q=t-K.pero;rays(t,PU,TE);rush(t,26,.6);const a=t-K.act;
  const e=a<0?0:out(a/.7);die(W/2,190+Math.sin(t*3)*4,58+(a>0?16*Math.exp(-a*7):0),turner(.05+q*(a<0?6:0)+(1-e)*6*(a<0?0:1),.03+Math.sin(t*2)*.1,.09+Math.sin(t*2.6)*.08),a>0?cl(1-a/.1):0);
  if(a>0)burst(a,W/2,190,46,420,8,160,1.1);sticker(t,K.pero+.12,'aguántenme tantito',74,'#fff6dc',20,K.act-.1);sticker(t,K.act-.02,'ACTUALIZACIÓN',72,'#ffd23f',28);sticker(t,K.act+.35,'del día',112,'#86ec6a',22)}
function vela(t){Object.assign(CUE,{dados:K.estoy+.25,vela:K.estoy+.7});s1(t);
  if(t>K.video-.1)sticker(t,K.video-.05,'mi videojuego',84,'#86ec6a',24)}
function logo(t){Object.assign(CUE,{nat:K.nat,one:K.one,tag:99});title(t)}
function tiro(t){const q=t-K.lanzas,go=cl((q-.05)/.8),hit=q-.72,id='minotauro';cave(id,1.12,1.2,W/2,170,0,false);
  const dd=[0,1,2].map(j=>{const g2=cl(go*1.2-j*.1),x0=(j-1)*2.3;return {p:[lerp(x0,(j-1)*2.2,g2),1.1+Math.sin(g2*Math.PI)*5.5+(g2>=1?Math.abs(Math.sin((q-.8)*9+j))*Math.exp(-(q-.8)*3)*1.4:0),lerp(4.6,-5.6,g2)],r:[-g2*15+j*.6+(g2<1?0:0),g2*8+j,j*.4],s:1.25}});
  view(t,{boss:id,an:{roar:q<.5?.5:0,pain:hit>0&&hit<.6?1:0,flash:hit>0&&hit<.12?1:0,shake:hit>0?Math.exp(-hit*5):0,dying:t>K.monst?cl((t-K.monst)/.9):0},pos:[1.6-q*.8,6.8,17-q*1.2],look:[0,4,-6],dd});
  if(hit>0){burst(hit,W/2,170,44,430,17,200,1);text('+'+['20','17','14'][Math.min(2,Math.floor(hit/.18))],W/2+30,110-hit*22,30,'#86ec6a')}
  if(t>K.monst)burst(t-K.monst,W/2,180,60,380,29,160,1.1)}
const CV=['rata','calabaza','lobo','cobra','minotauro','vampiro'];
function avance(t){const a=K.y1-.12,b=K.prim-.05,n=CV.length,k=(t-a)/(b-a)*n,i=Math.min(n-1,Math.max(0,Math.floor(k))),f=k-i;const S=(i,f)=>{cave(CV[i],1.02+.3*f+.5*cl(f-.5)**2*4,1.05+.9*f*f+3*cl(f-.5)**2);const s=60+f*f*210;G.drawImage(F[CV[i]],Math.round(W/2-s/2),Math.round(190-s/2),Math.round(s),Math.round(s))};
  S(i,f);if(i<n-1&&f>.55)wipe((f-.55)/.45,CV[i],i*31+7,()=>S(i+1,0));rush(t,36,1.3);sticker(t,K.much-.05,'¡MUCHÍSIMO!',92,'#86ec6a',30)}
const AB=['goblin','demonio','dragon'];
function antes(t){const a=K.prim-.05,len=(K.px+.75-a)/3,i=Math.min(2,Math.floor((t-a)/len)),q=t-a-i*len,id=AB[i];
  G.drawImage(OLD[id+Math.min(13,Math.floor((q*10)%14))],0,0);
  const k=sm((q-.32)/.62),X=Math.round(lerp(-6,W+8,k));
  if(X>0){const kp=mk(W,H);kp[1].drawImage(cv,0,0);G.clearRect(0,0,W,H);cave(id,1.1,1.2,W/2,170,0,false);view(t,{boss:id,an:{roar:cl(1-Math.abs(q-1.05)/.35)},pos:[0,7.2,12.5],look:[0,5.2,-6]});
    if(X<W)G.drawImage(kp[0],X,0,W-X,H,X,0,W-X,H);G.fillStyle='#0b0912';G.fillRect(X-4,0,8,H);G.fillStyle='#ffd23f';G.fillRect(X-2,0,4,H);for(let j=0;j<16;j++)cube(X+(hash(j+Math.floor(t*12))-.5)*34,hash(j*3.1)*H,3+hash(j)*4,j)}
  q<.55?sticker(t,a+i*len+.02,'antes',80,'#ff8a86',26):sticker(t,a+i*len+.55,'ahora',80,'#86ec6a',26)}
function setenta(t){cave('title',1.1+(t-K.antes)*.04,1.2);dark(W/2,220,210,.72);const n0=t-K.v24+.35,n1=t-K.v74+.12;let n=0;
  const all=[...CLASSIC,...NEW];
  all.forEach((id,i)=>{const old=i<24,q=old?n0-i*.018:n1-(i-24)*.013;if(q<0)return;n++;
    const s0=old&&n1>0?out(n1/.35):old?0:1,big=[W/2+((i%6)-2.5)*42,118+Math.floor(i/6)*48,46],c=i%9,r=Math.floor(i/9),sm2=[17+c*29.5,92+r*30,32];
    const x=lerp(big[0],sm2[0],s0),y=lerp(big[1],sm2[1],s0),s=lerp(big[2],sm2[2],s0)*back(q/.2);G.drawImage(F[id],Math.round(x-s/2),Math.round(y-s/2+Math.sin(t*6+i)*1.4),Math.round(s),Math.round(s))});
  const big=n1>0;const v=big?Math.min(74,24+Math.floor(cl(n1/.65)*50)):n;if(n)text(v+' jefes',W/2,48,38+(v===74?Math.round(8*Math.exp(-(n1-.65)*8)):0),big?'#86ec6a':'#fff6dc');if(n1>.65)burst(n1-.65,W/2,60,50,420,41,260,1.1)}
function nuevas(t){const q=t-K.tamb;rays(t,TE,PU,200);rush(t,22,.7);const ks=['brasa','escarcha','espectro'],fs=['acido','estrella','veneno'];
  const it=[];[0,1,2].forEach(j=>{const b=back((q-j*.1)/.35),f=back((q-.3-j*.1)/.35);if(q>j*.1)it.push({o:book(ks[j]),p:[(j-1)*2.4,1.9+Math.sin(t*3+j)*.15-(1-b)*8,0],r:[.15,Math.sin(t*2+j)*.5,(j-1)*-.12],s:1.55});if(q>.3+j*.1)it.push({o:flask(fs[j]),p:[(j-1)*2.4,-1.1+Math.cos(t*3+j)*.15-(1-f)*8,0],r:[.1,t*1.5+j,(j-1)*-.1],s:1.75})});
  G.save();solo(t,it,13);G.restore();sticker(t,K.tamb+.7,'cosas nuevas',62,'#ffd23f',26)}
// objetos sin mesa: se levantan sobre el fondo dibujado
const FAR=new THREE.Vector3(0,60,60);
function solo(t,items,z=9){view(t,{pos:[FAR.x,FAR.y+.4,FAR.z+z],look:[FAR.x,FAR.y+.4,FAR.z],fov:50,items:items.filter(i=>!i.die).map(i=>({...i,p:[i.p[0]+FAR.x,i.p[1]+FAR.y,i.p[2]+FAR.z]})),dd:items.filter(i=>i.die).map(i=>({...i,p:[i.p[0]+FAR.x,i.p[1]+FAR.y,i.p[2]+FAR.z]}))})}
const SK=['brasa','escarcha','espectro','eco','codicia','iman'];
function encanto(t){const hit=K.dado+.12,q=t-hit,n=q<0?-1:t<K.ese+.1?0:Math.min(5,Math.floor((t-K.ese-.1)/.31)),id=n<0?null:SK[n],col=id?__reel.TOMES[id].color:'#a060e8';
  cave('nigromante',1.12+(t-K.enc)*.03,1.25);dark(W/2,220,170,.6);
  const c=n>0?t-K.ese-.1-n*.31:q,pop=c>=0?1+.28*Math.exp(-c*9):1,k=cl((t-K.libro+.35)/(hit-K.libro+.35)),kk=k*k*k;
  const its=[{die:1,p:[0,q<0?-1.5:.1,0],r:[.5+t*(q<0?.6:1.3),t*(q<0?.9:1.9),.2],s:(q<0?1.25:1.6)*pop,skin:id}];
  if(q<0){const app=back((t-K.enc+.15)/.4);its.push({o:book('brasa'),p:[Math.sin(t*2)*.2*(1-kk),lerp(2.5,-.6,kk)+(1-app)*6,1.2*(1-kk)],r:[.1+kk*1.2,Math.sin(t*2.4)*.45+kk*6,0],s:2.3*lerp(1,.35,kk)})}
  if(q>=0)for(let i=0;i<20;i++){const a=i/20*6.283+t*2.2,z=Math.sin(a);if(z<0){G.fillStyle=col;const s=3+hash(i)*4;G.fillRect(Math.round(W/2+Math.cos(a)*84-s/2),Math.round(214+z*24-s/2),s,s)}}
  solo(t,its,12.5);
  if(q>=0){for(let i=0;i<20;i++){const a=i/20*6.283+t*2.2,z=Math.sin(a);if(z>=0){G.fillStyle=col;const s=3+hash(i)*5;G.fillRect(Math.round(W/2+Math.cos(a)*84-s/2),Math.round(214+z*24-s/2),s,s)}}
    burst(q,W/2,210,56,430,51,120,1);flashS((n?.4:.9)-c/.12,col);text(__reel.TOMES[id].word,W/2,326,30,col)}
  sticker(t,K.enc-.02,'encantamientos',64,'#f294ff',26)}
const FL=[['acido',K.avi-.1,K.mesa+.02,-1.9,-1.5],['hielo',K.pase-.45,K.pase+.02,1.7,-1],['oro',K.pase+.05,K.pase+.5,.1,-4],['veneno',K.pasar-.42,K.pasar+.02,.2,-9]];
function pocion(t){const id='sapo';cave(id,1.1,1.2,W/2,170,0,false);const first=t<K.avi-.1,a=back((t-K.poc+.12)/.35);const items=[],hits=[];
  if(first)items.push({o:flask('acido'),p:[0,4.4-(1-a)*7,8.6],r:[.1,t*3,Math.sin(t*6)*.12],s:2.5});
  FL.forEach(([f,t0,t1,x,z],i)=>{const k=(t-t0)/(t1-t0);if(k<0)return;if(k<1)items.push({o:flask(f),p:[lerp(i%2?2:-1,x,k),lerp(4,i===3?6:.5,k)+Math.sin(k*Math.PI)*3.4,lerp(8.5,z,k)],r:[k*9,k*4,k*5],s:lerp(2.4,1.7,k)});else hits.push([t-t1,f,x,z,i])});
  const L=hits.at(-1),bh=hits.find(h=>h[4]===3);view(t,{boss:id,an:{roar:first?.2:0,pain:bh?1:0,flash:bh&&bh[0]<.12?1:0,shake:bh?Math.exp(-bh[0]*4):0,rage:.3},pos:[0,8.4,17.4],look:[0,3.6,-4],items,fov:52,dd:[]});
  hits.forEach(([q,f,x,z,i])=>{const c=__reel.BREWS[f].color,v3=new THREE.Vector3(x,i===3?5.5:.1,z).project(cam),sx=(v3.x+1)*W/2,sy=(1-v3.y)*H/2;for(let j=0;j<42;j++){if(q>1)break;const an=hash(j+i*50)*6.283,v=250*(.3+hash(j*1.7+i)),dr=(1-Math.exp(-3*q))/3,s=Math.round((3+hash(j*3+i)*8)*(1-q));if(s<1)continue;const X=Math.round(sx+Math.cos(an)*v*dr*1.5),Y=Math.round(sy+Math.sin(an)*v*dr-80*q+230*q*q);G.fillStyle='#0b0912';G.fillRect(X-1,Y-1,s+2,s+2);G.fillStyle=j%4?c:'#fffdf0';G.fillRect(X,Y,s,s)}
    // charco
    if(i<3){const r=out(q/.3)*34;for(let y=-14;y<=14;y++)for(let xx=-40;xx<=40;xx++){const D=Math.hypot(xx/1.0,y*2.6)/r;if(D<1&&bay(xx&3,y&3)>D*.9){G.fillStyle=c;G.fillRect(Math.round(sx+xx),Math.round(sy+14+y),1,1)}}}});
  if(L)flashS(.8-L[0]/.12,__reel.BREWS[L[1]].color);sticker(t,K.poc-.02,'pociones',64,'#5ab0ff',28)}
function ia(t){const a=K.neta,q=t-a,id='reloj';G.fillStyle='#0e0a1c';G.fillRect(0,0,W,H);
  for(let i=0;i<9;i++){G.fillStyle='#1c1536';G.fillRect(i*34-((t*10)%34|0),0,1,H);}for(let i=0;i<16;i++){G.fillStyle='#1c1536';G.fillRect(0,i*34-((t*10)%34|0),W,1)}
  const who=t<K.opus?'titan':t<K.poreso?'reloj':['polilla','faraon','kraken','cobra','mantis','linterna'][Math.floor((t-K.poreso)/.45)%6];
  const t0=t<K.opus?a+.5:t<K.poreso?K.opus:K.poreso+Math.floor((t-K.poreso)/.45)*.45,du=t<K.opus?2.6:t<K.poreso?1.1:.3,k=sm((t-t0)/du),Y=Math.round(lerp(330,70,k)),ang=t*.9;
  const [c1,g1]=mk(W,H),[c2,g2]=mk(W,H),P={boss:who,an:{},pos:[Math.sin(ang)*5,7.4,12.6],look:[0,5,-6]};
  view(t,{...P,wire:1,to:g1});view(t,{...P,to:g2});G.save();G.beginPath();G.rect(0,0,W,322);G.clip();G.drawImage(c1,0,0);G.drawImage(c2,0,Y,W,H-Y,0,Y,W,H-Y);G.restore();
  if(k<1){G.fillStyle='#d8ffee';G.fillRect(0,Y-1,W,2);for(let j=0;j<14;j++)cube(hash(j+Math.floor(t*15))*W,Y+(hash(j*2)-.5)*16,3+hash(j)*3,2)}
  // terminal
  box(12,20,246,54,'#140e26','#5affc0');const ln=['> esculpiendo jefe '+Math.min(74,25+Math.floor(q*6.2)),'> pixelando...'];ln.forEach((s,i)=>{const n=Math.floor((q-.2-i*.5)*26);if(n>0){xg.font='16px M6';G.font='16px M6';G.fillStyle=i?'#f294ff':'#86ec6a';G.textBaseline='top';G.fillText(s.slice(0,n)+(Math.floor(t*4)%2?'_':''),22,27+i*20)}});
  G.fillStyle='#0b0912';G.fillRect(0,322,W,3);
  sticker(t,K.opus-.02,'OPUS 5.6',112,'#ffd23f',34);if(t>K.opus)burst(t-K.opus,W/2,112,36,380,61,220,.9)}
function ojos(t){const q=t-K.ahora;cave('vampiro',1.3+q*.06,1.4);dark(W/2,170,130,.93);const o=cl((t-K.vamp+.15)/.25);
  view(t,{boss:'vampiro',an:{},pos:[0,7.2,11-q*1.1],look:[0,6.3,-6],shade:['#0d0612',.95],keep:o>0?redEyes:null});bats(t,K.ahora-.3,22,11);sticker(t,K.vamp-.02,'el vampiro',84,'#ff6a7a',28)}
function david(t){const q=t-K.david,o=t-K.deseos;rays(t,DK,RE,170);rush(t,20,.5,170);
  const y=lerp(-110,58,back((q+.06)/.35)),pop=o>0?1+.06*Math.exp(-o*8):1;G.save();G.translate(W/2,y+50);G.scale(pop,pop);G.rotate(Math.sin(t*1.6)*.012);G.translate(-W/2,-(y+50));
  box(18,y,234,104,'#241a3c','#ff6a7a');box(30,y+13,42,42,'#17606a','#5affc0');G.restore();
  text('D',52,y+33,32,'#fff6dc');text('David Flores',160,y+25,24,'#ffd23f');G.fillStyle='#8a7ab0';G.font='16px M6';G.textBaseline='top';G.fillText('dejó un comentario',84,y+40);
  if(t>K.recom-.05){const n=Math.floor((t-K.recom)*24),s='idea: un vampiro de jefe';G.fillStyle='#fff6dc';G.fillText(s.slice(0,Math.max(0,n)),32,y+70)}
  if(t>w('bonito')-.1){const k=back((t-w('bonito')+.1)/.25);heartAt(232,y+92,40*k*(1+.1*Math.abs(Math.sin(t*6))))}
  {const k=back((t-K.recom-.75)/.35),z=132*(1+.05*Math.sin(t*5));if(t>K.recom+.75){const Y=286+(1-k)*200;G.drawImage(F.vampiro,Math.round(W/2-z/2),Math.round(Y-z/2),Math.round(z),Math.round(z))}}
  const b=t-K.pues;if(b>0){for(let i=0;i<14;i++){const p=(b*.5+hash(i))%1;heartAt(20+hash(i*3)*230,H*.95-p*360,(14+hash(i*5)*22)*Math.sin(p*Math.PI))}sticker(t,K.pues+.1,'¡gracias, David!',192,'#86ec6a',26)}
  bats(t,K.recom,18,21);if(t>K.ord)burst(t-K.ord,W/2,150,50,420,71,200,1)}
const plate=(t,t0,a,b,col,y=62)=>{const k=out((t-t0)/.3);if(k<=0)return;const q=236*k;box(W/2-q/2,y-24,q,58,'#241a3c',col);if(k>.9){text(a,W/2,y-6,26,col);const h=cl((t-t0-.3)/.5);G.fillStyle='#0b0912';G.fillRect(34,y+14,202,11);G.fillStyle='#4a1428';G.fillRect(36,y+16,198,7);G.fillStyle='#d8365a';G.fillRect(36,y+16,Math.round(198*h),7);G.fillStyle='#ff7a94';G.fillRect(36,y+16,Math.round(198*h),2)}};
function conde(t){const r=t-K.conde+.1;cave('vampiro',1.14+(t-K.les)*.012,1.25,W/2,170,0,false);
  if(t<K.conde-.1){dark(W/2,200,110,.9);view(t,{boss:'vampiro',an:{rise:1},pos:[0,6.8,15],look:[0,4.2,-6],shade:['#0d0612',.6]});bats(t,K.les-.3,20,31);return}
  let P={pos:[1.4-r*.5,6.7,15.4-r*.6],look:[0,4.4,-6]},an={rise:cl(1-back(r/.4),-.05,1),roar:cl(1-Math.abs(r-.6)/.4)},dd=[],sh=null;
  const nb=t-K.llena+.05,ro=t-K.roba+.1,ca=t-K.casa+.1,su=t-K.suya+.04;
  if(nb>0)P={pos:[-2+nb*.6,7.4,14],look:[0,4,-6]};
  if(ro>0){const g2=sm((ro-.12)/.5);P={pos:[2.2,6.4,13.4],look:[0,4,-5]};dd=[0,1,2].map(j=>j===1?{p:[lerp(0,.4,g2),lerp(1.1,6,g2)+Math.sin(g2*Math.PI)*2,lerp(2,-6,g2)],r:[ro*9,ro*7,0],s:1.3*(1-cl((ro-.55)/.12))+.001,skin:'codicia'}:{p:[(j-1)*2.6,1.1,1.5],r:[j,.4,j],s:1.2});}
  if(ca>0){P={pos:[Math.sin(ca*.8)*2.4,7-ca*.1,16-ca*1.5],look:[0,4.6,-6]};dd=[];an={bored:cl(ca-.4)}}
  if(su>0){P={pos:[0,7.1,lerp(12,6.6,back(su/.22))],look:[0,6.5,-6]};an={roar:1,rage:1};}
  view(t,{boss:'vampiro',an,...P,dd});
  if(nb>0&&ca<.6)fog(t,cl(nb/.6)*(1-cl(ca/.5)));if(r<1.2)burst(r-.05,W/2,220,54,430,81,160,1.1);
  if(t<K.llena-.05)plate(t,K.carm-.1,'CONDE CARMESÍ','',"#ff8a9a");
  if(ca<0){sticker(t,K.niebla-.03,'niebla',70,'#d0a0ff',28,K.roba-.1);sticker(t,K.roba-.03,'te roba un dado',70,'#ffd23f',26)}
  if(ca>0&&su<0)sticker(t,K.casa,'la casa siempre gana',70,'#ff8a9a',22);
  if(su>0){burst(su,W/2,200,40,460,91,100,.9);flashS(.9-su/.14,'#ff4a5a')}}
function armadura(t){const lit=t-K.pos+.04,mv=t-K.mueve+.03,re=t-K.sera+.05,de=t-K.dentro+.05;
  const L=re>0?1:0;cave('armadura',1.14,1.25,W/2,170,0,re>0);dark(W/2,185,re>0?230:lerp(80,120,cl(lit/.4)),re>0?.35:.93);
  let P={pos:[-3+(t-K.tod)*.35,7,14.5-(t-K.tod)*.45],look:[0,5,-6]},an={},ro=0;
  if(de>0)P={pos:[1.6-de*.5,8.2-de*.35,8.4-de*.7],look:[0,6.4,-6]};
  if(mv>0){ro=Math.sin(mv*40)*.05*Math.exp(-mv*5);P={pos:[0,7.6,lerp(9,5.8,back(mv/.16))],look:[0,7,-6]};an={roar:1,lunge:.5}}
  if(re>0){P={pos:[Math.sin(re*1.1)*3,7,15.2-re*.8],look:[0,5,-6]};an={roar:cl(1-Math.abs(re-.4)/.4)}}
  const visible=t>K.tod+.7;
  if(visible)view(t,{boss:'armadura',an,...P,roll:ro,shade:re>0?null:['#070a16',mv>0?.72:lerp(1,.9,cl((t-K.tod-.7)/2))],keep:lit>0?ghost:null});
  if(lit>0&&lit<.3)flashS(.35-lit,'#5affc0');
  if(re<0)for(let i=0;i<(lit>0?26:14);i++){const p=(t*.35+hash(i))%1;G.fillStyle=i%3?'#5affc0':'#d8ffee';const s=Math.ceil(4*(1-p)*hash(i*3)+.5);G.fillRect(Math.round(W/2+(hash(i*7)-.5)*190+Math.sin(t*2+i)*8),Math.round(330-p*300),s,s)}
  if(re>0){flashS(.9-re/.16,'#d8ffee');burst(re,W/2,200,50,440,101,120,1);sticker(t,K.prox-.03,'PRÓXIMAMENTE',72,'#5affc0',30);sticker(t,K.prox+.3,'modelo en proceso',110,'#fff6dc',16)}
  if(t<K.tod+.7){const n='...'.slice(0,1+Math.floor((t-K.tod)*2)%3);text(n,W/2,190,48,'#5affc0')}}
const ASK=['demonio','lobo','minotauro','kraken','dragon','cobra','reina','faraon'].filter(i=>F[i]);
function cta(t){const q=t-K.ytu;rays(t,PU,TE,210);rush(t,20,.5,200);
  const sel=Math.max(0,Math.floor(q/.24)),s0=140;const id=ASK[sel%ASK.length],c=q%.24;
  {const [c1,g1]=mk(s0,s0);g1.drawImage(F[id],0,0,s0,s0);g1.globalCompositeOperation='source-in';g1.fillStyle='#0d0818';g1.fillRect(0,0,s0,s0);const z=s0*(1+.12*Math.exp(-c*14))*back(q/.25);G.drawImage(c1,Math.round(W/2-z/2),Math.round(206-z/2),Math.round(z),Math.round(z));text('?',W/2,206+Math.sin(t*5)*3,64,'#ffd23f')}
  bubble(t,K.que+.2,52,128,()=>text('¡un…!',0,0,20,'#5a34a0','#fff6dc'),62,34);bubble(t,K.dej,222,140,()=>heartAt(0,0,30),50,40);bubble(t,K.dej+.35,44,286,()=>die2(),48,44);bubble(t,K.mejor,228,284,()=>bat(0,0,3,t),58,40);
  sticker(t,K.que-.02,'¿qué jefe quieres?',72,'#ffd23f',24);sticker(t,K.dej+.05,'en los comentarios',338,'#86ec6a',20,K.nos)}
const die2=()=>{const m=G.getTransform();G.setTransform(1,0,0,1,0,0);die(m.e,m.f,16,turner(.4,.6,.2));G.setTransform(m)};
/* ---- subtítulos ---- */
const LN=[];{let cur=[];for(const v of WD){cur.push(v);const n=cur.map(v=>v[0]).join(' ').length;if(/[.!?:…]$/.test(v[0])&&!/^5/.test(v[0])||/,$/.test(v[0])&&n>12||n>22){LN.push(cur);cur=[]}}if(cur.length)LN.push(cur)}
const hot=s=>/vampiro|matar|suya|roba|niebla/i.test(s)?'#ff7a8a':/poseída|setenta|cuatro|muchísimo|opus|5\.6|próximamente/i.test(s)?'#86ec6a':/nat|one|encantam|pociones|david|flores|conde|carmesí/i.test(s)?'#f294ff':'#ffd23f';
function subs(t){let i=-1;for(let j=0;j<LN.length;j++)if(t>=LN[j][0][1]-.06)i=j;if(i<0)return;const L=LN[i];if(t>L.at(-1)[2]+.6)return;const z=24,rows=[[]];let acc=0;for(const v of L){const q=width(v[0]+' ',z);if(acc+q>236&&acc){rows.push([]);acc=0}rows.at(-1).push([v,q]);acc+=q}
 rows.forEach((r,j)=>{let x=W/2-r.reduce((a,v)=>a+v[1],0)/2;r.forEach(([v,q])=>{const k=(t-v[1]+.05)/.12;if(k>0){const n=WD[WD.indexOf(v)+1],on=t<Math.min(v[2]+.2,n?n[1]-.04:99);text(v[0],x+(q-4)/2,374+j*28+(1-back(k))*10,z,on?hot(v[0]):'#fff6dc')}x+=q})})}
/* ---- montaje ---- */
const SC=[[0,hook,'vampiro'],[K.pero-.1,actual,'title'],[K.estoy-.08,vela,'title'],[K.nat,logo,'title'],[K.lanzas-.04,tiro,'minotauro'],[K.y1-.12,avance,'rata'],[K.prim-.05,antes,'goblin'],[K.antes-.05,setenta,'title'],[K.tamb-.05,nuevas,'title'],[K.enc-.2,encanto,'nigromante'],[w('las')-.12,pocion,'sapo'],[K.neta-.05,ia,'reloj'],[K.ahora-.06,ojos,'vampiro'],[K.david-.1,david,'vampiro'],[K.les-.06,conde,'vampiro'],[K.tod-.04,armadura,'armadura'],[K.ytu-.06,cta,'title'],[K.nos-.02,t=>{Object.assign(CUE,{nat:K.nos,one:w('mesa',2)-.1,tag:w('mesa',2)+.1});title(t)},'title']];
window.__SC=SC.map(s=>s[0]);
const HARD=new Set([logo,ia,ojos,armadura]);
const KICK=[[K.matar,9],[K.act,6],[K.nat,9],[K.one,7],[K.lanzas+.72,8],[K.v74+.6,6],[K.dado+.12,8],[K.mesa+.02,6],[K.pase+.02,6],[K.pase+.5,6],[K.pasar+.02,9],[K.opus,6],[K.conde,8],[K.suya,10],[K.pos,5],[K.mueve,9],[K.sera,6],[K.nos,9]];
window.__draw=t=>{G.setTransform(1,0,0,1,0,0);G.clearRect(0,0,W,H);let i=0;while(i<SC.length-1&&t>=SC[i+1][0])i++;SC[i][1](t);
  const n=SC[i+1];if(n&&!HARD.has(n[1])){const k=(t-n[0]+.2)/.2;if(k>0&&k<1)wipe(k,n[2],i*13+5,()=>n[1](n[0]))}
  let sh=0;for(const [s,p] of KICK)if(t>=s)sh+=p*Math.exp(-(t-s)*11);const X=Math.round(Math.sin(t*91)*sh),Y=Math.round(Math.cos(t*77)*sh);if(X||Y){sg.drawImage(cv,0,0);G.drawImage(sc2,X,Y)}
  subs(t);return cv};
