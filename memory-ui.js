;(()=>{
const $=id=>document.getElementById(id),M=Memory,canvas=$('stage'),g=canvas.getContext('2d'),v=$('video')
let en=document.documentElement.lang==='en'
try{en=localStorage.getItem('operative-loop.language')==='en'}catch{}
const tr=s=>s.split('|')[+en]||s.split('|')[0],msg=s=>$('status').textContent=tr(s)
const names=['Vänster arm|Left arm','Höger arm|Right arm','Vänster ben|Left leg','Höger ben|Right leg','Huvud|Head']
const colors=['#73edcb','#ffc17e','#91afff','#ff8eb6','#dbabff']
const labels=['Lyft|Lift','Sänkning|Drop','Ryck|Snap','Vändning|Turn']
const lanes=names.map((n,j)=>{
 const row=document.createElement('div')
 row.style.setProperty('--ink',colors[j])
 row.innerHTML='<button></button><select></select><canvas width="840" height="70"></canvas><input type="range" min="0" max="100" value="85"><label></label>'
 $('lanes').append(row)
 const [button,select,chart,slider,info]=row.children
 chart.setAttribute('aria-hidden','true')
 button.onclick=()=>{active=j;bankUI();paint()}
 select.onchange=()=>{sync();paint()}
 slider.oninput=()=>{sync();paint()}
 chart.onclick=e=>{
  active=j
  const at=(e.clientX-chart.getBoundingClientRect().left)/chart.clientWidth*duration
  const lane=lanes[j]
  let t=at,dist=.3
  bank[j].forEach((ev,k)=>{
   const target=raw?ev.time:lane.map.pairs.find(p=>p[1]===ev.time)?.[0]??ev.time
   if(Math.abs(target-at)<dist){lane.pick=k;t=target;dist=Math.abs(target-at)}
  })
  bankUI();jump(t)
 }
 return {button,select,chart,slider,info,pick:0,repeat:false}
})
let frames,duration,aspect,bank,active=0,sounds=[],tracks=[],pos=0,raw=false,original=false,busy=false
let raf=0,ctx,start,nodes=[],recorder,limit=0,clipURL,outURL,photo,shader
const img=new Image()
img.onload=()=>{photo=photoRig(img);if(frames)paint()};img.src='assets/images/dancer.webp'
const slots=[1,2,0,0,3]
function buildTracks(choice){
 const step=60/Math.min(220,Math.max(40,+$('bpm').value||120))
 tracks=['Puls · 1/4|Pulse · 1/4','Mellanslag|Offbeat','Puls · 1/8|Pulse · 1/8','Puls · 1/2|Pulse · 1/2'].map((name,i)=>{
  const hits=[]
  for(let t=i===1?step/2:0;t<duration;t+=step*[1,1,.5,2][i])hits.push(t)
  return {name:tr(name),hits}
 }).concat(sounds)
 lanes.forEach((lane,i)=>{
  const ix=choice?.[i]??lane.select.selectedIndex
  lane.select.replaceChildren(...tracks.map(a=>new Option(a.name)))
  lane.select.selectedIndex=tracks[ix]?ix:slots[i]
 })
 sync()
}
function sync(){
 lanes.forEach((lane,i)=>{
  const a=tracks[lane.select.selectedIndex],percent=+lane.slider.value
  lane.hits=a.hits.filter(t=>t<duration)
  lane.map=M.clock(bank[i].map(e=>e.time),lane.hits,duration,percent/100)
  lane.info.textContent=percent+'% · '+(lane.repeat?'↻ '+lane.hits.length:lane.map.pairs.length+'/'+bank[i].length)
 })
}
function bankUI(){
 lanes.forEach((l,j)=>{
  l.button.textContent=(l.repeat?'↻ ':'')+tr(names[j])
  l.button.classList.toggle('active',active===j)
  l.slider.setAttribute('aria-label',tr(names[j])+' · Sync');l.select.setAttribute('aria-label',tr(names[j]))
 })
 const lane=lanes[active],list=bank[active]
 $('bank').textContent=tr(names[active])+' · '+list.length+' '+tr('gester|gestures')
 $('gesture').replaceChildren(...list.map((e,j)=>new Option((j+1)+' · '+tr(labels[e.kind])+' · '+e.time.toFixed(2)+' s')))
 $('gesture').selectedIndex=lane.pick
 $('repeat').disabled=$('listen').disabled=!list.length
 $('repeat').textContent=tr(lane.repeat?'Sluta upprepa|Stop repeating':'Upprepa på anslag|Repeat on hits')
 $('repeat').classList.toggle('primary',lane.repeat)
}
function language(){
 document.documentElement.lang=en?'en':'sv'
 $('lang').textContent=en?'SV':'EN'
 document.querySelectorAll('[data-t]').forEach(x=>x.textContent=tr(x.dataset.t))
 buildTracks();bankUI();paint()
}
function init(data,ratio,film){
 stop();frames=data;duration=frames.at(-1)[0];aspect=ratio;original=film;bank=M.library(frames);active=0
 $('seek').max=duration;pos=0;raw=false
 $('view').options[2].disabled=!original
 $('view').value='photo'
 lanes.forEach(l=>{l.repeat=false;l.pick=0;l.slider.value=85})
 buildTracks();bankUI();paint()
}
function charts(){
 lanes.forEach(({chart,hits,map,repeat,slider},i)=>{
  const b=chart.getContext('2d'),x=t=>t*840/duration
  b.fillStyle='#061320';b.fillRect(0,0,840,70)
  b.fillStyle='#c9d6e8'
  for(const t of hits)b.fillRect(x(t),5,2,60)
  b.fillStyle=colors[i]
  for(const e of bank[i]){
   b.globalAlpha=.35;b.fillRect(x(e.time)-3,7,6,13);b.globalAlpha=1
   const dest=map.pairs.find(p=>p[1]===e.time)?.[0]??e.time
   if(!repeat||raw||!+slider.value){b.beginPath();b.arc(x(raw?e.time:dest),43,7,0,7);b.fill()}
  }
  if(repeat&&!raw&&+slider.value)for(const t of hits)b.fillRect(x(t)-6,36,12,14)
  b.fillStyle='#fff';b.fillRect(x(pos)-2,0,4,70)
 })
}
function bones(p,ghost,scale,dx,dy){
 const point=i=>[p[i][0]*scale+dx,p[i][1]*scale+dy]
 g.lineCap='round';g.lineJoin='round'
 g.globalAlpha=ghost ? .37 : 1
 for(const [j,ids] of [...M.groups,[0,3,9,6,0],[13,14]].entries()){
  g.strokeStyle=ghost?'#ffffff':colors[j]||'#607888'
  g.lineWidth=ghost?3:12;g.beginPath()
  ids.forEach((id,k)=>k?g.lineTo(...point(id)):g.moveTo(...point(id)));g.stroke()
  if(j<5&&!ghost){g.fillStyle=colors[j];g.beginPath();g.arc(...point(ids.at(-1)),j===4?29:j===active?18:12,0,7);g.fill()}
 }
 g.globalAlpha=1
}
function paint(){
 const base=M.sample(frames,pos)
 const clocks=lanes.map((l,i)=>raw||limit?pos:l.map(pos))
 const p=M.pose(frames,pos,clocks)
 if(!raw&&!limit)lanes.forEach((l,j)=>{
  if(!l.repeat||!l.hits.length)return
  const [tm,weight]=M.repeat(pos,bank[j][l.pick],l.hits)
  const q=M.pose(frames,pos,lanes.map((_,k)=>k===j?tm:pos))
  for(const i of M.groups[j].slice(1))p[i]=base[i].map((x,k)=>x+(q[i][k]-x)*l.slider.value/100)
 })
 const view=$('view').value,w=canvas.width,h=canvas.height,sz=Math.min(w/aspect,h),x=(w-aspect*sz)/2,y=(h-sz)/2
 g.fillStyle='#08141f';g.fillRect(0,0,w,h)
 if(view==='video'&&original&&v.readyState>=2){
  if(!v.seeking&&Math.abs(v.currentTime-pos)>(raf ? .12 : .025))v.currentTime=pos
  const src=raw?v:warp(base,p)
  g.drawImage(src,x,y,sz*aspect,sz)
  if($('ghost').checked&&!raw)bones(base,true,sz,x,y)
 }else if(view==='photo'&&photo){
  const rig=p.map(([a,b])=>[a-frames[0][1][14][0],b-frames[0][1][14][1]+.084])
  photo(g,w,h,Retarget.unpack(rig.flat()))
  if($('ghost').checked&&!raw){
   const rest=readBody(dancerData.joints).coords.map(([a,b])=>[a*720,b*960])
   const ref=base.map(([a,b])=>[a-frames[0][1][14][0],b-frames[0][1][14][1]+.084])
   bones(Retarget.fit(rest,Retarget.unpack(ref.flat())),true,h/1200,60,167*h/1200)
  }
 }else{
  if($('ghost').checked&&!raw)bones(base,true,sz,x,y)
  bones(p,false,sz,x,y)
 }
 charts();$('seek').value=pos
 $('time').value=pos.toFixed(2)+' / '+duration.toFixed(2)+' s'
 $('before').textContent=raw?'A · Original':'B · Sync';$('before').setAttribute('aria-pressed',String(raw))
 $('mode').textContent=(limit?tr('Gest · original|Gesture · original'):tr(raw?'A · Original|A · Original':'B · Synkroniserad|B · Quantized'))+' · '+tr(sounds.length?'Egen mix|Your mix':'Tyst rutnät|Silent grid')
}
function stop(){
 cancelAnimationFrame(raf);raf=0;v.pause();limit=0
 for(const n of nodes){try{n.stop()}catch{}n.disconnect()}nodes=[]
 if(recorder?.state==='recording')recorder.stop()
 $('play').textContent='▶';$('record').disabled=false
}
function jump(t){stop();pos=Math.min(duration,Math.max(0,t));paint()}
function videoPlay(){
 if(!original||$('view').value!=='video')return
 v.currentTime=pos;v.play().catch(()=>{})
}
async function run(record=false,until=0){
 if(busy)return
 stop();if(record||pos>=duration-.005)pos=0
 limit=until
 let dest
 if(sounds.length){ctx??=new AudioContext();await ctx.resume()}
 paint()
 if(record){
  if(!canvas.captureStream||!window.MediaRecorder)throw Error('MediaRecorder')
  const s=canvas.captureStream(30)
  if(sounds.length){dest=ctx.createMediaStreamDestination();s.addTrack(dest.stream.getAudioTracks()[0])}
  const chunks=[],r=recorder=new MediaRecorder(s)
  r.ondataavailable=e=>chunks.push(e.data)
  r.onstop=()=>{
   s.getTracks().forEach(x=>x.stop());if(outURL)URL.revokeObjectURL(outURL)
   const a=$('download');a.href=outURL=URL.createObjectURL(new Blob(chunks,{type:r.mimeType}));a.download='Movement-Memory.'+(r.mimeType.includes('mp4')?'mp4':'webm');a.hidden=false
  }
  r.start();$('record').disabled=true
 }
 const now=()=>sounds.length?ctx.currentTime:performance.now()/1000
 const mix=sounds.filter(s=>s.on&&s.buf.duration>pos)
 start=now()-pos
 for(const s of mix){
  const n=ctx.createBufferSource(),gain=ctx.createGain();n.buffer=s.buf;gain.gain.value=.85/mix.length
  n.connect(gain);gain.connect(ctx.destination);if(dest)gain.connect(dest)
  n.start(0,pos);nodes.push(n)
 }
 videoPlay()
 function tick(){
  pos=now()-start
  if(pos>=(limit||duration)){pos=limit||0;stop();paint();return}
  raf=requestAnimationFrame(tick);paint()
 }
 tick()
}
function fail(e){stop();msg(tr('Kunde inte köra · |Could not run · ')+e.message)}
$('play').onclick=()=>raf?stop():run().catch(fail)
$('record').onclick=()=>run(true).catch(fail)
$('reset').onclick=()=>jump(0)
$('before').onclick=()=>{raw=!raw;paint()}
$('seek').oninput=e=>jump(+e.target.value)
$('view').onchange=()=>{if(raf&&$('view').value==='video')videoPlay();else v.pause();paint()}
$('ghost').oninput=paint
$('bpm').oninput=()=>{buildTracks();paint()}
$('lang').onclick=()=>{en=!en;language()}
$('gesture').onchange=e=>{lanes[active].pick=e.target.selectedIndex;jump(bank[active][lanes[active].pick].time)}
$('listen').onclick=()=>{const e=bank[active][lanes[active].pick];pos=e.start;run(false,e.end).catch(fail)}
$('repeat').onclick=()=>{const l=lanes[active];l.repeat=!l.repeat;raw=false;sync();bankUI();paint()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
function lock(state){
 busy=state
 for(const id of ['film','audio','play','record','demo','load','save','listen','analyse'])$(id).disabled=state
 $('progress').hidden=!state
 if(!state){$('analyse').disabled=!clipURL||!Number.isFinite(v.duration);bankUI()}
}
function seekVideo(t){
 if(Math.abs(v.currentTime-t)<.001&&v.readyState>=2)return Promise.resolve()
 return new Promise((ok,no)=>{
  const finish=err=>{clearTimeout(timer);v.removeEventListener('seeked',done);err?no(err):ok()}
  const done=()=>finish()
  const timer=setTimeout(()=>finish(Error(tr('Kunde inte läsa bildruta|Frame timeout'))),7000)
  v.addEventListener('seeked',done);v.currentTime=t
 })
}
$('film').onchange=e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value='';openMovie(file)
}
function openMovie(file){
 stop();original=false;$('view').value='photo';$('view').options[2].disabled=true
 if(clipURL)URL.revokeObjectURL(clipURL)
 $('analyse').disabled=true
 msg('Läser film …|Opening video …')
 v.onloadedmetadata=()=>{
  if(!Number.isFinite(v.duration)||v.duration<1){msg('Välj en film på minst en sekund.|Choose a clip at least one second long.');return}
  $('analyse').disabled=false
  msg(tr('Ny film vald · tryck Hitta rörelser. Visar ännu föregående dans.|New video selected · tap Find gestures. Still showing previous dance.'))
 }
 v.onerror=()=>msg('Kan inte läsa filmen. Prova MP4.|Cannot decode video. Try MP4.')
 v.src=clipURL=URL.createObjectURL(file);v.preload='auto';v.load()
}
v.onseeked=()=>{if(original&&!busy&&!raf&&$('view').value==='video')paint()}
$('analyse').onclick=async()=>{
 stop();lock(true);$('progress').value=0
 original=false;$('view').value="photo";$('view').options[2].disabled=true
 let model
 try{
  msg('Hämtar kroppsspårning …|Loading pose tracker …')
  model=await openVision(false,true,'lite',false)
  const data=[],end=Math.min(30,v.duration-.01),n=Math.ceil(end*15),ratio=v.videoWidth/v.videoHeight
  const input=document.createElement('canvas'),s=Math.min(1,640/Math.max(v.videoWidth,v.videoHeight))
  input.width=Math.round(v.videoWidth*s);input.height=Math.round(v.videoHeight*s)
  const draw=input.getContext('2d')
  let side
  for(let i=0;i<=n;i++){
   const t=i*end/n
   await seekVideo(t)
   draw.drawImage(v,0,0,input.width,input.height)
   const result=readBody(model.detect(input,false,Math.round(t*1000)).points,side)
   if(result){
    side=result.left
    const points=result.coords.map(([x,y])=>[x*ratio,y])
    data.push([t,points,result.coords.map(p=>p[3])])
   }
   $('progress').value=i/n
   if(i%5===0){msg(tr('Följer kroppen|Tracking body')+' · '+Math.round(100*i/n)+'%');await new Promise(r=>setTimeout(r,0))}
  }
  if(data.length<8||data.length<n*.45)throw Error(tr('För få tydliga poser. Visa hela kroppen.|Too few good poses. Keep full body visible.'))
  await seekVideo(0)
  init(data,ratio,true)
  msg(data.length+'/'+(n+1)+' '+tr('poser · |poses · ')+bank.flat().length+tr(' gester. Välj Film för att se din video.| gestures. Choose Video to see your footage.'))
 }catch(e){fail(e)}finally{model?.close();lock(false)}
}
function tracksUI(){
 $('tracks').replaceChildren()
 for(const s of sounds){
  const row=document.createElement('label'),check=document.createElement('input')
  check.type='checkbox';check.checked=s.on
  check.onchange=()=>{stop();s.on=check.checked}
  row.append(check,' '+s.name+' · '+s.hits.length);$('tracks').append(row)
 }
}
$('audio').onchange=async e=>{
 const files=Array.from(e.target.files);e.target.value=''
 if(!files.length)return
 stop();lock(true);$('progress').value=0
 try{
  const decoder=new OfflineAudioContext(1,1,16000),items=[],result=[]
  for(const f of files){
   if(/\.zip$/i.test(f.name)){
    for(const entry of await zipEntries(f))if(!/\.mp4$/i.test(entry.name))items.push({name:entry.name,size:entry.size,bytes:()=>zipBytes(f,entry)})
   }else items.push({name:f.name,size:f.size,bytes:()=>f.arrayBuffer()})
  }
  if(!items.length||items.length>12)throw Error(tr('Välj 1–12 spår.|Choose 1–12 tracks.'))
  for(const it of items){
   if(it.size>120000000)throw Error('120 MB / '+it.name)
   msg(tr('Analyserar |Analysing ')+it.name)
   const pcm=await decoder.decodeAudioData(await it.bytes())
   const rate=pcm.sampleRate,len=Math.min(pcm.length,30*rate),buf=decoder.createBuffer(1,len,rate)
   const out=buf.getChannelData(0)
   for(let j=0;j<pcm.numberOfChannels;j++){
    const a=pcm.getChannelData(j)
    for(let i=0;i<len;i++)out[i]+=a[i]/pcm.numberOfChannels
   }
   result.push({name:it.name.split('/').pop(),buf,hits:M.hits(out,rate),on:true})
   $('progress').value=result.length/items.length
   await new Promise(r=>setTimeout(r,0))
  }
  sounds=result;tracksUI()
  const patterns=[/snare|virvel|drum/i,/hat|guitar|perc/i,/kick|drum/i,/bass|bas/i,/vox|vocal|voice/i]
  buildTracks(patterns.map((re,j)=>{const k=sounds.findIndex(a=>re.test(a.name));return 4+(k<0?j%sounds.length:k)}))
  jump(0);msg(tr('Spår klara · välj instrument per kroppsdel.|Ready · choose a stem for each part.'))
 }catch(e){fail(e)}finally{lock(false)}
}
$('demo').onclick=()=>{sounds=[];tracksUI();init(M.demo(),.75,false);buildTracks(slots);paint();msg('Demo · 8 s')}
const key='director.memory.22'
$('save').onclick=()=>{
 try{
  const state={frames,aspect,bpm:$('bpm').value,lanes:lanes.map(l=>[l.pick,l.repeat,l.slider.value,l.select.selectedIndex,l.select.value])}
  localStorage.setItem(key,JSON.stringify(state))
  msg('Rörelser sparade lokalt. Ljud och film sparas inte.|Poses saved locally. Audio and video excluded.')
 }catch{msg('Inte tillräckligt med lagring.|Storage unavailable.')}
}
$('load').onclick=()=>{
 try{
  const a=JSON.parse(localStorage.getItem(key))
  if(!a?.frames?.length)throw Error()
  $('bpm').value=a.bpm;init(a.frames,a.aspect,false)
  let missing=false
  buildTracks(a.lanes.map(([k,r,s,index,name],i)=>{
   const l=lanes[i];l.pick=Math.min(bank[i].length-1,k);l.repeat=r&&l.pick>=0;l.slider.value=s
   if(index<4)return index
   const j=tracks.findIndex(x=>x.name===name)
   if(j<0)missing=true
   return j
  }))
  bankUI();paint()
  msg(missing?'Läs in samma ljudspår och återkalla igen. Visar rutnät.|Reload the same audio and recall again. Using grid.':'Minne laddat som dansare.|Memory loaded as dancer.')
 }catch{msg('Inget läsbart minne här ännu.|No saved memory here yet.')}
}
// Local inverse-distance warp in image-height units. Fixed joints anchor the torso.
function makeShader(){
 const surface=document.createElement('canvas'),gl=surface.getContext('webgl',{alpha:false,antialias:false})
 if(!gl)throw Error('WebGL')
 const program=gl.createProgram()
 function attach(type,src){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Shader')
  gl.attachShader(program,shader)
 }
 attach(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 uv;void main(){gl_Position=vec4(p,0.,1.);uv=vec2(p.x,-p.y)*.5+.5;}')
 attach(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 uv;
 uniform sampler2D frame;
 uniform vec4 joint[15];
 uniform float aspect, radius;
 void main(){
  vec2 scale=vec2(aspect,1.),p=uv*scale,d=vec2(0.);
  float sum=.02;
  for(int j=0;j<15;j++){
   vec2 r=(p-joint[j].xy)/radius;
   float w=exp(-dot(r,r)*2.);
   d+=joint[j].zw*w;sum+=w;
  }
  gl_FragColor=texture2D(frame,uv-d/sum/scale);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('WebGL link')
 gl.useProgram(program)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 const loc=k=>gl.getUniformLocation(program,k)
 return (a,b)=>{
  const scale=Math.min(1,800/Math.max(v.videoWidth,v.videoHeight))
  if(surface.width!==Math.round(v.videoWidth*scale)||surface.height!==Math.round(v.videoHeight*scale)){
   surface.width=Math.round(v.videoWidth*scale);surface.height=Math.round(v.videoHeight*scale)
  }
  gl.viewport(0,0,surface.width,surface.height)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v)
  const r=Math.max(.04,Math.hypot(a[13][0]-a[14][0],a[13][1]-a[14][1])*.35)
  gl.uniform1f(loc('aspect'),aspect);gl.uniform1f(loc('radius'),r)
  gl.uniform4fv(loc('joint[0]'),new Float32Array(a.flatMap(([x,y],j)=>{
   const dx=b[j][0]-x,dy=b[j][1]-y,f=Math.min(1,r*.78/Math.max(.0001,Math.hypot(dx,dy)))
   return [x+dx*f,y+dy*f,dx*f,dy*f]
  })))
  gl.drawArrays(gl.TRIANGLES,0,3);return surface
 }
}
function warp(a,b){
 try{shader??=makeShader();return shader(a,b)}
 catch{$('view').value='bones';msg('Filmvyn kräver WebGL. Visar leder.|Video view requires WebGL. Showing joints.');return v}
}
init(M.demo(),.75,false);language()
if(typeof window!=='undefined'&&window.opener&&location.hash==='#take'&&location.origin!=='null'){
 const receive=e=>{
  if(e.source!==window.opener||e.origin!==location.origin||e.data?.type!=='memory-video-22'||!(e.data.file instanceof Blob))return
  window.removeEventListener('message',receive)
  if(!clipURL&&!busy)openMovie(e.data.file)
 }
 window.addEventListener('message',receive)
 window.opener.postMessage('memory-ready-22',location.origin)
}
})()
