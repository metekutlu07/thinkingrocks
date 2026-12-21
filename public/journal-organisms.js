// Compact, original cellular glyphs for the Appalachian Diaries.
// The shared Lithic Life engine evolves each glyph under B3/S23, with
// brief local support, followed by freely evolving, equally opaque live cells.
import {LithicLife} from './lithic-life/engine.js?v=3'
const SIZE=21,CENTER=10
const schemes={
 1:['#b8c5dc','#f0eff7','#776c9b'],
 2:['#9c73e5','#d8bcff','#7654b3'],
 3:['#d6a86e','#e7d4a9','#b97079'],
 4:['#5c9ef5','#b0e8fb','#79d9cc'],
 5:['#dc89af','#f3be8c','#ad82ed'],
 6:['#eeb469','#fce0a7','#a374de'],
 7:['#a78aef','#66d5cb','#f2c07e'],
 8:['#70bbd1','#b5a2ef','#d5d9ec'],
 9:['#65d3ce','#efc783','#c1adf6'],
 10:['#e6a970','#e77eaa','#f4e3b2'],
 11:['#a1a2ed','#76ded2','#e1e9fa']
}
function compose(n){
 const cells=new Map()
 const put=(x,y,c=1)=>{if(Math.abs(x)<=8&&Math.abs(y)<=8)cells.set(x+','+y,[x,y,c])}
 const line=(x,y,dx,dy,len,c)=>{for(let i=0;i<len;i++)put(x+i*dx,y+i*dy,c)}
 const diamond=(cx,cy,r,c)=>{for(let y=-r;y<=r;y++){const x=r-Math.abs(y);put(cx-x,cy+y,c);put(cx+x,cy+y,c)}}
 const cross=(x,y,r,c)=>{line(x-r,y,1,0,2*r+1,c);line(x,y-r,0,1,2*r+1,c)}
 const rot=(x,y,t)=>{for(let i=0;i<t;i++)[x,y]=[-y,x];return[x,y]}
 const beacon=(x,y,c,t=0)=>{for(const [a,b] of [[0,0],[0,1],[1,0],[1,1],[2,2],[2,3],[3,2],[3,3]]){const [u,v]=rot(a,b,t);put(x+u,y+v,c)}}
 const toad=(x,y,c,t=0)=>{for(const [a,b] of [[0,0],[1,0],[2,0],[-1,1],[0,1],[1,1]]){const [u,v]=rot(a,b,t);put(x+u,y+v,c)}}
 const stroke=(points,c,turn=0)=>{for(let i=1;i<points.length;i++){const [x0,y0]=points[i-1],[x1,y1]=points[i];const steps=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));for(let j=0;j<=steps;j++){const [x,y]=rot(Math.round(x0+(x1-x0)*j/Math.max(1,steps)),Math.round(y0+(y1-y0)*j/Math.max(1,steps)),turn);put(x,y,c)}}}
 switch(n){
 case 1: // Four short strokes, with a quiet central void.
  for(let t=0;t<4;t++)stroke([[-1,-5],[1,-5]],1+(t%2),t)
  break
 case 2: // A single crystalline facet with axial tips.
  diamond(0,0,4,1);put(0,-5,2);put(0,5,2);put(0,0,3);break
 case 3: // Small angular rosette, open between its four arms.
  for(const [x,y,t] of [[0,-5,0],[5,0,1],[0,5,2],[-5,0,3]])toad(x,y,1+(t%3),t);break
 case 4: // Three freely travelling Conway gliders, unchanged.
  for(const [cx,cy,c] of [[-6,-6,3],[0,0,1],[6,6,2]])for(const [x,y] of [[0,-1],[1,0],[-1,1],[0,1],[1,1]])put(cx+x,cy+y,c)
  break
 case 5: // Three oscillating pairs forming a small waveform.
  beacon(-6,-6,1);beacon(0,0,2,1);beacon(6,6,3,2)
  break
 case 6: // A diamond and a small interior cross.
  diamond(0,0,3,1);for(let t=0;t<4;t++){const [x,y]=rot(0,-6,t);const [dx,dy]=rot(1,0,t);line(x-dx,y-dy,dx,dy,3,3)}
  break
 case 7: // Four small oscillating facets.
  for(const [x,y,t] of [[-5,-5,0],[5,-5,1],[-5,5,2],[5,5,3]])beacon(x,y,1+(t%3),t);break
 case 8: // Two linked pairs of oscillating memory cells.
  beacon(-4,-3,1);beacon(4,3,2,1);break
 case 9: // A compact optical outline, containing a single pixel iris.
  stroke([[-5,0],[-2,-2],[2,-2],[5,0],[2,2],[-2,2],[-5,0]],1)
  diamond(0,0,1,2);put(0,0,3);break
 default:
  diamond(0,0,4,1);cross(0,0,1,2)
  for(let t=0;t<4;t++){const [x,y]=rot(0,-5,t);put(x,y,1+(n+t)%3)}
 }
 return [...cells.values()]
}
export function createDiaryOrganism(n,canvas){
 const colors=schemes[n]||schemes[n%11+1],seed=compose(n),ctx=canvas.getContext('2d',{alpha:true})
 canvas.width=canvas.height=SIZE
 const world=new LithicLife(SIZE,SIZE,{mode:n===4?'conway':'weave',regenerate:false,symmetry:false}).reset({empty:true})
 // Reintroduce the seed locally, then release it to the full Conway field.
 // No dim cells or clipped growth: every live cell is visible at equal opacity.
 const cycle=19+(n*3)%7,hold=4;
 let nextSow=cycle;
 const sow=(initial=false)=>{
   const gen=world.generation;
   for(const [x,y,c] of seed){
     const delay=initial?0:Math.floor(Math.max(Math.abs(x),Math.abs(y))/4);
     const until=n===4?0:gen+delay+hold;
     if(delay)world.pending.push({at:gen+delay,x:x+CENTER,y:y+CENTER,v:c,until});
     else world.put(x+CENTER,y+CENTER,c,until);
   }
 };
 const reset=()=>{world.reset({empty:true});nextSow=cycle;sow(true)};
 const paint=()=>{ctx.clearRect(0,0,SIZE,SIZE);ctx.globalAlpha=1;
   for(let i=0;i<world.cells.length;i++){const v=world.cells[i];if(v){ctx.fillStyle=colors[(v-1)%colors.length];ctx.fillRect(i%SIZE,Math.floor(i/SIZE),1,1)}}
 };
 reset();paint();return {tick(){
   world.step({seed:false});
   if(n!==4&&world.generation>=nextSow){
     // Allow dense generations to settle before adding a new seed.
     if(world.live<=100||world.generation>=nextSow+7){sow();nextSow=world.generation+cycle}
   }
   if(n===4&&!world.live)sow(true);
   paint();
 },reset(){reset();paint()}}
}

// Real, small Conway organisms on the same lattice as the diary glyphs.
export function createDiaryAmbient(n,canvas){
 const size=9,ctx=canvas.getContext('2d');canvas.width=canvas.height=size;
 const world=new LithicLife(size,size,{mode:'conway',regenerate:false,symmetry:false}).reset({empty:true});
 const reset=()=>{world.reset({empty:true});if(n%3===0)world.traveler(4,4,'glider',n%4,1);else if(n%3===1){for(let x=3;x<=5;x++)world.put(x,4,1)}else{for(const [x,y] of [[3,3],[4,3],[2,4],[5,4],[3,5],[4,5]])world.put(x,y,1)}};
 const paint=()=>{ctx.clearRect(0,0,size,size);ctx.fillStyle='#c2c2c2';for(let i=0;i<world.cells.length;i++)if(world.cells[i])ctx.fillRect(i%size,Math.floor(i/size),1,1)};
 reset();paint();return {tick(){world.step({seed:false});if(!world.live)reset();paint()},reset(){reset();paint()}}
}
