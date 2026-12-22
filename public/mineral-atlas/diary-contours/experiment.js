import { homepageBasketry } from '/homepage-basketry.js?v=21';
import { opticalLab } from './optics.js';

const specimens = {
 '06.jpg': 'Quartz porphyry',
 '01.jpg': 'Dunite, New Zealand',
 '02.jpeg': 'Garnetiferous mica schist',
 '03.jpeg': 'Kink-folded muscovite',
 '04.jpeg': 'Lithium-rich pegmatite',
 '05.jpg': 'Folded mica schist',
 '07.jpg': 'Zoned plagioclase phenocrysts',
 '08.jpg': 'Crystal with intersecting lamellae',
 '09.jpg': 'Augite-bearing syenite',
 '10.jpg': 'Granite',
 '11v.jpg': 'Garnet mica schist, Scotland',
 '12.jpg': 'Folded muscovite mica schist',
};
const hero = document.querySelector('.tr-diary-contours');
const select = document.querySelector('#specimen');
const photo = hero.querySelector('img');
const status = document.querySelector('#specimen-status');
const basketry = homepageBasketry(hero, { annotations: true });
const optics = opticalLab(hero, { autonomous: true });
const defaults = { enabled:true,res:92,tol:45,count:8,visible:3,rotate:true,rotation:4,colour:'bright',motion:'snake',speed:14,length:65,interval:1,opacity:88,glow:0 };
basketry.configure(defaults);
let request = 0;
let ready = false;
function report() {
 if (ready && window.parent !== window) {
  window.parent.postMessage({type:'dunite-study-ready',height:Math.ceil(document.querySelector('main').getBoundingClientRect().height)},location.origin);
 }
}
for (const [file, name] of Object.entries(specimens)) select.append(new Option(name,file));
async function show() {
 const token = ++request;
 const file = select.value;
 const image = new Image();
 image.src = '/assets/bg/' + file;
 try {
  await image.decode();
  if (token !== request) return;
  await basketry.prepare(image, file === '06.jpg');
  if (token !== request) return;
  photo.src = image.src;
  photo.alt = specimens[file] + ', polarised-light micrograph';
  optics.image(image, file === '06.jpg');
  if (!basketry.activatePrepared(image, file === '06.jpg')) basketry.image(image, file === '06.jpg');
  status.textContent = '';
 } catch {
  if (token !== request) return;
  status.textContent = 'This specimen could not be loaded.';
 } finally {
  if (token === request) {
   ready = true;
   report();
  }
 }
}
select.addEventListener('change', show);
new ResizeObserver(report).observe(document.querySelector('main'));
let visible = false, scrolling = false;
function updateMotion() {
 const paused = !visible || scrolling || document.hidden;
 basketry.suspend(paused);
 optics.suspend(paused);
}
const visibility = new IntersectionObserver(([entry])=>{
 visible = entry.isIntersecting;
 updateMotion();
});
window.addEventListener('message', event=>{
 if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== 'diary-scroll') return;
 scrolling = event.data.scrolling === true;
 updateMotion();
});
document.addEventListener('visibilitychange', updateMotion);
visibility.observe(hero);
void show();
fetch('/api/background-animation',{cache:'no-store'}).then(response => response.ok ? response.json() : null).then(settings=>{
 if (!settings) return;
 basketry.configure({...defaults,...settings,enabled:true,count:Math.max(3,settings.count||8),visible:3,length:Math.max(60,settings.length||65)});
 void show();
}).catch(()=>{});

