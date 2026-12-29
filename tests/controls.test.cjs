const {test} = require('node:test');
const assert = require('node:assert/strict');
const html = require('node:fs').readFileSync(__dirname+'/../index.html','utf8');

// Exercise handlers without a browser. Layout and native event delivery require manual QA.
function harness(lab=false, storage={}, AudioContext,frames={}){
  const nodes={}, handlers={};
  let timer,delay; 
  for(const [,id] of html.matchAll(/ id="([^"]+)"/g)) nodes[id]={
    style:{},children:[],replaceChildren(){this.children=[]},append(b){this.children.push(b)},classList:{toggle(){}},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
    click(){this.onclick({detail:0})},focus(){},value:'2'
  };
  const doc={createElement:()=>({style:{},classList:{toggle(){}},setAttribute(k,v){this[k]=v},click(){this.onclick()}}),getElementById:id=>nodes[id],addEventListener:(k,fn)=>handlers[k]=[...(handlers[k]||[]),fn]};
  const source=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
  const store={getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v};
  Function('document','setInterval','clearInterval','localStorage','AudioContext','requestAnimationFrame','cancelAnimationFrame',source)(doc,(fn,ms)=>{delay=ms;return timer=fn},()=>timer=null,store,AudioContext,frames.request||(()=>1),frames.cancel||(()=>{}));
  if(lab==='studio')nodes.studioTab.click();
  if(lab==='studio')return {nodes,hide:()=>{doc.hidden=true;handlers.visibilitychange.forEach(fn=>fn())}};
  if(lab)nodes.labTab.click();else nodes.clockTab.click();
  return {nodes,show:()=>{doc.hidden=false;handlers.visibilitychange.forEach(fn=>fn())},delay:()=>delay,press:key=>handlers.keydown[0]({key,target:{tagName:'BODY'},preventDefault(){}}),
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
  const parameter={linearRampToValueAtTime(){},setTargetAtTime(){},setValueAtTime(v){frequency=v}};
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
  n.clockTab.click();assert.equal(stops,2);
  n.labTab.click();await n.listen.onclick();hide();
  assert.equal(starts,4);assert.equal(stops,4);
});
test('chapter handoff converts steps to periods',()=>{
  const {nodes:n,press}=harness();
  n.speed.value='8';press('k');
  for(let i=0;i<4;i++)press('s');
  assert.equal(n.continue.hidden,false);n.continue.click();
  assert.equal(n.freq.value,'4');
  assert.equal(n.clock.hidden,true);
});
test('legacy bank, all challenges, A/B and actual recall after reload',()=>{
  const storage={};
  const old=harness(true,storage).nodes;
  old.freq.value='110';old.freq.onchange();old.saveBlock.click();
  const previous=storage['operative-loop.pulses.02'];
  old.toShape.click();assert.equal(old.hz03.textContent,'110 Hz');
  const n=harness('studio',storage).nodes;
  const original=n.original.d;
  n.verify03.click();assert.match(n.hint03.textContent,/25/);
  n.pulse.click();n.width03.value='25';n.width03.oninput();n.verify03.click();
  n.sine.click();n.part3.value='50';n.part3.oninput();
  n.compareA.click();assert.equal(n.compareA['aria-pressed'],'true');
  n.compareB.click();assert.equal(n.compareB['aria-pressed'],'true');
  n.verify03.click();n.verify03.click();assert.match(n.mission.textContent,/Klart/);
  assert.equal(n.original.d,original);assert.equal(storage['operative-loop.pulses.02'],previous);
  const loaded=harness('studio',storage).nodes;
  loaded.library03.children[0].onclick();
  assert.equal(loaded.edited.d,n.edited.d);assert.equal(loaded.v3.textContent,'50 %');
  loaded.triangle.click();loaded.revert.click();assert.equal(loaded.edited.d,n.edited.d);
  loaded.gateWidth.value='50';loaded.gateWidth.oninput();loaded.XOR.click();
  assert.match(loaded.gateHint.textContent,/Rätt/);
});
test('shape playback, compare, gated rhythm and hidden page stop',async()=>{
  let waves=0,stops=0,hits=0;
  class Context {
    currentTime=0;
    resume(){}
    createPeriodicWave(r,i){assert.equal(r.length,i.length);waves++}
    createGain(){return {gain:{cancelScheduledValues(){},setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){hits++}},connect(){}}}
    createOscillator(){return {frequency:{},setPeriodicWave(){},connect:g=>g,start(){},stop(){stops++}}}
  }
  const {nodes:n,hide}=harness('studio',{},Context);
  assert.equal(waves,0);await n.play03.onclick();n.compareA.click();n.compareB.click();
  assert.equal(waves,2);n.XOR.click();await n.hearGate.onclick();
  assert.equal(hits,6);hide();assert.equal(stops,4);
  assert.equal(n.hearGate.textContent,'Spela 8 steg');
});
test('hidden gate requires evidence before a guess counts',()=>{
  const n=harness('studio').nodes;
  n.mystery.click();
  n.guessOR.click();
  assert.match(n.gateHint.textContent,/inte att avgöra/);
  n.gateWidth.value='50';n.gateWidth.oninput();
  const y=n.logicGrid.children.slice(-8).map(x=>x.textContent).join('');
  assert.ok(['11101110','10101010'].includes(y));
  if(y==='11101110')n.guessOR.click();else n.guessXOR.click();
  assert.match(n.gateHint.textContent,/✓/);
  n.mystery.click();assert.equal(n.visibleGates.hidden,false);
});
test('phase tasks, comparison bridge and three eight-step memory runs',()=>{
  const {nodes:n,advance,hide}=harness();
  n.phaseTab.click();
  for(const d of [0,90,180]){n['at'+d].click();n.phaseCheck.click()}
  assert.match(n.phaseLevel.textContent,/Klart/);
  n.goGate.click();n.useXOR.click();n.testGate.click();
  assert.match(n.gateResult.textContent,/Rätt/);
  assert.equal(n.maskCount.textContent,'8/8 ettor');
  n.goMemory.click();n.linkA.click();n.linkB.click();n.memRun.click();
  advance(3);hide();advance(3);
  assert.equal(n.memCount.textContent,'3 / 8');
  n.memRun.click();advance(5);assert.match(n.memGoal.textContent,/01/);
  n.put01.click();n.memRun.click();advance(9);assert.match(n.memGoal.textContent,/10/);
  n.put10.click();for(let i=0;i<8;i++)n.memStep.click();
  assert.match(n.memMission.textContent,/lagrad/);
  n.memReset.click();assert.equal(n.linkA['aria-pressed'],'false');
});
test('phase player silences the sum, restores A and releases on navigation',async()=>{
  let gain=0,stops=0;
  class Context {
    currentTime=0;
    resume(){}
    createPeriodicWave(){return {}}
    createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(v){gain=v}},connect(){}}}
    createOscillator(){return {frequency:{},setPeriodicWave(){},connect:g=>g,start(){},stop(){stops++}}}
  }
  const {nodes:n}=harness(false,{},Context);
  n.phaseTab.click();n.at0.click();await n.phaseSound.onclick();
  assert.ok(gain>0);n.at180.click();assert.equal(gain,0);
  n.hearA.click();assert.ok(gain>0);
  n.goGate.click();assert.equal(stops,2);
});
test('solve history, build XOR, use the actual chip twice and reload',()=>{
  const storage={},n=harness(false,storage).nodes;
  n.pastTab.click();
  const tap=i=>n.pastGrid.children[19+i].click();
  for(const i of [2,4,5,6])tap(i);
  n.pastCheck.click();assert.match(n.pastRound.textContent,/2 . 2/);
  n.seed06.click();tap(0);n.pastCheck.click();assert.match(n.pastRound.textContent,/klara/);
  n.pastCheck.click();
  const set=(id,v)=>{n[id].value=v;n[id].onchange()};
  set('slotP','OR');set('slotQ','NAND');set('slotY','OR');
  n.verify06.click();assert.equal(n.addStage.hidden,true);
  set('slotY','AND');assert.equal(n.codeY.textContent,'0110');n.verify06.click();
  assert.equal(n.halfWiring.hidden,false);
  set('sumSelect','chip');set('carrySelect','AND');n.verify06.click();
  assert.equal(n.fullWiring.hidden,false);
  set('joinSelect','AND');n.verify06.click();assert.equal(n.joinSelect.disabled,false);
  set('joinSelect','OR');n.verify06.click();assert.match(n.task06.textContent,/8 av 8/);
  assert.match(n.result06.textContent,/11/);
  const loaded=harness(false,storage).nodes;
  loaded.buildTab.click();loaded.reopen06.click();
  assert.equal(loaded.codeY.textContent,'0110');assert.equal(loaded.slotP.value,'OR');
});
test('bridge plays source sum and separate masks, reports silent rows, stops on hide',async()=>{
  let starts=0,hits=0,stops=0;
  class Context {
    currentTime=0;
    state='suspended';
    resume(){this.state='running'}
    createPeriodicWave(){return {}}
    createGain(){return {gain:{cancelScheduledValues(){},setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){hits++}},connect(){}}}
    createOscillator(){return {frequency:{},setPeriodicWave(){},connect:g=>g,start(){starts++},stop(){stops++}}}
  }
  const {nodes:n,hide}=harness(false,{},Context);
  n.gateTab.click();n.makeProbe.click();await n.bridgeTone.onclick();
  assert.match(n.gateAudio.textContent,/motfas/);
  n.useAND.click();await n.beaty.onclick();assert.match(n.gateAudio.textContent,/nollor/);
  n.useXOR.click();await n.beaty.onclick();assert.equal(hits,8);
  await n.beata.onclick();assert.equal(hits,12);
  await n.beatb.onclick();assert.equal(hits,16);
  await n.testBridge.onclick();assert.equal(hits,17);hide();
  assert.equal(starts,6);assert.ok(stops>=starts);assert.equal(n.testBridge['aria-pressed'],'false');
});
test('07 combines older blocks and saves an independent playable recipe',()=>{
  const storage={'operative-loop.xor.06':'["OR","NAND","AND"]'};
  const n=harness(false,storage).nodes;
  n.composeTab.click();n.tempo07.value='120';n.tempo07.oninput();
  assert.equal(n.tempoVal.textContent,'120 BPM');
  n.import07.click();assert.equal(n.op07.value,'chip');
  n.timbre07.click();n.sine.click();n.part3.value='50';n.part3.oninput();n.send07.click();
  n.decay07.value='310';n.decay07.oninput();n.storeVoice.click();
  n.pada0.click();n.write07.click();
  const snap=JSON.parse(storage['operative-loop.songs.07'])[0];
  assert.equal(snap.tracks[0].patch.partials[1],50);
  assert.equal(snap.tracks[0].decay,310);
  assert.equal(snap.chip[1],'NAND');
  delete storage['operative-loop.xor.06'];
  const b=harness(false,storage).nodes;b.composeTab.click();b.read07.click();
  assert.equal(b.tempoVal.textContent,'120 BPM');assert.equal(b.op07.value,'chip');
  assert.equal(b.pada0.textContent,snap.a[0]);assert.equal(b.decay07.value,310);
  b.pada0.click();b.read07.click();assert.equal(b.pada0.textContent,snap.a[0]);
});
test('07 can be solved without audio and stops on hide',()=>{
  const {nodes:n,hide}=harness();
  n.composeTab.click();n.op07.value='AND';n.op07.onchange();n.check07.click();
  n.lane1.click();n.op07.value='XOR';n.op07.onchange();n.shift07.value='0';n.shift07.onchange();
  n.check07.click();n.check07.click();assert.match(n.mission07.textContent,/Klart/);
  n.quiet07.click();n.transport07.click();assert.equal(n.transport07['aria-pressed'],'true');
  hide();assert.equal(n.transport07['aria-pressed'],'false');
});
test('07 schedules pitch, noise and gain under one bus only after play',async()=>{
  let starts=0,ramps=0;
  class Context{
    currentTime=0;sampleRate=48000;state='running';
    createGain(){return {connect(){},disconnect(){},gain:{cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}}}}
    createPeriodicWave(){return {}}
    createOscillator(){return {connect(){},setPeriodicWave(){},frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){ramps++}},start(){starts++},stop(){}}}
    createBuffer(){return {getChannelData:()=>new Float32Array(48000)}}
    createBufferSource(){return {connect(){},start(){starts++},stop(){}}}
  }
  const {nodes:n}=harness(false,{},Context);
  n.composeTab.click();assert.equal(starts,0);
  await n.transport07.onclick();assert.equal(starts,2);assert.equal(ramps,1);
  n.buildTab.click();assert.equal(n.transport07['aria-pressed'],'false');
});
test('01 sets simulation speed, 02 can deliberately map one pulse to a beat in 07',()=>{
 const n=harness().nodes;
 n.speed.value='8';n.speed.onchange();n.composeTab.click();assert.equal(n.tempoVal.textContent,'108 BPM');
 n.labTab.click();n.freq.value='220';n.freq.onchange();assert.equal(n.bpm08.disabled,true);
 n.freq.value='2';n.freq.onchange();assert.equal(n.bpm08.disabled,false);n.bpm08.click();
 assert.equal(n.tempoVal.textContent,'120 BPM');
});
test('08 imports the active shifted drum mask and isolates edits from the song',()=>{
 const n=harness().nodes;
 n.composeTab.click();n.lane1.click();n.next07.click();
 const row=()=>n.grid08.children.slice(24,32).map(b=>b.textContent).join('');
 assert.equal(n.space08.hidden,false);assert.equal(row(),'00100010');
 n.grid08.children[24].click();assert.equal(row(),'10100010');
 n.bring08.click();assert.equal(row(),'00100010');
});
test('08 predicts a row, replays at a different speed and pauses when hidden or leaving',()=>{
 const {nodes:n,advance,hide}=harness();
 n.spaceTab.click();n.three08.click();n.check08.click();assert.match(n.answer08.textContent,/kolumn 4/);
 n.guess08.children[3].click();n.check08.click();assert.match(n.answer08.textContent,/Rätt/);
 const read=()=>n.grid08.children.map(b=>Number(b['aria-pressed']==='true')).join('');
 const start=read();n.step08.click();const second=read();assert.notEqual(start,second);
 n.step08.click();assert.equal(read(),start);
 n.seek08.value='0';n.seek08.oninput();n.rate08.value='8';n.window08.value='4';n.window08.onchange();n.zoom08.click();
 n.run08.click();advance(1);hide();advance(1);assert.equal(read(),second);
 n.run08.click();n.labTab.click();advance(1);assert.equal(read(),second);
 n.spaceTab.click();n.birth08.children[3].click();n.step08.click();assert.equal(read().split('1').length-1,1);
});
test('03 previews a slow pulse audibly without retuning the source, handles mute and independent beep',async()=>{
  const notes=[];
  class Context {
    currentTime=0;state='suspended';
    resume(){this.state='running'}
    createPeriodicWave(){return {}}
    createGain(){return {gain:{cancelScheduledValues(){},setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){}},connect(){}}}
    createOscillator(){return {frequency:{},setPeriodicWave(){},connect:g=>g,start(){notes.push(this.frequency.value)},stop(){}}}
  }
  const {nodes:n,hide}=harness(true,{},Context);
  n.freq.value='2';n.freq.onchange();n.toShape.click();n.sine.click();
  await n.play03.onclick();assert.deepEqual(notes,[220,220]);assert.equal(n.hz03.textContent,'2 Hz');
  assert.match(n.warn03.textContent,/220 Hz/);
  await n.monitor03.onclick();assert.deepEqual(notes,[220,220,2,2]);
  n.vol03.value='0';n.vol03.oninput();assert.match(n.warn03.textContent,/noll/);
  await n.test03.onclick();assert.deepEqual(notes,[220,220,2,2,440]);hide();
  assert.equal(n.test03['aria-pressed'],'false');
});
test('03 explains a failed audio resume and does not claim playback',async()=>{
  class Context {state='suspended';resume(){return Promise.reject(Error('blocked'))}}
  const n=harness('studio',{},Context).nodes;
  await n.play03.onclick();assert.match(n.warn03.textContent,/egen flik/);
  assert.equal(n.play03['aria-pressed'],'false');
});
test('07 to 03 opens and auditions the actual drum patch, follows edits and stops on return',async()=>{
  const notes=[];let stops=0,waves=0;
  class Context {
    currentTime=0;state='running';
    createPeriodicWave(){waves++;return {}}
    createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){}},connect(){}}}
    createOscillator(){return {frequency:{},setPeriodicWave(){},connect(){},start(){notes.push(this.frequency.value)},stop(){stops++}}}
  }
  const {nodes:n,hide}=harness(false,{},Context);
  n.composeTab.click();await n.timbre07.onclick();
  assert.equal(n.hz03.textContent,'62 Hz');assert.equal(n.sine['aria-pressed'],'true');
  assert.deepEqual(notes,[220,220]);assert.equal(n.play03['aria-pressed'],'true');
  n.triangle.click();assert.equal(waves,2);
  n.send07.click();assert.equal(stops,2);assert.match(n.instrumentTitle.textContent,/62 Hz/);
  n.lane1.click();await n.timbre07.onclick();
  assert.equal(n.hz03.textContent,'185 Hz');assert.deepEqual(notes,[220,220,185,185]);
  n.source.value='2';await n.source.onchange();assert.deepEqual(notes,[220,220,185,185,440,440]);
  hide();assert.equal(stops,6);
  assert.equal(n.play03['aria-pressed'],'false');
});
test('07 to 03 honors silent mode, master volume, track mute, track level and studio volume',async()=>{
  let contexts=0;
  class Context {constructor(){contexts++}}
  const n=harness(false,{},Context).nodes;
  n.composeTab.click();n.lane2.click();
  const silent=async()=>{
    assert.doesNotMatch(n.timbre07.textContent,/lyssna/);
    await n.timbre07.onclick();assert.equal(n.hz03.textContent,'660 Hz');
    assert.equal(contexts,0);assert.equal(n.play03['aria-pressed'],'false');n.composeTab.click();
  };
  n.quiet07.click();await silent();n.quiet07.click();
  n.master07.value='0';n.master07.oninput();await silent();n.master07.value='40';n.master07.oninput();
  n.mute07.click();await silent();n.mute07.click();
  n.level07.value='0';n.level07.oninput();await silent();n.level07.value='40';n.level07.oninput();
  n.vol03.value='0';n.composeTab.click();await silent();
});
test('09 verifies a player shift against a third frame, recovers no-match trials and pauses',()=>{
  const {nodes:n,advance,hide}=harness();
  n.emergeTab.click();
  assert.equal(n.then09.textContent,'t = 2');assert.equal(n.now09.textContent,'t = 6');
  assert.equal(n.verify09.hidden,true);
  n.right09.click();assert.equal(n.verify09.hidden,true);n.down09.click();
  assert.equal(n.verify09.hidden,false);
  assert.equal(n.b09.children.filter(c=>c.className==='both09').length,5);
  n.verify09.click();assert.equal(n.now09.textContent,'t = 10');
  assert.match(n.result09.textContent,/stämde/);
  n.case4.click();assert.match(n.guide09.textContent,/Ingen återkomst/);
  n.case3.click();assert.match(n.diff09.textContent,/Tomt/);
  n.log09.value='1';n.review09.click();assert.match(n.guide09.textContent,/Ingen återkomst/);
  n.run09.click();advance(3);hide();advance(2);assert.equal(n.now09.textContent,'t = 3');
  n.run09.click();advance(2);n.clockTab.click();advance(3);assert.equal(n.now09.textContent,'t = 2');
});
test('08 sends only the visible history to 09, which can extend it without mutating 08',()=>{
  const n=harness().nodes;n.spaceTab.click();n.three08.click();n.step08.click();n.step08.click();
  n.next07.click();assert.equal(n.emerge09.hidden,false);
  assert.equal(n.pos09.textContent,'2 / 2');assert.match(n.diff09.textContent,/återkommer/);
  n.verify09.click();assert.equal(n.pos09.textContent,'4 / 4');
  n.spaceTab.click();assert.equal(n.pos08.textContent,'2 / 2');
  n.seek08.value='1';n.seek08.oninput();n.to09.click();
  assert.equal(n.pos09.textContent,'1 / 1');assert.equal(n.verify09.hidden,true);
  n.spaceTab.click();n.reset08.click();n.to09.click();assert.equal(n.pos09.textContent,'2 / 32');
});
test('04 resonance follows the 12 bars, changes the live tone and respects phase cancellation',async()=>{
  let ctx,starts=0;
  class Context {
    currentTime=0;state='running';gains=[];
    constructor(){ctx=this}
    createPeriodicWave(){return {}}
    createGain(){
      const events=[];
      const node={events,connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(v,t){events.push([v,t])},cancelScheduledValues(){events.length=0}}};
      this.gains.push(node);return node;
    }
    createOscillator(){return {connect:g=>g,frequency:{},setPeriodicWave(){},start(){starts++},stop(){}}}
  }
  const {nodes:n,advance,hide}=harness(false,{},Context);
  n.phaseTab.click();n.at0.click();n.wholePush.click();assert.equal(starts,0);
  await n.pushPlay.onclick();assert.equal(starts,2);
  const [main,envelope]=ctx.gains;
  const peaks=()=>envelope.events.filter((_,i)=>!(i%2)).slice(0,12);
  assert.equal(peaks().length,12);assert.ok(peaks()[11][0]>5*peaks()[0][0]);
  assert.ok(Math.abs(peaks()[1][1]-peaks()[0][1]-.3)<1e-6);
  ctx.currentTime=3.62;advance(1);assert.equal(envelope.events[24][0],peaks()[0][0]);
  assert.match(n.pushPosition.textContent,/^1 .*12/);
  ctx.currentTime=3.94;advance(1);assert.match(n.pushPosition.textContent,/2 .*12/);
  n.halfPush.click();assert.equal(starts,2);
  assert.ok(peaks()[0][0]<.05);
  assert.ok(Math.abs(peaks()[1][1]-peaks()[0][1]-.15)<1e-6);
  n.at180.click();assert.equal(main.events.at(-1)[0],0);
  assert.match(n.pushStatus.textContent,/motfas/);
  n.pushOnlyA.click();assert.ok(main.events.at(-1)[0]>0);
  n.phaseGain.value='0';n.phaseGain.oninput();assert.equal(main.events.at(-1)[0],0);
  n.steadyPush.click();assert.equal(envelope.events.at(-1)[0],1);
  n.spacing.value='100';n.spacing.oninput();assert.equal(n.pushPlay['aria-pressed'],'true');
  n.gateTab.click();assert.equal(n.pushPlay['aria-pressed'],'false');
  n.phaseTab.click();n.phaseGain.value='40';n.at0.click();await n.phaseSound.onclick();
  assert.equal(n.pushPlay['aria-pressed'],'false');
  n.wholePush.click();assert.equal(n.pushPlay['aria-pressed'],'true');
  hide();assert.equal(n.pushPlay['aria-pressed'],'false');assert.equal(n.pushPosition.textContent,'');
});
test('02 opens a variable-width B at the selected frequency via all three routes',()=>{
  for(const id of ['toShape','next07','studioTab']){
    const n=harness(true).nodes;
    n.freq.value='330';n.freq.onchange();n[id].click();
    assert.equal(n.hz03.textContent,'330 Hz');assert.equal(n.width03.disabled,false);
    const original=n.original.d,square=n.edited.d;
    assert.equal(n.v2.textContent,'0 %');
    n.width03.value='25';n.width03.oninput();
    assert.equal(n.duty.textContent,'25 %');assert.notEqual(n.edited.d,square);
    assert.equal(n.original.d,original);assert.equal(n.v2.textContent,'71 %');
    assert.equal(n.gateWidth.value,25);
    n.verify03.click();assert.match(n.hint03.textContent,/Sinus/);
  }
});
test('saved 02 frequency reopens with width control, high partials survive saving, reload and 07',()=>{
  const storage={},n=harness(true,storage).nodes;
  n.freq.value='110';n.freq.onchange();n.saveBlock.click();n.toShape.click();
  n.sine.click();n.source.value='0';n.source.onchange();assert.equal(n.width03.disabled,false);
  n.width03.value='30';n.width03.oninput();
  const before=n.edited.d;
  n.part16.value='65';n.part16.oninput();
  assert.notEqual(n.edited.d,before);assert.equal(n.bar16.style.height,'65%');
  assert.equal(n.hzPart16.textContent.replace(/\s/g,''),'1760Hz');n.save03.click();
  const copy=harness('studio',storage).nodes;
  copy.library03.children[0].onclick();assert.equal(copy.v16.textContent,'65 %');
  assert.equal(copy.duty.textContent,'30 %');assert.equal(copy.edited.d,n.edited.d);
  copy.send07.click();copy.write07.click();
  assert.equal(JSON.parse(storage['operative-loop.songs.07'])[0].tracks[0].patch.partials[14],65);
});
test('live width and harmonic 16 change the periodic wave without restarting playback',async()=>{
  const waves=[],notes=[];let ctx,flush;
  class Context {
    currentTime=0;state='running';constructor(){ctx=this}
    createPeriodicWave(re){waves.push(re);return {}}
    createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){}},connect(){}}}
    createOscillator(){return {frequency:{},setPeriodicWave(){},connect(){},start(){notes.push(this.frequency.value)},stop(){}}}
  }
  const {nodes:n,hide}=harness(true,{},Context,{request(fn){flush=fn;return 1}});
  n.freq.value='220';n.freq.onchange();n.toShape.click();await n.play03.onclick();
  assert.ok(Math.abs(waves.at(-1)[2])<1e-8);
  n.width03.value='25';n.width03.oninput();assert.ok(waves.at(-1)[2]>.1);
  n.part16.value='70';n.part16.oninput();ctx.currentTime=.1;flush();
  assert.ok(Math.abs(waves.at(-1)[16]/waves.at(-1)[1]-.7)<1e-6);
  assert.deepEqual(notes,[220,220]);hide();
});
test('the guided route carries a pulse, waveform, bits, memory, circuit, song and recording from 01 to 09',()=>{
 const {nodes:n,advance}=harness();
 const next=()=>n.next07.click();
 n.speed.value='4';n.wire.click();n.run.click();advance(4);next();
 assert.equal(n.freq.value,'2');
 n.freq.value='330';n.freq.onchange();next();assert.equal(n.hz03.textContent,'330 Hz');
 n.width03.value='25';n.width03.oninput();next();assert.match(n.fromJ.textContent,/330 Hz/);
 n.at90.click();next();assert.equal(n.probeDegrees.textContent,'90°');
 n.useXOR.click();const row=n.mask05.children.slice(-8).map(c=>c.textContent).join('');
 next();assert.equal(n.aValue.textContent+n.bValue.textContent,row.slice(0,2));
 n.put10.click();next();assert.match(n.seed06.textContent,/1$/);
 assert.equal(n.pastGrid.children.slice(1,9).map(c=>c.textContent).join(''),row);
 next();assert.equal(n.buildGrid.children.slice(1,9).map(c=>c.textContent).join(''),row);
 assert.equal(n.buildGrid.children.slice(10,18).map(c=>c.textContent).join(''),'1'+row.slice(0,7));
 for(const [id,v] of [['slotP','OR'],['slotQ','NAND'],['slotY','AND']]){n[id].value=v;n[id].onchange()}
 n.verify06.click();next();
 assert.equal(n.op07.value,'chip');assert.match(n.instrumentTitle.textContent,/330 Hz/);
 const hits=n.ribbonJ.children.map(c=>c.textContent).join('');next();
 assert.equal(n.grid08.children.slice(24,32).map(c=>c.textContent).join(''),hits);
 n.step08.click();next();assert.equal(n.pos09.textContent,'1 / 1');
 n.backJ.click();assert.equal(n.pos08.textContent,'1 / 1');
});
test('08 and 09 scan in stereo, compare the shifted reference and cancel on exit',async()=>{
 const starts=[];let stops=0;
 class Context{
   state='running';currentTime=1;sampleRate=24000;
   createBuffer(n,len){const ch=Array.from({length:n},()=>new Float32Array(len));return {ch,getChannelData:i=>ch[i]}}
   createGain(){return {gain:{setTargetAtTime(){}},connect(){}}}
   createBufferSource(){return {connect(){},start(t){starts.push({t,data:this.buffer.ch})},stop(){stops++}}}
 }
 const {nodes:n,hide}=harness(false,{},Context);
 n.spaceTab.click();n.step08.click();assert.equal(starts.length,0);
 await n.scan08.onclick();assert.equal(starts.length,1);assert.equal(starts[0].data.length,2);
 n.clear08.click();await n.scan08.onclick();assert.match(n.earStatus08.textContent,/tystnad/);
 n.three08.click();await n.ear08.onclick();assert.equal(starts.length,2);
 n.step08.click();await new Promise(r=>setImmediate(r));assert.equal(starts.length,3);
 n.emergeTab.click();assert.equal(n.ear08['aria-pressed'],'false');
 n.case2.click();await n.scan09.onclick();assert.notDeepEqual(starts[3].data,starts[4].data);
 n.right09.click();n.down09.click();await n.scan09.onclick();
 assert.deepEqual(starts[5].data,starts[6].data);assert.ok(starts[6].t>starts[5].t);
 hide();assert.equal(stops,7);assert.equal(n.scan09['aria-pressed'],'false');
});
test('a late audio resume cannot play a field after navigation',async()=>{
 let resume,voices=0;
 class Context{
   state='suspended';
   resume(){return new Promise(done=>{resume=()=>{this.state='running';done()}})}
   createBufferSource(){voices++}
 }
 const n=harness(false,{},Context).nodes;
 n.spaceTab.click();const pending=n.scan08.onclick();n.clockTab.click();resume();await pending;
 assert.equal(voices,0);
});
test('constant gate rows stay visible, memory can start at 1 and the drum import can be undone',()=>{
 const n=harness().nodes;n.gateTab.click();n.makeProbe.click();n.useXOR.click();
 n.next07.click();n.next07.click();assert.equal(n.flatJ.hidden,false);
 assert.equal(n.seed06.textContent,'Minne före start · 1');
 n.pastCheck.click();assert.match(n.pastRound.textContent,/2 \/ 2/);
 n.seed06.click();n.pastGrid.children[19].click();n.pastCheck.click();assert.match(n.pastRound.textContent,/klara/);
 n.pastCheck.click();n.next07.click();assert.equal(n.op07.value,'XOR');
 assert.equal(n.undoJ.hidden,false);n.undoJ.click();assert.equal(n.op07.value,'A');
});
test('09 plays at 1 Hz, changes speed in place, resumes and loops the exact detected interval',()=>{
 const {nodes:n,advance,delay}=harness();
 n.emergeTab.click();n.run09.click();assert.equal(delay(),1000);
 advance(3);n.speedTone.value='2000';n.speedTone.onchange();assert.equal(delay(),2000);
 assert.equal(n.now09.textContent,'t = 3');advance(1);n.run09.click();advance(3);
 assert.equal(n.now09.textContent,'t = 4');n.run09.click();advance(1);
 assert.equal(n.now09.textContent,'t = 5');
 n.loopTone.click();assert.equal(n.now09.textContent,'t = 2');advance(3);
 assert.equal(n.now09.textContent,'t = 5');advance(1);assert.equal(n.now09.textContent,'t = 2');
 n.run09.click();n.case4.click();assert.equal(n.loopTone.disabled,true);
});
test('09 mapping belongs to the detected class, survives reload and saves the measured frame into 03',()=>{
 const storage={},n=harness(false,storage).nodes;
 n.emergeTab.click();assert.match(n.returnTone.textContent,/Klang · 2/);
 n.toneBins.value='columns';n.toneBins.onchange();assert.match(n.returnTone.textContent,/inte/);
 n.toneRoot.value='308';n.toneRoot.oninput();n.scaleTone2.value='80';n.scaleTone2.oninput();
 n.case0.click();assert.equal(n.toneRoot.value,165);
 const m=harness(false,storage).nodes;m.emergeTab.click();
 assert.equal(m.toneRoot.value,308);assert.equal(m.toneBins.value,'columns');assert.equal(m.scaleTone2.value,80);
 m.sendTone.click();m.studioTab.click();m.library03.children[0].click();assert.equal(m.hz03.textContent,'308 Hz');
 assert.equal(m.v4.textContent.replace(' ',''),m.tonePct3.textContent);
 m.emergeTab.click();m.case3.click();assert.equal(m.sendTone.disabled,true);
});
test('09 plays a sustained tone at the selected step duration and cancels it when paused',async()=>{
 const starts=[];let stops=0;
 class Context{
   state='running';currentTime=1;sampleRate=24000;
   createBuffer(n,len){const ch=Array.from({length:n},()=>new Float32Array(len));return {ch,getChannelData:i=>ch[i]}}
   createGain(){return {gain:{setTargetAtTime(){}},connect(){}}}
   createBufferSource(){return {connect(){},start(){starts.push(this.buffer.ch[0])},stop(){stops++}}}
 }
 const {nodes:n}=harness(false,{},Context);n.emergeTab.click();n.playTone.click();
 await new Promise(r=>setImmediate(r));assert.equal(starts[0].length,24000);
 assert.ok(starts[0].some(v=>v!==0));n.speedTone.value='500';n.speedTone.onchange();
 await new Promise(r=>setImmediate(r));assert.equal(starts[1].length,12000);
 n.playTone.click();assert.equal(stops,2);assert.equal(n.run09.textContent,'Fortsätt');
});
test('09 compares two rendered timbres, changes mapping and stops a pending comparison',async()=>{
 const notes=[];
 class Context{
   state='running';currentTime=1;sampleRate=24000;
   createBuffer(n,len){const ch=Array.from({length:n},()=>new Float32Array(len));return {ch,getChannelData:i=>ch[i]}}
   createGain(){return {gain:{setTargetAtTime(){}},connect(){}}}
   createBufferSource(){return {connect(){},start(){notes.push(this)},stop(){}}}
 }
 const n=harness(false,{},Context).nodes;n.emergeTab.click();
 await n.pairTone.onclick();assert.deepEqual(notes[0].buffer.ch,notes[1].buffer.ch);
 notes[0].onended();notes[1].onended();assert.match(n.pairFeedback.textContent,/Olika bilder, samma klang/);
 n.toneBins.value='columns';n.toneBins.onchange();await n.pairTone.onclick();
 assert.notDeepEqual(notes[2].buffer.ch,notes[3].buffer.ch);
 n.pairTone.click();notes[3].onended();assert.equal(n.pairFeedback.textContent,'');
});
test('02 applies level compensation on start, live tuning, master edits and transfer to 03',async()=>{
  const targets=[];
  class Context {
    currentTime=1;state='running';resume(){}
    createPeriodicWave(){return {}}
    createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(v,t,tau){targets.push({v,tau})}},connect(){}}}
    createOscillator(){return {frequency:{setValueAtTime(){}},connect:g=>g,setPeriodicWave(){},start(){},stop(){}}}
  }
  const {nodes:n,hide}=harness(true,{},Context);
  n.volume.value='25';n.vol03.value='40';await n.listen.onclick();
  const low=targets.at(-1).v;
  n.freq.value='880';n.freq.onchange();const high=targets.at(-1).v;
  assert.ok(high<low*.35);assert.match(n.trim02.textContent,/−9/);
  n.volume.value='0';n.volume.oninput();assert.equal(targets.at(-1).v,0);
  n.volume.value='25';n.volume.oninput();assert.equal(targets.at(-1).v,high);
  n.half.click();assert.ok(targets.at(-1).v>high);
  n.twice.click();await n.listen.onclick();await n.listen.onclick();
  assert.equal(targets.at(-1).v,high);
  await n.toShape.onclick();assert.ok(targets.at(-1).v>0&&targets.at(-1).v<=high);
  hide();
});
test('03 skew, Fourier sum, live edits and reload share the same loop',()=>{
 const store={},n=harness('studio',store).nodes;
 n.sine.click();assert.equal(n.width03.disabled,false);
 assert.equal(n.v2.textContent,'0 %');
 const initial=n.edited.d;
 n.width03.value='25';n.width03.oninput();
 assert.notEqual(n.v2.textContent,'0 %');assert.notEqual(n.edited.d,initial);
 const skew=n.edited.d;
 n.sumCount03.value='1';n.sumCount03.oninput();const first=n.sumPath03.d;
 n.sumCount03.value='16';n.sumCount03.oninput();assert.notEqual(n.sumPath03.d,first);
 assert.equal(n.sumPath03.d,n.fullPath03.d);
 n.part2.value='80';n.part2.oninput();assert.notEqual(n.edited.d,skew);
 assert.equal(n.sumPath03.d,n.fullPath03.d);
 n.save03.click();const copy=harness('studio',store).nodes;
 copy.library03.children[0].onclick();assert.equal(copy.edited.d,n.edited.d);
 copy.clearMix.click();assert.equal(copy.edited.d,skew);
 copy.center03.click();assert.equal(copy.edited.d,initial);
});
test('a skewed sine does not qualify as a pure sine in 04',()=>{
 const n=harness('studio').nodes;
 n.sine.click();n.width03.value='25';n.width03.oninput();n.shapeNext.click();
 n.at0.click();n.phaseCheck.click();assert.match(n.phaseTip.textContent,/ren sinus/);
});
test('slow clock partials can exceed the fundamental without clipping the bars',()=>{
 const n=harness(true).nodes;
 n.freq.value='2';n.freq.onchange();n.toShape.click();n.revert.click();
 n.width03.value='10';n.width03.oninput();
 assert.ok(Number(n.part9.value)>100&&Number(n.part9.max)>=Number(n.part9.value));
 assert.ok(parseFloat(n.bar9.style.height)<=100);
});
test('dragging width crossfades only muted slots, coalesces peaks and cancels pending edits',async()=>{
 let ctx,next,created=0;
 const slots=[],frames={request(fn){next=fn;return 42},cancel(id){if(id===42)next=null}};
 class Context{
  state='running';currentTime=1;
  constructor(){ctx=this}
  createPeriodicWave(r){created++;return r}
  createGain(){
   const events=[];
   return {connect(){},gain:{events,setTargetAtTime(){},setValueAtTime(v,t){events.push([v,t])},linearRampToValueAtTime(v,t){events.push([v,t])}}};
  }
  createOscillator(){
   const osc={frequency:{},connect(g){this.level=g.gain},setPeriodicWave(w){
    if(this.startTime!=null){
     const last=this.level.events.at(-1);
     assert.ok(last?last[0]===0&&last[1]<=ctx.currentTime:this.level.value===0);
    }
    this.wave=w;
   },start(t){this.startTime=t},stop(t){this.stopTime=t}};
   slots.push(osc);return osc;
  }
 }
 const {nodes:n,hide}=harness('studio',{},Context,frames);
 n.pulse.click();await n.play03.onclick();
 assert.equal(slots.length,2);assert.equal(slots[0].startTime,slots[1].startTime);
 ctx.currentTime=1.1;
 for(let i=10;i<=90;i++){n.width03.value=String(i);n.width03.oninput()}
 assert.equal(created,2);
 const [down,up]=slots.map(o=>o.level.events);
 assert.deepEqual(down.map(e=>e[0]),[1,0]);assert.deepEqual(up.map(e=>e[0]),[0,1]);
 assert.equal(down[1][1],up[1][1]);assert.ok(down[1][1]-down[0][1]>.009);
 ctx.currentTime=1.14;next();
 assert.equal(created,3);assert.ok(slots[0].wave[2]<0);
 n.part2.value='80';n.part2.oninput();hide();
 assert.equal(next,null);assert.ok(slots.every(o=>o.stopTime>ctx.currentTime));
});
function phaseReturnHarness(){
 let ctx;const notes=[],levels=[];
 class Context{
  state='running';currentTime=1;constructor(){ctx=this}resume(){this.state='running'}
  createGain(){return {connect(){},gain:{setTargetAtTime(v){levels.push(v)},setValueAtTime(){},linearRampToValueAtTime(){}}}}
  createPeriodicWave(){return {}}
  createOscillator(){return {frequency:{},connect(){},setPeriodicWave(){},start(){notes.push(this.frequency.value)},stop(){}}}
 }
 const h=harness(false,{},Context);
 h.nodes.phaseGain.value='35';h.nodes.vol03.value='30';
 return {...h,notes,levels,context:()=>ctx};
}
test('04 returns to playing after 03 via tabs or guided route, respects pause and hide',async()=>{
 for(const route of ['phaseTab','next07']){
  const {nodes:n,notes,levels,hide,show}=phaseReturnHarness();
  n.phaseTab.click();n.at90.click();await n.phaseSound.onclick();
  n.backJ.click();assert.equal(n.phaseSound['aria-pressed'],'false');
  await n[route].onclick();assert.equal(n.phaseSound['aria-pressed'],'true');
  assert.equal(n.deg05.textContent,'90°');assert.ok(levels.at(-1)>0);
  await n.phaseSound.onclick();n.studioTab.click();await n[route].onclick();
  assert.equal(n.phaseSound['aria-pressed'],'false');
  await n.phaseSound.onclick();n.studioTab.click();hide();show();await n[route].onclick();
  assert.equal(notes.length,6);assert.equal(n.phaseSound['aria-pressed'],'false');
 }
});
test('03 live preview carries into 04 with original period, cancellation and source switching',async()=>{
 const {nodes:n,notes,levels}=phaseReturnHarness();
 n.labTab.click();n.freq.value='2';n.freq.onchange();n.toShape.click();n.sine.click();
 await n.play03.onclick();await n.phaseTab.onclick();
 assert.equal(n.phaseSound['aria-pressed'],'true');assert.equal(notes.at(-1),220);
 assert.match(n.phaseWarning.textContent,/220 Hz/);
 n.at180.click();assert.equal(n.lag05.textContent,'250 ms');assert.equal(levels.at(-1),0);
 n.hearA.click();assert.ok(levels.at(-1)>0);
 await n.monitor04.onclick();assert.equal(notes.at(-1),2);
 n.src05.value='0';await n.src05.onchange();assert.equal(notes.at(-1),220);
 assert.equal(n.phaseSound['aria-pressed'],'true');
});
test('no automatic audio after muting or pausing in 03',async()=>{
 const {nodes:n}=phaseReturnHarness();
 n.phaseTab.click();await n.phaseSound.onclick();n.studioTab.click();
 await n.play03.onclick();await n.play03.onclick();await n.shapeNext.onclick();
 assert.equal(n.phaseSound['aria-pressed'],'false');
 await n.phaseSound.onclick();n.studioTab.click();n.vol03.value='0';n.vol03.oninput();
 await n.phaseTab.onclick();assert.equal(n.phaseSound['aria-pressed'],'false');
});
test('04 restarts an interrupted context in one tap and drops a pending return after navigation',async()=>{
 const {nodes:n,context,notes}=phaseReturnHarness();
 n.phaseTab.click();await n.phaseSound.onclick();context().state='interrupted';
 await n.phaseSound.onclick();assert.equal(context().state,'running');assert.equal(notes.length,4);
 n.studioTab.click();context().state='interrupted';const pending=n.phaseTab.onclick();
 n.clockTab.click();await pending;
 assert.equal(notes.length,4);assert.equal(n.phaseSound['aria-pressed'],'false');
});
test('04 keeps an explicit original-pitch choice on a tab round trip',async()=>{
 const {nodes:n,notes}=phaseReturnHarness();
 n.labTab.click();n.freq.value='2';n.freq.onchange();n.toShape.click();n.sine.click();
 await n.shapeNext.onclick();await n.monitor04.onclick();await n.phaseSound.onclick();
 n.studioTab.click();await n.phaseTab.onclick();assert.equal(notes.at(-1),2);
});
test('2.0 silent route compares the same grid through two projections, solves XOR and follows motion',()=>{
 const n=harness().nodes;n.atlasTab.click();
 assert.equal(n.atlas.hidden,false);assert.equal(n.clock.hidden,true);
 n.try20.click();n.bins20.value='neighbors';n.bins20.onchange();n.pin20.click();n.step20.click();
 assert.match(n.diff20.textContent,/olika fält · samma ljud/);
 n.try20.click();n.xor20.click();n.try20.click();
 assert.equal(n.pitch20.textContent,'Tyst');assert.equal(n.export03.disabled,true);
 n.try20.click();assert.match(n.hit20.textContent,/Förflyttning · 4/);
 const field=n.live20.d;
 n.export08.click();assert.equal(n.space08.hidden,false);
 n.atlasTab.click();n.take20.click();assert.equal(n.live20.d,field);
 n.export09.click();assert.equal(n.emerge09.hidden,false);assert.match(n.info09.textContent,/2.0/);
});
test('2.0 restores a real recipe, samples all chapter sources and transfers a tone',()=>{
 const store={},n=harness(false,store).nodes;n.atlasTab.click();
 n.or20.click();n.root20.value='333';n.root20.oninput();n.save20.click();
 const copy=harness(false,store).nodes;copy.atlasTab.click();copy.restore20.click();
 assert.equal(copy.hz20.textContent,'333 Hz');assert.equal(copy.or20['aria-pressed'],'true');
 copy.export03.click();assert.equal(copy.hz03.textContent,'333 Hz');
 copy.atlasTab.click();
 for(const id of ['studio','lab','phase','clock','memory','past','bridge','compose','build','space','emerge']){
  copy.from20.value=id;copy.take20.click();
  assert.ok(copy.grid20['aria-label'].includes('t = 0'));
  if(id==='build')assert.match(copy.feedback20.textContent,/06/);
 }
});
test('2.0 uses one mono PCM loop, aligns the cursor and stops on hide',async()=>{
 let ctx,tick,stop=0,samples;
 class C{
  state='running';currentTime=1;constructor(){ctx=this}
  createBuffer(c,n,r){assert.deepEqual([c,n,r],[1,72000,12000]);samples=new Float32Array(n);return {getChannelData(){return samples}}}
  createBufferSource(){return {connect(){},start(t,offset){assert.equal(offset,0)},stop(){stop++}}}
  createGain(){return {connect(){},gain:{setTargetAtTime(){}}}}
 }
 const {nodes:n,hide}=harness(false,{},C,{request(fn){tick=fn;return 7},cancel(){tick=null}});
 n.atlasTab.click();await n.play20.onclick();assert.ok(samples.some(x=>x>0));
 ctx.currentTime=1.41;tick();assert.equal(n.seek20.value,1);
 hide();assert.equal(stop,1);assert.equal(tick,null);
});
test('live spectrogram for 03 and 04 reads a parallel signal and detaches on chapter change',async()=>{
 let pulls=0,stops=0;
 class C{
  state='running';currentTime=1;sampleRate=48000;
  createAnalyser(){return {frequencyBinCount:1024,getFloatFrequencyData(b){pulls++;b.fill(-55)}}}
  createPeriodicWave(){return {}}
  createGain(){return {connect(){},disconnect(){stops++},gain:{setTargetAtTime(){}}}}
  createOscillator(){return {frequency:{},connect(){},setPeriodicWave(){},start(){},stop(){}}}
 }
 const n=harness('studio',{},C).nodes;
 for(const id of ['03','04']){
  n['scope'+id].open=true;
  n['liveMap'+id].getContext=()=>({fillRect(){},drawImage(){}});
 }
 await n.play03.onclick();assert.equal(pulls,1);
 await n.shapeNext.onclick();assert.equal(stops,1);assert.equal(pulls,2);
 n.clockTab.click();assert.equal(stops,2);
});
test('2.0 transfers detection frames and sound mapping to 09 without changing its saved rules',()=>{
 const storage={},n=harness(false,storage).nodes;
 n.atlasTab.click();n.bins20.value='neighbors';n.bins20.onchange();
 n.root20.value='304';n.root20.oninput();n.export09.click();
 assert.equal(n.toneBins.value,'neighbors');assert.equal(+n.toneRoot.value,304);
 assert.match(n.returnTone.textContent,/Klang · 1/);
 n.toneRoot.value='310';n.toneRoot.oninput();
 assert.equal(storage['operative-loop.mapping.09'],undefined);
});
test('2.0 raster contains spectral bands and dark silence using the playback samples',()=>{
 const n=harness().nodes;let rgba;
 n.heat20.width=96;n.heat20.height=90;
 n.heat20.getContext=()=>({createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(img){rgba=img.data}});
 n.atlasTab.click();n.or20.click();n.reset20.click();
 const brightest=x=>Math.max(...Array.from({length:90},(_,j)=>rgba[(96*j+x)*4+1]));
 assert.ok(brightest(1)>120&&brightest(90)>120);
 n.raster20.getBoundingClientRect=()=>({left:0,top:0,width:96,height:90});
 n.raster20.onclick({clientX:7,clientY:63});
 assert.equal(n.seek20.value,1);assert.match(n.measure20.textContent,/211 Hz .* dB/);
 n.xor20.click();assert.ok(brightest(1)>120&&brightest(90)<25);
});
