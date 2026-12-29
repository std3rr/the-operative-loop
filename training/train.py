"""Rebuild Lite with OPENBLAS_NUM_THREADS=1 python training/train.py in repo root."""
import numpy as np
from scipy.signal import butter,sosfilt
import json,base64
R=22050; N=1024; H=256
rng=np.random.default_rng(7462)
u=rng.uniform
def mixture():
    n=R*2
    stems=np.zeros((6,n))
    for k in range(6):
        if u()<.12: continue
        for onset in np.arange(u(0,.35),1.96,u(.13,.62) if k<3 else u(.3,.9)):
            i=int(onset*R)
            t=np.arange(min(n-i,int(R*(.4 if k<3 else u(.24,.95)))))/R
            noise=rng.standard_normal(len(t))
            if k==0:
                x=np.sin(6.283*(u(37,87)*t+u(.4,4)*(1-np.exp(-u(22,72)*t))))*np.exp(-u(9,26)*t)+noise*u(.01,.25)*np.exp(-120*t)
            if k==1:
                x=(np.sin(6.283*u(145,325)*t)*u(.25,1)+sosfilt(butter(2,[u(100,650),u(2200,9700)],fs=R,btype='bandpass',output='sos'),noise))*np.exp(-u(12,35)*t)
            if k==2:
                x=sosfilt(butter(3,u(2800,7300),fs=R,btype='high',output='sos'),noise)*np.exp(-u(10,110)*t)
            if k>=3:
                x=0
                for _ in range(1 if k!=5 else rng.integers(1,5)):
                    f=u(*[(38,152),(100,470),(123,980)][k-3])
                    phase=np.cumsum(f*(1+u(0,.031 if k==4 else .003)*np.sin(6.283*u(4,7)*t)+u(-.08,.08)*np.exp(-35*t)))*6.283/R
                    roll=u(.7,1.9)
                    form=[u(330,930),u(950,2300),u(2400,3650)]
                    for j in range(1,min(35,int(9200/f))):
                        amp=1/j**roll
                        if k==4: amp=(.065+sum(np.exp(-((j*f-p)/w)**2) for p,w in zip(form,[105,155,210])))/j**.65
                        x+=amp*np.sin(phase*j+u(0,6.28))
                x*=np.minimum(1,t/u(.002,.09))*np.exp(-u(.2,4)*t)*np.minimum(1,(t[-1]-t)/.04)
            x=x/max(.01,np.max(abs(x)))
            stems[k,i:i+len(t)]+=x*u(.13,.93)
    return stems
def examples(s=None):
    if s is None: s=mixture()
    z=np.fft.rfft(np.lib.stride_tricks.sliding_window_view(s,N,axis=1)[:,::H]*np.sin(np.pi*(np.arange(N)+.5)/N))
    a=abs(z.sum(0)); power=abs(z)**2
    y=power.sum(0)
    # Draw both high-energy bins and weaker harmonics.
    p=(y**.53+.15*y**.23);p=p.ravel();p/=p.sum()
    i,k=np.unravel_index(rng.choice(p.size,1800,p=p),y.shape)
    def val(t,b):return a[t.clip(0,len(a)-1),b.clip(0,512)]
    m=a[i,k]; peak=a[i].max(axis=1)
    def diff(b):return np.clip(np.log((b+.0001)/(m+.0001)),-4,4)*.5
    features=[np.log1p(k)*.7-2,k/256,diff(peak)]
    for d in [-9,-4,-1,1,4,9]:features.append(diff(val(i+d,k)))
    for d in [-6,-2,-1,1,2,6]:features.append(diff(val(i,k+d)))
    for b in [k//2,k//3,k*2,k*3]:
        features.append(diff(np.maximum.reduce([val(i,b+d) for d in [-1,0,1]])))
    for lo,hi in [(1,7),(7,23),(23,80),(80,165),(165,513)]:
        env=np.sqrt((a[:,lo:hi]**2).sum(axis=1))
        features.extend([diff(env[i]),np.clip(np.log((env[i]+.0001)/(env[np.maximum(0,i-4)]+.0001)),-4,4)*.5])
    return np.stack(features,1).astype('f'),(power[:,i,k]/y[i,k]).T.astype('f')
def fit(data,validation_count=20,epochs=20,output='lite-weights.js'):
    x,y=[np.concatenate(v) for v in zip(*data)]
    print('training',x.shape,flush=True)
    split=sum(len(block[0]) for block in data[:-validation_count])
    val=x[split:],y[split:];x,y=x[:split],y[:split]
    params=[]
    for a,b in [(29,32),(32,20),(20,6)]:params.extend([(rng.normal(size=(a,b))*np.sqrt(2/a)).astype('f'),np.zeros(b,'f')])
    mom=[0]*6;var=[0]*6;step=0
    def forward(x,p):
        a=np.maximum(0,x@p[0]+p[1]);b=np.maximum(0,a@p[2]+p[3])
        z=b@p[4]+p[5];q=np.exp(z-z.max(1,keepdims=True))
        return a,b,q/q.sum(1,keepdims=True)
    for epoch in range(epochs):
        order=rng.permutation(len(x))
        for idx in np.array_split(order,min(500,len(order))):
            v=x[idx];a,b,q=forward(v,params);d=(q-y[idx])/len(idx)
            db=(d@params[4].T)*(b>0);da=(db@params[2].T)*(a>0)
            step+=1
            for j,g in enumerate([v.T@da,da.sum(0),a.T@db,db.sum(0),b.T@d,d.sum(0)]):
                mom[j]=.9*mom[j]+.1*g;var[j]=.999*var[j]+.001*g*g
                params[j]-=(.002 if epoch<15 else .00065)*mom[j]/(np.sqrt(var[j])+1e-8)
        quant=[];decoded=[]
        for p in params:
            scale=float(abs(p).max()/127)
            q=np.rint(p/scale).astype('int8')
            quant.append([scale,base64.b64encode(q.tobytes()).decode()])
            decoded.append(q.astype('f')*scale)
        pred=forward(val[0],decoded)[2]
        print(epoch,'held out top class',np.mean(pred.argmax(1)==val[1].argmax(1)),flush=True)
        with open(output,'w') as stream:
            stream.write('const liteWeights='+json.dumps(quant)+';\nif(typeof module!=="undefined")module.exports=liteWeights\n')

if __name__ == '__main__':
    fit([examples() for _ in range(450)])
