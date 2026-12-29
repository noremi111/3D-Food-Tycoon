// Shared economic constants for the player and autonomous snack bars.
export const RULES=Object.freeze({startCash:200,burger:35,ingredients:5,cookSeconds:5,eatSeconds:12,patience:100,queue:4,guests:12,rack:3,table:40,chair:20,plant:30,maxTier:4});
export const arrivalSeconds=decor=>Math.max(3,14-decor*1.6);
export const expandCost=tier=>tier*200;
export const dimensions=tier=>({w:10+(tier-1)*4,d:10+(tier-1)*3});
export const RIVALS=Object.freeze([
 {id:'dock',name:'Burger Dock',x:-38,z:-5,rotation:Math.PI/2,color:0x397d81},
 {id:'express',name:'Red Bun Express',x:38,z:-5,rotation:-Math.PI/2,color:0xb95c42}
]);
export const CROSSINGS=[-24,24];
function initial(def){return {...def,cash:RULES.startCash,tier:1,served:0,tables:0,seats:0,decor:0,stock:0,cook:0,queue:[],waiting:0,eating:[],lost:0,action:0,decision:0,arrivals:0}}
const integer=(n,max=1e9)=>Math.max(0,Math.min(max,Math.floor(Number(n)||0)));
export function createCompetition(saved){
 const rivals=RIVALS.map(def=>{
  const a=initial(def),old=Array.isArray(saved)?saved.find(o=>o.id===def.id):null;
  if(old){for(const k of ['cash','served','tables','seats','decor','lost','arrivals'])a[k]=integer(old[k]);a.tier=Math.max(1,integer(old.tier,RULES.maxTier));a.stock=integer(old.stock,RULES.rack);a.cook=Math.max(0,Math.min(RULES.cookSeconds,Number(old.cook)||0));}
  return a
 });
 const total=a=>a.queue.length+a.waiting+a.eating.length;
 const capacity=a=>Math.min(a.seats,a.tables*4);
 function canEnter(a){return a.queue.length<RULES.queue&&total(a)<RULES.guests}
 function arrive(a){if(!canEnter(a))return false;a.queue.push({patience:RULES.patience,ordered:false});a.arrivals++;return true}
 function buy(a){
  // Independent, conservative spending: buy complete table/seat pairs first,
  // then additional chairs, decor, and only expand if existing space is used.
  const reserve=RULES.ingredients*4,maxTables=2+(a.tier-1)*2,maxSeats=maxTables*2,maxDecor=2+(a.tier-1)*2;
  const buyable=cost=>a.cash-cost>=reserve;
  const seatDemand=a.waiting>0||a.queue.length>0||a.eating.length>=capacity(a);
  if(a.tables===0&&buyable(RULES.table+RULES.chair)){a.cash-=RULES.table+RULES.chair;a.tables++;a.seats++;return}
  if(seatDemand&&a.seats<Math.min(maxSeats,a.tables*4)&&buyable(RULES.chair)){a.cash-=RULES.chair;a.seats++;return}
  if(seatDemand&&a.tables<maxTables&&a.seats>=a.tables*2&&buyable(RULES.table+RULES.chair)){a.cash-=RULES.table+RULES.chair;a.tables++;a.seats++;return}
  if(a.decor<maxDecor&&a.cash>90&&buyable(RULES.plant)){a.cash-=RULES.plant;a.decor++;return}
  if(a.tier<RULES.maxTier&&a.tables>=maxTables&&a.seats>=maxSeats&&a.decor>=maxDecor&&buyable(expandCost(a.tier)+RULES.table+RULES.chair)){a.cash-=expandCost(a.tier);a.tier++}
 }
 function step(a,dt){
  a.decision-=dt;if(a.decision<=0){a.decision=3;buy(a)}
  for(const g of a.queue)g.patience-=dt;
  const old=a.queue.length;a.queue=a.queue.filter(g=>g.patience>0);a.lost+=old-a.queue.length;
  a.eating=a.eating.map(t=>t-dt).filter(t=>t>0);
  while(a.waiting>0&&a.eating.length<capacity(a)){a.waiting--;a.eating.push(RULES.eatSeconds)}
  if(a.cook>0){a.cook=Math.max(0,a.cook-dt);if(a.cook===0)a.stock=Math.min(RULES.rack,a.stock+1)}
  a.action-=dt;if(a.action>0)return;
  // One owner can perform one task at a time: take order, prep, collect/serve.
  const first=a.queue[0];
  if(first&&!first.ordered){first.ordered=true;first.patience=RULES.patience;a.action=.8;return}
  if(first?.ordered&&a.stock>0&&(a.eating.length<capacity(a)||a.waiting<Math.max(2,2*a.tier))){
   a.stock--;a.queue.shift();a.cash+=RULES.burger;a.served++;a.action=1.1;
   if(a.eating.length<capacity(a))a.eating.push(RULES.eatSeconds);else a.waiting++;return
  }
  if(a.cook===0&&a.stock<RULES.rack&&a.cash>=RULES.ingredients&&(a.queue.length>0||a.stock<1)){
   a.cash-=RULES.ingredients;a.cook=RULES.cookSeconds;a.action=1.15
  }
 }
 let elapsed=0;
 function tick(dt){elapsed+=dt;for(const a of rivals)step(a,dt)}
 // A shared city-wide pool, distributed by the same decoration-based appeal formula.
 function choose(player,playerOpen,random=Math.random){
  const pool=[...(playerOpen?[{id:'player',decor:player.decor}]:[]),...rivals.filter(canEnter)];
  const weights=pool.map(a=>1/arrivalSeconds(a.decor)),sum=weights.reduce((a,b)=>a+b,0);if(!sum)return null;
  let v=random()*sum;for(let i=0;i<pool.length;i++){v-=weights[i];if(v<=0)return pool[i].id}
  return pool[pool.length-1].id
 }
 function snapshot(){return rivals.map(({id,cash,tier,served,tables,seats,decor,stock,cook,lost,arrivals})=>({id,cash,tier,served,tables,seats,decor,stock,cook,lost,arrivals}))}
 return {rivals,tick,choose,arrive,canEnter,snapshot}
}
