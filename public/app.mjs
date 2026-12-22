import {VERSION,M,LIMIT,cards,decode} from './oracle.mjs';
import {validateReference,lookupReference,REFERENCE_VERSION,referencePositions} from './reference.mjs';
const $=id=>document.getElementById(id), el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x};
let committed=null, reading=null, revealed=new Set(), live=null, fetching=false, attempts=[];
const positions=referencePositions;
let referenceLibrary=null;
async function preloadReference(){
 try{const response=await fetch('./reference.json',{credentials:'same-origin',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Reference unavailable');referenceLibrary=validateReference(await response.json(),cards)}catch{referenceLibrary=null}
}
const artworkPath=id=>`./cards/${String(id).padStart(2,'0')}.webp`;
let cardViews=[];
let artworkPool=null, loadingArtwork=false;
async function preloadArtwork(){
 if(loadingArtwork||artworkPool)return;
 loadingArtwork=true;$('commit').disabled=true;$('retry-artwork').hidden=true;
 $('artwork-status').textContent='Loading all 78 cards before the draw…';
 try{
  // Fetch all card faces before intention-setting; reveal uses in-memory blobs only.
  const referenceTask=preloadReference();
  const results=await Promise.allSettled(cards.map(async ({id})=>{
   const response=await fetch(artworkPath(id),{credentials:'same-origin',signal:AbortSignal.timeout(30000)});
   if(!response.ok)throw Error('Artwork unavailable');
   const blob=await response.blob(),header=new Uint8Array(await blob.slice(0,12).arrayBuffer());
   if(header.length!==12||String.fromCharCode(...header.slice(0,4))!=='RIFF'||String.fromCharCode(...header.slice(8,12))!=='WEBP')throw Error('Invalid artwork');
   return blob;
  }));
  await referenceTask;
  if(results.some(r=>r.status!=='fulfilled'))throw Error('Could not load complete deck');
  artworkPool=new Map(cards.map(({id},i)=>[id,URL.createObjectURL(results[i].value)]));
  $('artwork-status').textContent='All 78 cards loaded privately in this browser.'+(referenceLibrary?' Reference library loaded.':' Optional reference unavailable for this session.');
  $('commit').disabled=false;
 }catch{
  $('artwork-status').textContent='The complete deck could not be loaded. Retry before setting your intention.';
  $('retry-artwork').hidden=false;
 }finally{loadingArtwork=false}
}
$('retry-artwork').onclick=preloadArtwork;

function artwork(card, className='card-art'){
 const img=el('img',undefined,className+(card.orientation==='reversed'?' inverted':''));
 img.src=artworkPool.get(card.id);img.alt=card.name+', '+card.orientation;img.width=300;img.height=527;img.draggable=false;return img;
}
function enlarge(card){
 const dialog=$('card-view');$('view-title').textContent=card.name;$('view-orientation').textContent=card.orientation;
 $('view-art').replaceChildren(artwork(card,'enlarged-art'));dialog.showModal();
}
$('close-view').onclick=()=>$('card-view').close();
$('card-view').addEventListener('click',e=>{if(e.target===$('card-view'))$('card-view').close()});
function clearViewer(){ $('view-art').replaceChildren();$('view-title').textContent='';$('view-orientation').textContent=''; }
$('card-view').addEventListener('close',clearViewer);
function showMeaning(card,i){
 if(!revealed.has(i)||!referenceLibrary)return;
 const position=positions[i],meaning=lookupReference(referenceLibrary,card,position);
 $('meaning-title').textContent=card.name; $('meaning-subtitle').textContent=position+' · '+card.orientation;
 $('meaning-general').textContent=meaning.general; $('meaning-position').textContent=position; $('meaning-context').textContent=meaning.context;
 $('meaning-note').textContent=meaning.note; $('meaning-note').hidden=!meaning.note;
 $('meaning-source').textContent='Historical baseline: Waite, Part III, '+meaning.historicalSource.section+' ('+meaning.historicalSource.card+').';
 $('meaning-view').showModal();
}
$('close-meaning').onclick=()=>$('meaning-view').close();
$('meaning-view').addEventListener('click',e=>{if(e.target===$('meaning-view'))$('meaning-view').close()});
function clearMeaning(){for(const id of ['meaning-title','meaning-subtitle','meaning-general','meaning-position','meaning-context','meaning-note','meaning-source'])$(id).textContent='';$('meaning-note').hidden=true}
$('meaning-view').addEventListener('close',()=>{if(!$('meaning-view').open)clearMeaning()});
function stage(n){for(let i=1;i<=4;i++)$('step'+i).classList.toggle('active',i===n); $('intention').hidden=n!==1;$('entropy').hidden=n!==2;$('reading').hidden=n<3;}
$('commit').onclick=()=>{if(!artworkPool)return;committed={question:$('question').value.trim(),committedAt:new Date().toISOString()};$('question').value='';attempts=[];stage(2);$('fetch').focus()};
function notice(s,ok=false){$('notice').hidden=!s;$('notice').textContent=s;$('notice').style.color=ok?'var(--text)':''}
function updateCount(){$('count').textContent=$('hex').value.replace(/\s/g,'').length+' / 128 characters'}
function clearEntropy(){live=null;$('hex').value='';updateCount();notice('')}
const exportURLs=new Set();
function purgeReading(){
 if($('card-view').open)$('card-view').close();clearViewer();
 if($('meaning-view').open)$('meaning-view').close();clearMeaning();
 for(const view of cardViews){view.button.onclick=null;view.meaningButton.onclick=null;for(const img of view.front.querySelectorAll('img'))img.onerror=null}
 cardViews=[];$('spread').replaceChildren();
 reading=null;committed=null;revealed.clear();attempts=[];
 clearEntropy();$('key').value='';$('question').value='';
 $('reading-question').textContent='';$('recorddata').textContent='';$('record').open=false;
 $('export-question').checked=false;$('export-question-row').hidden=true;$('exportStatus').textContent='';
 $('draw-record').hidden=true;$('reveal').hidden=false;
 for(const url of exportURLs)URL.revokeObjectURL(url);exportURLs.clear();
}
$('back').onclick=()=>{if(fetching)return;purgeReading();stage(1);$('question').focus()};
$('hex').addEventListener('input',()=>{updateCount();notice('');if($('hex').value.replace(/\s/g,'').toLowerCase()!==live?.hex)live=null});
function setFetching(value){fetching=value;for(const id of ['fetch','decode','back','hex','key'])$(id).disabled=value;$('fetch').textContent=value?'Requesting quantum data…':'Request quantum randomness'}
$('fetch').onclick=async()=>{
 if(fetching)return; const key=$('key').value.trim();
 if(!key){notice('Enter your ANU Quantum Numbers API key first.');return}
 if($('hex').value.trim()&&!confirm('Replace the entered value with a new quantum request?'))return;
 clearEntropy();setFetching(true);
 const source='ANU Quantum Numbers API';
 const attempt={source,requestedAt:new Date().toISOString()};attempts.push(attempt);
 try{
  const url='https://api.quantumnumbers.anu.edu.au?length=64&type=uint8';
  const response=await fetch(url,{cache:'no-store',headers:{'x-api-key':key},signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error('ANU returned HTTP '+response.status);
  const j=await response.json();
  if(j.success!==true||!Array.isArray(j.data)||j.data.length!==64||!j.data.every(n=>Number.isInteger(n)&&n>=0&&n<=255))throw Error('ANU did not return 64 valid random bytes');
  live={source,hex:j.data.map(n=>n.toString(16).padStart(2,'0')).join(''),requestedAt:attempt.requestedAt,receivedAt:new Date().toISOString()};
  attempt.completedAt=live.receivedAt;attempt.result='received';
  $('hex').value=live.hex;updateCount();notice('Received 64 bytes from '+source+'. Decode when ready.',true);
 }catch(e){attempt.completedAt=new Date().toISOString();attempt.result='failed';clearEntropy();notice('No new draw was made. '+e.message+'. The endpoint may require a key or disallow browser requests. Use fresh manual ANU data instead.')}
 finally{setFetching(false)}
};
$('decode').onclick=()=>{
 if(fetching)return;
 try{const result=decode($('hex').value); const provenance=live?.hex===result.hex?{source:live.source,requestedAt:live.requestedAt,receivedAt:live.receivedAt}:{source:'manual (user-provided; origin and freshness not verified)',requestedAt:null,receivedAt:null};
 reading={...result,...committed,provenance,attempts:attempts.map(x=>({...x})),decodedAt:new Date().toISOString(),protocol:VERSION};revealed=new Set();$('key').value='';clearEntropy();$('export-question').checked=false;$('export-question-row').hidden=!reading.question;$('reading-question').textContent=reading.question||'Your intention remains private.';renderSpread();$('draw-record').hidden=true;$('reveal').hidden=false;stage(3);$('reading').scrollIntoView({block:'start',behavior:'smooth'});}
 catch(e){if(live?.hex=== $('hex').value.replace(/\s/g,'').toLowerCase()&&e.message.includes('rejection interval')){attempts.at(-1).result='rejected';clearEntropy()}notice(e.message)}
};
function renderSpread(){
 const spread=$('spread');spread.replaceChildren();cardViews=[];
 reading.deck.slice(0,3).forEach((card,i)=>{
  const wrap=el('div',undefined,'card-slot'),button=el('button',undefined,'tarot');
  button.type='button';button.setAttribute('aria-label','Reveal '+positions[i].toLowerCase()+' card');
  const inner=el('span',undefined,'card-inner'),back=el('span',undefined,'card-face card-back'),front=el('span',undefined,'card-face card-front');
  back.setAttribute('aria-hidden','true');front.setAttribute('aria-hidden','true');
  const ornaments=el('span',undefined,'back-frame');
  for(const corner of ['tl','tr','bl','br']) ornaments.append(el('span','✦','back-corner '+corner));
  const medallion=el('span',undefined,'back-medallion');const aleph=el('span','א','back-aleph');aleph.setAttribute('lang','he');aleph.setAttribute('dir','rtl');medallion.append(aleph);
  const hebrew=el('span','אין','back-hebrew');hebrew.setAttribute('lang','he');hebrew.setAttribute('dir','rtl');
  back.append(ornaments,el('span','AYIN','back-wordmark'),medallion,hebrew);
  inner.append(back,front);button.append(inner);
  const caption=el('div',undefined,'card-caption'),name=el('span','Tap to reveal','card-title'),orientation=el('span','','card-orientation');
  const meaningButton=el('button','View traditional meaning','meaning-button');meaningButton.type='button';meaningButton.hidden=true;meaningButton.onclick=()=>showMeaning(card,i);
  caption.append(name,orientation);wrap.append(el('div',positions[i],'position'),button,caption,meaningButton);spread.append(wrap);
  cardViews.push({button,front,name,orientation,card,meaningButton});
  button.onclick=()=>revealed.has(i)?enlarge(card):revealCard(i);
 });
}
function revealCard(i){
 if(revealed.has(i))return;
 const {button,front,name,orientation,card,meaningButton}=cardViews[i];
 const img=artwork(card);img.onerror=()=>{front.replaceChildren(el('span',card.name+' · '+card.orientation,'artwork-fallback'))};front.append(img);
 revealed.add(i);button.classList.add('revealed');button.setAttribute('aria-label',card.name+', '+card.orientation+'. Enlarge artwork');
 name.textContent=card.name;orientation.textContent=card.orientation;
 meaningButton.hidden=!referenceLibrary;meaningButton.setAttribute('aria-label','View traditional meaning of '+card.name+', '+card.orientation+', '+positions[i]);
 if(revealed.size===3)showRecord();
}
$('reveal').onclick=()=>{for(let i=0;i<3;i++)revealCard(i);cardViews[0].button.focus({preventScroll:true})};
function showRecord(){
 $('reveal').hidden=true;$('draw-record').hidden=false;stage(4);
 $('recorddata').textContent='Protocol: '+VERSION+'\nSource: '+reading.provenance.source+'\nIntention set: '+reading.committedAt+'\nRequest: '+(reading.provenance.requestedAt||'Not recorded (manual input)')+'\nReceived: '+(reading.provenance.receivedAt||'Not recorded (manual input)')+'\nDecoded: '+reading.decodedAt+'\nHex: '+reading.hex+'\nConfiguration: '+reading.configuration+'\nPermutation rank: '+reading.permutation+'\nOrientation mask (MSB→LSB; deck reads right to left): '+reading.orientationBits;
}
function exportData(){return {protocol:VERSION,...(referenceLibrary?{referenceVersion:REFERENCE_VERSION}:{}),...($('export-question').checked&&reading.question?{question:reading.question}:{}),intentionSetAt:reading.committedAt,decodedAt:reading.decodedAt,source:reading.provenance.source,provenance:reading.provenance,requestHistory:reading.attempts,quantumHex:reading.hex,integer:reading.n,configurationRank:reading.configuration,permutationRank:reading.permutation,orientationMask:reading.orientationBits,spread:reading.deck.slice(0,3).map((c,i)=>({position:i+1,id:c.id,name:c.name,orientation:c.orientation}))}}
$('export').onclick=()=>{const data=exportData(),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='ayin-draw-'+reading.decodedAt.slice(0,10)+'.json';exportURLs.add(url);a.click();setTimeout(()=>{URL.revokeObjectURL(url);exportURLs.delete(url)},1000);$('exportStatus').textContent='Draw export requested.'};
$('reset').onclick=()=>{if(!confirm('Begin a new reading? Export this one first if you want to keep it.'))return;purgeReading();stage(1);$('ritual').scrollIntoView()};
$('constants').textContent='M = '+M+'\nL = '+LIMIT+'\nTest vector: 128 zeroes yields canonical card order, all upright. First three: The Fool, The Magician, The High Priestess.';
$('canonical').replaceChildren(...cards.map(c=>el('li',c.name)));

preloadArtwork();
