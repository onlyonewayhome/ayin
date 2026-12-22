import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {decode,cards,VERSION,F,O,M,B,LIMIT} from './public/oracle.mjs';
const hex=n=>n.toString(16).padStart(128,'0');
assert.equal(VERSION,'ayin-rws-1.0');
assert.equal(cards.length,78);
assert.equal(new Set(cards.map(c=>c.name)).size,78);
assert.equal(cards[8].name,'Strength');
assert.equal(cards[11].name,'Justice');
assert.equal(cards[22].name,'Ace of Wands');
assert.equal(cards[35].name,'King of Wands');
assert.equal(cards[36].name,'Ace of Cups');
assert.equal(cards[50].name,'Ace of Swords');
assert.equal(cards[64].name,'Ace of Pentacles');
assert.equal(cards[77].name,'King of Pentacles');
assert.equal(B/M,3917486188113163n);
assert.equal(F*O,M);
assert.equal((B/M)*M,LIMIT);
// Independent inverse permutation ranking using mixed-radix accumulation:
function rank(deck) {
 const remaining=Array.from({length:78},(_,i)=>i);
 let p=0n,r=0n;
 for (let i=0;i<78;i++) {
  const index=remaining.indexOf(deck[i].id);
  assert(index>=0);
  p=p*BigInt(78-i)+BigInt(index);
  remaining.splice(index,1);
  if(deck[i].orientation==='reversed')r|=1n<<BigInt(i);
  else assert.equal(deck[i].orientation,'upright');
 }
 return p*O+r;
}
const zero=decode(hex(0n));
assert.deepEqual(zero.deck.map(c=>c.id),Array.from({length:78},(_,i)=>i));
assert(zero.deck.every(c=>c.orientation==='upright'));
for(let i=0;i<78;i++){
 const draw=decode(hex(1n<<BigInt(i)));
 assert(draw.deck.every((c,j)=>c.orientation===(i===j?'reversed':'upright')));
}
const inputs=[0n,1n,M-1n,M,LIMIT-1n,...Array.from({length:78},(_,i)=>1n<<BigInt(i)),...Array.from({length:1000},(_,i)=>LIMIT*BigInt(i)/1000n)];
for(const n of inputs) {
 const draw=decode(hex(n));
 assert.equal(rank(draw.deck),n%M);
 assert.equal(new Set(draw.deck.map(c=>c.id)).size,78);
 assert.deepEqual(draw.deck.slice(0,3),decode(hex(n)).deck.slice(0,3));
}
for(const n of [LIMIT,LIMIT+1n,B-1n])assert.throws(()=>decode(hex(n)),/rejection interval/);
for(const s of ['', '0', 'z'.repeat(128), '0'.repeat(129), '0x'+'0'.repeat(128)])assert.throws(()=>decode(s),/exactly 128/);
assert.equal(decode('00 '.repeat(64)).configuration,'0');
const artPath=new URL('./public/cards/',import.meta.url);
const files=readdirSync(artPath).filter(f=>f.endsWith('.webp'));
assert.equal(files.length,78);
const digests=new Set();
for(let i=0;i<78;i++){
 const name=String(i).padStart(2,'0')+'.webp';
 assert(files.includes(name));
 const data=readFileSync(new URL(name,artPath));
 assert.equal(data.subarray(0,4).toString(),'RIFF');
 assert.equal(data.subarray(8,12).toString(),'WEBP');
 digests.add(createHash('sha256').update(data).digest('hex'));
}
assert.equal(digests.size,78);
assert(readFileSync(new URL('LICENSE.txt',artPath),'utf8').includes('public domain'));
console.log('Passed '+inputs.length+' independent inverse-rank round trips, all 78 orientation bits, input/rejection checks, and all 78 artwork files.');

// Reference library must never affect selection; test every possible lookup.
const {REFERENCE_VERSION,referencePositions,validateReference,lookupReference}=await import('./public/reference.mjs');
const data=JSON.parse(readFileSync(new URL('./public/reference.json',import.meta.url),'utf8'));
validateReference(data,cards);
assert.equal(data.version,REFERENCE_VERSION);
assert.deepEqual(referencePositions,['Situation','Action','Outcome']);
let total=0;const contexts=new Set();
for(const card of cards)for(const orientation of ['upright','reversed'])for(const position of referencePositions){
 const found=lookupReference(data,{...card,orientation},position);
 assert.equal(found.context,data.cards[card.id][orientation].positions[position]);
 assert.equal(found.general,data.cards[card.id][orientation].general);
 assert.equal(found.historicalSource.source,'waite');
 assert(!contexts.has(found.context));contexts.add(found.context);total++;
}
assert.equal(total,468);
assert.throws(()=>lookupReference(data,{...cards[0],orientation:'sideways'},'Action'));
assert.throws(()=>lookupReference(data,{...cards[0],orientation:'upright'},'Advice'));
assert.throws(()=>validateReference({...data,cards:data.cards.slice(1)},cards));
const tampered=structuredClone(data);delete tampered.cards[0].reversed.positions.Outcome;
assert.throws(()=>validateReference(tampered,cards));
assert(data.cards[37].reversalNote.includes('§4'));
for(const n of [0n,1n,2n,4n,7n,M-1n]){
 const draw=decode(hex(n));
 for(let i=0;i<3;i++)assert(lookupReference(data,draw.deck[i],referencePositions[i]).context.length>0);
 assert.deepEqual(draw,decode(hex(n)));
}
console.log(`Passed ${total} unique orientation/position reference lookups, source and completeness checks, invalid-input and draw-invariance checks.`);
