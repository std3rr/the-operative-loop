let movie=null,lastClip='',savingClip=false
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
 $('ratio').disabled=$('cast').disabled=!!movie
 $('movie').disabled=savingClip
 $('movie').onclick=movie?()=>stop():startMovie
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
 if(elapsed>=limit)stop()
}
function finishMovie(){
 if(!movie)return
 const m=movie;movie=null
 clearTimeout(m.timer)
 try{m.output.disconnect(m.dest)}catch{}
 savingClip=true
 if(m.rec.state!=='inactive')m.rec.stop()
 else m.release()
 movieUI();redraw()
}
function startMovie(){
 if(busy||movie||savingClip)return
 const note=$('movieNote')
 let dest,stream,output
 try{
  if(typeof MediaRecorder==='undefined')throw Error()
  stop()
  const layout=composition($('ratio').value,$('cast').value)
  const canvas=document.createElement('canvas')
  canvas.width=layout.width;canvas.height=layout.height
  const c=canvas.getContext('2d',{alpha:false})
  c.fillStyle='#071117';c.fillRect(0,0,canvas.width,canvas.height)
  stream=canvas.captureStream(30)
  dest=audio().createMediaStreamDestination();output=gain;output.connect(dest)
  stream.addTrack(dest.stream.getAudioTracks()[0])
  const mimeType=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
  const rec=new MediaRecorder(stream,mimeType?{mimeType}:{})
  let chunks=[],failed=false,closed=false
  if(region)offset=from
  else if(duration-offset<.1)offset=0
  const limit=Math.min(90,(region?to:duration)-offset)
  const m={...layout,c,rec,output,dest,limit,release(){
   if(closed)return
   closed=true
   stream.getTracks().forEach(track=>track.stop());savingClip=false;movieUI()
  }}
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  rec.onerror=()=>{failed=true;if(movie===m)stop()}
  rec.onstop=()=>{
   if(movie===m)finishMovie()
   m.release()
   if(!chunks.length||failed){note.textContent=tr('Inspelningen avbröts.|Recording failed.');return}
   const type=chunks[0].type||rec.mimeType,ext=type.includes('mp4')?'mp4':'webm'
   const blob=new Blob(chunks,{type});chunks=[]
   if(lastClip)URL.revokeObjectURL(lastClip)
   const link=$('movieLink')
   link.href=lastClip=URL.createObjectURL(blob);link.download='operative-'+layout.width+'x'+layout.height+'.'+ext;link.hidden=false
   note.textContent=layout.width+' × '+layout.height+' · '+ext.toUpperCase()+' · '+(blob.size/1e6).toFixed(1)+' MB'
  }
  play()
  if(!playing)throw Error()
  movie=m;m.start=started
  $('movieLink').hidden=true
  movieUI()
  // Render the initial playhead immediately without adding another animation loop.
  frame(false);rec.start()
  m.timer=setTimeout(()=>{if(movie===m)stop()},limit*1000+350)
 }catch{
  movie=null
  if(dest&&output)try{output.disconnect(dest)}catch{}
  $('movieLink').hidden=!lastClip
  stream?.getTracks().forEach(track=>track.stop())
  if(playing)stop()
  movieUI();note.textContent=tr('Kan inte spela in här. Prova en annan webbläsare.|Recording unavailable. Try another browser.')
 }
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(document.hidden&&movie)stop()})
if(typeof module!=='undefined')module.exports={composition}
