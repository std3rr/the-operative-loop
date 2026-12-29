const test=require('node:test'),assert=require('node:assert/strict')
const {deflateRawSync,crc32}=require('node:zlib')
const {zipEntries,zipBytes,zipMix}=require('../archive.js')
const {composition}=require('../capture.js')

function archive(){
 const blocks=[],directory=[]
 let offset=0
 for(const [name,method] of [['set/kick.wav',0],['set/snare.mp3',8],['__MACOSX/._kick.wav',0],['notes.txt',8]]){
  const filename=Buffer.from(name),raw=Buffer.from(name.repeat(11)),body=method?deflateRawSync(raw):raw
  const head=Buffer.alloc(30),record=Buffer.alloc(46)
  head.writeUInt32LE(0x04034b50);head.writeUInt16LE(method,8)
  head.writeUInt32LE(crc32(raw),14);head.writeUInt32LE(body.length,18);head.writeUInt32LE(raw.length,22);head.writeUInt16LE(filename.length,26)
  record.writeUInt32LE(0x02014b50);head.copy(record,6,4);record.writeUInt32LE(offset,42)
  blocks.push(head,filename,body);directory.push(record,filename);offset+=30+filename.length+body.length
 }
 const tail=Buffer.alloc(22)
 tail.writeUInt32LE(0x06054b50);tail.writeUInt16LE(4,8);tail.writeUInt16LE(4,10)
 tail.writeUInt32LE(Buffer.concat(directory).length,12);tail.writeUInt32LE(offset,16)
 return new Blob([...blocks,...directory,tail])
}
test('Read stored and compressed audio only, reject corrupt and oversized entries',async()=>{
 const file=archive(),entries=await zipEntries(file)
 assert.equal(entries.length,2)
 for(const e of entries)assert.equal(Buffer.from(await zipBytes(file,e)).toString(),e.name.repeat(11))
 await assert.rejects(zipBytes(file,{...entries[0],crc:0}),/crc/)
 await assert.rejects(zipBytes(file,{...entries[1],size:5}),/size/)
 await assert.rejects(zipBytes(file,{...entries[0],flags:1}),/zip/)
 await assert.rejects(zipEntries(new Blob(['bad'])),/zip/)
})
test('Aligned stems mix with a shared gain, preserving cancellation',()=>{
 assert.deepEqual([...zipMix([[32767,32767,32767],[32767,-32767]])],[1,0,.5])
})
test('All compositions fill the chosen frame without overlap',()=>{
 for(const ratio of ['9:16','1:1','4:5','16:9'])for(const cast of ['0','1','both']){
  const {width,height,panels}=composition(ratio,cast)
  const [a,b]=ratio.split(':');assert.equal(width*b,height*a)
  assert.equal(panels.reduce((s,p)=>s+p.w*p.h,0),width*height)
  for(const p of panels)assert.ok(p.w+p.x<=width&&p.h+p.y<=height)
  if(cast==='both')assert.equal(panels[1].x===0,height>width)
  else assert.equal(panels[0].z,+cast)
 }
})
test('Capture starts at A, includes monitored audio, closes once and exposes a local clip',()=>{
 const vm=require('node:vm'),fs=require('node:fs')
 const elements={},$=id=>elements[id]??={setAttribute(){}}
 $('ratio').value='9:16';$('cast').value='both'
 let closed=0,frames=0,audio=false,detached=false
 const stream={addTrack(t){audio=t.kind==='audio'},getTracks(){return [{stop(){closed++}}]}}
 const canvas={captureStream:()=>stream,getContext:()=>({fillRect(){},drawImage(){frames++}})}
 class Recorder{
  static isTypeSupported(t){return t==='video/webm'}
  constructor(s,opts){assert.equal(s,stream);this.mimeType=opts.mimeType}
  start(){this.state='recording'}
  stop(){this.state='inactive';this.ondataavailable({data:new Blob(['mock'],{type:this.mimeType})});this.onstop()}
 }
 const sandbox={document:{createElement:()=>canvas,addEventListener(){}},$,tr:s=>s,MediaRecorder:Recorder,Blob,URL,
  ctx:{currentTime:0},started:0,region:true,from:1,to:3,duration:12,offset:0,playing:false,busy:false,
  audio:()=>({createMediaStreamDestination:()=>({stream:{getAudioTracks:()=>[{kind:'audio'}]}})}),
  gain:{connect(){},disconnect(){detached=true}},setTimeout,clearTimeout,redraw(){}}
 vm.createContext(sandbox)
 vm.runInContext(fs.readFileSync(require.resolve('../capture.js'),'utf8')+
  '\nfunction stop(){finishMovie();playing=false} function play(){playing=true} function frame(){paintMovie()} startMovie()',sandbox)
 assert.equal(sandbox.offset,1);assert.equal(audio,true);assert.equal(frames,2)
 vm.runInContext('ctx.currentTime=2;paintMovie()',sandbox)
 assert.equal(closed,1);assert.equal(detached,true);assert.equal(sandbox.playing,false)
 assert.equal($('movieLink').download,'operative-720x1280.webm')
 URL.revokeObjectURL($('movieLink').href)
})
