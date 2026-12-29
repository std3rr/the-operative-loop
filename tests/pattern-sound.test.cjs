const {test}=require('node:test');
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const src=html.split('<script id="engine">')[1].split('</script>')[0];
const {seed08,random09,shift09,patternTone,patternDefaults,validMapping,validPatch,patternPCM,record09}=Function(src+';return {seed08,random09,shift09,patternTone,patternDefaults,validMapping,validPatch,patternPCM,record09}')();
test('a shifted returning shape retains its neighbor spectrum, but not its column profile',()=>{
 const frames=record09(random09(3210),'3','23',true,10);
 const cfg={...patternDefaults('move'),pitch:'fixed',bins:'neighbors'};
 const read=t=>patternTone(frames[t],cfg,4,true);
 assert.deepEqual(read(2).patch,read(6).patch);
 assert.deepEqual(read(6).patch,read(10).patch);
 cfg.bins='columns';assert.notDeepEqual(read(2).patch,read(6).patch);
});
test('pitch and harmonics respond independently, with valid blocks even at limits',()=>{
 const f=seed08('00111000'),cfg={...patternDefaults('cycle'),root:220,pitch:'fixed',bins:'columns'};
 const read=()=>patternTone(f,cfg,2,false);
 assert.equal(read().patch.hz,220);
 assert.deepEqual(read().counts,[0,0,1,1,1,0,0,0]);
 cfg.weights[2]=0;assert.equal(read().patch.partials[2],0);
 cfg.pitch='period';assert.equal(read().patch.hz,110);
 cfg.pitch='height';assert.ok(read().patch.hz>patternTone(shift09(f,0,1),cfg,2,true).patch.hz);
 cfg.root=440;cfg.pitch='density';assert.ok(validPatch(patternTone('1'.repeat(64),cfg,1,true).patch));
 assert.ok(validMapping(cfg));cfg.weights[0]=101;assert.ok(!validMapping(cfg));
});
test('synth PCM is bounded, fades and is silent on empty frames',()=>{
 const cfg=patternDefaults('fixed');
 for(const f of ['0'.repeat(64),random09(2019)]){
  const tone=patternTone(f,cfg,1,true);
  const channel=patternPCM(tone,24000,.5)[0];
  assert.equal(channel.length,12000);assert.equal(channel[0],0);
  assert.ok(Math.abs(channel.at(-1))<.001);
  assert.equal(channel.some(v=>v!==0),f.includes('1'));
  assert.ok(channel.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
 }
});
test('the first two shape cycles of seed 3210 yield a shorter sound cycle under neighbor mapping',()=>{
 const {soundReturn,detect09}=Function(src+';return {soundReturn,detect09}')();
 const frames=record09(random09(3210),'3','23',true,32),hit=detect09(frames,true);
 assert.equal(hit.period,4);
 const cfg=patternDefaults('move');
 assert.equal(soundReturn(frames,hit,cfg,true),2);
 assert.equal(soundReturn(frames.slice(0,7),hit,cfg,true),null);
 assert.equal(soundReturn(frames,hit,{...cfg,bins:'columns'},true),0);
});
