const {test}=require('node:test');
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const src=html.split('<script id="engine">')[1].split('</script>')[0];
const {kit07,mask07,valid07,stepTime,voicePlan}=Function(src+';return {kit07,mask07,valid07,stepTime,voicePlan}')();
test('a beat is two eighth notes',()=>{
  assert.equal(stepTime(120)*8,2);
  assert.equal(stepTime(60)*8,4);
});
test('all operators filter the same input rows, including a saved circuit',()=>{
  const song=kit07(),v=song.tracks[0];
  song.a='00110011';song.b='01010101';
  song.chip=['NAND','OR','AND'];
  for(const [gate,expected] of Object.entries({A:'0011',B:'0101',AND:'0001',OR:'0111',NAND:'1110',XOR:'0110',chip:'0110'})){
    v.gate=gate;assert.equal(mask07(song,v),expected.repeat(2));
  }
  v.offset=1;assert.equal(mask07(song,v),'00110011');
});
test('snapshot keeps pitch sweep, decay, patch and circuit and rejects corrupt data',()=>{
  const song=kit07(),v=song.tracks[0];
  song.chip=['OR','NAND','AND'];v.gate='chip';v.patch.partials[1]=35;
  const copy=JSON.parse(JSON.stringify(song));
  assert.ok(valid07(copy));assert.deepEqual(song,copy);
  const plan=voicePlan(copy.tracks[0]);
  assert.ok(plan.start>plan.end&&plan.duration>0);
  assert.equal(valid07({...copy,chip:null}),false);
  assert.equal(valid07({...copy,bpm:-3}),false);
  assert.equal(valid07({...copy,a:'11111x11'}),false);
  copy.tracks[0].patch.width=0;assert.equal(valid07(copy),false);
  assert.equal(v.patch.width,50);
});
