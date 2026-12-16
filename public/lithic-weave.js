// Approved Lithic Weaving VII: fixed three-state matrix, no radial mask.
const quadrant="00000000000000000110000002\n00021100220000000001000022\n00211002000000000001110220\n01110211100000000001100200\n01100221000220000001000001\n01022110002200000000000012\n00021100022000000000000122\n01211000020000000000000021\n01210002200000000000000002\n01100002000000000000000002\n01000022000000000000000010\n00002200000000000111000001\n00022000000000000011100001\n00020000001000000001110001\n00000000010100000001112001\n00000000012110000000222201\n00000000102011000110020220\n00000000010110000011120022\n01000000001000000001110002\n02000000001000000000110202\n00000000000000000000010210\n02000000000000002220000111\n00000000000000000222000011\n00010000010000000022200011\n00121000000000000002000001\n01201100010002222220001001\n01221100000000222200001101\n00121000010000022000001111\n00010000000000002000001211\n00000000000010000010001021\n02000000000110000011001202\n00000000001001000011101220\n02000000000110000012011021\n00000000000010000010201002\n02000002000000000010200102\n00000002200000001010222010\n02000002020000000010212201\n00000102000011111110212221\n00000112000001200000211012\n00000100000001102222211120\n00000100000000110211111202\n00000000111111111021112022\n00110000001220001002210020\n00020110000122200100100201\n00022011000012220011002201\n10200221111111022022020111".split('\n');
function componentStage(x,y){
 const a=Math.abs(x-25),b=Math.abs(y-45);
 if(a+b<=3)return 0;if(a+b<=8)return 1;if(a<=13&&b<=14)return 2;
 if(b<=5&&a>13)return 3;if(a<=5&&b<=23)return 3;
 if(a<=11&&b>=24&&b<=34)return 4;if(a<=4&&b>=35)return 6;
 if(a>=15&&b>=35)return 7;if(a>=22)return 6;if(b>=29)return 5;return 4;
}
function hash(x,y){const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
// Opening ritual and quiet optical dissolves. Keep the micrograph primary.
export function lithicWeave(hero){
 const canvas=document.createElement('canvas');canvas.className='tr-weave-canvas';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;hero.prepend(canvas);
 const ctx=canvas.getContext('2d',{alpha:false}),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const ornament=document.createElement('canvas');ornament.className='tr-margin-glyphs';ornament.setAttribute('aria-hidden','true');hero.append(ornament);
 let raf=0,resolve=null,previous=null;
 function cover(target,img,w,h,right){const s=Math.max(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*s,ih=img.naturalHeight*s;target.drawImage(img,right?w-iw:(w-iw)/2,(h-ih)/2,iw,ih)}
 function finish(){if(raf)cancelAnimationFrame(raf);raf=0;canvas.hidden=true;if(resolve){const f=resolve;resolve=null;f()}}
 function drawOrnaments(){
  const w=hero.clientWidth,h=hero.clientHeight;if(!w||!h)return;
  const dpr=Math.min(2,window.devicePixelRatio||1);ornament.width=Math.round(w*dpr);ornament.height=Math.round(h*dpr);
  const c=ornament.getContext('2d');if(!c)return;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  const cell=Math.max(2,Math.min(5,Math.round(Math.min(w,h)/125)));
  // Sparse corner engravings: one-cell outline, transparent interior.
  const glyph=[[0,0],[1,1],[2,2],[3,3],[4,2],[5,1],[6,0],[0,3],[1,4],[2,5],[3,6],[4,5],[5,4],[6,3]];
  const diamond=[[0,3],[1,2],[2,1],[3,0],[4,1],[5,2],[6,3],[5,4],[4,5],[3,6],[2,5],[1,4]];
  c.fillStyle='#000';
  for(let k=0;k<4;k++){
   const right=k%2,bottom=k>=2,offset=cell*2;
   const points=k===0||k===3?glyph:diamond;
   for(const [x,y] of points)c.fillRect(right?w-offset-(x+1)*cell:offset+x*cell,bottom?h-offset-(y+1)*cell:offset+y*cell,cell,cell);
  }
 }
 new ResizeObserver(drawOrnaments).observe(hero);drawOrnaments();
 function palette(img){
  const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,64,64);const d=g.getImageData(0,0,64,64).data,bins=new Map();
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b);if(hi<95||hi-lo<24)continue;const key=[r>>5,g>>5,b>>5].join(',');let a=bins.get(key)||[0,0,0,0];a[0]++;a[1]+=r;a[2]+=g;a[3]+=b;bins.set(key,a)}
  const colors=[...bins.values()].map(a=>({n:a[0],rgb:a.slice(1).map(v=>Math.round(v/a[0]))})).sort((a,b)=>b.n-a.n);
  if(!colors.length)return ['#d4c6a0','#70899c'];
  const first=colors[0].rgb;let best=null,score=-1;
  for(const a of colors.slice(1,80)){const dist=Math.hypot(...a.rgb.map((v,i)=>v-first[i]));const s=dist*Math.sqrt(a.n);if(dist>=95&&s>score){best=a.rgb;score=s}}
  if(!best)best=first.map(v=>255-v);
  const brighten=rgb=>{const hi=Math.max(...rgb),f=hi<170?170/Math.max(1,hi):1;return 'rgb('+rgb.map(v=>Math.min(255,Math.round(v*f))).join(',')+')'};
  return [brighten(first),brighten(best)];
 }
 function reveal(img,right=false){
  finish();if(!ctx||reduced.matches||hero.hidden||document.hidden){previous={img,right};return Promise.resolve()}
  const old=previous;previous={img,right};const w=Math.max(1,hero.clientWidth),h=Math.max(1,hero.clientHeight),scale=Math.min(1.5,1600/Math.max(w,h));canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const W=canvas.width,H=canvas.height,cell=Math.min(W/51,H/91),ox=(W-51*cell)/2,oy=(H-91*cell)/2,tiles=[];
  function surface(photo,align){const c=document.createElement('canvas');c.width=W;c.height=H;cover(c.getContext('2d'),photo,W,H,align&&h>w);return c}
  const normal=surface(img,right),outgoing=old?surface(old.img,old.right):null;
  let colors=['#d4c6a0','#70899c'];if(!old)try{colors=palette(img)}catch(e){console.warn('Mineral palette fallback',e)}
  if(!old)for(let y=0;y<91;y++)for(let x=0;x<51;x++){
   const wave=Number(quadrant[Math.min(y,90-y)][Math.min(x,50-x)]);if(!wave)continue;
   const stage=componentStage(x,y),jitter=hash(x,y),left=Math.round(ox+x*cell),top=Math.round(oy+y*cell);
   tiles.push({x:left,y:top,w:Math.round(ox+(x+1)*cell)-left,h:Math.round(oy+(y+1)*cell)-top,wave,when:.04+stage*(wave===1?.15:.12)+jitter*.17});
  }
  const black=.20,first=1.45,second=1.15,hold=.45,texture=.65,settle=.65;
  const beginSecond=black+first,complete=beginSecond+second,textureAt=complete+hold,resolveAt=textureAt+texture,total=old?1.8:resolveAt+settle;
  const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);if(outgoing)ctx.drawImage(outgoing,0,0);
  canvas.hidden=false;let start=null;
  return new Promise(done=>{resolve=done;function frame(now){
   if(hero.hidden||document.hidden||!document.body.classList.contains('archive-page')||reduced.matches){finish();return}
   if(start===null)start=now;const t=Math.min(total,(now-start)/1000);
   ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
   if(outgoing){
    ctx.drawImage(outgoing,0,0);ctx.globalAlpha=ease(t/total);ctx.drawImage(normal,0,0);ctx.globalAlpha=1;
   }else if(t>=black){
    const visible=p=>p.wave===1?p.when<=t-black:t>=beginSecond&&p.when<=t-beginSecond;
    for(const p of tiles)if(visible(p)){ctx.fillStyle=colors[p.wave-1];ctx.fillRect(p.x,p.y,p.w,p.h)}
    if(t>=textureAt){
     ctx.save();ctx.beginPath();for(const p of tiles)ctx.rect(p.x,p.y,p.w,p.h);ctx.clip();ctx.globalAlpha=ease((t-textureAt)/texture);ctx.drawImage(normal,0,0);ctx.restore();
    }
    if(t>=resolveAt){ctx.globalAlpha=ease((t-resolveAt)/settle);ctx.drawImage(normal,0,0);ctx.globalAlpha=1}
   }
   if(t<total)raf=requestAnimationFrame(frame);else{raf=0;const f=resolve;resolve=null;f?.();}
  }raf=requestAnimationFrame(frame)});
 }
 return {reveal,finish,reset(){finish();previous=null}};
}
