import { opticalResonance } from "/public-soundtrack.js?v=1";
// Optical studies of mineral images. Procedural, not a physical polarization model.
export function opticalLab(hero,{autonomous=false}={}){
 const canvas=hero.querySelector('#tr-optical-canvas'),select=hero.querySelector('#tr-optical-mode');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let suspended=false,mode=0,source=null,raf=0,last=0,dirty=true,texture=null,gl=null,program=null,uniforms={},buffer=null;
 let rightAlign=false, cropKey='', live=false, nextTexture=null, blend=0, effect=0, transitioning=false, destination=null, landed=false, highCadenceUntil=0;
 let sweep=null;
 function autoSweep(now){
  if(!sweep||now>=sweep.next){
   const edge=Math.floor(Math.random()*4),other=(edge+1+Math.floor(Math.random()*3))%4;
   const at=(side)=>{const t=.12+Math.random()*.76;return side===0?[0,t]:side===1?[1,t]:side===2?[t,0]:[t,1]};
   const from=at(edge),to=at(other),duration=1400+Math.random()*1900;
   sweep={from,to,start:now,duration,next:now+duration+400+Math.random()*1400,amplitude:.65+Math.random()*.35};
  }
  const t=Math.max(0,Math.min(1,(now-sweep.start)/sweep.duration));
  const q=t*t*(3-2*t);
  target=[sweep.from[0]+(sweep.to[0]-sweep.from[0])*q,sweep.from[1]+(sweep.to[1]-sweep.from[1])*q];
  desired=t>=1?0:Math.sin(Math.PI*t)*sweep.amplitude;
 }
 let target=[.5,.5],point=[.5,.5],strength=0,desired=0,touch=null;
 const vertex=`attribute vec2 a; varying vec2 uv; void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
 const fragment=`#ifdef GL_FRAGMENT_PRECISION_HIGH
 precision highp float;
 #else
 precision mediump float;
 #endif
 varying vec2 uv; uniform sampler2D image,nextImage; uniform vec2 size,photo,pointer; uniform float time,amount,mode,anchorX,blend,effect;
 float noise(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 vec2 cover(vec2 p){float a=size.x/size.y,b=photo.x/photo.y;vec2 scale=vec2(min(a/b,1.),min(b/a,1.));return p*scale+vec2((1.-scale.x)*anchorX,(1.-scale.y)*.5);}
 vec3 oldAt(vec2 p){return texture2D(image,clamp(cover(p),.001,.999)).rgb;}
 vec3 newAt(vec2 p){return texture2D(nextImage,clamp(cover(p),.001,.999)).rgb;}
 // Adapted from the principles of Yuri Artiukh's Codrops demos 2, 5 and 6.
 // https://github.com/akella/webGLImageTransitions
 vec3 sampleAt(vec2 p){
  if(effect==0.)return oldAt(p);
  float t=clamp(blend,0.,1.);if(t<=0.)return oldAt(p);if(t>=1.)return newAt(p);
  if(effect==2.){
   float q=smoothstep(0.,1.,t*2.+p.y-1.);
   return mix(oldAt((p-.5)*(1.-q)+.5),newAt((p-.5)*q+.5),q);
  }
  if(effect==5.){
   vec3 a=oldAt(p),b=newAt(p);
   float da=dot(a,vec3(.333333)),db=dot(b,vec3(.333333));
   return mix(oldAt(p+vec2(0.,t*db*.30)),newAt(p+vec2(0.,(1.-t)*da*.30)),t);
  }
  if(effect==6.){
   // Procedural vector field replaces the external demo displacement bitmap.
   vec2 v=vec2(.5+.5*sin(p.x*11.+sin(p.y*8.)*2.4),.5+.5*cos(p.y*12.+sin(p.x*9.)*2.));
   vec2 d=mat2(.7071,-.7071,.7071,.7071)*v*.28;
   return mix(oldAt(p+d*t),newAt(p-d*(1.-t)),t);
  }
  return mix(oldAt(p),newAt(p),t);
 }
 void main(){
 vec2 p=uv;vec2 d=p-pointer;d.x*=size.x/size.y;
 float influence=exp(-dot(d,d)*19.)*amount;
 vec3 c=sampleAt(p);
 if(mode==3.){
 vec2 direction=normalize(d+vec2(.0001));
 vec2 offset=direction*influence*.012;
 c=vec3(sampleAt(p+offset).r,c.g,sampleAt(p-offset).b);
 }
 if(mode==4. || mode==6.){
 // A colour-dependent proxy for mineral domains; no spatial warping.
 float chroma=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
 float domain=dot(c,vec3(2.3,4.7,7.1));
 float angle=mode==4.? (pointer.x*6.283185+pointer.y*2.0):time*.628318+amount*(pointer.x-.5)*1.5;
 float mixAmount=mode==4.?amount:0.72;
 float phase=mode==4.?1.8*sin(angle+domain):.85*sin(angle+domain);
 vec3 axis=normalize(vec3(1.));
 vec3 shifted=c*cos(phase)+cross(axis,c)*sin(phase)+axis*dot(axis,c)*(1.-cos(phase));
 float extinction=pow(abs(sin(angle*.5+domain)),3.);
 float exposure=mix(0.35,1.08,extinction);
 if(mode==6.)exposure=mix(.73,1.07,extinction);
 vec3 optical=clamp(shifted*exposure,0.,1.);
 c=mix(c,optical,mixAmount*(.65+.35*smoothstep(.02,.25,chroma)));
 }
 if(mode==5.){
 float band=floor(p.y*80.);float epoch=floor(time*.55);
 float gate=step(.92,noise(vec2(band,epoch)))*smoothstep(.72,.93,fract(time*.55));
 float dx=(noise(vec2(band,epoch+5.))-.5)*.055*gate;
 c=vec3(sampleAt(p+vec2(dx+.003*gate,0.)).r,sampleAt(p+vec2(dx,0.)).g,sampleAt(p+vec2(dx-.003*gate,0.)).b);
 c*=.98+.02*sin(p.y*size.y*1.57);
 }
 if(mode>0.){float g=noise(floor(gl_FragCoord.xy/2.5)+vec2(mod(floor(time*12.),2048.)*17.,mod(floor(time*12.),2048.)*31.))-.5;c=clamp(c+g*(mode==1.||mode==2.?.22:mode==3.?.13:.13),0.,1.);}
 gl_FragColor=vec4(c,1.);
 }`;
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 function init(){if(gl)return true;try{
 gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});
 if(!gl)return false;
 program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 for(const key of ['image','nextImage','size','photo','pointer','time','amount','mode','anchorX','blend','effect'])uniforms[key]=gl.getUniformLocation(program,key);
 texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.uniform1i(uniforms.image,0);gl.uniform1i(uniforms.nextImage,1);nextTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,nextTexture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));gl.activeTexture(gl.TEXTURE0);return true;
 }catch(e){console.warn('Optical shader unavailable',e);gl=null;return false}}
 function upload(){if(!source||!init())return false;try{promoteLanded();
 const r=hero.getBoundingClientRect();const portrait=matchMedia('(orientation: portrait)').matches;const sw=source.naturalWidth||source.width,sh=source.naturalHeight||source.height;const crop=rightAlign&&portrait&&r.width>0&&r.height>0;const cw=crop?Math.min(sw,sh*r.width/r.height):sw;const ch=crop?Math.min(sh,sw*r.height/r.width):sh;const sx=crop?sw-cw:0,sy=(sh-ch)/2;
 cropKey=crop?r.width+'x'+r.height:'full';
 const max=Math.min(4096,gl.getParameter(gl.MAX_TEXTURE_SIZE)),scale=Math.min(1,max/Math.max(cw,ch));
 let im=source;if(scale<1||crop){im=document.createElement('canvas');im.width=Math.max(1,Math.round(cw*scale));im.height=Math.max(1,Math.round(ch*scale));im.getContext('2d').drawImage(source,sx,sy,cw,ch,0,0,im.width,im.height)}
 gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.uniform2f(uniforms.photo,cw,ch);return true;
 }catch(e){console.warn('Optical texture unavailable',e);return false}}
 function visible(){return document.body.classList.contains('archive-page')&&!hero.hidden&&!document.hidden}
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0}
 function draw(now){raf=0;if(!mode||!visible()||!gl)return;
 const interval=1000/((transitioning||now<highCadenceUntil)?60:mode===3||mode===4||mode===6?30:12);
 if(transitioning||now<highCadenceUntil||dirty||now-last>=interval-1){
 const r=hero.getBoundingClientRect();const key=rightAlign&&matchMedia('(orientation: portrait)').matches?r.width+'x'+r.height:'full';if((live||key!==cropKey)&&!upload()){canvas.hidden=true;return;}const scale=Math.min(1,1280/Math.max(r.width,r.height,1));const w=Math.max(1,Math.round(r.width*scale)),h=Math.max(1,Math.round(r.height*scale));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
 if(autonomous&&mode===3&&!reduced.matches){autoSweep(now);opticalResonance(point[0],strength);}
 point[0]+=(target[0]-point[0])*.13;point[1]+=(target[1]-point[1])*.13;strength+=(desired-strength)*.11;
 gl.uniform2f(uniforms.size,w,h);gl.uniform1f(uniforms.anchorX,rightAlign&&matchMedia('(orientation: portrait)').matches?1:.5);gl.uniform2f(uniforms.pointer,point[0],point[1]);gl.uniform1f(uniforms.amount,reduced.matches?0:strength);gl.uniform1f(uniforms.mode,mode);gl.uniform1f(uniforms.blend,blend);gl.uniform1f(uniforms.effect,effect);gl.uniform1f(uniforms.time,reduced.matches?0:(now/1000)%1200);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);last=now;dirty=false;canvas.hidden=false;
 }
 if(!reduced.matches&&!suspended)raf=requestAnimationFrame(draw);
 }
 function start(){if(!suspended&&mode&&source&&visible()&&!raf&&gl){dirty=true;raf=requestAnimationFrame(draw)}}
 // The final image stays in the destination sampler until the next transition needs it.
 function promoteLanded(){if(!landed||!gl)return;const prev=texture;texture=nextTexture;nextTexture=prev;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,nextTexture);gl.activeTexture(gl.TEXTURE0);landed=false;effect=0;blend=0;dirty=true;}
 function setMode(){stop();mode=Number(select.value);hero.dataset.optical=String(mode);canvas.hidden=true;
 if(mode&&source&&!upload()){mode=0;select.value='0';hero.dataset.optical='0';select.title='WebGL unavailable on this device'}
 try{localStorage.setItem('tr-optics',String(mode))}catch{}start()}
 select.addEventListener('change',setMode);
 function locate(e){if(autonomous)return;const r=hero.getBoundingClientRect();if(!r.width||!r.height)return;target=[Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),1-Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))];desired=1;start()}
 window.addEventListener('pointermove',e=>{if(visible()&&(touch===e.pointerId||(e.pointerType==='mouse'&&hero.contains(e.target))))locate(e)},{passive:true});
 hero.addEventListener('pointerdown',e=>{if(autonomous)return;if(e.target.closest('button,a,select,label'))return;if(e.pointerType!=='mouse'){touch=e.pointerId;locate(e)}},{passive:true});
 hero.addEventListener('pointerleave',()=>{desired=0});for(const name of ['pointerup','pointercancel'])window.addEventListener(name,e=>{if(touch===e.pointerId){touch=null;desired=0}},{passive:true});
 new MutationObserver(()=>{if(visible())start();else stop()}).observe(document.body,{attributes:true,attributeFilter:['class']});
 new MutationObserver(()=>{if(visible())start();else stop()}).observe(hero,{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',()=>{if(visible())start();else stop()});window.addEventListener('resize',start);reduced.addEventListener?.('change',()=>{stop();start()});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();canvas.hidden=true;gl=null;landed=false;transitioning=false;destination=null;mode=0;select.value='0';hero.dataset.optical='0'});
 if(autonomous){select.value='3'}else{try{const saved=localStorage.getItem('tr-optics');select.value=/^[0-6]$/.test(saved||'')?saved:'6'}catch{select.value='6'}}
 canvas.hidden=true;setMode();
 return {suspend(v){suspended=!!v;if(suspended)stop();else start()},settle(){if(!transitioning||!gl)return false;source=destination||source;destination=null;transitioning=false;landed=true;blend=1;highCadenceUntil=performance.now()+450;dirty=true;start();return true},image(img,alignRight=false,dynamic=false){promoteLanded();transitioning=false;effect=0;blend=0;source=img;rightAlign=alignRight;live=dynamic;if(mode){if(upload()){dirty=true;stop();if(visible())draw(performance.now());}else{select.value='0';setMode()}}},transition(from,to,kind){if(!mode||!init())return false;promoteLanded();const same=source&&source.width===from.width&&source.height===from.height&&!rightAlign&&!live&&source instanceof HTMLCanvasElement;source=from;rightAlign=false;live=false;if(!same&&!upload())return false;try{gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,nextTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,to)}catch(e){return false}finally{gl.activeTexture(gl.TEXTURE0)}destination=to;blend=0;effect=kind;landed=false;transitioning=true;dirty=true;start();return true},progress(t){blend=t;dirty=true;start()}};
}
