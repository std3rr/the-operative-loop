// A transition belongs to the incoming occurrence. Musical boundaries never move.
const Transitions=(()=>{
 const names={cut:'Klipp|Cut',zoom:'Zoom',morph:'Morph'}
 function plan(rows,tracks,length,bpm){
  const step=60/Math.max(40,Math.min(220,+bpm||120))
  return rows.map(({start,fx={}},i)=>{
   const end=rows[i+1]?.start??length,type=i&&names[fx.type]?fx.type:'cut'
   const hits=tracks[fx.track]?.hits||[]
   const first=hits.findIndex(t=>t>=start-.00001)
   const hit=first<0?undefined:hits[first+(+fx.beat||1)-1]
   const synced=i>0&&fx.track>=0,missing=synced&&!(hit<end)
   const at=synced&&!missing?Math.max(start,hit):start
   const span=type==='cut'?0:Math.min(end-at,(+fx.beats||1)*step)
   return {type,at,span,missing}
  })
 }
 function at(plan,t){
  let index=plan.length-1
  while(index>0&&plan[index].at>t)index--
  const {type,at,span}=plan[index]
  const x=span?Math.min(1,Math.max(0,(t-at)/span)):1
  return {index,type,mix:x*x*(3-2*x)}
 }
 function composite(g,a,b,type,x){
  const {width:w,height:h}=a
  if(x<=0||x>=1){g.drawImage(x<=0?a:b,0,0);return}
  g.save()
  function layer(src,k){
   if(type==='zoom'){
    const z=1+1.15*k*k
    g.drawImage(src,(1-z)*w/2,(1-z)*h/2,w*z,h*z)
    return
   }
   // Bend the two live images in opposite directions around a moving waist.
   // Source bands remain monotone and meet both undeformed endpoints.
   const phase=src===a?1:-1
   const dest=y=>y+.085*k*phase*h*Math.sin(Math.PI*2*y/h)
   for(let y=0;y<h;y+=8){
    const dh=Math.min(8,h-y),top=Math.round(dest(y)),bottom=Math.round(dest(y+dh))
    const fold=Math.sin(Math.PI*(y+dh/2)/h)
    const inset=k*w*fold*(.19+.13*phase*Math.cos(2*Math.PI*y/h))
    g.drawImage(src,inset,y,w-2*inset,dh,0,top,w,bottom-top)
   }
  }
  layer(a,x);g.globalAlpha=x;layer(b,1-x);g.restore()
 }
 return {names,plan,at,composite}
})()
if(typeof module!=='undefined')module.exports=Transitions
