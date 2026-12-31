'use strict'
const $=id=>document.getElementById(id),D=Director
let en=localStorage.getItem('operative-loop.language')==='en'
const tr=s=>s.split('|')[+en]||s.split('|')[0]
const source=$('source'),result=$('result'),rig=$('rig'),graph=$('graph'),seek=$('seek')
let pixels=false,directorAudio=null
const skew=()=>$('sync').checked?ArmTrace.offset(stats.events):0
$('sync').onchange=()=>jump(t)
let rows=take.rows,stats,clock,custom=false,running=false,stamp=0,t=0,len=6,drawGuide,busy=false
const guide=new Image()
guide.onload=()=>{drawGuide=performer(guide,(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}));paint()}
guide.src='assets/images/counterpulse.jpg'
result.src=take.url
let own=null,single=false,compared=false,edited=false,subjectURL=''
const demoPrompt=$('prompt').value
function rebuildPrompt(force=false){
 if(edited&&!force){$('edited').textContent=tr('Din redigering är kvar. Bygg om för att ersätta texten.|Your edits are preserved. Rebuild to replace the text.');return}
 $('prompt').value=own?Reference.prompt(own):subjectURL?Reference.prompt({duration:6}):demoPrompt
 edited=false;$('edited').textContent=''
}
$('prompt').oninput=()=>{edited=true}
$('refreshPrompt').onclick=()=>rebuildPrompt(true)
$('photo').onchange=e=>{
 const f=e.target.files[0];if(!f)return
 if(subjectURL)URL.revokeObjectURL(subjectURL)
 subjectURL=URL.createObjectURL(f)
 $('character').src=$('subject').href=subjectURL;$('subject').download=f.name
 $('refreshPrompt').hidden=false
 $('note').value=tr('Välj samma bild i Kling.|Use the same image in Kling.')
 rebuildPrompt()
}
function soloUI(){
 $('second').hidden=single
 $('pair').classList.toggle('single',single)
 for(const id of ['graph','stats','marks','status'])$(id).hidden=!!own&&!compared
 for(const id of ['ownHelp','ownTools'])$(id).hidden=!own
 for(const id of ['demoDancer','demoRig','demoHelp','jump','freeze'])$(id).hidden=!!own
 $('refreshPrompt').hidden=!own&&!subjectURL
 if(!own)return
 $('sourceLabel').textContent=tr('A · Din rörelse|A · Your motion')
 $('analyse').textContent=tr($('b').files[0]?'Mät A + B|Measure A + B':'Hitta armlyft i A|Find arm lifts in A')
 $('loop').hidden=$('calibration').hidden=true
 $('sound').textContent=tr(source.muted?'Slå på ljud|Enable audio':'Stäng av ljud|Mute')
 $('sound').hidden=!!own.silent||!!directorAudio
 $('sound').setAttribute('aria-pressed',String(!source.muted))
 $('refName').textContent=own.file.name+' · '+own.duration.toFixed(2)+' s'
 $('warning').textContent=[
  own.duration<3||own.duration>30?tr('Välj ett avsnitt på 3–30 sekunder för Kling.|Choose a 3–30 second section for Kling.'):'',
  own.duration>10&&own.duration<=30?tr('Över 10 s. Välj filmens riktning eller dela upp i Batch.|Over 10 s. Use video orientation or split in Batch.'):'',
  own.pair?tr('Två figurer spelades in. För Kling välj 01 eller 02 i Studio.|Two figures recorded. Choose 01 or 02 in Studio for Kling.'):'',
  own.file.type.includes('webm')?tr('Konvertera WebM till MP4 om Kling inte tar emot filen.|Convert WebM to MP4 if Kling rejects it.'):'',
  own.silent?tr('Score innehåller inget ljud.|Score has no audio.'):''
 ].filter(Boolean).join(' ')
}
$('sound').onclick=()=>{source.muted=!source.muted;soloUI()}
function showMarkers(){
 $('cueList').replaceChildren()
 for(const m of [...own.markers,...own.observed].sort((a,b)=>a.t-b.t)){
  const b=document.createElement('button');b.textContent=m.t.toFixed(2)+'s '+m.label+' ×'
  b.onclick=()=>{
   for(const k of ['markers','observed'])own[k]=own[k].filter(x=>x!==m)
   showMarkers()
  }
  $('cueList').append(b)
 }
 rebuildPrompt()
}
$('addCue').onclick=()=>{
 if(!own)return
 pause();own.markers.push({t,label:$('cue').value.trim()||'sharp accent'})
 own.markers.sort((a,b)=>a.t-b.t);$('cue').value='';showMarkers()
}
$('findCues').onclick=async()=>{
 if(!own||busy)return
 const before=t,old=len
 pause();disable(true)
 try{
  len=Math.min(6,own.duration)
  const data=await scan(source,1,$('method').value==='pixels')
  own.observed=[0,1].flatMap(k=>D.rises(data,k).map(t=>({t,label:k?'screen-right':'screen-left'}))).sort((a,b)=>a.t-b.t)
  showMarkers()
  $('note').value=$('report').value=tr('Uppskattade lyft|Estimated lifts')+' · '+own.observed.length+' / '+len.toFixed(1)+' s'
 }catch{$('note').value=$('report').value=tr('Kunde inte mäta lyft. Markera tider manuellt.|Cannot measure lifts. Mark times manually.')}
 finally{len=old;disable(false);jump(before)}
}
// Reconstruct a silent rig only when the chosen input is a ragdoll score.
let originalScore
async function scoreMovie(file){
 const s=PerformanceScore.parse(await file.text())
 if(s.style!==7)throw Error('style')
 if(!window.MediaRecorder)throw Error('recorder')
 const duration=s.frames.at(-1)[0]-s.start
 if(duration<.51)throw Error('short')
 const canvas=document.createElement('canvas');canvas.width=720;canvas.height=960
 const ctx=canvas.getContext('2d'),pose=Retarget.player(s,PerformanceScore,jointRig)
 const dancer=$('targetRig').value==='dancer'
 let render
 if(dancer){
  const image=new Image()
  image.src='assets/images/dancer.webp'
  await image.decode()
  render=photoRig(image)
 }
 for(let j=0;j<2;j++)stomp[j]=s.stomp?.[j]===true
 const draw=at=>{
  const p=pose(at+s.start)
  if(dancer)render(ctx,720,960,p)
  else drawDoll(ctx,720,960,p,[.4,.95,.9],s.actor)
 }
 draw(0)
 const stream=canvas.captureStream(30)
 try{
  const mimeType=['video/mp4','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x))
  const rec=new MediaRecorder(stream,mimeType?{mimeType}:{}),parts=[]
  const clip=await new Promise((ok,no)=>{
   let raf,interrupted=false
   const cancel=()=>{if(document.hidden&&rec.state==='recording'){interrupted=true;rec.stop()}}
   rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
   rec.onerror=()=>{interrupted=true;no(Error('recorder'))}
   rec.onstop=()=>{
    cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',cancel)
    if(interrupted||!parts.length)return no(Error('recorder'))
    const type=parts[0].type||rec.mimeType
    ok(new File(parts,[(dancer?'dancer.':'ragdoll.')+(type.includes('mp4')?'mp4':'webm')],{type}))
   }
   rec.start();const start=performance.now()
   document.addEventListener('visibilitychange',cancel)
   function frame(now){
    if(rec.state!=='recording')return
    const at=Math.max(0,(now-start)/1000)
    if(at>=duration){rec.stop();return}
    try{draw(at)}catch{interrupted=true;rec.stop();return}
    $('report').value=tr('Skapar tyst film · |Rendering silent clip · ')+Math.round(at*100/duration)+'%'
    raf=requestAnimationFrame(frame)
   }
   raf=requestAnimationFrame(frame)
  })
  return {file:clip,meta:{silent:true,duration,bpm:s.transport?.bpm,frames:s.frames.map(([t,...m])=>[t-s.start,...m])}}
 }finally{stream.getTracks().forEach(x=>x.stop())}
}
async function useFile(file,meta={}){
 if(!file||busy)return
 pause();disable(true)
 let url,v
 try{
  const prior=file===originalScore?own:null
  let scoreFile=null
  $('report').value=tr('Öppnar A …|Opening A …')
  if(/\.json$/i.test(file.name)||file.type==='application/json'){
   scoreFile=file
   const rendered=await scoreMovie(file);file=rendered.file;meta=rendered.meta
  }
  if(!scoreFile&&meta.frames?.length>1){
   const s=PerformanceScore.begin(7,0,Array(8).fill('motor'),0)
   s.frames=meta.frames;s.bones=meta.bones
   if(meta.bpm)s.transport={bpm:meta.bpm,lo:0,hi:1,ease:false,bounce:false,beats:0}
   scoreFile=new File([JSON.stringify(s)],'studio.json',{type:'application/json'})
  }
  url=URL.createObjectURL(file);v=readyVideo()
  await loadClip(v,url)
  let seconds=v.duration
  if(!Number.isFinite(seconds)){
   if(meta.duration>0)seconds=meta.duration
   else{
    const seeked=waitEvent(v,'seeked');v.currentTime=1e7;await seeked
    seconds=Number.isFinite(v.duration)?v.duration:v.currentTime
   }
  }
  if(!(seconds>.5&&seconds<1e6))throw Error('duration')
  originalScore=scoreFile
  $('remake').hidden=!scoreFile
  if(own)URL.revokeObjectURL(own.url)
  for(const u of urls)if(u.startsWith('blob:'))URL.revokeObjectURL(u)
  urls=[];own={file,url,duration:seconds,markers:prior?.markers||[],observed:[],frames:meta.frames||[],bpm:meta.bpm,pair:meta.pair,silent:meta.silent}
  len=seconds;compared=false;single=custom=true;pixels=false;rows=[[],[]]
  $('b').value='';$('cue').value='';$('sync').checked=false;$('width').value='100';$('feedback').checked=false
  rig.hidden=true;source.hidden=false;source.muted=!!meta.silent
  result.removeAttribute('src');result.load();source.src=url;source.load()
  $('guideDownload').href=url;$('guideDownload').download=file.name
  $('guideDownload').onclick=async e=>{
   if(!navigator.share)return
   e.preventDefault()
   if(await shareRecording(navigator,file)==='fallback'){
    $('guideDownload').onclick=null;$('guideDownload').click()
   }
  }
  $('speed').value='1';seek.max=len
  $('note').value='';$('report').value=tr('A är klar. Spela eller gå till Kling.|A is ready. Play or go to Kling.')
  if(!prior)edited=false
  showMarkers();measures();jump(0)
 }catch(e){
  if(url)URL.revokeObjectURL(url)
  $('a').value=''
  $('report').value=tr(e.message==='short'?'För kort tagning. Spela in minst en sekund.|Take too short. Record at least one second.':e.message==='style'?'Välj en Score för marionetten eller en video.|Choose a ragdoll score or video.':'Kunde inte läsa A. Prova en MP4-export från studion.|Could not load A. Try an MP4 Studio export.')
 }finally{
  if(v){v.pause();v.removeAttribute('src');v.load();v.remove()}
  disable(false)
 }
}
$('remake').onclick=()=>useFile(originalScore)
$('a').onchange=()=>useFile($('a').files[0])
async function receive(){
 const q=new URLSearchParams(location.hash.slice(1))
 if(!q.has('clip')&&!q.has('score'))return
 history.replaceState(null,'',location.pathname+location.search)
 async function read(key){
  const u=q.get(key)
  if(!u?.startsWith('blob:'+location.origin+'/'))throw Error()
  const res=await fetch(u);if(!res.ok)throw Error()
  return res.blob()
 }
 try{
  const json=q.has('score'),file=await read(json?'score':'clip')
  const meta=q.has('meta')?JSON.parse(await (await read('meta')).text()):{}
  await useFile(new File([file],json?'score.json':file.type.includes('webm')?'studio.webm':'studio.mp4',{type:file.type}),meta)
 }catch{$('report').value=tr('Länken har gått ut. Välj din sparade fil i A.|Link expired. Choose the saved file in A.')}
}

function ui(){
 document.documentElement.lang=en?'en':'sv'
 $('lang').textContent=en?'SV':'EN'
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=tr(e.dataset.t))
 $('play').textContent=tr(running?'⏸ Paus|⏸ Pause':'▶ Spela|▶ Play')
 $('resultLabel').textContent=custom?'02 · B':take.kling?'02 · Kling':'02 · '+tr('Lokal dansare|Local dancer')
 $('sourceLabel').textContent=!rig.hidden?'01 · '+tr('Nästa|Next'):custom?'01 · A':'01 · '+tr('Referens|Guide')
 $('status').textContent=tr(custom?'Egna klipp · uppskattad timing|Your clips · estimated timing':take.kling?'Uppmätt på Kling-resultatet · tryck på en träff|Measured on Kling output · tap a hit':'Lokal kalibrering · ingen Kling-rendering. Tryck på ett lyft.|Local calibration · no Kling render. Tap a lift.')
 if(pixels)$('status').textContent=tr('Armrörelse · relativ höjd. Drift i procent av rörelseomfånget.|Arm motion · relative height. Drift as a percentage of motion range.')
 const off=ArmTrace.offset(stats.events)
 $('offset').hidden=!custom||!off
 $('offsetText').textContent=tr('Synka visning · flytta B |Sync preview · shift B ')+(off<0?'+':'')+Math.round(-off*30)+tr(' bildrutor. Mätvärdena gäller originalet.| frames. Metrics use original timing.')
 soloUI()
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
 for(const v of single?[source]:[source,result])if(v.readyState)v.currentTime=Math.max(0,Math.min(t+(v===result?skew():0),v.duration-.001))
 paint()
}
function pause(){
 running=false;source.pause();result.pause();directorAudio?.pause();cancelAnimationFrame(stamp)
 $('play').textContent=tr('▶ Spela|▶ Play')
}
function tick(){
 if(!running)return
 t=single?source.currentTime:Math.max(0,result.currentTime-skew())
 if((single?source:result).ended||t>=len-.005){jump(0);return}
 if(!single&&!source.seeking&&Math.abs(source.currentTime-t)>.055)source.currentTime=t
 paint();stamp=requestAnimationFrame(tick)
}
$('play').onclick=()=>{
 if(busy)return
 if(running)return pause()
 if(t>=len-.03)jump(0)
 if(skew()&&t+skew()<0)jump(-skew())
 running=true
 directorAudio?.start(t,+$('speed').value)
 ui()
 for(const v of single?[source]:[source,result]){
  v.playbackRate=+$('speed').value
  v.play().catch(e=>{if(e.name!=='AbortError'){pause();$('note').value=tr('Öppna klippen i Safari.|Open the clips in Safari.')}})
 }
 tick()
}
$('speed').onchange=()=>{directorAudio?.speed(+$('speed').value);for(const v of single?[source]:[source,result])v.playbackRate=+$('speed').value}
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
function disable(state){
 busy=state
 for(const key of ['remake','targetRig','a','play','prev','next','seek','width','feedback','analyse','record','reset','jump','freeze'])$(key).disabled=state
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
 const files=[own?.file||$('a').files[0],$('b').files[0]]
 if(!files[1]){if(own)return $('findCues').onclick();$('report').value=tr('Välj A för att börja.|Choose A to start.');return}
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
  $('calibration').hidden=true;custom=true;single=false;compared=true;rows=measured;seek.max=len;pixels=fast
  $('loop').hidden=!!files[0];rig.hidden=true;source.hidden=false
  $('width').value=100;$('feedback').checked=false;$('amount').value='100%'
  source.src=next[0];result.src=next[1]
  if(own){
   own.observed=[0,1].flatMap(k=>D.rises(rows[0],k).map(t=>({t,label:k?'screen-right':'screen-left'}))).sort((a,b)=>a.t-b.t)
   showMarkers()
  }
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

$('b').onchange=async()=>{
 if(!own||!$('b').files[0])return
 pause();disable(true)
 const v=readyVideo(),url=URL.createObjectURL($('b').files[0])
 try{
  await loadClip(v,url)
  for(const u of urls)if(u.startsWith('blob:'))URL.revokeObjectURL(u)
  urls=[url];source.src=own.url;result.src=url
  len=Math.min(own.duration,v.duration);seek.max=len
  single=false;compared=false;rows=[[],[]];$('sync').checked=false
  measures();jump(0)
  $('report').value=tr('B klar. Spela båda eller mät de första 6 sekunderna.|B ready. Play both or measure the first 6 seconds.')
 }catch{
  URL.revokeObjectURL(url);$('b').value='';$('report').value=tr('Kunde inte öppna B. Välj en annan film.|Unable to open B. Choose another clip.')
 }finally{
  v.pause();v.removeAttribute('src');v.load();v.remove();disable(false)
 }
}
wireBatch()
receive()

// Pass only the selected A to a tab opened from this click, without uploading it.
$('openMemory').onclick=e=>{
 const soundtrack=$('vinput').files[0]
 if(!(own?.file||soundtrack)||!location.origin||location.origin==='null')return
 e.preventDefault();pause()
 const file=own?.file,origin=location.origin
 const tab=window.open('memory.html#take','_blank')
 if(!tab){$('report').value=tr('Tillåt en ny flik eller öppna Movement Memory separat.|Allow a new tab or open Movement Memory separately.');return}
 const receive=event=>{
  if(event.origin!==origin||event.source!==tab||event.data!=='memory-ready-22')return
  window.removeEventListener('message',receive)
  tab.postMessage({type:'memory-video-22',file,soundtrack},origin)
 }
 window.addEventListener('message',receive)
 setTimeout(()=>window.removeEventListener('message',receive),30000)
}
