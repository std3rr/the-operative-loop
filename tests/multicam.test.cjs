const test=require('node:test'),a=require('node:assert/strict'),C=require('../section-export')
test('scene copy is reversible and independent of song structure',()=>{
 const rows=[{start:0,id:1,scene:'doll',move:'box',headZoom:4,faceTracks:{0:1},links:{0:{track:2}}},{start:4,id:0,scene:'close',file:'f',fx:{type:'zoom'},links:{0:{track:3}}}]
 const original=JSON.stringify(rows),undo=C.applyScene(rows,0,false)
 a.equal(rows[1].file,undefined);a.equal(rows[1].headZoom,4);a.equal(rows[1].links[0].track,3)
 a.equal(rows[1].start,4);a.equal(rows[1].id,0);a.equal(rows[1].fx.type,'zoom')
 rows[1].faceTracks[0]=6;a.equal(rows[0].faceTracks[0],1)
 undo();a.equal(rows[1].file,'f');a.equal(rows[1].scene,'close')
 C.applyScene(rows,0,true);a.equal(rows[1].links[0].track,2)
})
test('paired cameras and cast use identical intervals and distinct prompts',()=>{
 const rows=[{start:0,scene:'doll',look:'avatar'},{start:9,scene:'doll',look:'avatar'}]
 const cuts=C.plan(rows,17,300,400,8)
 const jobs=C.takes(cuts,'both',4,true)
 a.equal(jobs.length,cuts.length*4)
 a.deepEqual(jobs.slice(0,4).map(x=>[x.cast,x.camera,x.zoom]),[['A','body',1],['A','head',4],['B','body',1],['B','head',4]])
 for(const j of jobs.slice(0,4))a.deepEqual([j.from,j.to],[cuts[0].from,cuts[0].to])
 a.match(C.prompt(jobs[1]),/eyebrow/);a.doesNotMatch(C.prompt(jobs[1]),/foot contacts/)
 a.match(C.prompt(jobs[0]),/foot contacts/)
})
