// Canvas avoids inline style restrictions and renders microphone levels when available.
export function createRecordingWave(container){
  const canvas=document.createElement('canvas')
  canvas.width=480;canvas.height=64
  container.replaceChildren(canvas)
  const ctx=canvas.getContext('2d')
  let phase='idle',level=null,sound=false,frame=0,last=0
  const history=Array(28).fill(0)
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
  function draw(now){
    if(!ctx)return
    if(now-last>120){
      last=now
      // Use actual microphone level when available, otherwise show only the
      // recognizer's binary sound-detected state (not a synthetic waveform).
      const strength=phase==='listening'?(level??(sound ? .18 : 0)):0
      history.push(strength);history.shift()
      ctx.clearRect(0,0,480,64)
      const spacing=480/history.length
      history.forEach((value,i)=>{
        const h=3+Math.min(1,value)*57
        const x=(i+.5)*spacing
        ctx.strokeStyle='#d5b9ff';ctx.globalAlpha=.48+Math.min(.5,value)
        ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath()
        ctx.moveTo(x,32-h/2);ctx.lineTo(x,32+h/2);ctx.stroke()
      })
    }
    if(phase!=='idle'&&!reduced)frame=requestAnimationFrame(draw)
  }
  return {
    phase(next){if(next===phase)return;phase=next;cancelAnimationFrame(frame);frame=0;if(next==='idle'){level=null;sound=false;history.fill(0);return}draw(performance.now()+60)},
    sound(active){sound=active;if(reduced&&phase!=='idle')draw(performance.now()+120)},
    level(value){level=value;if(reduced&&phase!=='idle')draw(performance.now()+60)}
  }
}
