const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const read=name=>fs.readFileSync(__dirname+'/../'+name,'utf8')
test('transport stays live across attention, routing, language, easing and preference changes',async ()=>{
 class Element{
  constructor(){
   this.children=[];this.parts={};this.style={setProperty(){}};this.dataset={}
   this.clientWidth=390;this.clientHeight=400;this.value='0'
  }
  append(el){this.children.push(el)}
  replaceChildren(...els){this.children=els}
  get options(){return this.children}
  setAttribute(name,v){this[name]=v}
  querySelector(q){return this.parts[q]??=new Element()}
  getContext(){return {beginPath(){},arc(){},fill(){},lineTo(){},moveTo(){},stroke(){},clearRect(){},fillRect(){},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},fillText(){}}}
 }
 const els={}
 for(const [,id,attrs] of read('studio.html').matchAll(/id="(\w+)"([^>]*)>/g)){
  els[id]=new Element()
  els[id].value=attrs.match(/value="(\d+)"/)?.[1]||0
 }

 let starts=0,stops=0,frame,draws=0
 const param=()=>({setTargetAtTime(v){this.value=v}})
 const audioNode=()=>({gain:param(),threshold:param(),knee:param(),delayTime:param(),frequency:param(),
  start(){starts++},stop(){stops++},connect(){},disconnect(){},getFloatTimeDomainData(x){x.fill(.01)}})
 class Context{
  currentTime=0
  createGain=audioNode;createDynamicsCompressor=audioNode;createDelay(){throw Error("unexpected delay")}
  
  createBufferSource=audioNode;createAnalyser=audioNode
  createBuffer(n,length){return {copyToChannel(){},getChannelData(){return new Float32Array(length)}}}
  resume(){return Promise.resolve()}
 }
 let worker,scan
 class Worker{
  constructor(path){this.path=path;worker=this;if(path==='recognition.js')scan=this}
  postMessage(data){this.last=data;this.length=data.x?.length}
  terminate(){}
 }
 const sandbox={location:{search:"?scene=choreography"},URLSearchParams,Worker,URL,Blob,localStorage:{getItem:k=>sandbox[k],setItem:(k,v)=>sandbox[k]=v},document:{getElementById:id=>els[id],documentElement:{},querySelectorAll:()=>[],addEventListener(){},createElement:()=>new Element()},
  window:{AudioContext:Context,addEventListener(){}},devicePixelRatio:1,Option:Element,clearTimeout,setTimeout,
  requestAnimationFrame:cb=>frame=cb,makeRenderer:()=> (w,h,t,s,m,tint,identity)=>{
   sandbox.pose=m;draws++;assert.ok(m.every(Number.isFinite));assert.equal(tint.length,4);assert.ok([0,1].includes(identity))
  }}
 const run=s=>vm.runInNewContext(s,sandbox)
 run(read('rigs.js')+'\n'+read('retarget.js')+'\n'+read('choreography.js')+'\n'+read('separate.js')+'\n'+read('perception.js')+'\n'+read('recognition.js')+'\n'+read('modulation.js')+'\n'+read('recognition-ui.js')+'\n'+read('motion.js')+'\n'+read('capture.js')+'\n'+read('archive.js')+'\n'+read('embodiment.js')+'\n'+read('footage.js')+'\n'+read('accents.js')+'\n'+read('visual.js')+'\n'+read('morph.js')+'\n'+read('body.js')+'\n'+read('stage.js')+'\n'+read('tracking.js')+'\n'+read('score.js')+'\n'+read('studio.js'))
 assert.ok(els.choreo.open)
 assert.match(els.chCount.textContent,/^[1-9]/)
 els.routeC0.value='even';els.routeC0.onchange()
 assert.match(els.chCount.textContent,/· [1-9]/)
 els.styleSel.onchange({target:{value:'5'}})
 assert.equal(run('labels[2]'),'Kärna|Core')
 els.routes.children[0].children.at(-1).onclick()
 assert.equal(run('motionAmount(.25,0)'),.75)
 assert.equal(run('motionAmount(.25,1)'),.25)
 els.routes.children[0].children.at(-1).onclick()
 els.styleSel.onchange({target:{value:'0'}})
 const realStems=require('../lite.js').liteSeparate(worker.last.x,worker.last.rate)
 worker.onmessage({data:{tracks:realStems}})
 assert.equal(els.tree.children.length,7)
 const {analyze}=require('../recognition.js')
 scan.onmessage({data:analyze(run('sx'),24000)})
 assert.equal(run('found.length'),22)
 assert.ok(run('found.every(h=>Math.abs(h.frame/50-7.5)>.15)'))
 els.move.value='2';els.connect.onclick()
 assert.equal(run('routes[2]'),18)
 els.move.value='3';els.connect.onclick()
 assert.equal(run('routes[3]'),19)
 assert.ok(run('graph[18]!==graph[19]&&graph[18][48]===1'))
 for(const [source,gesture] of [[1,0],[2,1]]){
  els.tree.children[source].children[0].onclick()
  els.pads.children[gesture].onclick()
 }
 assert.deepEqual(Array.from(run('routes.slice(0,2)')),[12,13])
 els.play.onclick()
 run('checkClock()')
 assert.equal(run('playing'),false)
 assert.ok(els.transportHint.textContent.includes('Spela'))
 els.restartAudio.onclick()
 assert.equal(run('playing'),true)
 assert.deepEqual(Array.from(run('routes.slice(0,2)')),[12,13])
 els.play.onclick()
 assert.equal(starts,2);assert.equal(stops,2)
 starts=stops=0
 const positions=[]
 frame();els.play.onclick()
 for(const clock of [.09,.3,.59,1.1,4.3]){
  run('ctx.currentTime='+clock);frame()
  assert.equal(run('pos()'),clock)
  positions.push(sandbox.pose)
 }
 assert.ok(positions.some(m=>Math.abs(m[0]-m[1])>.05))
 assert.equal(els.now0.textContent,'Diskant')
 els.bands.children[0].onclick();frame();assert.equal(els.now0.textContent,'Bas')
 assert.ok(run('pair[0].weights[1]>pair[1].weights[1]'))
 assert.ok(els.chart0.innerHTML.includes('<path'))
 els.freeze.onclick()
 const stored=run('pair[0].weights[1]')
 els.swap.onclick();assert.equal(run('pair[1].weights[1]'),stored)
 els.duration.oninput({target:{value:'34'}});els.curve.onchange({target:{value:'2'}})
 els.routes.children[0].querySelector('input').oninput()
 els.mode.onchange({target:{value:'2'}});els.lang.onclick();els.auto.onclick()
 run('ctx.currentTime=7.5');frame()
 assert.equal(els.why.textContent,'Free focus')
 assert.equal(run('pair[1].weights[1]'),stored)
 els.start.onchange({target:{value:'1'}})
 run('ctx.currentTime=14');frame()
 assert.ok(run('pair[0].ticks===650&&pair[0].weights.every((v,k)=>v===pair[1].weights[k])'))
 els.clear.onclick();frame();assert.equal(run('pair[1].ticks'),0)
 assert.equal(starts,1);assert.equal(stops,0);assert.ok(draws>=4)
 els.tree.children[1].children[0].onclick()
 els.pads.children[0].onclick()
 assert.equal(run('routes[0]'),12)
 const leaf=els.tree.children[3].children[0]
 leaf.setPointerCapture=()=>{}
 sandbox.document.body={classList:{add(){},remove(){}}}
 const pad=els.pads.children[1]
 pad.classList={add(){},remove(){}}
 sandbox.document.elementFromPoint=()=>({closest:()=>pad})
 const e={button:0,currentTarget:leaf,pointerId:1,clientX:0,clientY:20}
 leaf.onpointerdown(e)
 const render=frame
 leaf.onpointermove({...e,clientY:210})
 leaf.onpointerup({...e,type:'pointerup'})
 frame=render
 assert.equal(run('routes[1]'),14)
 els.focus0.value='15';els.focus0.onchange();frame()
 assert.equal(els.now0.textContent,'Bass line')
 els.tree.children[2].children[1].onclick()
 assert.equal(run('monitor'),13)
 assert.equal(run('pos()'),2)
 els.from.oninput({target:{value:'3'}});els.from.onchange()
 els.to.oninput({target:{value:'5'}});els.to.onchange()
 run('ctx.currentTime+=2.5');frame()
 assert.equal(run('pos()'),3.5)
 els.mix.onclick()
 assert.equal(run('monitor'),0)
 assert.equal(run('pos()'),3.5)
 els.play.onclick();assert.equal(stops,starts);assert.equal(run('node'),null)
 const previous=worker
 sandbox.navigator={userAgent:'Mozilla/5.0 (iPhone)',platform:'iPhone',maxTouchPoints:5}
 run('modelUI();runNeural()')
 assert.equal(els.desktopModel.hidden,true);assert.equal(els.method.value,'lite')
 assert.equal(worker,previous)
 assert.equal(run('modelJob'),null)
 els.method.value='fast';els.method.onchange()
 assert.equal(worker.path,'separate.js')
 worker.onmessage({data:{tracks:Array.from({length:6},()=>new Int16Array(288000))}})
 assert.equal(run('activeMethod'),'fast')
 els.method.value='lite';els.method.onchange()
 assert.ok(worker.path.startsWith('lite.js'))
 worker.onerror()
 assert.equal(worker.path,'separate.js')
 worker.onmessage({data:{tracks:Array.from({length:6},()=>new Int16Array(288000))}})
 assert.equal(els.method.value,'fast')
 els.method.value='lite';els.method.onchange()
 worker.onmessage({data:{tracks:Array.from({length:6},()=>new Int16Array(288000))}})
 assert.equal(run('activeMethod'),'lite')
 assert.equal(run('routes[0]'),12)
 sandbox.navigator={userAgent:'Safari',platform:'MacIntel',maxTouchPoints:5}
 assert.equal(run('appleTouch()'),true)
 sandbox.navigator={userAgent:'Safari',platform:'MacIntel',maxTouchPoints:0}
 els.neural.onclick()
 assert.equal(worker.last.left,undefined)
 worker.onmessage({data:{stage:'read',first:0,end:1200}})
 assert.equal(worker.last.left.length,1200)
 worker.onmessage({data:{error:'download'}})
 assert.equal(run('neuralReady'),false)
 assert.equal(run('signals[16]'),'Sång / melodi|Voice / lead')
 els.neural.onclick()
 worker.onmessage({data:{tracks:Array.from({length:6},()=>new Int16Array(22050*12))}})
 assert.equal(run('neuralReady'),true)
 assert.equal(run('signals[16]'),'Sång|Vocals')
 assert.equal(run('partRate'),22050)
 run("ctx.state='interrupted';ctx.resume=()=>new Promise(()=>{})")
 els.play.onclick()
 run("checkClock()")
 assert.equal(run('playing'),false)
 assert.ok(els.play.textContent.includes('Play'))
 els.play.onclick();run('ctx.currentTime=.5');frame()
 assert.equal(run('playing'),true)
 els.play.onclick()

 run("isolate(new Float32Array(288000),24000,false,{tracks:[new Int16Array(288000).fill(1000),new Int16Array(288000).fill(-500)],names:['kick','snare']});rebuild();ui()")
 assert.equal(els.tree.children.length,2)
 assert.equal(els.modelBox.hidden,true)
 assert.equal(run('samplePart(partsPCM,11,0)'),1000/32767)
 assert.equal(run('samplePart(partsPCM,12,0)'),-500/32767)
 els.tree.children[1].children[0].onclick()
 els.pads.children[1].onclick()
 assert.equal(run('routes[1]'),12)
 els.demoBtn.onclick()
 assert.equal(els.modelBox.hidden,false)
 assert.equal(run('signals[11]'),'Trummor|Drums')
 sandbox.AudioBuffer=class{copyToChannel(){}}
 run("pair=undefined;initSweepDemo('face');ui();offset=6")
 frame()
 assert.equal(run('style'),6)
 assert.ok(sandbox.pose[0]>.9&&sandbox.pose[1]<.1)
 els.styleSel.onchange({target:{value:'7'}})
 assert.equal(run('labels[0]'),'Vänster arm|Left arm')
 els.followType.value='lfo';els.period.value='12';els.followType.oninput()
 els.flowTarget.value='6';els.follow.onclick()
 frame();assert.equal(sandbox.pose[6],1)
 els.period.value='6';els.period.oninput()
 frame();assert.equal(sandbox.pose[6],1)
 els.follow.onclick()
 frame();assert.equal(sandbox.pose[6],0)

 const teachPad=els.fingerPad
 teachPad.getBoundingClientRect=()=>({top:0,height:100})
 teachPad.classList={add(){},remove(){}}
 teachPad.setPointerCapture=()=>{}
 const touch={pointerId:8,button:0,preventDefault(){},clientY:85}
 els.joint.onchange({target:{value:'0'}})
 teachPad.onpointerdown(touch)
 assert.equal(run('playing'),true)
 for(let i=1;i<=12;i++){
  run('ctx.currentTime=started+'+i/10)
  touch.clientY=50+35*Math.cos(i/3)
  teachPad.onpointermove(touch);frame()
  assert.ok(Math.abs(sandbox.pose[0]-(1-touch.clientY/100))<1e-6)
 }
 teachPad.onpointerup(touch)
 assert.ok(run('lessons[0].samples.length')>=120)
 assert.equal(run('lessons[0].horizon'),15)
 assert.ok(run('graph[routes[0]].every(Number.isFinite)'))
 els.takeMode.onchange({target:{value:'copy'}})
 els.review.onclick();frame()
 assert.ok(Math.abs(sandbox.pose[0]-.15)<.01)
 els.ahead.onchange({target:{value:'25'}})
 assert.equal(run('lessons[0].horizon'),25)
 els.forget.onclick()
 assert.equal(run('routes[0]'),18)
 assert.equal(run('lessons[0]'),null)
 els.play.onclick()

 els.styleSel.onchange({target:{value:'7'}})
 els.sceneCast.onchange({target:{value:'1'}})
 const previousDraws=draws
 frame()
 assert.equal(draws,previousDraws+1)
 assert.equal(els.cast.value,'1')
 els.sceneCast.onchange({target:{value:'both'}});frame()
 assert.equal(draws,previousDraws+3)
 els.targetPart.onchange({target:{value:'6'}})
 assert.equal(run('teachJoint'),6)
 els.stamp.onclick()
 assert.equal(run('stomp[0]'),true)
 els.targetSound.onchange({target:{value:'5'}})
 assert.equal(run('routes[6]'),5)
 els.cameraZoom.oninput({target:{value:'300'}})
 els.cameraRotate.oninput({target:{value:'90'}})
 assert.equal(run('dollZoom'),3)
 assert.equal(run('dollRotation'),Math.PI/2)
 els.cameraReset.onclick()
 assert.equal(run('dollFocus'),-1)
 els.styleSel.onchange({target:{value:'9'}})
 assert.equal(run('labels[6]'),'Hårlängd|Hair length')
 els.trackPreset.onclick()
 assert.equal(els.trackPanel.hidden,false)
 assert.equal(els.puppet.hidden,true)
 els.trackStart.onclick()
 assert.equal(worker.last.init,true)
 els.trackStop.onclick()
 assert.equal(run('trackEngine'),null)

 els.styleSel.onchange({target:{value:'10'}})
 sandbox.Image=class {naturalWidth=360;naturalHeight=480;async decode(){}}
 let revoked=false
 sandbox.URL={createObjectURL:()=> 'blob:local',revokeObjectURL:()=>{revoked=true}}
 await els.photoFile.onchange({target:{files:[{name:'dancer.webp'}]}})
 assert.ok(revoked)
 assert.equal(worker.last.body,true)
 assert.equal(run('mediaSource().naturalHeight'),480)
 const data=require('../dancer.js')
 worker.onmessage({data:{points:data.joints,mask:{width:1,height:1,bytes:new Uint8Array([255])}}})
 assert.equal(run('observedPose.coords.length'),15)
 run('bodyScenes[0]=bodyProjection(articulate(observedPose,Array(8).fill(0),.75,[false,false]),390,400,.75)')
 sandbox.document.body={classList:{contains:()=>false}}
 const canvas=els.view
 canvas.setPointerCapture=()=>{}
 canvas.getBoundingClientRect=()=>({left:0,top:0,width:390,height:400})
 const knee=run('bodyScenes[0].targets.find(t=>t.index===10)')
 const press={pointerId:9,button:0,clientX:knee.x,clientY:knee.y}
 canvas.onpointerdown(press);canvas.onpointerup(press)
 assert.equal(run('teachJoint'),7)
 run("partsPCM=[[],[]];activeMethod='zip';signals[11]='Kick';signals[12]='Snare';graph[11]=graph[1];plans[11]=plans[1];graph[12]=graph[4];plans[12]=plans[4]")
 els.kickBind.onclick()
 assert.equal(run('routes[7]'),11)
 canvas.onpointerdown(press)
 for(let t=0;t<12;t++){
  canvas.onpointermove({...press,clientY:knee.y+30*Math.cos(t)})
  run('ctx.currentTime+=.1')
 }
 canvas.onpointerup({pointerId:9,type:'pointerup'})
 assert.equal(run('lessons[7].source'),11)
 assert.equal(run('lessons[7].horizon'),0)
 assert.ok(run('lessons[7].predicted.every(Number.isFinite)'))
 els.play.onclick()
 els.filmClear.onclick()
 assert.ok(run('!observedPose&&!stillImage&&!trackEngine'))

 run('morphPair={};morphOverride=null')
 els.styleSel.onchange({target:{value:'11'}})
 assert.equal(els.metamorph.hidden,false)
 assert.equal(els.filmControls.hidden,true)
 els.mixAB.oninput({target:{value:'57'}});frame()
 assert.equal(sandbox.pose[0],.57)
 assert.equal(sandbox.pose[1],0)
 els.morphSound0.onchange({target:{value:'11'}})
 els.morphSound1.onchange({target:{value:'12'}})
 assert.equal(run('routes[0]'),11)
 assert.equal(run('routes[1]'),12)
 assert.equal(run('morphOverride'),null)
 els.styleSel.onchange({target:{value:'10'}})
 assert.equal(els.filmControls.hidden,false)

 run('visualBase={width:400,height:400};soloView="0"')
 els.styleSel.onchange({target:{value:'12'}})
 assert.equal(els.visual.hidden,false)
 assert.equal(els.viEffect.options[8].disabled,true)
 run('visuals[0].ends[1]={width:400,height:400};visuals[0].trim={zoom:118};visuals[0].aligned={width:400,height:400}')
 els.viSlot.onchange({target:{value:'1'}})
 assert.equal(els.viEffect.options[8].disabled,false)
 assert.equal(run('visuals[1].kind'),0)
 els.viEffect.onchange({target:{value:'8'}})
 assert.equal(run('visuals[1].kind'),8)
 assert.equal(run('visuals[0].ends[1]===visuals[1].ends[1]'),true)
 assert.equal(run('visuals[1].aligned===visuals[0].aligned'),true)
 assert.equal(run('visuals[1].x'),.388)
 assert.equal(run('visuals[1].trim.zoom'),118)
 run('visuals[1].trim.zoom=90')
 assert.equal(run('visuals[0].trim.zoom'),118)
 els.viReset1.onclick()
 assert.ok(run('visuals[0].ends[1]&&!visuals[1].ends[1]'))
 els.viReuse.onchange({target:{value:'0'}})
 assert.ok(run('visuals[1].ends[1]'))
 els.viName.onchange({target:{value:'Moon'}})
 els.viSound.onchange({target:{value:'12'}})
 els.viSlot.onchange({target:{value:'0'}})
 els.viSound.onchange({target:{value:'11'}})
 assert.equal(run('routes[0]'),11)
 assert.equal(run('routes[1]'),12)
 assert.equal(run('labels[1]'),'Moon')
 els.viMix.oninput({target:{value:'81'}});frame()
 assert.equal(sandbox.pose[0],.81)
 els.viEvery.onchange({target:{value:'2'}})
 els.viPhase.onchange({target:{value:'1'}})
 els.viCount.onchange({target:{value:'grid'}})
 assert.equal(run('visuals[0].phase'),1)
 assert.equal(run('visuals[1].every'),undefined)
 els.viPick0.onclick();frame();assert.equal(sandbox.pose[0],0)
 els.viPick1.onclick();frame();assert.equal(sandbox.pose[0],1)
 els.viAuto.onclick()
 assert.equal(run('visualManual'),null)
 els.styleSel.onchange({target:{value:'10'}})
 assert.equal(els.visual.hidden,true)

 // Drive the actual Studio capture, local recall, target ingestion and render path.
 els.psMeter.children=Array.from({length:8},()=>new Element())
 els.sceneCast.onchange({target:{value:'0'}})
 els.styleSel.onchange({target:{value:'12'}})
 run("stop();offset=0;region=false;visualManual=.63;visualIndex=0;visuals[3].low=-50;visuals[3].high=-50")
 els.psRecord.onclick()
 run('ctx.currentTime+=.25;visualManual=.91;frame(false)')
 els.psRecord.onclick()
 const take=JSON.parse(sandbox['operative.score.v1'])
 assert.equal(take.frames[0][1],.63)
 assert.equal(take.frames.at(-1)[1],.91)
 assert.equal(take.frames.at(-1)[4],-.5)
 run('scoreSession=wireScore();scoreSession.ui()')
 els.footage.load=()=>{}
 els.footage.pause=()=>{}
 els.footage.play=()=>Promise.resolve()
 els.footage.duration=5
 els.psTarget.onchange({target:{files:[new Blob(['clip'])]}})
 els.footage.onloadeddata()
 assert.equal(run('style'),9)
 assert.ok(run('filmReady'))
 run('frame(false)')
 assert.equal(sandbox.pose.extra[2],.63)
 assert.equal(sandbox.pose[2],-.5)
 run('seek(.25);frame(false)')
 assert.equal(sandbox.pose.extra[2],.91)
 els.lang.onclick()
 els.psSeek.oninput({target:{value:'.125'}})
 run('frame(false)')
 assert.ok(Math.abs(sandbox.pose.extra[2]-.77)<1e-8)
 els.psLoop.onclick()
 assert.ok(run('playing&&region&&from===0&&to===.25'))
 run('stop();stopTracking()')
 els.psLive.onclick()
 run('frame(false)')
 assert.equal(sandbox.pose.extra,undefined)
 run('style=10')
 const score=run("PerformanceScore.begin(7,0,Array(8).fill('arm'),0)")
 score.transport={bpm:118,beats:4,lo:0,hi:1,bounce:true,ease:false}
 score.frames=[[0,0,0,0,0,0,0,0,0],[1,1,0,0,0,0,0,0,0]]
 await els.psRead.onchange({target:{files:[new Blob([JSON.stringify(score)])]}})
 assert.equal(run('style'),10)
 assert.equal(run('bpm'),118)
 assert.ok(run('scoreSession.sample(.25,0,[]).skeleton.limbs.length===2'))
 assert.ok(els.scoreDirector.href.includes(encodeURIComponent(els.psSave.href)))
 URL.revokeObjectURL(els.psSave.href)
 URL.revokeObjectURL(els.footage.src)
})
