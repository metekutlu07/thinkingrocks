import {api,element} from './transcript.js?v=messageimages1'
import {renderJournalPost} from './journal-render.js?v=2'

export function createJournalEditor(panel,{studyImage,onPublished}){
  panel.innerHTML=`
    <div class="tr-journal-editor-head"><h2>Journal editor</h2><button type="button" data-j="new">+ New post</button></div>
    <div class="tr-journal-editor-layout"><details class="tr-journal-drafts" data-j="postList" open><summary>Posts <span data-j="postCount"></span></summary><div data-j="list"></div></details>
    <div class="tr-journal-editor-main"><form data-j="form">
      <label class="tr-journal-title-field"><span class="sr-only">Title</span><textarea data-j="title" rows="2" maxlength="160" required placeholder="Untitled post"></textarea></label>
      <div class="tr-journal-metadata"><label>Date<input data-j="date" type="date" required></label><label>Time (optional)<input data-j="time" type="time"></label><label>Location<input data-j="location" maxlength="160" placeholder="Paris"></label></div>
      <label class="tr-journal-writing">Journal text<textarea data-j="body" rows="9" maxlength="20000" placeholder="Write an observation or a synthesis…"></textarea></label>
      <div class="tr-journal-actions tr-journal-compose-actions"><button type="button" data-j="compose">Compose with Ulu</button><button type="button" data-j="undo" hidden>Undo composition</button></div>
      <div class="tr-journal-attachments"><label class="tr-journal-add-image">Images<input data-j="files" type="file" accept="image/jpeg,image/png,image/webp" multiple></label><div data-j="images" class="tr-journal-editor-images"></div></div>
      <details class="tr-journal-sources"><summary>Research &amp; selected exchanges</summary><p class="meta">Select up to three saved conversations for Ulu to consult.</p><input data-j="search" type="search" placeholder="Find a conversation" aria-label="Find a conversation"><div data-j="sources"></div><button type="button" data-j="sourceImages">Choose images from selected conversations</button><div data-j="sourceImageChoices" class="tr-journal-editor-images"></div>
        <label><input data-j="include" type="checkbox"> Include complete selected questions and answers in the public post, without private notes, attached conversation images or model reasoning.</label>
        <label class="tr-journal-excerpts">Selected exchanges<textarea data-j="highlights" rows="5" maxlength="12000" placeholder="Memorable questions, quotations and attributions…"></textarea></label>
        <div class="tr-journal-actions"><button type="button" data-j="extract">Extract highlights with Ulu</button></div>
      </details>
      <label class="tr-journal-memory"><input data-j="remember" type="checkbox"> Include this reviewed private draft in Ulu’s research memory</label>
      <div class="tr-journal-actions tr-journal-publish-actions"><button type="button" data-j="preview">Preview</button><button type="submit" class="tr-journal-save">Save draft</button><button type="button" data-j="publish" class="primary">Publish</button><button type="button" data-j="unpublish" hidden>Unpublish</button><button type="button" data-j="delete" hidden>Delete draft</button></div>
      <p data-j="status" role="status" class="meta"></p>
    </form><div data-j="previewPanel" hidden class="tr-journal-preview"><div class="tr-journal-editor-head"><h3>Public preview</h3><button data-j="closePreview" type="button">Close</button></div><div data-j="previewContent"></div></div></div></div>`
  const $=key=>panel.querySelector('[data-j="'+key+'"]'), status=t=>{$('status').textContent=t}
  let draft={},images=[],sourceIds=[],entries=[],dirty=false,busy=false,published=false,undo=null,revision=0
  const mobileEditor=matchMedia('(max-width:1000px)')
  $('postList').open=!mobileEditor.matches
  mobileEditor.addEventListener('change',()=>{$('postList').open=!mobileEditor.matches})
  function updateSelectedPost(){for(const b of $('list').querySelectorAll('button[data-post-id]'))b.setAttribute('aria-pressed',String(b.dataset.postId===draft.id))}
  const localDate=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
  function payload(){return {...(draft.id?{id:draft.id}:{}),title:$('title').value.replace(/\s*\n\s*/g,' ').trim(),body:$('body').value,highlights:$('highlights').value,remember:$('remember').checked,date:$('date').value,time:$('time').value,location:$('location').value,images,sourceIds,includeTranscripts:$('include').checked}}
  function controls(){
    for(const n of panel.querySelectorAll('button,input,textarea'))n.disabled=busy
    $('files').disabled=busy||images.length>=3
    $('unpublish').hidden=!published;$('delete').hidden=!draft.id||published
    $('publish').textContent=published?'Update public post':'Publish'
    $('undo').hidden=undo===null
  }
  function mark(){dirty=true;$('previewPanel').hidden=true;status(published?'Unpublished edits':'Unsaved draft');controls()}
  function allowDiscard(){return !dirty||confirm('Discard unsaved journal changes?')}
  function renderImages(){
    $('images').replaceChildren()
    images.forEach((image,i)=>{
      const item=element('div','','tr-journal-editor-image'),pic=element('img'),cap=element('input'),remove=element('button','Remove')
      pic.src=image.url;pic.alt=image.caption||'Research image'
      cap.value=image.caption;cap.maxLength=220;cap.placeholder='Image caption';cap.setAttribute('aria-label','Image caption '+(i+1))
      cap.oninput=()=>{image.caption=cap.value;pic.alt=cap.value||'Research image';mark()}
      remove.type='button';remove.onclick=()=>{images.splice(i,1);renderImages();mark()}
      item.append(pic,cap,remove);$('images').append(item)
    })
    controls()
  }
  function renderSources(){
    const q=$('search').value.toLowerCase(), target=$('sources')
    target.replaceChildren()
    const matches=entries.filter(e=>sourceIds.includes(e.id)||e.title.toLowerCase().includes(q))
    for(const entry of matches){
      const label=element('label','','tr-journal-source'),check=element('input');check.type='checkbox';check.checked=sourceIds.includes(entry.id)
      check.onchange=()=>{if(check.checked&&sourceIds.length>=3){check.checked=false;status('Select up to three conversations.');return}sourceIds=check.checked?[...sourceIds,entry.id]:sourceIds.filter(id=>id!==entry.id);$('sourceImageChoices').replaceChildren();mark()}
      label.append(check,document.createTextNode(entry.title));target.append(label)
    }
    if(!matches.length)target.append(element('p','No saved conversations.','meta'))
    controls()
  }
  function load(post={}){
    draft=post;published=Boolean(post.published);dirty=false;undo=null
    for(const key of ['title','body','highlights','location','time'])$(key).value=post[key]||''
    $('date').value=post.date||localDate();$('include').checked=Boolean(post.includeTranscripts);$('remember').checked=Boolean(post.remember)
    images=(post.images||[]).map(x=>({...x}));sourceIds=[...(post.sourceIds||[])]
    $('previewPanel').hidden=true;$('sourceImageChoices').replaceChildren();$('search').value='';renderImages();renderSources();status(published?'Published':post.id?'Private draft':'New post');updateSelectedPost();controls()
  }
  async function refresh(){
    const rev=revision
    const [posts,nextEntries]=await Promise.all([api('journal'),api('entries')])
    if(rev!==revision)return
    entries=nextEntries;renderSources();$('list').replaceChildren();$('postCount').textContent=String(posts.length)
    for(const post of posts){
      const b=element('button','','tr-journal-draft');b.type='button';b.dataset.postId=post.id;b.append(element('strong',post.title),element('span',post.date+' · '+(post.published?'Published':'Draft'),'meta'))
      b.onclick=()=>{if(!allowDiscard())return;run(async()=>{load(await api('journal?id='+encodeURIComponent(post.id)));if(mobileEditor.matches)$('postList').open=false})}
      $('list').append(b)
    }
    if(!posts.length)$('list').append(element('p','No posts yet.','meta'))
    updateSelectedPost();controls()
  }
  async function run(fn){
    if(busy)return
    busy=true;controls()
    try{await fn()}catch(error){status(error.message||'The operation failed. Your draft is unchanged.')}
    finally{busy=false;controls()}
  }
  async function save(){
    if(!$('form').reportValidity())return false
    const saved=await api('journal',payload());draft=saved;published=Boolean(saved.published);dirty=false;status(published?'Draft saved. Public version unchanged.':'Private draft saved.')
    await refresh();return true
  }
  $('new').onclick=()=>{if(allowDiscard()){load();if(mobileEditor.matches)$('postList').open=false;$('title').focus()}}
  for(const k of ['title','body','highlights','date','time','location','include','remember'])$(k).addEventListener('input',mark)
  $('search').oninput=renderSources
  $('files').onchange=event=>{
    const files=[...event.target.files];event.target.value=''
    if(files.length>3-images.length){status('Use up to three images per post.');return}
    run(async()=>{for(const file of files){images.push(await studyImage(file));mark();renderImages()}})
  }
  $('sourceImages').onclick=()=>run(async()=>{
    const choices=$('sourceImageChoices');choices.replaceChildren()
    if(!sourceIds.length){status('Select a conversation first.');return}
    const records=await Promise.all(sourceIds.map(id=>api('entries?id='+encodeURIComponent(id))))
    const unique=new Map()
    for(const entry of records)for(const image of [...(entry.images||[]),...entry.turns.flatMap(t=>t.images||[])])if(!unique.has(image.url))unique.set(image.url,image)
    for(const image of unique.values()){
      const button=element('button','','tr-journal-editor-image'),pic=element('img');button.type='button';pic.src=image.url;pic.alt=image.caption||'Conversation image';button.append(pic,element('span',image.caption||'Add image'))
      button.onclick=()=>{if(images.length>=3){status('Use up to three images per post.');return}if(images.some(i=>i.url===image.url)){status('Image already added.');return}images.push({...image});renderImages();mark()}
      choices.append(button)
    }
    if(!unique.size)choices.append(element('p','No images in selected conversations.','meta'))
  })
  $('form').onsubmit=event=>{event.preventDefault();run(save)}
  async function extractHighlights(){
    if(!sourceIds.length){status('Select saved conversations first.');return}
    const original={body:$('body').value,highlights:$('highlights').value}
    status('Ulu is selecting and verifying memorable exchanges…')
    const result=await api('journal-extract',payload())
    undo=original;$('highlights').value=result.highlights;mark();status('Highlights ready. Edit the selection before composing the synthesis.')
  }
  $('extract').onclick=()=>run(async()=>{if($('highlights').value.trim()&&!confirm('Replace the current selected exchanges?'))return;await extractHighlights()})
  $('compose').onclick=()=>run(async()=>{
    if(!$('body').value.trim()&&!$('highlights').value.trim()&&!sourceIds.length&&!images.length){status('Add notes, images or select a conversation first.');return}
    const original={body:$('body').value,highlights:$('highlights').value}
    if(sourceIds.length&&!$('highlights').value.trim())await extractHighlights()
    status('Ulu is composing the synthesis…')
    const result=await api('journal-compose',payload())
    undo=original;$('body').value=result.body;mark();status('Suggested draft ready. Review and edit before publishing.')
  })
  $('undo').onclick=()=>{if(undo===null)return;$('body').value=undo.body;$('highlights').value=undo.highlights;undo=null;mark()}
  $('preview').onclick=()=>run(async()=>{
    const post=payload();post.title=post.title||'Untitled'
    post.transcripts=post.includeTranscripts?await Promise.all(sourceIds.map(async id=>{const r=await api('entries?id='+encodeURIComponent(id));return {title:r.title,model:r.model,turns:r.turns.map(({question,answer,model})=>({question,answer,model}))}})):[]
    $('previewContent').replaceChildren(renderJournalPost(post));$('previewPanel').hidden=false;$('previewPanel').scrollIntoView({block:'start',behavior:'smooth'})
  })
  $('closePreview').onclick=()=>{$('previewPanel').hidden=true}
  $('publish').onclick=async()=>{
    let publishedId
    await run(async()=>{
    if(!$('form').reportValidity())return
    if(!confirm('Publish this edited post on Appalachian Diaries?'+($('include').checked?' The full questions and answers of selected conversations will be public.':'')))return
    if(!await save())return
    await api('journal-publication',{id:draft.id,publish:true});published=true;dirty=false;status('Published on Appalachian Diaries.');publishedId=draft.id;await refresh()
    })
    if(publishedId)onPublished?.(publishedId)
  }
  $('unpublish').onclick=()=>run(async()=>{if(!confirm('Remove this post from the public journal?'))return;await api('journal-publication',{id:draft.id,publish:false});published=false;status('Unpublished. Private draft retained.');await refresh()})
  $('delete').onclick=()=>run(async()=>{if(!confirm('Permanently delete this private journal draft?'))return;await api('journal-delete',{id:draft.id});load();await refresh()})
  load()
  return {open:()=>run(refresh),reset:()=>{revision++;entries=[];load();$('list').replaceChildren();$('postCount').textContent=''},get dirty(){return dirty},get busy(){return busy}}
}
