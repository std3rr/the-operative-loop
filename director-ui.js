'use strict'
const $=id=>document.getElementById(id),D=Director
let en=localStorage.getItem('operative-loop.language')==='en'
const tr=s=>s.split('|')[+en]||s.split('|')[0]
const source=$('source'),result=$('result'),rig=$('rig'),graph=$('graph'),seek=$('seek')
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
    if(gap)g.moveTo(r[0]/len*1400,h);else g.lineTo(r[0]/len*1400,h)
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
 for(const v of [source,result])if(v.readyState)v.currentTime=Math.min(t,v.duration-.001)
 paint()
}
function pause(){
 running=false;source.pause();result.pause();cancelAnimationFrame(stamp)
 $('play').textContent=tr('▶ Spela|▶ Play')
}
function tick(){
 if(!running)return
 t=result.currentTime
 if(result.ended||t>=len-.005){jump(0);return}
 if(!source.seeking&&Math.abs(source.currentTime-t)>.055)source.currentTime=t
 paint();stamp=requestAnimationFrame(tick)
}
$('play').onclick=()=>{
 if(busy)return
 if(running)return pause()
 if(t>=len-.03)jump(0)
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
  const finish=e=>{clearTimeout(timer);v.removeEventListener(name,finish);v.removeEventListener('error',finish);e?.type===name?ok():no(Error('video'))}
  const timer=setTimeout(finish,10000);v.addEventListener(name,finish);v.addEventListener('error',finish)
 })
}
async function scan(v,index){
 const worker=new Worker('vision.js?v=190'),data=[]
 const ask=message=>new Promise((resolve,reject)=>{
  const timer=setTimeout(reject,35000)
  worker.onerror=reject;worker.onmessage=e=>{clearTimeout(timer);e.data.failed?reject():resolve(e.data)}
  worker.postMessage(message,message.frame?[message.frame.data.buffer]:[])
 })
 try{
  await ask({init:true,body:true,quality:'full'})
  const canvas=document.createElement('canvas')
  canvas.height=480;canvas.width=Math.max(1,Math.min(960,Math.round(v.videoWidth/v.videoHeight*480)))
  const g=canvas.getContext('2d',{willReadFrequently:true})
  for(let i=0;i<Math.floor(len*30);i++){
   const time=i/30
   if(Math.abs(v.currentTime-time)>.0001){const waited=waitEvent(v,'seeked');v.currentTime=time;await waited}
   g.drawImage(v,0,0,canvas.width,480)
   const {points}=await ask({frame:g.getImageData(0,0,canvas.width,480)})
   data.push(D.sample(time,points?.map(p=>[p.x,p.y,p.visibility])))
   $('note').value=index+' / 2 · '+Math.round(100*(i+1)/(len*30))+'%'
  }
  return data
 }finally{worker.terminate()}
}
$('analyse').onclick=async()=>{
 pause()
 const files=[$('a').files[0],$('b').files[0]]
 if(!files[1]){$('note').value=tr('Välj resultatfilen.|Select an output.');return}
 const vids=[source,result].map(()=>{const v=document.createElement('video');v.muted=v.playsInline=true;return v})
 const oldLen=len
 try{
  disable(true);$('note').value=tr('Laddar modell …|Loading model …')
  await Promise.all(vids.map((v,i)=>{const wait=waitEvent(v,'loadeddata');v.src=files[i]?URL.createObjectURL(files[i]):take.source;return wait}))
  len=Math.min(6,...vids.map(v=>v.duration));if(!(len>.5))throw Error()
  const measured=[await scan(vids[0],1),await scan(vids[1],2)]
  if(measured.some(m=>m.filter(r=>r[1]!=null||r[2]!=null).length<8))throw Error()
  $('calibration').hidden=true;custom=true;rows=measured;seek.max=len
  $('loop').hidden=!!files[0];rig.hidden=true;source.hidden=false
  $('width').value=100;$('feedback').checked=false;$('amount').value='100%'
  source.src=vids[0].src;result.src=vids[1].src
  measures();$('note').value='';jump(0)
 }catch{len=oldLen;$('note').value=tr('Mätningen misslyckades. Kontrollera filerna, nätet och att handlederna syns.|Measurement failed. Check clips, connection and wrist visibility.')}
 finally{disable(false)}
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
