const test=require('node:test'),a=require('node:assert/strict'),Flow=require('../flow')
test('pinching preserves the point between fingers during translation and clamps zoom',()=>{
 const z=Flow.zoom({x:10,y:15,k:1},110,55,2,130,70)
 a.deepEqual(z,{x:-70,y:-10,k:2})
 a.equal(Flow.zoom(z,10,10,50).k,3)
})
test('section overrides inherit per limb, fallback to quantization without samples',()=>{
 const row={method:'still',links:{0:{method:'learn',track:2},1:{method:'repeat'}}}
 const l={select:{selectedIndex:1},family:[]}
 a.deepEqual(Flow.route(row,0,l,2,4),{method:'sync',track:2})
 a.equal(Flow.route(row,1,l,0,4).method,'sync')
 a.equal(Flow.route(row,2,l,3,4).method,'still')
 l.family=[{},{}]
 a.equal(Flow.route(row,0,l,2,4).method,'learn')
 a.equal(Flow.route({},0,l,2,4).method,'sync')
})
test('alternating hits follow onset order, reset at section boundaries and preserve the track',()=>{
 const t=[0,.36,.95,1,1.3,1.56,1.9],rows=[{start:0},{start:1}]
 a.deepEqual(Flow.filterHits(t,'odd',rows),[0,.95,1,1.56])
 a.deepEqual(Flow.filterHits(t,'even',rows),[.36,1.3,1.9])
 a.deepEqual(Flow.filterHits(t,'even',[]),[.36,1,1.56])
 a.deepEqual(Flow.filterHits(t,'third',rows),[0,1,1.9])
 a.deepEqual(Flow.filterHits(t,'fourth',[]),[0,1.3])
 a.equal(t.length,7)
 a.equal(Flow.cadence({cadence:'odd',links:{2:{cadence:'all'}}},2,'even'),'all')
 a.equal(Flow.cadence({cadence:'odd'},1,'even'),'odd')
 a.equal(Flow.cadence({},1,'even'),'even')
})
test('selected beats advance the puppet, skipped beats hold phase and replay deterministically',()=>{
 a.equal(Flow.beat(1.7,'odd'),1)
 a.equal(Flow.beat(2.5,'odd'),1.5)
 a.equal(Flow.beat(.5,'even'),0)
 a.equal(Flow.beat(1.5,'even'),.5)
 a.equal(Flow.beat(4.5,'fourth'),1.5)
 a.equal(Flow.beat(1.7,'odd'),1)
})
test('a stem and its complementary track alternate at exact attacks and can be scrubbed',()=>{
 const hits=[0,.35,1,1.3,1.91]
 for(const [t,i] of [[1.91,2],[1,0],[1.3,1],[1.19,0],[1.33,1]]){
  a.equal(Flow.onHit(hits,1,t,'odd'),i%2===0)
  a.equal(Flow.onHit(hits,1,t,'even'),i%2===1)
 }
 a.equal(Flow.onHit(hits,1,.999,'odd'),false)
 a.equal(Flow.onHit([],1,2,'even'),false)
})
test('custom loops restart at section boundaries and hold the puppet between active steps',()=>{
 const hits=Array.from({length:16},(_,i)=>i)
 a.deepEqual(Flow.filterHits(hits,'10010001',[{start:0},{start:10}]),[0,3,7,8,10,13])
 a.equal(Flow.beat(9.5,'10010001'),4)
 a.equal(Flow.beat(8.5,'10010001'),3.5)
 a.equal(Flow.onHit(hits,10,12,'10010001'),false)
 a.deepEqual(Flow.filterHits(hits,'00000000'),[])
})
test('onset logic matches once, includes tolerance boundary and keeps onsets away from the grid',()=>{
 const x={hits:[.1,.2,.6,1]},y={hits:[.15,.42,1]}
 const gate=op=>Flow.combine(x,y,op,50).hits
 a.deepEqual(gate('AND'),[.1,1])
 a.deepEqual(gate('OR'),[.1,.2,.42,.6,1])
 a.deepEqual(gate('XOR'),[.2,.42,.6])
 a.deepEqual(gate('A−B'),[.2,.6])
 a.deepEqual(Flow.combine(x,y,'AND',0).hits,[1])
})
test('constant tempo, pickups, accent phase and global masks spanning sections',()=>{
 for(const bpm of [87,113.5,128,154]){
  const d=60/bpm,hits=Array.from({length:96},(_,i)=>.18+i*d+Math.sin(i)*.005)
  const kick={name:'kick',hits,energy:new Map(hits.map((t,i)=>[t,i%4===2?1:.42]))}
  const grid=Flow.detect([kick,{name:'snare',hits:hits.filter((t,i)=>i%2)}])
  a.ok(Math.abs(grid.bpm-bpm)<.08,JSON.stringify(grid))
  a.ok(Math.abs(grid.origin-(.18+2*d))<.015,JSON.stringify(grid))
  a.deepEqual(Flow.filterHits(hits.slice(0,15),'10000000',[{start:0},{start:5*d}],grid),[hits[2],hits[10]])
  a.equal(Flow.onHit(hits,0,hits[2],'10000000',grid),true)
 }
 a.equal(Flow.detect([{name:'silent',hits:[]}]),null)
})
