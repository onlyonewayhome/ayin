// Dependency-free simulated DOM regression test; not a browser rendering test.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../public/',import.meta.url);
const html=readFileSync(new URL('index.html',root),'utf8');
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.textContent='';this.value='';this.style={};this.hidden=false;this.open=false;this.disabled=false;this.attrs={};this.events={};this.className='';this.classList={add:c=>{this.className+=' '+c},toggle:()=>{}}}
 append(...items){this.children.push(...items)}
 replaceChildren(...items){this.children=items}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,fn){this.events[k]=fn}
 querySelectorAll(tag){return this.children.flatMap(c=>[...(c.tag===tag?[c]:[]),...c.querySelectorAll(tag)])}
 focus(){} scrollIntoView(){} showModal(){this.open=true} close(){this.open=false;this.events.close?.()}
 click(){this.onclick?.()}
}
const ids=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element()]));
const get=id=>ids[id];
let exported=null;
globalThis.document={getElementById:id=>{assert(ids[id],`missing DOM id ${id}`);return ids[id]},createElement:tag=>new Element(tag)};
globalThis.confirm=()=>true;
const requests=[];let failRef=process.argv.includes('--fail-reference');
globalThis.fetch=async path=>{requests.push(path);if(path==='./reference.json'&&failRef)throw Error('test failure');const b=readFileSync(new URL(path,root));return new Response(b)};
const create=URL.createObjectURL;URL.createObjectURL=blob=>{if(blob.type==='application/json')exported=blob;return create(blob)};
await import('../public/app.mjs');
while(get('commit').disabled)await new Promise(r=>setTimeout(r,5));
assert.equal(requests.length,79);assert.equal(requests.filter(x=>x==='./reference.json').length,1);
get('question').value='Private test';get('commit').click();get('hex').value='0'.repeat(127)+'5';get('decode').click();
const slots=get('spread').children;assert.equal(slots.length,3);
const meaning=i=>slots[i].children[3];const card=i=>slots[i].children[1];
assert(slots.every((_,i)=>meaning(i).hidden));card(0).click();
assert.equal(meaning(0).hidden,failRef);assert(meaning(1).hidden);assert(meaning(2).hidden);
if(!failRef){meaning(0).click();assert(get('meaning-view').open);assert.equal(get('meaning-title').textContent,'The Fool');assert.equal(get('meaning-subtitle').textContent,'Situation · reversed');assert.match(get('meaning-context').textContent,/inattention/);get('close-meaning').click();assert(!get('meaning-view').open)}
get('reveal').click();assert(slots.every((_,i)=>meaning(i).hidden===failRef));
if(!failRef){meaning(1).click();assert.equal(get('meaning-subtitle').textContent,'Action · upright');get('close-meaning').click();meaning(2).click();assert.equal(get('meaning-subtitle').textContent,'Outcome · reversed');get('close-meaning').click()}
card(2).click();assert(get('card-view').open);assert.match(get('view-art').children[0].className,/inverted/);get('close-view').click();
get('export').click();const draw=JSON.parse(await exported.text());assert.equal(draw.protocol,'ayin-rws-1.0');assert.equal(draw.referenceVersion,failRef?undefined:'ayin-reference-1.0-draft');assert.equal(draw.question,undefined);assert.deepEqual(draw.spread.map(c=>c.orientation),['reversed','upright','reversed']);
get('reset').click();assert.equal(get('spread').children.length,0);assert.equal(get('meaning-context').textContent,'');assert.equal(requests.length,79);
console.log(`Passed simulated UI (${failRef?'missing optional reference':'complete reference'}): preload, concealment, mixed orientations, correct contextual lookup, enlargement, export, reset, no post-intention fetches.`);
