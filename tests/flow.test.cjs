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
