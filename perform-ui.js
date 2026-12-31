;(()=>{
const $=id=>document.getElementById(id),v=$('pf'),c=$('pv'),g=c.getContext('2d'),bar=$('pt'),b=bar.getContext('2d')
const val=k=>+$('p'+k).value,clamp=x=>Math.min(1,Math.max(0,x))
let ctx,node,rec,start,frame,pos=0,buf,trace,parts=[],movie=false,dur=6,marks=[.43,1.58,2.38,3.55,4.62],left=0,right=1,face,session,blobURL
const end=()=>buf?buf.duration:dur
function resetTime(){
 stop();marks=[];left=0;right=Math.min(1,dur);$('prepeat').checked=false;pos=0;paintP()
}
function timing(){
 const step=60/Math.max(30,Math.min(260,val('bpm')))/val('grid')
 const m=tune(marks,dur,step,val('sync')/100)
 const local=$('prepeat').checked&&pos>=right?left+(pos-left)%(right-left):pos===dur?dur-.001:pos%dur
 return [step,m(local)]
}
function oval(x,y,w,h,color){
 g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
}
function paintP(){
 const [step,time]=timing(),i=Math.floor(pos*50)
 const demo=x=>[Math.pow(Math.max(0,Math.sin(7*x)),2),.4+.3*Math.cos(4*x),Math.pow(Math.max(0,Math.cos(14*x)),16)]
 const [energy,tone,attack]=trace?trace[i]||[0,0,0]:demo(pos)
 const jaw=energy*val('ex')/100,brow=tone*val('ex')/100
 const twitch=(attack+.24*(trace?trace[i+4]?.[2]||0:demo(pos+.08)[2]))*val('micro')/100
 const w=c.width,h=c.height
 if(movie){
  if(v.readyState>=2&&!v.seeking){
   g.drawImage(v,0,0,w,h)
   if(tracker&&performance.now()-lastDetect>90){
    lastDetect=performance.now()
    try{
     const p=tracker.detect(v,false).points
     face=p?{x:p[1].x,y:p[1].y}:null
     if(p)$('psize').value=Math.abs(p[152].y-p[10].y)*100*h/w
    }catch{face=null}
   }
   if(face){
    const s=w*val('size')/100,x=w*face.x,y=h*face.y
    // Feather local displacements at the mouth, brows and head centre.
    for(const [dy,delta,r] of [[0,-.045*twitch,.62],[-.17,-.065*brow,.22],[.2,.085*jaw,.19]]){
     if(!delta)continue
     const cy=y+s*dy,radius=s*r
     g.save()
     const mask=g.createRadialGradient(x,cy,0,x,cy,radius)
     mask.addColorStop(0,'white');mask.addColorStop(1,'transparent')
     patch.width=patch.height=Math.ceil(radius*2)
     const q=patch.getContext('2d')
     q.translate(radius-x,radius-cy);q.drawImage(v,0,s*delta,w,h)
     q.globalCompositeOperation='destination-in';q.fillStyle=mask;q.fillRect(x-radius,cy-radius,2*radius,2*radius)
     g.drawImage(patch,x-radius,cy-radius);g.restore()
    }
   }
   if(Math.abs(v.currentTime-time)>.022)v.currentTime=time
  }
 }else{
  g.fillStyle='#09151e';g.fillRect(0,0,w,h);g.save()
  const swing=marks.reduce((a,t)=>a+Math.exp(-((time-t)**2)/.012),0)
  g.translate(240+32*Math.sin(time*3),258-22*twitch-18*swing);g.rotate(.15*Math.sin(5*time)+.1*twitch)
  oval(0,319,222,127,'#316478');oval(0,0,147,185,'#67d6bb');oval(0,9,136,166,'#122838')
  for(const d of [-1,1]){
   oval(d*58,-26,36,23,'#d7fff2');oval(d*58+6*Math.sin(time*4),-25,13,16,'#071522')
   g.fillStyle='#ffbb79';g.fillRect(d*58-34,-78-30*brow-12*twitch*d,68,9)
  }
  oval(0,75,43+9*jaw,5+34*jaw,'#ffb775');oval(0,75,37+8*jaw,2+28*jaw,'#080e19');g.restore()
 }
 b.fillStyle='#09151e';b.fillRect(0,0,960,104)
 const lenP=end(),X=x=>960*x/lenP
 for(let x=0;x<960;x+=2){
  const at=x/960*lenP,a=trace?trace[Math.floor(at*50)]?.[0]||0:demo(at)[0]
  b.fillStyle='#50bca7';b.fillRect(x,88-65*a,1.5,65*a)
 }
 b.fillStyle='#526e84'
 for(let t=0;t<lenP;t+=step*Math.max(1,Math.ceil(lenP/step/120)))b.fillRect(X(t),0,2,104)
 for(const x of marks){
  const y=Math.round(x/step)*step
  b.fillStyle='#ffad64';b.fillRect(X(x),0,5,50)
  b.fillStyle='#fff';b.fillRect(X(x+(y-x)*val('sync')/100),0,4,18)
 }
 b.fillStyle='#fff';b.fillRect(X(pos),0,4,104)
 $('pscrub').max=lenP;$('pscrub').value=pos
 $('pclock').value=pos.toFixed(2)+' s · '+tr('rörelse|motion')+' '+time.toFixed(2)+' s'
 $('pamount').value=val('sync')+'%';$('prange').value=left.toFixed(2)+' – '+right.toFixed(2)+' s'
}
let tracker,lastDetect=-Infinity
$('ptrack').onclick=async()=>{
 if(tracker){tracker.close();tracker=null;face=null;$('pmsg').value='';return}
 $('ptrack').disabled=true;$('pmsg').value='…'
 try{tracker=await openVision(false);$('pmsg').value=tr('Spårning på · tryck igen för att stänga av.|Tracking on · tap again to stop.');paintP()}
 catch{$('pmsg').value=tr('Modellen kunde inte laddas. Tryck på ansiktet.|Could not load model. Tap the face.')}
 finally{$('ptrack').disabled=false}
}
const preset='director.perform.v1'
$('pstore').onclick=()=>{
 try{localStorage.setItem(preset,JSON.stringify({marks,dur,left,right,movie,loop:$('prepeat').checked,values:['bpm','grid','sync','ex','micro'].map(val)}));$('pmsg').value=tr('Sparat|Saved')}
 catch{$('pmsg').value=tr('Lagring otillgänglig|Storage unavailable')}
}
$('precall').onclick=()=>{
 try{
 const p=JSON.parse(localStorage.getItem(preset))
 if(p.movie!==movie||Math.abs(p.dur-dur)>.1)throw Error()
 stop();marks=p.marks;left=p.left;right=p.right;$('prepeat').checked=p.loop
 ;['bpm','grid','sync','ex','micro'].forEach((k,i)=>$('p'+k).value=p.values[i])
 pos=0;paintP();$('pmsg').value=tr('Återkallat|Recalled')
 }catch{$('pmsg').value=tr('Inget recept för längden|No preset for this duration')}
}
const patch=document.createElement('canvas')
const media=$('directorMix')
let playingMedia=false,token=0,web=true,tap=null,cue=0
const audioEngine=()=>globalThis.AudioContext||globalThis.webkitAudioContext
async function resume(){
 if(!ctx||ctx.state==='closed')ctx=new (audioEngine())()
 let timer
 try{
  await Promise.race([ctx.resume(),new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('AudioContext')),1700))])
  if(ctx.state&&ctx.state!=='running')throw Error('AudioContext')
 }finally{clearTimeout(timer)}
}
function startWeb(at,speed,dest){
 node=ctx.createBufferSource();node.buffer=buf
 if(node.playbackRate)node.playbackRate.value=speed
 tap=StudioMix.tap(ctx)
 if(tap){node.connect(tap.node);tap.node.connect(ctx.destination)}
 else node.connect(ctx.destination)
 if(dest)node.connect(dest)
 node.start(0,at)
}
function release(){
 node?.stop();node?.disconnect();node=null;tap?.node.disconnect();tap=null
}
function stop(){
 token++
 if(playingMedia)media.pause()
 playingMedia=false
 cancelAnimationFrame(frame);frame=0;release()
 if(rec?.state==='recording')rec.stop()
 $('pgo').textContent='▶';$('pexport').disabled=false
}
async function run(record=false){
 if(frame||playingMedia){stop();if(!record)return}
 pause()
 if(pos>=end()-.02||record)pos=0
 StudioMix.playback()
 let native=!!buf&&!record&&(!web||!audioEngine())
 const ticket=++token
 if(!native){
  try{await resume()}catch(e){
   if(record||!buf)throw e
   native=true;web=false
  }
 }
 if(ticket!==token)return
 if(native){
  playingMedia=true
  media.muted=false;media.playbackRate=1;media.currentTime=pos
  try{await media.play()}catch(e){if(ticket===token)throw e;return}
 }
 if(ticket!==token)return
 let dest
 if(record){
  if(!c.captureStream||!window.MediaRecorder)throw Error('MediaRecorder')
  const stream=c.captureStream(30)
  if(buf){dest=ctx.createMediaStreamDestination();stream.addTrack(dest.stream.getAudioTracks()[0])}
  const chunks=[],r=rec=new MediaRecorder(stream)
  r.ondataavailable=e=>chunks.push(e.data)
  r.onstop=()=>{
   stream.getTracks().forEach(x=>x.stop())
   if(blobURL)URL.revokeObjectURL(blobURL)
   const a=$('pdownload');a.href=blobURL=URL.createObjectURL(new Blob(chunks,{type:r.mimeType}))
   a.download='Performer.'+(r.mimeType.includes('mp4')?'mp4':'webm');a.hidden=false
  }
  r.start();$('pexport').disabled=true
 }
 if(buf&&!native){
  startWeb(pos,1,dest)
 }
 start=native?0:ctx.currentTime-pos;$('pgo').textContent='⏸'
 function tickP(){
  pos=native?media.currentTime:ctx.currentTime-start
  if(pos>=end()||native&&media.ended){stop();pos=0;paintP();return}
  if(buf){
   const peak=tap?.level()
   $('vlevel').value=native?tr('Mediespelare|Media player'):'Web Audio · '+tr('Ut |Out ')+(peak>.0001?Math.round(20*Math.log10(peak))+' dBFS':'—')
  }
  paintP();frame=requestAnimationFrame(tickP)
 }
 tickP()
}
$('pgo').onclick=()=>run().catch(fail)
$('vcue').onclick=()=>{stop();pos=cue;return run().catch(fail)}
$('vswitch').onclick=()=>{stop();web=!web;return run().catch(fail)}
$('pexport').onclick=()=>run(true).catch(fail)
function fail(e){stop();$('pmsg').value=e.message}
$('pzero').onclick=()=>{stop();pos=0;paintP()}
$('pscrub').oninput=()=>{stop();pos=val('scrub');paintP()}
for(const k of ['ex','micro','size','sync','grid','bpm','repeat'])$('p'+k).oninput=paintP
$('pmark').onclick=()=>{stop();marks.push(timing()[1]);paintP()}
$('pundo').onclick=()=>{marks.pop();paintP()}
$('pclear').onclick=()=>{marks=[];paintP()}
$('pin').onclick=()=>{if(pos<dur-.1){left=pos;right=Math.min(dur,Math.max(left+.1,right));paintP()}}
$('pout').onclick=()=>{if(pos>left+.09&&pos<=dur){right=pos;paintP()}}
$('pavatar').onclick=()=>{movie=false;c.width=480;c.height=540;dur=6;$('ptrack').hidden=$('psizebox').hidden=true;resetTime()}
$('puse').onclick=()=>{
 stop();v.src=source.src;v.load()
 v.onloadeddata=()=>{
  if(!Number.isFinite(v.duration)||!v.duration)return
  movie=true;dur=v.duration;face=null;c.width=Math.min(720,v.videoWidth);c.height=c.width*v.videoHeight/v.videoWidth
  $('ptrack').hidden=$('psizebox').hidden=false;resetTime();marks=own?.markers?.map(x=>x.t)||[];paintP()
 }
}
v.onseeked=()=>{if(movie&&!frame)paintP()}
c.onclick=e=>{if(movie){const r=c.getBoundingClientRect();face={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};paintP()}}
$('perform').ontoggle=()=>{if(!$('perform').open){if(!running)stop()}else{pause();paintP()}}
$('play').addEventListener('click',()=>{if(!directorAudio)stop()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
if(location.hash==='#perform')$('perform').open=true
paintP()
const V=id=>$('v'+id)
let file,entries=[],urls=[],rev=0
function reset(clear=false){
 stop();pause();parts=[];$("kaudio").replaceChildren();rev++;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];V('save').hidden=true;V('rows').replaceChildren();V('note').value=''
 if(clear){
  $('vmonitor').hidden=true;directorAudio=null;media.removeAttribute('src');soloUI()
  if(mixURL)URL.revokeObjectURL(mixURL)
  mixURL=null;buf=null;trace=null;pos=0;paintP()
 }
}
let mixURL,priorMute
async function preview(){
 reset(true)
 const id=rev,context=new OfflineAudioContext(1,1,32000),stems=[]
 const list=V('mode').value==='solo'?[entries[V('track').selectedIndex]]:entries
 if(!entries.length||!list.length)return
 V('build').disabled=$('pgo').disabled=$('play').disabled=$('pexport').disabled=true
 try{
  for(const entry of list){
   if(id!==rev)return
   V('note').value=tr('Läser |Reading ')+entry.name
   try{
    if((entry.plain?file:entry).size>120000000)continue
    const pcm=await context.decodeAudioData(entry.plain?await file.arrayBuffer():await zipBytes(file,entry))
    if(id!==rev)return
    const mono=context.createBuffer(1,pcm.length,32000)
    mono.copyToChannel(StudioMix.mono(pcm),0)
    stems.push({buf:mono,on:true})
   }catch{}
  }
  if(id!==rev)return
  const mix=stems.length&&StudioMix.mix(stems)
  if(!mix.peak)throw Error(tr('Tyst eller oläsbart ljud. Prova ZIP · Mix eller WAV.|Silent or unreadable audio. Try ZIP · Mix or WAV.'))
  cue=StudioMix.cue(mix)
  $('vmonitor').hidden=false;$('vlevel').value=''
  media.src=mixURL=URL.createObjectURL(StudioMix.wav(mix))
  buf=context.createBuffer(1,mix.samples.length,32000);buf.copyToChannel(mix.samples,0)
  trace=analyse(mix.samples);paintP()
  directorAudio={
   async start(at,speed){
    stop();priorMute=source.muted;source.muted=true
    StudioMix.playback()
    const ticket=token,offset=at%buf.duration
    if(web&&audioEngine()){
     try{
      await resume()
      if(ticket!==token||!running)return
      startWeb(offset,+$('speed').value||speed);return
     }catch{
      if(ticket!==token||!running)return
      release();web=false
     }
    }
    media.muted=false;media.currentTime=offset;media.playbackRate=speed
    media.play().catch(e=>{if(running&&e.name!=='AbortError'){pause();$('note').value=e.message}})
   },
   pause(){
    if(priorMute!==undefined){token++;release();media.pause();source.muted=priorMute;priorMute=undefined}
   },
   speed(x){if(node?.playbackRate)node.playbackRate.value=x;else if(!playingMedia)media.playbackRate=x}
  }
  soloUI()
  V('note').value=stems.length+'/'+list.length+tr(' spår · ▶ hela låten i Performer| tracks · ▶ full song in Performer')
 }catch(e){V('note').value=e.message}
 finally{if(id===rev){V('build').disabled=$('play').disabled=false;$('pgo').disabled=$('pexport').disabled=!buf}}
}
const url=b=>{const u=URL.createObjectURL(b);urls.push(u);return u}
V('input').onchange=async()=>{
 reset(true);entries=[];const id=rev
 V('mode').value='mix'
 file=V('input').files[0];V('build').disabled=true;V('track').replaceChildren()
 $('play').disabled=$('pgo').disabled=$('pexport').disabled=!!file
 if(!file)return
 try{
  const a=/\.zip$/i.test(file.name)?(await zipEntries(file)).filter(x=>!x.name.endsWith('.mp4')):[{name:file.name,plain:true}]
  if(id!==rev)return
  if(!a.length)throw Error()
  entries=a
  for(const e of entries)V('track').add(new Option(e.name))
  V('track').selectedIndex=Math.max(0,entries.findIndex(e=>/vocals?|voice|sång|röst/i.test(e.name)))
  if(entries.length>12){entries=[];throw Error()}
  await preview()
 }catch{if(id===rev){$('play').disabled=false;V('note').value=tr('Välj 1–12 ljudspår.|Select 1–12 audio tracks.')}}
}
V('mode').onchange=preview
V('track').onchange=()=>{V('mode').value='solo';return preview()}
for(const k of ['plan','offset'])V(k).onchange=()=>{if(buf)reset()}
V('build').onclick=async()=>{
 reset();const id=rev
 V('build').disabled=true;V('note').value='Läser ljudet …'
 try{
  const entry=entries[V('track').selectedIndex],m=V('plan').files[0]
  if(entry.size>120000000||entry.plain&&file.size>120000000)throw Error('Välj en ljudfil under 120 MB.')
  const context=new OfflineAudioContext(1,1,32000)
  const pcm=await context.decodeAudioData(entry.plain?await file.arrayBuffer():await zipBytes(file,entry))
  const jobs=voicePlan(pcm.duration,m?(JSON.parse(await m.text()).jobs??[]):null,V('offset').valueAsNumber)
  if(id!==rev)return
  const startSample=Math.round(V('offset').valueAsNumber*32000)
  const mono=new Float32Array(pcm.length-startSample)
  for(let k=0;k<pcm.numberOfChannels;k++){
   const channel=pcm.getChannelData(k)
   for(let i=0;i<mono.length;i++)mono[i]+=channel[startSample+i]/pcm.numberOfChannels
  }
  trace=analyse(mono);pos=0;paintP()
  const files=[]
  for(const j of jobs){
   const b=voiceWave(pcm,j),a=document.createElement('a'),audio=document.createElement('audio'),row=document.createElement('article')
   a.href=audio.src=url(b);a.download=a.textContent=j.audio;audio.controls=true;audio.preload='none'
   row.append(j.video+' · '+j.sourceStart.toFixed(3)+' s · '+j.duration.toFixed(3)+' s',audio,a);V('rows').append(row)
   parts.push([j,b]);$('kaudio').add(new Option(j.audio));files.push([j.audio,b])
  }
  files.push(['voice-manifest.json',new Blob([JSON.stringify({jobs},null,2)])])
  const zip=await Batch.zip(files)
  if(id!==rev)return
  V('save').href=url(zip);V('save').hidden=false;V('note').value=jobs.length+' klipp · 32 kHz mono · WAV'
 }catch(e){V('note').value=e.message||'Kunde inte läsa ljudet.'}
 finally{if(id===rev)V('build').disabled=false}
}
async function kling(payload){
 const response=await fetch('/api/lips',payload?{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Action':'lip-sync'},body:JSON.stringify(payload)}:{})
 if(!response.ok)throw Error('Kling · '+response.status)
 return response.json()
}
kling().then(r=>{if(!r.ready)throw Error();$('ktools').hidden=false;$('kready').textContent='Kling API · online'})
.catch(()=>$('kready').textContent=tr('Kling API är inte aktiverat. WAV och ZIP fungerar lokalt.|Kling API is offline. WAV and ZIP work locally.'))
function action(id,fn){
 const button=$(id)
 button.onclick=async()=>{
  button.disabled=true;$('kmsg').value='…';$('kresult').hidden=true
  try{$('kmsg').value=await fn()||''}catch(e){$('kmsg').value=e.message}
  finally{button.disabled=false}
 }
}
$('kvideo').oninput=()=>{session=null;$('kfaces').replaceChildren();$('ksend').disabled=true}
action('kfind',async()=>{
 $('kvideo').oninput()
 const video_id=$('kvideo').value.trim()
 if(!video_id||!confirm(tr('Skicka video-ID till Kling för ansiktsanalys? Kan kosta krediter.|Send video ID for Kling face detection? May use credits.')))return
 const r=await kling({video_id})
 if(video_id!==$('kvideo').value.trim())return
 session=r.session_id
 for(const f of r.faces)$('kfaces').add(new Option('Face '+f,f))
 $('ksend').disabled=!r.faces.length
 return r.faces.length+' · '+tr('ansikten|faces')
})
action('ksend',async()=>{
 const p=parts[$('kaudio').selectedIndex]
 if(!p||!session)return tr('Välj röst och ansikte.|Choose voice and face.')
 if(!confirm(tr('Skicka vald röst till Kling för betald läppsynk? |Send selected voice to Kling for paid lip sync? ')+p[0].audio))return
 const data={session_id:session,face_id:$('kfaces').value,sound_end_time:p[0].sound_end_time}
 data.sound_file=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=no;reader.readAsDataURL(p[1])})
 const r=await kling(data);$('ktask').value=r.task_id;return r.task_id
})
action('kpoll',async()=>{
 const r=await kling({task_id:$('ktask').value.trim()})
 if(r.url){$('kresult').href=r.url;$('kresult').hidden=false}
 return r.status
})
})()
