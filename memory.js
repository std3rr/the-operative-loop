// Canonical readBody joints, x and y measured in image heights.
const Memory=(()=>{
 const C=typeof module==='undefined'?Choreo:require('./choreography')
 const groups=[[0,1,2],[3,4,5],[6,7,8],[9,10,11],[13,12]]
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
 function demo(){
  return Array.from({length:161},(_,i)=>{
   const t=i/20,p=[],sin=Math.sin
   for(const s of [-1,1]){
    const x=.375+.025*sin(3*t),y=.32+.02*sin(6*t)
    const a=1.2+sin(6.28*t+s*.9)
    p.push([x+s*.095,y],[x+s*(.13+.08*sin(a)),y+.145*Math.cos(a)],[x+s*(.19+.1*sin(a)),y+.27*Math.cos(a)-.05])
    if(s===1)for(const d of [-1,1]){
     const lift=Math.max(0,sin(6.28*t+d*1.58+.4))**3
     p.push([x+d*.06,y+.25],[x+d*(.105+lift*.07),.74-.095*lift],[.375+d*.155,.924-.12*lift])
    }
   }
   p.push([.375+.044*sin(9.42*t),.195+.023*sin(12.56*t)],[.375+.025*sin(3*t),p[0][1]],[.375+.025*sin(3*t),p[0][1]+.25])
   return [t,p]
  })
 }
 function sample(frames,t){
  let l=0,h=frames.length-1
  while(h-l>1){let m=(l+h)>>1;if(frames[m][0]<=t)l=m;else h=m}
  const [a,p]=frames[l],[b,q]=frames[h],k=clamp((t-a)/(b-a),0,1)
  return p.map(([x,y],j)=>[x+k*(q[j][0]-x),y+k*(q[j][1]-y)])
 }
 function pose(frames,t,times){
  const out=sample(frames,t)
  groups.forEach(([root,...ids],j)=>{
   if(times[j]===t)return
   const src=sample(frames,times[j])
   for(const i of ids)out[i]=src[i].map((x,k)=>out[root][k]+(x-src[root][k]))
  })
  return out
 }
 function library(frames){
  return groups.map(([root,...ids])=>{
   const path=[]
   for(const [t,p,confidence] of frames){
    if(confidence&&confidence[ids.at(-1)]<.45)continue
    const base=p[root],tip=p[ids.at(-1)],size=Math.max(.08,Math.hypot(p[13][1]-p[14][1],p[13][0]-p[14][0]))
    path.push([t,(base[1]-tip[1])/size,(tip[0]-base[0])/size])
   }
   const list=[]
   for(const e of C.detect(path)){
    const prev=list.at(-1)
    if(!prev||e.time-prev.time>.26)list.push(e)
    else if(e.kind===3&&prev.kind!==3)list[list.length-1]=e
   }
   const end=frames.at(-1)[0]
   return list.map(({time,kind},i)=>({time,kind,start:Math.max(time-.42,i?(time+list[i-1].time)/2:0),end:Math.min(time+.42,list[i+1]?(time+list[i+1].time)/2:end)}))
  })
 }
 function hits(wave,rate){
  const rms=[],step=Math.round(rate/100)
  for(let i=0;i<wave.length;i+=step){
   let e=0
   for(let j=i;j<Math.min(i+step,wave.length);j++)e+=wave[j]*wave[j]
   rms.push(Math.sqrt(e/step))
  }
  return C.hits(rms)
 }
 function clock(events,hits,end,strength){
  const pairs=[],used=new Set(),taken=new Set()
  for(const x of events)for(const y of hits)if(x>0&&y>0&&x<end&&y<end&&Math.abs(x-y)<=.28)pairs.push([x,y])
  const knots=[[0,0],[end,end]]
  for(const [x,y] of pairs.sort(([a,b],[c,d])=>Math.abs(a-b)-Math.abs(c-d))){
   if(used.has(x)||taken.has(y)||knots.some(([a,b])=>(x-a)*(y-b)<=0))continue
   used.add(x);taken.add(y);knots.push([x,y])
  }
  knots.sort((a,b)=>a[0]-b[0])
  const map=knots.map(([x,y])=>[x+(y-x)*strength,x])
  const fn=t=>!strength||map.length===2?t:C.warp(map,t)
  fn.pairs=map.slice(1,-1)
  return fn
 }
 // Sample the remembered preparation and release, blending back to the
 // underlying performance in gaps and at the seam between adjacent hits.
 function repeat(t,event,beats){
  if(!beats.length)return [t,0]
  let i=beats.findIndex(b=>b>=t)
  if(i<0)i=beats.length-1
  else if(i&&t-beats[i-1]<beats[i]-t)i--
  const dt=t-beats[i],ahead=dt<0
  const gap=ahead?beats[i]-beats[i-1]:beats[i+1]-beats[i]
  const span=ahead?event.time-event.start:event.end-event.time
  const phase=clamp(Math.abs(dt)/Math.max(.001,Math.min(span,(gap||2)/2)),0,1)
  const mix=clamp((1-phase)*3,0,1)
  return [event.time+(ahead?-1:1)*span*phase,mix*mix*(3-2*mix)]
 }
 return {groups,demo,sample,pose,library,hits,clock,repeat}
})()
if(typeof module!=='undefined')module.exports=Memory
