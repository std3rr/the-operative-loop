// Local section suggestions. Audio input is the studio's mono 16 kHz stems.
const Sections=(()=>{
 const N=1024,step=8000
 const win=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N))
 const cos=win.map((_,i)=>Math.cos(2*Math.PI*i/N)),sin=win.map((_,i)=>Math.sin(2*Math.PI*i/N))
 const clamp=x=>Math.min(1,Math.max(0,x))
 const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)}
 function spectrum(re,im,out){
  im.fill(0)
  for(let i=1,j=0;i<N;i++){
   let k=N>>1
   while(j&k){j^=k;k>>=1}
   j^=k
   if(i<j){const t=re[i];re[i]=re[j];re[j]=t}
  }
  for(let w=2;w<=N;w*=2)for(let i=0;i<N;i+=w)for(let j=0;j<w/2;j++){
   const k=j*N/w,a=i+j,b=a+w/2,x=cos[k]*re[b]+sin[k]*im[b],y=cos[k]*im[b]-sin[k]*re[b]
   re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y
  }
  for(let i=2;i<N/2;i++){
   const f=i*16000/N,power=re[i]**2+im[i]**2
   out[Math.min(15,Math.floor(2*Math.log2(f/30)))]+=power
   if(f>95&&f<2100)out[16+((Math.round(12*Math.log2(f/440))+120)%12)]+=power
  }
 }
 function feature(arrays,start,re,im){
  const bands=Array(28).fill(0),levels=[],envelope=new Float32Array(20)
  for(const a of arrays){
   let e=0
   for(let i=start;i<Math.min(start+step,a.length);i+=4){const power=a[i]*a[i];e+=power;envelope[Math.floor((i-start)/400)]+=power}
   levels.push(Math.sqrt(e*4/step))
  }
  for(const offset of [300,2600,4900,6800]){
   re.fill(0)
   for(const a of arrays)for(let j=0;j<N&&start+offset+j<a.length;j++)re[j]+=a[start+offset+j]
   for(let j=0;j<N;j++)re[j]*=win[j]
   spectrum(re,im,bands)
  }
  // Magnitudes of 2–16 Hz amplitude changes ignore the local beat phase.
  const env=envelope.map(Math.sqrt),dc=env.reduce((s,v)=>s+v,0)
  const rhythm=Array.from({length:8},(_,k)=>{
   let x=0,y=0
   for(let j=0;j<20;j++){
    const a=2*Math.PI*(k+1)*j/20
    x+=env[j]*Math.cos(a);y+=env[j]*Math.sin(a)
   }
   return Math.hypot(x,y)
  })
  rhythm.push(dc*.24)
  return {rms:Math.hypot(...levels),v:unit([...unit(rhythm).map(x=>x*.63),...unit(bands.slice(0,16).map(Math.sqrt)),...unit(bands.slice(16).map(Math.sqrt)).map(x=>x*.48),...unit(levels).map(x=>x*.84)])}
 }
 function mean(rows){
  const v=rows[0].v.map(()=>0)
  let rms=0
  for(const r of rows){rms+=r.rms;for(let i=0;i<v.length;i++)v[i]+=r.v[i]}
  return {rms:rms/rows.length,v:unit(v)}
 }
 function distance(a,b){
  const color=Math.hypot(...a.v.map((x,i)=>x-b.v[i]))/Math.SQRT2
  return .73*color+.27*clamp(Math.abs(Math.log((a.rms+.0001)/(b.rms+.0001)))/1.5)
 }
 function segment(rows){
  const n=rows.length,ref=rows.map(r=>r.rms).sort((a,b)=>a-b)[Math.floor(.85*n)]
  const single=[{start:0,id:0,type:'other'}]
  if(n<12||ref<.0002)return single
  const cuts=[0,n],quiet=[]
  for(let i=0;i<n;){
   if(rows[i].rms>ref*.23){i++;continue}
   const start=i
   while(i<n&&rows[i].rms<=ref*.23)i++
   if(i-start>=3){
    quiet.push([start,i])
    if(start>=3)cuts.push(start)
    if(i<=n-3)cuts.push(i)
   }
  }
  const scores=[]
  for(let i=6;i<=n-6;i++){
   const left=mean(rows.slice(Math.max(0,i-8),i)),right=mean(rows.slice(i,i+8))
   const score=distance(left,right)
   if(score>.17)scores.push([i,score])
  }
  for(const [i] of scores.sort((a,b)=>b[1]-a[1])){
   if(!cuts.some(x=>Math.abs(x-i)<8)&&!quiet.some(([a,b])=>i>=a&&i<b))cuts.push(i)
  }
  cuts.sort((a,b)=>a-b)
  const families=[],result=[]
  for(let j=0;j<cuts.length-1;j++){
   const start=cuts[j],end=cuts[j+1],slice=rows.slice(start,end)
   const profile=mean(slice),low=profile.rms<ref*.25
   const quarters=Array.from({length:4},(_,i)=>mean(slice.slice(Math.floor(i*slice.length/4),Math.ceil((i+1)*slice.length/4))))
   let best=.165,group=null
   for(const g of families){
    if(low!==g.low)continue
    const d=.65*distance(g.profile,profile)+.35*quarters.reduce((s,q,i)=>s+distance(g.quarters[i],q),0)/4
    if(d<best){best=d;group=g}
   }
   if(!group){
    group={id:families.length,profile,quarters,low,count:0,volume:0}
    families.push(group)
   }
   group.count++;group.volume+=profile.rms
   result.push({start:start/2,id:group.id})
  }
  const recurring=families.filter(g=>!g.low&&g.count>1)
  const chorus=recurring.sort((a,b)=>b.volume/b.count-a.volume/a.count)[0]
  for(const row of result){
   const f=families[row.id]
   row.type=f.low?'break':f===chorus&&f.volume/f.count>=ref*.65?'chorus':f.count>1?'verse':'other'
  }
  return result
 }
 async function detect(arrays,yieldFrame){
  const re=new Float32Array(N),im=new Float32Array(N),rows=[]
  const length=Math.max(...arrays.map(a=>a.length))
  for(let i=0;i<length;i+=step){
   rows.push(feature(arrays,i,re,im))
   if(yieldFrame&&rows.length%48===0)await yieldFrame(i/length)
  }
  return segment(rows)
 }
 // Assign each family one contiguous source phrase. Rank candidate windows
 // by joint travel, so a break can recall the quiet end of the repertoire.
 function layout(rows,frames,lo,hi,length){
  const span=hi-lo,width=rows.length===1?span:Math.min(span,Math.max(.5,span*.52))
  const slots=[0,.25,.5,.75,1].map(slot=>{
   const start=lo+slot*(span-width)
   let travel=0
   for(let i=1;i<frames.length;i++){
    const [t,p]=frames[i],q=frames[i-1][1]
    if(t<start||t>=start+width)continue
    for(const k of [2,5,8,11,12])travel+=Math.hypot(p[k][0]-q[k][0],p[k][1]-q[k][1])
   }
   return {slot,travel}
  }).sort((a,b)=>a.travel-b.travel)
  const seen=new Map(),used=new Set()
  const priority={chorus:0,break:1,verse:2,other:3}
  for(const row of rows.slice().sort((a,b)=>priority[a.type]-priority[b.type])){
   if(seen.has(row.id))continue
   const target=({verse:2,chorus:4,break:0,other:1})[row.type]
   const rank=slots.map((x,i)=>({...x,score:Math.abs(target-i)+(used.has(x.slot)?10:0)})).sort((a,b)=>a.score-b.score)
   const slot=row.slot??rank[0].slot
   used.add(slot);seen.set(row.id,{slot,count:0})
  }
  return rows.map((row,i)=>{
   const mem=seen.get(row.id),a=lo+mem.slot*(span-width)
   return {...row,visit:mem.count++,end:rows[i+1]?.start??length,from:a,to:a+width}
  })
 }
 function arrange(Song,clips,bounce,events,hits,strength){
  const parts=[],plans=[]
  let total=0,matched=0,cursor=0
  for(const c of clips){
   const times=[]
   while(cursor<hits.length&&hits[cursor]<c.end)times.push(hits[cursor++]-c.start)
   const sub=Song.plan(c.from,c.to,c.end-c.start,bounce,events,times,strength)
   plans.push({sub,index:parts.length})
   for(const p of sub.parts)parts.push({...p,start:c.start+p.start})
   total+=sub.total;matched+=sub.matched
  }
  function at(t){
   let i=0,h=clips.length
   while(h-i>1){const m=(i+h)>>1;if(clips[m].start<=t)i=m;else h=m}
   const section=clips[i],plan=plans[i],state=plan.sub.at(t-section.start)
   const index=plan.index+state.index
   return {...state,index,part:parts[index],section}
  }
  return {parts,total,matched,at}
 }
 // Preserve segment lengths. Only later occurrences change, with a smooth
 // envelope and deterministic timing so seeking and recording agree.
 function vary(p,c,t,amount){
  if(!c.visit||!amount)return
  const x=t-c.start,fade=clamp(Math.min(x,c.end-t)*4),seed=c.visit*2.39+c.id*.87
  for(const [root,...ids] of [[0,1,2],[3,4,5],[6,7,8],[9,10,11],[13,12]]){
   const r=fade*amount*(root<6?.135:.07)*Math.sin(seed+root+3*x)
   const u=Math.cos(r),v=Math.sin(r)
   for(const i of ids){
    const dx=p[i][0]-p[root][0],dy=p[i][1]-p[root][1]
    p[i]=[p[root][0]+u*dx-v*dy,p[root][1]+u*dy+v*dx]
   }
  }
 }
 return {detect,segment,layout,arrange,vary}
})()
if(typeof module!=='undefined')module.exports=Sections
