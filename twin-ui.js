const TwinUI=($,tr,figure,sample,stopStudio)=>{
 const box=$('twin'),c=$('twinA'),g=c.getContext('2d'),v=$('twinB'),slider=$('twinSeek')
 let frames=Twin.demo(),index=0,raf=0,start=0,source,zip,ready=false,revision=0
 const message=s=>$('twinStatus').textContent=tr(s)
 function pause(){
  cancelAnimationFrame(raf);raf=0;v.pause()
  $('twinPlay').textContent=tr('Spela|Play')
 }
 function invalidate(){
  revision++
  if(zip)URL.revokeObjectURL(zip)
  zip=null;$('twinSave').hidden=true
 }
 function render(){
  const f=figure(),frame=frames[index],head={zoom:1,values:[0,0,0,0,0]}
  const avatar=f?.model&&Avatar.draw(g,c.width,c.height,f,...frame,head,1)
  if(!avatar&&!Doll.draw(g,c.width,c.height,...frame,head)){
   g.fillStyle='#061820';g.fillRect(0,0,c.width,c.height)
   const q=Doll.pose(...frame,f?.model?.lengths)
   g.strokeStyle='#7ef5d0';g.lineWidth=5
   for(const chain of [[2,1,0,13,3,4,5],[8,7,6,14,9,10,11],[12,13,14]]){
    g.beginPath()
    for(const i of chain){const [x,y,z]=q[i];g.lineTo(c.width*(.5+2.04*x/(2.1-z)),c.height*(.5+1.53*y/(2.1-z)))}
    g.stroke()
   }
  }
  $('twinLabel').textContent=avatar?tr('A · Lokal 3D|A · Local 3D'):tr('A · Kontrollrigg|A · Control rig')
  slider.value=index;slider.max=frames.length-1
  $('twinTime').textContent=(index+1)+' / '+frames.length+' · '+(index/30).toFixed(3)+' s'
 }
 function seek(i){
  pause();index=Math.max(0,Math.min(frames.length-1,i));render()
  if(ready)v.currentTime=Math.min(index/30,Math.max(0,v.duration-.001))
 }
 function tick(){
  const time=ready?v.currentTime:(performance.now()-start)/1000
  if(time>=frames.length/30||ready&&v.ended){seek(frames.length-1);return}
  const i=Math.floor(time*30)
  if(index!==i){index=i;render()}
  raf=requestAnimationFrame(tick)
 }
 const blocked=()=>message('Vänta tills pågående arbete är klart eller avsluta inspelningen.|Wait for processing to finish or stop recording.')
 $('twinPlay').onclick=()=>{
  if(raf)return pause()
  if(!stopStudio())return blocked()
  play()
 }
 function play(){
  if(index===frames.length-1)seek(0)
  start=performance.now()-index*1000/30
  if(ready){
   v.currentTime=index/30
   v.play()?.catch(()=>{pause();message('Videon kan inte spelas.|Video playback failed.')})
  }
  $('twinPlay').textContent=tr('Pausa|Pause')
  tick()
 }
 slider.oninput=()=>seek(+slider.value)
 $('twinPrev').onclick=()=>seek(index-1)
 $('twinNext').onclick=()=>seek(index+1)
 function resetVideo(){
  pause();ready=false
  if(source){v.removeAttribute('src');v.load();URL.revokeObjectURL(source)}
  source=null;v.hidden=true;$('twinEmpty').hidden=false
 }
 function replace(data){
  resetVideo();invalidate();frames=data;seek(0)
  message(tr('Rörelse klar · |Motion ready · ')+(data.length/30).toFixed(2)+' s')
 }
 $('twinDemo').onclick=()=>{
  if(!stopStudio())return blocked()
  replace(Twin.demo())
  message('Testdans · 6 s · Tyst förhandsvisning i A|Test dance · 6 s · Silent preview in A')
  play()
 }
 $('twinCapture').onclick=()=>{
  if(!stopStudio())return
  try{
   const data=sample()
   if(!data.length)throw Error()
   replace(data)
  }catch{message('Ställ tidsmarkören i en 3D-scen.|Position the playhead inside a 3D scene.')}
 }
 $('twinRead').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{if(file.size>500000)throw Error();replace(Twin.read(await file.text()))}
  catch{message('Ogiltig score.json.|Invalid score.json.')}
 }
 $('twinResult').onchange=e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  loadMovie(file)
 }
 function loadMovie(file){
  resetVideo()
  v.onloadedmetadata=()=>{
   if(!source||!Number.isFinite(v.duration))return
   v.hidden=false;ready=true;$('twinEmpty').hidden=true;seek(0)
   message(Math.abs(v.duration-frames.length/30)>.05?'Olika längd · synk från start, utan skalning.|Duration mismatch · aligned from start, no retiming.':'Samma längd · kontrollera rörelserna bild för bild.|Matching duration · inspect the moves frame by frame.')
  }
  v.onerror=()=>{if(source){resetVideo();message('Välj en spelbar MP4.|Choose a playable MP4.')}}
  v.src=source=URL.createObjectURL(file)
 }
 $('twinClear').onclick=()=>{resetVideo();seek(0);message('Jämförelsefilm borttagen.|Comparison clip removed.')}
 $('twinExport').onclick=async()=>{
  pause();invalidate()
  const f=figure(),token=revision
  if(!f?.src||!f.model)return message('Ladda först en egen helkroppsbild och välj Bild → 3D.|Load a full-body photo first and choose Image → 3D.')
  try{
   const photo=await new Promise(resolve=>f.src.toBlob(resolve,'image/jpeg',.97))
   if(!photo||token!==revision)return
   const blob=await Batch.zip(Twin.entries(frames,f.model.lengths,photo))
   if(token!==revision)return
   const a=$('twinSave');a.href=zip=URL.createObjectURL(blob);a.hidden=false
   message('Privat ZIP med foto och rörelser. Kör separat på GPU.|Private ZIP with photo and motion. Render separately on GPU.')
  }catch{message('Kunde inte packa testet.|Packaging failed.')}
 }
 Neural($,tr,async()=>{
  const f=figure(),token=revision
  if(!f?.src||!f.model)return null
  const photo=f.src.toDataURL('image/jpeg',.96).split(',')[1]
  const entries=Twin.entries(frames,f.model.lengths,null)
  const poses=JSON.parse(await entries[1][1].text())
  if(revision!==token)return null
  // The same subject matte as the local puppet, at most 64 KiB before base64.
  let mask
  const m=f.mask
  if(m?.bytes?.length===m?.width*m?.height&&m.width&&m.height){
   let raw='',count=0
   for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const a=m.bytes[Math.floor((y+.5)*m.height/256)*m.width+Math.floor((x+.5)*m.width/256)]
    if(a>=128)count++
    raw+=String.fromCharCode(a)
   }
   if(count>655&&count<62260)mask=btoa(raw)
  }
  return JSON.stringify({photo,poses,mask})
 },loadMovie)
 box.ontoggle=()=>{if(box.open)render();else pause()}
 $('jumpTwin').onclick=()=>{box.open=true;$('hfPanel').open=true;render();box.scrollIntoView?.({block:'start'})}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 return ()=>{invalidate();if(box.open)render()}
}
