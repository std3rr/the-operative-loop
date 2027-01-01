const test=require('node:test'), assert=require('node:assert/strict'), C=require('../section-export.js')
test('one target per camera, even for a body override on a portrait',()=>{
 const [body,head]=C.takes([{scene:'portrait'}],'both',5,false)
 assert.equal(C.targetZoom(body),1)
 assert.equal(C.targetZoom(head),5)
 assert.match(C.prompt(head),/eyebrow/)
 assert.doesNotMatch(C.prompt(head),/knee/)
 assert.equal(C.targetZoom({scene:'possess'}),5)
})
test('contain whole figure and clamp a portrait at either edge',()=>{
 const full=C.rect(1000,1500,600,800,1,.5,.5)
 assert.equal(full.h,800);assert.ok(full.w<=600)
 for(const x of [0,.5,1]){
  const r=C.rect(1000,1500,600,800,5,x,x)
  assert.ok(r.x<=0&&r.y<=0&&r.x+r.w>=600&&r.y+r.h>=800)
 }
})
test('same-scene handles preserve edit times and respect song ends',()=>{
 const rows=[{start:0},{start:1},{start:9}]
 const jobs=C.plan(rows,10,0,0)
 C.extend(jobs,10,0)
 assert.deepEqual(jobs.map(j=>[j.from,j.to]),[[0,3.6],[1,9],[6.4,10]])
 assert.equal(jobs[2].start,9)
})
