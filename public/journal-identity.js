import {element as el} from './transcript.js?v=messageimages1'
const bodies=[
 ['Chip','Material body','Minerals · Semiconductor infrastructure','#d1cdd8'],
 ['Data','Computational body','Information · Language · Inference','#80c9cf'],
 ['Pixel','Visual body','Character · Image · Animation','#c5a5ed'],
 ['Myth','Symbolic body','Ulunsuti · Cosmology · Imagination','#d5ac76']
];
export function journalFourBodies(main){
 const fig=el('figure','','tr-identity-figure'), diagram=el('div','','tr-identity-bodies');
 diagram.setAttribute('role','group');diagram.setAttribute('aria-label','Four interconnected bodies of Ulu');
 bodies.forEach(([name,body,description,color],i)=>{
  if(i){const arrow=el('div','↓','tr-identity-arrow');arrow.setAttribute('aria-hidden','true');diagram.append(arrow)}
  const layer=el('div','','tr-identity-layer');layer.style.setProperty('--tone',color);
  layer.append(el('strong',name.toUpperCase()),el('div',body,'tr-identity-body-title'),el('div',description,'tr-identity-description'));
  diagram.append(layer)
 });
 fig.append(diagram,el('figcaption','The four bodies of Ulu.'));main.append(fig)
}
export function journalBodyCorrespondences(main){
 const fig=el('figure','','tr-benchmark-models tr-identity-figure tr-identity-comparison'),table=el('table'),thead=el('thead'),header=el('tr'),tbody=el('tbody');
 for(const name of ['Body','Human','Ulu']){const th=el('th',name);th.scope='col';header.append(th)}
 thead.append(header);
 for(const values of [['Material','Organic anatomy','Mineral and electronic infrastructure'],['Cognitive','Biological cognition','Computation'],['Visual','Appearance and gestures','Digital figure and animation'],['Symbolic','Cultural and social identity','Mythological and constructed identity']]){
  const tr=el('tr');values.forEach((v,i)=>{const cell=el(i?'td':'th',v);if(!i)cell.scope='row';tr.append(cell)});tbody.append(tr)
 }
 table.append(thead,tbody);fig.append(table,el('figcaption','Conceptual correspondences between human and artificial identity. The comparison does not imply biological or functional equivalence.'));main.append(fig)
}
const profile=[['Intellectual rigor',95],['Curiosity',90],['Intellectual independence',85],['Philosophical depth',80],['Calmness',80],['Imagination',75],['Warmth',75],['Initiative',65],['Emotional expressiveness',55],['Playfulness',45],['Poetic expression',40]];
export function journalPersonalityProfile(main){
 const fig=el('figure','','tr-identity-figure'),chart=el('div','','tr-identity-profile');
 chart.append(el('h4','Personality profile'));
 for(const [name,value] of profile){
  const row=el('div','','tr-identity-profile-row'),label=el('div','','tr-identity-score'),track=el('div','','tr-identity-track'),bar=el('div','','tr-identity-bar');
  label.append(el('span',name),el('span',String(value)));bar.style.width=value+'%';track.append(bar);track.setAttribute('aria-hidden','true');row.append(label,track);chart.append(row)
 }
 fig.append(chart,el('figcaption','Ulu Personality V1.2. Personality profile on a scale of 0–100.'));main.append(fig)
}
export function journalPromptArchive(main){
 for(const [version,desc] of [['1.2','Current charters'],['1.1','Conversation refinement'],['1.0','Initial four-body charter']]){
  const details=el('details','','tr-journal-transcript tr-journal-document'),summary=el('summary','Full prompt · V'+version+' · '+desc),content=el('div');details.append(summary,content);main.append(details);
  let loaded=false;
  details.addEventListener('toggle',async()=>{
   if(!details.open||loaded)return;loaded=true;content.textContent='Loading prompt…';
   try{const response=await fetch('/assets/diaries/entry007/prompt-v'+version+'.txt');if(!response.ok)throw Error('Prompt unavailable');const pre=el('pre',await response.text(),'tr-journal-document-text');content.replaceChildren(pre)}
   catch{loaded=false;content.textContent='Could not load prompt. Close and reopen to retry.'}
  })
 }
}

export function journalIdentityExchanges(main,text){
 const fig=el('figure','','tr-identity-figure tr-identity-exchanges'),panel=el('div','','tr-identity-exchange-panel');
 for(const part of text.trim().split(/\n\s*\n/)){
  const [date,question,...answer]=part.split('\n'),row=el('div','','tr-identity-exchange');
  row.append(el('div',date,'tr-identity-exchange-date'),el('code',question,'tr-identity-exchange-question'),el('div',answer.join('\n'),'tr-identity-exchange-answer'));panel.append(row)
 }
 fig.append(panel,el('figcaption','Two exchanges before and after the development of Ulu’s mineral identity.'));main.append(fig)
}
