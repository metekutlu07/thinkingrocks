// Capture real mono samples, independent of MediaRecorder container/codec startup.
export function openPcmRecorder(stream,ctx,{onLevel,makeWave,maxSeconds=30}){
  const source=ctx.createMediaStreamSource(stream)
  const processor=ctx.createScriptProcessor(2048,1,1)
  const mute=ctx.createGain()
  mute.gain.value=0
  let chunks=[],length=0
  const limit=Math.ceil(ctx.sampleRate*maxSeconds)
  const recorder={mimeType:'audio/wav',state:'recording',onstop:null,ondataavailable:null,onerror:null,stop(){
    if(recorder.state!=='recording')return
    recorder.state='inactive'
    processor.onaudioprocess=null
    try{source.disconnect();processor.disconnect();mute.disconnect()}catch{}
    const samples=new Float32Array(length)
    let offset=0
    for(const chunk of chunks){samples.set(chunk,offset);offset+=chunk.length}
    chunks=[]
    const wave=makeWave(resampleMono(samples,ctx.sampleRate),16000)
    queueMicrotask(()=>{recorder.ondataavailable?.({data:wave});recorder.onstop?.()})
  }}
  processor.onaudioprocess=event=>{
    if(recorder.state!=='recording')return
    const input=event.inputBuffer.getChannelData(0)
    const n=Math.min(input.length,limit-length)
    if(n>0){
      const samples=input.slice(0,n)
      chunks.push(samples);length+=n
      let squares=0
      for(const sample of samples)squares+=sample*sample
      onLevel(Math.min(1,Math.max(0,(Math.sqrt(squares/n)-.003)*9)))
    }
  }
  try{source.connect(processor);processor.connect(mute);mute.connect(ctx.destination)}
  catch(error){try{source.disconnect();processor.disconnect();mute.disconnect()}catch{};throw error}
  return recorder
}
export function resampleMono(samples,inputRate,outputRate=16000){
  if(inputRate===outputRate)return samples
  const ratio=inputRate/outputRate
  const output=new Float32Array(Math.floor(samples.length/ratio))
  for(let i=0;i<output.length;i++){
    const start=i*ratio,end=(i+1)*ratio
    let sum=0,weight=0
    for(let j=Math.floor(start);j<Math.ceil(end)&&j<samples.length;j++){
      const overlap=Math.min(end,j+1)-Math.max(start,j)
      if(overlap>0){sum+=samples[j]*overlap;weight+=overlap}
    }
    output[i]=weight?sum/weight:0
  }
  return output
}
