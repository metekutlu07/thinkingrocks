// Each diary entry introduces one mineral-coloured cellular glyph.
// Original cellular glyphs inspired by woven geometry. Local seeds grow,
// then evolve under Conway B3/S23; old generations are never wiped between seeds.
import {LithicLife,geometry} from './lithic-life/engine.js?v=3'
const SIZE=35, CENTER=17
const schemes={
 1:['#b8c5dc','#f0eff7','#776c9b'],
 2:['#9c73e5','#d8bcff','#7654b3'],
 3:['#cfd9ef','#aa7bee','#64d8d1'],
 4:['#5c9ef5','#b0e8fb','#79d9cc'],
 5:['#e47eb4','#f3be8c','#ad82ed'],
 6:['#eeb469','#fce0a7','#a374de'],
 7:['#a78aef','#66d5cb','#f2c07e'],
 8:['#70bbd1','#b5a2ef','#d5d9ec'],
 9:['#65d3ce','#efc783','#c1adf6'],
 10:['#e6a970','#e77eaa','#f4e3b2'],
 11:['#a1a2ed','#76ded2','#e1e9fa']
}
function compose(n){
 const cells=new Map()
 const put=(x,y,c=1)=>{if(Math.abs(x)<13&&Math.abs(y)<13)cells.set(x+','+y,[x,y,c])}
 const line=(x,y,dx,dy,len,c)=>{for(let i=0;i<len;i++)put(x+i*dx,y+i*dy,c)}
 const block=(x,y,c)=>{put(x,y,c);put(x+1,y,c);put(x,y+1,c);put(x+1,y+1,c)}
 const diamond=(cx,cy,r,c)=>{for(let y=-r;y<=r;y++){const x=r-Math.abs(y);put(cx-x,cy+y,c);put(cx+x,cy+y,c)}}
 const square=(cx,cy,r,c)=>{for(let d=-r;d<=r;d++){put(cx+d,cy-r,c);put(cx+d,cy+r,c);put(cx-r,cy+d,c);put(cx+r,cy+d,c)}}
 const rot=(x,y,t)=>{for(let i=0;i<t;i++)[x,y]=[-y,x];return[x,y]}
 const cross=(x,y,r,c)=>{line(x-r,y,1,0,2*r+1,c);line(x,y-r,0,1,2*r+1,c)}
 // Stepped orthogonal polygons, with diagonal arms and deliberately squared ends.
 const stroke=(points,c,turn=0)=>{for(let i=1;i<points.length;i++){const [x0,y0]=points[i-1],[x1,y1]=points[i];const steps=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));for(let j=0;j<=steps;j++){const [x,y]=rot(Math.round(x0+(x1-x0)*j/Math.max(1,steps)),Math.round(y0+(y1-y0)*j/Math.max(1,steps)),turn);put(x,y,c)}}}
 const arm=(turn,c,accent)=>{stroke([[0,-3],[0,-7],[-4,-11],[-4,-7],[0,-3],[4,-7],[4,-11],[0,-7]],c,turn);stroke([[0,-5],[-2,-7],[-2,-9]],accent,turn);stroke([[0,-5],[2,-7],[2,-9]],accent,turn)}
 const wing=(turn,c,accent)=>{stroke([[4,-4],[7,-7],[7,-11],[8,-11],[8,-8],[11,-8],[11,-7],[7,-7]],c,turn);stroke([[5,-4],[8,-7],[10,-7]],accent,turn)}
 switch(n){
 case 1: // Broken crystal: stepping arms open out from a small cross.
  diamond(0,0,4,2);cross(0,0,2,1);
  for(let t=0;t<4;t++){wing(t,1,3);stroke([[0,-4],[0,-7],[-2,-9],[-2,-11]],2,t)}break
 case 2: // Crown: faceted crystal with vertically extended arrowheads.
  diamond(0,0,8,1);diamond(0,0,5,2);cross(0,0,3,3);
  for(let t of [0,2]){arm(t,2,1);stroke([[-3,-7],[-5,-9],[-5,-11]],3,t);stroke([[3,-7],[5,-9],[5,-11]],3,t)}
  for(let t of [1,3]){stroke([[0,-7],[0,-10],[-3,-10]],1,t);stroke([[0,-10],[3,-10]],1,t)}break
 case 3: // Rosette: eight directions, diagonal wings and square terminals.
  diamond(0,0,5,2);diamond(0,0,3,3);cross(0,0,2,1);
  for(let t=0;t<4;t++){arm(t,1,2);wing(t,2,3)}break
 case 4: // Three actual Conway gliders, travelling along the same diagonal.
  for(const [cx,cy,c] of [[-8,-8,3],[-1,-1,1],[6,6,2],[-8,4,2],[4,-8,1]])for(const [x,y] of [[0,-1],[1,0],[-1,1],[0,1],[1,1]])put(cx+x,cy+y,c)
  break
 case 5: // Voice: woven stepped wave, with angular terminals and rays.
  for(let x=-11;x<=11;x++){const y=4-Math.abs(((x+18)%12)-6);put(x,y,2);put(x,y-1,2);put(x,y-4,1);put(x,y+4,3)}
  for(let t of [1,3]){stroke([[-3,-8],[0,-11],[3,-8]],1,t);stroke([[0,-11],[0,-12]],2,t)}break
 case 6: // Nucleus: a faceted core with diagonal extensions and orthogonal ends.
  diamond(0,0,7,1);diamond(0,0,5,2);diamond(0,0,3,3);cross(0,0,2,2);
  for(let t=0;t<4;t++){wing(t,3,1);stroke([[0,-7],[0,-10],[-2,-10]],2,t);stroke([[0,-10],[2,-10]],2,t)}break
 case 7: // Four bodies: four connected diamonds around a common axis.
  diamond(0,0,3,2);cross(0,0,2,3);
  for(let t=0;t<4;t++){const [cx,cy]=rot(-6,-6,t);diamond(cx,cy,4,1+(t%3));diamond(cx,cy,2,1+((t+1)%3));put(cx,cy,2);
    stroke([[-2,-2],[-4,-4],[-6,-4],[-6,-6]],3,t);
    stroke([[-6,-10],[-6,-12],[-4,-12]],1+(t%3),t)
  }break
 case 8: // Matrix: repeated nested records, arranged like woven memory.
  for(let y=-8;y<=8;y+=8)for(let x=-8;x<=8;x+=8){diamond(x,y,3,Math.abs(y)===8?1:2);block(x-1,y-1,3);if(x<8)put(x+4,y,2);if(y<8)put(x,y+4,2)}
  for(let t=0;t<4;t++){const [x,y]=rot(0,4,t);put(x,y,2)}break
 case 9: // Optical: elongated six-sided eye with crossed iris and squared rays.
  stroke([[-12,0],[-6,-6],[6,-6],[12,0],[6,6],[-6,6],[-12,0]],1);
  stroke([[-10,0],[-5,-5],[5,-5],[10,0],[5,5],[-5,5],[-10,0]],3);
  diamond(0,0,5,2);diamond(0,0,3,3);cross(0,0,2,2);
  for(let t of [0,2]){stroke([[0,-6],[0,-9],[-3,-9]],1,t);stroke([[0,-9],[3,-9]],1,t)}
  break
 case 10:
  for(let r=3;r<=11;r+=4)diamond(0,0,r,1+(r%3));block(-1,-1,2);break
 case 11:
  for(let y=-8;y<=8;y+=4)for(let x=-8;x<=8;x+=4)diamond(x,y,2,1+((x+y+24)%3));break
 default: // Future entries have a deterministic, distinct seed until curated.
  for(const [x,y,c] of geometry(['rosette','diamond','chevron','stairs'][n%4],10,n%4))put(x,y,c)
  for(let t=0;t<4;t++){const [x,y]=rot(6+(n%4),7,t);block(x,y,3)}
 }
 return [...cells.values()]
}
export function createDiaryOrganism(n,canvas){
 const colors=schemes[n]||schemes[n%11+1], seed=compose(n), ctx=canvas.getContext('2d',{alpha:true})
 canvas.width=canvas.height=SIZE
 const world=new LithicLife(SIZE,SIZE,{mode:'weave',landscape:true,regenerate:false,symmetry:false}).reset({empty:true})
 // Use the project page's continuous weaving approach: growth, temporary
 // local support, and release. A new motif grows into the existing world.
 const sow=(initial=false)=>{
   const gen=world.generation;
   for(const [x,y,c] of seed){
     const delay=initial?0:Math.floor(Math.max(Math.abs(x),Math.abs(y))/3);
     const until=n===4?0:gen+delay+17;
     if(delay)world.pending.push({at:gen+delay,x:x+CENTER,y:y+CENTER,v:c,until});
     else world.put(x+CENTER,y+CENTER,c,until);
   }
 };
 const reset=()=>{world.reset({empty:true});sow(true)};
 const paint=()=>{ctx.clearRect(0,0,SIZE,SIZE);for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const v=world.cells[y*SIZE+x];if(v){ctx.globalAlpha=n===4||world.hold[y*SIZE+x]>world.generation?1:.64;ctx.fillStyle=colors[(v-1)%colors.length];ctx.fillRect(x,y,1,1)}}ctx.globalAlpha=1}
 reset();paint();return {tick(){
   world.step({seed:false});
   // Keep a continuous history. Local seeding restores the characteristic
   // motif periodically rather than resetting all cells or replaying frames.
   if(n!==4 && (world.generation%27===0 || (world.generation%12===0&&world.live<12)))sow();
   if(n===4 && world.generation%48===0 && world.live<20)sow();
   paint();
 },reset(){reset();paint()}}
}

// Small, unpinned Conway organisms in the margins of the shared grid.
export function createDiaryAmbient(n,canvas){
 const size=19,ctx=canvas.getContext('2d');canvas.width=canvas.height=size;
 const world=new LithicLife(size,size,{mode:'conway',regenerate:false,symmetry:false}).reset({empty:true});
 const shapes=['glider','oscillator','ship','glider','oscillator','ship'];
 const reset=()=>{world.reset({empty:true});world.traveler(9,9,shapes[n%6],n%4,1)};
 const paint=()=>{ctx.clearRect(0,0,size,size);ctx.fillStyle='#c2c2c2';for(let i=0;i<world.cells.length;i++)if(world.cells[i])ctx.fillRect(i%size,Math.floor(i/size),1,1)};
 reset();paint();return {tick(){world.step({seed:false});if(!world.live)reset();paint()},reset(){reset();paint()}}
}

