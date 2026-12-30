'use strict'
// Samples are indexed in seconds on the Studio audio timeline.
const PerformanceScore=(()=>{
 const version=1,limit=12000
 const unit=v=>Number.isFinite(v)&&v>=-1&&v<=1
 function mapping(style){
  // Destination order: Possession's 8 controls, left/right lids, smile, left/right eye enlargement.
  if(style===9)return [0,1,2,3,4,5,6,7,-1,-1,-1,-1,-1]
  if(style===12)return [1,2,3,4,-1,6,-1,-1,5,5,0,-1,-1]
  if(style===11)return [-1,-1,-1,-1,-1,5,0,1,-1,-1,-1,-1,-1]
  return [0,1,2,2,style===6?-1:7,-1,-1,-1,-1,-1,style===6?7:-1,-1,-1]
 }
 function begin(style,actor,names,start){
  return {format:'operative.score',version,style,actor,names:names.slice(),start,map:mapping(style),frames:[]}
 }
 function write(s,time,values){
  const last=s.frames.at(-1)
  if(time<s.start||time-s.start>90||time<last?.[0]||s.frames.length>=limit)return false
  const row=[time,...values]
  if(last?.[0]===time)s.frames[s.frames.length-1]=row
  else s.frames.push(row)
  return true
 }
 function parse(json){
  const s=JSON.parse(json)
  const list=(a,n,fn)=>Array.isArray(a)&&a.length===n&&a.every(fn)
  if(s?.format!=='operative.score'||s.version!==version||![0,1].includes(s.actor)||
   !Number.isInteger(s.style)||s.style<0||s.style>12||!Number.isFinite(s.start)||s.start<0||
   !list(s.names,8,n=>typeof n==='string'&&n.length<=120)||
   !list(s.map,13,i=>Number.isInteger(i)&&i>=-1&&i<8)||
   !Array.isArray(s.frames)||s.frames.length<2||s.frames.length>limit)throw Error('score')
  if(s.bones!=null&&(!Array.isArray(s.bones)||s.bones.length!==s.frames.length||s.bones.some(r=>!list(r,30,v=>Number.isFinite(v)&&Math.abs(v)<5))))throw Error('bones')
  if(s.gravity!=null&&(!Number.isFinite(s.gravity)||s.gravity<0||s.gravity>2))throw Error('gravity')
  if(s.stomp!=null&&!list(s.stomp,2,v=>typeof v==='boolean'))throw Error('stamp')
  if(s.transport){
   const m=s.transport.knots
   if(m!=null&&(!Array.isArray(m)||m.length<2||m.length>4000||m.some((r,i)=>!Array.isArray(r)||![2,3].includes(r.length)||!r.every(Number.isFinite)||r[0]<0||r[1]<0||r[1]>1||i&&r[0]<m[i-1][0])))throw Error('anchors')
   const {bpm,beats,bounce,ease,lo,hi}=s.transport
   if(!Number.isFinite(bpm)||bpm<45||bpm>200||![0,1,2,4,8,16,32].includes(beats)||
    typeof bounce!=='boolean'||typeof ease!=='boolean'||!Number.isFinite(lo)||!Number.isFinite(hi)||
    lo<0||hi>1||hi-lo<.009)throw Error('timing')
  }
  let last=-1
  for(const row of s.frames){
   if(!Array.isArray(row)||row.length!==9||!Number.isFinite(row[0])||row[0]<s.start||
    row[0]-s.start>90||row[0]<=last||!row.slice(1).every(unit))throw Error('sample')
   last=row[0]
  }
  return s
 }
 function read(s,t){
  const f=s.frames
  if(t<s.start||t>f.at(-1)[0])return Array(8).fill(0)
  let a=0,b=f.length-1
  if(t<=f[0][0])return f[0].slice(1)
  while(a+1<b){const m=(a+b)>>1;if(f[m][0]<=t)a=m;else b=m}
  if(t===f[b][0])return f[b].slice(1)
  const k=(t-f[a][0])/(f[b][0]-f[a][0])
  return f[a].slice(1).map((v,i)=>v+(f[b][i+1]-v)*k)
 }
 function face(s,t){
  const values=read(s,t)
  return s.map.map(i=>i<0?0:values[i])
 }
 return {begin,write,parse,read,face,mapping}
})()
if(typeof module!=='undefined')module.exports=PerformanceScore

function wireScore(){
 const S=PerformanceScore,key='operative.score.v1'
 let saved=null,take=null,active=false,url='',notice=''
 const current=()=>soloView==='both'?who:+soloView
 const end=s=>s.frames.at(-1)[0]
 let bodyPlay=null
 const faceControls=[...anatomyLabels,'Vänster blink|Left blink','Höger blink|Right blink','Leende|Smile','Större öga V|Enlarge left eye','Större öga H|Enlarge right eye']
 function timing(){
  if(!saved)return
  saved.transport={...filmTiming,bpm}
  persist();exportFile()
 }
 function restore(){
  if(saved.transport){
   Object.assign(filmTiming,{knots:null},saved.transport)
   bpm=filmTiming.bpm;queuePlan();controls();filmUI()
  }
 }
 function persist(){
  try{localStorage.setItem(key,JSON.stringify(saved))}
  catch{notice='Minnet är fullt eller blockerat. Hämta JSON före omladdning.|Storage full or blocked. Download JSON before reloading.'}
 }
 function exportFile(){
  if(url)URL.revokeObjectURL(url)
  const blob=new Blob([JSON.stringify(saved)],{type:'application/json'})
  url=URL.createObjectURL(blob)
  const send=$('scoreDirector')
  if(send){
   send.hidden=saved.style!==7
   send.href='director.html#score='+encodeURIComponent(url)
  }
  const link=$('psSave')
  link.href=url
  link.download='operative-score.json'
  link.onclick=e=>{
   if(typeof navigator==='undefined'||!navigator.share||!navigator.canShare||typeof File==='undefined')return
   const payload={files:[new File([blob],link.download,{type:blob.type})]}
   if(!navigator.canShare(payload))return
   e.preventDefault()
   navigator.share(payload).catch(err=>{
    if(err.name!=='AbortError'){link.onclick=null;notice='Tryck igen för direkt hämtning.|Tap again to download.';uiScore()}
   })
  }
 }
 function plot(){
  const canvas=$('psPlot'),g=canvas.getContext('2d'),w=canvas.width,h=canvas.height
  const span=end(saved)-saved.start
  g.clearRect(0,0,w,h)
  for(let i=0;i<8;i++){
   const y=(i+.5)*h/8
   g.fillStyle='#283c43';g.fillRect(0,y,w,1)
   g.fillStyle=i%2?'#cea8ff':'#86f6d2'
   let prev=0
   for(const row of saved.frames){
    const x=(row[0]-saved.start)/span*w
    const v=row[i+1]*h/17
    g.fillRect(prev,y,Math.max(1,x-prev),-v)
    prev=x
   }
  }
  $('psSeek').min=saved.start;$('psSeek').max=end(saved)
 }
 $('psSeek').oninput=e=>{
  if(!saved||movie)return
  const t=+e.target.value
  if(!active)apply()
  if(!active)return
  stop();offset=Math.min(t,duration);redraw()
 }
 function uiScore(){
  $('psBody').hidden=saved?.style!==7
  if(active&&style!==(bodyPlay?10:9)){active=false;notice=''}
  $('psRecord').textContent=tr(take?'■ Avsluta och spara|■ Finish and save':'● Spela in rörelse|● Record motion')
  $('psRecord').setAttribute('aria-pressed',String(!!take))
  $('psRead').disabled=!!take
  $('psSaved').hidden=!saved||!!take
  $('psMeter').hidden=!saved||!!take
  $('psLive').hidden=$('psPlay').hidden=$('psLoop').hidden=!active

  $('psRecord').disabled=false
  $('psNote').textContent=tr(notice||(!saved?'Spela några slag och avsluta. Bara rörelser sparas.|Record a few beats and finish. Only motion is saved.':active?
   bodyPlay?'Score styr kroppen. Tryck Spela för att höra studions ljud.|Score controls the body. Press Play for Studio audio.':
   'Score styr ansiktet. Tryck Spela. Ljudet kommer från studion.|Score controls the face. Press Play. Audio comes from Studio.':
   saved.style===7?'Välj Helkropp eller öppna dansaren i Director.|Choose Full body or open the dancer in Director.':
   'Välj en målfilm eller prova på porträttet.|Choose a target clip or try the portrait.'))
  if(!saved||take)return
  plot()
  $('psInfo').textContent='0'+(saved.actor+1)+' · '+saved.start.toFixed(2)+'–'+end(saved).toFixed(2)+' s · '+saved.frames.length+' '+tr('tidsprov|samples')
  if(end(saved)>duration+.01)$('psNote').textContent+=tr(' Ladda originalspåret för hela tidslinjen.| Load the original track for the full timeline.')
  const grid=$('psRoutes')
  grid.replaceChildren()
  faceControls.forEach((name,j)=>{
   const label=document.createElement('label'),select=document.createElement('select')
   label.textContent=tr(name)
   opts(select,['Av|Off',...saved.names.map((n,i)=>(i+1)+' · '+n)],saved.map[j]+1)
   select.onchange=()=>{saved.map[j]=+select.value-1;persist();exportFile();redraw()}
   label.append(select);grid.append(label)
  })
 }
 function finish(){
  if(!take)return
  const s=take;take=null
  if(s.frames.length>1){
   saved=s;if(s.style===7){s.stomp=stomp.slice();s.gravity=dollGravity}saved.transport={...filmTiming,bpm};notice=s.style===7?'':'Sparat här. Välj målfilm eller testa på porträttet.|Saved here. Choose a clip or try the portrait.'
   persist();exportFile()
  }else notice='För kort. Spela några slag till.|Too short. Record a few beats.'
  uiScore()
 }
 function apply(loading=false,body=saved?.style===7&&style!==9){
  if(!saved||movie)return
  stop()
  if(saved.start>=duration){active=false;notice='Ladda ljudspåret som hör till rörelsen först.|Load the corresponding audio track first.';uiScore();return}
  if(region&&(saved.start<from||end(saved)>to))applyCut(false)
  offset=saved.start;active=true;notice=''
  soloView=String(saved.actor);who=saved.actor;$('cast').value=soloView
  endStroke(true);stopTracking()
  bodyPlay=body?Retarget.player(saved,S,jointRig):null
  style=body?10:9;teachJoint=0;ui()
  if(!loading&&(filmReady||stillImage))startTracking()
  redraw()
 }
 $('psRecord').onclick=()=>{
  if(take){stop();finish();return}
  if(busy)return
  active=false;notice=''
  if(!playing)play()
  if(!playing){notice='Starta uppspelningen först.|Start playback first.';uiScore();return}
  take=S.begin(style,current(),labels,pos())
  if(style===12){
   // A large expansion region deforms the whole eye, not just its pupil.
   for(const side of [0,1]){
    const f=visuals[3+side]
    if(f.kind===1&&f.rx>.065){
     take.map[2+side]=-1
     take.map[11+side]=3+side
    }
   }
  }
  uiScore();frame(false)
 }
 $('psBody').onclick=()=>apply(false,true)
 $('psUse').onclick=()=>apply(false,false)
 $('psPlay').onclick=()=>{
  if(!saved||movie)return
  stop()
  if(!active||saved.start>=duration)apply()
  if(!active)return
  offset=saved.start
  play()
 }
 $('psLoop').onclick=()=>{
  if(!active||movie||saved.start>=duration)return
  stop()
  from=saved.start;to=Math.min(duration,end(saved))
  applyCut(true);play()
 }
 $('psLive').onclick=()=>{active=false;notice='';uiScore();redraw()}
 $('psTarget').onchange=e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file||!saved||movie)return
  apply(true)
  if(active)loadStudioFilm(file,true)
 }
 $('psRead').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{
   if(file.size>4000000)throw Error()
   const s=S.parse(await file.text())
   if(take)return
   saved=s;active=false;notice='';restore();persist();exportFile()
   if(style===10&&s.style===7)apply(false,true)
  }catch{notice='Ogiltig scorefil. Välj en Studio JSON.|Invalid score. Choose a Studio JSON.'}
  uiScore();redraw()
 }
 try{const json=localStorage.getItem(key);if(json){saved=S.parse(json);restore();exportFile()}}catch{}
 function sample(t,z,m){
  if(take&&take.actor===z&&playing){
   const values=style===12?m.map((v,j)=>{
    const f=visuals[j]
    if(f.disabled||f.kind===9&&!f.clip)return 0
    return f.kind<8?(f.low+(f.high-f.low)*v)/100:v
   }):m
   if(!S.write(take,t,values))finish()
   else {
    if(take.style===7&&m.skeleton)(take.bones??=[])[take.frames.length-1]=Retarget.pack(m.skeleton)
    $('psNote').textContent='● 0'+(z+1)+' · '+(t-take.start).toFixed(2)+' / 90 s'
   }
  }
  if(saved&&!take&&z===saved.actor){
   $('psSeek').value=t
   $('psCursor').style.left=(100*Math.max(0,Math.min(1,(t-saved.start)/(end(saved)-saved.start))))+'%'
  }
  if(active&&saved&&style===(bodyPlay?10:9)){
   const face=S.face(saved,t)
   if(z===saved.actor){
    const values=S.read(saved,t)
    for(let i=0;i<8;i++){
     const bar=$('psMeter').children[i]
     bar.style.transform='scaleY('+Math.abs(values[i])+')'
     bar.style.transformOrigin=values[i]<0?'top':'bottom'
    }
   }
   if(bodyPlay){
    const values=S.read(saved,t)
    values.skeleton=bodyPlay(t)
    return values
   }
   const output=face.slice(0,8)
   output.extra=face.slice(8,11)
   output.eyes=face.slice(11)
   return output
  }
  return m
 }
 return {sample,finish,timing,ui:uiScore,check(){if(take&&(take.style!==style||take.actor!==current()))finish()}}
}
