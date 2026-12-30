const test=require('node:test'),a=require('node:assert/strict'),B=require('../batch')
test('8 second profile preserves whole takes and shares a short tail',()=>{
 for(const t of [3,6,8,8.01,11.533,16,17,30,90]){
  const list=B.split(t,8)
  a.equal(list[0].start,0)
  list.forEach(({start,end},i)=>{
   a.ok(end-start>=3-1e-6&&end-start<=8+1e-6)
   if(i)a.equal(start,list[i-1].end)
  })
  a.equal(list.at(-1).end,t)
 }
 a.deepEqual(B.split(11.5,8).map(x=>x.end),[8,11.5])
 a.throws(()=>B.split(2,8))
})
test('actual file controls eligibility, image orientation rejects 11.53 seconds',()=>{
 const movie={duration:11.53,width:512,height:682}
 a.equal(B.check(movie,'image_direction'),'long')
 a.equal(B.check(movie,'motion_direction'),'')
 a.equal(B.check({...movie,width:320},'motion_direction'),'size')
 a.equal(B.check({...movie,duration:NaN},'motion_direction'),'duration')
})
test('batch zip round trips a motion clip with its CRC intact',async()=>{
 const {zipEntries,zipBytes}=require('../archive')
 const movie=new Blob(['test motion'])
 const zip=await B.zip([['motion-001.mp4',movie],['manifest.json',new Blob(['{}'])]])
 const [item]=await zipEntries(zip)
 a.equal(item.name,'motion-001.mp4')
 a.equal(new TextDecoder().decode(await zipBytes(zip,item)),'test motion')
})
test('four methods, one common video and distinct MCP input roles',()=>{
 const jobs=B.plan('abc',B.prompt)
 a.deepEqual(jobs.map(x=>x.method),['A','B','C'])
 a.equal(jobs[0].tool,'motion_control')
 a.equal(jobs[1].tool,'omni_ref_video')
 a.notEqual(jobs[1].prompt,jobs[2].prompt)
 a.equal(B.plan('F','test')[0].model,'kling-video-v4_0_flash')
 a.equal(B.check({width:512,height:682,duration:8},'motion_direction',true),'size')
 a.deepEqual(B.dimensions(512,682,true),[720,960])
})
