const test=require('node:test'),a=require('node:assert/strict'),I=require('../impossible')
const wave=Array.from({length:240},(_,i)=>Math.sin(i*.39)+.34*Math.sin(i*.91))
test('recovers early delivery after scale and translation, signed and frame-aligned',()=>{
 const x=I.measure(wave,wave.map((_,i)=>8+3*wave[Math.min(239,i+2)]))
 a.equal(x.shift,-2);a.ok(x.corr>.9999);a.ok(x.raw<.9);a.equal(x.hits,x.total)
 a.ok(x.total>10);a.ok(x.speed>.999)
})
test('flat output never claims a match and gaps are rejected',()=>{
 a.equal(I.measure(wave,wave.map(()=>1)).corr,null)
 a.throws(()=>I.measure(wave,[NaN,...wave.slice(1)]))
})
test('smoothing weakens sharp stops even when motion correlates',()=>{
 const y=wave.map((_,i)=>wave.slice(Math.max(0,i-3),i+4).reduce((a,b)=>a+b,0)/7)
 const m=I.measure(wave,y)
 a.ok(m.corr>.8);a.ok(m.snap<.9)
})
test('the studio practice player can step, sync and reset',()=>{
 const vm=require('node:vm'),fs=require('fs'),nodes={}
 const ctx=new Proxy({},{get:()=>()=>{}})
 const node=()=>({append(...kids){this.firstChild??=kids[0]},setAttribute(){},replaceChildren(){},getContext:()=>ctx,style:{}})
 const env={Impossible:I,localStorage:{getItem(){}},document:{getElementById:id=>nodes[id]??=node(),documentElement:{},createElement:node,querySelectorAll:()=>[],addEventListener(){}},cancelAnimationFrame(){}}
 vm.runInNewContext(fs.readFileSync(__dirname+'/../dance-ui.js','utf8'),env)
 nodes.next.onclick();a.equal(nodes.seek.value,1)
 nodes.align.checked=true;nodes.align.onchange();nodes.hit.onclick();a.ok(nodes.seek.value>1)
 nodes.reset.onclick();a.equal(nodes.seek.value,0)
})
