// Inputs are completed 10 ms frames. Learn y(t+h) from audio through t.
const gestureLags=[1,4,9,16,26,38,51,76,101]
function gestureVector(audio,t,x){
 let k=0
 x[k++]=1
 for(const lag of gestureLags)for(let band=0;band<5;band++)x[k++]=audio[band][t-lag]||0
}
function learnGesture(audio,samples,horizon){
 const n=1+5*gestureLags.length,x=new Float64Array(n)
 const a=Array.from({length:n},()=>new Float64Array(n+1))
 for(const [t,y] of samples){
  if(t<horizon)continue
  gestureVector(audio,t-horizon,x)
  for(let i=0;i<n;i++){
   const row=a[i]
   for(let j=0;j<n;j++)row[j]+=x[i]*x[j]
   row[n]+=x[i]*y
  }
 }
 // Ridge penalty keeps silent or strongly correlated channels well conditioned.
 for(let k=0;k<n;k++)a[k][k]+=k?.04:1e-7
 for(let k=0;k<n;k++){
  const pivot=a[k][k]
  for(let j=k;j<=n;j++)a[k][j]/=pivot
  for(let i=0;i<n;i++)if(i!==k){
   const f=a[i][k]
   for(let j=k;j<=n;j++)a[i][j]-=f*a[k][j]
  }
 }
 return Float64Array.from(a,row=>row[n])
}
function forecastGesture(audio,weights){
 const x=new Float64Array(weights.length),out=new Float32Array(audio[0].length)
 for(let i=0;i<out.length;i++){
  gestureVector(audio,i,x)
  let v=0
  for(let k=0;k<x.length;k++)v+=x[k]*weights[k]
  out[i]=Math.max(0,Math.min(1,v))
 }
 return out
}
let beginGesture,gestureAudio=null,lessons=[],stroke=null,teachJoint=0
function resetLessons(mono,rate){
 lessons=[];stroke=null
 gestureAudio=trace(mono,rate,true)
 $('lessonNote').textContent=''
}
function gestureUI(){
 opts($('joint'),labels,teachJoint)
 const lesson=lessons[teachJoint]
 $('ahead').value=lesson?.horizon??+$('ahead').value
 $('aheadValue').textContent=10*+$('ahead').value+' ms'
 $('takeMode').value=lesson?.mode||'predict'
 for(const key of ['takeMode','forget','review'])$(key).disabled=!lesson
 $('lessonCount').textContent=lesson?lesson.takes.length+tr(' drag| takes')+' · '+(lesson.samples.length/100).toFixed(1)+' s':''
 plotLesson()
}
function gesturePath(series){
 if(!series?.length)return ''
 const step=Math.max(1,Math.floor(series.length/420))
 let path=''
 for(let i=0;i<series.length;i+=step)path+=(i?'L':'M')+(400*i/Math.max(1,series.length-1)).toFixed(1)+' '+(94-88*series[i][1]).toFixed(1)
 return path
}
function plotLesson(){
 const lesson=lessons[teachJoint],take=stroke?.points||lesson?.takes.at(-1)
 $('myPath').setAttribute('d',gesturePath(take))
 $('brainPath').setAttribute('d',!stroke&&lesson?gesturePath(take.map(([i])=>[i,lesson.predicted[i]])):'')
}
// An explicit sound supplies only its own level, onset, release and two memories.
function lessonInput(source){
 if(!source)return gestureAudio
 const level=graph[source],features=[level,...Array.from({length:4},()=>new Float32Array(level.length))]
 for(let i=0;i<level.length;i++){
  const d=level[i]-(level[i-1]||0)
  features[1][i]=Math.max(0,d);features[2][i]=Math.max(0,-d)
  features[3][i]=.2*level[i]+.8*(features[3][i-1]||0)
  features[4][i]=.04*level[i]+.96*(features[4][i-1]||0)
 }
 return features
}
function fitLesson(j){
 const lesson=lessons[j],h=lesson.mode==='now'?0:lesson.horizon
 const input=lessonInput(lesson.source)
 const weights=learnGesture(input,lesson.samples,h)
 lesson.predicted=forecastGesture(input,weights)
 const data=lesson.predicted.slice()
 if(lesson.mode==='copy'){
  data.fill(0)
  for(const [i,y] of lesson.samples)data[i]=y
 }
 const k=lesson.slot
 signals[k]='✦ '+(j+1)+' · '+(lesson.mode==='copy'?'Finger|✦ '+(j+1)+' · Finger':10*h+' ms')
 graph[k]=data;plans[k]=plan(data,Math.round(6000/bpm),lead)
 sweepSlots.add(k);routes[j]=k;inverted[j]=false;strength[j]=100
 ui()
}
function gestureIndex(){return Math.min(graph[0].length-1,Math.floor(pos()*100))}
function addPoint(i,y){
 if(!stroke)return
 const points=stroke.points,[last,v]=points[points.length-1]
 if(i<last||i-points[0][0]>=3000){endStroke();return}
 if(i===last)points[points.length-1][1]=y
 for(let t=last+1;t<=i;t++)points.push([t,v+(y-v)*(t-last)/(i-last)])
 stroke.value=y
}
function endStroke(cancel=false){
 if(!stroke)return
 const {points,j}=stroke;stroke=null
 $('fingerPad').classList.remove('teaching')
 if(cancel||points.length<60){
  $('lessonNote').textContent=tr(cancel?'Avbrutet.|Cancelled.':'Håll kvar och rör fingret i minst 0,6 s.|Hold and move for at least 0.6 s.')
  plotLesson();redraw();return
 }
 const old=lessons[j],r=routes[j]
 const source=old?.slot===r?old.source:((r>=1&&r<=7||r>=11&&r<=17)&&graph[r]?r:0)
 const lesson=lessons[j]=old&&old.source===source?old:{source,slot:old?.slot??signals.length,takes:[],previous:routes[j],flip:inverted[j],strength:strength[j]}
 lesson.takes.push(points)
 if(lesson.takes.length>6)lesson.takes.shift()
 lesson.samples=lesson.takes.flat()
 lesson.horizon=+$('ahead').value;lesson.mode='predict'
 fitLesson(j)
 $('lessonNote').textContent=tr(signals[source])+' · '+tr('Inlärt. Lägg till fler drag eller jämför med ditt senaste.|Learned. Add takes or compare with your latest.')
}
function gestureFrame(i){
 if(stroke){
  addPoint(i,stroke.value)
  if(stroke)plotLesson()
 }
 const take=lessons[teachJoint]?.takes.at(-1)
 const p=take?(i-take[0][0])/take.length:-1
 $('teachCursor').setAttribute('transform','translate('+(p>=0&&p<=1?p*400:-10)+' 0)')
}
function wireGesture(){
 const pad=$('fingerPad')
 function value(e){
  const r=pad.getBoundingClientRect()
  return Math.max(0,Math.min(1,1-(e.clientY-r.top)/r.height))
 }
 function begin(id,y){
  if(stroke||busy)return
  if(!playing)play()
  if(!playing)return
  stroke={id,j:teachJoint,value:y,points:[[gestureIndex(),y]]}
  pad.classList.add('teaching');$('lessonNote').textContent=tr('Visar rörelse …|Teaching …')
  redraw()
 }
 beginGesture=begin
 pad.onpointerdown=e=>{
  if(e.button!==0||stroke)return
  e.preventDefault();pad.setPointerCapture(e.pointerId);begin(e.pointerId,value(e))
 }
 pad.onpointermove=e=>{if(stroke?.id===e.pointerId)addPoint(gestureIndex(),value(e))}
 pad.onpointerup=e=>{if(stroke?.id===e.pointerId){addPoint(gestureIndex(),value(e));endStroke()}}
 pad.onpointercancel=pad.onlostpointercapture=e=>{if(stroke?.id===e.pointerId)endStroke(true)}
 pad.onkeydown=e=>{
  if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat){if(stroke)endStroke();else begin('key',.5)}}
  if(stroke?.id==='key'&&['ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();addPoint(gestureIndex(),Math.max(0,Math.min(1,stroke.value+(e.key==='ArrowUp'?.08:-.08))))
  }
 }
 pad.onblur=()=>{if(stroke?.id==='key')endStroke()}
 $('joint').onchange=e=>{endStroke(true);teachJoint=+e.target.value;$('lessonNote').textContent='';gestureUI();stageControls()}
 $('ahead').oninput=e=>{$('aheadValue').textContent=10*e.target.value+' ms'}
 $('ahead').onchange=e=>{
  const l=lessons[teachJoint]
  if(l){l.horizon=+e.target.value;l.mode='predict';fitLesson(teachJoint)}
 }
 $('takeMode').onchange=e=>{const l=lessons[teachJoint];if(l){l.mode=e.target.value;fitLesson(teachJoint)}}
 $('review').onclick=()=>{
  const take=lessons[teachJoint]?.takes.at(-1)
  if(!take)return
  const t=take[0][0]/100
  if(region&&(t<from||t>=to)){region=false;cutUI()}
  seek(t);if(!playing)play()
 }
 $('forget').onclick=()=>{
  const j=teachJoint,l=lessons[j]
  if(!l)return
  routes=routes.map((r,k)=>r!==l.slot?r:k===j?l.previous:initial[k])
  inverted[j]=l.flip;strength[j]=l.strength
  graph[l.slot]=null;plans[l.slot]=null;signals[l.slot]='—';sweepSlots.delete(l.slot)
  lessons[j]=null;$('lessonNote').textContent='';ui()
 }
}
if(typeof module!=='undefined')module.exports={learnGesture,forecastGesture}
