'use strict'
function clock(time,source,target){
 const rate=target/source
 return rate>=.5&&rate<=2?[time*rate,rate]:[time%target,1]
}
function pose(points,w,h){
 if(!points?.[362])return null
 const centers=[[33,133],[362,263],[61,291]].map(([i,j])=>[
  (points[i].x+points[j].x)*w/2,(points[i].y+points[j].y)*h/2])
 const [[x,y],[u,v]]=centers,unit=Math.hypot(u-x,v-y)
 return unit>8?{centers,unit,angle:Math.atan2(v-y,u-x)}:null
}
if(typeof module!=='undefined')module.exports={clock,pose}
else transferStudio()

function transferStudio(){
 const $=id=>document.getElementById(id)
 const a=$('a'),b=$('b'),screen=$('screen'),ctx=screen.getContext('2d')
 const choose='Välj film|Choose clip',intro='Välj 01 och 02 för att börja.|Choose 01 and 02 to begin.'
 let en=false,message=intro,models,loading=false,running=false,frame=0,last=-Infinity,poses=[]
 let recorder,audio,bus,stream,revision=0
 try{en=localStorage.getItem('operative-loop.language')==='en'}catch{}
 const tr=s=>s.split('|')[+en]||s.split('|')[0]
 function note(s){message=s;$('status').textContent=tr(s)}
 const sliders=['Vänster i bild|Screen left','Höger i bild|Screen right','Mun|Mouth'].map((name,i)=>{
  const label=document.createElement('label')
  label.innerHTML='<span class="line"><span data-t="'+name+'"></span><output>100%</output></span><input type="range" min="0" max="100" value="100">'
  $('controls').append(label)
  const input=label.querySelector('input')
  input.oninput=()=>{label.querySelector('output').value=input.value+'%';draw()}
  return input
 })
 function ui(){
  document.documentElement.lang=en?'en':'sv'
  $('lang').textContent=en?'SV':'EN'
  document.querySelectorAll('[data-t]').forEach(n=>n.textContent=tr(n.dataset.t))
  for(const v of [a,b])$(v.id+'n').textContent=$(v.id+'f').files[0]?.name||tr(choose)
  $('reset').ariaLabel=tr('Börja om|Restart')
  $('play').textContent=tr(running?'Ⅱ Paus|Ⅱ Pause':'▶ Spela|▶ Play')
  $('rec').textContent=tr(recorder?'■ Stopp|■ Stop':'● Spela in|● Record')
  $('save').textContent=tr('Spara video ↓|Save video ↓')
  note(message)
  const ready=models&&[a,b].every(v=>v.readyState>=1&&v.duration>0&&isFinite(v.duration))
  $('play').disabled=$('seek').disabled=$('reset').disabled=!ready||!!recorder
  $('rec').disabled=!ready||!window.MediaRecorder||!screen.captureStream
  $('af').disabled=$('bf').disabled=!!recorder
 }
 $('lang').onclick=()=>{en=!en;try{localStorage.setItem('operative-loop.language',en?'en':'sv')}catch{}ui()}
 // Resample each feature in face-relative coordinates, then match local lighting.
 const surface=n=>{
  const c=document.createElement('canvas');c.width=c.height=n
  return c.getContext('2d',{willReadFrequently:true})
 }
 const N=128,sources=sliders.map(()=>surface(N)),dst=surface(N),tiny=surface(6),low=surface(N)
 function sample(g,v,p,i){
  const [x,y]=p.centers[i],scale=N/(p.unit*2)
  g.resetTransform();g.clearRect(0,0,N,N)
  g.translate(64,64);g.scale(scale,scale);g.rotate(-p.angle);g.translate(-x,-y)
  g.drawImage(v,0,0);g.resetTransform()
 }
 function lighting(g){
  tiny.clearRect(0,0,6,6);tiny.drawImage(g.canvas,0,0,6,6)
  low.clearRect(0,0,N,N);low.drawImage(tiny.canvas,0,0,N,N)
  return low.getImageData(0,0,N,N).data
 }
 const masks=[false,true].map(mouth=>Float32Array.from({length:N*N},(_,k)=>{
  const x=k%N-64,y=Math.floor(k/N)-64
  const r=mouth?Math.hypot(x/53,y/29):Math.min(Math.hypot(x/33,(y+10)/36),Math.hypot(x/32,(y+27)/20))
  const t=Math.max(0,Math.min(1,(1-r)/.38))
  return t*t*(3-2*t)
 }))
 function draw(){
  if(b.readyState<2)return
  ctx.drawImage(b,0,0,screen.width,screen.height)
  const [s,t]=poses
  if(!s||!t||$('original').checked||a.readyState<2)return
  const scale=screen.width/b.videoWidth
  sliders.forEach((slider,i)=>{
   if(!+slider.value)return
   const src=sources[i]
   sample(src,a,s,i);sample(dst,b,t,i)
   const light=lighting(src),goal=lighting(dst),pixels=src.getImageData(0,0,N,N)
   const data=pixels.data,mask=masks[+(i===2)]
   for(let j=0;j<data.length;j+=4){
    data[j+3]*=mask[j/4]
    if(!data[j+3])continue
    for(let k=j;k<j+3;k++){
     const gain=Math.max(.54,Math.min(1.15,(goal[k]+35)/(light[k]+35)+.06))
     data[k]=goal[k]+(data[k]-light[k])*gain
    }
   }
   src.putImageData(pixels,0,0)
   ctx.save();ctx.scale(scale,scale);ctx.translate(...t.centers[i]);ctx.rotate(t.angle)
   ctx.globalAlpha=slider.value/100
   ctx.drawImage(src.canvas,-t.unit,-t.unit,t.unit*2,t.unit*2);ctx.restore()
  })
 }
 $('original').onchange=draw
 const cameras=[surface(384),surface(384)]
 function render(){
  if(!models||[a,b].some(v=>v.readyState<2||v.seeking))return
  try{
   poses=[a,b].map((v,i)=>{
    const g=cameras[i],w=v.videoWidth,h=v.videoHeight,k=384/Math.max(w,h)
    if(g.canvas.width!==Math.round(w*k)||g.canvas.height!==Math.round(h*k)){
     g.canvas.width=Math.round(w*k);g.canvas.height=Math.round(h*k)
    }
    g.drawImage(v,0,0,g.canvas.width,g.canvas.height)
    return pose(models[i].detect(g.canvas,false).points,w,h)
   })
   draw()
   $('seek').value=a.currentTime/a.duration
   $('time').value=a.currentTime.toFixed(1)+' s'
   note(!poses[0]?'Inget ansikte i 01|No face in 01':!poses[1]?'Inget ansikte i 02|No face in 02':
    '01 → 02　'+(Math.abs(Math.log2(b.duration/a.duration))<=1?
    'Synkad längd|Matched duration':'02 loopar|02 loops'))
  }catch{stop();note('Spårningen avbröts. Ladda om sidan.|Tracking stopped. Reload the page.')}
 }
 async function prepare(){
  if(loading||[a,b].some(v=>v.readyState<1))return
  if(!models){
   loading=true;note('Hämtar ansiktsmodell…|Loading face tracker…')
   let first
   try{first=await openVision(false);models=[first,await openVision(false)]}
   catch{first?.close();note('Kontrollera nätet och välj filmen igen.|Check connection and reselect the clip.');return}
   finally{loading=false}
  }
  ui();render()
 }
 function discard(){
  const link=$('save')
  if(link.href)URL.revokeObjectURL(link.href)
  link.removeAttribute('href');link.hidden=true
 }
 for(const v of [a,b]){
  $(v.id+'f').onchange=e=>{
   const f=e.target.files[0];if(!f)return
   stop();discard();poses=[];ctx.clearRect(0,0,screen.width,screen.height)
   if(v.src)URL.revokeObjectURL(v.src)
   v.src=URL.createObjectURL(f);v.load()
   const other=v===a?b:a
   if(other.readyState)other.currentTime=0
   note(intro);ui()
  }
  v.onloadedmetadata=()=>{
   if(v===b){
    const k=Math.min(1,1280/Math.max(b.videoWidth,b.videoHeight))
    screen.width=2*Math.round(b.videoWidth*k/2);screen.height=2*Math.round(b.videoHeight*k/2)
    draw()
   }
   prepare()
  }
  v.onloadeddata=()=>{if(!running){draw();render()}}
  v.onseeked=()=>{if(!running)render()}
  v.onerror=()=>{stop();note('Kunde inte läsa filmen. Prova MP4.|Cannot decode clip. Try MP4.')}
 }
 function stop(){
  revision++;running=false;cancelAnimationFrame(frame);a.pause();b.pause()
  if(recorder?.state==='recording')recorder.stop()
  ui()
 }
 function seek(t){
  a.currentTime=t;b.currentTime=clock(t,a.duration,b.duration)[0]
 }
 function tick(now){
  if(!running)return
  const [t]=clock(a.currentTime,a.duration,b.duration)
  if(!b.seeking&&Math.abs(b.currentTime-t)>.14)b.currentTime=t
  if(now-last>=32){last=now;render()}
  if(running)frame=requestAnimationFrame(tick)
 }
 async function start(record){
  stop()
  const token=revision
  try{
   if(record||a.ended||a.currentTime>=a.duration-.02)seek(0)
   const [,rate]=clock(a.currentTime,a.duration,b.duration)
   b.playbackRate=rate;b.loop=b.duration/a.duration<.5
   if(record&&!audio){
    audio=new AudioContext()
    const source=audio.createMediaElementSource(a)
    bus=audio.createMediaStreamDestination();source.connect(bus);source.connect(audio.destination)
   }
   const resume=audio?.resume()
   running=true;ui()
   await Promise.all([a.play(),b.play(),resume])
   if(token!==revision)return
   if(record){
    const mime=['video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
    const parts=[]
    stream=screen.captureStream(30);stream.addTrack(bus.stream.getAudioTracks()[0])
    recorder=new MediaRecorder(stream,mime?{mimeType:mime}:{})
    recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
    recorder.onstop=()=>{
     const type=parts[0]?.type||recorder.mimeType
     stream.getVideoTracks().forEach(t=>t.stop())
     recorder=null;ui()
     if(!parts.length){note('Tom inspelning|Empty recording');return}
     discard()
     const link=$('save');link.href=URL.createObjectURL(new Blob(parts,{type}))
     link.download='operative-transfer.'+(type.includes('mp4')?'mp4':'webm');link.hidden=false
    }
    recorder.start();ui()
   }
   last=-Infinity;tick(performance.now())
  }catch{
   if(token!==revision)return
   if(recorder?.state==='inactive')recorder=null
   if(!recorder)stream?.getVideoTracks().forEach(t=>t.stop())
   stop();note('Kunde inte starta. Prova Spela igen.|Could not start. Try Play again.')
  }
 }
 $('play').onclick=()=>running?stop():start(false)
 $('rec').onclick=()=>recorder?stop():start(true)
 $('seek').oninput=e=>{stop();seek(+e.target.value*a.duration)}
 $('reset').onclick=()=>{stop();seek(0)}
 a.onended=stop
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('pagehide',stop)
 ui()
}
