// Seeded town planner: streets, plots, public services, homes and clear entrances
// are generated from the same spatial plan. Only the seed is persisted.
export const TOWN_VERSION=1;
export function seeded(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
export function shuffle(items,rng){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function aabb(site,lx=0,lz=0,w=site.frontWidth,d=site.frontDepth){
 const c=Math.round(Math.cos(site.rotation||0)),s=Math.round(Math.sin(site.rotation||0));
 return {x:site.x+c*lx+s*lz,z:site.z-s*lx+c*lz,w:Math.abs(c)*w+Math.abs(s)*d,d:Math.abs(s)*w+Math.abs(c)*d}
}
export const intersects=(a,b,margin=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+margin&&Math.abs(a.z-b.z)<(a.d+b.d)/2+margin;
function property(id,kind,x,z,w,d,rotation,street){return {id,kind,x,z,rotation,street,frontWidth:w,frontDepth:d,...aabb({x,z,rotation},0,0,w,d)}}
export function entranceZone(site){return aabb(site,0,site.frontDepth/2+.5,4.4,6)}
export function generateTown(seed){
 const rng=seeded(seed),half=108,roadHalf=115,mainZ=Math.floor(rng()*11)-4;
 const crossings=[-36+Math.floor(rng()*5)-2,36+Math.floor(rng()*5)-2],minZ=-49,maxZ=49;
 const intervals=[[-101,crossings[0]-7],[crossings[0]+7,crossings[1]-7],[crossings[1]+7,101]];
 const slots=shuffle(Array.from({length:6},(_,i)=>i),rng),lotIds=shuffle(['p1','p2','p3','p4','p5','p6'],rng);
 const starts=shuffle(['player','dock','express'],rng);
 const services=shuffle([{id:'hall',w:10,d:8},{id:'market',w:6.75,d:5.7},{id:'bank',w:9,d:7.6},{id:'rental',w:9,d:7.6},{id:'cinema',w:9,d:7.6}],rng);
 const extra=Array.from({length:6},()=>[]);
 for(let i=0;i<3;i++)extra[slots[i]].push({id:starts[i],kind:'start',w:22,d:19});
 for(let i=0;i<5;i++){const slot=slots[3+Math.floor(i/2)];extra[slot].push({...services[i],kind:'service'})}
 // The unused service slot receives an additional roadside home.
 extra[slots[5]].push({id:'home-main',kind:'home',w:7.6,d:7.5});
 const sites=[];
 for(let i=0;i<6;i++){
  const side=i<3?-1:1,rotation=side<0?0:Math.PI,[lo,hi]=intervals[i%3];
  const items=shuffle([{id:lotIds[i],kind:'plot',w:22,d:19},...extra[i]],rng);
  const used=items.reduce((n,a)=>n+a.w,0)+3*(items.length-1),spare=hi-lo-used;
  if(spare<0)throw Error('Town block too small');
  let x=lo+spare*(.22+.56*rng());
  for(const a of items){
   const z=mainZ+side*(6.8+a.d/2);sites.push(property(a.id,a.kind,x+a.w/2,z,a.w,a.d,rotation,'Hauptstraße'));x+=a.w+3
  }
 }
 const genCross=crossings[rng()<.5?0:1],genSide=rng()<.5?-1:1,genX=genCross+genSide*8.45,generator=property('generator','utility',genX,-43,6,5,genSide<0?Math.PI/2:-Math.PI/2,'Nebenstraße');
 const occupied=[...sites,generator];
 const roadBoxes=[{x:0,z:mainZ,w:roadHalf*2,d:7.5},...crossings.map(x=>({x,z:(minZ+maxZ)/2,w:7.5,d:maxZ-minZ}))];
 let homeId=0;
 for(const [j,cross] of crossings.entries())for(const side of [-1,1]){
  const offset=rng()*3;
  for(let z=minZ+5+offset;z<=maxZ-5;z+=10.5){
   const h=property('home-'+homeId++,'home',cross+side*(5.95+3.75),z,7.6,7.5,side<0?Math.PI/2:-Math.PI/2,j?'Oststraße':'Weststraße');
   if(Math.abs(z-mainZ)<10.8||occupied.some(b=>intersects(h,b,1.4)||intersects(h,entranceZone(b),.4)||intersects(entranceZone(h),b,.4))||roadBoxes.some(b=>intersects(h,b,.3)))continue;
   sites.push(h);occupied.push(h);
  }
 }
 const zones=[...sites,generator].map(entranceZone);
 const access=[...zones,...sites.map(a=>aabb(a)),generator];
 const walkBoxes=[{x:0,z:mainZ,w:roadHalf*2,d:13.6},...crossings.map(x=>({x,z:(minZ+maxZ)/2,w:11.9,d:maxZ-minZ}))];
 const trees=[],streetObjects=[];
 function free(x,z,w,d,extra=.15){const b={x,z,w,d};return ![...access,...walkBoxes,...trees,...streetObjects].some(a=>intersects(a,b,extra))}
 // Trees and street furniture sit on the outer verge, never in the walking
 // corridor or a property frontage. Test canopy radius, not just the trunk.
 function decor(x,z,rotation){
  if(free(x,z,3.8,3.8,.25)){trees.push({x,z,w:3.8,d:3.8,rotation,variant:Math.floor(rng()*4)});return}
  if(free(x,z,2.1,2.1,.2)&&rng()<.85)streetObjects.push({x,z,w:2.1,d:2.1,rotation,variant:Math.floor(rng()*6)})
 }
 for(const s of [-1,1])for(let x=-99+rng()*4;x<99;x+=4.5+rng()*2.2){
  if(crossings.some(c=>Math.abs(x-c)<7))continue;decor(x,mainZ+s*9.15,s<0?0:Math.PI)
 }
 for(const c of crossings)for(const s of [-1,1])for(let z=-44+rng()*2;z<44;z+=5+rng()*2){
  if(Math.abs(z-mainZ)<8)continue;decor(c+s*8.3,z,s<0?Math.PI/2:-Math.PI/2)
 }
 // Additional safe planting in the green belt, kept clear of every doorway.
 for(let i=0;i<80;i++){const x=-98+rng()*196,z=-47+rng()*94;if(Math.abs(z-mainZ)>10&&free(x,z,3.8,3.8,.3)&&!crossings.some(c=>Math.abs(x-c)<7.8))trees.push({x,z,w:3.8,d:3.8,variant:Math.floor(rng()*4)})}
 return {seed:seed>>>0,half,roadHalf,mainZ,crossings,minZ,maxZ,sites,plots:sites.filter(s=>s.kind==='plot').sort((a,b)=>a.id.localeCompare(b.id)),starts:Object.fromEntries(sites.filter(s=>s.kind==='start').map(s=>[s.id,s])),services:Object.fromEntries(sites.filter(s=>s.kind==='service').map(s=>[s.id,s])),homes:sites.filter(s=>s.kind==='home'),generator,zones,roadBoxes,trees,streetObjects}
}
// All 2^32 unsigned integer seeds are valid, including zero.
export const GAME_VERSION='0.13.1',MAX_SEED=4294967295;
export function parseSeed(value){
 const str=String(value??'').trim();
 if(!/^\d{1,10}$/.test(str))return null;
 const n=Number(str);return Number.isSafeInteger(n)&&n>=0&&n<=MAX_SEED?n:null
}
export function randomSeed(exclude=null){
 let n;
 try{n=globalThis.crypto.getRandomValues(new Uint32Array(1))[0]}catch(e){n=Math.floor(Math.random()*4294967296)>>>0}
 return n===exclude?(n+1)>>>0:n
}
export function resolveSeed(save,requested,random=randomSeed){
 const saved=parseSeed(save?.townSeed);
 if(saved!==null)return saved;
 if(save?.v===1)return 12671991;
 const chosen=parseSeed(requested);return chosen!==null?chosen:random()
}
function selectSeed(){
 let save=null,requested=null;
 try{save=JSON.parse(globalThis.localStorage?.getItem('food-tycoon-browser-v1')||'null')}catch(e){}
 try{requested=new URLSearchParams(globalThis.location?.search||'').get('seed')}catch(e){}
 return resolveSeed(save,requested)
}
export const TOWN=generateTown(selectSeed());
