// Compact, original cellular glyphs for the Appalachian Diaries.
// The shared Lithic Life engine evolves each glyph under B3/S23, with
// brief local support, followed by freely evolving, equally opaque live cells.
import {LithicLife} from './lithic-life/engine.js?v=3'
import {createDiaryOrganism as historical1} from './history-v1-journal-organisms.js?v=1'
import {createDiaryOrganism as historical2} from './history-v2-journal-organisms.js?v=1'
import {createDiaryOrganism as historical3} from './history-v3-journal-organisms.js?v=1'
import {createDiaryOrganism as historical4} from './history-v4-journal-organisms.js?v=1'
import {createDiaryOrganism as historical5} from './history-v5-journal-organisms.js?v=1'
export const diaryOrganismSets=[
 {id:'alphabet',label:'Mineral alphabet',size:21},
 {id:'previous',label:'Sparse',size:21},
 {id:'v5',label:'Full evolution',size:21,create:historical5},
 {id:'v4',label:'Quiet / luminous',size:21,create:historical4,cadence:n=>210+(n%7)*19},
 {id:'v3',label:'Woven geometry',size:35,create:historical3,cadence:()=>125},
 {id:'v2',label:'Continuous evolution',size:35,create:historical2,cadence:()=>125},
 {id:'v1',label:'First cellular glyphs',size:29,create:historical1,cadence:n=>n===4?330:720}
];
export const diaryOrganismSet=id=>diaryOrganismSets.find(s=>s.id===id)||diaryOrganismSets[0];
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
// The mineral alphabet: compact, independently composed Conway oscillators.
// Each motif evolves without pinned cells or periodic reinjection.
const refinedEntries=new Set([3,5,7,8,9]);
function composeRefined(n){
 const rot=(x,y,t)=>{for(let i=0;i<t;i++)[x,y]=[-y,x];return[x,y]};
 const motifs={
  toad:[[0,0],[1,0],[2,0],[-1,1],[0,1],[1,1]],
  beacon:[[0,0],[0,1],[1,0],[1,1],[2,2],[2,3],[3,2],[3,3]],
  tub:[[0,-1],[1,0],[0,1],[-1,0]],
  blinker:[[-1,0],[0,0],[1,0]]
 };
 const motif=(m,x,y,c,t=0,mirror=false)=>motifs[m].map(([a,b])=>{
  const [u,v]=rot(mirror?-a:a,b,t);return[x+u,y+v,c]
 });
 switch(n){
 case 3: // A three-phase crystalline rosette (the Conway pulsar).
  return [-6,-1,1,6].flatMap(a=>[-4,-3,-2,2,3,4].flatMap(b=>{
   const c=Math.abs(a)===6?1:Math.abs(b)===2?3:2;
   return [[a,b,c],[b,a,c]]
  }));
 case 5: // Three stepped wave crests, alternating through adjacent phases.
  return [-6,0,6].flatMap((x,i)=>motif('toad',x,i===1?-2:1,i+1,1));
 case 7: // Four angular personalities arranged around a crystalline nucleus.
  return [0,1,2,3].flatMap(t=>{const [x,y]=rot(0,-6,t);return motif('toad',x,y,[1,2,3,1][t],t)}).concat(motif('tub',0,0,2));
 case 8: // Four inward-facing memory modules.
  return [[-5,-5,0],[5,-5,1],[5,5,2],[-5,5,3]].flatMap(([x,y,t])=>motif('beacon',x,y,t%2+1,t));
 case 9: // Mirror-symmetric optical facets with a gold iris.
  return [...motif('beacon',-7,-3,1),...motif('beacon',7,-3,1,0,true),...motif('tub',0,0,2),...motif('blinker',0,-4,3),...motif('blinker',0,4,3)];
 default:return compose(n)
 }
}
export function createDiaryOrganism(n,canvas,variant="alphabet"){
 const historical=diaryOrganismSet(variant).create;if(historical)return historical(n,canvas);
 const refined=variant==="alphabet"&&refinedEntries.has(n),pure=n===4||refined;
 const colors=schemes[n]||schemes[n%11+1],seed=refined?composeRefined(n):compose(n),ctx=canvas.getContext('2d',{alpha:true})
 canvas.width=canvas.height=SIZE
 const world=new LithicLife(SIZE,SIZE,{mode:pure?'conway':'weave',regenerate:false,symmetry:false}).reset({empty:true})
 // Reintroduce the seed locally, then release it to the full Conway field.
 // No dim cells or clipped growth: every live cell is visible at equal opacity.
 const cycle=19+(n*3)%7,hold=4;
 let nextSow=cycle;
 const sow=(initial=false)=>{
   const gen=world.generation;
   for(const [x,y,c] of seed){
     const delay=initial?0:Math.floor(Math.max(Math.abs(x),Math.abs(y))/4);
     const until=pure?0:gen+delay+hold;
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
   if(!pure&&world.generation>=nextSow){
     // Allow dense generations to settle before adding a new seed.
     if(world.live<=100||world.generation>=nextSow+7){sow();nextSow=world.generation+cycle}
   }
   if(pure&&!world.live)sow(true);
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
