// The song is always the clock. Each occurrence has a separate visual in point.
const Scenes=(()=>{
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
 function time(row,pos,duration){
  const end=Math.max(0,duration-.04),start=clamp(+row.offset||0,0,end)
  const elapsed=pos-row.start
  if(elapsed<0&&duration>0)return Math.min(end,row.hold?Math.max(0,start+elapsed):((start+elapsed)%duration+duration)%duration)
  return Math.min(end,start+(row.hold?elapsed:elapsed%(duration-start)))
 }
 function crop(w,h,ratio,{x=.5,y=.5,zoom=1}){
  const height=Math.min(h,w/ratio)/zoom,width=height*ratio
  return {x:clamp(x*w-width/2,0,w-width),y:clamp(y*h-height/2,0,h-height),w:width,h:height}
 }
 const labels={portrait:'Porträtt|Portrait',possess:'Possession',doll:'3D-docka|3D puppet',photo:'Dansare|Dancer',face:'Ansikte|Face',bones:'Leder|Joints',clip:'Video',close:'Närbild|Close-up'}
 const label=(row,tr)=>tr(labels[row.scene]||'Standard|Default')
 const bodyHead=row=>!!row&&['','photo','doll'].includes(row.scene||'')
 const facial=row=>['face','portrait','possess'].includes(row?.scene)
 const usesFile=row=>['clip','close','possess'].includes(row?.scene)
 const features=['Mun|Mouth','Pupiller|Pupils','Vänster bryn|Left brow','Huvud|Head','Höger bryn|Right brow']
 function preset(tracks){
  const find=(pattern,fallback)=>{const index=tracks.findIndex(s=>pattern.test(s.name));return index<0?fallback:index}
  const kick=find(/kick|bastrumma/i,find(/drum|trumm/i,0)),snare=find(/snare|virvel|clap/i,1)
  const voice=typeof LipSync!=='undefined'?LipSync.vocal(tracks):find(/vocals?|vox|voice|sång|röst/i,-1)
  return {0:voice,1:find(/hat|cymbal|perc/i,2),2:kick,3:find(/bass|^bas[. _-]/i,3),4:snare}
 }
 function level(track,t,monitor,grid){
  const samples=track?.buf
  if(samples){
   const x=samples.getChannelData(0),i=Math.floor(t*samples.sampleRate)
   let amp=0
   for(let j=i;j<Math.min(x.length,i+800);j+=4)amp=Math.max(amp,Math.abs(x[j]))
   return Math.min(1,Math.sqrt(amp))
  }
  if(!track&&monitor)return Math.sqrt(monitor.levels[Math.floor(t*20)]||0)
  const hits=track?.hits||grid?.hits||[]
  let i=hits.length-1
  while(i>=0&&hits[i]>t)i--
  return i<0?0:Math.exp((hits[i]-t)*8)
 }
 // Pupil size, left brow, right brow, left lid closure, right closure, smile, nose lift.
 const moods={
  neutral:[0,0,0,0,0,0,0],
  stink:[-.15,-.54,-.22,.78,.46,-.76,.94],
  curious:[.22,.86,-.18,-.22,.31,.25,.04],
  delight:[.18,.34,.34,.36,.36,.94,.18],
  glare:[-.24,-.62,-.62,.35,.35,-.42,.16],
  shock:[.75,.93,.93,-.7,-.7,-.1,0],
  dreamy:[.14,.02,.08,.72,.69,.32,0]
 }
 // 10 ms RMS bins. Cache by source identity, never by playback position.
 const levels=new WeakMap(),curves=new WeakMap()
 function envelope(source,r,t){
  if(!source||t<0)return 0
  let input=levels.get(source)
  if(!input){
   const data=source.samples||source.buf?.getChannelData(0)
   if(data){
    const step=Math.max(1,Math.round((source.rate||source.buf.sampleRate)/100))
    input=new Float32Array(Math.ceil(data.length/step))
    for(let i=0;i<input.length;i++){
     let sum=0
     for(let j=i*step;j<Math.min(data.length,i*step+step);j++)sum+=data[j]*data[j]
     input[i]=Math.sqrt(sum/step)
    }
    const sorted=input.filter(x=>x>.001).sort(),peak=Math.max(.003,sorted[Math.floor(sorted.length*.95)]||0)
    for(let i=0;i<input.length;i++)input[i]=clamp((input[i]/peak-.035)/.965,0,1)
   }else{
    const hits=source.hits||[]
    input=new Float32Array(Math.ceil((hits.at(-1)||0)*100)+10)
    for(const h of hits)input.fill(source.energy?.get(h)??1,Math.round(h*100),Math.round(h*100)+8)
   }
   levels.set(source,input)
  }
  const attack=r.attack??90,release=r.release??450
  let cache=curves.get(r)
  if(!cache||cache.input!==input||cache.attack!==attack||cache.release!==release){
   const a=attack?Math.pow(.1,10/attack):0,b=release?Math.pow(.1,10/release):0
   const out=new Float32Array(input.length+1)
   for(let i=0;i<input.length;i++){
    const k=input[i]>out[i]?a:b
    out[i+1]=input[i]+(out[i]-input[i])*k
   }
   cache={input,out,attack,release};curves.set(r,cache)
  }
  const x=t*100,j=Math.floor(x),out=cache.out
  if(x<=input.length)return out[j]+((out[j+1]??out[j])-out[j])*(x-j)
  return release?out.at(-1)*Math.pow(.1,(input.length-x)*10/release):0
 }
 // Timeline lookup works for scrubbing, variable frame rates and isolated exports.
 const mixHits=new WeakMap()
 function attacks(source){
  if(!source)return []
  if(source.hits)return source.hits
  if(!source.samples)return []
  if(!mixHits.has(source))mixHits.set(source,Memory.hits(source.samples,source.rate))
  return mixHits.get(source)
 }
 function nextHit(hits,t){
  let a=0,b=hits.length
  while(a<b){
   const i=(a+b)>>1
   if(hits[i]<t)a=i+1
   else b=i
  }
  return a
 }
 function prepareMood(hits,r,t){
  const i=nextHit(hits,t),release=r.release??450
  const gap=(hits[i]-t)*1000
  const x=i<hits.length?clamp(1-gap/r.advance,0,1):0
  const rise=x*x*(3-2*x)
  const tail=i&&release?Math.pow(.1,(t-hits[i-1])*1000/release):0
  // Keep the stronger of overlapping movements. Never add two accents into an early peak.
  return Math.max(rise,tail)
 }
 function mixMood(row,tracks,monitor,t,show){
  const v=moods.neutral.slice()
  let total=0
  for(const [name,r] of Object.entries(row.moodRoutes||{})){
   if(!moods[name]||name==='neutral')continue
   const source=r.track===-1?monitor:tracks[r.track]
   const level=r.track===-2?1:r.advance>0?prepareMood(attacks(source),r,t):envelope(source,r,t)
   const amount=level*r.depth/100
   total+=amount
   if(show)show(name,amount)
   moods[name].forEach((value,i)=>v[i]+=amount*value)
  }
  return v.map(x=>x/Math.max(1,total))
 }
 function expression(row,source,mixed){
  const v=source.slice(),m=mixed||moods[row.mood]||moods.neutral,k=mixed?1:(row.moodDepth??80)/100
  for(const [j,key] of [1,2,4,5,6].entries()){
   const offset=m[j]*k
   if(source[key]==null&&key<5&&!offset)continue
   v[key]=clamp((source[key]||0)*(row.faceDepth?.[key]??100)/100+offset,-1,1.25)
  }
  v[7]=m[5]*k;v[8]=m[6]*k
  return v
 }
 function face(g,w,h,p,values,t,shape){
  const [energy,eyes,left,head,right]=values
  const tilt=clamp(head==null?(p[12][0]-p[13][0])*4:head*.45,-.48,.48)
  const oval=(x,y,a,b,c)=>{g.beginPath();g.ellipse(x,y,a,b,0,0,2*Math.PI);g.fillStyle=c;g.fill()}
  g.save();g.translate(w/2+tilt*w*.14,h*.47+(p[12][1]-.2)*h*.38)
  g.scale(w/600,h/800);g.rotate(tilt)
  oval(0,396,296,145,'#235261')
  oval(0,0,213,268,'#7ae4c7');oval(0,10,199,251,'#102735')
  const blink=Math.min(1,Math.abs(Math.sin(t*.92+.7))*15)
  for(const d of [-1,1]){
   const x=d*83,drive=d<0?left:right,brow=drive==null?(p[d<0?2:5][1]-p[13][1])*68-energy*12:-32*drive
   const lid=blink*clamp(1-(values[d<0?5:6]||0),.02,1.4)
   oval(x,-33,56,2+lid*34,'#e1fff6')
   oval(x+tilt*24,-33,16+eyes*9,lid*(19+eyes*9),'#091721')
   g.save();g.translate(x,-108+clamp(brow,-32,20));g.rotate(d*values[8]*-.24)
   g.fillStyle='#ffbe85';g.fillRect(-48,0,96,12);g.restore()
  }
  if(values[7]){
   g.strokeStyle='#ffb57d';g.lineWidth=7;g.beginPath();g.moveTo(-78,109-values[7]*38)
   g.quadraticCurveTo(0,109+values[7]*38,78,109-values[7]*38);g.stroke()
  }
  oval(0,109,66+shape.wide*21,10+shape.open*55,'#ffb57d')
  oval(0,109,56+shape.wide*21,3+shape.open*49,'#07141c')
  g.restore()
 }
 function create($,tr,active,update,paint){
  const files=new Map(),players=new Map()
  const key=f=>JSON.stringify([f.name,f.size,f.lastModified])
  let current=null,pending,tracker,loading=false,last=0,focus=null
  const get=id=>$('scene'+id)
  const note=s=>get('Note').textContent=tr(s)
  let demoModel,figure=null,portrait,portraitLoading=false,render,failure=false,loadError=false
  function still(){
   if(!portraitLoading){
    portraitLoading=true
    const img=new Image()
    img.onload=()=>{
     portrait=document.createElement('canvas');portrait.width=234;portrait.height=312
     portrait.getContext('2d').drawImage(img,405,74,234,312,0,0,234,312)
     paint()
    }
    img.src='assets/images/dancer.webp'
   }
   return portrait
  }
  async function start(){
   if(loading||tracker)return
   loadError=false;loading=true;get('Start').disabled=true
   note('Hämtar ansiktsmodell …|Loading face model …')
   try{tracker=await openVision(false);note('Modell klar. Söker ansikte …|Ready. Looking for a face …')}
   catch{loadError=true;note('Kunde inte hämta modellen. Kontrollera nätet och försök igen.|Model unavailable. Check your connection and retry.')}
   finally{loading=false;get('Start').disabled=false;paint()}
  }
  get('Start').onclick=()=>{if(!tracker)return start();for(const a of players.values())a.scan=null;paint()}
  for(const [id,key] of [['Depth','depth'],['Strength','strength'],['Angle','yaw'],['Twist','twist'],['Reach','reach'],['Lift','lift']]){
   get(id).oninput=e=>{const row=active();if(!row)return;row[key]=+e.target.value;get(id+'Val').value=row[key]+(id==='Angle'||id==='Twist'?'°':'%');paint()}
  }
  for(const [id,key] of [['Turn','turnTrack'],['Kick','kickTrack'],['Spin','spin']])get(id).onchange=e=>change({[key]:+e.target.value})
  get('HeadZoom').oninput=e=>{
   const row=active();if(!row)return
   row.headZoom=+e.target.value;get('HeadValue').value=row.headZoom+'×';paint()
  }
  function previewMood(source,r,t){
   const hits=attacks(source),i=nextHit(hits,t)
   const canvas=$('moodCurve'),g=canvas.getContext('2d'),w=canvas.width,h=canvas.height
   const span=Math.max(2,r.advance/1000+1),left=t-.28*span
   const x=s=>(s-left)*w/span
   g.clearRect(0,0,w,h)
   g.fillStyle='#ffcb84'
   for(let j=nextHit(hits,left);j<hits.length&&hits[j]<left+span;j++)g.fillRect(x(hits[j]),5,2,h-10)
   g.beginPath()
   for(let k=0;k<=w;k+=3){
    const s=left+k*span/w,y=h-7-(h-14)*prepareMood(hits,r,s)*r.depth/100
    if(!k)g.moveTo(k,y);else g.lineTo(k,y)
   }
   g.lineWidth=4;g.strokeStyle='#cbb3ff';g.stroke()
   g.fillStyle='#83f0cc';g.fillRect(x(t)-2,0,4,h)
   const status=$('moodNext')
   const text=!hits.length?tr('Inga anslag hittades. Prova ett annat spår.|No hits detected. Try a different track.'):
    i===hits.length?tr('Inga fler anslag|No more hits'):tr('Nästa anslag · |Next hit · ')+hits[i].toFixed(3)+' s'
   if(status.textContent!==text)status.textContent=text
  }
  let moodMeter,faceLights=[]
  function faceRows(row,tracks){
   faceLights=[]
   const panel=$('faceRack')
   panel.hidden=!(bodyHead(row)||facial(row))
   if(panel.hidden)return
   $('faceSection').textContent=get('Title').textContent
   function editMood(){
    const name=row.mood||'neutral',r=row.moodRoutes?.[name]
    const mode=r?.track??(row.moodRoutes?-3:-2)
    $('moodControls').hidden=name==='neutral'
    $('moodActive').hidden=name==='neutral'
    $('moodSource').replaceChildren(new Option(tr('Av|Off'),'-3'),new Option(tr('Konstant|Constant'),'-2'),new Option(tr('Hela mixen|Full mix'),'-1'),...tracks.map((s,i)=>new Option(s.name,String(i))))
    $('moodSource').value=String(mode)
    $('moodTimes').hidden=mode< -1
    $('moodDepth').value=r?.depth??row.moodDepth??80
    $('moodValue').value=$('moodDepth').value+'%'
    function modeUI(ms){
     $('moodAttackWrap').hidden=ms>0
     $('moodPreview').hidden=!(ms>0)
     $('moodAdvanceVal').value=ms>0?ms+' ms':tr('Av|Off')
    }
    modeUI(r?.advance??0)
    for(const [id,key,def] of [['Advance','advance',0],['Attack','attack',90],['Release','release',450]]){
     $('mood'+id).value=r?.[key]??def
     $('mood'+id+'Val').value=$('mood'+id).value+' ms'
     $('mood'+id).oninput=e=>{
      if(!row.moodRoutes?.[name])return
      row.moodRoutes[name][key]=+e.target.value
      $('mood'+id+'Val').value=e.target.value+' ms'
      if(key==='advance')modeUI(+e.target.value)
      paint()
     }
    }
    for(const ms of [0,150,500]){
     $('advance'+ms).onclick=()=>{
      const el=$('moodAdvance');el.value=ms;el.oninput({target:el})
     }
    }
    $('moodSource').onchange=e=>{
     const track=+e.target.value
     row.moodRoutes??={}
     if(track===-3)delete row.moodRoutes[name]
     else row.moodRoutes[name]={track,depth:+$('moodDepth').value,advance:+$('moodAdvance').value,attack:+$('moodAttack').value,release:+$('moodRelease').value}
     editMood();paint()
    }
    $('moodDepth').oninput=e=>{
     row.moodDepth=+e.target.value
     if(row.moodRoutes?.[name])row.moodRoutes[name].depth=row.moodDepth
     $('moodValue').value=row.moodDepth+'%';paint()
    }
    const meters={}
    const entries=Object.entries(row.moodRoutes||{})
    $('moodActive').replaceChildren(...entries.map(([key,binding])=>{
     const b=document.createElement('button'),bar=document.createElement('meter')
     const title=Array.from($('faceMood').options).find(o=>o?.value===key)?.textContent||key
     b.textContent=title+' · '+(binding.track===-2?tr('Konstant|Constant'):binding.track===-1?'Mix':tracks[binding.track]?.name||'—')
     if(binding.advance>0&&binding.track!==-2)b.textContent+=' · '+binding.advance+' ms'
     b.onclick=()=>{row.mood=key;$('faceMood').value=key;editMood();paint()}
     bar.min=0;bar.max=1;bar.value=0;meters[key]=bar;b.append(bar);return b
    }))
    moodMeter=(key,value)=>{if(meters[key])meters[key].value=value}
   }
   $('faceMood').value=row.mood||'neutral'
   $('faceMood').onchange=e=>{
    row.mood=e.target.value
    editMood();paint()
   }
   editMood()
   $('faceRows').replaceChildren(...[5,6,2,4,1].map(j=>{
    const title=tr(j===5?'Vänster öga|Left eye':j===6?'Höger öga|Right eye':features[j])
    const lane=document.createElement('div'),label=document.createElement('strong')
    label.textContent=title
    function control(tag,name){
     const el=document.createElement(tag)
     el.setAttribute('aria-label',title+' · '+tr(name))
     return el
    }
    const source=control('select','Ljud|Sound'),pads=control('div','Åtta steg|Eight steps')
    const meter=control('output','Styrka|Depth'),depth=control('input','Styrka|Depth')
    const choice=row.faceTracks?.[j]??(j===1?-1:-2)
    source.replaceChildren(...(j===1?[]:[new Option(tr(j>=5?'Vila|Rest':'Rörelse|Motion'),'-2')]),new Option(tr('Hela mixen|Full mix'),'-1'),...tracks.map((s,i)=>new Option((i+1)+' · '+s.name,String(i))))
    source.value=String(choice)
    const patch=(key,value)=>{row[key]??={};row[key][j]=value}
    source.onchange=e=>{patch('faceTracks',+e.target.value);update()}
    pads.className='steps'
    Flow.steps(pads,choice===-2?'00000000':row.faceCadence?.[j]||'all',tr,value=>{
     if(choice===-2)patch('faceTracks',0)
     patch('faceCadence',value);update()
    })
    if(choice!==-2){
     const hits=(tracks[choice]||tracks[0]).hits
     let prior=-1
     faceLights.push(t=>{
      const i=Flow.hitIndex(hits,row.start,t,tracks[0].grid)%8
      if(prior===i)return
      if(prior>=0)pads.children[prior].classList.toggle('now',false)
      if(i>=0)pads.children[i].classList.toggle('now',true)
      prior=i
     })
    }
    depth.type='range';depth.min=-120;depth.max=120;depth.step=5;depth.value=row.faceDepth?.[j]??100
    function readout(){
     const v=+depth.value
     meter.value=tr(v===0?'Av|Off':j===1?(v>0?'Större|Larger':'Mindre|Smaller'):j>=5?(v>0?'Knip|Squint':'Öppna|Widen'):(v>0?'Höj|Raise':'Sänk|Lower'))+' '+Math.abs(v)+'%'
    }
    depth.oninput=()=>{patch('faceDepth',+depth.value);readout();paint()}
    readout()
    lane.append(label,source,pads,meter,depth)
    return lane
   }))
  }
  $('openFaceRack').onclick=()=>$('faceRack').scrollIntoView?.({block:'start'})
  function show(row,tracks){
   if(!row)return
   if(!files.has(row.file))get('Thumb').getContext('2d').clearRect(0,0,240,get('Thumb').height)
   faceRows(row,tracks)
   const video=usesFile(row)
   get('Type').value=row.scene||''
   if($('stage').style)$('stage').style.touchAction=row.scene==='doll'?'pan-y':''
   if(get('Live').style)get('Live').style.touchAction=row.scene==='doll'?'pan-y':''
   get('Video').hidden=!video
   get('CloseHead').hidden=!bodyHead(row)
   get('HeadValue').value=(row.headZoom||1)+'×'
   get('HeadZoom').value=row.headZoom||1
   get('Mouth').hidden=!facial(row)&&!bodyHead(row)
   get('Lip').checked=row.lip!==false
   get('Delay').value=row.delay||0
   get('DelayVal').value=(row.delay||0)+' ms'
   Flow.steps(get('Steps'),row.moveCadence||row.cadence,tr,value=>change({moveCadence:value}))
   Flow.options(get('Cadence'),tr,row.moveCadence,'Ärv sektion|Inherit section')
   get('Move').value=row.move||'base';get('Look').value=row.look||'rig'
   const input=tracks[row.faceTracks?.[0]??row.voice??-1]
   if((facial(row)||bodyHead(row))&&row.lip!==false&&input?.buf&&!input.analysis)LipSync.start(input).then(paint)
   get('Preset').onclick=()=>{
    const faceTracks=preset(tracks)
    change({faceTracks,voice:faceTracks[0]},row)
   }
   get('Start').hidden=row.scene!=='possess'
   get('Doll').hidden=row.scene!=='doll'
   get('Volume').hidden=row.look!=='avatar'
   if(row.look==='avatar')get('Model').textContent=tr(!figure?'Demo · ladda en helkroppsbild för egen figur.|Demo · load a full-body image for your own character.':figure.back?'3D · egen ryggbild|3D · custom back view':figure.manual?'Manuell 3D · justera med Passa in leder.|Manual 3D · adjust with Fit joints.':figure.model?'3D från silhuett · uppskattad rygg.|3D from silhouette · estimated back.':'Välj Passa in leder för en helkroppsbild.|Use Fit joints with a full-body image.')
   for(const [id,key,def] of [['Depth','depth',100],['Strength','strength',85],['Angle','yaw',0],['Twist','twist',0],['Reach','reach',24],['Lift','lift',0]]){
    get(id).value=row[key]??def
    get(id+'Val').value=get(id).value+(id==='Angle'||id==='Twist'?'°':'%')
   }
   get('Spin').value=String(row.spin??0)
   for(const [id,key] of [['Turn','turnTrack'],['Kick','kickTrack']]){
    get(id).replaceChildren(new Option(tr('Av|Off'),'-2'),new Option(tr('Hela mixen|Full mix'),'-1'),...tracks.map((s,i)=>new Option(s.name,i)))
    get(id).value=String(row[key]??-2)
   }
   get('Voice').replaceChildren(new Option(tr('Hela mixen|Full mix'),'-1'),...tracks.map((s,i)=>new Option(s.name,i)))
   get('Voice').value=String(row.faceTracks?.[0]??row.voice??-1)
   get('Clip').replaceChildren(new Option(tr('Välj film|Select clip'),''),...[...files].map(([id,f])=>new Option(f.name,id)))
   get('Clip').value=files.has(row.file)?row.file:''
   get('Offset').value=row.offset||0
   get('Hold').checked=!!row.hold
   get('Focus').hidden=row.scene!=='close'
   get('Zoom').value=row.zoom||2
   get('Follow').checked=!!row.follow&&!!tracker
   get('Note').textContent=video&&!files.has(row.file)?(row.filename?tr('Välj igen · |Relink · ')+row.filename:tr('Lägg till en film.|Add a clip.')):''
  }
  for(const canvas of [$('stage'),get('Live')]){
   let hold=null
   canvas.onpointerdown=e=>{
    const row=active()
    if(row?.scene!=='doll'||!e.isPrimary)return
    hold={row,start:e.clientX,angle:row.yaw||0}
    canvas.setPointerCapture(e.pointerId)
   }
   canvas.onpointermove=e=>{
    if(!hold||hold.row!==active()||!e.isPrimary)return
    const yaw=hold.angle+360*(e.clientX-hold.start)/canvas.clientWidth
    get('Angle').value=Math.round(((yaw+180)%360+360)%360-180)
    get('Angle').oninput({target:get('Angle')})
   }
   canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{hold=null}
  }
  function change(fields,row=active()){
   if(!row)return
   Object.assign(row,fields);focus=null;update()
  }
  function assign(id,row){
   const f=files.get(id)
   change({scene:usesFile(row)?row.scene:'clip',file:id,filename:f?.name,elasticFile:null,offset:0,x:.5,y:.5},row)
   if(f&&row.scene==='possess')start()
  }
  get('Type').onchange=e=>{
   const scene=e.target.value,row=active()
   if(usesFile({scene})&&!row.file&&files.size){
    row.scene=scene;assign(files.keys().next().value,row)
   }else change({scene})
   if(scene==='possess'&&files.has(row.file))start()
  }
  get('Add').onclick=()=>{pending=active()}
  get('Add').onchange=e=>{
   const list=Array.from(e.target.files),target=pending||active()
   e.target.value='';pending=null
   if(!list.length||!target)return
   for(const f of list)files.set(key(f),f)
   assign(key(list[0]),target)
  }
  get('Clip').onchange=e=>assign(e.target.value,active())
  get('Offset').onchange=e=>change({offset:Math.max(0,+e.target.value||0)})
  get('Hold').onchange=e=>change({hold:e.target.checked})
  get('Zoom').oninput=e=>{active().zoom=+e.target.value;paint()}
  get('Lip').onchange=e=>change({lip:e.target.checked})
  get('Delay').oninput=e=>change({delay:+e.target.value})
  get('Cadence').onchange=e=>change({moveCadence:e.target.value})
  get('Move').onchange=e=>change({move:e.target.value})
  get('Look').onchange=e=>change({look:e.target.value})
  get('Voice').onchange=e=>change({voice:+e.target.value,faceTracks:{...active().faceTracks,0:+e.target.value}})
  get('Follow').onchange=async e=>{
   const row=active()
   if(!e.target.checked)return change({follow:false},row)
   if(!tracker){
    loading=true;get('Follow').disabled=true;note('Laddar ansiktsmodell …|Loading face model …')
    try{tracker=await openVision(false)}
    catch{get('Follow').checked=false;note('Peka på ansiktet i miniatyren i stället.|Tap the face in the thumbnail instead.');return}
    finally{loading=false;get('Follow').disabled=false}
   }
   change({follow:true},row)
  }
  get('Thumb').onclick=e=>{
   const r=e.currentTarget.getBoundingClientRect()
   change({x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,follow:false})
  }
  function release(id){
   const a=players.get(id)
   a.v.pause();a.v.onloadeddata=a.v.onseeked=a.v.onerror=null
   a.v.removeAttribute('src');a.v.load();URL.revokeObjectURL(a.url);players.delete(id)
  }
  const sequences=new Map()
  function register(seq){
   const id=key(seq[0].file)+'/'+sequences.size
   files.set(id,seq[0].file);sequences.set(id,seq)
   return {scene:'clip',file:id,elasticFile:id,filename:seq[0].file.name,offset:0,hold:true,x:.5,y:.5,zoom:2,follow:false}
  }
  function load(row,pos=row.start){
   const seq=sequences.get(row.file)
   const part=seq&&Director318.segment(seq,pos-row.start)
   const id=part||row.file
   if(!part&&!files.has(id))return
   if(players.has(row)&&players.get(row).id===id)return players.get(row)
   if(players.has(row))release(row)
   const v=document.createElement('video'),url=URL.createObjectURL(part?.file||files.get(id))
   const a={id,v,url,shift:part?(part.tick-seq[0].tick)/30:0,failed:false,blocked:false}
   players.set(row,a)
   v.muted=true;v.defaultMuted=true;v.playsInline=true;v.preload='auto'
   v.onloadeddata=v.onseeked=()=>{if(a.visible&&v.paused)paint()}
   v.onerror=()=>{a.failed=true;if(current===a)paint()}
   v.src=url;v.load()
   return a
  }
  function pause(){for(const a of players.values())a.v.pause();current=null;focus=null}
  function movement(row,pos,p,monitor,tracks,inPoint){
    const pattern=row.moveCadence||row.cadence
    const drive=id=>id==null||id===-2||!Flow.onHit((tracks[id]||tracks[0]).hits,row.start,pos,pattern,tracks[0].grid)?0:level(tracks[id],pos,monitor,tracks[0])
    const clock=tracks[0]?.grid,t=clock?(pos-clock.origin)*clock.bpm/60:0
    const phase=Flow.beat(clock?t+Math.max(0,Math.ceil(-t/24))*24:(pos-inPoint)/(tracks[0]?.hits?.[1]||.5),pattern)
    const m=Doll.motion(p,row.move,phase)
    const twist=clamp((row.twist||0)+drive(row.turnTrack)*64+m.twist,-85,85)
    const lift=clamp((row.lift||0)/100+drive(row.kickTrack)+m.lift,0,1)
    const yaw=m.yaw+(row.yaw||0)+(pos-inPoint)*(row.spin||0)
    const reach=clamp((row.reach??24)/100+m.reach,-1,1)
    return {m,yaw,twist,reach,lift}
  }
  const currentFigure=()=>figure
  function draw(g,w,h,row,next,pos,playing,p,monitor,tracks,background=false,inPoint=row?.start,photo,take){
   const figure=take?.performer||currentFigure()
   if(!background&&row===active())for(const light of faceLights)light(pos)
   for(const k of players.keys())if((k!==row&&k!==next)||!usesFile(k)||!k.file)release(k)
   const a=usesFile(row)&&row.file&&load(row,pos)
   if(usesFile(next)&&next.file){
    const other=load(next,pos)
    if(other&&!background&&next.start>row.start){other.visible=false;other.v.pause()}
   }
   if(a)a.visible=true
   if(!background&&current!==(a||null)){current=a||null;focus=null}
   if(!row?.scene&&$('view').value==='avatar')row={start:0,...row,scene:'doll',look:'avatar'}
   if(figure&&(row?.scene==='portrait'||!figure.draw&&(row?.scene==='photo'||!row?.scene&&$('view').value==='photo'||row?.scene==='doll'&&row.look==='photo'))){
    row??={start:0}
    animate(figure.image,figure.anchors,figure.w,figure.h);return true
   }
   if(row?.scene==='doll'){
    const head=animate(null,null,0,0,true)
    const {m,yaw,twist,reach,lift}=movement(row,pos,p,monitor,tracks,inPoint)
    if(photo&&row.look==='photo'){
     const angle=55*Math.sin(yaw*Math.PI/180)
     const coords=Doll.pose(m.p,angle,clamp(twist,-35,35),reach,lift).map(([x,y,z])=>[x*2.1/(2.1-z),y*2.1/(2.1-z)+.084])
     photo(g,w,h,Retarget.unpack(coords.flat()),null,head);return true
    }
    if(row.look==='avatar'){
     const f=figure||demoModel
     if(f?.model&&Avatar.draw(g,w,h,f,m.p,yaw,twist,reach,lift,head,(row.depth??100)/100))return true
     if(!background)get('Model').textContent=tr('Visar roboten. Kontrollera helkroppsbild och WebGL.|Showing robot. Check full-body image and WebGL.')
    }
    if(Doll.draw(g,w,h,m.p,yaw,twist,reach,lift,head))return true
    if(!background)note('3D kräver WebGL. Visar leder.|3D needs WebGL. Showing joints.')
    return false
   }
   function animate(src,anchors,W,H,body=false){
    const selected=row.moodRoutes?.[row.mood]
    if(!background&&row===active()&&selected?.advance>0&&selected.track>=-1)
     previewMood(selected.track===-1?monitor:tracks[selected.track],selected,pos)
    const values=expression(row,features.concat([null,null]).map((_,j)=>{
     const track=row.faceTracks?.[j]??(j===0?row.voice??-1:j===1?-1:-2)
     if(j>0&&track!==-2&&!Flow.onHit((tracks[track]||tracks[0]).hits,row.start,pos,row.faceCadence?.[j],tracks[0].grid))return 0
     return track===-2?null:level(tracks[track],pos,monitor,tracks[0])
    }),row.moodRoutes&&row.mood!=='neutral'?mixMood(row,tracks,monitor,pos,!background&&row===active()&&moodMeter):null)
    const i=row.faceTracks?.[0]??row.voice??-1
    const buf=tracks[i]?.buf
    const lips=row.lip!==false&&LipSync.shape(tracks[i]?.visemes,pos+(row.delay||0)/1000)
    if(!background)get('Viseme').textContent=lips?'HeadAudio · '+lips.label:
     tr(row.lip===false||!buf?'Klang och nivå|Spectrum and level':tracks[i].failedLip?'Modellfel · klang och nivå|Model error · spectral fallback':'Analyserar röst …|Analysing voice …')
    const shape=lips||Actor.mouth(i===-1?monitor?.samples:buf?.getChannelData(0),i===-1?monitor?.rate:buf?.sampleRate,pos,values[0])
    const amount=(row.strength??85)/100
    if(body){
     const head={zoom:take?.zoom||row.headZoom||1,open:shape.open*amount,wide:shape.wide*amount,values:values.map(x=>(x||0)*amount)}
     if(row.scene==='doll'&&row.look!=='photo'&&row.look!=='avatar')return head
     if(figure&&!figure.anchors)return head
     src=figure?.image||still()
     if(src&&amount&&!failure){
      try{render??=Actor.renderer();head.image=render(src,figure?.w||234,figure?.h||312,figure?.anchors||Actor.portrait,values.map(x=>x||0),shape,amount)}
      catch{failure=true}
     }
     return head
    }
    if(row.scene==='face'||!src){
     face(g,w,h,p,values.map(x=>x==null?x:x*amount),pos,{open:shape.open*amount,wide:shape.wide*amount});return
    }
    for(const [j,k] of [[2,2],[4,5]])if(values[j]==null)values[j]=clamp(.24+(p[13][1]-p[k][1])*2,0,1)
    if(values[3]==null)values[3]=clamp((p[12][1]-.19)*9,-1,1)
    let image=src
    if(anchors&&amount&&!failure){
     try{render??=Actor.renderer();image=render(src,W,H,anchors,values,shape,amount)}
     catch{failure=true}
    }
    if(failure&&!background)note('WebGL saknas. Visar originalbilden.|WebGL unavailable. Showing original.')
    const k=Math.min(w/W,h/H)
    g.drawImage(image,(w-W*k)/2,(h-H*k)/2,W*k,H*k)
   }
   if(bodyHead(row)&&photo&&row.scene!=='doll'&&(row.scene==='photo'||$('view').value==='photo'))return animate(null,null,0,0,true)
   if(row?.scene==='face'){animate();return true}
   if(row?.scene==='portrait'){animate(still(),Actor.portrait,234,312);return true}
   if(!a)return false
   const v=a.v
   if(a.failed){note('Filmen kan inte spelas. Prova MP4.|Cannot play this clip. Try MP4.');return false}
   if(!Number.isFinite(v.duration)||v.duration<=0||v.readyState<2)return false
   const t=time(row,(row.elasticFile===row.file?pos:pos-inPoint+row.start)-a.shift,v.duration),hold=row.hold&&t>=v.duration-.041
   if(!v.seeking&&Math.abs(v.currentTime-t)>(playing&&!v.paused ? .1:.025))v.currentTime=t
   if(playing&&!hold&&v.paused&&!a.blocked)v.play().catch(e=>{if(e.name!=='AbortError')a.blocked=true})
   if((!playing||hold)&&!v.paused)v.pause()
   const W=v.videoWidth,H=v.videoHeight
   if(!W||!H)return false
   if(row.scene==='possess'){
    // Keep full-resolution film out of the texture upload and face model on phones.
    let src=v
    if(Math.max(W,H)>960){
     const down=a.surface??=document.createElement('canvas'),scale=960/Math.max(W,H)
     if(down.width!==Math.round(W*scale)||down.height!==Math.round(H*scale)){
      down.width=Math.round(W*scale);down.height=Math.round(H*scale)
     }
     down.getContext('2d').drawImage(v,0,0,down.width,down.height);src=down
    }
    if(v.seeking&&Math.abs((a.scan??t)-t)>.2)a.face=null
    if(tracker&&!v.seeking&&(a.scan==null||Math.abs(a.scan-v.currentTime)>.064)){
     a.scan=v.currentTime
     try{a.face=readFace(tracker.detect(src,false).points,W/H)}catch{a.face=null}
    }
    if(!background&&!loading&&!loadError){
     const label=!tracker?'Starta spårning för att styra ansiktet.|Start tracking to drive the face.':a.face?'Ansikte hittat · spårning aktiv|Face found · tracking active':'Söker ansikte · visar originalet|Looking for face · showing original'
     if(get('Note').textContent!==tr(label))note(label)
    }
    animate(src,a.face,W,H);return true
   }
   if(row.scene==='close'){
    if(!background&&row.follow&&tracker&&performance.now()-last>100){
     last=performance.now()
     try{
      const pt=tracker.detect(v,false).points?.[1]
      if(pt)focus={x:focus?focus.x*.55+pt.x*.45:pt.x,y:focus?focus.y*.55+pt.y*.45:pt.y}
     }catch{focus=null}
    }
    const r=crop(W,H,w/h,{x:row.x,y:row.y,zoom:row.zoom||2,...(row.follow&&tracker?(background?a.focus:focus):null)})
    g.drawImage(v,r.x,r.y,r.w,r.h,0,0,w,h)
    if(background)return true
    a.focus=focus
    const thumb=get('Thumb'),q=thumb.getContext('2d')
    const th=Math.round(240*H/W)
    if(thumb.height!==th)thumb.height=th
    q.drawImage(v,0,0,240,th);q.lineWidth=2;q.strokeStyle='#8ff3d8'
    q.strokeRect(r.x*240/W,r.y*th/H,r.w*240/W,r.h*th/H)
   }else{
    const k=Math.min(w/W,h/H)
    g.drawImage(v,(w-W*k)/2,(h-H*k)/2,W*k,H*k)
   }
   if(!background&&!loading)note((+row.offset||0)>=v.duration?'Start efter filmens slut.|Start beyond clip end.':v.duration.toFixed(2)+' s')
   return true
  }
  async function prepare(rows){
   if(rows.some(r=>r.scene==='possess')){
    await start()
    for(let i=0;i<300&&loading;i++)await new Promise(r=>setTimeout(r,100))
    if(!tracker)throw Error(tr('Starta ansiktsspårning före export.|Start face tracking before export.'))
   }
   if(rows.some(r=>r.scene==='portrait'))await ready({scene:'portrait'})
  }
  async function ready(row){
   if(row.scene==='portrait'&&figure)return
   if(row.scene==='portrait')still()
   const player=usesFile(row)&&load(row)
   for(let i=0;i<120;i++){
    if(player?.failed)break
    if(player?player.v.readyState>=2&&!player.v.seeking:row.scene!=='portrait'||portrait)return
    await new Promise(resolve=>setTimeout(resolve,50))
   }
   throw Error(tr('Scenen kunde inte laddas.|Scene could not load.'))
  }
  function restore(file,row,offset){
   const id=key(file)
   files.set(id,file)
   change({scene:'clip',file:id,elasticFile:id,filename:file.name,offset,hold:true},row)
  }
  return {register,movement,setDemo:f=>{demoModel=f},setFigure:f=>{figure=f},show,draw,pause,ready,prepare,restore,available:r=>files.has(r.file)}
 }
 return {time,crop,create,label,usesFile,features,level,facial,preset,bodyHead,expression,mixMood}
})()
if(typeof module!=='undefined')module.exports=Scenes
