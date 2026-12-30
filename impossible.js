// One sample per 1/30 s. Compare the same inner frames for all lags.
const Impossible=(()=>{
 function norm(v){
  const sorted=v.slice().sort((a,b)=>a-b),q=f=>sorted[Math.floor(f*(v.length-1))]
  const low=q(.05),span=q(.95)-low
  return v.map(x=>span<1e-8?0:(x-low)/span)
 }
 function correlation(x,y){
  const n=x.length,avg=v=>v.reduce((s,z)=>s+z,0)/n,a=avg(x),b=avg(y)
  let xx=0,yy=0,xy=0
  for(let i=0;i<n;i++){
   const u=x[i]-a,v=y[i]-b
   xx+=u*u;yy+=v*v;xy+=u*v
  }
  return xx*yy<1e-12?null:xy/Math.sqrt(xx*yy)
 }
 function turns(v){
  const events=[]
  for(let i=4;i<v.length-4;i++)for(const d of [1,-1]){
   const h=d*v[i]
   if(h<=d*v[i-1]||h<d*v[i+1])continue
   const drop=k=>Math.max(...[1,2,3,4].map(t=>h-d*v[i+k*t]))
   if(Math.min(drop(-1),drop(1))>=.15)events.push({i,d})
  }
  return events
 }
 function measure(ref,out){
  if(ref.length<40||ref.length!==out.length||![...ref,...out].every(Number.isFinite))throw Error('samples')
  const x=norm(ref),y=norm(out),n=x.length,frames=Array.from({length:n-24},(_,i)=>i+12)
  const at=d=>correlation(frames.map(i=>x[i]),frames.map(i=>y[i+d]))
  let shift=0,raw=at(0),corr=raw
  for(let d=-8;d<=8;d++){
   const r=at(d)
   if(r!=null&&(corr==null||r>corr+1e-10)){corr=r;shift=d}
  }
  const aligned=i=>i-shift
  const src=turns(x).filter(e=>e.i>=12&&e.i<n-12),dst=turns(y).map(e=>({...e,i:aligned(e.i)}))
  const used=new Set()
  for(const s of src){
   const diff=e=>Math.abs(s.i-e.i)
   const hit=dst.filter(e=>!used.has(e)&&s.d===e.d&&diff(e)<=2).sort((a,b)=>diff(a)-diff(b))[0]
   if(hit){used.add(hit);s.match=hit.i}
  }
  const vel=(v,i)=>v[i+1]-v[i-1],bend=(v,i)=>v[i+2]+v[i-2]-2*v[i]
  const speed=correlation(frames.map(i=>vel(x,i)),frames.map(i=>vel(y,i+shift)))
  // Eight strongest separated changes in direction or speed. Project the response onto each original change.
  const sharp=[]
  for(const i of frames.slice().sort((a,b)=>Math.abs(bend(x,b))-Math.abs(bend(x,a)))){
   if(Math.abs(bend(x,i))>.05&&sharp.every(j=>Math.abs(i-j)>5))sharp.push(i)
   if(sharp.length===8)break
  }
  const ratios=sharp.map(i=>bend(y,i+shift)/bend(x,i)).sort((a,b)=>a-b)
  const snap=ratios.length?(ratios[Math.floor((ratios.length-1)/2)]+ratios[Math.floor(ratios.length/2)])/2:null
  const rawSpeed=correlation(frames.map(i=>vel(x,i)),frames.map(i=>vel(y,i)))
  return {shift,raw,corr,rawSpeed,speed,snap,sharp,hits:used.size,total:src.length,events:src,extra:dst.filter(e=>e.i>=12&&e.i<n-12&&!used.has(e)).length}
 }
 return {norm,measure,turns}
})()
if(typeof module!=='undefined')module.exports=Impossible
