import {element as el} from './transcript.js?v=messageimages1'
const layers=[
 ['Constitutive','Identity · Personality · Founding principles','#c5a5ed','Identity and personality prompts','Defines who it is.'],
 ['Working','Conversation · Immediate context','#80c9cf','Last eight conversational exchanges','Follows what we are discussing.'],
 ['Experiential','Encounters · Observations · Errors · Discoveries','#d5ac76','Saved conversations and research encounters','Recalls what we have experienced.'],
 ['Editorial','Interpretations · Syntheses · Research conclusions','#d1cdd8','Published or approved diary entries','Recalls what we have concluded.']
];
function box(title,description,color){
 const node=el('div','','tr-identity-layer tr-memory-box');node.style.setProperty('--tone',color);
 node.append(el('strong',title));
 if(description)node.append(el('div',description,'tr-identity-description'));
 return node;
}
function arrow(){
 const a=el('div','↓','tr-identity-arrow');a.setAttribute('aria-hidden','true');return a;
}
export function journalMemoryLayers(main){
 const fig=el('figure','','tr-identity-figure'),diagram=el('div','','tr-identity-bodies tr-memory-layers');
 diagram.setAttribute('role','group');diagram.setAttribute('aria-label','Four forms of memory');
 for(const [name,desc,color] of layers)diagram.append(box(name+' memory',desc,color));
 fig.append(diagram,el('figcaption','The four layers of Ulu’s memory architecture.'));main.append(fig);
}
function tableFigure(main,headers,rows,caption,variant=''){
 const fig=el('figure','','tr-benchmark-models tr-identity-figure tr-memory-table '+variant),table=el('table'),thead=el('thead'),header=el('tr'),tbody=el('tbody');
 for(const name of headers){const th=el('th',name);th.scope='col';header.append(th)}
 thead.append(header);
 for(const values of rows){const tr=el('tr');values.forEach((v,i)=>{const cell=el(i?'td':'th',v);if(!i)cell.scope='row';tr.append(cell)});tbody.append(tr)}
 table.append(thead,tbody);fig.append(table,el('figcaption',caption));main.append(fig);
}
export function journalMemoryTable(main){
 tableFigure(main,['Memory','What it contains','How it influences Ulu'],layers.map(([name,desc,color,content,effect])=>[name,content,effect]),'Four sources of context supplied to the language model.');
}
export function journalMemoryOperation(main){
 const fig=el('figure','','tr-identity-figure tr-memory-operation'),diagram=el('div','','tr-identity-bodies');
 fig.append(el('h3','How memory operates'));
 const model=box('Qwen4 Max','','#c5a5ed'),context=el('div','','tr-memory-context');
 for(const t of ['Identity instructions','Recent conversation','Retrieved experiences and conclusions','New question'])context.append(el('div',t));
 model.append(context);
 diagram.append(box('New question','','#d1cdd8'),arrow(),box('Memory search','Retrieves up to three relevant records','#80c9cf'),arrow(),model,arrow(),box('Ulu’s response','','#c5a5ed'));
 fig.append(diagram,el('figcaption','Retrieval and assembly of context for each new response.'));main.append(fig);
}
export function journalMemoryRetrieval(main){
 const heading=el('h3','Memory retrieval test');main.append(heading);
 tableFigure(main,['Question','First retrieved entry','Records'],[
 ['How did Vulkan GPU acceleration change the speed of thought?','004 · The Speed of Thought','3'],
 ['How did PCM streaming change voice synthesis?','005 · Giving a Rock a Voice','1'],
 ['What are your four bodies?','007 · Programming a Personality','2'],
 ['How did we use cellular automata?','003 · Ulunsuti, a Game of Life','1'],
 ['Why did we choose Qwen4 Max?','006 · Can You Be a Thinking Rock?','2']
 ],'Replay of the memory search on six diary texts (001 and 003–007) reconstructed from the project repository, 21 December 2026. Retrieval only; no model responses generated.','tr-memory-retrieval');
}
