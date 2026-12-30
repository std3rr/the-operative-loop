'use strict'
// Only user-selected local files are read. Nothing here submits a generation.
function wireBatch(){
 const input=$('batchInput'),out=$('batchStatus'),list=$('batchList'),save=$('batchSave'),stop=$('batchStop'),start=$('batchStart')
 const controls=[$('batchMethod'),input,start,$('batchA'),$('batchSize'),$('batchDirection'),$('batchPrompt')]
 if(location.hash==='#batch')$('batch').open=true
 const selected=()=>Array.from(input.files)
 let cancel=false,archiveURL='',links=[]
 const messages={
  size:'Fel bildstorlek|Invalid dimensions',duration:'Minst 3 sekunder krävs|At least 3 seconds required',long:'För långt för vald riktning|Too long for orientation',
  mp4:'MP4-inspelning saknas. Prova Safari eller en kort MP4.|MP4 recording unavailable. Try Safari or a short MP4.',
  drift:'Tidsfel i exporten. Försök igen med fliken aktiv.|Export timing error. Retry in foreground.',
  style:'Välj en marionett-Score|Choose a puppet Score',cancel:'Avbruten|Cancelled',file:'Kunde inte läsa eller spela in|Cannot read or record',
  hidden:'Fliken dold. Starta om exporten.|Tab hidden. Restart export.'
 }
 function reset(){
  links.forEach(u=>URL.revokeObjectURL(u));links=[];list.replaceChildren()
  if(archiveURL)URL.revokeObjectURL(archiveURL)
  archiveURL='';save.hidden=true;out.textContent=''
 }
 function row(text){
  const node=document.createElement('li');node.textContent=text;list.append(node);return node
 }
 async function withMovie(file,fn){
  const v=readyVideo(),url=URL.createObjectURL(file)
  try{
   await loadClip(v,url)
   if(!Number.isFinite(v.duration))throw Error('file')
   return await fn(v)
  }finally{v.pause();v.removeAttribute('src');v.load();v.remove();URL.revokeObjectURL(url)}
 }
 const info=v=>({duration:v.duration,width:v.videoWidth,height:v.videoHeight})
 function guard(){
  if(cancel)throw Error('cancel')
  if(document.hidden)throw Error('hidden')
 }
 async function render(draw,w,h,span,v){
  const mimeType=['video/mp4;codecs=avc1.42E01E','video/mp4'].find(m=>window.MediaRecorder?.isTypeSupported(m))
  if(!mimeType)throw Error('mp4')
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const g=canvas.getContext('2d'),seconds=span.end-span.start
  if(v){
   if(v.currentTime!==span.start){const seek=waitEvent(v,'seeked');v.currentTime=span.start;await seek}
   draw=()=>g.drawImage(v,0,0,w,h)
  }
  guard();draw(g,span.start)
  const stream=canvas.captureStream(30)
  try{
   const recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:4500000}),chunks=[]
   return await new Promise((ok,no)=>{
    let raf,timer,reason
    function finish(error){
     if(reason)return
     reason=error||true;clearTimeout(timer);cancelAnimationFrame(raf)
     document.removeEventListener('visibilitychange',hide)
     if(v)v.pause()
     if(recorder.state!=='inactive')recorder.stop()
     else no(error||Error('file'))
    }
    function hide(){if(document.hidden)finish(Error('hidden'))}
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    recorder.onerror=()=>finish(Error('file'))
    recorder.onstop=()=>reason===true&&chunks.length?ok(new Blob(chunks,{type:'video/mp4'})):no(reason||Error('file'))
    recorder.start()
    const begin=performance.now()
    document.addEventListener('visibilitychange',hide)
    timer=setTimeout(()=>finish(Error('drift')),seconds*1000+1200)
    if(v)v.play().catch(e=>finish(e))
    function tick(now){
     try{
      guard()
      const elapsed=Math.max(0,(now-begin)/1000)
      if(v&&Math.abs(v.currentTime-span.start-Math.min(elapsed,seconds))>.14)throw Error('drift')
      if(elapsed>=Math.max(3.06,seconds))return finish()
      if(elapsed<seconds)draw(g,span.start+elapsed)
      raf=requestAnimationFrame(tick)
     }catch(e){finish(e)}
    }
    raf=requestAnimationFrame(tick)
   })
  }finally{stream.getTracks().forEach(t=>t.stop())}
 }
 async function run(files){
  if(busy||!files.length){if(!busy)out.textContent=tr('Välj filer eller öppna A först.|Choose files or open A first.');return}
  reset();pause();disable(true);controls.forEach(e=>e.disabled=true);stop.hidden=false;cancel=false
  const entries=[],jobs=[],limit=+$('batchSize').value,direction=$('batchDirection').value
  const mode=$('batchMethod').value||'A',omni=mode!=='A'
  const methods=Batch.plan(mode,$('batchPrompt').value.trim()||Batch.prompt)
  let errors=0
  async function process(file,index){
   const source=index+1
   async function parts(duration,make){
    const spans=Batch.split(duration,limit)
    for(const span of spans){
     guard()
     const label=source+' · '+span.start.toFixed(2)+'–'+span.end.toFixed(2)+' s'
     out.textContent=tr('Skapar |Preparing ')+label
     const clip=await make(span)
     guard()
     const movie=await withMovie(clip,info),problem=Batch.check(movie,direction,omni)
     if(problem)throw Error(problem)
     if(Math.abs(movie.duration-(span.end-span.start))>.12)throw Error('drift')
     const job=Batch.job(entries.length+1,source,span,movie,direction)
     for(const method of methods){
      const task={...job,...method}
      if(method.method!=='A'){delete task.motionDirection;task.enable_audio=false;task.outputSeconds=Math.round(movie.duration)}
      jobs.push(task)
     }
     entries.push([job.file,clip])
     const item=row(label+' · '+movie.width+'×'+movie.height+' · '),link=document.createElement('a')
     link.href=URL.createObjectURL(clip);links.push(link.href);link.download=job.file;link.textContent=job.file
     item.append(link)
     const preview=document.createElement('video')
     preview.controls=true;preview.playsInline=true;preview.muted=true;preview.preload='metadata';preview.src=link.href
     item.append(preview)
    }
   }
   if(/\.json$/i.test(file.name)||file.type==='application/json'){
    const s=PerformanceScore.parse(await file.text())
    if(s.style!==7)throw Error('style')
    const img=new Image();img.src='assets/images/dancer.webp';await img.decode()
    const photo=photoRig(img),pose=Retarget.player(s,PerformanceScore,jointRig)
    return parts(s.frames.at(-1)[0]-s.start,span=>render((g,t)=>photo(g,720,960,pose(s.start+t)),720,960,span))
   }
   return withMovie(file,async v=>{
    if(Batch.check(info(v),direction)==='size')throw Error('size')
    const [w,h]=Batch.dimensions(v.videoWidth,v.videoHeight,omni)
    const bytes=new Uint8Array(await file.slice(4,8).arrayBuffer())
    const mp4=String.fromCharCode(...bytes)==='ftyp'&&file.type==='video/mp4'
    return parts(v.duration,span=>mp4&&v.duration<=limit&&(!omni||Math.min(v.videoWidth,v.videoHeight)>=700)?file:render(null,w,h,span,v))
   })
  }
  try{
   for(const [i,file] of files.entries()){
    try{guard();await process(file,i)}
    catch(e){errors++;row(file.name+' · '+tr(messages[e.message]||messages.file));if(cancel||document.hidden)break}
   }
   if(jobs.length){
    entries.push(['manifest.json',new Blob([JSON.stringify({version:1,jobs},null,2)])],['prompt.txt',new Blob([methods.map(m=>m.method+' · '+m.prompt).join('\n\n')])])
    const zip=await Batch.zip(entries)
    save.href=archiveURL=URL.createObjectURL(zip);save.download='director-batch.zip';save.hidden=false
    save.onclick=async e=>{
     if(!navigator.share)return
     e.preventDefault()
     if(await shareRecording(navigator,new File([zip],save.download,{type:zip.type}))==='fallback'){save.onclick=null;save.click()}
    }
   }
   out.textContent=(jobs.length/methods.length)+tr(' klipp · | clips · ')+errors+tr(' avbrutna eller felaktiga källor| interrupted or failed sources')
  }catch{out.textContent=tr('ZIP misslyckades. Hämta klippen separat.|ZIP failed. Save clips separately.')}
  finally{stop.hidden=true;disable(false);controls.forEach(e=>e.disabled=false)}
 }
 $('batchPrompt').value=Batch.prompt
 input.onchange=()=>{reset();out.textContent=selected().map(f=>f.name).join(' · ')}
 start.onclick=()=>run(selected())
 $('batchA').onclick=()=>run(own?[originalScore||own.file]:[])
 stop.onclick=()=>{cancel=true}
}
