'use strict'
const $=id=>document.getElementById(id),D=Director
let en=localStorage.getItem('operative-loop.language')==='en'
const tr=s=>s.split('|')[+en]||s.split('|')[0]
const source=$('source'),result=$('result'),rig=$('rig'),graph=$('graph'),seek=$('seek')
let pixels=false
const skew=()=>$('sync').checked?ArmTrace.offset(stats.events):0
$('sync').onchange=()=>jump(t)
let rows=take.rows,stats,clock,custom=false,running=false,stamp=0,t=0,len=6,drawGuide,busy=false
const guide=new Image()
guide.onload=()=>{drawGuide=performer(guide,(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}));paint()}
guide.src='assets/images/counterpulse.jpg'
result.src=take.url
function ui(){
 document.documentElement.lang=en?'en':'sv'
 $('lang').textContent=en?'SV':'EN'
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=tr(e.dataset.t))
 $('play').textContent=tr(running?'Ⅱ Paus|Ⅱ Pause':'▶ Spela|▶ Play')
 $('resultLabel').textContent=custom?'02 · B':take.kling?'02 · Kling':'02 · '+tr('Lokal dansare|Local dancer')
 $('sourceLabel').textContent=!rig.hidden?'01 · '+tr('Nästa|Next'):custom?'01 · A':'01 · '+tr('Referens|Guide')
 $('status').textContent=tr(custom?'Egna klipp · uppskattad timing|Your clips · estimated timing':take.kling?'Uppmätt på Kling-resultatet · tryck på en träff|Measured on Kling output · tap a hit':'Lokal kalibrering · ingen Kling-rendering. Tryck på ett lyft.|Local calibration · no Kling render. Tap a lift.')
 if(pixels)$('status').textContent=tr('Armrörelse · relativ höjd. Drift i procent av rörelseomfånget.|Arm motion · relative height. Drift as a percentage of motion range.')
 const off=ArmTrace.offset(stats.events)
 $('offset').hidden=!custom||!off
 $('offsetText').textContent=tr('Synka visning · flytta B |Sync preview · shift B ')+(off<0?'+':'')+Math.round(-off*30)+tr(' bildrutor. Mätvärdena gäller originalet.| frames. Metrics use original timing.')
 $('marks').replaceChildren()
 for(const e of stats.events){
  const b=document.createElement('button')
  b.textContent=(e.k?tr('H|R'):tr('V|L'))+' '+e.t.toFixed(2)+' · '+(e.ms==null?'—':(e.ms>0?'+':'')+e.ms+' ms')
  b.onclick=()=>jump(e.t)
  $('marks').append(b)
 }
}
function measures(){
 stats=D.compare(...rows);clock=D.controller(...rows)
 $('hits').textContent=stats.hits+' / '+stats.events.length
 $('lag').textContent=stats.lag==null?'—':stats.lag+' ms'
 $('drift').textContent=stats.drift==null?'—':(stats.drift*100).toFixed(1)+'%'
 ui()
}
function trace(){
 const g=graph.getContext('2d')
 g.clearRect(0,0,1400,240)
 for(let k=0;k<2;k++){
  const y=k*116+48
  g.fillStyle='#192737';g.fillRect(0,y,1400,2)
  for(const [j,row] of rows.entries()){
   g.strokeStyle=j?'#ffb36b':'#74ebc8';g.lineWidth=4;g.beginPath()
   let gap=true
   for(const r of row){
    const v=r[k+1]
    if(v==null){gap=true;continue}
    const h=y-Math.min(.8,Math.max(-1.15,v))*52
    if(gap)g.moveTo((r[0]-(j?skew():0))/len*1400,h);else g.lineTo((r[0]-(j?skew():0))/len*1400,h)
    gap=false
   }
   g.stroke()
  }
 }
 g.fillStyle='white';g.fillRect(t/len*1396,0,4,240)
}
function settings(){return {width:+$('width').value/100,clock:$('feedback').checked?clock:null}}
function paint(){
 if(!rig.hidden&&drawGuide)drawGuide(rig.getContext('2d'),t,settings())
 const i=Math.max(0,Math.min(180,Math.round(t*30)))
 const advance=clock[i].map(local=>Math.round(1000*(local-i/30)))
 $('decision').textContent=tr('Förslag · V |Correction · L ')+advance[0]+tr(' ms　 H | ms　 R ')+advance[1]+' ms　/　30 Hz'
 seek.value=t;$('clock').value=t.toFixed(3)+' s';trace()
}
function jump(at){
 pause()
 t=Math.max(0,Math.min(len,at))
 for(const v of [source,result])if(v.readyState)v.currentTime=Math.max(0,Math.min(t+(v===result?skew():0),v.duration-.001))
 paint()
}
function pause(){
 running=false;source.pause();result.pause();cancelAnimationFrame(stamp)
 $('play').textContent=tr('▶ Spela|▶ Play')
}
function tick(){
 if(!running)return
 t=Math.max(0,result.currentTime-skew())
 if(result.ended||t>=len-.005){jump(0);return}
 if(!source.seeking&&Math.abs(source.currentTime-t)>.055)source.currentTime=t
 paint();stamp=requestAnimationFrame(tick)
}
$('play').onclick=()=>{
 if(busy)return
 if(running)return pause()
 if(t>=len-.03)jump(0)
 if(skew()&&t+skew()<0)jump(-skew())
 running=true;ui()
 for(const v of [source,result]){
  v.playbackRate=+$('speed').value
  v.play().catch(e=>{if(e.name!=='AbortError'){pause();$('note').value=tr('Öppna klippen i Safari.|Open the clips in Safari.')}})
 }
 tick()
}
$('speed').onchange=()=>{for(const v of [source,result])v.playbackRate=+$('speed').value}
$('prev').onclick=()=>jump(t-1/30);$('next').onclick=()=>jump(t+1/30)
$('reset').onclick=()=>jump(0);$('jump').onclick=()=>jump(2.28);$('freeze').onclick=()=>jump(4)
seek.oninput=()=>jump(+seek.value)
graph.onclick=e=>jump(e.offsetX/graph.clientWidth*len)
$('lang').onclick=()=>{en=!en;localStorage.setItem('operative-loop.language',en?'en':'sv');ui()}
$('feedback').onchange=$('width').oninput=()=>{
 $('amount').value=$('width').value+'%'
 rig.hidden=!$('feedback').checked&&+$('width').value===100;source.hidden=!rig.hidden;paint();ui()
}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('prompt').value);$('note').value=tr('Kopierad|Copied')}catch{$('prompt').select()}}
$('photo').onchange=e=>{const f=e.target.files[0];if(f){$('character').src=URL.createObjectURL(f);$('note').value=tr('Välj samma bild i Kling. Referensfilmen ändras inte.|Use this same image in Kling. The motion guide stays unchanged.')}}
function disable(state){
 busy=state
 for(const key of ['play','prev','next','seek','width','feedback','analyse','record','reset','jump','freeze'])$(key).disabled=state
}
let abort
$('record').onclick=()=>{
 pause()
 if(!drawGuide||!window.MediaRecorder||!rig.captureStream){$('note').value=tr('Inspelning saknas. Använd originalfilen.|Recording unavailable. Use the original file.');return}
 let stream,rec,invalid=false
 try{
  disable(true);rig.hidden=false;source.hidden=true;ui();t=0;paint()
  stream=rig.captureStream(30)
  const mimeType=['video/mp4;codecs=avc1.42E01F','video/mp4','video/webm;codecs=vp8'].find(v=>MediaRecorder.isTypeSupported(v))
  if(!mimeType)throw Error()
  rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:4000000})
  const chunks=[]
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  rec.onstop=()=>{
   stream.getTracks().forEach(x=>x.stop());abort=null;disable(false);jump(0)
   if(invalid||!chunks.length){$('note').value=tr('Avbruten|Cancelled');return}
   const b=new Blob(chunks,{type:rec.mimeType}),link=$('save')
   link.href=URL.createObjectURL(b);link.download='counterpulse-next.'+(b.type.includes('mp4')?'mp4':'webm');link.hidden=false
   offerRecording(link,b,tr);$('note').value=link.download
  }
  rec.start();const start=performance.now()
  abort=()=>{invalid=true;if(rec.state==='recording')rec.stop()}
  rec.onerror=abort
  function loop(now){
   if(rec.state!=='recording')return
   t=Math.max(0,(now-start)/1000)
   if(t>=6){rec.stop();return}
   paint();requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
 }catch{stream?.getTracks().forEach(x=>x.stop());disable(false);$('note').value=tr('Kan inte spela in här.|Cannot record here.')}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();abort?.()}})
function waitEvent(v,name){
 return new Promise((ok,no)=>{
  const finish=e=>{clearTimeout(timer);v.removeEventListener(name,finish);v.removeEventListener('error',finish);e?.type===name?ok():no(Error(name))}
  const timer=setTimeout(finish,18000);v.addEventListener(name,finish);v.addEventListener('error',finish)
 })
}
function readyVideo(){
 // Start both decoders in the user gesture. Some mobile browsers defer loadeddata
 // for detached, paused videos with the default preload policy.
 const v=document.createElement('video')
 v.playsInline=true;v.muted=true;v.preload='auto'
 v.style.cssText='position:fixed;top:0;left:0;width:2px;height:2px;opacity:.01;pointer-events:none'
 v.setAttribute('aria-hidden','true')
 document.body.append(v)
 return v
}
async function loadClip(v,url){
 const loaded=waitEvent(v,'loadeddata')
 v.src=url;v.load()
 v.play()?.then(()=>v.pause(),()=>{})
 await loaded
 v.pause()
 if(!(v.videoWidth&&v.videoHeight&&v.duration>.5))throw Error('duration')
}
async function scan(v,index,fast){
 const data=[],tracker=fast?ArmTrace.scanner():null
 const canvas=document.createElement('canvas')
 canvas.height=fast?320:480;canvas.width=fast?240:Math.max(1,Math.min(960,Math.round(v.videoWidth/v.videoHeight*480)))
 const g=canvas.getContext('2d',{willReadFrequently:true})
 let engine
 try{
  if(!fast){
   progress(index,tr('Hämtar kroppsmodell|Loading pose model'))
   try{engine=await openVision(false,true,'full',false)}catch{throw Error('model')}
  }
  for(let i=0;i<Math.floor(len*30);i++){
   const time=i/30
   // Sample inside each nominal frame to avoid landing one frame early.
   const target=time+1/60
   if(Math.abs(v.currentTime-target)>.0001||v.seeking){
    const waited=waitEvent(v,'seeked');v.currentTime=target;await waited
   }
   g.drawImage(v,0,0,canvas.width,canvas.height)
   if(fast)tracker.push(time,g.getImageData(0,0,240,320).data)
   else{
    let points
    try{points=engine.detect(canvas,false,Math.round(time*1000)).points}catch{throw Error('model')}
    data.push(D.sample(time,points?.map(p=>[p.x,p.y,p.visibility])))
   }
   progress(index,Math.round(100*(i+1)/Math.floor(len*30))+'%')
   if(i%8===0)await new Promise(r=>setTimeout(r,0))
  }
  const out=fast?tracker.finish():data
  if(out.filter(r=>r[1]!=null||r[2]!=null).length<8)throw Error(fast?'motion':'hands')
  return out
 }finally{engine?.close();canvas.width=canvas.height=1}
}
function progress(index,msg){
 $('report').value=$('note').value=index+' / 2 · '+msg
}
let urls=[]
$('analyse').onclick=async()=>{
 if(busy)return
 pause()
 const files=[$('a').files[0],$('b').files[0]]
 if(!files[1]){$('report').value=tr('Välj resultatfilen.|Select an output.');return}
 const vids=files.map(()=>readyVideo())
 const next=files.map(f=>f?URL.createObjectURL(f):take.source)
 const oldLen=len,fast=$('method').value==='pixels'
 let index=1,used=false
 try{
  disable(true);progress(1,tr('Öppnar filmer …|Opening clips …'))
  const opened=await Promise.allSettled(vids.map((v,i)=>loadClip(v,next[i])))
  for(const [i,r] of opened.entries())if(r.status==='rejected'){index=i+1;throw r.reason}
  len=Math.min(6,...vids.map(v=>v.duration))
  const measured=[]
  for(index=1;index<=2;index++){
   progress(index,tr('Mäter …|Measuring …'))
   measured.push(await scan(vids[index-1],index,fast))
  }
  $('calibration').hidden=true;custom=true;rows=measured;seek.max=len;pixels=fast
  $('loop').hidden=!!files[0];rig.hidden=true;source.hidden=false
  $('width').value=100;$('feedback').checked=false;$('amount').value='100%'
  source.src=next[0];result.src=next[1]
  used=true;urls.filter(u=>u.startsWith('blob:')).forEach(u=>URL.revokeObjectURL(u));urls=next
  $('sync').checked=false
  measures();jump(0)
  $('note').value=$('report').value=tr('Klart · |Done · ')+stats.hits+' / '+stats.events.length+tr(' matchade lyft| matched lifts')
  $('graph').scrollIntoView({block:'center'})
 }catch(e){
  len=oldLen
  const reason={
   model:'Kroppsmodellen gick inte att starta. Välj Armrörelse.|Pose model unavailable. Choose Arm motion.',
   motion:'Ingen tydlig armrörelse. Prova Handleder.|No clear arm movement. Try Wrists.',
   hands:'För få synliga handleder. Prova Armrörelse.|Too few visible wrists. Try Arm motion.',
   duration:'Välj en film längre än en halv sekund.|Choose a clip longer than half a second.',
   seeked:'Bildrutan gick inte att läsa. Prova en H.264-export i Safari.|Could not seek. Try an H.264 export in Safari.',
   loadeddata:'Filmen öppnades inte. Prova H.264 i Safari.|Video did not load. Try H.264 in Safari.'
  }
  progress(index,tr(reason[e.message]||'Bildanalysen avbröts. Försök i Safari.|Image analysis interrupted. Try Safari.'))
 }finally{
  for(const v of vids){v.pause();v.removeAttribute('src');v.load();v.remove()}
  if(!used)next.filter(u=>u.startsWith('blob:')).forEach(u=>URL.revokeObjectURL(u))
  disable(false)
 }
}
source.src=take.source
$('replay').onchange=()=>{
 pause()
 const after=$('replay').checked
 $('loop').hidden=after
 $('feedback').checked=false;$('width').value='100';$('amount').value='100%'
 rig.hidden=true;source.hidden=false
 rows=after?[take.rows[0],revised]:take.rows
 result.src=after?'assets/video/counterpulse-next.mp4':take.url
 measures();jump(0)
}
measures();paint()
