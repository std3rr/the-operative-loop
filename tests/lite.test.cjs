const test=require('node:test'),assert=require('node:assert/strict')
const {liteSeparate}=require('../lite.js')
const rate=22050
test('six Lite stems preserve the samples of a mix and stay silent on zero input',()=>{
 for(const a of liteSeparate(new Float32Array(500),rate))assert.equal(a.some(Boolean),false)
 const x=Float32Array.from({length:rate},(_,i)=>.3*Math.sin(2*Math.PI*85*i/rate)+.16*Math.sin(2*Math.PI*520*i/rate))
 const r=liteSeparate(x,rate)
 assert.equal(r.length,6)
 for(let i=0;i<rate;i++)assert.ok(Math.abs(r.reduce((a,t)=>a+t[i]/32767,0)-x[i])<.0002)
})
test('a browser-style worker loads the bundled INT8 model and returns six transferable stems',()=>{
 const vm=require('node:vm'),fs=require('node:fs')
 const messages=[]
 const context=vm.createContext({atob,postMessage:(data,transfer)=>messages.push({data,transfer})})
 context.self=context
 context.importScripts=(...src)=>src.forEach(name=>{
  assert.ok(['recognition.js','lite-weights.js'].includes(name.split('?')[0]))
  vm.runInContext(fs.readFileSync(__dirname+'/../'+name.split('?')[0],'utf8'),context)
 })
 context.importScripts('lite-weights.js?v=052')
 const weights=vm.runInContext('liteWeights',context)
 assert.equal(weights.reduce((n,[scale,w])=>n+atob(w).length,0),1746)
 // Simulate a clean worker for the imports performed by lite.js.
 const worker=vm.createContext({atob,postMessage:context.postMessage})
 worker.self=worker
 worker.importScripts=(...files)=>files.forEach(name=>vm.runInContext(fs.readFileSync(__dirname+'/../'+name.split('?')[0],'utf8'),worker))
 worker.importScripts('lite.js')
 const x=Float32Array.from({length:6000},(_,i)=>.3*Math.sin(i*.022))
 worker.onmessage({data:{x,rate:24000}})
 const r=messages.at(-1)
 assert.equal(r.transfer.length,6)
 const e=r.data.tracks.map(a=>a.reduce((s,v)=>s+v*v,0))
 assert.ok(e[3]>e[2]*10)
})
