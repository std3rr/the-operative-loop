const test=require('node:test'),a=require('node:assert/strict')
const R=require('../reference')
test('own source only, no demo costume or choreography',()=>{
 const s=R.prompt({duration:12.4,markers:[{t:7.25,label:'ankle pop'}]})
 a.match(s,/12.40/);a.match(s,/7.25s ankle pop/)
 a.doesNotMatch(s,/orange|headphones|2.83|4.6|freeze high/)
})
test('motor peaks use relative video time and keep independent channels',()=>{
 const rows=Array.from({length:50},(_,i)=>[i/20,i===10?1:0,0,0,0,0,0,0,i===35?1:0])
 const s=R.prompt({duration:2.5,frames:rows})
 a.match(s,/0.50s screen-left arm/);a.match(s,/1.75s screen-right knee/)
})
test('empty motion does not invent an accent',()=>{
 a.deepEqual(R.accents([[0,0],[1,0],[2,0]]),[])
})
const vm=require('node:vm'),fs=require('node:fs')
function boot(){
 const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8')
 class Element extends EventTarget{
  constructor(){super();this.style={};this.classList={toggle(){}};this.files=[];this.duration=12;this.readyState=4;this.videoWidth=720;this.videoHeight=960;this.value=''}
  replaceChildren(){}append(){}pause(){}play(){this.played=true;return Promise.resolve()}
  load(){setImmediate(()=>this.dispatchEvent(new Event('loadeddata')))}
  getContext(){return new Proxy({},{get:()=>()=>({addColorStop(){}})})}
  setAttribute(){}removeAttribute(){}remove(){}scrollIntoView(){}
 }
 const nodes={}
 for(const [,id] of read('director.html').matchAll(/id="(\w+)"/g))nodes[id]=new Element()
 nodes.rig.hidden=true
 const sandbox={document:{body:new Element(),getElementById:id=>nodes[id],querySelectorAll:()=>[],addEventListener(){},createElement:()=>new Element(),documentElement:{}},localStorage:{getItem(){},setItem(){}},Image:class{},location:{hash:''},console,URL,URLSearchParams,File,setTimeout,clearTimeout,cancelAnimationFrame(){},requestAnimationFrame(){}}
 for(const [,file] of read('director.html').matchAll(/<script src="([^"?]+)/g))vm.runInNewContext(read(file),sandbox)
 return {nodes,sandbox}
}
test('A plays with audio before B, changing the subject or B never restores the old demo',async()=>{
 const {nodes:n}=boot()
 n.a.files=[new File(['test'],'dance.mp4',{type:'video/mp4'})]
 await n.a.onchange()
 a.ok(n.second.hidden);a.ok(n.demoRig.hidden);a.equal(n.source.muted,false)
 a.match(n.prompt.value,/12.00/);a.equal(n.guideDownload.download,'dance.mp4')
 n.play.onclick();a.ok(n.source.played);a.ok(!n.result.played)
 n.cue.value='ankle';n.addCue.onclick();a.match(n.prompt.value,/ankle/)
 n.prompt.value='my draft';n.prompt.oninput()
 n.photo.files=[new File(['image'],'me.jpg')];n.photo.onchange({target:n.photo})
 a.equal(n.prompt.value,'my draft');a.equal(n.subject.download,'me.jpg')
 n.b.files=[new File(['test'],'B.mp4')];await n.b.onchange()
 a.ok(!n.second.hidden);a.ok(n.stats.hidden);a.equal(n.prompt.value,'my draft')
})
test('Studio blob handoff carries the actual file and timed cues',async()=>{
 const {nodes:n,sandbox:s}=boot()
 const clip=URL.createObjectURL(new Blob(['demo'],{type:'video/mp4'}))
 const meta=URL.createObjectURL(new Blob([JSON.stringify({bpm:116,frames:[[0,0],[.2,1],[.3,0]]})]))
 s.location={origin:'https://local'}
 s.history={replaceState(){}}
 s.location.hash='#'+new URLSearchParams({clip:'blob:https://local/clip',meta:'blob:https://local/meta'})
 s.fetch=u=>fetch(u.endsWith('/clip')?clip:meta)
 await vm.runInNewContext('receive()',s)
 a.match(n.prompt.value,/116 BPM/);a.match(n.prompt.value,/0.20s screen-left arm/)
 a.equal(n.guideDownload.download,'studio.mp4')
 URL.revokeObjectURL(clip);URL.revokeObjectURL(meta)
})
test('a saved ragdoll score becomes a silent reference with relative accents',async()=>{
 const {nodes:n,sandbox:s}=boot()
 const score=require('../score.js').begin(7,0,Array(8).fill('test'),5)
 score.frames=[0,.2,.6].map(t=>[5+t,+(t===.2),0,0,0,0,0,0,0])
 s.window=s;s.performance={now:()=>0};s.document.removeEventListener=()=>{}
 s.document.createElementOrig=s.document.createElement
 s.document.createElement=()=>{const el=s.document.createElementOrig();el.captureStream=()=>({getTracks:()=>[]});return el}
 s.MediaRecorder=class{
  static isTypeSupported(){return true}
  start(){this.state='recording'}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob(['mock'],{type:'video/mp4'})});this.onstop()}
 }
 let time=0;s.requestAnimationFrame=fn=>setImmediate(()=>fn(time+=100))
 n.a.files=[new File([JSON.stringify(score)],'take.json',{type:'application/json'})]
 await n.a.onchange()
 a.equal(n.guideDownload.download,'ragdoll.mp4')
 a.equal(n.source.muted,true)
 a.match(n.prompt.value,/0.20s screen-left arm/)
})
test('Director renders dancer frames by default and can rebuild from the same score',async()=>{
 const {nodes:n,sandbox:s}=boot()
 const score=require('../score.js').begin(7,0,Array(8).fill('test'),0)
 score.frames=[[0,0,0,0,0,0,0,0,0],[1,1,1,1,1,1,1,1,1]]
 s.window=s;s.performance={now:()=>0};s.document.removeEventListener=()=>{}
 s.Image=class{async decode(){}}
 let count=0,time=0
 const make=s.document.createElement
 s.document.createElement=()=>{
  const el=make(),ctx=el.getContext()
  el.getContext=()=>new Proxy(ctx,{get:(o,k)=>k==='getImageData'?()=>({data:new Uint8Array(720*960*4)}):k==='drawImage'?()=>count++:o[k]})
  el.captureStream=()=>({getTracks:()=>[]})
  return el
 }
 s.MediaRecorder=class{
  static isTypeSupported(){return true}
  start(){this.state='recording'}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob(['mock'],{type:'video/mp4'})});this.onstop()}
 }
 s.requestAnimationFrame=fn=>setImmediate(()=>fn(time+=100))
 n.targetRig.value='dancer'
 n.a.files=[new File([JSON.stringify(score)],'take.json',{type:'application/json'})]
 await n.a.onchange()
 a.equal(n.guideDownload.download,'dancer.mp4')
 a.ok(count>60)
 n.targetRig.value='doll';time=0
 await n.remake.onclick()
 a.equal(n.guideDownload.download,'ragdoll.mp4')
})
test('batch skips an invalid source and packages the other MP4 without transmission',async()=>{
 const {nodes:n,sandbox:s}=boot()
 Object.assign(s,{Blob,TextEncoder})
 const create=s.document.createElement
 s.document.createElement=()=>{const v=create();v.duration=8;return v}
 n.batchSize.value='8';n.batchDirection.value='motion_direction'
 n.batchInput.files=[new File(['{}'],'bad.json'),new File(['0000ftypisom'],'clip.mp4',{type:'video/mp4'})]
 await n.batchStart.onclick()
 a.match(n.batchStatus.textContent,/1 .*1 /)
 a.equal(n.batchSave.hidden,false)
 a.equal(n.batchSave.download,'director-batch.zip')
 URL.revokeObjectURL(n.batchSave.href)
})
test('Performer recalls a marked accent and keeps source time separate',()=>{
 const {nodes:n,sandbox:s}=boot()
 let memory
 s.localStorage.setItem=(_,x)=>memory=x
 s.localStorage.getItem=()=>memory
 Object.assign(n.pbpm,{value:'120'})
 n.pgrid.value='1';n.psync.value='0';n.pclear.onclick()
 n.pscrub.value='.39';n.pscrub.oninput();n.pmark.onclick()
 n.psync.value='100';n.pstore.onclick();n.pclear.onclick()
 n.precall.onclick();n.pscrub.value='.5';n.pscrub.oninput()
 a.match(n.pclock.value,/0.50.*0.39/)
 n.pzero.onclick();a.match(n.pclock.value,/0.00/)
})
for(const web of [false,true])test('Director imports ZIP before Play with silent voice · '+(web?'Web Audio':'media'),async()=>{
 const {nodes:n,sandbox:s}=boot()
 const data=[new Float32Array(32000),new Float32Array(32000).fill(.25)]
 const zip=await require('../batch').zip(data.map((samples,i)=>[i?'bass.wav':'voice.wav',require('../monitor').wav({samples,rate:32000})]))
 Object.assign(s,{Blob,TextDecoder,Option:class{},requestAnimationFrame:()=>1,OfflineAudioContext:class{
 createBuffer(_,length,sampleRate){const out=new Float32Array(length);return {length,sampleRate,duration:length/sampleRate,numberOfChannels:1,getChannelData:()=>out,copyToChannel:x=>out.set(x)}}
 async decodeAudioData(bytes){const b=this.createBuffer(1,32000,32000);b.copyToChannel(Float32Array.from(new Int16Array(bytes,44),x=>x/32768));return b}
 }})
 const starts=[]
 if(web)s.AudioContext=class{
  currentTime=0
  state='running'
  resume(){}
  createBufferSource(){return {connect(){},disconnect(){},stop(){},start(){starts.push(this.buffer.getChannelData(0)[0])}}}
 }
 n.vtrack.add=()=>{};n.vinput.files=[new File([zip],'mix.zip')]
 await n.vinput.onchange()
 a.match(n.vnote.value,/2\/2/)
 await n.pgo.onclick()
 if(web)a.ok(starts[0]>.2)
 else a.ok(n.directorMix.played)
 n.pgo.onclick()
 n.directorMix.played=false;n.source.currentTime=n.result.currentTime=0;n.speed.value=1;n.play.onclick()
 await new Promise(resolve=>setImmediate(resolve))
 if(web)a.ok(starts[1]>.2)
 else a.ok(n.directorMix.played)
 n.play.onclick()
 await n.vswitch.onclick()
 if(web)a.ok(n.directorMix.played)
})
