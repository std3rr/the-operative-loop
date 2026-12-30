'use strict'
const $=s=>document.getElementById(s)
let en=false
try{en=localStorage.getItem('operative-loop.language')==='en'}catch{}
const tr=s=>s.split('|')[+en]||s.split('|')[0]
const faceLabels=['Vänster bryn|Left brow','Höger bryn|Right brow','Pupiller|Pupils','Kropp|Body','Gung|Sway','Nickning|Nod','Membran|Membrane','Mun|Mouth']
const orbitLabels=['Vänster båge|Left arc','Höger båge|Right arc','Kärna|Core','Bredd|Width','Rotation','Höjd|Height','Vågor|Ripples','Glöd|Glow']
const cellLabels=['Vänster vakuol|Left vacuole','Höger vakuol|Right vacuole','Cellkärna|Nucleus',...faceLabels.slice(3,7),'Glöd|Glow']
const portraitLabels=[...faceLabels.slice(0,3),'Lutning|Tilt','Vridning|Turn','Nickning|Nod','Kinder|Cheeks','Leende|Smile']
const bodyLabels=['Vänster arm|Left arm','Höger arm|Right arm','Huvud|Head','Lyft|Lift','Gung|Sway','Bål|Torso','Vänster knä|Left knee','Höger knä|Right knee']
let labels=faceLabels
const inverted=Array(8).fill(false)
function motionAmount(v,i){const a=Math.max(0,Math.min(1,v));return Math.min(1,(inverted[i]?1-a:a)*strength[i]/100)}
const signals=['Mix','Bas|Bass','Låg mitt|Low mids','Hög mitt|High mids','Diskant|Treble','Anslag|Attack','Spår A|Track A','Spår B|Track B','Överraskning|Surprise','Av|Off','Fokus|Focus']
function demoMix(){
 const data=demo(24000)
 // Sustained test sources against the existing percussion.
 for(let i=0;i<data.length;i++){
  const t=i/24000
  const gate=(a,b)=>Math.max(0,Math.min(1,(t-a)*12,(b-t)*8))
  data[i]+=.15*Math.sin(2*Math.PI*94*t)*(gate(.8,2.4)+gate(5,7.3)+gate(8,10.6))
  data[i]+=.075*(Math.sin(2*Math.PI*470*t)+.32*Math.sin(2*Math.PI*940*t))*(gate(2.6,3.8)+gate(8.7,11.4))
 }
 return data
}
const initial=[1,4,0,10,10,10,4,8]
let routes=initial.slice(),strength=routes.map(()=>100),mode=1,style=0,bpm=120,lead=12,memory=34
let graph=[],plans=[],buffer=null,duration=12,offset=0,playing=false,started=0,ctx,gain,node,muted=false,title='',stems=['',''],busy=false
const painters=[]
function opts(el,list,val){
 el.replaceChildren(...list.map((x,i)=>new Option(tr(x),i,false,i===val)))
}
let listen,curve=3,width=10,custom=initial.map(()=>-1),compressor
let pair,locks,split=true,frozen=false,who=0,repeat=true,ticked=0,painted=-1
function restartLearning(){
 manual=[0,0];pair=[listener(),listener()];locks=[null,null];frozen=false;painted=-1
 if(playing)ticked=Math.floor((ctx.currentTime-started)*100)
}
function guided(j){return locks[j]??(split&&pair[j].ticks<300?(j?4:1):0)}
function advance(){
 if(!playing)return
 const count=Math.floor(Math.min(ctx.currentTime-started,(repeat||region)?Infinity:duration-offset)*100)
 while(ticked<count){
  const i=Math.min(graph[0].length-1,Math.floor(sectionPosition(offset,ticked/100,region?from:0,region?to:duration,region||repeat)*100+1e-6))
  for(let j=0;j<2;j++)learn(pair[j],graph,listen.scores,i,guided(j),frozen||!!manual[j])
  ticked++
 }
}
function statusUI(){
 $('freeze').textContent=tr(frozen?'Fortsätt lära|Resume learning':'Frys lärande|Freeze learning')
 $('freeze').setAttribute('aria-pressed',String(frozen))
 $('repeat').setAttribute('aria-pressed',String(repeat||region))
 $('repeat').ariaLabel=tr('Upprepa låten|Repeat track')
 $('auto').setAttribute('aria-pressed',String(!manual[who]&&!guided(who)))
}
let pending
const hues=['#8999a8','#ffac75','#ffdd87','#7ae7be','#88baff','#ffffff','#ff96cb','#ccadff']
const names=['','Bas|Bass','Låg|Low','Hög|High','Diskant|Treble','','A','B']
const curves=['Linjär|Linear','Ease in','Ease out','Ease in-out','Steg|Step']
function rebuild(){
 clearTimeout(pending)
 const p=Math.round(6000/bpm)
 plans=graph.slice(0,8).map(x=>plan(x,p,lead))
 graph[8]=plans[1].error
 plans[8]=plan(graph[8],p,lead)
 listen=attention(graph.slice(0,8),p)
 for(let k=11;k<graph.length;k++)if(graph[k])plans[k]=plan(graph[k],p,lead)

}
function initDemo(){
 restartLearning();repeat=true
 mode=1;lead=12;memory=34;inverted.fill(false);strength.fill(100)
 const x=demoMix()
 graph=trace(x,24000);graph.push(new Float32Array(1200),new Float32Array(1200))
 buffer=null;duration=12;offset=0;title='';stems=['',''];routes=initial.slice();bpm=120
 isolate(x,24000);rebuild()
}
let choreography,scoreSession
function ui(){
 scoreSession?.check()
 document.documentElement.lang=en?'en':'sv';$('lang').textContent=en?'SV':'EN'
 document.querySelectorAll('[data-t]').forEach(x=>x.textContent=tr(x.dataset.t))
 opts($('styleSel'),['Bioljus|Biolight','Röntgen|X-ray','Pop','Mikroskop|Microscope','Pärlemor|Nacre','Omloppsbanor|Orbits','Porträtt|Portrait','Marionett|Ragdoll','Video · FX','Possession','Helkropp|Full body','Metamorphosis','Visual Instruments'],style)
 $('styleSel').options[8].disabled=!filmReady&&!stillImage
 labels=style===12?visuals.map(f=>f.name):style===11?morphLabels:style===9?anatomyLabels:style===8?filmLabels:(style===7||style===10)?bodyLabels:style===6?portraitLabels:style===5?orbitLabels:style===3?cellLabels:faceLabels
 gestureUI();stageControls();filmUI();choreography?.ui();trackingUI();scoreSession?.ui()
 if(typeof movieUI==='function')movieUI()
 opts($('mode'),['Reflex','Förväntan|Prediction','Förhandslyssna|Look ahead'],mode)
 for(let [key,label] of Object.entries({reset:'Till början|Restart',volume:'Volym|Volume',expand:'Scenläge|Stage view',styleSel:'Stil|Style',mode:'Beteende|Behaviour',seek:'Position',view:style===12?'Markera område|Select region':style===11?'Hår · A → B|Hair · A → B':style===10?'Kropp · välj led|Body · select joint':'Scen|Stage'}))$(key).setAttribute('aria-label',tr(label))
 $('track').textContent=title||tr('Studions rytm|Studio rhythm')
 $('experiment').textContent=tr('Välj vad 01 och 02 ska följa ovan. Manuellt fokus pausar inlärningen för den figuren. Solo ändrar bara det du hör.|Choose what 01 and 02 follow above. Manual focus pauses learning for that amoeba. Solo changes only what you hear.')
 $('seek').max=duration
 $('aName').textContent=stems[0]?'A · '+stems[0]:'＋ A'
 $('bName').textContent=stems[1]?'B · '+stems[1]:'＋ B'
 $('routes').replaceChildren()
 labels.forEach((name,i)=>{
  const row=document.createElement('div')
  row.className='route'
  row.innerHTML='<span>'+tr(name)+'<i class="meter"><b></b></i></span><select></select><input type="range" min="0" max="160">'
  const sel=row.querySelector('select'),slider=row.querySelector('input')
  opts(sel,signals,routes[i]);for(let k=11;k<=17;k++)sel.options[k].disabled=!partIds().includes(k);for(let k=18;k<signals.length;k++)sel.options[k].disabled=!graph[k];sel.setAttribute('aria-label',tr(name))
  const how=document.createElement('select')
  opts(how,['Alla|All','╱','⌟','⌜','∿','▟'],custom[i]+1)
  how.ariaLabel=tr(name)+tr(' kurva| curve')
  Array.from(how.options).forEach((o,j)=>{if(j)o.textContent=tr(curves[j-1])})
  how.title=tr('Egen kurva eller följ alla|Own curve or follow all')
  how.onchange=()=>{custom[i]=+how.value-1;redraw()}
  row.append(how)
  const flip=document.createElement('button')
  flip.className='flip';flip.textContent='±'
  flip.title=tr('Invertera|Invert')+' · '+tr(name)
  flip.setAttribute('aria-label',flip.title)
  flip.setAttribute('aria-pressed',String(inverted[i]))
  flip.onclick=()=>{inverted[i]=!inverted[i];flip.setAttribute('aria-pressed',String(inverted[i]));redraw()}
  row.append(flip)
  slider.value=strength[i];slider.setAttribute('aria-label',tr(name)+tr(' styrka| strength'))
  sel.onchange=()=>{
   if(style===11)morphOverride=null
   if(style===12)visualManual=null
   routes[i]=+sel.value;treeState();stageControls()
   if([6,7].includes(routes[i])&&!stems[routes[i]-6]){
    $('more').open=true;$('status').textContent=tr('Lägg till spår |Load track ')+(routes[i]===6?'A':'B')
    $('more').scrollIntoView({block:'nearest'})
   }else $('status').textContent=''
   redraw()
  }
  slider.oninput=()=>{strength[i]=+slider.value;redraw()}
  $('routes').append(row)
 })
 attentionUI();controls();buttons();perceptionUI();recognitionUI();redraw()
}
function controls(){
 $('controls').replaceChildren()
 function range(name,min,max,value,unit,update){
  const el=document.createElement('label')
  el.className='control';el.innerHTML='<span>'+tr(name)+'</span><input type="range"><output></output>'
  const slider=el.querySelector('input'),out=el.querySelector('output')
  slider.min=min;slider.max=max;slider.value=value;const fmt=v=>unit===' ms'?v*10+unit:v+unit;out.value=fmt(value)
  slider.oninput=()=>{update(+slider.value);out.value=fmt(slider.value);redraw()}
  $('controls').append(el)
 }
 range('Tempo',45,200,bpm,' bpm',v=>{bpm=v;updateTiming();if(style===12){$('viBpm').value=v;$('viRateValue').textContent=v+' bpm'}queuePlan()})
 if(mode)range('Försprång|Lead',0,28,lead,' ms',v=>{lead=v;queuePlan()})
 range('Minne|Memory',0,120,memory,' ms',v=>memory=v)
 $('explain').textContent=tr(['Rörelsen följer ljudet. Minne låter rörelser klinga av. Överraskning använder alltid pulsmodellen.|Studio follows the sound. Memory lets gestures decay. Surprise always uses the pulse model.','Studion jämför de tre senaste pulserna i ditt tempo. Ett återkommande ljud kan nu ge en rörelse innan det hörs.|Studio compares the last three pulses at your tempo. A recurring sound can move it before you hear it.','Studion får läsa framåt i ljudfilen. Prova vad som händer vid ett oväntat avbrott.|Studio reads ahead in the file. Try an unexpected break.'][mode])
}
function buttons(){
 $('play').textContent=tr(playing?'Ⅱ Paus|Ⅱ Pause':'▶ Spela|▶ Play')
 $('bigPlay').textContent=playing?'Ⅱ':'▶';$('bigPlay').ariaLabel=$('play').textContent
 $('mute').textContent=muted?'× ♪':'♪';$('mute').ariaLabel=tr(muted?'Slå på ljudet|Unmute':'Tysta|Mute')
}
function queuePlan(){clearTimeout(pending);pending=setTimeout(()=>{rebuild();redraw()},90)}
function audio(){
 if(!ctx||ctx.state==="closed"){ctx=new (window.AudioContext||window.webkitAudioContext)();gain=ctx.createGain();compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-5;compressor.knee.value=5;compressor.connect(gain);gain.connect(ctx.destination);gain.gain.value=muted?0:$('volume').value/100}
 return ctx
}
const pos=()=>playing?sectionPosition(offset,ctx.currentTime-started,region?from:0,region?to:duration,repeat||region):offset
let clockTimer,lastClock
function armClock(){
 clearTimeout(clockTimer)
 lastClock=ctx.currentTime
 clockTimer=setTimeout(checkClock,1600)
 clockTimer.unref?.()
}
function checkClock(){
 clearTimeout(clockTimer)
 if(!playing)return
 if(ctx.currentTime>lastClock+.001&&ctx.state!=='closed')return armClock()
 resetAudio(false)
}
function resetAudio(restart){
 stop()
 const old=ctx
 ctx=gain=compressor=null
 try{old?.close?.()?.catch(()=>{})}catch{}
 if(restart)return play()
 $('transportHint').textContent=tr('Ljudet stannade. Tryck Spela igen.|Audio stalled. Press Play again.')
}
$('restartAudio').onclick=()=>resetAudio(true)
function stop(){
 scoreSession?.finish()
 if(stroke)endStroke()
 pauseFilm()
 if(typeof finishMovie==="function")finishMovie()
 clearTimeout(clockTimer)
 cancelPreview()
 advance();offset=pos();playing=false
 if(node){
  const old=node,out=voiceGain
  old.onended=null
  out.gain.setTargetAtTime(0,ctx.currentTime,.004)
  old.onended=()=>{old.disconnect();out.disconnect()}
  try{old.stop(ctx.currentTime+.025)}catch{old.disconnect();out.disconnect()}
  node=null
 }
 buttons();redraw()
}
function play(){
 cancelPreview()
 if(playing)return stop()
 if(busy)return
 $('transportHint').textContent=''
 try{
 const resumed=audio().resume()
 if(!buffer){buffer=ctx.createBuffer(1,288000,24000);buffer.copyToChannel(demoMix(),0)}
 if(region&&(offset<from||offset>=to))offset=from
 if(offset>=duration)offset=0
 const sound=monitoredBuffer()
 node=ctx.createBufferSource();node.buffer=sound;node.loop=repeat||region
 node.loopStart=region?from:0;node.loopEnd=region?to:duration
 voiceGain=ctx.createGain();voiceGain.gain.value=0
 node.connect(voiceGain);voiceGain.connect(compressor)
 started=ctx.currentTime;ticked=0
 voiceGain.gain.setTargetAtTime(1,started,.004)
 const source=node
 node.onended=()=>{if(node===source){scoreSession?.finish();if(stroke)endStroke();pauseFilm();if(typeof finishMovie==="function")finishMovie();clearTimeout(clockTimer);advance();offset=duration;playing=false;node.disconnect();voiceGain.disconnect();node=null;buttons();redraw()}}
 resumed.catch(()=>{if(node===source)resetAudio(false)})
 node.start(0,offset);playing=true;syncFilm(offset)
 armClock()
 }catch{resetAudio(false);return}
 buttons();redraw()
}
function seek(t){const again=playing;stop();offset=region?Math.max(from,Math.min(to-.001,t)):t;if(again)play();redraw()}
$('play').onclick=$('bigPlay').onclick=play
$('seek').oninput=e=>seek(+e.target.value)
$('reset').onclick=()=>seek(0)
function volume(){if(gain)gain.gain.setTargetAtTime(muted?0:$('volume').value/100,ctx.currentTime,.015);buttons()}
$('volume').oninput=()=>{muted=false;volume()}
$('mute').onclick=()=>{muted=!muted;volume()}
$('lang').onclick=()=>{en=!en;try{localStorage.setItem('operative-loop.language',en?'en':'sv')}catch{}ui()}
$('mode').onchange=e=>{mode=+e.target.value;showCurve();controls();redraw()}
$('styleSel').onchange=e=>{
 endStroke(true);stopTracking();style=+e.target.value
 if(style===10)teachJoint=6
 if(style===12){teachJoint=visualIndex;visualManual=null}
 if(style===11){teachJoint=0;morphOverride=null}
 ui()
 if((style===9||style===10)&&(filmReady||stillImage))startTracking()
}
$('defaults').onclick=()=>{curve=3;width=10;custom.fill(-1);routes=initial.slice();inverted.fill(false);strength.fill(100);mode=1;memory=34;lead=12;bpm=120;rebuild();ui()}
$('expand').onclick=()=>{$('stage').classList.toggle('big');redraw()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('stage').classList.remove('big');redraw()}if(e.code==='Space'&&e.target===document.body){e.preventDefault();play()}})
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
window.addEventListener('pagehide',stop)
$('demoBtn').onclick=()=>{stop();initDemo();$('status').textContent='';ui()}
async function load(file,index){
 if(!file||busy)return
 if(index<0)stop()
 busy=true
 const inputs=document.querySelectorAll('input[type=file],#demoBtn')
 inputs.forEach(x=>x.disabled=true)
 $('status').textContent=tr('Analyserar lokalt …|Analysing locally …')
 try{
  if(file.size>100*1024*1024)throw Error('size')
  const decoded=await audio().decodeAudioData(await file.arrayBuffer())
  if(decoded.duration<.1||decoded.duration>600)throw Error('size')
  let mono=decoded.getChannelData(0)
  if(decoded.numberOfChannels>1){
   const right=decoded.getChannelData(1);mono=mono.slice()
   for(let j=0;j<mono.length;j++)mono[j]=(mono[j]+right[j])*.5
  }
  const analysis=trace(mono,decoded.sampleRate)
  if(index<0){
   restartLearning();repeat=false;title=file.name;buffer=decoded;duration=decoded.duration;graph=analysis
   graph.push(new Float32Array(graph[0].length),new Float32Array(graph[0].length))
   isolate(mono,decoded.sampleRate)
   stems=['',''];routes=routes.map((r,i)=>r===6||r===7?initial[i]:r)
  }else{
   const target=graph[index+6];target.fill(0);target.set(analysis[0].subarray(0,target.length))
   cached=null;userTracks[index]=decoded
   stems[index]=file.name;routes[index]=6+index
  }
  if(index<0)offset=0
  else if(monitor===6+index&&playing){stop();busy=false;play()}
  rebuild();ui();$('status').textContent=''
 }catch(e){$('status').textContent=tr(e.message==='size'?'Välj 0,1 s–10 min, max 100 MB.|Choose 0.1 s–10 min, max 100 MB.':'Kan inte läsa filen. Prova WAV eller MP3.|Unable to read file. Try WAV or MP3.')}
 finally{busy=false;inputs.forEach(x=>x.disabled=false)}
}
;['music','stemA','stemB'].forEach((id,i)=>$(id).onchange=e=>{load(e.target.files[0],i-1);e.target.value=''})
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
function wave(t){
 const el=$('wave'),w=el.clientWidth*2,h=116,c=el.getContext('2d'),x=graph[monitor]||graph[0]
 if(el.width!==w||el.height!==h){el.width=w;el.height=h}
 c.clearRect(0,0,w,h)
 for(let j=0;j<w;j+=6){
  const a=Math.floor(x.length*j/w),b=Math.ceil(x.length*(j+6)/w)
  let v=0;for(let i=a;i<b&&i<x.length;i++)v=Math.max(v,x[i])
  c.fillStyle=j/w<t/duration?'#81f1ce':'#526578';c.fillRect(j,57-v*50,4,2+100*v)
 }
 if(found.length){
  c.fillStyle='#ffcf73'
  for(const hit of found)c.fillRect(w*hit.frame/50/duration,0,Math.max(2,w*mark.len/50/duration),7)
 }
 if(region||from>0||to<duration){
  c.fillStyle='#061421b8';c.fillRect(0,0,w*from/duration,h);c.fillRect(w*to/duration,0,w,h)
  c.fillStyle='#c2abff';for(const mark of [from,to])c.fillRect(w*mark/duration-2,0,4,h)
 }
 if(!title){c.fillStyle='#ffae73';c.fillRect(w*.625,0,3,h)}
 c.fillStyle='#fff';c.fillRect(w*t/duration,0,3,h)
}
let scheduled=false
function redraw(){if(!scheduled){scheduled=true;requestAnimationFrame(frame)}}
function frame(schedule=true){
 if(schedule!==false)scheduled=false
 advance()
 const t=pos(),i=Math.min(graph[0].length-1,Math.floor(t*100))
 const focus=pair.map((state,j)=>selectFocus(state,listen.scores,i,guided(j)))
 gestureFrame(i);syncFilm(t);choreography?.draw(t);scanVideo();sweepTick(t,i);soundCursor(t);highlight(focus)
 for(const row of branchRows)row.meter.style.transform='scaleX('+graph[row.k][i]+')'
 for(let z=0;z<2;z++){
  if(soloView!=='both'&&+soloView!==z&&!movieSize(z))continue
  const k=focus[z],canvas=$(z?'twin':'view')
  let m=routes.map((r,j)=>{
   if(stroke?.j===j)return stroke.value
   const channel=r===10?(manual[z]||k):r
   if(r===9||r===10&&!channel||!graph[channel]||!plans[channel])return 0
   const [input,prediction]=style===12?accentInput(visuals[j],graph[channel],plans[channel]):[graph[channel],plans[channel]]
   if(sweepSlots.has(channel)||style===10&&j>=6&&stomp[j-6])return motionAmount(input[i],j)
   const value=interpolate(n=>response(input,prediction,Math.min(input.length-1,n),mode,lead,memory),t*100,width,custom[j]<0?curve:custom[j],mode===2)
   return motionAmount(value,j)
  })
  choreography?.drive(t,m)
  if(style===12)m=visualFrame(m,z,canvas)
  if(style===11)morphFrame(m,z)
  if(style===7)m.skeleton=liveDoll(z,t,m)
  if(scoreSession)m=scoreSession.sample(t,z,m)
  if(style===7&&movie?.guide&&movie.panels[0].z===z){
   const rows=movie.guide.frames,at=ctx.currentTime-movie.start
   if(!rows.length||at-rows.at(-1)[0]>=.016){rows.push([at,...m]);(movie.guide.bones??=[]).push(Retarget.pack(m.skeleton))}
  }
  if(who===z)document.querySelectorAll('.route .meter b').forEach((b,j)=>b.style.transform='scaleX('+m[j]+')')
  const scale=Math.min(devicePixelRatio,modelJob?1:1.6,(modelJob?560:900)/Math.max(canvas.clientWidth,canvas.clientHeight))
  const [w,h]=typeof movieSize==="function"&&movieSize(z)||[Math.round(scale*canvas.clientWidth),Math.round(scale*canvas.clientHeight)]
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const tint=(inks[manual[z]-11]||hues[manual[z]||k]).slice(1).match(/../g).map(s=>parseInt(s,16)/255)
  tint.push([0,-1,-.38,.38,1,0,-.8,.8,0,0,0,0,-1,-.35,1,-.75,.4,.7][manual[z]||k])
  painters[z]??=makeRenderer(canvas)
  painters[z](w,h,t,style,m,tint,z)
  if(style===10)poseGuides(z,canvas)
 }
 if(typeof paintMovie==="function")paintMovie(t)
 wave(t);$('seek').value=t;$('clock').textContent=stamp(t)+' / '+stamp(duration)
 if(playing&&schedule!==false)redraw()
}
window.addEventListener('resize',redraw)
function showCurve(){
 const path=Array.from({length:61},(_,i)=>(i?'L':'M')+(2+i*2)+' '+(52-48*(curve===4||!width?+(i===60):easing(i/60,curve))))
 $('line').setAttribute('d',path.join(' '))
 $('ms').textContent=width*10+' ms'
 $('curveNote').textContent=tr(mode===2?'Kurvan får läsa framtida mål. Varje rörelse kan ha en egen kurva.|The curve can read future targets. Override the curve for any gesture.':'Varje nytt mål nås gradvis. Välj Steg för direkt respons eller en egen kurva per rörelse.|Each target is approached over time. Select Step for instant response or override any gesture.')
}
function choose(k){
 advance();manual[who]=0;$('focus'+who).value=0;locks[who]=k;statusUI();redraw()
}
function attentionUI(){
 opts($('curve'),curves,curve);$('duration').value=width
 $('curve').ariaLabel=tr('Rörelsekurva|Motion curve')
 opts($('start'),['Olika start|Split start','Samma start|Same start'],split?0:1)
 $('start').ariaLabel=tr('Startvillkor|Initial conditions')
 opts($('who'),['01','02'],who);$('who').ariaLabel=tr('Välj figur|Select performer')
 $('twin').ariaLabel=tr('Figur 02|Performer 02')
 $('bands').replaceChildren()
 for(const k of channels){
  if(k>=6&&!stems[k-6])continue
  const b=document.createElement('button');b.dataset.k=k;b.style.setProperty('--band',hues[k])
  b.innerHTML=tr(names[k])+'<em></em><i class="meter"><b></b></i>'
  b.title=tr(signals[k]);b.onclick=()=>choose(k===locks[who]?0:k);$('bands').append(b)
 }
 statusUI();showCurve()
}
function highlight(focus){
 const tick=pair[0].ticks,step=Math.floor(tick/10)
 for(let j=0;j<2;j++){
  const el=$('now'+j),k=manual[j]||focus[j]
  el.textContent=k?tr(signals[k]):tr('Vila|Rest');el.style.color=inks[k-11]||hues[k]
  if(step!==painted){
   const history=pair[j].trail
   $('chart'+j).innerHTML=channels.map(n=>{
    if(!history.some(row=>row[n]>0))return ''
    const points=history.map((row,i)=>'L'+(2*(i+1))+' '+(47-46*row[n]).toFixed(1))
    return '<path stroke="'+hues[n]+'" d="M0 '+(step>240?(47-46*history[0][n]).toFixed(1):47)+points.join('')+'"/>'
   }).join('')
  }
 }
 painted=step
 $('age').textContent=(step/10).toFixed(1)+' s'
 $('phase').textContent=tr(frozen?'Vikterna är frysta|Weights frozen':split&&tick<300?'Introduktion · 3 s|Introduction · 3 s':'Lär av musiken|Learning')
 $('why').textContent=tr(manual[who]?'Manuellt · fryst|Manual · frozen':guided(who)?'Styrt fokus|Guided focus':'Fritt fokus|Free focus')
 $('auto').setAttribute('aria-pressed',String(!manual[who]&&!guided(who)))
 for(const b of $('bands').children){
  const n=+b.dataset.k,v=pair[who].weights[n]
  b.setAttribute('aria-pressed',String(!manual[who]&&focus[who]===n))
  b.querySelector('em').textContent=Math.round(100*v)+'%'
  b.querySelector('b').style.transform='scaleX('+v+')'
 }
}
$('auto').onclick=()=>choose(0)
$('who').onchange=e=>{who=+e.target.value;statusUI();redraw()}
$('freeze').onclick=()=>{advance();frozen=!frozen;statusUI();redraw()}
$('swap').onclick=()=>{
 advance()
 const saved=pair[0].weights
 pair[0].weights=pair[1].weights;pair[1].weights=saved
 for(const state of pair){state.focus=0;state.held=0}
 redraw()
}
$('clear').onclick=()=>{restartLearning();perceptionUI();statusUI();redraw()}
$('start').onchange=e=>{split=+e.target.value===0;restartLearning();perceptionUI();statusUI();redraw()}
$('repeat').onclick=()=>{
 const again=playing
 if(again)stop()
 if(region){region=false;repeat=false}else repeat=!repeat
 cutUI();statusUI();if(again)play()
}
$('curve').onchange=e=>{curve=+e.target.value;showCurve();redraw()}
$('duration').oninput=e=>{width=+e.target.value;showCurve();redraw()}

function dock(){
 const stage=$('stage'),pin=innerWidth<=900&&scrollY>Math.max(260,innerHeight*.44)
 if(!document.body.classList.contains('pinned')&&!stage.classList.contains('big'))document.body.style.setProperty('--stageH',stage.offsetHeight+'px')
 document.body.classList.toggle('pinned',pin);redraw()
}
window.addEventListener('scroll',dock,{passive:true});window.addEventListener('resize',dock)
$('stage').querySelector('.duet').onclick=()=>{if(document.body.classList.contains('pinned'))window.scrollTo(0,0)}
if(typeof wireArchive==="function")wireArchive()
wireVisual();wireMorph();wireBody();wireStage();wireTracking();wireGesture();wireFilm();wireSweep();initRecognition();wireTree()
if(typeof wireChoreography==='function')choreography=wireChoreography()
const sweepDemo=typeof location!=='undefined'&&new URLSearchParams(location.search).get('sweep')
if(sweepDemo&&typeof AudioBuffer==='function')initSweepDemo(sweepDemo)
else {
 initDemo()
 const demoMode=typeof location!=='undefined'&&new URLSearchParams(location.search).get('scene')
 style=demoMode==='face'?9:7
 if(demoMode==='visual'||demoMode==='score'||demoMode==='neural'||demoMode===null){style=12;routes=[1,4,5,9,9,9,9,9];mode=0}
 if(demoMode==='score'||demoMode==='neural')routes=[8,1,4,1,4,9,9,9]
 if(demoMode==='morph'){style=11;routes=[1,4,9,9,9,9,9,9];mode=0}
 if(demoMode==='choreography'){style=10;mode=0;routes=Array(8).fill(9)}
 if(demoMode==='body'){
  style=10;teachJoint=6;stomp[0]=true
  routes=[9,9,9,9,9,9,kickIndex(),9];$('ahead').value=0
 }
 if(demoMode==='stamp'){teachJoint=6;dollFocus=6;stomp[0]=true;routes[6]=1;routes[3]=9}
}
if(typeof wireScore==='function'){
 scoreSession=wireScore()
 $('scorePanel').open=typeof location!=='undefined'&&['body','stamp','score','neural'].includes(new URLSearchParams(location.search).get('scene'))
}
ui()
