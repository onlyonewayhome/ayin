export const VERSION = 'ayin-rws-1.0';
export const factorial = n => {let p=1n; for(let i=2n;i<=BigInt(n);i++) p*=i;return p};
export const F=factorial(78), O=1n<<78n, M=F*O, B=1n<<512n, LIMIT=(B/M)*M;
export const majors=['The Fool','The Magician','The High Priestess','The Empress','The Emperor','The Hierophant','The Lovers','The Chariot','Strength','The Hermit','Wheel of Fortune','Justice','The Hanged Man','Death','Temperance','The Devil','The Tower','The Star','The Moon','The Sun','Judgement','The World'];
export const suits=['Wands','Cups','Swords','Pentacles'];
export const ranks=['Ace','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Page','Knight','Queen','King'];
export const names=[...majors,...suits.flatMap(s=>ranks.map(r=>r+' of '+s))];
export const cards=names.map((name,id)=>({id,name}));
export function decode(input){
 const hex=input.replace(/\s/g,'').toLowerCase();
 if(!/^[0-9a-f]{128}$/.test(hex)) throw Error('Enter exactly 128 hexadecimal characters (64 bytes).');
 const n=BigInt('0x'+hex); if(n>=LIMIT) throw Error('This number is in the rejection interval. Obtain a fresh 512-bit ANU value; no deck has been selected.');
 const d=n%M,p=d/O,r=d%O; let rank=p; const pool=[...cards],deck=[];
 for(let i=0;i<78;i++){const f=factorial(77-i),idx=Number(rank/f); rank%=f; const card=pool.splice(idx,1)[0], reversed=Boolean((r>>BigInt(i))&1n); deck.push({...card,orientation:reversed?'reversed':'upright'});}
 return {hex,n:n.toString(),configuration:d.toString(),permutation:p.toString(),orientationBits:r.toString(2).padStart(78,'0'),deck};
}
