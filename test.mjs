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
// Derive the counts independently of the decoder's factorial and cutoff.
const orders = [1n];
for (let k = 1; k <= 78; k++) orders.push(orders[k - 1] * BigInt(k));
assert.equal(F, orders[78]);
assert.equal(O, 2n ** 78n);
assert.equal(B, 2n ** 512n);
assert.equal(B/M,3917486188113163n);
assert.equal(F*O,M);
assert.equal(LIMIT, B - B % M);
const copies = LIMIT / M;
const orientedSpreads = 78n * 77n * 76n * 8n;
const completions = orders[75] * 2n ** 75n;
assert.equal(orientedSpreads, 3651648n);
assert.equal(orientedSpreads * completions * copies, LIMIT);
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

// With the prefix in canonical order, each possible next choice occupies a
// contiguous block of (k-1)! orders. Probe both ends with the inverse ranker.
let choices = 0;
for (let k = 78; k >= 1; k--) {
  const width = orders[k - 1];
  for (let j = 0; j < k; j++) {
    const start = BigInt(j) * width * O;
    const end = start + width * O - 1n;
    for (const d of [start, end]) {
      const {deck} = decode(hex(d));
      assert.equal(deck[78 - k].id, 78 - k + j);
      assert.equal(rank(deck), d);
    }
    choices++;
  }
}

// Every complete input block must give the same result for the same offset.
// Vary order and orientation independently, including high bits of the mask.
for (const p of [0n, F / 3n, F - 1n]) {
  const baseline = decode(hex(p * O)).deck.map(c => c.id);
  for (let bits = 0n; bits < 8n; bits++) {
    for (const r of [bits, O - 8n + bits]) {
      const d = p * O + r;
      for (const block of [0n, copies / 2n, copies - 1n]) {
        const draw = decode(hex(block * M + d));
        assert.equal(draw.configuration, String(d));
        assert.equal(draw.permutation, String(p));
        assert.equal(draw.orientationBits, r.toString(2).padStart(78, '0'));
        assert.deepEqual(draw.deck.map(c => c.id), baseline);
        assert.equal(rank(draw.deck), d);
      }
    }
  }
}

// Enumerate distinct triples in lexicographic order, independently of decode.
// Normally sample one third card per pair. With --all-triples visit every
// triple once, not every orientation or every possible 75-card suffix.
const allTriples = process.argv.includes('--all-triples');
let pairs = 0, triples = 0, checked = 0;
for (let a = 0; a < 78; a++) {
  for (let b = 0; b < 78; b++) {
    if (a === b) continue;
    for (let c = 0; c < 78; c++) {
      if (c === a || c === b) continue;
      const index = triples++;
      if (!allTriples && index % 76 !== pairs % 76) continue;
      const bits = checked % 8;
      const d = BigInt(index) * orders[75] * O + BigInt(bits);
      const {deck} = decode(hex(d));
      assert.deepEqual(deck.slice(0, 3).map(card => card.id), [a, b, c]);
      for (let i = 0; i < 3; i++) {
        assert.equal(deck[i].orientation, bits & (1 << i) ? 'reversed' : 'upright');
      }
      checked++;
    }
    pairs++;
  }
}
assert.equal(pairs, 6006);
assert.equal(triples, 456456);
assert.equal(checked, allTriples ? triples : pairs);
console.log(`Passed exact fairness counts, ${choices} choice ranges, block and mask checks, and ${checked} ordered triple probes.`);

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
