let sx=null,sr=0,field=null,scanJob=null,scanId=0,scanSource=0,viewStart=0,span=12
let mark,found=[],preview=null,modelJob=null,neuralReady=false,modelFile=null,modelStatus='',hitPage=0
const timeOf=f=>f/50
function cancelPreview(){
 if(preview){preview.onended=null;preview.stop();preview.disconnect();preview=null}
}
function analysisSource(data,rate){
 cancelPreview()
 if(scanJob)scanJob.terminate()
 const n=++scanId
 field=null;found=[];hitPage=0;viewStart=0;span=Math.min(duration,12)
 const reduced=reduceMix(data,rate)
 sx=reduced.x;sr=reduced.rate
 mark={start:title?0:24,len:Math.min(10,Math.ceil(duration*50)),low:30,high:175}
 if(mark.start+mark.len>Math.ceil(duration*50))mark.start=0
 $('hits').replaceChildren();$('linked').textContent=''
 $('connect').disabled=true
 $('count').textContent=tr('Analyserar …|Analyzing …')
 $('spectra').getContext('2d').clearRect(0,0,1000,288)
 function ready(result){
  if(n!==scanId)return
  scanJob?.terminate();scanJob=null
  field=result;findSounds()
 }
 function fallback(){setTimeout(()=>{if(n===scanId)ready(analyze(sx,sr))},10)}
 try{
  scanJob=new Worker('recognition.js')
  scanJob.onmessage=e=>ready(e.data)
  scanJob.onerror=fallback
  scanJob.postMessage(reduced)
 }catch{fallback()}
}
function useSignal(k){
 scanSource=k
 if(!k){
  if(!title)return analysisSource(demoMix(),24000)
  const l=buffer.getChannelData(0),r=buffer.getChannelData(Math.min(1,buffer.numberOfChannels-1))
  return analysisSource(Float32Array.from(l,(v,j)=>(v+r[j])*.5),buffer.sampleRate)
 }
 audio()
 const b=monitoredBuffer(k)
 analysisSource(b.getChannelData(0),b.sampleRate)
}
function paint(){
 if(!field)return
 const c=$('spectra').getContext('2d'),w=1000,h=288,img=c.createImageData(w,h)
 const stops=[[6,12,30],[24,28,69],[61,54,136],[19,144,177],[99,239,194],[255,229,125],[255,250,231]]
 for(let j=0;j<w;j++){
  const start=Math.floor(50*(viewStart+j*span/w)),end=Math.min(field.frames,Math.ceil(50*(viewStart+(j+1)*span/w)))
  for(let bin=0;bin<specBands;bin++){
   let level=0
   for(let f=start;f<end;f++)level=Math.max(level,field.data[f*specBands+bin])
   const v=Math.max(0,Math.min(5.999,(Math.log10(1e-8+level)+4.8)*1.37)),p=Math.floor(v)
   for(let y=0;y<3;y++){
    const a=4*((h-1-3*bin-y)*w+j)
    for(let i=0;i<3;i++)img.data[a+i]=stops[p][i]+(v-p)*(stops[p+1][i]-stops[p][i])
    img.data[a+3]=255
   }
  }
 }
 c.putImageData(img,0,0)
 c.fillStyle='#ffda75'
 for(const hit of found){
  const px=(timeOf(hit.frame)-viewStart)*w/span
  if(px>=0&&px<w)c.fillRect(px,0,Math.max(3,mark.len*w/(50*span)),6)
 }
 c.font='18px system-ui';c.fillStyle='#fffc';c.shadowColor='#030819';c.shadowBlur=5
 for(const freq of [100,500,2000,8000])c.fillText(freq+' Hz',9,h*(1-specBin(freq)/specBands))
 $('t0').textContent=cutTime(viewStart);$('t1').textContent=cutTime(viewStart+span)
 $('pan').max=Math.max(0,duration-span);$('pan').value=viewStart
 drawMark()
}
function drawMark(){
 const box=$('box')
 box.style.left=(timeOf(mark.start)-viewStart)*100/span+'%'
 box.style.width=100*timeOf(mark.len)/span+'%'
 box.style.top=(1-specBin(mark.high)/specBands)*100+'%'
 box.style.height=(specBin(mark.high)-specBin(mark.low))*100/specBands+'%'
 $('bounds').textContent=cutTime(timeOf(mark.start))+' · '+timeOf(mark.len).toFixed(2)+' s · '+mark.low+'–'+mark.high+' Hz'
}
function zoomTo(t,width){
 span=Math.min(duration,Math.max(.5,width));viewStart=Math.max(0,Math.min(duration-span,t));paint()
}
function soundCursor(t){
 if(!field)return
 $('cursor').style.left=(t-viewStart)*100/span+'%'
}
function audition(frame){
 if(!field)return
 stop();cancelPreview()
 const a=audio();a.resume()
 const y=extract(sx,sr,timeOf(frame),timeOf(frame+mark.len),mark.low,mark.high)
 const b=a.createBuffer(1,y.length,sr);b.copyToChannel(y,0)
 const source=a.createBufferSource();source.buffer=b;source.connect(compressor);preview=source
 source.onended=()=>{source.disconnect();if(preview===source)preview=null}
 source.start()
}
function findSounds(){
 if(!field)return
 hitPage=0
 found=match(field,mark.start,mark.len,mark.low,mark.high,+$('threshold').value/100)
 showHits()
 paint();redraw()
}
function showHits(){
 $('count').textContent=found.length+tr(' inkl. urval| incl. selection')
 $('hits').replaceChildren()
 function page(delta){
  const btn=document.createElement('button')
  btn.textContent=delta<0?tr('‹ Tidigare|‹ Previous'):tr('Fler ›|More ›')
  btn.onclick=()=>{hitPage+=delta;showHits();$('hits').scrollTop=0}
  $('hits').append(btn)
 }
 if(hitPage)page(-1)
 for(const hit of found.slice(hitPage*48,hitPage*48+48)){
  const btn=document.createElement('button')
  btn.textContent=(hit.frame===mark.start?'★ ':'▷ ')+cutTime(timeOf(hit.frame))+' · '+Math.round(100*hit.score)+'%'
  btn.onclick=()=>{
   for(const other of $('hits').children)other.setAttribute('aria-pressed',String(other===btn))
   const t=timeOf(hit.frame)
   if(t<viewStart||t+timeOf(mark.len)>viewStart+span)zoomTo(t-span*.25,span)
   audition(hit.frame);offset=t;redraw()
  }
  $('hits').append(btn)
 }
 if(found.length>48*(hitPage+1))page(1)
 $('connect').disabled=!found.length
 if(!found.length)$('count').textContent=tr('Ingen träff|No match')
}
function installHits(slot){
 const gate=new Float32Array(graph[0].length)
 for(const hit of found){
  const first=hit.frame*2
  for(let j=0;j<Math.min(2*mark.len,12)&&first+j<gate.length;j++)gate[first+j]=hit.score*(1-j/Math.min(2*mark.len,12))
 }
 graph[slot]=gate;plans[slot]=plan(gate,Math.round(6000/bpm),lead)
 signals[slot]='Träff '+(slot-17)+'|Match '+(slot-17)
}
function saveRoute(){
 if(!found.length)return
 const j=+$('move').value
 const slot=routes[j]>=18&&routes.filter(r=>r===routes[j]).length===1?routes[j]:signals.length
 installHits(slot)
 routes[j]=slot;ui()
 $('linked').textContent=tr('Träffar → |Matches → ')+tr(labels[j])
}
function drawSelection(){
 let origin
 const area=$('scope')
 function point(e){
  const r=area.getBoundingClientRect(),clip=v=>Math.min(1,Math.max(0,v))
  return [Math.floor(50*(viewStart+span*clip((e.clientX-r.left)/r.width))),Math.round(specHz(specBands*(1-clip((e.clientY-r.top)/r.height))))]
 }
 area.onpointerdown=e=>{
  if(!field)return
  area.setPointerCapture(e.pointerId);origin=point(e)
 }
 area.onpointermove=e=>{
  if(!origin)return
  const [x,y]=point(e),start=Math.min(field.frames-2,origin[0],x),low=Math.min(10180,origin[1],y)
  mark={start:Math.max(0,start),len:Math.min(field.frames-start,Math.max(2,Math.abs(x-origin[0]))),low,high:Math.max(low+40,origin[1],y)}
  drawMark()
 }
 area.onpointerup=e=>{
  if(!origin)return
  area.onpointermove(e);origin=null
  findSounds()
 }
 area.onpointercancel=()=>{origin=null;findSounds()}
}
function recognitionUI(){
 const ids=[0,...(partsPCM?[11,12,13,14,15,16,17]:[]),...([6,7].filter(k=>userTracks[k-6]))]
 $('specSource').replaceChildren(...ids.map(k=>new Option(tr(signals[k]),k,false,k===scanSource)))
 opts($('move'),labels,+$('move').value||0)
 for(const [id,title] of Object.entries({pan:'Tidsfönster|Time window',prev:'Bakåt|Back',next:'Framåt|Forward',out:'Zooma ut|Zoom out',in:'Zooma in|Zoom in',move:'Kroppsdel|Body part'}))$(id).ariaLabel=tr(title)
 if(field)showHits()
 modelUI()
}
function initRecognition(){
 drawSelection()
 $('specSource').onchange=e=>useSignal(+e.target.value)
 $('pan').oninput=e=>zoomTo(+e.target.value,span)
 $('prev').onclick=()=>zoomTo(viewStart-span*.75,span)
 $('next').onclick=()=>zoomTo(viewStart+span*.75,span)
 $('in').onclick=()=>{const t=(mark.start+mark.len/2)/50;zoomTo((t>=viewStart&&t<=viewStart+span?t:viewStart+span/2)-span/4,span/2)}
 $('out').onclick=()=>zoomTo(viewStart-span/2,span*2)
 $('audition').onclick=()=>audition(mark.start)
 $('search').onclick=findSounds
 $('threshold').oninput=e=>$('percent').textContent=e.target.value+'%'
 $('threshold').onchange=findSounds
 $('connect').onclick=saveRoute
 $('neural').onclick=()=>{
  if(appleTouch()){
   $('more').open=true;$('more').scrollIntoView({block:'center'});return
  }
  if(modelJob)endModel('Avbruten|Cancelled')
  else runNeural()
 }
 $('modelFile').onchange=e=>{modelFile=e.target.files[0];$('localName').textContent=modelFile?.name||''}
}
function appleTouch(){
 const device=globalThis.navigator
 return !!device&&(/iPad|iPhone|iPod/.test(device.userAgent)||(/Mac/.test(device.platform)&&device.maxTouchPoints>1))
}
let modelTimer
function watchModel(w){
 clearTimeout(modelTimer)
 modelTimer=setTimeout(()=>{
  if(modelJob===w)endModel('AI svarade inte. Snabbsepareringen är kvar.|AI timed out. Quick separation is still available.')
 },180000)
}
function modelUI(){
 if(appleTouch()){
  $('neural').textContent=tr('Egna spår|Import stems')
  $('neural').disabled=false
  $('modelNote').hidden=true;$('modelOptions').hidden=true
  $('aiState').textContent=tr('Snabbseparering är aktiv. HTDemucs är pausad på iPhone och iPad efter problem med svart skärm. Du kan också använda separata ljudspår.|Quick separation is active. HTDemucs is paused on iPhone and iPad following a black screen issue. You can also import isolated tracks.')
  return
 }
 $('neural').textContent=tr(modelJob?'Avbryt|Cancel':neuralReady?'Aktiv|Active':'Ladda AI|Load AI')
 $('neural').disabled=neuralReady||(!partsPCM&&!modelJob)
 $('aiState').textContent=tr(modelStatus)
 if(neuralReady)$('progress').textContent=tr('HTDemucs · 4 spår + uppskattade trumdelar|HTDemucs · 4 stems + estimated drum parts')
}
function endModel(status){
 clearTimeout(modelTimer)
 modelJob?.terminate();modelJob=null;modelStatus=status;modelUI()
}
function runNeural(){
 if(appleTouch()||!partsPCM||busy||neuralReady||modelJob)return
 try{
  const w=new Worker('neural.js?v=051',{type:'module'})
  modelJob=w;watchModel(w)
  modelStatus='Startar ONNX Runtime …|Starting ONNX Runtime …';modelUI()
  const track=buffer
  let calibration
  w.onerror=()=>{if(modelJob===w)endModel('ONNX kunde inte starta. Snabbsepareringen är kvar.|ONNX could not start. Quick separation is still available.')}
  w.onmessage=({data})=>{
   if(modelJob!==w)return
   watchModel(w)
   if(data.stage==='read'){
    try{
     if(!track&&!calibration)calibration=demoMix()
     const left=(track?track.getChannelData(0):calibration).slice(data.first,data.end)
     const right=track?.numberOfChannels>1?track.getChannelData(1).slice(data.first,data.end):null
     w.postMessage({left,right},right?[left.buffer,right.buffer]:[left.buffer])
    }catch{endModel('Kunde inte läsa ljudet. Snabbsepareringen är kvar.|Could not read audio. Quick separation is still available.')}
    return
   }
   if(data.stage==='initializing'){
    modelStatus='Startar modellen …|Initializing model …';modelUI();return
   }
   if(data.error){
    const why={runtime:'Kunde inte hämta körmiljön.|Runtime download failed.',download:'Modellen kunde inte hämtas eller öppnas. Prova modellfilen eller en dator.|Model download or initialization failed. Try the model file or a computer.',inference:'Beräkningen misslyckades. Prova en kortare fil på dator.|Inference failed. Try a shorter file on desktop.'}
    endModel(why[data.error]||why.inference);return
   }
   if(data.tracks){
    const again=playing&&monitor>=11
    if(again)stop()
    partRate=22050;partsPCM=data.tracks;cached=null;signals[16]='Sång|Vocals'
    for(let k=11;k<=17;k++){
     graph[k]=stemLevel(partsPCM,k,partRate,graph[0].length)
     plans[k]=plan(graph[k],Math.round(6000/bpm),lead)
    }
    neuralReady=true
    endModel('Klar · lokal modell|Ready · local model')
    if(scanSource>=11)useSignal(scanSource)
    ui()
    if(again)play()
    return
   }
   const progress=data.progress==null?' …':' '+Math.round(100*data.progress)+'%'
   modelStatus=data.stage==='segment'?'ONNX · '+data.currentSegment+'/'+Math.max(data.totalSegments,data.currentSegment):data.stage==='download'?'HTDemucs'+progress:'ONNX'+progress
   modelUI()
  }
  w.onmessageerror=w.onerror
  w.postMessage({total:track?.length||288000,rate:track?.sampleRate||24000,file:modelFile})
 }catch{endModel('Kunde inte starta ONNX.|Unable to start ONNX.')}
}
