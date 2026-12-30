// Fixed-camera fallback for a standing performer with arms clear of the torso.
const ArmTrace=(()=>{
 function scanner(){
  const rows=[]
  let base
  function push(t,rgba,stride=4){
   if(!base)base=rgba.slice()
   const row=[t]
   for(let side=0;side<2;side++){
    const bins=new Float32Array(320)
    for(let y=20;y<240;y++)for(let u=24;u<78;u++){
     const x=side?239-u:u,i=(240*y+x)*stride
     const d=(Math.abs(rgba[i]-base[i])+Math.abs(rgba[i+1]-base[i+1])+Math.abs(rgba[i+2]-base[i+2]))/3
     bins[y]+=Math.min(1,Math.max(0,(d-26)/36))
    }
    let mass=0,top=null
    for(let y=0;y<240;y++){
     mass+=bins[y]-(bins[y-8]||0)
     if(mass>65){top=y;break}
    }
    row.push(top)
   }
   rows.push(row)
  }
  function finish(){
   const out=rows.map(r=>[r[0],null,null])
   for(let k=1;k<=2;k++){
    const y=rows.map(r=>r[k]).filter(Number.isFinite).sort((a,b)=>a-b)
    const high=y[Math.floor(y.length*.05)],low=y[Math.floor(y.length*.90)]
    if(y.length<6||!(low-high>17))continue
    for(let i=0;i<rows.length;i++){
     const v=rows[i][k]??low
     out[i][k]=Math.min(1.2,Math.max(0,(low-v)/(low-high)))-.65
    }
   }
   return out
  }
  return {push,finish}
 }
 function offset(events){
  const ms=events.map(e=>e.ms).filter(Number.isFinite).sort((a,b)=>a-b)
  if(ms.length<2)return 0
  const i=Math.floor(ms.length/2)
  return Math.round((ms[i]+ms[ms.length-1-i])*30/2000)/30
 }
 return {scanner,offset}
})()
if(typeof module!=='undefined')module.exports=ArmTrace
