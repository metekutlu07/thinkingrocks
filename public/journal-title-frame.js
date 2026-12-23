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
   // A woven silhouette without a continuous rectangular contour. The
   // central crown, angled wings and staggered motifs are the outline.
   const band=Math.min(18,Math.max(7,Math.floor(h*.24)));
   const r=Math.max(2,Math.min(w<100?4:7,Math.floor((band-4)/2)));
   const topY=Math.max(r+2,Math.floor(band*.53));
   const stroke=(points,c)=>{
    for(let i=1;i<points.length;i++){
     const [a,b]=points[i-1],[u,v]=points[i],n=Math.max(Math.abs(u-a),Math.abs(v-b));
     for(let j=0;j<=n;j++)mirror(Math.round(a+(u-a)*j/Math.max(1,n)),Math.round(b+(v-b)*j/Math.max(1,n)),c);
    }
   };
   const diamond=(x,y,n,c)=>stroke([[x,y-n],[x+n,y],[x,y+n],[x-n,y],[x,y-n]],c);
   const cross=(x,y,n,c)=>{
    stroke([[x-n,y],[x+n,y]],c);stroke([[x,y-n],[x,y+n]],c);
   };
   const stair=(x,y,n,dir,c)=>{
    const points=[[x,y]];
    for(let i=1;i<=n;i++){points.push([x+i*dir,y-i+1],[x+i*dir,y-i])}
    stroke(points,c);
   };
   // Double crown: the central diamond extends outward and inward in
   // angular rays, with smaller diagonal arms at either shoulder.
   const cr=Math.min(r+2,topY-2);
   diamond(cx,topY,cr,2);diamond(cx,topY,Math.max(1,cr-3),1);
   cross(cx,topY,Math.max(1,cr-2),4);
   stroke([[cx-cr-2,topY],[cx-cr-5,topY-3],[cx-cr-5,topY-5]],5);
   if(cr>=4)stroke([[cx-cr,topY+2],[cx-cr-3,topY+5],[cx-cr-5,topY+5]],3);
   // Alternate diamonds, cross-centred squares and nested arrowheads.
   // Their varied heights produce the stepped, serrated outer silhouette.
   const first=Math.max(r+4,Math.min(side+5,Math.round(w*.075)));
   const last=cx-cr-9;
   const count=last>=first?Math.max(1,Math.floor((last-first)/(r*2+9))+1):0;
   for(let i=0;i<count;i++){
    const x=Math.round(count===1?(first+last)/2:first+(last-first)*i/(count-1));
    const y=topY+(i%2===0?0:Math.min(3,Math.max(0,band-topY-r-1)));
    const kind=i%3,accent=[3,5,6][kind];
    if(kind===0){
     diamond(x,y,r,accent);if(r>=4)diamond(x,y,r-2,1);cross(x,y,Math.max(1,r-3),4);
     for(const d of [-1,1]){stroke([[x+d*r,y],[x+d*(r+3),y-3],[x+d*(r+3),y-5]],2)}
    }else if(kind===1){
     const q=Math.max(2,r-1);
     stroke([[x-q,y-q],[x+q,y-q],[x+q,y+q],[x-q,y+q],[x-q,y-q]],accent);
     cross(x,y,q+2,1);
     for(const d of [-1,1]){mirror(x+d*(q+1),y-q-1,4);mirror(x+d*(q+1),y+q+1,4)}
    }else{
     for(let j=0;j<2;j++)stroke([[x-r,y+j*3],[x,y-r+j*3],[x+r,y+j*3]],j?4:accent);
     stroke([[x-r+1,y+3],[x,y+r],[x+r-1,y+3]],2);mirror(x,y,1);
    }
    // Small sawtooth connections, not a continuous horizontal rule.
    if(i<count-1){
     const next=Math.round(first+(last-first)*(i+1)/(count-1)), gap=next-x;
     if(gap>2*r+4){
      const m=Math.round((x+next)/2);
      stroke([[x+r+2,topY],[m,topY-3],[next-r-2,topY]],2);
      mirror(m,topY-5,1);
     }
    }
   }
   // Stepped corner wings lead into open lateral arrowheads and rosettes.
   // No straight vertical side; the title is surrounded by angular islands.
   const sr=Math.max(2,Math.min(w<100?3:6,Math.floor(h*.12),side-3));
   const sx=Math.max(sr+3,Math.floor(side*.65));
   diamond(sx,cy,sr,3);diamond(sx,cy,Math.max(1,sr-2),4);
   cross(sx,cy,Math.max(1,sr-2),1);
   if(sr>=3&&w>=100){
    stroke([[sx-sr,cy],[sx-sr-2,cy-2],[sx-sr-2,cy-4]],2);
    stroke([[sx+sr+2,cy-3],[sx+sr+4,cy],[sx+sr+2,cy+3]],5);
   }
   const wingY=Math.round((topY+cy)/2);
   if(wingY-topY>=sr+3){
    const rr=Math.min(sr,4);
    stroke([[3,wingY-rr],[3+rr,wingY],[3,wingY+rr]],2);
    stroke([[6,wingY-rr],[6+rr,wingY],[6,wingY+rr]],1);
    stair(3,wingY-rr-2,Math.min(4,Math.max(2,rr)),1,3);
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
