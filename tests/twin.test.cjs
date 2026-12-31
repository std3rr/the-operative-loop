const test=require('node:test'),a=require('node:assert/strict')
const T=require('../twin'),D=require('../canvas-doll')
test('the 180-frame local choreography maps to finite LHM joint arrays and preserves arm and leg directions',()=>{
 const demo=T.demo()
 a.equal(demo.length,180)
 for(const frame of demo){
  const q=D.pose(...frame),s=T.convert(q)
  a.equal(s.body_pose.length,21)
  a.equal(s.lhand_pose.length,15)
  a.ok(!JSON.stringify(s).includes('null'))
  a.ok(T.error(q,s)<1e-4)
 }
})
test('turns across pi and asymmetric limbs survive the axis-angle round trip',()=>{
 for(const yaw of [-180,-125,0,90,180,360]){
  const frame=T.demo()[90];frame[1]=yaw
  const p=D.pose(...frame)
  a.ok(T.error(p,T.convert(p))<1e-4)
 }
})
test('private kit has a separate replay score and 30 fps poses, rejects bad timing',async()=>{
 const data=T.demo(),files=Object.fromEntries(T.entries(data,{},new Blob(['fake'])))
 const s=await files['score.json'].text()
 a.deepEqual(T.read(s),JSON.parse(JSON.stringify(data)))
 a.throws(()=>T.read(s.replace('"fps":30','"fps":60')))
 a.equal(JSON.parse(await files['lhm.json'].text()).length,180)
})
