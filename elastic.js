// Source seconds -> seconds on the motion reference. Knots are uniformly
// spaced in source time. Only the reference axis expands.
const Elastic=(()=>{
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
 function energy(a,b,width){
  let sum=0,local=0
  const bins=new Float32Array(Math.ceil(width/12)*Math.ceil(a.length/width/12))
  for(let i=0;i<a.length;i++){
   const d=Math.max(0,Math.abs(a[i]-b[i])-12)
   const bin=Math.floor(i%width/12)+Math.floor(i/width/12)*Math.ceil(width/12)
   sum+=d;local=Math.max(local,bins[bin]+=d)
  }
  return .72*sum/a.length+.28*local/144
 }
 function plan(scores,source,max=2.5,cap=10){
  const n=scores.length
  if(!Number.isFinite(source)||source<=0||source>cap||!n||n>900||![10,30].includes(cap))throw Error('duration')
  const sorted=[...scores].sort((a,b)=>a-b)
  const low=Math.max(.65,sorted[Math.floor(n*.58)]*1.12)
  const high=Math.max(low+.8,sorted[Math.floor(n*.96)]||0)
  const extra=new Float64Array(n)
  // Look ahead 100 ms and ease back over 150 ms. Reserve both sides of
  // a jump so intermediate source poses remain visible to the tracker.
  scores.forEach((v,i)=>{
   const strength=clamp((v-low)/(high-low),0,1)*(clamp(max,1,3)-1)
   if(!strength)return
   for(let j=Math.max(0,i-5);j<Math.min(n,i+6);j++){
    const x=(j-i)*source/n
    extra[j]=Math.max(extra[j],strength*Math.exp(-.5*(x/(x<0?.065:.087))**2))
   }
  })
  const total=extra.reduce((a,b)=>a+b,0)*source/n
  const scale=total?Math.min(1,(cap-source)/total):0
  let added=0
  const clock=[0]
  for(let i=0;i<n;i++){
   added+=extra[i]*source/n*scale
   clock.push(Math.min(cap,(i+1)*source/n+added))
  }
  return {version:'elastic-1',source,duration:clock[n],clock,limited:total>0&&scale<.99999}
 }
 function uniform(source,factor=1.5,cap=30){
  if(!Number.isFinite(source)||source<=0||source>cap||![10,30].includes(cap)||!Number.isFinite(factor)||factor<1||factor>3)throw Error('duration')
  const n=Math.max(1,Math.round(source*30)),duration=Math.min(cap,source*factor)
  const clock=Array.from({length:n+1},(_,i)=>duration*(i/n))
  return {version:'elastic-1',source,duration,clock,mode:'uniform',limited:source*factor>cap}
 }
 function read(m){
  if(m?.version!=='elastic-1'||!Array.isArray(m.clock)||m.clock.length>901||
   !Number.isFinite(m.source)||m.source<=0||!Number.isFinite(m.duration)||m.duration>30||
   m.duration<m.source||m.clock[0]!==0||m.clock.at(-1)!==m.duration||
   m.clock.some((v,i)=>!Number.isFinite(v)||i&&v<=m.clock[i-1]))throw Error('map')
  return m
 }
 function forward(m,t){
  const n=m.clock.length-1,x=clamp(t/m.source,0,1)*n,i=Math.min(n-1,Math.floor(x))
  return m.clock[i]+(x-i)*(m.clock[i+1]-m.clock[i])
 }
 function inverse(m,t){
  const c=m.clock
  let a=0,b=c.length-1
  while(b-a>1){const mid=(a+b)>>1;if(c[mid]<=t)a=mid;else b=mid}
  return (a+clamp((t-c[a])/(c[b]-c[a]),0,1))*m.source/(c.length-1)
 }
 function sample(m,t,restore,inputDuration){
  return restore?forward(m,t)/m.duration*inputDuration:inverse(m,t)/m.source*inputDuration
 }
 return {energy,uniform,plan,read,forward,inverse,sample}
})()
if(typeof module!=='undefined')module.exports=Elastic
