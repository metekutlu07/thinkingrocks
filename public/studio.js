import { renderDiagram, spokenText } from './ulu-diagram.js?v=1'
import { createJournalEditor } from './journal-editor.js?v=65mineralfrontier'
import { renderJournalFeed } from './journal-feed.js?v=cherokee14frontier'
import { createUlu } from './ulu.js?v=11'
import { createNarration } from './narration.js?v=pcm2'
import { streamReply } from './reply-stream.js'
import { createVoiceControls } from './voice.js?v=qwen13pron'
import { referenceGallery } from './collection.js'
import { api, element, renderTurn } from './transcript.js?v=attachments3'
import { detectLocale, browserLocale } from './studio-language.js?v=1'
import { playMessageSound } from './studio-sound.js?v=1'
import { createBenchmark } from './studio-benchmark.js?v=5'
import { createRecordingWave } from './studio-wave.js?v=5'

const get = id => document.getElementById(id)
const status = text => { get('status').textContent = text }
const chatStatus = text => { get('chat-status').textContent = text }
let model = ''
let publications = new Map()
let entryIndex = []
let sourceShelf = new Map()
let shownStudies = 4
let galleryRevision = 0
let active = blankEntry()
let dirty = false
let busy = false
let pendingImages = []
let pendingDocument=null, recentDocument=null
let researchMode = false
let showThinking = false

const mobileStudio = matchMedia('(max-width:820px)');
createUlu()
let deviceSpeaking = false
const spokenAudio = get('spoken-reply')
const developerControl=get('developer-mode')
let developerEnabled=false
try{developerEnabled=localStorage.getItem('tr-ulu-developer-mode')==='on'}catch{}
const benchmarkOverride=new URLSearchParams(location.search).get('benchmark')
if(benchmarkOverride==='1'||benchmarkOverride==='0')developerEnabled=benchmarkOverride==='1'
developerControl.checked=developerEnabled
const benchmark=createBenchmark(get('chat'),{enabled:developerEnabled})
developerControl.addEventListener('change',()=>{
  benchmark.setEnabled(developerControl.checked)
  try{localStorage.setItem('tr-ulu-developer-mode',developerControl.checked?'on':'off')}catch{}
  requestAnimationFrame(resizeQuestion)
})
const recordingWave=createRecordingWave(get('recording-controls').querySelector('.tr-recording-wave'))
let replyTiming=null, speechTiming=null
spokenAudio.addEventListener('playing',()=>{if(!spokenAudio.hidden&&!narration.progressiveActive)speechTiming?.mark('voice started')})
spokenAudio.addEventListener('ended',()=>{if(!spokenAudio.hidden&&!narration.progressiveActive)speechTiming?.mark('voice ended')})
get('voice-locale').value=browserLocale(navigator.language)
const voice = createVoiceControls({
  onState: ({speaking,phase}) => {
    deviceSpeaking = speaking;
    const recording=get('recording-controls');
    recording.hidden=phase==='idle'; recording.dataset.phase=phase;recordingWave.phase(phase);
    get('chat').dataset.recording=phase;
    if(phase!=='listening')recording.dataset.sound='false';
    get('voice-finish').disabled=phase!=='listening';
    get('voice-cancel').disabled=phase==='idle';
    queueMicrotask(()=>refreshReplay())
  },
  onSound: active=>{get('recording-controls').dataset.sound=String(active);recordingWave.sound(active)},
  onLevel: value=>recordingWave.level(value),
  onTranscription: timing=>benchmark.recordDictation(timing),
  mic: get('voice-mic'), play: get('voice-play'), stop: get('voice-stop'), autoplay: get('voice-autoplay'),
  locale: get('voice-locale'), question: get('question'), send: get('send-question'),
  toolbar: get('voice-toolbar'), announce: text => { get('voice-status').textContent = text }
})

get('voice-cancel').onclick=()=>voice.discardRecording()
get('voice-finish').onclick=()=>voice.finishRecording()

let preferDevicePlayback = false
const narration = createNarration({
  panel: get('narration'), form: get('narration-form'), script: get('narration-script'),
  full: get('narration-full'), shorten: get('narration-draft'), example: get('narration-example'), language: get('narration-locale'),
  voice: get('narration-voice'), clips: get('narration-clips'), status: get('narration-status'),
  count: get('narration-count'), auto: get('narration-auto'), cancel: get('narration-cancel'),
  spoken: get('spoken-reply'), spokenStatus: get('spoken-reply-status'), voicePicker: get('reply-voice'),
  stopDeviceVoice: () => voice.stopSpeaking(),
  onReplySettled: () => { refreshReplay() },
  allowAutoReply:()=>get('voice-autoplay').checked&&!get('notebook-view').hidden,
  onReplyFailed: (answer,timing) => { if(timing&&timing!==speechTiming)return; if(timing?.mode!=='Manual read'&&!get('voice-autoplay').checked)return; if(voice.canSpeak){ preferDevicePlayback = true; get('spoken-reply-status').textContent += ' Trying device voice instead. Tap Read reply aloud again for direct device playback.'; voice.speak(answer,timing) } }
})

get('voice-mic').addEventListener('click', () => {
  narration.pause()
}, {capture:true})

const questionInput=get('question'), conversation=get('conversation'), historyToggle=get('studio-history-toggle');
function resizeQuestion(keepBottom=true){
  if(!questionInput.getClientRects().length)return;
  const style=getComputedStyle(questionInput), line=parseFloat(style.lineHeight)||24,
    extra=parseFloat(style.paddingTop)+parseFloat(style.paddingBottom)+parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth);
  const oldBottom=conversation.scrollHeight-conversation.scrollTop-conversation.clientHeight<50;
  questionInput.style.height='auto';
  const limit=Math.min(line*7+extra,Math.max(line+extra,window.innerHeight*.32));
  const size=Math.max(line+extra,Math.min(questionInput.scrollHeight+parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth),limit));
  questionInput.style.height=size+'px';questionInput.style.overflowY=questionInput.scrollHeight>size+1?'auto':'hidden';
  if(oldBottom&&keepBottom!==false)conversation.scrollTop=conversation.scrollHeight;
}
questionInput.addEventListener('input',resizeQuestion);
questionInput.addEventListener('keydown',event=>{
  if(event.key!=='Enter'||event.shiftKey||event.isComposing||event.keyCode===229)return;
  event.preventDefault();
  if(!busy&&!voice.recording&&(questionInput.value.trim()||pendingImages.length||pendingDocument))get('chat').requestSubmit();
});
window.addEventListener('resize',resizeQuestion,{passive:true});
const workspaceHeader=document.querySelector('.tr-workspace-header'), studioMain=workspaceHeader.parentElement, entrySidebar=document.querySelector('.entry-index'), uluPresence=document.querySelector('.ulu-presence'), dialoguePanel=document.querySelector('.dialogue-panel');
const mobileSlot=document.querySelector('.tr-mobile-ulu-slot'), historyBackdrop=get('studio-history-backdrop');
const workspaceBrand=workspaceHeader.querySelector('.tr-workspace-brand'), workspaceHome=workspaceBrand.querySelector('.tr-workspace-home'), workspaceActions=workspaceHeader.querySelector('.tr-workspace-actions'), sidebarFooter=entrySidebar.querySelector('.tr-mobile-sidebar-footer');
function arrangeSidebarActions(compact){
  if(compact){
    if(workspaceHome.parentElement!==sidebarFooter)sidebarFooter.append(workspaceHome,get('logout'));
  }else{
    if(workspaceHome.parentElement!==workspaceBrand)workspaceBrand.prepend(workspaceHome);
    if(get('logout').parentElement!==workspaceActions)workspaceActions.append(get('logout'));
  }
}
function setResearchMode(value,visible=false){
  researchMode=Boolean(value);showThinking=researchMode&&visible;
  get('mode-chat').setAttribute('aria-pressed',String(!researchMode));
  get('mode-research').setAttribute('aria-pressed',String(researchMode&&!showThinking));
  get('mode-thinking').setAttribute('aria-pressed',String(showThinking));
  get('question').placeholder=researchMode?'Explore with ulu…':'Talk to ulu…';
}
get('mode-chat').onclick=()=>{if(!busy&&!voice.recording)setResearchMode(false)};
get('mode-research').onclick=()=>{if(!busy&&!voice.recording)setResearchMode(true)};
get('mode-thinking').onclick=()=>{if(!busy&&!voice.recording)setResearchMode(true,true)};
function isChatView(){return !get('studio').hidden&&!get('notebook-view').hidden&&get('notebook-view').classList.contains('ulu-mode')}
function isSectionView(){return !get('studio').hidden&&get('notebook-view').hidden}
function hasStudioSidebar(){return isChatView()||isSectionView()}
const speakerSlot=document.querySelector('.tr-mobile-speaker-slot'), speakerControl=get('voice-autoplay').closest('.voice-playback'), speakerToolbar=get('voice-toolbar');
function arrangeWorkspace(){
  const chatView=isChatView(), sectionView=isSectionView(), sharedMenu=chatView||sectionView
  const root=get('studio'), workbench=get('notebook-view')
  root.classList.toggle('tr-studio-content',sectionView)
  document.body.classList.toggle('tr-studio-section',sectionView)
  entrySidebar.classList.toggle('tr-detached-sidebar',sectionView)
  const sidebarTarget=sectionView?root:workbench
  if(entrySidebar.parentElement!==sidebarTarget)sidebarTarget.prepend(entrySidebar)
  const speakerTarget=chatView&&mobileStudio.matches?speakerSlot:speakerToolbar;
  if(speakerControl.parentElement!==speakerTarget){
    if(speakerTarget===speakerToolbar)get('attach-study').after(speakerControl);
    else speakerTarget.append(speakerControl);
  }
  arrangeSidebarActions(sharedMenu)
  if(sharedMenu){
    if(workspaceHeader.parentElement!==entrySidebar)entrySidebar.prepend(workspaceHeader);
  }else if(workspaceHeader.parentElement!==studioMain){
    studioMain.insertBefore(workspaceHeader,studioMain.querySelector('.tr-studio-public'));
  }
  if(chatView&&mobileStudio.matches){
    if(uluPresence.parentElement!==mobileSlot)mobileSlot.append(uluPresence)
  }else if(chatView){
    if(uluPresence.parentElement!==entrySidebar)entrySidebar.insertBefore(uluPresence,sidebarFooter)
  }else if(uluPresence.parentElement!==dialoguePanel.parentElement){
    dialoguePanel.before(uluPresence)
  }
  entrySidebar.inert=sharedMenu&&mobileStudio.matches&&!document.body.classList.contains('tr-history-open');
}
function setHistoryOpen(open){
  open=Boolean(open&&mobileStudio.matches&&hasStudioSidebar());
  const wasOpen=document.body.classList.contains('tr-history-open');
  document.body.classList.toggle('tr-history-open',open);
  historyToggle.setAttribute('aria-expanded',String(open));
  entrySidebar.inert=hasStudioSidebar()&&mobileStudio.matches&&!open;
  if(open)get('studio-history-close').focus({preventScroll:true});
  else if(wasOpen&&hasStudioSidebar()&&mobileStudio.matches)historyToggle.focus({preventScroll:true});
}
historyToggle.addEventListener('click',()=>{if(!workspaceChanging)setHistoryOpen(historyToggle.getAttribute('aria-expanded')!=='true')});
historyBackdrop.addEventListener('click',()=>setHistoryOpen(false));
get('studio-history-close').addEventListener('click',()=>setHistoryOpen(false));
mobileStudio.addEventListener('change',()=>{if(!get('studio').hidden){setHistoryOpen(false);arrangeWorkspace();requestAnimationFrame(resizeQuestion)}});
document.addEventListener('keydown',event=>{if(event.key==='Escape')setHistoryOpen(false)});
function nearConversationBottom(){return conversation.scrollHeight-conversation.scrollTop-conversation.clientHeight<70;}
function scrollNewMessage(){conversation.scrollTo({top:conversation.scrollHeight,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})}
let playbackAnswer = ''
const autoVoice = get('voice-autoplay')
function refreshReplay(){
  const playing=Boolean(deviceSpeaking||narration.streamPlaying||(!spokenAudio.hidden&&!spokenAudio.paused&&!spokenAudio.ended))
  for(const button of conversation.querySelectorAll('.read-answer')){
    const selected=button.dataset.answer===playbackAnswer;
    button.textContent=selected&&playing?'Pause':selected&&narration.generating&&!narration.canResume?'Preparing…':'Read reply aloud';
    button.disabled=busy||voice.recording||Boolean(narration.generating&&!playing&&!(selected&&narration.canResume));
    button.setAttribute('aria-label',button.textContent);
  }
}
function playAnswer(answer){
  if(!answer || busy || narration.generating || voice.recording)return
  voice.stopSpeaking()
  narration.clearReply()
  playbackAnswer=answer
  speechTiming=benchmark.begin('Manual read');speechTiming.setChars(answer.length)
  if(preferDevicePlayback || !narration.speakText(answer,detectLocale(answer,get('voice-locale').value),speechTiming)){
    if(voice.canSpeak){if(preferDevicePlayback)get('spoken-reply-status').textContent='Using device voice. Reload the studio to retry Ethan.';voice.speak(answer,speechTiming)}
    else get('spoken-reply-status').textContent='No speech playback service is currently available.'
  }
  refreshReplay()
}
for(const event of ['loadedmetadata','playing','pause','ended','emptied','error'])spokenAudio.addEventListener(event,refreshReplay)
function toggleReply(answer){
  if(busy||voice.recording)return
  if(answer!==playbackAnswer){narration.pause();playAnswer(answer);return}
  if(deviceSpeaking){voice.stopSpeaking();refreshReplay();return}
  if(!spokenAudio.hidden&&!spokenAudio.paused&&!spokenAudio.ended){spokenAudio.pause();return}
  if(narration.streamActive){narration.toggleStream();return}
  if(narration.canResume){spokenAudio.play().catch(()=>{narration.pause();playAnswer(answer)});return}
  if(narration.progressiveActive)return
  if(!spokenAudio.hidden&&spokenAudio.getAttribute('src')&&!spokenAudio.error){if(spokenAudio.ended||!autoVoice.checked){speechTiming=benchmark.begin('Manual read');speechTiming.setChars(answer.length);speechTiming.setStatus('cached audio');speechTiming.mark('audio ready');if(spokenAudio.ended)spokenAudio.currentTime=0}spokenAudio.play().catch(()=>playAnswer(answer));return}
  playAnswer(answer)
}
function syncAutoplayLabel(){const label='Spoken answers: '+(autoVoice.checked?'On':'Off');autoVoice.parentElement.title=label;autoVoice.setAttribute('aria-label',label);autoVoice.parentElement.querySelector('.voice-playback-label').textContent=label}
syncAutoplayLabel()
autoVoice.addEventListener('change',()=>{
  syncAutoplayLabel()
  if(!autoVoice.checked){narration.pause();voice.stopSpeaking();if(speechTiming)speechTiming.setStatus('speaker off');else replyTiming?.setStatus('speaker off')}
  else replyTiming?.setStatus('speaker on')
  refreshReplay()
})
function addPlayback(article, turn) {
  if (!turn.answer) return
  const speech=turn.diagram?spokenText(turn.answer):turn.answer
  const button = element('button', 'Read reply aloud', 'read-answer')
  button.type = 'button'
  button.dataset.answer=speech
  button.onclick = () => toggleReply(speech)
  article.append(button)
}


// Safe, restrained Markdown rendering. Never interpret model output as HTML.
function inlineMarkdown(parent,value){
  const pattern=/(`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))/g;
  let start=0;
  for(const match of value.matchAll(pattern)){
    if(match.index>start)parent.append(document.createTextNode(value.slice(start,match.index)));
    const token=match[0];let node;
    if(token.startsWith('`'))node=element('code',token.slice(1,-1));
    else if(token.startsWith('**')||token.startsWith('__'))node=element('strong',token.slice(2,-2));
    else if(token.startsWith('[')){
      const parts=token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      node=element('a',parts[1]);node.href=parts[2];node.target='_blank';node.rel='noopener noreferrer';
    }else node=element('em',token.slice(1,-1));
    parent.append(node);start=match.index+token.length;
  }
  if(start<value.length)parent.append(document.createTextNode(value.slice(start)));
}
function renderMarkdown(target,value,allowDiagram=false){
  const out=document.createDocumentFragment(),lines=String(value||'').replace(/\r\n?/g,'\n').split('\n');
  let para=[],list=null,listType='',code=null,codeKind='';
  function flush(){if(!para.length)return;const p=element('p');inlineMarkdown(p,para.join('\n'));out.append(p);para=[];}
  function endList(){list=null;listType='';}
  for(const line of lines){
    if(/^\s*```/.test(line)){
      flush();endList();
      if(code){const visual=allowDiagram&&codeKind==='ulu-diagram'?renderDiagram(code.textContent):null;out.append(visual||code.parentElement);code=null;codeKind='';}
      else {const pre=element('pre');code=element('code');pre.append(code);codeKind=line.trim().slice(3).trim();}
      continue;
    }
    if(code){code.textContent+=(code.textContent?'\n':'')+line;continue;}
    const heading=line.match(/^\s*(#{1,6})\s+(.+)/),item=line.match(/^\s*([-*+]|\d+[.)])\s+(.+)/),quote=line.match(/^\s*>\s?(.*)/);
    if(!line.trim()){flush();endList();continue;}
    if(heading){flush();endList();const n=element('h'+Math.min(4,heading[1].length+1));inlineMarkdown(n,heading[2]);out.append(n);continue;}
    if(item){flush();const t=/^\d/.test(item[1])?'ol':'ul';if(t!==listType){list=element(t);out.append(list);listType=t;}const li=element('li');inlineMarkdown(li,item[2]);list.append(li);continue;}
    if(quote){flush();endList();const q=element('blockquote');inlineMarkdown(q,quote[1]);out.append(q);continue;}
    if(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)){flush();endList();out.append(element('hr'));continue;}
    endList();para.push(line);
  }
  if(code)out.append(code.parentElement);
  flush();target.replaceChildren(out);
}
function makeStudioTurn(turn){
  const row=renderTurn(turn);
  const answer=element('div','','transcript tr-ulu-answer');
  row.answer.replaceWith(answer);row.answer=answer;renderMarkdown(answer,turn.answer,turn.diagram===true);
  const thinking=element('pre',turn.thinking,'tr-studio-thinking');
  row.thinking.replaceWith(thinking);row.thinking=thinking;
  row.details.classList.add('tr-studio-reasoning');
  const copy=element('button','Copy reasoning','tr-thinking-copy');
  copy.type='button';copy.hidden=!turn.thinking;
  copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(turn.thinking);copy.textContent='Copied';setTimeout(()=>{copy.textContent='Copy reasoning'},1500)}
    catch{const selection=window.getSelection(),range=document.createRange();range.selectNodeContents(thinking);selection.removeAllRanges();selection.addRange(range)}
  };
  row.details.append(copy);row.copyThinking=copy;
  return row;
}

function renderStudioTurn(turn) {
  const row = makeStudioTurn(turn)
  addPlayback(row.article, turn)
  return row.article
}

function blankEntry() {
  return { title: '', notes: '', images: [], turns: [], model: '', source: 'Studio notebook', entryDate: '', location: '' }
}

function activate(session) {
  narration.configure(session.voicePreview)
  model = session.model
  get('model').textContent = model
  get('login').hidden = true
  const reveal=()=>{
    document.body.classList.remove('studio-emerging')
    document.body.classList.add('studio-revealed')
    get('chat').inert=false;requestAnimationFrame(resizeQuestion)
    setTimeout(()=>document.body.classList.remove('studio-revealed'),900)
  }
  let returning=false;
  try{returning=sessionStorage.getItem('tr-ulu-entrance-seen')==='1';sessionStorage.setItem('tr-ulu-entrance-seen','1')}catch{}
  document.body.classList.remove('studio-locked');
  get('studio').hidden=false;arrangeWorkspace();
  const memoryStatus=get('memory-status');memoryStatus.hidden=true;memoryStatus.textContent='';
  void api('memory-sync',{}).catch(()=>{memoryStatus.textContent='Memory sync unavailable; saved records are retained.';memoryStatus.hidden=false;});
  for(const id of ['logout','show-ulu','show-journal','show-diaries','new-dialogue']) get(id).hidden=false;
  if(returning){
    document.body.classList.remove('studio-emerging','studio-revealed');
    get('chat').inert=false;requestAnimationFrame(resizeQuestion);
  }else{
    reveal()
  }
}

function updateControls() {
  const snapshot = publications.get(active.id)
  get('entry-state').textContent = dirty
    ? 'Unsaved changes'
    : snapshot ? 'Published copy' : active.id ? 'Private draft' : 'New entry'
  get('publish').textContent = snapshot ? 'Update public copy' : 'Publish saved entry'
  get('publish').disabled = dirty || busy
  get('unpublish').hidden = !snapshot
  get('publication').hidden = !active.id
  get('delete-entry').disabled = busy || Boolean(snapshot)
  get('new-dialogue').disabled = busy
  get('image-count').textContent = active.images.length + ' / 3'
  for (const id of ['save-button', 'reset', 'new-entry', 'logout', 'unpublish', 'image-files']) {
    get(id).disabled = busy || (id === 'image-files' && active.images.length >= 3)
  }
  for (const input of document.querySelectorAll('#chat button, #chat input, #chat textarea, #import button, #images input, #images button, #entries button')) {
    input.disabled = busy
  }
  get('chat-image-files').disabled=busy||(pendingImages.length>=3&&Boolean(pendingDocument));
  get('attach-study').disabled=busy||(pendingImages.length>=3&&Boolean(pendingDocument));
  get('title').readOnly = busy
  if(get('entry-date'))get('entry-date').readOnly=busy
  if(get('entry-location'))get('entry-location').readOnly=busy
  get('notes').readOnly = busy
  voice.setBusy(busy)
  refreshReplay()
}

function setBusy(value) {
  busy = value
  updateControls()
}

function change() {
  dirty = true
  updateControls()
}

function renderImages() {
  const figures = active.images.map((image, index) => {
    const figure = element('figure')
    const picture = element('img')
    picture.src = image.url
    picture.alt = image.caption || 'Study image ' + (index + 1)
    const caption = element('input')
    caption.type = 'text'
    caption.placeholder = 'Caption or specimen reference'
    caption.maxLength = 220
    caption.value = image.caption
    caption.setAttribute('aria-label', 'Caption for image ' + (index + 1))
    caption.oninput = () => {
      image.caption = caption.value
      picture.alt = image.caption || 'Study image ' + (index + 1)
      change()
    }
    const remove = element('button', 'Remove image')
    remove.type = 'button'
    remove.onclick = () => {
      active.images.splice(index, 1)
      renderImages()
      change()
    }
    figure.append(picture, caption, remove)
    return figure
  })
  get('images').replaceChildren(...figures)
  renderPendingImages()
}

function renderPendingImages(){
  get('chat-images').replaceChildren(...pendingImages.map((image,index)=>{
    const item=element('div','','chat-image'); const img=element('img'); img.src=image.url; img.alt=image.caption || 'Study image'; const remove=element('button','×'); remove.type='button'; remove.setAttribute('aria-label','Remove image '+(index+1)); remove.disabled=busy; remove.onclick=()=>{if(busy)return;pendingImages.splice(index,1);renderPendingImages();updateControls()}; item.append(img,remove); return item
  }))
  if(pendingDocument){const chip=element('div','','ulu-document-chip');chip.append(element('span',pendingDocument.name+(pendingDocument.truncated?' (partial text)':'')));const remove=element('button','×');remove.type='button';remove.disabled=busy;remove.setAttribute('aria-label','Remove document');remove.onclick=()=>{pendingDocument=null;renderPendingImages();updateControls()};chip.append(remove);get('chat-images').append(chip)}
}

function openEntry(entry) {
  
  voice.close()
  benchmark.clear();replyTiming=null;speechTiming=null
  playbackAnswer=''
  active = { ...blankEntry(), ...entry }
  pendingImages=[];pendingDocument=null;recentDocument=null
  rememberEntry()
  const previousTurn=active.turns.at(-1)
  if(previousTurn)get('voice-locale').value=detectLocale(previousTurn.answer,detectLocale(previousTurn.question,get('voice-locale').value))
  voice.setLatest(previousTurn?.diagram?spokenText(previousTurn.answer):previousTurn?.answer)
  narration.setLatest(previousTurn?.diagram?spokenText(previousTurn.answer):previousTurn?.answer)
  narration.clearReply()
  refreshReplay()
  dirty = false
  get('title').value = active.title
  if(get('entry-date'))get('entry-date').value=active.entryDate||''
  if(get('entry-location'))get('entry-location').value=active.location||''
  get('notes').value = active.notes
  get('question').value = ''; resizeQuestion()
  get('use-material').checked = Boolean(active.images.length)
  get('publish-thinking').checked = Boolean(publications.get(active.id)?.hasThinking)
  get('conversation').replaceChildren(...active.turns.map(renderStudioTurn))
  renderImages()
  for (const button of get('entries').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.id === active.id))
  }
  chatStatus('')
  updateControls()
}

let entriesRevision=0
async function refreshEntries() {
  const revision=++entriesRevision
  const [entries, published] = await Promise.all([api('entries'), api('archive')])
  if(revision!==entriesRevision)return
  publications = new Map(published.map(entry => [entry.id, entry]))
  entryIndex = entries
  const buttons = entries.map(entry => {
    const button = element('button', '', 'entry-link')
    button.type = 'button'
    button.dataset.id = entry.id
    button.setAttribute('aria-pressed', String(entry.id === active.id))
    button.append(element('strong', entry.title), element('span', publications.has(entry.id) ? 'Published copy' : 'Draft', 'meta'))
    button.onclick = () => selectEntry(entry.id)
    const source = element('button', '＋')
    source.type = 'button'
    source.className = 'pin-entry'
    source.setAttribute('aria-label', 'Add ' + entry.title + ' to dialogue sources')
    source.onclick = () => addSource(entry)
    const row = element('div', '', 'index-row')
    row.append(button, source)
    if(!publications.has(entry.id)){
      const remove=element('button','','tr-delete-dialogue');
      remove.type='button';remove.setAttribute('aria-label','Delete dialogue: '+entry.title);remove.title='Delete dialogue';
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.6');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5');svg.append(path);remove.append(svg);
      remove.onclick=()=>deletePrivateEntry(entry.id,entry.title);row.append(remove);
    }
    return row
  })
  get('entries').replaceChildren(...(buttons.length ? buttons : [element('p', 'No saved entries yet.', 'meta')]))
  updateControls()
}

async function selectEntry(id) {
  if (busy) return
  if (id === active.id) { await navigateWorkspace('chat'); return }
  if (!canLeave()) return
  setBusy(true)
  try {
    openEntry(await api('entries?id=' + encodeURIComponent(id)))
    await navigateWorkspace('chat')
    requestAnimationFrame(()=>{conversation.scrollTop=conversation.scrollHeight});
    status('')
  } catch (error) { status(error.message) }
  finally { setBusy(false) }
}

function addSource(entry) {
  if (busy) return
  if (!sourceShelf.has(entry.id) && sourceShelf.size >= 3) {
    status('Remove a source before adding another. Each question can use up to three archive sources.')
    return
  }
  sourceShelf.set(entry.id, entry.title)
  renderSources()
  switchView(false)
  status('Added to dialogue sources.')
}

function renderSources() {
  const panel = get('sources')
  panel.hidden = sourceShelf.size === 0
  panel.replaceChildren(element('p', 'Sources for the next question', 'meta'))
  for (const [id, title] of sourceShelf) {
    const button = element('button', title + ' ×')
    button.type = 'button'
    button.setAttribute('aria-label', 'Remove source ' + title)
    button.onclick = () => {
      if (busy) return
      sourceShelf.delete(id)
      renderSources()
    }
    panel.append(button)
  }
}

function switchView(collection, notebook = false, journalView = false, diariesView = false, focusId) {
  if(journalEditor.busy)return
  
  document.body.classList.remove('show-ulu-settings')
  if (collection||journalView||diariesView) { voice.close(); narration.pause() }
  document.body.classList.toggle('tr-studio-diaries',diariesView)
  get('diaries-view').hidden=!diariesView
  get('show-diaries').setAttribute('aria-pressed',String(diariesView))
  get('journal-view').hidden=!journalView
  get('show-journal').setAttribute('aria-pressed',String(journalView))
  get('collection-view').hidden = !collection
  get('notebook-view').hidden = collection||journalView||diariesView
  
  get('notebook-view').classList.toggle('ulu-mode', !notebook)
  if(!collection&&!journalView&&notebook)setResearchMode(true)
  get('show-ulu').setAttribute('aria-pressed', String(!collection&&!journalView&&!diariesView))
  
  setHistoryOpen(false);arrangeWorkspace();requestAnimationFrame(resizeQuestion);
  if (collection) renderStudies()
  if (journalView) journalEditor.open()
  if (diariesView) void renderJournalFeed(get('studio-diary-feed'),{focusId})
}

async function renderStudies() {
  const revision = ++galleryRevision
  const grid = get('study-collection')
  const query = get('collection-search').value.trim().toLowerCase()
  const matches = entryIndex.filter(entry => entry.imageCount > 0 &&
    [entry.title, ...(entry.captions ?? [])].join(' ').toLowerCase().includes(query))
  get('more-studies').hidden = matches.length <= shownStudies
  grid.replaceChildren(element('p', matches.length ? 'Loading study images…' : 'No study images found. Add images to a notebook entry and save it.', 'meta'))
  if (!matches.length) return
  const fetched = await Promise.allSettled(matches.slice(0, shownStudies).map(entry => api('entries?id=' + encodeURIComponent(entry.id))))
  if (revision !== galleryRevision) return
  grid.replaceChildren()
  for (const result of fetched) {
    if (result.status !== 'fulfilled') {
      grid.append(element('p', 'An entry could not be loaded.', 'meta'))
      continue
    }
    const entry = result.value
    for (const image of entry.images) {
      const card = element('article', '', 'specimen')
      const opener = element('button', '', 'specimen-image')
      opener.type = 'button'
      opener.setAttribute('aria-label', 'Open ' + (image.caption || entry.title) + ' in notebook')
      opener.onclick = () => selectEntry(entry.id)
      const picture = element('img')
      picture.src = image.url
      picture.alt = image.caption || 'Study image'
      picture.loading = 'lazy'
      opener.append(picture)
      const info = element('div', '', 'specimen-details')
      const use = element('button', 'Add to dialogue')
      use.type = 'button'
      use.onclick = () => addSource(entry)
      info.append(element('p', entry.title, 'meta'), element('h3', image.caption || 'Study image'), use)
      card.append(opener, info)
      grid.append(card)
    }
  }
}

// Close the existing mobile drawer before relocating it to the next workspace.
// Fade only the content, never the desktop sidebar or the entire document.
let workspaceChanging=false
const reducedWorkspaceMotion=matchMedia('(prefers-reduced-motion:reduce)')
const currentWorkspace=()=>!get('journal-view').hidden?'editor':!get('diaries-view').hidden?'published':'chat'
function workspaceSurfaces(view){
  const head=mobileStudio.matches?document.querySelector('.tr-mobile-studio-head'):null
  if(view==='editor')return [get('journal-view'),head].filter(Boolean)
  if(view==='published')return [get('diaries-view'),head].filter(Boolean)
  return [dialoguePanel,mobileStudio.matches?head:uluPresence].filter(Boolean)
}
async function navigateWorkspace(target,focusId){
  if(workspaceChanging||journalEditor.busy||get('studio').hidden)return
  const previous=currentWorkspace()
  if(previous===target&&!focusId){setHistoryOpen(false);return}
  workspaceChanging=true
  const drawerOpen=mobileStudio.matches&&document.body.classList.contains('tr-history-open')
  const change=()=>switchView(false,false,target==='editor',target==='published',focusId)
  const animated=!reducedWorkspaceMotion.matches&&typeof dialoguePanel.animate==='function'
  const outgoing=[]
  try{
    setHistoryOpen(false)
    if(animated){
      for(const node of workspaceSurfaces(previous))outgoing.push(node.animate([{opacity:1},{opacity:0}],{duration:drawerOpen?250:180,delay:drawerOpen?30:0,fill:'forwards',easing:'ease-in-out'}))
      await Promise.all(outgoing.map(a=>a.finished.catch(()=>{})))
    }
    if(get('studio').hidden||journalEditor.busy)return
    change()
    if(!focusId&&mobileStudio.matches)window.scrollTo(0,0)
    for(const animation of outgoing)animation.cancel()
    if(animated){
      const incoming=workspaceSurfaces(target).map(node=>node.animate([{opacity:0},{opacity:1}],{duration:360,fill:'both',easing:'cubic-bezier(.42,0,.25,1)'}))
      await Promise.all(incoming.map(a=>a.finished.catch(()=>{})))
      await new Promise(resolve=>requestAnimationFrame(resolve))
      for(const animation of incoming)animation.cancel()
    }
  }finally{for(const animation of outgoing)animation.cancel();workspaceChanging=false}
}
const journalEditor=createJournalEditor(get('journal-view'),{studyImage,onPublished:id=>void navigateWorkspace('published',id)})
get('show-diaries').onclick=()=>{if(!busy)void navigateWorkspace('published')}
get('show-journal').onclick=()=>{if(!busy)void navigateWorkspace('editor')}
get('show-ulu').onclick=()=>{if(!busy)void navigateWorkspace('chat')}
get('studio-home-chat').onclick=()=>{if(!busy)void navigateWorkspace('chat')}


get('collection-search').oninput = () => { shownStudies = 4; renderStudies() }
get('more-studies').onclick = () => { shownStudies += 4; renderStudies() }
referenceGallery(get('studio-references'), addSource)
get('suggest').onclick = () => {
  voice.close()
  if (active.notes.trim() || active.images.length) get('use-material').checked = true
  get('question').value = 'From the available research material, suggest one concrete experiment for the next session. Explain what to observe, what two possibilities it could distinguish, and which records led you to the suggestion.'
  resizeQuestion();get('question').focus()
}

function canLeave() {
  return (!dirty&&!pendingImages.length&&!pendingDocument) || confirm('Leave this entry? Unsaved changes and unsent attachments will be cleared.')
}

window.addEventListener('beforeunload', event => {
  if (!dirty&&!pendingImages.length&&!pendingDocument&&!journalEditor.dirty) return
  event.preventDefault()
  event.returnValue = true
})

if(!get('entry-date')){const anchor=get('title');const frag=document.createDocumentFragment();for(const [id,label,type] of [['entry-date','Entry date (optional)','date'],['entry-location','Location (optional)','text']]){const l=document.createElement('label');l.htmlFor=id;l.textContent=label;const input=document.createElement('input');input.id=id;input.type=type;if(type==='text'){input.maxLength=160;input.placeholder='City, region or field site'}frag.append(l,input)}anchor.after(frag)}
get('entry-date').oninput=()=>{active.entryDate=get('entry-date').value;change()}
get('entry-location').oninput=()=>{active.location=get('entry-location').value;change()}
get('title').oninput = () => { active.title = get('title').value; change() }
get('notes').oninput = () => { active.notes = get('notes').value; change() }

get('new-entry').onclick = () => {
  if (!canLeave()) return
  openEntry(blankEntry())
  status('')
  if(get('notebook-view').classList.contains('ulu-mode')) get('question').focus(); else get('title').focus()
}

async function studyImage(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 20000000) {
    throw new Error('Choose a JPG, PNG or WebP under 20 MB.')
  }
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  try {
    let edge = 1600
    while (edge >= 400) {
      const ratio = Math.min(1, edge / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
      context.fillStyle = '#090909'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const url = canvas.toDataURL('image/jpeg', 0.83)
      if (url.startsWith('data:image/jpeg;base64,') && url.length <= 380000) {
        return { url, caption: file.name.slice(0, 220) }
      }
      edge = Math.floor(edge * 0.76)
    }
    throw new Error('Could not make a study copy of this image.')
  } finally { bitmap.close() }
}

get('attach-study').onclick = () => get('chat-image-files').click()
get('chat-image-files').onchange=async event=>{
  const files=Array.from(event.target.files);event.target.value='';
  if(!files.length)return;
  const docs=files.filter(f=>/\.(pdf|docx)$/i.test(f.name)),images=files.filter(f=>!docs.includes(f));
  if(docs.length>1||(docs.length&&pendingDocument)){chatStatus('Attach one PDF or Word document per message.');return;}
  if(images.length>3-pendingImages.length){chatStatus('Attach up to three images per message.');return;}
  setBusy(true);
  try{
    for(const file of images)pendingImages.push(await studyImage(file));
    if(docs.length){
      const file=docs[0];if(file.size>3000000)throw new Error('Choose a PDF or DOCX up to 3 MB.');
      chatStatus('Extracting document text…');
      const response=await fetch('/api/document-read?name='+encodeURIComponent(file.name.slice(0,180)),{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:file});
      const result=await response.json();if(!response.ok)throw new Error(result.error||'Document could not be opened.');
      pendingDocument=result;
    }
    chatStatus(pendingDocument?.truncated?'Document partially extracted. Ulu will receive the available text.':'');
  }
  catch(error){chatStatus(error.message||'This attachment could not be opened.');}
  finally{renderPendingImages();setBusy(false);resizeQuestion();}
}
get('new-dialogue').onclick = () => { if(busy||journalEditor.busy)return;  get('new-entry').click(); void navigateWorkspace('chat') }
get('save-dialogue').onclick = async () => { if(busy)return; setBusy(true); try { await saveDialogue(); chatStatus('') } catch(error){chatStatus('Not saved: '+error.message)} finally{setBusy(false)} }
async function saveDialogue(){
  if(!active.title.trim()){active.title=(active.turns[0]?.question || 'Dialogue with Ulu').slice(0,160);get('title').value=active.title}
  const entry=await api('entries',active);active={...blankEntry(),...entry};rememberEntry();dirty=false;get('save-dialogue').hidden=true;updateControls();void refreshEntries().catch(()=>{/* Saved successfully; refresh later. */})
}
get('image-files').onchange = async event => {
  const files = Array.from(event.target.files)
  event.target.value = ''
  if (!files.length) return
  if (files.length > 3 - active.images.length) { status('Each entry holds up to three images.'); return }
  setBusy(true)
  try {
    for (const file of files) {
      active.images.push(await studyImage(file))
      change()
    }
    get('use-material').checked = true
    status('Study images attached.')
  } catch (error) { status(error.message || 'This image could not be opened.') }
  finally { renderImages(); setBusy(false) }
}

function rememberEntry(){try{if(active.id)sessionStorage.setItem('tr-ulu-last-entry',active.id);else sessionStorage.removeItem('tr-ulu-last-entry')}catch{}}
async function restoreEntry(){
  let id;try{id=sessionStorage.getItem('tr-ulu-last-entry')}catch{}
  if(!id||!entryIndex.some(entry=>entry.id===id))return;
  try{openEntry(await api('entries?id='+encodeURIComponent(id)));get('conversation').scrollTop=get('conversation').scrollHeight}catch{}
}
async function start() {
  if(document.body.dataset.shell==='true')return;
  try {
    activate(await api('session'))
    await refreshEntries();await restoreEntry()
  } catch (error) {
    if (get('studio').hidden) {try{sessionStorage.removeItem('tr-ulu-entrance-seen');sessionStorage.removeItem('tr-ulu-last-entry')}catch{}get('login').hidden = false}
    else status(error.message)
  }
}

get('login').onsubmit = async event => {
  event.preventDefault()
  const button = event.currentTarget.querySelector('button')
  button.disabled = true
  try {
    activate(await api('login', { password: get('password').value }))
    get('password').value = ''
    if(new URLSearchParams(location.search).has('enter'))history.replaceState(null,'','/studio/')
    status('')
    await refreshEntries();await restoreEntry()
  } catch (error) { status(error.message) }
  finally { button.disabled = false }
}

get('logout').onclick = async () => {
  if(journalEditor.busy||!canLeave()||(journalEditor.dirty&&!confirm('Discard unsaved journal changes?')))return
  try {
    voice.close()
    await api('logout', {})
    try{sessionStorage.removeItem('tr-ulu-entrance-seen');sessionStorage.removeItem('tr-ulu-last-entry')}catch{}
    dirty = false
    journalEditor.reset();entryIndex=[];publications.clear();sourceShelf.clear();openEntry(blankEntry());
    location.replace('/')
  } catch (error) { status(error.message) }
}

get('reset').onclick = () => {
  if (active.turns.length && !confirm('Clear the dialogue in this entry?')) return
  if (active.turns.length) change()
  voice.close()
  active.turns = []
  pendingImages=[];pendingDocument=null;recentDocument=null;renderPendingImages();updateControls()
  voice.setLatest('')
  voice.clearSpoken()
  narration.setLatest('')
  narration.clearReply()
  active.model = ''
  get('conversation').replaceChildren()
  get('question').value = ''; resizeQuestion()
  chatStatus('')
}

get('chat').onsubmit = async event => {
  event.preventDefault()
  if (busy || voice.recording) return
  if (active.turns.length >= 80) { chatStatus('This dialogue is full. Start a new dialogue.'); return }
  const draftQuestion = get('question').value.trim()
  const sentImages=pendingImages.slice(), sentDocument=pendingDocument
  const documents=sentDocument?[sentDocument]:recentDocument&&active.turns.length-recentDocument.turn<8?[recentDocument.document]:[]
  const question=draftQuestion||(sentDocument?'What is this document about?':sentImages.length?'What do you see in this image?':'')
  if (!question) return
  // Bound the saved entry payload before making a model request.
  if(JSON.stringify(active).length+JSON.stringify(sentImages).length+75000>4000000){chatStatus('This dialogue has reached its storage limit. Start a new dialogue to send more images.');return}
  replyTiming=benchmark.begin(autoVoice.checked?'Auto voice on':'Auto voice off')
  speechTiming=null
  const timing=replyTiming
  const includeNotebook=!isChatView()&&get('use-material').checked
  const materialImages=[...sentImages,...(includeNotebook?active.images:[])].slice(0,3)
  const materialNotes=includeNotebook?active.notes:''
  const material=materialImages.length||materialNotes.trim()?{notes:materialNotes,images:materialImages}:undefined
  const chatMode=!researchMode,showReasoning=showThinking
  // Keep the most recent image-bearing turn in the normal eight-turn history.
  // Never send older image payloads alongside a new image or notebook images.
  const history=active.turns.slice(-8)
  const visualIndex=materialImages.length?-1:history.reduce((last,t,i)=>t.images?.length?i:last,-1)
  const previous=history.map(({images,...t},i)=>i===visualIndex?{...t,images}:t)
  const cleanChatText=text=>text.replace(/\s*—\s*/g, ', ').replace(/;\s*/g, '. ').replace(/,\s*,/g, ',')
  const turn = { question, thinking: '', answer: '', model, usedMaterials: Boolean(material||documents.length), ...(sentDocument?{documentNames:[sentDocument.name]}:{}), ...(sentImages.length?{images:sentImages}:{}) }
  const row = makeStudioTurn(turn)
  voice.stopSpeaking()
  narration.pause()
  playbackAnswer=''
  const questionLocale=detectLocale(question,voice.spokenLocale || get('voice-locale').value)
  get('voice-locale').value=questionLocale
  const replyVoiceLocale = autoVoice.checked && !preferDevicePlayback ? narration.prepareReply(questionLocale) : ''
  if(autoVoice.checked&&!replyVoiceLocale)voice.prepareReply()
  get('spoken-reply-status').textContent=''

  setBusy(true)
  row.article.querySelector('.question').classList.add('tr-question-arriving')
  get('question').value = ''; pendingImages=[];pendingDocument=null;renderPendingImages();resizeQuestion(false)
  get('conversation').append(row.article)
  playMessageSound('outgoing')
  
  row.answer.hidden=true
  const typing=element('div','','tr-ulu-typing')
  typing.setAttribute('role','status')
  const dots=element('span','','tr-typing-dots')
  dots.setAttribute('aria-hidden','true')
  for(let i=0;i<3;i++)dots.append(element('i'))
  const typingLabel=element('span',showReasoning?'ulu is thinking':'ulu is writing','tr-typing-label');
  typing.append(dots,typingLabel)
  row.article.insertBefore(typing,row.answer)
  scrollNewMessage()
  chatStatus('')
  let reasoningFrame=0;
  const paintReasoning=()=>{reasoningFrame=0;const follow=nearConversationBottom();row.thinking.textContent=turn.thinking;row.copyThinking.hidden=!turn.thinking;if(follow)conversation.scrollTop=conversation.scrollHeight};
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question, previous, material, documents, sourceIds: [...sourceShelf.keys()],
        findRelated: true, excludeId: active.id,
        researchMode: !chatMode, showThinking: showReasoning
      })
    })
    await streamReply(response, delta => {
      if(delta.reasoning_content){
        const first=!turn.thinking;turn.thinking+=delta.reasoning_content;
        if(showReasoning){if(first){row.details.hidden=false;row.details.open=true}if(!reasoningFrame)reasoningFrame=requestAnimationFrame(paintReasoning)}
      }
      if(delta.content){
        typingLabel.textContent='ulu is writing';
        turn.answer+=delta.content
        if(turn.answer.trim())timing.mark('first text')
      }
    })
    turn.diagram=response.headers.get('X-Ulu-Diagram')==='true'
    if(chatMode&&!turn.diagram)turn.answer=cleanChatText(turn.answer)
    timing.mark('complete text');timing.setChars(turn.answer.length)
    const follow=nearConversationBottom()
    typing.remove()
    row.answer.hidden=false
    if(reasoningFrame)cancelAnimationFrame(reasoningFrame);reasoningFrame=0;
    row.details.hidden=!turn.thinking&&!showReasoning;
    if(!showReasoning)row.details.open=Boolean(turn.thinking)&&!isChatView();
    if(showReasoning&&!turn.thinking){row.details.open=true;row.thinking.textContent='The model did not return reasoning for this reply.'}
    else row.thinking.textContent=turn.thinking;
    row.copyThinking.hidden=!turn.thinking;
    renderMarkdown(row.answer,turn.answer,turn.diagram)
    row.answer.classList.add('tr-answer-arriving')
    if (!turn.answer.trim()) throw new Error('Ulu returned an empty answer. Try a shorter prompt.')
    turn.model = response.headers.get('X-Qwen-Model') || model
    try {
      turn.consulted = JSON.parse(decodeURIComponent(response.headers.get('X-Archive-Context') || '%5B%5D'))
    } catch { turn.consulted = [] }
    if (turn.consulted.length && !chatMode) {
      row.article.append(element('p', turn.consulted.map((title, index) => '[S' + (index + 1) + '] ' + title).join(' · '), 'meta consulted'))
    }
    if (!active.model) active.model = turn.model
    if(sentDocument)recentDocument={document:sentDocument,turn:active.turns.length}
    active.turns.push(turn)
    const answerLocale=detectLocale(turn.answer,questionLocale)
    get('voice-locale').value=answerLocale
    get('question').value = ''; resizeQuestion(false)
    voice.clearSpoken()
    change()
    addPlayback(row.article, turn)
    const speech=turn.diagram?spokenText(turn.answer):turn.answer
    voice.setLatest(speech)
    narration.setLatest(speech)
    if(follow)scrollNewMessage()
    playMessageSound('incoming')
    chatStatus('')
    if(autoVoice.checked){playbackAnswer=speech;speechTiming=timing}
    
    if (!get('notebook-view').hidden && autoVoice.checked && (preferDevicePlayback || !narration.speakLatest(answerLocale,timing))) {
      
      if(voice.canSpeak)voice.speakReply(speech,timing)
      else {timing.setStatus('voice unavailable');get('spoken-reply-status').textContent='Spoken reply unavailable. Try Read reply aloud.'}
    }
    refreshReplay()
    try { await saveDialogue() } catch(error) { get('save-dialogue').hidden=false;chatStatus('Dialogue not saved: '+error.message) }
  } catch (error) {
    timing.setStatus('reply failed')
    if(reasoningFrame)cancelAnimationFrame(reasoningFrame);
    if(showReasoning&&turn.thinking){typing.remove();row.answer.hidden=true;row.details.hidden=false;paintReasoning()}else row.article.remove();
    get('question').value = draftQuestion; pendingImages=sentImages;pendingDocument=sentDocument;renderPendingImages();resizeQuestion()
    chatStatus(error.message)
  } finally { setBusy(false) }
}

get('save').onsubmit = async event => {
  event.preventDefault()
  if (busy) return
  setBusy(true)
  try {
    const entry = await api('entries', active)
    active = { ...blankEntry(), ...entry }
    rememberEntry();
    dirty = false
    await refreshEntries()
    status(publications.has(entry.id) ? 'Draft saved. The public copy is unchanged.' : 'Private draft saved.')
  } catch (error) { status(error.message) }
  finally { setBusy(false) }
}

get('import').onsubmit = async event => {
  event.preventDefault()
  if (busy || !canLeave()) return
  const form = event.currentTarget
  setBusy(true)
  try {
    const entry = await api('entries', {
      title: get('importTitle').value, model: get('importModel').value, source: 'Imported transcript',
      turns: [{ question: get('importQuestion').value, thinking: get('importThinking').value, answer: get('importAnswer').value }]
    })
    form.reset()
    form.closest('details').open = false
    openEntry(entry)
    await refreshEntries()
    status('Transcript saved as a private draft.')
  } catch (error) { status(error.message) }
  finally { setBusy(false) }
}

async function publish(value) {
  if (busy || !active.id || (value && dirty)) return
  if (value && !confirm('Share this saved entry, including its notes and images, on the public archive?')) return
  setBusy(true)
  try {
    await api('publication', { id: active.id, publish: value, showThinking: get('publish-thinking').checked })
    await refreshEntries()
    status(value ? 'Entry published.' : 'Entry removed from public view.')
  } catch (error) { status(error.message) }
  finally { setBusy(false) }
}

async function deletePrivateEntry(id,title){
  if(busy||!id||publications.has(id))return;
  if(!confirm('Permanently delete "'+(title||'Untitled dialogue')+'"? This removes the saved dialogue, notes and images in this private entry. This cannot be undone.'))return;
  setBusy(true);
  try{
    await api('delete-entry',{id});
    if(active.id===id)openEntry(blankEntry());
    if(sourceShelf.delete(id))renderSources();
    await refreshEntries();status('Dialogue deleted.');
  }catch(error){status(error.message)}finally{setBusy(false)}
}
get('delete-entry').onclick = () => deletePrivateEntry(active.id,active.title)
get('publish').onclick = () => publish(true)
get('unpublish').onclick = () => publish(false)
await start()

if(document.body.dataset.shell==='true'){
 document.addEventListener('studio-access',async()=>{
  get('password').value='';status('');get('login').hidden=true;get('studio').hidden=true;
  try{
    const session=await api('session');activate(session);await refreshEntries();if(!active.id&&!dirty)await restoreEntry();
  }catch{
    document.body.className='studio-page studio-locked';get('studio').hidden=true;get('login').hidden=false;switchView(false);
    try{sessionStorage.removeItem('tr-ulu-entrance-seen');sessionStorage.removeItem('tr-ulu-last-entry')}catch{}
  }
 });
 document.addEventListener('studio-leave',event=>{
  if(busy||journalEditor.busy||!canLeave()||(journalEditor.dirty&&!confirm('Discard unsaved journal changes?'))){event.preventDefault();return}
  voice.close();narration.pause();
 });
}




