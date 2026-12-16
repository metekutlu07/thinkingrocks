// Optical awakening: a photographic exposure study, not a physical polarization simulation.
export function opticalAwakening(hero){
 const canvas=document.createElement('canvas');canvas.className='tr-weave-canvas';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;hero.prepend(canvas);
 const ctx=canvas.getContext('2d',{alpha:false}),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let raf=0,resolve=null,previous=null;
 function finish(){if(raf)cancelAnimationFrame(raf);raf=0;canvas.hidden=true;if(resolve){const f=resolve;resolve=null;f()}}
 function reveal(img,right=false){
  finish();const old=previous;previous={img,right};
  if(!ctx||reduced.matches||hero.hidden||document.hidden)return Promise.resolve();
  const w=Math.max(1,hero.clientWidth),h=Math.max(1,hero.clientHeight),scale=Math.min(1.5,1600/Math.max(w,h));
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const W=canvas.width,H=canvas.height;
  function surface(photo,align){
   const c=document.createElement('canvas');c.width=W;c.height=H;
   const s=Math.max(W/photo.naturalWidth,H/photo.naturalHeight),iw=photo.naturalWidth*s,ih=photo.naturalHeight*s;
   c.getContext('2d').drawImage(photo,align&&h>w?W-iw:(W-iw)/2,(H-ih)/2,iw,ih);return c;
  }
  const normal=surface(img,right),outgoing=old?surface(old.img,old.right):null;
  // Derive early exposure from the photograph itself. Preserve its spatial structure.
  const exposed=document.createElement('canvas');exposed.width=W;exposed.height=H;
  const ec=exposed.getContext('2d');ec.drawImage(normal,0,0);
  try{
   const data=ec.getImageData(0,0,W,H),d=data.data;
   for(let i=0;i<d.length;i+=4){
    const l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];
    for(let k=0;k<3;k++)d[i+k]=Math.round((.66*l+.34*d[i+k])*.65);
   }
   ec.putImageData(data,0,0);
  }catch(e){console.warn('Optical exposure fallback',e)}
  const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  const total=old?1.8:2.9;
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);if(outgoing)ctx.drawImage(outgoing,0,0);
  canvas.hidden=false;let start=null;
  return new Promise(done=>{resolve=done;function frame(now){
   if(hero.hidden||document.hidden||!document.body.classList.contains('archive-page')||reduced.matches){finish();return}
   if(start===null)start=now;const t=Math.min(total,(now-start)/1000);
   ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
   if(outgoing){ctx.drawImage(outgoing,0,0);ctx.globalAlpha=ease(t/total);ctx.drawImage(normal,0,0)}
   else{
    // Dim structure first, then slowly restore the original chromatic information.
    ctx.globalAlpha=ease((t-.12)/1.35);ctx.drawImage(exposed,0,0);
    ctx.globalAlpha=ease((t-.65)/2.25);ctx.drawImage(normal,0,0);
   }
   ctx.globalAlpha=1;
   if(t<total)raf=requestAnimationFrame(frame);else{raf=0;const f=resolve;resolve=null;f?.()}
  }raf=requestAnimationFrame(frame)});
 }
 return {reveal,finish,reset(){finish();previous=null}};
}
