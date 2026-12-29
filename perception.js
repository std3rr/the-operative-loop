// The listener's monitor is independent from the signals feeding the dancers.
const parts=['Trummor|Drums','Bastrumma|Kick','Virvel|Snare','Hi-hat|Hi-hat','Basgång|Bass line','Melodi|Melody','Övrigt|Other']
const inks=['#ffbb86','#ff977d','#ffc788','#ffe69c','#9dc6ff','#c6a9ff','#71e4cf']
let partsPCM=null,partRate,job,jobId=0,monitor=0,picked=0,userTracks=[],from=0,to=12,region=false
let cached=null,manual=[0,0],voiceGain,drag=null,ghostFrame,branchRows=[]
let method='lite',activeMethod='',separating=false
function partIds(){return !partsPCM?[]:activeMethod==='zip'?partsPCM.map((_,j)=>11+j):[11,12,13,14,15,16,17]}
function partLabel(){
 if(activeMethod==='zip')return 'ZIP'
 return activeMethod==='lite'?'Lite · INT8':tr('Snabb|Quick')
}
function separateAgain(){
 const next=$('method').value
 if(busy||modelJob||!['lite','fast'].includes(next)){$('method').value=method;return}
 method=next
 const track=buffer
 if(!title){isolate(demoMix(),24000,true);return}
 const left=track.getChannelData(0),right=track.getChannelData(Math.min(1,track.numberOfChannels-1))
 const mono=left===right?left:left.slice()
 if(left!==right)for(let i=0;i<mono.length;i++)mono[i]=(mono[i]+right[i])*.5
 isolate(mono,track.sampleRate,true)
}
function isolate(mono,rate,rerun=false,archive=null){
 const id=++jobId
 if(job)job.terminate()
 job=null;cached=null;separating=true
 if(!rerun){
  resetLessons(mono,rate)
  activeMethod=archive?'zip':''
  $('modelBox').hidden=!!archive
  partsPCM=null;manual=[0,0];monitor=picked=0;userTracks=[];from=0;to=duration;region=false
  signals.length=11
  signals.push(...parts)
  neuralReady=false;endModel('')
  scanSource=0;analysisSource(mono,rate)
  routes=routes.map((r,j)=>r>=11?initial[j]:r)
 }
 $('method').value=method
 modelUI()
 $('result').textContent=''
 $('progress').textContent=tr('Separerar lokalt …|Separating locally …')
 if(archive){
  partsPCM=archive.tracks;partRate=rate;separating=false;picked=11
  for(let k=11;k<=17;k++)signals[k]=archive.names[k-11]||'—'
  for(const k of partIds())graph[k]=stemLevel(partsPCM,k,rate,graph[0].length)
  return
 }
 const input=reduceMix(mono,rate)
 // Drop the full-rate temporary downmix while the worker is running.
 mono=null
 function retryInput(){
  if(!title)return reduceMix(demoMix(),24000)
  const left=buffer.getChannelData(0),right=buffer.getChannelData(Math.min(1,buffer.numberOfChannels-1))
  const factor=Math.max(1,Math.round(rate/23000))
  const x=new Float32Array(Math.ceil(left.length/factor))
  for(let i=0;i<left.length;i++)x[Math.floor(i/factor)]+=(left[i]+right[i])/(2*factor)
  return {x,rate:rate/factor}
 }
 let using=method
 function done(tracks){
  if(id!==jobId)return
  if(job)job.terminate()
  const resume=rerun&&playing&&monitor>=11
  if(resume)stop()
  job=null;cached=null;partsPCM=tracks;partRate=input.rate
  activeMethod=method=using;separating=false;neuralReady=false;modelStatus=''
  signals[16]=using==='lite'?'Sång / melodi|Voice / lead':parts[5]
  $('method').value=method
  for(let k=11;k<=17;k++){
   graph[k]=stemLevel(tracks,k,partRate,graph[0].length)
   plans[k]=plan(graph[k],Math.round(6000/bpm),lead)
  }
  if(typeof style!=='undefined'&&style===10&&!title&&stomp[0]&&routes[6]===1&&!rerun)routes[6]=12
  if(!picked)picked=12
  $('progress').textContent=tr('6 uppskattade spår · mono|6 estimated stems · mono')
  if(rerun&&scanSource>=11)useSignal(scanSource)
  ui()
  if(resume)play()
 }
 function fail(){
  if(id!==jobId)return
  if(job)job.terminate()
  job=null;separating=false;modelUI()
  $('progress').textContent=tr('Separationen avbröts. Prova en kortare fil.|Separation interrupted. Try a shorter file.')
 }

 function launch(data){
  if(id!==jobId)return
  const retry=()=>{
   if(id!==jobId)return
   job?.terminate();job=null
   if(using==='lite'){
    using='fast'
    $('status').textContent=tr('Lite kunde inte starta. Byter till Snabb.|Lite could not start. Switching to Quick.')
    launch(retryInput())
   }else fallback(retryInput())
  }
  try{
   const w=new Worker(using==='lite'?'lite.js?v=052':'separate.js')
   job=w
   w.onmessage=e=>{
    if(id!==jobId||job!==w)return
    if(e.data.tracks)done(e.data.tracks)
    else $('progress').textContent=(using==='lite'?'Lite · INT8':'Quick')+' · '+Math.floor(100*e.data.progress)+'%'
   }
   w.onerror=w.onmessageerror=()=>{if(job===w)retry()}
   w.postMessage(data,[data.x.buffer])
  }catch{retry()}
 }
 launch(input)
 function fallback({x,rate}){
  if(id!==jobId)return
  if(job)job.terminate()
  job=null
  const tracks=Array.from({length:6},()=>new Int16Array(x.length))
  let at=0
  function block(){
   if(id!==jobId)return
   try{
    const begin=Math.max(0,at-4096),end=Math.min(x.length,at+32768)
    const slice=separate(x.subarray(begin,end+4096),rate)
    for(let i=0;i<6;i++)tracks[i].set(slice[i].subarray(at-begin,end-begin),at)
    at=end
    $('progress').textContent=tr('Separerar lokalt|Separating locally')+' · '+Math.floor(100*at/x.length)+'%'
    if(at<x.length)setTimeout(block,10)
    else done(tracks)
   }catch{fail()}
  }
  setTimeout(block,0)
 }
}
function samplePart(tracks,k,i){
 if(activeMethod==='zip')return tracks[k-11][i]/32767
 return (k===11?tracks[0][i]+tracks[1][i]+tracks[2][i]:tracks[k-12][i])/32767
}
function stemLevel(tracks,k,rate,count){
 const level=new Float32Array(count)
 for(let i=0;i<tracks[0].length;i++){
  const j=Math.floor(i*100/rate)
  if(j<count)level[j]+=samplePart(tracks,k,i)**2
 }
 let peak=.008
 for(let j=0;j<count;j++){level[j]=Math.sqrt(level[j]*100/rate);peak=Math.max(peak,level[j])}
 for(let j=0;j<count;j++)level[j]=Math.min(1,level[j]/peak)
 return level
}
function monitoredBuffer(k=monitor){
 if(!k)return buffer
 if(cached?.key===k)return cached.audio
 const audio=prepareStem(k)
 cached={key:k,audio}
 return audio
}
function prepareStem(monitor){
 if(monitor<11){
  const src=userTracks[monitor-6]
  if(Math.abs(src.duration-duration)<.001)return src
  const aligned=ctx.createBuffer(src.numberOfChannels,Math.ceil(duration*src.sampleRate),src.sampleRate)
  for(let i=0;i<src.numberOfChannels;i++)aligned.copyToChannel(src.getChannelData(i).subarray(0,aligned.length),i)
  return aligned
 }
 const audio=ctx.createBuffer(1,partsPCM[0].length,partRate)
 const samples=audio.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=samplePart(partsPCM,monitor,i)
 return audio
}
function cutTime(t){const n=Math.round(t*100);return Math.floor(n/6000)+':'+(n%6000/100).toFixed(2).padStart(5,'0')}
function cutUI(){
 for(const [key,value] of [['from',from],['to',to]]){
  $(key).max=duration;$(key).value=value
 }
 $('inTime').textContent=cutTime(from);$('outTime').textContent=cutTime(to)
 $('region').textContent=tr(region?'Avsluta A–B|Exit A–B':'Loopa A–B|Loop A–B')
 $('region').setAttribute('aria-pressed',String(region))
 $('repeat').setAttribute('aria-pressed',String(region||repeat))
}
function editCut(key,n){
 const span=Math.min(.2,duration)
 if(key==='from')from=Math.max(0,Math.min(n,to-span))
 else to=Math.min(duration,Math.max(n,from+span))
 cutUI();redraw()
}
function applyCut(enabled){
 const again=playing
 if(again)stop()
 region=enabled
 if(region)offset=from
 cutUI();redraw()
 if(again)play()
}
function monitorTrack(k){
 if(!graph[k]||busy)return
 if(k){audio();monitoredBuffer(k)}
 const again=playing
 if(again)stop()
 monitor=k
 if(again||k)play()
 treeState();redraw()
}
function selectPart(k){
 picked=k;treeState()
}
function assign(j){
 routes[j]=picked;stageControls()
 $('routes').children[j].querySelector('select').value=picked
 $('result').textContent=tr(signals[picked])+' → '+tr(labels[j])
 treeState();redraw()
}
function treeState(){
 $('mix').setAttribute('aria-pressed',String(!monitor))
 $('picked').textContent=tr(signals[picked])+' →'
 for(const {k,leaf,solo} of branchRows){
  leaf.setAttribute('aria-pressed',String(k===picked))
  solo.setAttribute('aria-pressed',String(k===monitor))
 }
 for(let j=0;j<labels.length;j++)$('pads').children[j].querySelector('small').textContent=tr(signals[routes[j]])
}
function pointerDrag(e,k){
 if(e.button!==0||drag)return
 const leaf=e.currentTarget
 leaf.setPointerCapture(e.pointerId)
 drag={k,x:e.clientX,y:e.clientY,id:e.pointerId}
 function move(ev){
  if(!drag||ev.pointerId!==drag.id)return
  const x=ev.clientX,y=ev.clientY
  if(!drag.active&&Math.hypot(x-drag.x,y-drag.y)<6)return
  drag.active=true;drag.cx=x;drag.cy=y
  const g=$('ghost');g.textContent=tr(signals[k]);g.style.left=x+10+'px';g.style.top=y-48+'px'
  document.body.classList.add('dragging')
  drag.target?.classList.remove('over')
  drag.target=document.elementFromPoint(x,y)?.closest('[data-target]')
  drag.target?.classList.add('over')
  if(!ghostFrame)ghostFrame=requestAnimationFrame(scroll)
 }
 function scroll(){
  ghostFrame=0
  if(!drag?.active)return
  const speed=drag.cy>innerHeight-135?9:drag.cy<75?-9:0
  if(speed){window.scrollBy(0,speed);move({pointerId:drag.id,clientX:drag.cx,clientY:drag.cy})}
 }
 function finish(ev){
  if(!drag||ev.pointerId!==drag.id)return
  const target=drag.target
  target?.classList.remove('over');$('ghost').textContent=''
  document.body.classList.remove('dragging')
  if(ev.type==='pointerup'){
   selectPart(k)
   if(target)assign(+target.dataset.target)
  }
  drag=null
 }
 leaf.onpointermove=move;leaf.onpointerup=leaf.onpointercancel=leaf.onlostpointercapture=finish
}
function perceptionUI(){
 cutUI()
 for(let j=0;j<2;j++){
  const sel=$('focus'+j)
  const ids=[0,...partIds(),...([6,7].filter(k=>userTracks[k-6]))]
  sel.replaceChildren(...ids.map(k=>new Option(k?tr(signals[k]):'Auto',k,false,manual[j]===k)))
  sel.ariaLabel=tr('Fokus för amöba |Focus for amoeba ')+(j+1)
  sel.onchange=()=>{advance();manual[j]=+sel.value;locks[j]=0;statusUI();redraw()}
 }
 $('tree').replaceChildren();$('pads').replaceChildren();branchRows=[]
 if(partsPCM&&!separating)$('progress').textContent=partLabel()+' · '+(activeMethod==='zip'?partsPCM.length:6)+tr(' spår · mono| stems · mono')
 for(const k of [...partIds(),6,7]){
  if(k>=11?!partsPCM:!userTracks[k-6])continue
  const row=document.createElement('div'),leaf=document.createElement('button'),solo=document.createElement('button')
  row.className='branch'+(activeMethod!=='zip'&&k>=12&&k<=14?' child':'')
  leaf.className='leaf';leaf.style.setProperty('--ink',inks[k-11]||hues[k])
  leaf.innerHTML=tr(signals[k]).replaceAll('&','&amp;').replaceAll('<','&lt;')+'<i class="meter"><b></b></i>'
  leaf.onpointerdown=e=>pointerDrag(e,k);leaf.onclick=()=>selectPart(k)
  solo.className='solo';solo.textContent='Solo';solo.ariaLabel='Solo '+tr(signals[k])
  solo.onclick=()=>{selectPart(k);monitorTrack(k===monitor?0:k)}
  row.append(leaf);row.append(solo);$('tree').append(row)
  branchRows.push({k,leaf,solo,meter:leaf.querySelector('b')})
 }
 labels.forEach((name,j)=>{
  const pad=document.createElement('button')
  pad.innerHTML=tr(name)+'<small></small>';pad.dataset.target=j
  pad.onclick=()=>assign(j);$('pads').append(pad)
  $('routes').children[j].dataset.target=j
 })
 treeState()
}
function wireTree(){
 $('method').onchange=separateAgain
 $('mix').onclick=()=>{selectPart(0);monitorTrack(0)}
 $('region').onclick=()=>applyCut(!region)
 $('whole').onclick=()=>{from=0;to=duration;applyCut(false)}
 for(const key of ['from','to']){
  $(key).oninput=e=>editCut(key,+e.target.value)
  $(key).onchange=()=>applyCut(true)
 }
}
