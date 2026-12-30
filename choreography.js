// Source seconds, vertical displacement (up positive), horizontal displacement.
const Choreo=(()=>{
 function detect(points){
  const events=[],last=[-1,-1,-1,-1]
  let run=[]
  function finish(){
   if(run.length<5)return
   const smooth=run.map(([t,y,x],i)=>[t,...[1,2].map(k=>((run[i-1]||run[i])[k]+2*run[i][k]+(run[i+1]||run[i])[k])/4)])
   const acc=[]
   for(let i=1;i<smooth.length-1;i++){
    const [t,y,x]=smooth[i],a=smooth[i-1],b=smooth[i+1]
    const before=[(y-a[1])/(t-a[0]),(x-a[2])/(t-a[0])]
    const after=[(b[1]-y)/(b[0]-t),(b[2]-x)/(b[0]-t)]
    acc[i]=2*Math.hypot(after[0]-before[0],after[1]-before[1])/(b[0]-a[0])
   }
   const peak=Math.max(2,...acc.slice(1))*.42
   for(let i=2;i<smooth.length-2;i++){
    const [time,y,x]=smooth[i],a=smooth[i-2],b=smooth[i+2]
    function emit(kind){
     if(time-last[kind]>.24){events.push({time,kind});last[kind]=time}
    }
    const u=y-a[1],v=b[1]-y,r=x-a[2],s=b[2]-x
    if(u>.025&&v<-.025&&y>=smooth[i-1][1]&&y>smooth[i+1][1])emit(0)
    if(u<-.025&&v>.025&&y<=smooth[i-1][1]&&y<smooth[i+1][1])emit(1)
    if(acc[i]>peak&&acc[i]>acc[i-1]&&acc[i]>=acc[i+1])emit(2)
    const scale=Math.hypot(u,r)*Math.hypot(v,s)
    if(scale>.002&&u*v+r*s<-.2*scale)emit(3)
   }
  }
  for(const p of points){
   if(run.length&&p[0]-run.at(-1)[0]>.32){finish();run=[]}
   run.push(p)
  }
  finish()
  return events
 }
 function hits(signal){
  const times=[]
  let peak=0,last=-20,mean=0
  for(const v of signal)peak=Math.max(v,peak)
  for(let i=0;i<signal.length;i++){
   const v=signal[i]
   if(i-last>=14&&v>.12*peak&&v>mean*1.35+.04*peak&&v>(signal[i-1]||0)+peak*.015){
    times.push(i/100);last=i
   }
   mean+=.12*(v-mean)
  }
  return times
 }
 function align(events,targets,lo,hi,span,duration,bounce){
  const out=[]
  for(let i=0;i*span<duration&&out.length<3900&&i<900;i++){
   const rev=bounce&&i%2===1,start=i*span
   out.push([start,+rev])
   if(!events.length)break
   for(const e of rev?events.slice().reverse():events){
    const p=(e.time-lo)/(hi-lo),q=rev?1-p:p
    if(q<=0||q>=1)continue
    const prev=out.at(-1),delta=q-(rev?1-prev[1]:prev[1])
    if(delta*span<.09)continue
    let best=null,dist=Math.min(.36,span*.24)
    const list=targets[e.kind]||[],ideal=start+q*span
    let l=0,h=list.length
    while(l<h){const mid=(l+h)>>1;if(list[mid]<ideal-dist)l=mid+1;else h=mid}
    for(;l<list.length&&list[l]<ideal+dist;l++){
     const hit=list[l],gap=hit-prev[0]
     if(gap<Math.max(.09,.38*delta*span)||start+span-hit<Math.max(.08,.38*(1-q)*span))continue
     if(Math.abs(hit-ideal)<dist){best=hit;dist=Math.abs(hit-ideal)}
    }
    if(best!==null)out.push([best,p,e.kind])
    if(out.length>=3900)break
   }
   out.push([start+span,rev?0:1])
  }
  return out
 }
 function warp(m,t){
  let a=0,b=m.length-1
  if(t>=m[b][0])return m[b][1]
  while(b-a>1){let i=(a+b)>>1;if(m[i][0]<=t)a=i;else b=i}
  const [x,y]=m[a],[z,w]=m[b]
  return y+(w-y)*(t-x)/(z-x)
 }
 return {detect,hits,align,warp}
})()
if(typeof module!=='undefined')module.exports=Choreo

function wireChoreography(){
 const names=['Topp|Peak','Botten|Bottom','Acceleration','Riktningsbyte|Turn']
 const colors=['#67eed1','#fdb56a','#c1a0ff','#ff86ab']
 const picks=['12','13','14','odd']
 const panel=$('choreo'),canvas=$('motionPlot'),ctx=canvas.getContext('2d')
 const paths=Array.from({length:6},()=>new Map())
 let samples=[],events=[],map=[],total=4,demo=true,lastGraph=null,lastTrack=null,lastT=-1
 const example=Array.from({length:81},(_,i)=>[i/20,-Math.cos(i*Math.PI/20+.46*Math.sin(i*.22)),.12*Math.sin(i*.3)])
 const available=()=>['off','all','odd','even','5',...partIds().map(String)]
 function ui(){
  panel.hidden=style!==10
  if(panel.hidden)return
  const changed=lastGraph!==graph||lastTrack!==partsPCM
  lastGraph=graph;lastTrack=partsPCM
  const labels={off:'Av|Off',all:'Alla slag|All beats',odd:'1, 3, 5…',even:'2, 4, 6…'}
  names.forEach((name,k)=>{
   const el=$('routeC'+k)
   el.replaceChildren(...available().map(id=>new Option(tr(labels[id]||signals[+id]),id,false,picks[k]===id)))
   if(!available().includes(picks[k]))el.value='off'
   el.onchange=()=>{picks[k]=el.value;apply()}
  })
  if(!filmReady){demo=true;samples=example;total=4;apply()}
  else if(demo){demo=false;samples=[];events=[];map=[];draw(0)}
  else if(changed&&samples.length)apply()
  status()
 }
 function status(){
  $('chInfo').textContent=demo?tr('Exempel · följ punkten i takt med ljudet.|Example · follow the dot with the sound.'):
   samples.length?tr('Uppmätta positioner|Measured positions')+' · '+samples.length:
   tr('Spela filmen med kroppsspårning och välj Analysera.|Play the clip with body tracking and select Analyse.')
  $('chApply').disabled=!filmReady
  $('chJoint').disabled=!filmReady
  $('chCount').textContent=events.length+' '+tr('händelser|events')+' · '+map.filter(p=>p.length===3&&p[0]<duration).length+' '+tr('synkade träffar|synced hits')
  names.forEach((name,k)=>$('chName'+k).textContent=tr(name)+' · '+events.filter(e=>e.kind===k).length)
 }
 function apply(){
  if(!demo&&!samples.length)return
  const lo=demo?0:filmTiming.lo*total,hi=demo?4:filmTiming.hi*total
  const span=demo?4:filmTiming.beats?60*filmTiming.beats/bpm:hi-lo
  const targets=picks.map(id=>{
   if(!available().includes(id)||id==='off')return []
   if(Number.isFinite(+id))return Choreo.hits(graph[+id]||[])
   return Array.from({length:Math.ceil(duration*bpm/60)},(_,i)=>i).filter(i=>id==='all'||i%2===+(id==='even')).map(i=>60*i/bpm)
  })
  events=Choreo.detect(samples).filter(e=>e.time>lo&&e.time<hi)
  map=Choreo.align(events,targets,lo,hi,span,duration,demo||filmTiming.bounce)
  if(!map.some(p=>p.length===3))map=[]
  if(!demo){
   filmTiming.knots=map.length?map:null
   scoreSession?.timing()
  }
  status();draw(pos());redraw()
 }
 function observe(pose,t,aspect){
  const c=pose.coords,h=Math.hypot((c[13][0]-c[14][0])*aspect,c[13][1]-c[14][1])
  if(h<.05)return
  ;[2,5,7,10,8,11].forEach((j,i)=>{
   const p=c[j],ref=c[[0,3,6,9,6,9][i]]
   if([p,ref].some(q=>q[3]<.65||q[0]<0||q[0]>1||q[1]<0||q[1]>1))return
   paths[i].set(Math.round(t*20)/20,[(ref[1]-p[1])/h,(p[0]-ref[0])*aspect/h])
  })
  if(!samples.length&&t<.45&&lastT>total-.55&&lastT>t+.4&&paths[+$('chJoint').value].size>=7)analyse()
  lastT=t;total=$('footage').duration
  if(!samples.length)$('chInfo').textContent=tr('Spårade punkter|Tracked points')+' · '+paths[+$('chJoint').value].size
 }
 function analyse(){
  if(!filmReady)return
  samples=Array.from(paths[+$('chJoint').value],([t,v])=>[t,...v]).sort((a,b)=>a[0]-b[0])
  total=$('footage').duration
  if(samples.length<5){
   samples=[];clearMap();$('chInfo').textContent=tr('För få punkter. Spela med leden synlig.|Too few points. Play with the joint visible.');return
  }
  apply()
 }
 function clearMap(){
  samples=[];map=[];events=[];filmTiming.knots=null;scoreSession?.timing();status();draw(0);redraw()
 }
 function exampleTime(t){
  return map.length&&t<=map.at(-1)[0]?Choreo.warp(map,t):1-Math.abs(1-(t/4)%2)
 }
 function drive(t,m){
  if(!demo||filmReady||stillImage||style!==10||!panel.open)return
  const i=80*exampleTime(t)
  if(routes[0]===9)m[0]=.5-.5*Math.cos(i*Math.PI/20+.46*Math.sin(i*.22))
 }
 function draw(t){
  if(panel.hidden||!panel.open)return
  const g=ctx
  g.fillStyle='#10141d';g.fillRect(0,0,640,220)
  if(!samples.length)return
  const f=exampleTime(t)
  const at=demo?4*f:$('footage').currentTime
  const x=s=>20+600*s/total
  const y=v=>83-55*Math.tanh(v)
  g.lineWidth=3;g.strokeStyle='#9bb6cb';g.beginPath()
  samples.forEach(([s,v],i)=>{if(!i||s-samples[i-1][0]>.32)g.moveTo(x(s),y(v));else g.lineTo(x(s),y(v))})
  g.stroke()
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  for(const e of events)dot(x(e.time),142+e.kind*9,4,colors[e.kind])
  const p=samples.reduce((a,b)=>Math.abs(a[0]-at)<Math.abs(b[0]-at)?a:b)
  g.fillStyle='#ffffff44';g.fillRect(x(at)-1,10,2,168)
  dot(x(at),y(p[1]),9,'white')
  g.fillStyle='#364150';g.fillRect(20,198,600,2)
  for(const [s,,k] of map)if(k!=null&&s<duration)dot(20+600*s/duration,199,5,colors[k])
  dot(20+600*t/duration,199,7,'white')
 }
 $('chApply').onclick=analyse
 $('chJoint').onchange=analyse
 $('chClear').onclick=()=>{if(!demo)clearMap();else{picks.fill('off');ui()}}
 panel.ontoggle=()=>draw(pos())
 panel.open=new URLSearchParams(location.search).get('scene')==='choreography'
 return {ui,observe,draw,drive,reset(){lastT=-1;paths.forEach(p=>p.clear());samples=[];events=[];map=[]},
 timing(){if(samples.length)apply()}}
}
