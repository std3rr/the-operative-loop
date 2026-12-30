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
// Measure expression relative to eye spacing and remove head roll.
function expression(points,w,h,p){
 const c=Math.cos(p.angle),s=Math.sin(p.angle)
 const xy=i=>[points[i].x*w,points[i].y*h]
 const delta=(a,b)=>{
  const [x,y]=xy(a),[u,v]=xy(b)
  return [((x-u)*c+(y-v)*s)/p.unit,((y-v)*c-(x-u)*s)/p.unit]
 }
 const eyes=[[159,145,105,33,133],[386,374,334,263,362]].map(([up,down,brow,out,inside])=>({
  up:xy(up),down:xy(down),brow:xy(brow),
  open:delta(down,up)[1],
  lift:(delta(out,brow)[1]+delta(inside,brow)[1])/2
 }))
 const corners=[61,291].map(i=>({at:xy(i),smile:(delta(13,i)[1]+delta(14,i)[1])/2}))
 return {eyes,corners,gap:delta(14,13)[1],upper:xy(0),lower:xy(17)}
}
function muscles(src,dst,pose,strength){
 const pins=[],c=Math.cos(pose.angle),s=Math.sin(pose.angle),u=pose.unit
 const clamp=(n,m)=>Math.max(-m,Math.min(m,n))
 function pin([x,y],rx,ry,dx,dy,k){
  if(!k)return
  const a=(dx*c-dy*s)*k*u,b=(dy*c+dx*s)*k*u
  pins.push([x+a,y+b,rx*u,ry*u,a,b,c,s])
 }
 dst.eyes.forEach((eye,i)=>{
  const lift=clamp(src.eyes[i].lift-eye.lift,.105)
  const open=clamp(src.eyes[i].open-eye.open,Math.min(.10,eye.open*.65+.005))
  pin(eye.brow,.52,.33,0,-lift,strength[i])
  pin(eye.up,.38,.16,0,-open*.66,strength[i])
  pin(eye.down,.36,.15,0,open*.34,strength[i])
 })
 dst.corners.forEach(({at,smile},i)=>{
  const rise=clamp(src.corners[i].smile-smile,.15)
  pin(at,.48,.46,(i?1:-1)*rise*.62,-rise*.9,strength[2])
 })
 const gap=clamp(src.gap-dst.gap,.13)
 pin(dst.upper,.39,.2,0,-gap*.24,strength[2])
 pin(dst.lower,.48,.44,0,gap*.6,strength[2])
 return pins
}
// Inverse displacement in target coordinates. No source colour enters this pass.
function warp(input,w,h,pins){
 const out=input.slice(),dx=new Float32Array(w*h),dy=new Float32Array(w*h)
 for(const [x,y,rx,ry,a,b,c=1,s=0] of pins){
  if(!a&&!b)continue
  const r=Math.max(rx,ry),right=Math.min(w,x+r),bottom=Math.min(h,y+r)
  for(let j=Math.max(0,Math.floor(y-r));j<bottom;j++){
   for(let i=Math.max(0,Math.floor(x-r));i<right;i++){
    const u=((i-x)*c+(j-y)*s)/rx,v=((j-y)*c-(i-x)*s)/ry
    const weight=1-u*u-v*v
    if(weight<=0)continue
    dx[j*w+i]+=weight*weight*a;dy[j*w+i]+=weight*weight*b
   }
  }
 }
 for(let k=0;k<w*h;k++){
  if(!dx[k]&&!dy[k])continue
  const x=Math.max(0,Math.min(w-1.001,k%w-dx[k])),y=Math.max(0,Math.min(h-1.001,Math.floor(k/w)-dy[k]))
  const fx=x%1,fy=y%1,base=4*(Math.floor(y)*w+Math.floor(x))
  for(let i=base;i<base+3;i++){
   const j=i+w*4
   out[k*4+i-base]=(1-fy)*((1-fx)*input[i]+fx*input[i+4])+fy*((1-fx)*input[j]+fx*input[j+4])
  }
 }
 return out
}
if(typeof module!=='undefined')module.exports={clock,pose,warp,muscles,expression}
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
 function methodHint(){
  $('methodHint').textContent=tr({
   hybrid:'02 behåller huden. När munnen öppnas hämtas detaljer inuti från 01. Ett litet nät anpassar ljuset lokalt.|02 keeps its skin. An open mouth reveals detail from 01. A small network matches local lighting.',
   motion:'Bara pixlar från 02. Kan inte visa dolda tänder.|Only pixels from 02. Cannot reveal hidden teeth.',
   copy:'Ögon och mun kopieras från 01. Kan ge synliga kanter.|Copy eyes and mouth from 01. Edges may be visible.'
  }[$('method').value])
 }
 function ui(){
  methodHint()
  document.documentElement.lang=en?'en':'sv'
  $('lang').textContent=en?'SV':'EN'
  document.querySelectorAll('[data-t]').forEach(n=>n.textContent=tr(n.dataset.t))
  for(const v of [a,b])$(v.id+'n').textContent=$(v.id+'f').files[0]?.name||tr(choose)
  $('reset').ariaLabel=tr('Börja om|Restart')
  $('play').textContent=tr(running?'Ⅱ Paus|Ⅱ Pause':'▶ Spela|▶ Play')
  $('rec').textContent=tr(recorder?'■ Stopp|■ Stop':'● Spela in|● Record')
  $('save').textContent=tr('Dela / spara|Share / save')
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
 const driver=surface(256)
 function draw(){
  if(b.readyState<2)return
  ctx.drawImage(b,0,0,screen.width,screen.height)
  const [s,t]=poses
  if(!s||!t||$('original').checked||a.readyState<2)return
  const scale=screen.width/b.videoWidth
  if($('method').value!=='copy'){
   const pins=muscles(s.features,t.features,t,sliders.map(sl=>sl.value/100))
   if(!pins.length)return
   const strength=sliders[2].value/100
   const hybrid=$('method').value==='hybrid'&&Hybrid.aperture(s.features.gap,strength)>0
   // Include cheek samples even if both eye controls are muted.
   const bounds=hybrid?[...pins,[t.centers[2][0],t.centers[2][1]-.42*t.unit,1.22*t.unit,1.22*t.unit]]:pins
   const x=Math.max(0,Math.floor(Math.min(...bounds.map(p=>p[0]-Math.max(p[2],p[3])))*scale))
   const y=Math.max(0,Math.floor(Math.min(...bounds.map(p=>p[1]-Math.max(p[2],p[3])))*scale))
   const w=Math.min(screen.width,Math.ceil(Math.max(...bounds.map(p=>p[0]+Math.max(p[2],p[3])))*scale))-x
   const h=Math.min(screen.height,Math.ceil(Math.max(...bounds.map(p=>p[1]+Math.max(p[2],p[3])))*scale))-y
   if(w<2||h<2)return
   const image=ctx.getImageData(x,y,w,h)
   const field=pins.map(([a,b,r,q,u,v,c,s])=>[a*scale-x,b*scale-y,r*scale,q*scale,u*scale,v*scale,c,s])
   image.data.set(warp(image.data,w,h,field))
   if(hybrid){
    const size=Math.min(512,Math.max(128,Math.ceil(2.5*s.unit)))
    if(driver.canvas.width!==size)driver.canvas.width=driver.canvas.height=size
    const k=size/(2.5*s.unit),dx=size/2-k*s.centers[2][0],dy=.67*size-k*s.centers[2][1]
    driver.resetTransform();driver.clearRect(0,0,size,size)
    driver.setTransform(k,0,0,k,dx,dy);driver.drawImage(a,0,0)
    const source={unit:s.unit*k,angle:s.angle,features:s.features}
    const target={unit:t.unit*scale,angle:t.angle,centers:t.centers.map(([u,v])=>[u*scale-x,v*scale-y])}
    Hybrid.geometry(s.points,a.videoWidth*k,a.videoHeight*k,source,dx,dy)
    Hybrid.geometry(t.points,b.videoWidth*scale,b.videoHeight*scale,target,-x,-y)
    Hybrid.interior(image,driver.getImageData(0,0,size,size),source,target,strength,field)
   }
   ctx.putImageData(image,x,y)
   return
  }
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
 $('method').onchange=()=>{methodHint();draw()}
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
    const points=models[i].detect(g.canvas,false).points
    const p=pose(points,w,h)
    if(p){p.points=points;p.features=expression(points,w,h,p)}
    return p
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
  link.clearPreview?.()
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
     const link=$('save'),blob=new Blob(parts,{type});link.href=URL.createObjectURL(blob)
     link.download='operative-transfer.'+(type.includes('mp4')?'mp4':'webm');link.hidden=false
     offerRecording(link,blob,tr)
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
