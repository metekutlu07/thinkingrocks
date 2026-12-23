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
   const cx=Math.floor((w-1)/2),cy=Math.floor((h-1)/2);
   const rx=cx-3,ry=cy-3,compact=w<110;
   // The reference informs the stepped geometry, not an imitation of a
   // particular beadwork design. Preserve the journal's own mineral palette.
   const clearBoxes=[...this.querySelectorAll('h2,p')].map(el=>{
    const q=el.getBoundingClientRect(),pad=compact?5:12;
    return {l:(q.left-a.left-ox-pad)/s,r:(q.right-a.left-ox+pad)/s,t:(q.top-a.top-oy-pad)/s,b:(q.bottom-a.top-oy+pad)/s};
   });
   const clear=(x,y)=>clearBoxes.some(q=>x>=q.l&&x<=q.r&&y>=q.t&&y<=q.b);
   const put=(x,y,c)=>{if(x>0&&x<w-1&&y>0&&y<h-1&&!clear(x,y))pattern.set(y*w+x,[x,y,c]);};
   const mirror=(x,y,c)=>{put(x,y,c);put(w-1-x,y,c);put(x,h-1-y,c);put(w-1-x,h-1-y,c)};
   // All points are expressed outward from the central opening. The silhouette
   // has a tall crown, deep valleys, two angular wings and a single pointed tip
   // at either end. Neither horizontal nor vertical rails enclose the title.
   const p=(u,v)=>[cx-Math.round(rx*u),cy-Math.round(ry*v)];
   const stroke=(points,c,thickness=1)=>{
    for(let i=1;i<points.length;i++){
     const [a,b]=points[i-1],[u,v]=points[i],n=Math.max(Math.abs(u-a),Math.abs(v-b));
     for(let j=0;j<=n;j++){
      const x=Math.round(a+(u-a)*j/Math.max(1,n)),y=Math.round(b+(v-b)*j/Math.max(1,n));
      mirror(x,y,c);
      if(thickness>1)mirror(x+(Math.abs(u-a)<Math.abs(v-b)?1:0),y+(Math.abs(u-a)>=Math.abs(v-b)?1:0),c);
     }
    }
   };
   const contour=(points,c,thickness=1)=>stroke(points.map(([u,v])=>p(u,v)),c,thickness);
   const outline=compact?[[0,1],[.12,.78],[.22,.62],[.39,.88],[.50,.65],[.63,.78],[.76,.50],[.98,0]]:[[0,1],[.12,.72],[.23,.51],[.40,.86],[.53,.48],[.64,.70],[.77,.35],[.99,0]];
   // Three staggered ribbons, each jagged, with ample negative space at the
   // peaks. The outer wedge points horizontally instead of ending in a wall.
   contour(outline,2,2);
   contour(outline.map(([x,y])=>[x*.965,y*.88]),1,2);
   contour(outline.map(([x,y])=>[x*.925,y*.72]),3,2);
   // Independent feather-like points extending from the crown and shoulders.
   contour([[.035,.85],[.10,.97],[.17,.77]],4,2);
   contour([[.25,.56],[.31,.76],[.36,.91]],5,2);
   contour([[.43,.79],[.48,.93],[.57,.69]],6,2);
   contour([[.67,.62],[.70,.80],[.81,.50]],4,2);
   // Chevron-filled arrowheads at the long ends; each successive layer is
   // shorter and narrower. This makes the end genuinely triangular.
   for(let j=0;j<3;j++){
    const end=.99-j*.067,shoulder=.83-j*.075,spread=(compact?.22:.18)+j*.012;
    contour([[shoulder,spread],[end,0]],[1,4,3][j],2);
   }
   const diamond=(x,y,r,c)=>{
    stroke([[x,y-r],[x+r,y],[x,y+r],[x-r,y],[x,y-r]],c,2);
   };
   const cross=(x,y,r,c)=>{
    stroke([[x-r,y],[x+r,y]],c,2);stroke([[x,y-r],[x,y+r]],c,2);
   };
   const tile=(u,v,r,accent)=>{
    const [x,y]=p(u,v);
    diamond(x,y,r,accent);
    if(r>4)diamond(x,y,r-3,1);
    cross(x,y,Math.max(1,r-3),4);
   };
   const r=Math.max(2,Math.min(compact?4:8,Math.floor(ry*.14),Math.floor(rx*.07)));
   tile(.40,compact?.64:.64,r,5);
   tile(.64,compact?.54:.49,Math.max(2,r-2),6);
   // Central four-pointed rosette echoes the large reference motif. The apex
   // is connected by stepped horns, not a row of little squares.
   const [qx,qy]=p(0,.76),q=Math.max(3,Math.min(compact?5:10,Math.floor(ry*.18)));
   diamond(qx,qy,q,4);diamond(qx,qy,Math.max(1,q-3),5);
   cross(qx,qy,Math.max(1,q-3),1);
   stroke([[qx-q,qy],[qx-q-3,qy-3],[qx-q-6,qy-3],[qx-q-6,qy-7]],3,2);
   // A scattering of detached mineral beads emphasizes the jagged silhouette.
   for(const [u,v,c] of [[.19,.88,1],[.22,.79,4],[.32,.93,3],[.58,.85,5],[.74,.65,1],[.84,.39,6]]){
    const [x,y]=p(u,v);mirror(x,y,c);mirror(x-1,y,c);if(!compact)mirror(x,y+1,c);
   }
   // Keep all newly born cells near woven strands, away from the typography.
   seed=[...pattern.values()];
   for(const [x,y] of seed)for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    const xx=x+dx,yy=y+dy;if(xx>=0&&xx<w&&yy>=0&&yy<h&&!clear(xx,yy))cells[yy*w+xx]=1;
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
