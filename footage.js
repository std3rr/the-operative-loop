const filmTiming={beats:0,bpm:120,bounce:false,ease:false,lo:0,hi:1}
function danceTime(t,len,o){
 if(o.knots?.length&&t<=o.knots.at(-1)[0])return len*(o.lo+Choreo.warp(o.knots,t)*(o.hi-o.lo))
 const span=o.beats?60*o.beats/o.bpm:len*(o.hi-o.lo)
 const phase=t/span
 let f=phase%1
 if(o.ease)f=f*f*(3-2*f)
 if(o.bounce&&Math.floor(phase)%2)f=1-f
 return len*(o.lo+f*(o.hi-o.lo))
}
function handSpan(samples){
 if(samples.length<7)return null
 const path=samples.slice().sort((a,b)=>a[0]-b[0])
 let min=Infinity,max=-Infinity,a,b
 for(let i=1;i<path.length-1;i++){
  const y=path.slice(i-1,i+2).map(p=>p[1]).sort((a,b)=>a-b)[1]
  if(y<=min){a=path[i][0];min=y}
  if(y>max){b=path[i][0];max=y}
 }
 return max-min>.18&&Math.abs(a-b)>.12?[Math.min(a,b),Math.max(a,b)]:null
}
const handData=[new Map(),new Map()]
function observeHands(pose,time){
 if(!filmReady)return
 if(typeof choreography!=='undefined')choreography?.observe(pose,time,$('footage').videoWidth/$('footage').videoHeight)
 const p=pose.coords,h=Math.abs(p[14][1]-p[13][1])
 if(h<.05)return
 for(let i=0;i<2;i++){
  const wrist=p[2+3*i],shoulder=p[3*i]
  if(Math.min(wrist[3],shoulder[3])<.65)continue
  handData[i].set(Math.round(time*20)/20,(wrist[1]-shoulder[1])/h)
 }
}
function filmUI(){
 $('dance').hidden=!filmReady
 $('beatSpan').value=String(filmTiming.beats)
 $('danceTempo').value=bpm
 $('danceTempoOut').textContent=bpm+' BPM'
 $('bounceFilm').checked=filmTiming.bounce
 $('easeFilm').checked=filmTiming.ease
 $('handControls').hidden=style!==10
 for(const key of ['lo','hi']){
  $('film'+key).value=Math.round(filmTiming[key]*1000)
  $('out'+key).textContent=(filmTiming[key]*($('footage').duration||0)).toFixed(2)+' s'
 }
}
function updateTiming(){
 filmTiming.bpm=bpm
 filmTiming.knots=null
 if(typeof choreography!=='undefined')choreography?.timing()
 filmUI()
 if(typeof scoreSession!=='undefined')scoreSession?.timing()
 redraw()
}
function wireDance(){
 $('beatSpan').onchange=e=>{filmTiming.beats=+e.target.value;updateTiming()}
 $('bounceFilm').onchange=e=>{filmTiming.bounce=e.target.checked;updateTiming()}
 $('easeFilm').onchange=e=>{filmTiming.ease=e.target.checked;updateTiming()}
 $('danceTempo').oninput=e=>{
  bpm=+e.target.value;controls();queuePlan();updateTiming()
 }
 for(const key of ['lo','hi'])$('film'+key).oninput=e=>{
  const v=+e.target.value/1000
  filmTiming[key]=key==='lo'?Math.min(v,filmTiming.hi-.01):Math.max(v,filmTiming.lo+.01)
  updateTiming()
 }
 $('fullFilm').onclick=()=>{
  Object.assign(filmTiming,{lo:0,hi:1,beats:0,bounce:false,ease:false})
  $('handNote').textContent='';updateTiming()
 }
 $('handApply').onclick=()=>{
  const range=handSpan([...handData[+$('handSide').value]])
  if(!range){
   $('handNote').textContent=tr('Spela en längre rörelse med handen synlig.|Play a longer movement with the hand in view.')
   return
  }
  const len=$('footage').duration
  Object.assign(filmTiming,{lo:range[0]/len,hi:Math.min(1,range[1]/len),ease:true,bounce:true,beats:filmTiming.beats||4})
  $('handNote').textContent=tr('Handens ytterlägen styr vändpunkterna.|Hand extremes now set the turns.')
  updateTiming()
 }
}
if(typeof module!=='undefined')module.exports={danceTime,handSpan}
let loadStudioFilm
const filmLabels=['Virvel|Twist','Vågor|Waves','Färgsplittring|RGB split','Zoom','Sidled|Pan','Vertikalt|Lift','Spegel|Mirror','Glöd|Glow']
let filmReady=false,filmURL='',lastFilmStyle=7,filmPlaying=false,filmBlocked=false
let stillImage=null
function mediaSource(){return filmReady?$('footage'):stillImage||(style===10?prepareDancer():faceAsset())}
function pauseFilm(){
 if(filmReady&&filmPlaying)$('footage').pause()
 filmPlaying=false;filmBlocked=false
}
function syncFilm(t){
 if(!filmReady)return
 const video=$('footage')
 if(style!==8&&style!==9&&style!==10){pauseFilm();return}
 if(!Number.isFinite(video.duration)||!video.duration)return
 const custom=filmTiming.knots?.length||filmTiming.bounce||filmTiming.beats||filmTiming.ease||filmTiming.lo||filmTiming.hi!==1
 if(custom){
  pauseFilm()
  const at=danceTime(t,video.duration,{...filmTiming,bpm})
  const target=Math.min(at,Math.max(0,video.duration-.01))
  if(!video.seeking&&Math.abs(video.currentTime-target)>.016)video.currentTime=target
  return
 }
 const target=t%video.duration
 if(!video.seeking&&Math.abs(video.currentTime-target)>(playing&&filmPlaying?.14:.025))video.currentTime=target
 if(playing&&!filmPlaying&&!filmBlocked){
  filmPlaying=true
  video.play().catch(()=>{
   if(!filmPlaying)return
   filmPlaying=false;filmBlocked=true
   $('filmNote').textContent=tr('Pausa och tryck Spela för att starta klippet.|Pause and press Play to start video.')
  })
 }
}
function wireFilm(){
 wireDance()
 const video=$('footage')
 let revision=0
 function clear(keepStyle=false){
  if(typeof choreography!=='undefined')choreography?.reset()
  if(!keepStyle)filmTiming.knots=null
  handData.forEach(m=>m.clear());$('handNote').textContent=''
  revision++;stillImage=null;video.onloadeddata=video.onerror=null
  pauseFilm();filmReady=false
  if(filmURL){video.removeAttribute('src');video.load();URL.revokeObjectURL(filmURL);filmURL=''}
  if(!keepStyle&&style>=8)style=lastFilmStyle
  stopTracking()
  $('filmClear').hidden=true
  $('filmNote').textContent=tr($('filmNote').dataset.t||'')
  ui()
 }
 $('filmClear').onclick=()=>clear()
 function present(file,target){
  style=target;teachJoint=style===10?6:0
  $('filmClear').hidden=false
  $('filmNote').textContent=file.name+(filmReady?tr(' · tyst loop| · muted loop'):'')
  ui();syncFilm(pos());redraw()
  if(style===9||style===10)startTracking()
 }
 $('photoFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  const target=style>=8?style:10
  if(style<8)lastFilmStyle=style
  clear()
  const id=revision,url=URL.createObjectURL(file)
  try{
   const img=new Image();img.src=url;await img.decode()
   if(id!==revision)return
   const scale=Math.min(1,1920/Math.max(img.naturalWidth,img.naturalHeight))
   if(scale<1){
    const c=document.createElement('canvas')
    c.naturalWidth=c.width=Math.round(img.naturalWidth*scale)
    c.naturalHeight=c.height=Math.round(img.naturalHeight*scale)
    c.getContext('2d').drawImage(img,0,0,c.width,c.height)
    stillImage=c
   }else stillImage=img
   present(file,target)
  }catch{if(id===revision)$('filmNote').textContent=tr('Prova en JPEG- eller PNG-bild.|Try a JPEG or PNG image.')}
  finally{URL.revokeObjectURL(url)}
 }
 $('filmFile').onchange=e=>{
  const file=e.target.files[0];e.target.value=''
  loadStudioFilm(file)
 }
 loadStudioFilm=(file,forScore=false)=>{
  if(!file)return
  const target=style>=8?style:10
  if(style<8)lastFilmStyle=style
  clear(forScore)
  const url=filmURL=URL.createObjectURL(file)
  video.muted=true;video.playsInline=true;video.loop=true
  video.onloadeddata=()=>{
   if(url!==filmURL||filmReady)return
   filmReady=true;present(file,target)
  }
  video.onseeked=()=>{if(url===filmURL){scanVideo();redraw()}}
  video.onerror=()=>{
   if(url!==filmURL)return
   clear();$('filmNote').textContent=tr('Kunde inte läsa videon. Prova MP4 med H.264.|Could not read video. Try H.264 MP4.')
  }
  $('filmNote').textContent=tr('Öppnar video …|Opening video …')
  video.preload='auto';video.src=url;video.load()
 }
}
