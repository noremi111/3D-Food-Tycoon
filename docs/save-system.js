import {normalizeLoop} from './business-loop.js?v=16';
// Versioned local save manager. Keep the legacy active key for world generation.
export const ACTIVE_KEY='food-tycoon-browser-v1',BACKUP_KEY=ACTIVE_KEY+'-backup',PREVIOUS_KEY=ACTIVE_KEY+'-previous',SLOT_COUNT=5;
export const slotKey=i=>{if(!Number.isInteger(i)||i<1||i>SLOT_COUNT)throw Error('Ungültiger Speicherplatz.');return ACTIVE_KEY+'-slot-'+i};
const finite=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const number=(n,min,max,def)=>finite(n,min,max)?n:def;
const parse=raw=>{try{return JSON.parse(raw)}catch(e){return null}};
export function validateSave(input){
 if(!object(input)||input.v!==1||!finite(input.cash,0,1e12)||!Number.isInteger(input.tier)||input.tier<0||input.tier>4||!Array.isArray(input.furniture)||input.furniture.length>500)throw Error('Ungültiger oder nicht unterstützter Spielstand.');
 const seed=input.townSeed===undefined?12671991:input.townSeed;
 if(!Number.isInteger(seed)||!finite(seed,0,4294967295))throw Error('Ungültiger Welt-Seed.');
 const furniture=input.furniture.map(f=>{
  if(!object(f)||!['table','chair','plant'].includes(f.kind)||!finite(f.x,-12,12)||!finite(f.z,-11,11))throw Error('Ungültige Möbel im Spielstand.');
  return {kind:f.kind,x:f.x,z:f.z,rot:number(f.rot,-10000,10000,0)}
 });
 const land={};for(const id of ['p1','p2','p3','p4','p5','p6']){const owner=input.land?.[id];if(['player','dock','express'].includes(owner)&&!Object.values(land).includes(owner))land[id]=owner}
 const rivals=[];
 for(const id of ['dock','express']){
  const a=Array.isArray(input.rivals)?input.rivals.find(x=>object(x)&&x.id===id):null;if(!a)continue;
  const tier=Math.floor(number(a.tier,0,4,0));
  const n=(k,max,def=0)=>Math.floor(number(a[k],0,max,def));
  rivals.push({id,tier,cash:n('cash',1e12,200),served:n('served',1e9),tables:n('tables',8),seats:n('seats',16),decor:n('decor',8),ingredients:n('ingredients',tier===0?4:15),stock:n('stock',3),cook:number(a.cook,0,5,0),lost:n('lost',1e9),arrivals:n('arrivals',1e9),reputation:number(a.reputation,0,100,50),plotId:Object.keys(land).find(k=>land[k]===id)||null})
 }
 const shops={};for(const id of ['player','dock','express']){
  const a=input.power?.shops?.[id];if(!object(a))continue;
  const grudge={};for(const b of ['player','dock','express'])if(b!==id)grudge[b]=number(a.grudge?.[b],0,20,0);
  shops[id]={powered:a.powered!==false,grudge,shield:number(a.shield,0,35,0)}
 }
 const pos=input.position,position=object(pos)&&finite(pos.x,-108,108)&&finite(pos.z,-58,58)&&finite(pos.yaw,-1e9,1e9)&&finite(pos.pitch,-1.35,1.35)?{x:pos.x,z:pos.z,yaw:pos.yaw,pitch:pos.pitch}:null;
 return {v:1,townSeed:seed,cash:input.cash,tier:input.tier,business:normalizeLoop(input.business,input.tier),ingredients:Math.floor(number(input.ingredients,0,input.tier===0?4:15,0)),held:['Zutaten','Burger'].includes(input.held)?input.held:'',cook:number(input.cook,0,5,0),ready:input.cook>0?false:input.ready===true,served:Math.floor(number(input.served,0,1e9,0)),reputation:number(input.reputation,0,100,50),storedFood:Math.floor(number(input.storedFood,0,3,0)),land,rivals,power:{kit:input.power?.kit===true,cooldown:number(input.power?.cooldown,0,90,0),shops},furniture,position,playedSeconds:number(input.playedSeconds,0,1e10,0),savedAt:number(input.savedAt,0,8.64e15,0),gameVersion:typeof input.gameVersion==='string'?input.gameVersion.slice(0,30):'Altversion'}
}
export function freshSave(seed){return validateSave({v:1,townSeed:seed,cash:200,tier:0,furniture:[],savedAt:Date.now(),gameVersion:'0.16.0'})}
function decode(raw){if(raw==null)return null;try{return validateSave(parse(raw))}catch(e){return null}}
const label=s=>String(s||'').trim().slice(0,60);
function envelope(data,name){return {format:'3D-Food-Tycoon',schema:1,name:label(name)||'Spielstand',data:validateSave(data)}}
export function createSaveStore(storage){
 const get=k=>storage.getItem(k);
 const put=(k,v)=>storage.setItem(k,JSON.stringify(v));
 const readActive=()=>decode(get(ACTIVE_KEY));
 function readEntry(key){
  const raw=get(key);if(raw===null)return null;
  try{const item=parse(raw);if(item?.format!=='3D-Food-Tycoon'||item.schema!==1)throw Error('Format');return envelope(item.data,item.name)}catch(e){return {damaged:true}}
 }
 function recover(){
  const raw=get(ACTIVE_KEY);if(raw===null)return {state:'empty',data:null};
  const data=decode(raw);if(data)return {state:'ok',data};
  const backup=decode(get(BACKUP_KEY));
  if(!backup)return {state:'damaged',data:null};
  // Keep the valid backup intact until the primary is successfully restored.
  put(ACTIVE_KEY,backup);return {state:'recovered',data:backup}
 }
 function writeActive(data){
  const next=validateSave(data),old=readActive();
  if(old)put(BACKUP_KEY,old);
  put(ACTIVE_KEY,next);return next
 }
 function switchActive(data){
  const next=validateSave(data),old=readActive();
  if(old)put(PREVIOUS_KEY,envelope(old,'Vorherige Sitzung'));
  // Primary write is atomic in localStorage. Backup is made from the new world
  // only after it becomes active; a backup failure is nonfatal here.
  put(ACTIVE_KEY,next);
  try{put(BACKUP_KEY,next)}catch(e){try{storage.removeItem(BACKUP_KEY)}catch(_){}}
  return next
 }
 function writeSlot(i,data,name){const item=envelope(data,name||'Spielstand '+i);put(slotKey(i),item);return item}
 function readSlot(i){return readEntry(slotKey(i))}
 function readPrevious(){return readEntry(PREVIOUS_KEY)}
 function eraseSlot(i){storage.removeItem(slotKey(i))}
 function entries(){return Array.from({length:SLOT_COUNT},(_,i)=>({slot:i+1,entry:readSlot(i+1)}))}
 function exportEntry(entry){if(!entry||entry.damaged)throw Error('Kein gültiger Spielstand.');return JSON.stringify(envelope(entry.data,entry.name),null,2)}
 function importEntry(raw){
  if(typeof raw!=='string'||raw.length>512000)throw Error('Datei zu groß oder ungültig.');
  const item=parse(raw);if(!item)throw Error('Keine gültige JSON-Datei.');
  if(item.format==='3D-Food-Tycoon'){if(item.schema!==1)throw Error('Unbekannte Speicherversion.');return envelope(item.data,item.name)}
  return envelope(item,'Importierter Spielstand')
 }
 return {readActive,recover,writeActive,switchActive,writeSlot,readSlot,readPrevious,eraseSlot,entries,exportEntry,importEntry}
}
