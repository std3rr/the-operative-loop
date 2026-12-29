// Standalone local separator. Weights are signed 8-bit, computation is float32.
if(typeof importScripts==='function')importScripts('recognition.js?v=052','lite-weights.js?v=052')
function maskNetwork(){
 const packed=typeof module==='undefined'?liteWeights:require('./lite-weights.js')
 const [w1,b1,w2,b2,w3,b3]=packed.map(([scale,str])=>{
  const raw=atob(str)
  return Float32Array.from(raw,c=>((c.charCodeAt(0)<<24)>>24)*scale)
 })
 const x=new Float32Array(29),a=new Float32Array(32),b=new Float32Array(20),p=new Float32Array(6)
 function dense(input,w,bias,output){
  output.set(bias)
  for(let i=0,j=0;i<input.length;i++){
   const v=input[i]
   if(!v){j+=output.length;continue}
   for(let k=0;k<output.length;k++)output[k]+=v*w[j++]
  }
  if(output!==p)for(let k=0;k<output.length;k++)if(output[k]<0)output[k]=0
 }
 function run(){
  dense(x,w1,b1,a);dense(a,w2,b2,b);dense(b,w3,b3,p)
  const max=Math.max(p[0],p[1],p[2],p[3],p[4],p[5])
  let sum=0
  for(let i=0;i<6;i++)sum+=p[i]=Math.exp(p[i]-max)
  for(let i=0;i<6;i++)p[i]/=sum
  return p
 }
 return {x,run}
}
function liteSeparate(samples,rate,progress=()=>{}){
 const engine=typeof module==='undefined'?spectrumEngine:require('./recognition.js').spectrumEngine
 const {win,re,im,load,transform}=engine(rate)
 const net=maskNetwork(),x=net.x
 const N=1024,H=256,K=513,length=samples.length
 const stems=Array.from({length:6},()=>new Int16Array(length)),masks=stems.map(()=>new Float32Array(K)),sums=stems.map(()=>new Float32Array(N))
 const ring=Array.from({length:19},()=>({mag:new Float32Array(K),bands:new Float32Array(5)}))
 const edges=[1,7,23,80,165,513],before=[-9,-4,-1,1,4,9],adj=[-6,-2,-1,1,2,6]
 const freqs=Float32Array.from({length:K},(_,k)=>.7*Math.log1p(k*rate/22050)-2)
 const frameCount=Math.ceil(length/H)+3
 const frame=f=>ring[(Math.min(frameCount-1,Math.max(0,f)))%19]
 function read(f){
  if(f>=frameCount)return
  load(samples,(f-3)*H)
  const row=frame(f)
  for(let k=0;k<K;k++)row.mag[k]=Math.sqrt(re[k]**2+im[k]**2)
  for(let band=0;band<5;band++){
   let total=0
   for(let k=edges[band];k<edges[band+1];k++)total+=row.mag[k]**2
   row.bands[band]=Math.sqrt(total)
  }
 }
 const bound=v=>Math.min(2,Math.max(-2,v*.5))
 const harmonic=(z,k)=>Math.max(z[Math.max(0,Math.min(512,k-1))],z[Math.min(512,k)],z[Math.min(512,k+1)])
 const log=v=>Math.log(v+.0001)
 const real=new Float32Array(N),imag=new Float32Array(N),history=before.map(()=>null),change=new Float32Array(5)
 for(let f=0;f<9;f++)read(f)
 for(let f=0;f<frameCount;f++){
  read(f+9)
  const {mag,bands}=frame(f),prev=frame(f-4)
  for(let j=0;j<6;j++)history[j]=frame(f+before[j]).mag
  for(let j=0;j<5;j++)change[j]=bound(log(bands[j])-log(prev.bands[j]))
  let peak=0
  for(let k=0;k<K;k++)peak=Math.max(peak,mag[k])
  for(let k=0;k<K;k++){
   if(mag[k]<peak*.00035||mag[k]<1e-7){
    for(let j=0;j<6;j++)masks[j][k]=+(j===5)
    continue
   }
   const ref=log(mag[k])
   x[0]=freqs[k];x[1]=k*rate/(256*22050);x[2]=bound(log(peak)-ref)
   for(let j=0;j<6;j++){
    x[j+3]=bound(log(history[j][k])-ref)
    x[j+9]=bound(log(mag[Math.min(512,Math.max(0,k+adj[j]))])-ref)
   }
   x[15]=bound(log(harmonic(mag,k>>1))-ref)
   x[16]=bound(log(harmonic(mag,Math.floor(k/3)))-ref)
   x[17]=bound(log(harmonic(mag,2*k))-ref)
   x[18]=bound(log(harmonic(mag,3*k))-ref)
   for(let j=0;j<5;j++){x[19+2*j]=bound(log(bands[j])-ref);x[20+2*j]=change[j]}
   const probs=net.run()
   for(let j=0;j<6;j++)masks[j][k]=probs[j]
  }
  const start=(f-3)*H
  load(samples,start);real.set(re);imag.set(im)
  for(let j=0;j<6;j++){
   const mask=masks[j],sum=sums[j]
   for(let k=0;k<N;k++){
    const gain=mask[Math.min(k,N-k)]
    re[k]=real[k]*gain;im[k]=imag[k]*gain
   }
   transform(true)
   for(let k=0;k<N;k++)sum[k]+=win[k]*re[k]/2048
   if(start>=0)for(let i=0;i<H&&i+start<length;i++)stems[j][i+start]=Math.round(32767*Math.min(1,Math.max(-1,sum[i])))
   sum.copyWithin(0,H);sum.fill(0,N-H)
  }
  if(f%50===0)progress(f/frameCount)
 }
 return stems
}
if(typeof module!=='undefined')module.exports={liteSeparate}
if(typeof self!=='undefined'&&typeof document==='undefined'){
 self.onmessage=({data:{x,rate}})=>{
  const tracks=liteSeparate(x,rate,progress=>self.postMessage({progress}))
  self.postMessage({tracks},tracks.map(a=>a.buffer))
 }
}
