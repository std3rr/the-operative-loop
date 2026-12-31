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
 function prompt(job){
  const face=['possess','face','portrait','close'].includes(job.scene)
  const focus=face?'Preserve precise mouth shapes, eyebrow accents, blinks and subtle head turns.':
   job.scene==='film'?'Keep the order and timing of every gesture and facial expression.':
   'Match the full-body performance, including independent arm movements, foot contacts and knee accents.'
  return 'Use the subject image for identity, clothing and setting. Follow the entire motion clip at original speed, including the beginning and end. '+focus+
   ' Preserve tiny twitches, asymmetric accents, abrupt stops and mechanical reversals. Keep the framing stable. No extra gestures, smoothing, cuts or camera moves.'
 }
 return {plan,ms,fits,prompt}
})()
if(typeof module!=='undefined')module.exports=Cuts
