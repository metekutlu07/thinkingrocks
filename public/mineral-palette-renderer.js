// Palette geometry is rasterized only when layout changes. Every animated frame
// uploads two small lookup tables; the GPU resolves RGB separation and glow.
export function createPaletteRenderer(palette,{noRGB=false,noBloom=false,forceCanvas=false}={}){
 const pad=26,canvas=()=>{const c=document.createElement('canvas');c.setAttribute('aria-hidden','true');return c};
 const gpuCanvas=canvas(),core=canvas(),near=canvas(),far=canvas();
 gpuCanvas.className=core.className='tr-palette-core';
 near.className='tr-palette-bloom tr-bloom-near';far.className='tr-palette-bloom tr-bloom-far';if(noBloom){near.style.display=far.style.display='none'}
 const cc=core.getContext('2d'),nc=near.getContext('2d'),fc=far.getContext('2d');
 let gl=null,gpu=null,geometryKey='',maps=[],glowMap=null,coreImage=null,glowImage=null,dimensions=null;
 let fallback=false;
 const setMode=()=>{palette.dataset.paletteRenderer=gpu&&!fallback?'webgl':'cached-canvas'};
 function attach(){const nodes=gpu&&!fallback?[gpuCanvas]:[core,near,far];if(nodes.some(n=>n.parentNode!==palette)||palette.children.length!==nodes.length)palette.replaceChildren(...nodes);setMode()}
 // Encode cell identifiers in two channels robustly across antialiased edges.
 // The returned data stores exact IDs and separate edge coverage.
 function raster(paths,optics,w,h,ow,oh,channel){
  const c=canvas();c.width=ow;c.height=oh;const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.setTransform(ow/w,0,0,oh/h,pad*ow/w,pad*oh/h);
  for(let i=0;i<paths.length;i++){
   const id=i+1,l=optics[i],shift=!noRGB&&l&&l.amount>.12?channel:0;
   ctx.save();if(shift)ctx.translate(l.dx*shift,l.dy*shift);
   ctx.fillStyle='rgb('+((id%64)*4+2)+','+(Math.floor(id/64)*4+2)+',255)';ctx.fill(paths[i]);ctx.restore();
  }
  const bytes=ctx.getImageData(0,0,ow,oh).data,packed=new Uint32Array(ow*oh);
  for(let i=0,j=0;i<bytes.length;i+=4,j++){
   let alpha=bytes[i+3],id=Math.floor(bytes[i]/4)+Math.floor(bytes[i+1]/4)*64;
   if(alpha<9||id<1||id>paths.length){alpha=0;id=0}
   packed[j]=id*256+alpha;bytes[i]=id&255;bytes[i+1]=id>>8;bytes[i+2]=0;bytes[i+3]=alpha;
  }
  return {bytes,packed,w:ow,h:oh};
 }
 function createGPU(){
  const gl=gpuCanvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl)throw Error('WebGL unavailable');
  const vs='attribute vec2 a;varying vec2 uv;void main(){gl_Position=vec4(a,0.,1.);uv=(a+1.)*.5;}';
  const shader=(type,source)=>{let sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};
  function program(fs){const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vs));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,'precision highp float;varying vec2 uv;'+fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
  const lookup='uniform float count;vec4 getCell(sampler2D m,sampler2D colors,vec2 p){vec4 k=texture2D(m,vec2(p.x,1.-p.y));float id=floor(k.r*255.+.5)+256.*floor(k.g*255.+.5);vec4 c=texture2D(colors,vec2((id+.5)/count,.5));return vec4(c.rgb*c.a*k.a,c.a*k.a);}';
  const source=program(lookup+'uniform sampler2D map,colors;void main(){gl_FragColor=getCell(map,colors,uv);}');
  const blur=program('uniform sampler2D src;uniform vec2 stepv;void main(){vec4 c=texture2D(src,uv)*.227027;c+=(texture2D(src,uv+stepv*1.384615)+texture2D(src,uv-stepv*1.384615))*.316216;c+=(texture2D(src,uv+stepv*3.230769)+texture2D(src,uv-stepv*3.230769))*.070270;gl_FragColor=c;}');
  const composite=program(lookup+'uniform sampler2D mr,mg,mb,colors,nearGlow,farGlow;uniform float bloomOn;void main(){vec4 r=getCell(mr,colors,uv),g=getCell(mg,colors,uv),b=getCell(mb,colors,uv);vec3 c=vec3(r.r,g.g,b.b);float a=max(r.a,max(g.a,b.a));vec3 n=vec3(0.),f=vec3(0.);if(bloomOn>.5){n=texture2D(nearGlow,uv).rgb*.78;f=texture2D(farGlow,uv).rgb*.68;}vec3 glow=1.-(1.-n)*(1.-f);vec3 outc=c+(1.-c)*glow;float ga=max(glow.r,max(glow.g,glow.b));gl_FragColor=vec4(outc,a+(1.-a)*ga);}');
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  function tex(linear=false){let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,linear?gl.LINEAR:gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,linear?gl.LINEAR:gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
  const indices=[tex(),tex(),tex(),tex()],colorTex=tex(),glowTex=tex();
  const targets=Array.from({length:4},()=>({tex:tex(true),fb:gl.createFramebuffer()}));
  let count=0,width=0,height=0,bw=0,bh=0,fullW=0,fullH=0;
  function upload(t,w,h,data){gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data)}
  function bind(p,name,t,i){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(gl.getUniformLocation(p,name),i)}
  function pass(p,target,w,h){gl.bindFramebuffer(gl.FRAMEBUFFER,target?.fb||null);gl.viewport(0,0,w,h);gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,buf);const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)}
  function draw(){gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  function configure(maps,glow,d,n){
   ({dw:width,dh:height,bw,bh,fullW,fullH}=d);count=n+1;gpuCanvas.width=width;gpuCanvas.height=height;
   for(let i=0;i<3;i++)upload(indices[i],width,height,maps[i].bytes);
   upload(indices[3],bw,bh,glow.bytes);upload(colorTex,count,1,null);upload(glowTex,count,1,null);
   for(const t of targets){upload(t.tex,bw,bh,null);gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t.tex,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Palette framebuffer incomplete')}
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  function update(t,colors){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,count,1,gl.RGBA,gl.UNSIGNED_BYTE,colors)}
  function blurPass(from,to,x,y){pass(blur,to,bw,bh);bind(blur,'src',from,0);gl.uniform2f(gl.getUniformLocation(blur,'stepv'),x,y);draw()}
  function render(colors,glow){
   if(gl.isContextLost())throw Error('Palette context lost');
   update(colorTex,colors);if(!noBloom){update(glowTex,glow);
   pass(source,targets[0],bw,bh);bind(source,'map',indices[3],0);bind(source,'colors',glowTex,1);gl.uniform1f(gl.getUniformLocation(source,'count'),count);draw();
   // Compact separable Gaussian passes in the half-resolution bloom plane.
   blurPass(targets[0].tex,targets[1],1.7/fullW,0);blurPass(targets[1].tex,targets[2],0,1.7/fullH);
   blurPass(targets[0].tex,targets[1],5.9/fullW,0);blurPass(targets[1].tex,targets[3],0,5.9/fullH);}
   pass(composite,null,width,height);
   bind(composite,'mr',indices[0],0);bind(composite,'mg',indices[1],1);bind(composite,'mb',indices[2],2);bind(composite,'colors',colorTex,3);bind(composite,'nearGlow',targets[2].tex,4);bind(composite,'farGlow',targets[3].tex,5);
   gl.uniform1f(gl.getUniformLocation(composite,'count'),count);gl.uniform1f(gl.getUniformLocation(composite,'bloomOn'),noBloom?0:1);draw();
  }
  return {configure,render};
 }
 try{if(forceCanvas)throw Error('Diagnostic canvas mode');gpu=createGPU()}catch(e){fallback=true;console.info('Palette: cached canvas renderer',e.message)}
 gpuCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback=true;geometryKey='';attach()});
 function configure(key,w,h,paths,optics){
  if(key===geometryKey)return;
  geometryKey=key;const fullW=w+2*pad,fullH=h+2*pad,dpr=gpu&&!fallback?Math.min(devicePixelRatio||1,1.5):1;
  const dw=Math.max(1,Math.round(fullW*dpr)),dh=Math.max(1,Math.round(fullH*dpr)),bw=Math.max(1,Math.round(fullW*.5)),bh=Math.max(1,Math.round(fullH*.5));
  dimensions={dw,dh,bw,bh,fullW,fullH};
  maps=[1,0,-1].map(ch=>raster(paths,optics,fullW,fullH,dw,dh,ch));glowMap=raster(paths,optics,fullW,fullH,bw,bh,0);
  if(gpu&&!fallback){try{gpu.configure(maps,glowMap,dimensions,paths.length)}catch(e){fallback=true;geometryKey='';return configure(key,w,h,paths,optics)}}
  else {core.width=dw;core.height=dh;near.width=far.width=bw;near.height=far.height=bh;coreImage=cc.createImageData(dw,dh);glowImage=nc.createImageData(bw,bh)}
  attach();
 }
 // Canvas fallback: direct indexed-pixel lookup instead of thousands of path fills.
 function render(colors,glow){
  if(noBloom)glow.fill(0);
  if(gpu&&!fallback){try{gpu.render(colors,glow);return}catch(e){fallback=true;geometryKey='';return}}
  if(!coreImage||!glowImage)return;
  const r=maps[0].packed,g=maps[1].packed,b=maps[2].packed,out=coreImage.data;
  for(let i=0,j=0;i<r.length;i++,j+=4){
   const rp=r[i],gp=g[i],bp=b[i],ri=(rp>>>8)*4,gi=(gp>>>8)*4,bi=(bp>>>8)*4;
   if(!(rp|gp|bp)){out[j]=out[j+1]=out[j+2]=out[j+3]=0;continue}
   const ra=(rp&255)*colors[ri+3]/255,ga=(gp&255)*colors[gi+3]/255,ba=(bp&255)*colors[bi+3]/255,a=Math.max(ra,ga,ba);
   out[j]=a?colors[ri]*ra/a:0;out[j+1]=a?colors[gi+1]*ga/a:0;out[j+2]=a?colors[bi+2]*ba/a:0;out[j+3]=a;
  }
  cc.putImageData(coreImage,0,0);if(noBloom)return;
  const p=glowMap.packed,d=glowImage.data;
  for(let i=0,j=0;i<p.length;i++,j+=4){const k=(p[i]>>>8)*4;d[j]=glow[k];d[j+1]=glow[k+1];d[j+2]=glow[k+2];d[j+3]=(p[i]&255)*glow[k+3]/255}
  nc.putImageData(glowImage,0,0);fc.clearRect(0,0,far.width,far.height);fc.drawImage(near,0,0);
 }
 return {attach,configure,render};
}
