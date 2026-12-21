import {element} from './transcript.js?v=messageimages1'
const root='/assets/ulu-studies/'
const studies=[
  [1,'Amethyst character, early selected study'],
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
  [47,"Ulu: original character used for the animations"],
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

const sheets=new Set([4,10,12,13,17,20,48])
const byId=new Map(studies.map(study=>[study[0],study]))
// Original animation reference first, then the colour variations, then the purple series and remaining studies.
const order=[47,32,35,39,37,38,40,41,42,46,49,50,51,1,29,31,34,36,44,45,16,23,25,27,28,9,2,7,8,18,11,15,14]
const sheetOrder=[4,13,17,10,12,48]
const animations=[['idle','Waiting'],['thinking','Thinking'],['speaking','Speaking'],['wave','Greeting'],['bored','Boredom'],['emergence','Emergence']]
export function journalGallery(main){
  const section=element('div','','tr-study-gallery tr-study-contact')
  const dialog=element('dialog','','tr-study-dialog')
  const bar=element('div','','tr-study-dialog-bar')
  const close=element('button','Close');close.type='button'
  const caption=element('span','','tr-study-caption')
  bar.append(caption,close)
  const pic=element('img');pic.decoding='async'
  const controls=element('div','','tr-study-controls')
  const prev=element('button','‹');prev.type='button';prev.setAttribute('aria-label','Previous image')
  const next=element('button','›');next.type='button';next.setAttribute('aria-label','Next image')
  const full=element('a','Open full image');full.target='_blank';full.rel='noopener noreferrer'
  controls.append(prev,full,next);dialog.append(bar,pic,controls)
  const all=[...order,...sheetOrder]
  let selected=0
  function select(index){
    selected=(index+all.length)%all.length
    const n=all[selected],label=byId.get(n)[1]
    pic.src=file(n);pic.alt=label;caption.textContent=String(n).padStart(2,'0')+' · '+label;full.href=file(n)
  }
  close.onclick=()=>dialog.close()
  prev.onclick=()=>select(selected-1);next.onclick=()=>select(selected+1)
  dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(selected+(e.key==='ArrowLeft'?-1:1))}})
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
  function group(label,ids){
    const fig=element('figure','','tr-study-group')
    const grid=element('div','','tr-study-thumbs');grid.setAttribute('aria-label',label)
    for(const n of ids){
      const name=byId.get(n)[1],b=element('button','','tr-study-tile');b.type='button';b.setAttribute('aria-label','Study '+n+': '+name)
      const img=element('img');img.src=file(n,true);img.alt=name;img.loading='lazy';img.decoding='async'
      const number=element('span',String(n).padStart(2,'0'),'tr-study-number')
      b.append(img,number);b.onclick=()=>{select(all.indexOf(n));if(!dialog.open)dialog.showModal()};grid.append(b)
    }
    fig.append(grid,element('figcaption',label,'tr-study-group-caption'));section.append(fig)
  }
  group('Character studies',order)
  group('Sprite sheets & expression studies',sheetOrder)

  const videoGrid=element('div','','tr-study-videos')
  const videoObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const entry of entries){const v=entry.target;if(entry.isIntersecting)v.play().catch(()=>{});else v.pause()}},{threshold:0.15}):null
  for(const [name,label] of animations){
    const figure=element('figure')
    const video=element('video');video.src='/assets/ulu/'+name+'.mp4';video.controls=true;video.playsInline=true;video.muted=true;video.defaultMuted=true;video.setAttribute('muted','');video.setAttribute('playsinline','');video.autoplay=true;video.loop=true;video.preload='auto';if(name!=='emergence')video.poster=file(47);video.setAttribute('aria-label',label)
    videoObserver?.observe(video)
    figure.append(video,element('figcaption',label));videoGrid.append(figure)
  }
  const videoGroup=element('figure','','tr-study-group');videoGroup.append(videoGrid,element('figcaption','Animation studies','tr-study-group-caption'));section.append(videoGroup,dialog);main.append(section)
}
