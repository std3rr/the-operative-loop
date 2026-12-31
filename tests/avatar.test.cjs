const test=require('node:test'),a=require('node:assert/strict')
const Avatar=require('../avatar'),Doll=require('../canvas-doll')
const data=require('../dancer'),{readBody}=require('../body')
const rest=readBody(data.joints).coords.map(([x,y])=>[x*360,y*480])
const bytes=new Uint8Array(360*480)
for(let i=0;i<data.runs.length;i+=2)bytes.fill(255,data.runs[i],data.runs[i+1])
const mask={bytes,width:360,height:480}
test('a silhouette produces ten volumetric indexed sections with finite vertex data',()=>{
 const model=Avatar.build(rest,mask,360,480)
 a.equal(model.parts.length,10)
 a.ok(model.vertices.every(Number.isFinite))
 a.ok(Math.max(...model.indices)<model.vertices.length/8)
 for(const p of model.parts){
  const depths=[]
  for(let n=p.start;n<p.start+p.count;n++)depths.push(model.vertices[model.indices[n]*8+2])
  a.ok(Math.min(...depths)<0&&Math.max(...depths)>0)
 }
})
test('measured proportions change bone lengths and rotation preserves them',()=>{
 const model=Avatar.build(rest,mask,360,480)
 const p=require('../memory').demo()[0][1]
 const length=q=>Math.hypot(...q[1].map((x,i)=>x-q[0][i]))
 const at=a=>Doll.pose(p,a,30,.4,.7,model.lengths)
 a.ok(Math.abs(length(at(0))-length(at(135)))<1e-6)
 a.notEqual(length(at(0)).toFixed(4),'0.1480')
})
test('manual joints still build a head and articulated limbs without a model download',()=>{
 const points=Avatar.template(538,768)
 const rig=Avatar.build(points,null,538,768)
 a.equal(rig.parts.length,10)
 a.ok(rig.vertices.every(Number.isFinite))
 a.ok(Avatar.frame([[0,0,0],[0,1,0]],0,1,90).every(Number.isFinite))
})
