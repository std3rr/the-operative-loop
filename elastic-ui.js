const ElasticUI=(()=>{
 function mount($,tr,stopStudio,apply){
  const u=k=>$('el'+k),key='canvas.elastic.1'
  let active=false,abort=false,source,sourceJob,latest,latestJob,map,returned,restored
  let scores,duration,history=[]
  const historyKey=key+'.recent'
  const isUniform=()=>u('Mode').value==='uniform'
  function caption(m){
   return (m.start!=null?m.start.toFixed(2)+' s · ':'')+m.name+' · '+(m.mode==='uniform'?(m.duration/m.source).toFixed(2)+'×':'Elastic')+' · '+m.duration.toFixed(2)+' s'
  }
  function list(){
   u('History').replaceChildren(...history.map((m,i)=>new Option(caption(m),i)))
   u('HistoryRow').hidden=history.length<2
   u('History').value=String(history.findIndex(m=>m.name===map?.name))
  }
  u('History').onchange=()=>{
   if(active)return
   const m=history[+u('History').value]
   if(!m)return
   acceptMap(m,false)
   returned=null;u('Restore').hidden=true
   try{localStorage.setItem(key,JSON.stringify(m))}catch{}
   say('Läs in filmen som hör till det valda klippet.|Import the video for the selected take.')
  }
  const say=s=>u('Message').textContent=tr(s)
  const errors={
   AVC:'H.264-kodning via WebCodecs saknas eller avbröts. Prova en aktuell webbläsare med H.264-stöd.|WebCodecs H.264 encoding unavailable or interrupted. Try a current browser with H.264 support.',
   duration:'Välj 3–30 sekunder. Öka gränsen eller korta sektionen om filmen är för lång.|Choose 3–30 seconds. Increase the limit or shorten the section if needed.',
   mismatch:'Längden avviker mer än 15 %. Kontrollera att filmen och tidskartan hör ihop.|Duration differs by more than 15%. Check the video and map match.',
   map:'Välj tidskartan för den här filmen (.json).|Choose the matching timing map (.json).',
   cancel:'Avbrutet.|Cancelled.',
   read:'Kunde inte läsa filmen. Prova en lokal MP4.|Could not read the video. Try a local MP4.',
   section:'Välj en sektion i Canvas först.|Select a Canvas section first.',
   length:'Klippet och sektionen har olika längd. Använd hela sektioner eller klipp ihop delarna först.|Clip and section lengths differ. Use complete sections or join split takes first.',
   busy:'Avsluta pågående export först.|Finish the current export first.'
  }
  function check(){if(abort)throw Error('cancel')}
  async function work(fn){
   if(active)return
   if(!stopStudio()){say(errors.busy);return}
   active=true;abort=false;u('Progress').value=0
   u('Progress').hidden=u('Cancel').hidden=false
   $('elasticLab').setAttribute('aria-busy','true')
   const keys=['History','Mode','Source','Last','Power','Limit','Make','JSON','Return','Restore','Use']
   const controls=keys.map(k=>[u(k),u(k).disabled])
   for(const [b] of controls)b.disabled=true
   try{await fn()}catch(e){say(errors[e.message]||errors.read)}
   finally{
    for(const [b,d] of controls)b.disabled=d
    active=false;u('Progress').hidden=u('Cancel').hidden=true
    $('elasticLab').setAttribute('aria-busy','false')
   }
  }
  function link(k,blob,name){
   const el=u(k);el.clearPreview?.()
   if(el.localURL)URL.revokeObjectURL(el.localURL)
   el.localURL=null;el.hidden=!blob
   if(!blob)return
   el.href=el.localURL=URL.createObjectURL(blob);el.download=name
   if(k==='Out')offerRecording(el,blob,tr)
  }
  function plot(m){
   const c=u('Plot'),g=c.getContext('2d'),n=m.clock.length-1
   c.hidden=false;g.clearRect(0,0,c.width,c.height)
   let peak=1
   for(let i=0;i<n;i++){
    const s=(m.clock[i+1]-m.clock[i])*n/m.source,h=6+Math.min(2,s-1)*52
    peak=Math.max(peak,s);g.fillStyle=s>1.5?'#ffbf81':'#78e6cd'
    g.fillRect(i*c.width/n,c.height-h,Math.ceil(c.width/n),h)
   }
   u('Stats').textContent=m.source.toFixed(3)+' s → '+m.duration.toFixed(3)+' s · '+tr('topp |peak ')+peak.toFixed(2)+'×'+
    (m.limited?tr(' · begränsad av tidsgränsen| · capped by duration limit'):'')
  }
  function refresh(){
   u('PowerBox').hidden=isUniform()
   u('PowerVal').value=Number(u('Power').value||2.5).toFixed(1)+'×'
   if(!map)return
   plot(map)
   u('Which').textContent=tr('Aktivt klipp · |Active clip · ')+caption(map)
   u('Out').textContent=restored?tr('Spara återställd film|Save restored video'):tr('Spara Kling-klipp|Save Kling clip')
  }
  function acceptMap(m,save){
   Elastic.read(m)
   if(typeof m.name!=='string'||m.name.length>150||m.source<2.99||
    ['trimIn','trimOut','start','end'].some(k=>m[k]!=null&&(!Number.isFinite(m[k])||m[k]<0))||
    (m.trimIn||0)+(m.trimOut||0)>=m.source||(m.start==null)!==(m.end==null))throw Error('map')
   const json=JSON.stringify(m)
   map=m;restored=null;u('Use').hidden=true
   link('Out');link('Map',new Blob([json],{type:'application/json'}),m.name+'.json')
   if(save||!history.some(h=>h.name===m.name))history=[m,...history.filter(h=>h.name!==m.name)].slice(0,12)
   list()
   if(save)try{
    localStorage.setItem(key,json)
    localStorage.setItem(historyKey,JSON.stringify(history))
   }catch{u('Advanced').open=true;u('Map').textContent=tr('Lagring saknas – spara kartan|Storage unavailable – save map')}

   refresh()
  }
  function choose(file,job){
   if(!file||active)return
   source=file;sourceJob=job;scores=null
   u('Name').textContent=job?.file||file.name
   u('Make').disabled=false
   say('Skapa klippet och spara dess karta före nästa export.|Make the clip and save its map before the next export.')
  }
  function offer(blob,job){
   latest=blob;latestJob=job
   u('Last').disabled=!blob
   if(blob)u('Last').textContent=tr('Använd |Use ')+job.file
  }
  function input(k,fn){
   u(k).onchange=e=>{const file=e.target.files?.[0];e.target.value='';if(file&&!active)return fn(file)}
  }
  u('Last').onclick=()=>choose(latest,latestJob)
  input('Source',file=>choose(file))
  u('Mode').onchange=u('Power').oninput=u('Limit').onchange=()=>{
   u('PowerBox').hidden=isUniform()
   u('PowerVal').value=Number(u('Power').value).toFixed(1)+'×'
   if(scores&&!isUniform()&&duration<=+u('Limit').value){
    plot(Elastic.plan(scores,duration,+u('Power').value,+u('Limit').value))
    say('Prognos. Skapa ett nytt klipp för att byta tidskarta.|Estimate. Make a new clip to replace the timing map.')
   }
  }
  u('Cancel').onclick=()=>{abort=true}
  async function video(file,task){
   const v=document.createElement('video'),url=URL.createObjectURL(file)
   v.muted=true;v.playsInline=true;v.preload='auto'
   async function wait(ok){
    const until=performance.now()+12000
    while(!ok()){
     check()
     if(v.error||performance.now()>until)throw Error('read')
     await new Promise(r=>setTimeout(r,12))
    }
   }
   try{
    v.src=url;v.load()
    await wait(()=>v.readyState>=2&&v.videoWidth)
    if(!Number.isFinite(v.duration)||v.duration<=0)throw Error('read')
    async function seek(t){
     check()
     const target=Math.min(v.duration-.001,Math.max(0,t))
     if(Math.abs(target-v.currentTime)>.0005){
      v.currentTime=target
      await wait(()=>!v.seeking&&v.readyState>=2)
     }
     check()
    }
    await task(v,seek)
   }finally{v.pause();v.removeAttribute('src');v.load();URL.revokeObjectURL(url)}
  }
  async function analyse(v,seek){
   const c=document.createElement('canvas'),w=c.width=96,h=c.height=Math.max(24,Math.min(200,Math.round(96*v.videoHeight/v.videoWidth)))
   const g=c.getContext('2d',{willReadFrequently:true}),n=Math.round(v.duration*30)
   let previous
   const values=[]
   for(let i=0;i<n;i++){
    await seek((i+.5)*v.duration/n);g.drawImage(v,0,0,w,h)
    const rgba=g.getImageData(0,0,w,h).data,y=new Uint8Array(w*h)
    for(let k=0;k<y.length;k++)y[k]=(77*rgba[k*4]+150*rgba[k*4+1]+29*rgba[k*4+2])>>8
    values.push(previous?Elastic.energy(previous,y,w):0)
    previous=y;u('Progress').value=.45*(i+1)/n
   }
   return values
  }
  async function render(v,seek,m,back){
   const c=document.createElement('canvas'),scale=Math.min(720/Math.min(v.videoWidth,v.videoHeight),1280/Math.max(v.videoWidth,v.videoHeight))
   c.width=2*Math.round(v.videoWidth*scale/2);c.height=2*Math.round(v.videoHeight*scale/2)
   const g=c.getContext('2d'),n=m.clock.length-1
   let last=-1
   const blob=await ElasticMP4.encode(c,back?m.source:m.duration,async(t,f)=>{
    check()
    const sample=Elastic.sample(m,t,back,v.duration)
    // Repeat the same decoded pose during stretch. During restoration read
    // the returned performance at the corresponding continuous time.
    const at=back?sample:(Math.min(n-1,Math.floor(sample*n/v.duration))+.5)*v.duration/n
    if(last!==at){await seek(at);g.drawImage(v,0,0,c.width,c.height);last=at}
    u('Progress').value=back?f:.45+.55*f
   })
   check();return blob
  }
  function supported(){if(typeof VideoEncoder==='undefined'||typeof VideoFrame==='undefined')throw Error('AVC')}
  function available(){
   try{supported();return true}catch{say(errors.AVC);return false}
  }
  u('Make').onclick=()=>make(false)
  function make(quick){return work(async()=>{
   supported()
   const uniform=isUniform()
   say(uniform?'Förbereder jämn hastighet …|Preparing uniform speed …':'Mäter rörelsen bild för bild …|Measuring motion frame by frame …')
   await video(source,async(v,seek)=>{
    const cap=quick?30:+u('Limit').value
    duration=quick?sourceJob.to-sourceJob.from:v.duration
    if(duration<3||duration>cap)throw Error('duration')
    if(Math.abs(v.duration/duration-1)>.15)throw Error('mismatch')
    if(!uniform)scores??=await analyse(v,seek)
    const m=uniform?Elastic.uniform(duration,1.5,cap):Elastic.plan(scores,duration,+u('Power').value,cap)
    const stem=(sourceJob?.file||source.name).split('.').slice(0,-1).join('.').slice(0,65)||'Canvas'
    m.name=stem+(uniform?'-U-':'-ET-')+Date.now().toString(36)
    if(sourceJob?.start!=null)for(const k of ['start','end','trimIn','trimOut'])m[k]=sourceJob[k]
    plot(m);say('Skapar långsammare rörelsereferens …|Encoding motion reference …')
    const blob=await render(v,seek,m,false)
    acceptMap(m,true);link('Out',blob,m.name+'.mp4')
    returned=null;u('Restore').hidden=true
    if(quick)$('elasticLab').scrollIntoView?.({block:'start'})
    say(tr('Spara Kling-klippet och öppna Kling. Välj sedan Läs in från Kling. |Save the motion clip and open Kling. Then choose Import from Kling. ')+m.source.toFixed(3)+' s → '+m.duration.toFixed(3)+' s')
   })
  })}
  function prepare(blob,job){
   choose(blob,job)
   return make(true)
  }
  function restore(){
   if(!map||!returned){u('Advanced').open=true;return say(errors.map)}
   if(active)return
   if(restored){restored=null;u('Use').hidden=true;link('Out')}
   return work(async()=>{
    supported()
    say('Återställer originalets timing …|Restoring original timing …')
    await video(returned,async(v,seek)=>{
     if(Math.abs(v.duration/map.duration-1)>.15)throw Error('mismatch')
     const blob=await render(v,seek,map,true)
     restored=new File([blob],map.name+'-Sync.mp4',{type:blob.type})
     link('Out',blob,restored.name);refresh();u('Use').hidden=false
     say(tr('Återställd · |Restored · ')+v.duration.toFixed(3)+' s → '+map.source.toFixed(3)+' s'+(map.mode==='uniform'?' · '+(v.duration/map.source).toFixed(3)+'×':''))
    })
   })
  }
  input('JSON',async file=>{
   if(active)return
   try{
    if(file.size>100000)throw Error()
    const parsed=JSON.parse(await file.text())
    if(active)return
    acceptMap(parsed,true)
    say('Tidskarta inläst. Välj rätt Kling-film.|Timing map loaded. Choose the matching Kling video.')
   }catch{map=null;restored=null;u('Use').hidden=true;u('Plot').hidden=true;u('Stats').textContent=u('Which').textContent='';link('Map');link('Out');say(errors.map)}
  })
  input('Return',file=>{returned=file;u('Restore').hidden=false;return restore()})
  u('Restore').onclick=restore
  u('Use').onclick=()=>{
   try{if(restored&&apply(restored,map))say('Filmen är kopplad till sektionen.|Video attached to section.')}
   catch(e){say(errors[e.message]||errors.section)}
  }
  try{
   history=JSON.parse(localStorage.getItem(historyKey)||'[]').slice(0,12).map(m=>Elastic.read(m))
  }catch{history=[]}
  try{const json=localStorage.getItem(key);if(json)acceptMap(JSON.parse(json),false)}catch{}
  return {offer,refresh,prepare,available,running:()=>active}
 }
 return {mount}
})()
