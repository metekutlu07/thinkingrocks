const ns='http://www.w3.org/2000/svg'
const svgEl=(tag,attrs={},text)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==undefined)el.textContent=text;return el}
export function parseDiagram(raw){
  let d
  try{d=JSON.parse(raw)}catch{return null}
  if(!d||typeof d.title!=='string'||d.title.length>100||!Array.isArray(d.layers)||d.layers.length<2||d.layers.length>5||!Array.isArray(d.edges)||d.edges.length>24)return null
  const ids=new Map()
  for(const [i,layer] of d.layers.entries()){
    if(!Array.isArray(layer)||!layer.length||layer.length>3)return null
    for(const n of layer){if(!n||typeof n.id!=='string'||!/^[a-zA-Z0-9_-]{1,24}$/.test(n.id)||ids.has(n.id)||typeof n.label!=='string'||!n.label.trim()||n.label.length>60)return null;ids.set(n.id,i)}
  }
  if(ids.size>12||!d.edges.every(e=>e&&ids.has(e.from)&&ids.has(e.to)&&ids.get(e.from)<ids.get(e.to)))return null
  return d
}
export function spokenText(value){return String(value||'').replace(/^[ \t]*```ulu-diagram[^\n]*\n[\s\S]*?(?:^[ \t]*```[ \t]*$|(?![\s\S]))/gm,'').trim()||'Here is the requested diagram.'}
function wrap(text,max=19){
  const words=text.split(/\s+/).flatMap(w=>w.length>max?Array.from(w.matchAll(new RegExp('.{1,'+max+'}','gu')),m=>m[0]):[w])
  const lines=[];let line=''
  for(const w of words){if(line&&line.length+w.length+1>max){lines.push(line);line=w}else line+=(line?' ':'')+w}
  if(line)lines.push(line)
  return lines
}
export function renderDiagram(raw){
  const d=parseDiagram(raw);if(!d)return null
  const W= Math.max(...d.layers.map(l=>l.length))*160+30, H=d.layers.length*115+18
  const svg=svgEl('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':d.title||'Concept diagram',width:W,height:H})
  const positions=new Map()
  for(const [i,l] of d.layers.entries())for(const [j,n] of l.entries())positions.set(n.id,{x:(W-l.length*150)/2+j*150+75,y:i*115+49,label:n.label})
  for(const e of d.edges){
    const a=positions.get(e.from),b=positions.get(e.to),from=a.y+39,to=b.y-39
    svg.append(svgEl('path',{d:'M'+a.x+' '+from+' C'+a.x+' '+(from+19)+' '+b.x+' '+(to-19)+' '+b.x+' '+(to-7),fill:'none',stroke:'#cbb4ee','stroke-width':1.4}))
    svg.append(svgEl('path',{d:'M'+(b.x-4)+' '+(to-9)+' L'+b.x+' '+(to-2)+' L'+(b.x+4)+' '+(to-9),fill:'none',stroke:'#cbb4ee','stroke-width':1.4}))
  }
  for(const n of positions.values()){
    svg.append(svgEl('rect',{x:n.x-69,y:n.y-39,width:138,height:78,rx:9,fill:'#2b2239',stroke:'#aa92cd','stroke-width':1}))
    const lines=wrap(n.label);const t=svgEl('text',{x:n.x,y:n.y-(lines.length-1)*7.5+4,'text-anchor':'middle',fill:'#f2e9ff','font-size':12})
    lines.forEach((line,i)=>t.append(svgEl('tspan',{x:n.x,dy:i?15:0},line)));svg.append(t)
  }
  const figure=document.createElement('figure');figure.className='ulu-diagram'
  if(d.title){const cap=document.createElement('figcaption');cap.textContent=d.title;figure.append(cap)}
  const scroller=document.createElement('div');scroller.className='ulu-diagram-scroll';scroller.append(svg);figure.append(scroller)
  return figure
}
