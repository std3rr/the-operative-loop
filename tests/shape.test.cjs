const {test}=require('node:test');
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const src=html.split('<script id="engine">')[1].split('</script>')[0];
const {recipe,shapeFor,patchFor,spectrum,sampleShape,validPatch,solved}=Function(src+';return {recipe,shapeFor,patchFor,spectrum,sampleShape,validPatch,solved}')();
test('a legacy pulse opens without mutation or spectral changes',()=>{
  for(const hz of [.5,2,220,880]){
    const old=recipe(hz), p=patchFor(old);
    assert.deepEqual(spectrum(p).re,shapeFor(hz).real);
    assert.deepEqual(old,recipe(hz));
    assert.equal(p.hz,hz);
  }
});
test('all shapes keep their fundamental and repeat after one period',()=>{
  for(const form of ['pulse','sine','triangle','saw','legacy']){
    const p={...patchFor(recipe(440)),form,width:25};
    const w=spectrum(p);
    assert.ok(Math.hypot(w.re[1],w.im[1])>0);
    for(let i=0;i<512;i++){
      const y=sampleShape(w,i/512);
      assert.ok(Math.abs(y)<=1.00001);
      assert.ok(Math.abs(y-sampleShape(w,i/512+1))<1e-8);
    }
    assert.equal(p.hz,440);
  }
});
test('square removes even partials, narrow pulse restores them',()=>{
  const p={...patchFor(recipe(220)),form:'pulse'};
  assert.ok(Math.abs(spectrum(p).re[2])<1e-9);
  p.width=25;
  assert.ok(spectrum(p).re[2]>0);
  assert.ok(solved(0,p));
});
test('a harmonic edit round trips and malformed settings are rejected',()=>{
  const p={...patchFor(recipe(220)),form:'sine'};
  p.partials[1]=50;
  assert.ok(solved(1,p));
  const w=spectrum(p);
  assert.ok(Math.abs(w.re[3]/w.re[1]-.5)<1e-9);
  const copy=JSON.parse(JSON.stringify(p));
  assert.ok(validPatch(copy));
  assert.deepEqual(spectrum(copy),w);
  for(const bad of [{width:0},{hz:NaN},{partials:[200]},{form:'bogus'},{version:4}])
    assert.equal(validPatch({...p,...bad}),false);
});
test('logic bonus computes every sample for all widths and gates',()=>{
  const gateMask=Function(src+';return gateMask')();
  for(let width=10;width<=90;width++){
    for(const gate of ['AND','OR','XOR']){
      const {A,B,Y}=gateMask(width,gate);
      for(let j=0;j<8;j++){
        assert.equal(B[j],A[(j+7)%8]);
        const sum=A[j]+B[j];
        assert.equal(Y[j],Number(gate==='AND'?sum===2:gate==='OR'?sum>=1:sum===1));
      }
    }
  }
  assert.equal(gateMask(50,'XOR').Y.join(''),'10101010');
});
test('old seven-value mixes retain their exact spectrum and add independent controls through 16',()=>{
 const old={...patchFor(recipe(440)),form:'triangle',partials:[null,50,null,null,null,null,0]};
 assert.ok(validPatch(old));const p=patchFor(old);
 assert.equal(p.partials.length,15);assert.deepEqual(spectrum(p),spectrum(old));
 assert.equal(old.partials.length,7);
 for(let k=9;k<=16;k++)p.partials[k-2]=k;
 const w=spectrum(p);
 for(let k=9;k<=16;k++)assert.ok(Math.abs(w.re[k]/w.re[1]-k/100)<1e-8);
 assert.ok(validPatch(p));assert.equal(validPatch({...p,partials:Array(14).fill(null)}),false);
 p.partials[14]=101;assert.equal(validPatch(p),false);
});
test('symmetry bends each preset without changing pitch or old dormant widths',()=>{
 for(const form of ['legacy','pulse','triangle','saw','sine']){
  const p={...patchFor(recipe(220)),form};
  const center=spectrum(p);
  if(form!=='pulse')assert.deepEqual(spectrum(patchFor({...p,width:25})),center);
  const bent={...p,width:25,warp:true};
  const w=spectrum(bent);
  assert.notDeepEqual(w,center);
  assert.deepEqual(spectrum(patchFor(JSON.parse(JSON.stringify(bent)))),w);
  assert.ok(Math.abs(sampleShape(w,.37)-sampleShape(w,1.37))<1e-8);
  assert.deepEqual(spectrum({...bent,width:50}),center);
 }
});
test('DFT reads the two quadratures and synthesis recovers the loop',()=>{
 const analyze=Function(src+';return analyze03')();
 const w=analyze(x=>.7*Math.cos(2*Math.PI*x)-.35*Math.sin(6*Math.PI*x)+.2);
 assert.ok(Math.abs(w.re[1]-.7)<1e-10&&Math.abs(w.im[3]+.35)<1e-10);
 assert.ok(Math.abs(sampleShape(w,.25)-.35)<1e-10);
});
