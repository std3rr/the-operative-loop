let metaURL='',movie=null,lastClip='',savingClip=false
function composition(ratio,cast){
 const [width,height]=({'9:16':[720,1280],'16:9':[1280,720],'1:1':[900,900],'4:5':[720,900]})[ratio]||[720,1280]
 const pair=cast==='both',stack=height>width
 const w=pair&&!stack?width/2:width,h=pair&&stack?height/2:height
 const panels=(pair?[0,1]:[+cast]).map(z=>({z,w,h,x:pair&&!stack?w*z:0,y:pair&&stack?h*z:0}))
 return {width,height,panels}
}
function movieUI(){
 $('movie').textContent=tr(movie?'Stoppa inspelning|Stop recording':'Spela in video|Record video')
 $('movie').setAttribute('aria-pressed',String(!!movie))
 $('sceneCast').disabled=!!movie
 $('ratio').disabled=$('cast').disabled=!!movie
 $('movie').disabled=savingClip
 $('movie').onclick=movie?finishMovie:startMovie
}
function movieSize(z){
 const p=movie?.panels.find(p=>p.z===z)
 return p&&[p.w,p.h]
}
function paintMovie(){
 if(!movie)return
 const {panels,c,start,limit}=movie
 for(const p of panels)c.drawImage($(p.z?'twin':'view'),p.x,p.y,p.w,p.h)
 const elapsed=ctx.currentTime-start
 $('movieNote').textContent='● '+elapsed.toFixed(1)+' / '+limit.toFixed(1)+' s'
 if(elapsed>=limit)finishMovie()
}
function finishMovie(){
 if(!movie)return
 const m=movie;movie=null
 clearTimeout(m.timer)
 try{m.output.disconnect(m.dest)}catch{}
 savingClip=true
 $('movieNote').textContent=tr('Sparar video …|Saving video …')
 m.timeout=setTimeout(()=>m.fail(),6000)
 try{if(m.rec.state!=='inactive')m.rec.stop()}catch{m.fail()}
 movieUI();redraw()
}
function startMovie(){
 if(busy||movie||savingClip)return
 const note=$('movieNote')
 let dest,stream,output
 try{
  if(typeof MediaRecorder==='undefined')throw Error()
  const layout=composition($('ratio').value,$('cast').value)
  const canvas=document.createElement('canvas')
  canvas.width=layout.width;canvas.height=layout.height
  const c=canvas.getContext('2d',{alpha:false})
  c.fillStyle='#071117';c.fillRect(0,0,canvas.width,canvas.height)
  stream=canvas.captureStream(30)
  dest=audio().createMediaStreamDestination();output=gain;output.connect(dest)
  stream.addTrack(dest.stream.getAudioTracks()[0])
  const mimeType=['video/mp4','video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
  let rec
  try{rec=new MediaRecorder(stream,mimeType?{mimeType}:{})}catch{rec=new MediaRecorder(stream)}
  let chunks=[],closed=false
  if(!playing){
   if(region)offset=from
   else if(duration-offset<.1)offset=0
  }
  const limit=Math.min(90,(region?to:duration)-(playing?pos():offset))
  const m={...layout,c,rec,output,dest,limit,
   guide:{frames:[],bpm:typeof bpm==='number'?bpm:null,pair:layout.panels.length>1},release(){
   if(closed)return
   closed=true;clearTimeout(m.timeout)
   stream.getTracks().forEach(track=>track.stop());savingClip=false;movieUI()
  }}
  m.fail=()=>{
   if(closed)return
   if(movie===m){movie=null;clearTimeout(m.timer);try{output.disconnect(dest)}catch{}}
   m.release();$('movieLink').hidden=!lastClip
   note.textContent=tr('Videon kunde inte sparas. Prova ett kortare klipp.|Could not save video. Try a shorter take.')
  }
  rec.ondataavailable=e=>{if(!closed&&e.data.size)chunks.push(e.data)}
  rec.onerror=m.fail
  rec.onstop=()=>{
   if(closed)return
   if(movie===m)finishMovie()
   m.release()
   if(!chunks.length){note.textContent=tr('Inspelningen avbröts.|Recording failed.');return}
   const type=chunks[0].type||rec.mimeType,ext=type.includes('mp4')?'mp4':'webm'
   const blob=new Blob(chunks,{type});chunks=[]
   if(lastClip)URL.revokeObjectURL(lastClip)
   const link=$('movieLink')
   link.href=lastClip=URL.createObjectURL(blob);link.download='operative-'+layout.width+'x'+layout.height+'.'+ext;link.hidden=false
   const send=$('sendMovie')
   if(send){
    if(metaURL)URL.revokeObjectURL(metaURL)
    m.guide.duration=Math.min(limit,ctx.currentTime-m.start)
    metaURL=URL.createObjectURL(new Blob([JSON.stringify(m.guide)],{type:'application/json'}))
    send.href='director.html#clip='+encodeURIComponent(lastClip)+'&meta='+encodeURIComponent(metaURL)
    send.hidden=false
    const direct=$('openDirector')
    if(direct?.dataset){
     direct.href=send.href
     direct.dataset.t='The Director → Senaste inspelningen|The Director → Latest recording'
     direct.textContent=tr(direct.dataset.t)
    }
   }
   if(typeof offerRecording==='function')offerRecording(link,blob,tr)
   note.textContent=layout.width+' × '+layout.height+' · '+ext.toUpperCase()+' · '+(blob.size/1e6).toFixed(1)+' MB'
  }
  if(!playing)play()
  if(!playing)throw Error()
  movie=m;m.start=ctx.currentTime
  if($('sendMovie'))$('sendMovie').hidden=true
  $('movieLink').hidden=true
  movieUI()
  // Render the initial playhead immediately without adding another animation loop.
  frame(false);rec.start(1000)
  m.timer=setTimeout(()=>{if(movie===m)finishMovie()},limit*1000+350)
 }catch{
  movie=null
  if(dest&&output)try{output.disconnect(dest)}catch{}
  $('movieLink').hidden=!lastClip
  stream?.getTracks().forEach(track=>track.stop())

  movieUI();note.textContent=tr('Kan inte spela in här. Prova en annan webbläsare.|Recording unavailable. Try another browser.')
 }
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(document.hidden&&movie)stop()})
if(typeof module!=='undefined')module.exports={composition}
