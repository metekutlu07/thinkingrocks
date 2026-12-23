import {revised014Title,revised014Body,revised015Body} from './entry014-015-revision.mjs'
import {entry015Id,entry015Title,entry015Body} from './entry015.mjs'
import {entry013Id, entry013Title, entry013Body, entry013OriginalBody, entry013OriginsTitle, entry013OriginsBody, entry013RichBody, entry013SacredBody, entry013FinalSacredBody, entry013ConciseSacredBody, entry013PolishedSacredBody, entry014Id, entry014Title, entry014Body, entry014PolishedBody, entry013FinalTitle, entry014FinalTitle, entry014ExpandedBody, entry014MapEssayBody} from './entry013.mjs'
import {entry012Id, entry012Title, entry012Body, entry012Images} from './entry012.mjs'
import {entry011Title,entry011Body,entry011OriginalBody,entry011RevisedBody,entry011ListeningBody,entry011RegionBody,entry011ChoicesBody} from './entry011.mjs'
import {entry010Body,entry010RevisedBody,entry010AtlasBody,entry010MobileBody,entry010ScanBody,entry010OlivineBody} from './entry010.mjs'
import {entry009Body,entry009RevisedBody} from './entry009.mjs'
import {refreshJournalMemory} from './research-memory.mjs'
import {entry008Body,entry008RevisedBody} from './entry008.mjs'
import {entry007Body,entry007RevisedBody} from './entry007.mjs'
import {entry006Body,entry006RevisedBody,entry006FinalBody,entry006EditorialBody} from './entry006.mjs'
import {entry000Body,entry001Body,entry001FinalBody,entry001PolishedBody} from './entry000-revision.mjs'
// Editorial drafts are independent of research records. Public snapshots never contain private notes or model reasoning.
const idPattern=/^[a-f0-9-]{36}$/
const tidy=(v,max,required=false)=>{
  if(typeof v!=='string'||v.length>max||(required&&!v.trim()))throw new RangeError('Invalid journal field.')
  return v.trim()
}
export function cleanJournal(input,cleanMaterial){
  const {title='',body='',highlights='',remember=false,date='',time='',location='',images=[],imageLayout='stacked',sourceIds=[],includeTranscripts=false}=input||{}
  if(!['stacked','paired'].includes(imageLayout))throw new RangeError('Invalid image layout.')
  if(!Array.isArray(sourceIds)||sourceIds.length>3||sourceIds.some(id=>typeof id!=='string'||!idPattern.test(id))||typeof includeTranscripts!=='boolean'||typeof remember!=='boolean')throw new RangeError('Invalid sources.')
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw new RangeError('Invalid date.')
  if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new RangeError('Invalid time.')
  return {title:tidy(title,160,true),body:tidy(body,20000),highlights:tidy(highlights,12000),remember,date,time,location:tidy(location,160),images:cleanMaterial('',images).images,imageLayout:images.length===2?imageLayout:'stacked',sourceIds:[...new Set(sourceIds)],includeTranscripts}
}
export async function listJournal(store,prefix,publicFeed=false){
  const out=[]
  for await(const page of store.list({prefix,paginate:true})){
    for(const {key} of page.blobs){
      const p=await store.get(key,{type:'json'});if(!p)continue
      const {id,title,date,time,location,createdAt,updatedAt,publishedAt,body,highlights,images,transcripts}=p
      out.push({id,title,date,time,location,createdAt,updatedAt,...(publicFeed?{publishedAt,body,highlights:highlights||'',imageCount:images.length,hasTranscripts:Boolean(transcripts?.length)}:{published:Boolean(await store.get('journal-public/'+id,{type:'json'})||await store.get('published/'+id,{type:'json'}))})})
    }
  }
  return out.sort((a,b)=>(b.date+'T'+(b.time||'00:00')+' '+b.createdAt).localeCompare(a.date+'T'+(a.time||'00:00')+' '+a.createdAt))
}
// Older published conversation posts are editable without altering their public
// snapshot until an explicit update or unpublish. Preserve their original public Q&A.
export function legacyJournalDraft(post){
  return {id:post.id,title:post.title,body:post.notes||'',highlights:'',remember:false,date:post.entryDate||post.createdAt.slice(0,10),time:'',location:post.location||'',images:post.images||[],imageLayout:'stacked',sourceIds:post.turns?.length?[post.id]:[],includeTranscripts:Boolean(post.turns?.length),createdAt:post.createdAt,updatedAt:post.updatedAt||post.createdAt}
}
export function legacyJournalTranscript(post){
  return {title:post.title,model:post.model,turns:(post.turns||[]).map(({question,answer,model})=>({question,answer,model}))}
}
export async function editableJournal(store,id){
  const [draft,legacy,publication]=await Promise.all([
    store.get('journal-drafts/'+id,{type:'json'}),store.get('published/'+id,{type:'json'}),store.get('journal-public/'+id,{type:'json'})
  ])
  if(!draft&&!legacy)return null
  const original=legacy||await store.get('journal-legacy-backup/'+id,{type:'json'})
  return {...(draft||legacyJournalDraft(legacy)),published:Boolean(publication||legacy),...(original?{legacyTranscript:legacyJournalTranscript(original)}:{})}
}
export async function selectedDialogues(store,ids){
  const records=await Promise.all(ids.map(id=>store.get('drafts/'+id,{type:'json'})))
  if(records.some(r=>!r))throw new RangeError('A selected dialogue no longer exists.')
  return records
}
export async function publicJournalSnapshot(store,draft,now,legacy=null){
  if(!draft.body&&!draft.highlights&&!draft.images.length&&!draft.includeTranscripts)throw new RangeError('Add text, an image or a transcript.')
  const transcripts=draft.includeTranscripts?await Promise.all(draft.sourceIds.map(async id=>legacy&&id===legacy.id?legacyJournalTranscript(legacy):legacyJournalTranscript((await selectedDialogues(store,[id]))[0]))):[]
  if(!draft.body&&!draft.highlights&&!draft.images.length&&!transcripts.some(t=>t.turns.length))throw new RangeError('Empty publication.')
  const {id,title,body,highlights='',date,time,location,images,imageLayout='stacked',createdAt,updatedAt}=draft
  const snapshot={id,title,body,highlights,date,time,location,images,imageLayout:images.length===2&&imageLayout==='paired'?'paired':'stacked',createdAt,updatedAt,publishedAt:now,transcripts}
  if(JSON.stringify(snapshot).length>3600000)throw new RangeError('Publication exceeds storage limit.')
  return snapshot
}
export function composeEvidence(records,body){
  const source=records.map(r=>({title:r.title,source:r.source,model:r.model,notes:r.notes,turns:r.turns.map(({question,answer,model})=>({question,answer,model}))}))
  const result=JSON.stringify({editorNotes:body,sourceDialogues:source})
  if(result.length>100000)throw new RangeError('Select fewer or shorter dialogues for composition.')
  return result
}

export function highlightEvidence(records){
  const turns=records.flatMap(r=>r.turns.map(t=>({question:t.question,answer:t.answer,model:t.model||r.model||'',title:r.title})))
  if(JSON.stringify(turns).length>100000)throw new RangeError('Select fewer or shorter dialogues.')
  return turns
}
// The model selects passages; the server checks each against the original answer.
export function checkedHighlights(turns,raw){
  let selected
  try{selected=JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,''))}catch{return ''}
  if(!Array.isArray(selected))return ''
  const seen=new Set(),out=[]
  for(const item of selected.slice(0,8)){
    if(!Number.isInteger(item?.index)||typeof item?.quote!=='string')continue
    const turn=turns[item.index],quote=item.quote.trim()
    if(!turn||!quote||quote.length>1600||!turn.answer.includes(quote)||seen.has(quote))continue
    seen.add(quote)
    const passage=turn.question+'\n“'+quote+'”'+(turn.model?'\n'+turn.model:'')
    if(out.join('\n\n').length+passage.length+2>12000)continue
    out.push(passage)
    if(out.length>=5)break
  }
  return out.join('\n\n')
}

// One-time editorial publication requested by the author. Never publish other drafts.
export async function publishEntry000(store){
  const key='journal-migrations/entry000-publication-v1'
  if(await store.get(key,{type:'json'}))return false
  const candidates=(await listJournal(store,'journal-drafts/')).filter(p=>p.title==='The Denial of the Body'&&p.date==='2026-12-13'&&p.location==='Paris')
  if(candidates.length!==1)return false
  const id=candidates[0].id
  const draft=await store.get('journal-drafts/'+id,{type:'json'})
  if(!draft||draft.body?.length!==7591||!draft.body.startsWith("On 13 December 2026, I ran Alibaba's Qwen3-VL 4B model locally through Ollama")||
    !draft.body.includes('[transcript:Read full transcript · Qwen3-VL 4B]')||
    !draft.body.endsWith('The full commentary has not yet been recovered.\n[/transcript]')||
    draft.images?.length!==0||draft.sourceIds?.length!==0||draft.includeTranscripts||draft.highlights)return false
  const current=await store.get('journal-public/'+id,{type:'json'})
  if(!current)await store.setJSON('journal-public/'+id,await publicJournalSnapshot(store,draft,new Date().toISOString()))
  await store.setJSON(key,{id,completedAt:new Date().toISOString()})
  return true
}

export async function reviseEntry000(store){
  const key='journal-migrations/entry000-revision-v2'
  if(await store.get(key,{type:'json'}))return false
  const prior=await store.get('journal-migrations/entry000-publication-v1',{type:'json'})
  if(!prior?.id)return false
  const id=prior.id
  const [draft,pub]=await Promise.all([store.get('journal-drafts/'+id,{type:'json'}),store.get('journal-public/'+id,{type:'json'})])
  if(!draft||!pub||draft.title!=='The Denial of the Body'||draft.date!=='2026-12-13'||draft.body!==pub.body||draft.images?.length!==0||draft.includeTranscripts||draft.sourceIds?.length!==0||draft.highlights)return false
  if(draft.body===entry000Body){await store.setJSON(key,{id,completedAt:new Date().toISOString()});return true}
  if(draft.body?.length!==7591||!draft.body.endsWith('The full commentary has not yet been recovered.\n[/transcript]'))return false
  const now=new Date().toISOString(), revised={...draft,body:entry000Body,updatedAt:now}
  const snapshot=await publicJournalSnapshot(store,revised,pub.publishedAt||now)
  await store.setJSON('journal-drafts/'+id,revised)
  await store.setJSON('journal-public/'+id,snapshot)
  await store.setJSON(key,{id,completedAt:now})
  return true
}

 
// Author-directed revision. The introductory article is unpublished, not destroyed.
export async function reviseDiaries001(store){
  const key='journal-migrations/diaries-entry001-v1'
  if(await store.get(key,{type:'json'}))return false
  const prior=await store.get('journal-migrations/entry000-revision-v2',{type:'json'})
  if(!prior?.id)return false
  const id=prior.id
  const [draft,pub]=await Promise.all([store.get('journal-drafts/'+id,{type:'json'}),store.get('journal-public/'+id,{type:'json'})])
  const title='Entry 001 · The Denial of the Body'
  if(!draft||!pub||draft.date!=='2026-12-13'||draft.body!==pub.body||draft.title!==pub.title)return false
  if(draft.title==='The Denial of the Body'&&draft.body===entry000Body){
    const now=new Date().toISOString(),revised={...draft,title,body:entry001Body,updatedAt:now}
    await store.setJSON('journal-drafts/'+id,revised)
    await store.setJSON('journal-public/'+id,await publicJournalSnapshot(store,revised,pub.publishedAt||now))
  }else if(draft.title!==title||draft.body!==entry001Body)return false
  const intros=(await listJournal(store,'journal-public/',true)).filter(p=>p.title==='Beneath Every Algorithm, a Crystal'&&p.date==='2026-12-21')
  if(intros.length>1)return false
  if(intros.length===1){
    const introId=intros[0].id,old=await store.get('journal-public/'+introId,{type:'json'})
    if(old){
      await store.setJSON('journal-editorial-backup/'+introId,old)
      await store.delete('journal-public/'+introId)
    }
  }
  await store.setJSON(key,{id,completedAt:new Date().toISOString()})
  return true
}

 
// Keep the full documents intact and limit the displayed excerpt to the original Thinking trace.
export async function finalizeEntry001(store){
  const key='journal-migrations/diaries-entry001-v2'
  if(await store.get(key,{type:'json'}))return false
  const prior=await store.get('journal-migrations/diaries-entry001-v1',{type:'json'})
  if(!prior?.id)return false
  const id=prior.id
  const [draft,pub]=await Promise.all([store.get('journal-drafts/'+id,{type:'json'}),store.get('journal-public/'+id,{type:'json'})])
  const valid=p=>p&&p.title==='Entry 001 · The Denial of the Body'&&p.date==='2026-12-13'&&[entry001Body,entry001FinalBody].includes(p.body)
  if(!valid(draft)||!valid(pub))return false
  const now=new Date().toISOString(),revised={...draft,body:entry001FinalBody,updatedAt:now}
  if(draft.body!==entry001FinalBody)await store.setJSON('journal-drafts/'+id,revised)
  if(pub.body!==entry001FinalBody)await store.setJSON('journal-public/'+id,await publicJournalSnapshot(store,revised,pub.publishedAt||now))
  await store.setJSON(key,{id,completedAt:now})
  return true
}

 
// Entry identity is independent of the title; preserve prior editorial source documents.
export async function polishEntry001(store){
  const key='journal-migrations/diaries-entry001-v3'
  if(await store.get(key,{type:'json'}))return false
  const prior=await store.get('journal-migrations/diaries-entry001-v2',{type:'json'})
  if(!prior?.id)return false
  const id=prior.id
  const [draft,pub]=await Promise.all([store.get('journal-drafts/'+id,{type:'json'}),store.get('journal-public/'+id,{type:'json'})])
  const valid=p=>p&&['Entry 001 · The Denial of the Body','The Denial of the Body'].includes(p.title)&&p.date==='2026-12-13'&&[entry001FinalBody,entry001PolishedBody].includes(p.body)
  if(!valid(draft)||!valid(pub))return false
  const now=new Date().toISOString(),revised={...draft,title:'The Denial of the Body',body:entry001PolishedBody,updatedAt:now}
  await store.setJSON('journal-drafts/'+id,revised)
  await store.setJSON('journal-public/'+id,await publicJournalSnapshot(store,revised,pub.publishedAt||now))
  await store.setJSON(key,{id,completedAt:now})
  return true
}
 
// Assign persistent entry numbers once, in chronological order, respecting the author's Entry 001.
export async function journalEntryNumbers(store,editorial,legacy){
  const key='journal-settings/entry-numbers-v1'
  const registry=await store.get(key,{type:'json'})||{}
  const numbers={...registry},first=await store.get('journal-migrations/diaries-entry001-v2',{type:'json'})
  let changed=false
  if(first?.id&&!numbers[first.id]&&!Object.values(numbers).includes(1)){numbers[first.id]=1;changed=true}
  const published=[...editorial,...legacy.filter(p=>!editorial.some(j=>j.id===p.id))]
  published.sort((a,b)=>(a.date||a.entryDate||a.createdAt.slice(0,10)).localeCompare(b.date||b.entryDate||b.createdAt.slice(0,10))||a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id))
  // The two authored research entries have explicit numbers; move a displaced legacy
  // record to the next vacant number without removing its archival content.
  const pinned=[['The Denial of the Body',1],['Giving a Rock a Face',2],['Ulunsuti, a Game of Life',3],['The Speed of Thought',4],['Giving a Rock a Voice',5],['Can You Be a Thinking Rock?',6],['Programming a Personality',7],['Giving a Rock a Memory',8],['Giving a Rock Eyes',9],['A Mineral in Pixels',10],[entry011Title,11],[entry012Title,12],[entry013Title,13],[entry013OriginsTitle,13],[entry014Title,14],[entry014FinalTitle,14],[revised014Title,14],[entry015Title,15]]
  const assignments=pinned.map(([title,n])=>[editorial.find(p=>p.title===title)?.id,n]).filter(([id])=>id)
  const displaced=[]
  for(const [id,n] of assignments){
    if(numbers[id]===n)continue
    for(const [other,value] of Object.entries(numbers))if(other!==id&&value===n){delete numbers[other];displaced.push(other)}
    numbers[id]=n;changed=true
  }
  for(const id of displaced){
    if(numbers[id])continue
    let n=3;while(Object.values(numbers).includes(n))n++
    numbers[id]=n;changed=true
  }
  let max=Math.max(0,...Object.values(numbers).filter(Number.isInteger))
  for(const p of published)if(!numbers[p.id]){numbers[p.id]=++max;changed=true}
  if(changed)await store.setJSON(key,numbers)
  return numbers
}

 // Group authorial prose by subject without altering archival quoted documents.
 const paragraphJoins={
  'The Denial of the Body':[
   'The model speculates about its human interlocutor.',
   'I subsequently submitted the conversation to ChatGPT for analysis.',
   'First, the machine denies having a body.'
  ],
  'Giving a Rock a Face':[
   'One reference is the Ulûñsû’ti,',
   'The visual direction emerged through a prompt in ChatGPT',
   'Five behavioural states were developed:'
  ]
 }
 function refineJournalParagraphs(body,title){
  // Only process prose between document blocks; preserve every byte of quoted evidence.
  const blocks=/^\[(transcript|terminal|commentary|quote):[^\]\r\n]+\][ \t]*\r?\n[\s\S]*?^\[\/\1\][ \t]*(?:\r?\n|$)/gm
  const joins=paragraphJoins[title]||[]
  function prose(text){
   for(const start of joins){
    const target='\n\n'+start
    text=text.replace(target,' '+start)
   }
   return text
  }
  let offset=0,result=''
  for(const block of body.matchAll(blocks)){
   result+=prose(body.slice(offset,block.index))+block[0];offset=block.index+block[0].length
  }
  return result+prose(body.slice(offset))
 }
 export async function refineDiaryProse(store){
  const key='journal-migrations/diary-prose-v1'
  if(await store.get(key,{type:'json'}))return false
  const posts=await listJournal(store,'journal-public/',true)
  const targets=posts.filter(p=>Object.hasOwn(paragraphJoins,p.title))
  if(targets.length!==2)return false
  for(const post of targets){
   const [draft,pub]=await Promise.all([store.get('journal-drafts/'+post.id,{type:'json'}),store.get('journal-public/'+post.id,{type:'json'})])
   if(!pub||!draft||draft.title!==pub.title)return false
   const now=new Date().toISOString()
   for(const [prefix,record] of [['journal-drafts/',draft],['journal-public/',pub]]){
    const body=refineJournalParagraphs(record.body,record.title)
    if(body!==record.body)await store.setJSON(prefix+post.id,{...record,body,updatedAt:now})
   }
  }
  await store.setJSON(key,{completedAt:new Date().toISOString()})
  return true
 }

 // Join the opening paragraphs using their stable wording rather than the spelling
 // of the Cherokee term (which can vary in Unicode representation).
 export async function joinFaceOpening(store){
  const key='journal-migrations/face-opening-v2'
  if(await store.get(key,{type:'json'}))return false
  const post=(await listJournal(store,'journal-public/',true)).find(p=>p.title==='Giving a Rock a Face')
  if(!post)return false
  const [draft,pub]=await Promise.all([store.get('journal-drafts/'+post.id,{type:'json'}),store.get('journal-public/'+post.id,{type:'json'})])
  if(!draft||!pub||draft.title!==pub.title)return false
  const now=new Date().toISOString()
  const join=body=>body.replace(/(source of knowledge\.)[ \t]*\r?\n\s*\r?\n[ \t]*(?=One reference is the )/,'$1 ')
  for(const [prefix,record] of [['journal-drafts/',draft],['journal-public/',pub]]){
   const body=join(record.body)
   if(body!==record.body)await store.setJSON(prefix+post.id,{...record,body,updatedAt:now})
  }
  await store.setJSON(key,{completedAt:now})
  return true
 }

 // Add the bibliographic reference and the project diagram's provisional syllabary.
 export async function citeFaceReference(store){
  const key='journal-migrations/face-reference-v1'
  if(await store.get(key,{type:'json'}))return false
  const post=(await listJournal(store,'journal-public/',true)).find(p=>p.title==='Giving a Rock a Face')
  if(!post)return false
  const [draft,pub]=await Promise.all([store.get('journal-drafts/'+post.id,{type:'json'}),store.get('journal-public/'+post.id,{type:'json'})])
  if(!draft||!pub||draft.title!==pub.title)return false
  const now=new Date().toISOString()
  const revise=body=>body.replace(/(One reference is the \*?[^,\n]+?\*?)(, a powerful crystal associated with the Horned Serpent)/,'$1 (ᎤᎷᏅᏑᏘ, provisional spelling)$2').replace(/In James Mooney[’']s account \(1900\), the crystal could be used to perceive future events\./,'In *Myths of the Cherokee* (1900, pp. 460–461), James Mooney records the use of the crystal to perceive future events.')
  for(const [prefix,record] of [['journal-drafts/',draft],['journal-public/',pub]]){
   const body=record.body.includes('ᎤᎷᏅᏑᏘ')?record.body:revise(record.body)
   if(body!==record.body)await store.setJSON(prefix+post.id,{...record,body,updatedAt:now})
  }
  await store.setJSON(key,{completedAt:now})
  return true
 }

 // Author-approved Entry 003. Create both the editable record and its public snapshot once.
 export async function publishEntry003(store){
  const key='journal-migrations/lithic-life-entry003-v1',id='20c6f4a8-1493-4f4e-9af0-202612200003';
  if(await store.get(key,{type:'json'}))return false;
  const title='Ulunsuti, a Game of Life',body="[gallery:lithic-life]\n\nComputational processes are difficult to perceive. Their abstract and mathematical nature renders them largely inaccessible to sensory experience. This experiment explores the visual embodiment of computation through a cellular automaton based on John Conway's *Game of Life* (1970). Elementary mathematical rules generate an evolving population of forms that emerge, proliferate, interact and disappear, giving computation the appearance of a living world.\n\nThe geometric vocabulary draws inspiration from Indigenous American basketry and beadwork, particularly Cherokee weaving traditions. Many of these patterns evoke forms and phenomena observed in nature: mountains, rivers, celestial bodies, plants and animals. Their construction also possesses an algorithmic dimension. Repeated operations applied to discrete material units generate complex geometric compositions, establishing a formal affinity with mosaics, pixel-based images and cellular automata.\n\nIn this experiment, geometric motifs are introduced into an evolving cellular environment. The motifs grow and temporarily retain their structure before being released into Conway's rules. New patterns are periodically introduced as the population decreases. The chromatic vocabulary combines the polychromy of Indigenous beadwork with the interference colors of minerals observed under polarized light. The figures emerge, transform and transmit their colors across successive generations. The resulting composition is a continuously evolving visual body produced by computation.";
  const [draft,pub,posts]=await Promise.all([store.get('journal-drafts/'+id,{type:'json'}),store.get('journal-public/'+id,{type:'json'}),listJournal(store,'journal-drafts/')]);
  if(posts.some(p=>p.id!==id&&p.title===title))return false;
  if((draft&&(draft.title!==title||draft.body!==body))||(pub&&(pub.title!==title||pub.body!==body)))return false;
  const now=new Date().toISOString();
  const entry=draft||{id,title,body,highlights:'',date:'2026-12-20',time:'',location:'Paris',images:[],imageLayout:'stacked',sourceIds:[],includeTranscripts:false,remember:false,createdAt:now,updatedAt:now};
  if(!draft)await store.setJSON('journal-drafts/'+id,entry);
  if(!pub)await store.setJSON('journal-public/'+id,await publicJournalSnapshot(store,entry,now));
  await store.setJSON(key,{id,completedAt:now});return true;
 }

 // Retire the duplicate public legacy exchange without deleting the original research record.
 export async function retireLegacyBodyEntry(store){
  const key='journal-migrations/retire-legacy-body-v1';
  if(await store.get(key,{type:'json'}))return false;
  const editorial=await listJournal(store,'journal-public/',true);
  if(!editorial.some(p=>p.title==='The Denial of the Body'&&p.date==='2026-12-13'))return false;
  const matches=[];
  for await(const page of store.list({prefix:'published/',paginate:true})){
   for(const {key:recordKey} of page.blobs){
    const p=await store.get(recordKey,{type:'json'});
    if(p?.title==='What is your body made of?'&&(p.entryDate||p.createdAt?.slice(0,10))==='2026-12-13')matches.push(p);
   }
  }
  if(matches.length!==1)return false;
  const old=matches[0],id=old.id;
  if(editorial.some(p=>p.id===id))return false;
  const backupKey='journal-editorial-backup/'+id;
  if(!await store.get(backupKey,{type:'json'}))await store.setJSON(backupKey,old);
  const registryKey='journal-settings/entry-numbers-v1',numbers=await store.get(registryKey,{type:'json'})||{};
  delete numbers[id];
  // The retired introductory post is also outside the numbered research sequence.
  for(const p of await listJournal(store,'journal-drafts/')){
   if(p.title==='Beneath Every Algorithm, a Crystal'&&!p.published)delete numbers[p.id];
  }
  await store.setJSON(registryKey,numbers);
  await store.delete('published/'+id);
  await store.setJSON(key,{id,completedAt:new Date().toISOString()});
  return true;
 }

 // Author-approved Entry 004, created once with its public snapshot.
 export async function publishEntry004(store){
  const key='journal-migrations/inference-speed-entry004-v1',id='20c6f4a8-1493-4f4e-9af0-202612170004';
  if(await store.get(key,{type:'json'}))return false;
  const title='The Speed of Thought',body="[gallery:inference-speed]\n\nAfter the first local experiments with Ollama, I moved to llama.cpp and tested GPU acceleration through Vulkan and MoltenVK on my MacBook Pro. Earlier CPU tests reported a generation rate of 8.14 tokens per second. During interactive dialogue using Vulkan, the rate reached approximately 39 tokens per second, with benchmark results ranging from 40 to 55. These observations were made across different test configurations rather than through a controlled comparison of identical models and prompts.\n\nThe same excerpt from Qwen's generated reasoning in Entry 001 is presented at the two observed speeds. The text remains identical; only its rhythm changes. What we perceive as the speed of artificial thought depends on the physical organization of computation. The emergence of a sentence and the fluidity of a dialogue are conditioned by the architecture of processors and memory. The mineral body of artificial intelligence manifests itself through time.\n\n**Experimental setup**\n\nMacBook Pro, Intel Core i9 (eight cores), 64 GB RAM, AMD GPU. Local inference using llama.cpp and Vulkan through MoltenVK. The throughput measurements refer to earlier local tests, before the final Qwen3-VL 4B configuration. Source: *Ulu / Experiment 01*, technical report, 17 December 2026, p. 2.";
  const [draft,pub,posts]=await Promise.all([store.get('journal-drafts/'+id,{type:'json'}),store.get('journal-public/'+id,{type:'json'}),listJournal(store,'journal-drafts/')]);
  if(posts.some(p=>p.id!==id&&p.title===title))return false;
  if((draft&&(draft.title!==title||draft.body!==body))||(pub&&(pub.title!==title||pub.body!==body)))return false;
  const now=new Date().toISOString();
  const entry=draft||{id,title,body,highlights:'',date:'2026-12-17',time:'',location:'Paris',images:[],imageLayout:'stacked',sourceIds:[],includeTranscripts:false,remember:false,createdAt:now,updatedAt:now};
  if(!draft)await store.setJSON('journal-drafts/'+id,entry);
  if(!pub)await store.setJSON('journal-public/'+id,await publicJournalSnapshot(store,entry,now));
  await store.setJSON(key,{id,completedAt:now});return true;
 }

 // Authorial wording: preserve all other text, including independently edited drafts.
 export async function refineEntry004(store){
  const key='journal-migrations/inference-speed-wording-v1';
  if(await store.get(key,{type:'json'}))return false;
  const prior=await store.get('journal-migrations/inference-speed-entry004-v1',{type:'json'});
  if(!prior?.id)return false;
  const id=prior.id;
  const publication=await store.get('journal-public/'+id,{type:'json'});
  if(publication?.title!=='The Speed of Thought')return false;
  const old="What we perceive as the speed of artificial thought depends in part on the physical organization of computation.",revised="What we perceive as the speed of artificial thought depends on the physical organization of computation.";
  for(const prefix of ['journal-drafts/','journal-public/']){
   const p=await store.get(prefix+id,{type:'json'});
   if(p?.title==='The Speed of Thought'&&p.body.includes(old))await store.setJSON(prefix+id,{...p,body:p.body.replace(old,revised),updatedAt:new Date().toISOString()});
  }
  await store.setJSON(key,{id,completedAt:new Date().toISOString()});return true;
 }


// Author-approved Entry 005, preserved as a public snapshot and editable post.
export async function publishEntry005(store){
 const key='journal-migrations/voice-studies-entry005-v1',id='20c6f4a8-1493-4f4e-9af0-202612170005';
 if(await store.get(key,{type:'json'}))return false;
 const title='Giving a Rock a Voice',body=voiceEntry005Revised;
 const [draft,pub,posts]=await Promise.all([store.get('journal-drafts/'+id,{type:'json'}),store.get('journal-public/'+id,{type:'json'}),listJournal(store,'journal-drafts/')]);
 if(posts.some(p=>p.id!==id&&p.title===title))return false;
 if((draft&&(draft.title!==title||draft.body!==body))||(pub&&(pub.title!==title||pub.body!==body)))return false;
 const now=new Date().toISOString();
 const entry=draft||{id,title,body,highlights:'',date:'2026-12-17',time:'',location:'Paris',images:[],imageLayout:'stacked',sourceIds:[],includeTranscripts:false,remember:false,createdAt:now,updatedAt:now};
 if(!draft)await store.setJSON('journal-drafts/'+id,entry);
 if(!pub)await store.setJSON('journal-public/'+id,await publicJournalSnapshot(store,entry,now));
 await store.setJSON(key,{id,completedAt:now});return true;
}

const voiceEntry005Original=`[gallery:voice-studies]

The first voice experiments combined Whisper for speech recognition, Qwen for text generation and Kokoro for speech synthesis. I tested different synthetic voices, including Michael and Bella. Each sentence could be synthesized as soon as it was generated, without waiting for the entire answer. The first attempts produced audible interruptions when speech synthesis could not supply the next fragment in time. An adaptive buffer was introduced to regulate the flow of audio. Across the final two builds, all twelve completed responses recorded a longest playback interruption of approximately 0.01 seconds. A longer initial wait was observed in the final build.

Speech introduces another dimension of the virtual body. Text, voice and facial animation are produced by independent computational processes operating at different speeds. Their synchronization creates the perception of a single speaking being. A disruption in this synchronization exposes the composite structure of that body.

**Experimental setup**

Local macOS application running on the Intel MacBook Pro described in Entry 004. Whisper base.en, Qwen, Kokoro ONNX and pre-rendered character animations. Source: *Ulu / Experiment 01*, technical report, 17 December 2026, pp. 1–3. Observations from 35 screenshots across six test batches; prompts, cache conditions and animation settings varied. Playback interruptions are software measurements, not measurements of natural pauses in speech.`;
const voiceEntry005Revised=`[gallery:voice-studies]

The first local voice experiments combined Whisper for speech recognition, Qwen for text generation and Kokoro for speech synthesis. Different voices, including Michael and Bella, were tested. To reduce the time before Ulu began speaking, replies were divided into sentences and synthesized separately. The resulting audio fragments had to be assembled during playback. When a fragment arrived late, speech was interrupted. Adaptive buffering reduced these interruptions, but required a longer initial wait. The final two local builds recorded a longest interruption of approximately 0.01 seconds in all twelve completed responses.

The move from local inference to Ulu Studio introduced a different voice architecture. Alibaba's Qwen now handles speech recognition (Qwen3-ASR-Flash), language generation and speech synthesis (Qwen3-TTS-Flash). Rather than synthesizing each sentence independently, the completed reply is submitted in a single request, provided it fits the 600-character limit. The speech model generates the passage with continuous prosody. Instead of waiting for a complete audio file, the browser receives a stream of PCM audio samples and begins playback before synthesis is finished. Longer replies are divided only when required by the service limit. The selected voice is Ethan (Chenxu).

Giving a rock a voice involves more than selecting its vocal timbre. The virtual body acquires a temporal organization through the synchronization of language, sound and movement. Interruptions reveal the independent processes composing that body. Continuous speech allows those processes to be perceived as the activity of a single being.

**Experimental setup**

Local prototype: MacBook Pro, Whisper base.en, Qwen and Kokoro ONNX. The measurements come from *Ulu / Experiment 01*, 17 December 2026, pp. 1–3 (35 screenshots, six test batches, varying prompts and cache conditions). They describe software playback gaps, not natural pauses in speech. Current architecture: Ulu Studio, 21 December 2026. Cloud-based Qwen transcription and language generation; Qwen3-TTS-Flash, streaming PCM at 24 kHz. The current pipeline diagram represents the order of operations, not a measured latency comparison.`;

// Revise the published experiment and its editable counterpart without overwriting independent edits.
export async function reviseEntry005(store){
 const key='journal-migrations/voice-streaming-entry005-v2',id='20c6f4a8-1493-4f4e-9af0-202612170005';
 if(await store.get(key,{type:'json'}))return false;
 const records=await Promise.all(['journal-drafts/','journal-public/'].map(async prefix=>({prefix,post:await store.get(prefix+id,{type:'json'})})));
 if(records.some(({post})=>!post||post.title!=='Giving a Rock a Voice'||![voiceEntry005Original,voiceEntry005Revised].includes(post.body)))return false;
 for(const {prefix,post} of records)if(post.body!==voiceEntry005Revised)await store.setJSON(prefix+id,{...post,body:voiceEntry005Revised,updatedAt:new Date().toISOString()});
 await store.setJSON(key,{id,completedAt:new Date().toISOString()});return true;
}

const voiceEntry005Measured=voiceEntry005Revised.replace('The current pipeline diagram represents the order of operations, not a measured latency comparison.','Two mobile voice exchanges over 5G on 21 December 2026 produced replies of 107 and 160 characters, each in a single speech synthesis request. Speech began after 5.37 and 5.81 seconds of combined processing; playback finished after 13.67 and 15.64 seconds respectively. The unmeasured interval between transcription and manually sending the question is excluded. These are individual browser observations, not a controlled comparison with the local benchmark.');
export async function measureEntry005(store){
 const key='journal-migrations/voice-measured-entry005-v3',id='20c6f4a8-1493-4f4e-9af0-202612170005';
 if(await store.get(key,{type:'json'}))return false;
 const records=await Promise.all(['journal-drafts/','journal-public/'].map(async prefix=>({prefix,post:await store.get(prefix+id,{type:'json'})})));
 if(records.some(({post})=>!post||post.title!=='Giving a Rock a Voice'||![voiceEntry005Revised,voiceEntry005Measured].includes(post.body)))return false;
 for(const {prefix,post} of records)if(post.body!==voiceEntry005Measured)await store.setJSON(prefix+id,{...post,body:voiceEntry005Measured,updatedAt:new Date().toISOString()});
 await store.setJSON(key,{id,completedAt:new Date().toISOString()});return true;
}

const voiceEntry005Latency=voiceEntry005Measured
 .replace('Local prototype: MacBook Pro, Whisper base.en, Qwen and Kokoro ONNX.','Local prototype: MacBook Pro, Qwen3-VL-4B-Instruct via llama.cpp / llama-server with Vulkan GPU acceleration through MoltenVK, Whisper base.en and Kokoro ONNX.')
 .replace('Speech began after 5.37 and 5.81 seconds of combined processing; playback finished after 13.67 and 15.64 seconds respectively. The unmeasured interval between transcription and manually sending the question is excluded. These are individual browser observations, not a controlled comparison with the local benchmark.','After text submission, speech began in 3.10 and 3.54 seconds, respectively. Transcription took 2.27 seconds in both exchanges and is plotted separately before the zero point. The local prototype averaged approximately 4.28 seconds from completed transcription to first speech (5.78 seconds minus 1.50 seconds of transcription). These browser observations and local aggregate measurements are not a controlled speed comparison.');
export async function clarifyEntry005(store){
 const key='journal-migrations/voice-latency-entry005-v4',id='20c6f4a8-1493-4f4e-9af0-202612170005';
 if(await store.get(key,{type:'json'}))return false;
 const records=await Promise.all(['journal-drafts/','journal-public/'].map(async prefix=>({prefix,post:await store.get(prefix+id,{type:'json'})})));
 if(records.some(({post})=>!post||post.title!=='Giving a Rock a Voice'||![voiceEntry005Measured,voiceEntry005Latency].includes(post.body)))return false;
 for(const {prefix,post} of records)if(post.body!==voiceEntry005Latency)await store.setJSON(prefix+id,{...post,body:voiceEntry005Latency,updatedAt:new Date().toISOString()});
 await store.setJSON(key,{id,completedAt:new Date().toISOString()});return true;
}

// One-time publication of the author's curated model comparison.
export async function publishEntry006(store){
 const key='journal-migrations/model-comparison-entry006-v4',id='20c6f4a8-1493-4f4e-9af0-202612210006';
 if(await store.get(key,{type:'json'}))return false;
 const title='Can You Be a Thinking Rock?',body=entry006EditorialBody;
 const [draft,pub,posts,previous]=await Promise.all([store.get('journal-drafts/'+id,{type:'json'}),store.get('journal-public/'+id,{type:'json'}),listJournal(store,'journal-drafts/'),Promise.all(['v1','v2','v3'].map(v=>store.get('journal-migrations/model-comparison-entry006-'+v,{type:'json'}))).then(markers=>markers.some(Boolean))]);
 if(posts.some(p=>p.id!==id&&p.title===title))return false;
 const eligible=p=>!p||(p.title===title&&[entry006Body,entry006RevisedBody,entry006FinalBody,body].includes(p.body));
 if(!eligible(draft)||!eligible(pub))return false;
 if(previous&&!draft&&!pub)return false;
 const now=new Date().toISOString();
 const entry={id,title,body,highlights:'',date:'2026-12-21',time:'',location:'Paris',images:[],imageLayout:'stacked',sourceIds:[],includeTranscripts:false,remember:false,createdAt:now,updatedAt:now};
 if(draft)await store.setJSON('journal-drafts/'+id,{...draft,body,updatedAt:now});
 else if(!previous)await store.setJSON('journal-drafts/'+id,entry);
 if(pub)await store.setJSON('journal-public/'+id,{...pub,body,updatedAt:now});
 else if(!previous)await store.setJSON('journal-public/'+id,await publicJournalSnapshot(store,entry,now));
 await store.setJSON(key,{id,completedAt:now});return true;
}

export async function publishEntry007(store){
 const key='journal-migrations/identity-entry007-v1',id='20c6f4a8-1493-4f4e-9af0-202612210007';
 if(await store.get(key,{type:'json'}))return false;
 const title='Programming a Personality',body=entry007Body;
 const [draft,pub,posts]=await Promise.all([store.get('journal-drafts/'+id,{type:'json'}),store.get('journal-public/'+id,{type:'json'}),listJournal(store,'journal-drafts/')]);
 if(posts.some(p=>p.id!==id&&p.title===title))return false;
 if((draft&&(draft.title!==title||draft.body!==body))||(pub&&(pub.title!==title||pub.body!==body)))return false;
 const now=new Date().toISOString();
 const entry=draft||{id,title,body,highlights:'',date:'2026-12-21',time:'',location:'Paris',images:[],imageLayout:'stacked',sourceIds:[],includeTranscripts:false,remember:false,createdAt:now,updatedAt:now};
 if(!draft)await store.setJSON('journal-drafts/'+id,entry);
 if(!pub)await store.setJSON('journal-public/'+id,await publicJournalSnapshot(store,entry,now));
 await store.setJSON(key,{id,completedAt:now});return true;
}

export async function reviseEntry007(store){
 const key='journal-migrations/identity-entry007-v2',id='20c6f4a8-1493-4f4e-9af0-202612210007';
 if(await store.get(key,{type:'json'}))return false;
 const records=await Promise.all(['journal-drafts/','journal-public/'].map(async prefix=>({prefix,post:await store.get(prefix+id,{type:'json'})})));
 if(records.every(({post})=>!post)||records.some(({post})=>post&&(post.title!=='Programming a Personality'||![entry007Body,entry007RevisedBody].includes(post.body))))return false;
 for(const {prefix,post} of records)if(post&&post.body!==entry007RevisedBody)await store.setJSON(prefix+id,{...post,body:entry007RevisedBody,updatedAt:new Date().toISOString()});
 await store.setJSON(key,{id,completedAt:new Date().toISOString()});return true;
}

// Publish once without overwriting subsequent editorial changes.
export async function publishEntry008(store){
 const key='journal-migrations/memory-entry008-v1',id='20c6f4a8-1493-4f4e-9af0-202612210008';
 if(await store.get(key,{type:'json'}))return false;
 const title='Giving a Rock a Memory',body=entry008RevisedBody;
 const [draft,pub,posts]=await Promise.all([store.get('journal-drafts/'+id,{type:'json'}),store.get('journal-public/'+id,{type:'json'}),listJournal(store,'journal-drafts/')]);
 if(posts.some(p=>p.id!==id&&p.title===title))return false;
 if((draft&&(draft.title!==title||draft.body!==body))||(pub&&(pub.title!==title||pub.body!==body)))return false;
 const now=new Date().toISOString();
 const entry=draft||{id,title,body,highlights:'',date:'2026-12-21',time:'',location:'Paris',images:[],imageLayout:'stacked',sourceIds:[],includeTranscripts:false,remember:false,createdAt:now,updatedAt:now};
 if(!draft)await store.setJSON('journal-drafts/'+id,entry);
 if(!pub)await store.setJSON('journal-public/'+id,await publicJournalSnapshot(store,entry,now));
 await store.setJSON(key,{id,completedAt:now});return true;
}

export async function reviseEntry008(store){
 const key='journal-migrations/memory-entry008-v2',id='20c6f4a8-1493-4f4e-9af0-202612210008';
 if(await store.get(key,{type:'json'}))return false;
 const records=await Promise.all(['journal-drafts/','journal-public/'].map(async prefix=>({prefix,post:await store.get(prefix+id,{type:'json'})})));
 if(records.every(({post})=>!post)||records.some(({post})=>post&&(post.title!=='Giving a Rock a Memory'||![entry008Body,entry008RevisedBody].includes(post.body))))return false;
 const now=new Date().toISOString();
 for(const {prefix,post} of records)if(post&&post.body!==entry008RevisedBody)await store.setJSON(prefix+id,{...post,body:entry008RevisedBody,updatedAt:now});
 await refreshJournalMemory(store,id);
 await store.setJSON(key,{id,completedAt:now});return true;
}

export async function publishEntry009(store){
 const key='journal-migrations/vision-entry009-v1',id='20c6f4a8-1493-4f4e-9af0-202612210009';
 if(await store.get(key,{type:'json'}))return false;
 const title='Giving a Rock Eyes',body=entry009RevisedBody;
 const [draft,pub,posts]=await Promise.all([store.get('journal-drafts/'+id,{type:'json'}),store.get('journal-public/'+id,{type:'json'}),listJournal(store,'journal-drafts/')]);
 if(posts.some(p=>p.id!==id&&p.title===title))return false;
 if((draft&&(draft.title!==title||draft.body!==body))||(pub&&(pub.title!==title||pub.body!==body)))return false;
 const now=new Date().toISOString();
 const entry=draft||{id,title,body,highlights:'',date:'2026-12-21',time:'',location:'Paris',images:[],imageLayout:'stacked',sourceIds:[],includeTranscripts:false,remember:false,createdAt:now,updatedAt:now};
 if(!draft)await store.setJSON('journal-drafts/'+id,entry);
 if(!pub)await store.setJSON('journal-public/'+id,await publicJournalSnapshot(store,entry,now));
 await refreshJournalMemory(store,id);
 await store.setJSON(key,{id,completedAt:now});return true;
}


export async function reviseEntry009(store){
 const key='journal-migrations/vision-entry009-v2',id='20c6f4a8-1493-4f4e-9af0-202612210009';
 if(await store.get(key,{type:'json'}))return false;
 const records=await Promise.all(['journal-drafts/','journal-public/'].map(async prefix=>({prefix,post:await store.get(prefix+id,{type:'json'})})));
 if(records.every(({post})=>!post)||records.some(({post})=>post&&(post.title!=='Giving a Rock Eyes'||![entry009Body,entry009RevisedBody].includes(post.body))))return false;
 const now=new Date().toISOString();
 for(const {prefix,post} of records)if(post&&post.body!==entry009RevisedBody)await store.setJSON(prefix+id,{...post,body:entry009RevisedBody,updatedAt:now});
 await refreshJournalMemory(store,id);
 await store.setJSON(key,{id,completedAt:now});return true;
}


export async function publishEntry010(store){
 const key='journal-migrations/atlas-entry010-v1',id='20c6f4a8-1493-4f4e-9af0-202612220010';
 if(await store.get(key,{type:'json'}))return false;
 const title='Anatomy of a Mineral',body=entry010Body;
 const [draft,pub,posts]=await Promise.all([store.get('journal-drafts/'+id,{type:'json'}),store.get('journal-public/'+id,{type:'json'}),listJournal(store,'journal-drafts/')]);
 if(posts.some(p=>p.id!==id&&p.title===title))return false;
 if((draft&&(draft.title!==title||draft.body!==body))||(pub&&(pub.title!==title||pub.body!==body)))return false;
 const now=new Date().toISOString();
 const entry=draft||{id,title,body,highlights:'',date:'2026-12-22',time:'',location:'',images:[],imageLayout:'stacked',sourceIds:[],includeTranscripts:false,remember:false,createdAt:now,updatedAt:now};
 if(!draft)await store.setJSON('journal-drafts/'+id,entry);
 if(!pub)await store.setJSON('journal-public/'+id,await publicJournalSnapshot(store,entry,now));
 await refreshJournalMemory(store,id);
 await store.setJSON(key,{id,completedAt:now});return true;
}

export async function reviseEntry010(store) {
  const key = 'journal-migrations/atlas-entry010-v2';
  const id = '20c6f4a8-1493-4f4e-9af0-202612220010';
  if (await store.get(key, { type: 'json' })) return false;

  const prefixes = ['journal-drafts/', 'journal-public/'];
  const records = await Promise.all(prefixes.map(prefix => store.get(prefix + id, { type: 'json' })));
  if (records.every(record => !record)) return false;

  const now = new Date().toISOString();
  for (const [index, record] of records.entries()) {
    if (record?.title === 'Anatomy of a Mineral' && record.body === entry010Body) {
      await store.setJSON(prefixes[index] + id, { ...record, body: entry010RevisedBody, updatedAt: now });
    }
  }
  await refreshJournalMemory(store, id);
  await store.setJSON(key, { id, completedAt: now });
  return true;
}


export async function embedAtlasInEntry010(store) {
  const key = 'journal-migrations/atlas-entry010-v3';
  const id = '20c6f4a8-1493-4f4e-9af0-202612220010';
  if (await store.get(key, { type: 'json' })) return false;

  const prefixes = ['journal-drafts/', 'journal-public/'];
  const records = await Promise.all(prefixes.map(prefix => store.get(prefix + id, { type: 'json' })));
  if (records.every(record => !record)) return false;

  const now = new Date().toISOString();
  for (const [index, record] of records.entries()) {
    if (record?.title === 'Anatomy of a Mineral' && record.body === entry010RevisedBody) {
      await store.setJSON(prefixes[index] + id, { ...record, body: entry010AtlasBody, updatedAt: now });
    }
  }
  await refreshJournalMemory(store, id);
  await store.setJSON(key, { id, completedAt: now });
  return true;
}


export async function refineAtlasInEntry010(store) {
  const key = 'journal-migrations/atlas-entry010-v4';
  const id = '20c6f4a8-1493-4f4e-9af0-202612220010';
  if (await store.get(key, { type: 'json' })) return false;

  const prefixes = ['journal-drafts/', 'journal-public/'];
  const records = await Promise.all(prefixes.map(prefix => store.get(prefix + id, { type: 'json' })));
  if (records.every(record => !record)) return false;

  const now = new Date().toISOString();
  for (const [index, record] of records.entries()) {
    if (record?.title === 'Anatomy of a Mineral' && record.body === entry010AtlasBody) {
      await store.setJSON(prefixes[index] + id, { ...record, body: entry010MobileBody, updatedAt: now });
    }
  }
  await refreshJournalMemory(store, id);
  await store.setJSON(key, { id, completedAt: now });
  return true;
}


export async function scanAtlasInEntry010(store) {
  const key = 'journal-migrations/atlas-entry010-v5';
  const id = '20c6f4a8-1493-4f4e-9af0-202612220010';
  if (await store.get(key, { type: 'json' })) return false;

  const prefixes = ['journal-drafts/', 'journal-public/'];
  const records = await Promise.all(prefixes.map(prefix => store.get(prefix + id, { type: 'json' })));
  if (records.every(record => !record)) return false;

  const now = new Date().toISOString();
  for (const [index, record] of records.entries()) {
    if (record?.title === 'Anatomy of a Mineral' && record.body === entry010MobileBody) {
      await store.setJSON(prefixes[index] + id, { ...record, body: entry010ScanBody, updatedAt: now });
    }
  }
  await refreshJournalMemory(store, id);
  await store.setJSON(key, { id, completedAt: now });
  return true;
}


export async function labelOlivineInEntry010(store) {
  const key = 'journal-migrations/atlas-entry010-v6';
  const id = '20c6f4a8-1493-4f4e-9af0-202612220010';
  if (await store.get(key, { type: 'json' })) return false;

  const prefixes = ['journal-drafts/', 'journal-public/'];
  const records = await Promise.all(prefixes.map(prefix => store.get(prefix + id, { type: 'json' })));
  if (records.every(record => !record)) return false;

  const now = new Date().toISOString();
  for (const [index, record] of records.entries()) {
    if (record?.title === 'Anatomy of a Mineral' && record.body === entry010ScanBody) {
      await store.setJSON(prefixes[index] + id, { ...record, body: entry010OlivineBody, updatedAt: now });
    }
  }
  await refreshJournalMemory(store, id);
  await store.setJSON(key, { id, completedAt: now });
  return true;
}


export async function renameEntry010(store) {
  const key = 'journal-migrations/atlas-entry010-title-and-scan-v2';
  const id = '20c6f4a8-1493-4f4e-9af0-202612220010';
  const title = 'A Mineral in Pixels';
  const oldTitle = 'Anatomy of a Mineral';
  if (await store.get(key, { type: 'json' })) return false;

  const draftKey = 'journal-drafts/' + id;
  const publicKey = 'journal-public/' + id;
  const [draft, publication] = await Promise.all([
    store.get(draftKey, { type: 'json' }),
    store.get(publicKey, { type: 'json' }),
  ]);
  if (!publication || ![oldTitle, title].includes(publication.title)) return false;

  const updatedAt = new Date().toISOString();
  for (const [storageKey, record] of [[draftKey, draft], [publicKey, publication]]) {
    if (!record || ![oldTitle, title].includes(record.title)) continue;
    const body = record.body.replace(
      /The (?:figure samples the colours in one area of the dunite micrograph|chromatic study follows a moving window across the dunite micrograph, sampling its colours as it travels)\./,
      'The chromatic scan samples colours along a path across the dunite micrograph.'
    );
    if (record.title !== title || body !== record.body) {
      await store.setJSON(storageKey, { ...record, title, body, updatedAt });
    }
  }
  await refreshJournalMemory(store, id);
  await store.setJSON(key, { id, completedAt: updatedAt });
  return true;
}


export async function publishEntry011(store) {
  const key = 'journal-migrations/ancestral-resonance-entry011-v1';
  const id = '20c6f4a8-1493-4f4e-9af0-202612220011';
  if (await store.get(key, {type:'json'})) return false;
  const draftKey = 'journal-drafts/' + id, publicKey = 'journal-public/' + id;
  const [draft, publication] = await Promise.all([
    store.get(draftKey, {type:'json'}), store.get(publicKey, {type:'json'}),
  ]);
  if ([draft, publication].some(record => record && (record.title !== entry011Title || ![entry011OriginalBody, entry011RevisedBody, entry011ListeningBody, entry011RegionBody, entry011ChoicesBody, entry011Body].includes(record.body)))) return false;
  const now = new Date().toISOString();
  const entry = draft || {id,title:entry011Title,body:entry011Body,highlights:'',date:'2026-12-22',time:'',location:'',images:[],imageLayout:'stacked',sourceIds:[],includeTranscripts:false,remember:false,createdAt:now,updatedAt:now};
  if (!draft) await store.setJSON(draftKey, entry);
  if (!publication) await store.setJSON(publicKey, await publicJournalSnapshot(store, entry, now));
  await refreshJournalMemory(store, id);
  await store.setJSON(key, {id,completedAt:now});
  return true;
}

export async function reviseEntry011(store) {
  const key = 'journal-migrations/ancestral-resonance-entry011-v6';
  const id = '20c6f4a8-1493-4f4e-9af0-202612220011';
  if (await store.get(key, {type:'json'})) return false;
  const draftKey = 'journal-drafts/' + id, publicKey = 'journal-public/' + id;
  const [draft, publication] = await Promise.all([
    store.get(draftKey, {type:'json'}), store.get(publicKey, {type:'json'}),
  ]);
  if (publication?.title !== entry011Title ||
      ![entry011OriginalBody, entry011RevisedBody, entry011ListeningBody, entry011RegionBody, entry011ChoicesBody, entry011Body].includes(publication.body)) return false;

  const updatedAt = new Date().toISOString();
  for (const [storageKey, record] of [[draftKey, draft], [publicKey, publication]]) {
    if (record?.title === entry011Title && [entry011OriginalBody, entry011RevisedBody, entry011ListeningBody, entry011RegionBody, entry011ChoicesBody].includes(record.body)) {
      await store.setJSON(storageKey, {...record, body:entry011Body, updatedAt});
    }
  }
  await refreshJournalMemory(store, id);
  await store.setJSON(key, {id,completedAt:updatedAt});
  return true;
}

export async function publishEntry012(store) {
  const marker = 'journal-migrations/talking-to-ulu-entry012-v1';
  if (await store.get(marker, {type:'json'})) return false;

  const draftKey = 'journal-drafts/' + entry012Id;
  const publicKey = 'journal-public/' + entry012Id;
  const [draft, publication] = await Promise.all([
    store.get(draftKey, {type:'json'}), store.get(publicKey, {type:'json'}),
  ]);
  if ([draft, publication].some(record => record && record.title !== entry012Title)) return false;

  const now = new Date().toISOString();
  const entry = draft || {
    id:entry012Id, title:entry012Title, body:entry012Body, highlights:'',
    date:'2026-12-22', time:'', location:'', images:entry012Images, imageLayout:'paired',
    sourceIds:[], includeTranscripts:false, remember:false, createdAt:now, updatedAt:now,
  };
  if (!draft) await store.setJSON(draftKey, entry);
  if (!publication) await store.setJSON(publicKey, await publicJournalSnapshot(store, entry, now));
  await refreshJournalMemory(store, entry012Id);
  await store.setJSON(marker, {id:entry012Id, completedAt:now});
  return true;
}

export async function publishEntry013(store) {
  const marker = 'journal-migrations/cherokee-lands-entry013-v1';
  if (await store.get(marker, {type:'json'})) return false;

  const draftKey = 'journal-drafts/' + entry013Id;
  const publicKey = 'journal-public/' + entry013Id;
  const [draft, publication] = await Promise.all([
    store.get(draftKey, {type:'json'}), store.get(publicKey, {type:'json'}),
  ]);
  if ([draft, publication].some(record => record && record.title !== entry013Title)) return false;

  const now = new Date().toISOString();
  const entry = draft || {
    id:entry013Id, title:entry013Title, body:entry013Body, highlights:'',
    date:'2026-12-22', time:'', location:'', images:[], imageLayout:'stacked',
    sourceIds:[], includeTranscripts:false, remember:false, createdAt:now, updatedAt:now,
  };
  if (!draft) await store.setJSON(draftKey, entry);
  if (!publication) await store.setJSON(publicKey, await publicJournalSnapshot(store, entry, now));
  await refreshJournalMemory(store, entry013Id);
  await store.setJSON(marker, {id:entry013Id, completedAt:now});
  return true;
}

export async function reviseEntry013(store) {
  const marker = 'journal-migrations/cherokee-lands-atlas-v2';
  if (await store.get(marker, {type:'json'})) return false;

  const draftKey = 'journal-drafts/' + entry013Id;
  const publicKey = 'journal-public/' + entry013Id;
  const [draft, publication] = await Promise.all([
    store.get(draftKey, {type:'json'}), store.get(publicKey, {type:'json'}),
  ]);
  if (publication?.title !== entry013Title ||
      ![entry013OriginalBody, entry013Body].includes(publication.body)) return false;

  const updatedAt = new Date().toISOString();
  for (const [key, record] of [[draftKey, draft], [publicKey, publication]]) {
    if (record?.title === entry013Title && record.body === entry013OriginalBody) {
      await store.setJSON(key, {...record, body:entry013Body, updatedAt});
    }
  }
  await refreshJournalMemory(store, entry013Id);
  await store.setJSON(marker, {id:entry013Id, completedAt:updatedAt});
  return true;
}

export async function splitCherokeeLands(store) {
  const marker='journal-migrations/cherokee-lands-two-essays-v3';
  const options={type:'json'};
  if(await store.get(marker,options))return false;
  const draft13='journal-drafts/'+entry013Id, public13='journal-public/'+entry013Id;
  const draft14='journal-drafts/'+entry014Id, public14='journal-public/'+entry014Id;
  const [d13,p13,d14,p14]=await Promise.all([draft13,public13,draft14,public14].map(k=>store.get(k,options)));
  const old=record=>record?.title===entry013Title&&[entry013OriginalBody,entry013Body].includes(record.body);
  const revised=record=>record?.title===entry013OriginsTitle&&record.body===entry013OriginsBody;
  const newPart=record=>record?.title===entry014Title&&record.body===entry014Body;
  // Never overwrite an independent edit or a different record.
  if(![d13,p13].every(r=>old(r)||revised(r))||[d14,p14].some(r=>r&&!newPart(r)))return false;
  const now=new Date().toISOString();
  const partTwo={id:entry014Id,title:entry014Title,body:entry014Body,highlights:'',
    date:p13.date,time:'',location:'',images:[],imageLayout:'stacked',
    sourceIds:[],includeTranscripts:false,remember:false,createdAt:now,updatedAt:now};
  if(!d14)await store.setJSON(draft14,partTwo);
  if(!p14)await store.setJSON(public14,await publicJournalSnapshot(store,d14||partTwo,now));
  for(const [key,record] of [[draft13,d13],[public13,p13]])if(old(record)){
    await store.setJSON(key,{...record,title:entry013OriginsTitle,body:entry013OriginsBody,updatedAt:now});
  }
  for(const id of [entry013Id,entry014Id])await refreshJournalMemory(store,id);
  await store.setJSON(marker,{completedAt:now,ids:[entry013Id,entry014Id]});
  return true;
}

export async function reviseSacredGeography(store) {
  const options={type:'json'};
  let changed=false;
  for(const [id,titles,previous,title,body,marker] of [
    [entry013Id,[entry013OriginsTitle,entry013FinalTitle],[entry013OriginsBody,entry013RichBody,entry013SacredBody,entry013FinalSacredBody,entry013ConciseSacredBody,entry013PolishedSacredBody],entry013FinalTitle,entry013PolishedSacredBody,'journal-migrations/cherokee-sacred-title-v9'],
    [entry014Id,[entry014Title,entry014FinalTitle],[entry014Body,entry014PolishedBody,entry014ExpandedBody,entry014MapEssayBody],entry014FinalTitle,entry014MapEssayBody,'journal-migrations/cherokee-resource-map-essay-v3']
  ]){
    if(await store.get(marker,options))continue;
    const keys=['journal-drafts/'+id,'journal-public/'+id];
    const records=await Promise.all(keys.map(key=>store.get(key,options)));
    if(!records.every(record=>titles.includes(record?.title)&&previous.includes(record.body)))continue;
    const now=new Date().toISOString();
    for(let i=0;i<keys.length;i++)if(records[i].body!==body||records[i].title!==title)await store.setJSON(keys[i],{...records[i],title,body,updatedAt:now});
    await refreshJournalMemory(store,id);
    await store.setJSON(marker,{completedAt:now,id});
    changed=true;
  }
  return changed;
}


export async function publishEntry015(store) {
  const marker='journal-migrations/mica-road-entry015-v1';
  const options={type:'json'};
  if(await store.get(marker,options))return false;
  const draftKey='journal-drafts/'+entry015Id,publicKey='journal-public/'+entry015Id;
  const [draft,publication]=await Promise.all([store.get(draftKey,options),store.get(publicKey,options)]);
  if([draft,publication].some(record=>record&&(record.title!==entry015Title||record.body!==entry015Body)))return false;
  const now=new Date().toISOString();
  const entry=draft||{id:entry015Id,title:entry015Title,body:entry015Body,highlights:'',date:'2026-12-22',time:'',location:'',images:[],imageLayout:'stacked',sourceIds:[],includeTranscripts:false,remember:false,createdAt:now,updatedAt:now};
  if(!draft)await store.setJSON(draftKey,entry);
  if(!publication)await store.setJSON(publicKey,await publicJournalSnapshot(store,entry,now));
  await refreshJournalMemory(store,entry015Id);
  await store.setJSON(marker,{id:entry015Id,completedAt:now});
  return true;
}

export async function reviseGoldAndMica(store){
 const options={type:'json'};let changed=false;
 for(const [id,oldTitle,oldBody,title,body,marker] of [[entry014Id,entry014FinalTitle,entry014MapEssayBody,revised014Title,revised014Body,'journal-migrations/gold-districts-v1'],[entry015Id,entry015Title,entry015Body,entry015Title,revised015Body,'journal-migrations/mica-optics-v1']]){
  if(await store.get(marker,options))continue;
  const keys=['journal-drafts/'+id,'journal-public/'+id],records=await Promise.all(keys.map(k=>store.get(k,options)));
  if(!records.every(r=>r&&((r.title===oldTitle&&r.body===oldBody)||(r.title===title&&r.body===body))))continue;
  const now=new Date().toISOString();for(let i=0;i<keys.length;i++)if(records[i].title!==title||records[i].body!==body)await store.setJSON(keys[i],{...records[i],title,body,updatedAt:now});
  await refreshJournalMemory(store,id);await store.setJSON(marker,{id,completedAt:now});changed=true;
 }return changed;
}
