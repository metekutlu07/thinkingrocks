// Reuse the gesture-unlocked audio device across same-origin fullscreen frames.
export function sharedAudioContext(){
 let owner=window;
 try{if(window.parent!==window&&window.parent.location.origin===location.origin)owner=window.parent}catch{}
 const AC=owner.AudioContext||owner.webkitAudioContext||window.AudioContext||window.webkitAudioContext;
 if(!AC)return null;
 if(!owner.__trAudioContext||owner.__trAudioContext.state==='closed')owner.__trAudioContext=new AC();
 return owner.__trAudioContext;
}
