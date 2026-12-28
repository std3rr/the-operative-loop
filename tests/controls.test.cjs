const {test} = require('node:test');
const assert = require('node:assert/strict');
const html = require('node:fs').readFileSync(__dirname+'/../index.html','utf8');

// Exercise handlers without a browser. Layout and native event delivery require manual QA.
function harness(lab=false, storage={}, AudioContext){
  const nodes={}, handlers={};
  let timer;
  for(const [,id] of html.matchAll(/ id="([^"]+)"/g)) nodes[id]={
    style:{},children:[],replaceChildren(){this.children=[]},append(b){this.children.push(b)},classList:{toggle(){}},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
    click(){this.onclick({detail:0})},focus(){},value:'2'
  };
  const doc={createElement:()=>({}),getElementById:id=>nodes[id],addEventListener:(k,fn)=>handlers[k]=[...(handlers[k]||[]),fn]};
  const source=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
  const store={getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v};
  Function('document','setInterval','clearInterval','localStorage','AudioContext','requestAnimationFrame','cancelAnimationFrame',source)(doc,fn=>timer=fn,()=>timer=null,store,AudioContext,()=>1,()=>{});
  if(!lab)nodes.clockTab.click();
  return {nodes,press:key=>handlers.keydown[0]({key,target:{tagName:'BODY'},preventDefault(){}}),
    advance:n=>{while(n-->0)timer?.()},hide:()=>{doc.hidden=true;handlers.visibilitychange.forEach(fn=>fn())}};
}
test('keyboard, pause, automatic stop, reset and phase challenge',()=>{
  const {nodes:n,press,advance,hide}=harness();
  press('k');press(' ');advance(1);hide();advance(3);
  assert.equal(n.time.textContent,'Steg 1');
  press(' ');advance(8);
  assert.equal(n.time.textContent,'Steg 4');
  assert.equal(n.bonus.hidden,false);
  n.bonus.click();press('k');press(' ');advance(7);
  assert.doesNotMatch(n.progress.textContent,/✓/);
  press('b');if(n.bit.textContent==='0')press('b');
  for(let i=0;i<4;i++)press('s');
  assert.match(n.progress.textContent,/✓/);
  press('r');assert.equal(n.values.textContent,'0·······');
  assert.equal(n.wire['aria-pressed'],'false');
});
test('simulated pointer drag closes loop once, disconnect holds state',()=>{
  const {nodes:n}=harness();
  const e={clientX:252,clientY:45,isPrimary:true,button:0};
  n.out.setPointerCapture=()=>{};
  n.drag.ownerSVGElement={getBoundingClientRect:()=>({left:0,top:0,width:300,height:135})};
  n.bit.getBoundingClientRect=()=>({left:26,right:70,top:20,bottom:64});
  n.out.onpointerdown(e);e.clientX=48;n.out.onpointermove(e);n.out.onpointerup(e);
  n.out.onclick({detail:1});n.step.click();
  assert.equal(n.bit.textContent,'1');n.wire.click();n.step.click();
  assert.equal(n.bit.textContent,'1');
});
test('silent chapter, exact entry, time zoom, four saved slots and reload',()=>{
  const storage={};
  const {nodes:n}=harness(true,storage);
  n.check.click();assert.match(n.response.textContent,/Höj/);
  n.twice.click();n.check.click();
  assert.match(n.prompt.textContent,/220/);
  n.freq.value='220,0';n.freq.onchange();n.check.click();
  assert.match(n.prompt.textContent,/oktav/);
  n.twice.click();n.check.click();assert.match(n.task.textContent,/klara/);
  n.msView.click();assert.match(n.window.textContent,/10 ms/);
  n.secView.click();assert.match(n.window.textContent,/440 perioder/);
  for(let i=0;i<5;i++){n.saveBlock.click();n.half.click()}
  const other=harness(true,storage).nodes;
  assert.equal(other.bank.children.length,4);
  other.bank.children[0].onclick();assert.equal(other.freq.value,'220');
  other.freq.value='NaN';other.freq.onchange();assert.equal(other.freq.value,'220');
});
test('audio starts only on request, retunes, stops on hide and on chapter switch',async()=>{
  let starts=0,stops=0,frequency;
  const parameter={setTargetAtTime(){},setValueAtTime(v){frequency=v}};
  class Context {
    currentTime=0;
    resume(){}
    createPeriodicWave(r,i){assert.ok(r.length>=17);assert.equal(i[0],0)}
    createGain(){return {gain:parameter,connect(){}}}
    createOscillator(){return {frequency:parameter,setPeriodicWave(){},connect:g=>g,start(){starts++},stop(){stops++}}}
  }
  const {nodes:n,hide}=harness(true,{},Context);
  assert.equal(starts,0);
  await n.listen.onclick();n.twice.click();assert.equal(frequency,2);
  n.clockTab.click();assert.equal(stops,1);
  n.labTab.click();await n.listen.onclick();hide();
  assert.equal(starts,2);assert.equal(stops,2);
});
test('chapter handoff converts steps to periods',()=>{
  const {nodes:n,press}=harness();
  n.speed.value='8';press('k');
  for(let i=0;i<4;i++)press('s');
  assert.equal(n.continue.hidden,false);n.continue.click();
  assert.equal(n.freq.value,'4');
  assert.equal(n.clock.hidden,true);
});
