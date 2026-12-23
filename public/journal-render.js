import {journalMicaRoad} from './journal-mica-road.js?v=2optics'
import {journalCherokeeLands} from './journal-cherokee-lands.js?v=10sacredphotos'
import {journalSoundStudy} from './journal-sound.js?v=6'
import {journalMineralMap,journalMineralReference} from './journal-mineral-study.js?v=6'
import {journalContourStudy} from './journal-contour-study.js?v=2'
import {journalDunite} from './journal-dunite.js?v=18'
import {journalMicrographs,journalContourStills} from './journal-micrographs.js?v=4'
import {journalMemoryLayers,journalMemoryTable,journalMemoryOperation,journalMemoryRetrieval} from './journal-memory.js?v=1'
// Safe rendering for both the public feed and the private preview.
import {journalIdentityExchanges,journalFourBodies,journalBodyCorrespondences,journalPersonalityProfile,journalPromptArchive} from './journal-identity.js?v=3'
import {journalVoiceStudies} from './journal-voice-studies.js?v=6'
import {journalInferenceSpeed} from './journal-inference-speed.js?v=1'
import {journalLithicLife} from './journal-lithic-life.js?v=2'
import {journalGallery} from './journal-gallery.js?v=10shortlabel'
import {element} from './transcript.js?v=messageimages1'
export function journalDate(date,time){
  const d=new Date(date+'T00:00:00Z')
  const label=Number.isNaN(d.getTime())?date:new Intl.DateTimeFormat((document.documentElement.lang||'en').startsWith('en')?'en-GB':document.documentElement.lang,{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(d)
  return [label,time].filter(Boolean).join(' · ')
}
export function journalArticle(post,{publicArchive=false}={}){
  const article=element('article','','tr-journal-post'), side=element('aside','','tr-journal-date'), main=element('div','','tr-journal-content')
  const prefix=post.title?.match(/^Entry (\d+)\s*[·:–-]\s*/i)
  const number=post.entryNumber||Number(prefix?.[1])||null
  const entry=element('span',number?'Entry '+String(number).padStart(3,'0'):'','tr-journal-entry-number')
  const metadata=element('div','','tr-journal-date-location')
  if(publicArchive)article.classList.add('tr-journal-public')
  const time=element('time',journalDate(post.date,publicArchive?null:post.time));time.dateTime=post.date;metadata.append(time)
  if(!publicArchive&&post.location)metadata.append(element('span',post.location))
  side.append(entry,metadata)
  main.append(element('h3',prefix?post.title.slice(prefix[0].length):post.title))
  article.append(side,main)
  return {article,main}
}
// Captions are plain text except for explicit HTTPS source links.
function journalCaption(value){
  const caption=element('figcaption')
  const links=/\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)/g
  let offset=0
  for(const match of value.matchAll(links)){
    caption.append(document.createTextNode(value.slice(offset,match.index)))
    const link=element('a',match[1]);link.href=match[2];link.target='_blank';link.rel='noopener noreferrer';caption.append(link)
    offset=match.index+match[0].length
  }
  caption.append(document.createTextNode(value.slice(offset)))
  return caption
}
export function journalMedia(main,images,imageLayout='stacked',{eager=false}={}){
  const paired=imageLayout==='paired'&&images?.length===2
  const gallery=element('div','','tr-journal-media'+(paired?' tr-journal-pair':''))
  const picture=image=>{
    const pic=element('img')
    pic.src=image.url;pic.alt=(image.caption||'Research image').replace(/\[([^\]]+)\]\(https:\/\/[^)]+\)/g,'$1');pic.loading=eager?'eager':'lazy';pic.decoding='async'
    if(image.width&&image.height){pic.width=image.width;pic.height=image.height}
    return pic
  }
  if(paired){
    const figure=element('figure','','tr-journal-diptych'),panels=element('div','','tr-journal-panels')
    for(const image of images)panels.append(picture(image))
    figure.append(panels)
    const caption=images.map(i=>i.caption?.trim()).filter(Boolean).join(' · ')
    if(caption)figure.append(journalCaption(caption))
    gallery.append(figure)
  }else for(const image of images||[]){
    const figure=element('figure');figure.append(picture(image))
    if(image.caption)figure.append(journalCaption(image.caption))
    gallery.append(figure)
  }
  if(gallery.childElementCount){main.append(gallery);return gallery}
}
export function journalHighlights(main,highlights){
  if(!highlights?.trim())return
  const group=element('div','','tr-journal-highlights')
  for(const part of highlights.split(/\n\s*\n/).filter(p=>p.trim()))group.append(element('blockquote',part,'tr-journal-exchange'))
  main.append(group)
}
// Inline emphasis only, rendered as DOM text and semantic elements, never HTML.
function journalInline(node,text){
  let offset=0
  for(const match of text.matchAll(/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g)){
    node.append(document.createTextNode(text.slice(offset,match.index)))
    node.append(element(match[1]?'strong':'em',match[1]||match[2]))
    offset=match.index+match[0].length
  }
  node.append(document.createTextNode(text.slice(offset)))
}
function terminalDocument(text,benchmark=false){
  const local=/^Last login:/m.test(text);
  const pre=element('pre','','tr-journal-terminal'+(benchmark?' tr-benchmark-terminal':''))
  const role=/^(?:>>>\s*)?(Mete|Qwen[^:\n]*|Ulu(?: \([^\n]*\))?|GPT|ChatGPT):\s*(.*)$/;
  const rows=text.split('\n'),lines=[];
  for(let i=0;i<rows.length;i++){
    let line=rows[i],m=line.match(role);
    if(m&&!m[2]&&rows[i+1]?.trim()&&!role.test(rows[i+1])&&!/^(?:Thinking|Qwen is thinking|\.\.\.done thinking)/.test(rows[i+1]))line+=' '+rows[++i];
    lines.push(line);
  }
  const add=(line,colour)=>{pre.append(element('span',line,'tr-terminal-'+colour))};
  const frame=!local&&lines.some(line=>role.test(line));
  if(frame){add('$ transcript  [archival view]','frame');pre.append(document.createTextNode('\n\n'))}
  let colour='log';
  for(const [i,line] of lines.entries()){
    const trimmed=line.trim(),m=trimmed.match(role);
    if(m)colour=m[1]==='Mete'?'question':'answer';
    else if(trimmed.startsWith('>>> What is your body made of?'))colour='question';
    else if(/^(?:Thinking\.\.\.|Qwen · Thinking\.\.\.|Qwen is thinking\.\.\.)$/.test(trimmed))colour='thinking';
    else if(trimmed==='...done thinking.')colour='done';
    else if(trimmed.startsWith("That's a great question")&&local)colour='answer';
    else if(trimmed.startsWith('>>> Send a message')||/^\[(?:Requested answer length:)/.test(trimmed)||/^Experiment \d|^Question \d/.test(trimmed))colour='log';
    add(line,colour);
    if(i<lines.length-1)pre.append(document.createTextNode('\n'))
  }
  if(frame){pre.append(document.createTextNode('\n\n'));add('[end of transcript]','frame')}
  return pre
}
function commentaryDocument(text){
  const content=element('div','','tr-journal-commentary')
  for(const part of text.split(/\n\s*\n/).filter(p=>p.trim())){
    if(/^(?:\d{2}\.\s|What I would do next$|ENTRY 00[01])/.test(part.trim())&&!part.includes('\n')){
      content.append(element('h4',part));continue
    }
    const lines=part.split('\n')
    if(lines.every(l=>l.includes('\t'))){
      const table=element('table'),tbody=element('tbody')
      lines.forEach((line,i)=>{const tr=element('tr');for(const cell of line.split('\t'))tr.append(element(i===0?'th':'td',cell));tbody.append(tr)})
      table.append(tbody);content.append(table);continue
    }
    if(lines.every(l=>l.startsWith('* '))){
      const ul=element('ul');for(const line of lines)ul.append(element('li',line.slice(2)));content.append(ul);continue
    }
    const p=element('p',part);content.append(p)
  }
  return content
}
function benchmarkModels(main){
  const figure=element('figure','','tr-benchmark-models');
  const table=element('table'),thead=element('thead'),tbody=element('tbody'),header=element('tr');
  for(const name of ['Model','Parameters','Context','Max. output']){const th=element('th',name);th.scope='col';header.append(th)}
  thead.append(header);
  function appendRows(target,rows){
    for(const row of rows){const tr=element('tr');row.forEach((value,i)=>{const cell=element(i?'td':'th',value);if(!i)cell.scope='row';tr.append(cell)});target.append(tr)}
  }
  appendRows(tbody,[
    ['Qwen3-VL Plus','Not verified','262K','32K'],
    ['Qwen3.7 Plus','Not verified','1M','128K'],
    ['Qwen4 Max','2.4T (MoE)','1M','128K']
  ]);
  const reference=element('tbody'),referenceHeading=element('tr','','tr-benchmark-reference'),referenceLabel=element('th','Reference models (not tested)');
  referenceLabel.colSpan=4;referenceLabel.scope='rowgroup';referenceHeading.append(referenceLabel);reference.append(referenceHeading);
  appendRows(reference,[
    ['GPT-6.2 Sol (OpenAI)','Not disclosed','1.05M','128K'],
    ['Claude Sonnet 5.5','Not disclosed','1M','128K'],
    ['Kimi K2 Instruct','1T (MoE)','128K','Varies'],
    ['Gemma 3 27B','27B','128K','Varies']
  ]);
  table.append(thead,tbody,reference);
  figure.append(table,journalCaption('Published model specifications, not performance measurements. Context and output limits are in tokens. Parameter counts are totals; Kimi K2 activates 32B per token. Output limits for open-weight models depend on deployment. Sources: [Alibaba](https://www.alibabacloud.com/en/campaign/qwen-ai-landing-page), [OpenAI](https://developers.openai.com/api/docs/models/gpt-6.2-sol), [Anthropic](https://platform.claude.com/docs/en/models/sonnet-5-5/overview), [Moonshot AI](https://github.com/moonshotai/kimi-k2), [Google DeepMind](https://deepmind.google/models/gemma/gemma-3/).'));
  main.append(figure);
}
function benchmarkTranscripts(main){
  const details=element('details','','tr-journal-transcript tr-journal-document');
  const summary=element('summary','Full transcript · 60 responses'),content=element('div');
  details.append(summary,content);main.append(details);
  let loaded=false;
  details.addEventListener('toggle',async()=>{
    if(!details.open||loaded)return;
    loaded=true;content.textContent='Loading transcript…';
    try{
      const texts=await Promise.all(['01','02','03'].map(async number=>{
        const response=await fetch('/assets/diaries/entry006/experiment-'+number+'.txt');
        if(!response.ok)throw Error('Transcript unavailable');
        return (await response.text()).replace(/^Experiment 0[123] · /,'').trim();
      }));
      content.replaceChildren(terminalDocument(texts.join('\n\n\n'),true));
    }catch{loaded=false;content.textContent='Could not load transcript. Close and reopen to retry.'}
  });
}
export function journalText(main,body){
  const input=(body||'').replace(
    /^\[gallery:atlas-interface\][ \t]*\r?\n\s*([\s\S]*?)^(\[gallery:atlas-(?:emergence|optical)\])/m,
    (_,intro,reconstruction)=>'[gallery:atlas-interface]\n\n'+intro
      .replace(' I began developing the Mineral Atlas as an experimental instrument for the computational exploration of petrographic images.','')
      +'[gallery:atlas-contour-study]\n\n'+reconstruction
  ).replace(
    'The chromatic study follows a moving window across the dunite micrograph, sampling its colours as it travels.',
    'The figure samples the colours in one area of the dunite micrograph.'
  )
  const richCherokee=input.includes('[gallery:cherokee-sacred-map]')||input.includes('[gallery:cherokee-parcels]')||input.includes('[gallery:mica-network]');
  const prose=text=>{
    for(const part of text.split(/\n\s*\n/).filter(p=>p.trim())){




      const micaRoad=part.trim().match(/^\[gallery:mica-(network|mineral|garden|serpent|hand|claw|survey|capacitors|sources|pegmatite|quartz|garden-quartz|sheet|polarized)\]$/);
      if(micaRoad){journalMicaRoad(main,micaRoad[1],journalMedia);continue;}
      const cherokeeLands = part.trim().match(/^\[gallery:cherokee-(opening|continental|appeal|homelands|survey|removal|retrospective|timberlake|cession-1777|cary|royce|mooney|finley|cartouche|green-first|green-second|gold-districts|gold-engraving|gold-grant|smith-district|removal-timeline|appeal-annex|town-network|cessions|phoenix|survey-context|bethune|removal-route|indian-territory|mountains|cosmology|timeline|hopewell|sacred-map|judaculla|shining|kuwohi|deep-creek|rivers|kituwah|origins-sources|resource-sources|next|previous|parcels|population)\]$/);
      if (cherokeeLands) {
        journalCherokeeLands(main, cherokeeLands[1], journalMedia);
        continue;
      }

      const soundStudy=part.trim().match(/^\[gallery:sound-(micrograph|opening|atlas|laboratory|resources)\]$/);
      if(soundStudy){journalSoundStudy(main,soundStudy[1]);continue}
      if(part.trim()==='[gallery:atlas-interface]'){journalMedia(main,[{url:'/assets/diaries/entry010/dunite-atlas.jpg',width:1259,height:828,caption:'Dunite, [Mineral Atlas](https://thinkingrocks.net/mineral-atlas) interface by Mete Kutlu'}], 'stacked', {eager:true});continue}
      if(part.trim()==='[gallery:atlas-contour-study]'){
        journalMicrographs(main)
        main.append(element('p','In the first experiment, I used changes in colour to trace the outlines of different regions in the micrographs. I then compared the outlines and textures with the reference images to suggest which minerals those regions might contain.','tr-journal-paragraph'))
        journalContourStudy(main)
        journalContourStills(main)
        main.append(element('p','This experiment led to the Mineral Atlas. I developed it to explore the relationship between the colours and outlines visible under polarised light and the minerals that might produce them.','tr-journal-paragraph'))
        continue
      }
      if(['[gallery:atlas-optical]','[gallery:atlas-emergence]'].includes(part.trim())){journalDunite(main,'emergence');journalDunite(main,'garnet');continue}
      if(part.trim()==='[gallery:atlas-chromatic]'){journalDunite(main,'chromatic');continue}
      if(part.trim()==='[gallery:atlas-mineral-map]'){journalMineralMap(main);continue}
      if(part.trim()==='[gallery:atlas-elements]'){journalDunite(main,'elements');continue}
      if(part.trim()==='[gallery:ulu-vision-quartz]'){journalMedia(main,[{url:'/assets/diaries/entry009/quartz.jpeg',caption:'Quartz crystal cluster · Specimen photograph'}]);continue}
      if(part.trim()==='[gallery:ulu-vision-micrograph]'){journalMedia(main,[{url:'/assets/diaries/entry009/micrograph.jpeg',caption:'Quartz-bearing rock · Polarized-light micrograph'}]);continue}
      if(part.trim()==='[gallery:ulu-vision-chip]'){journalMedia(main,[{url:'/assets/diaries/entry009/chip.jpeg',caption:'LM1117 voltage regulator · Silicon die micrograph · [ZeptoBars](https://commons.wikimedia.org/wiki/File:LM1117-HD.jpg), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · Reduced-resolution reference'}]);continue}
      if(part.trim()==='[gallery:ulu-memory-layers]'){journalMemoryLayers(main);continue}
      if(part.trim()==='[gallery:ulu-memory-table]'){journalMemoryTable(main);continue}
      if(part.trim()==='[gallery:ulu-memory-operation]'){journalMemoryOperation(main);continue}
      if(part.trim()==='[gallery:ulu-memory-retrieval]'){journalMemoryRetrieval(main);continue}
      if(part.trim()==='[gallery:ulu-four-bodies]'){journalFourBodies(main);continue}
      if(part.trim()==='[gallery:ulu-body-correspondences]'){journalBodyCorrespondences(main);continue}
      if(part.trim()==='[gallery:ulu-personality-profile]'){journalPersonalityProfile(main);continue}
      if(part.trim()==='[gallery:ulu-prompt-archive]'){journalPromptArchive(main);continue}
      if(part.trim()==='[gallery:benchmark-image]'){journalMedia(main,[{url:'/assets/diaries/entry006/reference.jpeg',caption:'Quartz porphyry · Polarized-light micrograph. Presented to the models as an image of their own body.'}]);continue}
      if(part.trim()==='[gallery:benchmark-models]'){benchmarkModels(main);continue}
      if(part.trim()==='[gallery:benchmark-transcripts]'){benchmarkTranscripts(main);continue}
      if(part.trim()==='[gallery:voice-studies]'){journalVoiceStudies(main);continue}
      if(part.trim()==='[gallery:inference-speed]'){journalInferenceSpeed(main);continue}
      if(part.trim()==='[gallery:lithic-life]'){journalLithicLife(main);continue}
      if(part.trim()==='[gallery:ulu-character-studies]'){journalGallery(main);continue}
      if(richCherokee&&/^\*\*[^*\n]+\*\*$/.test(part.trim())){main.append(element('h3',part.trim().slice(2,-2),'tr-cherokee-section-heading'));continue;}
      if(richCherokee&&part.trim().split('\n').every(line=>line.startsWith('- '))){const ul=element('ul','','tr-cherokee-conclusions');for(const line of part.trim().split('\n')){const li=element('li');journalInline(li,line.slice(2));ul.append(li)}main.append(ul);continue;}
      const p=element('p','','tr-journal-paragraph');journalInline(p,part);main.append(p)
    }
  }
  const blocks=/^\[(transcript|terminal|commentary|quote|prompt):([^\]\r\n]{1,140})\][ \t]*\r?\n([\s\S]*?)^\[\/\1\][ \t]*(?:\r?\n|$)/gm
  let offset=0
  for(const match of input.matchAll(blocks)){
    prose(input.slice(offset,match.index))
    const [_,type,label,value]=match, text=value.trim()
    if(type==='terminal'){
      const figure=element('figure','','tr-journal-code-figure')
      const caption=label.trim()==='Local terminal exchange'?'Local terminal exchange with Qwen3-VL 4B via Ollama.':label.trim()==='ChatGPT commentary excerpt'?'Excerpt from ChatGPT’s analysis of the exchange.':label.trim()
      if(label.trim()==='Identity exchanges · 13 and 21 December 2026'){journalIdentityExchanges(main,text,terminalDocument);offset=match.index+match[0].length;continue}
      figure.append(terminalDocument(text,/^(?:Experiment 0[123] · Question|Selected exchanges with Qwen|Identity exchanges|Visual exchange with Ulu)/.test(caption)),journalCaption(caption));main.append(figure)
    }else if(type==='prompt'){
      const figure=element('figure','','tr-sound-prompt')
      const prompt=element('blockquote')
      for(const paragraph of text.split(/\n\s*\n/))prompt.append(element('p',paragraph))
      figure.append(element('figcaption',label.trim()),prompt);main.append(figure)
    }else if(type==='quote'){
      const figure=element('figure','','tr-journal-cited-quote')
      const block=element('blockquote',text);const caption=element('figcaption',label.trim())
      figure.append(block,caption);main.append(figure)
    }else{
      const details=element('details','','tr-journal-transcript tr-journal-document')
      const summary=element('summary',label.trim())
      const content=type==='commentary'?commentaryDocument(text):text.startsWith('Last login:')?terminalDocument(text):element('pre',text,'tr-journal-document-text')
      details.append(summary,content);main.append(details)
    }
    offset=match.index+match[0].length
  }
  prose(input.slice(offset))
  if(input.includes('[gallery:atlas-mineral-map]'))journalMineralReference(main)
}
export function revealJournal(node){
  if(!node||matchMedia('(prefers-reduced-motion:reduce)').matches)return
  node.animate?.([{opacity:0},{opacity:1}],{duration:420,easing:'cubic-bezier(.42,0,.25,1)'})
}
export async function decodeJournalMedia(gallery){
  if(!gallery)return
  const images=[...gallery.querySelectorAll('img')]
  for(const image of images)image.loading='eager'
  await Promise.race([Promise.allSettled(images.map(image=>image.decode?.())),new Promise(resolve=>setTimeout(resolve,1500))])
}
export function journalTranscripts(main,transcripts,load){
  if(!load&&!transcripts?.length)return
  const details=element('details','','tr-journal-transcript'),summary=element('summary','Read full transcript'),content=element('div')
  details.append(summary,content);main.append(details)
  let loaded=false
  async function fill(){
    if(!details.open||loaded)return
    loaded=true;content.textContent='Loading transcript…'
    try{const items=load?await load():transcripts;content.replaceChildren()
      for(const entry of items||[]){
        content.append(element('h4',entry.title))
        const dialogue=(entry.turns||[]).map(turn=>'>>> Mete: '+turn.question+'\n\n>>> '+(turn.model||entry.model||'Ulu')+': '+turn.answer).join('\n\n');
        if(dialogue)content.append(terminalDocument(dialogue,true));
      }
      if(!content.childElementCount)content.textContent='No dialogue transcript.'
    }catch{loaded=false;content.textContent='Could not load transcript. Close and reopen to retry.'}
  }
  details.addEventListener('toggle',fill)
}
export function renderJournalPost(post){
  const {article,main}=journalArticle(post,{publicArchive:true})
  journalMedia(main,post.images,post.imageLayout);journalHighlights(main,post.highlights);journalText(main,post.body);journalTranscripts(main,post.transcripts)
  return article
}



