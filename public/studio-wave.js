// Canvas avoids inline style restrictions and renders microphone levels when available.
export function createRecordingWave(container){
  const canvas=document.createElement('canvas')
  canvas.width=480;canvas.height=64
  container.replaceChildren(canvas)
  const ctx=canvas.getContext('2d')
  let phase='idle',sound=false,level=null,frame=0,last=0
  const history=Array(28).fill(.03)
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
  function draw(now){
    if(!ctx)return
    if(now-last>55){
      last=now
      // Browser recognition exposes activity, not amplitude. Use a gentle activity pulse there.
      const strength=phase==='listening'?(level??(sound ? .22 + .13*Math.sin(now/100) : .06)):.03
      history.push(Math.max(.035,strength));history.shift()
      ctx.clearRect(0,0,480,64)
      const spacing=480/history.length
      history.forEach((value,i)=>{
        const h=4+Math.min(1,value)*50
        const x=(i+.5)*spacing
        ctx.strokeStyle='#d5b9ff';ctx.globalAlpha=.48+Math.min(.5,value)
        ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath()
        ctx.moveTo(x,32-h/2);ctx.lineTo(x,32+h/2);ctx.stroke()
      })
    }
    if(phase!=='idle'&&!reduced)frame=requestAnimationFrame(draw)
  }
  return {
    phase(next){if(next===phase)return;phase=next;cancelAnimationFrame(frame);frame=0;if(next==='idle'){level=null;sound=false;history.fill(.03);return}draw(performance.now()+60)},
    sound(active){sound=active;if(reduced&&phase!=='idle')draw(performance.now()+60)},
    level(value){level=value;if(reduced&&phase!=='idle')draw(performance.now()+60)}
  }
}
