'use strict'
const $=id=>document.getElementById(id),I=Impossible
let en=localStorage.getItem('operative-loop.language')==='en'
const tr=t=>t.split('|')[+en]||t.split('|')[0]
const colors=['#fff','#81f8cf','#ffb46f','#c4a4ff'],names=['Ref','A · 3.0','B · 4.0 Ref','C · 4.0 Edit']
let report=null,frame=0,running=false,loop=null,start=0,tick,tracks,metrics,els=[],demo=true,files={},urls=[]
function calibration(){
 const v=Array.from({length:240},(_,i)=>{
  let x=0
  for(const p of [12,26,38,47,63,92,98,118,144,177,200,215,221]){
   x=Math.max(x,(p===47||p===98?.34:.95)*Math.max(0,1-Math.abs(i-p)/(p===98?2:5)))
  }
  return x
 })
 return [v,...[[-2,1],[3,3],[1,0]].map(([lag,r])=>v.map((_,i)=>{
  let y=0
  for(let k=-r;k<=r;k++)y+=(v[i-lag+k]||0)/(2*r+1)
  return y
 }))]
}
const valid=rows=>Array.isArray(rows)&&rows.length===4&&rows.every(r=>Array.isArray(r)&&r.length===240&&r.every(Number.isFinite))
function setup(rows,isDemo){
 if(!valid(rows))throw Error()
 stop();demo=isDemo;frame=0;loop=null;$('loop').setAttribute('aria-pressed','false')
 urls.forEach(u=>URL.revokeObjectURL(u));urls=[]
 tracks=rows.map(I.norm);metrics=rows.map(row=>I.measure(rows[0],row))
 $('stage').replaceChildren()
 els=rows.map((row,j)=>{
  const card=document.createElement('div'),b=document.createElement('b'),file=files[j]
  card.className='card';b.textContent=names[j];b.style.color=colors[j]
  const e=document.createElement(file?'video':'canvas')
  if(file){
   e.playsInline=true;e.muted=true;e.preload='auto'
   const url=URL.createObjectURL(file);urls.push(url);e.src=url
   e.onloadedmetadata=()=>paint()
   e.onerror=()=>{$('msg').textContent=tr('Kunde inte spela filmen|Video playback failed')}
  }else{e.width=300;e.height=400}
  card.append(b,e);$('stage').append(card);return e
 })
 ui();paint()
}
function ui(){
 document.documentElement.lang=en?'en':'sv'
 $('lang').textContent=en?'SV':'EN'
 document.querySelectorAll('[data-t]').forEach(n=>n.textContent=tr(n.dataset.t))
 $('play').textContent=running?tr('Ⅱ Paus|Ⅱ Pause'):tr('▶ Spela|▶ Play')
 $('target').hidden=!report?.head
 $('miss').disabled=!metrics.some(m=>m.hits<m.total)
 $('axis').textContent=$('target').value==='head'?tr('Huvudets sidledsrörelse · 8 s|Horizontal head movement · 8 s'):tr('Sidled · foten till höger i bild · 8 s|Horizontal motion · screen-right foot · 8 s')
 $('source').textContent=demo?tr('Övning med simulerade kurvor. Kan du hitta de två små rycken? Inga Kling-resultat visas.|Simulated practice traces. Can you spot the two small kicks? No Kling results shown.'):tr('Lokal mätning · 30 tidsprov/s|Local measurement · 30 samples/s')
 const fmt=x=>x==null?'–':x.toFixed(3)
 $('stats').replaceChildren()
 metrics.slice(1).forEach((m,j)=>{
  const row=document.createElement('tr')
  const raw=!$('align').checked
  for(const txt of [names[j+1],fmt(raw?m.raw:m.corr),fmt(raw?m.rawSpeed:m.speed),Math.round(1000*m.shift/30),m.hits+'/'+m.total,m.snap==null?'–':Math.round(m.snap*100)+'%']){
   const cell=document.createElement('td');cell.textContent=txt;row.append(cell)
  }
  row.firstChild.style.color=colors[j+1];$('stats').append(row)
 })
}
function draw(e,x,color){
 const g=e.getContext('2d')
 if($('target').value==='head'){
  g.fillStyle='#101b27';g.fillRect(0,0,300,400)
  g.fillStyle='#425970';g.beginPath();g.ellipse(150,330,116,100,0,0,Math.PI*2);g.fill()
  g.fillStyle=color;g.beginPath();g.arc(92+x*116,170,54,0,Math.PI*2);g.fill();return
 }
 const hip=[150,209],neck=[150-x*12,98],end=[194+x*83,346-x*70],knee=[189+x*54,275-x*53]
 g.fillStyle='#101b27';g.fillRect(0,0,300,400)
 const line=(a,b,w,c)=>{g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.stroke()}
 line([14,370],[286,370],2,'#294054')
 for(let s of [-1,1]){
  const shoulder=[neck[0]+s*34,106],el=[neck[0]+s*54,156]
  line(shoulder,el,18,'#738ca0');line(el,[el[0]+s*14,208],14,'#536d86')
 }
 line([132,209],[108,282],28,'#63798f');line([108,282],[91,354],21,'#425970');line([91,354],[71,359],14,'#9bafbf')
 line(hip,neck,56,'#668098');line(neck,[neck[0],66],16,'#a5bacd');line([neck[0],57],[neck[0],61],45,'#adbeca')
 line([165,209],knee,26,color);line(knee,end,18,color);line(end,[end[0]+15,end[1]+4],13,color)
}
const offset=j=>$('align').checked?metrics[j].shift:0
function paint(){
 $('time').textContent=(frame/30).toFixed(2)+' s · '+frame
 $('seek').value=frame
 const c=$('plot'),g=c.getContext('2d'),X=i=>18+1564*i/239
 g.clearRect(0,0,1600,270);g.fillStyle='#283948'
 for(let i=0;i<240;i+=15)g.fillRect(X(i),10,2,250)
 if(loop!=null){g.fillStyle='#ffffff18';g.fillRect(X(loop-9),0,X(18)-18,270)}
 tracks.forEach((v,j)=>{
  const i=Math.max(0,Math.min(239,frame+offset(j))),e=els[j]
  if(e.tagName==='VIDEO'){
   if(e.readyState&&Math.abs(e.currentTime-i/30)>(running&&!e.paused?.065:.012))e.currentTime=i/30
  }else draw(e,v[i],colors[j])
  g.beginPath();g.lineWidth=j?4:6;g.strokeStyle=colors[j]
  v.forEach((y,k)=>g.lineTo(X(k-offset(j)),222-168*y));g.stroke()
 })
 g.fillStyle='#efffff';g.fillRect(X(frame)-2,0,4,270)
}
function stop(){
 running=false;cancelAnimationFrame(tick)
 for(const e of els)e.pause?.()
 if(tracks)ui()
}
function play(){
 const rate=+$('rate').value
 if(frame>=239)frame=0
 running=true;start=performance.now()-1000*frame/(30*rate)
 for(const e of els)if(e.tagName==='VIDEO'){e.playbackRate=rate;e.play().catch(()=>{})}
 ui()
 function step(now){
  if(!running)return
  frame=Math.floor(Math.max(0,now-start)*30*rate/1000)
  if(loop!=null&&frame>Math.min(loop+9,239)){frame=Math.max(0,loop-9);start=now-frame*1000/(30*rate)}
  if(frame>239){frame=239;stop();paint();return}
  paint();tick=requestAnimationFrame(step)
 }
 tick=requestAnimationFrame(step)
}
function seek(f){
 stop();frame=Math.max(0,Math.min(239,Math.round(f)))
 if(loop!=null)loop=frame
 paint()
}
$('back').onclick=()=>seek(frame-1);$('next').onclick=()=>seek(frame+1)
$('seek').oninput=e=>seek(+e.target.value)
$('plot').onclick=e=>seek((1600*e.offsetX/e.target.clientWidth-18)*239/1564)
$('play').onclick=()=>running?stop():play()
$('lang').onclick=()=>{en=!en;ui()}
$('rate').onchange=()=>{if(running){stop();play()}}
$('align').onchange=()=>{ui();paint()}
$('hit').onclick=()=>{const peaks=metrics[0].sharp.slice().sort((a,b)=>a-b);seek(peaks.find(x=>x>frame)??peaks[0]??0)}
$('loop').onclick=()=>{loop=loop==null?frame:null;$('loop').setAttribute('aria-pressed',String(loop!=null));paint()}
$('miss').onclick=()=>{
 const missed=metrics.flatMap((m,j)=>m.events.filter(e=>e.match==null).map(e=>[e.i,j])).sort((a,b)=>a[0]-b[0])
 if(!missed.length)return
 const [i,j]=missed.find(a=>a[0]>frame)||missed[0]
 $('align').checked=true;seek(i)
 $('msg').textContent=names[j]+tr(' · ingen träff vid | · no match at ')+(i/30).toFixed(2)+' s'
}
$('target').onchange=()=>{
 const i=frame
 setup($('target').value==='head'?report.head:report.tracks,false)
 seek(i);$('msg').textContent=''
}
$('reset').onclick=()=>{report=null;$('target').value='foot';files={};$('msg').textContent='';setup(calibration(),true)}
$('load').onchange=async e=>{
 const all=Array.from(e.target.files);e.target.value=''
 try{
  const log=all.find(f=>/\.json$/i.test(f.name))
  if(log&&log.size>500000)throw Error()
  const input=log?JSON.parse(await log.text()):report
  const rows=input?.tracks
  if(!valid(rows)||input.head&&!valid(input.head))throw Error()
  if(!log&&demo)throw Error()
  const next=log?{}:{...files}
  for(const f of all){
   const key=/^Dance-([RABC])\.mp4$/i.exec(f.name)?.[1]?.toUpperCase()
   if(key)next['RABC'.indexOf(key)]=f
  }
  if(!log&&Object.keys(next).length===0)throw Error()
  report=input;$('target').value='foot';files=next;setup(rows,false);$('msg').textContent=Object.keys(files).length+' / 4 MP4'
 }catch{$('msg').textContent=tr('Välj mätfilen först. Behåll namnen Dance-R, A, B, C.|Choose the trace file first. Keep filenames Dance-R, A, B, C.')}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
setup(calibration(),true)
