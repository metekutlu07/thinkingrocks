import {element} from './transcript.js?v=messageimages1'
const root='/assets/ulu-studies/'
const studies=[
  [1,'Ulu: selected amethyst character'],
  [14,'Quartz with copper-coloured rutile inclusions'],
  [15,'Rutilated quartz, three mineral forms'],
  [22,'Early crystal concept'],
  [21,'Luminous crystal concept'],
  [26,'Alternative luminous crystal concept'],
  [24,'Anthropomorphic mineral concept'],
  [11,'Rutilated quartz with facial features'],
  [19,'Curious rutilated quartz'],
  [18,'Cheerful rutilated quartz'],
  [8,'Compact crystal character'],
  [7,'Human-like crystal character'],
  [2,'Rutilated quartz with limbs'],
  [10,'Crystal character expression study'],
  [12,'Violet crystal expression study'],
  [16,'Violet crystal icon'],
  [23,'Amethyst gesture study'],
  [25,'Amethyst expression study'],
  [27,'Amethyst surprise study'],
  [28,'Amethyst greeting study'],
  [13,'Amethyst character design sheet'],
  [17,'Amethyst character and expressions'],
  [4,'Speaking sprite sheet'],
  [20,'Idle sprite sheet'],
  [5,'Amethyst and citrine characters'],
  [6,'Crystal characters in a mineral landscape'],
  [3,'Crystal canyon exploration'],
  [9,'Additional mineral characters'],
  [29,"Amethyst character, faceted body"],
  [31,"Amethyst character, frontal expression"],
  [34,"Amethyst character, upward gaze"],
  [36,"Amethyst character, playful expression"],
  [44,"Amethyst character, tall crystal terminations"],
  [47,"Amethyst character, broad crystal silhouette"],
  [32,"White crystalline character"],
  [35,"Pale golden crystal character"],
  [39,"Golden crystal character"],
  [37,"Blue crystalline character"],
  [38,"Cyan layered mineral character"],
  [40,"Pale rose crystal character"],
  [41,"Pink crystal character"],
  [45,"Pink clustered crystal character"],
  [42,"Dark blue-green mineral creature"],
  [46,"Green and violet crystalline character"],
  [48,"Blue-green character expression sheet"],
  [49,"Turquoise mineral character"],
  [50,"Green mineral character"],
  [51,"Orange mineral character"]
]
const file=(n,thumb=false)=>root+String(n).padStart(2,'0')+(thumb?'-thumb':'')+'.webp'
export function journalGallery(main){
  const figure=element('figure','','tr-study-gallery')
  const stage=element('div','','tr-study-stage')
  const open=element('button','','tr-study-open');open.type='button';open.setAttribute('aria-label','View image at full size')
  const pic=element('img');pic.alt=studies[0][1];pic.src=file(studies[0][0]);pic.decoding='async';pic.loading='lazy'
  open.append(pic);stage.append(open)
  const controls=element('div','','tr-study-controls')
  const prev=element('button','‹');prev.type='button';prev.setAttribute('aria-label','Previous image')
  const next=element('button','›');next.type='button';next.setAttribute('aria-label','Next image')
  const caption=element('span','','tr-study-caption');caption.setAttribute('aria-live','polite')
  controls.append(prev,caption,next)
  const grid=element('div','','tr-study-thumbs');grid.setAttribute('aria-label','Character studies')
  let selected=0,request=0
  const thumbs=studies.map(([n,label],i)=>{
    const b=element('button');b.type='button';b.setAttribute('aria-label',label)
    const img=element('img');img.src=file(n,true);img.alt='';img.loading='lazy';img.decoding='async'
    b.append(img);b.addEventListener('click',()=>select(i));grid.append(b);return b
  })
  const note=element('figcaption','Character studies, expression sheets and visual explorations for Ulu.')
  function update(){
    caption.textContent=studies[selected][1]+' · '+(selected+1)+' / '+studies.length
    thumbs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)))
  }
  function select(index){
    selected=(index+studies.length)%studies.length;update()
    const [n,label]=studies[selected],rev=++request
    const loaded=new Image();loaded.src=file(n);loaded.decode().catch(()=>{}).then(()=>{
      if(rev!==request)return
      pic.src=loaded.src;pic.alt=label
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)pic.animate?.([{opacity:0.25},{opacity:1}],{duration:250,easing:'ease-out'})
    })
  }
  prev.addEventListener('click',()=>select(selected-1));next.addEventListener('click',()=>select(selected+1))
  figure.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(selected+(e.key==='ArrowLeft'?-1:1))}})
  open.addEventListener('click',()=>{window.open(file(studies[selected][0]),'_blank','noopener,noreferrer')})
  update();figure.append(stage,controls,grid,note);main.append(figure)
}
