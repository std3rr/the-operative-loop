// Recognition operates on 20 ms frames, independent of the display zoom.
const specBands=96
const specHz=b=>32*(Math.pow(321,b/specBands)-1)
const specBin=f=>specBands*Math.log(1+f/32)/Math.log(321)
function spectrumEngine(rate){
 const N=1024,win=new Float32Array(N),re=win.slice(),im=win.slice(),cos=win.slice(),sin=win.slice(),rev=new Uint16Array(N)
 for(let i=0;i<N;i++){
  win[i]=Math.sin(Math.PI*(i+.5)/N)
  rev[i]=(rev[i>>1]>>1)|((i&1)<<9)
  cos[i]=Math.cos(2*Math.PI*i/N);sin[i]=Math.sin(2*Math.PI*i/N)
 }
 function transform(back){
  for(let i=0;i<N;i++){
   const j=rev[i]
   if(j>i){const r=re[i],m=im[i];re[i]=re[j];im[i]=im[j];re[j]=r;im[j]=m}
  }
  for(let d=1;d<N;d*=2){
   for(let p=0;p<N;p+=2*d)for(let k=p,u=0;k<p+d;k++,u+=512/d){
    const l=k+d,c=cos[u],s=back?sin[u]:-sin[u],x=re[l]*c-im[l]*s,y=re[l]*s+im[l]*c
    re[l]=re[k]-x;im[l]=im[k]-y;re[k]+=x;im[k]+=y
   }
  }
 }
 function load(samples,start){
  for(let i=0;i<N;i++)re[i]=(samples[start+i]||0)*win[i]
  im.fill(0);transform(false)
 }
 return {load,transform,win,re,im}
}
function analyze(x,rate){
 const {load,re,im}=spectrumEngine(rate),frames=Math.ceil(x.length*50/rate)
 const data=new Float32Array(frames*specBands),bins=Int16Array.from({length:513},(_,k)=>Math.floor(specBin(k*rate/1024)))
 for(let j=0;j<frames;j++){
  load(x,Math.round((j+.5)*rate/50)-512)
  for(let k=1;k<513&&bins[k]<specBands;k++)data[j*specBands+bins[k]]+=re[k]**2+im[k]**2
 }
 for(let i=0;i<data.length;i++)data[i]=Math.sqrt(data[i])/512
 return {frames,data}
}
function match({data,frames},start,len,low,high,threshold){
 const lo=Math.max(0,Math.floor(specBin(low))),hi=Math.min(specBands,Math.ceil(specBin(high)))
 const stride=Math.max(1,Math.floor(len/50))
 if(len<1||start<0||start+len>frames||hi<=lo)return []
 let ref=0
 for(let j=0;j<len;j+=stride)for(let k=lo;k<hi;k++)ref+=data[(start+j)*specBands+k]**2
 if(ref<1e-7*len/stride)return []
 const candidates=[]
 for(let i=0;i+len<=frames;i++){
  let dot=0,power=0
  for(let j=0;j<len;j+=stride){
   const a=(start+j)*specBands,b=(i+j)*specBands
   for(let k=lo;k<hi;k++){const v=data[b+k];power+=v*v;dot+=data[a+k]*v}
  }
  if(power<ref*.0025)continue
  const score=Math.min(1,dot/Math.sqrt(power*ref))
  if(score>=threshold)candidates.push({frame:i,score:i===start?1:score})
 }
 candidates.sort((a,b)=>a.frame===start?-1:b.frame===start?1:b.score-a.score)
 const hits=[],taken=new Uint8Array(frames)
 for(const hit of candidates){
  if(taken[hit.frame])continue
  hits.push(hit)
  taken.fill(1,Math.max(0,hit.frame-len+1),hit.frame+len)
 }
 return hits.sort((a,b)=>a.frame-b.frame)
}
function extract(x,rate,start,end,low,high){
 const {load,transform,re,im,win}=spectrumEngine(rate),first=Math.round(start*rate)
 const out=new Float32Array(Math.max(1,Math.min(x.length-first,Math.round((end-start)*rate))))
 for(let j=-768;j<out.length;j+=256){
  load(x,first+j)
  for(let i=0;i<1024;i++){
   const hz=Math.min(i,1024-i)*rate/1024
   if(hz<low||hz>high)re[i]=im[i]=0
  }
  transform(true)
  for(let k=Math.max(0,-j);k<1024&&k+j<out.length;k++)out[j+k]+=win[k]*re[k]/2048
 }
 for(let i=0;i<out.length;i++)out[i]*=Math.min(1,i/(.005*rate),(out.length-1-i)/(.005*rate))
 return out
}
if(typeof module!=='undefined')module.exports={analyze,match,extract,spectrumEngine}
if(typeof self!=='undefined'&&typeof document==='undefined'){
 self.onmessage=({data:{x,rate}})=>{
  const result=analyze(x,rate)
  self.postMessage(result,[result.data.buffer])
 }
}
