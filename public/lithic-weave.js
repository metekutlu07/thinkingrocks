// Lithic weaving: explicit bead-grid motifs, followed by a full-frame infill.
export function lithicWeave(hero){
 const canvas=document.createElement('canvas');canvas.className='tr-weave-canvas';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;hero.prepend(canvas);
 const ctx=canvas.getContext('2d',{alpha:false}),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let raf=0,resolve=null,previous=null;
 function cover(img,w,h,right){const s=Math.max(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*s,ih=img.naturalHeight*s;ctx.drawImage(img,right?w-iw:(w-iw)/2,(h-ih)/2,iw,ih)}
 function finish(){if(raf)cancelAnimationFrame(raf);raf=0;canvas.hidden=true;if(resolve){const f=resolve;resolve=null;f()}}
 function reveal(img,right=false,kind=0){
  finish();if(!ctx||reduced.matches||hero.hidden||document.hidden){previous={img,right};return Promise.resolve()}
  const old=previous;previous={img,right};const w=Math.max(1,hero.clientWidth),h=Math.max(1,hero.clientHeight),scale=Math.min(1.5,1600/Math.max(w,h));canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const W=canvas.width,H=canvas.height,cell=Math.max(3,Math.round((w<700?5:7)*scale)),nx=Math.ceil(W/cell),ny=Math.ceil(H/cell),tiles=[];
  const pitch=Math.max(26,Math.round(Math.min(nx,ny)*.62)),half=Math.floor(pitch/2);
  const wrap=n=>((n+half)%pitch+pitch)%pitch-half;
  const radius=Math.hypot(nx/2,ny/2);
  // A deliberately drawn repeat tile, rather than a radial-distance mask.
  function motif(x,y){
   const a=Math.abs(x),b=Math.abs(y),u=Math.max(a,b),v=Math.min(a,b),s=pitch/42;
   const X=a/s,Y=b/s,U=u/s,V=v/s;
   const diamond=X+Y;
   const star=Math.min(Math.max(X,Y)*1.45+Math.min(X,Y)*.12, (X+Y)*.72+Math.abs(X-Y)*.85);
   const outline=(d,r,t=1.5)=>Math.abs(d-r)<=t;
   const core=diamond<=2.4||outline(diamond,5,1.1);
   const stellar=outline(star,10,1.2)||outline(star,14,1.15);
   const leaf=Math.abs(U-17)+V*1.65;
   const petal=outline(leaf,4,1.05)&&U>=12&&V<=3.5;
   const diagonal=Math.abs((X+Y)/2-12)+Math.abs(X-Y)*.9;
   const bud=outline(diagonal,3.8,1.1)&&V>=7;
   const triangle=U>=14&&U<=20&&Math.abs(V-(U-14)*.65)<.9;
   const chevrons=U>=16&&V>=5&&V<=10&&Math.abs(U-(19-V*.43))<1.1;
   const dots=(Math.abs(U-19)<1&&Math.abs(V-1)<1)||(Math.abs(U-19)<1&&Math.abs(V-8)<1);
   if(kind===1)return core||outline(diamond,10,1.1)||outline(diamond,15,1.1)||petal||triangle||chevrons||dots;
   if(kind===2)return core||stellar||petal||bud||chevrons||dots||((X<1.1||Y<1.1)&&U>8&&U<12);
   return core||stellar||petal||bud||triangle||dots;
  }
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const dx=x-Math.floor(nx/2),dy=y-Math.floor(ny/2),lx=wrap(dx),ly=wrap(dy);
   const centerDist=Math.hypot(dx-lx,dy-ly)/radius,localDist=Math.hypot(lx,ly)/(pitch*.72);
   const globalDist=Math.hypot(dx,dy)/radius;
   const primary=motif(lx,ly);
   // Each companion rosette is built locally from its own centre; the main one leads.
   const appear=primary?Math.min(.67,.05+centerDist*.43+localDist*.22):.70+globalDist*.29;
   tiles.push({x,y,appear});
  }
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);if(old)cover(old.img,W,H,old.right&&h>w);
  canvas.hidden=false;let start=null;
  return new Promise(done=>{resolve=done;function frame(now){
   if(hero.hidden||document.hidden||!document.body.classList.contains('archive-page')||reduced.matches){finish();return}
   if(start===null)start=now;const t=Math.min(1,(now-start)/5200);
   ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);if(old)cover(old.img,W,H,old.right&&h>w);
   ctx.save();ctx.beginPath();for(const p of tiles)if(p.appear<=t)ctx.rect(p.x*cell,p.y*cell,cell,cell);ctx.clip();cover(img,W,H,right&&h>w);ctx.restore();
   if(t<1)raf=requestAnimationFrame(frame);else{raf=0;const f=resolve;resolve=null;f?.();}
  }raf=requestAnimationFrame(frame)});
 }
 return {reveal,finish,reset(){finish();previous=null}};
}
