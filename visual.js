// Eight independent slots share the Studio clock and routing matrix.
function visualUV(r,aspect,x,y){
 const h=Math.min(r.height,r.width/aspect),w=h*aspect
 const u=(x-r.left-r.width/2)/w+.5,v=(y-r.top-r.height/2)/h+.5
 return u>=0&&u<=1&&v>=0&&v<=1?[u,v]:null
}
function visualStep(t){
 const p=15*Math.max(0,Math.min(1,t)),i=Math.floor(p)
 return [i,Math.min(i+1,15),p-i]
}
function visualStates(m,j,t){return m.map((x,i)=>i===j&&t!==null?t:x)}
function visualName(s){return s.replace(/[<>]/g,'').replaceAll('|',' ').trim().slice(0,32)}
function visualPrompt(f,k){
 const pct=x=>Math.round(x*100)+'%'
 return 'Edit only '+f.name.split('|').at(-1)+' in this image. Target: '+(f.notes[k]||'unchanged original')+
 '. The region is centered at '+pct(f.x)+' from the left and '+pct(f.y)+' from the top, width '+pct(f.rx*2)+', height '+pct(f.ry*2)+'. Preserve all other features, identity, pose, crop, framing, resolution, lighting and background. Single matching image, no labels or outlines.'
}
const visualEffects=['Lyft|Lift','Förstora|Expand','Blinka|Blink','Leende|Smile','Vrid|Twist','Sidled|Slide','Ljus|Glow','Färgskifte|Hue shift','Bilder A/B|Images A/B','Klipp|Clip']
function feature(name,x=.5,y=.5,rx=.17,ry=.14,kind=1,notes=['','']){
 return {name,x,y,rx,ry,kind,notes,ends:[null,null],clip:null,low:0,high:100}
}
function visualPreset(){
 return [
 feature('Leende|Smile',.515,.66,.238,.148,8,['neutral lips','wide natural smile showing teeth']),
 feature('Vänster bryn|Left brow',.388,.333,.127,.057,0,['relaxed brow','lift left eyebrow']),
 feature('Höger bryn|Right brow',.633,.333,.125,.057,0,['relaxed brow','lift right eyebrow']),
 feature('Vänster pupill|Left pupil',.394,.405,.037,.036,1),
 feature('Höger pupill|Right pupil',.626,.405,.037,.036,1),
 feature('Blick|Eyes',.51,.403,.25,.058,2),
 feature('Kindljus|Cheek glow',.33,.532,.12,.1,6),
 feature('Färg|Color',.51,.49,.5,.5,7)]
}
let visuals=visualPreset(),visualBase=null,visualIndex=0,visualManual=null,visualEpoch=0,visualEdited=false
const visualMsg=s=>{$('viNote').textContent=tr(s)}
function visualImage(url,limit=1080){
 return new Promise((resolve,reject)=>{
  const img=new Image()
  img.onerror=reject
  img.onload=()=>{
   const k=Math.min(1,limit/Math.max(img.naturalWidth,img.naturalHeight))
   const c=mCanvas(Math.max(1,Math.round(img.naturalWidth*k)),Math.max(1,Math.round(img.naturalHeight*k)))
   c.getContext('2d').drawImage(img,0,0,c.width,c.height);resolve(c)
  }
  img.src=url
 })
}
async function visualDemo(reset=false){
 const id=++visualEpoch
 try{
  const [base,smile]=await Promise.all(['iris','smile'].map(n=>visualImage('assets/images/'+n+'.webp')))
  if(id!==visualEpoch)return
  recentPair=null;visualBase=base;visuals=visualPreset();visuals[0].ends[1]=smile
  if(reset){routes=[1,4,5,9,9,9,9,9];strength.fill(100);inverted.fill(false)}
  visualIndex=0;visualManual=null;visualMsg('');ui()
 }catch{visualMsg('Kunde inte öppna demon.|Demo unavailable.')}
}
let recentPair=null
function hasPair(f){return f.ends.some(Boolean)}
function pairSources(f){
 const sources=visuals.filter(v=>v!==f&&hasPair(v))
 if(sources.includes(recentPair))return [recentPair,...sources.filter(v=>v!==recentPair)]
 return sources
}
function reusePair(source){
 const f=visuals[visualIndex]
 if(!source||source===f||!hasPair(source))return
 if(hasPair(f)&&!confirm(tr('Ersätt bilderna A och B i den valda egenskapen?|Replace images A and B in the selected feature?'))){
  visualControls();return
 }
 // Canvases are read-only after import. A trim edit always creates a new canvas.
 f.seq=(f.seq||0)+1;f.fitToken=(f.fitToken||0)+1
 f.ends=source.ends.slice();f.autoFit=source.autoFit
 f.fit=source.fit?.slice()||null;f.trim={...source.trim}
 f.aligned=source.aligned;f.fitState=source.fitState
 if(source.fitPending===source.fitToken&&source.fitPending)pairChanged(f)
 f.kind=8;visualManual=null
 visualControls();redraw()
 visualMsg('A/B kopierat från egenskap '+(visuals.indexOf(source)+1)+'|A/B copied from feature '+(visuals.indexOf(source)+1))
}
function visualControls(){
 const on=style===12
 $('visual').hidden=!on;$('stage').dataset.visual=String(on)
 if(!on){$('viMark').hidden=true;return}
 $('filmControls').hidden=true
 if(!visualBase&&!visualEpoch)visualDemo()
 const f=visuals[visualIndex]
 opts($('viSlot'),visuals.map((v,j)=>(j+1)+' · '+tr(v.name)),visualIndex)
 opts($('viEffect'),visualEffects,f.kind)
 const sources=pairSources(f)
 $('viEffect').options[8].disabled=!hasPair(f)&&!sources.length
 $('viEffect').options[9].disabled=!f.clip
 $('viReuseRow').hidden=!sources.length
 const hint=sources.length&&!hasPair(f)?tr('Bilder A/B använder egenskap |Images A/B uses feature ')+(visuals.indexOf(sources[0])+1):tr('Välj egenskap …|Choose feature …')
 $('viReuse').replaceChildren(new Option(hint,'',true,true),...sources.map(v=>{
  const j=visuals.indexOf(v)
  return new Option((j+1)+' · '+tr(v.name),String(j))
 }))
 const sel=$('viSound')
 opts(sel,signals,routes[visualIndex])
 Array.from(sel.options).forEach((o,k)=>{
  o.disabled=k===6||k===7?!userTracks[k-6]:k>=11&&k<=17?!partIds().includes(k):k>=18&&!graph[k]
 })
 $('viName').value=tr(f.name)
 for(const key of ['rx','ry','low','high'])$('vi'+key).value=key.length===2?Math.round(f[key]*1000):f[key]
 for(const k of [0,1]){
  $('viText'+k).value=f.notes[k]
  $('viStatus'+k).textContent=f.ends[k]?tr('Bild ✓|Image ✓'):tr('Original|Original')
 }
 $('viAuto').setAttribute('aria-pressed',String(visualManual===null))
 $('viFollow').textContent=tr(signals[routes[visualIndex]])
 $('viLocal').hidden=f.kind>=8
 $('viFlip').setAttribute('aria-pressed',String(inverted[visualIndex]))
 $('viEnable').checked=!f.disabled
 accentControls(f)
 if(visualBase&&!visualEdited)$('viMark').hidden=true
}
function visualFrame(m,z,canvas){
 const result=visualStates(m,visualIndex,visualManual)
 if(soloView==='both'?who!==z:+soloView!==z)return result
 const p=Math.round(result[visualIndex]*100)
 $('viMix').value=p;$('viLevel').textContent=p+'%'
 const mark=$('viMark')
 mark.hidden=!visualBase||!visualEdited||!$('viGuide').checked
 if(!mark.hidden){
  const f=visuals[visualIndex],ratio=visualBase.width/visualBase.height
  const h=Math.min(canvas.clientHeight,canvas.clientWidth/ratio),w=h*ratio
  mark.style.left=canvas.offsetLeft+canvas.clientWidth/2+(f.x-.5)*w+'px'
  mark.style.top=canvas.offsetTop+canvas.clientHeight/2+(f.y-.5)*h+'px'
  mark.style.width=2*f.rx*w+'px';mark.style.height=2*f.ry*h+'px'
 }
 return result
}
function visualSelect(j){
 if(hasPair(visuals[visualIndex]))recentPair=visuals[visualIndex]
 $('viPrompt').hidden=true;visualIndex=teachJoint=j;visualEdited=true;visualManual=null;visualMsg('');ui()
}
function viEvent(v,name){
 return new Promise((resolve,reject)=>{
  const stop=()=>{clearTimeout(timer);v.removeEventListener(name,done);v.removeEventListener('error',fail)}
  const done=()=>{stop();resolve()},fail=()=>{stop();reject(Error('video'))}
  const timer=setTimeout(fail,12000)
  v.addEventListener(name,done);v.addEventListener('error',fail)
 })
}
async function visualClip(url){
 const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto'
 try{
  const ready=viEvent(v,'loadeddata');v.src=url;v.load();await ready
  if(!Number.isFinite(v.duration)||v.duration<=0)throw Error('duration')
  const k=320/Math.max(v.videoWidth,v.videoHeight)
  const w=Math.max(1,Math.round(v.videoWidth*k)),h=Math.max(1,Math.round(v.videoHeight*k))
  const atlas=mCanvas(w*4,h*4),c=atlas.getContext('2d')
  for(let i=0;i<16;i++){
   const t=i/15*Math.max(0,v.duration-.025)
   if(t!==v.currentTime){const seek=viEvent(v,'seeked');v.currentTime=t;await seek}
   c.drawImage(v,i%4*w,Math.floor(i/4)*h,w,h)
   visualMsg('Klipp · '+(i+1)+'/16|Clip · '+(i+1)+'/16')
  }
  return atlas
 }finally{v.removeAttribute('src');v.load()}
}
async function visualImport(file,type){
 if(!file)return
 const url=URL.createObjectURL(file),f=visuals[visualIndex]
 const id=type==='base'?++visualEpoch:visualEpoch
 const seq=f.seq=(f.seq||0)+1
 try{
  const img=type==='clip'?await visualClip(url):await visualImage(url,type==='base'?1080:832)
  if(id!==visualEpoch||f.seq!==seq)return
  if(type==='base'){
   recentPair=null;visualBase=img;visuals=Array.from({length:8},(_,j)=>feature('Egenskap '+(j+1)+'|Feature '+(j+1)))
   routes=[1,9,9,9,9,9,9,9];inverted.fill(false);strength.fill(100)
   visualSelect(0)
  }else{
   if(!visuals.includes(f))return
   if(type==='clip'){f.clip=img;f.kind=9}
   else{f.ends[type]=img;f.kind=8;pairChanged(f)}
   visualSelect(visuals.indexOf(f))
   visualManual=type==='clip'?0:+type
  }
  visualMsg('');visualControls();redraw()
 }catch{visualMsg('Kunde inte läsa filen. Prova JPEG, PNG eller kort MP4.|File unavailable. Try JPEG, PNG or a short MP4.')}
 finally{URL.revokeObjectURL(url)}
}
function saveVisualState(end){
 if(!visualBase)return
 let output=visualBase
 if(end!==null){
  const c=mCanvas(output.width,output.height)
  const gl=c.getContext('webgl',{preserveDrawingBuffer:true,alpha:false})
  if(!gl){visualMsg('WebGL saknas.|WebGL unavailable.');return}
  try{
   const draw=makeVisual(gl,(type,source)=>{
    const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);return sh
   })
   draw(c.width,c.height,Array(8).fill(end),visualIndex)
   output=mCanvas(c.width,c.height)
   output.getContext('2d').drawImage(c,0,0)
  }finally{gl.getExtension('WEBGL_lose_context')?.loseContext()}
 }
 const link=document.createElement('a')
 link.href=output.toDataURL('image/png')
 link.download=end===null?'studio-original.png':'studio-'+(visualIndex+1)+'-'+(end?'B':'A')+'.png'
 link.click()
}
function wireVisual(){
 wireAccents()
 $('viOriginal').onclick=()=>saveVisualState(null)
 for(const k of [0,1])$('viSave'+k).onclick=()=>saveVisualState(k)
 visualConnect();for(const n of [0,1])$('viGen'+n).onclick=()=>visualGenerate(n)
 const get=()=>visuals[visualIndex]
 $('viDemo').onclick=()=>visualDemo(true)
 for(const type of ['base',0,1,'clip'])$('viFile'+type).onchange=e=>{
  const file=e.target.files[0];e.target.value='';visualImport(file,type)
 }
 $('viSlot').onchange=e=>visualSelect(+e.target.value)
 $('viName').onchange=e=>{get().name=visualName(e.target.value)||get().name;ui()}
 $('viReuse').onchange=e=>{if(e.target.value!=='')reusePair(visuals[+e.target.value])}
 $('viEffect').onchange=e=>{
  const kind=+e.target.value
  if(kind===8&&!hasPair(get()))return reusePair(pairSources(get())[0])
  get().kind=kind;visualManual=kind===8?null:1;visualControls();redraw()
 }
 $('viSound').onchange=e=>{routes[visualIndex]=+e.target.value;visualManual=null;ui()}
 $('viFlip').onclick=()=>{inverted[visualIndex]=!inverted[visualIndex];visualManual=null;ui()}
 $('viGuide').onchange=()=>{visualEdited=true;redraw()}
 $('viEnable').onchange=e=>{get().disabled=!e.target.checked;redraw()}
 for(const k of ['rx','ry','low','high'])$('vi'+k).oninput=e=>{
  scheduleThumbs()
  get()[k]=+e.target.value/(k.length===2?1000:1);visualEdited=true
  if(k==='low'||k==='high')visualManual=+(k==='high')
  $('viAuto').setAttribute('aria-pressed',String(visualManual===null));redraw()
 }
 $('viAuto').onclick=()=>{visualManual=null;visualControls();redraw()}
 $('viMix').oninput=e=>{visualManual=+e.target.value/100;$('viAuto').setAttribute('aria-pressed','false');redraw()}
 for(const k of [0,1]){
  $('viText'+k).oninput=e=>get().notes[k]=e.target.value
  $('viPrompt'+k).onclick=async()=>{
   const a=$('viPrompt');a.hidden=false;a.value=visualPrompt(get(),k)
   try{await navigator.clipboard.writeText(a.value);visualMsg('Kopierad · bifoga originalet i ChatGPT.|Copied · attach the original in ChatGPT.')}
   catch{a.focus();a.select()}
  }
  $('viReset'+k).onclick=()=>{get().ends[k]=null;pairChanged(get());get().seq=(get().seq||0)+1;if(get().kind===8&&!get().ends.some(Boolean))get().kind=1;visualControls();redraw()}
 }
 for(const [z,id] of ['view','twin'].entries()){
  const canvas=$(id)
  let origin=null
  const point=e=>visualUV(canvas.getBoundingClientRect(),visualBase.width/visualBase.height,e.clientX,e.clientY)
  canvas.addEventListener?.('pointerdown',e=>{
   if(style!==12||!visualBase||e.button!==0||document.body.classList.contains('pinned'))return
   const uv=point(e);if(!uv)return
   who=z;origin={id:e.pointerId,x:uv[0],y:uv[1]};canvas.setPointerCapture(e.pointerId)
   Object.assign(get(),{x:uv[0],y:uv[1]});visualEdited=true;$('viGuide').checked=true;scheduleThumbs();redraw()
  })
  canvas.addEventListener?.('pointermove',e=>{
   if(style!==12||origin?.id!==e.pointerId)return
   const uv=point(e);if(!uv)return
   const rx=Math.abs(uv[0]-origin.x)/2,ry=Math.abs(uv[1]-origin.y)/2
   if(Math.max(rx,ry)<.012)return
   Object.assign(get(),{x:(uv[0]+origin.x)/2,y:(uv[1]+origin.y)/2,rx:Math.max(.01,rx),ry:Math.max(.01,ry)})
   $('virx').value=get().rx*1000;$('viry').value=get().ry*1000;scheduleThumbs();redraw()
  })
  canvas.addEventListener?.('lostpointercapture',()=>{origin=null})
 }
}
if(typeof module!=='undefined')module.exports={visualUV,visualStep,visualStates,visualName,visualPrompt}
let visualGenerating=false
async function visualConnect(){
 if(typeof fetch!=='function'||!/^https?:$/.test(location.protocol))return
 try{
  const check=await fetch('/api/visual',{cache:'no-store'})
  if(check.ok&&(await check.json()).ready){
   $('viCloud').hidden=false;$('viOffline').hidden=true
  }
 }catch{ /* Static hosting continues to support local instruments. */ }
}
async function visualGenerate(k){
 if(visualGenerating||!visualBase)return
 const f=visuals[visualIndex],epoch=visualEpoch
 if(!f.notes[k].trim()){visualMsg('Beskriv först önskat läge i textrutan.|First describe your target in the text field.');return}
 if(!confirm(tr('Skicka originalbild och instruktion till OpenAI för en bild? API-kostnad tillkommer.|Send the original image and prompt to OpenAI for one image? API charges apply.')))return
 visualGenerating=true
 const seq=f.seq=(f.seq||0)+1
 for(const n of [0,1])$('viGen'+n).disabled=true
 visualMsg('Genererar …|Generating …')
 try{
  const prompt=visualPrompt(f,k)
  const jpeg=await new Promise(resolve=>visualBase.toBlob(resolve,'image/jpeg',.94))
  const form=new FormData()
  form.append('image',jpeg,'subject.jpg');form.append('prompt',prompt)
  const res=await fetch('/api/visual',{method:'POST',body:form,headers:{'X-Studio-Action':'generate-endpoint'}})
  if(res.status===429){visualMsg('Vänta eller kontrollera API-kvoten.|Wait or check your API quota.');return}
  if(!res.ok)throw Error('generation')
  const data=await res.json(),img=await visualImage('data:image/png;base64,'+data.image,832)
  if(visualEpoch!==epoch||f.seq!==seq||!visuals.includes(f)){visualMsg('Motivet ändrades. Resultatet används inte.|Subject changed. Result skipped.');return}
  f.ends[k]=img;f.kind=8;pairChanged(f);visualSelect(visuals.indexOf(f));visualManual=k;visualControls();redraw()
 }catch{visualMsg('Kunde inte generera. Kontrollera API-behörighet och saldo.|Generation failed. Check API access and credit.')}
 finally{visualGenerating=false;for(const n of [0,1])$('viGen'+n).disabled=false}
}
