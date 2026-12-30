// Shared business progression. Days are five minutes of active play, not wall time.
export const DAY_SECONDS=300,OPERATING_RESERVE=20;
const number=(v,max=1e12)=>Number.isFinite(v)?Math.max(0,Math.min(max,v)):0;
const integer=(v,max=1e9)=>Math.floor(number(v,max));
const blank=(tier=0)=>({sold:0,revenue:0,supplies:0,investment:0,lost:0,target:[4,8,12,16,20][Math.min(4,Math.max(0,Math.floor(tier)))]||4});
function counters(v,tier=0){const c=blank(tier);for(const k of ['sold','revenue','supplies','investment','lost'])c[k]=integer(v?.[k]);c.target=Math.max(1,integer(v?.target,100)||c.target);return c}
export function normalizeLoop(v,tier=0){
 return {day:Math.max(1,integer(v?.day)||1),elapsed:number(v?.elapsed,DAY_SECONDS-.001),open:v?.open!==false,today:counters(v?.today,tier),history:Array.isArray(v?.history)?v.history.slice(0,7).map(x=>({...counters(x),day:Math.max(1,integer(x?.day)||1)})):[]}
}
export function createLoop(saved,tier=0){
 const data=normalizeLoop(saved,tier);
 function record(kind,value=1){
  if(kind==='sale'){data.today.sold++;data.today.revenue+=integer(value)}
  else if(['supplies','investment','lost'].includes(kind))data.today[kind]+=integer(value)
 }
 function tick(dt,tier){
  data.elapsed+=number(dt,DAY_SECONDS);
  if(data.elapsed<DAY_SECONDS)return false;
  data.history.unshift({...data.today,day:data.day});data.history.length=Math.min(7,data.history.length);
  data.elapsed-=DAY_SECONDS;data.day++;data.today=blank(tier);return true
 }
 return {data,record,tick,setOpen:v=>data.open=!!v,snapshot:()=>normalizeLoop(data,tier)}
}
export function availableFood(shop,rack=0){return (shop.ingredients||0)+(shop.cook>0?1:0)+(shop.ready?1:0)+(shop.held?1:0)+rack}
export const canAccept=(shop,rack,open)=>open&&shop.powered!==false&&availableFood(shop,rack)>0;
export const canInvest=(cash,cost)=>cash>=cost+OPERATING_RESERVE;
export function nextGoal(shop,{owned=false,tables=0,seats=0,decor=0,rack=0,landPrice=300,buildPrice=500,expandPrice=0,open=true}={}){
 const goal=(text,dest=null,progress=null,max=null)=>({text,dest,progress,max});
 if(shop.powered===false)return goal('Strom wieder anschließen','generator');
 if(availableFood(shop,rack)===0)return goal('Zutaten im Grocery Store kaufen','market');
 if(!open)return goal('Verkauf öffnen','home');
 if(shop.tier===0){
  if(shop.served<4)return goal('Erste 4 Burger verkaufen','home',shop.served,4);
  if(!owned)return shop.cash>=landPrice+OPERATING_RESERVE?goal('Grundstück kaufen','plot'):goal('Für Grundstück sparen','home',shop.cash,landPrice+OPERATING_RESERVE);
  return shop.cash>=buildPrice+OPERATING_RESERVE?goal('Roadside Diner bauen','plot'):goal('Für Dinerbau sparen','home',shop.cash,buildPrice+OPERATING_RESERVE);
 }
 if(tables<1)return goal('Einen Tisch bauen','home');
 if(seats<2)return goal('Zwei passende Sitzplätze bauen','home',seats,2);
 if(decor<1)return goal('Diner dekorieren','home',decor,1);
 const desired=2+(shop.tier-1)*2;
 if(tables<desired)return goal('Mehr Tische einrichten','home',tables,desired);
 if(seats<desired*2)return goal('Sitzplätze ausbauen','home',seats,desired*2);
 if(shop.tier<4)return shop.cash>=expandPrice+OPERATING_RESERVE?goal('Diner erweitern','home'):goal('Für nächsten Ausbau sparen','home',shop.cash,expandPrice+OPERATING_RESERVE);
 if(shop.reputation<85)return goal('Ansehen auf 85 steigern','home',Math.round(shop.reputation),85);
 return goal('Grand Diner erfolgreich betreiben','home')
}
export function totals(c){return {cashflow:c.revenue-c.supplies-c.investment,margin:c.revenue-c.sold*5}}
