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
export function lithicWeave(hero){
 const canvas=document.createElement('canvas');canvas.className='tr-weave-canvas';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;hero.prepend(canvas);
 const ctx=canvas.getContext('2d',{alpha:false}),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let raf=0,resolve=null,previous=null;
 function cover(img,w,h,right){const s=Math.max(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*s,ih=img.naturalHeight*s;ctx.drawImage(img,right?w-iw:(w-iw)/2,(h-ih)/2,iw,ih)}
 function finish(){if(raf)cancelAnimationFrame(raf);raf=0;canvas.hidden=true;if(resolve){const f=resolve;resolve=null;f()}}
 function reveal(img,right=false){
  finish();if(!ctx||reduced.matches||hero.hidden||document.hidden){previous={img,right};return Promise.resolve()}
  const old=previous;previous={img,right};const w=Math.max(1,hero.clientWidth),h=Math.max(1,hero.clientHeight),scale=Math.min(1.5,1600/Math.max(w,h));canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const W=canvas.width,H=canvas.height,cell=Math.min(W/51,H/91),nx=Math.ceil(W/cell),ny=Math.ceil(H/cell),ox=(W-51*cell)/2,oy=(H-91*cell)/2,tiles=[];
  // Preserve square cells and the entire central composition on any screen.
  const x0=Math.floor(-ox/cell),x1=Math.ceil((W-ox)/cell),y0=Math.floor(-oy/cell),y1=Math.ceil((H-oy)/cell);
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const wave=x>=0&&x<51&&y>=0&&y<91?Number(quadrant[Math.min(y,90-y)][Math.min(x,50-x)]):0;
   const when=wave?.15+componentStage(x,y)*.57+(wave===2?1.2:0):6+hash(x,y)*2.7;
   tiles.push({x:ox+x*cell,y:oy+y*cell,when});
  }
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);if(old)cover(old.img,W,H,old.right&&h>w);
  canvas.hidden=false;let start=null;
  return new Promise(done=>{resolve=done;function frame(now){
   if(hero.hidden||document.hidden||!document.body.classList.contains('archive-page')||reduced.matches){finish();return}
   if(start===null)start=now;const t=Math.min(8.7,(now-start)/1000);
   ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);if(old)cover(old.img,W,H,old.right&&h>w);
   ctx.save();ctx.beginPath();for(const p of tiles)if(p.when<=t){const x=Math.round(p.x),y=Math.round(p.y);ctx.rect(x,y,Math.round(p.x+cell)-x,Math.round(p.y+cell)-y)}ctx.clip();cover(img,W,H,right&&h>w);ctx.restore();
   if(t<8.7)raf=requestAnimationFrame(frame);else{raf=0;const f=resolve;resolve=null;f?.();}
  }raf=requestAnimationFrame(frame)});
 }
 return {reveal,finish,reset(){finish();previous=null}};
}
