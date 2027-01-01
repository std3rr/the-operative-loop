;(()=>{
const $=id=>document.getElementById(id),M=Memory,canvas=$('stage'),g=canvas.getContext('2d'),v=$('video')
let en=document.documentElement.lang==='en'
try{en=localStorage.getItem('operative-loop.language')==='en'}catch{}
const tr=s=>s.split('|')[+en]||s.split('|')[0],msg=s=>$('status').textContent=tr(s)
const names=['Vänster arm|Left arm','Höger arm|Right arm','Vänster ben|Left leg','Höger ben|Right leg','Huvud|Head']
const colors=['#73edcb','#ffc17e','#91afff','#ff8eb6','#dbabff']
const labels=['Lyft|Lift','Sänkning|Drop','Ryck|Snap','Vändning|Turn']
const lanes=names.map((n,j)=>{
 const row=document.createElement('div')
 row.style.setProperty('--ink',colors[j])
 row.innerHTML='<button></button><select></select><canvas width="840" height="70"></canvas><input type="range" min="0" max="100" value="85"><label></label>'
 $('lanes').append(row)
 const [button,select,chart,slider,info]=row.children
 const rhythm=document.createElement('select')
 rhythm.className='hitChoice';row.append(rhythm)
 const dots=document.createElement('div')
 dots.className='steps';row.append(dots)
 rhythm.onchange=()=>{active=j;lanes[j].cadence=rhythm.value;sync();bankUI();paint()}
 chart.setAttribute('aria-hidden','true')
 button.onclick=()=>{active=j;bankUI();paint()}
 select.onchange=()=>{active=j;sync();bankUI();paint()}
 slider.oninput=()=>{sync();paint()}
 chart.onclick=e=>{
  active=j
  if(songMode()){
   const {part}=lanes[j].plan.at(pos)
   bankUI();jump(part.start+part.size*(e.clientX-chart.getBoundingClientRect().left)/chart.clientWidth);return
  }
  const at=(e.clientX-chart.getBoundingClientRect().left)/chart.clientWidth*duration
  const lane=lanes[j]
  let t=at,dist=.3
  bank[j].forEach((ev,k)=>{
   const target=raw?ev.time:lane.map.pairs.find(p=>p[1]===ev.time)?.[0]??ev.time
   if(Math.abs(target-at)<dist){lane.pick=k;t=target;dist=Math.abs(target-at)}
  })
  bankUI();sync();jump(t)
 }
 return {button,select,chart,slider,info,rhythm,dots,cadence:'all',pick:0,repeat:false}
})
let frames,duration,aspect,bank,active=0,sounds=[],tracks=[],pos=0,raw=false,original=false,busy=false
let raf=0,ctx,start,nodes=[],recorder,limit=0,clipURL,outURL,photo,shader
let lo=0,hi=0,pass=0,back=false,sequence=0
let virtual=false,sections=[],proposals=[],clips=[],partIndex=-1,identity='',buttons=[]
const media=$('nativeMix')
let monitor=null,monitorURL='',liveMix=null,skipped=[]
let output=null,webActive=false,failedImport=false
$('route').value='web'
function clearMonitor(){
 media.pause();liveMix=null;monitor=null
 if(monitorURL){
  media.removeAttribute('src');media.load();URL.revokeObjectURL(monitorURL);monitorURL=''
 }
}
function loadMedia(){
 if(monitorURL||!monitor)return
 monitorURL=URL.createObjectURL(StudioMix.wav(monitor))
 media.src=monitorURL;media.muted=false;media.load()
}
function rebuildMix(){
 clearMonitor()
 $('monitorBox').hidden=!sounds.length

 if(!sounds.length)return
 monitor=StudioMix.mix(sounds)
 if($('route').value==='media'&&monitor.peak)loadMedia()
 meter()
}
function meter(){
 if(!monitor)return
 const x=monitor.levels[Math.floor(pos*20)]||0
 const live=webActive&&output
 const signal=live?output.level():x
 $('meter').value=Math.sqrt(signal)
 $('signal').textContent=live?'Web Audio · '+tr('Ut |Out ')+(signal<.0001?'—':Math.round(20*Math.log10(signal))+' dBFS'):tr('Filnivå|File level')
 const n=sounds.filter(s=>s.on).length
 const state=!n?tr('Alla spår avstängda|All stems muted'):!monitor.peak?tr('Tyst mix|Silent mix'):x<.0005?tr('Tyst här|Quiet here'):Math.round(20*Math.log10(x))+' dBFS'
 $('mixInfo').textContent=n+'/'+sounds.length+tr(' spår · | tracks · ')+state+(monitor.cancelled?tr(' · Fasfel, ett spår spelas| · Phase cancellation, playing one track'):'')+(skipped.length?tr(' · Hoppade över | · Skipped ')+skipped.join(', '):'')
}
$('audible').onclick=()=>{
 if(!monitor)return
 const first=StudioMix.cue(monitor)
 if(first===null){msg('Ingen tydlig signal. Kontrollera valda spår.|No clear signal. Check enabled stems.');return}
 if(!filling()){$('fillSong').checked=true;$('fillSong').onchange()}
 jump(first)
 return run().catch(fail)
}
$('route').onchange=()=>{
 stop()
 if($('route').value==='media')loadMedia()
 paint()
}
$('retryAudio').onclick=()=>{
 $('route').value=$('route').value==='media'?'web':'media'
 $('route').onchange()
 run().catch(fail)
}

async function resumeWeb(){
 if(!ctx||ctx.state==='closed')ctx=new (globalThis.AudioContext||globalThis.webkitAudioContext)()
 let timer
 try{
  await Promise.race([ctx.resume(),new Promise((_,no)=>timer=setTimeout(()=>no(Error('AudioContext')),2200))])
  if(ctx.state&&ctx.state!=='running')throw Error('AudioContext')
 }finally{clearTimeout(timer)}
}
function cueSet(){
 return usingForm()?Anticipation.targets(clips,+$('lead').value||.1,$('reprise').checked):[]
}
function cueUI(){
 const seconds=+$('lead').value
 const all=cueSet(),enabled=$('prepare').checked&&seconds>0
 const next=all.find(w=>w.end>pos)
 const cue=enabled&&songMode()&&!raw?Anticipation.cue(clips,pos,seconds,$('reprise').checked):null
 $('leadText').value=seconds.toFixed(1)+' s'
 $('previewCue').disabled=busy||!all.length||!!(recorder?.state==='recording')
 $('prepBar').value=cue?.progress||0
 $('cueText').textContent=!usingForm()?tr('Aktivera sektionsminnet och markera en refräng.|Enable section memory and mark a chorus.'):
  !all.length?tr('Ingen passande refräng. Kontrollera avsnittens namn.|No matching chorus. Check section labels.'):
  raw||!enabled?tr('Utan förberedelse|Without preparation'):
  !next?tr('Sista refrängen har börjat.|Final chorus has started.'):
  (cue?tr('Förbereder · |Preparing · '):tr('Nästa refräng om |Next chorus in '))+(next.end-pos).toFixed(1)+' s'
 return cue
}
$('lead').oninput=$('prepare').onchange=$('reprise').onchange=()=>paint()
$('previewCue').onclick=()=>{
 if(raf)return stop()
 const all=cueSet()
 const target=all.find(w=>pos>=w.start-.75&&pos<=w.end+2.01)||all.find(w=>w.end>pos)||all[0]
 if(!target)return
 jump(Math.max(0,target.start-.7))
 run(false,0,Math.min(songLength(),target.end+2)).catch(fail)
}

const types={verse:'Vers|Verse',chorus:'Refräng|Chorus',break:'Break',other:'Övrigt|Other'}
const palette={verse:'#80edcc',chorus:'#ffa67a',break:'#c1a6ff',other:'#81bbff'}
const letter=id=>id<26?String.fromCharCode(65+id):'G'+(id+1)
const title=r=>letter(r.id)+' · '+tr(types[r.type])
const usingForm=()=>filling()&&$('remember').checked&&sections.length>1
const copyRows=a=>JSON.parse(JSON.stringify(a))
let forced=null
let routed=[],graphData,fxPlan=[]
const scenes=Scenes.create($,tr,()=>sections[partIndex],()=>{
 raw=false;sync();paint()
},paint)
function editFlow(i,j,key,value){
 const row=sections[i]
 if(key==='fx')row.fx=value
 else if(key==='faceTrack'){
  row.faceTracks??={};row.faceTracks[j]=value
  if(j===0)row.voice=value
 }
 else if(key==='faceCadence'){row.faceCadence??={};row.faceCadence[j]=value}
 else if(j<0)row[key]=value
 else{
  row.links??={};row.links[j]??={};row.links[j][key]=value
 }
 raw=false;sync();paint()
}
const graph=typeof window!=='undefined'&&document.createElementNS?Flow.mount($,i=>jump(sections[i].start),editFlow,i=>{
 const fx=fxPlan[i]
 if(!fx||busy)return
 if(raf)return stop()
 jump(Math.max(0,fx.at-.8))
 return run(false,0,Math.min(songLength(),fx.at+fx.span+1)).catch(fail)
}):null
function routeSong(){
 routed=[];graphData=null
 if(!clips.length)return
 const cache=new Map()
 const routes=sections.map(row=>lanes.map((l,i)=>({...Flow.route(row,i,l,bank[i].length,tracks.length),cadence:Flow.cadence(row,i,l.cadence)})))
 routed=routes.map(row=>row.map(({track,method,cadence},i)=>{
  const lane=lanes[i],key=i+'/'+track+'/'+cadence
  if(!cache.has(key)){
   if(track===lane.select.selectedIndex&&cadence===lane.cadence)cache.set(key,lane)
   else{
    const a=tracks[track],hits=Flow.filterHits(a.hits.filter(t=>t<songLength()),cadence,sections,tracks[0].grid)
    const args=[$('transport').value==='bounce',bank[i].map(e=>e.time),hits,+lane.slider.value/100]
    const plan=usingForm()?Sections.arrange(Song,clips,...args):Song.plan(lo,hi,songLength(),...args)
    cache.set(key,{...lane,plan,hits,cadence,energy:hits.map(t=>a.energy?.get(t)??.5)})
   }
  }
  return {...cache.get(key),repeat:method==='repeat',learn:method==='learn',original:method==='still',
   get variation(){return lane.variation}}
 }))
 fxPlan=Transitions.plan(sections,tracks,songLength(),$('bpm').value)
 graphData={length:songLength(),rows:sections,plan:fxPlan,routes,tracks,names:names.map(tr),labels:sections.map(r=>r.lyric?r.lyric.slice(0,12):title(r)),colors:sections.map(r=>palette[r.type]),tr}
 graph?.(graphData,partIndex);director.refresh()
}
const director=Director318.mount($,tr,()=>({row:sections[partIndex],index:partIndex,rows:sections,duration:songLength(),tracks,names,title:sections[partIndex]?title(sections[partIndex]):'',routes:graphData?.routes[partIndex],edit:editFlow}),result=>{
 if(busy||exporting||recorder?.state==='recording'||!songMode())return false
 stop()
 const old=[]
 for(const [i,seq] of result){
  const fields=scenes.register(seq),row=sections[i]
  old.push([row,Object.fromEntries(Object.keys(fields).map(k=>[k,row[k]]))])
  Object.assign(row,fields)
 }
 undoScene=()=>old.forEach(([r,data])=>Object.assign(r,data))
 $('sceneUndo').hidden=false
 raw=false;sync();jump(old[0][0].start)
 return true
},(r,fields,full)=>{
 if(r!==sections[partIndex])return
 Object.assign(r,fields);raw=false
 if(full)sync()
 paint()
})
$('dir318').openNode=director.open
function openReturn(){
 if(!songLength()&&!original&&!clipURL&&!busy)formDemo()
 if(songLength()&&!filling()){$('fillSong').checked=true;$('fillSong').onchange()}
 if($('dir318').hidden)$('fxDone').onclick()
 if(!songMode())return msg('Ladda låtens ZIP innan du placerar filmen.|Load the song ZIP before placing the movie.')
 director.open(0)
}
$('useTake').receive=async(blob,batch)=>{
 await director.receive(blob,batch)
 openReturn()
}
$('reuseFilm').onclick=()=>{openReturn();$('takeIn').click()}
let undoScene=null
function clearUndo(){
 undoScene=null;$('sceneUndo').hidden=true;$('sceneApplied').textContent=''
}
$('sceneAll').onclick=()=>{
 if(!sections[partIndex]||busy||exporting||recorder?.state==='recording')return
 if(raf)stop()
 undoScene=Cuts.applyScene(sections,partIndex,$('sceneLinks').checked)
 $('sceneUndo').hidden=false
 $('sceneApplied').textContent=Scenes.label(sections[partIndex],tr)+' · '+sections.length+tr(' sektioner| sections')
 raw=false;sync();paint()
}
$('sceneUndo').onclick=()=>{
 if(!undoScene||busy||exporting||recorder?.state==='recording')return
 undoScene();clearUndo();sync();paint()
}
function setForm(rows,id){
 lySong()
 clearUndo()
 logic=[];resetLogic=true;useEstimate(null)
 proposals=copyRows(rows);sections=copyRows(rows);identity=id
 $('remember').checked=sections.length>1;$('returnVar').value=35
 $('partNote').textContent=''
}
function activeSection(t){
 const i=sections.findIndex(r=>r.start>t)
 return i<0?sections.length-1:Math.max(0,i-1)
}
function showPart(index){
 if(index<0||index===partIndex||!clips[index])return
 partIndex=index;cutInfo()
 $('sceneTitle').textContent=tr('Scen · |Scene · ')+title(sections[index])+' · '+sections[index].start.toFixed(2)+'–'+clips[index].end.toFixed(2)+' s'
 $('facePower').value=sections[index].strength??85
 $('faceAmount').textContent=$('facePower').value+'%'
 scenes.show(sections[index],tracks);director.refresh()
 if(graphData)graph?.(graphData,index)
 const c=clips[index]
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
 const strip=$('formBar'),btn=buttons[index]
 if(btn&&strip.clientWidth){
  const x=btn.getBoundingClientRect().left-strip.getBoundingClientRect().left
  if(x<0||x+btn.offsetWidth>strip.clientWidth)strip.scrollLeft+=x-(strip.clientWidth-btn.offsetWidth)/2
 }
 $('partPick').selectedIndex=index
 $('currentPart').textContent=title(c)+' · '+(c.visit+1)
 $('partGroup').value=String(c.id);$('partName').value=c.type
 $('partPhrase').value=c.slot==null?'auto':String(c.slot)
 $('partMerge').disabled=!index
 $('again').disabled=sections.filter(s=>s.id===c.id).length<2
 $('sourceSpan').value=usingForm()?tr('Film |Video ')+c.from.toFixed(2)+'–'+c.to.toFixed(2)+' s':tr('Minne av|Memory off')
}
function renderForm(){
 $('sceneAll').disabled=sections.length<2
 const enabled=filling()&&sections.length
 $('formPanel').hidden=!enabled
 if(!enabled)$('faceRack').hidden=true
 clips=enabled?Sections.layout(sections,frames,lo,hi,songLength()):[]
 partIndex=-1
 if(!enabled)return
 $('varPct').value=$('returnVar').value+'%'
 $('partPick').replaceChildren(...sections.map((r,i)=>new Option(r.start.toFixed(2)+' s · '+title(r),i)))
 const unique=[...new Map(sections.map(r=>[r.id,r])).values()]
 $('partGroup').replaceChildren(...unique.map(r=>new Option(title(r),r.id)),new Option(tr('+ Egen grupp|+ Separate family'),'new'))
 const span=hi-lo,w=Math.min(span,Math.max(.5,span*.52))
 $('partPhrase').replaceChildren(new Option('Auto','auto'),...[0,.25,.5,.75,1].map(f=>{
  const x=lo+(span-w)*f
  return new Option(x.toFixed(2)+'–'+(x+w).toFixed(2)+' s',f)
 }))
 buttons=sections.map((r,i)=>{
  const b=document.createElement('button')
  b.style.setProperty('--tone',palette[r.type]);b.style.flexGrow=String(clips[i].end-r.start)
  b.textContent=letter(r.id)+'\n'+tr(types[r.type])+'\n'+r.start.toFixed(1)+' s'
  b.onclick=()=>jump(r.start)
  return b
 })
 $('formBar').replaceChildren(...buttons)
 showPart(activeSection(pos))
}
function commitForm(){
 clearUndo()
 stop();$('partNote').textContent='';sync();paint()
}
function familyEdit(fields){
 const r=sections[partIndex]
 for(const s of sections)if(s.id===r.id)Object.assign(s,fields)
 commitForm()
}
function freshID(){return 1+Math.max(...sections.map(s=>s.id))}
$('remember').onchange=()=>{
 if(sections.length===1)$('partNote').textContent=tr('Dela låten för att markera fler avsnitt.|Split the track to create more sections.')
 commitForm()
}
$('partPick').onchange=e=>jump(sections[e.target.selectedIndex].start)
$('partName').onchange=e=>familyEdit({type:e.target.value})
$('partPhrase').onchange=e=>familyEdit({slot:e.target.value==='auto'?null:+e.target.value})
$('partGroup').onchange=e=>{
 const r=sections[partIndex],match=sections.find(s=>s.id===+e.target.value)
 if(match)Object.assign(r,{id:match.id,type:match.type,slot:match.slot})
 else Object.assign(r,{id:freshID(),slot:null})
 commitForm()
}
$('partSplit').onclick=()=>{
 const r=clips[partIndex]
 if(!r||Math.min(pos-r.start,r.end-pos)<.5){$('partNote').textContent=tr('Välj en punkt minst 0,5 s från en gräns.|Pick a point at least 0.5 s from an edge.');return}
 sections.splice(partIndex+1,0,{id:freshID(),type:'other',start:pos,voice:sections[partIndex].voice})
 $('remember').checked=true;commitForm()
}
$('partMerge').onclick=()=>{if(partIndex>0){sections.splice(partIndex,1);commitForm()}}
$('partMove').onclick=()=>{
 const i=sections.map((r,i)=>i).slice(1).sort((a,b)=>Math.abs(sections[a].start-pos)-Math.abs(sections[b].start-pos))[0]
 if(!i||pos-sections[i-1].start<.5||clips[i].end-pos<.5){$('partNote').textContent=tr('Lämna minst 0,5 s på varje sida.|Leave at least 0.5 s on each side.');return}
 sections[i].start=pos;commitForm()
}
$('partReset').onclick=()=>{sections=copyRows(proposals);$('remember').checked=sections.length>1;commitForm()}
$('returnVar').oninput=e=>{$('varPct').value=e.target.value+'%';paint()}
$('again').onclick=()=>{
 const id=sections[partIndex].id
 const next=sections.find((s,i)=>i>partIndex&&s.id===id)||sections.find(s=>s.id===id)
 jump(next.start)
}
function formDemo(){
 failedImport=false;stop();virtual=true;sounds=[];rebuildMix();tracksUI()
 setForm(['verse','chorus','break','verse','chorus'].map((type,i)=>({start:[0,8,16,20,28][i],type,id:[0,1,2,0,1][i],...(globalThis.location?.hash==='#canvas'?{scene:['','portrait','doll','photo','face'][i],...(i===2?{spin:45,kickTrack:0,turnTrack:1}:{}),...(i===1?{faceTracks:{0:0,1:2,2:0,3:3,4:1}}:{}),fx:{type:['cut','morph','zoom','cut','morph'][i],beats:2,track:0,beat:i===2?2:1}}:{})})),'demo36')
 init(M.demo(),.75,false);lanes[0].learn=false;buildTracks(slots);bankUI();paint()
 msg('Tyst demo · välj en låtdel och byt scen under grafen. Ladda ZIP för ljud.|Silent demo · pick a section and change the scene below the graph. Load ZIP for sound.')
}
$('formDemo').onclick=formDemo

const songLength=()=>virtual?36:Math.max(0,...sounds.map(s=>s.buf.duration))
const filling=()=>Boolean($('fillSong').checked&&songLength())
const songMode=()=>filling()&&!limit
const lengthNow=()=>filling()?songLength():duration
const bodyTime=()=>songMode()?lanes[0].plan.at(sectionTime()).base:back?lo+hi-pos:pos
function updateSong(){
 $('fillSong').disabled=!songLength()
 $('clipHelp').hidden=filling()
 $('passNav').hidden=!filling()
 $('seek').max=lengthNow()

 $('songInfo').textContent=!songLength()?tr('Ladda en låt eller ZIP för att fylla hela låten.|Load a song or ZIP to enable full length.'):!filling()?tr('Aktivera för att upprepa bara rörelsen.|Enable to repeat just the movement.'):
 tr('Film |Video ')+(hi-lo).toFixed(2)+' s → '+tr('låt |song ')+songLength().toFixed(2)+tr(' s. Varje pass synkas mot sina egna anslag. Inspelning följer hela låten.| s. Each pass follows its own hits. Recording lasts the entire song.')
}
$('fillSong').onchange=()=>{
 stop();pos=0;back=false;pass=0
 if(filling()&&$('transport').value==='once')$('transport').value='bounce'
 buildTracks();bankUI();paint()
}
function skipPass(by){
 const plan=lanes[0].plan
 if(!filling()||!plan)return
 const i=plan.at(pos).index+by
 if(plan.parts[i])jump(plan.parts[i].start)
}
$('prevPass').onclick=()=>skipPass(-1)
$('nextPass').onclick=()=>skipPass(1)
function autoFill(){
 $('fillSong').checked=songLength()>0
 if(filling()&&$('transport').value==='once')$('transport').value='bounce'
}
const range=()=>!filling()&&!limit&&$('transport').value!=='once'
function bounds(){
 $('bounds').value=lo.toFixed(2)+' – '+hi.toFixed(2)+' s'
 $('span').style.marginLeft=lo*100/duration+'%'
 $('span').style.width=(hi-lo)*100/duration+'%'
}
function trim(side){
 const mark=bodyTime()
 stop();back=false;pass=0
 if(side===0){lo=0;hi=duration}
 if(side===1)lo=Math.max(0,Math.min(mark,hi-.2))
 if(side===2)hi=Math.min(duration,Math.max(mark,lo+.2))
 if(side&&$('transport').value==='once')$('transport').value='loop'
 if(filling())pos=0
 bounds();sync();paint()
}
$('markIn').onclick=()=>trim(1)
$('markOut').onclick=()=>trim(2)
$('whole').onclick=()=>trim(0)
$('transport').onchange=()=>{
 stop();pass=0;back=false
 if(filling()&&$('transport').value==='once'){$('fillSong').checked=false;pos=0}
 buildTracks();bankUI();paint()
}
function train(j){
 const l=lanes[j]
 l.families=Learning.learn(frames,j,bank[j],l.tolerance)
 if(!l.families.some(group=>group.some(x=>x.index===l.pick)))l.pick=l.families[0]?.[0].index??0
 l.family=l.families.find(group=>group.some(x=>x.index===l.pick))||[]
 if(l.family.length<2)l.learn=false
}
function familyUI(){
 const l=lanes[active],families=l.families
 l.family=families.find(g=>g.some(x=>x.index===l.pick))||[]
 const group=l.family
 if(group.length<2)l.learn=false
 $('learnt').textContent=tr(names[active])+' · '+families.length+tr(' grupper| families')
 $('family').replaceChildren(...families.map((g,i)=>new Option(tr('Grupp |Family ')+(i+1)+' · '+g.length+tr(' exempel| samples')+' · '+tr(labels[g[0].e.kind]))))
 $('family').selectedIndex=families.indexOf(group)
 $('members').replaceChildren()
 for(const x of group){
  const button=document.createElement('button')
  button.textContent=x.e.time.toFixed(2)+' s'
  button.setAttribute('aria-pressed',String(x.index===l.pick))
  button.onclick=()=>{l.pick=x.index;bankUI();sync();jump(filling()?Math.max(0,x.e.time-lo):x.e.time)}
  $('members').append(button)
 }
 $('strict').value=l.tolerance;$('strictValue').value=l.tolerance+'%'
 $('variation').value=l.variation;$('varValue').value=l.variation+'%'
 $('learn').disabled=$('shuffle').disabled=group.length<2
 $('learn').classList.toggle('primary',l.learn)
 $('learn').textContent=tr(l.learn?'✓ Varierar · stäng av|✓ Varying · stop':'Variera på anslag|Vary on hits')
 $('learnHint').textContent=tr(group.length<2?'Behöver minst två exempel. Öka toleransen eller välj en annan grupp.|Needs two examples. Raise tolerance or choose another family.':!l.hits.length?'Inga anslag i intervallet. Välj ett annat spår.|No hits in range. Choose another track.':'0 % spelar gruppens medelrörelse. Ny tagning väljer en ny blandning.|0% plays the average movement. New take changes the blend.')
 const b=$('paths').getContext('2d')
 b.fillStyle='#07101a';b.fillRect(0,0,780,200)
 if(!group.length)return
 const ys=group.map(x=>x.path.map(p=>p[1])),flat=ys.flat()
 const min=Math.min(...flat),scale=166/Math.max(.001,Math.max(...flat)-min)
 b.fillStyle='#314556';b.fillRect(389,0,2,200)
 const line=(y,width,color)=>{
  b.lineWidth=width;b.strokeStyle=color;b.beginPath()
  y.forEach((v,k)=>b.lineTo(15+750*k/16,17+(v-min)*scale));b.stroke()
 }
 ys.forEach((y,i)=>line(y,group[i].index===l.pick?8:3,colors[active]+(group[i].index===l.pick?'ff':'77')))
 line(ys[0].map((_,k)=>ys.reduce((s,y)=>s+y[k],0)/ys.length),3,'#ffffff')
}
$('family').onchange=e=>{
 const l=lanes[active];l.pick=l.families[e.target.selectedIndex][0].index
 bankUI();sync();paint()
}
$('strict').oninput=e=>{lanes[active].tolerance=+e.target.value;train(active);bankUI();sync();paint()}
$('variation').oninput=e=>{lanes[active].variation=+e.target.value;$('varValue').value=e.target.value+'%';paint()}
function toggleLearn(shuffle){
 const l=lanes[active]
 l.learn=shuffle||!l.learn;l.repeat=false;raw=false
 if(shuffle)l.seed++
 if(l.learn&&!+l.slider.value)l.slider.value=100
 bankUI();sync();paint()
}
$('learn').onclick=()=>toggleLearn(false)
$('shuffle').onclick=()=>toggleLearn(true)
function vary(p,base,l,j){
 const hits=l.hits
 if(!hits.length)return
 let idx=hits.findIndex(t=>t>=pos)
 if(idx<0)idx=hits.length-1
 else if(idx&&pos-hits[idx-1]<hits[idx]-pos)idx--
 const event=bank[j][l.pick]
 const [tm,weight]=M.repeat(pos,event,hits)
 if(!weight)return
 let q
 if(l.learn){
  const phase=(tm-event.time)/Math.max(.001,tm<event.time?event.time-event.start:event.end-event.time)
  const section=songMode()&&l.plan.at(pos).section
  const localHit=section?idx-hits.findIndex(t=>t>=section.start):idx
  q=Learning.synth(l.family,phase,localHit,l.seed,l.variation/100,l.energy[idx]??.5,base,j)
 }else q=M.pose(frames,bodyTime(),lanes.map((_,k)=>k===j?tm:bodyTime()))
 for(const i of M.groups[j].slice(1))p[i]=base[i].map((x,k)=>x+(q[i][k]-x)*weight*l.slider.value/100)
}

const img=new Image()
let figure=null,demoPhoto=null
const twinChanged=TwinUI($,tr,()=>figure,()=>{
 const prior={pos,back,pass,partIndex},data=[]
 try{
  const until=Math.min(lengthNow(),pos+6)
  for(let i=0;i<180&&prior.pos+i/30<until-.000001;i++){
   pos=prior.pos+i/30
   const frame=paint('twin')
   if(!frame)break
   data.push(frame)
  }
  return data
 }finally{({pos,back,pass,partIndex}=prior);paint()}
},()=>{if(busy||exporting||recorder?.state==='recording')return false;stop();return true},()=>{
 const snapshot=sections
 return {rows:sections,duration:songMode()?songLength():0,active:partIndex,
  async render(cuts,lengths){
   const prior={pos,back,pass,partIndex,raw}
   try{
    raw=false
    const voices=new Set(sections.map(r=>tracks[r.faceTracks?.[0]??r.voice??-1]).filter(x=>x?.buf))
    await Promise.all([...voices].map(t=>LipSync.start(t)))
    if(snapshot!==sections||raf)throw Error('changed')
    for(const cut of cuts){
     cut.frames=[]
     for(let i=0;i<cut.count;i++){
      pos=(cut.tick+i)/30
      const {frame,jaw}=paint('neural')
      cut.frames.push(Session317.compact(Twin.convert(Doll.pose(...frame,lengths)),jaw))
     }
    }
   }finally{({pos,back,pass,partIndex,raw}=prior);paint()}
  }}
})
const refreshFace=Session317.faceUI($,tr,()=>figure,f=>{setFigure(f);$('face317').onclick()})
refreshFace()
$('face317').onclick=()=>{
 const r=sections[partIndex]
 if(!r){$('markStatus').textContent=tr('Öppna en låt eller sektionsdemon först.|Open a song or the sections demo first.');return}
 if(figure&&!figure.model)r.scene='portrait'
 else Object.assign(r,{scene:'doll',look:'avatar',headZoom:4})
 r.faceTracks??=Scenes.preset(tracks)
 raw=false;sync();paint()
 $('sceneBox').scrollIntoView?.({block:'center'})
}
$('jumpFace').onclick=()=>{
 $('twin').open=true;$('nodeFace').onclick();$('markOpen').onclick()
 $('paneFace').scrollIntoView?.({block:'center'})
}
$('facePower').oninput=e=>{
 const r=sections[partIndex]
 if(!r)return
 r.strength=+e.target.value;$('faceAmount').textContent=r.strength+'%'
 $('sceneStrength').value=r.strength;$('sceneStrengthVal').value=r.strength+'%';paint()
}
$('goRack').onclick=()=>{
 if($('faceRack').hidden)$('face317').onclick()
 $('faceRack').scrollIntoView?.({block:'center'})
}
$('oddFace').onclick=()=>{
 const r=sections[partIndex]
 if(!r){$('face317').onclick();return}
 const sources=Scenes.preset(tracks)
 Object.assign(r,{scene:figure&&!figure.model?'portrait':'doll',look:'avatar',move:'lock',mood:'curious',
  moodDepth:73,moodRoutes:null,headZoom:4,strength:115,faceTracks:{...sources,0:r.voice??sources[0],5:0,6:1},
  faceCadence:{2:'odd',4:'even',5:'third',6:'fourth'}})
 raw=false;sync();paint()
 $('stage').scrollIntoView?.({block:'center'})
 if(!raf)$('play').onclick()
}
const resetAngles=Angles.init($,tr,()=>figure,(f,auto=false)=>{
 if(busy||exporting||photoJob)throw Error('busy')
 const view=$('view').value
 setFigure(f)
 if(auto||f.model&&sections[partIndex]?.scene!=='portrait')useAvatar()
 else{$('view').value=view;paint()}
},file=>{if(!busy&&!exporting)openFigure(file)})
img.onload=()=>{
 demoPhoto=photoRig(img);if(!figure)photo=demoPhoto
 const rest=readBody(dancerData.joints).coords.map(([x,y])=>[x*360,y*480])
 const bytes=new Uint8Array(360*480)
 for(let i=0;i<dancerData.runs.length;i+=2)bytes.fill(255,dancerData.runs[i],dancerData.runs[i+1])
 const model=Avatar.build(rest,{width:360,height:480,bytes},360,480)
 scenes.setDemo({src:img,x:405,y:74,w:234,h:312,model})
 if(frames)paint()
};img.src='assets/images/dancer.webp'
function hideFit(){
 $('fitPanel').hidden=true;$('fitApply').onclick=null
 const c=$('fitCanvas')
 c.onpointerdown=c.onpointermove=c.onpointerup=c.onpointercancel=c.onlostpointercapture=null
 c.width=c.height=1
}
$('fitCancel').onclick=hideFit
$('figureFit').onclick=()=>{
 if(!figure?.src)return
 const apply=Avatar.editor($('fitCanvas'),figure)
 $('fitPanel').hidden=false
 $('fitPanel').scrollIntoView?.({block:'center'})
 $('fitApply').onclick=()=>{
  try{const result=apply();setFigure(result);useAvatar()}
  catch{$('figureStatus').textContent=tr('Flytta isär lederna och försök igen.|Separate the joints and retry.')}
 }
}
function useAvatar(){
 if(photoJob){if(photoJob.partial)finishFigure(photoJob,{...photoJob.partial,forceRig:true});return}
 if(figure&&!figure.model){
  if(!figure.src)return
  try{setFigure(Avatar.fitImage(figure,Avatar.template(figure.src.width,figure.src.height)))}
  catch{$('figureFit').onclick();return}
 }
 $('view').value='avatar';raw=false
 const row=sections[partIndex]
 if(row){row.scene='doll';row.look='avatar';raw=false;sync()}

 $('figureStatus').textContent=tr(!figure?'3D · demodansare|3D · demo dancer':figure.manual?'3D · mall. Välj Passa in leder om punkterna hamnar fel.|3D · template. Use Fit joints to align the figure.':'3D · din silhuett. Dra i sidled för att vrida.|3D · your silhouette. Drag horizontally to turn.')
 if(figure&&!figure.anchors)$('figureStatus').textContent+=tr(' · Neural Engine → ② Ansikte → Markera ögon och mun| · Neural Engine → ② Face → Mark eyes and mouth')
 paint()
}
$('figure3D').onclick=useAvatar
function setFigure(f){
 hideFit()
 if(f?.redrawFor)f.draw=f.redrawFor(f)
 $('jumpFace').hidden=!f?.src
 $('figureFit').hidden=!f?.src
 figure=f;refreshFace();twinChanged();resetAngles();scenes.setFigure(f);photo=f?f.draw:demoPhoto
 $('figureReset').hidden=!f
 if(f){
  $('view').value='photo'
  if(sections[partIndex]&&!['','photo','portrait','doll'].includes(sections[partIndex].scene||'')){
   $('figureStatus').scrollIntoView?.({block:'nearest'})
  }
 }
 Flow.setPhoto(f)
 if(graphData)graph?.(graphData,partIndex);director.refresh()
 paint()
}
let photoJob=null
function finishFigure(job,f){
 if(!job||job!==photoJob)return
 photoJob=null;job.controller.abort()
 $('figure3D').disabled=busy;$('figureActions').hidden=true
 const status=$('figureStatus')
 if(!f){status.textContent=tr('Bildimport avbruten.|Image import cancelled.');return}
 const prior=figure,view=$('view').value
 try{
  setFigure(f)
  const scene=sections[partIndex]?.scene
  const portrait=f.anchors&&!(2*f.anchors[15]*f.w/f.h<.26)
  if(f.src&&(f.forceRig||(!f.stillOnly&&(!scene||scene==='photo'||scene==='doll')&&(f.model||(!f.draw&&!portrait))))){
   useAvatar()
   return
  }
  const kind=f.draw?(f.anchors?'Dansare + ansikte|Dancer + face':'Dansare utan ansiktsstyrning|Dancer without face controls'):f.anchors?'Porträtt · ingen helkropp hittades|Portrait · no full body detected':'Stillbild|Still image'
  const warning=f.issue==='timeout'?' · Analysen tog för lång tid.| · Analysis timed out.':f.issue?' · Analysen blev ofullständig. Kontrollera nätet.| · Analysis incomplete. Check your connection.':''
  status.textContent=job.name+' · '+tr(kind)+tr(warning)+tr(' · Välj Dansare eller Porträtt. Bilden sparas inte.| · Select Dancer or Portrait. Image not saved.')
 }catch{
  $('view').value=view
  status.textContent=tr('Bilden kunde inte visas. Prova JPG eller PNG.|Cannot show image. Try JPEG or PNG.')
  setFigure(prior)
 }
}
$('figureCancel').onclick=()=>finishFigure(photoJob)
$('figureUse').onclick=()=>{if(photoJob?.partial)finishFigure(photoJob,{...photoJob.partial,stillOnly:!photoJob.partial.draw})}
$('figureReset').onclick=()=>{finishFigure(photoJob);setFigure(null);$('figureStatus').textContent=tr('Demodansaren är tillbaka.|Demo dancer restored.')}
async function openFigure(file){
 finishFigure(photoJob)
 const job=photoJob={controller:new AbortController(),name:file.name}
 const status=$('figureStatus')
 $('figure3D').disabled=true;$('figureActions').hidden=false;$('figureUse').hidden=true
 status.textContent=tr('Öppnar bilden …|Opening image …')
 function progress(stage,partial){
  if(photoJob!==job)return
  job.partial=partial
  $('figure3D').disabled=busy
  $('figureUse').hidden=false
  $('figureUse').textContent=tr(partial.draw?'Använd kroppen nu|Use body now':'Visa stillbild nu|Use still now')
  status.textContent=tr({
   body:'1/3 · Söker kroppen …|1/3 · Finding the body …',
   layers:'2/3 · Delar upp bilden …|2/3 · Separating layers …',
   face:'3/3 · Söker ansiktet …|3/3 · Finding the face …'
  }[stage])
 }
 try{
  const f=await Figure.load(file,{signal:job.controller.signal,progress})
  finishFigure(job,f)
 }catch(error){
  if(photoJob!==job)return
  finishFigure(job)
  status.textContent=tr(error.message==='timeout'?'Bilden tog för lång tid att öppna. Prova JPG eller PNG.|Opening timed out. Try JPEG or PNG.':'Kunde inte läsa bilden. Prova JPG eller PNG.|Cannot open image. Try JPEG or PNG.')
 }
}
const slots=[1,2,0,0,3]
let logic=[],resetLogic=true,estimate=null
function grid(){
 return $('gridLock').checked?{bpm:Math.max(40,Math.min(220,+$('bpm').value||120)),origin:Math.max(0,+$('gridStart').value||0)}:null
}
const strip=Array.from({length:8},(_,i)=>{const s=document.createElement('span');s.textContent=String(i+1);return s})
$('pulseStrip').replaceChildren(...strip)
function showGrid(){
 const clock=tracks[0]?.grid
 $('pulseStrip').hidden=!clock
 if(clock){
  const n=Math.floor((pos-clock.origin)*clock.bpm/60+1e-6)
  strip.forEach((s,i)=>s.classList.toggle('now',i===(n%8+8)%8))
 }
}
function useEstimate(value){
 estimate=value
 $('gridAuto').disabled=!value
 $('gridLock').checked=!!value
 $('gridStart').value=value?.origin??0
 $('bpm').value=value?.bpm??120
}
function gridInfo(){
 $('gridNote').textContent=estimate?tr('Uppskattning · |Estimate · ')+estimate.bpm+' BPM · '+estimate.origin+' s'+(estimate.uncertain?tr(' · Kontrollera ettan| · Check downbeat'):''):
 tr('Ingen säker puls. Ställ BPM och ettan manuellt.|No reliable pulse. Set BPM and downbeat manually.')
}
$('gridHere').onclick=()=>{$('gridStart').value=+pos.toFixed(3);$('gridLock').checked=true;buildTracks();paint()}
$('gridAuto').onclick=()=>{useEstimate(estimate);buildTracks();paint()}
$('gridLock').onchange=()=>{buildTracks();paint()}
$('gridStart').onchange=()=>{$('gridLock').checked=true;buildTracks();paint()}
function logicInput(){
 return {a:$('logicA').selectedIndex,b:$('logicB').selectedIndex,op:$('logicOp').value||'XOR',ms:+($('logicWindow').value??50)}
}
function mixLogic({a,b,op,ms}){
 const x=tracks[a],y=tracks[b]
 if(!x||!y)return null
 const title=(s,i)=>s.logic?'#'+(i+1):s.name
 return {...Flow.combine(x,y,op,ms),logic:true,name:title(x,a)+' '+op+' '+title(y,b)+' · '+ms+' ms'}
}
function previewLogic(){
 const d=logicInput(),out=mixLogic(d)
 $('logicMs').textContent=d.ms+' ms'
 $('logicPreview').textContent=out?tracks[d.a].hits.length+' '+d.op+' '+tracks[d.b].hits.length+' → '+out.hits.length+tr(' anslag| hits'):''
}
function logicUI(){
 for(const [id,re,fallback] of [['logicA',/kick|bastrumma/i,0],['logicB',/snare|virvel/i,1]]){
  const el=$(id),last=el.selectedIndex,found=tracks.findIndex(x=>re.test(x.name))
  el.replaceChildren(...tracks.map((x,i)=>new Option((i+1)+' · '+x.name,String(i))))
  el.selectedIndex=!resetLogic&&tracks[last]?last:found>=0?found:fallback
  el.onchange=previewLogic
 }
 resetLogic=false
 $('logicOp').onchange=$('logicWindow').oninput=previewLogic
 $('logicAdd').onclick=()=>{
  const d=logicInput()
  if(!mixLogic(d))return
  logic.push(d);buildTracks();bankUI();paint()
  $('logicPreview').textContent=tr('Tillagt · |Added · ')+tracks.length+' · '+tracks.at(-1).name+' ('+tracks.at(-1).hits.length+')'
 }
 previewLogic()
}
function buildTracks(choice){
 const clock=grid();gridInfo()
 const step=60/Math.min(220,Math.max(40,+$('bpm').value||120))
 tracks=['Puls · 1/4|Pulse · 1/4','Mellanslag|Offbeat','Puls · 1/8|Pulse · 1/8','Puls · 1/2|Pulse · 1/2'].map((name,i)=>{
  const hits=[]
  const period=step*[1,1,.5,2][i],anchor=(clock?.origin||0)+(i===1?step/2:0)
  for(let k=Math.ceil(-anchor/period-1e-8);k*period+anchor<lengthNow();k++)hits.push(Math.max(0,k*period+anchor))
  return {name:tr(name),hits}
 }).concat(sounds)
 for(const d of logic){
  const out=mixLogic(d)
  if(out)tracks.push(out)
 }
 tracks[0].grid=clock;logicUI()
 lanes.forEach((lane,i)=>{
  const ix=choice?.[i]??lane.select.selectedIndex
  lane.select.replaceChildren(...tracks.map(a=>new Option(a.name)))
  lane.select.selectedIndex=tracks[ix]?ix:slots[i]
 })
 sync()
}
function sync(){
 graphData=null;updateSong();renderForm()
 lanes.forEach((lane,i)=>{
  const a=tracks[lane.select.selectedIndex],percent=+lane.slider.value
  lane.hits=Flow.filterHits(a.hits.filter(t=>t<lengthNow()&&(!range()||t>=lo&&t<hi)),lane.cadence,filling()?sections:[],tracks[0].grid)
  lane.energy=lane.hits.map(t=>a.energy?.get(t)??.5)
  if(filling()){
   const args=[$('transport').value==='bounce',bank[i].map(e=>e.time),lane.hits,percent/100]
   lane.plan=usingForm()?Sections.arrange(Song,clips,...args):Song.plan(lo,hi,songLength(),...args)
   lane.info.textContent=percent+'% · '+(lane.learn||lane.repeat?'↻ '+lane.hits.length:lane.plan.matched+'/'+lane.plan.total)
   return
  }
  lane.reverse=M.clock(bank[i].map(e=>e.time),lane.hits.map(x=>lo+hi-x).reverse(),duration,percent/100)
  lane.map=M.clock(bank[i].map(e=>e.time),lane.hits,duration,percent/100)
  lane.info.textContent=percent+'% · '+(lane.learn?'≈ '+lane.hits.length:lane.repeat?'↻ '+lane.hits.length:lane.map.pairs.length+'/'+bank[i].length)
 })
 routeSong()
}
function bankUI(){
 familyUI()
 lanes.forEach((l,j)=>{
  Flow.steps(l.dots,l.cadence,tr,value=>{l.rhythm.value=value;l.cadence=value;active=j;sync();bankUI();paint()})
  Flow.options(l.rhythm,tr,l.cadence)
  l.rhythm.setAttribute('aria-label',tr(names[j])+tr(' · Anslag| · Hits'))
  l.button.textContent=(l.learn?'≈ ':l.repeat?'↻ ':'')+tr(names[j])
  l.button.classList.toggle('active',active===j)
  l.slider.setAttribute('aria-label',tr(names[j])+' · Sync');l.select.setAttribute('aria-label',tr(names[j]))
 })
 const lane=lanes[active],list=bank[active]
 $('bank').textContent=tr(names[active])+' · '+list.length+' '+tr('gester|gestures')
 $('gesture').replaceChildren(...list.map((e,j)=>new Option((j+1)+' · '+tr(labels[e.kind])+' · '+e.time.toFixed(2)+' s')))
 $('gesture').selectedIndex=lane.pick
 $('repeat').disabled=$('listen').disabled=!list.length
 $('repeat').textContent=tr(lane.repeat?'Sluta upprepa|Stop repeating':'Upprepa på anslag|Repeat on hits')
 $('repeat').classList.toggle('primary',lane.repeat)
}
// One video surface and one transport keep playing through layout changes.
const landscape=globalThis.matchMedia?.('(orientation:landscape) and (max-height:600px)')
let pinChoice=null,pinned=false
try{const saved=localStorage.getItem('canvas.pin');if(saved==='yes'||saved==='no')pinChoice=saved==='yes'}catch{}
function pinLayout(){
 pinned=pinChoice??!!landscape?.matches
 document.documentElement.classList?.toggle('pinned',pinned)
 for(const button of [$('pin'),$('pinGraph')]){
  button.textContent=tr(pinned?'Lossa video|Unpin video':'Fäst video|Pin video')
  button.setAttribute('aria-pressed',String(pinned))
 }
}
$('pin').onclick=$('pinGraph').onclick=e=>{
 pinChoice=!pinned
 try{localStorage.setItem('canvas.pin',pinChoice?'yes':'no')}catch{}
 pinLayout()
 const focus=(e?.currentTarget===$('pinGraph')||pinned&&songMode())?'canvas':pinned?'lanes':'player'
 $(focus)?.scrollIntoView?.({block:'start'})
 if(typeof window!=='undefined'&&window.dispatchEvent)window.dispatchEvent(new Event('resize'))
}
landscape?.addEventListener?.('change',pinLayout)
const elastic=ElasticUI.mount($,tr,()=>{
 if(busy||exporting||recorder?.state==='recording')return false
 stop();return true
},(file,map)=>{
 const index=map.start==null?partIndex:sections.findIndex(r=>Math.abs(r.start-map.start)<.015)
 const row=sections[index]
 if(!songMode()||!row)throw Error(map.start==null?'section':'length')
 const offset=map.trimIn||0
 if(map.end!=null&&Math.abs((clips[index].end-row.start)-(map.end-map.start))>.15)throw Error('length')
 if(!confirm(tr('Använd den återställda filmen här? |Use the restored clip here? ')+title(row)+' · '+row.start.toFixed(2)+' s'))return false
 stop();scenes.restore(file,row,offset);jump(row.start)
 $('canvas').scrollIntoView?.({block:'start'});return true
})
let klingJobs=[],klingBlobs=[],takeURLs=[],takeTexts=[]
const prompts=jobs=>new Blob([jobs.map(j=>j.file+(j.target?' + '+j.target:'')+'\n'+j.prompt).join('\n\n')],{type:'text/plain;charset=utf-8'})
$('promptFile').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(prompts(klingJobs));link.download='Kling.txt';link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
function listTakes(){
 $('promptFile').hidden=klingJobs.length<2
 takeURLs.forEach(u=>URL.revokeObjectURL?.(u));takeURLs=[];takeTexts=[]
 const list=$('takeList');list.replaceChildren()
 if(!klingJobs.length||klingJobs.length===1&&klingJobs[0].from==null)return
 const add=(parent,tag,text='')=>{
  const el=document.createElement(tag);el.textContent=text;parent.append(el);return el
 }
 klingJobs.forEach((job,i)=>{
  const card=add(list,'article'),blob=klingBlobs[i]
  add(card,'b',(i+1)+' · '+job.file)
  const span=job.to-job.from
  add(card,'small',job.from.toFixed(3)+' – '+job.to.toFixed(3)+' s · '+tr('Trimma |Trim ')+Math.round(job.trimIn*1000)+' / '+Math.round(job.trimOut*1000)+' ms')
  if(span<3||span>30)add(card,'small',tr('Kontrollera längden i Kling.|Check duration in Kling.'))
  const buttons=add(card,'div');buttons.className='row'
  if(job.targetBlob){
   const a=add(buttons,'a',tr('Spara JPG|Save JPG'));a.className='btn';a.download=job.target
   a.href=URL.createObjectURL(job.targetBlob);takeURLs[klingJobs.length+i]=a.href
   const img=add(a,'img');img.src=a.href;img.width=54;img.alt=job.target
  }
  const details=add(card,'details');details.open=true
  add(details,'summary',tr('Visa prompt|Show prompt'))
  takeTexts[i]=add(details,'p',job.prompt)
  function url(){return takeURLs[i]??=URL.createObjectURL(blob)}
  const preview=add(buttons,'button',tr('Visa|View'))
  let video
  preview.onclick=()=>{
   if(!video){
    video=add(card,'video');video.controls=true;video.playsInline=true;video.muted=true;video.src=url()
   }else video.hidden=!video.hidden
   if(video.hidden)video.pause()
   else video.play()?.catch(()=>{})
  }
  const save=add(buttons,'a',tr('Spara|Save'));save.className='btn';save.download=job.file;save.href='#'
  save.onclick=async e=>{
   save.href=url()
   if(typeof File==='undefined'||!navigator.share)return
   const file=new File([blob],job.file,{type:blob.type.split(';')[0]})
   if(navigator.canShare&&!navigator.canShare({files:[file]}))return
   e.preventDefault()
   if(await shareRecording(navigator,file)==='fallback'){
    save.onclick=null;save.textContent=tr('Hämta fil ↓|Download file ↓')
   }
  }
  const pick=()=>{$('klingClip').value=String(i);selectPrompt()}
  add(buttons,'button',tr('Redigera|Edit')).onclick=()=>{pick();$('klingPrompt').focus()}
  const copy=add(buttons,'button',tr('Kopiera prompt|Copy prompt'))
  copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(job.prompt);copy.textContent=tr('Kopierad ✓|Copied ✓')}
   catch{pick();$('klingPrompt').focus();$('klingPrompt').select()}
  }
 })
}

function showInstructions(jobs,blobs){
 klingBlobs=blobs
 klingJobs=jobs;listTakes()
 $('klingClip').replaceChildren(...jobs.map((j,i)=>new Option(j.file,i)))
 $('klingClip').value='0'
 $('klingClip').hidden=jobs.length===1
 $('sendKling').hidden=false
 selectPrompt()
}
function selectPrompt(){
 const j=klingJobs[+$('klingClip').value]
 if(!j)return
 elastic.offer(klingBlobs[+$('klingClip').value],j)
 $('klingPrompt').value=j.prompt
 $('klingTiming').textContent=j.file+(j.from==null?'':' · '+j.from.toFixed(3)+'–'+j.to.toFixed(3)+' s · '+tr('Trimma |Trim ')+Math.round(j.trimIn*1000)+' / '+Math.round(j.trimOut*1000)+' ms')
 $('klingStatus').textContent=''
}
$('klingClip').onchange=selectPrompt
$('klingPrompt').oninput=()=>{const i=+$('klingClip').value;klingJobs[i].prompt=$('klingPrompt').value;if(takeTexts[i])takeTexts[i].textContent=klingJobs[i].prompt;$('klingStatus').textContent=''}
$('klingCopy').onclick=async()=>{
 const input=$('klingPrompt')
 try{
  await navigator.clipboard.writeText(input.value)
  $('klingStatus').textContent=tr('Kopierad|Copied')
 }catch{
  input.focus();input.select()
  $('klingStatus').textContent=tr('Välj Kopiera i textmenyn.|Choose Copy in the text menu.')
 }
}
function language(){
 pinLayout();selectPrompt();elastic.refresh()
 document.documentElement.lang=en?'en':'sv'
 $('lang').textContent=en?'SV':'EN'
 document.querySelectorAll('[data-t]').forEach(x=>x.textContent=tr(x.dataset.t))
 if(raf)$('previewCue').textContent=tr('⏸ Pausa|⏸ Pause')
 buildTracks();bankUI();paint()
}
function init(data,ratio,film){
 stop();frames=data;duration=frames.at(-1)[0];aspect=ratio;original=film;bank=M.library(frames);active=0
 $('seek').max=duration;pos=0;raw=false
 $('view').options[2].disabled=!original
 $('view').value='photo'
 lo=0;hi=duration;pass=0;back=false;$('transport').value='once';autoFill();bounds()
 lanes.forEach((l,j)=>{
  Object.assign(l,{repeat:false,pick:0,cadence:'all',variation:75,tolerance:50,learn:false,seed:1})
  l.slider.value=85;train(j);l.pick=l.families[0]?.[0].index??0
 })
 if(!film&&!virtual&&!sounds.length)lanes[0].learn=lanes[0].family.length>1
 buildTracks();bankUI();paint()
}
function charts(current){
 current.forEach(({chart,hits,map,repeat,learn,slider},i)=>{
  repeat=repeat||learn
  const b=chart.getContext('2d'),x=t=>t*840/duration
  b.fillStyle='#061320';b.fillRect(0,0,840,70)
  if(filling()){
   const state=current[i].plan.at(pos),{part}=state
   const xx=t=>t*840/part.size
   b.fillStyle='#c9d6e8'
   for(const t of part.hits)b.fillRect(xx(t),5,2,60)
   b.fillStyle=colors[i]
   for(const t of part.events){
    b.fillRect(xx(t)-2,7,5,14)
    const dest=part.map.pairs.find(p=>p[1]===t)?.[0]??t
    if(!repeat||raw||!+slider.value){b.beginPath();b.arc(xx(raw?t:dest),43,7,0,7);b.fill()}
   }
   if(repeat&&!raw&&+slider.value)for(const t of part.hits)b.fillRect(xx(t)-6,36,12,14)
   b.fillStyle='#fff';b.fillRect(xx(state.offset)-2,0,4,70)
   return
  }
  if(range()){b.fillStyle='#173e42';b.fillRect(x(lo),0,x(hi)-x(lo),70)}
  b.fillStyle='#c9d6e8'
  for(const t of hits)b.fillRect(x(t),5,2,60)
  b.fillStyle=colors[i]
  for(const e of bank[i]){
   b.globalAlpha=.35;b.fillRect(x(e.time)-3,7,6,13);b.globalAlpha=1
   const dest=map.pairs.find(p=>p[1]===e.time)?.[0]??e.time
   if(!repeat||raw||!+slider.value){b.beginPath();b.arc(x(raw?e.time:dest),43,7,0,7);b.fill()}
  }
  if(repeat&&!raw&&+slider.value)for(const t of hits)b.fillRect(x(t)-6,36,12,14)
  if(back){b.fillStyle='#ffae73';b.fillRect(x(lo+hi-pos)-3,0,6,70)}
  b.fillStyle='#fff';b.fillRect(x(pos)-2,0,4,70)
 })
}
function bones(g,p,ghost,scale,dx,dy){
 const point=i=>[p[i][0]*scale+dx,p[i][1]*scale+dy]
 g.lineCap='round';g.lineJoin='round'
 g.globalAlpha=ghost ? .37 : 1
 for(const [j,ids] of [...M.groups,[0,3,9,6,0],[13,14]].entries()){
  g.strokeStyle=ghost?'#ffffff':colors[j]||'#607888'
  g.lineWidth=ghost?3:12;g.beginPath()
  ids.forEach((id,k)=>k?g.lineTo(...point(id)):g.moveTo(...point(id)));g.stroke()
  if(j<5&&!ghost){g.fillStyle=colors[j];g.beginPath();g.arc(...point(ids.at(-1)),j===4?29:j===active?18:12,0,7);g.fill()}
 }
 g.globalAlpha=1
}
const buffers=[]
function buffer(i){
 const b=buffers[i]??=document.createElement('canvas')
 if(b.width!==canvas.width||b.height!==canvas.height){b.width=canvas.width;b.height=canvas.height}
 return b
}
function sectionTime(){
 if(!forced||forced.continuous)return pos
 const a=sections[forced.index].start,b=sections[forced.index+1]?.start??songLength(),span=b-a
 if(span<=0)return pos
 const u=((pos-a)%(2*span)+2*span)%(2*span)
 return Math.min(b-.00001,a+Math.min(u,2*span-u))
}
function paint(request){
 if(!request)lyTick()
 const sampling=request==='twin'||request==='neural'
 const song=songMode()?lanes[0].plan.at(sectionTime()):null
 if(song){
  if(sampling)partIndex=activeSection(pos)
  else showPart(forced&&!forced.continuous?forced.index:activeSection(pos))
  back=song.back;pass=song.index
  const total=lanes[0].plan.parts.length
  $('passLabel').value='Pass '+(pass+1)+' / '+total
  $('prevPass').disabled=!pass;$('nextPass').disabled=pass+1>=total
 }
 const body=bodyTime()
 const base=M.sample(frames,body)
 const current=song&&routed[partIndex]||lanes
 const clocks=current.map(l=>raw||limit||l.original||l.repeat||l.learn?body:song?l.plan.at(sectionTime()).time:(back?l.reverse:l.map)(body))
 let p=M.pose(frames,body,clocks)
 if(!raw&&!limit)current.forEach((l,j)=>{if(l.repeat||l.learn)vary(p,base,l,j)})
 if(!raw&&song?.section)Sections.vary(p,song.section,pos,+$('returnVar').value/100)
 const cue=!forced&&cueUI()
 if(cue){
  const first=clips[cue.index]
  const opening=M.sample(frames,first.from),follow=M.sample(frames,Math.min(first.to,first.from+.24))
  p=Anticipation.prepare(p,opening,follow,cue.progress)
 }
 const prepared=$('prepare').checked&&+$('lead').value>0&&cueSet().some(w=>w.end===song?.section?.start)
 if(!sampling){meter();showGrid()}
 // For pose views ease into the next sample window. The source film still cuts.
 const cut=!forced&&song?.section?.start
 if(!raw&&!prepared&&cut>0&&pos-cut<.16&&$('view').value!=='video'){
  const prior=M.sample(frames,lanes[0].plan.at(cut-.0001).base)
  const k=(pos-cut)/.16,w=k*k*(3-2*k)
  for(let i=0;i<p.length;i++)p[i]=p[i].map((x,j)=>prior[i][j]+w*(x-prior[i][j]))
 }
 if(song&&!raw)current.forEach((l,j)=>{if(l.original)for(const id of M.groups[j].slice(1))p[id]=base[id].slice()})
 const fx=forced?{index:forced.continuous?activeSection(pos):forced.index,mix:1}:song&&fxPlan.length?Transitions.at(fxPlan,pos):null
 const row=fx?sections[fx.index]:null
 const index=fx?.index
 if(request==='neural'){
  const r=sections[partIndex],i=r.faceTracks?.[0]??r.voice??-1
  const {m,yaw,twist,reach,lift}=scenes.movement(r,pos,p,monitor,tracks,r.start)
  const lip=r.lip!==false&&LipSync.shape(tracks[i]?.visemes,pos+(r.delay||0)/1000)
  const open=i===-2?0:lip?lip.open:Scenes.level(tracks[i],pos,monitor,tracks[0])
  return {frame:[m.p,yaw,twist,reach,lift],jaw:open*.31*(r.strength??85)/100}
 }
 if(sampling){
  const r=row?.scene?row:$('view').value==='avatar'?{start:0,scene:'doll'}:null
  if(r?.scene!=='doll')return null
  const {m,yaw,twist,reach,lift}=scenes.movement(r,pos,p,monitor,tracks,fx?fxPlan[index].at:0)
  return [m.p,yaw,twist,reach,lift]
 }
 if(fx&&fx.mix<1){
  const before=buffer(0),after=buffer(1)
  picture(before.getContext('2d'),sections[index-1],row,true,fxPlan[index-1].at)
  picture(after.getContext('2d'),row,sections[index-1],false,fxPlan[index].at)
  Transitions.composite(g,before,after,fx.type,fx.mix)
 }else picture(g,row,!forced&&row&&sections[index+1],false,forced?row.start:fx&&fxPlan[index].at)
 function picture(g,row,next,background,inPoint){
  const view=row?.scene||$('view').value,w=canvas.width,h=canvas.height,sz=Math.min(w/aspect,h),x=(w-aspect*sz)/2,y=(h-sz)/2
  g.fillStyle='#08141f';g.fillRect(0,0,w,h)
  const drawn=scenes.draw(g,w,h,row,next,pos,!!raf,p,monitor,tracks,background,inPoint,photo,forced)
  if(!background&&view!=='video'&&original&&!v.paused)v.pause()
  if(drawn===true){
   // The scene owns this frame, including recording and both previews.
  }else if(view==='video'&&original&&v.readyState>=2){
   if(!v.seeking&&Math.abs(v.currentTime-body)>(raf&&!back ? .12 : .025))v.currentTime=body
   const src=raw?v:warp(base,p)
   g.drawImage(src,x,y,sz*aspect,sz)
   if($('ghost').checked&&!raw)bones(g,base,true,sz,x,y)
  }else if((view==='photo'||Scenes.usesFile(row))&&photo){
   const rig=p.map(([a,b])=>[a-frames[0][1][14][0],b-frames[0][1][14][1]+.084])
   photo(g,w,h,Retarget.unpack(rig.flat()),null,drawn)
   if(!figure&&$('ghost').checked&&!raw&&!(drawn?.zoom>1)){
    const rest=readBody(dancerData.joints).coords.map(([a,b])=>[a*720,b*960])
    const ref=base.map(([a,b])=>[a-frames[0][1][14][0],b-frames[0][1][14][1]+.084])
    bones(g,Retarget.fit(rest,Retarget.unpack(ref.flat())),true,h/1200,60,167*h/1200)
   }
  }else{
   if($('ghost').checked&&!raw)bones(g,base,true,sz,x,y)
   bones(g,p,false,sz,x,y)
  }
 }
 if(!$('fxPanel').hidden)$('fxLive').getContext('2d').drawImage(canvas,0,0,192,256)
 if(recorder?.state==='recording')$('exportProgress').value=pos-(forced?.from||0)
 if(row&&fx.mix===1)Flow.thumbnail(row,canvas,!!raf)
 if(row)$('dirMonitor').getContext('2d').drawImage(canvas,0,0,216,288)
 if(row)$('sceneLive').getContext('2d').drawImage(canvas,0,0,156,208)
 charts(current);$('seek').value=pos
 $('time').value=song?pos.toFixed(2)+' / '+songLength().toFixed(2)+' s':(back?'← ':'')+body.toFixed(2)+' / '+duration.toFixed(2)+' s'
 $('pinAB').textContent=$('before').textContent=raw?'A · Original':'B · Sync';$('before').setAttribute('aria-pressed',String(raw))
 if($('mini').clientWidth){
  $('mini').getContext('2d').drawImage(canvas,0,0,240,320)
  $('miniAB').textContent=$('before').textContent
  $('miniTime').value=body.toFixed(2)+' s'
 }
 $('mode').textContent=(song?'Pass '+(pass+1)+(back?' ← ':' → ')+body.toFixed(2)+' s · ':back?tr('Ljud |Audio ')+pos.toFixed(2)+' s · ':'')+(limit?tr('Gest · original|Gesture · original'):tr(raw?'A · Original|A · Original':'B · Synkroniserad|B · Quantized'))+' · '+tr(sounds.length?'Egen mix|Your mix':'Tyst rutnät|Silent grid')
}
function stop(){
 sequence++;forced=null
 scenes.pause();webActive=false;output?.node.disconnect();output=null
 media.pause()
 cancelAnimationFrame(raf);raf=0;v.pause();limit=0
 for(const n of nodes){try{n.stop()}catch{}n.disconnect()}nodes=[]
 if(recorder?.state==='recording')recorder.stop()
 for(const b of [$('play'),$('miniPlay'),$('flowPlay')]){b.textContent='▶';b.setAttribute('aria-label',tr('Spela|Play'))}
 $('previewCue').textContent=tr('▶ Prova övergång|▶ Preview transition')

 $('record').disabled=false
 $('fxTry').textContent=tr('Prova övergång|Preview transition')
}
function jump(t){stop();pass=0;back=false;pos=Math.min(lengthNow(),Math.max(0,t));paint()}
function videoPlay(){
 if(!original||$('view').value!=='video'||songMode()&&sections[forced?.index??activeSection(pos)]?.scene)return
 v.currentTime=bodyTime();if(back)v.pause();else v.play().catch(()=>{})
}
async function run(record=false,until=0,previewEnd=0,job=null){
 if(busy)return job?.finish(null)
 if(failedImport&&!sounds.length){msg('ZIP saknar läsbart ljud. Välj en ny fil eller öppna demon igen.|No readable audio. Select another file or reopen the demo.');return}
 stop();limit=until;forced=job
 const ticket=sequence,mode=until?'once':$('transport').value,loop=!filling()&&mode!=='once'
 if(job){pos=job.from;pass=0;back=false;raw=false}
 else if(until){pass=0;back=false}
 else if(record||pos>=(loop?hi:lengthNow())-.005||loop&&pos<lo){pos=loop?lo:0;pass=0;back=false}
 const span=hi-lo,offset=loop?pos-lo+pass*span:pos
 let dest
 let native=false
 if(sounds.length){
  StudioMix.playback()
  if(!monitor?.peak)throw Error(tr('Tyst mix. Välj ett hörbart spår under Mix och anslag.|Silent mix. Enable a track under Mix and onsets.'))
  const canMedia=!loop&&!record&&pos<songLength()&&typeof media.play==='function'
  native=canMedia&&$('route').value==='media'
  if(!native){
   try{await resumeWeb()}catch(e){
    if(!canMedia)throw e
    native=true;$('route').value='media'
   }
  }
  if(ticket!==sequence)return job?.finish(null)
  if(native){
   try{
    loadMedia();media.currentTime=pos;media.muted=false
    await media.play()
    if(ticket!==sequence)return job?.finish(null)

   }catch(e){
    if(ticket!==sequence)return job?.finish(null)
    native=false;media.pause();$('route').value='web';await resumeWeb()
   }
  }
  if(ticket!==sequence)return job?.finish(null)
 }
 paint()
 if(job){
  await scenes.ready(sections[job.index])
  if(ticket!==sequence)return job.finish(null)
  paint()
  await scenes.ready(sections[job.index])
  if(ticket!==sequence)return job.finish(null)
  paint()
 }
 if(record){
  if(!canvas.captureStream||!window.MediaRecorder)throw Error(tr('Videoexport saknas i den här webbläsaren.|Video export unavailable in this browser.'))
  const s=canvas.captureStream(30)
  try{
   if(sounds.length){dest=ctx.createMediaStreamDestination();s.addTrack(dest.stream.getAudioTracks()[0])}
   const mimeType=['video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported?.(t))
   const chunks=[],r=recorder=new MediaRecorder(s,mimeType?{mimeType}:undefined)
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   r.onerror=()=>{stop();$('exportStatus').textContent=tr('Inspelningen avbröts.|Recording interrupted.')}
   r.onstop=()=>{
    s.getTracks().forEach(x=>x.stop())
    if(recorder!==r)return job?.finish(null)
    $('finish').hidden=$('exportProgress').hidden=true
    $('exportFocus').textContent=tr('Exportera video|Export video');$('record').hidden=false
    if(job)return job.finish(job.complete&&chunks.length?new Blob(chunks,{type:r.mimeType||chunks[0].type}):null)
    const a=$('download')
    if(!chunks.length){$('exportStatus').textContent=tr('Ingen film skapades. Försök igen.|Empty recording. Try again.');return}
    const type=r.mimeType||chunks[0].type
    const blob=new Blob(chunks,{type})
    a.clearPreview?.();if(outURL)URL.revokeObjectURL(outURL)
    a.href=outURL=URL.createObjectURL(blob);a.download='Canvas.'+(type.includes('mp4')?'mp4':'webm');a.hidden=false
    $('exportStatus').textContent=tr('Klar · |Ready · ')+a.download+' · '+(blob.size/1e6).toFixed(1)+' MB'
    offerRecording(a,blob,tr)
    const scene=sections.length&&sections.every(Scenes.facial)?'face':sections.length===1?sections[0].scene:'film'
    showInstructions([{file:a.download,scene,prompt:Cuts.prompt({scene})}],[blob])
   }
   $('sendKling').hidden=true
   r.start();$('exportFocus').textContent=tr('Visa export|View export');$('record').disabled=$('record').hidden=true
   $('finish').hidden=$('exportProgress').hidden=false
   $('exportProgress').max=job?job.to-job.from:lengthNow();$('exportProgress').value=0
   if(job)$('finish').textContent=tr('Avbryt|Cancel')
   $('exportStatus').textContent=(job?job.number+'/'+job.count+' · ':'')+tr('Exporterar i realtid …|Exporting in real time …')
   $('download').clearPreview?.();$('download').hidden=true
  }catch(e){s.getTracks().forEach(x=>x.stop());throw e}
 }
 const now=()=>native?media.currentTime:sounds.length?ctx.currentTime:performance.now()/1000
 if(sounds.length&&!native){
  const count=Math.max(monitor.samples.length,loop?Math.ceil(hi*monitor.rate):0)
  if(!liveMix||liveMix.length!==count){
   liveMix=ctx.createBuffer(1,count,monitor.rate)
   liveMix.getChannelData(0).set(monitor.samples)
  }
  const n=ctx.createBufferSource(),gain=ctx.createGain();n.buffer=liveMix;gain.gain.value=1
  if(loop){n.loop=true;n.loopStart=lo;n.loopEnd=hi}
  n.connect(gain);output=StudioMix.tap(ctx);webActive=true
  if(output){gain.connect(output.node);output.node.connect(ctx.destination)}
  else gain.connect(ctx.destination)
  if(dest)gain.connect(dest)
  const origin=now();start=origin-offset
  n.start(origin,pos);nodes.push(n)
 }else start=native?0:now()-offset
 $('fxTry').textContent=tr('Pausa|Pause')
 let lastClock=now(),lastChange=performance.now()
 for(const b of [$('play'),$('miniPlay'),$('flowPlay')]){b.textContent='⏸';b.setAttribute('aria-label',tr('Pausa|Pause'))}
 $('previewCue').textContent=tr('⏸ Pausa|⏸ Pause')
 videoPlay()
 function tick(){
  if(ticket!==sequence)return
  const clock=now(),elapsed=Math.max(0,clock-start)
  if(clock!==lastClock){lastClock=clock;lastChange=performance.now()}
  if(native&&media.ended){stop();pos=0;paint();return}
  if(sounds.length&&performance.now()-lastChange>2200){
   stop();msg('Ljudet startade inte. Välj Byt spelare och spela.|Audio stalled. Try Switch player and play.');return
  }
  if(job&&elapsed>=job.to){job.complete=true;stop();return}
  if(previewEnd&&elapsed>=previewEnd){stop();pos=previewEnd;paint();return}
  if(loop){
   if(record&&elapsed>=span*(mode==='bounce'?2:1)){stop();pass=0;back=false;pos=lo;paint();return}
   const state=Learning.transport(elapsed,lo,hi,mode),changed=state.pass!==pass
   pos=state.audio;back=state.back;pass=state.pass
   if(changed)videoPlay()
  }else{
   pos=elapsed
   if(pos>=(limit||lengthNow())){pos=limit&&!filling()?limit:0;stop();paint();return}
   if(songMode()){
    const s=lanes[0].plan.at(pos)
    if(pass!==s.index){back=s.back;pass=s.index;videoPlay()}
   }
  }
  raf=requestAnimationFrame(tick);paint()
 }
 tick()
}
function fail(e){stop();msg(tr('Kunde inte köra · |Could not run · ')+e.message)}
$('flowPlay').onclick=$('miniPlay').onclick=$('play').onclick=()=>raf?stop():run().catch(fail)
$('exportFocus').onclick=()=>{$('exportBox').scrollIntoView({block:'center'});if(!$('record').hidden&&!$('record').disabled)return $('record').onclick()}
$('finish').onclick=stop
$('pairTakes').onclick=$('setupPair').onclick=()=>{
 $('cutMode').value='all';$('takeMode').value='both'
 cutInfo();$('exportBox').scrollIntoView?.({block:'start'})
}
const cast={}
for(const slot of ['A','B','Reset'])$('cast'+slot).onclick=()=>{
 if(exporting)return
 if(slot==='Reset'){delete cast.A;delete cast.B;$('castBoth').checked=false}
 else if(!figure?.model){$('castState').textContent=tr('Ladda först en bild och välj Bild → 3D.|First load a photo and select Image → 3D.');return}
 else cast[slot]=figure
 $('castBoth').disabled=!cast.A||!cast.B||cast.A===cast.B
 if($('castBoth').disabled)$('castBoth').checked=false
 $('castState').textContent=['A','B'].map(k=>k+(cast[k]?' ✓':' —')).join(' · ')
 cutInfo()
}
let pairSource=null,pairSeq=0
function pairSettings(){
 return {source:pairSource,x:+$('pairX').value/1000,y:+$('pairY').value/1000,size:+$('pairSize').value/100}
}
function drawTarget(c,settings,z){
 const {source,x,y,size}=settings
 const r=Cuts.rect(source.width,source.height,c.width,c.height,z>1?Math.max(1.01,z*size):1,x,y)
 const ctx=c.getContext('2d')
 ctx.fillStyle='#141b20';ctx.fillRect(0,0,c.width,c.height)
 ctx.drawImage(source,r.x,r.y,r.w,r.h)
 return r
}
function pairPreview(){
 if(!pairSource)return
 const settings=pairSettings()
 drawTarget($('pairBody'),settings,1)
 const row=sections[partIndex]
 const zoom=['head','both'].includes($('takeMode').value)?+$('takeZoom').value:row?.headZoom>1?row.headZoom:5
 drawTarget($('pairFace'),settings,zoom)
}
$('pairBody').onclick=e=>{
 if(!pairSource)return
 const c=$('pairBody'),b=c.getBoundingClientRect(),r=drawTarget(c,pairSettings(),1)
 $('pairX').value=Math.round(1000*((e.clientX-b.left)*c.width/b.width-r.x)/r.w)
 $('pairY').value=Math.round(1000*((e.clientY-b.top)*c.height/b.height-r.y)/r.h)
 pairPreview()
}
for(const k of ['pairX','pairY','pairSize'])$(k).oninput=pairPreview
$('pairExtend').onchange=cutInfo
$('pairClear').onclick=()=>{
 pairSeq++;pairSource=null;$('pairPanel').hidden=true;$('pairMsg').textContent='';$('pairImage').value='';cutInfo()
}
$('pairImage').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 $('pairClear').onclick()
 const id=pairSeq,url=URL.createObjectURL(file)
 $('pairMsg').textContent=tr('Läser bild …|Reading image …')
 try{
  const img=new Image();img.src=url;await img.decode()
  if(id!==pairSeq)return
  const c=document.createElement('canvas'),s=Math.min(1,2048/Math.max(img.naturalWidth,img.naturalHeight))
  c.width=Math.max(1,Math.round(img.naturalWidth*s));c.height=Math.max(1,Math.round(img.naturalHeight*s))
  c.getContext('2d').drawImage(img,0,0,c.width,c.height)
  pairSource=c;$('pairMsg').textContent=file.name;$('pairPanel').hidden=false;cutInfo()
 }catch{if(id===pairSeq)$('pairMsg').textContent=tr('Kan inte läsa bilden. Prova JPG.|Cannot read image. Try JPEG.')}
 finally{URL.revokeObjectURL(url)}
}
async function pairFiles(jobs,entries,settings){
 const cache=new Map(),c=document.createElement('canvas')
 c.width=canvas.width;c.height=canvas.height
 for(const job of jobs){
  const z=Cuts.targetZoom(job)
  if(!cache.has(z)){
   drawTarget(c,settings,z)
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.95))
   if(!blob)throw Error(tr('Kunde inte skapa målbild.|Target image failed.'))
   cache.set(z,blob)
  }
  const base=job.file.replace(/\.[^.]+$/,'')
  job.target=base+'.jpg';job.promptFile=base+'.txt'
  Object.defineProperty(job,'targetBlob',{value:cache.get(z)})
  entries.push([job.target,job.targetBlob],[job.promptFile,new Blob([job.prompt],{type:'text/plain'})])
 }
}
function cutList(){
 if($('cutMode').value==='all'&&$('takeMode').value==='joined'){
  const jobs=Cuts.blocks(sections,songLength(),$('cutPre').value,$('cutPost').value,+$('cutCap').value)
  return Cuts.takes(jobs,'body',1,$('castBoth').checked)
 }
 const jobs=Cuts.plan(sections,songLength(),$('cutPre').value,$('cutPost').value,+$('cutCap').value)
 const parts=$('cutMode').value==='one'?jobs.filter(x=>x.index===partIndex):jobs
 if(pairSource&&$('pairExtend').checked)Cuts.extend(parts,songLength(),+$('cutCap').value)
 return Cuts.takes(parts,$('takeMode').value,$('takeZoom').value,$('castBoth').checked)
}
function cutInfo(){
 const mode=$('cutMode').value
 $('cutPanel').hidden=mode!=='one'&&mode!=='all'
 if($('cutPanel').hidden)return
 $('joinedBody').disabled=mode!=='all'
 if(mode!=='all'&&$('takeMode').value==='joined')$('takeMode').value='body'
 const joined=$('takeMode').value==='joined'
 $('joinedHelp').hidden=!joined
 const [pre,post]=['cutPre','cutPost'].map(k=>{
  const ms=Cuts.ms($(k).value)
  const label=ms+' ms · '+(ms/1000).toFixed(3).replace('.',en?'.':',')+' s'
  $(k+'Val').value=label
  $(k).setAttribute('aria-valuetext',label)
  return ms
 })
 for(const opt of $('cutCap').options)opt.disabled=!Cuts.fits(pre,post,+opt.value)
 if(!Cuts.fits(pre,post,+$('cutCap').value))$('cutCap').value='0'
 $('cutCap').options[0].disabled=joined
 if(joined&&!+$('cutCap').value)$('cutCap').value=pre+post<=7000?'8':'10'
 $('capHint').textContent=joined&&pre+post>9000?tr('Minska extratiden till högst 9 s totalt.|Reduce handles to 9 s total or less.'):pre+post>7000?tr('Kortare klipp kräver minst 1 s för själva scenen. Minska extratiden om en längd är grå.|Splitting reserves at least 1 s for the scene. Reduce handles to enable shorter limits.'):''
 $('takeScale').hidden=!['head','both'].includes($('takeMode').value)
 $('takeValue').textContent=($('takeZoom').value||4)+'×'
 pairPreview()
 const jobs=cutList(),j=jobs[0]
 $('cutInfo').textContent=!j||!songMode()?tr('Öppna en låt med sektioner.|Open a sectioned song.'):
 (mode==='one'?title(sections[j.index])+' · ':'')+jobs.length+tr(' klipp · | clips · ')+
 jobs.reduce((n,x)=>n+x.to-x.from,0).toFixed(3)+' s'

}
for(const k of ['cutPre','cutPost','cutMode','cutCap','takeMode','takeZoom','castBoth'])$(k).oninput=cutInfo
let exporting=false
async function exportMovie(quick=false){
 if(exporting||busy||elastic.running())return
 finishFigure(photoJob)
 const cuts=quick||['one','all'].includes($('cutMode').value)
 const jobs=quick?Cuts.plan(sections,songLength(),$('cutPre').value,$('cutPost').value).filter(j=>j.index===partIndex):cuts?cutList():[]
 const pairing=cuts&&!quick&&pairSource?pairSettings():null
 const here=pos,zip=!quick&&(pairing||$('cutMode').value==='all'||jobs.length>1)
 if(quick&&jobs.length&&(jobs[0].to-jobs[0].from>30||jobs[0].to-jobs[0].from<3))throw Error(tr('Välj en sektion på 3–30 s inklusive extratid.|Select a 3–30 s section including handles.'))
 if(cuts&&(!songMode()||!jobs.length))throw Error(tr('Välj en låt med sektioner.|Choose a sectioned song.'))
 const joined=jobs[0]?.continuous
 if(joined&&!Cuts.fits($('cutPre').value,$('cutPost').value,+$('cutCap').value||8))throw Error(tr('Minska extratiden.|Reduce handles.'))
 stop();exporting=true
 const token=sequence,entries=[]
 $('record').disabled=true
 try{
  const rows=joined?sections:cuts?[...new Set(jobs.map(x=>sections[x.index]))]:songMode()?sections:[]
  for(const row of rows)if(Scenes.usesFile(row)&&!scenes.available(row))throw Error(tr('Välj videon för |Select video for ')+title(row))
  for(const job of joined?sections.map((_,index)=>({...jobs[0],index})):jobs){
   const row=sections[job.index],view=row.scene||$('view').value
   if(job.camera&&job.camera!=='scene'&&!['avatar','doll','photo'].includes(view))
    throw Error(tr('Välj Dansare eller 3D-docka för |Choose Dancer or 3D puppet for ')+title(row))
   if(joined&&$('castBoth').checked&&!cast.B)throw Error(tr('Välj karaktär B.|Select character B.'))
   if(job.cast&&(!cast[job.cast]||!(view==='avatar'||view==='doll'&&row.look==='avatar')))
    throw Error(tr('Välj 3D från bild för |Choose 3D from image for ')+title(row))
  }
  const waiting=rows.filter(r=>(Scenes.facial(r)||Scenes.bodyHead(r))&&r.lip!==false).map(r=>LipSync.start(tracks[r.faceTracks?.[0]??r.voice??-1])).filter(Boolean)
  if(sounds.length)await resumeWeb()
  if(waiting.length){$('exportStatus').textContent=tr('Förbereder läppsynk …|Preparing lip sync …');await Promise.all(waiting)}
  if(token!==sequence)return
  if(rows.some(r=>r.scene==='portrait'||r.scene==='possess'))await scenes.prepare(rows)
  if(token!==sequence)return
  if(!cuts)return await run(true)
  for(const [i,job] of jobs.entries()){
   const row=sections[job.index]

   const state={...job,performer:cast[job.cast],number:i+1,count:jobs.length}
   const done=new Promise(resolve=>state.finish=resolve)
   await run(true,0,0,state)
   const result=await done
   if(!result)throw Error(tr('Export avbruten.|Export cancelled.'))
   const file='Canvas-'+String(job.index+1).padStart(2,'0')+'-'+String(job.part).padStart(2,'0')+(job.cast?'-'+job.cast:'')+(job.camera&&job.camera!=='scene'?'-'+job.camera:'')+(result.type.includes('mp4')?'.mp4':'.webm')
   job.file=file;job.trimIn=job.start-job.from;job.trimOut=job.to-job.end
   if(!job.zoom&&Scenes.bodyHead(row)&&row.headZoom>1)job.zoom=row.headZoom
   job.prompt=Cuts.prompt(job)
   entries.push([file,result])
  }
  if(quick){
   showInstructions(jobs,[entries[0][1]])
   jump(here)
   return {blob:entries[0][1],job:jobs[0]}
  }
  const link=$('download')
  if(pairing)await pairFiles(jobs,entries,pairing)
  if(zip)entries.push(['Kling.txt',prompts(jobs)])
  if(zip)entries.push(['edit.json',new Blob([JSON.stringify({targetFPS:30,seconds:jobs},null,2)])])
  const blob=zip?await Batch.zip(entries):entries[0][1]
  link.clearPreview?.();if(outURL)URL.revokeObjectURL(outURL)
  link.href=outURL=URL.createObjectURL(blob);link.download=zip?'Canvas.zip':entries[0][0];link.hidden=false
  if(!zip)offerRecording(link,blob,tr)
  showInstructions(jobs,jobs.map((_,i)=>entries[i][1]))
  $('exportStatus').textContent=tr('Klar · |Ready · ')+link.download+' · '+(blob.size/1e6).toFixed(1)+' MB'
  jump(here)
 }catch(error){
  if(entries.length&&!quick){
   const completed=jobs.filter(j=>j.file)
   if(completed.length)showInstructions(completed,entries.slice(0,completed.length).map(x=>x[1]))
  }
  throw error
 }finally{
  exporting=false
  if(recorder?.state!=='recording')$('record').disabled=false
  $('finish').textContent=tr('Avsluta och spara|Finish and save')
 }
}
$('klingQuick').onclick=$('klingHere').onclick=async()=>{
 if(busy||exporting||elastic.running()||recorder?.state==='recording')return
 $('elasticLab').open=true
 $('exportBox').scrollIntoView?.({block:'start'})
 $('klingQuick').disabled=$('klingHere').disabled=true
 try{
  if(!elastic.available())return
  $('elMessage').textContent=''
  const take=await exportMovie(true)
  if(take){
   $('exportStatus').textContent=''
   $('elasticLab').scrollIntoView?.({block:'start'})
   await elastic.prepare(take.blob,take.job)
  }
 }catch(e){fail(e);$('exportStatus').textContent=e.message}
 finally{$('klingQuick').disabled=$('klingHere').disabled=false}
}
$('record').onclick=()=>exportMovie().catch(e=>{fail(e);$('exportStatus').textContent=e.message})
$('reset').onclick=()=>jump(range()?lo:0)
$('pinReset').onclick=()=>$('reset').onclick()
$('pinAB').onclick=$('miniAB').onclick=$('before').onclick=()=>{raw=!raw;paint()}
$('seek').oninput=e=>jump(+e.target.value)
$('view').onchange=()=>{if(raf&&$('view').value==='video')videoPlay();else v.pause();paint()}
$('ghost').oninput=paint
$('bpm').oninput=()=>{buildTracks();paint()}
$('lang').onclick=()=>{en=!en;language();lyView()}
$('gesture').onchange=e=>{lanes[active].pick=e.target.selectedIndex;bankUI();sync();jump(Math.max(0,bank[active][lanes[active].pick].time-(filling()?lo:0)))}
$('listen').onclick=()=>{const e=bank[active][lanes[active].pick];pos=e.start;run(false,e.end).catch(fail)}
$('repeat').onclick=()=>{const l=lanes[active];l.repeat=!l.repeat;l.learn=false;raw=false;sync();bankUI();paint()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
function lock(state,keepPhoto=false){
 if(state&&!keepPhoto)finishFigure(photoJob)
 busy=state
 for(const id of ['film','figureReset','figure3D','figureFit','audio','play','flowPlay','miniPlay','audible','retryAudio','record','demo','formDemo','load','save','listen','analyse'])$(id).disabled=state
 $('progress').hidden=!state
 if(!state){cueUI();$('analyse').disabled=!clipURL||!Number.isFinite(v.duration);bankUI()}
}
function seekVideo(t){
 if(Math.abs(v.currentTime-t)<.001&&v.readyState>=2)return Promise.resolve()
 return new Promise((ok,no)=>{
  const finish=err=>{clearTimeout(timer);v.removeEventListener('seeked',done);err?no(err):ok()}
  const done=()=>finish()
  const timer=setTimeout(()=>finish(Error(tr('Kunde inte läsa bildruta|Frame timeout'))),7000)
  v.addEventListener('seeked',done);v.currentTime=t
 })
}
$('film').onchange=e=>{
 const file=e.target.files[0];if(!file||busy||exporting||recorder?.state==='recording')return
 e.target.value=''
 const type=file.type||''
 if(type.startsWith('image/')||(!type.startsWith('video/')&&/\.(?:avif|bmp|gif|heic|heif|jpe?g|jfif|png|tiff?|webp)$/i.test(file.name)))return openFigure(file)
 return openMovie(file)
}
function openMovie(file){
 finishFigure(photoJob)
 stop();original=false;$('view').value='photo';$('view').options[2].disabled=true
 if(clipURL)URL.revokeObjectURL(clipURL)
 $('analyse').disabled=true
 msg('Läser film …|Opening video …')
 v.onloadedmetadata=()=>{
  if(!Number.isFinite(v.duration)||v.duration<1){msg('Välj en film på minst en sekund.|Choose a clip at least one second long.');return}
  $('analyse').disabled=false
  msg(tr('Ny film vald · tryck Hitta rörelser. Visar ännu föregående dans.|New video selected · tap Find gestures. Still showing previous dance.'))
 }
 v.onerror=()=>msg('Kan inte läsa filmen. Prova MP4.|Cannot decode video. Try MP4.')
 v.src=clipURL=URL.createObjectURL(file);v.preload='auto';v.load()
}
v.onseeked=()=>{if(original&&!busy&&!raf&&$('view').value==='video')paint()}
$('analyse').onclick=async()=>{
 stop();lock(true);$('progress').value=0
 original=false;$('view').value="photo";$('view').options[2].disabled=true
 let model
 try{
  msg('Hämtar kroppsspårning …|Loading pose tracker …')
  model=await openVision(false,true,'lite',false)
  const data=[],end=Math.min(30,v.duration-.01),n=Math.ceil(end*15),ratio=v.videoWidth/v.videoHeight
  const input=document.createElement('canvas'),s=Math.min(1,640/Math.max(v.videoWidth,v.videoHeight))
  input.width=Math.round(v.videoWidth*s);input.height=Math.round(v.videoHeight*s)
  const draw=input.getContext('2d')
  let side
  for(let i=0;i<=n;i++){
   const t=i*end/n
   await seekVideo(t)
   draw.drawImage(v,0,0,input.width,input.height)
   const result=readBody(model.detect(input,false,Math.round(t*1000)).points,side)
   if(result){
    side=result.left
    const points=result.coords.map(([x,y])=>[x*ratio,y])
    data.push([t,points,result.coords.map(p=>p[3])])
   }
   $('progress').value=i/n
   if(i%5===0){msg(tr('Följer kroppen|Tracking body')+' · '+Math.round(100*i/n)+'%');await new Promise(r=>setTimeout(r,0))}
  }
  if(data.length<8||data.length<n*.45)throw Error(tr('För få tydliga poser. Visa hela kroppen.|Too few good poses. Keep full body visible.'))
  await seekVideo(0)
  init(data,ratio,true)
  msg(data.length+'/'+(n+1)+' '+tr('poser · |poses · ')+bank.flat().length+tr(' gester. Välj Film för att se din video.| gestures. Choose Video to see your footage.'))
 }catch(e){fail(e)}finally{model?.close();lock(false)}
}
function tracksUI(){
 $('tracks').replaceChildren()
 for(const s of sounds){
  const row=document.createElement('label'),check=document.createElement('input')
  check.type='checkbox';check.checked=s.on
  check.onchange=()=>{stop();s.on=check.checked;rebuildMix();paint()}
  row.append(check,' '+s.name+' · '+s.hits.length);$('tracks').append(row)
 }
}
$('audio').onchange=async e=>{
 const files=Array.from(e.target.files);e.target.value=''
 if(!files.length)return
 stop();lock(true,true);$('progress').value=0
 try{
  const decoder=new OfflineAudioContext(1,1,16000),items=[],result=[],failed=[],texts=[]
  for(const f of files){
   if(/\.zip$/i.test(f.name)){
    for(const entry of await zipEntries(f,false,true)){
     if(/\.(txt|lrc|srt)$/i.test(entry.name)){
      if(entry.size<=400000&&!/(^|\/)(readme|license|credits|kling)\.txt$/i.test(entry.name))
       texts.push({name:entry.name,read:async()=>new TextDecoder().decode(await zipBytes(f,entry))})
     }else if(!/\.mp4$/i.test(entry.name))items.push({name:entry.name,size:entry.size,bytes:()=>zipBytes(f,entry)})
    }
   }else items.push({name:f.name,size:f.size,bytes:()=>f.arrayBuffer()})
  }
  if(!items.length||items.length>12)throw Error(tr('Välj 1–12 spår.|Choose 1–12 tracks.'))
  for(const it of items){
   try{
   if(it.size>120000000)throw Error('120 MB / '+it.name)
   msg(tr('Analyserar |Analysing ')+it.name)
   const pcm=await decoder.decodeAudioData(await it.bytes())
   const rate=pcm.sampleRate,len=pcm.length,buf=decoder.createBuffer(1,len,rate)
   const out=buf.getChannelData(0)
   out.set(StudioMix.mono(pcm))
   const hits=M.hits(out,rate)
   const peaks=hits.map(t=>{
    let peak=0
    for(let i=Math.round(t*rate);i<Math.min(len,(t+.08)*rate);i++)peak=Math.max(peak,Math.abs(out[i]))
    return peak
   })
   const top=Math.max(.0001,...peaks)
   const energy=new Map(hits.map((t,i)=>[t,peaks[i]/top]))
   result.push({name:it.name.split('/').pop(),buf,hits,energy,on:true})
   }catch(err){failed.push(it.name.split('/').pop())}
   $('progress').value=(result.length+failed.length)/items.length
   await new Promise(r=>setTimeout(r,0))
  }
  if(!result.length)throw Error(tr('Inget läsbart ljud. Prova ZIP med WAV eller MP3.|No decodable tracks. Try WAV or MP3 in ZIP.'))
  msg('Letar efter återkommande avsnitt …|Finding recurring sections …')
  const rows=await Sections.detect(result.map(a=>a.buf.getChannelData(0)),async progress=>{
   $('progress').value=progress;await new Promise(r=>setTimeout(r,0))
  })
  if(lyExample){lyExample=false;$('lyText').value=''}
  const score=name=>/\.lrc$/i.test(name)?3:/\.srt$/i.test(name)?2:/lyric|låttext/i.test(name)?1:0
  texts.sort((a,b)=>score(b.name)-score(a.name))
  if(texts.length&&(!texts[1]||score(texts[0].name)>score(texts[1].name))){
   try{
    const txt=await texts[0].read()
    Meaning.parse(txt)
    $('lyText').value=txt;$('meaning').open=true
   }catch{}
  }
  failedImport=false;virtual=false;sounds=result;skipped=failed;rebuildMix()
  const voice=LipSync.vocal(result)
  if(voice>=0){
   rows.forEach(r=>r.voice=4+voice)
   LipSync.start(result[voice]).then(paint)
  }
  if($('view').value==='avatar')for(const r of rows)if(!r.scene)Object.assign(r,{scene:'doll',look:'avatar'})
  setForm(rows,JSON.stringify(result.map(s=>[s.name,s.buf.length,s.hits.length,s.hits.slice(0,5)])))
  useEstimate(Flow.detect(result))
  tracksUI();autoFill()
  const patterns=[/snare|virvel|drum/i,/hat|guitar|perc/i,/kick|drum/i,/bass|bas/i,/vox|vocal|voice/i]
  buildTracks(patterns.map((re,j)=>{const k=sounds.findIndex(a=>re.test(a.name));return 4+(k<0?j%sounds.length:k)}))
  jump(0);msg(rows.length===1?'Ingen tydlig upprepning. Dela låten manuellt under Justera låtens delar.|No clear repetition. Split the track under Edit song sections.':rows.length+tr(' föreslagna delar · tryck på en bokstav för att jämföra.| suggested sections · tap a letter to compare.'))
 }catch(e){failedImport=true;fail(e)}finally{lock(false)}
 if(!failedImport&&$('lyText').value?.trim())await lySync()
}
$('demo').onclick=()=>{failedImport=false;virtual=false;setForm([],'');sounds=[];rebuildMix();tracksUI();init(M.demo(),.75,false);buildTracks(slots);paint();msg('Demo · 8 s')}
const key='director.memory.22'
$('save').onclick=()=>{
 try{
  const state={grid:grid(),logic,frames,aspect,lo,hi,form:{identity,sections,enabled:$('remember').checked,variation:$('returnVar').value,lead:+$('lead').value,prepare:$('prepare').checked,reprise:$('reprise').checked},fill:filling(),mode:$('transport').value,bpm:$('bpm').value,lanes:lanes.map(l=>[l.pick,l.repeat,l.slider.value,l.select.selectedIndex,l.select.value,l.learn,l.tolerance,l.variation,l.seed,l.cadence])}
  localStorage.setItem(key,JSON.stringify(state))
  msg('Rörelser sparade lokalt. Ljud och film sparas inte.|Poses saved locally. Audio and video excluded.')
 }catch{msg('Inte tillräckligt med lagring.|Storage unavailable.')}
}
$('load').onclick=()=>{
 try{
  const a=JSON.parse(localStorage.getItem(key))
  if(!a?.frames?.length)throw Error()
  if(a.form?.identity==='demo36'&&!sounds.length)formDemo()
  if(a.form?.identity===identity&&a.form.sections?.length&&a.form.sections.every((r,i,rows)=>types[r.type]&&r.start<songLength()&&(i?r.start>rows[i-1].start:r.start===0))){
   clearUndo();sections=copyRows(a.form.sections);$('remember').checked=a.form.enabled;$('returnVar').value=a.form.variation
   $('lead').value=a.form.lead??1.5;$('prepare').checked=a.form.prepare??true;$('reprise').checked=!!a.form.reprise
  }
  logic=a.form?.identity===identity&&Array.isArray(a.logic)?a.logic:[]
  $('gridLock').checked=!!a.grid;$('gridStart').value=a.grid?.origin??0
  $('bpm').value=a.bpm;init(a.frames,a.aspect,false)
  if(a.lo>=0&&a.hi<=duration&&a.hi-a.lo>=.199){
   lo=a.lo;hi=a.hi;$('transport').value=a.mode;bounds()
  }
  $('fillSong').checked=!!songLength()&&(a.fill??false)
  let missing=false
  buildTracks(a.lanes.map(([k,r,s,index,name,learn=false,tolerance=50,variation=75,seed=1,cadence='all'],i)=>{
   const l=lanes[i];l.pick=Math.min(bank[i].length-1,k);l.repeat=r&&l.pick>=0;l.slider.value=s;Object.assign(l,{learn,tolerance,variation,seed,cadence});train(i)
   if(index<4||tracks[index]?.logic)return index
   const j=tracks.findIndex(x=>x.name===name)
   if(j<0)missing=true
   return j
  }))
  bankUI();paint()
  msg(missing?'Läs in samma ljudspår och återkalla igen. Visar rutnät.|Reload the same audio and recall again. Using grid.':'Minne laddat som dansare.|Memory loaded as dancer.')
 }catch{msg('Inget läsbart minne här ännu.|No saved memory here yet.')}
}
// Local inverse-distance warp in image-height units. Fixed joints anchor the torso.
function makeShader(){
 const surface=document.createElement('canvas'),gl=surface.getContext('webgl',{alpha:false,antialias:false})
 if(!gl)throw Error('WebGL')
 const program=gl.createProgram()
 function attach(type,src){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Shader')
  gl.attachShader(program,shader)
 }
 attach(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 uv;void main(){gl_Position=vec4(p,0.,1.);uv=vec2(p.x,-p.y)*.5+.5;}')
 attach(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 uv;
 uniform sampler2D frame;
 uniform vec4 joint[15];
 uniform float aspect, radius;
 void main(){
  vec2 scale=vec2(aspect,1.),p=uv*scale,d=vec2(0.);
  float sum=.02;
  for(int j=0;j<15;j++){
   vec2 r=(p-joint[j].xy)/radius;
   float w=exp(-dot(r,r)*2.);
   d+=joint[j].zw*w;sum+=w;
  }
  gl_FragColor=texture2D(frame,uv-d/sum/scale);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('WebGL link')
 gl.useProgram(program)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 const loc=k=>gl.getUniformLocation(program,k)
 return (a,b)=>{
  const scale=Math.min(1,800/Math.max(v.videoWidth,v.videoHeight))
  if(surface.width!==Math.round(v.videoWidth*scale)||surface.height!==Math.round(v.videoHeight*scale)){
   surface.width=Math.round(v.videoWidth*scale);surface.height=Math.round(v.videoHeight*scale)
  }
  gl.viewport(0,0,surface.width,surface.height)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v)
  const r=Math.max(.04,Math.hypot(a[13][0]-a[14][0],a[13][1]-a[14][1])*.35)
  gl.uniform1f(loc('aspect'),aspect);gl.uniform1f(loc('radius'),r)
  gl.uniform4fv(loc('joint[0]'),new Float32Array(a.flatMap(([x,y],j)=>{
   const dx=b[j][0]-x,dy=b[j][1]-y,f=Math.min(1,r*.78/Math.max(.0001,Math.hypot(dx,dy)))
   return [x+dx*f,y+dy*f,dx*f,dy*f]
  })))
  gl.drawArrays(gl.TRIANGLES,0,3);return surface
 }
}
function warp(a,b){
 try{shader??=makeShader();return shader(a,b)}
 catch{$('view').value='bones';msg('Filmvyn kräver WebGL. Visar leder.|Video view requires WebGL. Showing joints.');return v}
}
// The draft follows the audio clock independently of the current scene map.
let lyExample=false,lyrics=[],lyIndex=0,lyLive=-1,lyBackup=null,lyToken=0,lyNodes=[],lySource=-1
const lyMessage=s=>$('lyStatus').textContent=tr(s)
const lyLocked=()=>busy||exporting||recorder?.state==='recording'
function lyReset(){
 lyToken++;lyrics=[];lyNodes=[];lyLive=-1;lyIndex=0
 $('lyPlaying').hidden=true;$('lyPlaying').textContent='';$('lyPlan').hidden=true;$('lyStrip').replaceChildren();$('lySync').disabled=false
}
function lySong(){
 lyReset();lyBackup=null;$('lyUndo').hidden=true
 const voice=LipSync.vocal(sounds)
 $('lyVoice').replaceChildren(new Option(tr('Välj sångspår|Select vocal stem'),-1),...sounds.map((s,i)=>new Option(s.name,i)))
 $('lyVoice').value=String(voice)
 lyMessage(voice>=0?'Sångspår hittat. Öppna text eller klistra in.|Vocal stem found. Open or paste lyrics.':'')
}
function lyTick(){
 if(!lyrics.length)return
 let i=lyrics.length-1
 while(i>=0&&lyrics[i].start>pos+.00001)i--
 if(i>=0&&lyrics[i].end!=null&&lyrics[i].end<=pos)i=-1
 if(i===lyLive)return
 lyNodes[lyLive]?.classList.toggle('live',false)
 lyLive=i;lyNodes[i]?.classList.toggle('live',true)
 $('lyPlaying').textContent=i<0?'':lyrics[i].text
 $('lyPlaying').hidden=i<0
 if(i>=0&&raf&&$('meaning').open)lyReveal(i)
}
function lyReveal(i){
 const el=lyNodes[i],strip=$('lyStrip')
 if(el)strip.scrollLeft=el.offsetLeft-strip.offsetLeft-10
}
function lyView(){
 $('lyPlan').hidden=!lyrics.length
 if(!lyrics.length)return
 lyLive=-1
 lyNodes=lyrics.map((l,i)=>{
  const b=document.createElement('button')
  b.className=l.zoom>1?'face':'body'
  b.textContent=l.start.toFixed(2)+' s · '+tr(l.zoom>1?'Närbild|Close-up':'Helkropp|Body')+'\n'+l.text.slice(0,42)
  b.setAttribute('aria-pressed',String(i===lyIndex))
  b.onclick=()=>{
   if(lyLocked())return
   lyNodes[lyIndex].setAttribute('aria-pressed','false');lyIndex=i;b.setAttribute('aria-pressed','true')
   jump(l.start);lyDescription()
  }
  return b
 })
 $('lyStrip').replaceChildren(...lyNodes)
 lyDescription();lyTick()
}
function lyDescription(){
 const l=lyrics[lyIndex]
 $('lyCurrent').textContent=(lyIndex+1)+' / '+lyrics.length+'　'+l.start.toFixed(2)+' s · '+l.text
 $('lyTip').textContent=tr(l.tip)+' · '+l.zoom+'×'
}
async function lySync(){
 if(lyLocked())return
 lyReset()
 const token=lyToken,src=+$('lyVoice').value,track=sounds[src]
 try{
  let lines=Meaning.parse($('lyText').value||'')
  if(!songLength()||!sections.length)return lyMessage('Öppna ZIP först.|Load a ZIP first.')
  const timed=lines[0].start!=null
  if(timed&&track)LipSync.start(track)
  if(!timed){
   if(!track)return lyMessage('Välj ett separat sångspår för text utan tider.|Choose an isolated vocal stem for untimed lyrics.')
   $('lySync').disabled=true;lyMessage('Lyssnar efter fraser …|Finding phrases …')
   await LipSync.start(track)
   if(token!==lyToken)return
   lines=Meaning.align(lines,track.buf.getChannelData(0),track.buf.sampleRate,track.visemes)
  }
  if(lines.at(-1).start>=songLength())throw Error('time')
  if(!filling()){$('fillSong').checked=true;$('fillSong').onchange()}
  lySource=track?src+4:-1
  lyrics=lines.map((l,i)=>({...l,...Meaning.suggest(l.text,i)}))
  lyView()
  lyMessage(timed?'Filens tider används. Tryck på ett kort för att gå dit.|Using file timestamps. Tap a card to seek.':track.visemes?'Uppskattat från pauser, styrka och munljud. Kontrollera raderna.|Estimated from gaps, energy and mouth sounds. Check the lines.':'Uppskattat från pauser och styrka. Kontrollera raderna.|Estimated from pauses and energy. Check the lines.')
 }catch(err){
  lyMessage(err.message==='time'?'Kontrollera tidskoderna. Alla rader måste rymmas i låten.|Check timestamps. All lines must fit the song.':err.message==='silence'?'För lite sång. Välj ett annat spår eller använd tidskoder.|Too little vocal activity. Choose another stem or use timestamps.':'Välj 1–240 rader i TXT, LRC eller SRT.|Choose 1–240 lines in TXT, LRC or SRT.')
 }finally{if(token===lyToken)$('lySync').disabled=false}
}
$('lySync').onclick=lySync
$('lyText').oninput=()=>{lyExample=false;lyReset();lyMessage('Tryck på Synka när texten är klar.|Press Sync when ready.')}
$('lyVoice').onchange=()=>{if($('lyText').value)return lySync()}
$('lyFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file||lyLocked())return
 try{
  if(file.size>400000)throw Error()
  lyExample=false;$('lyText').value=await file.text();await lySync()
 }catch{lyMessage('Kunde inte läsa textfilen.|Could not read the text file.')}
}
$('lyDemo').onclick=()=>{
 if(lyLocked())return
 if(!songLength())formDemo()
 const len=songLength()
 lyExample=true
 $('lyText').value=['Stamp in the rain','Smile at the sky','Turn around','Sing it softly','Wave to the moon'].map((t,i)=>'[00:'+(i*Math.min(7,len/5)).toFixed(2).padStart(5,'0')+']'+t).join('\n')
 return lySync()
}
for(const [id,d] of [['lyEarlier',-.1],['lyLater',.1],['lyNow',0]])$(id).onclick=()=>{
 if(lyLocked()||!lyrics.length)return
 const l=lyrics[lyIndex],start=Math.round((d?l.start+d:pos)*1000)/1000
 if(start<0||start<=lyrics[lyIndex-1]?.start||start>=(lyrics[lyIndex+1]?.start??songLength()))return lyMessage('Behåll raderna i ordning.|Keep lines in order.')
 l.start=start;delete l.end
 if(d)jump(start)
 lyView();lyReveal(lyIndex)
 lyMessage('Utkast ändrat. Skapa scener igen för att använda tiderna.|Draft changed. Rebuild scenes to apply timing.')
}
function lyApply(all){
 if(lyLocked()||!lyrics.length||!filling()||partIndex<0)return
 if(all&&lyrics.some((l,i)=>i&&l.start-lyrics[i-1].start<.15))return lyMessage('Lämna minst 0,15 s mellan raderna.|Leave at least 0.15 s between lines.')
 stop()
 lyBackup??={rows:copyRows(sections),remember:$('remember').checked}
 $('lyUndo').hidden=false
 const scene=l=>({scene:'doll',look:'avatar',move:l.move,headZoom:l.zoom,mood:l.mood,moodDepth:78,moodRoutes:null,voice:lySource,lip:true,faceTracks:{...Scenes.preset(tracks),0:lySource},lyric:l.text})
 if(all){
  const families=new Map()
  sections=lyrics.map(l=>{
   const key=l.text.toLowerCase()
   if(!families.has(key))families.set(key,families.size+1)
   return {id:families.get(key),type:'other',start:l.start,...scene(l)}
  })
  if(sections[0].start>0)sections.unshift({start:0,id:0,type:'break',scene:'doll',look:'avatar',move:'swing',voice:lySource})
  $('remember').checked=true;pos=lyrics[lyIndex].start
 }else Object.assign(sections[partIndex],scene(lyrics[lyIndex]))
 raw=false;commitForm()
 lyMessage('Scener uppdaterade. Tryck på spela i canvasen.|Scenes updated. Press play in Canvas.')
}
$('lyListen').onclick=()=>{
 if(lyLocked()||!lyrics.length)return
 const l=lyrics[lyIndex]
 jump(l.start)
 return run(false,0,Math.min(songLength(),lyrics[lyIndex+1]?.start??songLength(),l.end!=null?l.end+.2:Infinity)).catch(fail)
}
$('lyOne').onclick=()=>lyApply(false)
$('lyAll').onclick=()=>lyApply(true)
$('lyUndo').onclick=()=>{
 if(lyLocked()||!lyBackup)return
 sections=lyBackup.rows;$('remember').checked=lyBackup.remember;lyBackup=null;$('lyUndo').hidden=true;commitForm()
 lyMessage('Tidigare scener återställda.|Previous scenes restored.')
}
$('lySave').onclick=()=>{
 const link=document.createElement('a')
 const lines=lyrics.map(l=>{
  const t=Math.round(l.start*100)
  return '['+String(Math.floor(t/6000)).padStart(2,'0')+':'+(t%6000/100).toFixed(2).padStart(5,'0')+']'+l.text
 })
 link.download='Meaning.lrc';link.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}

$('lyOpen').onclick=()=>{
 if(!songLength()&&!busy)formDemo()
 if(songLength()&&!filling()&&!lyLocked()){$('fillSong').checked=true;$('fillSong').onchange()}
 $('meaning').open=true;$('meaning').scrollIntoView?.({block:'center'})
}
init(M.demo(),.75,false);language()
if(['#sections','#anticipation','#canvas'].includes(globalThis.location?.hash))formDemo()
if(globalThis.location?.hash==='#anticipation')jump(5.8)
if(typeof window!=='undefined'&&window.addEventListener){
 window.addEventListener('studio-view',()=>{
  if(!['#canvas','#anticipation','#sections'].includes(location.hash))return
  if(!songLength()&&!original&&!clipURL&&!busy)formDemo()
  else if(songLength()&&!filling()){$('fillSong').checked=true;$('fillSong').onchange()}
  const id=!songLength()?'bar':location.hash==='#anticipation'?'anticipate':location.hash==='#sections'?'formBar':'canvas'
  $(id).scrollIntoView({block:'center'})
 })
}
if(typeof window!=='undefined'&&window.opener&&location.hash==='#take'&&location.origin!=='null'){
 const receive=async e=>{
  if(e.source!==window.opener||e.origin!==location.origin||e.data?.type!=='memory-video-22'||!(e.data.file instanceof Blob||e.data.soundtrack instanceof Blob))return
  window.removeEventListener('message',receive)
  if(!clipURL&&!busy&&e.data.file instanceof Blob)await openMovie(e.data.file)
  if(e.data.soundtrack instanceof Blob)await $('audio').onchange({target:{files:[e.data.soundtrack]}})
 }
 window.addEventListener('message',receive)
 window.opener.postMessage('memory-ready-22',location.origin)
}
})()
