// Fixed 10 ms control frames. No renderer or playback state.
function trace(x,rate,causal=false){
 const n=Math.ceil(x.length*100/rate),out=Array.from({length:6},()=>new Float32Array(n))
 const k=[150,550,3000].map(f=>1-Math.exp(-2*Math.PI*f/rate))
 let a=0,b=0,c=0,d=0,e=0,f=0
 for(let j=0,i=0;j<n;j++){
  const end=Math.min(x.length,Math.floor((j+1)*rate/100)), m=end-i
  let sum=0,l=0,h=0,u=0,v=0
  for(;i<end;i++){
   const z=x[i];a+=(z-a)*k[0];b+=(a-b)*k[0];c+=(z-c)*k[1];d+=(c-d)*k[1];e+=(z-e)*k[2];f+=(e-f)*k[2]
   sum+=z*z;l+=b*b;h+=(d-b)**2;u+=(f-d)**2;v+=(z-e)**2
  }
  ;[sum,l,h,u,v].forEach((s,t)=>out[t][j]=Math.sqrt(s/m))
 }
 if(causal)return out.slice(0,5).map(a=>a.map(v=>Math.log1p(40*v)/4))
 for(let t=0;t<5;t++){
  const arr=out[t],sorted=arr.slice().sort(), peak=Math.max(.012,t?out[0].reduce((a,b)=>Math.max(a,b),0)*.06:0,sorted[Math.floor(.99*n)])
  for(let j=n-1;j>=0;j--){
   arr[j]=Math.min(1,arr[j]/peak)
   out[5][j]=Math.min(1,out[5][j]+Math.max(0,arr[j]-(arr[j-3]||0)/peak)*.6)
  }
 }
 return out
}
function plan(x,period,lead){
 const expect=new Float32Array(x.length),error=expect.slice()
 for(let i=period*3;i<x.length;i++){
  const a=x[i-period],b=x[i-2*period],c=x[i-3*period]
  const guess=Math.min(a,b,c)*.65+(a+b+c)*.35/3
  expect[i-lead]=guess
  error[i]=Math.abs(x[i]-guess)
 }
 return {expect,error}
}
// Original percussion calibration loop. One expected low pulse is absent at 7.5 s.
function demo(rate){
 let x=new Float32Array(rate*12),seed=1
 for(let i=0;i<x.length;i++){
  const t=i/rate,j=Math.floor(t*2),q=t%.5,r=t%.25
  const noise=2*((seed=seed*16807%2147483647)/2147483647)-1
  const kick=j===15?0:.72*Math.sin(6.283*(53*q+1.6*(1-Math.exp(-35*q))))*Math.exp(-14*q)
  const hat=j===15?0:noise*Math.exp(-105*r)*(r===q?.09:.26)
  const snare=j%2&&j!==15?noise*.28*Math.exp(-24*q):0
  const shimmer=t-4.18
  x[i]=kick+hat+snare+(shimmer>=0&&shimmer<.32?.34*Math.sin(6.283*5200*shimmer)*Math.sin(9.817*shimmer):0)
 }
 return x
}
if(typeof module!=='undefined')module.exports={trace,plan,demo}
function response(x,p,i,mode,lead,memory){
 let v=0
 for(let j=0;j<=memory && j<=i;j++){
  const k=i-j
  let y=x[k]||0
  if(mode===1)y=Math.max(y,.77*(p.expect[k]||0))
  if(mode===2)y=Math.max(y,.77*(x[k+lead]||0))
  v=Math.max(v,y*(1-j/(memory+1))**2)
 }
 return v
}
if(typeof module!=='undefined')module.exports.response=response

// Compare like phases and local level. A decaying score and a margin
// let an established focus survive brief, near-equal competitors.
function attention(x,period){
 const n=x[0].length,focus=new Uint8Array(n),reason=focus.slice()
 const scores=x.map(()=>new Float32Array(n)),signal=scores[0]
 const avg=new Float32Array(8),last=avg.slice(),why=new Uint8Array(8)
 let active=0,since=0
 for(let i=0;i<n;i++){
  let best=0,top=.052
  for(const k of [1,2,3,4,6,7]){
   const y=x[k],v=y[i],prior=avg[k]
   const expected=i>=period*3?Math.min(y[i-period],y[i-period*2],y[i-period*3]):prior
   const gap=Math.abs(v-expected),burst=Math.max(0,v-prior)
   const novelty=.64*gap+.38*burst+.17*v
   if(novelty>=last[k]*.953)why[k]=gap>.22?(expected>v?2:1):burst>.14?1:0
   last[k]=scores[k][i]=Math.max(novelty,last[k]*.953)
   avg[k]+=.035*(v-prior)
   if(last[k]>top){best=k;top=last[k]}
  }
  if(!best||!active||top>last[active]+(i-since<23?.38:.095)){
   if(active!==best)since=i
   active=best
  }
  focus[i]=active;reason[i]=why[active]
  signal[i]=active?x[active][i]:0
 }
 return {focus,reason,scores,signal}
}
function easing(t,c){
 return c===1?t*t:c===2?t*(2-t):c===3?t*t*(3-2*t):t
}
// A weighted history of changes. Each step reaches its target after width frames.
// Only the explicit preview setting moves that window into the future.
function interpolate(read,t,width,curve,preview){
 if(width===0||curve===4)return read(Math.floor(t))
 const end=t+(preview?width:0),start=end-width
 let sum=0,previous=0
 for(let k=Math.floor(end);k>=Math.floor(start);k--){
  const weight=easing(Math.min(1,(end-k)/width),curve)
  if(k>=0)sum+=(weight-previous)*read(k)
  previous=weight
 }
 return sum
}
if(typeof module!=='undefined')Object.assign(module.exports,{attention,easing,interpolate})

// Learned weights follow played experience, independently of absolute song time.
const channels=[1,2,3,4,6,7]
function listener(){
 return {weights:new Float64Array(8),focus:0,held:0,trail:[],ticks:0}
}
function selectFocus(state,scores,i,guide){
 if(guide)return guide
 let best=0,top=.052
 for(const k of channels){
  const level=scores[k][i]
  if(level<.052)continue
  const bias=state.weights[k]
  const score=level*(1+1.3*bias)+.24*bias+
    (state.focus===k?(state.held<20?.21:.045):0)
  if(score>top){top=score;best=k}
 }
 return best
}
function learn(state,x,scores,i,guide=0,frozen=false){
 const k=selectFocus(state,scores,i,guide)
 state.held=k===state.focus?state.held+1:0
 state.focus=k
 if(!frozen){
  for(const n of channels)state.weights[n]*=.99938
  if(k){
   const strength=Math.sqrt(x[k][i])
   state.weights[k]+=(1-state.weights[k])*.013*strength
  }
 }
 if(++state.ticks%10===0){
  state.trail.push(state.weights.slice())
  if(state.trail.length>240)state.trail.shift()
 }
}
if(typeof module!=='undefined')Object.assign(module.exports,{listener,learn,selectFocus})
