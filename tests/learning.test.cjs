const test=require('node:test'),a=require('node:assert/strict')
const M=require('../memory'),L=require('../learning')
const events=[.5,1.5,2.5].map((time,i)=>({time,start:time-[.3,.4,.3][i],end:time+[.3,.4,.3][i]}))
function examples(){
 const f=M.demo().slice(0,61)
 for(const [t,p] of f){
  const j=Math.min(2,Math.floor(t)),e=events[j],phase=(t-e.time)/(e.time-e.start)
  const angle=(j===2?-1:1)*(.6+(j===1?.4:.5)*Math.cos(phase*Math.PI))
  for(let k=1;k<=2;k++)p[k]=[p[0][0]+k*.12*Math.cos(angle),p[0][1]+k*.12*Math.sin(angle)]
 }
 return f
}
test('time and amplitude variants cluster separately from inverted motion',()=>{
 const groups=L.learn(examples(),0,events,50)
 a.deepEqual(groups.map(g=>g.map(x=>x.index)),[[0,1],[2]])
 a.deepEqual(L.learn([],0,[],50),[])
})
test('repeatable blends respect a living root and the original segment lengths',()=>{
 const f=examples(),group=L.learn(f,0,events,50)[0],p=M.sample(f,1)
 const gen=beat=>L.synth(group,1,beat,7,1,.6,p,0)
 const q=gen(1)
 a.deepEqual(q,gen(1));a.notDeepEqual(q,gen(2))
 a.deepEqual(q[0],p[0]);a.deepEqual(q[5],p[5])
 for(const k of [1,2])a.ok(Math.abs(Math.hypot(...q[k].map((x,i)=>x-q[k-1][i]))-.12)<1e-8)
})
test('ping-pong reverses movement while audio always advances',()=>{
 a.deepEqual(L.transport(1.25,2,3,'bounce'),{audio:2.25,body:2.75,back:true,pass:1})
 a.deepEqual(L.transport(2.25,2,3,'bounce'),{audio:2.25,body:2.25,back:false,pass:2})
 a.equal(L.transport(1,2,3,'loop').body,2)
 a.equal(L.transport(1,2,3,'bounce').body,3)
})
