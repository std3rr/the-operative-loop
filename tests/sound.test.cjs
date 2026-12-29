const {test}=require('node:test');
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const src=html.split('<script id="engine">')[1].split('</script>')[0];
const {tune,metrics,pulseAt,targets,accept,recipe,fromBlock}=Function(src+';return {tune,metrics,pulseAt,targets,accept,recipe,fromBlock}')();
test('clock period is two transitions, rhythm and pitch share a rate',()=>{
  assert.equal(metrics(2).bpm,120);
  assert.equal(metrics(2).period,500);
  assert.equal(metrics(2).ticks,4);
  assert.equal(metrics(440).ticks,880);
  assert.equal(metrics(440).note,'A4');
  assert.equal(metrics(880).note,'A5');
});
test('log tuning reaches all anchors and clamps the edges',()=>{
  assert.equal(tune(-5),.5); assert.equal(tune(1200),880);
  for(const f of [.5,1,2,55,110,220,440,880])
    assert.equal(tune(Math.round(1000*Math.log2(f/.5)/Math.log2(1760))),f);
});
test('same periodic pulse at both ends, bounded and zero mean',()=>{
  let avg=0;
  for(let i=0;i<512;i++){
    const y=pulseAt(i/512);avg+=y;
    assert.ok(Math.abs(y)<=1.00001);
    assert.ok(Math.abs(y-pulseAt(1+i/512))<1e-10);
  }
  assert.ok(Math.abs(avg)<1e-6);
  assert.ok(pulseAt(0)>pulseAt(.5));
});
test('challenges require the right frequency and preserve a recipe',()=>{
  assert.deepEqual(targets,[2,220,440]);
  assert.equal(accept(0,440),0);
  assert.equal(targets.reduce(accept,0),3);
  assert.equal(fromBlock(JSON.parse(JSON.stringify(recipe(440)))),440);
  assert.equal(fromBlock({hz:Infinity}),null);
  assert.equal(fromBlock({...recipe(2),hz:2000}),null);
});
test('slow pulses have audible harmonics, fast ones stay below 15 kHz',()=>{
  const shape=Function(src+';return shapeFor')();
  for(const f of [.5,1,2,8,55,110,220,440,880]){
    const wave=shape(f);
    assert.ok(wave.real.length<=2049);
    assert.ok((wave.real.length-1)*f<=15000);
    assert.ok(wave.real[Math.ceil(120/f)]>0);
    for(const p of [0,.001,.1,.25,.5,.8,.999]){
      const exact=wave.real.reduce((v,w,k)=>v+w*Math.cos(2*Math.PI*k*p),0);
      assert.ok(Math.abs(exact-pulseAt(p,wave))<1e-8);
    }
  }
});
test('frequency playback only cuts level, preserving slow pulses and equalizing weighted energy above 55 Hz',()=>{
  const {shapeFor,pulseTrim,weightedLevel}=Function(src+';return {shapeFor,pulseTrim,weightedLevel}')();
  const ref=weightedLevel(55,shapeFor(55).real);
  for(let i=0;i<=1000;i++){
    const f=tune(i),r=shapeFor(f).real,trim=pulseTrim(f,r);
    assert.ok(trim>0&&trim<=1);
    if(f<50)assert.equal(trim,1);
    if(f>=55)assert.ok(Math.abs(trim*weightedLevel(f,r)-ref)<1e-8);
  }
  assert.ok(pulseTrim(880,shapeFor(880).real)<.35);
});
