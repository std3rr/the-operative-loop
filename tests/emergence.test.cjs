const {test}=require('node:test');
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const src=html.split('<script id="engine">')[1].split('</script>')[0];
const {random09,shift09,detect09,compare09,record09,seed08}=Function(src+';return {random09,shift09,detect09,compare09,record09,seed08}')();
const run=seed=>record09(random09(seed),'3','23',true,32);
test('a recorded random trajectory returns after a shift and repeats the prediction',()=>{
 const f=run(3210);assert.deepEqual(f,run(3210));
 const m=detect09(f,true);
 assert.deepEqual(m,{kind:'move',from:2,to:6,period:4,dx:1,dy:1,ways:1});
 assert.notEqual(f[2],f[6]);
 for(let i=2;i<=28;i++)assert.equal(shift09(f[i],1,1),f[i+4]);
 assert.equal(detect09(f.slice(0,7),false),null);
});
test('persistence, recurrence, extinction and no match are distinct',()=>{
 assert.equal(detect09(run(5),true).kind,'fixed');
 assert.equal(detect09(run(4),true).kind,'cycle');
 assert.equal(detect09(run(2),true),null);
 assert.equal(detect09(run(1),true),null);
 const f=record09(seed08('00111000'),'3','23',false,2);
 assert.equal(detect09(f,false).period,2);
 assert.equal(detect09(['1'.repeat(64),'1'.repeat(64)],true).kind,'fixed');
});
test('multiple translations remain ambiguous and equal counts alone prove nothing',()=>{
 const stripe='10001000'.repeat(8),a=seed08('00000011'),b=seed08('00000101');
 assert.equal(detect09([stripe,shift09(stripe,1,0)],true).kind,'ambiguous');
 assert.equal(detect09([a,b],true),null);assert.equal(compare09(a,b),2);
});
test('each possible displacement is recovered modulo eight across both seams',()=>{
 const f=random09(841);
 for(let y=-3;y<=4;y++)for(let x=-3;x<=4;x++){
   const moved=shift09(f,x,y),m=detect09([f,moved],true);
   assert.equal(m.dx,x);assert.equal(m.dy,y);
   assert.equal(shift09(moved,-x,-y),f);
 }
});
