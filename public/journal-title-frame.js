import {LithicLife} from './lithic-life/engine.js?v=3';

// A wide woven organism, related to the entry glyphs. The inner field remains
// open for the journal title; the cellular weave is released and renewed along
// the outer edge, rather than passing behind the words.
class DiaryTitleFrame extends HTMLElement {
 connectedCallback(){
  if(this.cleanup)return;
  const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');this.prepend(canvas);
  const ctx=canvas.getContext('2d'),root=this.closest('#research'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const colors=['','#cfd9ef','#aa7bee','#64d8d1','#f4bd86','#e5a5cc','#779fe5'];
  let world,seed=[],cells,step,w,h,timer,visible=false,raf;
  const paint=()=>{
   if(!world)return;ctx.clearRect(0,0,w,h);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,v=world.cells[i];if(!v||!cells[i])continue;
    ctx.globalAlpha=world.hold[i]>=world.generation?1:.66;ctx.fillStyle=colors[v];ctx.fillRect(x,y,1,1);
   }
   ctx.globalAlpha=1;
  };
  const sow=(initial=false)=>{
   for(const [x,y,v] of seed){
    const phase=Math.floor(Math.abs(x-(w-1)/2)/3)%7;
    const delay=initial?0:phase;
    if(delay)world.pending.push({at:world.generation+delay,x,y,v,until:world.generation+delay+16});
    else world.put(x,y,v,world.generation+16);
   }
  };
  const resize=()=>{
   if(!root||!canvas.isConnected||!this.clientWidth||!this.clientHeight)return;
   const s=parseFloat(getComputedStyle(root).getPropertyValue('--diary-grid'))||5;
   // Keep cells aligned with the same lattice as the thumbnails.
   const a=this.getBoundingClientRect(),b=root.getBoundingClientRect();
   const x=a.left-b.left-root.clientLeft+root.scrollLeft,y=a.top-b.top-root.clientTop+root.scrollTop;
   const ox=Math.ceil(x/s)*s-x,oy=Math.ceil(y/s)*s-y;
   const nw=Math.floor((this.clientWidth-ox)/s),nh=Math.floor((this.clientHeight-oy)/s);
   canvas.style.left=ox+'px';canvas.style.top=oy+'px';canvas.style.width=nw*s+'px';canvas.style.height=nh*s+'px';
   if(nw===w&&nh===h&&step===s)return;
   if(nw<28||nh<22)return;
   w=nw;h=nh;step=s;canvas.width=w;canvas.height=h;
   world=new LithicLife(w,h,{mode:'weave',landscape:true,regenerate:false,symmetry:false}).reset({empty:true});
   cells=new Uint8Array(w*h);const pattern=new Map();
   const cx=Math.floor((w-1)/2),cy=Math.floor((h-1)/2),side=Math.min(11,Math.floor(w*.12)),rim=Math.min(10,Math.floor(h*.22));
   const put=(x,y,c)=>{if(x>0&&x<w-1&&y>0&&y<h-1){pattern.set(y*w+x,[x,y,c]);}};
   // Mirror each small bead across the long and short axes.
   const mirror=(x,y,c)=>{put(x,y,c);put(w-1-x,y,c);put(x,h-1-y,c);put(w-1-x,h-1-y,c)};
   // Stepped outline, tapering into faceted ends rather than a rectangular box.
   const slope=Math.min(side-2,rim-1);
   for(let x=2;x<=cx;x++){
    const y=2+Math.max(0,slope-(x-2));
    mirror(x,y,2);if(x%3===0)mirror(x,y+2,1);
   }
   for(let y=2+slope;y<=cy;y++){
    mirror(2,y,2);if(y%3===0)mirror(4,y,1);
   }
   // Repeated angled diamonds in the top and bottom band.
   const motifR=Math.max(2,Math.min(4,rim-3));
   for(let x=side+motifR+2;x<=cx-motifR-1;x+=motifR*2+7){
    for(let d=-motifR;d<=motifR;d++){
     const q=motifR-Math.abs(d);mirror(x+d,rim-q,3);mirror(x+d,rim+q,3);
    }
    mirror(x,rim,4);
    if(x+motifR+3<cx-3){mirror(x+motifR+3,rim-1,2);mirror(x+motifR+3,rim+1,2);}
   }
   // Central crown and lateral arrowheads, all on the same square grid.
   for(let d=0;d<=Math.min(5,rim-2);d++){
    mirror(cx-d,3+d,1);mirror(cx-d,5+d,5);
   }
   const r=Math.min(w<100?3:5,Math.floor(h*.13),side-3);
   for(let d=-r;d<=r;d++){
    const q=r-Math.abs(d);mirror(3+q,cy+d,3);mirror(5+q,cy+d,4);
   }
   // Keep all newly born cells near woven strands, away from the typography.
   seed=[...pattern.values()];
   for(const [x,y] of seed)for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    const xx=x+dx,yy=y+dy;if(xx>=0&&xx<w&&yy>=0&&yy<h)cells[yy*w+xx]=1;
   }
   sow(true);paint();
  };
  const schedule=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(resize)};
  const tick=()=>{if(!world)return;world.step({seed:false});if(world.generation%22===0)sow();paint()};
  const sync=()=>{clearInterval(timer);if(visible&&!motion.matches&&!document.hidden&&!root?.classList.contains('tr-diary-transitioning'))timer=setInterval(tick,125);else if(motion.matches&&world){world.reset({empty:true});sow(true);paint()}};
  const observer=new ResizeObserver(schedule);observer.observe(this);if(root)observer.observe(root);
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});io.observe(this);
  document.addEventListener('visibilitychange',sync);document.addEventListener('tr-diary-motion-change',sync);motion.addEventListener('change',sync);window.addEventListener('diarylayoutchange',schedule);document.fonts?.ready.then(schedule);schedule();
  this.cleanup=()=>{clearInterval(timer);cancelAnimationFrame(raf);observer.disconnect();io.disconnect();document.removeEventListener('visibilitychange',sync);document.removeEventListener('tr-diary-motion-change',sync);motion.removeEventListener('change',sync);window.removeEventListener('diarylayoutchange',schedule);canvas.remove();this.cleanup=null};
 }
 disconnectedCallback(){this.cleanup?.()}
}
if(!customElements.get('tr-diary-title-frame'))customElements.define('tr-diary-title-frame',DiaryTitleFrame);
