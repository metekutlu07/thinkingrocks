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
 switch(n){
 case 1: // Fragment: broken, offset crystal contours.
  for(let t=0;t<4;t++){for(let i=0;i<8;i++){let [x,y]=rot(2+i,-10+2*Math.floor(i/2),t);put(x,y,1);[x,y]=rot(2+i,-9+2*Math.floor(i/2),t);put(x,y,2)}const [x,y]=rot(9,-5,t);block(x,y,3)}
  for(const [x,y] of [[-1,-1],[1,1],[-3,2],[4,-3]])put(x,y,2);break
 case 2: // Crystal: axial symmetry, pointed crown and faceted wings.
  for(let y=-10;y<=7;y++){const w=y<-5?y+11:y<3?6:9-y;put(-w,y,1);put(w,y,1);if(y>=-5&&y<=5){put(-2,y,2);put(2,y,2)}}
  for(let t of [-1,1]){for(let i=0;i<8;i++){put(t*(5+i/2|0),-6+i,3);put(t*(5+i/2|0),5-i,1)}line(t*3,8,t,0,3,2);line(t*7,1,t,-1,4,2)}
  diamond(0,0,4,2);put(0,0,3);break
 case 3: // Rosette: mineral interference geometry from the existing Lithic Life engine.
  for(const [x,y,c] of geometry('rosette',11))put(x,y,c)
  for(let t=0;t<4;t++){const [x,y]=rot(8,8,t);block(x,y,3)}break
 case 4: // Three actual Conway gliders, travelling along the same diagonal.
  for(const [cx,cy,c] of [[-8,-8,3],[-1,-1,1],[6,6,2],[-8,4,2],[4,-8,1]])for(const [x,y] of [[0,-1],[1,0],[-1,1],[0,1],[1,1]])put(cx+x,cy+y,c)
  break
 case 5: // Wave: three parallel stepped acoustic contours.
  for(let x=-11;x<=11;x++){const y=4-Math.abs(((x+18)%12)-6);put(x,y,2);put(x,y-4,1);put(x,y+4,3);if(x%3===0){put(x,y+1,2);put(x,y-5,1)}}
  break
 case 6: // Nucleus: a faceted core with an interrupted orbital geometry.
  diamond(0,0,6,1);diamond(0,0,3,2);block(-1,-1,2)
  for(let t=0;t<4;t++){for(let i=0;i<6;i++){const [x,y]=rot(i+2,-10+i,t);put(x,y,3)}const [x,y]=rot(8,-4,t);put(x,y,2)}
  break
 case 7: // Quadrant: four differently coloured mineral bodies entwined.
  for(let t=0;t<4;t++){const [cx,cy]=rot(-5,-5,t);diamond(cx,cy,4,1+(t%3));diamond(cx,cy,2,1+((t+1)%3));put(cx,cy,2);let [x,y]=rot(-1,-4,t);line(x,y,...rot(0,1,t),4,3)}
  diamond(0,0,2,2);break
 case 8: // Matrix: repeated nested records, arranged like woven memory.
  for(let y=-8;y<=8;y+=8)for(let x=-8;x<=8;x+=8){diamond(x,y,3,Math.abs(y)===8?1:2);block(x-1,y-1,3);if(x<8)put(x+4,y,2);if(y<8)put(x,y+4,2)}
  for(let t=0;t<4;t++){const [x,y]=rot(0,4,t);put(x,y,2)}break
 case 9: // Optical: an almond-shaped mineral eye and faceted iris.
  for(let x=-11;x<=11;x++){const y=Math.round(5*Math.sin(Math.PI*(x+11)/22));put(x,-y,1);put(x,y,1);if(Math.abs(x)>5){put(x,-y-1,3);put(x,y+1,3)}}
  diamond(0,0,5,3);diamond(0,0,3,2);block(-1,-1,2);for(let t=0;t<4;t++){let [x,y]=rot(0,9,t);put(x,y,2);[x,y]=rot(1,9,t);put(x,y,1)}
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
 const colors=schemes[n]||schemes[n%11+1], seed=compose(n), ctx=canvas.getContext('2d',{alpha:false})
 canvas.width=canvas.height=SIZE
 const world=new LithicLife(SIZE,SIZE,{mode:'weave',landscape:true,regenerate:false,symmetry:false}).reset({empty:true})
 // Use the project page's continuous weaving approach: growth, temporary
 // local support, and release. A new motif grows into the existing world.
 const sow=(initial=false)=>{
   const gen=world.generation;
   for(const [x,y,c] of seed){
     const delay=initial?0:Math.floor(Math.max(Math.abs(x),Math.abs(y))/3);
     const until=n===4?0:gen+delay+8;
     if(delay)world.pending.push({at:gen+delay,x:x+CENTER,y:y+CENTER,v:c,until});
     else world.put(x+CENTER,y+CENTER,c,until);
   }
 };
 const reset=()=>{world.reset({empty:true});sow(true)};
 const paint=()=>{ctx.fillStyle='#000';ctx.fillRect(0,0,SIZE,SIZE);for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const v=world.cells[y*SIZE+x];if(v){ctx.fillStyle=colors[(v-1)%colors.length];ctx.fillRect(x,y,1,1)}}}
 reset();paint();return {tick(){
   world.step({seed:false});
   // Keep a continuous history. Local seeding restores the characteristic
   // motif periodically rather than resetting all cells or replaying frames.
   if(n!==4 && (world.generation%36===0 || (world.generation%12===0&&world.live<12)))sow();
   if(n===4 && world.generation%48===0 && world.live<20)sow();
   paint();
 },reset(){reset();paint()}}
}

