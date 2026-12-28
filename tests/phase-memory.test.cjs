const {test}=require('node:test');
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const src=html.split('<script id="engine">')[1].split('</script>')[0];
const {interfere,probe,memStart,memTick,memWrite,connectMem,spectrum,patchFor,recipe,sampleShape}=Function(src+';return {interfere,probe,memStart,memTick,memWrite,connectMem,spectrum,patchFor,recipe,sampleShape}')();
const sine=spectrum({...patchFor(recipe(220)),form:'sine'});
test('sine doubles, traces a circle and cancels while XOR goes high',()=>{
  for(const deg of [0,90,180,270,360]){
    const {b,sum}=interfere(sine,deg);
    const rows=probe(sine,b);
    for(let i=0;i<32;i++){
      const x=i/32,v=sampleShape(sine,x),u=sampleShape(b,x);
      assert.ok(Math.abs(sampleShape(sum,x)-v-u)<1e-10);
      if(deg===90)assert.ok(Math.abs(v*v+u*u-1)<1e-10);
      if(deg===180)assert.ok(Math.abs(v+u)<1e-10);
      if(!deg)assert.ok(Math.abs(v-u)<1e-10);
    }
    if(deg===180||!deg)assert.ok(rows.every(r=>r.xor===Number(deg===180)));
  }
});
test('a time shift rotates each harmonic and preserves both source and even partials',()=>{
  const w=spectrum({...patchFor(recipe(440)),form:'saw'}),copy=JSON.stringify(w);
  const {b,sum}=interfere(w,180);
  assert.equal(JSON.stringify(w),copy);
  assert.ok(Math.abs(sum.im[2])>.01);
  for(let i=0;i<32;i++)assert.ok(Math.abs(sampleShape(b,i/32)-sampleShape(w,i/32-.5))<1e-9);
});
test('all pairs update simultaneously for eight ticks',()=>{
  for(const pair of ['00','01','10','11']){
    let s=memWrite(connectMem(connectMem(memStart(),0),1),pair);
    for(let i=1;i<=8;i++){
      s=memTick(s);
      const opposite=pair==='00'?'11':'00';
      assert.equal(s.pair,pair[0]===pair[1]&&i%2?opposite:pair);
    }
    assert.equal(s.streak,8);
    assert.equal(s.history.length,9);
  }
});
test('open paths hold the destination, rewiring or writing breaks progress',()=>{
  let s=connectMem(memStart(),0);
  assert.equal(memTick(s).pair,'10');
  s=memTick(connectMem(s,1));
  assert.equal(s.streak,1);
  assert.equal(memWrite(s,'10').streak,0);
  assert.equal(connectMem(s,0).streak,0);
});
test('a damped resonator builds up when pushes align',()=>{
  const pushes=Function(src+';return pushes')();
  const on=pushes(1),off=pushes(.5);
  assert.equal(on.length,12);
  assert.ok(on.every((v,i)=>!i||v>on[i-1]));
  assert.ok(on[11]>off[11]*8);
});
