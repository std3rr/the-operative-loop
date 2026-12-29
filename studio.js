'use strict'
const $=s=>document.getElementById(s)
let en=false
try{en=localStorage.getItem('operative-loop.language')==='en'}catch{}
const tr=s=>s.split('|')[+en]||s.split('|')[0]
const labels=['Vänster bryn|Left brow','Höger bryn|Right brow','Pupiller|Pupils','Kropp|Body','Gung|Sway','Nickning|Nod','Membran|Membrane','Mun|Mouth']
const signals=['Mix','Bas|Bass','Låg mitt|Low mids','Hög mitt|High mids','Diskant|Treble','Anslag|Attack','Spår A|Track A','Spår B|Track B','Överraskning|Surprise','Av|Off','Fokus|Focus']
const initial=[1,4,0,10,10,10,4,8]
let routes=initial.slice(),strength=routes.map(()=>100),mode=1,style=0,bpm=120,lead=12,memory=34
let graph=[],plans=[],buffer=null,duration=12,offset=0,playing=false,started=0,ctx,gain,node,muted=false,title='',stems=['',''],busy=false
const painters=['view','twin'].map(id=>makeRenderer($(id)))
function opts(el,list,val){
 el.replaceChildren(...list.map((x,i)=>new Option(tr(x),i,false,i===val)))
}
let listen,curve=3,width=10,custom=initial.map(()=>-1),compressor
let pair,locks,split=true,frozen=false,who=0,repeat=true,ticked=0,painted=-1
function restartLearning(){
 pair=[listener(),listener()];locks=[null,null];frozen=false;painted=-1
 if(playing)ticked=Math.floor((ctx.currentTime-started)*100)
}
function guided(j){return locks[j]??(split&&pair[j].ticks<300?(j?4:1):0)}
function advance(){
 if(!playing)return
 const count=Math.floor(Math.min(ctx.currentTime-started,repeat?Infinity:duration-offset)*100)
 while(ticked<count){
  const i=Math.min(graph[0].length-1,Math.floor(((offset+ticked/100)%duration)*100+1e-6))
  for(let j=0;j<2;j++)learn(pair[j],graph,listen.scores,i,guided(j),frozen)
  ticked++
 }
}
function statusUI(){
 $('freeze').textContent=tr(frozen?'Fortsätt lära|Resume learning':'Frys lärande|Freeze learning')
 $('freeze').setAttribute('aria-pressed',String(frozen))
 $('repeat').setAttribute('aria-pressed',String(repeat))
 $('repeat').ariaLabel=tr('Upprepa låten|Repeat track')
 $('auto').setAttribute('aria-pressed',String(!guided(who)))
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
 listen=attention(graph,p)

}
function initDemo(){
 restartLearning();repeat=true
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
 $('experiment').textContent=title?tr('Ställ in låtens tempo för att förutsäga pulsen. Ändra en koppling medan musiken spelar.|Set the track tempo to predict its pulse. Change one connection as it plays.'):tr('Vid 4,2 s hörs en ny ljus ton. Vid 7,5 s saknas ett slag. Följ blicken och nickningen när fokus skiftar.|At 4.2 s a high tone arrives. At 7.5 s a beat disappears. Follow the eyes and nod as attention shifts.')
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
  const how=document.createElement('select')
  opts(how,['Alla|All','╱','⌟','⌜','∿','▟'],custom[i]+1)
  how.ariaLabel=tr(name)+tr(' kurva| curve')
  Array.from(how.options).forEach((o,j)=>{if(j)o.textContent=tr(curves[j-1])})
  how.title=tr('Egen kurva eller följ alla|Own curve or follow all')
  how.onchange=()=>{custom[i]=+how.value-1;redraw()}
  row.append(how)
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
 attentionUI();controls();buttons();redraw()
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
 range('Tempo',45,200,bpm,' bpm',v=>{bpm=v;queuePlan()})
 if(mode)range('Försprång|Lead',0,28,lead,' ms',v=>{lead=v;queuePlan()})
 range('Minne|Memory',0,120,memory,' ms',v=>memory=v)
 $('explain').textContent=tr(['Amöban reagerar på det den hör. Minne låter rörelser klinga av. Överraskning använder alltid pulsmodellen.|The amoeba follows the sound. Memory lets gestures decay. Surprise always uses the pulse model.','Amöban jämför de tre senaste pulserna i ditt tempo. Ett återkommande ljud kan nu ge en rörelse innan det hörs.|The amoeba compares the last three pulses at your tempo. A recurring sound can move it before you hear it.','Amöban får läsa framåt i ljudfilen. Prova vad som händer vid ett oväntat avbrott.|The amoeba reads ahead in the file. Try an unexpected break.'][mode])
}
function buttons(){
 $('play').textContent=tr(playing?'Ⅱ Paus|Ⅱ Pause':'▶ Spela|▶ Play')
 $('bigPlay').textContent=playing?'Ⅱ':'▶';$('bigPlay').ariaLabel=$('play').textContent
 $('mute').textContent=muted?'× ♪':'♪';$('mute').ariaLabel=tr(muted?'Slå på ljudet|Unmute':'Tysta|Mute')
}
function queuePlan(){clearTimeout(pending);pending=setTimeout(()=>{rebuild();redraw()},90)}
function audio(){
 if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();gain=ctx.createGain();compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-5;compressor.knee.value=5;compressor.connect(gain);gain.connect(ctx.destination);gain.gain.value=muted?0:$('volume').value/100}
 return ctx
}
const pos=()=>playing?(repeat?(ctx.currentTime-started+offset)%duration:Math.min(duration,ctx.currentTime-started+offset)):offset
function stop(){
 advance();offset=pos();playing=false
 if(node){node.onended=null;node.stop();node.disconnect();node=null}

 buttons();redraw()
}
function play(){
 if(playing)return stop()
 if(busy)return
 audio().resume().catch(()=>{stop();$('status').textContent=tr('Tryck Spela igen|Press Play again')})
 if(!buffer){buffer=ctx.createBuffer(1,288000,24000);buffer.copyToChannel(demo(24000),0)}
 if(offset>=duration)offset=0
 node=ctx.createBufferSource();node.buffer=buffer;node.loop=repeat;node.connect(compressor);started=ctx.currentTime;ticked=0
 const source=node
 node.onended=()=>{if(node===source){advance();offset=duration;playing=false;node.disconnect();node=null;buttons();redraw()}}
 node.start(0,offset);playing=true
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
$('mode').onchange=e=>{mode=+e.target.value;showCurve();controls();redraw()}
$('styleSel').onchange=e=>{style=+e.target.value;redraw()}
$('defaults').onclick=()=>{curve=3;width=10;custom.fill(-1);routes=initial.slice();strength.fill(100);mode=1;memory=34;lead=12;bpm=120;rebuild();ui()}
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
   stems=['',''];routes=routes.map((r,i)=>r===6||r===7?initial[i]:r)
  }else{
   const target=graph[index+6];target.fill(0);target.set(analysis[0].subarray(0,target.length))
   stems[index]=file.name;routes[index]=6+index
  }
  if(index<0)offset=0
  rebuild();ui();$('status').textContent=''
 }catch(e){$('status').textContent=tr(e.message==='size'?'Välj 0,1 s–10 min, max 100 MB.|Choose 0.1 s–10 min, max 100 MB.':'Kan inte läsa filen. Prova WAV eller MP3.|Unable to read file. Try WAV or MP3.')}
 finally{busy=false;inputs.forEach(x=>x.disabled=false)}
}
;['music','stemA','stemB'].forEach((id,i)=>$(id).onchange=e=>{load(e.target.files[0],i-1);e.target.value=''})
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
function wave(t){
 const el=$('wave'),w=el.clientWidth*2,h=116,c=el.getContext('2d'),x=graph[0]
 if(el.width!==w||el.height!==h){el.width=w;el.height=h}
 c.clearRect(0,0,w,h)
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
 advance()
 const t=pos(),i=Math.min(graph[0].length-1,Math.floor(t*100))
 const focus=pair.map((state,j)=>selectFocus(state,listen.scores,i,guided(j)))
 highlight(focus)
 for(let z=0;z<2;z++){
  const k=focus[z],canvas=$(z?'twin':'view')
  const m=routes.map((r,j)=>{
   const channel=r===10?k:r
   if(r===9||r===10&&!channel)return 0
   const value=interpolate(n=>response(graph[channel],plans[channel],Math.min(graph[channel].length-1,n),mode,lead,memory),t*100,width,custom[j]<0?curve:custom[j],mode===2)
   return Math.min(1,value*strength[j]/100)
  })
  if(who===z)document.querySelectorAll('.route .meter b').forEach((b,j)=>b.style.transform='scaleX('+m[j]+')')
  const scale=Math.min(devicePixelRatio,1.6,900/Math.max(canvas.clientWidth,canvas.clientHeight))
  const w=Math.round(scale*canvas.clientWidth),h=Math.round(scale*canvas.clientHeight)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const tint=hues[k].slice(1).match(/../g).map(s=>parseInt(s,16)/255)
  tint.push([0,-1,-.38,.38,1,0,-.8,.8][k])
  painters[z](w,h,t,style,m,tint,z)
 }
 wave(t);$('seek').value=t;$('clock').textContent=stamp(t)+' / '+stamp(duration)
 if(playing)redraw()
}
window.addEventListener('resize',redraw)
function showCurve(){
 const path=Array.from({length:61},(_,i)=>(i?'L':'M')+(2+i*2)+' '+(52-48*(curve===4||!width?+(i===60):easing(i/60,curve))))
 $('line').setAttribute('d',path.join(' '))
 $('ms').textContent=width*10+' ms'
 $('curveNote').textContent=tr(mode===2?'Kurvan får läsa framtida mål. Varje rörelse kan ha en egen kurva.|The curve can read future targets. Override the curve for any gesture.':'Varje nytt mål nås gradvis. Välj Steg för direkt respons eller en egen kurva per rörelse.|Each target is approached over time. Select Step for instant response or override any gesture.')
}
function choose(k){
 advance();locks[who]=k;statusUI();redraw()
}
function attentionUI(){
 opts($('curve'),curves,curve);$('duration').value=width
 $('curve').ariaLabel=tr('Rörelsekurva|Motion curve')
 opts($('start'),['Olika start|Split start','Samma start|Same start'],split?0:1)
 $('start').ariaLabel=tr('Startvillkor|Initial conditions')
 opts($('who'),['01','02'],who);$('who').ariaLabel=tr('Välj amöba|Choose amoeba')
 $('twin').ariaLabel=tr('Amöba 02|Amoeba 02')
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
  const el=$('now'+j),k=focus[j]
  el.textContent=k?tr(signals[k]):tr('Vila|Rest');el.style.color=hues[k]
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
 $('why').textContent=tr(guided(who)?'Styrt fokus|Guided focus':'Fritt fokus|Free focus')
 $('auto').setAttribute('aria-pressed',String(!guided(who)))
 for(const b of $('bands').children){
  const n=+b.dataset.k,v=pair[who].weights[n]
  b.setAttribute('aria-pressed',String(focus[who]===n))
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
$('clear').onclick=()=>{restartLearning();statusUI();redraw()}
$('start').onchange=e=>{split=+e.target.value===0;restartLearning();statusUI();redraw()}
$('repeat').onclick=()=>{
 const again=playing
 if(again)stop()
 repeat=!repeat;statusUI();if(again)play()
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
initDemo();ui()
