'use strict'
const $=s=>document.getElementById(s)
let en=false
try{en=localStorage.getItem('operative-loop.language')==='en'}catch{}
const tr=s=>s.split('|')[+en]||s.split('|')[0]
const labels=['Vänster bryn|Left brow','Höger bryn|Right brow','Pupiller|Pupils','Kropp|Body','Gung|Sway','Nickning|Nod','Membran|Membrane','Mun|Mouth']
const signals=['Mix','Bas|Bass','Låg mitt|Low mids','Hög mitt|High mids','Diskant|Treble','Anslag|Attack','Spår A|Track A','Spår B|Track B','Överraskning|Surprise','Av|Off']
const initial=[1,4,0,1,2,1,4,8]
let routes=initial.slice(),strength=routes.map(()=>100),mode=1,style=0,bpm=120,lead=12,memory=34
let graph=[],plans=[],buffer=null,duration=12,offset=0,playing=false,started=0,ctx,gain,node,muted=false,title='',stems=['',''],busy=false
const draw=makeRenderer($('view')),canvas=$('view')
function opts(el,list,val){
 el.replaceChildren(...list.map((x,i)=>new Option(tr(x),i,false,i===val)))
}
function rebuild(){
 const p=Math.round(6000/bpm)
 plans=graph.slice(0,8).map(x=>plan(x,p,lead))
 graph[8]=plans[1].error
 plans[8]=plan(graph[8],p,lead)
}
function initDemo(){
 mode=1;lead=12;memory=34;strength.fill(100)
 const x=demo(24000)
 graph=trace(x,24000);graph.push(new Float32Array(1200),new Float32Array(1200))
 buffer=null;duration=12;offset=0;title='';stems=['',''];routes=initial.slice();bpm=120
 rebuild()
}
function ui(){
 document.documentElement.lang=en?'en':'sv';$('lang').textContent=en?'SV':'EN'
 document.querySelectorAll('[data-t]').forEach(x=>x.textContent=tr(x.dataset.t))
 opts($('styleSel'),['Bioljus|Biolight','Röntgen|X-ray','Pop'],style)
 opts($('mode'),['Reflex','Förväntan|Prediction','Förhandslyssna|Look ahead'],mode)
 for(let [key,label] of Object.entries({reset:'Till början|Restart',volume:'Volym|Volume',expand:'Scenläge|Stage view',styleSel:'Stil|Style',mode:'Beteende|Behaviour',seek:'Position',view:'Dansande amöba|Dancing amoeba'}))$(key).setAttribute('aria-label',tr(label))
 $('track').textContent=title||tr('Demo · Det saknade slaget|Demo · The missing beat')
 $('experiment').textContent=title?tr('Ställ in låtens tempo för att förutsäga pulsen. Ändra en koppling medan musiken spelar.|Set the track tempo to predict its pulse. Change one connection as it plays.'):tr('Vid 7,5 s uteblir slaget. Titta på vänster bryn och munnen. Spola tillbaka och jämför med Reflex.|At 7.5 s the beat drops out. Watch the left brow and mouth. Rewind and compare with Reflex.')
 $('seek').max=duration
 $('aName').textContent=stems[0]?'A · '+stems[0]:'＋ A'
 $('bName').textContent=stems[1]?'B · '+stems[1]:'＋ B'
 $('routes').replaceChildren()
 labels.forEach((name,i)=>{
  const row=document.createElement('div')
  row.className='route'
  row.innerHTML='<span>'+tr(name)+'<i class="meter"><b></b></i></span><select></select><input type="range" min="0" max="160">'
  const sel=row.querySelector('select'),slider=row.querySelector('input')
  opts(sel,signals,routes[i]);sel.setAttribute('aria-label',tr(name))
  slider.value=strength[i];slider.setAttribute('aria-label',tr(name)+tr(' styrka| strength'))
  sel.onchange=()=>{
   routes[i]=+sel.value
   if([6,7].includes(routes[i])&&!stems[routes[i]-6]){
    $('more').open=true;$('status').textContent=tr('Lägg till spår |Load track ')+(routes[i]===6?'A':'B')
    $('more').scrollIntoView({block:'nearest'})
   }else $('status').textContent=''
   redraw()
  }
  slider.oninput=()=>{strength[i]=+slider.value;redraw()}
  $('routes').append(row)
 })
 controls();buttons();redraw()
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
 range('Tempo',45,200,bpm,' bpm',v=>{bpm=v;rebuild()})
 if(mode)range('Försprång|Lead',0,28,lead,' ms',v=>{lead=v;rebuild()})
 range('Minne|Memory',0,120,memory,' ms',v=>memory=v)
 $('explain').textContent=tr(['Amöban reagerar på det den hör. Minne låter rörelser klinga av. Överraskning använder alltid pulsmodellen.|The amoeba follows the sound. Memory lets gestures decay. Surprise always uses the pulse model.','Amöban jämför de tre senaste pulserna i ditt tempo. Ett återkommande ljud kan nu ge en rörelse innan det hörs.|The amoeba compares the last three pulses at your tempo. A recurring sound can move it before you hear it.','Amöban får läsa framåt i ljudfilen. Prova vad som händer vid ett oväntat avbrott.|The amoeba reads ahead in the file. Try an unexpected break.'][mode])
}
function buttons(){
 $('play').textContent=tr(playing?'Ⅱ Paus|Ⅱ Pause':'▶ Spela|▶ Play')
 $('bigPlay').textContent=playing?'Ⅱ':'▶';$('bigPlay').ariaLabel=$('play').textContent
 $('mute').textContent=muted?'× ♪':'♪';$('mute').ariaLabel=tr(muted?'Slå på ljudet|Unmute':'Tysta|Mute')
}
function audio(){
 if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();gain=ctx.createGain();gain.connect(ctx.destination);gain.gain.value=muted?0:$('volume').value/100}
 return ctx
}
const pos=()=>playing?(ctx.currentTime-started+offset)%duration:offset
function stop(){
 offset=pos();playing=false
 if(node){node.stop();node.disconnect();node=null}
 buttons();redraw()
}
function play(){
 if(busy)return
 if(playing)return stop()
 audio().resume().catch(()=>{stop();$('status').textContent=tr('Tryck Spela igen|Press Play again')})
 if(!buffer){buffer=ctx.createBuffer(1,288000,24000);buffer.copyToChannel(demo(24000),0)}
 if(offset>=duration)offset=0
 node=ctx.createBufferSource();node.buffer=buffer;node.loop=true;node.connect(gain);started=ctx.currentTime;node.start(0,offset);playing=true
 buttons();redraw()
}
function seek(t){const again=playing;stop();offset=t;if(again)play();redraw()}
$('play').onclick=$('bigPlay').onclick=play
$('seek').oninput=e=>seek(+e.target.value)
$('reset').onclick=()=>seek(0)
function volume(){if(gain)gain.gain.setTargetAtTime(muted?0:$('volume').value/100,ctx.currentTime,.015);buttons()}
$('volume').oninput=()=>{muted=false;volume()}
$('mute').onclick=()=>{muted=!muted;volume()}
$('lang').onclick=()=>{en=!en;try{localStorage.setItem('operative-loop.language',en?'en':'sv')}catch{}ui()}
$('mode').onchange=e=>{mode=+e.target.value;controls();redraw()}
$('styleSel').onchange=e=>{style=+e.target.value;redraw()}
$('defaults').onclick=()=>{routes=initial.slice();strength.fill(100);mode=1;memory=34;lead=12;bpm=120;rebuild();ui()}
$('expand').onclick=()=>{$('stage').classList.toggle('big');redraw()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('stage').classList.remove('big');redraw()}if(e.code==='Space'&&e.target===document.body){e.preventDefault();play()}})
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
window.addEventListener('pagehide',stop)
$('demoBtn').onclick=()=>{stop();initDemo();$('status').textContent='';ui()}
async function load(file,index){
 if(!file||busy)return
 stop();busy=true
 const inputs=document.querySelectorAll('input[type=file],#demoBtn,#play')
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
   title=file.name;buffer=decoded;duration=decoded.duration;graph=analysis
   graph.push(new Float32Array(graph[0].length),new Float32Array(graph[0].length))
   stems=['',''];routes=routes.map((r,i)=>r===6||r===7?initial[i]:r)
  }else{
   const target=graph[index+6];target.fill(0);target.set(analysis[0].subarray(0,target.length))
   stems[index]=file.name;routes[index]=6+index
  }
  offset=0;rebuild();ui();$('status').textContent=''
 }catch(e){$('status').textContent=tr(e.message==='size'?'Välj 0,1 s–10 min, max 100 MB.|Choose 0.1 s–10 min, max 100 MB.':'Kan inte läsa filen. Prova WAV eller MP3.|Unable to read file. Try WAV or MP3.')}
 finally{busy=false;inputs.forEach(x=>x.disabled=false)}
}
;['music','stemA','stemB'].forEach((id,i)=>$(id).onchange=e=>{load(e.target.files[0],i-1);e.target.value=''})
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
function wave(t){
 const el=$('wave'),w=el.width=el.clientWidth*2,h=el.height=116,c=el.getContext('2d'),x=graph[0]
 for(let j=0;j<w;j+=6){
  const a=Math.floor(x.length*j/w),b=Math.ceil(x.length*(j+6)/w)
  let v=0;for(let i=a;i<b&&i<x.length;i++)v=Math.max(v,x[i])
  c.fillStyle=j/w<t/duration?'#81f1ce':'#526578';c.fillRect(j,57-v*50,4,2+100*v)
 }
 if(!title){c.fillStyle='#ffae73';c.fillRect(w*.625,0,3,h)}
 c.fillStyle='#fff';c.fillRect(w*t/duration,0,3,h)
}
let scheduled=false
function redraw(){if(!scheduled){scheduled=true;requestAnimationFrame(frame)}}
function frame(){
 scheduled=false
 const t=pos(),i=Math.floor(t*100),m=routes.map((r,j)=>r===9?0:Math.min(1,response(graph[r],plans[r],i,mode,lead,memory)*strength[j]/100))
 document.querySelectorAll('.meter b').forEach((b,j)=>b.style.transform='scaleX('+m[j]+')')
 const scale=Math.min(devicePixelRatio,1.6,1120/Math.max(canvas.clientWidth,canvas.clientHeight))
 const w=Math.round(scale*canvas.clientWidth),h=Math.round(scale*canvas.clientHeight)
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 draw(w,h,t,style,m);wave(t);$('seek').value=t;$('clock').textContent=stamp(t)+' / '+stamp(duration)
 if(playing)redraw()
}
window.addEventListener('resize',redraw)
initDemo();ui()
