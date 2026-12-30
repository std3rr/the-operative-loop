const test=require('node:test'),assert=require('node:assert/strict')
const {fitLight,aperture,interior}=require('../hybrid.js')
test('learn spatially different exposure and colour from paired samples',()=>{
 const rows=[]
 for(const x of [-1,-.5,0,.5,1])for(const y of [-.5,0,.5])rows.push([x,y,[x*.3,-.25,.1]])
 const predict=fitLight(rows)
 assert.ok(predict(-1,0)[0]<.86)
 assert.ok(predict(1,0)[0]>1.14)
 assert.ok(Math.abs(predict(0,0)[1]-Math.exp(-.25))<.04)
 assert.deepEqual(fitLight([])(0,0),[1,1,1])
})
test('closed lips, zero strength and a missing contour never import colour',()=>{
 assert.equal(aperture(.01,1),0)
 assert.equal(aperture(.2,0),0)
 assert.equal(aperture(.18,1),1)
 const pixels=new Uint8ClampedArray(128)
 interior({data:pixels},{},{features:{gap:.2}},{},1)
 assert.ok(pixels.every(x=>!x))
})
test('only the mouth interior changes, and reversing column order falls back safely',()=>{
 function image(v){
  const data=new Uint8ClampedArray(96*96*4).fill(v)
  for(let j=3;j<data.length;j+=4)data[j]=255
  return {data,width:96,height:96}
 }
 const src=image(150),dst=image(110)
 for(let y=42;y<=54;y++)for(let x=28;x<69;x++)src.data[4*(96*y+x)]=245
 const line=y=>Array.from({length:11},(_,i)=>[28+4*i,y])
 const shape={unit:48,angle:0,centers:[null,null,[48,48]],features:{gap:.2}}
 const s={...shape,mouth:{top:line(43),bottom:line(53),samples:line(30)}}
 const t={...shape,mouth:{top:line(48),bottom:line(48),samples:line(30)}}
 interior(dst,src,s,t,1)
 assert.ok(dst.data[4*(48*96+48)]>120)
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){
  if(y<42||y>54||x<28||x>68)assert.equal(dst.data[4*(y*96+x)],110)
 }
 t.mouth.top.reverse();t.mouth.bottom.reverse()
 const untouched=image(110)
 interior(untouched,src,s,t,1)
 assert.deepEqual(untouched.data,image(110).data)
})
