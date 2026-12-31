// Local calibration. All points live in the pixels of the visible source crop.
const Angles=(()=>{
 function face(points,w,h){
  const [[lx,ly],[rx,ry],[mx,my],[ex,ey]]=points
  const gap=Math.hypot(rx-lx,ry-ly),width=2*Math.hypot(mx-ex,my-ey)
  if(rx<=lx||gap<w*.025||my<=(ly+ry)/2||Math.abs(mx-(lx+rx)/2)>gap*.82||width<gap*.24||width>gap*1.6)throw Error('alignment')
  const x=(lx+rx)/2,y=(ly+ry)/2
  return [lx/w,(ly-.32*gap)/h,rx/w,(ry-.32*gap)/h,lx/w,ly/h,rx/w,ry/h,
   mx/w,my/h,width/w,.24*width/w,x/w,(y+.28*gap)/h,1.12*gap/w,1.5*gap/w,.105*gap/w,.105*gap/w]
 }
 function init($,tr,current,save,front){
  const c=$('angleCanvas'),v=$('turnClip'),time=$('turnTime')
  const note=s=>$('angleNote').textContent=tr(s)
  let url,serial=0,controller
  $('jumpTurn').onclick=()=>{$('angles').open=true;$('angles').scrollIntoView?.({block:'start'})}
  function running(active){
   for(const id of ['turnFile','turnTime','autoTurn','takeFront','takeBack','takeSide','backFile','sideFile','mapFace','clearViews'])$(id).disabled=active
   $('turnProgress').hidden=$('stopTurn').hidden=!active
  }
  $('stopTurn').onclick=()=>{
   controller?.abort();controller=null;running(false)
   $('turnStatus').textContent=tr('Analys avbruten.|Scan cancelled.')
  }
  $('autoTurn').onclick=async()=>{
   if(controller||!Number.isFinite(v.duration)||v.duration<1)return note('Välj en längre snurrfilm.|Choose a longer clip.')
   reset()
   const job=controller=new AbortController(),status=$('turnStatus')
   running(true)
   try{
    const f=await Turn.scan(v,sample,job.signal,i=>{
     $('turnProgress').value=i;time.value=v.currentTime
     status.textContent=i===0?tr('Startar lokal analys …|Starting local scan …'):i===18?tr('Passar in ansiktet …|Aligning face …'):tr('Kropp · bild |Body · frame ')+i+'/17'
    })
    if(job!==controller)return
    controller=null;running(false)
    f.turnSource=url
    save(f,true)
    time.value=v.currentTime=f.scan.front
    status.textContent=tr('3D klar · tryck Spela. |3D ready · press Play. ')+(!f.anchors?tr('Välj Passa in ansikte.|Choose Align face.'):'')
   }catch(e){
    if(job!==controller&&job.signal.aborted)return
    status.textContent=tr(e.message==='front'?'Ingen tydlig helkropp framifrån. Välj en framsida manuellt.|No clear front view. Pick a front frame manually.':e.message==='turn'?'Ingen tydlig profil. Välj vinklar manuellt eller filma ett helt varv.|No clear profile. Pick views manually or film a full turn.':'Analysen kunde inte slutföras. Kontrollera anslutningen och prova manuella vinklar.|Scan failed. Check connection and try manual views.')
   }finally{if(job===controller){controller=null;running(false)}}
  }
  function reset(){
   if(controller)$('stopTurn').onclick()
   serial++;$('anglePanel').hidden=true
   c.onpointerdown=c.onpointermove=c.onpointerup=c.onpointercancel=c.onlostpointercapture=null
   c.width=c.height=1;$('angleApply').onclick=null
   note('')
   const f=current(),info=[]
   $('turnViews').replaceChildren()
   if(f?.scan&&url&&f.turnSource===url){
    for(const [name,t] of [[tr('Fram|Front'),f.scan.front],...f.scan.profiles.map(t=>[tr('Profil|Side'),t]),[tr('Rygg|Back'),f.scan.back]]){
     if(t==null)continue
     const btn=document.createElement('button')
     btn.textContent=name+' '+t.toFixed(1)+' s'
     btn.onclick=()=>{if(!controller)time.value=v.currentTime=t}
     $('turnViews').append(btn)
    }
   }
   if(f?.scan){
    const sec=t=>t.toFixed(1)+' s'
    info.push(tr('Fram |Front ')+sec(f.scan.front),tr('Profil |Side ')+f.scan.profiles.map(sec).join(' / '),f.scan.back==null?tr('Uppskattad rygg|Estimated back'):tr('Rygg |Back ')+sec(f.scan.back))
   }
   if(f?.src)info.push(tr(f.anchors?'Ansikte ✓|Face ✓':'Saknar ansiktspunkter · välj Passa in ansikte|Missing face landmarks · choose Align face'))
   if(f?.back)info.push(tr('Rygg ✓|Back ✓'))
   if(f?.profile)info.push(tr('Profildjup |Profile depth ')+Math.round(f.profile*100)+'%')
   $('angleInfo').textContent=info.join(' · ')
   $('clearViews').hidden=!f?.back&&!f?.profile
  }
  $('clearViews').onclick=()=>{try{save({...current(),back:null,profile:null})}catch{note('Vänta tills studion är klar.|Wait for the studio to finish.')}}
  $('angleCancel').onclick=reset
  function edit(kind,src){
   reset()
   const f=current()
   if(!f?.src||(!f.model&&kind!=='face'))return note('Välj först en bild framifrån och tryck Bild → 3D.|Choose a front image first and press Image → 3D.')
   const w=src.width,h=src.height
   let apply
   if(kind==='back'){
    const build=Avatar.editor(c,{src,rest:f.back?.src===src?f.back.rest:null})
    note('Dra punkterna till axlar, armbågar, handleder, höfter, knän och fotleder. Gul mitt på bakhuvudet i näshöjd.|Align shoulders, elbows, wrists, hips, knees and ankles. Place yellow on the back of the head at nose height.')
    apply=()=>{
     const rear=build()
     return {...f,back:{src,rest:rear.rest,uv:Avatar.rearUV(f.model,rear.model)}}
    }
   }else{
    c.width=w;c.height=h
    const a=f.anchors,isFace=kind==='face'
    const p=isFace&&a?[[a[4],a[5]],[a[6],a[7]],[a[8],a[9]],[a[8]+a[10]/2,a[9]]]:
     isFace?[[.4,.32],[.6,.32],[.5,.51],[.59,.51]]:[[.5,.33],[.5,.55],[.42,.41],[.58,.41]]
    for(const q of p){q[0]*=w;q[1]*=h}
    note(isFace?'Dra de gröna punkterna till pupillerna, gul till mitten av läpparna och rosa till höger mungipa i bilden.|Drag green to pupils, yellow to lip center and pink to the screen-right mouth corner.':'Grönt på axel och höft. Gult och rosa på bröstkorgens fram- och bakkant i samma höjd. Undvik armen.|Green on shoulder and hip. Yellow and pink on front and back edges of chest at equal height. Exclude the arm.')
    const g=c.getContext('2d')
    function show(){
     g.drawImage(src,0,0);g.lineWidth=w*.007
     for(const i of [0,2]){
      g.strokeStyle=i?'#ffe689':'#76ffce';g.beginPath();g.moveTo(...p[i]);g.lineTo(...p[i+1]);g.stroke()
     }
     p.forEach(([x,y],i)=>{
      g.strokeStyle='#08202b';g.fillStyle=['#76ffce','#76ffce','#ffd355','#ff80af'][i]
      g.beginPath();g.arc(x,y,w*.017,0,7);g.fill();g.stroke()
     })
    }
    let j=-1
    const xy=e=>{
     const b=c.getBoundingClientRect()
     return [w*Math.min(1,Math.max(0,(e.clientX-b.left)/b.width)),h*Math.min(1,Math.max(0,(e.clientY-b.top)/b.height))]
    }
    c.onpointerdown=e=>{
     const [x,y]=xy(e),d=p.map(([u,v])=>Math.hypot(u-x,v-y))
     j=d.indexOf(Math.min(...d));c.setPointerCapture(e.pointerId)
    }
    c.onpointermove=e=>{if(j>=0){p[j]=xy(e);show()}}
    c.onpointerup=c.onlostpointercapture=c.onpointercancel=()=>{j=-1}
    show()
    apply=()=>isFace?{...f,anchors:face(p,w,h)}:{...f,profile:Avatar.profileDepth(f.model,p)}
   }
   $('anglePanel').hidden=false
   $('angleApply').onclick=()=>{
    if(current()!==f)return reset()
    try{save(apply());note('Sparat i denna session.|Applied for this session.')}
    catch{note('Kontrollera punkternas placering och försök igen.|Check marker positions and try again.')}
   }
   $('anglePanel').scrollIntoView?.({block:'center'})
  }
  $('mapFace').onclick=()=>edit('face',current()?.image)
  function sample(el,W,H){
   if(!W||!H)throw Error('empty')
   const s=Math.min(1,768/Math.max(W,H)),src=document.createElement('canvas')
   src.width=Math.round(W*s);src.height=Math.round(H*s)
   src.getContext('2d').drawImage(el,0,0,src.width,src.height)
   return src
  }
  for(const kind of ['side','back'])$(kind+'File').onchange=async e=>{
   const file=e.target.files[0];e.target.value=''
   if(!file)return
   const image=new Image(),link=URL.createObjectURL(file),id=++serial
   try{image.src=link;await image.decode();if(id===serial)edit(kind,sample(image,image.naturalWidth,image.naturalHeight))}
   catch{if(id===serial)note('Kunde inte läsa bilden.|Cannot read photo.')}
   finally{URL.revokeObjectURL(link)}
  }
  $('closeTurn').onclick=()=>{
   if(controller)$('stopTurn').onclick()
   $('turnStatus').textContent=''
   v.pause();v.onloadedmetadata=v.onerror=null;v.removeAttribute('src');v.load()
   if(url)URL.revokeObjectURL(url)
   $('turnViews').replaceChildren()
   url=null;$('turnPanel').hidden=true
  }
  $('turnFile').onchange=e=>{
   const file=e.target.files[0];e.target.value=''
   if(!file)return
   $('closeTurn').onclick();reset()
   v.onloadedmetadata=()=>{
    if(!Number.isFinite(v.duration))return v.onerror()
    time.max=Math.max(0,v.duration-.04);time.value=0;v.currentTime=.001
    $('turnPanel').hidden=false
    note('Välj Bygg automatiskt eller välj bildrutor manuellt med reglaget.|Choose Auto build or select frames manually with the slider.')
   }
   v.onerror=()=>note('Filmen kunde inte läsas. Prova MP4.|Cannot read video. Try MP4.')
   v.src=url=URL.createObjectURL(file)
  }
  time.oninput=()=>{v.currentTime=+time.value}
  for(const kind of ['Front','Side','Back'])$('take'+kind).onclick=()=>{
   if(v.seeking||v.readyState<2)return note('Vänta på bildrutan.|Wait for the frame.')
   const src=sample(v,v.videoWidth,v.videoHeight)
   if(kind!=='Front')return edit(kind.toLowerCase(),src)
   reset();const id=serial
   note('Analyserar framsidan …|Analyzing front …')
   src.toBlob(blob=>{
    if(id!==serial)return
    if(!blob)return note('Kunde inte läsa bildrutan.|Cannot read frame.')
    front(new File([blob],'Front.png',{type:'image/png'}))
   })
  }
  return reset
 }
 return {face,init}
})()
if(typeof module!=='undefined')module.exports=Angles
