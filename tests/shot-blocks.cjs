const test=require('node:test'),assert=require('node:assert/strict')
const Doll=require('../canvas-doll.js'),Cuts=require('../section-export.js')
test('swing clears both sides of the chest at every phase',()=>{
 const src=Array.from({length:15},()=>[.375,.5])
 for(let i=0;i<240;i++){
  const m=Doll.motion(src,'swing',i/120)
  const q=Doll.pose(m.p,m.yaw,m.twist,.24,0)
  for(const [j,s] of [[0,-1],[3,1]])for(const k of [1,2])
   assert.ok(s*(q[j+k][0]-q[13][0])>.1,'tick '+i)
 }
})
test('77 lyric rows form continuous shots, retaining song time and handles',()=>{
 const rows=Array.from({length:77},(_,i)=>({start:i*2,scene:'doll'}))
 const jobs=Cuts.blocks(rows,154,500,500,8)
 assert.equal(jobs.length,22)
 jobs.forEach((j,i)=>{
  assert.equal(j.index,Math.floor(i*7/2))
  assert.equal(j.start,i*7)
  assert.equal(j.end,i*7+7)
  assert.ok(j.continuous&&j.to-j.from<=8)
 })
 assert.equal(Cuts.plan(rows,154,0,0).length,77)
 assert.equal(Cuts.blocks(rows,14.0667,0,0,8).length,2)
})
