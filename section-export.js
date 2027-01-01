// Inputs in milliseconds, song and edit-list times in seconds.
const Cuts=(()=>{
 const ms=x=>Math.max(0,Math.min(5000,Math.round(+x||0)))
 function fits(before,after,cap){
  return !cap||ms(before)+ms(after)<=cap*1000-1000
 }
 function plan(rows,length,before,after,cap=0){
  const pre=ms(before)/1000,post=ms(after)/1000,jobs=[]
  if(!fits(before,after,cap))cap=0
  rows.forEach((row,index)=>{
   const a=row.start,b=rows[index+1]?.start??length
   const n=cap?Math.ceil((b-a)/(cap-pre-post)-1e-10):1
   for(let j=0;j<n;j++){
    const start=a+j*(b-a)/n,end=j===n-1?b:a+(j+1)*(b-a)/n
    jobs.push({index,part:j+1,scene:row.scene||'default',start,end,from:Math.max(0,start-pre),to:Math.min(length,end+post)})
   }
  })
  return jobs
 }
 function blocks(rows,length,before,after,cap=8){
  if(!rows.length||!(length>0))return []
  let index=0
  return plan([{start:0}],length,before,after,cap||8).map(job=>{
   while(index+1<rows.length&&rows[index+1].start<=job.start)index++
   return {...job,index,scene:rows[index].scene||'default',continuous:true}
  })
 }
 function applyScene(rows,index,links){
  const keys='scene look move moveCadence spin twist yaw depth reach lift kickTrack turnTrack headZoom voice lip delay strength faceDepth faceTracks faceCadence mood moodDepth moodRoutes file filename offset hold follow x y zoom elasticFile'.split(' ')
  if(links)keys.push('links','method','cadence')
  const snapshot=row=>JSON.parse(JSON.stringify(Object.fromEntries(keys.map(k=>[k,row[k]]))))
  const source=snapshot(rows[index]),targets=rows.filter((_,i)=>i!==index)
  const prior=targets.map(snapshot)
  function put(row,data){
   for(const k of keys)delete row[k]
   Object.assign(row,JSON.parse(JSON.stringify(data)))
  }
  targets.forEach(row=>put(row,source))
  return ()=>targets.forEach((row,i)=>put(row,prior[i]))
 }
 function takes(cuts,mode,zoom,duet){
  const cameras=mode==='both'?['body','head']:[mode||'scene']
  return cuts.flatMap(cut=>(duet?['A','B']:['']).flatMap(cast=>cameras.map(camera=>({
   ...cut,cast,camera,zoom:camera==='head'?Math.min(7,Math.max(1.5,+zoom||4)):camera==='body'?1:undefined
  }))))
 }
 function targetZoom(job){
  if(job.camera==='body')return 1
  if(job.zoom>1)return job.zoom
  return job.camera==='head'||['possess','face','portrait','close'].includes(job.scene)?5:1
 }
 function rect(iw,ih,W,H,z,x,y){
  const scale=z<=1?Math.min(W/iw,H/ih):Math.max(W/iw,H/ih,z*H/ih)
  const w=iw*scale,h=ih*scale
  const offset=(v,size,center)=>v<=size?(size-v)/2:Math.min(0,Math.max(size-v,size/2-center*v))
  return {x:offset(w,W,x),y:offset(h,H,y),w,h}
 }
 function extend(jobs,length,cap){
  const duration=Math.min(3.6,length,cap||Infinity)
  for(const j of jobs)if(j.to-j.from<duration){
   j.from=Math.max(0,Math.min(length-duration,(j.from+j.to-duration)/2))
   j.to=j.from+duration
  }
  return jobs
 }
 function prompt(job){
  const face=targetZoom(job)>1
  const focus=face?'Keep this portrait framing without pulling back. Preserve precise mouth shapes, eyebrow accents, blinks and subtle head turns.':
   job.scene==='film'?'Keep the order and timing of every gesture and facial expression.':
   'Match the full-body performance, including independent arm movements, foot contacts and knee accents.'
  return 'Use the subject image for identity, clothing and setting. Follow the entire motion clip at original speed, including the beginning and end. '+focus+
   ' Preserve tiny twitches, asymmetric accents, abrupt stops and mechanical reversals. Keep the framing stable. No extra gestures, smoothing, cuts or camera moves.'
 }
 return {rect,targetZoom,extend,blocks,plan,ms,fits,prompt,applyScene,takes}
})()
if(typeof module!=='undefined')module.exports=Cuts
