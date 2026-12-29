"""Generate held-out probes and compare stem error in the actual JS engines."""
import subprocess
import numpy as np
import train
train.rng=np.random.default_rng(50129)
test=np.stack([train.mixture() for _ in range(20)])
test/=np.max(abs(test.sum(1)),axis=1)[:,None,None]*1.05
script="""
const input=require('fs').readFileSync(0)
const x=new Float32Array(input.buffer,input.byteOffset,input.length/4)
const methods=[require('./separate.js').separate,require('./lite.js').liteSeparate]
for(const method of methods)for(let i=0;i<x.length;i+=44100){
 const out=method(x.subarray(i,i+44100),22050)
 for(const stem of out)process.stdout.write(Buffer.from(stem.buffer))
}
"""
data=subprocess.check_output(['node','-e',script],input=test.sum(1).astype('<f4').tobytes())
est=np.frombuffer(data,dtype='<i2').reshape((2,)+test.shape)/32767.
for name,pred in zip(['Quick','Lite'],est):
    err=((pred-test)**2).sum((0,2));p=(test**2).sum((0,2))
    print(name,'pooled SDR in dB',np.round(10*np.log10(p/err),2),'total',round(10*np.log10(p.sum()/err.sum()),2))
