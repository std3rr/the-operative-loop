const {test}=require('node:test');
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(__dirname+'/../index.html','utf8').split('<script id="engine">')[1].split('</script>')[0];
const {atlasModel,atlasFFT,atlasSymbol,atlasDefaults,atlasSound,atlasValid,shift09}=Function(src+';return {atlasModel,atlasFFT,atlasSymbol,atlasDefaults,atlasSound,atlasValid,shift09}')();
test('a 45 degree delay yields three neighbors and two distinct sound periods',()=>{
 const p=atlasDefaults(),m=atlasModel(p);
 assert.equal(m.y,'00011100');assert.equal(m.hit.period,2);assert.equal(m.gap,2);
 assert.equal(m.frames[2],m.frames[0]);
 const other=atlasModel({...p,bins:'neighbors'});
 assert.deepEqual(other.frames,m.frames);assert.equal(other.gap,1);
 assert.notDeepEqual(atlasSymbol(m.tones[0]),atlasSymbol(m.tones[1]));
 assert.deepEqual(atlasSymbol(other.tones[0]),atlasSymbol(other.tones[1]));
 const x=atlasModel({...p,gate:'xor'});
 assert.equal(x.frames[1],'0'.repeat(64));assert.equal(x.hit,null);
});
test('STFT resolves a known tone, silence and the fundamental of the playable signal',()=>{
 const samples=Float32Array.from({length:512},(_,j)=>Math.sin(2*Math.PI*16*j/512));
 const a=atlasFFT(samples,256);
 assert.equal(a.indexOf(Math.max(...a)),16);assert.ok(Math.abs(a[16])<.1);
 assert.ok(atlasFFT(new Float32Array(512),0).every(x=>x===-84));
 const m=atlasModel(atlasDefaults()),pcm=atlasSound(m);
 assert.equal(pcm.length,72000);assert.ok(pcm.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
 const spec=atlasFFT(pcm,1000);assert.ok(spec[9]>-25);
 for(let i=0;i<16;i++){assert.equal(pcm[i*4500],0);assert.ok(pcm[i*4500+4499]===0)}
});
test('atlas recipes reject malformed data and replay without mutating the source',()=>{
 const p=atlasDefaults(),copy=JSON.parse(JSON.stringify(p));
 assert.ok(atlasValid(copy));
 for(const bad of [{seed:'1'},{gate:'strange'},{angle:-1},{bins:'X'},{patch:null},{birth:'bad'}])assert.ok(!atlasValid({...p,...bad}));
 assert.deepEqual(atlasModel(copy),atlasModel(p));assert.deepEqual(p,copy);
});
