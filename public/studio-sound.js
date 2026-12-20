// Original, synthesized mineral-like taps. No network request or audio asset.
let context
export function playMessageSound(kind) {
  try {
    // Use the site's explicit sound preference, with sound enabled for new Studio sessions.
    if(localStorage.getItem('tr-sound')==='off')return
    const AC=window.AudioContext||window.webkitAudioContext
    if(!AC)return
    context=context||window.__trAudioContext||new AC()
    const play=()=>{
      if(context.state!=='running')return
      const t=context.currentTime+.006
      const incoming=kind==='incoming'
      const partials=incoming?[[970,.040,.24],[1510,.018,.17],[2390,.006,.10]]:[[480,.041,.105],[1130,.015,.065],[1870,.004,.035]]
      for(const [hz,peak,length] of partials){
        const osc=context.createOscillator(),gain=context.createGain()
        osc.type='sine';osc.frequency.setValueAtTime(hz,t)
        gain.gain.setValueAtTime(.0001,t)
        gain.gain.exponentialRampToValueAtTime(peak,t+.004)
        gain.gain.exponentialRampToValueAtTime(.0001,t+length)
        osc.connect(gain);gain.connect(context.destination)
        osc.start(t);osc.stop(t+length+.005)
        osc.onended=()=>{osc.disconnect();gain.disconnect()}
      }
    }
    if(context.state==='running')play()
    else void context.resume().then(play).catch(()=>{})
  }catch{/* Audio is optional; never block the dialogue. */}
}
