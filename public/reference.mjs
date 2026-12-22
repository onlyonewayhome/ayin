export const REFERENCE_VERSION='ayin-reference-1.0-draft';
export const referencePositions=Object.freeze(['Situation','Action','Outcome']);
export function validateReference(data,canonical){
 if(data?.version!==REFERENCE_VERSION||!Array.isArray(data.cards)||data.cards.length!==canonical.length||!data.sources?.waite||!data.sources?.bunning) throw Error('Invalid reference library');
 for(let id=0;id<canonical.length;id++){
  const c=data.cards[id];
  if(c.id!==id||c.name!==canonical[id].name||c.historicalSource?.source!=='waite'||typeof c.historicalSource.section!=='string')throw Error('Reference deck mismatch');
  for(const o of ['upright','reversed']){
   const entry=c[o];
   if(typeof entry?.general!=='string'||!entry.general.trim()||Object.keys(entry.positions??{}).length!==3||referencePositions.some(p=>typeof entry.positions[p]!=='string'||!entry.positions[p].trim()))throw Error('Incomplete reference card');
  }
 }
 return data;
}
export function lookupReference(data,card,position){
 if(!referencePositions.includes(position)||!['upright','reversed'].includes(card.orientation))throw Error('Invalid reference selection');
 const entry=data.cards[card.id];
 if(!entry||entry.name!==card.name)throw Error('Reference deck mismatch');
 const orientation=entry[card.orientation];
 return {general:orientation.general,context:orientation.positions[position],historicalSource:entry.historicalSource,note:[entry.note,card.orientation==='reversed'?entry.reversalNote:null].filter(Boolean).join(' ')};
}
