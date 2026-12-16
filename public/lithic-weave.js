// Full-frame lithic weaving: fixed cells, alternating shells, no synthetic colours.
export function lithicWeave(hero){
 const canvas=document.createElement('canvas');canvas.className='tr-weave-canvas';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;hero.prepend(canvas);
 const ctx=canvas.getContext('2d',{alpha:false}),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let raf=0,resolve=null,previous=null;
 function cover(img,w,h,right){const s=Math.max(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*s,ih=img.naturalHeight*s;ctx.drawImage(img,right?w-iw:(w-iw)/2,(h-ih)/2,iw,ih)}
 function finish(){if(raf)cancelAnimationFrame(raf);raf=0;canvas.hidden=true;if(resolve){const f=resolve;resolve=null;f()}}
 function reveal(img,right=false,kind=0){
  finish();if(!ctx||reduced.matches||hero.hidden||document.hidden){previous={img,right};return Promise.resolve()}
  const old=previous;previous={img,right};const w=Math.max(1,hero.clientWidth),h=Math.max(1,hero.clientHeight),scale=Math.min(1.5,1600/Math.max(w,h));canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const W=canvas.width,H=canvas.height,cell=Math.max(4,Math.round((w<700?6:9)*scale)),nx=Math.ceil(W/cell),ny=Math.ceil(H/cell),tiles=[];let max=0;
  // A stepped eight-point rosette, with repeating satellite diamonds and cross arms.
  // The primary woven bands remain separated until the secondary fill phase.
  const unit=Math.max(2,Math.round(Math.min(nx,ny)/22));
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const a=Math.abs(x-Math.floor(nx/2)),b=Math.abs(y-Math.floor(ny/2)),u=Math.max(a,b),v=Math.min(a,b);
   const stair=Math.floor(v/unit)*unit;
   const star=Math.min(u+stair*2, (u+v)*.84+Math.abs(u-v)*1.25);
   const cross=u+Math.max(0,stair-unit)*2;
   const d=kind===1?cross:kind===2?star*.85+(u+v)*.15:star;
   const shell=Math.floor(d/unit),period=6,band=shell%period;
   const localU=u%(unit*12),localV=v%(unit*12);
   const diamond=Math.abs(localU-unit*8)+Math.abs(localV-unit*4);
   const satellite=diamond>=unit&&diamond<unit*2;
   const axial=v<unit||Math.abs(u-v)<unit;
   const primary=band===0||band===1||band===4||satellite||axial;
   const step=shell+(primary?0:12);
   max=Math.max(max,step);tiles.push({x,y,step});
  }
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);if(old)cover(old.img,W,H,old.right);
  canvas.hidden=false;let start=null;
  return new Promise(done=>{resolve=done;function frame(now){
   if(hero.hidden||document.hidden||!document.body.classList.contains('archive-page')||reduced.matches){finish();return}
   if(start===null)start=now;const t=Math.min(1,(now-start)/4800),threshold=t*(max+1);
   ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);if(old)cover(old.img,W,H,old.right);
   ctx.save();ctx.beginPath();for(const p of tiles)if(p.step<=threshold)ctx.rect(p.x*cell,p.y*cell,cell,cell);ctx.clip();cover(img,W,H,right);ctx.restore();
   if(t<1)raf=requestAnimationFrame(frame);else{raf=0;const f=resolve;resolve=null;f?.();}
  }raf=requestAnimationFrame(frame)});
 }
 return {reveal,finish,reset(){finish();previous=null}};
}
