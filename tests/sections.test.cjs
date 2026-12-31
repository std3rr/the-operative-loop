const test=require('node:test'),a=require('node:assert/strict')
const S=require('../sections')
function signal(){
 const wave=new Float32Array(36*16000)
 for(let i=0;i<wave.length;i++){
  const t=i/16000
  if(t>=16&&t<20)continue
  const loud=(t>=8&&t<16)||t>=28
  wave[i]=Math.sin(2*Math.PI*t*(loud?730:240))*(loud?.43:.15)*(t>20?.92:1)
 }
 return wave
}
test('independent level and spectrum changes give A B break A B',async()=>{
 const rows=await S.detect([signal()])
 a.deepEqual(rows.map(x=>x.type),['verse','chorus','break','verse','chorus'])
 a.equal(rows[1].id,rows[4].id);a.equal(rows[0].id,rows[3].id)
 a.notEqual(rows[1].id,rows[0].id)
 for(const [i,t] of [0,8,16,20,28].entries())a.ok(Math.abs(rows[i].start-t)<=.5)
})
test('unbroken silence has no invented refrain',async()=>{
 a.deepEqual((await S.detect([new Float32Array(640000)])).map(r=>r.type),['other'])
})
const Song=require('../song'),M=require('../memory')
test('returns share source material with independent onset maps and bounded variation',()=>{
 const rows=[{id:0,type:'verse',start:0,slot:0},{id:1,type:'chorus',start:5,slot:1},{id:0,type:'verse',start:10,slot:0}]
 const clips=S.layout(rows,M.demo(),0,8,15)
 const plan=S.arrange(Song,clips,true,[1],[1.14,11.22],1)
 a.equal(plan.at(0).base,plan.at(10).base)
 a.notEqual(plan.at(0).base,plan.at(5).base)
 a.ok(Math.abs(plan.at(11.22).time-1)<.00001)
 a.ok(Math.abs(plan.at(1.14).time-1)<.00001)
 a.equal(plan.at(10).section.visit,1)
 a.equal(plan.at(10).part.start,10)
 const base=M.sample(M.demo(),1),copy=base.map(x=>x.slice())
 S.vary(copy,plan.at(11).section,11,0)
 a.deepEqual(copy,base)
 S.vary(copy,plan.at(11).section,11,1)
 a.notDeepEqual(copy,base);a.deepEqual(copy[14],base[14])
})
test('a change in pulse spacing can separate sections with identical tone',async()=>{
 const wav=new Float32Array(32*16000)
 for(let i=0;i<wav.length;i++){
  const t=i/16000
  wav[i]=Math.sin(2*Math.PI*320*t)*((t*(t%16<8?2:6))%1<.5?.24:.03)
 }
 const r=await S.detect([wav])
 a.equal(r.length,4)
 a.equal(r[0].id,r[2].id)
 a.notEqual(r[0].id,r[1].id)
})
