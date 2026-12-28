const {test}=require('node:test');
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const src=html.split('<script id="engine">')[1].split('</script>')[0];
const {seed08,next08,count08,kit07,mask07}=Function(src+';return {seed08,next08,count08,kit07,mask07}')();
test('a shifted hit row maps to row four in playback order',()=>{
 const s=kit07(),hits=mask07(s,s.tracks[1]);
 assert.equal(hits,'00100010');assert.equal(seed08(hits).slice(24,32),hits);
});
test('simultaneous updates rotate three cells twice and restore the seed',()=>{
 const s=seed08('00111000'),v=next08(s,'3','23',false);
 assert.deepEqual([...v.matchAll(/1/g)].map(m=>m.index),[19,27,35]);
 assert.equal(next08(v,'3','23',false),s);
});
test('all 512 neighborhoods obey the two independent rule masks',()=>{
 for(let i=0;i<512;i++){
  const a=Array(64).fill('0');
  [18,19,20,26,28,34,35,36,27].forEach((j,k)=>a[j]=String((i>>k)&1));
  const n=a.filter(x=>x==='1').length-Number(a[27]);
  assert.equal(count08(a.join(''),27,false),n);
  assert.equal(next08(a.join(''),'014','28',false)[27],String(+((i&256?'28':'014').includes(String(n)))));
 }
});
test('wrapping reads the opposite edges, a closed field reads zero',()=>{
 const s='0'.repeat(63)+'1';
 assert.equal(count08(s,0,true),1);assert.equal(count08(s,0,false),0);
});
