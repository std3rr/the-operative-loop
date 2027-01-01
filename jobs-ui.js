// The isolated connection page handles credentials. Canvas only sees account and job status.
const Neural=($,tr,prepare,showResult)=>{
 let id=null,timer=0,payload=null,loading=false,pending=false,owner='',movie,run=0
 const log=s=>$('hfState').textContent=tr(s)
 let savedFor='',modelURL='',clipURLs=[]
 const errors={
  camera:'Välj kamera i steg ③.|Choose a camera in step ③.',
  length:'Max 600 s sammanlagd film. Välj färre kameror eller delar.|Limit 600 s combined output. Select fewer cameras or sections.',
  song:'Välj en låt med sektioner eller prov i A.|Choose a sectioned song or sample A.',
  changed:'Underlaget ändrades. Kontrollera inställningarna.|Inputs changed. Check settings.',
  session:'Anslut Hugging Face på nytt.|Reconnect Hugging Face.',
  scope:'Kontrollera läs- och hanteringsrätt för Jobs. Avbryt om porten blockeras.|Check Jobs read and manage access. Cancel if the port is blocked.',
  balance:'Kontrollera ditt HF-saldo.|Check your HF credits.',
  price:'Priset kunde inte bekräftas. Start stoppad.|Rate could not be verified. Start blocked.',
  renew:'Förnya anslutningen före start.|Reconnect before starting.',
  active:'Kontrollera aktiva jobb hos Hugging Face.|Check active jobs on Hugging Face.',
  config:'Servern är inte konfigurerad.|Server setup missing.',
  size:'För stort underlag. Välj kortare avsnitt.|Input too large. Choose a shorter section.',
  job:'Sessionen har ändrats. Kontrollera HF Jobs.|Session changed. Check HF Jobs.',
  photo:'Välj helkroppsbild och Bild → 3D först.|Load a full-body photo and choose Image → 3D first.'
 }
 const labels={SCHEDULING:'I kö|Queued',STARTING:'Startar GPU|Starting GPU',READY:'Väntar på underlag|Awaiting input',ACCEPTED:'Bild mottagen|Photo received',SETUP:'Förbereder modeller|Preparing models',WEIGHTS:'Laddar modellvikter|Downloading weights',MODEL:'Bygger kroppen|Reconstructing',RENDER:'Renderar rörelse|Rendering motion',ERROR:'Jobb misslyckades|Job failed',CANCELED:'Avbrutet|Canceled',COMPLETED:'Avslutat|Finished',DELETED:'Borttaget|Removed'}
 let lastJob='',failure=''
 Object.assign(labels,{
  POSE:'Letar efter en helkropp|Detecting a full body',MASK:'Frilägger personen|Isolating person',
  PREPROCESS:'Beskär fotot|Cropping photo',MOTION:'Läser rörelser|Reading poses',
  RECONSTRUCT:'Bygger 3D-modellen|Reconstructing 3D',ANIMATE:'Animerar kroppen|Animating body',
  COMPOSE:'Sätter ihop bildrutorna|Compositing frames',ENCODE:'Kodar MP4|Encoding MP4',VIDEO:'Kontrollerar filmen|Checking video'
 })
 function diagnostic(code){
  const step=code.split('_')[1]
  const hint=code.endsWith('_OOM')?'GPU-minnet tog slut. Kontrollera jobbloggen före nytt försök.|GPU memory exhausted. Check the job log before retrying.'
   :code==='ERROR_POSE_BODY'?'Använd en bild av en enda person med både huvud och fötter i bild.|Use one person with head and feet visible.'
   :'Öppna HF Jobs och leta efter Studio failed. Starta inte om automatiskt.|Open HF Jobs and look for Studio failed. Avoid automatic retries.'
  return [0,1].map(i=>code+' · '+(labels[step]?.split('|')[i]||step)+' · '+hint.split('|')[i]).join('|')
 }
 async function api(op,body){
  const r=await fetch('/api/neural/'+op,{method:'POST',headers:{'X-Studio-Action':'neural',...(id?{'X-Job-Id':id}:{})},body,cache:'no-store',redirect:'error'})
  if(!r.ok)throw Error((await r.json()).error)
  return op==='result'||op==='model'?r.blob():r.json()
 }
 function ui(){
  $('hfName').textContent=owner?'@'+owner:''
  $('hfConnect').hidden=!!id
  $('hfStart').disabled=!!id||!owner||pending||!$('hfConsent').checked
  $('hfDisconnect').hidden=!owner||!!id
  $('hfCancel').hidden=!id
  $('hfCheck').disabled=loading||pending
  if(id)lastJob=id
  $('hfJobs').href=lastJob?'https://huggingface.co/jobs/'+owner+'/'+lastJob:'https://huggingface.co/jobs'
 }
 function fail(e){
  log(failure||errors[e.message]||'Kontrollera HF Jobs innan du försöker igen. Ett jobb kan fortfarande kosta pengar.|Check HF Jobs before retrying. A job may still be billing.')
 }
 function clear(){
  run++;clearTimeout(timer);payload=null;id=null;loading=false;pending=false;$('hfConsent').checked=false;ui()
 }
 async function clips(blob){
  $('useTake').hidden=false
  $('useTake').onclick=()=>$('useTake').receive(blob,blob.type==='application/zip')
  const files=$('hfFiles');files.replaceChildren()
  clipURLs.forEach(u=>URL.revokeObjectURL(u));clipURLs=[]
  if(blob.type!=='application/zip'){showResult(blob);return}
  for(const item of await zipEntries(blob)){
   const a=document.createElement('a')
   a.className='btn';a.textContent=item.name;a.href='#';a.download=item.name
   a.onclick=async e=>{
    e.preventDefault()
    if(!a.dataset.ready){
     const movie=new Blob([await zipBytes(blob,item)],{type:'video/mp4'})
     a.href=URL.createObjectURL(movie);clipURLs.push(a.href);a.dataset.ready='1'
     a.textContent=item.name+' ↓';showResult(movie)
    }else{
     const link=document.createElement('a');link.download=item.name;link.href=a.href;link.click()
    }
   }
   const row=document.createElement('div'),copy=document.createElement('button')
   row.className='row'
   copy.textContent=tr('Kopiera prompt|Copy prompt')
   const prompt='Keep identity and clothing from the photo. Preserve exact timing, stops and asymmetry. '+(item.name.endsWith('-head.mp4')?'Match head movement and jaw timing.':'Match all limb accents and foot contacts.')
   copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(prompt);copy.textContent=tr('Kopierad ✓|Copied ✓')}
    catch{const input=document.createElement('textarea');input.value=prompt;row.append(input);input.select()}
   }
   row.append(a,copy);files.append(row)
  }
 }
 async function poll(){
  if(!id||loading)return
  clearTimeout(timer)
  const n=run
  loading=true;ui()
  try{
   const {phase,ended,completed,total,model}=await api('status')
   if(n!==run)return
   if(phase.startsWith('ERROR_'))failure=diagnostic(phase)
   log(failure||labels[phase]||phase)
   if(total)$('hfState').textContent+=' · '+completed+' / '+total
   if(ended){clear();return}
   if(model&&savedFor!==id){
    const file=await api('model')
    if(n!==run)return
    if(modelURL)URL.revokeObjectURL(modelURL)
    savedFor=id;modelURL=URL.createObjectURL(file)
    $('saveModel').href=modelURL;$('saveModel').hidden=false
    $('reuse318').hidden=false
    $('reuse318').onclick=()=>$('reuse318').choose(new File([file],'OneTake.safetensors'))
   }
   if(phase==='READY'){
    if(!payload){log('Underlaget saknas efter omladdning. Avbryt och starta om.|Input lost after reload. Cancel and restart.');return}
    if(payload.file)await api('weights',payload.file.slice(0,payload.file.size,'application/octet-stream'))
    if(n!==run)return
    await api('input',payload.body);payload=null
   }
   if(phase==='DONE'){
    const blob=await api('result')
    if(n!==run)return
    if(movie)URL.revokeObjectURL(movie)
    movie=URL.createObjectURL(blob)
    $('hfMovie').href=movie;$('hfMovie').hidden=false
    const batch=blob.type==='application/zip'
    $('hfMovie').download=batch?'OneTake.zip':'LHM.mp4'
    $('hfMovie').textContent=tr('Spara |Save ')+$('hfMovie').download
    await api('finish')
    clear()
    log(batch?'Klart · välj Till Canvas för placering. Spara ZIP före stängning.|Ready · choose To Canvas to place clips. Save ZIP before closing.':'Klart · jämför A och B. Spara filmen innan sidan stängs.|Ready · compare A and B. Save before closing.')
    try{await clips(blob)}catch{log('Spara ZIP och öppna i Filer.|Save the ZIP and open it in Files.')}
    return
   }
   if(n===run)timer=setTimeout(poll,4500)
  }catch(e){if(n===run){fail(e);if(!errors[e.message])timer=setTimeout(poll,8000)}}
  finally{if(n===run){loading=false;ui()}}
 }
 let checking=false,connecting=false
 async function session(){
  if(loading||pending||checking)return
  checking=true
  clearTimeout(timer)
  try{
   const s=await api('session')
   if(owner!==s.name||s.id&&s.id!==lastJob){failure='';lastJob='';$('hfConsent').checked=false}
   if(s.name)connecting=false
   owner=s.name||'';id=s.id||null
   log(failure||(owner?'Ansluten · kontrollera valt prov innan start.|Connected · check selected motion before starting.':'Anslut i en ny flik och återvänd hit. Vid behov, tryck Kontrollera.|Connect in a new tab and return here. Tap Check if needed.'))
   ui();if(id)poll()
  }catch(e){fail(e)}finally{checking=false}
 }
 $('hfConnect').onclick=()=>{
  connecting=true
  log('Behåll denna flik. Kom tillbaka efter anslutningen.|Keep this tab open. Return after connecting.')
 }
 function returned(){
  if(connecting&&!document.hidden&&!id)return session()
 }
 if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',returned)
  if(typeof window!=='undefined')window.addEventListener('focus',returned)
 }
 $('hfCheck').onclick=session
 $('hfConsent').onchange=ui
 $('hfDisconnect').onclick=async()=>{try{await api('disconnect');owner='';lastJob='';failure='';clear();log('Frånkopplad.|Disconnected.')}catch(e){fail(e)}}
 $('hfStart').onclick=async()=>{
  if(pending||id||!owner||!$('hfConsent').checked)return
  failure='';pending=true;ui();log('Förbereder test …|Preparing test …')
  try{
   payload=await prepare()
   if(!payload)throw Error('photo')
   if(payload.body.length>6000000)throw Error('size')
   if(!$('hfConsent').checked){clear();return}
   const r=await api('start','confirm-rtx-6000-600')
   id=r.id;$('saveModel').hidden=true;$('hfMovie').hidden=true;$('hfFiles').replaceChildren();pending=false;$('hfConsent').checked=false;ui();poll()
  }catch(e){clear();fail(e)}
 }
 $('hfCancel').onclick=async()=>{
  if(!id)return
  run++;clearTimeout(timer)
  try{await api('cancel');clear();log('Avbrutet.|Canceled.')}
  catch(e){loading=false;fail(e);ui()}
 }
 $('hfPanel').ontoggle=()=>{if($('hfPanel').open)session()}
 ui()
 if(typeof location!=='undefined'&&location.search?.includes('engine=1')){
  $('twin').open=true;$('hfPanel').open=true
  setTimeout(()=>$('twin').scrollIntoView?.({block:'start'}),100)
 }
}
