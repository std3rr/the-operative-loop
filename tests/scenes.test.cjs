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
test('a base expression adds asymmetric lids and brows without replacing speech',()=>{
 const clean=[.72,.1,0,0,0,0,0]
 const base=Scenes.expression({mood:'stink'},clean)
 a.ok(base[5]>base[6]);a.ok(base[2]<base[4]);a.ok(base[7]<0)
 a.equal(base[0],.72)
 a.deepEqual(Scenes.expression({mood:'stink',moodDepth:0},clean).slice(0,7),clean)
 const hit=Scenes.expression({mood:'stink',faceDepth:{2:-50}},[.72,.1,.6,0,0,0,0])
 a.ok(hit[2]<base[2]);a.equal(hit[4],base[4])
 a.equal(Scenes.expression({},[0,0,null,null,null,0,0])[2],null)
})
test('bass attack and release are seekable, independent of display FPS and combine with a second mood',()=>{
 const samples=Float32Array.from({length:2000},(_,i)=>i>=200&&i<1000?.5:0)
 const bass={buf:{sampleRate:1000,getChannelData:()=>samples}}
 const routes={stink:{track:0,depth:100,attack:100,release:400}}
 const at=t=>Scenes.mixMood({moodRoutes:routes},[bass],null,t)
 a.equal(at(.1)[6],0)
 a.ok(Math.abs(at(.3)[6]-.94*.9)<.001)
 a.ok(Math.abs(at(1.4)[6]-.094)<.001)
 a.ok(at(.25)[6]<at(.3)[6])
 routes.shock={track:1,depth:100,attack:0,release:0}
 const v=Scenes.mixMood({moodRoutes:routes},[bass,{hits:[.5]}],null,.53)
 a.ok(v[0]>0&&v[6]>0&&v[6]<.5)
 a.equal(at(1.9)[6],at(1.9)[6])
})
test('anticipation peaks on the exact off-grid onset, then releases independently of seek order',()=>{
 const track={hits:[1.037,1.19,3.737]},route={track:0,depth:80,advance:200,release:400}
 const at=t=>Scenes.mixMood({moodRoutes:{stink:route}},[track],null,t)[6]
 const near=(t,level)=>a.ok(Math.abs(at(t)-level*.94*.8)<1e-8,t+' → '+at(t))
 near(.8,0);near(.937,.5);near(1.037,1);near(1.19,1);near(1.59,.1)
 near(3.737,1);near(.937,.5)
 a.ok(at(1.12)<at(1.037))
 route.release=0;near(1.19,1);near(1.2,0)
})
test('two expressions anticipate different instruments and empty detections stay silent',()=>{
 const routes={stink:{track:0,depth:100,advance:500},shock:{track:1,depth:100,advance:50}}
 const amounts={}
 const at=(time,hits)=>Scenes.mixMood({moodRoutes:routes},[{hits},{hits}],null,time,(k,v)=>amounts[k]=v)
 at(.75,[1]);a.equal(amounts.shock,0);a.ok(Math.abs(amounts.stink-.5)<1e-8)
 at(1,[1]);a.equal(amounts.stink,1);a.equal(amounts.shock,1)
 at(1,[]);a.equal(amounts.shock,0);a.equal(amounts.stink,0)
})
