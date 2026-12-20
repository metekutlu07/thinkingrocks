import * as pre from '/mineral-atlas-sound.js?v=8';
const key='tr-atlas-audio-study';
let selected=pre,trial=null,loadingTrial=null,starting=null,epoch=0,lastSample=null,present=false;
pre.setAtlasPresence(false);
export function setAtlasPresence(inside){present=!!inside;pre.setAtlasPresence(present);trial?.setAtlasPresence(present)}
function wantsTrial(){try{return localStorage.getItem(key)==='slice-05'}catch{return false}}
function getTrial(){if(!loadingTrial)loadingTrial=import('/mineral-atlas-slice.js?v=6').then(m=>{trial=m;m.setAtlasPresence(present);if(lastSample)m.setAtlasSample(lastSample);return m}).catch(e=>{loadingTrial=null;console.warn('Optional Atlas sound trial unavailable',e);return null});return loadingTrial}
if(wantsTrial())void getTrial();
export function unlockAtlasSound(){if(wantsTrial()){if(trial)trial.unlockAtlasSound();else void getTrial()}else pre.unlockAtlasSound()}
export function setAtlasSample(sample){lastSample=sample;pre.setAtlasSample(sample);if(trial&&wantsTrial())trial.setAtlasSample(sample)}
export function startAtlasSound(duration=.85){
 if(starting)return starting;const ticket=++epoch;let promise;
 promise=(async()=>{const desired=wantsTrial()?(trial||await getTrial()||pre):pre;if(ticket!==epoch)return false;
 if(selected!==desired){selected.stopAtlasSound();selected=desired}
 let ok=await desired.startAtlasSound(duration);if(ticket!==epoch)return false;
 if(!ok&&desired!==pre){desired.stopAtlasSound();selected=pre;ok=await pre.startAtlasSound(duration)}return ok;
 })().catch(e=>{console.warn('Atlas sound could not start',e);return false}).finally(()=>{if(starting===promise)starting=null});starting=promise;return promise
}
export function fadeAtlasSound(duration=.42){++epoch;starting=null;pre.fadeAtlasSound(duration);trial?.fadeAtlasSound(duration)}
export function stopAtlasSound(){++epoch;starting=null;pre.stopAtlasSound();trial?.stopAtlasSound()}
export function atlasSoundStatus(){const status=selected.atlasSoundStatus();return {...status,active:!!starting||status.active}}

export function atlasWaveform(){return selected.atlasWaveform?.()||null}
