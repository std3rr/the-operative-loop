const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const read=name=>fs.readFileSync(__dirname+'/../'+name,'utf8')
test('transport stays live across attention, routing, language, easing and preference changes',()=>{
 class Element{
  constructor(){
   this.children=[];this.parts={};this.style={setProperty(){}};this.dataset={}
   this.clientWidth=390;this.clientHeight=400;this.value='0'
  }
  append(el){this.children.push(el)}
  replaceChildren(...els){this.children=els}
  get options(){return this.children}
  setAttribute(name,v){this[name]=v}
  querySelector(q){return this.parts[q]??=new Element()}
  getContext(){return {clearRect(){},fillRect(){}}}
 }
 const els={}
 for(const [,id,attrs] of read('studio.html').matchAll(/id="(\w+)"([^>]*)>/g)){
  els[id]=new Element()
  els[id].value=attrs.match(/value="(\d+)"/)?.[1]||0
 }

 let starts=0,stops=0,frame,draws=0
 const param=()=>({setTargetAtTime(v){this.value=v}})
 const audioNode=()=>({gain:param(),threshold:param(),knee:param(),delayTime:param(),frequency:param(),
  start(){starts++},stop(){stops++},connect(){},disconnect(){},getFloatTimeDomainData(x){x.fill(.01)}})
 class Context{
  currentTime=0
  createGain=audioNode;createDynamicsCompressor=audioNode;createDelay(){throw Error("unexpected delay")}
  
  createBufferSource=audioNode;createAnalyser=audioNode
  createBuffer(){return {copyToChannel(){}}}
  resume(){return Promise.resolve()}
 }
 const sandbox={document:{getElementById:id=>els[id],documentElement:{},querySelectorAll:()=>[],addEventListener(){},createElement:()=>new Element()},
  window:{AudioContext:Context,addEventListener(){}},devicePixelRatio:1,Option:Element,clearTimeout,setTimeout,
  requestAnimationFrame:cb=>frame=cb,makeRenderer:()=> (w,h,t,s,m,tint,identity)=>{
   draws++;assert.ok(m.every(Number.isFinite));assert.equal(tint.length,4);assert.ok([0,1].includes(identity))
  }}
 const run=s=>vm.runInNewContext(s,sandbox)
 run(read('motion.js')+'\n'+read('studio.js'))
 frame();els.play.onclick();run('ctx.currentTime=4.3');frame()
 assert.equal(els.now0.textContent,'Diskant')
 els.bands.children[0].onclick();frame();assert.equal(els.now0.textContent,'Bas')
 assert.ok(run('pair[0].weights[1]>pair[1].weights[1]'))
 assert.ok(els.chart0.innerHTML.includes('<path'))
 els.freeze.onclick()
 const stored=run('pair[0].weights[1]')
 els.swap.onclick();assert.equal(run('pair[1].weights[1]'),stored)
 els.duration.oninput({target:{value:'34'}});els.curve.onchange({target:{value:'2'}})
 els.routes.children[0].querySelector('input').oninput()
 els.mode.onchange({target:{value:'2'}});els.lang.onclick();els.auto.onclick()
 run('ctx.currentTime=7.5');frame()
 assert.equal(els.why.textContent,'Free focus')
 assert.equal(run('pair[1].weights[1]'),stored)
 els.start.onchange({target:{value:'1'}})
 run('ctx.currentTime=14');frame()
 assert.ok(run('pair[0].ticks===650&&pair[0].weights.every((v,k)=>v===pair[1].weights[k])'))
 els.clear.onclick();frame();assert.equal(run('pair[1].ticks'),0)
 assert.equal(starts,1);assert.equal(stops,0);assert.ok(draws>=4)
 els.play.onclick();assert.equal(stops,1);assert.equal(run('node'),null)
})
