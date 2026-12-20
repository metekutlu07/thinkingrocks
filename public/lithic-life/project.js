import { mountLithicLife } from './engine.js?v=2';
const canvas=document.getElementById('tr-project-life');
if(canvas&&!canvas.dataset.mounted){
  canvas.dataset.mounted='true';
  mountLithicLife(canvas,{speed:8,landscape:true});
}
