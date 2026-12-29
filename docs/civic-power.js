import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {localToWorld,worldToLocal,worldBounds} from './land-plots.js?v=13.1';
import {TOWN} from './town-layout.js?v=13.1';
import {dimensions} from './competition.js?v=13.1';
import {maxPurchase,purchaseIngredients} from './supplies.js?v=12';
export const HALL=TOWN.services.hall, GENERATOR=TOWN.generator;
const IDS=['player','dock','express'], COLORS=[0x4ab781,0x5698db,0xd66a50];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,12),ball=new T.SphereGeometry(1,12,8),mats=new Map();
function material(c){if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));return mats.get(c)}
function box(p,x,y,z,w,h,d,c,geo=cube){const m=new T.Mesh(geo,material(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m}
function group(p,x=0,z=0){const g=new T.Group();g.position.set(x,0,z);p.add(g);return g}
function sign(p,text,x,y,z,w,h,color='#30493f'){
 const cn=document.createElement('canvas');cn.width=512;cn.height=128;const c=cn.getContext('2d');c.fillStyle=color;c.fillRect(0,0,512,128);c.fillStyle='#fff4d6';c.textAlign='center';c.textBaseline='middle';c.font='bold 44px system-ui';c.fillText(text,256,64,480);
 const tex=new T.CanvasTexture(cn);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);p.add(m);return m
}
export function createCivicWorld(world,block,record,tag,shops,location){
 const root=group(world),hall=group(root,HALL.x,HALL.z),gen=group(root,GENERATOR.x,GENERATOR.z);hall.rotation.y=HALL.rotation;gen.rotation.y=GENERATOR.rotation;
 const addBlock=(site,x,z,w,d)=>{const b=worldBounds(site,x,z,w,d);block(b.x,b.z,b.w,b.d)};
 function wall(x,z,w,d){box(hall,x,1.8,z,w,3.6,d,0xe5d6b7);addBlock(HALL,x,z,w,d)}
 box(hall,0,.045,0,10,.12,8,0xc0ad89);
 wall(0,-4,10,.28);for(const s of [-1,1]){wall(s*4.86,0,.28,8);wall(s*3.13,4,3.74,.28);box(hall,s*3.1,1.9,4.16,1.65,1.35,.055,0x6a969e);box(hall,s*3.1,2.52,4.20,1.8,.12,.08,0xf2e5c7)}
 box(hall,0,3.12,4,2.6,.96,.28,0xe5d6b7);box(hall,0,3.73,0,10.5,.28,8.5,0x566b62);
 for(const s of [-1,1]){const r=box(hall,s*2.6,4.42,0,5.7,.19,8.8,0x8d4e3e);r.rotation.z=-s*.24}
 box(hall,0,4.99,0,.18,.18,8.9,0x70483b);box(hall,0,.07,5,3.2,.15,2.1,0xc4bfb0);sign(hall,'GEMEINDEHAUS',0,3.22,4.17,4.5,.65);
 record(HALL.x,HALL.z,HALL.w,HALL.d,'hall');
 const mapMount=group(hall,-1.7,-3.65);
 // The wooden game-prop chest has decorative, non-functional future item models.
 const crate=group(hall,3.1,-2.35);box(crate,0,.37,0,1.65,.73,.92,0x8e613b);box(crate,0,.78,0,1.76,.10,1,0x6c5138);
 for(const x of [-.69,.69])box(crate,x,.4,.48,.12,.78,.045,0xbda270);
 for(let i=0;i<3;i++){const m=box(crate,-.55+i*.19,.92,-.10,.077,.31,.077,0xb6483f,cylinder);m.rotation.x=Math.PI/2}
 box(crate,.22,.88,-.08,.38,.04,.11,0xc5cbd0);box(crate,.47,.88,-.08,.15,.07,.12,0x443b32);
 for(const x of [.2,.55]){box(crate,x,.97,.22,.12,.15,.12,0x526d3e,ball);box(crate,x,1.065,.22,.05,.05,.06,0x65746b)}
 sign(crate,'SABOTAGE-KISTE',0,1.34,.50,1.8,.35);crate.traverse(m=>{if(m.isMesh)tag(m,'Sabotage-Kiste · Ausrüstung nehmen','sabotageCrate')});
 addBlock(HALL,3.1,-2.35,1.8,1.1);
 const cratePoint=localToWorld(HALL,3.1,-1.05);
 box(gen,0,.12,0,5.5,.24,3.7,0x9ca49a);box(gen,0,1.12,-.42,4.7,1.8,2.3,0xd3a63e);
 box(gen,0,2.08,-.42,4.9,.18,2.4,0x434d45);
 for(let i=0;i<8;i++)box(gen,-2.19+i*.19,1.25,-1.59,.07,1.15,.04,0x414c46);
 sign(gen,'POWER GENERATOR',0,2.48,1.0,4.2,.55);addBlock(GENERATOR,0,-.42,4.7,2.3);record(GENERATOR.x,GENERATOR.z,GENERATOR.w,GENERATOR.d,'generator');
 const plugs=IDS.map((id,i)=>{
  const x=-1.52+i*1.52, socket=group(gen,x,.81),p=box(socket,0,1.22,0,1.27,.68,.18,0x39463f);
  const led=box(socket,0,1.45,.115,.17,.13,.08,0x67d484);led.material=new T.MeshBasicMaterial({color:0x67d484});
  const jack=box(socket,0,1.10,.16,.32,.23,.15,0x242c2a),plug=box(socket,0,1.10,.31,.28,.19,.24,COLORS[i]);
  const label=sign(socket,id==='player'?'DEIN STROM':shops[i].name,0,1.85,.13,1.35,.28);
  const cableRoot=group(root),strip=group(cableRoot);box(strip,0,.13,0,.62,.18,.24,0xe2e1d7);
  for(const a of [-.2,0,.2])box(strip,a,.23,0,.10,.018,.11,0x343b37);
  const cable=new T.Mesh(new T.BufferGeometry(),new T.MeshLambertMaterial({color:COLORS[i]}));cableRoot.add(cable);cable.raycast=()=>{};
  const row={id,i,x,socket,led,plug,cable,strip,stamp:''};
  return row
 });
 function sync(){
  for(const r of plugs){const a=shops[r.i],site=location(a),d=dimensions(a.tier).d,offset=dimensions(a.tier).w/2-.28,from=localToWorld(site,offset,-d/2+.55);
   r.strip.position.set(from.x,0,from.z);r.strip.rotation.y=site.rotation||0;
   const on=a.powered!==false;
   r.led.material.color.setHex(on?0x67d484:0xff5549);r.plug.position.set(on?0:.32,on?1.10:.75,on?.31:.48);
   const desc=(r.id==='player'?(on?'Dein Strom · verbunden':'Dein Strom · wieder einstecken'):(on?a.name+' · Stecker ziehen':a.name+' · ohne Strom'));
   r.socket.traverse(m=>{if(m.isMesh)tag(m,desc,'powerSocket',r.id)});
   const stamp=[from.x,from.z,on].join(':');if(stamp===r.stamp)continue;r.stamp=stamp;
   const ep=localToWorld(GENERATOR,r.x+r.plug.position.x,.81+r.plug.position.z),end=new T.Vector3(ep.x,r.plug.position.y,ep.z);
   // Surface cable is deliberately stylized; endpoints follow relocations.
   const start=new T.Vector3(from.x,.18,from.z),mid=new T.Vector3(from.x,.065,from.z-1.3);
   const points=[start,mid,new T.Vector3(from.x,.065,-39),new T.Vector3(end.x,.065,-39),new T.Vector3(end.x,.065,end.z+1),end];
   const curve=new T.CurvePath();for(let i=1;i<points.length;i++)if(points[i-1].distanceTo(points[i])>.001)curve.add(new T.LineCurve3(points[i-1],points[i]));
   r.cable.geometry.dispose();r.cable.geometry=new T.TubeGeometry(curve,Math.max(32,Math.ceil(curve.getLength()/1.1)),.045,5,false);
  }
 }
 return {root,mapMount,cratePoint,sync,socketPoint:id=>localToWorld(GENERATOR,plugs.find(r=>r.id===id).x,2.35)}
}
// Grid-based walking, using the same obstacle test as the player. No teleportation.
// Binary priority queue keeps long paths affordable on phones in the larger town.
function route(start,goal,blocked){
 const step=.5,snap=v=>Math.round(v/step),key=(x,z)=>x+','+z;
 const sx=snap(start.x),sz=snap(start.z),gx=snap(goal.x),gz=snap(goal.z),sk=key(sx,sz),gk=key(gx,gz);
 const open=[],cost=new Map([[sk,0]]),parent=new Map(),cache=new Map();
 const rank=(x,z,g)=>g+1.18*(Math.abs(gx-x)+Math.abs(gz-z));
 const better=(a,b)=>a.f<b.f||(a.f===b.f&&a.g>b.g);
 function push(p){let i=open.length;open.push(p);while(i){const j=(i-1)>>1;if(!better(open[i],open[j]))break;[open[i],open[j]]=[open[j],open[i]];i=j}}
 function pop(){const a=open[0],last=open.pop();if(open.length){open[0]=last;let i=0;while(true){let k=i,l=i*2+1,r=l+1;if(l<open.length&&better(open[l],open[k]))k=l;if(r<open.length&&better(open[r],open[k]))k=r;if(k===i)break;[open[i],open[k]]=[open[k],open[i]];i=k}}return a}
 function free(x,z){const k=key(x,z);if(!cache.has(k))cache.set(k,!blocked(x*step,z*step));return cache.get(k)}
 if(!free(gx,gz))return null;
 push({x:sx,z:sz,g:0,f:rank(sx,sz,0)});
 let found=false;
 for(let count=0;open.length&&count<52000;count++){
  const p=pop(),pk=key(p.x,p.z);if(p.g!==cost.get(pk))continue;
  if(pk===gk){found=true;break}
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx,z=p.z+dz,k=key(x,z),g=p.g+1;if(!free(x,z)||!free(p.x+dx*.5,p.z+dz*.5)||g>=(cost.get(k)??Infinity))continue;cost.set(k,g);parent.set(k,p);push({x,z,g,f:rank(x,z,g)})}
 }
 if(!found)return null;const out=[{x:gx*step,z:gz*step}];
 for(let k=gk;k!==sk;){const p=parent.get(k);k=key(p.x,p.z);if(k!==sk)out.push({x:p.x*step,z:p.z*step})}
 out.reverse();out.push(goal);return out
}
export function createPowerGame(shops,civic,location,collision,saved,notify,save,marketPoint=null,allowSabotage=true){
 let kit=!!saved?.kit,globalCooldown=Math.max(0,Math.min(90,Number(saved?.cooldown)||0));
 for(const a of shops){const old=saved?.shops?.[a.id];a.powered=old?.powered!==false;a.grudge={};for(const id of IDS)if(id!==a.id)a.grudge[id]=Math.max(0,Math.min(20,Number(old?.grudge?.[id])||0));a.powerShield=Math.max(0,Math.min(35,Number(old?.shield)||0));a.powerDecision=35+Math.random()*25;a.excursion=null;a.shoppingRetry=0}
 const get=id=>shops.find(a=>a.id===id),player=shops[0];
 function snapshot(){return {kit,cooldown:globalCooldown,shops:Object.fromEntries(shops.map(a=>[a.id,{powered:a.powered,grudge:a.grudge,shield:a.powerShield}]))}}
 function cut(actor,victim){
  if(actor===victim||victim.powered===false||victim.powerShield>0||globalCooldown>0||actor.powered===false)return false;
  victim.powered=false;victim.powerDecision=0;victim.grudge[actor.id]=Math.min(20,(victim.grudge[actor.id]||0)+4);globalCooldown=90;
  if(victim.worker){victim.worker.task=null;victim.worker.phase='idle';victim.worker.route=[]}
  civic.sync();notify(victim===player?actor.name+' hat deinen Strom sabotiert! Gehe zum Generator.':actor.name+' hat '+victim.name+' den Strom abgestellt.',victim===player?'Kein Strom – zum Generator!':actor===player?'Strom getrennt.':null);return true
 }
 function repair(a){if(a.powered!==false)return false;a.powered=true;a.powerShield=35;civic.sync();notify(a===player?'Strom wieder angeschlossen!':a.name+' hat den Strom wiederhergestellt.',a===player?'Strom wieder da.':null);return true}
 function takeKit(){if(kit)return notify('Du hast bereits eine Sabotage-Ausrüstung.');kit=true;save();notify('Ausrüstung genommen. Gehe zum Generator und wähle einen fremden Anschluss.','Ausrüstung erhalten.')}
 function socket(id){const a=get(id);if(!a)return;if(a===player){if(repair(a))save();else notify('Dein Strom ist bereits verbunden.');return}
  if(!kit)return notify('Hole zuerst Ausrüstung im Gemeindehaus.');
  if(player.powered===false)return notify('Stelle zuerst deinen eigenen Strom wieder her.','Erst eigenen Strom herstellen.');
  if(a.powered===false)return notify('Dieser Anschluss ist bereits getrennt.');
  if(globalCooldown>0||a.powerShield>0)return notify('Sabotage-Sperre aktiv. Warte '+Math.ceil(Math.max(globalCooldown,a.powerShield))+' s.');
  if(cut(player,a)){kit=false;save()}
 }
 function moveTo(a,point,label){
  const w=a.worker,site=location(a),from=localToWorld(site,w.x,w.z),p=route(from,point,collision);
  if(!p)return false;a.excursion.path=p;a.excursion.goal=point;a.excursion.label=label;return true
 }
 function begin(a,kind,target){
  const w=a.worker,site=location(a);a.excursion={kind,target,home:localToWorld(site,w.x,w.z),path:[],phase:kind==='repair'?'generator':kind==='shop'?'market':'crate',label:''};
  const ok=moveTo(a,kind==='repair'?civic.socketPoint(a.id):kind==='shop'?marketPoint:civic.cratePoint,kind==='repair'?'Zum Generator · Reparatur':kind==='shop'?'Zum Supermarkt':'Zum Gemeindehaus');
  if(!ok){a.excursion=null;if(kind==='shop')a.shoppingRetry=5;else a.powerDecision=8;return false}w.task=null;w.route=[];w.phase='idle';return true
 }
 function goHome(a){
  const e=a.excursion,w=a.worker,site=location(a);
  e.phase='home';e.label=e.kind==='shop'?'Mit Zutaten zum Imbiss':'Zurück zum Imbiss';e.action=0;e.retry=0;
  // Prefer the previous workstation; use a clear kitchen aisle position if it is blocked.
  const candidates=[e.home,...[[-1.95,-2.15],[0,-2.25],[-1.95,.3],[0,dimensions(a.tier).d/2-.65]].map(([x,z])=>localToWorld(site,x,z))];
  for(const point of candidates){if(!collision(point.x,point.z)&&moveTo(a,point,e.label))return}
  e.path=[];e.retry=3;w.walk=false;
 }
 function resumeRoutine(a){
  const w=a.worker;
  a.excursion=null;w.task=null;w.route=[];w.phase='idle';w.walk=false;w.timer=0;
  // Replan from the current queue and stock instead of reviving an obsolete order.
  a.decision=0;a.powerDecision=45;a.shoppingRetry=0;
 }
 function advance(a,dt){
  const e=a.excursion,w=a.worker,site=location(a);w.time+=dt;if(e.retry>0){e.retry-=dt;if(e.retry<=0)goHome(a);w.walk=false;return}
  const p=e.path[0];if(p){const at=localToWorld(site,w.x,w.z),dx=p.x-at.x,dz=p.z-at.z,len=Math.hypot(dx,dz),step=Math.min(len,dt*3.4);if(len<.035){e.path.shift();return}const q=worldToLocal(site,at.x+dx/len*step,at.z+dz/len*step);w.x=q.x;w.z=q.z;w.angle=Math.atan2(dx,dz)-(site.rotation||0);w.walk=true;return}
  w.walk=false;
  if(e.phase==='home'){resumeRoutine(a);return}
  if(e.phase==='crate'){e.phase='generator';if(!moveTo(a,civic.socketPoint(e.target),'Zum Generator · Sabotage'))goHome(a);return}
  if(!e.action){e.action=1.2;e.label=e.kind==='repair'?'Stecker einstecken':e.kind==='shop'?'Zutaten kaufen':'Stecker ziehen';return}
  e.action-=dt;if(e.action>0)return;
  if(e.kind==='repair'){if(repair(a))save()}else if(e.kind==='shop'){const qty=maxPurchase(a);if(purchaseIngredients(a,qty))save()}else if(cut(a,get(e.target)))save();
  goHome(a)
 }
 function tick(dt){
  globalCooldown=Math.max(0,globalCooldown-dt);
  for(const a of shops)a.powerShield=Math.max(0,a.powerShield-dt);
  for(const a of shops.slice(1)){
   if(a.excursion){advance(a,dt);continue}
   a.powerDecision-=dt;a.shoppingRetry=Math.max(0,a.shoppingRetry-dt);
   if(a.powered===false){if(a.powerDecision<=0){a.powerDecision=5;begin(a,'repair',a.id)}continue}
   if(marketPoint&&!a.worker.task&&!a.relocating&&a.shoppingRetry<=0&&a.ingredients===0&&a.stock===0&&a.cook===0&&maxPurchase(a)>0){begin(a,'shop',null);continue}
   if(!allowSabotage||a.powerDecision>0)continue;
   a.powerDecision=28+Math.random()*25;if(globalCooldown>0||a.relocating||a.worker.task||shops.slice(1).some(b=>b.excursion?.kind==='sabotage'))continue;
   const candidates=shops.filter(b=>b!==a&&b.powered!==false&&b.powerShield<=0&&!b.excursion);
   if(!candidates.length)continue;
   const angry=candidates.some(b=>a.grudge[b.id]>0);if(Math.random()>(angry ? .85 : .06))continue;
   const weights=candidates.map(b=>1+8*a.grudge[b.id]),sum=weights.reduce((x,y)=>x+y,0);let r=Math.random()*sum;let target=candidates[candidates.length-1];for(let i=0;i<weights.length;i++){r-=weights[i];if(r<=0){target=candidates[i];break}}
   begin(a,'sabotage',target.id)
  }
 }
 return {tick,snapshot,takeKit,socket,hasKit:()=>kit}
}
