// Fixed camera, millimetre-like rig units. Hands are indexed by initial screen side.
const Director=(()=>{
 const cues=[[.5,1.5,2.5,2.83,3.8,5.25],[.75,2,3.25,4,5.25]]
 function pose(t,settings={}){
  t=Math.min(6,Math.max(0,t))
  const time=t===6?0:t>=4&&t<=4.6?4:t
  const p=Math.sin(time*Math.PI*2),step=Math.sin(time*Math.PI)
  const hip=[10*step,299+6*p,0],neck=[hip[0]+7*p,145+6*p,0]
  const hands=[],elbows=[],feet=[],knees=[],shoulders=[]
  for(let i=0;i<2;i++){
   const sign=i?1:-1
   let drive=0
   cues[i].forEach((peak,k)=>{
    const at=peak+(settings.shift?.[i]?.[k]||0)
    const hold=k===(i?3:4)?.64-(i?0:-.2):.035
    const width=(i===0&&(k===2||k===3)?.115:.285)*(settings.width||1)
    const clock=settings.clock
    const index=Math.min(180,Math.max(0,Math.round(t*30)))
    const local=clock?clock[index][i]:time
    const q=Math.min(1,Math.max(0,at-local,local-at-hold)/width)
    drive=Math.max(drive,1-q*q*(3-2*q))
   })
   const a=.56+drive*.84,b=.83+drive*1.72
   const shoulder=[neck[0]+sign*47,neck[1]+14,0]
   const elbow=[shoulder[0]+sign*78*Math.sin(a),shoulder[1]+78*Math.cos(a),8]
   const wrist=[elbow[0]+sign*78*Math.sin(b),elbow[1]+78*Math.cos(b),14]
   shoulders.push(shoulder);elbows.push(elbow);hands.push(wrist)
   const ankle=[sign*88,503,0],thigh=[hip[0]+sign*27,hip[1],0]
   const len=Math.hypot(ankle[0]-thigh[0],ankle[1]-thigh[1])
   knees.push([(ankle[0]+thigh[0])/2,(ankle[1]+thigh[1])/2,Math.sqrt(Math.max(0,116**2-len**2/4))])
   feet.push(ankle)
  }
  return {hip,neck,shoulders,elbows,hands,knees,feet}
 }
 function draw(g,t,settings){
  const rig=pose(t,settings),{hip,neck}=rig
  g.save();g.scale(g.canvas.width/432,g.canvas.height/576);g.translate(216,0)
  const bg=g.createRadialGradient(0,235,20,0,235,340)
  bg.addColorStop(0,'#426371');bg.addColorStop(1,'#101c2a')
  g.fillStyle=bg;g.fillRect(-216,0,432,576)
  function ball(x,y,w,h,c,d){
   const f=g.createRadialGradient(x-w*.38,y-h*.35,0,x,y,Math.max(w,h))
   f.addColorStop(0,c);f.addColorStop(1,d)
   g.fillStyle=f;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
  }
  ball(0,531,174,16,'#050a12','#0e182300')
  const blue=['#586985','#101828'],light=['#fffcf0','#899999'],orange=['#ff9840','#9c3619'],skin=['#efaa75','#783f32']
  function limb(a,b,r,s,col){
   g.save();g.translate(a[0],a[1]);g.rotate(Math.atan2(a[0]-b[0],b[1]-a[1]))
   const l=Math.hypot(b[0]-a[0],b[1]-a[1]),f=g.createLinearGradient(-r,0,r,0)
   f.addColorStop(0,col[1]);f.addColorStop(.34,col[0]);f.addColorStop(1,col[1])
   g.fillStyle=f;g.beginPath();g.arc(0,0,r,Math.PI,2*Math.PI);g.lineTo(s,l);g.arc(0,l,s,0,Math.PI);g.fill();g.restore()
  }
  for(let i=0;i<2;i++){
   const s=i?1:-1,k=rig.knees[i].slice(),foot=rig.feet[i];k[0]*=640/(640-k[2])
   limb([hip[0]+s*24,hip[1]],k,27,19,blue);limb(k,foot,19,13,blue)
   limb(foot,[foot[0]+s*15,518],14,13,light)
   limb(rig.shoulders[i],rig.elbows[i],20,15,orange)
   limb(rig.elbows[i],rig.hands[i],15,10,light)
   const [x,y]=rig.hands[i];ball(x+s*5,y,13,16,...skin)
  }
  limb([hip[0],hip[1]-7],[neck[0],neck[1]+40],45,57,orange)
  limb([neck[0],neck[1]+7],[hip[0],hip[1]],4,3,blue)
  const [x,y]=neck
  limb(neck,[x,y-25],14,14,skin)
  ball(x,y-42,31,38,...skin);ball(x,y-68,32,18,'#45404a','#141721')
  for(const s of [-1,1]){ball(x+s*12,y-44,5,3,'white','#c7bdb0');ball(x+s*12,y-44,2.5,3,'#472e27','#161119')}
  ball(x,y-34,4,6,...skin);ball(x,y-23,9,2,'#73342d','#391922')
  g.restore()
 }
 function sample(t,p){
  if(!p?.[24])return [t,null,null]
  const ids=p[11][0]<p[12][0]?[11,12]:[12,11]
  return [t,...ids.map(i=>{
   const h=p[i+12][1]-p[i][1]
   if(h<.08||[i,i+4,i+12].some(j=>p[j][2]<.6))return null
   return Math.round(1000*(p[i][1]-p[i+4][1])/h)/1000
  })]
 }
 // Schmitt trigger. The hand must fall again before a new lift can count.
 function rises(rows,k){
  const out=[]
  let armed=false,last=-1
  for(const [t,...hands] of rows){
   const v=hands[k]
   if(v==null||t-last>.105)armed=false
   if(v==null)continue
   if(v<-.34)armed=true
   if(armed&&v>-.04){out.push(t);armed=false}
   last=t
  }
  return out
 }
 function compare(ref,actual){
  const events=[],shift=[[],[]]
  for(const k of [0,1]){
   const src=rises(ref,k),dst=rises(actual,k)
   for(const [i,t] of src.entries()){
    const candidates=dst.filter(s=>Math.abs(s-t)<=.22&&s>((src[i-1]??-2)+t)/2&&s<=((src[i+1]??10)+t)/2)
    const at=candidates.sort((a,b)=>Math.abs(a-t)-Math.abs(b-t))[0]
    const ms=at===undefined?null:Math.round((at-t)*1000)
    events.push({k,t,at,ms})
    shift[k][i]=ms==null||Math.abs(ms)<25?0:Math.max(-80,Math.min(80,-ms*.8))/1000
   }
  }
  const ok=events.filter(e=>e.ms!=null)
  const lag=ok.length?Math.round(ok.reduce((s,e)=>s+Math.abs(e.ms),0)/ok.length):null
  const stop=actual.filter(r=>r[0]>=4&&r[0]<4.6&&r[1]!=null&&r[2]!=null)
  const drift=stop.length<8?null:Math.max(...[1,2].map(k=>{
   const y=stop.map(r=>r[k]);return Math.max(...y)-Math.min(...y)
  }))
  return {events:events.sort((a,b)=>a.t-b.t),hits:ok.length,lag,shift,drift}
 }
 // Rehearse a corrected take at 30Hz. Each side has its own rate-limited clock.
 function controller(ref,actual){
  const events=compare(ref,actual).events
  const offsets=[0,0]
  return Array.from({length:181},(_,i)=>offsets.map((prev,k)=>{
   const t=i/30
   const e=events.find(e=>e.k===k&&e.t>=t-.11&&e.t<t+.31)
   const want=e?.ms!=null&&Math.abs(e.ms)>=25?Math.max(-.08,Math.min(.08,.0008*e.ms)):0
   offsets[k]=prev+Math.max(-.012,Math.min(.012,want-prev))
   return Math.min(6,Math.max(0,t+offsets[k]))
  }))
 }
 return {pose,draw,cues,sample,rises,compare,controller}
})()
if(typeof module!=='undefined')module.exports=Director
