const {test}=require('node:test');
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const lang=html.slice(html.indexOf('const EN07='),html.lastIndexOf('addSources();choose04(0);'));
test('switch languages, update live labels, restore Swedish and remember selection',()=>{
  let notify;
  class Observer {constructor(callback){notify=callback} observe(){} disconnect(){}}
  const heading={nodeType:3,data:'Komposition'};
  const root={nodeType:1,childNodes:[heading],attrs:{'aria-label':'Språk'},
    hasAttribute(k){return k in this.attrs},getAttribute(k){return this.attrs[k]},setAttribute(k,v){this.attrs[k]=v}};
  const doc={documentElement:{},querySelector:()=>root};
  const store={value:'en',getItem(){return this.value},setItem(k,v){this.value=v}};
  const select={};
  Function('document','MutationObserver','localStorage','el',lang+';initLanguage07();')(doc,Observer,store,()=>select);
  assert.equal(heading.data,'Composition');
  assert.equal(root.attrs['aria-label'],'Language');
  const label={nodeType:3,data:'Nästa · Komposition'};
  root.childNodes.push(label);
  notify([{type:'childList',addedNodes:[label]}]);
  assert.equal(label.data,'Next · Composition');
  select.value='sv';select.onchange();
  assert.equal(store.value,'sv');
  assert.equal(root.attrs['aria-label'],'Språk');
  assert.equal(label.data,'Nästa · Komposition');
  assert.equal(doc.documentElement.lang,'sv');
});
