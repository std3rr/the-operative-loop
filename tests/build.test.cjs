const {test}=require('node:test');
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const src=html.split('<script id="engine">')[1].split('</script>')[0];
const {transitions,evaluate06,valid06,add06,rows06}=Function(src+';return {transitions,evaluate06,valid06,add06,rows06}')();
const chip=['OR','NAND','AND'];
test('initial memory and previous bit affect change detection',()=>{
  assert.equal(transitions('00110100',0),'00101110');
  assert.equal(transitions('00110100',1),'10101110');
  assert.equal(transitions('00000000',0),'00000000');
});
test('all candidate circuits scored against the full truth table',()=>{
  const gates=['AND','OR','NAND'];
  for(const p of gates)for(const q of gates)for(const g of gates){
    const c=[p,q,g];
    assert.equal(valid06(c),g==='AND'&&[p,q].sort().join()==='NAND,OR');
  }
  assert.equal(valid06(['XOR','OR','AND']),false);
  assert.equal(rows06(chip).map(t=>t.y).join(''),'0110');
  assert.equal(evaluate06(chip,1,1).q,0);
});
test('half and full adders depend on the built circuit',()=>{
  for(let n=0;n<8;n++){
    const a=n>>2,b=(n>>1)&1,c=n&1;
    const half=add06(chip,['chip','AND'],a,b);
    const full=add06(chip,['chip','AND','OR'],a,b,c);
    assert.equal(2*half.carry+half.sum,a+b);
    assert.equal(2*full.carry+full.sum,a+b+c);
  }
  assert.equal(add06(['OR','OR','AND'],['chip','AND'],1,1).sum,1);
});
test('the two half carries are mutually exclusive',()=>{
  for(let n=0;n<8;n++){
    const row=add06(chip,['chip','AND','chip'],n>>2,(n>>1)&1,n&1);
    assert.equal(row.first.carry*row.second.carry,0);
    assert.equal(row.carry,row.first.carry|row.second.carry);
  }
});
