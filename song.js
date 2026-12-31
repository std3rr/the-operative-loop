// Lay out passes on a forward-only soundtrack. Source boundaries stay fixed.
const Song=(()=>{
 const M=typeof module==='undefined'?Memory:require('./memory')
 function plan(lo,hi,length,bounce,events,hits,strength){
  const span=hi-lo,parts=[]
  if(!(span>0&&length>0&&Number.isFinite(length/span)))throw Error('range')
  const count=Math.ceil(length/span-1e-10)
  let cursor=0,total=0,matched=0
  for(let i=0;i<count;i++){
   const start=i*span,back=bounce&&i%2===1,size=Math.min(span,length-start)
   const local=events.map(t=>back?hi-t:t-lo).filter(t=>t>0&&t<size)
   if(back)local.reverse()
   const targets=[]
   while(cursor<hits.length&&hits[cursor]<start+size){
    const t=hits[cursor++]-start
    if(t>=0)targets.push(t)
   }
   const map=M.clock(local,targets,size,strength)
   parts.push({start,back,size,map,events:local,hits:targets})
   total+=local.length;matched+=map.pairs.length
  }
  function at(t){
   t=Math.max(0,Math.min(length,t))
   const index=Math.min(count-1,Math.floor(t/span+1e-10)),part=parts[index]
   const offset=Math.max(0,Math.min(part.size,t-part.start))
   const source=x=>part.back?hi-x:lo+x
   return {index,part,offset,back:part.back,base:source(offset),time:source(part.map(offset))}
  }
  return {parts,at,total,matched}
 }
 return {plan}
})()
if(typeof module!=='undefined')module.exports=Song
