// Each clip is played in order, even when synthesis completes out of order.
export async function playOrderedAudio({player,parts,signal,makeUrl,onFirstPlaying,onGap,onFinished,onBlocked}){
  let started=false
  for(let index=0;index<parts.length;index++){
    if(signal.aborted)return
    if(index)onGap?.()
    const result=await parts[index]
    if(signal.aborted)return
    if(result.error)throw result.error
    const url=makeUrl(result.wave)
    try{
      player.src=url
      player.playbackRate=player.defaultPlaybackRate||1;player.preservesPitch=true
      await new Promise((resolve,reject)=>{
        function cleanup(){for(const [event,callback] of listeners)player.removeEventListener(event,callback);signal.removeEventListener('abort',abort)}
        function finish(){cleanup();resolve()}
        function fail(error){cleanup();reject(error)}
        function abort(){player.pause();finish()}
        function playing(){if(!started){started=true;onFirstPlaying?.()}}
        const listeners=[['playing',playing],['ended',finish],['error',()=>fail(new Error('The browser could not play this audio segment.'))]]
        for(const [event,callback] of listeners)player.addEventListener(event,callback)
        signal.addEventListener('abort',abort,{once:true})
        if(signal.aborted){abort();return}
        try{Promise.resolve(player.play()).catch(error=>{if(!signal.aborted){if(error?.name==='NotAllowedError'){onBlocked?.();finish()}else fail(error)}})}catch(error){fail(error)}
      })
      if(signal.aborted)return
      // An autoplay rejection must not skip the unplayed first segment.
      if(!player.ended)return false
    }finally{URL.revokeObjectURL(url)}
  }
  if(!signal.aborted){onFinished?.();return true}
}
