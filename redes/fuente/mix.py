import numpy as np,subprocess,wave,json
SR=44100
V=1.12;f_=lambda k:subprocess.run(['ffmpeg','-v','error','-i','song2.mp3',*k,'-ac','2','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout
x=np.frombuffer(f_([]),'<i2').reshape(-1,2)/32768
# fuera la pausa larga: de "uno" directo a los tambores del final
a,b,f=int(15.6*SR),int(17.6*SR),int(.12*SR);w=np.linspace(0,1,f)[:,None]
y=np.concatenate([x[:a-f],x[a-f:a]*np.sqrt(1-w)+x[b-f:b]*np.sqrt(w),x[b:]])
y=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-af',f'atempo={V}','-f','s16le','-'],input=(y*32767).astype('<i2').tobytes(),capture_output=True).stdout,'<i2').reshape(-1,2)/32768
C=json.load(open('cue.json'))['CUE'];N=int(C['end']*SR);mix=np.zeros((N,2));mix[:min(N,len(y))]=y[:N]
rng=np.random.default_rng(3)
t_=lambda d:np.arange(int(d*SR))/SR
def put(s,t,g=.3,pan=0):
    g*=.5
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
t=t_(.5);put(crunch(lp(rng.standard_normal(len(t)),4)*np.exp(-t*7)*(t/.03).clip(0,1)),C['vela']-.03,.5)
for i,d in enumerate(C['dive']): put(whoosh(.55),d-.4,.55,(-1)**i*.4)
for k in range(3): put(boom(.22,70),C['vida']+k*.25,.32-.06*k)
for i,(s,p) in enumerate(zip(C['sit'],[210,130,70,160,100])): put(growl(p),s+.08,.3,(-1)**i*.3);put(boom(.25,80),s+.1,.25)
put(whoosh(.6),C['dados2']-.05,.7)
q=C['uno0']+.05;s=.05
while q<C['uno']-.02: put(knock(900),q,.22);q+=s;s*=1.17
put(boom(.5,60),C['uno'],.5)
put(boom(1.1,110),C['nat'],.28);put(boom(.9,120),C['one'],.22);
# cola: la última nota se va apagando
e=np.ones(N);k=int(.7*SR);e[-k:]=np.linspace(1,0,k);mix*=e[:,None]
mix=np.tanh(mix*1.15);mix*=.89/np.abs(mix).max()
with wave.open('mix.wav','wb') as w_: w_.setnchannels(2);w_.setsampwidth(2);w_.setframerate(SR);w_.writeframes((mix*32767).astype('<i2').tobytes())
print('pico',np.abs(mix).max())
