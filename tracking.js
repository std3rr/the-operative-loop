const anatomyLabels=['Vänster bryn|Left brow','Höger bryn|Right brow','Vänster pupill|Left pupil','Höger pupill|Right pupil','Mun|Mouth','Hud|Skin','Hårlängd|Hair length','Hårsvall|Hair wave']
const portraitPoints=[.38,.34,.635,.34,.394,.404,.625,.403,.516,.664,.185,.053,.51,.475,.235,.334,.022,.022]
function readFace(points,aspect=1){
 if(!points||points.length<478)return null
 const avg=(...ids)=>ids.reduce(([x,y],i)=>[x+points[i].x/ids.length,y+points[i].y/ids.length],[0,0])
 const dist=(i,j)=>Math.hypot(points[i].x-points[j].x,(points[i].y-points[j].y)/aspect)
 const sides=[
  {b:avg(70,63,105,66,107),p:avg(468),r:dist(469,471)/2},
  {b:avg(300,293,334,296,336),p:avg(473),r:dist(474,476)/2}
 ].sort((a,b)=>a.p[0]-b.p[0])
 const width=dist(234,454)
 if(width<.025)return null
 const [l,r]=sides
 const data=[...l.b,...r.b,...l.p,...r.p,...avg(13,14),dist(61,291),dist(0,17),...avg(10,152),width/2,dist(10,152)/2,l.r||.044*width,r.r||.044*width]
 return data.every(Number.isFinite)?data:null
}
let trackEngine=null,faceCoords=null,hairMask=null,trackSerial=0,trackBusy=false,trackReady=false,trackHair=false
let lastScan=-1,lastDetect=-1,maskTime=-1,scanSurface,trackTimer,trackingFallback=false
function trackingUI(){
 const active=!!trackEngine||trackReady||$('trackStart').disabled
 $('trackStart').textContent=tr(active?'Starta om spårning|Restart tracking':'Starta spårning|Start tracking')
}
function trackMessage(s){$('trackingNote').textContent=tr(s)}
function stopTracking(){
 if(typeof resetBody==='function')resetBody()
 poseFrame=pendingFrame=null
 ++trackSerial;clearTimeout(trackTimer)
 trackEngine?.terminate?.();trackEngine?.close?.();trackEngine=null
 faceCoords=hairMask=null;trackReady=trackBusy=trackHair=false
 lastScan=lastDetect=maskTime=-1
 $('trackStart').disabled=false;$('trackStop').hidden=true;trackingUI()
 $('hairAI').disabled=false
 trackMessage('Av · bara bild på enheten|Off · frames stay on device')
 redraw()
}
async function startTracking(fallback=false){
 stopTracking()
 const id=trackSerial,body=style===10,want=!body&&$('hairAI').checked
 trackingFallback=fallback
 $('trackStart').disabled=false;$('trackStop').hidden=false;$('hairAI').disabled=true
 $('trackStart').textContent=tr('Försök igen|Retry')
 trackMessage('Hämtar modeller …|Loading models …')
 function failure(){
  if(id!==trackSerial)return
  if(!fallback&&typeof openVision==='function'){startTracking(true);return}
  stopTracking();trackMessage(body?'Kroppsmodellen kunde inte starta. Kontrollera nätet.|Body model unavailable. Check your connection.':'Kunde inte köra modellen. Prova utan hår eller kontrollera nätet.|Model unavailable. Try without hair or check the network.')
 }
 function ready(hair){
  if(id!==trackSerial)return
  clearTimeout(trackTimer);trackReady=true;trackHair=hair;trackingUI()
  trackMessage(body?'Söker kropp …|Looking for body …':'Söker ansikte …|Looking for a face …');redraw()
 }
 trackTimer=setTimeout(failure,45000)
 try{
  if(fallback){
   const engine=await openVision(want,body,$('poseModel').value)
   if(id!==trackSerial){engine.close();return}
   trackEngine=engine;ready(engine.hair)
  }else{
   const w=trackEngine=new Worker('vision.js?v=170')
   w.onerror=failure
   w.onmessage=({data})=>{
    if(id!==trackSerial)return
    if(data.failed)return failure()
    if(data.ready)return ready(data.hair)
    applyDetection(data)
   }
   w.postMessage({init:true,body,hair:want,quality:$('poseModel').value})
  }
 }catch{failure()}
}
// Double buffer so the mask and texture always describe the same video frame.
let poseFrame=null,pendingFrame=null
function savePoseFrame(video){
 const frame=pendingFrame??=document.createElement('canvas')
 const scale=Math.min(1,1280/Math.max(video.videoWidth,video.videoHeight))
 const w=Math.round(video.videoWidth*scale),h=Math.round(video.videoHeight*scale)
 if(frame.width!==w||frame.height!==h){frame.width=w;frame.height=h}
 frame.naturalWidth=w;frame.naturalHeight=h
 frame.getContext('2d').drawImage(video,0,0,w,h)
 return frame
}
let scanAspect=1,scanAt=0
function applyDetection({points,mask,hasHair}){
 if(hasHair===false){trackHair=false;hairMask=null}
 clearTimeout(trackTimer);trackBusy=false
 if(style!==9&&style!==10)return
 const video=$('footage')
 if(filmReady&&Math.abs(video.currentTime-scanAt)>.45){faceCoords=hairMask=null;if(style===10)resetBody();redraw();return}
 if(style===10){
  const pose=readBody(points,poseSide)
  if(pose&&mask){
   if(filmReady)[poseFrame,pendingFrame]=[pendingFrame,poseFrame]
   if(typeof observeHands==='function')observeHands(pose,scanAt)
   observedPose=pose;poseSide=pose.left;personMask=mask
   const legs=[6,7,8,9,10,11].every(i=>pose.coords[i][3]>=.5&&pose.coords[i].slice(0,2).every(v=>v>=0&&v<=1))
   trackMessage(legs?'Kropp hittad · välj en led|Body found · select a joint':'Visa höfter, knän och fötter för stamp|Keep hips, knees and feet in frame to stomp')
  }else{
   resetBody();trackMessage('Ingen kropp hittad · visa en person i helfigur|No body found · show one full figure')
  }
  redraw();return
 }
 const next=readFace(points,scanAspect)
 if(!next){faceCoords=hairMask=null;trackMessage('Inget ansikte · visa ansiktet framifrån|No face · try a frontal view')}
 else{
  const prev=faceCoords
  faceCoords=prev&&Math.abs(prev[12]-next[12])<.08?next.map((x,i)=>.8*x+.2*prev[i]):next
  if(mask){hairMask=mask;maskTime=scanAt}
  if(!trackHair)trackMessage($('hairAI').checked?'Ansikte aktivt · hårmodellen saknas|Face active · hair model unavailable':'Ansikte aktivt|Face active')
  else trackMessage(hairMask?'Ansikte och hår aktiva|Face and hair active':'Ansikte aktivt · söker hår|Face active · looking for hair')
 }
 redraw()
}
function scanVideo(){
 if(style!==9&&style!==10||!trackReady||trackBusy)return
 const src=mediaSource()
 if(filmReady?src.readyState<2||src.seeking:!src.naturalWidth)return
 const now=performance.now(),at=filmReady?src.currentTime:0
 if(lastScan>=0&&(at===lastScan||playing&&now-lastDetect<(trackingFallback?156:72)))return
 if(Math.abs(at-lastScan)>.45){faceCoords=hairMask=null;if(style===10)resetBody()}
 const width=filmReady?src.videoWidth:src.naturalWidth,height=filmReady?src.videoHeight:src.naturalHeight
 const scale=Math.min(1,480/Math.max(width,height))
 if(!scanSurface)scanSurface=document.createElement('canvas')
 const c=scanSurface.getContext('2d',{willReadFrequently:true})
 scanSurface.width=Math.max(1,Math.round(width*scale));scanSurface.height=Math.max(1,Math.round(height*scale))
 scanAspect=width/height;scanAt=lastScan=at;lastDetect=now
 try{
  c.drawImage(style===10&&filmReady?savePoseFrame(src):src,0,0,scanSurface.width,scanSurface.height)
  const frame=c.getImageData(0,0,scanSurface.width,scanSurface.height)
  const hair=trackHair&&(!hairMask||Math.abs(at-maskTime)>.13)
  trackBusy=true
  if(trackingFallback)applyDetection(trackEngine.detect(frame,hair))
  else{
   trackTimer=setTimeout(()=>{stopTracking();trackMessage('Spårningen tog för lång tid.|Tracking timed out.')},12000)
   trackEngine.postMessage({frame,hair},[frame.data.buffer])
  }
 }catch{stopTracking();trackMessage('Kan inte analysera bilden.|Unable to analyse frame.')}
}
function wireTracking(){
 $('poseModel').onchange=()=>{if(style===10)startTracking()}
 $('trackStart').onclick=()=>startTracking()
 $('trackStop').onclick=stopTracking
 $('possess').onclick=()=>{if(style!==9)stopTracking();style=9;ui();if(!trackEngine)startTracking()}
 $('trackPreset').onclick=()=>{
  const keys=signals.slice(0,18).map(s=>s.toLowerCase())
  const match=(pattern,other)=>partIds().find(k=>pattern.test(keys[k]))??other
  const kick=match(/kick|bastrumma|drums|trummor/,1),snare=match(/snare|virvel|synth/,4)
  routes=[kick,snare,kick,snare,match(/sång|voice|vocal|melodi/,3),4,match(/bass|basgång/,1),5]
  strength.fill(100);inverted.fill(false);ui()
 }
}
if(typeof module!=='undefined')module.exports={readFace}
