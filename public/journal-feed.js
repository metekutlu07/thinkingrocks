import { api, element, renderEntry } from './transcript.js?v=messageimages1'
import { journalArticle,journalMedia,journalHighlights,journalText,journalTranscripts,revealJournal,decodeJournalMedia } from './journal-render.js?v=59mineralfrontier'

import {diaryMosaic,diaryReturn,diaryNavigation} from './journal-mosaic.js?v=17'
import {journalReferences} from './journal-references.js?v=1'

const revisions=new WeakMap();
let publicData=null,publicDataAt=0,publicDataPending=null;
const publicPostCache=new Map();
function journalLists(publicArchive){
 const load=()=>Promise.allSettled([api('journal-feed'),api('archive')]);
 if(!publicArchive)return load();
 if(publicData&&Date.now()-publicDataAt<60000)return Promise.resolve(publicData);
 if(!publicDataPending)publicDataPending=load().then(results=>{if(results.every(r=>r.status==='fulfilled')){publicData=results;publicDataAt=Date.now();publicPostCache.clear()}return results}).finally(()=>{publicDataPending=null});
 return publicDataPending;
}
function publicPost(path){
 if(!publicPostCache.has(path)){const pending=api(path).catch(err=>{publicPostCache.delete(path);throw err});publicPostCache.set(path,pending)}
 return publicPostCache.get(path);
}
// Editorial labels used consistently in the public index and entry pages.
const diaryTitles={2:'Designing Ulu’s Character',4:'Accelerated Thought',5:'Speech Optimization',8:'Memory Architecture',9:'Material Self-Recognition'};
const diaryDays={1:13,2:14,3:16,4:17,5:17,6:18,7:19,8:20,9:21,10:22};
export async function renderJournalFeed(archive,{focusId,publicArchive=false,beforeSwap}={}){
  if(!archive)return;
  const rev=(revisions.get(archive)||0)+1;revisions.set(archive,rev);
  archive.classList.add('tr-journal-feed')
  if(publicArchive)archive.dataset.diaryReady='false';
  const entry=publicArchive?new URLSearchParams(location.search).get('entry'):null;
  const current=()=>rev===revisions.get(archive);
  async function swap(content){
    if(!current()||(beforeSwap&&!await beforeSwap())||!current())return false;
    if(publicArchive)archive.closest('#research')?.classList.toggle('tr-diary-detail',!!entry);
    archive.replaceChildren(content);
    return true;
  }
  function observe(node,fn){
    if('IntersectionObserver' in window){const obs=new IntersectionObserver(items=>{if(items.some(x=>x.isIntersecting)){obs.disconnect();void fn()}},{rootMargin:'350px'});obs.observe(node)}else void fn()
  }
  try{
    const [journalResult,legacyResult]=await journalLists(publicArchive)
    if(rev!==revisions.get(archive))return;
    const fragment=document.createDocumentFragment(),firstMedia=[];
    const journal=journalResult.status==='fulfilled'?journalResult.value:[]
    const legacy=legacyResult.status==='fulfilled'?legacyResult.value:[]
    const posts=[...journal.map(p=>({...p,editorial:true})),...legacy.filter(p=>!journal.some(j=>j.id===p.id)).map(p=>({...p,date:p.entryDate||p.createdAt.slice(0,10),time:'',editorial:false}))]
    if(publicArchive)for(const post of posts){
      const entryNumber=Number(post.entryNumber),title=diaryTitles[entryNumber],day=diaryDays[entryNumber];
      if(title)post.title=title;
      if(day)post.date='2026-12-'+day;
    }
    posts.sort((a,b)=>(Number(b.entryNumber)||0)-(Number(a.entryNumber)||0)||(b.date+'T'+(b.time||'00:00')+' '+b.createdAt).localeCompare(a.date+'T'+(a.time||'00:00')+' '+a.createdAt))
    const selected=entry?posts.find(p=>String(p.entryNumber).padStart(3,'0')===entry):null;
    if(publicArchive){
      if(!entry){
        fragment.append(diaryMosaic(posts));
        if(!posts.length)fragment.append(element('p','No entries available.','tr-diary-empty'));
        await swap(fragment);return;
      }
      fragment.append(diaryReturn());
      if(!selected){fragment.append(element('p','Entry unavailable.','tr-diary-empty'));await swap(fragment);return}
    }
    for(const [index,post] of (publicArchive?[selected]:posts).entries()){
      const {article,main}=journalArticle(post,{publicArchive})
      article.dataset.postId=post.id
      const media=element('div','','tr-journal-hydrate')
      if(post.imageCount||!post.editorial)main.append(media)
      if(post.editorial){
        journalHighlights(main,post.highlights);journalText(main,post.body);
        const openingGallery=publicArchive&&main.querySelector('img[loading="eager"]')?.closest('.tr-journal-media');
        if(openingGallery)firstMedia.push(decodeJournalMedia(openingGallery));
        const soundSpecimen=publicArchive&&beforeSwap&&main.querySelector('.tr-sound-specimen');
        if(soundSpecimen)firstMedia.push(decodeJournalMedia(soundSpecimen));
      }
      let request
      const path=(post.editorial?'journal-feed':'archive')+'?id='+encodeURIComponent(post.id);
      const fetchPost=()=>request||(request=(publicArchive?publicPost(path):api(path)).catch(err=>{request=null;throw err}))
      if(post.editorial){
        if(post.imageCount){
          const hydrate=async()=>{
            try{
              const data=await fetchPost()
              if(rev!==revisions.get(archive))return
              const staging=element('div'),gallery=journalMedia(staging,data.images,data.imageLayout,{eager:true})
              await decodeJournalMedia(gallery)
              if(rev!==revisions.get(archive))return
              media.replaceChildren(...staging.childNodes)
              if(index!==0||(publicArchive&&article.isConnected))revealJournal(media)
            }catch{media.textContent='Image unavailable. Refresh to retry.'}
          }
          if(index===0)firstMedia.push(hydrate())
          else observe(article,hydrate)
        }
        if(post.hasTranscripts)journalTranscripts(main,null,async()=>(await fetchPost()).transcripts)
      }else{
        const details=element('details','','tr-journal-transcript'),summary=element('summary','Read full entry'),content=element('div');details.append(summary,content);main.append(details);
        observe(article,async()=>{try{const data=await fetchPost();journalMedia(media,data.images);journalText(media,data.notes);revealJournal(media);if(!data.turns?.length)details.hidden=true}catch{media.textContent='Entry unavailable. Refresh to retry.'}})
        details.addEventListener('toggle',async()=>{if(!details.open||content.dataset.loaded)return;content.textContent='Loading…';try{const rendered=renderEntry(await fetchPost());rendered.querySelector('h2')?.remove();content.replaceChildren(rendered);content.dataset.loaded='true'}catch{content.textContent='Could not load entry. Close and reopen to retry.'}})
      }
      if(publicArchive)journalReferences(main,post);
      fragment.append(article)
    }
    if(publicArchive)fragment.append(diaryNavigation(posts,selected));
    if(beforeSwap&&firstMedia.length)await Promise.race([Promise.all(firstMedia),new Promise(resolve=>setTimeout(resolve,1700))]);else await Promise.all(firstMedia)
    if(!await swap(fragment))return
    if(!publicArchive)revealJournal(archive)
    if(focusId){const article=[...archive.querySelectorAll('[data-post-id]')].find(a=>a.dataset.postId===focusId);if(article)article.scrollIntoView({block:'start',behavior:'smooth'})}
    if(!posts.length)archive.append(element('p',journalResult.status==='rejected'&&legacyResult.status==='rejected'?'The journal is temporarily unavailable.':'The first entries will appear here as the research unfolds.','tr-diary-empty'))
    else if(journalResult.status==='rejected'||legacyResult.status==='rejected')archive.append(element('p','Some entries are temporarily unavailable.','tr-diary-empty'))
  }catch{await swap(element('p','The journal is temporarily unavailable.','tr-diary-empty'))}
  finally{if(publicArchive&&rev===revisions.get(archive))archive.dataset.diaryReady='true'}
}



