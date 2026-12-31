// The song is always the clock. Each occurrence has a separate visual in point.
const Scenes=(()=>{
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
 function time(row,pos,duration){
  const end=Math.max(0,duration-.04),start=clamp(+row.offset||0,0,end)
  const elapsed=Math.max(0,pos-row.start)
  return Math.min(end,start+(row.hold?elapsed:elapsed%(duration-start)))
 }
 function crop(w,h,ratio,{x=.5,y=.5,zoom=1}){
  const height=Math.min(h,w/ratio)/zoom,width=height*ratio
  return {x:clamp(x*w-width/2,0,w-width),y:clamp(y*h-height/2,0,h-height),w:width,h:height}
 }
 const labels={photo:'Dansare|Dancer',face:'Ansikte|Face',bones:'Leder|Joints',clip:'Video',close:'Närbild|Close-up'}
 const label=(row,tr)=>tr(labels[row.scene]||'Standard|Default')
 const usesFile=row=>['clip','close'].includes(row?.scene)
 const features=['Mun|Mouth','Pupiller|Pupils','Vänster bryn|Left brow','Huvud|Head','Höger bryn|Right brow']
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
 function face(g,w,h,p,values,t){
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
   oval(x,-33,56,2+blink*34,'#e1fff6')
   oval(x+tilt*24,-33,16+eyes*9,blink*(19+eyes*9),'#091721')
   g.fillStyle='#ffbe85';g.fillRect(x-48,-108+clamp(brow,-32,20),96,12)
  }
  oval(0,109,66+energy*9,10+energy*55,'#ffb57d')
  oval(0,109,56+energy*9,3+energy*49,'#07141c')
  g.restore()
 }
 function create($,tr,active,update,paint){
  const files=new Map(),players=new Map()
  const key=f=>JSON.stringify([f.name,f.size,f.lastModified])
  let current=null,pending,tracker,loading=false,last=0,focus=null
  const get=id=>$('scene'+id)
  const note=s=>get('Note').textContent=tr(s)
  function show(row,tracks){
   if(!row)return
   if(!files.has(row.file))get('Thumb').getContext('2d').clearRect(0,0,240,get('Thumb').height)
   const video=usesFile(row)
   get('Type').value=row.scene||''
   get('Video').hidden=!video
   get('Mouth').hidden=true
   get('Voice').replaceChildren(new Option(tr('Hela mixen|Full mix'),'-1'),...tracks.map((s,i)=>new Option(s.name,i)))
   get('Voice').value=String(row.voice??-1)
   get('Clip').replaceChildren(new Option(tr('Välj film|Select clip'),''),...[...files].map(([id,f])=>new Option(f.name,id)))
   get('Clip').value=files.has(row.file)?row.file:''
   get('Offset').value=row.offset||0
   get('Hold').checked=!!row.hold
   get('Focus').hidden=row.scene!=='close'
   get('Zoom').value=row.zoom||2
   get('Follow').checked=!!row.follow&&!!tracker
   get('Note').textContent=video&&!files.has(row.file)?(row.filename?tr('Välj igen · |Relink · ')+row.filename:tr('Lägg till en film.|Add a clip.')):''
  }
  function change(fields,row=active()){
   if(!row)return
   Object.assign(row,fields);focus=null;update()
  }
  function assign(id,row){
   const f=files.get(id)
   change({scene:row.scene==='close'?'close':'clip',file:id,filename:f?.name,offset:0,x:.5,y:.5},row)
  }
  get('Type').onchange=e=>{
   const scene=e.target.value,row=active()
   if(usesFile({scene})&&!row.file&&files.size){
    row.scene=scene;assign(files.keys().next().value,row)
   }else change({scene})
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
  get('Voice').onchange=e=>change({voice:+e.target.value})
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
  function load(row){
   const id=row.file
   if(!files.has(id))return
   if(players.has(row)&&players.get(row).id===id)return players.get(row)
   if(players.has(row))release(row)
   const v=document.createElement('video'),url=URL.createObjectURL(files.get(id))
   const a={id,v,url,failed:false,blocked:false}
   players.set(row,a)
   v.muted=true;v.defaultMuted=true;v.playsInline=true;v.preload='auto'
   v.onloadeddata=v.onseeked=()=>{if(a.visible&&v.paused)paint()}
   v.onerror=()=>{a.failed=true;if(current===a)paint()}
   v.src=url;v.load()
   return a
  }
  function pause(){for(const a of players.values())a.v.pause();current=null;focus=null}
  function draw(g,w,h,row,next,pos,playing,p,monitor,tracks,background=false,inPoint=row?.start){
   for(const k of players.keys())if((k!==row&&k!==next)||!usesFile(k)||!k.file)release(k)
   const a=usesFile(row)&&row.file&&load(row)
   if(usesFile(next)&&next.file){
    const other=load(next)
    if(other&&!background&&next.start>row.start){other.visible=false;other.v.pause()}
   }
   if(a)a.visible=true
   if(!background&&current!==(a||null)){current=a||null;focus=null}
   if(row?.scene==='face'){
    const values=features.map((_,j)=>{
     const track=row.faceTracks?.[j]??(j===0?row.voice??-1:j===1?-1:-2)
     return track===-2?null:level(tracks[track],pos,monitor,tracks[0])
    })
    face(g,w,h,p,values,pos);return true
   }
   if(!a)return false
   const v=a.v
   if(a.failed){note('Filmen kan inte spelas. Prova MP4.|Cannot play this clip. Try MP4.');return false}
   if(!Number.isFinite(v.duration)||v.duration<=0||v.readyState<2)return false
   const t=time(row,pos-inPoint+row.start,v.duration),hold=row.hold&&t>=v.duration-.041
   if(!v.seeking&&Math.abs(v.currentTime-t)>(playing&&!v.paused ? .1:.025))v.currentTime=t
   if(playing&&!hold&&v.paused&&!a.blocked)v.play().catch(e=>{if(e.name!=='AbortError')a.blocked=true})
   if((!playing||hold)&&!v.paused)v.pause()
   const W=v.videoWidth,H=v.videoHeight
   if(!W||!H)return false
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
  return {show,draw,pause}
 }
 return {time,crop,create,label,usesFile,features,level}
})()
if(typeof module!=='undefined')module.exports=Scenes
