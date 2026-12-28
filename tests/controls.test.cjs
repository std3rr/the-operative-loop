const {test} = require('node:test');
const assert = require('node:assert/strict');
const html = require('node:fs').readFileSync(__dirname+'/../index.html','utf8');

// Exercise handlers without a browser. Layout and native event delivery require manual QA.
function harness(){
  const nodes={}, handlers={};
  let timer;
  for(const [,id] of html.matchAll(/ id="([^"]+)"/g)) nodes[id]={
    classList:{toggle(){}},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
    click(){this.onclick({detail:0})},focus(){},value:'2'
  };
  const doc={getElementById:id=>nodes[id],addEventListener:(k,fn)=>handlers[k]=fn};
  const source=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
  Function('document','setInterval','clearInterval',source)(doc,fn=>timer=fn,()=>timer=null);
  return {nodes,press:key=>handlers.keydown({key,target:{tagName:'BODY'},preventDefault(){}}),
    advance:n=>{while(n-->0)timer?.()},hide:()=>{doc.hidden=true;handlers.visibilitychange()}};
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
