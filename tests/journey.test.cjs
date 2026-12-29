const {test}=require('node:test');
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const src=html.split('<script id="engine">')[1].split('</script>')[0];
const {gridScore,gridPCM,kit07,random09,shift09}=Function(src+';return {gridScore,gridPCM,kit07,random09,shift09}')();
test('a row is an eight-step rhythm, columns pan and higher cells raise pitch',()=>{
 const f='1'+'0'.repeat(62)+'1',notes=gridScore(f);
 assert.deepEqual(notes.map(n=>n.col),[0,7]);assert.ok(notes[0].hz>notes[1].hz);
 assert.ok(notes[0].pan<0&&notes[1].pan>0);
 const source='0'.repeat(24)+'00111000'+'0'.repeat(32);
 assert.deepEqual(gridScore(source).map(n=>n.col),[2,3,4]);
});
test('a translation changes sound until aligned, and empty fields are silent',()=>{
 const f=random09(3210),b=shift09(f,1,1);
 const play=s=>gridPCM(s,kit07().tracks[1].patch,24000,.06);
 const a=play(f),other=play(b);
 assert.notDeepEqual(a,other);
 assert.deepEqual(a,play(shift09(b,-1,-1)));
 assert.ok(play('0'.repeat(64)).every(ch=>ch.every(x=>x===0)));
 assert.ok(play('1'.repeat(64)).every(ch=>ch.some(x=>x!==0)&&ch.every(x=>Math.abs(x)<1)));
});
