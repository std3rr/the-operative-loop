const test=require('node:test'),a=require('node:assert/strict')
const Actor=require('../canvas-actor'),Doll=require('../canvas-doll')
test('equal level signals produce distinct mouth shapes while silence returns to rest',()=>{
 const shape=f=>Actor.mouth(Float32Array.from({length:1600},(_,i)=>.35*Math.sin(2*Math.PI*f*i/16000)),16000,.04,.65)
 a.ok(shape(270).wide<shape(2600).wide)
 a.ok(shape(850).open>shape(4900).open)
 a.equal(Actor.mouth(new Float32Array(1600),16000,.04,0).open,0)
})
test('turn preserves bone length and brings the far shoulder forward',()=>{
 const p=require('../memory').demo()[0][1]
 const front=Doll.pose(p,0,0,0,0),side=Doll.pose(p,90,0,0,0)
 const length=(s,i,j)=>Math.hypot(...s[i].map((x,k)=>x-s[j][k]))
 a.ok(Math.abs(length(front,0,1)-length(side,0,1))<.00001)
 a.ok(Math.abs(side[0][2]-side[3][2])>.15)
 a.ok(Math.abs(side[0][0]-side[3][0])<.001)
})
test('the face preset routes vocal, hi-hat, kick, bass and snare to separate properties',()=>{
 const scenes=require('../scenes')
 const tracks=['1','2','3','4','snare.wav','HiHat.wav','Kick.wav','Vocals.wav','bass.wav'].map(name=>({name}))
 a.deepEqual(scenes.preset(tracks),{0:7,1:5,2:6,3:8,4:4})
})
