// A compact, text-only index of saved research. Source records remain authoritative.
const keyFor=(kind,id)=>'research-memory/'+kind+'/'+id
const words=text=>new Set(String(text||'').toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)?.filter(w=>!stop.has(w))||[])
const stop=new Set('the and that this what when where which with about from have will would could should does did you your our are was were can not for into how why who has had its but then also just tell please think ulu'.split(' '))
export function dialogueMemory(record){
  return {id:record.id,kind:'dialogue',title:record.title,updatedAt:record.updatedAt, date:record.entryDate||record.createdAt?.slice(0,10),notes:(record.notes||'').slice(0,6000),captions:(record.images||[]).map(x=>x.caption),turns:(record.turns||[]).map(t=>({question:t.question.slice(0,1000),answer:t.answer.slice(0,2200),model:t.model||record.model||''}))}
}
export function journalMemory(record){
  return {id:record.id,kind:'journal',title:record.title,updatedAt:record.updatedAt,date:record.date,body:(record.body||'').slice(0,14000),highlights:(record.highlights||'').slice(0,12000),captions:(record.images||[]).map(x=>x.caption),reviewed:true}
}
export async function writeDialogueMemory(store,record){await store.setJSON(keyFor('dialogue',record.id),dialogueMemory(record))}
export async function refreshJournalMemory(store,id){
  const draft=await store.get('journal-drafts/'+id,{type:'json'})
  const published=await store.get('journal-public/'+id,{type:'json'})
  const record=draft?.remember?draft:published
  if(record)await store.setJSON(keyFor('journal',id),journalMemory(record))
  else await store.delete(keyFor('journal',id))
}
export async function removeMemory(store,kind,id){await store.delete(keyFor(kind,id))}
async function allKeys(store,prefix){const keys=[];for await(const page of store.list({prefix,paginate:true}))for(const b of page.blobs)keys.push(b.key);return keys}
export async function syncResearchMemory(store){
  const existing=new Set(await allKeys(store,'research-memory/'))
  const dialogueKeys=await allKeys(store,'drafts/')
  const journalIds=new Set([...(await allKeys(store,'journal-drafts/')),...(await allKeys(store,'journal-public/'))].map(k=>k.split('/').at(-1)))
  for(const key of dialogueKeys){const id=key.split('/').at(-1);if(existing.has(keyFor('dialogue',id)))continue;const record=await store.get(key,{type:'json'});if(record)await writeDialogueMemory(store,record)}
  for(const id of journalIds)if(!existing.has(keyFor('journal',id)))await refreshJournalMemory(store,id)
}
export function rankMemories(records,query,exclude=[],limit=3,activeId){
  const terms=words(query),blocked=new Set(exclude),overlap=text=>{const index=words(text);return [...terms].filter(w=>index.has(w)).length}
  if(!terms.size)return []
  return records.filter(r=>r&&!blocked.has(r.id)).map(r=>{
    const relevantTurns=r.id===activeId?(r.turns||[]).slice(0,-8):(r.turns||[])
    if(r.id===activeId&&!relevantTurns.length)return {score:0,record:r}
    const candidates=relevantTurns.map((t,index)=>({t,index,score:overlap(t.question)*2+overlap(t.answer)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||b.index-a.index).slice(0,2)
    const titleScore=overlap(r.title)*3,bodyScore=overlap([r.notes,r.body,r.highlights,...(r.captions||[])].filter(Boolean).join(' '))
    const score=titleScore+bodyScore+(candidates[0]?.score||0)
    return {score,record:{id:r.id,title:r.title,kind:r.kind,date:r.date,notes:r.kind==='journal'?[r.body,r.highlights].filter(Boolean).join('\n\n').slice(0,5200):(r.notes||'').slice(0,2400),turns:candidates.sort((a,b)=>a.index-b.index).map(x=>x.t)}}
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||Number(b.record.kind==='journal')-Number(a.record.kind==='journal')).slice(0,limit).map(x=>x.record)
}
export async function recallResearch(store,query,exclude,limit,activeId){
  const keys=await allKeys(store,'research-memory/'),records=[]
  for(let i=0;i<keys.length;i+=20)records.push(...await Promise.all(keys.slice(i,i+20).map(k=>store.get(k,{type:'json'}))))
  return rankMemories(records,query,exclude,limit,activeId)
}
