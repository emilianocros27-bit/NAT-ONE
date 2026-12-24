# voz de ElevenLabs + música medieval y efectos sintetizados
import numpy as np,subprocess,wave,json
SR=44100;T=86.0;N=int(T*SR);rng=np.random.default_rng(7);K=json.load(open('keys.json'));SC=K['SC'];K=K['K']
v=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','v1.mp3','-ac','1','-ar',str(SR),'-af','atempo=1.06,highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=2','-f','s16le','-'],capture_output=True).stdout,'<i2')/32768
v=v/np.abs(v).max()*.85;voz=np.zeros(N);voz[:min(N,len(v))]=v[:N]
m=np.zeros(N);fx=np.zeros(N)
def add(b,x,t,g):
    i=int(t*SR)
    if 0<=i<N: n=min(len(x),N-i);b[i:i+n]+=x[:n]*g
t_=lambda d:np.arange(int(d*SR))/SR
hz=lambda n:440*2**((n-69)/12)
def pluck(f,d=1.1):
    p=int(SR/f);b=np.convolve(rng.uniform(-1,1,p),np.ones(4)/4,'same');o=np.zeros(int(d*SR))
    for i in range(0,len(o),p): o[i:i+p]=b[:len(o[i:i+p])];b=.496*(b+np.roll(b,-1))*.998
    return o
def drum(f,d): t=t_(d);return np.sin(2*np.pi*f*t*(1+.6*np.exp(-t*30)))*np.exp(-t*14)+rng.normal(0,.12,len(t))*np.exp(-t*60)
def organ(f,d):
    t=t_(d);return sum(np.sin(2*np.pi*f*h*t+.3*np.sin(2*np.pi*5*t))/h for h in (1,2,3,4,6))*np.minimum(1,np.minimum(t/.08,(d-t)/.2))*.5
def lp(s,k):
    for _ in range(2): c=np.cumsum(np.insert(s,0,np.zeros(k)));s=(c[k:]-c[:-k])/k
    return s
crunch=lambda s,b=5,h=5:np.repeat(np.round(s[::h]*2**b)/2**b,h)[:len(s)]
def whoosh(d): t=t_(d);n=rng.standard_normal(len(t));return crunch((lp(n,6)-lp(n,60))*np.sin(np.pi*(t/d)**1.8)**2*1.6)
def boom(d=.7,p=95): t=t_(d);return np.sin(2*np.pi*(p*(1-np.exp(-t*9))/9+34*t))*np.exp(-t*5)+lp(rng.standard_normal(len(t)),8)*np.exp(-t*16)
def growl(p,d=.6): t=t_(d);s=np.sign(np.sin(2*np.pi*p*t+3*np.sin(2*np.pi*23*t)))+lp(rng.standard_normal(len(t)),5);return crunch(lp(s,10)*np.sin(np.pi*t/d)**.7)
def blip(f,d=.09): t=t_(d);return np.sin(2*np.pi*f*t*(1+t*4))*np.exp(-t*35)
def knock(p): t=t_(.09);return crunch((np.sin(2*np.pi*p*t*(1-t*2))+.5*rng.standard_normal(len(t)))*np.exp(-t*60))
def glass(): t=t_(.5);return sum(np.sin(2*np.pi*f*t)*np.exp(-t*q) for f,q in ((2300,14),(3170,18),(4210,22),(5230,30)))*.3+lp(rng.standard_normal(len(t)),2)*np.exp(-t*30)*.7
def chime(fs): 
    o=np.zeros(int(1.2*SR))
    for i,f in enumerate(fs): add(o,np.sin(2*np.pi*f*t_(.8))*np.exp(-t_(.8)*6),i*.06,.4)
    return o
# música por tramos: aventura / tensión / conde / susurro / aventura
B=60/112*2;mood=lambda t:'t' if t<K['matar'] or K['ahora']-.1<=t<K['david']-.1 else 'c' if K['matar']<=t<K['pero']-.1 or K['les']<=t<K['tod'] else 's' if K['tod']<=t<K['sera'] else 'a'
CH=[[50,57,62,65,69,65],[46,53,58,62,65,62],[48,55,60,64,67,64],[45,52,57,61,64,61]];HM=[[50,53,57],[46,50,53],[43,46,50],[45,49,52]]
k=0;t0=0
while t0<T:
    c=CH[(k//1)%4];q=mood(t0)
    for j in range(6):
        tt=t0+j*B/6;mq=mood(tt)
        if mq=='a': add(m,pluck(hz(c[j])),tt,.32);(j%2==0) and add(m,pluck(hz(c[j]+12),.7),tt,.12)
        if mq=='c' and j%3==0:
            for n in HM[k%4]: add(m,organ(hz(n),B/2*.95),tt,.09)
        if mq=='c' and j in(0,2,3,5): add(m,drum(62,.3),tt,.6)
        if mq=='a' and j in(0,3): add(m,drum((70,120)[j//3],.35),tt,(.5,.24)[j//3])
        if mq in'ts' and j in(0,1): add(m,drum(48,.4),tt,.55 if j==0 else .35)
    if q in'ts':
        t=t_(B);add(m,(np.sin(2*np.pi*36.7*t)+.5*np.sin(2*np.pi*55.2*t)+.12*np.sin(2*np.pi*(587+6*np.sin(2*np.pi*.7*t))*t*0+2*np.pi*293*t))*np.minimum(1,np.minimum(t/.1,(B-t)/.1)),t0,.16)
    k+=1;t0+=B
m=np.convolve(m,np.ones(4)/4,'same')
for i,s in enumerate(SC[1:]): add(fx,whoosh(.45),s-.3,.3)
add(fx,growl(70,1.1),K['matar']-.03,.34);add(fx,boom(1,110),K['matar']-.05,.5)
for t in np.arange(.2,3.8,.28): add(fx,whoosh(.09),t,.12)
for t in (.12,2.35): add(fx,blip(620),t,.25)
add(fx,chime((523,659,784,1047)),K['act'],.2);add(fx,boom(.5,90),K['act'],.3)
for d in (0,.13,.26): [add(fx,knock(700-300*d),K['estoy']+.39+d+q,g*.5) for q,g in ((0,.6),(.3,.4),(.5,.2))]
add(fx,boom(1,110),K['nat'],.42);add(fx,boom(.8,120),K['one'],.34)
for i,q in enumerate((.72,.78,.86,1.0,1.1,1.2)): add(fx,knock(640-40*i),K['lanzas']+q,.42-.05*i)
add(fx,growl(88,.5),K['lanzas']+.76,.28);add(fx,boom(.6),K['monst'],.36)
L=(K['px']+.75-K['prim']+.05)/3
for i in range(3): add(fx,whoosh(.5),K['prim']-.05+i*L+.35,.4);add(fx,blip(660),K['prim']+i*L+.55,.22);add(fx,growl((190,75,95)[i],.4),K['prim']+i*L+.95,.2)
for i in range(24): add(fx,blip(420+i*14,.05),K['v24']-.35+i*.018,.1)
for i in range(50): add(fx,blip(500+i*18,.05),K['v74']-.12+(i*.013),.09)
add(fx,boom(.8),K['v74']+.55,.36);add(fx,chime((587,740,880,1175)),K['v74']+.55,.2)
add(fx,chime((440,554,659)),K['tamb']+.1,.12)
add(fx,whoosh(.5),K['dado']-.3,.4);add(fx,boom(.7),K['dado']+.12,.4);add(fx,chime((659,784,988,1319)),K['dado']+.14,.22)
for i in range(5): add(fx,blip(520+i*90,.12),K['ese']+.1+(i)*.31,.2)
for a,b in ((K['avi']-.1,K['mesa']+.02),(K['pase']-.45,K['pase']+.02),(K['pase']+.05,K['pase']+.5),(K['pasar']-.42,K['pasar']+.02)): add(fx,whoosh(b-a),a,.3);add(fx,glass(),b,.34);add(fx,boom(.4,80),b,.25)
add(fx,growl(82,.5),K['pasar']+.05,.26)
for i in range(38): add(fx,blip(900+(i*37%5)*120,.03),K['neta']+.2+i*.055,.07)
add(fx,chime((523,784,1047,1568)),K['opus'],.2);add(fx,boom(.6),K['opus'],.32)
for i in range(6): add(fx,blip(480+i*70),K['poreso']+i*.45,.14)
add(fx,growl(58,.9),K['vamp']-.1,.18);add(fx,chime((587,740,880)),K['pues']+.1,.16);add(fx,blip(700),K['recom'],.16)
add(fx,boom(1.2,110),K['conde']-.08,.52);add(fx,growl(66,.9),K['conde']+.3,.2);add(fx,whoosh(1.2),K['llena'],.3);add(fx,whoosh(.5),K['roba'],.4);add(fx,blip(300,.2),K['roba']+.45,.3)
add(fx,growl(62,1),K['suya']-.02,.32);add(fx,boom(1),K['suya']-.04,.5)
add(fx,boom(1.1,70),K['pos']-.04,.4);add(fx,knock(1900),K['mueve']-.03,.4);add(fx,knock(1500),K['mueve']+.08,.3);add(fx,growl(52,.6),K['mueve'],.26);add(fx,boom(.9),K['sera']-.05,.46);add(fx,chime((440,523,659)),K['prox'],.14)
for a in (K['que']+.2,K['dej'],K['dej']+.35,K['mejor']): add(fx,blip(640),a,.2)
add(fx,boom(1.1,110),K['nos'],.46);add(fx,boom(.9,120),SC[-1]+.9,.3)
env=np.convolve(np.abs(voz),np.ones(8820)/8820,'same');duck=1-.45*np.clip(env/.08,0,1)
m*=duck*(.05/np.sqrt(np.mean(m**2)));fx*=(1-.25*np.clip(env/.08,0,1))*.8
y=voz+m+fx;q=int(1.1*SR);y[-q:]*=np.linspace(1,0,q);y=np.tanh(y*1.1)/np.tanh(1.1)*.95
w=wave.open('mix.wav','wb');w.setparams((1,2,SR,N,'NONE',''));w.writeframes((y*32767).astype('<i2').tobytes());w.close()
r=lambda x:np.sqrt(np.mean(x**2));print('pico',round(np.abs(y).max(),2),'voz/música',round(20*np.log10(r(voz)/r(m)),1),'dB, voz/efectos',round(20*np.log10(r(voz)/r(fx)),1),'dB')
