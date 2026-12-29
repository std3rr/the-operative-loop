const filmLabels=['Virvel|Twist','Vågor|Waves','Färgsplittring|RGB split','Zoom','Sidled|Pan','Vertikalt|Lift','Spegel|Mirror','Glöd|Glow']
let filmReady=false,filmURL='',lastFilmStyle=7,filmPlaying=false,filmBlocked=false
function pauseFilm(){
 if(filmReady&&filmPlaying)$('footage').pause()
 filmPlaying=false;filmBlocked=false
}
function syncFilm(t){
 if(!filmReady)return
 const video=$('footage')
 if(style!==8&&style!==9){pauseFilm();return}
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
 function clear(){
  pauseFilm();filmReady=false
  if(filmURL){video.removeAttribute('src');video.load();URL.revokeObjectURL(filmURL);filmURL=''}
  if(style>=8)style=lastFilmStyle
  stopTracking()
  $('filmClear').hidden=true
  $('filmNote').textContent=tr($('filmNote').dataset.t||'')
  ui()
 }
 $('filmClear').onclick=clear
 $('filmFile').onchange=e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  const follow=style===9
  if(style<8)lastFilmStyle=style
  if(filmURL)clear()
  const url=filmURL=URL.createObjectURL(file)
  video.muted=true;video.playsInline=true;video.loop=true
  video.onloadeddata=()=>{
   if(url!==filmURL||filmReady)return
   filmReady=true;style=follow?9:8;faceCoords=hairMask=null;lastScan=-1;$('filmClear').hidden=false
   ui();$('cast').value=soloView
   $('filmNote').textContent=file.name+' · '+tr('Tyst loop · välj en effekt ovan|Silent loop · select an effect above')
   syncFilm(pos());redraw()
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
