const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const read=name=>fs.readFileSync(__dirname+'/../'+name,'utf8')
test('transport stays live across attention, routing, language, easing and reverb changes',()=>{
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
 els.tail.firstElementChild=new Element()
 let starts=0,stops=0,frame,draws=0
 const param=()=>({setTargetAtTime(v){this.value=v}})
 const audioNode=()=>({gain:param(),threshold:param(),knee:param(),delayTime:param(),frequency:param(),
  start(){starts++},stop(){stops++},connect(){},disconnect(){},getFloatTimeDomainData(x){x.fill(.01)}})
 class Context{
  currentTime=0
  createGain=audioNode;createDynamicsCompressor=audioNode;createDelay=audioNode;createBiquadFilter=audioNode
  createBufferSource=audioNode;createAnalyser=audioNode
  createBuffer(){return {copyToChannel(){}}}
  resume(){return Promise.resolve()}
 }
 const sandbox={document:{getElementById:id=>els[id],documentElement:{},querySelectorAll:()=>[],addEventListener(){},createElement:()=>new Element()},
  window:{AudioContext:Context,addEventListener(){}},devicePixelRatio:1,Option:Element,clearTimeout,setTimeout,
  requestAnimationFrame:cb=>frame=cb,makeRenderer:()=> (w,h,t,s,m,tint,echo)=>{
   draws++;assert.ok(m.every(Number.isFinite));assert.equal(tint.length,4);assert.ok(echo>=0)
  }}
 const run=s=>vm.runInNewContext(s,sandbox)
 run(read('motion.js')+'\n'+read('studio.js'))
 frame();els.play.onclick();run('ctx.currentTime=4.3');frame()
 assert.equal(els.focusName.textContent,'Diskant')
 els.bands.children[0].onclick();frame();assert.equal(els.focusName.textContent,'Bas')
 els.wet.value=54;els.wet.oninput();els.decay.oninput()
 els.duration.oninput({target:{value:'34'}});els.curve.onchange({target:{value:'2'}})
 els.routes.children[0].querySelector('input').oninput()
 els.mode.onchange({target:{value:'2'}});els.lang.onclick();els.auto.onclick()
 run('ctx.currentTime=7.5');frame()
 assert.equal(els.why.textContent,'Below prediction')
 assert.equal(run('room.mix.gain.value'),.54)
 assert.equal(starts,1);assert.equal(stops,0);assert.ok(draws>=4)
 els.play.onclick();assert.equal(stops,1);assert.equal(run('room'),null)
})
