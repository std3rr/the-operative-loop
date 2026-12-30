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
 const video=$('footage')
 let revision=0
 function clear(keepStyle=false){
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
  video.onseeked=redraw
  video.onerror=()=>{
   if(url!==filmURL)return
   clear();$('filmNote').textContent=tr('Kunde inte läsa videon. Prova MP4 med H.264.|Could not read video. Try H.264 MP4.')
  }
  $('filmNote').textContent=tr('Öppnar video …|Opening video …')
  video.preload='auto';video.src=url;video.load()
 }
}
