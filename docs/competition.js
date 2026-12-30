import {TOWN} from './town-layout.js?v=13.1';
import {STAND,PLOTS,LAND_PRICE,BUILD_PRICE,createLand,standEatingSpots,sidewalkPoint} from './land-plots.js?v=13.1';
import {INGREDIENT_PRICE,restoreIngredients,takeIngredients,maxPurchase} from './supplies.js?v=12';
// Shared economic rules and deterministic local-coordinate rival activity.
export const RULES=Object.freeze({startCash:200,burger:35,ingredients:INGREDIENT_PRICE,cookSeconds:5,eatSeconds:12,patience:100,queue:4,guests:12,rack:3,table:40,chair:20,plant:30,maxTier:4,startReputation:50});
export const arrivalSeconds=decor=>Math.max(3,14-decor*1.6);
export const expandCost=tier=>tier*200;
export const dimensions=tier=>tier===0?{w:STAND.w,d:STAND.d}:({w:10+(tier-1)*4,d:10+(tier-1)*3});
export const RIVALS=Object.freeze([{...TOWN.starts.dock,id:'dock',name:'Harbor Diner',owner:'Mika',color:0x397d81},{...TOWN.starts.express,id:'express',name:'Red Rocket Diner',owner:'Alex',color:0xb95c42}]);
export const CROSSINGS=TOWN.crossings;
export const reputation=v=>Math.max(0,Math.min(100,Number.isFinite(v)?v:RULES.startReputation));
export function review(shop,kind,wait=0){const delta=kind==='lost'?-2.5:Math.max(-1.5,1.1-wait*.026);shop.reputation=reputation(reputation(shop.reputation)+delta);return delta}
export const appeal=shop=>(.30+1.4*reputation(shop.reputation)/100)/arrivalSeconds(shop.decor||0);
export const tablePosition=i=>({x:(i%2?1:-1)*(2.5+Math.floor(i/4)*2.1),z:1.3+Math.floor(i/2)%2*2});
export function seatPosition(i){const t=tablePosition(Math.floor(i/2));return {x:t.x,z:t.z+(i%2?-.80:.80),angle:i%2?0:Math.PI,table:t}}
export const plantPosition=(i,tier)=>({x:(i%2?1:-1)*(dimensions(tier).w/2-.55),z:-dimensions(tier).d/2+1+Math.floor(i/2)*1.5});
export const grillPosition=tier=>tier===0?STAND.grill:({x:-2.25,z:-dimensions(tier).d/2+.70});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(x,z)=>({x,z});
function initial(def){return {...def,cash:RULES.startCash,tier:0,plotId:null,relocating:false,served:0,tables:0,seats:0,decor:0,ingredients:0,stock:0,cook:0,queue:[],waiting:0,eating:[],lost:0,arrivals:0,reputation:RULES.startReputation,customers:[],serial:0,worker:{x:0,z:-2.25,angle:0,walk:false,task:null,phase:'idle',time:0},decision:0}}
const integer=(n,max=1e9)=>Math.max(0,Math.min(max,Math.floor(Number(n)||0)));
function move(o,target,dt,speed){const dx=target.x-o.x,dz=target.z-o.z,l=Math.hypot(dx,dz);if(l<.045){o.x=target.x;o.z=target.z;o.walk=false;return true}o.angle=Math.atan2(dx,dz);const d=Math.min(l,dt*speed);o.x+=dx/l*d;o.z+=dz/l*d;o.walk=true;return false}
function follow(o,dt,speed){if(!o.route?.length){o.walk=false;return true}if(move(o,o.route[0],dt,speed))o.route.shift();return !o.route.length}
export function createCompetition(saved,land=createLand(null)){
 const rivals=RIVALS.map(def=>{const a=initial(def),old=Array.isArray(saved)?saved.find(o=>o.id===def.id):null;
 if(old){for(const k of ['cash','served','tables','seats','decor','lost','arrivals'])a[k]=integer(old[k]);a.tier=integer(old.tier,RULES.maxTier);a.ingredients=restoreIngredients(old.ingredients,a.tier);a.stock=integer(old.stock,RULES.rack);a.cook=Math.max(0,Math.min(RULES.cookSeconds,Number(old.cook)||0));a.reputation=reputation(old.reputation);const p=land.owned(a.id);if(p){a.plotId=p.id;if(a.tier>0){a.x=p.x;a.z=p.z;a.rotation=p.rotation}}}
 return a});
 const capacity=a=>Math.min(a.seats,a.tables*2);
 const total=a=>a.customers.filter(g=>g.stage!=='leave').length;
 function canEnter(a){return a.powered!==false&&!a.excursion&&!a.relocating&&(a.ingredients>0||a.stock>0||a.cook>0)&&a.queue.length<Math.min(RULES.queue,a.ingredients+a.stock+(a.cook>0?1:0))&&total(a)<RULES.guests}
 function arrive(a){if(!canEnter(a))return false;
 const d=dimensions(a.tier).d,g={id:++a.serial,x:0,z:a.tier>0&&land.owned(a.id)?sidewalkPoint(land.owned(a.id)):sidewalkPoint(TOWN.starts[a.id]),angle:Math.PI,stage:'queue',ordered:false,patience:RULES.patience,wait:0,paid:false,walk:true,entered:false,seat:-1,time:0,sale:0,route:[],mood:'neutral'};
 a.customers.push(g);a.queue.push(g);a.arrivals++;return true}
 const queueSlot=i=>point(0,-.18+i*.95);
 function updateCounts(a){a.waiting=a.customers.filter(g=>g.stage==='waiting'||g.stage==='walkWait').length;a.eating=a.customers.filter(g=>g.stage==='eat'||g.stage==='sit'||g.stage==='walkSeat'||g.stage==='stand').map(g=>g.timer||0)}
 function freeSeat(a){for(let i=0;i<capacity(a);i++)if(!a.customers.some(g=>g.seat===i))return i;return -1}
 function assignSeat(a,g,seat){
  const p=seatPosition(seat),d=dimensions(a.tier).d;g.seat=seat;g.stage='walkSeat';g.waitSpot=null;g.route=[point(0,Math.max(.5,Math.min(d/2-.5,p.z))),point(p.x,p.z)];g.timer=0
 }
 function standSpot(a,g){return standEatingSpots().find(p=>!a.customers.some(o=>o!==g&&o.waitSpot&&dist(o.waitSpot,p)<.65))||null}
 function waitSpot(a,g){const {w,d}=dimensions(a.tier),spots=[];for(let z=.8;z<d/2-.55;z+=1.15)for(const x of [-w/2+.7,w/2-.7,-1.25,1.25]){const p=point(x,z);if(a.customers.some(o=>o!==g&&((o.waitSpot&&dist(o.waitSpot,p)<1.02)||dist(o,p)<.65)))continue;if(Array.from({length:a.tables},(_,i)=>tablePosition(i)).some(t=>dist(t,p)<.88))continue;if(Array.from({length:a.seats},(_,i)=>seatPosition(i)).some(t=>dist(t,p)<.68))continue;spots.push(p)}spots.sort((x,y)=>dist(g,x)-dist(g,y));return spots[0]||null}
 function leave(a,g){g.stage='leave';g.seat=-1;g.waitSpot=null;g.route=[point(0,Math.max(.5,g.z)),point(0,a.tier>0&&land.owned(a.id)?sidewalkPoint(land.owned(a.id)):sidewalkPoint(TOWN.starts[a.id]))];g.timer=0}
 function updateGuests(a,dt){
  const front=dimensions(a.tier).d/2;
  for(const g of a.customers){g.time+=dt;g.sale=Math.max(0,g.sale-dt);
   if(g.stage==='queue'){g.wait+=dt;g.patience-=dt;if(g.patience<=0){a.queue.splice(a.queue.indexOf(g),1);a.lost++;review(a,'lost');g.mood='upset';leave(a,g);continue}
    const q=queueSlot(a.queue.indexOf(g)),p=g.entered?q:point(0,front-.35);const prior=a.queue[a.queue.indexOf(g)-1];
    if(prior&&dist(prior,g)<.76&&prior.z<g.z)g.walk=false;else if(move(g,p,dt,1.35)){g.entered=true;g.angle=Math.PI}
   }else if(g.stage==='walkSeat'||g.stage==='walkWait'||g.stage==='walkStand'||g.stage==='leave'){
    if(g.stage==='walkWait')g.wait+=dt;
    if(follow(g,dt,1.35)){if(g.stage==='leave')g.stage='gone';else if(g.stage==='walkWait')g.stage='waiting';else if(g.stage==='walkStand'){g.stage='eatStand';g.timer=0;g.walk=false}else{g.stage='sit';g.timer=0}}
   }else if(g.stage==='waiting'){g.wait+=dt;g.walk=false;if(g.wait>=90){g.stage='eatStand';g.timer=0}}
   else if(g.stage==='sit'){g.timer+=dt;g.angle=seatPosition(g.seat).angle;if(g.timer>=.8){g.stage='eat';g.timer=0}}
   else if(g.stage==='eatStand'){g.timer+=dt;if(g.timer>=RULES.eatSeconds){review(a,'meal',g.wait);leave(a,g)}}
   else if(g.stage==='eat'){g.timer+=dt;if(g.timer>=RULES.eatSeconds){review(a,'meal',g.wait);g.stage='stand';g.timer=0}}
   else if(g.stage==='stand'){g.timer+=dt;if(g.timer>=.8)leave(a,g)}
  }
  a.customers=a.customers.filter(g=>g.stage!=='gone');
  for(const g of a.customers.filter(g=>g.stage==='waiting'||g.stage==='walkWait')){const seat=freeSeat(a);if(seat<0)break;assignSeat(a,g,seat)}
  updateCounts(a)
 }
 function buyPlan(a){
  if(a.tier===0)return null;
  const reserve=RULES.ingredients*4,maxTables=2+(a.tier-1)*2,maxSeats=maxTables*2,maxDecor=2+(a.tier-1)*2,buyable=c=>a.cash-c>=reserve;
  const demand=a.waiting>0||a.queue.length>0||a.eating.length>=capacity(a);
  if(a.tables===0&&buyable(RULES.table+RULES.chair))return {kind:'table',cost:RULES.table,pos:tablePosition(a.tables)};
  if(a.seats<a.tables*2&&a.seats<maxSeats&&buyable(RULES.chair)&&(demand||a.seats<a.tables))return {kind:'chair',cost:RULES.chair,pos:seatPosition(a.seats)};
  if(demand&&a.tables<maxTables&&a.seats>=a.tables*2&&buyable(RULES.table+RULES.chair))return {kind:'table',cost:RULES.table,pos:tablePosition(a.tables)};
  if(a.decor<maxDecor&&a.cash>90&&buyable(RULES.plant))return {kind:'plant',cost:RULES.plant,pos:plantPosition(a.decor,a.tier)};
  if(a.tier<RULES.maxTier&&a.tables>=maxTables&&a.seats>=maxSeats&&a.decor>=maxDecor&&buyable(expandCost(a.tier)+RULES.table+RULES.chair))return {kind:'expand',cost:expandCost(a.tier),pos:point(0,2)};
  return null
 }
 const counter=point(0,-2.14);
 function task(a,kind,target,duration,extra={}){
  const w=a.worker;w.task={kind,target,duration,...extra};w.phase='walk';w.timer=0;
  // Walk around the end of the service counter, not through its top.
  const route=[];if(w.z<-.8&&target.z>-.8)route.push(point(-1.95,-2.15),point(-1.95,.3));else if(w.z>-.8&&target.z<-.8)route.push(point(-1.95,.3),point(-1.95,-2.15));
  route.push(target);w.route=route;
 }
 function finish(a,t){
  const g=a.queue[0];
  if(t.kind==='order'&&g?.id===t.guest){g.ordered=true;g.patience=RULES.patience;g.mood='happy'}
  if(t.kind==='grill'&&a.cook===0&&a.stock<RULES.rack&&takeIngredients(a)){a.cook=RULES.cookSeconds}
  if(t.kind==='serve'&&g?.id===t.guest&&g.ordered&&a.stock>0){
   const seat=a.tier===0?-1:freeSeat(a),wait=a.tier===0?standSpot(a,g):seat<0?waitSpot(a,g):null;
   if(seat>=0||wait){a.stock--;a.queue.shift();a.cash+=RULES.burger;a.served++;g.paid=true;g.sale=2.2;g.mood='happy';
    if(seat>=0)assignSeat(a,g,seat);else{g.waitSpot=wait;g.stage=a.tier===0||capacity(a)===0?'walkStand':'walkWait';g.route=[point(0,wait.z),wait]}}
  }
  if(t.kind==='build'&&a.cash>=t.plan.cost){a.cash-=t.plan.cost;const k=t.plan.kind;if(k==='table')a.tables++;else if(k==='chair')a.seats++;else if(k==='plant')a.decor++;else a.tier++}
 }
 function step(a,dt){
  updateGuests(a,dt);
  // Restored power lets an interrupted burger finish even while the owner walks home.
  if(a.powered===false)return;
  if(a.excursion){if(a.cook>0){a.cook=Math.max(0,a.cook-dt);if(a.cook===0)a.stock=Math.min(RULES.rack,a.stock+1)}return;}
  if(a.tier===0&&!land.owned(a.id)&&a.cash>=LAND_PRICE+20){const free=PLOTS.filter(p=>!land.owner(p)).sort((p,q)=>dist(a,p)-dist(a,q))[0];if(free)land.buy(free.id,a)}
  if(a.tier===0&&land.owned(a.id)&&a.cash>=BUILD_PRICE+20)a.relocating=true;
  if(a.relocating&&a.customers.length===0&&!a.worker.task){const p=land.build(a);if(p){a.x=p.x;a.z=p.z;a.rotation=p.rotation;a.worker.x=0;a.worker.z=-2.25;a.relocating=false;a.decision=0}}
  if(a.cook>0){a.cook=Math.max(0,a.cook-dt);if(a.cook===0)a.stock=Math.min(RULES.rack,a.stock+1)}
  const w=a.worker;w.time+=dt;a.decision-=dt;
  if(w.task){if(w.phase==='walk'){if(follow(w,dt,2.1)){w.phase='work';w.timer=0;w.walk=false;w.angle=w.task.kind==='order'||w.task.kind==='serve'?0:w.task.kind==='grill'?Math.PI:w.angle}}
   else{w.timer+=dt;if(w.timer>=w.task.duration){finish(a,w.task);w.task=null;w.phase='idle';w.walk=false}}return}
  const g=a.queue[0],atFront=g&&g.entered&&dist(g,queueSlot(0))<.25;
  if(atFront&&!g.ordered){task(a,'order',counter,.85,{guest:g.id});return}
  if(atFront&&g.ordered&&a.stock>0&&(a.tier===0?standSpot(a,g):freeSeat(a)>=0||waitSpot(a,g))){task(a,'serve',counter,1.1,{guest:g.id});return}
  if(a.ingredients===0&&a.stock===0&&a.cook===0&&maxPurchase(a)>0&&!a.relocating)return; // Wait for the shared shopping trip controller.
  if(a.cook===0&&a.stock<RULES.rack&&a.ingredients>0&&(a.queue.length||(!a.relocating&&a.stock<1))){const p=grillPosition(a.tier);task(a,'grill',point(p.x,p.z+(a.tier===0?.55:.85)),1.0);return}
  if(a.decision<=0){a.decision=3;const plan=buyPlan(a);if(plan){task(a,'build',point(plan.pos.x,plan.pos.z+.55),1.1,{plan});return}}
 }
 function tick(dt){for(const a of rivals)step(a,dt)}
 function choose(player,playerOpen,random=Math.random){
  const pool=[...(playerOpen?[{id:'player',decor:player.decor,reputation:player.reputation}]:[]),...rivals.filter(canEnter)],weights=pool.map(appeal),sum=weights.reduce((a,b)=>a+b,0);if(!sum)return null;
  let v=random()*sum;for(let i=0;i<pool.length;i++){v-=weights[i];if(v<=0)return pool[i].id}return pool[pool.length-1].id
 }
 function interval(player){const avg=(reputation(player.reputation)+rivals.reduce((s,a)=>s+a.reputation,0))/3;return (14/3)/(.55+.9*avg/100)}
 function snapshot(){return rivals.map(({id,cash,tier,served,tables,seats,decor,ingredients,stock,cook,lost,arrivals,reputation,plotId})=>({id,cash,tier,served,tables,seats,decor,ingredients,stock,cook,lost,arrivals,reputation,plotId}))}
 return {rivals,tick,choose,arrive,canEnter,snapshot,interval,land}
}
