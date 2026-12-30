const test=require('node:test'),a=require('node:assert/strict')
const D=require('../director.js')
test('asynchronous wrist accents and exact held pose',()=>{
 a.deepEqual(D.pose(4.12),D.pose(4.52))
 a.ok(D.pose(2.5).hands[0][1]<D.pose(2.65).hands[0][1]-60)
 a.deepEqual(D.pose(0),D.pose(6))
})
function trace(delay=0){
 return Array.from({length:180},(_,i)=>{
 const t=i/30,r=D.pose(t-delay)
 return [t,...r.hands.map((p,j)=>(r.shoulders[j][1]-p[1])/140)]
 })
}
test('measure a three-frame lag then advance the next take',()=>{
 const res=D.compare(trace(),trace(.1))
 a.equal(res.hits,11);a.equal(res.lag,100)
 a.equal(res.shift[0][0],-.08)
})
test('missing tracking and held poses cannot masquerade as double hits',()=>{
 const ref=trace(),lost=ref.map(([t,l,r])=>[t,null,r])
 a.equal(D.compare(ref,lost).hits,5)
 a.equal(D.compare(ref,ref.map(([t])=>[t,.25,.25])).hits,0)
})
test('30Hz controller changes deadlines smoothly and ignores missed measurements',()=>{
 const clock=D.controller(trace(),trace(.1))
 a.equal(clock.length,181)
 a.ok(clock[15][0]>.5)
 for(let i=1;i<clock.length;i++)for(let j of [0,1]){
  a.ok(clock[i][j]>=clock[i-1][j]);a.ok(Math.abs(clock[i][j]-i/30)<=.081)
 }
 a.deepEqual(D.controller(trace(),[])[30],[1,1])
})
test('measured calibration preserves both fast lifts within a single frame',()=>{
 const vm=require('node:vm'),fs=require('node:fs')
 const [input,after]=vm.runInNewContext(fs.readFileSync(__dirname+'/../take.js','utf8')+';[take.rows,revised]')
 const before=D.compare(...input),next=D.compare(input[0],after)
 a.equal(before.hits,11);a.equal(before.lag,27)
 a.equal(next.hits,11);a.equal(next.lag,0)
 a.equal(next.events.filter(e=>e.t>2.3&&e.t<3).length,2)
})
