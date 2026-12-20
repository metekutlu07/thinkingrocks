// Qwen HTTP SSE audio is signed 16-bit little-endian PCM, mono at 24 kHz.
const RATE=24000
export function pcmWave(chunks) {
  const size=chunks.reduce((n,chunk)=>n+chunk.byteLength,0)
  const bytes=new Uint8Array(44+size),v=new DataView(bytes.buffer)
  const enc=new TextEncoder()
  bytes.set(enc.encode('RIFF'),0);v.setUint32(4,size+36,true)
  bytes.set(enc.encode('WAVEfmt '),8);v.setUint32(16,16,true)
  v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,RATE,true)
  v.setUint32(28,RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true)
  bytes.set(enc.encode('data'),36);v.setUint32(40,size,true)
  let offset=44
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
  return bytes
}

// The producer can run ahead of playback; the consumer reads in original sentence order.
export function pcmPart(){
  const chunks=[]
  let done=false,error=null,wake=()=>{}
  return {
    push(bytes){if(bytes.length){chunks.push(bytes);wake()}},
    finish(err){done=true;error=err;wake()},
    async *read(signal){
      let index=0
      while(!signal.aborted){
        while(index<chunks.length&&!signal.aborted)yield chunks[index++]
        if(signal.aborted)return
        if(done){if(error)throw error;return}
        await new Promise(resolve=>{
          const release=()=>{signal.removeEventListener('abort',release);resolve()}
          wake=release
          signal.addEventListener('abort',release,{once:true})
          if(signal.aborted)release()
        })
      }
    },
    wave(){return pcmWave(chunks)},
    get hasAudio(){return chunks.length>0}
  }
}

export async function fetchPcmPart(script,options,signal,timing,part,fetcher=fetch){
  if(signal.aborted)throw new Error('Audio canceled')
  timing?.request()
  const response=await fetcher('/api/voice-stream',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({...options,script})})
  if(!response.ok||!response.body||response.headers.get('X-Audio-Format')!=='pcm-s16le-24000-mono')throw new Error('Streaming speech is unavailable.')
  const reader=response.body.getReader()
  let carry=null
  try{
    for(;;){
      const {done,value}=await reader.read()
      if(done)break
      if(!value.length)continue
      timing?.mark('first audio')
      let bytes=value
      if(carry!==null){bytes=new Uint8Array(value.length+1);bytes[0]=carry;bytes.set(value,1);carry=null}
      if(bytes.length%2){carry=bytes[bytes.length-1];bytes=bytes.subarray(0,bytes.length-1)}
      part.push(bytes)
    }
    if(carry!==null||!part.hasAudio)throw new Error('Incomplete speech stream.')
    return part.wave()
  } finally {reader.releaseLock()}
}

export async function playPcmParts({context,parts,signal,onFirstPlayable,onFirstPlaying,onFinished}){
  let next=0,first=false,firstAt=0,firstTimer,scheduled=0
  const nodes=new Set()
  let resolveDrained
  const drained=new Promise(resolve=>{resolveDrained=resolve})
  let inputDone=false
  const stop=()=>{clearTimeout(firstTimer);for(const node of nodes){try{node.stop()}catch{}}nodes.clear();resolveDrained()}
  const observeStart=()=>{
    if(signal.aborted||first)return
    if(context.state==='running'&&context.currentTime>=firstAt){first=true;onFirstPlaying?.();return}
    firstTimer=setTimeout(observeStart,20)
  }
  signal.addEventListener('abort',stop,{once:true})
  function schedule(chunks){
    const length=chunks.reduce((n,b)=>n+b.length,0)/2
    if(!length||signal.aborted)return
    const buffer=context.createBuffer(1,length,RATE),samples=buffer.getChannelData(0)
    let offset=0
    for(const bytes of chunks){
      const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
      for(let i=0;i<bytes.length;i+=2)samples[offset++]=view.getInt16(i,true)/32768
    }
    const node=context.createBufferSource()
    node.buffer=buffer;node.playbackRate.value=1;node.connect(context.destination)
    // Preserve contiguous PCM samples whenever the previous buffer is still scheduled.
    // Use a cushion only on the first buffer or after an actual underrun.
    const now=context.currentTime
    const start=next>now+0.005?next:now+0.07
    next=start+buffer.duration
    nodes.add(node)
    node.onended=()=>{nodes.delete(node);node.disconnect();if(inputDone&&!nodes.size)resolveDrained()}
    node.start(start)
    if(!scheduled++){firstAt=start;onFirstPlayable?.();observeStart()}
  }
  try{
    for(const part of parts){
      let pending=[],size=0
      for await(const bytes of part.read(signal)){
        pending.push(bytes);size+=bytes.length
        if(size>=5760){schedule(pending);pending=[];size=0}
      }
      schedule(pending)
      if(signal.aborted)return
    }
    inputDone=true
    if(!nodes.size)resolveDrained()
    await drained
    if(!signal.aborted){if(!first&&scheduled){first=true;onFirstPlaying?.()}onFinished?.();return true}
  } catch(error){stop();throw error}
  finally{clearTimeout(firstTimer);signal.removeEventListener('abort',stop)}
}
