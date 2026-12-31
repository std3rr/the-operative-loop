const test=require('node:test'),a=require('node:assert/strict')
const Figure=require('../figure'),data=require('../dancer'),{readBody}=require('../body')
const Retarget=require('../retarget')
test('the bundled segmentation produces ten independently rotated layers and rejects cropped feet',()=>{
 const pose=readBody(data.joints),bytes=new Uint8Array(360*480)
 a.ok(Figure.fullPose(pose))
 const cropped=structuredClone(pose)
 cropped.coords[8][1]=1.3
 a.equal(Figure.fullPose(cropped),false)
 for(let i=0;i<data.runs.length;i+=2)bytes.fill(255,data.runs[i],data.runs[i+1])
 let count=0
 const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(d){a.ok(d.data.some(Boolean))}}
 global.document={createElement:()=>({getContext:()=>ctx})}
 global.Retarget=Retarget
 try{
  const src={width:360,height:480,getContext:()=>({getImageData:()=>({data:new Uint8ClampedArray(360*480*4).fill(255)})})}
  const parts=Figure.pieces(src,pose,{width:360,height:480,bytes})
  a.equal(parts.bones.length,10)
  const g=new Proxy({drawImage(){count++}},{get:(target,key)=>target[key]||((...args)=>a.ok(args.every(Number.isFinite)))})
  Figure.compose(src,parts,{})(g,600,800,Retarget.unpack(parts.rest.flat()),null,{zoom:3})
  a.equal(count,10)
 }finally{delete global.document;delete global.Retarget}
})
test('a stalled model is terminated, including when cancelled before the first frame',async()=>{
 let closed=0
 global.Worker=class{postMessage(){} terminate(){closed++}}
 try{
  const c=new AbortController()
  await a.rejects(Figure.detect({},true,c.signal,5),/timeout/)
  const pending=Figure.detect({},true,c.signal,500)
  c.abort()
  await a.rejects(pending,{name:'AbortError'})
  a.equal(closed,2)
 }finally{delete global.Worker}
})
