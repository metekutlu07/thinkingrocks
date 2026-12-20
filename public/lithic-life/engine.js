import { weaveQuadrant } from './weave-data.js?v=1';

// Lithic Life. The grid is a genuine Conway B3/S23 automaton. In Weave mode
// a finite-lived local seed mechanism grows geometric motifs before releasing
// every seeded cell back into Conway's rules. Colour is inherited, not animated.
export const palette = ['#000000','#ffe6a5','#db2821','#8f79d5','#37bcb9'];
// Mineral interference colours, separate from the archived laboratory palette.
export const mineralPalette = [[0,0,0],[224,231,247],[166,123,238],[77,216,205],[244,177,106],[100,143,239],[224,113,160]];
const mineralPairs = [[1,2],[3,5],[1,6],[4,2],[1,3],[5,4]];
const motifs = ['rosette','diamond','chevron','stairs','archive'];
const mod = (x,n) => (x%n+n)%n;
const pointsOf = rows => rows.flatMap((row,y)=>[...row].flatMap((v,x)=>v==='o' ? [[x,y,1]] : []));
const glider = pointsOf(['.o.','..o','ooo']);
const ship = pointsOf(['.o..o','o....','o...o','oooo.']);
const oscillator = pointsOf(['..ooo...ooo..','.............','o....o.o....o','o....o.o....o','o....o.o....o','..ooo...ooo..','.............','..ooo...ooo..','o....o.o....o','o....o.o....o','o....o.o....o','.............','..ooo...ooo..']);

function rng(seed) { let a=seed>>>0;return ()=>{a=(a+0x6d2b79f5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}; }
function spin(x,y,turn){for(let i=0;i<turn;i++) [x,y]=[-y,x];return [x,y];}
function starInside(x,y,r){
  const angle=mod(Math.atan2(y,x),Math.PI/4), half=Math.PI/8;
  const inner=r*.49;
  const ax=angle<=half?r:inner,ay=angle<=half?0:half;
  const bx=angle<=half?inner:r,by=angle<=half?half:Math.PI/4;
  const edge=ax*bx*Math.sin(by-ay)/(bx*Math.sin(by-angle)+ax*Math.sin(angle-ay));
  return Math.hypot(x,y)<=edge;
}
function outline(x,y,inside){return inside(x,y)&&(!inside(x-1,y)||!inside(x+1,y)||!inside(x,y-1)||!inside(x,y+1));}
export function geometry(type,r=9,turn=0){
  const pts=[];
  if(type==='archive'){
    // Exact mirrored central fragment of the approved Lithic Weaving VII matrix.
    for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
      const v=Number(weaveQuadrant[45-Math.abs(y)]?.[25-Math.abs(x)]||0);
      if(v){const [a,b]=spin(x,y,turn);pts.push([a,b,v]);}
    }
    return pts;
  }
  for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
    let v=0;const a=Math.abs(x),b=Math.abs(y),d=a+b;
    if(type==='rosette'){
      const outer=(u,v)=>starInside(u,v,r);
      const inner=(u,v)=>starInside(u,v,r*.67);
      if(outline(x,y,outer))v=1;
      else if(outline(x,y,inner))v=2;
      if(d===Math.max(3,Math.floor(r*.32)))v=1;
      if(d<=1)v=2;
    }else if(type==='diamond'){
      if(d===r)v=1;
      else if(d===r-2)v=2;
      else if(d===Math.max(2,r-5))v=1;
      else if(d<=1)v=2;
    }else if(type==='chevron'){
      const k=y+a;
      if(a<=r-1&&(k===-r+2||k===1||k===r-2))v=1;
      else if(a<=r-1&&(k===-r+3||k===2||k===r-1))v=2;
    }else if(type==='stairs'){
      const k=y+2*Math.floor(a/2);
      if((k===-r+2||k===r-4)&&a<=r)v=1;
      else if((k===-r+3||k===r-3)&&a<=r)v=2;
      if(d<=2)v=1;
    }
    if(v){const [u,w]=spin(x,y,turn);pts.push([u,w,v]);}
  }
  return pts;
}
export class LithicLife{
  constructor(w=112,h=36,opts={}){
    this.w=w;this.h=h;this.options={mode:'weave',regenerate:true,symmetry:true,pattern:'mixed',seed:20261220,...opts};
    this.cells=new Uint8Array(w*h);this.next=new Uint8Array(w*h);
    this.hold=new Uint32Array(w*h);this.pending=[];this.generation=0;this.live=0;this.rand=rng(this.options.seed);
    this.xprev=Int32Array.from({length:w},(_,x)=>mod(x-1,w));
    this.xnext=Int32Array.from({length:w},(_,x)=>mod(x+1,w));
    this.yprev=Int32Array.from({length:h},(_,y)=>mod(y-1,h)*w);
    this.ynext=Int32Array.from({length:h},(_,y)=>mod(y+1,h)*w);
  }
  reset({empty=false,seed=this.options.seed}={}){
    this.options.seed=seed;this.rand=rng(seed);this.cells.fill(0);this.next.fill(0);this.hold.fill(0);this.pending=[];this.generation=0;this.live=0;
    if(!empty)this.compose();
    return this;
  }
  put(x,y,color,until=0){
    const p=mod(y,this.h)*this.w+mod(x,this.w);
    if(!this.cells[p]&&color)this.live++;
    if(this.cells[p]&&!color)this.live--;
    this.cells[p]=color;this.hold[p]=until;
  }
  setMode(mode){this.options.mode=mode;if(mode==='conway'){this.hold.fill(0);this.pending=[];}}
  stamp(type,cx,cy,r=9,turn=0,{immediate=false,pin=9,colors=null}={}){
    const points=geometry(type,r,turn);
    const woven=this.options.mode==='weave';
    for(const [x,y,original] of points){
      const v=colors?colors[(original-1)%colors.length]:original;
      if(cx+x<0||cx+x>=this.w||cy+y<0||cy+y>=this.h)continue;
      const delay=woven&&!immediate?Math.floor(Math.max(Math.abs(x),Math.abs(y))/Math.max(1,r)*4):0;
      const until=woven?this.generation+pin+Math.floor(Math.max(Math.abs(x),Math.abs(y))/Math.max(1,r)*2):0;
      if(delay)this.pending.push({at:this.generation+delay,x:cx+x,y:cy+y,v,until});
      else this.put(cx+x,cy+y,v,until);
    }
  }
  traveler(cx,cy,kind='glider',turn=0,color=1){
    const src=kind==='ship'?ship:kind==='oscillator'?oscillator:glider;
    const maxX=Math.max(...src.map(p=>p[0])),maxY=Math.max(...src.map(p=>p[1]));
    for(const [x,y] of src){
      const [a,b]=spin(x-Math.floor(maxX/2),y-Math.floor(maxY/2),turn);
      this.put(cx+a,cy+b,color,0);
    }
  }
  composePortrait(){
    const w=this.w,h=this.h, r=Math.min(13,Math.floor(w*.20));
    const motif=(type,x,y,rad,turn,pair,pin=13)=>this.stamp(type,Math.round(w*x),Math.round(h*y),rad,turn,{immediate:true,pin,colors:mineralPairs[pair]});
    motif('rosette',.5,.5,r,0,0,15);
    motif('chevron',.5,.17,Math.min(10,r),2,1,13);
    motif('chevron',.5,.83,Math.min(10,r),0,1,13);
    for(const side of [-1,1]){
      const x=.5+side*.31;
      motif('diamond',x,.34,Math.max(4,Math.floor(r*.47)),0,2,12);
      motif('diamond',x,.66,Math.max(4,Math.floor(r*.47)),0,3,12);
      motif('stairs',x,.10,Math.min(5,Math.floor(r*.5)),side===-1?1:3,4,10);
      motif('stairs',x,.90,Math.min(5,Math.floor(r*.5)),side===-1?3:1,5,10);
      this.traveler(side===-1?4:w-5,Math.round(h*(.5+side*.20)),'glider',side===-1?0:2,side===-1?3:6);
    }
    this.traveler(Math.floor(w*.35),3,'ship',3,4);
    this.traveler(Math.floor(w*.65),h-4,'ship',1,5);
  }
  composeLandscape(){
    if(this.h>this.w){this.composePortrait();return;}

    const w=this.w,h=this.h, cx=Math.floor(w/2),cy=Math.floor(h/2);
    const r=Math.min(15,Math.floor(h*.24),Math.floor(w*.12));
    const big=w>=100;
    const motif=(type,x,y,rad,turn,pair,pin=13)=>this.stamp(type,Math.round(w*x),Math.round(h*y),rad,turn,{immediate:true,pin,colors:mineralPairs[pair]});
    motif('rosette',.5,.5,r,0,0,15);
    for(const side of [-1,1]){
      const x=.5+side*.30,turn=side===-1?1:3;
      motif('chevron',x,.5,Math.min(11,r),turn,1,11);
      motif('diamond',.5+side*.21,.19,Math.max(3,Math.floor(r*.42)),0,2,12);
      motif('diamond',.5+side*.21,.81,Math.max(3,Math.floor(r*.42)),0,3,12);
      if(big){
        motif('archive',.5+side*.39,.20,Math.min(9,Math.floor(h*.16)),0,4,10);
        motif('stairs',.5+side*.39,.79,Math.min(9,Math.floor(h*.16)),side===-1?0:2,5,11);
        motif('chevron',.5+side*.11,.17,Math.min(7,Math.floor(h*.12)),2,3,12);
        motif('chevron',.5+side*.11,.83,Math.min(7,Math.floor(h*.12)),0,2,12);
      }
      this.traveler(side===-1?4:w-5,cy+side*5,'ship',side===-1?2:0,side===-1?3:6);
      this.traveler(Math.round(w*(.5+side*.34)),cy+side*Math.floor(h*.36),'glider',side===-1?0:2,5);
    }
  }
  compose(){
    if(this.options.landscape){this.composeLandscape();return;}
    const cx=Math.floor(this.w/2),cy=Math.floor(this.h/2),r=Math.max(6,Math.min(12,Math.floor(this.h*.34),Math.floor(this.w*.18)));
    const pattern=this.options.pattern==='mixed'?'rosette':this.options.pattern;
    this.stamp(pattern,cx,cy,r,0,{immediate:true,pin:11});
    if(this.w>=55){
      const d=Math.round(this.w*.30),sr=Math.max(4,Math.min(8,Math.floor(this.h*.22)));
      this.stamp('chevron',cx-d,cy,sr,1,{immediate:true,pin:7});
      this.stamp('chevron',cx+d,cy,sr,3,{immediate:true,pin:7});
      if(this.h>=34){
        const off=Math.round(this.h*.31);
        for(const [x,t] of [[cx-d,0],[cx+d,2]])for(const y of [cy-off,cy+off])
          this.stamp('diamond',x,y,3,t,{immediate:true,pin:7});
      }
    }
    this.traveler(4,Math.max(3,cy-5),'ship',2,1);
    this.traveler(this.w-5,Math.min(this.h-4,cy+5),'ship',0,2);
    this.traveler(Math.floor(this.w*.16),3,'glider',0,2);
    this.traveler(Math.floor(this.w*.84),this.h-4,'glider',2,1);
  }
  liveIn(cx,cy,r){let n=0;for(let y=Math.max(0,cy-r);y<=Math.min(this.h-1,cy+r);y++)for(let x=Math.max(0,cx-r);x<=Math.min(this.w-1,cx+r);x++)if(this.cells[y*this.w+x])n++;return n;}
  freeSpot(r){
    let best=null,score=Infinity;
    for(let k=0;k<12;k++){
      const x=r+1+Math.floor(this.rand()*Math.max(1,this.w-2*r-2)),y=r+1+Math.floor(this.rand()*Math.max(1,this.h-2*r-2));
      const n=this.liveIn(x,y,r+1);if(n<score){score=n;best=[x,y];}
    }
    return {best,score};
  }
  replenish(){
    if(!this.options.regenerate||this.generation===0)return;
    const g=this.generation,cy=Math.floor(this.h/2),density=this.live/this.cells.length;
    // Small convoys enter from opposite edges and evolve entirely under Life rules.
    if(g%14===0 && density<.28){
      const lane=3+Math.floor(this.rand()*Math.max(1,this.h-6)),kind=g%28===0?'ship':'glider';
      this.traveler(4,lane,kind,kind==='ship'?2:0,1);
      if(this.options.symmetry)this.traveler(this.w-5,this.h-1-lane,kind,kind==='ship'?0:2,2);
    }
    if(this.options.landscape){
      // A continuous procession of local woven seeds, proportionate to canvas area.
      if(g%12===0&&density<.23){
        const attempts=Math.max(1,Math.min(4,Math.round(this.cells.length/3500)));
        for(let i=0;i<attempts;i++){
          const type=motifs[(Math.floor(g/12)+i+Math.floor(this.rand()*motifs.length))%motifs.length];
          const r=Math.min(12,Math.max(5,Math.floor(this.h*.16+this.rand()*3)));
          const {best,score}=this.freeSpot(r);
          if(!best||score>(2*r+1)**2*.23)continue;
          const [x,y]=best,turn=Math.floor(this.rand()*4);
          const colors=mineralPairs[Math.floor(this.rand()*mineralPairs.length)];
          this.stamp(type,x,y,r,turn,{pin:13,colors});
          if(this.options.symmetry){
            const xx=this.w-1-x,yy=this.h-1-y;
            if(Math.hypot(xx-x,yy-y)>2*r+3&&this.liveIn(xx,yy,r+1)<(2*r+1)**2*.19)
              this.stamp(type,xx,yy,r,mod(turn+2,4),{pin:13,colors});
          }
        }
      }
      return;
    }
    if(g%22===0 && density<.20){
      let type=this.options.pattern;
      if(type==='mixed')type=motifs[Math.floor(this.rand()*motifs.length)];
      const r=type==='archive'?10:Math.max(5,Math.min(10,Math.floor(this.h*.25)));
      const {best,score}=this.freeSpot(r);
      if(best&&score<(2*r+1)**2*.14){
        const [x,y]=best,turn=Math.floor(this.rand()*4);
        this.stamp(type,x,y,r,turn,{pin:8});
        if(this.options.symmetry){
          const xx=this.w-1-x,yy=this.h-1-y;
          if(Math.hypot(xx-x,yy-y)>2*r+3&&this.liveIn(xx,yy,r+1)<(2*r+1)**2*.14)this.stamp(type,xx,yy,r,mod(turn+2,4),{pin:8});
        }
      }
    }
    if(g%18===0&&density<.035){
      const type=this.options.pattern==='mixed'?'rosette':this.options.pattern;
      this.stamp(type,Math.floor(this.w/2),cy,Math.min(11,Math.floor(this.h*.34)),0,{pin:9});
    }
  }
  step({seed=true}={}){
    const {w,h,cells,next,hold,xprev,xnext,yprev,ynext}=this;
    const colorCount=this.options.landscape?7:5;
    const counts=new Uint8Array(colorCount);let live=0;
    const woven=this.options.mode==='weave',g=++this.generation;
    for(let y=0;y<h;y++){
      const row=y*w,up=yprev[y],dn=ynext[y];
      for(let x=0;x<w;x++){
        const i=row+x,v=cells[i],l=xprev[x],r=xnext[x];
        const a=cells[up+l],b=cells[up+x],c=cells[up+r],d=cells[row+l],e=cells[row+r],f=cells[dn+l],j=cells[dn+x],k=cells[dn+r];
        const n=(a>0)+(b>0)+(c>0)+(d>0)+(e>0)+(f>0)+(j>0)+(k>0);
        let q=0;
        if(v){if(n===2||n===3||(woven&&hold[i]>=g))q=v;}
        else if(n===3){
          counts.fill(0);counts[a]++;counts[b]++;counts[c]++;counts[d]++;counts[e]++;counts[f]++;counts[j]++;counts[k]++;
          let high=0;for(let col=1;col<colorCount;col++)if(counts[col]>high){q=col;high=counts[col];}
          if(high===1){const first=[a,b,c,d,e,f,j,k].filter(Boolean);q=first[(x+y+g)%first.length];}
          // Rare, deterministic colour inheritance at an ivory/red boundary.
          if(this.options.landscape){
            if(high<3&&((x*13+y*19+g*7)%59===0))q=1+((x+y+g)%6);
          }else if(counts[1]&&counts[2]&&((x*13+y*19+g*7)%37===0))q=(x+y+g)%2?3:4;
        }
        next[i]=q;if(q)live++;if(!q)hold[i]=0;
      }
    }
    this.cells=next;this.next=cells;this.live=live;
    if(this.pending.length){const waiting=[];for(const p of this.pending){if(p.at<=g)this.put(p.x,p.y,p.v,p.until);else waiting.push(p);}this.pending=waiting;}
    if(seed)this.replenish();return this;
  }
}

export function paint(canvas,world){
  if(canvas.width!==world.w||canvas.height!==world.h){canvas.width=world.w;canvas.height=world.h;}
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)return;
  const img=ctx.createImageData(world.w,world.h),data=img.data;
  const rgba=world.options.landscape?mineralPalette:[[0,0,0],[255,230,165],[219,40,33],[143,121,213],[55,188,185]];
  for(let i=0,p=0;i<world.cells.length;i++,p+=4){const c=rgba[world.cells[i]];data[p]=c[0];data[p+1]=c[1];data[p+2]=c[2];data[p+3]=255;}
  ctx.putImageData(img,0,0);
}

// A single timer only while visible, no continuously running RAF, no effects.
export function mountLithicLife(canvas,{lab=false,landscape=false,speed=8,mode='weave',regenerate=true,symmetry=true,pattern='mixed',seed=20261220,onFrame=()=>{}}={}){
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  let world=null,paused=media.matches,visible=false,timer=0,disposed=false;
  const parent=canvas.parentElement;
  const options={mode,regenerate,symmetry,pattern,seed,landscape};
  const render=()=>{if(world){paint(canvas,world);onFrame(world);}};
  const stop=()=>{if(timer)clearTimeout(timer);timer=0;};
  const active=()=>!disposed&&visible&&!document.hidden&&!paused&&(!media.matches||lab);
  const schedule=()=>{stop();if(active())timer=setTimeout(()=>{timer=0;if(!active())return;world?.step();render();schedule();},1000/Math.max(1,speed));};
  function resize(){
    const width=parent.clientWidth;if(!width)return;
    const cols=landscape?Math.max(56,Math.min(480,Math.round(width/(width>=650?6.7:5.7)))):width>=570?112:64;
    const rows=landscape?Math.round(cols/(width>=650?2.45:.8)):lab?(cols===112?54:42):(cols===112?32:30);
    if(world&&world.w===cols&&world.h===rows)return;
    world=new LithicLife(cols,rows,options).reset();render();schedule();
  }
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(parent);resize();
  const intersection=new IntersectionObserver(entries=>{visible=!!entries[entries.length-1]?.isIntersecting; if(visible){resize();render();}schedule();},{threshold:.01});intersection.observe(canvas);
  const onVisibility=()=>schedule(),onMotion=()=>{if(!lab)paused=media.matches;schedule();};
  document.addEventListener('visibilitychange',onVisibility);media.addEventListener('change',onMotion);
  const api={
    get world(){return world;},get paused(){return paused;},
    toggle(){paused=!paused;schedule();return paused;},
    setSpeed(v){speed=Math.max(1,Math.min(20,Number(v)||8));schedule();},
    setMode(v){options.mode=v;world?.setMode(v);render();},
    setRegeneration(v){options.regenerate=v;if(world)world.options.regenerate=v;},
    setSymmetry(v){options.symmetry=v;if(world)world.options.symmetry=v;},
    setPattern(v){options.pattern=v;if(world)world.options.pattern=v;},
    restart(newSeed=options.seed){options.seed=newSeed;world?.reset({seed:newSeed});render();schedule();},
    clear(){world?.reset({empty:true});render();},
    step(){paused=true;stop();world?.step();render();},
    add(x,y,type=options.pattern){
      if(!world)return;
      if(type==='mixed')type='rosette';
      if(type==='glider'||type==='ship'||type==='oscillator')world.traveler(x,y,type,0,2);
      else world.stamp(type,x,y,Math.min(9,Math.floor(world.h*.28)),0,{immediate:true,pin:8});
      render();
    },
    dispose(){disposed=true;stop();intersection.disconnect();resizeObserver.disconnect();document.removeEventListener('visibilitychange',onVisibility);media.removeEventListener('change',onMotion);}
  };
  return api;
}
