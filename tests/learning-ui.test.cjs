const test=require('node:test'),a=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs')
function boot(){
 const read=name=>fs.readFileSync(__dirname+'/../'+name,'utf8')
 const nodes={},html=read('memory.html'),store={}
 let tick,seconds=0
 const ctx=new Proxy({},{get:()=>()=>{}})
 function el(){
  return {style:{setProperty(){}},classList:{toggle(){}},setAttribute(){},children:[],options:[{},{},{}],selectedIndex:-1,
   append(...a){this.children.push(...a)},replaceChildren(...a){this.options=a;this.children=a},
   set innerHTML(x){this.children=Array.from({length:5},el)},pause(){},getContext(){return ctx}}
 }
 for(const [,id] of html.matchAll(/id="(\w+)"/g))nodes[id]=el()
 Object.assign(nodes.stage,{width:600,height:800});nodes.bpm.value=120
 const s={document:{getElementById:id=>nodes[id],documentElement:{},createElement:el,querySelectorAll:()=>[],addEventListener(){}},
  Image:class {},Option:class{},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},performance:{now:()=>seconds*1000},
  requestAnimationFrame:f=>{tick=f;return 1},cancelAnimationFrame(){tick=null}}
 for(const [,f]of html.matchAll(/script src="([^"?]+)/g))vm.runInNewContext(read(f),s)
 return {n:nodes,advance:t=>{seconds+=t;tick()},store}
}
test('saved family, seed, range and bounce survive recall and pause',async()=>{
 const {n,advance,store}=boot()
 n.seek.oninput({target:{value:1}});n.markIn.onclick()
 n.seek.oninput({target:{value:3}});n.markOut.onclick()
 n.transport.value='bounce';n.transport.onchange()
 n.shuffle.onclick();n.variation.oninput({target:{value:'34'}})
 n.save.onclick()
 const saved=JSON.parse(store['director.memory.22'])
 a.equal(saved.lanes[0][7],34);a.equal(saved.lanes[0][8],2)
 n.demo.onclick();n.load.onclick()
 a.equal(n.transport.value,'bounce');a.equal(n.variation.value,34)
 await n.play.onclick();advance(2.25)
 a.match(n.time.value,/2.75/);a.equal(n.seek.value,1.25)
 n.play.onclick();await n.play.onclick();advance(.25)
 a.match(n.time.value,/2.50/);a.equal(n.seek.value,1.5)
 n.reset.onclick();a.equal(n.seek.value,1)
})
test('2.2 presets keep legacy repeat and default to one pass',()=>{
 const {n,store}=boot()
 n.save.onclick()
 const k='director.memory.22',s=JSON.parse(store[k])
 delete s.lo;delete s.hi;delete s.mode
 s.lanes=s.lanes.map(row=>row.slice(0,5));s.lanes[0][1]=true
 store[k]=JSON.stringify(s);n.load.onclick();n.save.onclick()
 const r=JSON.parse(store[k])
 a.equal(r.mode,'once');a.equal(r.lanes[0][1],true);a.equal(r.lanes[0][5],false)
})
