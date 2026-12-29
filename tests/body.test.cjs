const test=require('node:test'),assert=require('node:assert/strict')
const {readBody,articulate,bodyProjection}=require('../body.js')
const demo=require('../dancer.js')
test('the left knee can stamp without stretching bones or changing the other leg',()=>{
 const pose=readBody(demo.joints)
 const zero=Array(8).fill(0)
 const up=articulate(pose,zero,.75,[true,false])
 const down=articulate(pose,zero.map((x,i)=>+(i===6)),.75,[true,false])
 const length=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]))
 assert.ok(up.next[8][1]<down.next[8][1]-.02)
 for(const [a,b] of [[6,7],[7,8]])assert.ok(Math.abs(length(up.next[a],up.next[b])-length(up.rest[a],up.rest[b]))<1e-6)
 assert.deepEqual(up.next[11],down.next[11])
 const hit=bodyProjection(up,720,1280,.75)
 assert.ok(Math.abs(hit.targets.find(p=>p.part===6).x-(360+720*(up.next[7][0]-.375)/.75))<1e-6)
})
test('unseen knees have no hit target',()=>{
 const joints=demo.joints.map(a=>a.slice())
 joints[26][3]=.1
 const rig=articulate(readBody(joints),[0,0,0,0,0,0,.8,.8],.75,[true,true])
 assert.ok(!bodyProjection(rig,720,720,.75).targets.some(t=>t.part===6))
 assert.deepEqual(rig.next[7],rig.rest[7])
 assert.equal(readBody([]),null)
})

test('a late video result cannot move the body after seeking',()=>{
 const vm=require('node:vm'),fs=require('node:fs')
 const video={currentTime:0}
 const context={style:10,filmReady:true,redraw(){},clearTimeout(){},tr:t=>t,$:()=>video,points:demo.joints}
 vm.createContext(context)
 const read=name=>fs.readFileSync(require.resolve('../'+name),'utf8')
 vm.runInContext(read('body.js')+'\n'+read('tracking.js'),context)
 const detect=()=>vm.runInContext('applyDetection({points,mask:{}});!!observedPose',context)
 assert.ok(detect())
 video.currentTime=1
 assert.equal(detect(),false)
 assert.equal(vm.runInContext('personMask',context),null)
})
