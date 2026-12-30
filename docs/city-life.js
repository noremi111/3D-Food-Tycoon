import {npcName,attachName,updateName} from './npc-names.js?v=13.3';
import {worldBounds,localToWorld} from './land-plots.js?v=13.1';
import {TOWN,seeded} from './town-layout.js?v=13.1';
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {makeGuest,poseGuest} from './guest-model.js?v=4';
import {addShopTrim,makeTreeCrown,addStreetDetails,contactShadow,paveStreet} from './visual-style.js?v=13.1';
const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,14,10),cyl=new T.CylinderGeometry(1,1,1,12),cone=new T.ConeGeometry(1,1,6);
const materials=new Map();
function material(c){if(!materials.has(c))materials.set(c,new T.MeshLambertMaterial({color:c}));return materials.get(c)}
function part(p,x,y,z,w,h,d,c,geo=cube){const m=new T.Mesh(geo,material(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m}
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function sign(p,text,x,y,z,w,h,bg,fg=0xffffff){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#'+bg.toString(16).padStart(6,'0');ctx.fillRect(0,0,512,128);ctx.fillStyle='#'+fg.toString(16).padStart(6,'0');ctx.font='bold 54px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,64,480);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);p.add(m);return m;
}
function facade(world,x,z,kind,block,rotation=Math.PI,scale=1){
 const p=group(world,x,0,z);p.rotation.y=rotation;p.scale.setScalar(scale);
 const h=kind==='bank'?6.1:kind==='cinema'?5.4:3.8,w=9.0,d=7.6,front=d/2;
 const colors={bank:0xe3dbc6,market:0xeeddbb,cinema:0xc07b65,rental:0xb8ced0};
 const accent={bank:0x425c64,market:0x568355,cinema:0x754459,rental:0x467c94};
 part(p,0,h/2,0,w,h,d,colors[kind]);const turned=Math.abs(Math.sin(rotation))>.5;block(x,z,(turned?d:w)*scale,(turned?w:d)*scale);
 part(p,0,h+.16,0,w+.3,.32,d+.3,accent[kind]);
 part(p,0,.24,front+.05,w,.45,.17,0x93928a);
 if(kind==='bank'){
  part(p,0,3.8,front+.28,w,.38,.55,0xe7e1cf);
  const pediment=part(p,0,4.52,front+.22,3.7,1.1,.55,0xe7e1cf,cone);pediment.rotation.y=Math.PI/6;
  for(let i of [-3,-1.7,1.7,3]){part(p,i,1.92,front+.33,.25,3.05,.25,0xf1eddd,cyl);part(p,i,.42,front+.33,.75,.22,.75,0xcac9be);part(p,i,3.48,front+.33,.65,.25,.65,0xe7e1cf)}
  for(let i of [-3,0,3])part(p,i,5.05,front+.07,1.15,.85,.10,0x52748a);
  sign(p,'BANK',0,4.25,front+.56,2.0,.48,accent[kind]);
 }else if(kind==='market'){
  part(p,0,3.35,front+.2,w,.65,.30,accent[kind]);sign(p,'SUPERMARKT',0,3.34,front+.39,5.8,.61,accent[kind]);
  for(let i=0;i<8;i++){const aw=part(p,-3.95+i*1.12,2.61,front+.62,1.12,.10,1.15,i%2?0xf9eacb:0x52855a);aw.rotation.x=.18}
  for(let i of [-3,3]){part(p,i,.58,front+.52,1.6,.65,.8,0x927549);for(let j=0;j<4;j++)part(p,i-.6+j*.4,.94,front+.52,.16,.13,.16,j%2?0xd86445:0x8ca447,sphere)}
 }else if(kind==='cinema'){
  part(p,0,4.65,front+.22,w,.98,.44,accent[kind]);sign(p,'KINO',0,4.65,front+.47,4.7,.85,0x53334d,0xffd787);
  part(p,0,3.15,front+.74,7.8,.28,1.50,0x6e3d42);
  for(let i=0;i<11;i++)part(p,-3.65+i*.73,3.06,front+1.43,.07,.07,.07,0xffd786,sphere);
  for(let i of [-3.1,3.1]){part(p,i,1.62,front+.12,1.16,1.67,.12,0xffdb9c);part(p,i,1.62,front+.20,.97,1.49,.08,0x456b8a);sign(p,i<0?'ABENTEUER':'FILMNACHT',i,1.22,front+.26,.91,.28,0x453850)}
 }else{
  part(p,0,3.37,front+.2,w,.65,.3,accent[kind]);sign(p,'AUTOVERLEIH',0,3.37,front+.39,5.7,.58,accent[kind]);
  part(p,0,2.75,front+.55,8.6,.16,1,0x557c9c);
  for(let i of [-2.7,2.7]){part(p,i,1.58,front+.10,2.6,1.8,.16,0x537a92);part(p,i,1.58,front+.20,.07,1.8,.06,0xe8ecdf)}
 }
 if(kind!=='rental'&&kind!=='cinema')for(let i of [-2.6,2.6]){part(p,i,1.65,front+.08,2,1.6,.12,0x668d9a);part(p,i,1.65,front+.15,.07,1.6,.06,0xece7d7)}
 part(p,0,1.09,front+.09,1.4,2.08,.12,0x344c56);part(p,0,1.25,front+.17,1.1,1.5,.06,0x779ca8);part(p,.44,1.1,front+.23,.045,.30,.055,0xe6d6ad);
 addShopTrim(p,w,h,front,accent[kind]);
}
// The supermarket replaces its former solid decorative facade. Its front faces Oststraße.
function openMarket(world,block,record,site){
 const {x,z,rotation}=site,p=group(world,x,0,z);p.rotation.y=rotation;
 const w=6.75,d=5.7,h=3.0,front=d/2;
 const wall=(lx,lz,lw,ld)=>{part(p,lx,h/2,lz,lw,h,ld,0xeeddbb);{const b=worldBounds(site,lx,lz,lw,ld);block(b.x,b.z,b.w,b.d)}};
 const solid=(lx,y,lz,lw,lh,ld,c)=>{const m=part(p,lx,y,lz,lw,lh,ld,c);{const b=worldBounds(site,lx,lz,lw,ld);block(b.x,b.z,b.w,b.d)};return m};
 part(p,0,.06,0,w,.12,d,0xd5cfb9);part(p,0,h+.1,0,w+.18,.22,d+.18,0x568355);
 wall(0,-front,w,.24);for(const s of [-1,1]){wall(s*(w/2-.12),0,.24,d);wall(s*2.35,front,2.05,.24)}
 part(p,0,2.69,front,2.65,.62,.24,0xeeddbb);
 part(p,0,3.04,front+.12,w,.52,.33,0x568355);
 sign(p,'SUPERMARKT',0,3.04,front+.30,4.7,.45,0x3c6746);
 sign(p,'GEÖFFNET',1.85,1.35,front+.14,1.15,.37,0x39734b);
 for(const s of [-1,1]){part(p,s*2.30,1.60,front+.14,1.45,1.35,.04,0x759ca3);part(p,s*2.30,2.28,front+.17,1.52,.08,.07,0xf5eddb)}
 for(let i=0;i<8;i++){const m=part(p,-2.95+i*.84,2.36,front+.48,.84,.075,.85,i%2?0xf9eacb:0x52855a);m.rotation.x=.15}
 part(p,0,.06,front+.46,2.2,.12,1,0xc1beb1);
 // Shelves on both sides, an unobstructed central aisle and a checkout at the back.
 for(const s of [-1,1]){
  solid(s*2.62,.76,-.38,.75,1.52,2.5,0xa58b68);
  for(const yy of [.40,.85,1.30]){
   part(p,s*2.60,yy,-.38,.88,.07,2.55,0xd9c69f);
   for(let j=0;j<7;j++)part(p,s*2.47,yy+.15,-1.43+j*.34,.24,.22,.24,[0xe4bd72,0x9dbc76,0xb86a50][(j+Math.round(yy*10))%3]);
  }
 }
 const desk=solid(0,.52,-1.75,2.8,1.04,.78,0x886a4b);
 const top=part(p,0,1.07,-1.75,2.9,.12,.88,0xe4d1aa);
 const register=part(p,.66,1.24,-1.75,.42,.26,.30,0x405b52);
 const screen=part(p,.66,1.46,-1.87,.36,.19,.08,0x88af8d);
 const label=sign(p,'BURGER-ZUTATEN · 5 €',0,1.75,-1.32,2.62,.46,0x315d43);
 for(const m of [desk,top,register,screen,label])m.userData={type:'market',label:'Kasse · Burger-Zutaten kaufen'};
 record(x,z,site.w,site.d,'market');
 return {root:p,point:localToWorld(site,0,.4)}
}
function treeGuard(p,x,z,block){
 const g=group(p,x,0,z);part(g,0,.09,0,1.55,.18,1.55,0x8e9584);part(g,0,.195,0,1.39,.035,1.39,0x776a4b);
 const seed=Math.abs(Math.round(x*13+z*11));makeTreeCrown(g,seed%4,.86+(seed%7)*.075);contactShadow(g,0,0,2.45,2.15,.202);
 for(let a of [-1,1])for(let b of [-1,1])part(g,a*.70,.39,b*.70,.045,.54,.045,0x46584e);
 for(const a of [-1,1]){part(g,a*.70,.52,0,.04,.055,1.4,0x46584e);part(g,0,.52,a*.70,1.4,.055,.04,0x46584e);for(const k of [-.42,0,.42]){part(g,a*.70,.36,k,.028,.33,.028,0x46584e);part(g,k,.36,a*.70,.028,.33,.028,0x46584e)}}
 block(x,z,1.5,1.5);
}
function bench(p,x,z,side,block){
 const g=group(p,x,.12,z);g.rotation.y=side===1?Math.PI:0;contactShadow(g,0,0,1.85,.94,.037);
 for(let i=0;i<3;i++){part(g,0,.44,-.17+i*.17,1.45,.065,.15,0xa4784c);part(g,0,.62+i*.115,-.25,1.45,.08,.07,0xa4784c)}
 for(let s of [-1,1]){part(g,s*.57,.23,0,.085,.46,.40,0x465352);part(g,s*.57,.68,-.25,.06,.65,.06,0x465352);part(g,s*.57,.64,.0,.08,.08,.38,0x465352)}
 block(x,z,1.6,.63);
}
function hydrant(p,x,z,block){const g=group(p,x,.13,z);part(g,0,.09,0,.18,.16,.18,0xa32e2c,cyl);part(g,0,.32,0,.115,.40,.115,0xcd4136,cyl);part(g,0,.56,0,.15,.13,.15,0xe45342,sphere);for(const s of [-1,1]){const v=part(g,s*.16,.34,0,.085,.19,.085,0xc43e31,cyl);v.rotation.z=Math.PI/2}part(g,0,.63,0,.06,.07,.06,0x65655b,cyl);block(x,z,.38,.38)}
function drain(p,x,z){part(p,x,.033,z,.65,.025,.34,0x41494b);for(let i=0;i<6;i++)part(p,x-.25+i*.10,.049,z,.044,.018,.29,0x8a9693)}
function car(p,color){
 const g=group(p);part(g,0,.43,0,1.48,.46,3.05,color);part(g,0,.72,-.18,1.33,.46,1.55,0x344f60);part(g,0,.98,-.25,1.36,.10,1.24,color);
 part(g,0,.51,1.07,1.37,.19,.76,color);part(g,0,.48,-1.2,1.4,.18,.58,color);
 for(let s of [-1,1]){part(g,s*.49,.48,1.54,.32,.16,.055,0xffefb5);part(g,s*.49,.48,-1.54,.3,.16,.055,0xb93736);part(g,s*.79,.73,.32,.20,.12,.17,color)}
 part(g,0,.32,1.54,.75,.12,.07,0x414d50);part(g,0,.32,-1.54,.52,.11,.07,0xeee7d8);
 const wheels=[];
 for(const a of [-1,1])for(const b of [-1,1]){const pivot=group(g,a*.75,.25,b*1.02),wheel=part(pivot,0,0,0,.26,.18,.26,0x272d2e,cyl);wheel.rotation.z=Math.PI/2;const hub=part(pivot,a*.1,0,0,.14,.035,.14,0x9fa7a7,cyl);hub.rotation.z=Math.PI/2;wheels.push(pivot)}
 return {g,wheels}
}
// Batch immutable meshes by material and geometry; leave signs separate.
function batch(p){
 p.updateMatrixWorld(true);const buckets=new Map(),inv=p.matrixWorld.clone().invert();
 p.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.material.map||o.material.transparent)return;const k=o.geometry.uuid+o.material.uuid;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o)});
 for(const list of buckets.values()){if(list.length<3)continue;const first=list[0],inst=new T.InstancedMesh(first.geometry,first.material,list.length);list.forEach((o,i)=>{inst.setMatrixAt(i,inv.clone().multiply(o.matrixWorld));o.removeFromParent()});inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();p.add(inst)}
}
export function createCityLife(scene,world,block,house,mobile,crossings=[],record=()=>{},town=TOWN){
 const fixed=group(world),moving=group(scene),m=town.mainZ,half=town.roadHalf,rng=seeded(town.seed^0x26aab95e);
 // All services use the generated main-road frontage. The supermarket keeps
 // its working interior and checkout; the other facades remain as before.
 for(const kind of ['rental','bank','cinema']){
  const site=town.services[kind];facade(fixed,site.x,site.z,kind,block,site.rotation,1);
  record(site.x,site.z,site.w,site.d,kind);
 }
 // Place only objects already admitted by the planner's full canopy/doorway checks.
 for(const t of town.trees)treeGuard(fixed,t.x,t.z,block);
 for(const o of town.streetObjects){
  if(o.variant<3)addStreetDetails(fixed,o.x,o.z,o.variant,block);
  else if(o.variant===3){const p=group(fixed,o.x,0,o.z);p.rotation.y=o.rotation;bench(p,0,0,1,()=>block(o.x,o.z,1.8,1.8))}
  else if(o.variant===4)hydrant(fixed,o.x,o.z,block);
  else{part(fixed,o.x,1.6,o.z,.11,3.2,.11,0x4c5f58);part(fixed,o.x,3.2,o.z,.50,.15,.45,0xffe6ad);block(o.x,o.z,.25,.25)}
 }
 for(let x=-town.half+5;x<town.half-3;x+=9){
  if(crossings.some(c=>Math.abs(x-c)<7))continue;
  for(const z of [m-3.58,m+3.58])drain(fixed,x,z);
 }
 batch(world);paveStreet(world,crossings,half,m);
 const market=openMarket(world,block,record,town.services.market);
 const cars=[],people=[],colors=[0x4c7ea2,0xe3b659,0xb84941,0x95aaa5,0xe6ded0,0x456b5c];
 for(let i=0;i<(mobile?4:6);i++){const obj=car(moving,colors[i%colors.length]),dir=i%2?1:-1;obj.dir=dir;obj.speed=dir===1?6.2:5.6;obj.g.rotation.y=dir*Math.PI/2;obj.g.position.set(-half+7+i*(2*half-14)/(mobile?4:6),.03,m+(dir===1?-1.65:1.65));cars.push(obj)}
 for(let i=0;i<(mobile?6:10);i++){const rig=makeGuest(12+i+Math.floor(rng()*8)),dir=i%2?1:-1;rig.root.scale.setScalar(.91+rng()*.15);rig.root.position.set(-town.half+2+i*(2*town.half-4)/(mobile?6:10),.13,m+(i%3===0?-5.3:5.3));rig.root.rotation.y=dir*Math.PI/2;moving.add(rig.root);const name=npcName(town.seed,'pedestrian:'+i),nameTag=attachName(rig,name);people.push({rig,name,nameTag,dir,speed:.83+rng()*.62,time:rng()*7})}
 const sideCars=[];
 for(let i=0;i<crossings.length;i++){const c=car(moving,colors[(i+2)%colors.length]);c.x=crossings[i];c.z=town.minZ+4+i*13;c.dir=1;c.speed=4.2;c.pause=0;c.stopped=false;sideCars.push(c)}
 function tick(dt,px,pz,debug=false){
  for(const c of sideCars){if(c.pause>0)c.pause-=dt;else{const stop=m+(c.dir===1?-5.4:5.4);if(!c.stopped&&Math.abs(c.z-stop)<.27){c.pause=2.6;c.stopped=true}else c.z+=c.dir*c.speed*dt;if(c.z>town.maxZ-2||c.z<town.minZ+2){c.z=Math.max(town.minZ+2,Math.min(town.maxZ-2,c.z));c.dir*=-1;c.stopped=false}if(Math.abs(c.z-m)>9)c.stopped=false}c.g.position.set(c.x+c.dir*1.65,.03,c.z);c.g.rotation.y=c.dir===1?0:Math.PI;c.g.visible=Math.hypot(c.g.position.x-px,c.z-pz)<65;if(c.g.visible&&c.pause<=0)for(const w of c.wheels)w.rotation.x+=dt*c.speed/.26}
  for(const c of cars){const p=c.g.position;p.x+=c.dir*c.speed*dt;if(p.x>half-1)p.x=-half+1;if(p.x<-half+1)p.x=half-1;c.g.visible=Math.hypot(p.x-px,p.z-pz)<65;if(c.g.visible)for(const w of c.wheels)w.rotation.x+=dt*c.speed/.26}
  for(const o of people){const p=o.rig.root.position;p.x+=o.dir*o.speed*dt;if(p.x>town.half-1)p.x=-town.half+1;if(p.x<-town.half+1)p.x=town.half-1;o.time+=dt;o.rig.root.visible=Math.hypot(p.x-px,p.z-pz)<35;if(o.rig.root.visible){poseGuest(o.rig,{time:o.time,walk:1,mood:'neutral'});updateName(o.nameTag,px,pz,debug)}}
 }
 return {tick,market};
}
