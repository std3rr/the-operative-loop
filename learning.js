// Exemplar learning. The 17 samples put every source accent at phase 8.
const Learning=(()=>{
 const M=typeof module==='undefined'?Memory:require('./memory')
 const clamp=x=>Math.max(0,Math.min(1,x))
 const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
 function describe(frames,j,e,index){
  const ids=M.groups[j],angles=[],path=[]
  for(let k=-8;k<=8;k++){
   const p=M.sample(frames,e.time+k/8*(k<0?e.time-e.start:e.end-e.time))
   const root=p[ids[0]],tip=p[ids.at(-1)]
   path.push(tip.map((x,d)=>x-root[d]))
   angles.push(ids.slice(1).map((id,i)=>Math.atan2(p[id][1]-p[ids[i]][1],p[id][0]-p[ids[i]][0])))
  }
  const rel=path.flatMap(v=>v.map((x,d)=>x-path[8][d]))
  const size=Math.hypot(...rel)
  return {index,e,angles,path,shape:rel.map(v=>v/Math.max(.0001,size)),size}
 }
 function distance(a,b){
  const shape=Math.hypot(...a.shape.map((v,i)=>v-b.shape[i]))/2
  const pose=a.angles[8].reduce((s,v,i)=>s+Math.abs(wrap(v-b.angles[8][i])),0)/a.angles[8].length/Math.PI
  return .62*shape+.38*pose
 }
 function learn(frames,j,events,tolerance){
  const groups=[],max=.08+clamp(tolerance/100)*.53
  for(const [index,e] of events.entries()){
   const x=describe(frames,j,e,index)
   let nearest=null,best=max
   for(const g of groups){
    const d=Math.max(...g.map(y=>distance(x,y)))
    if(d<=best){nearest=g;best=d}
   }
   if(nearest)nearest.push(x);else groups.push([x])
  }
  return groups.sort((a,b)=>b.length-a.length)
 }
 function noise(x){
  const n=Math.sin(x*12.9898+78.233)*43758.5453
  return n-Math.floor(n)
 }
 // Circular means keep angles continuous across +/-pi. Interpolate between
 // the family mean and a seeded blend, preserving the current limb lengths.
 function synth(group,phase,beat,seed,amount,energy,p,j){
  const ids=M.groups[j],out=p.slice(),key=beat*53+seed*179+j*13
  const a=Math.floor(noise(key)*group.length),b=(a+1)%group.length
  const mix=.15+.7*noise(key+1)
  const t=16*clamp((phase+1)/2)
  const index=Math.min(15,Math.floor(t)),f=t-index
  for(let k=1;k<ids.length;k++){
   const from=ids[k-1],to=ids[k],d=k-1
   const values=group.map(x=>{
    const v=x.angles[index][d]
    return v+wrap(x.angles[index+1][d]-v)*f
   })
   const mean=Math.atan2(values.reduce((s,v)=>s+Math.sin(v),0),values.reduce((s,v)=>s+Math.cos(v),0))
   const blend=values[a]+mix*wrap(values[b]-values[a])
   const spread=Math.max(...values.map(v=>Math.abs(wrap(v-mean))))
   const extra=(noise(key+2+k)-.5)*.11+(.5-energy)*.15
   const theta=mean+amount*(wrap(blend-mean)+extra*Math.min(1,.35+spread*3))
   const length=Math.hypot(p[to][0]-p[from][0],p[to][1]-p[from][1])
   out[to]=[out[from][0]+length*Math.cos(theta),out[from][1]+length*Math.sin(theta)]
  }
  return out
 }
 function transport(elapsed,lo,hi,mode){
  const span=hi-lo,pass=Math.floor(elapsed/span),offset=elapsed-pass*span
  const back=mode==='bounce'&&pass%2===1
  return {audio:lo+offset,body:back?hi-offset:lo+offset,back,pass}
 }
 return {learn,synth,transport}
})()
if(typeof module!=='undefined')module.exports=Learning
