// Local, additive mono source estimates. All branches use the input phase.
function separate(x,rate,progress=()=>{}){
 const N=1024,H=256,K=N/2,frames=Math.ceil((x.length+N)/H)
 const arr=n=>new Float32Array(n),out=Array.from({length:6},()=>new Int16Array(x.length))
 const window=arr(N),cs=arr(K),sn=arr(K),reverse=new Uint16Array(N)
 for(let i=0;i<N;i++){
  window[i]=Math.sin(Math.PI*(i+.5)/N)
  reverse[i]=(reverse[i>>1]>>1)|((i&1)<<9)
  if(i<K){cs[i]=Math.cos(2*Math.PI*i/N);sn[i]=Math.sin(2*Math.PI*i/N)}
 }
 function fft(a,b,inv){
  for(let i=0;i<N;i++){
   const j=reverse[i]
   if(j>i){const re=a[i],im=b[i];a[i]=a[j];a[j]=re;b[i]=b[j];b[j]=im}
  }
  for(let size=1;size<N;size*=2){
   const stride=K/size
   for(let i=0;i<N;i+=size*2)for(let j=i,w=0;j<i+size;j++,w+=stride){
    const l=j+size,u=cs[w],v=inv?sn[w]:-sn[w],re=a[l]*u-b[l]*v,im=a[l]*v+b[l]*u
    a[l]=a[j]-re;b[l]=b[j]-im;a[j]+=re;b[j]+=im
   }
  }
 }
 const bank=Array.from({length:21},()=>({a:arr(N),b:arr(N),mag:arr(K+1)}))
 function spectrum(f){
  const {a,b,mag}=bank[f%21],start=f*H-N
  b.fill(0)
  for(let i=0;i<N;i++)a[i]=(x[start+i]||0)*window[i]
  fft(a,b,false)
  for(let i=0;i<=K;i++)mag[i]=Math.sqrt(a[i]*a[i]+b[i]*b[i])
 }
 const masks=out.map(()=>arr(K+1)),sums=out.map(()=>arr(N)),re=arr(N),im=arr(N)
 const harmonic=arr(K+1),medianBuf=arr(9)
 function median(){
  for(let j=1;j<9;j++){
   const v=medianBuf[j];let i=j
   while(i>0&&medianBuf[i-1]>v){medianBuf[i]=medianBuf[i-1];i--}
   medianBuf[i]=v
  }
  return medianBuf[4]
 }
 for(let f=0;f<10;f++)spectrum(f)
 for(let f=0;f<frames;f++){
  spectrum(f+10)
  const {a,b,mag}=bank[f%21]
  // Median persistence over time versus vertical spread across frequency.
  for(let k=0;k<=K;k++){
   for(let j=0;j<9;j++)medianBuf[j]=bank[(f+21+(j-4)*2)%21].mag[k]
   const time=median()
   for(let j=0;j<9;j++)medianBuf[j]=mag[Math.max(0,Math.min(K,k+j-4))]
   const spread=median(),flux=Math.max(0,mag[k]-time*1.6)
   const p=1.35*spread+.95*flux
   harmonic[k]=time*time/(time*time+p*p+1e-14)
  }
  // Score candidate fundamentals by summing energy at aligned partials.
  function pitch(lo,hi){
   let best=0,note=0
   for(let k=lo;k<=hi;k++){
    let score=0
    for(let n=1;n<=6;n++)score+=mag[k*n]*harmonic[k*n]/n
    score*=Math.sqrt(harmonic[k]*mag[k])
    if(score>best){best=score;note=k}
   }
   return note
  }
  const split=Math.round(175*N/rate),low=pitch(2,split),high=pitch(split+1,Math.min(77,Math.ceil(1200*N/rate)))
  function series(k,note){
   if(!note)return 0
   const n=Math.max(1,Math.round(k/note))
   return n>10?0:1/(1+((k-note*n)/(1+.14*n))**4)
  }
  for(let k=0;k<=K;k++){
   const hz=k*rate/N,h=harmonic[k],perc=1-h
   const kick=1/(1+(hz/155)**5),hat=1/(1+(3450/(hz+1))**4)
   const bass=Math.max(1/(1+(hz/164)**8),.64*series(k,low)/(1+(hz/530)**3))
   const lead=series(k,high)
   masks[0][k]=perc*kick
   masks[1][k]=perc*(1-kick)*(1-hat)
   masks[2][k]=perc*(1-kick)*hat
   masks[3][k]=h*bass
   masks[4][k]=h*(1-bass)*lead
   masks[5][k]=h*(1-bass)*(1-lead)
  }
  for(let z=0;z<6;z++){
   const m=masks[z],sum=sums[z]
   for(let k=0;k<N;k++){const w=m[k>K?N-k:k];re[k]=a[k]*w;im[k]=b[k]*w}
   fft(re,im,true)
   for(let k=0;k<N;k++)sum[k]+=re[k]*window[k]/(2*N)
   const start=f*H-N
   if(start>=0)for(let i=0;i<H&&i+start<x.length;i++)out[z][start+i]=Math.round(32767*Math.max(-1,Math.min(1,sum[i])))
   sum.copyWithin(0,H);sum.fill(0,N-H)
  }
  if(f%128===0)progress(f/frames)
 }
 return out
}
if(typeof module!=='undefined')module.exports={separate}
if(typeof self!=='undefined'&&typeof document==='undefined'){
 self.onmessage=({data:{x,rate}})=>{
  const tracks=separate(x,rate,progress=>self.postMessage({progress}))
  self.postMessage({tracks},tracks.map(a=>a.buffer))
 }
}

// Average over source samples before reducing rate to limit working memory.
function reduceMix(samples,rate){
 const factor=Math.max(1,Math.round(rate/23000))
 const x=new Float32Array(Math.ceil(samples.length/factor))
 for(let i=0;i<samples.length;i++)x[Math.floor(i/factor)]+=samples[i]/factor
 return {x,rate:rate/factor}
}
function sectionPosition(start,elapsed,a,b,loop){
 const t=start+elapsed
 return loop&&t>=b?a+(t-b)%(b-a):Math.min(t,b)
}
if(typeof module!=='undefined')Object.assign(module.exports,{reduceMix,sectionPosition})
