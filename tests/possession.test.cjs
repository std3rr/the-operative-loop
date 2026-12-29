const test=require('node:test'),assert=require('node:assert/strict')
const {jointRig}=require('../rigs.js')
const {stampLeg,projectDoll,nearestPart}=require('../stage.js')
const {readFace}=require('../tracking.js')
test('stamp plants the selected foot without stretching either segment',()=>{
 const pose=jointRig()(0,Array(8).fill(0))
 const hip=[pose.limbs[0][3][0],.149]
 for(const value of [0,.5,1]){
  const [k,f]=stampLeg(hip,-1,value)
  assert.ok(Math.abs(Math.hypot(k[0]-hip[0],k[1]-hip[1])-.31)<1e-6)
  assert.ok(Math.abs(Math.hypot(k[0]-f[0],k[1]-f[1])-.31)<1e-6)
  if(value===1)assert.ok(f[1]>.74)
 }
 assert.ok(stampLeg(hip,-1,1)[1][1]>stampLeg(hip,-1,0)[1][1]+.15)
})
test('knee selection follows camera rotation and magnification',()=>{
 const pose=jointRig()(0,Array(8).fill(.25))
 const scene=projectDoll(pose,700,400,2,Math.PI/3,6)
 const knee=scene.targets.find(p=>p.part===6)
 assert.equal(nearestPart(scene,knee.x+3,knee.y-3,24),6)
 assert.equal(nearestPart(scene,-1000,0,24),-1)
})
test('face coordinates preserve screen order and reject missing landmarks',()=>{
 const p=Array.from({length:478},()=>({x:.5,y:.5}))
 p[468].x=.62;p[473].x=.38;p[70].x=.72;p[300].x=.28
 p[234].x=.22;p[454].x=.78;p[10].y=.1;p[152].y=.9
 assert.equal(readFace([]),null)
 const data=readFace(p)
 assert.ok(data[0]<data[2]&&data[4]<data[6]);assert.ok(data.every(Number.isFinite))
})
test('worker result drops a lost face and clears the previous mask',()=>{
 const vm=require('node:vm'),fs=require('node:fs')
 const context={style:9,filmReady:true,redraw(){},clearTimeout(){},tr:t=>t,$:()=>({currentTime:0})}
 vm.createContext(context)
 vm.runInContext(fs.readFileSync(require.resolve('../tracking.js'),'utf8')+
  '\nfaceCoords=portraitPoints;hairMask={};applyDetection({points:[]})',context)
 assert.equal(vm.runInContext('faceCoords||hairMask',context),null)
})
