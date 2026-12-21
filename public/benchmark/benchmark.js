const $=id=>document.getElementById(id)
const requestedExperiment=new URLSearchParams(location.search).get('experiment')
const experiment=['01','02','03'].includes(requestedExperiment)?requestedExperiment:'01'
const experimentTitles={'01':'Model benchmark','02':'Material Self-Perception','03':'Material Embodiment and Artificial Cognition'}
const experimentLinks={'01':'one','02':'two','03':'three'}
const criteria=['Accuracy','Depth','Originality','Clarity','Research value']
let config, order=[], results={}, image='', imageName='', revealed=false, running=false, loadingImage=false, controller, runMode=null, createdAt
const cells=new Map()
const needsImage=()=>config?.questions.some(q=>q.image)??true
const blocked=()=>running||loadingImage||(needsImage()&&!image)
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function name(model){return revealed?model:'Model '+String.fromCharCode(65+order.indexOf(model))}
function setError(text=''){$('error').textContent=text}
async function request(path,body,signal){const res=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal}:{signal});if(!res.ok){const err=await res.json().catch(()=>({}));throw new Error(err.error||'HTTP '+res.status)}return res}
async function open(){try{config=await (await request('benchmark?experiment='+experiment)).json();if((config.experiment??'01')!==experiment)throw new Error('Experiment '+experiment+' is not deployed yet. Please reload shortly.');$('login').hidden=true;$('lab').hidden=false;order=shuffle([...config.models]);$('experiment-title').textContent='Experiment '+experiment+' · '+experimentTitles[experiment];$('image-setup').hidden=!needsImage();$('experiment-'+experimentLinks[experiment]).setAttribute('aria-current','page');$('run').textContent='Run all '+config.questions.length+' questions ('+config.questions.length*config.models.length+' requests)';render();}catch(e){$('login').hidden=false;setError(e.message)}}
$('login-form').onsubmit=async e=>{e.preventDefault();setError();try{await request('login',{password:$('password').value});$('password').value='';await open()}catch(e){setError(e.message)}}
function render(){
 $('results').replaceChildren();cells.clear()
 for(const q of config.questions){const section=el('section',undefined,'question'),head=el('div',undefined,'heading'),title=el('h2',q.id+'. '+q.title),btn=el('button','Run question');btn.onclick=()=>run([q]);btn.disabled=blocked();head.append(title,btn);section.append(head,el('p',q.text+' ('+q.words+' words or fewer.)'));const grid=el('div',undefined,'answers')
 for(const m of order){const key=q.id+':'+m,card=el('article',undefined,'answer'),h=el('h3',name(m)),response=el('div','Not tested','response'),metrics=el('div','','metrics'),ratings=el('div',undefined,'ratings'),notes=el('textarea',undefined,'rating-notes');notes.placeholder='Optional evaluation notes';notes.rows=2;notes.setAttribute('aria-label','Evaluation notes for '+name(m)+' question '+q.id)
 const cell={h,response,metrics,ratings,notes};cells.set(key,cell);notes.oninput=()=>{if(results[key])results[key].notes=notes.value};notes.disabled=true
 for(const c of criteria){const label=el('label',c),select=el('select');select.setAttribute('aria-label',c+' for '+name(m)+' question '+q.id);select.append(new Option('–',''));for(let i=1;i<=5;i++)select.append(new Option(String(i),String(i)));select.disabled=true;select.onchange=()=>{if(results[key])results[key].ratings[c]=select.value?Number(select.value):null};label.append(select);ratings.append(label)}
 card.append(h,response,metrics,ratings,notes);grid.append(card)}
 section.append(grid);$('results').append(section)}
 refresh()
}
function refresh(){for(const [key,c] of cells){const m=key.slice(key.indexOf(':')+1),r=results[key];c.h.textContent=name(m);c.response.textContent=r?.error||r?.answer||'Not tested';c.metrics.textContent=r&&!r.error?('First text: '+(r.firstText??'—')+' s · Complete: '+r.complete+' s · Input: '+(r.usage?.prompt_tokens??'—')+' · Output: '+(r.usage?.completion_tokens??'—')+' tokens'+(r.finishReason==='length'?' · Truncated':'')):'';c.notes.disabled=!r||!!r.error;c.notes.value=r?.notes||'';[...c.ratings.querySelectorAll('select')].forEach((s,i)=>{s.disabled=!r||!!r.error;s.value=r?.ratings?.[criteria[i]]??''})}
 $('run').disabled=blocked();$('stop').disabled=!running;$('export').disabled=!Object.keys(results).length;$('mode').disabled=running||Object.keys(results).length>0;$('upload').disabled=running||Object.keys(results).length>0;for(const b of document.querySelectorAll('.heading button'))b.disabled=blocked()
}
function setImage(source,w,h,label){
 if(!w||!h)throw new Error('The image could not be decoded.')
 const canvas=document.createElement('canvas'),scale=Math.min(1,768/Math.max(w,h))
 canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image processing is unavailable.')
 ctx.fillStyle='#101014';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(source,0,0,canvas.width,canvas.height)
 let jpeg=canvas.toDataURL('image/jpeg',.84);if(jpeg.length>380000)jpeg=canvas.toDataURL('image/jpeg',.6)
 if(jpeg.length>380000||!jpeg.startsWith('data:image/jpeg;base64,'))throw new Error('Image is too large or could not be converted. Choose a smaller JPEG or PNG.')
 image=jpeg;imageName=label;$('preview').src=image;$('preview').hidden=false;$('image-status').textContent='Selected: '+label
}
function readImageFile(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Could not read the selected file.'));reader.onabort=()=>reject(new Error('Image reading cancelled.'));reader.readAsDataURL(file)})}
function decodeImage(src){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Unsupported or unreadable image. Try exporting it as JPEG or PNG.'));img.src=src})}
let uploadSequence=0
$('upload').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 const seq=++uploadSequence;loadingImage=true;image='';imageName='';$('preview').hidden=true;$('image-status').textContent='Loading '+f.name+'…';setError();refresh()
 try{const img=await decodeImage(await readImageFile(f));if(seq!==uploadSequence)return;setImage(img,img.naturalWidth,img.naturalHeight,f.name)}
 catch(e){if(seq!==uploadSequence)return;$('image-status').textContent='Image not selected: '+e.message;setError(e.message)}
 finally{if(seq===uploadSequence){loadingImage=false;refresh()}}
}
const seconds=v=>Number((v/1000).toFixed(2))
async function one(q,model,thinking,signal){const key=q.id+':'+model;const t=performance.now();const res=await request('benchmark',{model,questionId:q.id,thinking,experiment,...(q.image?{image}:{})},signal);const reader=res.body.getReader(),decoder=new TextDecoder();let pending='',answer='',firstText=null,usage=null,finishReason=null,actualModel=null,doneMarker=false
 function parse(line){if(!line.startsWith('data:'))return;const raw=line.slice(5).trim();if(raw==='[DONE]'){doneMarker=true;return};if(!raw)return;const v=JSON.parse(raw);if(v.error)throw new Error('Provider stream error: '+(v.error.code||'unknown'));if(v.usage)usage=v.usage;if(v.model)actualModel=v.model;const c=v.choices?.[0];if(c?.finish_reason)finishReason=c.finish_reason;const chunk=c?.delta?.content;if(typeof chunk==='string'&&chunk){if(firstText===null)firstText=seconds(performance.now()-t);answer+=chunk}}
 try{while(true){const {done,value}=await reader.read();if(done)break;pending+=decoder.decode(value,{stream:true});const lines=pending.split('\n');pending=lines.pop();for(const line of lines)parse(line)}pending+=decoder.decode();if(pending.trim())parse(pending)}finally{await reader.cancel().catch(()=>{})}
 if(!answer.trim()||(!doneMarker&&!finishReason))throw new Error('Incomplete or empty response.')
 return {questionId:q.id,model,actualModel,thinking,answer,firstText,complete:seconds(performance.now()-t),usage,finishReason,ratings:{},notes:''}
}
async function run(questions){if(blocked())return;running=true;setError();controller=new AbortController();if(runMode===null){runMode=$('mode').value==='true';createdAt=new Date().toISOString()}refresh();let completed=0;const jobs=questions.flatMap(q=>shuffle([...order]).map(model=>({q,model}))).filter(({q,model})=>!results[q.id+':'+model]||results[q.id+':'+model].error)
 try{for(const {q,model} of jobs){if(controller.signal.aborted)break;$('progress').textContent='Running question '+q.id+' · '+name(model)+' · '+completed+'/'+jobs.length;try{results[q.id+':'+model]=await one(q,model,runMode,controller.signal)}catch(e){if(controller.signal.aborted)break;results[q.id+':'+model]={questionId:q.id,model,thinking:runMode,error:e.message}}completed++;refresh()}}finally{running=false;refresh();$('progress').textContent=(controller.signal.aborted?'Stopped. ':'Finished batch. ')+Object.values(results).filter(r=>!r.error).length+' successful responses · '+Object.values(results).filter(r=>r.error).length+' errors. Export to preserve the experiment.'}}
$('run').onclick=()=>run(config.questions);$('stop').onclick=()=>controller?.abort();$('reveal').onclick=()=>{revealed=!revealed;$('reveal').textContent=revealed?'Hide model names':'Reveal models';refresh()}
$('export').onclick=()=>{const data={version:config.version,experiment,createdAt,exportedAt:new Date().toISOString(),settings:{...config.settings,thinking:runMode},questions:config.questions,reference:needsImage()?{name:imageName,jpeg:image}:null,blindMapping:Object.fromEntries(order.map((m,i)=>[String.fromCharCode(65+i),m])),responses:Object.values(results)};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='thinking-rocks-benchmark-'+experiment+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
open()
