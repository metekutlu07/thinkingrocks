// Colour-connected mineral domains, traced as ordered, square-cell contours.
const $=id=>document.getElementById(id);
const c=$('mineral'),ctx=c.getContext('2d');
const small=document.createElement('canvas'),sctx=small.getContext('2d',{willReadFrequently:true});
const base=document.createElement('canvas'),bctx=base.getContext('2d');
let source=null,view='overlay',colour='invert',motion='snake',regions=[],selected=[],pixels=null,labels=null,W=64,H=45,paused=false,elapsed=0,last=null,selectionOffset=0,request=0,portrait=false;
const val=id=>+$(id).value;
let active=[],nextSwitch=Infinity,lastReplaced=null;
const fadeTime=.8;
const randomItem=a=>a[Math.floor(Math.random()*a.length)];
const switchDelay=()=>val('rotation')*(.85+Math.random()*.3);
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
function resetActive(){
 const pool=selected.slice();active=[];lastReplaced=null;
 const n=Math.min(val('visible'),pool.length);
 for(let i=0;i<n;i++){const r=pool.splice(Math.floor(Math.random()*pool.length),1)[0];active.push({r,born:elapsed+i*.35,leaving:null})}
 nextSwitch=elapsed+switchDelay();
 $('status').textContent=selected.length+' detected motifs · '+n+' visible at once · '+W+' × '+H+' analysis grid';
}
function updateActive(){
 for(let i=0;i<active.length;i++){const a=active[i];if(a.leaving!==null&&elapsed>=a.leaving+fadeTime){
  const pool=selected.filter(r=>!active.some(x=>x.r===r));
  if(pool.length){lastReplaced=a.r;active[i]={r:randomItem(pool),born:elapsed,leaving:null}}else a.leaving=null;
 }}
 if(!$('rotate').checked||active.length>=selected.length||elapsed<nextSwitch)return;
 const eligible=active.filter(a=>a.leaving===null&&elapsed-a.born>=fadeTime);
 if(eligible.length){randomItem(eligible).leaving=elapsed;nextSwitch=elapsed+switchDelay()}
}

const rgb=i=>[pixels[i*4],pixels[i*4+1],pixels[i*4+2]];
function cover(g,img,w,h){
 const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height,s=Math.max(w/iw,h/ih);
 g.drawImage(img,(w-iw*s)/2,(h-ih*s)/2,iw*s,ih*s);
}
function neighbors(a){
 const x=a%W,y=Math.floor(a/W),n=[];
 if(x>0)n.push(a-1);if(x<W-1)n.push(a+1);
 if(y>0)n.push(a-W);if(y<H-1)n.push(a+W);
 return n;
}
function trace(r){
 const edges=[],starts=new Map();
 const add=(x,y,X,Y,cell)=>{
  const e={x,y,X,Y,cell,used:false},key=x+','+y;
  edges.push(e);if(!starts.has(key))starts.set(key,[]);starts.get(key).push(e);
 };
 for(const a of r.q){
  const x=a%W,y=Math.floor(a/W);
  if(y===0||labels[a-W]!==r.id)add(x,y,x+1,y,a);
  if(x===W-1||labels[a+1]!==r.id)add(x+1,y,x+1,y+1,a);
  if(y===H-1||labels[a+W]!==r.id)add(x+1,y+1,x,y+1,a);
  if(x===0||labels[a-1]!==r.id)add(x,y+1,x,y,a);
 }
 const paths=[];
 for(const edge of edges){
  if(edge.used)continue;
  let e=edge,path=[];
  while(e&&!e.used){
   e.used=true;
   if(path[path.length-1]!==e.cell)path.push(e.cell);
   const next=starts.get(e.X+','+e.Y)||[],dx=e.X-e.x,dy=e.Y-e.y;
   const available=next.filter(a=>!a.used);
   const rank=q=>{const X=q.X-q.x,Y=q.Y-q.y,cross=dx*Y-dy*X,dot=dx*X+dy*Y;return cross>0?0:dot>0?1:cross<0?2:3};
   available.sort((a,b)=>rank(a)-rank(b));e=available[0];
  }
  if(path.length>1&&path[0]===path[path.length-1])path.pop();
  if(path.length)paths.push(path);
 }
 return paths.sort((a,b)=>b.length-a.length);
}
function choose(){
 const candidates=regions.filter(r=>r.q.length>=7&&r.q.length<W*H*.24&&Math.max(...r.mean)-Math.min(...r.mean)>18).sort((a,b)=>b.q.length-a.q.length);
 selected=[];
 const count=Math.min(val('count'),candidates.length);
 for(let i=0;i<count;i++){
  const r=candidates[(i+selectionOffset)%candidates.length];
  if(!r.paths)r.paths=trace(r);
  selected.push(r);
 }
 elapsed=0;resetActive();
}
function analyze(){
 if(!source)return;
 W=val('res');H=Math.max(1,Math.round(W*c.height/c.width));
 small.width=W;small.height=H;
 // Sample the identical crop used in the full-resolution image.
 sctx.drawImage(base,0,0,W,H);
 try{pixels=sctx.getImageData(0,0,W,H).data}catch(e){$('status').textContent='This image cannot be sampled. Choose a local photograph.';return}
 labels=new Int32Array(W*H).fill(-1);regions=[];
 const tol=val('tol');
 for(let i=0;i<W*H;i++){
  if(labels[i]!==-1)continue;
  const id=regions.length,q=[i],sum=rgb(i);labels[i]=id;
  for(let k=0;k<q.length;k++){
   for(const b of neighbors(q[k])){
    if(labels[b]!==-1)continue;
    const col=rgb(b),mean=sum.map(v=>v/q.length);
    if(Math.hypot(...col.map((v,j)=>v-mean[j]))<=tol){
     labels[b]=id;q.push(b);col.forEach((v,j)=>sum[j]+=v);
    }
   }
  }
  regions.push({id,q,mean:sum.map(v=>Math.round(v/q.length))});
 }
 selectionOffset=0;choose();render();
}
function vivid(col,luminous){
 const hi=Math.max(...col),lo=Math.min(...col),mid=(hi+lo)/2;
 const out=col.map(v=>Math.max(0,Math.min(255,mid+(v-mid)*1.8)));
 const factor=(luminous?255:235)/Math.max(1,...out);
 return out.map(v=>Math.round(Math.min(255,v*factor+(luminous?12:0))));
}
function cellColour(a,r){
 if(colour==='white')return '#ffffff';if(colour==='black')return '#000000';
 let col=colour==='pixel'||colour==='invert'?rgb(a):r.mean;
 if(colour==='invert')col=col.map(v=>255-v);
 if(colour==='bright'||colour==='glow')col=vivid(col,colour==='glow');
 return 'rgb('+col.join(',')+')';
}
function drawCells(points,r,alpha=1,fadeTrail=false){
 const sx=c.width/W,sy=c.height/H;
 ctx.shadowBlur=colour==='glow'?val('glow')*c.width/360:0;
 for(let j=0;j<points.length;j++){
  const a=points[j],x=a%W,y=Math.floor(a/W);
  ctx.globalAlpha=val('opacity')/100*alpha*(fadeTrail?(.3+.7*(j+1)/points.length):1);
  const fill=cellColour(a,r);ctx.fillStyle=fill;ctx.shadowColor=fill;
  ctx.fillRect(Math.round(x*sx),Math.round(y*sy),Math.round((x+1)*sx)-Math.round(x*sx),Math.round((y+1)*sy)-Math.round(y*sy));
 }
 ctx.shadowBlur=0;ctx.globalAlpha=1;
}
function render(){
 if(!source||!pixels)return;
 ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.fillStyle='#000';ctx.fillRect(0,0,c.width,c.height);
 if(view!=='isolated')ctx.drawImage(base,0,0);
 if(view==='original')return;
 active.forEach((a,i)=>{
  const r=a.r,age=elapsed-a.born;
  if(age<0)return;
  const envelope=(paused&&age<fadeTime?1:ease(age/fadeTime))*(a.leaving===null?1:1-ease((elapsed-a.leaving)/fadeTime));
  if(view==='regions'){drawCells(r.q,r,.85*envelope);return}
  for(let p=0;p<r.paths.length;p++){
   const path=r.paths[p],n=path.length;if(n<1)continue;
   const speed=val('speed'),travel=n/speed,delay=p*.3,gap=val('interval');
   if(motion==='static'){drawCells(path,r,envelope);continue}
   if(motion==='pulse'){drawCells(path,r,envelope*(.5+.5*Math.sin(age*speed/12+i*1.7)));continue}
   if(age<delay)continue;
   if(motion==='snake'){
    const length=Math.max(2,Math.round(n*val('length')/100));
    const head=Math.floor((age-delay)*speed)%n;
    const points=Array.from({length:Math.min(length,n)},(_,j)=>path[(head-length+1+j+n*2)%n]);
    drawCells(points,r,envelope,true);continue
   }
   if(motion==='draw'){
    const t=(age-delay)%(travel+1.6+gap);
    if(t>travel+1.6)continue;
    const count=Math.min(n,Math.floor(t*speed)+1);
    const alpha=t>travel+.8?Math.max(0,1-(t-travel-.8)/.8):1;
    drawCells(path.slice(0,count),r,alpha*envelope);
   }else{
    const length=Math.max(2,Math.round(n*val('length')/100));
    const t=(age-delay)%((n+length)/speed+gap);
    const head=Math.floor(t*speed);
    if(head>=n+length)continue;
    const points=path.slice(Math.max(0,head-length),Math.min(n,head));
    if(points.length)drawCells(points,r,envelope,true);
   }
  }
 });
}
function frame(now){
 if(last===null)last=now;
 if(!paused&&!document.hidden)elapsed+=Math.min(.1,(now-last)/1000);
 last=now;
 if(!paused&&!document.hidden&&view!=='original'){updateActive();render()}
 requestAnimationFrame(frame);
}
function rebuild(){
 if(!source)return;
 if(portrait){c.width=540;c.height=960}
 else{const scale=Math.min(1,1200/Math.max(source.naturalWidth,source.naturalHeight));c.width=Math.max(1,Math.round(source.naturalWidth*scale));c.height=Math.max(1,Math.round(source.naturalHeight*scale))}
 base.width=c.width;base.height=c.height;cover(bctx,source,base.width,base.height);analyze();
}
function load(url,local=false){
 const id=++request,img=new Image();
 $('status').textContent='Loading mineral photograph…';
 img.onload=()=>{if(local)URL.revokeObjectURL(url);if(id!==request)return;source=img;rebuild()};
 img.onerror=()=>{if(local)URL.revokeObjectURL(url);if(id===request)$('status').textContent='Photograph could not load. Select another study or local image.'};
 img.src=url;
}
function bindGroup(key,change){
 document.querySelectorAll('button[data-'+key+']').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('button[data-'+key+']').forEach(e=>e.setAttribute('aria-pressed',String(e===b)));
  change(b.dataset[key]);render();
 });
}
bindGroup('view',v=>view=v);bindGroup('colour',v=>colour=v);bindGroup('motion',v=>{motion=v;elapsed=0;resetActive()});
for(const [id,action] of [['speed',render],['length',render],['interval',render],['glow',render],['opacity',render],['res',analyze],['tol',analyze],['count',()=>{choose();render()}],['visible',()=>{resetActive();render()}],['rotation',()=>{nextSwitch=elapsed+switchDelay()}]]){
 $(id).oninput=()=>{$(id+'-value').textContent=val(id)+$(id).dataset.unit;action()};
}
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Play':'Pause';render()};
$('restart').onclick=()=>{elapsed=0;resetActive();render()};
$('rotate').onchange=()=>{for(const a of active)a.leaving=null;nextSwitch=elapsed+switchDelay();render()};
$('shuffle').onclick=()=>{selectionOffset+=Math.max(1,val('count'));choose();render()};
$('file').onchange=e=>{if(e.target.files[0])load(URL.createObjectURL(e.target.files[0]),true)};
$('study').onchange=()=>load('/assets/bg/'+$('study').value);
$('aspect').onclick=()=>{portrait=!portrait;$('aspect').textContent=portrait?'Full photograph':'Portrait view';rebuild()};
const frameEl=$('canvas-frame');
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(frameEl.requestFullscreen)await frameEl.requestFullscreen();else{frameEl.classList.toggle('expanded');$('fullscreen').textContent=frameEl.classList.contains('expanded')?'Close':'Expand'}}catch(e){$('status').textContent='Fullscreen is unavailable in this browser.'}};
frameEl.addEventListener('click',()=>{if(frameEl.classList.contains('expanded')){frameEl.classList.remove('expanded');$('fullscreen').textContent='Expand'}});
ctx.fillStyle='#000';ctx.fillRect(0,0,c.width,c.height);
if(matchMedia('(prefers-reduced-motion: reduce)').matches){paused=true;$('pause').textContent='Play'}

const keys=['speed','length','interval','glow','opacity','res','tol','count','visible','rotation'];
const draftKey='tr-basketry-draft-v1',presetKey='tr-basketry-presets-v1';
function readLocal(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}}
function writeLocal(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
function snapshot(){return {enabled:true,view,colour,motion,rotate:$('rotate').checked,...Object.fromEntries(keys.map(k=>[k,val(k)]))}}
function restore(s){if(!s)return;for(const k of keys){if(Number.isFinite(s[k])){$(k).value=s[k];$(k+'-value').textContent=val(k)+$(k).dataset.unit}}
 for(const k of ['view','colour','motion']){const b=[...document.querySelectorAll('button[data-'+k+']')].find(e=>e.dataset[k]===s[k]);if(b){if(k==='view')view=s[k];if(k==='colour')colour=s[k];if(k==='motion')motion=s[k];document.querySelectorAll('button[data-'+k+']').forEach(e=>e.setAttribute('aria-pressed',String(e===b)))}}
 if(typeof s.rotate==='boolean')$('rotate').checked=s.rotate;
 elapsed=0;if(source)analyze();
}
function saveDraft(){writeLocal(draftKey,snapshot())}
let presets=readLocal(presetKey,{});
function showPresets(){const el=$('presets'),old=el.value;el.replaceChildren(new Option('Choose a preset',''));for(const name of Object.keys(presets))el.add(new Option(name,name));if(Object.hasOwn(presets,old))el.value=old}
function notice(s){$('preset-status').textContent=s}
$('save-preset').onclick=()=>{const name=$('preset-name').value.trim();if(!name){notice('Enter a preset name.');return}if(Object.hasOwn(presets,name)&&!confirm('Replace this preset?'))return;presets={...presets,[name]:snapshot()};if(!writeLocal(presetKey,presets)){notice('Browser storage unavailable.');return}showPresets();$('presets').value=name;notice('Preset saved on this device.');};
$('load-preset').onclick=()=>{const name=$('presets').value;if(Object.hasOwn(presets,name)){restore(presets[name]);saveDraft();$('preset-name').value=name;notice('Preset loaded.')}};
$('delete-preset').onclick=()=>{const name=$('presets').value;if(!Object.hasOwn(presets,name)||!confirm('Delete this preset?'))return;delete presets[name];writeLocal(presetKey,presets);showPresets();notice('Preset deleted.')};
async function api(path,data){const r=await fetch('/api/'+path,data===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await r.json();if(!r.ok){const e=new Error(result.error||'Request failed');e.status=r.status;throw e}return result}
async function publish(enabled){
 const button=$('apply-home');button.disabled=true;$('disable-home').disabled=true;
 try{const settings={...snapshot(),enabled};try{await api('session')}catch(e){if(e.status!==401)throw e;const password=$('publish-password').value;if(!password){$('publish-password').focus();notice('Enter your Studio password, then press Apply again.');return}await api('login',{password})}
 await api('background-animation',settings);$('publish-password').value='';notice(enabled?'Published. All visitors will see this animation when they open or reload the homepage.':'Homepage contour animation disabled.');$('published-state').textContent=enabled?'Homepage animation: active':'Homepage animation: off';
 }catch(e){notice(e.message||'Publishing failed.')}finally{button.disabled=false;$('disable-home').disabled=false}
}
$('apply-home').onclick=()=>publish(true);
$('disable-home').onclick=()=>publish(false);
$('load-public').onclick=async()=>{try{const s=await api('background-animation');if(!s.colour){notice('No published preset yet.');return}restore({...s,view:'overlay'});saveDraft();notice('Published settings loaded into the laboratory.')}catch(e){notice(e.message)}};
document.querySelector('.controls').addEventListener('input',e=>{if(keys.includes(e.target.id)||e.target.id==='rotate')saveDraft()});
document.querySelector('.controls').addEventListener('click',e=>{if(e.target.closest('button[data-view],button[data-colour],button[data-motion]'))saveDraft()});
showPresets();restore(readLocal(draftKey,null));
api('background-animation').then(s=>{$('published-state').textContent=s.enabled?'Homepage animation: active':'Homepage animation: off'}).catch(()=>{$('published-state').textContent='Published status unavailable'});

load('/assets/bg/'+$('study').value);requestAnimationFrame(frame);
