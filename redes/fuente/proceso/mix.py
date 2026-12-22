# voz + música medieval sintetizada (laúd, bordón, tambor) + efectos
import numpy as np,subprocess,wave
SR=44100;T=44.0;N=int(T*SR);rng=np.random.default_rng(7)
v=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','voz.mp3','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout,'<i2')/32768
v=v/np.abs(v).max()*.82;voz=np.zeros(N);voz[:len(v)]=v
m=np.zeros(N)
def put(x,t,g):
    i=int(t*SR)
    if i<N: n=min(len(x),N-i);m[i:i+n]+=x[:n]*g
def pluck(f,d=1.1):
    p=int(SR/f);buf=rng.uniform(-1,1,p);buf=np.convolve(buf,np.ones(4)/4,'same');out=np.zeros(int(d*SR))
    for i in range(0,len(out),p):
        out[i:i+p]=buf[:len(out[i:i+p])];buf=.496*(buf+np.roll(buf,-1))*.998
    return out
def drum(f,d):
    t=np.arange(int(d*SR))/SR;return np.sin(2*np.pi*f*t*(1+.6*np.exp(-t*30)))*np.exp(-t*14)+rng.normal(0,.12,len(t))*np.exp(-t*60)
hz=lambda n:440*2**((n-69)/12)
BAR=2.4;CH=[[50,57,62,65,69,65],[46,53,58,62,65,62],[48,55,60,64,67,64],[45,52,57,61,64,61]]
for k in range(int(T/BAR)+1):
    c=CH[k%4];t0=k*BAR
    for j,n in enumerate(c): put(pluck(hz(n)),t0+j*BAR/6,.3)
    tt=np.arange(int(BAR*SR))/SR;env=np.minimum(1,np.minimum(tt/.3,(BAR-tt)/.3))
    put(sum((2*((tt*hz(c[0]-12)*r)%1)-1) for r in (1,1.004,1.5))*env,t0,.02)
    for b,(f,g) in zip((0,.5,.75),((70,.5),(120,.2),(120,.25))): put(drum(f,.35),t0+b*BAR,g)
m=np.convolve(m,np.ones(5)/5,'same')
def blip(f,d=.09): t=np.arange(int(d*SR))/SR;return np.sin(2*np.pi*f*t*(1+t*4))*np.exp(-t*35)
for t in (12.05,13.65,14.8,15.7,16.45,17.65,18.6,19.5,21.0,23.5,28.8,30.55,32.55,34.75,38.5): put(drum(95,.4),t,.55)
for t in (12.3,17.75,18.7,19.6,21.9,29.3,31.2,39.0,39.6): put(blip(520),t,.2)
for t in (3.55,3.92,33.0): put(drum(55,.8),t,.9)
# la música baja cuando habla
env=np.convolve(np.abs(voz),np.ones(8820)/8820,'same');duck=1-.45*np.clip(env/.08,0,1)
m*=duck*(.038/np.sqrt(np.mean(m**2)))
y=voz+m;k=int(1.0*SR);y[-k:]*=np.linspace(1,0,k)
y=np.tanh(y*1.1)/np.tanh(1.1)*.95
w=wave.open('mix.wav','wb');w.setparams((1,2,SR,N,'NONE',''));w.writeframes((y*32767).astype('<i2').tobytes());w.close()
print('pico',round(np.abs(y).max(),2),'voz/música dB',round(20*np.log10(np.sqrt(np.mean(voz**2))/np.sqrt(np.mean(m**2))),1))
