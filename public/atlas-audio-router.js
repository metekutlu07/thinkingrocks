import * as pre from '/mineral-atlas-sound.js?v=3';
import * as trial from '/mineral-atlas-slice.js?v=1';
const key='tr-atlas-audio-study';let selected=pre,starting=null,epoch=0;
function chosen(){try{return localStorage.getItem(key)==='slice-05'?trial:pre}catch{return pre}}
export function setAtlasSample(sample){pre.setAtlasSample(sample);if(chosen()===trial)trial.setAtlasSample(sample)}
export function startAtlasSound(duration=.85){if(starting)return starting;const ticket=++epoch,desired=chosen();if(selected!==desired){selected.stopAtlasSound();selected=desired}let promise;promise=(async()=>{let ok=await desired.startAtlasSound(duration);if(ticket!==epoch)return falseif(!ok&&desired===trial){trial.stopAtlasSound();selected=pre;ok=await pre.startAtlasSound(duration)}return ok})().finally(()=>{if(starting===promise)starting=null});starting=promise;return promise}
export function fadeAtlasSound(duration=.42){++epoch;starting=null;pre.fadeAtlasSound(duration);trial.fadeAtlasSound(duration)}
export function stopAtlasSound(){++epoch;starting=null;pre.stopAtlasSound();trial.stopAtlasSound()}
export function atlasSoundStatus(){return {...selected.atlasSoundStatus(),active:!!starting||selected.atlasSoundStatus().active}}
