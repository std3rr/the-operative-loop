const Cuts=(()=>{
 function plan(rows,length,before,after,cap=0){
  const pad=x=>Math.max(0,Math.min(90,Math.round(+x||0)))/30
  const pre=pad(before),post=pad(after),jobs=[]
  rows.forEach((row,index)=>{
   const a=row.start,b=rows[index+1]?.start??length
   const n=cap?Math.ceil((b-a)/Math.max(1,cap-pre-post)):1
   for(let j=0;j<n;j++){
    const start=a+j*(b-a)/n,end=j===n-1?b:a+(j+1)*(b-a)/n
    jobs.push({index,part:j+1,scene:row.scene||'default',start,end,from:Math.max(0,start-pre),to:Math.min(length,end+post)})
   }
  })
  return jobs
 }
 return {plan}
})()
if(typeof module!=='undefined')module.exports=Cuts
