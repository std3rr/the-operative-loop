// Album of two stills. Keep the face of A in the output coordinate system.
const morphLabels=['Hår A → B|Hair A → B','Vind|Wind','Toppar|Tips','Volym|Volume','Vågor|Waves','Glans|Shine','Värme|Warmth','Kantljus|Rim light']
let morphPair=null,morphOverride=null,morphSerial=0,morphSlots=[],morphLoading=false
function morphAmount(input,override){return override??input}
function registerEyes(a,b){
 const dx=b[2]-b[0],dy=b[3]-b[1],d=dx*dx+dy*dy
 if(d<1||Math.hypot(a[2]-a[0],a[3]-a[1])<1)throw Error('eyes')
 const u=((a[2]-a[0])*dx+(a[3]-a[1])*dy)/d
 const v=((a[3]-a[1])*dx-(a[2]-a[0])*dy)/d
 return [u,v,-v,u,a[0]-u*b[0]+v*b[1],a[1]-v*b[0]-u*b[1]]
}
// Per row, pack left and right distances from the centre for each silhouette.
function hairField(a,b,w,h,cx){
 const raw=new Float32Array(h*4),out=new Uint8Array(h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,d=(x+.5)/w-cx,j=4*y+(d>0?1:0)
  if(a[i]>110)raw[j]=Math.max(raw[j],Math.abs(d))
  if(b[i]>110)raw[j+2]=Math.max(raw[j+2],Math.abs(d))
 }
 const radius=Math.max(1,Math.round(h*.015))
 for(let i=0;i<h*4;i++){
  let sum=0,n=0
  for(let k=-radius;k<=radius;k++){
   const weight=radius+1-Math.abs(k)
   if(raw[i+4*k]>0){sum+=weight*raw[i+4*k];n+=weight}
  }
  out[i]=Math.round(255*sum/(n||1))
 }
 return out
}
function mCanvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h
 return c
}
function buildPair([a,b]){
 const w=a.image.width,h=a.image.height
 const aligned=mCanvas(w,h),c=aligned.getContext('2d')
 const matrix=registerEyes(a.eyes,b.eyes)
 c.drawImage(a.image,0,0);c.setTransform(...matrix);c.drawImage(b.image,0,0)
 const scale=512/Math.max(w,h),mw=Math.max(1,Math.round(w*scale)),mh=Math.max(1,Math.round(h*scale))
 function project(item,transform){
  const {width,height,bytes}=item.mask
  const src=mCanvas(width,height),ctx=src.getContext('2d'),img=ctx.createImageData(width,height)
  for(let i=0;i<bytes.length;i++)img.data[4*i+3]=bytes[i]
  ctx.putImageData(img,0,0)
  const dst=mCanvas(mw,mh).getContext('2d')
  dst.scale(mw/w,mh/h)
  if(transform)dst.transform(...transform)
  dst.drawImage(src,0,0,item.image.width,item.image.height)
  return dst.getImageData(0,0,mw,mh).data.filter((_,i)=>i%4===3)
 }
 const ma=project(a),mb=project(b,matrix)
 const mask=new Uint8Array(mw*mh*4)
 for(let i=0;i<ma.length;i++){
  mask[4*i]=ma[i];mask[4*i+1]=mb[i];mask[4*i+3]=255
 }
 const [x,y,r,s]=a.eyes,cx=(x+r)/2/w
 return {a:a.image,b:aligned,mask,mw,mh,field:hairField(ma,mb,mw,mh,cx),eye:[cx,(y+s)/2/h,Math.hypot(x-r,y-s)/w,w/h]}
}
async function portraitData(frame){
 // Tear down the worker (including its WASM heap) between imports.
 if(typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined')try{
  return await new Promise((resolve,reject)=>{
   const w=new Worker('vision.js?v=110')
   const finish=data=>{
    clearTimeout(timer);w.terminate()
    if(data&&!data.failed)resolve(data)
    else reject(Error('model'))
   }
   const timer=setTimeout(()=>finish(null),30000)
   w.onerror=()=>finish(null)
   w.onmessage=({data})=>{
    if(data.ready)w.postMessage({frame,hair:true})
    else finish(data)
   }
   w.postMessage({init:true,hair:true})
  })
 }catch{ /* Some browsers require Vision on the main thread. */ }
 const engine=await openVision(true)
 try{return engine.detect(frame,true)}finally{engine.close()}
}
async function morphRead(url,demo){
 const img=new Image();img.src=url;await img.decode()
 const k=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight))
 const image=mCanvas(Math.max(1,Math.round(img.naturalWidth*k)),Math.max(1,Math.round(img.naturalHeight*k)))
 image.getContext('2d').drawImage(img,0,0,image.width,image.height)
 let eyes,mask
 if(demo){
  const bytes=new Uint8Array(480*480)
  for(let j=0;j<demo.runs.length;j+=2)bytes.fill(255,demo.runs[j],demo.runs[j+1])
  eyes=demo.eyes;mask={bytes,width:480,height:480}
 }else{
  const k=480/Math.max(image.width,image.height)
  const small=mCanvas(Math.max(1,Math.round(image.width*k)),Math.max(1,Math.round(image.height*k)))
  const ctx=small.getContext('2d')
  ctx.drawImage(image,0,0,small.width,small.height)
  const result=await portraitData(ctx.getImageData(0,0,small.width,small.height))
  const f=readFace(result.points,image.width/image.height)
  if(!f)throw Error('face')
  eyes=f.slice(4,8);mask=result.mask
  if(!mask)throw Error('model')
  if(mask.bytes.reduce((n,x)=>n+(x>0),0)<mask.bytes.length*.003)throw Error('hair')
 }
 return {image,eyes:eyes.map((n,j)=>n*(j%2?image.height:image.width)),mask}
}
function morphNote(msg){$('morphNote').textContent=tr(msg)}
async function morphLoad(index=-1,file){
 const id=++morphSerial,slots=index<0?[]:morphSlots.slice()
 const url=file?URL.createObjectURL(file):null
 morphLoading=true
 morphNote(file?'Söker ögon och hår lokalt …|Finding eyes and hair locally …':'Öppnar demo …|Opening demo …')
 try{
  if(file){
   slots[index]=await morphRead(url);slots[index].name=file.name
  }else{
   for(let j=0;j<2;j++)slots[j]=await morphRead('assets/images/'+(j?'iris-wave':'iris')+'.webp',morphDemo[j])
  }
  if(id!==morphSerial)return
  const pair=buildPair(slots)
  morphPair=pair;morphSlots=slots
  if(shareUrl)URL.revokeObjectURL(shareUrl)
  shareFile=shareUrl=null
  $('shareA').hidden=$('saveA').hidden=true
  pair.a.toBlob(blob=>{
   if(!blob||pair!==morphPair)return
   shareFile=new File([blob],'studio-a.jpg',{type:'image/jpeg'})
   $('saveA').href=shareUrl=URL.createObjectURL(blob)
   $('saveA').hidden=false
   $('shareA').hidden=!navigator.canShare?.({files:[shareFile]})
  },'image/jpeg',.95)
  for(const [j,item] of slots.entries()){
   const thumb=$('thumb'+j)
   thumb.getContext('2d').drawImage(item.image,0,0,76,76)
   $('file'+j).textContent=item.name||'Demo'
  }
  morphNote(slots.some(x=>x.name)&&slots.some(x=>!x.name)?'En bild är fortfarande demo. Välj den andra bilden.|One image is still the demo. Choose the other image.':'')
  redraw()
 }catch(e){
  if(id!==morphSerial)return
  morphNote(({face:'Inget ansikte. Välj en tydlig bild framifrån.|No face. Use a clear frontal view.',hair:'Inget hår hittades. Prova en annan bild.|No hair found. Try another photo.'})[e.message]||'Kunde inte öppna bilden eller modellen. Prova JPEG och kontrollera nätet.|Could not load photo or model. Try JPEG and check the connection.')
 }finally{
  if(url)URL.revokeObjectURL(url)
  if(id===morphSerial){morphLoading=false;morphControls()}
 }
}
function morphControls(){
 const active=style===11
 $('metamorph').hidden=!active;$('filmControls').hidden=active
 $('stage').dataset.morph=String(active)
 if(!active)return
 for(let j=0;j<2;j++){
  $('morphFile'+j).disabled=morphLoading||!morphPair
  const sel=$('morphSound'+j)
  opts(sel,signals,routes[j])
  Array.from(sel.options).forEach((opt,k)=>{
   opt.disabled=(k===6||k===7)?!userTracks[k-6]:k>=11&&k<=17?!partIds().includes(k):k>=18&&!graph[k]
  })
 }
 $('followMusic').setAttribute('aria-pressed',String(morphOverride===null))
 if(!morphLoading&&!morphPair&&!$('morphNote').textContent)morphLoad()
}
function morphFrame(m,z){
 m[0]=morphAmount(m[0],morphOverride)
 if(morphOverride!==null)m.fill(0,1)
 if(z!==who&&soloView==="both")return
 const p=Math.round(100*m[0])
 $('mixAB').value=p;$('mixPercent').textContent=p+'% B'
}
let shareFile=null,shareUrl=null
function wireMorph(){
 $('shareA').hidden=$('saveA').hidden=true
 $('pasteB').hidden=typeof navigator==='undefined'||!navigator.clipboard?.read
 $('shareA').onclick=async()=>{
  if(shareFile)try{await navigator.share({files:[shareFile],text:$('hairPrompt').value})}
  catch(e){if(e.name!=='AbortError')morphNote('Välj Spara A och bifoga bilden manuellt.|Use Save A and attach the image manually.')}
 }
 $('pasteB').onclick=async()=>{
  if(morphLoading||!morphPair)return
  try{
   for(const item of await navigator.clipboard.read()){
    const type=item.types.find(t=>t.startsWith('image/'))
    if(type)return morphLoad(1,await item.getType(type))
   }
  }catch{}
  morphNote('Välj en sparad bild med Bild B.|Use Image B to select a saved photo.')
 }
 for(let j=0;j<2;j++){
  $('morphFile'+j).onchange=e=>{
   const f=e.target.files[0];e.target.value=''
   if(f&&!morphLoading)morphLoad(j,f)
  }
  $('morphSound'+j).onchange=e=>{routes[j]=+e.target.value;morphOverride=null;ui()}
 }
 $('mixAB').oninput=e=>{morphOverride=+e.target.value/100;$('followMusic').setAttribute('aria-pressed','false');redraw()}
 $('followMusic').onclick=()=>{morphOverride=null;morphControls();redraw()}
 $('resetPair').onclick=()=>{morphOverride=null;morphLoad()}
 $('copyPrompt').onclick=async()=>{
  const area=$('hairPrompt')
  try{await navigator.clipboard.writeText(area.value);morphNote('Kopierad · bifoga A i ChatGPT.|Copied · attach A in ChatGPT.')}
  catch{area.focus();area.select();morphNote('Kopiera den markerade texten.|Copy the selected text.')}
 }
}
if(typeof module!=='undefined')module.exports={registerEyes,hairField,morphAmount}
