// Look ahead on the analysed timeline. All functions use seconds, never wall time.
const Anticipation=(()=>{
 function targets(clips,lead,returnsOnly=false){
  if(!(lead>0))return []
  const list=[]
  clips.forEach((c,i)=>{
   if(i&&c.type==='chorus'&&(!returnsOnly||c.visit>0)){
    list.push({start:Math.max(clips[i-1].start,c.start-lead),end:c.start,index:i})
   }
  })
  return list
 }
 function cue(clips,t,lead,returnsOnly=false){
  const window=targets(clips,lead,returnsOnly).find(w=>t>=w.start&&t<w.end)
  return window?{...window,progress:(t-window.start)/(window.end-window.start)}:null
 }
 function prepare(current,opening,follow,x){
  if(x<=0)return current
  if(x>=1)return opening
  const blend=x*x*(3-2*x),wind=Math.sin(Math.PI*x)**2
  const out=current.map((p,j)=>p.map((v,k)=>v+(opening[j][k]-v)*blend))
  const size=Math.hypot(out[13][0]-out[14][0],out[13][1]-out[14][1])
  const shift=Math.max(-.12,Math.min(.12,(follow[14][0]-opening[14][0])/Math.max(.001,size)))
  // Lower the hips, keep feet on their interpolated path, and counter the coming swing.
  for(const i of [0,1,2,3,4,5,6,9,12,13,14]){
   out[i][1]+=wind*size*.11
   out[i][0]-=wind*size*shift
  }
  for(const i of [7,10]){
   out[i][0]+=(i===7?-1:1)*wind*size*.065
   out[i][1]+=wind*size*.04
  }
  for(const [root,...ids] of [[0,1,2],[3,4,5],[13,12]]){
   const tip=ids.at(-1),angle=p=>Math.atan2(p[tip][1]-p[root][1],p[tip][0]-p[root][0])
   const d=angle(follow)-angle(opening)
   const theta=-wind*Math.max(-.3,Math.min(.3,Math.atan2(Math.sin(d),Math.cos(d))*.54))
   for(const i of ids){
    const dx=out[i][0]-out[root][0],dy=out[i][1]-out[root][1]
    out[i]=[out[root][0]+dx*Math.cos(theta)-dy*Math.sin(theta),out[root][1]+dx*Math.sin(theta)+dy*Math.cos(theta)]
   }
  }
  return out
 }
 return {targets,cue,prepare}
})()
if(typeof module!=='undefined')module.exports=Anticipation
