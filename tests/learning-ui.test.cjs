const test=require('node:test'),a=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs')
function boot(graph=false){
 const read=name=>fs.readFileSync(__dirname+'/../'+name,'utf8')
 const nodes={},html=read('memory.html'),store={}
 let tick,seconds=0
 const ctx=new Proxy({},{get:(_,key)=>key==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}})
 function el(){
  return {style:{setProperty(){}},classList:{toggle(){}},setAttribute(){},children:[],options:[{},{},{}],selectedIndex:-1,
   append(...a){this.children.push(...a)},replaceChildren(...a){this.options=a;this.children=a},
   set innerHTML(x){this.children=Array.from({length:5},el)},pause(){},getContext(){return ctx}}
 }
 for(const [,id] of html.matchAll(/id="(\w+)"/g))nodes[id]=el()
 Object.assign(nodes.stage,{width:600,height:800});nodes.bpm.value=120
 const s={AbortController,setTimeout,clearTimeout,document:{getElementById:id=>nodes[id],documentElement:{},createElement:el,querySelectorAll:()=>[],addEventListener(){}},
  Image:class {},Option:class{},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},performance:{now:()=>seconds*1000},
  requestAnimationFrame:f=>{tick=f;return 1},cancelAnimationFrame(){tick=null}}
 if(graph){
  s.window={addEventListener(){}}
  s.document.createElementNS=el
  Object.assign(nodes.flowPort,{clientWidth:320,clientHeight:340,addEventListener(){}})
 }
 for(const [,f]of html.matchAll(/script src="([^"?]+)/g))vm.runInNewContext(read(f),s)
 return {n:nodes,env:s,advance:t=>{seconds+=t;tick()},store}
}
test('saved family, seed, range and bounce survive recall and pause',async()=>{
 const {n,advance,store}=boot()
 n.seek.oninput({target:{value:1}});n.markIn.onclick()
 n.seek.oninput({target:{value:3}});n.markOut.onclick()
 n.transport.value='bounce';n.transport.onchange()
 n.shuffle.onclick();n.variation.oninput({target:{value:'34'}})
 n.save.onclick()
 const saved=JSON.parse(store['director.memory.22'])
 a.equal(saved.lanes[0][7],34);a.equal(saved.lanes[0][8],2)
 n.demo.onclick();n.load.onclick()
 a.equal(n.transport.value,'bounce');a.equal(n.variation.value,34)
 await n.play.onclick();advance(2.25)
 a.match(n.time.value,/2.75/);a.equal(n.seek.value,1.25)
 n.play.onclick();await n.play.onclick();advance(.25)
 a.match(n.time.value,/2.50/);a.equal(n.seek.value,1.5)
 n.reset.onclick();a.equal(n.seek.value,1)
})
test('2.2 presets keep legacy repeat and default to one pass',()=>{
 const {n,store}=boot()
 n.save.onclick()
 const k='director.memory.22',s=JSON.parse(store[k])
 delete s.lo;delete s.hi;delete s.mode
 s.lanes=s.lanes.map(row=>row.slice(0,5));s.lanes[0][1]=true
 store[k]=JSON.stringify(s);n.load.onclick();n.save.onclick()
 const r=JSON.parse(store[k])
 a.equal(r.mode,'once');a.equal(r.lanes[0][1],true);a.equal(r.lanes[0][5],false)
})
test('full song keeps one audio clock through turns and a short last pass',async()=>{
 const {env,n,advance}=boot(),starts=[]
 function buffer(length,rate){
  const samples=new Float32Array(length)
  return {length,duration:length/rate,sampleRate:rate,numberOfChannels:1,getChannelData:()=>samples}
 }
 env.OfflineAudioContext=class{
  async decodeAudioData(){
   const b=buffer(35*16000,16000)
   for(const t of [1,11,34])b.getChannelData().fill(.6,t*16000,t*16000+500)
   return b
  }
  createBuffer(_,len,rate){return buffer(len,rate)}
 }
 let clock
 env.AudioContext=class{
  constructor(){clock=this;this.currentTime=0}
  resume(){}
  createBuffer(_,len,rate){return buffer(len,rate)}
  createGain(){return {gain:{},connect(){}}}
  createBufferSource(){return {start(origin,at){starts.push([at,this.loop])},stop(){},connect(){},disconnect(){}}}
 }
 await n.audio.onchange({target:{files:[{name:'drums.wav',size:10,arrayBuffer(){}}]}})
 a.equal(n.seek.max,35,n.status.textContent);a.equal(n.fillSong.checked,true);a.equal(n.transport.value,'bounce')
 a.equal(n.tracks.children[0].children.at(-1),' drums.wav · 3')
 await n.play.onclick()
 const move=t=>{clock.currentTime=t;advance(0)}
 move(9);a.match(n.mode.textContent,/Pass 2 ← 7.00/)
 move(17);a.match(n.mode.textContent,/Pass 3 → 1.00/)
 move(34.5);a.match(n.mode.textContent,/Pass 5 → 2.50/);a.equal(n.seek.value,34.5)
 move(35);a.equal(n.seek.value,0);a.deepEqual(starts,[[0,undefined]])
 n.nextPass.onclick();a.equal(n.seek.value,8);n.prevPass.onclick();a.equal(n.seek.value,0)
 n.fillSong.checked=false;n.fillSong.onchange();a.equal(n.seek.max,8)
})
test('section demo shares phrase, edits and restores without audio files',()=>{
 const {n,store}=boot()
 n.formDemo.onclick()
 a.equal(n.seek.max,36)
 a.equal(n.formBar.children.length,5)
 const first=n.sourceSpan.value
 n.again.onclick();a.equal(n.seek.value,20);a.equal(n.sourceSpan.value,first)
 n.partPick.onchange({target:{selectedIndex:1}});a.equal(n.seek.value,8)
 n.again.onclick();a.equal(n.seek.value,28)
 n.partName.onchange({target:{value:'verse'}})
 n.seek.oninput({target:{value:31}});n.partSplit.onclick();a.equal(n.formBar.children.length,6)
 n.save.onclick()
 const s=JSON.parse(store['director.memory.22'])
 a.equal(s.form.sections[1].type,'verse')
 n.demo.onclick();n.load.onclick()
 a.equal(n.formBar.children.length,6)
 n.partReset.onclick();a.equal(n.formBar.children.length,5)
})
test('import runs analysis and manual phrase choices follow the entire family',async()=>{
 const {env,n,store}=boot()
 const wave=new Float32Array(32*16000)
 for(let i=0;i<wave.length;i++){
  const t=i/16000,alt=t%16>=8
  wave[i]=Math.sin(t*2*Math.PI*(alt?700:200))*(alt?.4:.2)
 }
 const buffer=out=>({length:out.length,duration:out.length/16000,sampleRate:16000,numberOfChannels:1,getChannelData:()=>out})
 env.OfflineAudioContext=class{
  async decodeAudioData(){return buffer(wave)}
  createBuffer(_,len){return buffer(new Float32Array(len))}
 }
 await n.audio.onchange({target:{files:[{name:'test.wav',size:10,arrayBuffer(){}}]}})
 a.equal(n.formBar.children.length,4)
 n.formBar.children[1].onclick()
 n.partPhrase.onchange({target:{value:'0.25'}})
 n.again.onclick();a.equal(n.seek.value,24)
 a.equal(n.partPhrase.value,'0.25')
 n.seek.oninput({target:{value:23}})
 n.partMove.onclick();n.save.onclick()
 const state=JSON.parse(store['director.memory.22'])
 a.equal(state.form.sections[3].start,23)
 n.partReset.onclick();n.load.onclick()
 n.formBar.children[3].onclick()
 a.equal(n.seek.value,23);a.equal(n.partPhrase.value,'0.25')
})
test('native playback uses audible WAV mix from ZIP even with a failed entry',async()=>{
 const {env,n,advance}=boot(),Batch=require('../batch'),Mix=require('../monitor')
 const samples=new Float32Array(2*16000)
 samples.fill(.23,16000,16800)
 const wav=Mix.wav({rate:16000,samples}),silence=Mix.wav({rate:16000,samples:new Float32Array(samples.length)})
 const zip=await Batch.zip([['drums.wav',wav],['rest.wav',silence],['bad.wav',new Blob(['bad'])]])
 zip.name='take.zip'
 let monitorFile,started=0
 Object.assign(env,{Blob,TextDecoder,URL:{createObjectURL:f=>{monitorFile=f;return 'blob:test'},revokeObjectURL(){}}})
 const buffer=out=>({length:out.length,duration:out.length/16000,sampleRate:16000,numberOfChannels:1,getChannelData:()=>out})
 env.OfflineAudioContext=class{
  async decodeAudioData(bytes){
   if(bytes.byteLength<44)throw Error('decode')
   return buffer(Float32Array.from(new Int16Array(bytes,44),x=>x/32768))
  }
  createBuffer(_,len){return buffer(new Float32Array(len))}
 }
 n.route.value='media'
 Object.assign(n.nativeMix,{load(){},removeAttribute(){},play(){started++}})
 n.formDemo.onclick()
 const src={width:538,height:768}
 env.Figure={load:async()=>({src,image:src})}
 const photo=n.film.onchange({target:{files:[{name:'dancer.jpg'}]}})
 await n.audio.onchange({target:{files:[zip]}})
 await photo
 a.equal(n.view.value,'avatar')
 a.equal(n.sceneLook.value,'avatar')
 a.ok(monitorFile,n.status.textContent)
 a.match(n.mixInfo.textContent,/bad.wav/)
 const output=new Int16Array(await monitorFile.arrayBuffer(),44)
 a.ok(output[16000]>10000)
 await n.play.onclick()
 a.equal(started,1);a.equal(n.nativeMix.muted,false)
 n.nativeMix.currentTime=1.02;advance(1.02)
 a.ok(n.meter.value>.3);a.equal(n.seek.value,1.02)
 n.nativeMix.ended=true;advance(1);a.equal(n.seek.value,0)
 n.nativeMix.ended=false
 await n.audible.onclick()
 a.equal(n.nativeMix.currentTime,.9);a.equal(started,2)
})
test('chorus preview respects the lead, returns only and saved values',async()=>{
 const {n,advance}=boot()
 n.formDemo.onclick();n.prepare.checked=true;n.lead.value=3
 n.reprise.checked=true;n.reprise.onchange()
 n.previewCue.onclick()
 a.match(n.previewCue.textContent,/⏸/);a.equal(n.flowPlay.textContent,"⏸")
 a.ok(Math.abs(n.seek.value-24.3)<.001)
 advance(2.2);a.ok(Math.abs(n.prepBar.value-.5)<.001)
 advance(3.6);a.equal(n.seek.value,30)
 n.save.onclick();n.lead.value=0;n.reprise.checked=false;n.load.onclick()
 a.equal(n.lead.value,3);a.equal(n.reprise.checked,true)
})
test('Anticipation mirrors transport state in both players',async()=>{
 const {n}=boot()
 n.formDemo.onclick()
 await n.play.onclick()
 a.equal(n.play.textContent,'⏸');a.equal(n.miniPlay.textContent,'⏸')
 n.miniPlay.onclick();a.equal(n.play.textContent,'▶')
})
test('Canvas edits only the chosen chorus and restores its arm channel',()=>{
 const {n,store}=boot(true)
 n.formDemo.onclick()
 const tap=i=>n.flowMap.children[i].onclick()
 tap(5)
 n.flowMethod.value='repeat';n.flowMethod.onchange()
 tap(8)
 n.flowTrack.value='2';n.flowTrack.onchange()
 n.save.onclick()
 const rows=JSON.parse(store['director.memory.22']).form.sections
 a.equal(rows[1].method,undefined)
 a.equal(rows[4].method,'repeat')
 a.equal(rows[4].links[1].track,2)
 n.formDemo.onclick();n.load.onclick()
 tap(5);tap(8)
 a.equal(n.flowTrack.value,'2')
 n.flowPlus.onclick();a.ok(parseInt(n.flowScale.textContent)>100)
 n.flowFit.onclick();a.ok(parseInt(n.flowScale.textContent)<50)
})
test('each scene cuts on the song clock and preserves independent face settings',async()=>{
 const {n,advance,store}=boot(true)
 n.formDemo.onclick()
 n.sceneType.onchange({target:{value:'photo'}})
 n.flowMap.children[2].onclick()
 n.sceneType.onchange({target:{value:'face'}})
 n.sceneVoice.onchange({target:{value:'2'}})
 n.flowMap.children[1].onclick()
 await n.play.onclick()
 advance(7.98);a.equal(n.sceneType.value,'photo')
 advance(.03);a.equal(n.sceneType.value,'face')
 a.equal(n.sceneVoice.value,'2')
 a.equal(n.play.textContent,'⏸')
 advance(8);a.equal(n.sceneType.value,'')
 n.play.onclick()
 n.save.onclick()
 const rows=JSON.parse(store['director.memory.22']).form.sections
 a.equal(rows[1].scene,'face')
 a.equal(rows[4].scene,undefined)
 n.formDemo.onclick();n.load.onclick()
 n.flowMap.children[2].onclick()
 a.equal(n.sceneVoice.value,'2')
})
test('two local clips share no audio and second clip takes over at eight seconds',async()=>{
 const {env,n,advance,store}=boot(true)
 const videos=[],released=[],original=env.document.createElement
 env.URL={createObjectURL:f=>'blob:'+f.name,revokeObjectURL:u=>released.push(u)}
 env.document.createElement=tag=>{
  if(tag!=='video')return original()
  const v={load(){},removeAttribute(){},currentTime:0,paused:true,duration:5,readyState:4,videoWidth:720,videoHeight:1280,
   pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()}}
  videos.push(v);return v
 }
 n.formDemo.onclick()
 n.sceneAdd.onclick()
 n.sceneAdd.onchange({target:{files:[{name:'a.mp4',size:1,lastModified:1},{name:'b.mp4',size:2,lastModified:1}]}})
 a.equal(videos[0].muted,true)
 n.flowMap.children[2].onclick()
 n.sceneType.onchange({target:{value:'close'}})
 n.sceneClip.onchange({target:{value:JSON.stringify(['b.mp4',2,1])}})
 n.sceneOffset.onchange({target:{value:1}})
 n.flowMap.children[1].onclick()
 await n.play.onclick()
 const v=videos.at(-1)
 a.equal(v.src,'blob:a.mp4');a.equal(v.paused,false)
 advance(8.25)
 a.equal(v.paused,true);a.ok(released.includes(v.src))
 const b=videos.findLast(x=>x.src==='blob:b.mp4')
 a.equal(b.muted,true);a.equal(b.currentTime,1.25)
 a.equal(n.sceneType.value,'close')
 n.play.onclick();a.ok(b.paused)
 n.save.onclick()
 a.ok(!store['director.memory.22'].includes('blob:'))
})
test('the property tree follows scene changes and stores two separate brow inputs',()=>{
 const {n,store}=boot(true)
 n.formDemo.onclick()
 const nodes=()=>n.flowMap.children
 n.sceneType.onchange({target:{value:'face'}})
 a.match(nodes()[7].textContent,/Mun/)
 a.ok(!nodes().some(b=>b.textContent?.includes('arm')))
 for(const [j,k] of [[9,1],[11,2]]){
  nodes()[j].onclick()
  n.flowTrack.value=String(k);n.flowTrack.onchange()
 }
 n.save.onclick()
 a.deepEqual(JSON.parse(store['director.memory.22']).form.sections[0].faceTracks,{2:1,4:2})
 n.sceneType.onchange({target:{value:'close'}})
 a.match(nodes()[7].textContent,/Film/)
 a.match(nodes()[11].textContent,/Spåra/)
 n.sceneType.onchange({target:{value:'photo'}})
 a.match(nodes()[7].textContent,/arm/)
})
test('orange node edits, previews and recalls the second beat of the chorus',async()=>{
 const {n,advance,store}=boot(true)
 n.formDemo.onclick()
 const edge=()=>n.flowMap.children.find(b=>b.className==='edgeNode')
 edge().onclick()
 a.equal(n.fxPanel.hidden,false)
 n.fxKind.value='morph';n.fxTrack.value='0';n.fxBeat.value='2';n.fxLength.value='2';n.fxBeat.onchange()
 a.match(n.fxTime.textContent,/8.50 s · 1.00 s/)
 await n.fxTry.onclick()
 a.ok(Math.abs(n.seek.value-7.7)<.001)
 advance(1.3);a.equal(n.seek.value,9)
 advance(2);a.equal(n.seek.value,10.5)
 n.save.onclick()
 a.equal(JSON.parse(store['director.memory.22']).form.sections[1].fx.type,'morph')
 n.formDemo.onclick();n.load.onclick()
 edge().onclick();a.equal(n.fxBeat.value,'2')
})
test('export from graph starts at zero and offers nonempty finalized MP4',async()=>{
 const {n,env,advance}=boot(true)
 let blob,stopped=false
 n.formDemo.onclick();n.seek.oninput({target:{value:5}})
 n.exportBox.scrollIntoView=()=>{}
 n.stage.captureStream=()=>({getTracks:()=>[{stop(){stopped=true}}]})
 env.URL={createObjectURL:b=>{blob=b;return 'blob:export'}}
 env.Blob=Blob
 env.MediaRecorder=env.window.MediaRecorder=class{
  static isTypeSupported=t=>t==='video/mp4'
  mimeType='video/mp4'
  start(){this.state='recording'}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob(['mock'])});this.onstop()}
 }
 env.offerRecording=()=>{}
 await n.exportFocus.onclick()
 a.equal(n.seek.value,0);a.equal(n.finish.hidden,false)
 advance(2);n.finish.onclick()
 a.ok(stopped);a.equal(blob.size,4)
 a.equal(n.download.download,'Canvas.mp4');a.equal(n.download.hidden,false)
})
test('Possession keeps the face tree, separate sources, live shader and original fallback on loss',async()=>{
 const {env,n,store,advance}=boot(true)
 let found=true,draws=0,loads=0
 const original=env.document.createElement
 env.URL={createObjectURL:()=> 'blob:local',revokeObjectURL(){}}
 env.document.createElement=tag=>tag==='video'?{load(){},removeAttribute(){},currentTime:0,paused:true,duration:7,readyState:4,videoWidth:540,videoHeight:720,pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()}}:original()
 const points=Array.from({length:478},()=>({x:.5,y:.5}))
 points[234].x=.3;points[454].x=.7;points[10].y=.2;points[152].y=.7
 env.openVision=async()=>{loads++;return {detect:()=>({points:found?points:null})}}
 env.captureFace=()=>draws++
 vm.runInNewContext('Actor.renderer=()=>src=>{captureFace();return src}',env)
 n.formDemo.onclick()
 n.sceneType.onchange({target:{value:'possess'}})
 n.sceneAdd.onclick()
 n.sceneAdd.onchange({target:{files:[{name:'a.mp4',size:1,lastModified:1}]}})
 await new Promise(resolve=>setImmediate(resolve))
 a.equal(loads,1);a.ok(draws>0)
 a.equal(n.sceneVideo.hidden,false);a.equal(n.sceneType.value,'possess')
 for(const [j,k] of [[7,2],[8,1],[9,0],[11,3]]){
  n.flowMap.children[j].onclick()
  n.flowTrack.value=String(k);n.flowTrack.onchange()
 }
 a.equal(n.sceneVoice.value,'2')
 n.save.onclick()
 const scene=JSON.parse(store['director.memory.22']).form.sections[0]
 a.deepEqual(scene.faceTracks,{0:2,1:1,2:0,4:3})
 await n.play.onclick()
 const previous=draws
 found=false;advance(.25)
 a.equal(previous,draws);a.match(n.sceneNote.textContent,/original/)
 found=true;advance(.25);a.ok(draws>previous)
 n.play.onclick()
})
test('3D puppet keeps limb controls, yaw and two sound bindings through recall',()=>{
 const {n}=boot(true)
 n.formDemo.onclick()
 n.sceneType.onchange({target:{value:'doll'}})
 a.equal(n.sceneDoll.hidden,false)
 a.match(n.flowMap.children[7].textContent,/arm/)
 n.sceneAngle.oninput({target:{value:'72'}})
 n.sceneKick.onchange({target:{value:'3'}});n.sceneTurn.onchange({target:{value:'0'}})
 n.save.onclick();n.formDemo.onclick();n.load.onclick()
 a.equal(n.sceneType.value,'doll')
 a.equal(n.sceneAngle.value,72);a.equal(n.sceneKick.value,'3');a.equal(n.sceneTurn.value,'0')
})
test('node lengths, saved moves and selected render continue the chosen scene into both handles',async()=>{
 const {env,n,store,advance}=boot(true)
 n.formDemo.onclick()
 a.match(n.flowMap.children[2].textContent,/8.00 s/)
 n.flowMap.children[2].onclick()
 n.sceneType.onchange({target:{value:'doll'}})
 n.sceneMove.onchange({target:{value:'lock'}});n.sceneLook.onchange({target:{value:'photo'}})
 n.save.onclick()
 const sec=JSON.parse(store['director.memory.22']).form.sections[1]
 a.equal(sec.move,'lock');a.equal(sec.look,'photo')
 n.cutMode.value='one';n.cutPre.value=500;n.cutPost.value=1000;n.cutMode.oninput()
 a.match(n.cutInfo.textContent,/9[.]500 s/)
 n.stage.captureStream=()=>({getTracks:()=>[]})
 env.URL={createObjectURL:()=> 'blob:export'}
 env.Blob=Blob;env.offerRecording=()=>{}
 env.MediaRecorder=env.window.MediaRecorder=class{
  mimeType='video/mp4'
  start(){this.state='recording'}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob(['mock'])});this.onstop()}
 }
 const result=n.record.onclick()
 await new Promise(resolve=>setImmediate(resolve))
 a.equal(n.seek.value,7.5);a.equal(n.sceneType.value,'doll')
 advance(9);a.equal(n.sceneType.value,'doll')
 advance(.51);await result
 a.equal(n.download.download,'Canvas-02-01.mp4')
 a.equal(n.seek.value,8)
})
test('a separate ZIP vocal reaches the face via the worker and keeps the selected timing',async()=>{
 const {env,n}=boot(true),Batch=require('../batch'),Mix=require('../monitor')
 const samples=Float32Array.from({length:32000},(_,i)=>.3*Math.sin(i*i/64000))
 const zip=await Batch.zip([['drums.wav',Mix.wav({rate:16000,samples:new Float32Array(samples.length)})],['lead-vocals.wav',Mix.wav({rate:16000,samples})]])
 zip.name='take.zip'
 Object.assign(env,{Blob,TextDecoder,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}}})
 const buffer=out=>({length:out.length,duration:out.length/16000,sampleRate:16000,numberOfChannels:1,getChannelData:()=>out})
 env.OfflineAudioContext=class{
  async decodeAudioData(bytes){return buffer(Float32Array.from(new Int16Array(bytes,44),x=>x/32768))}
  createBuffer(_,len){return buffer(new Float32Array(len))}
 }
 let stream
 env.Worker=class{
  postMessage({samples,rate}){stream=require('../head-audio-worker').analyse(samples,rate);this.onmessage({data:{stream}})}
  terminate(){}
 }
 n.formDemo.onclick()
 await n.audio.onchange({target:{files:[zip]}})
 a.ok(stream,n.status.textContent)
 n.sceneType.onchange({target:{value:'face'}})
 a.equal(n.sceneVoice.value,'5')
 n.sceneDelay.oninput({target:{value:'40'}})
 n.seek.oninput({target:{value:.41}})
 a.equal(n.sceneViseme.textContent,'HeadAudio · '+require('../lip-sync').shape(stream,.45).label)
})
test('section batch packs five movies and an edit list',async()=>{
 const {env,n,advance}=boot(true)
 n.formDemo.onclick();n.cutMode.value='all';n.cutPre.value=400;n.cutPost.value=400
 n.stage.captureStream=()=>({getTracks:()=>[]})
 let archive
 Object.assign(env,{Blob,TextEncoder,URL:{createObjectURL:b=>{archive=b;return 'blob:zip'}}})
 env.MediaRecorder=env.window.MediaRecorder=class{
  mimeType='video/mp4'
  start(){this.state='recording'}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob(['mock'])});this.onstop()}
 }
 const result=n.record.onclick()
 for(let j=0;j<5;j++){await new Promise(r=>setImmediate(r));advance(10)}
 await result
 a.equal(n.download.download,'Canvas.zip')
 a.equal(n.sendKling.hidden,false);a.match(n.klingPrompt.value,/motion clip/)
 const content=await archive.text()
 a.ok(content.includes('Kling.txt')&&content.includes('edit.json')&&content.includes('Canvas-05-01.mp4')&&content.includes('"trimIn"'))
})
test('pin toggles both controls and 5 s handles explain an incompatible cap',()=>{
 const {env,n,store}=boot(true)
 let pinned
 env.document.documentElement.classList={toggle:(name,state)=>{if(name==='pinned')pinned=state}}
 n.pin.onclick();a.equal(pinned,true)
 n.pinGraph.onclick();a.equal(pinned,false)
 n.formDemo.onclick();n.cutMode.value='all';n.cutCap.value='8'
 n.cutPre.value='5000';n.cutPost.value='5000';n.cutPre.oninput()
 a.match(n.cutPreVal.value,/5000 ms/);a.equal(n.cutCap.value,'0')
 a.ok(n.capHint.textContent)
})
test('Elastic Time takes an export, persists its map and applies an inverse render with original trim',async()=>{
 const {env,n,store}=boot(true)
 const original=env.document.createElement
 let nextDuration=8.8,links=0
 env.document.createElement=tag=>tag==='video'?{
  duration:nextDuration,videoWidth:540,videoHeight:720,paused:true,readyState:4,
  pause(){},load(){},removeAttribute(){},currentTime:0,seeking:false
 }:tag==='canvas'?{getContext:()=>new Proxy({},{get:(_,key)=>key==='getImageData'?()=>({data:new Uint8Array(96*128*4)}):()=>{}})}:original()
 env.URL={createObjectURL:()=> 'blob:local'+(++links),revokeObjectURL(){}}
 Object.assign(env,{Blob,File,Uint8Array,VideoFrame:class{},VideoEncoder:class{},offerRecording(){},confirm:()=>true})
 n.formDemo.onclick()
 n.elPower.value='2.5';n.elLimit.value='10'
 vm.runInNewContext(`Elastic.energy=()=>0;ElasticMP4.encode=async (canvas,seconds,draw)=>{
  await draw(.25,.5)
  return new Blob(['mock'],{type:'video/mp4'})
 }`,env)
 await n.elSource.onchange({target:{files:[{name:'clip.mp4'}]}})
 await n.elMake.onclick()
 const m=JSON.parse(store['canvas.elastic.1'])
 a.equal(m.source,8.8);a.equal(n.elMap.hidden,false)
 m.start=8;m.end=16;m.trimIn=.4;m.trimOut=.4
 await n.elJSON.onchange({target:{files:[{text:async()=>JSON.stringify(m)}]}})
 nextDuration=19
 await n.elReturn.onchange({target:{files:[{}]}})
 a.match(n.elMessage.textContent,/15 %/)
 nextDuration=8.8
 await n.elReturn.onchange({target:{files:[{}]}})
 a.equal(n.elUse.hidden,false,n.elMessage.textContent)
 n.flowMap.children[2].onclick();n.elUse.onclick()
 a.equal(n.sceneType.value,'clip');a.equal(n.sceneOffset.value,.4)
})
test('one Kling tap captures the selected section and recalls it after moving to another section',async()=>{
 const {env,n,store,advance}=boot(true)
 const original=env.document.createElement
 let sec=4.8
 env.document.createElement=tag=>tag==='video'?{
  duration:sec,videoWidth:540,videoHeight:720,paused:true,readyState:4,
  pause(){},load(){},removeAttribute(){},currentTime:0,seeking:false
 }:original()
 env.URL={createObjectURL:()=> 'blob:local',revokeObjectURL(){}}
 Object.assign(env,{Blob,File,VideoFrame:class{},VideoEncoder:class{},offerRecording(){},confirm:()=>true})
 n.formDemo.onclick()
 n.flowMap.children[3].onclick()
 n.cutPre.value=400;n.cutPost.value=400;n.elMode.value='uniform'
 n.stage.captureStream=()=>({getTracks:()=>[]})
 env.MediaRecorder=env.window.MediaRecorder=class{
  mimeType='video/mp4'
  start(){this.state='recording'}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob(['mock'])});this.onstop()}
 }
 vm.runInNewContext(`ElasticMP4.encode=async (canvas,seconds,draw)=>{
  await draw(.25,.5)
  return new Blob(['mock'],{type:'video/mp4'})
 }`,env)
 const done=n.klingQuick.onclick()
 await new Promise(resolve=>setImmediate(resolve))
 advance(5);await done
 a.ok(store['canvas.elastic.1'],n.elMessage.textContent+' '+n.exportStatus.textContent)
 const m=JSON.parse(store['canvas.elastic.1'])
 a.equal(m.start,16);a.ok(Math.abs(m.duration-7.2)<.0001)
 a.equal(n.elOut.hidden,false);a.equal(n.elasticLab.open,true)
 n.flowMap.children[1].onclick();sec=7.17
 await n.elReturn.onchange({target:{files:[{}]}})
 a.equal(n.elUse.hidden,false)
 n.elUse.onclick()
 a.equal(n.seek.value,16);a.equal(n.sceneType.value,'clip')
 a.ok(Math.abs(n.sceneOffset.value-.4)<.0001)
 const other={...m,name:'another-take'}
 await n.elJSON.onchange({target:{files:[{text:async()=>JSON.stringify(other)}]}})
 a.equal(n.elHistoryRow.hidden,false)
 a.equal(n.elHistory.options.length,2)
 n.elHistory.value='1';n.elHistory.onchange()
 a.equal(JSON.parse(store['canvas.elastic.1']).name,m.name)
 a.equal(n.elRestore.hidden,true)
})
test('motion hit settings survive recall, with independent limbs and a separate 3D pattern',()=>{
 const {n,store}=boot(true)
 n.formDemo.onclick()
 const tap=i=>n.flowMap.children[i].onclick()
 const pick=(el,value)=>{el.value=value;el.onchange({target:el})}
 const global=n.lanes.children[0].children[5]
 pick(global,'third')
 tap(2);pick(n.flowCadence,'odd')
 tap(8);pick(n.flowCadence,'even')
 tap(3);pick(n.sceneType,'doll');pick(n.sceneCadence,'fourth')
 n.save.onclick()
 const state=JSON.parse(store['director.memory.22'])
 a.equal(state.lanes[0][9],'third')
 a.equal(state.form.sections[1].cadence,'odd')
 a.equal(state.form.sections[1].links[1].cadence,'even')
 a.equal(state.form.sections[4].cadence,undefined)
 n.formDemo.onclick();n.load.onclick()
 tap(2);tap(8);a.equal(n.flowCadence.value,'even')
 tap(3);a.equal(n.sceneCadence.value,'fourth')
 a.equal(global.value,'third')
})
test('eight pads and reusable logic sources persist in motion memory',()=>{
 const {n,store}=boot(true)
 n.formDemo.onclick()
 n.logicA.selectedIndex=0;n.logicB.selectedIndex=2;n.logicOp.value='XOR';n.logicAdd.onclick()
 const lane=n.lanes.children[0].children
 lane[1].selectedIndex=4;lane[1].onchange()
 lane[6].children[1].onclick();lane[6].children[7].onclick()
 n.flowMap.children[2].onclick();n.flowMap.children[8].onclick()
 n.flowDots.children[2].onclick()
 n.save.onclick()
 const saved=JSON.parse(store['director.memory.22'])
 a.equal(saved.lanes[0][9],'10111110')
 a.equal(saved.form.sections[1].links[1].cadence,'11011111')
 a.equal(saved.logic[0].op,'XOR')
 n.formDemo.onclick();n.load.onclick()
 a.equal(lane[1].selectedIndex,4)
 a.equal(lane[5].value,'10111110')
})
test('body head opens face routing without replacing the body or its head gesture',()=>{
 const {n,store}=boot(true)
 n.formDemo.onclick()
 n.sceneType.onchange({target:{value:'photo'}})
 const nodes=()=>n.flowMap.children
 nodes()[11].onclick()
 a.match(nodes()[7].textContent,/Mun/)
 nodes()[9].onclick()
 n.flowTrack.value='1';n.flowTrack.onchange()
 n.sceneHeadZoom.oninput({target:{value:'4.5'}})
 n.save.onclick()
 const scene=JSON.parse(store['director.memory.22']).form.sections[0]
 a.equal(scene.faceTracks[2],1);a.equal(scene.scene,'photo');a.equal(scene.headZoom,4.5)
 nodes()[6].onclick()
 a.match(nodes()[7].textContent,/arm/)
})
test('ZIP downbeat anchors pulses, override and recall; puppet reads the vocal stream',async()=>{
 const {env,n}=boot(true),Batch=require('../batch'),Mix=require('../monitor')
 const samples=new Float32Array(16*16000)
 for(let i=0;i<24;i++){
  const t=3200+i*10000
  samples.fill(i%4===0?.85:.34,t,t+480)
 }
 const zip=await Batch.zip([['kick.wav',Mix.wav({rate:16000,samples:samples})],['lead-vocals.wav',Mix.wav({rate:16000,samples})]])
 zip.name='take.zip'
 Object.assign(env,{Blob,TextDecoder,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}}})
 const buffer=out=>({length:out.length,duration:out.length/16000,sampleRate:16000,numberOfChannels:1,getChannelData:()=>out})
 env.OfflineAudioContext=class{
  async decodeAudioData(bytes){return buffer(Float32Array.from(new Int16Array(bytes,44),x=>x/32768))}
  createBuffer(_,len){return buffer(new Float32Array(len))}
 }

 env.Worker=class{postMessage(){this.onmessage({data:{stream:new Uint8Array(1000).fill(3)}})}terminate(){}}
 n.formDemo.onclick()
 await n.audio.onchange({target:{files:[zip]}})
 a.equal(n.gridLock.checked,true,n.status.textContent)
 a.ok(Math.abs(+n.bpm.value-96)<.05)
 a.ok(Math.abs(+n.gridStart.value-.2)<.01)
 n.sceneType.onchange({target:{value:'doll'}})
 n.seek.oninput({target:{value:2.7}})
 a.equal(n.sceneViseme.textContent,'HeadAudio · O')
 n.gridHere.onclick()
 n.save.onclick()
 n.gridAuto.onclick()
 a.ok(Math.abs(+n.gridStart.value-.2)<.01)
 n.load.onclick()
 a.equal(+n.gridStart.value,2.7)
})
test('face pads route eyelids separately, share brows with the tree and recall a base mood',()=>{
 const {n,store}=boot(true)
 n.formDemo.onclick()
 n.sceneType.onchange({target:{value:'photo'}})
 const lane=i=>n.faceRows.children[i].children
 n.faceMood.onchange({target:{value:'stink'}})
 n.moodDepth.oninput({target:{value:62}})
 lane(0)[2].children[3].onclick()
 lane(1)[1].onchange({target:{value:'2'}})
 lane(2)[1].onchange({target:{value:'3'}})
 lane(2)[4].value=-65;lane(2)[4].oninput()
 n.flowMap.children[11].onclick();n.flowMap.children[9].onclick()
 a.equal(n.flowTrack.value,'3')
 n.save.onclick()
 const r=JSON.parse(store['director.memory.22']).form.sections[0]
 a.equal(r.faceTracks[5],0);a.equal(r.faceCadence[5],'00010000');a.equal(r.faceTracks[6],2)
 a.equal(r.faceDepth[2],-65);a.equal(r.moodDepth,62)
 n.formDemo.onclick();n.load.onclick()
 a.equal(n.faceMood.value,'stink');a.equal(lane(2)[4].value,-65)
 a.equal(lane(0)[2].children[3].className,'on')
})
test('a photo can replace the dancer and return to the demo without changing saved motion',async()=>{
 const {n,env,store}=boot(true)
 n.formDemo.onclick()
 env.Figure={load:async()=>({draw:()=>{},anchors:[.5]})}
 n.save.onclick()
 const original=store['director.memory.22']
 await n.film.onchange({target:{files:[{name:'a.jpg'}]}})
 a.equal(n.figureReset.hidden,false)
 n.figureReset.onclick()
 a.equal(n.figureReset.hidden,true)
 n.save.onclick()
 a.equal(store['director.memory.22'],original)
})
test('section mood sources keep separate attack and release after recall',()=>{
 const {n,store}=boot(true)
 n.formDemo.onclick()
 const pick=(el,value)=>el.onchange({target:{value}})
 pick(n.faceMood,'stink');pick(n.moodSource,'2')
 n.moodAttack.oninput({target:{value:'110'}})
 n.moodRelease.oninput({target:{value:'820'}})
 pick(n.faceMood,'shock');pick(n.moodSource,'1')
 n.save.onclick()
 const routes=JSON.parse(store['director.memory.22']).form.sections[0].moodRoutes
 a.equal(routes.stink.attack,110);a.equal(routes.stink.release,820)
 a.equal(routes.shock.track,1)
 n.formDemo.onclick();n.load.onclick()
 a.equal(n.moodActive.children.length,2)
 pick(n.faceMood,'stink');a.equal(n.moodRelease.value,820)
})
test('one chooser accepts photo and video and keeps the photo when loading a motion clip',async()=>{
 const {env,n}=boot(true)
 let images=0
 env.Figure={load:async()=>{images++;return {draw:()=>{},anchors:[.5]}}}
 env.URL={createObjectURL:()=> 'blob:movie'}
 n.video.load=()=>{}
 const pick=(name,type)=>n.film.onchange({target:{files:[{name,type}]}})
 await pick('portrait','image/heic')
 await pick('dance.MOV','')
 a.equal(n.video.src,'blob:movie');a.equal(images,1)
 a.equal(n.figureReset.hidden,false);a.equal(n.figureFile,undefined)
})
test('lead time follows the selected expression and is recalled separately',()=>{
 const {n,store}=boot(true)
 n.formDemo.onclick()
 const pick=(el,value)=>el.onchange({target:{value}})
 pick(n.faceMood,'stink');pick(n.moodSource,'0')
 n.moodAdvance.oninput({target:{value:'230'}})
 pick(n.faceMood,'shock');pick(n.moodSource,'1')
 n.moodAdvance.oninput({target:{value:'60'}})
 n.save.onclick()
 const routes=JSON.parse(store['director.memory.22']).form.sections[0].moodRoutes
 a.equal(routes.stink.advance,230);a.equal(routes.shock.advance,60)
 n.formDemo.onclick();n.load.onclick()
 pick(n.faceMood,'stink');a.equal(n.moodAdvance.value,230)
 a.equal(n.moodAttackWrap.hidden,true)
 n.moodAdvance.oninput({target:{value:'0'}})
 a.equal(n.moodAttackWrap.hidden,false)
})
test('the 120 BPM pulse reaches the same mood depth on seek and in the section export clock',async()=>{
 const {env,n,advance}=boot(true)
 n.formDemo.onclick()
 n.sceneType.onchange({target:{value:'face'}})
 n.faceMood.onchange({target:{value:'stink'}})
 n.moodSource.onchange({target:{value:'0'}})
 n.moodAdvance.oninput({target:{value:'200'}})
 const read=()=>n.moodActive.children[0].children[0].value
 n.seek.oninput({target:{value:.4}})
 const ramp=read()
 a.ok(Math.abs(ramp-.4)<.00001)
 n.seek.oninput({target:{value:.5}})
 a.equal(read(),.8)
 n.cutMode.value='one';n.cutPre.value=0;n.cutPost.value=0
 n.stage.captureStream=()=>({getTracks:()=>[]})
 Object.assign(env,{Blob,URL:{createObjectURL:()=> 'blob:test'}})
 env.MediaRecorder=env.window.MediaRecorder=class{
  mimeType='video/mp4'
  start(){this.state='recording'}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob(['mock'])});this.onstop()}
 }
 const result=n.record.onclick()
 await new Promise(r=>setImmediate(r))
 advance(.4);a.ok(Math.abs(read()-ramp)<.00001)
 advance(.1);a.equal(read(),.8)
 advance(9);await result
})
test('waiting for an image never locks play, and a late result cannot replace a cancelled photo',async()=>{
 const {env,n}=boot(true)
 n.formDemo.onclick()
 let done,signal
 env.Figure={load:(_,opts)=>{signal=opts.signal;return new Promise(resolve=>{done=resolve})}}
 const job=n.film.onchange({target:{files:[{name:'a.jpg'}]}})
 a.ok(!n.play.disabled&&!n.film.disabled)
 a.equal(n.figureActions.hidden,false)
 n.figureCancel.onclick()
 a.ok(signal.aborted)
 done({draw:()=>{},anchors:[.5]});await job
 a.notEqual(n.figureReset.hidden,false)
 a.equal(n.figureActions.hidden,true)
})
test('the body can be used without waiting for face tracking, including after a superseded import',async()=>{
 const {env,n}=boot(true)
 n.formDemo.onclick()
 const pending=[]
 env.Figure={load:(_,opts)=>new Promise(resolve=>pending.push({resolve,...opts}))}
 const request=name=>n.film.onchange({target:{files:[{name}]}})
 const old=request('old.jpg'),current=request('current.jpg')
 a.ok(pending[0].signal.aborted)
 pending[1].progress('face',{draw:()=>{},src:{width:10,height:10}})
 n.figureUse.onclick()
 a.ok(pending[1].signal.aborted)
 for(const job of pending)job.resolve(null)
 await Promise.all([old,current])
 a.match(n.figureStatus.textContent,/current.jpg/)
 a.equal(n.figureActions.hidden,true)
 a.equal(n.figureReset.hidden,false)
})
test('a failed pose scan can drive the 3D rig, adjust joints and retain the appearance in the score',async()=>{
 const {env,n,store}=boot(true)
 n.formDemo.onclick()
 const src={width:538,height:768}
 env.Figure={load:async()=>({src,image:src,issue:'timeout'})}
 await n.film.onchange({target:{files:[{name:'a.jpg'}]}})
 a.equal(n.view.value,'avatar')
 a.equal(n.sceneType.value,'doll')
 a.equal(n.sceneLook.value,'avatar')
 n.figureFit.onclick()
 a.equal(n.fitPanel.hidden,false)
 n.fitApply.onclick()
 n.sceneDepth.oninput({target:{value:'125'}})
 n.save.onclick()
 const row=JSON.parse(store['director.memory.22']).form.sections[0]
 a.equal(row.look,'avatar')
 a.equal(row.depth,125)
 a.ok(!store['director.memory.22'].includes('a.jpg'))
})
test('turn clip calibration uses local frames, manually aligned mouth and removable rear view',async()=>{
 const {env,n}=boot(true)
 n.formDemo.onclick()
 const src={width:538,height:768}
 env.Figure={load:async()=>({src,image:src,issue:'timeout'})}
 await n.film.onchange({target:{files:[{name:'a.jpg'}]}})
 n.mapFace.onclick();n.angleApply.onclick()
 a.match(n.angleInfo.textContent,/✓/)
 Object.assign(n.turnClip,{videoWidth:1080,videoHeight:1920,seeking:false,readyState:2})
 n.takeSide.onclick();n.angleApply.onclick()
 a.match(n.angleInfo.textContent,/%/)
 n.takeBack.onclick();n.angleApply.onclick()
 a.equal(n.clearViews.hidden,false)
 a.match(n.angleInfo.textContent,/Rygg|Back/)
 n.clearViews.onclick()
 a.equal(n.clearViews.hidden,true)
 a.equal(n.view.value,'avatar')
})
test('Digital Twin takes 180 frames without moving the studio cursor, and supports frame stepping',()=>{
 const {n}=boot(true)
 n.formDemo.onclick()
 n.figure3D.onclick()
 const t=n.seek.value
 n.jumpTwin.onclick()
 n.twinCapture.onclick()
 a.match(n.twinTime.textContent,/1 \/ 180/)
 a.match(n.twinStatus.textContent,/6\.00/)
 a.equal(n.seek.value,t)
 n.twinNext.onclick()
 a.match(n.twinTime.textContent,/0\.033/)
 n.twinPrev.onclick()
 a.equal(n.twinSeek.value,0)
})
test('Test dance starts immediately, restarts and pauses without moving the project',()=>{
 const {n,advance}=boot(true)
 n.jumpTwin.onclick()
 const cursor=n.seek.value
 n.twinDemo.onclick()
 a.match(n.twinPlay.textContent,/Paus/)
 advance(.5)
 a.match(n.twinTime.textContent,/16 \/ 180/)
 n.twinDemo.onclick()
 a.match(n.twinTime.textContent,/1 \/ 180/)
 advance(.25)
 n.twinPlay.onclick()
 a.match(n.twinPlay.textContent,/Spela|Play/)
 a.equal(n.seek.value,cursor)
 a.match(n.twinStatus.textContent,/Test/)
})
test('apply one scene, undo, then export both cameras for five sections',async()=>{
 const {env,n,advance}=boot(true)
 n.formDemo.onclick()
 n.sceneType.onchange({target:{value:'doll'}})
 n.sceneHeadZoom.oninput({target:{value:'2'}})
 n.sceneAll.onclick()
 n.seek.oninput({target:{value:12}})
 a.equal(n.sceneType.value,'doll')
 a.equal(n.sceneHeadZoom.value,2)
 n.sceneUndo.onclick()
 a.notEqual(n.sceneType.value,'doll')
 n.seek.oninput({target:{value:0}})
 n.sceneAll.onclick()
 n.setupPair.onclick();a.equal(n.cutMode.value,'all');a.equal(n.takeMode.value,'both');n.takeZoom.value=4
 n.cutPre.value=400;n.cutPost.value=400;n.cutMode.oninput()
 a.match(n.cutInfo.textContent,/10 /)
 n.stage.captureStream=()=>({getTracks:()=>[]})
 let archive
 Object.assign(env,{Blob,TextEncoder,URL:{createObjectURL:b=>{archive=b;return 'blob:zip'}}})
 env.MediaRecorder=env.window.MediaRecorder=class{
  mimeType='video/mp4'
  start(){this.state='recording'}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob(['mock'])});this.onstop()}
 }
 const result=n.record.onclick()
 for(let j=0;j<10;j++){await new Promise(r=>setImmediate(r));advance(10)}
 await result
 a.equal(n.takeList.children.length,10)
 const content=await archive.text()
 a.ok(content.includes('Canvas-05-01-head.mp4')&&content.includes('Canvas-05-01-body.mp4'))
 a.match(content,/eyebrow/);a.match(content,/foot contacts/)
 a.equal(n.sceneHeadZoom.value,2)
})
test('paired ZIP includes matching targets and prompts for each camera',async()=>{
 const {env,n,advance}=boot(true)
 n.formDemo.onclick()
 n.sceneType.onchange({target:{value:'doll'}})
 n.sceneHeadZoom.oninput({target:{value:'2'}})
 n.sceneAll.onclick()
 n.seek.oninput({target:{value:12}})
 a.equal(n.sceneType.value,'doll')
 a.equal(n.sceneHeadZoom.value,2)
 n.sceneUndo.onclick()
 a.notEqual(n.sceneType.value,'doll')
 n.seek.oninput({target:{value:0}})
 n.sceneAll.onclick()
 n.setupPair.onclick();a.equal(n.cutMode.value,'all');a.equal(n.takeMode.value,'both');n.takeZoom.value=4
 n.cutPre.value=400;n.cutPost.value=400;n.cutMode.oninput()
 a.match(n.cutInfo.textContent,/10 /)
 n.stage.captureStream=()=>({getTracks:()=>[]})
 let archive
 Object.assign(env,{Blob,TextEncoder,URL:{revokeObjectURL(){},createObjectURL:b=>{if(b.type==='application/zip')archive=b;return 'blob:zip'}}})
 env.MediaRecorder=env.window.MediaRecorder=class{
  mimeType='video/mp4'
  start(){this.state='recording'}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob(['mock'])});this.onstop()}
 }
 env.Image=class{naturalWidth=1000;naturalHeight=1500;async decode(){}}
 const old=env.document.createElement
 env.document.createElement=tag=>tag==='canvas'?{...old(),toBlob:f=>f(new Blob(['jpg']))}:old()
 n.pairX.value=500;n.pairY.value=250;n.pairSize.value=100
 await n.pairImage.onchange({target:{files:[{name:'example.jpg'}]}})
 a.equal(n.pairPanel.hidden,false)
 const result=n.record.onclick()
 for(let j=0;j<10;j++){await new Promise(r=>setImmediate(r));advance(10)}
 await result
 a.equal(n.takeList.children.length,10)
 const content=await archive.text()
 a.ok(content.includes('Canvas-05-01-head.mp4')&&content.includes('Canvas-05-01-body.mp4'))
 for(const camera of ['head','body'])for(const ext of ['jpg','txt'])
  a.ok(content.includes('Canvas-05-01-'+camera+'.'+ext))
 a.match(content,/eyebrow/);a.match(content,/foot contacts/)
 a.equal(n.sceneHeadZoom.value,2)
})
test('One Take builds a five-section two-camera job once, with no photo on model reuse',async()=>{
 const {env,n}=boot(true)
 n.formDemo.onclick()
 n.nodeShot.onclick()
 n.shotScope.value='all';n.camhead.checked=true;n.shotScope.onchange()
 a.match(n.shotEstimate.textContent,/9 .*2 .*72.00/)
 const h={__metadata__:{studio:'LHM-500M-317'}}
 for(const k of ['offset_xyz','opacity','rotation','shs','scaling','points','neutral','shape'])h[k]={dtype:'F32'}
 const json=JSON.stringify(h),file=new Blob([new BigUint64Array([BigInt(json.length)]),json,'bytes'])
 file.name='test.safetensors'
 await n.modelIn.onchange({target:{files:[file]}})
 const calls=[]
 env.fetch=async (url,opt)=>{
  const op=url.split('/').pop();calls.push([op,opt.body])
  return {ok:true,json:async()=>({session:{name:'me'},start:{id:'abc'},status:{phase:'READY'}}[op]||{})}
 }
 env.setTimeout=()=>1
 await n.hfCheck.onclick()
 n.hfConsent.checked=true
 await n.hfStart.onclick()
 await new Promise(resolve=>setImmediate(resolve))
 a.deepEqual(calls.map(x=>x[0]),['session','start','status','weights','input'],n.hfState.textContent)
 const d=JSON.parse(calls.at(-1)[1])
 a.equal(d.photo,undefined);a.equal(d.reuse,true)
 a.equal(d.cuts.length,9);a.deepEqual(d.cameras,['front','head'])
 a.equal(d.cuts.flatMap(x=>x.frames).length,1080)
 a.ok(d.cuts.every(c=>c.frames.every(f=>f.length===37&&f.every(Number.isFinite))))
})
test('One Take face and camera nodes support mobile setup without submitting',()=>{
 const {env,n}=boot(true)
 n.formDemo.onclick()
 n.nodeFace.onclick()
 a.equal(n.paneFace.hidden,false)
 n.face317.onclick()
 a.equal(n.sceneHeadZoom.value,4)
 n.facePower.oninput({target:{value:'125'}})
 a.equal(n.sceneStrength.value,125)
 n.nodeShot.onclick();n.camfront.checked=false;n.camfront.onchange()
 a.match(n.shotEstimate.textContent,/kamera|camera/)
 a.equal(n.hfStart.disabled,true)
 const S=require('../session317')
 const points=S.anchors([[.35,.3],[.65,.3],[.5,.51]],.75)
 a.equal(points.length,18);a.equal(points[9],.51)
 a.throws(()=>S.anchors([[.65,.3],[.35,.3],[.5,.51]],.75))
})
test('Director nodes edit only the chosen section and update the underlying instrument tree',()=>{
 const {n,store}=boot(true)
 n.formDemo.onclick()
 n.sceneType.onchange({target:{value:'doll'}})
 const open=i=>n.flowMap.children.filter(b=>b.className==='directorNode')[i].onclick()
 open(1);n.dirFields.children[1].onclick()
 a.equal(n.sceneHeadZoom.value,4)
 open(2)
 const choose=(i,v)=>{const s=n.dirFields.children[i].children[0];s.value=v;s.onchange()}
 choose(0,'f4');choose(1,'2')
 open(3);choose(0,'stink')
 n.save.onclick()
 const [a1,b]=JSON.parse(store['director.memory.22']).form.sections
 a.equal(a1.mood,'stink');a.equal(a1.faceTracks[4],2)
 a.notEqual(b.headZoom,4)
 n.seek.oninput({target:{value:10}});a.equal(n.dirHeading.textContent.slice(0,1),'2')
})
test('One Take zip links both cuts, seeks across the seam and undoes the placement',async()=>{
 const {n,env}=boot(true)
 n.formDemo.onclick()
 const files=[]
 Object.assign(env,{Blob,File,TextEncoder,TextDecoder,URL:{createObjectURL:f=>{files.push(f.name);return 'blob:clip'},revokeObjectURL(){}}})
 const create=env.document.createElement
 env.document.createElement=tag=>tag==='video'?{load(){},pause(){},removeAttribute(){}}:create()
 const clips=[0,1].map(i=>({section:1,camera:'head',tick:i*120,frames:120,file:'S01-T00'+(i+1)+'-head.mp4'}))
 const zip=await vm.runInNewContext('Batch',env).zip([['edit.json',new Blob([JSON.stringify({fps:30,clips})])],...clips.map(c=>[c.file,new Blob(['movie'])])])
 await n.useTake.receive(zip,true)
 n.takeCam.value='head'
 await n.takeHere.onclick()
 a.equal(n.sceneType.value,'clip',n.dirStatus.textContent)
 a.equal(files.at(-1),clips[0].file)
 n.seek.oninput({target:{value:4.1}})
 a.equal(files.at(-1),clips[1].file)
 n.sceneUndo.onclick();a.notEqual(n.sceneType.value,'clip')
})
test('Meaning maps a vocal WAV in a ZIP to lyric nodes, seeks, changes the take and restores it',async()=>{
 const {env,n,store}=boot(true),Batch=require('../batch'),Mix=require('../monitor')
 const samples=new Float32Array(10*16000)
 for(const i of [1,4,8])samples.fill(.22,i*16000,(i+1)*16000)
 const zip=await Batch.zip([['drums.wav',Mix.wav({rate:16000,samples:new Float32Array(samples.length)})],['Lead_Vocals.wav',Mix.wav({rate:16000,samples})],['Lyrics.txt',new Blob(['Stop the clock\nSing a note\nDancing'])]])
 zip.name='song.zip'
 Object.assign(env,{Blob,TextDecoder,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}}})
 const buffer=out=>({length:out.length,duration:out.length/16000,sampleRate:16000,numberOfChannels:1,getChannelData:()=>out})
 env.OfflineAudioContext=class{
  async decodeAudioData(bytes){return buffer(Float32Array.from(new Int16Array(bytes,44),x=>x/32768))}
  createBuffer(_,len){return buffer(new Float32Array(len))}
 }
 n.formDemo.onclick()
 await n.audio.onchange({target:{files:[zip]}})
 a.equal(n.lyVoice.value,'1')
 a.equal(n.lyStrip.children.length,3,n.lyStatus.textContent)
 n.lyStrip.children[1].onclick();a.equal(n.seek.value,4)
 n.lyLater.onclick();n.lyAll.onclick()
 a.equal(n.formBar.children.length,4)
 a.equal(n.sceneHeadZoom.value,4.6)
 a.equal(n.sceneType.value,'doll')
 n.save.onclick()
 const rows=JSON.parse(store['director.memory.22']).form.sections
 a.equal(rows[2].voice,5);a.equal(rows[2].start,4.1)
 n.lyUndo.onclick();a.equal(n.lyUndo.hidden,true)
 n.formDemo.onclick();await n.lyDemo.onclick()
 a.equal(n.lyStrip.children.length,5)
 n.lyOne.onclick();a.equal(n.sceneMove.value,'stomp')
 n.lyUndo.onclick();a.equal(n.sceneType.value,'')
})
