const test=require('node:test'),a=require('node:assert/strict')
const M=require('../arm-trace.js')
test('a static background is not a lift',()=>{
 const s=M.scanner(),pixels=new Uint8ClampedArray(240*320*4)
 for(let i=0;i<40;i++)s.push(i/30,pixels)
 a.ok(s.finish().every(r=>r[1]==null&&r[2]==null))
})
test('the median lag is bounded to matched lifts, with at least two observations',()=>{
 a.equal(M.offset([{ms:-67},{ms:null},{ms:-66},{ms:180}]),-2/30)
 a.equal(M.offset([{ms:50}]),0)
})
test('two rapid lifts in a static shot survive a two-frame lead',()=>{
 const D=require('../director.js')
 function simulate(lead){
  const s=M.scanner()
  for(let i=0;i<80;i++){
   const pixels=new Uint8ClampedArray(240*320*4)
   const pos=(i+lead)%10
   const y=i<5?190:190-Math.max(0,5-Math.abs(5-pos))*16
   for(let j=y;j<y+12;j++)pixels.fill(255,4*(240*j+40),4*(240*j+62))
   s.push(i/30,pixels)
  }
  return s.finish()
 }
 const res=D.compare(simulate(0),simulate(2))
 a.ok(res.hits>=6);a.equal(M.offset(res.events),-2/30)
})
