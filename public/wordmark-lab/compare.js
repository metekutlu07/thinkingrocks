const poster=document.querySelector('.wordmark-comparison'),left=[...poster.querySelectorAll('.wordmark-phoreus')],right=[...poster.querySelectorAll('.wordmark-noto')],view=document.querySelector('#wordmark-view');let selected=-1;function render(){poster.classList.toggle('single',selected>=0);left.forEach((x,i)=>{x.hidden=right[i].hidden=selected>=0&&i!==selected});view.textContent=selected<0?'All titles':String(selected+1).padStart(2,'0')+' / '+left.length}document.querySelector('#wordmark-prev').onclick=()=>{selected=selected<0?left.length-1:(selected+left.length-1)%left.length;render()};document.querySelector('#wordmark-next').onclick=()=>{selected=(selected+1)%left.length;render()};view.onclick=()=>{selected=selected<0?0:-1;render()};render();
// Verify that an actual downloadable face exists, not merely a computed CSS family or system fallback.
const labels=[...poster.querySelectorAll('.wordmark-font-label')];
const glyphs=left.map(x=>x.textContent).join('');
async function verifyFont(family,nodes,label){
 const status=document.createElement('small');status.textContent='Checking font…';label.append(status);
 try{
  const faces=await document.fonts.load('400 28px "'+family+'"',glyphs);
  const found=faces.some(face=>face.status==='loaded'&&face.family.replace(/["']/g,'').toLowerCase()===family.toLowerCase());
  if(!found)throw Error('No matching web font loaded');
  status.textContent='Web font loaded';
 }catch(e){status.textContent='Font unavailable — no fallback shown';nodes.forEach(n=>n.classList.add('font-unavailable'));console.warn(family,e)}
}
Promise.all([verifyFont('phoreuscherokee',left,labels[0]),verifyFont('Noto Sans Cherokee',right,labels[1])]);
