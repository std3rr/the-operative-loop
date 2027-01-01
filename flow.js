// Graph coordinates stay in song space. Only the viewport changes on pinch.
const Flow=(()=>{
 let thumbs=new WeakMap(),figure=null
 function setPhoto(f){figure=f;thumbs=new WeakMap()}
 function thumb(row){
  const key=[row.scene,row.file,row.look].join('/')
  if(thumbs.get(row)?.key===key)return thumbs.get(row)
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=72;c.height=96;c.key=key;c.last=-Infinity
  thumbs.set(row,c)
  if(figure&&(row.scene==='portrait'||row.scene==='photo'||!row.scene||row.scene==='doll'&&row.look==='photo')){
   const src=row.scene==='portrait'?figure.image:figure.src
   if(src){const k=Math.min(72/src.width,96/src.height);g.drawImage(src,(72-src.width*k)/2,(96-src.height*k)/2,src.width*k,src.height*k)}
   return c
  }
  if(row.scene==='portrait'||row.scene==='photo'||row.look==='photo'&&row.scene==='doll'){
   const image=new Image()
   image.onload=()=>{if(c.last===-Infinity){
    if(row.scene==='portrait')g.drawImage(image,405,74,234,312,0,0,72,96)
    else g.drawImage(image,0,0,72,96)
   }}
   image.src='assets/images/dancer.webp'
  }
  g.lineCap='round';g.lineWidth=7;g.strokeStyle='#8fe2d1';g.fillStyle='#ffbf86'
  if(Scenes.facial(row)){
   g.beginPath();g.ellipse(36,47,26,34,0,0,7);g.fill()
   g.fillStyle='#123244';g.fillRect(19,38,10,6);g.fillRect(43,38,10,6);g.fillRect(28,59,16,5)
  }else if(Scenes.usesFile(row)){
   g.beginPath();g.moveTo(23,29);g.lineTo(53,48);g.lineTo(23,67);g.fill()
  }else{
   g.beginPath();g.arc(36,19,10,0,7);g.fill()
   g.beginPath();g.moveTo(10,26);g.lineTo(36,35);g.lineTo(62,23);g.moveTo(36,35);g.lineTo(36,56);g.lineTo(18,84);g.moveTo(36,56);g.lineTo(55,84);g.stroke()
  }
  return c
 }
 function thumbnail(row,canvas,playing){
  const c=thumbs.get(row),now=performance.now()
  if(!c||playing&&now-c.last<200)return
  c.getContext('2d').drawImage(canvas,0,0,72,96);c.last=now
 }
 function zoom(v,x,y,f,u=x,w=y){
  const k=Math.max(.08,Math.min(3,v.k*f))
  return {x:u-(x-v.x)*k/v.k,y:w-(y-v.y)*k/v.k,k}
 }
 // Count actual onsets from one. Playback position never advances a counter.
 const patterns={all:'Alla anslag|All hits',odd:'Varannan · 1, 3, 5 …|Every other · 1, 3, 5 …',even:'Varannan · 2, 4, 6 …|Every other · 2, 4, 6 …',third:'Var tredje · 1, 4, 7 …|Every third · 1, 4, 7 …',fourth:'Var fjärde · 1, 5, 9 …|Every fourth · 1, 5, 9 …'}
 const periods={all:1,odd:2,even:2,third:3,fourth:4}
 const cadence=(row,i,base='all')=>row.links?.[i]?.cadence||row.cadence||base||'all'
 const mask=p=>/^[01]{8}$/.test(p)
 function steps(el,p,tr,change){
  el.replaceChildren(...Array.from({length:8},(_,i)=>{
   const b=document.createElement('button'),on=accepts(i,p)
   b.type='button';b.textContent=String(i+1);b.className=on?'on':'off'
   b.setAttribute('aria-pressed',String(on))
   b.setAttribute('aria-label',tr('Anslag |Hit ')+(i+1))
   b.onclick=()=>change(Array.from({length:8},(_,j)=>Number(accepts(j,p)!==(i===j))).join(''))
   return b
  }))
 }
 // Pair sorted onsets once. A shared event occurs at the first attack.
 function combine(a,b,op,ms){
  let i=0,j=0
  const hits=[],energy=new Map(),window=ms/1000+1e-9
  while(i<a.hits.length||j<b.hits.length){
   const x=a.hits[i]??Infinity,y=b.hits[j]??Infinity
   const both=Math.abs(x-y)<=window,t=Math.min(x,y)
   if(both||x<y)i++
   if(both||y<x)j++
   if(op==='AND'&&!both||op==='XOR'&&both||op==='A−B'&&(both||y<x))continue
   hits.push(t)
   energy.set(t,Math.max(both||x<y?a.energy?.get(x)??1:0,both||y<x?b.energy?.get(y)??1:0))
  }
  return {hits,energy}
 }
 function options(el,tr,selected,inherit){
  el.replaceChildren(...(inherit?[new Option(tr(inherit),'')]:[]),...Object.entries(patterns).map(([v,label])=>new Option(tr(label),v)))
  if(mask(selected))el.append(new Option(tr('Eget · |Custom · ')+selected,selected))
  el.value=selected||(inherit?'':'all')
 }
 function accepts(i,pattern){
  if(mask(pattern))return i>=0&&pattern[i%8]==='1'
  return i>=0&&i%(periods[pattern]||1)===(pattern==='even'?1:0)
 }
 // Constant-tempo 4/4 estimate. Score phase coherence on the actual onset times.
 function detect(stems){
  const events=[]
  for(const s of stems){
   const kick=/kick|bastrumma/i.test(s.name),snare=/snare|virvel|clap/i.test(s.name)
   const weight=kick?3:snare?1.6:/drum|trumm|perc/i.test(s.name)?2:/vocal|vox|sång|voice/i.test(s.name)?.16:.65
   for(const t of s.hits){
    const energy=s.energy?.get(t)??1
    events.push({t,w:weight*(.25+.75*energy),accent:weight*energy*(snare?-.8:1)})
   }
  }
  if(events.length<8)return null
  events.sort((a,b)=>a.t-b.t)
  const span=events.at(-1).t-events[0].t
  if(span<3)return null
  const tau=Math.PI*2,sample=events.length>1800?Array.from({length:1800},(_,i)=>events[Math.floor((i+.5)*events.length/1800)]):events
  const total=sample.reduce((s,e)=>s+e.w,0)
  let best=0,bpm,phase,confidence
  function score(b){
   const f=tau*b/60
   let x=0,y=0
   for(const e of sample){x+=e.w*Math.cos(f*e.t);y+=e.w*Math.sin(f*e.t)}
   const c=Math.hypot(x,y)/total
   const value=c*Math.pow(100/b,.29)*Math.min(1,b/78)
   if(value>best){best=value;bpm=b;phase=Math.atan2(y,x)/tau;confidence=c}
  }
  const stride=Math.min(.25,20/span)
  for(let b=60;b<=200;b+=stride)score(b)
  if(confidence<.23||!bpm||confidence<2.1/Math.sqrt(sample.length))return null
  const coarse=bpm
  for(let j=-20;j<=20;j++)score(coarse+j*stride/20)
  const period=60/bpm,offset=(phase<-.025?phase+1:phase)*period
  const accents=[0,0,0,0]
  for(const {t,accent} of events){
   const u=(t-offset)/period,n=Math.round(u),i=(n%4+4)%4
   if(Math.abs(u-n)<.2){accents[i]+=accent}
  }
  const max=Math.max(...accents),first=accents.findIndex(v=>v>=max-.025*Math.abs(max))
  const origin=Math.max(0,offset+first*period)
  const sorted=accents.slice().sort((a,b)=>b-a)
  return {bpm:+bpm.toFixed(3),origin:+origin.toFixed(3),uncertain:confidence<.44||sorted[0]-sorted[1]<.12*Math.abs(max)}
 }
 function slot(t,grid){
  const n=Math.floor((t-grid.origin)*grid.bpm/60+.5+1e-8)
  return n+Math.max(0,Math.ceil(-n/24))*24
 }
 function filterHits(hits,pattern,rows=[],grid){
  if(grid&&pattern&&pattern!=='all')return hits.filter(t=>accepts(slot(t,grid),pattern))
  if(!pattern||pattern==='all')return hits
  let next=1,i=0
  return hits.filter(t=>{
   while(next<rows.length&&t>=rows[next].start){next++;i=0}
   return accepts(i++,pattern)
  })
 }
 function beat(t,pattern){
  if(!pattern||pattern==='all')return t
  if(mask(pattern)){
   const n=Math.floor(Math.max(0,t)),count=x=>x.split('1').length-1
   return Math.floor(n/8)*count(pattern)+count(pattern.slice(0,n%8))+(accepts(n,pattern)?Math.max(0,t-n):0)
  }
  const p=periods[pattern]||1,x=Math.max(0,t-(pattern==='even'?1:0))
  return Math.floor(x/p)+Math.min(1,x%p)
 }
 function hitIndex(hits,start,t,grid){
  function lower(time,include){
   let a=0,b=hits.length
   while(a<b){
    const m=(a+b)>>1
    if(hits[m]<time||include&&hits[m]===time)a=m+1
    else b=m
   }
   return a
  }
  const i=lower(t,true)-1
  if(i<0||hits[i]<start)return -1
  return grid?slot(hits[i],grid):i-lower(start,false)
 }
 function onHit(hits,start,t,pattern,grid){
  return !pattern||pattern==='all'||accepts(hitIndex(hits,start,t,grid),pattern)
 }
 function route(row,i,l,count,n){
  const link=row.links?.[i]||{}
  let method=link.method||row.method||(l.learn?'learn':l.repeat?'repeat':'sync')
  if((method==='learn'&&l.family.length<2)||(method==='repeat'&&!count))method='sync'
  return {method,track:link.track>=0&&link.track<n?link.track:l.select.selectedIndex}
 }
 function mount($,pick,edit,preview){
  const box=$('flowPort'),layer=$('flowMap'),method=$('flowMethod'),instrument=$('flowTrack')
  let edgeIndex=-1,previousScene,inside=false
  let v={x:0,y:0,k:1},model,index=-1,part=-1,open=true,width,height,lastTap=0
  const pointers=new Map()
  function apply(){layer.style.transform='translate('+v.x+'px,'+v.y+'px) scale('+v.k+')';$('flowScale').textContent=Math.round(100*v.k)+'%'}
  function center(all=false){
   const w=box.clientWidth,h=box.clientHeight
   if(!w)return
   const k=Math.max(.08,Math.min(1.15,(w-14)/(all?width:324),(h-10)/height))
   v={x:w/2-k*(all?width/2:(edgeIndex>0?edgeIndex-.5:index)*216+168),y:(h-k*height)/2,k};apply()
  }
  function scale(f,x=box.clientWidth/2,y=box.clientHeight/2){v=zoom(v,x,y,f);apply()}
  $('flowFit').onclick=()=>center(true);$('flowHere').onclick=()=>center()
  $('flowPlus').onclick=()=>scale(1.3);$('flowMinus').onclick=()=>scale(1/1.3)
  box.onwheel=e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();const r=box.getBoundingClientRect();scale(Math.exp(-e.deltaY*.01),e.clientX-r.left,e.clientY-r.top)}}
  const point=e=>{const r=box.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  function measure(){
   const [a,b=a]=pointers.values()
   return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]
  }
  let drag=false,start
  box.onpointerdown=e=>{
   if(!pointers.size){start=point(e);drag=false}else drag=true
   pointers.set(e.pointerId,point(e));e.target.setPointerCapture(e.pointerId)
  }
  box.onpointermove=e=>{
   if(!pointers.has(e.pointerId))return
   const [x,y,d]=measure(),p=point(e)
   if(!drag&&Math.hypot(p[0]-start[0],p[1]-start[1])<5)return
   drag=true;pointers.set(e.pointerId,p)
   const [u,w,r]=measure();v=zoom(v,x,y,r/d,u,w);apply()
  }
  box.onpointerup=box.onpointercancel=box.onlostpointercapture=e=>pointers.delete(e.pointerId)
  box.addEventListener('click',e=>{
   if(drag&&e.detail){e.stopPropagation();return}
   if(e.target!==box&&e.target!==layer)return
   if(Date.now()-lastTap<320)center()
   lastTap=Date.now()
  },true)
  function node(x,y,w,label,tone,action,selected){
   const b=document.createElement('button')
   Object.assign(b.style,{left:(x-w/2)+'px',top:y+'px',width:w+'px',borderColor:tone})
   b.textContent=label;b.onclick=action;b.setAttribute('aria-pressed',String(selected));layer.append(b);return b
  }
  function changeFx(){
   if(edgeIndex<1)return
   edit(edgeIndex,-1,'fx',{type:$('fxKind').value,track:+$('fxTrack').value,beat:+$('fxBeat').value,beats:+$('fxLength').value})
  }
  for(const key of ['fxKind','fxTrack','fxBeat','fxLength'])$(key).onchange=changeFx
  $('fxTry').onclick=()=>preview(edgeIndex)
  $('fxDone').onclick=()=>{edgeIndex=-1;part=-1;draw(true)}
  function draw(focus){
   if(!model||index<0)return
   const {rows,names,tracks,tr,labels,colors,routes}=model,row=rows[index],cx=(edgeIndex>0?edgeIndex-.5:index)*216+168
   const transition=edgeIndex>0,face=inside||Scenes.facial(row),video=!face&&Scenes.usesFile(row)
   const special=face||video
   const fxName=r=>tr(Transitions.names[r.fx?.type]||Transitions.names.cut)
   const modes={'':part<0?tr('Globala val|Global settings'):tr('Ärv sektion|Inherit section'),sync:tr('Synka|Sync'),still:tr('Original|Original'),repeat:tr('Repetera|Repeat'),learn:tr('Variera|Vary')}
   width=336+(rows.length-1)*216;height=transition?318:open?392:216
   layer.replaceChildren()
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
   svg.setAttribute('width',width);svg.setAttribute('height',height)
   const edge=document.createElementNS(svg.namespaceURI,'path')
   let path='M168 34H'+(width-168)+' M'+cx+' 60V86'
   if(open){
    if(transition)path+=' M'+cx+' 138V158h-82v18 M'+cx+' 158h82v18'
    else if(video)path+=' M'+cx+' 138V158h-82v18 M'+cx+' 158h82v18 M'+cx+' 158V242h-108v16 M'+cx+' 242v16'+(row.scene==='close'?' M'+cx+' 242h108v16':'')
    else path+=' M'+cx+' 138V158h-82v18 M'+cx+' 158h82v18 M'+cx+' 158V242h-108v16 M'+cx+' 242v16 M'+cx+' 242h108v16'
   }
   if(!transition){
    const y=height-72
    path+=' M'+cx+' 74H'+(cx-165)+'V'+y+'H'+(cx+123)
    for(const dx of [-123,-41,41,123])path+=' M'+(cx+dx)+' '+y+'v14'
   }
   edge.setAttribute('d',path);edge.setAttribute('stroke','#68bcaf');edge.setAttribute('stroke-width',2);edge.setAttribute('fill','none')
   svg.append(edge);layer.append(svg)
   rows.forEach((s,i)=>{
    const duration=(rows[i+1]?.start??model.length)-s.start
    const b=node(i*216+168,8,122,labels[i]+'\n'+duration.toFixed(2)+' s',colors[i],()=>{inside=false;edgeIndex=-1;part=-1;pick(i);draw(true);$('dir318')?.openNode?.(0)},i===index&&edgeIndex<0)
    b.title=Scenes.label(s,tr)+' · '+s.start.toFixed(2)+'–'+(s.start+duration).toFixed(2)+' s'
    b.className='sceneNode';b.append(thumb(s))
   })
   $('fxPanel').hidden=!transition;$('sceneBox').hidden=$('flowProps').hidden=transition
   if(transition){
    const target=rows[edgeIndex],fx=target.fx||{},timing=model.plan[edgeIndex]
    $('fxTitle').textContent=labels[edgeIndex-1]+' / '+labels[edgeIndex]
    $('fxKind').value=fx.type||'cut'
    $('fxTrack').replaceChildren(new Option(tr('Sektionsstart|Section start'),'-1'),...tracks.map((s,i)=>new Option((i+1)+' · '+s.name,i)))
    $('fxTrack').value=String(fx.track??-1)
    $('fxBeat').value=String(fx.beat||1);$('fxLength').value=String(fx.beats||1)
    $('fxBeat').disabled=!(fx.track>=0);$('fxLength').disabled=timing.type==='cut'
    $('fxTime').textContent=(timing.missing?tr('Anslag saknas. Sektionsstart används. |No hit. Using section start. '):'')+timing.at.toFixed(2)+' s · '+timing.span.toFixed(2)+' s'
    const field=id=>()=>{$(id).focus?.();$(id).scrollIntoView?.({block:'nearest'})}
    node(cx,86,174,fxName(target)+' · '+timing.at.toFixed(2)+' s','#ffbd82',field('fxKind'),false)
    node(cx-82,176,150,fx.track>=0?(tracks[fx.track]?.name||'').slice(0,14)+'\n'+tr('Anslag |Hit ')+(fx.beat||1):tr('Sektionsstart|Section start'),'#ffbd82',field('fxTrack'),false)
    node(cx+82,176,150,timing.type==='cut'?tr('Direkt|Instant'):(fx.beats||1)+tr(' slag| beats'),'#ffbd82',field('fxLength'),false)
   }else{
   if(inside)node(cx,86,174,tr('‹ Kropp · Huvud|‹ Body · Head'),'#89ead0',()=>{inside=false;part=4;draw(true)},false)
   else node(cx,86,174,(open?'▾ ':'▸ ')+(special?Scenes.label(row,tr):row.method?modes[row.method]:tr('Kroppsdelar|Body parts')),'#89ead0',()=>{if(part<0)open=!open;else open=true;part=-1;draw(true)},part<0)
   if(open&&!special)names.forEach((name,j)=>{
    const r=routes[index][j]
    node(cx+(j<2?j*164-82:(j-3)*108),j<2?176:258,j<2?150:104,(j===4&&Scenes.bodyHead(row)?name+' ▸':name)+'\n'+modes[r.method]+' · '+(r.track+1),'#7389af',()=>{if(j===4&&Scenes.bodyHead(row)){inside=true;part=0;draw(true);return}part=j;draw(false);$('dir318')?.openNode?.(2,'b'+j)},part===j)
   })
   const props=face?Scenes.features:video?['Film|Clip','Start','Loop','Utsnitt|Framing',...(row.scene==='close'?['Spåra|Track']:[])]:names
   if(open&&special)props.forEach((name,j)=>{
    const choice=row.faceTracks?.[j]??(j===0?row.voice??-1:j===1?-1:-2)
    const source=choice===-2?tr('Rörelse|Motion'):choice===-1?'Mix':(choice+1)+' · '+(tracks[choice]?.name||'').slice(0,8)
    const value=face?source:[row.filename?.slice(0,13)||tr('Välj|Select'),(row.offset||0)+' s',row.hold?tr('Frys|Hold'):'Loop',row.scene==='close'?(row.zoom||2)+'×':tr('Helbild|Full'),row.follow?'Auto':tr('Manuell|Manual')][j]
    node(cx+(j<2?j*164-82:(j-3)*108),j<2?176:258,j<2?150:104,tr(name)+'\n'+value,'#ac98e0',()=>{
     part=j;draw(false)
     if(face)$('dir318')?.openNode?.(2,'f'+j)
     if(video){
      const id=['sceneClip','sceneOffset','sceneHold',row.scene==='close'?'sceneZoom':'sceneType','sceneFollow'][j]
      $(id).scrollIntoView?.({block:'nearest'});$(id).focus?.({preventScroll:true})
     }
    },part===j)
   })
   $('flowLabel').textContent=labels[index]+(inside?tr(' → Huvud| → Head'):'')+(part<0?'':' → '+tr(props[part]))
   method.hidden=special
   const picker=$('flowCadence')
   $('flowCadenceWrap').hidden=video||face&&(part<=0||(row.faceTracks?.[part]??(part===1?-1:-2))===-2)
   if(!$('flowCadenceWrap').hidden){
    const picked=face?row.faceCadence?.[part]:part<0?row.cadence:row.links?.[part]?.cadence
    options(picker,tr,picked,face?null:part<0?'Ärv rörelsespår|Inherit motion tracks':'Ärv sektion|Inherit section')
    const effective=face?picked||'all':part<0?picked:routes[index][part].cadence
    steps($('flowDots'),effective,tr,value=>edit(index,part,face?'faceCadence':'cadence',value))
   }
   if(special){
    instrument.hidden=video||part<0
    if(face&&part>=0){
     instrument.replaceChildren(...(part>=2?[new Option(tr('Rörelse|Motion'),'-2')]:[]),new Option(tr('Hela mixen|Full mix'),'-1'),...tracks.map((s,i)=>new Option((i+1)+' · '+s.name,i)))
     instrument.value=String(row.faceTracks?.[part]??(part===0?row.voice??-1:part===1?-1:-2))
    }
    $('flowHint').textContent=video?tr('Välj en egenskap i trädet för att hitta reglaget.|Pick a property to locate its control.'):part<0?tr('Välj mun, pupiller, bryn eller huvud i trädet.|Pick the mouth, pupils, brows or head.'):tr('Välj vad som styr rörelsen.|Choose a motion source.')
   }else{
   method.replaceChildren(...Object.entries(modes).map(([v,n])=>new Option(n,v)))
   const link=part<0?row:row.links?.[part]||{}
   method.value=link.method||''
   instrument.hidden=part<0
   instrument.replaceChildren(new Option(tr('Ärv spår|Inherit track'),'-1'),...tracks.map((s,i)=>new Option((i+1)+' · '+s.name,i)))
   instrument.value=String(link.track??-1)
   $('flowHint').textContent=part<0?tr('Välj en kroppsdel för att styra den separat.|Pick a body part to route it separately.'):tracks[routes[index][part].track].name+' · '+modes[routes[index][part].method]+' · '+tr(patterns[routes[index][part].cadence]||routes[index][part].cadence||patterns.all)
   }
   }
   rows.forEach((target,i)=>{
    if(!i)return
    node((i-.5)*216+168,8,72,fxName(target)+'\n'+model.plan[i].at.toFixed(2),'#ffbd82',()=>{
     inside=false;part=-1;open=true;pick(i);edgeIndex=i;draw(true)
     $('fxLive').getContext('2d').drawImage($('stage'),0,0,192,256)
     $('fxPanel').scrollIntoView?.({block:'nearest'})
    },edgeIndex===i)
    layer.children[layer.children.length-1].className='edgeNode'
   })
   $('dir318').hidden=transition
   if(!transition)['Karaktär|Character','Kamera|Camera','Instrument','Uttryck|Expression'].forEach((label,i)=>{
    const b=node(cx-123+82*i,height-58,78,tr(label),['#85edcc','#89caff','#ffd198','#c9a6ff'][i],()=>$('dir318').openNode(i),false)
    b.style.fontSize='12px';b.className='directorNode'
   })
   if(focus)center()
  }
  $('flowCadence').onchange=()=>edit(index,part,inside||Scenes.facial(model.rows[index])?'faceCadence':'cadence',$('flowCadence').value)
  method.onchange=()=>edit(index,part,'method',method.value)
  instrument.onchange=()=>edit(index,part,inside||Scenes.facial(model.rows[index])?'faceTrack':'track',+instrument.value)
  window.addEventListener('resize',()=>{if(model)center()})
  return (data,i)=>{
   if(model?.rows!==data.rows||edgeIndex>=data.rows.length)edgeIndex=-1
   if(edgeIndex>0&&model?.rows===data.rows&&model.labels.length!==data.labels.length)edgeIndex=-1
   const focus=index!==i||model?.rows!==data.rows||previousScene!==data.rows[i]?.scene
   if(focus){open=true;inside=false}
   previousScene=data.rows[i]?.scene
   model=data;index=i
   if(focus)part=-1
   draw(focus)
  }
 }
 return {setPhoto,hitIndex,detect,slot,steps,combine,thumbnail,zoom,route,mount,patterns,cadence,filterHits,beat,options,onHit}
})()
if(typeof module!=='undefined')module.exports=Flow
