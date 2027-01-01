// One Take stores absolute frame numbers. Keep the underlying song and section boundaries intact.
const Director318=(()=>{
 function group(clips,camera,rows,duration){
  const groups=new Map()
  for(const item of clips){
   if(item.camera!==camera)continue
   const i=item.section-1
   if(!Number.isInteger(i)||!rows[i]||!Number.isInteger(item.tick)||!Number.isInteger(item.frames)||item.frames<1||item.frames>180)throw Error('layout')
   if(!groups.has(i))groups.set(i,[])
   groups.get(i).push(item)
  }
  if(!groups.size)throw Error('layout')
  for(const [i,list] of groups){
   let t=Math.round(rows[i].start*30)
   for(const c of list.sort((a,b)=>a.tick-b.tick)){
    if(t!==c.tick)throw Error('layout')
    t+=c.frames
   }
   if(t!==Math.round((rows[i+1]?.start??duration)*30))throw Error('layout')
  }
  return groups
 }
 function segment(list,elapsed){
  const tick=list[0].tick+Math.floor(elapsed*30+1e-6)
  return list.find(c=>tick<c.tick+c.frames)||list.at(-1)
 }
 function mount($,tr,context,commit,patch){
  let mode=0,part='f2',take,version=0
  const panel=$('dirFields'),info=$('dirStatus')
  const labels=['Karaktär|Character','Kamera|Camera','Instrument','Uttryck|Expression']
  const cameraNames={head:'Huvud|Head',left:'Vänster|Left',right:'Höger|Right',front:'Framifrån|Front'}
  const el=tag=>document.createElement(tag)
  function action(label,fn,root=panel){
   const b=el('button');b.textContent=tr(label);b.onclick=fn;root.append(b);return b
  }
  function select(label,values,selected,fn){
   const l=el('label'),s=el('select');l.textContent=tr(label)
   s.replaceChildren(...values.map(([k,v])=>new Option(v,k)));s.value=String(selected)
   s.onchange=()=>fn(s.value);l.append(s);panel.append(l)
  }
  function range(label,value,min,max,step,unit,fn){
   const l=el('label'),s=el('input'),o=el('output')
   l.textContent=tr(label);o.value=value+unit
   Object.assign(s,{type:'range',min,max,step,value})
   s.oninput=()=>{o.value=s.value+unit;fn(+s.value)}
   s.onchange=()=>{if(mode===3)refresh()}
   l.append(o,s);panel.append(l)
  }
  const opts=id=>Array.from($(id).options,o=>[o.value,o.textContent])
  function open(i,key){
   mode=i;if(key)part=key
   refresh();$('dir318').scrollIntoView?.({block:'nearest'})
  }
  function refresh(){
   const {row:r,index,tracks,names,title}=context()
   if(!r)return
   $('dirHeading').textContent=(index+1)+' · '+title
   $('dirTabs').replaceChildren()
   labels.forEach((s,i)=>action(s,()=>open(i),$('dirTabs')).setAttribute('aria-pressed',String(i===mode)))
   panel.replaceChildren()
   const file=Scenes.usesFile(r),face=Scenes.facial(r)||Scenes.bodyHead(r)
   const sources=tracks.map((t,i)=>[i,t.name])
   const mix=[[-1,tr('Hela mixen|Full mix')],...sources]
   const set=data=>patch(r,data,true)
   const slide=key=>v=>patch(r,{[key]:v},false)
   const note=s=>{const p=el('small');p.textContent=tr(s);panel.append(p)}
   const engine=()=>{$('twin').open=true;$('nodeModel').onclick();$('twin').scrollIntoView?.({block:'start'})}
   if(mode===0){
    select('Scen|Scene',opts('sceneType'),r.scene||'',v=>$('sceneType').onchange({target:{value:v}}))
    if(r.scene==='doll'){
     select('Gestalt|Appearance',opts('sceneLook'),r.look||'rig',look=>set({look}))
     select('Rörelse|Move',opts('sceneMove'),r.move||'base',move=>set({move}))
    }
    if(file)select('Film|Movie',opts('sceneClip'),r.file||'',value=>$('sceneClip').onchange({target:{value}}))
    action('Bild eller film|Photo or movie',()=>$('film').click())
    action('LHM · modell|LHM · model',engine)
    action('LHM · MP4 / ZIP',()=>$('takeIn').click())
   }else if(mode===1){
    if(file){
     if(r.scene==='possess')note('Beskärning byter till video utan ansiktseffekter.|Cropping switches to video without face effects.')
     action('Helbild|Full frame',()=>set({scene:'clip'}))
     action('Närbild|Close-up',()=>set({scene:'close',zoom:3,y:.24}))
     if(r.scene==='close'){
      range('Zoom',r.zoom||2,1,5,.05,'×',slide('zoom'))
      for(const k of ['x','y'])range(k.toUpperCase(),Math.round((r[k]??.5)*100),0,100,1,'%',v=>slide(k)(v/100))
     }
    }else if(Scenes.bodyHead(r)){
     action('Helkropp|Full body',()=>set({headZoom:1}))
     action('Huvud|Head',()=>set({headZoom:4}))
     range('Zoom',r.headZoom||1,1,7,.1,'×',slide('headZoom'))
     if(r.scene==='doll')range('Vrid figur|Rotate character',r.yaw||0,-180,180,1,'°',slide('yaw'))
    }else note('Fast utsnitt i denna scen.|Fixed framing in this scene.')
    action('LHM · kameror|LHM · cameras',()=>{$('twin').open=true;$('nodeShot').onclick();$('paneShot').scrollIntoView?.({block:'center'})})
   }else if(!face){
    note('För ansiktsstyrning, välj en dansare eller spåra ansiktet i filmen.|For face controls choose a dancer or track the face in the movie.')
    if(file)action('Possession',()=>$('sceneType').onchange({target:{value:'possess'}}))
   }else if(mode===2){
    const choices=[...(Scenes.bodyHead(r)?names.map((s,i)=>['b'+i,tr(s)]):[]),...[...Scenes.features,'Vänster öga|Left eye','Höger öga|Right eye'].map((s,i)=>['f'+i,tr(s)])]
    if(!choices.some(([k])=>k===part))part='f2'
    select('Styr|Target',choices,part,k=>open(2,k))
    const j=+part.slice(1),f=part[0]==='f'
    const track=f?r.faceTracks?.[j]??(j===0?r.voice??-1:j===1?-1:-2):context().routes?.[j]?.track
    select('Ljudkälla|Audio source',f?(j>1?[[-2,tr('Vila|Rest')],...mix]:mix):sources,track,v=>context().edit(index,j,f?'faceTrack':'track',+v))
    if(!f||j>0&&track!==-2){
     const pads=el('div');pads.className='steps';panel.append(pads)
     Flow.steps(pads,f?r.faceCadence?.[j]||'all':context().routes?.[j]?.cadence||'all',tr,v=>context().edit(index,j,f?'faceCadence':'cadence',v))
    }
   }else{
    const mood=r.mood||'neutral',binding=r.moodRoutes?.[mood]
    select('Grunduttryck|Expression',opts('faceMood'),mood,m=>set({mood:m}))
    if(mood!=='neutral'){
     const src=binding?.track??(r.moodRoutes?-3:-2)
     select('Aktiveras av|Driven by',[[-3,tr('Av|Off')],[-2,tr('Konstant|Constant')],...mix],src,v=>{$('moodSource').onchange({target:{value:v}});refresh()})
     for(const [key,id,label] of [['depth','Depth','Intensitet|Intensity'],['advance','Advance','Försprång|Lead'],['attack','Attack','Attack'],['release','Release','Release']]){
      if(key!=='depth'&&(src< -1||key==='attack'&&binding?.advance>0))continue
      const input=$('mood'+id)
      range(label,+input.value,+input.min,+input.max,+input.step||1,key==='depth'?'%':' ms',v=>{input.value=v;input.oninput({target:input})})
     }
    }
    range('Ansiktsstyrka|Face strength',r.strength??85,0,150,1,'%',slide('strength'))
    if(!file)action('Prova · Brynen bråkar|Try · Eyebrows disagree',()=>$('oddFace').onclick())
   }
  }
  async function receive(blob,batch){
   const rev=++version
   take=null;$('takeActions').hidden=true
   try{
    let data={blob}
    if(batch){
     const entries=await zipEntries(blob,true),meta=entries.find(x=>x.name==='edit.json')
     if(!meta||meta.size>500000)throw Error()
     const manifest=JSON.parse(new TextDecoder().decode(await zipBytes(blob,meta)))
     if(manifest.fps!==30||!Array.isArray(manifest.clips)||!manifest.clips.length||manifest.clips.length>800)throw Error()
     data.clips=manifest.clips;data.entries=new Map(entries.map(x=>[x.name,x]))
     const cams=[...new Set(data.clips.map(c=>c.camera))]
     if(cams.some(c=>!Object.hasOwn(cameraNames,c)))throw Error()
     if(rev!==version)return
     $('takeCam').replaceChildren(...cams.map(c=>new Option(tr(cameraNames[c]),c)))
    }
    if(rev!==version)return
    take=data;$('takeCam').hidden=!batch;$('takeAll').hidden=!batch
    $('takeActions').hidden=false;info.textContent=batch?tr('Välj vinkel och placering.|Choose camera and placement.'):tr('MP4 · lägg i vald sektion.|MP4 · place in selected section.')
   }catch{if(rev===version)info.textContent=tr('Välj OneTake.zip med edit.json.|Choose OneTake.zip containing edit.json.')}
  }
  async function apply(all){
   const input=take,{rows,index,duration}=context(),camera=$('takeCam').value
   if(!input||!rows[index])return
   try{
    const groups=input.clips?group(input.clips,camera,rows,duration):new Map([[index,[{tick:0,file:'LHM.mp4'}]]])
    if(!all&&!groups.has(index))throw Error()
    let bytes=0
    const result=new Map()
    for(const [i,list] of groups){
     if(!all&&index!==i)continue
     const seq=[]
     for(const c of list){
      const entry=input.entries?.get(c.file)
      if(input.clips&&(!entry||!/^S\d+-T\d+-(front|head|left|right)\.mp4$/.test(c.file)||(bytes+=entry.size)>160000000))throw Error()
      const file=new File([entry?await zipBytes(input.blob,entry):input.blob],c.file,{type:'video/mp4'})
      seq.push({tick:c.tick,frames:c.frames||Infinity,file})
     }
     result.set(i,seq)
    }
    if(input!==take||rows!==context().rows||camera!==$('takeCam').value||!commit(result))throw Error()
    info.textContent=result.size+tr(' sektioner i Canvas · spela för att granska.| sections in Canvas · play to review.')
    open(1)
   }catch{info.textContent=tr('Kontrollera låt och sektionsgränser. Prova en sektion i taget. |Check song and section times. Try one section at a time.')}
  }
  $('takeIn').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)receive(f,/\.zip$/i.test(f.name)).then(()=>open(0))}
  $('takeHere').onclick=()=>apply(false);$('takeAll').onclick=()=>apply(true)
  return {refresh,open,receive}
 }
 return {group,segment,mount}
})()
if(typeof module!=='undefined')module.exports=Director318
