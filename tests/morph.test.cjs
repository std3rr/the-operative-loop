const test=require('node:test'),assert=require('node:assert/strict')
const {registerEyes,hairField,morphAmount}=require('../morph.js')
test('similarity alignment places both eyes, including rotation and crop',()=>{
 const a=[20,40,65,41],b=[100,85,130,80]
 const [u,v,w,z,l,t]=registerEyes(a,b)
 for(const i of [0,2]){
  assert.ok(Math.abs(u*b[i]+w*b[i+1]+l-a[i])<1e-6)
  assert.ok(Math.abs(v*b[i]+z*b[i+1]+t-a[i+1])<1e-6)
 }
 assert.throws(()=>registerEyes(a,[1,1,1,1]))
})
test('independent left and right contour distances, including empty rows',()=>{
 const a=new Uint8Array(64),b=a.slice()
 for(let j=0;j<64;j+=8){a[j+2]=a[j+6]=255;b[j]=b[j+7]=255}
 const r=hairField(a,b,8,8,.5)
 assert.ok(r[0]<r[2]&&r[1]<r[3])
 assert.ok(hairField(a,a.map(()=>0),8,8,.5).every(Number.isFinite))
})
test('manual audition overrides music and releases back to current signal',()=>{
 assert.equal(morphAmount(.4,0),0)
 assert.equal(morphAmount(.4,1),1)
 assert.equal(morphAmount(.4,null),.4)
})
