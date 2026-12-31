const test=require('node:test'),a=require('node:assert/strict')
const T=require('../turn'),A=require('../avatar')
test('fill copies only confident person pixels, never the room',()=>{
 const pixels=new Uint8ClampedArray(9*9*4),bytes=new Uint8Array(81)
 for(let i=0;i<81;i++){
  const valid=i%9>=2&&i%9<=6&&i>17&&i<63
  bytes[i]=valid?255:0;pixels[i*4]=valid?20:230
 }
 T.fill(pixels,9,9,{width:9,height:9,bytes})
 a.ok(pixels.every((x,i)=>i%4!==0||x===20))
 a.throws(()=>T.fill(pixels,9,9,{width:9,height:9,bytes:new Uint8Array(81)}))
})
test('a turn needs a side silhouette, and chooses a reverse view between both sides',()=>{
 const frames=Array.from({length:17},(_,i)=>({t:i/16,width:Math.abs(Math.cos(i*Math.PI/8)),sign:i>4&&i<12?-1:1,score:1,full:true}))
 const {front,back,sides}=T.choose(frames)
 a.equal(front.t,0);a.equal(back.t,.5);a.deepEqual(sides.map(s=>s.t),[.25,.75])
 a.throws(()=>T.choose(frames.map(f=>({...f,width:1}))))
})
test('a session builds both textures and 3D geometry from a sequence and releases its worker',async()=>{
 const data=require('../dancer'),{readBody}=require('../body')
 global.readBody=readBody
 global.Figure={fullPose:()=>true,detect:async()=>({points:[]})}
 global.Avatar=A;global.readFace=()=>null
 const c=()=>({width:360,height:480,getContext:()=>({drawImage(){},getImageData:()=>({data:new Uint8ClampedArray(360*480*4)}),putImageData(){}})})
 global.document={createElement:c}
 const v=new EventTarget()
 let time=0,stopped=false
 Object.defineProperty(v,'currentTime',{get:()=>time,set:t=>{time=t;queueMicrotask(()=>v.dispatchEvent(new Event('seeked')))}})
 Object.assign(v,{duration:10.06,readyState:2})
 global.createImageBitmap=async()=>({})
 global.Worker=class{
  terminate(){stopped=true}
  postMessage(m){
   const angle=Math.cos(time*Math.PI/5)
   const points=data.joints.map(([x,y,z,visibility])=>({x:.5+angle*(x-.5),y,z,visibility:visibility??1}))
   const bytes=new Uint8Array(360*480)
   for(let i=0;i<data.runs.length;i+=2)bytes.fill(255,data.runs[i],data.runs[i+1])
   this.onmessage({data:m.init?{ready:true}:{points,mask:{width:360,height:480,bytes}}})
  }
 }
 const f=await T.scan(v,c,new AbortController().signal,()=>{})
 a.ok(stopped&&f.skin&&f.back)
 a.equal(f.scan.back,5)
 a.equal(f.scan.profiles.length,2)
 a.ok(f.model.vertices.every(Number.isFinite))
 a.equal(f.model.parts.length,10)
})
