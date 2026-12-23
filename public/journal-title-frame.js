import {LithicLife} from './lithic-life/engine.js?v=3';

// A wide woven organism, related to the entry glyphs. The inner field remains
// open for the journal title; the cellular weave is released and renewed along
// the outer edge, rather than passing behind the words.
class DiaryTitleFrame extends HTMLElement {
 connectedCallback(){
  if(this.cleanup)return;
  const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');this.prepend(canvas);
  const ctx=canvas.getContext('2d'),root=this.closest('#research'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const colors=['','#f0e5cf','#a893e5','#5bcfc5','#e7b970','#a893e5','#5bcfc5'];
  let world,seed=[],cells,step,w,h,timer,visible=false,raf;
  const paint=()=>{
   if(!world)return;ctx.clearRect(0,0,w,h);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,v=world.cells[i];if(!v||!cells[i])continue;
    ctx.globalAlpha=world.hold[i]>=world.generation?1:.52;ctx.fillStyle=colors[v];ctx.fillRect(x,y,1,1);
   }
   ctx.globalAlpha=1;
  };
  const sow=(initial=false)=>{
   for(const [x,y,v,anchor] of seed){
    const phase=Math.floor(Math.abs(x-(w-1)/2)/5)%7;
    const delay=initial||anchor?0:phase;
    // The geometric core holds its shape. Only the surrounding beads are
    // periodically released into Conway evolution.
    const hold=anchor?48:10;
    if(delay)world.pending.push({at:world.generation+delay,x,y,v,until:world.generation+delay+hold});
    else world.put(x,y,v,world.generation+hold);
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
   // An open, original woven figure. The centre is left empty by the design,
   // not clipped to the bounds of the title or subtitle.
   const put=(x,y,c,anchor=true)=>{
    if(x>0&&x<w-1&&y>0&&y<h-1)pattern.set(y*w+x,[x,y,c,anchor]);
   };
   const mirror=(x,y,c,anchor=true)=>{
    put(x,y,c,anchor);put(w-1-x,y,c,anchor);put(x,h-1-y,c,anchor);put(w-1-x,h-1-y,c,anchor);
   };
   const p=(u,v)=>[cx-Math.round(rx*u),cy-Math.round(ry*v)];
   const stroke=(points,c,thickness=1,anchor=true)=>{
    for(let i=1;i<points.length;i++){
     const [a,b]=points[i-1],[u,v]=points[i],n=Math.max(Math.abs(u-a),Math.abs(v-b));
     for(let j=0;j<=n;j++){
      const x=Math.round(a+(u-a)*j/Math.max(1,n)),y=Math.round(b+(v-b)*j/Math.max(1,n));
      mirror(x,y,c,anchor);
      for(let d=1;d<thickness;d++)mirror(x+(Math.abs(u-a)<Math.abs(v-b)?d:0),y+(Math.abs(u-a)>=Math.abs(v-b)?d:0),c,anchor&&d<thickness-1);
     }
    }
   };
   const contour=(points,c,thickness=1,anchor=true)=>stroke(points.map(([u,v])=>p(u,v)),c,thickness,anchor);
   // One coherent stepped ribbon, not rows of parallel diagonals. Broad
   // orthogonal shoulders are linked by short diagonal transitions.
   const outline=compact?[[.09,.77],[.18,.77],[.18,.66],[.28,.66],[.39,.84],[.50,.84],[.50,.68],[.64,.68],[.64,.58],[.76,.58],[.98,0]]:[[.09,.78],[.16,.78],[.16,.65],[.23,.65],[.23,.52],[.29,.52],[.40,.77],[.47,.77],[.47,.61],[.55,.61],[.55,.48],[.61,.48],[.68,.64],[.73,.64],[.73,.47],[.79,.47],[.99,0]];
   contour(outline,3,compact?2:3);
   // Alternating inset bands built of orthogonal stair steps, rather than
   // a second outline tracking the whole silhouette.
   if(!compact){
    contour([[.16,.86],[.20,.86],[.20,.73],[.25,.73],[.25,.60],[.30,.60]],1,2);
    contour([[.39,.83],[.51,.83],[.51,.68],[.59,.68],[.59,.56]],1,2);
    contour([[.68,.73],[.77,.73],[.77,.55]],2,2);
   }
   // The four key ornaments: two stepped cross medallions and the two
   // arrow-shaped terminals. Each has a solid coloured core.
   const [qx,qy]=p(0,compact?.77:.75);
   const r=Math.max(3,Math.min(compact?6:14,Math.floor(ry*.20),Math.floor(rx*.12)));
   const bar=Math.max(1,Math.floor(r*.24)),inner=Math.max(2,Math.floor(r*.54));
   const inside=(x,y)=>Math.abs(x)+Math.abs(y)<=Math.floor(r*.87)|| (Math.abs(x)<=bar&&Math.abs(y)<=r)||(Math.abs(y)<=bar&&Math.abs(x)<=r)|| (Math.abs(x)<=bar+1&&Math.abs(y)<=r-2)||(Math.abs(y)<=bar+1&&Math.abs(x)<=r-2);
   for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    if(!inside(dx,dy))continue;
    const a=Math.abs(dx),b=Math.abs(dy),d=a+b;
    const edge=!inside(dx-1,dy)||!inside(dx+1,dy)||!inside(dx,dy-1)||!inside(dx,dy+1);
    let color=edge?3:2;
    if(d<=inner)color=d===inner?1:2;
    if((a<=Math.max(0,bar-1)&&b<=inner-1)||(b<=Math.max(0,bar-1)&&a<=inner-1))color=1;
    if(d<=1)color=4;
    mirror(qx+dx,qy+dy,color,!edge||d%3!==0);
   }
   // A stepped extension at the crown attaches the medallion to the band.
   if(!compact){
    const e=Math.round(r*.75);
    stroke([[qx-r,qy],[qx-r-4,qy],[qx-r-4,qy-e],[qx-r-8,qy-e]],1,2);
    stroke([[qx-r-2,qy+4],[qx-r-7,qy+4],[qx-r-7,qy+e]],2,2);
   }
   // Solid arrowhead points. Three colour zones read as interlocking
   // triangles, with actual horizontal shafts and vertical stepped notches.
   const [tx,ty]=p(.99,0);
   const length=Math.max(5,Math.min(compact?6:24,Math.round(rx*.17)));
   const height=Math.max(4,Math.min(compact?8:17,Math.round(ry*.29)));
   for(let i=0;i<=length;i++){
    const hh=Math.floor(i*height/length);
    for(let j=0;j<=hh;j++){
     const d=hh-j;
     // Leave a small stepped notch at the base, like the opening of a chevron.
     if(i>length*.60&&j<Math.floor((i-length*.60)*height/length))continue;
     const c=d<=1?1:d<=Math.max(2,Math.floor(height*.23))?3:2;
     mirror(tx+i,ty-j,c,d>0||i%3!==0);
    }
   }
   const back=tx+length;
   stroke([[back-2,ty],[back+Math.max(2,Math.floor(length*.24)),ty]],4,2);
   // Restrained repeated stepped crosses at the shoulders, built as small
   // solid beads rather than independent ornamental outlines.
   const [sx,sy]=p(compact?.40:.40,compact?.75:.70);
   const q=Math.max(2,Math.min(compact?3:5,Math.floor(r*.44)));
   for(let v=-q;v<=q;v++)for(let u=-q;u<=q;u++){
    if(Math.abs(u)+Math.abs(v)>q&&Math.abs(u)>1&&Math.abs(v)>1)continue;
    const c=(Math.abs(u)<=1||Math.abs(v)<=1)?1:2;mirror(sx+u,sy+v,c,Math.abs(u)+Math.abs(v)<q+1);
   }
   mirror(sx,sy,4);
   // Life can develop along the edges, but the centre remains empty naturally
   // because no seeds or neighbouring cells occur in the reading field.
   seed=[...pattern.values()];
   for(const [x,y] of seed)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const xx=x+dx,yy=y+dy;if(xx>=0&&xx<w&&yy>=0&&yy<h)cells[yy*w+xx]=1;
   }
   sow(true);paint();
  };
  const schedule=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(resize)};
  const tick=()=>{if(!world)return;world.step({seed:false});if(world.generation%30===0)sow();paint()};
  const sync=()=>{clearInterval(timer);if(visible&&!motion.matches&&!document.hidden&&!root?.classList.contains('tr-diary-transitioning'))timer=setInterval(tick,165);else if(motion.matches&&world){world.reset({empty:true});sow(true);paint()}};
  const observer=new ResizeObserver(schedule);observer.observe(this);if(root)observer.observe(root);
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});io.observe(this);
  document.addEventListener('visibilitychange',sync);document.addEventListener('tr-diary-motion-change',sync);motion.addEventListener('change',sync);window.addEventListener('diarylayoutchange',schedule);document.fonts?.ready.then(schedule);schedule();
  this.cleanup=()=>{clearInterval(timer);cancelAnimationFrame(raf);observer.disconnect();io.disconnect();document.removeEventListener('visibilitychange',sync);document.removeEventListener('tr-diary-motion-change',sync);motion.removeEventListener('change',sync);window.removeEventListener('diarylayoutchange',schedule);canvas.remove();this.cleanup=null};
 }
 disconnectedCallback(){this.cleanup?.()}
}
if(!customElements.get('tr-diary-title-frame'))customElements.define('tr-diary-title-frame',DiaryTitleFrame);
