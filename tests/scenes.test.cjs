const test=require('node:test'),a=require('node:assert/strict')
const Scenes=require('../scenes')
test('each occurrence resets the video clock and respects the selected in point',()=>{
 const row={start:8,offset:1}
 a.equal(Scenes.time(row,8,4),1)
 a.equal(Scenes.time(row,10,4),3)
 a.equal(Scenes.time(row,11,4),1)
 a.equal(Scenes.time({...row,hold:true},15,4),3.96)
 a.equal(Scenes.time({...row,start:28},28,4),1)
})
test('framing stays inside wide and tall videos at the edges',()=>{
 for(const [w,h] of [[1920,1080],[720,1280]])for(const x of [0,.5,1]){
  const r=Scenes.crop(w,h,.75,{x,y:1-x,zoom:2})
  a.ok(r.x>=0&&r.y>=0&&r.x+r.w<=w&&r.y+r.h<=h)
  a.equal(r.w/r.h,.75)
 }
})
