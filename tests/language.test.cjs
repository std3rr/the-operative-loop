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
test('09 localizes the player hint and the live period result',()=>{
 const translate=Function('localStorage',lang+';return translated07;')({getItem:()=>null});
 assert.equal(translate('09 · Emergens'),'09 · Emergence');
 assert.equal(translate('Alla 64 rutor stämmer. Period · 4 · Δx +1 · Δy +1'),'All 64 cells match. Period · 4 · Δx +1 · Δy +1');
 assert.equal(translate('Flytta den orange konturen med pilarna tills den täcker de gröna rutorna.'),'Use the arrows to move the orange outline onto the green cells.');
});
test('the route and spatial listening controls translate with live input values',()=>{
 const translate=Function('localStorage',lang+';return translated07;')({getItem:()=>null});
 assert.equal(translate('08 · Lägg ut rytmen →'),'08 · Lay out the rhythm →');
 assert.equal(translate('Jämför ljuden'),'Compare sounds');
 assert.equal(translate('Tidigare · Kolumn · 3'),'Earlier · Column · 3');
 assert.equal(translate('Börja med 1 i minnet. Hitta alla växlingar.'),'Start with 1 in memory. Find all changes.');
});
