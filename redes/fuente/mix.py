import numpy as np,subprocess,wave,json
SR=44100
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','song.mp3','-ac','2','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout,'<i2').reshape(-1,2)/32768
m=x.mean(1)
# periodo exacto del compás de 4 s
seg=m[2*SR:3*SR];best=max(range(int(3.9*SR),int(4.1*SR),2),key=lambda k:float(seg@m[2*SR+k:3*SR+k]));P=best
c=float(seg@m[2*SR+P:3*SR+P])/np.sqrt(float(seg@seg)*float(m[2*SR+P:3*SR+P]@m[2*SR+P:3*SR+P]));print('periodo',P/SR,'parecido',round(c,3))
a=int(7.86*SR);b=int(11.5*SR);f=int(.03*SR);w=np.linspace(0,1,f)[:,None]
y=x.copy();y[a:b]=x[a-P:b-P]
y[a:a+f]=x[a:a+f]*(1-w)+x[a-P:a-P+f]*w; y[b:b+f]=x[b-P:b-P+f]*(1-w)+x[b:b+f]*w
N=15*SR;mix=np.zeros((N,2));mix[:min(N,len(y))]=y[:N]
C=json.load(open('cue.json'))['CUE'];rng=np.random.default_rng(3)
t_=lambda d:np.arange(int(d*SR))/SR
def put(s,t,g=.3,pan=0):
    g*=.55
    i=int(t*SR);n=min(len(s),N-i);mix[i:i+n,0]+=s[:n]*g*(1-max(0,pan));mix[i:i+n,1]+=s[:n]*g*(1+min(0,pan))
def lp(s,k):
    for _ in range(2):
        cs=np.cumsum(np.insert(s,0,np.zeros(k)));s=(cs[k:]-cs[:-k])/k
    return s
def crunch(s,b=5,h=5): return np.repeat(np.round(s[::h]*2**b)/2**b,h)[:len(s)]
def whoosh(d): t=t_(d);n=rng.standard_normal(len(t));return crunch((lp(n,6)-lp(n,60))*np.sin(np.pi*(t/d)**1.8)**2*1.6)
def knock(p): t=t_(.09);return crunch((np.sin(2*np.pi*p*t*(1-t*2))+.5*rng.standard_normal(len(t)))*np.exp(-t*60))
def boom(d=.7,p=95): t=t_(d);return np.sin(2*np.pi*(p*(1-np.exp(-t*9))/9+34*t))*np.exp(-t*5)+lp(rng.standard_normal(len(t)),8)*np.exp(-t*16)
def blip(fs,dt=.06):
    return np.concatenate([np.sign(np.sin(2*np.pi*q*t_(dt)))*np.exp(-t_(dt)*18) for q in fs])*.5
def growl(p): t=t_(.34);s=np.sign(np.sin(2*np.pi*p*t+3*np.sin(2*np.pi*23*t)))+lp(rng.standard_normal(len(t)),5);return crunch(lp(s,10)*np.sin(np.pi*t/.34)**.7)
for i,d in enumerate([0,.13,.26]):
    b=C['dados']-.12+d+.26
    for k,(q,g) in enumerate([(0,.4),(.3,.26),(.5,.15),(.62,.09)]): put(knock(700-90*i),b+q,g,[-.5,.5,-.2][i])
t=t_(.5);put(crunch(lp(rng.standard_normal(len(t)),4)*np.exp(-t*7)*(t/.03).clip(0,1)),C['vela']-.03,.5);put(blip([660,880,1320]),C['vela'],.12)
for i,d in enumerate(C['dive']): put(whoosh(.55),d-.4,.55,(-1)**i*.4)
for k in range(3): put(boom(.22,70),C['vida']+k*.25,.32-.06*k)
for i,(s,p) in enumerate(zip(C['sit'],[210,130,70,160,100])): put(growl(p),s+.08,.3,(-1)**i*.3);put(boom(.25,80),s+.1,.25)
put(whoosh(.6),C['dados2']-.05,.7)
q=C['uno0']+.05;s=.05
while q<C['uno']-.02: put(knock(900),q,.22);q+=s;s*=1.17
put(boom(.5,60),C['uno'],.5);put(blip([392,370,349],.09),C['uno']+.05,.16)
put(boom(1.1,110),C['nat'],.4);put(boom(.9,120),C['one'],.35);
put(blip([523,659,784,1046,1318],.07),C['one']+.05,.13)
for i in range(24): put(blip([880+rng.integers(0,5)*110],.02),C['tag']+i/34*1.02,.05)
# cola: la última nota se va apagando
e=np.ones(N);k=int(.5*SR);e[-k:]=np.linspace(1,0,k);mix*=e[:,None]
mix=np.tanh(mix*1.15);mix*=.89/np.abs(mix).max()
with wave.open('mix.wav','wb') as w_: w_.setnchannels(2);w_.setsampwidth(2);w_.setframerate(SR);w_.writeframes((mix*32767).astype('<i2').tobytes())
print('pico',np.abs(mix).max())
