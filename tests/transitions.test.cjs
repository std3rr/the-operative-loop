const test=require('node:test'),a=require('node:assert/strict')
const T=require('../transitions')
const tracks=[{hits:[1.9,2,2.4,2.9,3.8,4.7]}]
test('hits control only the visual cut and fallback stays local',()=>{
 const rows=[{start:0},{start:2,fx:{type:'cut',track:0,beat:2}},{start:4,fx:{type:'zoom',track:0,beat:2,beats:4}}]
 const plan=T.plan(rows,tracks,5,120)
 a.equal(plan[1].at,2.4);a.equal(rows[1].start,2)
 a.equal(T.at(plan,2.39).index,0);a.equal(T.at(plan,2.4).index,1)
 a.equal(plan[2].missing,true);a.equal(plan[2].at,4);a.equal(plan[2].span,1)
})
test('morph duration in beats is clamped at next boundary and deterministic on seek',()=>{
 const plan=T.plan([{start:0},{start:2,fx:{type:'morph',beats:2}},{start:4}],tracks,6,120)
 a.equal(T.at(plan,2).mix,0);a.equal(T.at(plan,2.5).mix,.5)
 a.equal(T.at(plan,3).mix,1);a.equal(T.at(plan,2.5).mix,.5)
})
