// Editorial drafts are independent of research records. Public snapshots never contain private notes or model reasoning.
const idPattern=/^[a-f0-9-]{36}$/
const tidy=(v,max,required=false)=>{
  if(typeof v!=='string'||v.length>max||(required&&!v.trim()))throw new RangeError('Invalid journal field.')
  return v.trim()
}
export function cleanJournal(input,cleanMaterial){
  const {title='',body='',date='',time='',location='',images=[],sourceIds=[],includeTranscripts=false}=input||{}
  if(!Array.isArray(sourceIds)||sourceIds.length>3||sourceIds.some(id=>typeof id!=='string'||!idPattern.test(id))||typeof includeTranscripts!=='boolean')throw new RangeError('Invalid sources.')
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw new RangeError('Invalid date.')
  if(time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new RangeError('Invalid time.')
  return {title:tidy(title,160,true),body:tidy(body,20000),date,time,location:tidy(location,160),images:cleanMaterial('',images).images,sourceIds:[...new Set(sourceIds)],includeTranscripts}
}
export async function listJournal(store,prefix,publicFeed=false){
  const out=[]
  for await(const page of store.list({prefix,paginate:true})){
    for(const {key} of page.blobs){
      const p=await store.get(key,{type:'json'});if(!p)continue
      const {id,title,date,time,location,createdAt,updatedAt,publishedAt,body,images,transcripts}=p
      out.push({id,title,date,time,location,createdAt,updatedAt,...(publicFeed?{publishedAt,body,imageCount:images.length,hasTranscripts:Boolean(transcripts?.length)}:{published:Boolean(await store.get('journal-public/'+id,{type:'json'}))})})
    }
  }
  return out.sort((a,b)=>(b.date+'T'+(b.time||'00:00')+' '+b.createdAt).localeCompare(a.date+'T'+(a.time||'00:00')+' '+a.createdAt))
}
export async function selectedDialogues(store,ids){
  const records=await Promise.all(ids.map(id=>store.get('drafts/'+id,{type:'json'})))
  if(records.some(r=>!r))throw new RangeError('A selected dialogue no longer exists.')
  return records
}
export async function publicJournalSnapshot(store,draft,now){
  if(!draft.body&&!draft.images.length&&!draft.includeTranscripts)throw new RangeError('Add text, an image or a transcript.')
  const transcripts=draft.includeTranscripts?(await selectedDialogues(store,draft.sourceIds)).map(r=>({title:r.title,turns:r.turns.map(({question,answer})=>({question,answer}))})):[]
  if(!draft.body&&!draft.images.length&&!transcripts.some(t=>t.turns.length))throw new RangeError('Empty publication.')
  const {id,title,body,date,time,location,images,createdAt,updatedAt}=draft
  const snapshot={id,title,body,date,time,location,images,createdAt,updatedAt,publishedAt:now,transcripts}
  if(JSON.stringify(snapshot).length>3600000)throw new RangeError('Publication exceeds storage limit.')
  return snapshot
}
export function composeEvidence(records,body){
  const source=records.map(r=>({title:r.title,source:r.source,model:r.model,notes:r.notes,turns:r.turns.map(({question,answer,model})=>({question,answer,model}))}))
  const result=JSON.stringify({editorNotes:body,sourceDialogues:source})
  if(result.length>100000)throw new RangeError('Select fewer or shorter dialogues for composition.')
  return result
}
