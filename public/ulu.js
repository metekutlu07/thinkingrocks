// Ulu's independent video-based character layer.
export function createUlu() {
  const panel = document.createElement('section')
  panel.className = 'ulu-stage'
  panel.setAttribute('aria-label', 'Ulu animated companion')
  const poster = document.createElement('video')
  poster.muted = true; poster.defaultMuted = true; poster.playsInline = true; poster.setAttribute('playsinline',''); poster.preload = 'auto'; poster.src = '/assets/ulu/idle.mp4'; poster.setAttribute('aria-label','Ulu')
  panel.append(poster)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 480
  canvas.hidden = true
  canvas.setAttribute('aria-hidden','true')
  panel.append(canvas)
  const toggle = document.createElement('button')
  toggle.type = 'button'
  toggle.textContent = 'Pause animation'
  toggle.setAttribute('aria-pressed','false')
  panel.append(toggle)
  document.querySelector('.ulu-presence').append(panel)
  const ctx = canvas.getContext('2d',{willReadFrequently:true})
  const videos = new Map()
  const failed = new Set()
  let wanted = 'idle', current = '', paused = matchMedia('(prefers-reduced-motion: reduce)').matches, ticket = 0, lastAction = Date.now(), nextAction = 14000, idleSequence = 0
  let autonomous = '', raf = 0, entrance = null, entranceTimer = 0, starting = false
  let entranceReadyAt = 0
  let enabled = false, lastFrame = -1, lastVideo = null
  let blendStart = 0, blendDuration = 220, previousTime = -1
  const transition = document.createElement('canvas'); transition.width = transition.height = 480
  const transitionCtx = transition.getContext('2d')
  function captureTransition(){if(canvas.hidden)return;transitionCtx.clearRect(0,0,480,480);transitionCtx.drawImage(canvas,0,0);blendStart=performance.now()}
  function finishEntrance() {
    if(!entrance)return
    const done=entrance; entrance=null; clearTimeout(entranceTimer); lastAction=Date.now(); done()
  }
  function beginEntrance(done) {
    if(paused || failed.has('emergence')) {done();return}
    entrance=done
    entranceReadyAt=performance.now()+700
    poster.hidden=true; canvas.hidden=false;ctx.clearRect(0,0,480,480)
    entranceTimer=setTimeout(()=>{
      if(!entrance)return
      ++ticket;starting=false;videos.get('emergence')?.pause();current='';finishEntrance();select(wanted)
    },18000)
  }
  function videoFor(name) {
    if (videos.has(name)) return videos.get(name)
    const v = document.createElement('video')
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline',''); v.preload = 'auto'
    v.src = '/assets/ulu/' + name + '.mp4'
    v.loop = false
    v.addEventListener('error', () => { failed.add(name); if(name==='emergence' && entrance){++ticket;starting=false;current='';finishEntrance();select(wanted)}else if(current===name){ current='';poster.hidden=false;canvas.hidden=true; autonomous=''; if(name!=='idle') select('idle') } })
    v.addEventListener('ended', () => {
      if(current!==name || !enabled || paused)return
      if(name==='emergence'){finishEntrance();select(wanted);return}
      if(autonomous){autonomous='';lastAction=Date.now();nextAction=14000+Math.random()*9000}
      let next=wanted
      if(wanted==='idle' && name==='idle' && Date.now()-lastAction>nextAction){
        const choice=['wave','bored'][idleSequence++%2]
        lastAction=Date.now();nextAction=25000+Math.random()*35000
        if(!failed.has(choice)){autonomous=choice;next=choice}
      }
      select(next)
    })
    videos.set(name,v)
    return v
  }
  async function select(name) {
    if(paused || !enabled || failed.has(name)) return
    if(entrance && name!=='emergence')return
    if(current===name && !videos.get(name)?.ended)return
    const id = ++ticket
    starting=true
    const v = videoFor(name)
    try { v.currentTime=0; await v.play() } catch {
      if(id===ticket){starting=false;autonomous='';if(name==='emergence'){finishEntrance();select(wanted)}else if(!current){poster.hidden=false;canvas.hidden=true}}
      return
    }
    if(id!==ticket || paused || !enabled){if(current!==name)v.pause();return}
    starting=false
    for(const [key,other] of videos) if(key!==name)other.pause()
    previousTime=-1; lastFrame=-1; current=name
  }
  function draw() {
    raf=requestAnimationFrame(draw)
    const visible = !document.hidden && panel.getClientRects().length>0
    if(!visible){if(enabled){enabled=false;autonomous='';lastAction=Date.now();++ticket;starting=false;for(const v of videos.values())v.pause();current=''}return}
    if(!enabled){
      if(entrance && performance.now()<entranceReadyAt)return
      enabled=true;select(entrance?'emergence':wanted)
    }
    if(paused)return

    const v=videos.get(current)
    if(!v || v.readyState<2 || v.seeking)return
    
    previousTime=v.currentTime
    if(lastVideo===v && lastFrame===v.currentTime && !blendStart)return
    lastVideo=v;lastFrame=v.currentTime
    // Feather dark background only when it is connected to the outside.
    ctx.clearRect(0,0,480,480);ctx.drawImage(v,0,0,480,480)
    const image=ctx.getImageData(0,0,480,480), d=image.data, n=480*480
    const seen=new Uint8Array(n), queue=new Int32Array(n);let head=0,tail=0
    const visit=p=>{if(seen[p])return;seen[p]=1;const k=p*4;if(Math.max(d[k],d[k+1],d[k+2])<=32){queue[tail++]=p;d[k+3]=0}}
    for(let i=0;i<480;i++){visit(i);visit(n-480+i);visit(i*480);visit(i*480+479)}
    while(head<tail){const p=queue[head++];if(p%480>0)visit(p-1);if(p%480<479)visit(p+1);if(p>=480)visit(p-480);if(p<n-480)visit(p+480)}
    ctx.putImageData(image,0,0)
    if(blendStart){const t=Math.min(1,(performance.now()-blendStart)/blendDuration);ctx.globalAlpha=1-t*t*(3-2*t);ctx.drawImage(transition,0,0);ctx.globalAlpha=1;if(t===1)blendStart=0}
    canvas.hidden=false;poster.hidden=true
  }
  function setState(name) {
    if(wanted===name && !autonomous)return
    wanted=name;lastAction=Date.now();if(!entrance && !starting && (!current || videos.get(current)?.ended))select(name)
  }
  function activity(){lastAction=Date.now()}
  document.getElementById('chat').addEventListener('input',activity)
  document.getElementById('chat').addEventListener('pointerdown',activity)
  toggle.onclick=()=>{paused=!paused;toggle.textContent=paused?'Animate Ulu':'Pause animation';toggle.setAttribute('aria-pressed',String(paused));if(paused){++ticket;autonomous='';for(const v of videos.values())v.pause();current='';canvas.hidden=true;poster.hidden=false}else select(wanted)}
  if(paused){toggle.textContent='Animate Ulu';toggle.setAttribute('aria-pressed','true')}
  window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);for(const v of videos.values())v.pause()})
  window.addEventListener('pageshow',event=>{if(event.persisted){enabled=false;draw()}})
  panel.addEventListener('pointerdown',()=>{if(!paused && !current && !starting){failed.delete(wanted);select(entrance?'emergence':wanted)}})
  for(const name of ['idle','thinking','speaking','wave','bored','emergence'])videoFor(name)
  draw()
  return {setState,activity,beginEntrance}
}
