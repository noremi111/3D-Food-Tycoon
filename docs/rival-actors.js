import {TOWN} from './town-layout.js?v=13.1';
import {npcName,attachName,updateName,disposeName} from './npc-names.js?v=15';
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {makeGuest,poseGuest,makeBurger} from './guest-model.js?v=15';
import {RULES,dimensions,seatPosition,grillPosition,plantPosition} from './competition.js?v=13.1';
import {mat} from './visual-style.js?v=15';
const cube=new T.BoxGeometry(1,1,1);
const ball=new T.SphereGeometry(1,8,6);
function part(p,x,y,z,w,h,d,c,geo=cube){const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m}
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
const textures=new Map();
function badgeTexture(text,type){
 const key=type+text;if(textures.has(key))return textures.get(key);
 const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');
 ctx.fillStyle=type==='money'?'#216741':'#243b38';ctx.beginPath();ctx.roundRect(5,9,502,110,24);ctx.fill();
 ctx.strokeStyle=type==='money'?'#c5ed97':'#efd9a5';ctx.lineWidth=4;ctx.stroke();
 if(type==='money'){ctx.fillStyle='#b9e8a7';ctx.fillRect(23,36,86,56);ctx.strokeStyle='#38784d';ctx.lineWidth=3;ctx.strokeRect(29,42,74,44);ctx.fillStyle='#38784d';ctx.font='bold 31px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('€',66,64)}
 ctx.fillStyle='#fff7e6';ctx.font=type==='money'?'bold 47px system-ui':'bold 35px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,type==='money'?300:256,64,type==='money'?370:465);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;textures.set(key,tex);return tex
}
function sprite(p,text,type='task'){
 const s=new T.Sprite(new T.SpriteMaterial({map:badgeTexture(text,type),transparent:true,depthTest:true,depthWrite:false}));s.scale.set(type==='money'?1.25:1.75,type==='money'?.31:.44,1);s.position.set(0,2.1,0);p.add(s);return s
}
export function saleEffect(p){const s=sprite(p,'+'+RULES.burger+' €','money');s.visible=false;return s}
export function updateSale(s,t){s.visible=t>0;if(t>0){s.position.y=2.40+(2.2-t)*.25;s.material.opacity=Math.min(1,t/.35)}}
const taskLabel={order:'Bestellung aufnehmen',serve:'Burger ausgeben',grill:'Burger vorbereiten',build:'Möbel platzieren'};
const buildLabel={table:'Tisch platzieren',chair:'Stuhl platzieren',plant:'Deko platzieren',expand:'Restaurant ausbauen'};
function operator(parent,a,index){
 const rig=makeGuest(40+index,true);parent.add(rig.root);
 // Signature apron and chef's cap distinguish the owner from ordinary guests.
 const torso=rig.torso;
 part(torso,0,.15,.145,.32,.38,.025,a.color);
 part(torso,0,-.045,.148,.35,.15,.035,a.color);
 part(torso,0,.40,.12,.17,.13,.025,0xf6e6c8);part(torso,0,.35,.17,.18,.052,.025,0xa53d37);
 part(rig.head,0,.42,-.01,.22,.07,.19,0xf5ebd7,ball);
 part(rig.head,0,.49,-.01,.16,.075,.17,0xf5ebd7,ball);part(rig.head,0,.45,.12,.19,.035,.075,a.color);
 const nameTag=attachName(rig,a.owner,true);const sign=sprite(rig.root,a.owner+' · Inhaber');sign.position.y=2.64;sign.visible=false;
 const meal=makeBurger(rig.arms[0].fore);meal.plate.position.set(0,-.245,.04);meal.plate.scale.setScalar(.80);meal.plate.rotation.x=1.52;
 meal.plate.children[0].visible=false;meal.plate.visible=false;
 const tool=group(rig.arms[0].fore,0,-.24,.03);part(tool,0,0,0,.032,.17,.035,0x765741);part(tool,0,-.115,0,.09,.08,.025,0xb6c1be);tool.visible=false;
 return {rig,nameTag,sign,meal,tool,last:''}
}
function visitor(parent,id,name){
 const rig=makeGuest(id+60);parent.add(rig.root);const nameTag=attachName(rig,name),cash=saleEffect(rig.root);
 const handFood=makeBurger(rig.arms[0].fore);handFood.plate.position.set(0,-.245,.04);handFood.plate.scale.setScalar(.76);handFood.plate.rotation.x=1.52;handFood.plate.visible=false;
 return {rig,nameTag,cash,handFood,meal:null}
}
function destroyVisitor(v){disposeName(v.nameTag);v.rig.root.removeFromParent();v.cash.material.dispose();if(v.meal)v.meal.plate.removeFromParent()}
export function createRivalActors(scene,rivals){
 const shops=rivals.map((a,i)=>{const root=group(scene,a.x,0,a.z);root.rotation.y=a.rotation;
  const owner=operator(root,a,i);const grill=group(root);const food=makeBurger(grill);food.plate.scale.setScalar(.94);const clock=sprite(grill,'Grill');clock.position.set(0,.65,0);clock.scale.set(.85,.21,1);
  return {a,root,owner,visitors:new Map(),grill,food,clock,lastClock:''}
 });
 function tick(dt,px,pz,debug=false){
  for(const s of shops){
   const {a,root,owner}=s,w=a.worker,t=w.task,working=w.phase==='work',visible=!!a.excursion||Math.hypot(a.x-px,a.z-pz)<43;
   root.position.set(a.x,0,a.z);root.rotation.y=a.rotation;root.visible=visible;
   // Allocate visual actors only for actual simulation customers. No duplicated economic events.
   const ids=new Set(a.customers.map(g=>g.id));
   for(const [id,v] of s.visitors)if(!ids.has(id)){destroyVisitor(v);s.visitors.delete(id)}
   if(!visible)continue;
   owner.rig.root.position.set(w.x,.12,w.z);owner.rig.root.rotation.y=w.angle;
   const carry=t?.kind==='serve'?1:0;poseGuest(owner.rig,{time:w.time,walk:w.walk?1:0,carry,mood:'happy'});
   if(a.excursion?.action>0&&['generator','market'].includes(a.excursion.phase)){const pulse=Math.sin(w.time*10)*.18;owner.rig.arms[0].upper.rotation.x=-1.05+pulse;owner.rig.arms[0].fore.rotation.x=-.65;}
   if(working&&t){const pulse=Math.sin(w.time*9)*.25,arms=owner.rig.arms;
    if(t.kind==='order'){arms[0].upper.rotation.x=-.65+pulse;arms[0].fore.rotation.x=-.85}
    if(t.kind==='grill'){arms[0].upper.rotation.x=-.8+pulse;arms[0].fore.rotation.x=-.6-pulse}
    if(t.kind==='serve'){arms[0].upper.rotation.x=-1.05;arms[0].fore.rotation.x=-.5}
    if(t.kind==='build'){for(const arm of arms){arm.upper.rotation.x=-.82+pulse;arm.fore.rotation.x=-.65}}
   }
   owner.meal.plate.visible=t?.kind==='serve';owner.tool.visible=t?.kind==='grill'&&working;
   const label=a.excursion?a.excursion.label:a.powered===false?'Stromausfall':t?(t.kind==='build'?buildLabel[t.plan.kind]:taskLabel[t.kind]):a.cook>0?'Burger grillt':'Bereit';
   updateName(owner.nameTag,px,pz,debug);owner.sign.visible=debug&&owner.nameTag.visible;
   if(debug&&label!==owner.last){owner.last=label;owner.sign.material.map=badgeTexture(label,'task');owner.sign.material.needsUpdate=true}
   const gp=grillPosition(a.tier);s.grill.position.set(gp.x,1.14,gp.z);s.food.plate.visible=a.cook>0||a.stock>0;
   s.food.food.scale.setScalar(a.cook>0?.83:1);
   s.clock.visible=debug&&a.cook>0&&a.powered!==false;
   const clockText='Grill '+Math.ceil(a.cook)+' s';if(debug&&a.cook>0&&clockText!==s.lastClock){s.lastClock=clockText;s.clock.material.map=badgeTexture(clockText,'task');s.clock.material.needsUpdate=true}
   for(const g of a.customers){
    let v=s.visitors.get(g.id);if(!v){v=visitor(root,g.id+(a.id==='dock'?0:100),npcName(TOWN.seed,a.id+'-guest:'+g.id));s.visitors.set(g.id,v)}
    v.rig.root.position.set(g.x,.12,g.z);v.rig.root.rotation.y=g.angle;
    const seated=g.stage==='eat'||g.stage==='sit'||g.stage==='stand',sit=g.stage==='eat'?1:g.stage==='sit'?T.MathUtils.smoothstep(g.timer,0,.8):g.stage==='stand'?1-T.MathUtils.smoothstep(g.timer,0,.8):0;
    const eating=g.stage==='eat'||g.stage==='eatStand',bite=eating?Math.max(0,Math.sin(g.timer*3.1)):0,carry=g.paid&&!seated&&!eating&&g.stage!=='leave';
    poseGuest(v.rig,{time:g.time,walk:g.walk?1:0,sit,eat:eating?1:0,bite,carry:carry?1:0,mood:g.mood});
    v.handFood.plate.visible=carry||g.stage==='eatStand'||eating&&bite>.45;v.handFood.plate.rotation.x=carry?1.52:0;v.handFood.plate.children[0].visible=carry;
    if(g.stage==='eatStand')v.handFood.food.scale.setScalar(Math.max(.26,1-g.timer/RULES.eatSeconds));
    if(eating&&g.seat>=0){if(!v.meal){const p=seatPosition(g.seat);v.meal=makeBurger(root);v.meal.plate.position.set(p.table.x,.95,p.table.z+(g.seat%2?-.31:.31))}
     v.meal.food.visible=bite<=.45;v.meal.food.scale.setScalar(Math.max(.26,1-g.timer/RULES.eatSeconds));
    }else if(v.meal){v.meal.plate.removeFromParent();v.meal=null}
    updateName(v.nameTag,px,pz,debug);updateSale(v.cash,g.sale);
   }
  }
 }
 return {tick}
}
