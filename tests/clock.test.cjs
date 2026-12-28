const {test} = require('node:test');
const assert = require('node:assert/strict');
const html = require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const source = html.split('<script id="engine">')[1].split('</script>')[0];
const {start, change} = Function(source+';return {start,change}')();
const play=(s,...actions)=>actions.reduce(change,s);
const ticks=n=>Array(n).fill('step');

for(const q of [0,1]) {
  test('two full periods from '+q,()=>{
    const s=play(start(q),'wire',...ticks(3));
    assert.equal(s.won,false);
    const t=change(s,'step');
    assert.equal(t.history.join(''),q?'10101':'01010');
    assert.equal(t.won,true);
    assert.equal(t.rises,2);
    assert.equal(s.history.length,4);
  });
}
test('disconnect holds state and interrupts progress',()=>{
  const s=play(start(),'wire','step','wire',...ticks(9));
  assert.equal(s.history.join(''),'11111111');
  assert.equal(s.count,0);
  assert.equal(play(s,'wire',...ticks(3)).won,false);
  assert.deepEqual(change(s,'reset'),start());
});
test('replay, manual input, bonus from opposite phase',()=>{
  const actions=['toggle','wire',...ticks(4)];
  const s=play(start(),...actions);
  assert.deepEqual(s,play(start(),...actions));
  assert.equal(s.history.join(''),'10101');
  assert.equal(change(s,'toggle').count,0);
  assert.equal(play(start(),'wire','step','toggle','step','step','step').won,false);
});
