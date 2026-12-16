// Public overlay derived from the laboratory's colour segmentation and contour renderer.
export function homepageBasketry(hero,{annotations=false}={}){
 const c=document.createElement('canvas');c.className='tr-basketry-overlay';c.setAttribute('aria-hidden','true');c.hidden=true;hero.append(c);
 const ctx=c.getContext('2d'),small=document.createElement('canvas'),sctx=small.getContext('2d',{willReadFrequently:true}),base=document.createElement('canvas'),bctx=base.getContext('2d');
 let source=null,right=false,settings={enabled:false},colour='invert',motion='snake',regions=[],selected=[],pixels=null,labels=null,W=64,H=45,elapsed=0,last=null,selectionOffset=0,raf=0,suspended=false;
 const val=id=>settings[id];
 const gridResolution=()=>Math.max(1,Math.round(val('res')/(matchMedia('(max-width: 700px) and (pointer: coarse)').matches?1.5:1)));
let active=[],nextSwitch=Infinity,lastReplaced=null,prepared=null,prepToken=0,lastPaint=-Infinity;
const fadeTime=.8;
// Points are manually registered to the source photographs, not inferred from hue.
const specimens={
 // Dunite, New Zealand: caption confirms olivine with accessory phlogopite, chromite and calcite.
 // Individual accessory grains are interpretive; points refer to the un-cropped source photograph.
 '01.jpg':[
  {name:'Olivine',points:[[.31,.32],[.4,.48],[.15,.26],[.62,.39],[.73,.54],[.87,.22],[.93,.44],[.45,.73],[.51,.82],[.28,.41],[.36,.63],[.11,.61],[.64,.77],[.54,.06],[.55,.14],[.68,.09],[.61,.91],[.91,.83],[.24,.88],[.19,.84],[.75,.71],[.82,.91],[.12,.08],[.14,.42],[.37,.07]]},
  {name:'Phlogopite',points:[[.065,.88],[.455,.035],[.59,.055]]},
  {name:'Chromite',points:[[.30,.54],[.18,.74],[.83,.38],[.35,.82],[.87,.65],[.78,.96],[.51,.21]]},
  {name:'Calcite',points:[[.77,.85],[.014,.69]]}
 ],
 '04.jpeg':[
  {name:'Quartz',points:[[.075,.25],[.13,.37],[.19,.43],[.075,.53],[.18,.58],[.25,.62],[.12,.70],[.23,.73],[.15,.84],[.27,.85],[.20,.94],[.06,.79],[.08,.04],[.18,.32]]},
  {name:'Lepidolite',points:[[.325,.43],[.38,.46],[.42,.51],[.48,.55],[.39,.60],[.46,.65],[.52,.68],[.55,.72],[.61,.69],[.65,.73],[.70,.78],[.74,.83],[.76,.86],[.53,.81],[.47,.76],[.33,.52],[.58,.59]]},
  {name:'Elbaite',points:[[.28,.07],[.34,.12],[.42,.12],[.47,.18],[.32,.22],[.36,.29],[.43,.30],[.57,.18],[.62,.24],[.65,.29],[.69,.36],[.70,.43],[.64,.48],[.59,.41],[.84,.07],[.89,.1],[.94,.13],[.93,.035],[.80,.10]]},
  {name:'Mica cleavage',points:[[.32,.45],[.36,.52],[.42,.57],[.45,.62],[.49,.68],[.54,.75],[.60,.70],[.66,.77],[.72,.84],[.58,.82],[.50,.72],[.40,.53]]},
  {name:'Microfracture',points:[[.348,.093],[.417,.158],[.466,.206],[.455,.274],[.169,.445],[.127,.534],[.675,.408],[.592,.405],[.824,.330],[.863,.395]]},
  {name:'Crystal boundary',points:[[.245,.315],[.285,.345],[.463,.354],[.493,.281],[.503,.169],[.756,.434],[.598,.546],[.301,.792],[.790,.881],[.779,.193],[.131,.11]]}
 ],
 // Augite-bearing syenite, Alfred Pasieka / SPL. Grain assignments are interpretive.
 '09.jpg':[
  {name:'Augite candidate',points:[[.50,.49],[.53,.48],[.54,.53],[.47,.56],[.46,.51],[.55,.56],[.59,.48],[.51,.59],[.49,.62],[.80,.34],[.78,.37],[.61,.14],[.58,.22],[.42,.19]]},
  {name:'Crystal rim',points:[[.537,.329],[.518,.356],[.481,.391],[.426,.459],[.38,.535],[.602,.401],[.618,.458],[.642,.504],[.617,.537],[.567,.588]]},
  {name:'Alkali feldspar candidate',points:[[.21,.13],[.13,.31],[.018,.38],[.84,.165],[.90,.255],[.72,.445],[.55,.65],[.67,.76],[.71,.69],[.85,.94],[.34,.565],[.46,.22]]},
  {name:'Feldspar candidate',points:[[.28,.306],[.24,.39],[.36,.355],[.39,.26],[.49,.13],[.66,.19],[.71,.23],[.79,.075],[.73,.36],[.81,.80],[.91,.824]]},
  {name:'Mineral intergrowth',points:[[.25,.337],[.33,.336],[.36,.39],[.28,.44],[.32,.50],[.46,.30],[.53,.23],[.58,.17],[.68,.14],[.76,.49],[.76,.58],[.72,.62],[.08,.14],[.15,.095],[.21,.22],[.43,.44],[.37,.42],[.67,.59],[.74,.56],[.87,.29]]},
  {name:'Alteration texture',points:[[.89,.50],[.93,.55],[.85,.58],[.88,.64],[.16,.65],[.19,.66],[.22,.71],[.31,.10],[.49,.047],[.52,.88],[.58,.94]]}
 ],
 // Muscovite kink folds (Alex Strekeisen, XPL, field of view 7 mm).
 // Bright differently oriented mica lamellae share one mineral identity.
 '03.jpeg':[
  {name:'Muscovite',points:[[.40,.07],[.44,.15],[.51,.19],[.42,.34],[.49,.43],[.58,.44],[.35,.49],[.27,.55],[.31,.65],[.38,.73],[.45,.82],[.50,.84],[.53,.71],[.55,.61],[.64,.52],[.79,.15],[.85,.56],[.93,.89],[.06,.12],[.08,.38],[.14,.47],[.16,.62]]},
  {name:'Folded muscovite',points:[[.17,.42],[.20,.50],[.12,.80],[.14,.86],[.78,.57],[.77,.79],[.81,.20],[.89,.38]]},
  {name:'Kink fold',points:[[.18,.46],[.115,.81],[.22,.19]]},
  {name:'Mica cleavage',points:[[.40,.66],[.28,.59],[.55,.36],[.66,.47],[.36,.79],[.09,.45]]},
  {name:'Fold hinge',points:[[.185,.40],[.128,.78],[.79,.55],[.76,.78],[.84,.20]]},
  {name:'Quartz candidate',points:[[.19,.25],[.24,.15],[.57,.08],[.63,.13],[.67,.67],[.71,.69],[.78,.71],[.65,.91],[.74,.94],[.97,.64],[.46,.75]]},
  {name:'Dark mineral grain',points:[[.19,.32],[.80,.34],[.73,.46],[.87,.69],[.37,.94]]}
 ],
 // Garnetiferous mica schist: provisional assignments based on grain shape, cleavage and color.
 '02.jpeg':[
  {name:'Muscovite',points:[[.12,.09],[.29,.43],[.37,.78],[.30,.90],[.66,.35],[.55,.52],[.51,.65],[.59,.48]]},
  {name:'Biotite',points:[[.76,.43],[.85,.61],[.92,.68],[.96,.29],[.17,.35]]},
  {name:'Garnet candidate',points:[[.22,.68],[.74,.75],[.73,.30]]},
  {name:'Quartz / Feldspar',points:[[.50,.36],[.81,.42],[.63,.60],[.32,.27]]},
  {name:'Mica',points:[[.35,.20],[.59,.71],[.52,.83],[.33,.56],[.19,.51],[.69,.55]]},
  {name:'Mica candidate',points:[[.88,.29],[.23,.03],[.61,.17]]},
  {name:'Mineral grain',points:[[.62,.24],[.57,.09],[.025,.73]]},
  {name:'Optical extinction',points:[[.75,.68],[.843,.235]]},
  {name:'Mineral inclusion',points:[[.47,.93],[.60,.895],[.83,.785],[.22,.20]]}
 ],
 // Folded mica schist. Photographer confirms muscovite as the bright platy mineral.
 '12.jpg':[
  {name:'Fold hinge',points:[[.485,.465],[.465,.485],[.195,.48],[.205,.50],[.35,.59],[.515,.71],[.75,.815],[.79,.81]]},
  {name:'Folded muscovite',points:[[.39,.30],[.415,.365],[.45,.435],[.465,.53],[.33,.48],[.27,.45],[.205,.425],[.31,.53],[.53,.39],[.57,.38],[.55,.65],[.27,.68],[.30,.76],[.71,.77]]},
  {name:'Mica cleavage',points:[[.384,.18],[.415,.23],[.31,.39],[.31,.44],[.57,.36],[.87,.155],[.91,.54],[.32,.82],[.45,.78],[.44,.86],[.755,.79],[.81,.92]]},
  {name:'Schistosity',points:[[.34,.10],[.55,.13],[.61,.14],[.52,.11],[.60,.29],[.66,.31],[.59,.48],[.69,.55],[.68,.74],[.60,.79],[.33,.89],[.17,.92]]},
  {name:'Muscovite',points:[[.04,.135],[.14,.175],[.28,.07],[.48,.06],[.59,.045],[.65,.085],[.72,.10],[.84,.135],[.96,.21],[.10,.345],[.20,.365],[.28,.35],[.36,.41],[.38,.46],[.50,.36],[.625,.36],[.74,.35],[.86,.36],[.93,.48],[.79,.50],[.65,.60],[.66,.65],[.54,.56],[.46,.60],[.24,.63],[.15,.59],[.08,.72],[.17,.78],[.24,.82],[.33,.85],[.39,.86],[.45,.80],[.51,.755],[.56,.86],[.65,.89],[.75,.77],[.78,.86],[.85,.86],[.96,.86],[.13,.97],[.35,.97],[.59,.95],[.81,.95]]}
 ],
 // Quartz porphyry: provisional mineral identifications registered to the source photograph.
 '06.jpg':[
  {name:'Quartz',points:[[.27,.46],[.38,.67]]},
  {name:'Alkali feldspar',points:[[.82,.055]]},
  {name:'Biotite',points:[[.71,.75],[.79,.74],[.24,.32],[.52,.13],[.23,.84]]},
  {name:'Altered feldspar',points:[[.20,.09],[.54,.43],[.12,.46],[.34,.83],[.33,.75]]},
  {name:'Quartz / Feldspar',points:[[.40,.08],[.66,.29],[.29,.57],[.84,.10],[.25,.025],[.70,.91],[.85,.97],[.62,.06],[.06,.62]]},
  {name:'Mineral intergrowth',points:[[.34,.21],[.78,.22],[.17,.69]]},
  {name:'Optical extinction',points:[[.18,.19],[.24,.24],[.70,.46],[.93,.48],[.35,.93]]},
  {name:'Quartz-feldspar groundmass',points:[[.44,.37]]}
 ],
 // Zoned plagioclase phenocrysts. Core-rim variations confirmed by caption, compositions not measured.
 '07.jpg':[
  {name:'Crystal core',points:[[.665,.813],[.67,.795],[.14,.525],[.46,.65],[.49,.738],[.69,.325]]},
  {name:'Crystal rim',points:[[.61,.737],[.70,.737],[.754,.808],[.725,.91],[.584,.888],[.128,.84],[.127,.918],[.31,.76],[.096,.67],[.049,.60],[.075,.389],[.568,.29],[.386,.095]]},
  {name:'Plagioclase growth zone',points:[[.66,.855],[.71,.872],[.613,.852],[.17,.837],[.18,.92],[.302,.069],[.326,.105],[.429,.46],[.464,.477],[.492,.637],[.574,.36],[.742,.294],[.215,.71]]},
  {name:'Zoned plagioclase',points:[[.666,.76],[.714,.774],[.609,.79],[.23,.675],[.257,.693],[.359,.849],[.47,.54],[.505,.617],[.629,.222],[.679,.232],[.694,.261],[.621,.322],[.31,.065]]},
  {name:'Plagioclase phenocryst',points:[[.25,.875],[.35,.90],[.393,.95],[.34,.045],[.376,.05],[.423,.49],[.525,.61],[.565,.57],[.578,.34],[.081,.535],[.845,.35],[.863,.31],[.82,.64]]},
  {name:'Dark crystal zone',points:[[.25,.46],[.237,.565],[.32,.56],[.46,.25],[.52,.31],[.56,.40],[.63,.40],[.48,.8],[.49,.86],[.92,.05]]},
  {name:'Feldspar microlites candidate',points:[[.14,.23],[.21,.23],[.25,.39],[.74,.50],[.76,.49],[.795,.55],[.815,.49],[.91,.54],[.95,.36],[.90,.69],[.84,.85],[.82,.96],[.57,.96],[.37,.21],[.21,.14]]},
  {name:'Compositional zoning',points:[[.659,.826],[.69,.824],[.722,.821],[.602,.817],[.18,.872],[.215,.834],[.427,.52],[.519,.57],[.315,.706],[.573,.322]]},
  {name:'Crystal boundary',points:[[.578,.789],[.758,.854],[.702,.932],[.121,.81],[.43,.958],[.39,.76],[.425,.445],[.807,.44],[.613,.268]]}
 ],
 // Folded quartz-muscovite schist (Alfred Pasieka / SPL).
 // Equant grey quartz grains alternate with brightly birefringent mica flakes.
 '05.jpg':[
  {name:'Quartz',points:[[.135,.19],[.18,.225],[.284,.247],[.346,.27],[.425,.32],[.492,.34],[.535,.37],[.61,.425],[.635,.46],[.695,.465],[.752,.525],[.09,.38],[.13,.46],[.20,.50],[.29,.53],[.31,.625],[.225,.64],[.121,.77],[.433,.83],[.47,.84],[.75,.85],[.83,.87],[.93,.79]]},
  {name:'Muscovite',points:[[.06,.105],[.14,.085],[.28,.05],[.34,.075],[.40,.11],[.55,.058],[.65,.063],[.73,.125],[.84,.112],[.93,.067],[.25,.32],[.30,.365],[.36,.41],[.43,.47],[.88,.425],[.96,.47],[.92,.59],[.83,.62],[.67,.66],[.57,.685],[.545,.735],[.42,.70],[.35,.785],[.23,.84],[.16,.90],[.055,.95],[.34,.95],[.57,.96],[.82,.94],[.93,.96]]},
  {name:'Folded muscovite',points:[[.535,.53],[.56,.54],[.58,.565],[.705,.235],[.735,.265],[.76,.275],[.075,.65],[.07,.72],[.10,.81],[.14,.84],[.19,.79],[.23,.735]]},
  {name:'Quartz-rich layer',points:[[.45,.31],[.52,.36],[.58,.405],[.66,.47],[.72,.49],[.15,.42],[.25,.49],[.34,.56],[.449,.84],[.78,.86]]},
  {name:'Fold hinge',points:[[.585,.58],[.745,.29],[.08,.78],[.155,.85],[.23,.77],[.45,.655]]},
  {name:'Schistosity',points:[[.32,.08],[.416,.15],[.39,.31],[.35,.395],[.92,.50],[.85,.56],[.78,.70],[.30,.82],[.49,.92],[.75,.96]]}
 ],
 // Garnet mica schist, Kindrogan, Scotland (Alfred Pasieka / SPL).
 // Mica and garnet assemblage confirmed; specific grain and mica species are interpretive.
 '11v.jpg':[
  {name:'Muscovite candidate',points:[[.052,.041],[.12,.102],[.20,.045],[.317,.086],[.352,.135],[.431,.065],[.57,.156],[.65,.21],[.72,.13],[.87,.17],[.95,.31],[.92,.38],[.76,.36],[.66,.47],[.56,.52],[.48,.57],[.40,.63],[.31,.72],[.23,.77],[.12,.86],[.055,.94],[.43,.88],[.62,.81],[.80,.73],[.90,.64],[.83,.93],[.71,.96],[.51,.79],[.16,.41],[.083,.34],[.27,.33],[.34,.27]]},
  {name:'Mica',points:[[.235,.12],[.16,.205],[.055,.385],[.291,.318],[.474,.237],[.548,.09],[.645,.065],[.571,.18],[.742,.434],[.818,.46],[.926,.35],[.13,.66],[.212,.604],[.292,.56],[.396,.60],[.58,.694],[.657,.667],[.74,.61],[.80,.58],[.62,.90],[.55,.94],[.40,.94],[.23,.94],[.35,.8],[.16,.8]]},
  {name:'Garnet candidate',points:[[.80,.15],[.949,.15],[.571,.332],[.257,.506],[.271,.553],[.476,.511],[.755,.253],[.974,.23],[.876,.912],[.827,.962],[.033,.755]]},
  {name:'Quartz candidate',points:[[.18,.282],[.206,.273],[.271,.269],[.385,.316],[.451,.125],[.473,.069],[.432,.294],[.23,.456],[.282,.423],[.307,.46],[.055,.485],[.043,.825],[.168,.663],[.54,.38],[.598,.337],[.681,.686],[.967,.767],[.97,.813],[.718,.828]]},
  {name:'Mica cleavage',points:[[.12,.221],[.219,.199],[.36,.097],[.638,.12],[.748,.22],[.832,.22],[.788,.392],[.703,.493],[.58,.58],[.451,.69],[.365,.708],[.28,.764],[.167,.863],[.74,.913],[.88,.665],[.913,.937]]},
  {name:'Schistosity',points:[[.10,.175],[.28,.165],[.38,.211],[.66,.28],[.77,.25],[.92,.48],[.83,.515],[.68,.575],[.57,.62],[.40,.75],[.29,.83],[.16,.945],[.45,.95],[.61,.91],[.745,.78]]}
 ],
 // Granite (Alfred Pasieka / SPL). Mineral assemblage confirmed; grain identities inferred from optical textures.
 '10.jpg':[
  {name:'Plagioclase',points:[[.135,.49],[.18,.56],[.23,.59],[.28,.65],[.33,.75],[.19,.82],[.10,.74],[.045,.65],[.35,.93],[.25,.84],[.86,.22],[.91,.24]]},
  {name:'Orthoclase candidate',points:[[.32,.15],[.40,.11],[.44,.22],[.26,.27],[.26,.39],[.75,.10],[.82,.065],[.92,.13],[.94,.39]]},
  {name:'Feldspar twinning',points:[[.73,.41],[.76,.50],[.66,.47],[.72,.59],[.81,.69],[.84,.85],[.91,.91],[.95,.80],[.84,.25],[.16,.68]]},
  {name:'Quartz candidate',points:[[.047,.16],[.056,.25],[.142,.075],[.85,.56],[.90,.64],[.77,.77]]},
  {name:'Biotite candidate',points:[[.635,.26],[.55,.40],[.44,.49],[.52,.62],[.55,.79],[.61,.91],[.50,.90],[.57,.70],[.47,.38]]},
  {name:'Chlorite candidate',points:[[.725,.195],[.602,.097],[.446,.72],[.48,.77],[.49,.84],[.52,.23],[.59,.18],[.43,.57]]},
  {name:'Microfracture',points:[[.355,.19],[.48,.13],[.90,.05],[.965,.11],[.88,.59],[.14,.47]]}
 ]
};
function guidedRegions(img,align,w,h,grid,reg){
 if(!annotations||!img)return [];
 const defs=specimens[img.src.split('/').pop()]||[],k=Math.max(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*k,ih=img.naturalHeight*k,ox=align&&matchMedia('(orientation: portrait)').matches?w-iw:(w-iw)/2,oy=(h-ih)/2;
 const out=[],used=new Set();
 for(const def of defs){
  for(const [u,v] of def.points){
   const x=Math.floor(ox+u*iw),y=Math.floor(oy+v*ih);
   if(x<2||y<2||x>=w-2||y>=h-2)continue;
   const r=reg[grid[y*w+x]];
   if(!r||r.q.length<3||used.has(r.id))continue;
   if(['01.jpg','06.jpg','02.jpeg','03.jpeg','10.jpg','05.jpg','09.jpg','12.jpg','07.jpg','04.jpeg','11v.jpg'].includes(img.src.split('/').pop())&&(r.q.length<4||r.q.length>w*h*.24))continue;
   r.annotation=def.name;used.add(r.id);out.push(r);
  }
 }
 return out;
}
function guidedSelection(img,align,w,h,grid,reg,candidates){
 if(!annotations)return candidates;
 const guided=guidedRegions(img,align,w,h,grid,reg);
 if(['01.jpg','06.jpg','02.jpeg','03.jpeg','10.jpg','05.jpg','09.jpg','12.jpg','07.jpg','04.jpeg','11v.jpg'].includes(img.src.split('/').pop())){
  const groups=new Map();
  for(const r of guided){
   if(!groups.has(r.annotation))groups.set(r.annotation,[]);
   groups.get(r.annotation).push(r);
  }
  // Alternate mineral types before returning to other grains of the same type.
  const order=img.src.endsWith('/11v.jpg')?['Muscovite candidate','Garnet candidate','Mica','Quartz candidate','Mica cleavage','Muscovite candidate','Schistosity']:img.src.endsWith('/04.jpeg')?['Quartz','Lepidolite','Elbaite','Mica cleavage','Quartz','Elbaite','Microfracture','Crystal boundary']:img.src.endsWith('/07.jpg')?['Zoned plagioclase','Plagioclase growth zone','Crystal core','Plagioclase phenocryst','Crystal rim','Compositional zoning','Feldspar microlites candidate','Dark crystal zone','Crystal boundary']:img.src.endsWith('/12.jpg')?['Muscovite','Folded muscovite','Mica cleavage','Muscovite','Fold hinge','Schistosity']:img.src.endsWith('/09.jpg')?['Augite candidate','Alkali feldspar candidate','Crystal rim','Mineral intergrowth','Feldspar candidate','Alteration texture','Augite candidate']:img.src.endsWith('/05.jpg')?['Quartz','Muscovite','Folded muscovite','Quartz-rich layer','Muscovite','Fold hinge','Schistosity','Quartz']:img.src.endsWith('/10.jpg')?['Plagioclase','Orthoclase candidate','Feldspar twinning','Biotite candidate','Quartz candidate','Chlorite candidate','Plagioclase','Microfracture']:img.src.endsWith('/03.jpeg')?['Muscovite','Kink fold','Quartz candidate','Folded muscovite','Mica cleavage','Muscovite','Fold hinge','Dark mineral grain']:img.src.endsWith('/01.jpg')?['Olivine','Chromite','Olivine','Phlogopite','Calcite','Olivine']:img.src.endsWith('/02.jpeg')?['Muscovite','Garnet candidate','Biotite','Quartz / Feldspar','Mica','Mica candidate','Mineral grain','Optical extinction','Mineral inclusion']:['Quartz','Alkali feldspar','Biotite','Altered feldspar','Quartz / Feldspar','Mineral intergrowth','Optical extinction','Quartz-feldspar groundmass'];
  const ordered=[];while(order.some(n=>groups.get(n)?.length)){
   for(const n of order){const q=groups.get(n);if(q?.length)ordered.push(q.shift())}
  }
  return ordered.length>=3?ordered:[...ordered,...candidates.filter(r=>!ordered.includes(r)).map(r=>{r.annotation='Mineral grain';return r})].slice(0,Math.max(3,ordered.length));
 }
 return [...guided,...candidates.filter(r=>!guided.includes(r))].slice(0,Math.max(guided.length,val('count')));
}
const formulas={'Muscovite candidate':'KAl₂(AlSi₃O₁₀)(OH)₂','Plagioclase growth zone':'NaAlSi₃O₈–CaAl₂Si₂O₈','Crystal core':'Early crystal growth','Compositional zoning':'Changing Na/Ca composition','Augite candidate':'(Ca,Na)(Mg,Fe,Al)(Si,Al)₂O₆','Alkali feldspar candidate':'(K,Na)AlSi₃O₈','Feldspar candidate':'Aluminosilicate','Quartz-rich layer':'SiO₂','Schistosity':'Mineral alignment','Plagioclase':'NaAlSi₃O₈–CaAl₂Si₂O₈','Orthoclase candidate':'KAlSi₃O₈','Biotite candidate':'K(Mg,Fe)₃AlSi₃O₁₀(OH)₂','Chlorite candidate':'(Mg,Fe,Al)₆(Si,Al)₄O₁₀(OH)₈','Microfracture':'Crystal fracture','Quartz':'SiO₂','Quartz candidate':'SiO₂','Folded muscovite':'KAl₂(AlSi₃O₁₀)(OH,F)₂','Mica cleavage':'(001) basal plane','Kink fold':'Deformed mica layers','Fold hinge':'Mica foliation','Olivine':'(Mg,Fe)₂SiO₄','Phlogopite':'KMg₃(AlSi₃O₁₀)(OH,F)₂','Chromite':'FeCr₂O₄','Calcite':'CaCO₃','Garnet candidate':'(Fe,Mg,Mn,Ca)₃Al₂(SiO₄)₃','Mica':'Sheet silicate','Mica candidate':'Sheet silicate','Alkali feldspar':'(K,Na)AlSi₃O₈','Altered feldspar':'(K,Na)AlSi₃O₈ · parent','Biotite':'K(Mg,Fe)₃AlSi₃O₁₀(OH,F)₂','Quartz / Feldspar':'Phenocryst','Quartz-feldspar groundmass':'Polymineralic assemblage','Lepidolite':'K(Li,Al)₃(Si,Al)₄O₁₀(F,OH)₂','Elbaite':'Na(Li₁.₅Al₁.₅)Al₆(BO₃)₃Si₆O₁₈(OH)₄','Muscovite':'KAl₂(AlSi₃O₁₀)(OH,F)₂','Folded mica':'KAl₂(AlSi₃O₁₀)(OH)₂','Feldspar twinning':'(K,Na,Ca)(Al,Si)₄O₈','Zoned plagioclase':'NaAlSi₃O₈–CaAl₂Si₂O₈','Plagioclase phenocryst':'NaAlSi₃O₈–CaAl₂Si₂O₈'};
let labelJobs=new Map(),fixedLabels=[],labelSource=null,labelSize='',labelStart=0,nextLabel=0,previousLabel=null;
function queueLabel(points,r,alpha){
 if(!annotations||!points.length||alpha<.15)return;
 const old=labelJobs.get(r.id);
 if(!old||points.length>old.points.length)labelJobs.set(r.id,{r,points});
}
function paintLabels(){
 if(!annotations)return;
 const scale=c.width/Math.max(1,hero.clientWidth),font=Math.max(11,Math.min(14,hero.clientWidth*.028))*scale,smallFont=font*.82,margin=16*scale;
 const family='px ui-monospace, SFMono-Regular, Menlo, monospace';
 ctx.save();ctx.font=font+family;ctx.textBaseline='middle';ctx.lineWidth=scale*.75;ctx.shadowBlur=0;
 const size=c.width+'x'+c.height;
 if(labelSource!==source||labelSize!==size||elapsed<labelStart){
  labelSource=source;labelSize=size;fixedLabels=[];labelStart=elapsed;nextLabel=elapsed+.25;previousLabel=null;
 }
 fixedLabels=fixedLabels.filter(l=>elapsed<l.end&&active.some(a=>a.r.id===l.id));
 if(elapsed>=nextLabel&&fixedLabels.length<4){
  nextLabel=elapsed+.65;
  const heroRect=hero.getBoundingClientRect();
  const avoid=Array.from(document.querySelectorAll('.tr-poster > div,.tr-va-logo,.tr-mineral-caption,.tr-public-header,.tr-menu-toggle,#tr-menu-toggle')).map(el=>{const b=el.getBoundingClientRect();return {x:(b.left-heroRect.left)*scale,y:(b.top-heroRect.top)*scale,w:b.width*scale,h:b.height*scale}}).filter(b=>b.w&&b.h);
  const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  const jobs=[...labelJobs.values()].filter(j=>!fixedLabels.some(l=>l.id===j.r.id)).sort((a,b)=>Number(b.r.id!==previousLabel)-Number(a.r.id!==previousLabel)||Number(!!b.r.annotation)-Number(!!a.r.annotation));
  for(const {r,points} of jobs){
   const name=r.annotation||'Crystal boundary',formula=source?.src.endsWith('/07.jpg')&&name==='Crystal rim'?'Growth boundary':(/\/(05|12)\.jpg$/.test(source?.src||''))&&['Muscovite','Folded muscovite'].includes(name)?'KAl₂(AlSi₃O₁₀)(OH)₂':(/\/(05|12)\.jpg$/.test(source?.src||''))&&name==='Fold hinge'?'Metamorphic deformation':name==='Feldspar twinning'&&source?.src.endsWith('/10.jpg')?'Twin lamellae':name==='Quartz / Feldspar'&&source?.src.endsWith('/02.jpeg')?'Silicate minerals':formulas[name]||'';
   ctx.font=font+family;const nameWidth=ctx.measureText(name).width;
   ctx.font=smallFont+family;const width=Math.max(nameWidth,ctx.measureText(formula).width);
   const height=font+(formula?smallFont+3*scale:0);let found=null;
   for(let i=0;i<points.length;i+=Math.max(1,Math.floor(points.length/18))){
    const p=points[i],x=(p%W+.5)*c.width/W,y=(Math.floor(p/W)+.5)*c.height/H;
    for(const [dx,dy] of [[10,-12],[-10,-12],[10,12],[-10,12],[18,0],[-18,0],[12,-24],[-12,24],[12,24],[-12,-24]]){
     const tx=dx<0?x+dx*scale-width:x+dx*scale,ty=y+dy*scale,box={x:tx-3*scale,y:ty-font/2-3*scale,w:width+6*scale,h:height+6*scale};
     if(box.x<margin||box.y<margin||box.x+box.w>c.width-margin||box.y+box.h>c.height-margin||[...avoid,...fixedLabels.map(l=>l.box)].some(b=>intersects(box,b)))continue;
     found={x,y,tx,ty,box,dx,width,name,formula,id:r.id,born:elapsed,end:elapsed+.25+(name.length+formula.length)*.028+2+.28};break;
    }
    if(found)break;
   }
   if(found){fixedLabels.push(found);previousLabel=r.id;break}
  }
 }
 for(const l of fixedLabels){
  const age=elapsed-l.born,{x,y,tx,ty,dx,width,name,formula}=l,progress=Math.min(1,age/.25);
  ctx.globalAlpha=.95*Math.min(1,(l.end-elapsed)/.28);ctx.strokeStyle='#fff';ctx.fillStyle='#fff';
  const end=dx<0?tx+width+2*scale:tx-2*scale;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(end-x)*progress,y+(ty-y)*progress);ctx.stroke();
  const n=Math.max(0,Math.floor((age-.25)/.028));ctx.font=font+family;ctx.fillText(name.slice(0,n),tx,ty);
  if(formula&&n>name.length){ctx.font=smallFont+family;ctx.fillText(formula.slice(0,n-name.length),tx,ty+font*.95+3*scale)}
 }
 ctx.restore();
}
const randomItem=a=>a[Math.floor(Math.random()*a.length)];
const switchDelay=()=>annotations?(/\/(01\.jpg|06\.jpg|02\.jpeg|03\.jpeg|10\.jpg|05\.jpg|09\.jpg|12\.jpg|07\.jpg|04\.jpeg|11v\.jpg)$/.test(source?.src||'')?2.0:2.8):val('rotation')*(.85+Math.random()*.3);
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
function resetActive(){
 const pool=selected.slice();active=[];lastReplaced=null;
 const n=Math.min(annotations?Math.max(3,Math.min(5,pool.filter(r=>r.annotation).length)):val('visible'),pool.length);
 for(let i=0;i<n;i++){const preferred=annotations?pool.findIndex(r=>r.annotation):-1;const r=pool.splice(preferred>=0?preferred:Math.floor(Math.random()*pool.length),1)[0];active.push({r,born:elapsed-fadeTime-i*.35,leaving:null})}
 nextSwitch=elapsed+switchDelay();

}
function updateActive(){
 for(let i=0;i<active.length;i++){const a=active[i];if(a.leaving!==null&&elapsed>=a.leaving+fadeTime){
  const pool=selected.filter(r=>!active.some(x=>x.r===r));
  if(pool.length){lastReplaced=a.r;active[i]={r:randomItem(pool),born:elapsed,leaving:null}}else a.leaving=null;
 }}
 if((!settings.rotate&&!annotations)||active.length>=selected.length||elapsed<nextSwitch)return;
 const eligible=active.filter(a=>a.leaving===null&&elapsed-a.born>=fadeTime&&(!annotations||!fixedLabels.some(l=>l.id===a.r.id)));
 if(eligible.length){randomItem(eligible).leaving=elapsed;nextSwitch=elapsed+switchDelay()}
}

const rgb=i=>[pixels[i*4],pixels[i*4+1],pixels[i*4+2]];
function cover(g,img,w,h){
 const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height,s=Math.max(w/iw,h/ih);
 g.drawImage(img,(w-iw*s)/2,(h-ih*s)/2,iw*s,ih*s);
}
function neighbors(a){
 const x=a%W,y=Math.floor(a/W),n=[];
 if(x>0)n.push(a-1);if(x<W-1)n.push(a+1);
 if(y>0)n.push(a-W);if(y<H-1)n.push(a+W);
 return n;
}
function trace(r,w=W,h=H,grid=labels){
 const edges=[],starts=new Map();
 const add=(x,y,X,Y,cell)=>{
  const e={x,y,X,Y,cell,used:false},key=x+','+y;
  edges.push(e);if(!starts.has(key))starts.set(key,[]);starts.get(key).push(e);
 };
 for(const a of r.q){
  const x=a%w,y=Math.floor(a/w);
  if(y===0||grid[a-w]!==r.id)add(x,y,x+1,y,a);
  if(x===w-1||grid[a+1]!==r.id)add(x+1,y,x+1,y+1,a);
  if(y===h-1||grid[a+w]!==r.id)add(x+1,y+1,x,y+1,a);
  if(x===0||grid[a-1]!==r.id)add(x,y+1,x,y,a);
 }
 const paths=[];
 for(const edge of edges){
  if(edge.used)continue;
  let e=edge,path=[];
  while(e&&!e.used){
   e.used=true;
   if(path[path.length-1]!==e.cell)path.push(e.cell);
   const next=starts.get(e.X+','+e.Y)||[],dx=e.X-e.x,dy=e.Y-e.y;
   const available=next.filter(a=>!a.used);
   const rank=q=>{const X=q.X-q.x,Y=q.Y-q.y,cross=dx*Y-dy*X,dot=dx*X+dy*Y;return cross>0?0:dot>0?1:cross<0?2:3};
   available.sort((a,b)=>rank(a)-rank(b));e=available[0];
  }
  if(path.length>1&&path[0]===path[path.length-1])path.pop();
  if(path.length)paths.push(path);
 }
 return paths.sort((a,b)=>b.length-a.length);
}
function choose(){
 const candidates=regions.filter(r=>r.q.length>=7&&r.q.length<W*H*.24&&Math.max(...r.mean)-Math.min(...r.mean)>18).sort((a,b)=>b.q.length-a.q.length);
 selected=[];
 const ordered=guidedSelection(source,right,W,H,labels,regions,candidates);
 const count=Math.min(annotations&&/\/(01\.jpg|06\.jpg|02\.jpeg|03\.jpeg|10\.jpg|05\.jpg|09\.jpg|12\.jpg|07\.jpg|04\.jpeg|11v\.jpg)$/.test(source?.src||'')?Math.max(val('count'),24):val('count'),ordered.length);
 for(let i=0;i<count;i++){
  const r=ordered[(i+selectionOffset)%ordered.length];
  if(!r.paths)r.paths=trace(r);
  selected.push(r);
 }
 elapsed=0;labelSource=null;resetActive();
}
function analyze(){
 if(!source)return;
 W=gridResolution();H=Math.max(1,Math.round(W*c.height/c.width));
 small.width=W;small.height=H;
 // Sample the identical crop used in the full-resolution image.
 sctx.drawImage(base,0,0,W,H);
 try{pixels=sctx.getImageData(0,0,W,H).data}catch(e){pixels=null;return}
 labels=new Int32Array(W*H).fill(-1);regions=[];
 const tol=val('tol');
 for(let i=0;i<W*H;i++){
  if(labels[i]!==-1)continue;
  const id=regions.length,q=[i],sum=rgb(i);labels[i]=id;
  for(let k=0;k<q.length;k++){
   for(const b of neighbors(q[k])){
    if(labels[b]!==-1)continue;
    const col=rgb(b),mean=sum.map(v=>v/q.length);
    if(Math.hypot(...col.map((v,j)=>v-mean[j]))<=tol){
     labels[b]=id;q.push(b);col.forEach((v,j)=>sum[j]+=v);
    }
   }
  }
  regions.push({id,q,mean:sum.map(v=>Math.round(v/q.length))});
 }
 selectionOffset=0;choose();render();
}
function vivid(col,luminous){
 const hi=Math.max(...col),lo=Math.min(...col),mid=(hi+lo)/2;
 const out=col.map(v=>Math.max(0,Math.min(255,mid+(v-mid)*1.8)));
 const factor=(luminous?255:235)/Math.max(1,...out);
 return out.map(v=>Math.round(Math.min(255,v*factor+(luminous?12:0))));
}
function cellColour(a,r){
 if(colour==='white')return '#ffffff';if(colour==='black')return '#000000';
 let col=colour==='pixel'||colour==='invert'?rgb(a):r.mean;
 if(colour==='invert')col=col.map(v=>255-v);
 if(colour==='bright'||colour==='glow')col=vivid(col,colour==='glow');
 return 'rgb('+col.join(',')+')';
}
function drawCells(points,r,alpha=1,fadeTrail=false){
 const sx=c.width/W,sy=c.height/H;
 ctx.shadowBlur=colour==='glow'?val('glow')*c.width/360:0;
 for(let j=0;j<points.length;j++){
  const a=points[j],x=a%W,y=Math.floor(a/W);
  ctx.globalAlpha=val('opacity')/100*alpha*(fadeTrail?(.3+.7*(j+1)/points.length):1);
  const fill=cellColour(a,r);ctx.fillStyle=fill;ctx.shadowColor=fill;
  ctx.fillRect(Math.round(x*sx),Math.round(y*sy),Math.round((x+1)*sx)-Math.round(x*sx),Math.round((y+1)*sy)-Math.round(y*sy));
 }
 ctx.shadowBlur=0;ctx.globalAlpha=1;queueLabel(points,r,alpha);
}
function render(){
 if(!source||!pixels)return;
 ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.clearRect(0,0,c.width,c.height);
 if(!settings.enabled)return;
 labelJobs.clear();
 active.forEach((a,i)=>{
  const r=a.r,age=elapsed-a.born;
  if(age<0)return;
  const envelope=ease(age/fadeTime)*(a.leaving===null?1:1-ease((elapsed-a.leaving)/fadeTime));
  
  for(let p=0;p<r.paths.length;p++){
   const path=r.paths[p],n=path.length;if(n<1)continue;
   const speed=val('speed'),travel=n/speed,delay=p*.3,gap=val('interval');
   if(motion==='static'){drawCells(path,r,envelope);continue}
   if(motion==='pulse'){drawCells(path,r,envelope*(.5+.5*Math.sin(age*speed/12+i*1.7)));continue}
   if(age<delay)continue;
   if(motion==='snake'){
    const length=Math.max(2,Math.round(n*val('length')/100));
    const head=Math.floor((age-delay)*speed)%n;
    const points=Array.from({length:Math.min(length,n)},(_,j)=>path[(head-length+1+j+n*2)%n]);
    drawCells(points,r,envelope,true);continue
   }
   if(motion==='draw'){
    const t=(age-delay)%(travel+1.6+gap);
    if(t>travel+1.6)continue;
    const count=Math.min(n,Math.floor(t*speed)+1);
    const alpha=t>travel+.8?Math.max(0,1-(t-travel-.8)/.8):1;
    drawCells(path.slice(0,count),r,alpha*envelope);
   }else{
    const length=Math.max(2,Math.round(n*val('length')/100));
    const t=(age-delay)%((n+length)/speed+gap);
    const head=Math.floor(t*speed);
    if(head>=n+length)continue;
    const points=path.slice(Math.max(0,head-length),Math.min(n,head));
    if(points.length)drawCells(points,r,envelope,true);
   }
  }
 });
 paintLabels();
}
function frame(now){
 if(last===null)last=now;
 if(!suspended&&!hero.hidden&&!document.hidden&&document.body.classList.contains('archive-page'))elapsed+=Math.min(.1,(now-last)/1000);
 last=now;
 if(!document.hidden&&!hero.hidden&&document.body.classList.contains('archive-page')&&settings.enabled&&!suspended&&now-lastPaint>=32){lastPaint=now;updateActive();render()}
 raf=requestAnimationFrame(frame);
}

async function prepare(img,align){
 const token=++prepToken;prepared=null;if(!settings.enabled||!hero.clientWidth||!hero.clientHeight)return;
 const w=hero.clientWidth,h=hero.clientHeight,scale=Math.min(1.5,1200/Math.max(w,h)),cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));
 const gw=gridResolution(),gh=Math.max(1,Math.round(gw*ch/cw)),temp=document.createElement('canvas');temp.width=gw;temp.height=gh;
 const g=temp.getContext('2d',{willReadFrequently:true}),k=Math.max(gw/img.naturalWidth,gh/img.naturalHeight),iw=img.naturalWidth*k,ih=img.naturalHeight*k;
 g.drawImage(img,align&&matchMedia('(orientation: portrait)').matches?gw-iw:(gw-iw)/2,(gh-ih)/2,iw,ih);
 const px=g.getImageData(0,0,gw,gh).data,lab=new Int32Array(gw*gh).fill(-1),reg=[],tol=val('tol');
 let slice=performance.now();
 for(let i=0;i<lab.length;i++){
  if(token!==prepToken)return;
  if(performance.now()-slice>5){await new Promise(r=>setTimeout(r,0));slice=performance.now();if(token!==prepToken)return}
  if(lab[i]>=0)continue;
  const id=reg.length,q=[i];let sr=px[i*4],sg=px[i*4+1],sb=px[i*4+2];lab[i]=id;
  for(let j=0;j<q.length;j++){
   if((j&127)===0&&performance.now()-slice>5){await new Promise(r=>setTimeout(r,0));slice=performance.now();if(token!==prepToken)return}
   const a=q[j],x=a%gw,y=Math.floor(a/gw),ns=[x>0?a-1:-1,x<gw-1?a+1:-1,y>0?a-gw:-1,y<gh-1?a+gw:-1];
   for(const b of ns){if(b<0||lab[b]>=0)continue;const r=px[b*4],g=px[b*4+1],v=px[b*4+2],n=q.length,dr=r-sr/n,dg=g-sg/n,db=v-sb/n;if(dr*dr+dg*dg+db*db>tol*tol)continue;lab[b]=id;q.push(b);sr+=r;sg+=g;sb+=v}
  }
  reg.push({id,q,mean:[sr,sg,sb].map(v=>Math.round(v/q.length))});
 }
 const candidates=guidedSelection(img,align,gw,gh,lab,reg,reg.filter(r=>r.q.length>=7&&r.q.length<gw*gh*.24&&Math.max(...r.mean)-Math.min(...r.mean)>18).sort((a,b)=>b.q.length-a.q.length).slice(0,val('count')));
 for(const r of candidates){if(token!==prepToken)return;if(performance.now()-slice>4){await new Promise(resolve=>setTimeout(resolve,0));slice=performance.now();if(token!==prepToken)return}r.paths=trace(r,gw,gh,lab);}
 if(token===prepToken)prepared={img,align,cw,ch,gw,gh,px,lab,reg,selected:candidates};
}
function activatePrepared(img,align){
 if(!settings.enabled){source=img;right=align;return true}const p=prepared; if(!p||p.img!==img||p.align!==align)return false;
 const w=hero.clientWidth,h=hero.clientHeight,s=Math.min(1.5,1200/Math.max(w,h));
 if(p.cw!==Math.max(1,Math.round(w*s))||p.ch!==Math.max(1,Math.round(h*s)))return false;
 prepared=null;source=img;right=align;if(c.width!==p.cw)c.width=p.cw;if(c.height!==p.ch)c.height=p.ch;W=p.gw;H=p.gh;pixels=p.px;labels=p.lab;regions=p.reg;selectionOffset=0;selected=p.selected;elapsed=0;resetActive();return true;
}
 function rebuild(){
  if(!settings.enabled||!source||!hero.clientWidth||!hero.clientHeight)return;
  const w=hero.clientWidth,h=hero.clientHeight,scale=Math.min(1.5,1200/Math.max(w,h));c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));base.width=c.width;base.height=c.height;
  const k=Math.max(c.width/source.naturalWidth,c.height/source.naturalHeight),iw=source.naturalWidth*k,ih=source.naturalHeight*k;
  bctx.drawImage(source,right&&matchMedia('(orientation: portrait)').matches?c.width-iw:(c.width-iw)/2,(c.height-ih)/2,iw,ih);
  analyze();
 }
 function sync(){c.hidden=!settings.enabled||suspended||hero.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches;if(!c.hidden&&!raf){last=null;raf=requestAnimationFrame(frame)}if(c.hidden&&raf){cancelAnimationFrame(raf);raf=0}}
 let resizeTimer=0;new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(!hero.hidden&&source){const w=hero.clientWidth,h=hero.clientHeight,s=Math.min(1.5,1200/Math.max(w,h));if(c.width!==Math.max(1,Math.round(w*s))||c.height!==Math.max(1,Math.round(h*s)))rebuild()}sync()},180)}).observe(hero);
 const obs=new MutationObserver(()=>{if(!hero.hidden&&source&&(!pixels||!c.width))rebuild();sync()});obs.observe(hero,{attributes:true,attributeFilter:['hidden']});
 return {element:c,prepare,activatePrepared,configure(s){prepToken++;prepared=null;settings=s||{enabled:false};colour=settings.colour;motion=settings.motion;if(settings.enabled)rebuild();sync()},image(img,align){source=img;right=align;rebuild();sync()},suspend(v){suspended=v;sync()}};
}
