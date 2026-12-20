import {profiles} from '/atlas-slice-profiles.js';
const database='thinking-rocks-atlas-local-sounds-v1',store='clips';
export const requiredNames=[...new Set(Object.values(profiles).flatMap(s=>s.layers.map(l=>l.file)))];
let dbPromise;
function db(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const req=indexedDB.open(database,1);req.onupgradeneeded=()=>req.result.createObjectStore(store);req.onsuccess=()=>resolve(req.result);req.onerror=()=>{dbPromise=null;reject(req.error)}});return dbPromise}
export async function readClip(name){const d=await db();return new Promise((resolve,reject)=>{const r=d.transaction(store,'readonly').objectStore(store).get(name);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error)})}
export async function hasBank(){try{return (await readClip('__ready__'))===requiredNames.length}catch{return false}}
export async function installBank(file){
 // Read only directory and selected local file entries; never upload the archive.
 const tailStart=Math.max(0,file.size-65557),tail=new DataView(await file.slice(tailStart).arrayBuffer());let e=-1;for(let i=tail.byteLength-22;i>=0;i--)if(tail.getUint32(i,true)===0x06054b50){e=i;break}if(e<0)throw Error('ZIP directory not found');
 const count=tail.getUint16(e+10,true),length=tail.getUint32(e+12,true),offset=tail.getUint32(e+16,true);const dir=new DataView(await file.slice(offset,offset+length).arrayBuffer()),found=new Map(),decoder=new TextDecoder();let j=0;
 for(let i=0;i<count;i++){if(dir.getUint32(j,true)!==0x02014b50)throw Error('Invalid ZIP entry');const nl=dir.getUint16(j+28,true),el=dir.getUint16(j+30,true),cl=dir.getUint16(j+32,true),method=dir.getUint16(j+10,true),size=dir.getUint32(j+20,true),local=dir.getUint32(j+42,true);const path=decoder.decode(new Uint8Array(dir.buffer,j+46,nl));const name=path.split('/').pop();if(requiredNames.includes(name)&&!path.startsWith('__MACOSX/')&&!name.startsWith('._'))found.set(name,{local,method,size});j+=46+nl+el+cl}
 const missing=requiredNames.filter(n=>!found.has(n));if(missing.length)throw Error('Original archive required; missing '+missing.length+' recordings');
 const clips=await Promise.all(requiredNames.map(async name=>{const {local,method,size}=found.get(name);if(method!==0&&method!==8)throw Error('Unsupported ZIP compression');const h=new DataView(await file.slice(local,local+30).arrayBuffer());if(h.getUint32(0,true)!==0x04034b50)throw Error('Invalid ZIP local header');const start=local+30+h.getUint16(26,true)+h.getUint16(28,true);return [name,{method,bytes:file.slice(start,start+size)}]}));
 const d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction(store,'readwrite'),os=tx.objectStore(store);os.clear();for(const [name,clip] of clips)os.put(clip,name);os.put(requiredNames.length,'__ready__');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});return requiredNames.length;
}
export async function clearBank(){const d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction(store,'readwrite');tx.objectStore(store).clear();tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}
