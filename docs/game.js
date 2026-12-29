import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {makeGuest,poseGuest,makeBurger} from './guest-model.js?v=4';
import {createKitchenEffects} from './kitchen-effects.js?v=5';
import {createCityLife} from './city-life.js?v=5';
const $=id=>document.getElementById(id);
let menuOpen=true,hasPlayed=false,buildMode=false,hasSave=false;
const touch=navigator.maxTouchPoints>0;document.body.classList.toggle('touch',touch);
const renderer=new T.WebGLRenderer({antialias:!touch,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,touch?1.25:1.75));renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
document.body.prepend(renderer.domElement);
const canvas=renderer.domElement,scene=new T.Scene();scene.background=new T.Color(0xa6cde2);scene.fog=new T.Fog(0xa6cde2,32,115);
const camera=new T.PerspectiveCamera(67,innerWidth/innerHeight,.08,150);camera.rotation.order='YXZ';
scene.add(new T.HemisphereLight(0xfff3d9,0x829c83,2.1));const sun=new T.DirectionalLight(0xffedce,2.5);sun.position.set(-15,30,18);scene.add(sun);
const mats=new Map(), cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,10,8),cyl=new T.CylinderGeometry(1,1,1,12);
function mat(c){if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));return mats.get(c)}
let walls=[],furniture=[],guests=[],stations=[],shell=new T.Group();scene.add(shell);
const world=new T.Group();scene.add(world);
function mesh(parent,x,y,z,w,h,d,c,geo=cube){const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m}
const box=(p,x,y,z,w,h,d,c)=>mesh(p,x,y,z,w,h,d,c);
function block(x,z,w,d){walls.push({x,z,w,d})}
function house(x,z,i){const h=4.5+(i%3)*1.25,w=7.6,d=7.5;const colors=[0xe7bd94,0xefd5a8,0xb9c9b6,0xc98265,0xd5c4ad];box(world,x,h/2,z,w,h,d,colors[i%5]);block(x,z,w,d);box(world,x,h+.19,z,w+.45,.38,d+.45,0x78584e);box(world,x,.2,z,w+.2,.4,d+.2,0x9d8b7b);for(let f=0;f<Math.floor(h/2);f++)for(let k=-1;k<=1;k++){let zz=z+(z<0?d/2:-d/2);box(world,x+k*2.15,1.35+f*2.1,zz,1.3,1.5,.15,0xf4e7d4);box(world,x+k*2.15,1.35+f*2.1,zz+(z<0?.1:-.1),1.08,1.28,.08,0x487388);box(world,x+k*2.15,1.35+f*2.1,zz+(z<0?.15:-.15),.065,1.28,.04,0xc8d7ce)}}
function tree(x,z){mesh(world,x,.85,z,.18,1.7,.18,0x856548,cyl);mesh(world,x,2.1,z,.95,1.25,.95,0x60884b,sphere);mesh(world,x-.42,1.7,z+.18,.7,.85,.7,0x79a35a,sphere);block(x,z,.35,.35)}
box(world,0,-.17,0,120,.3,120,0x80a76e);
box(world,0,.005,15,120,.045,7.5,0x536061);box(world,0,.06,9.7,120,.14,3,0xc1beb1);box(world,0,.06,20.3,120,.14,3,0xc1beb1);
for(let i=-6;i<=6;i++)box(world,i*8,.033,15,3,.015,.1,0xf4e6ad);
const city=createCityLife(scene,world,block,house,touch);
const kitchen=createKitchenEffects(scene);
const state={cash:200,tier:1,served:0,held:'',cook:0,ready:false,decor:0,selected:'',notice:'Kaufe einen Tisch und einen Stuhl. Gäste kommen automatisch.'};
let yaw=0,pitch=0,px=0,pz=2.8,arrival=3;
const W=()=>10+(state.tier-1)*4,D=()=>10+(state.tier-1)*3;
let restaurantWalls=[],colliders=[];
function solid(parent,x,y,z,w,h,d,c){const m=box(parent,x,y,z,w,h,d,c);restaurantWalls.push({x,z,w,d});return m}
function tag(m,label,type,ref){m.userData={label,type,ref};return m}
function station(x,z,w,h,d,label,type,c){const b=solid(shell,x,h/2+.11,z,w,h,d,c);tag(b,label,type);stations.push(b);return b}
function sign(x,y,z,txt){const el=document.createElement('canvas');el.width=512;el.height=128;const ctx=el.getContext('2d');ctx.fillStyle='#883d29';ctx.fillRect(0,0,512,128);ctx.font='bold 54px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff0ce';ctx.fillText(txt,256,64);const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(3.2,.8),new T.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);shell.add(m)}
function rebuild(){
 for(const o of [...shell.children]){if(o.material?.map){o.material.map.dispose();o.material.dispose();o.geometry.dispose()}shell.remove(o)}
 restaurantWalls=[];stations=[];let w=W(),d=D(),c=0xf5dfb9;box(shell,0,.045,0,w,.13,d,0xc8b69b);
 for(let x=0;x<w;x++)for(let z=0;z<d;z++)if((x+z)%2===0)box(shell,-w/2+x+.5,.117,-d/2+z+.5,.98,.014,.98,0xe7dfc9);
 solid(shell,0,1.65,-d/2,w,3.3,.22,c);for(const s of [-1,1]){solid(shell,s*w/2,1.65,0,.22,3.3,d,c);let f=(w-2.2)/2,xx=s*(f/2+1.1);solid(shell,xx,1.65,d/2,f,3.3,.22,c);box(shell,xx,1.85,d/2+.13,f-.4,1.55,.09,0x638d9a);box(shell,xx,1.85,d/2+.2,.08,1.55,.06,0xffebcc)}
 box(shell,0,3.35,0,w+.3,.2,d+.3,0x9b513c);box(shell,0,2.85,d/2+.25,3.7,.68,.2,0x943d28);sign(0,2.86,d/2+.37,'FOOD TYCOON');
 restaurantWalls.push({x:-3.3,z:-3.35,w:1.25,d:1.05});
 station(-1.3,-3.35,1.5,.96,1.1,'Grill','grill',0x474d4d);tag(box(shell,-1.3,1.11,-3.35,1.5,.1,1.1,0x252f30),'Grill','grill');
 station(.7,-3.35,1.65,1.0,1.1,'Serviertheke','counter',0x886c4d);box(shell,.7,1.16,-3.35,1.75,.15,1.22,0xe7d2ab);
 station(2.8,-3.35,1.45,1.0,1.1,'Spüle','counter',0xa1b3b0);box(shell,2.8,1.16,-3.35,.8,.07,.7,0x536a6f);
 kitchen.attach(shell);
}
rebuild();
function say(s){state.notice=s;$('notice').textContent=s}
const prices={table:40,chair:20,plant:30},names={table:'Tisch',chair:'Stuhl',plant:'Pflanze'};
function furnitureModel(kind){let group=new T.Group();
 if(kind==='table'){box(group,0,.79,0,1.08,.12,1.08,0xb27b43);for(let a of [-1,1])for(let b of [-1,1])box(group,a*.39,.36,b*.39,.09,.72,.09,0x705038)}
 if(kind==='chair'){box(group,0,.45,0,.56,.11,.56,0xc99454);for(let a of [-1,1])for(let b of [-1,1])box(group,a*.2,.21,b*.2,.07,.42,.07,0x705038);box(group,0,.79,.25,.56,.62,.09,0xa36f42)}
 if(kind==='plant'){mesh(group,0,.23,0,.28,.46,.28,0xb66642,cyl);mesh(group,0,.65,0,.38,.55,.38,0x498f57,sphere)}
 return group;
}
function furnish(kind,x,z,charge=true,rot=0){if(charge)state.cash-=prices[kind];const group=furnitureModel(kind);group.position.set(x,.12,z);group.rotation.y=rot;scene.add(group);const f={kind,x,z,group,rot};furniture.push(f);if(kind==='plant')state.decor++;group.traverse(o=>{if(o.isMesh)tag(o,names[kind],'furniture',f)});return f;}
let preview=null,rotation=0;const ghostMat=new T.MeshBasicMaterial({color:0x79ffa4,transparent:true,opacity:.43,depthWrite:false});
function rebuildGhost(kind){if(preview)scene.remove(preview);preview=kind?furnitureModel(kind):null;if(preview){preview.traverse(o=>{if(o.isMesh)o.material=ghostMat});preview.visible=false;scene.add(preview)}}
function rotateFurniture(){if(menuOpen||!buildMode||!state.selected)return;rotation=(rotation+Math.PI/4)%(Math.PI*2);say('Ausrichtung: '+Math.round(rotation*180/Math.PI)+'°');}
const storeKey='food-tycoon-browser-v1';
try{const saved=JSON.parse(localStorage.getItem(storeKey));if(saved&&saved.v===1&&Number.isFinite(saved.cash)&&[1,2,3,4].includes(saved.tier)&&Array.isArray(saved.furniture)){state.cash=Math.max(0,saved.cash);state.tier=saved.tier;state.served=saved.served||0;rebuild();for(const f of saved.furniture)if(prices[f.kind]&&Number.isFinite(f.x)&&Number.isFinite(f.z))furnish(f.kind,f.x,f.z,false,Number.isFinite(f.rot)?f.rot:0)}}catch(e){console.warn(e)}
function save(){try{localStorage.setItem(storeKey,JSON.stringify({v:1,cash:state.cash,tier:state.tier,served:state.served,furniture:furniture.map(({kind,x,z,rot})=>({kind,x,z,rot}))}))}catch(e){}}
function select(k){if(k&&!buildMode)setBuildMode(true,false);state.selected=k;rotation=0;rebuildGhost(k);$('rotateFurniture').hidden=!k;document.querySelectorAll('[data-buy]').forEach(b=>b.classList.toggle('active',!!k&&b.dataset.buy===k));$('use').textContent=k?'Platzieren':buildMode?'Möbel wählen':'Benutzen';$('use').disabled=buildMode&&!k;if(k)say(names[k]+' auswählen: Ziele auf den Boden im Gästebereich.')}
let guestSerial=0;
function tableFor(c){return furniture.filter(t=>t.kind==='table'&&Math.hypot(t.x-c.x,t.z-c.z)<1.9).sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z))[0]}
function guestSeat(){return furniture.find(c=>c.kind==='chair'&&tableFor(c)&&!guests.some(g=>g.seat===c))}
function spawn(){let seat=guestSeat();if(!seat)return;let table=tableFor(seat),rig=makeGuest(guestSerial++),group=rig.root;
 const dx=table.x-seat.x,dz=table.z-seat.z,angle=Math.atan2(dx,dz);
 const g={group,rig,seat,table,angle,stage:'walk',order:false,patience:100,timer:0,time:0,walk:0,sit:0,mood:'neutral',meal:null,handFood:null,route:[{x:0,z:D()/2-.7},{x:seat.x,z:seat.z}],routeIndex:0};
 group.position.set(0,.12,D()/2+2);scene.add(group);group.traverse(o=>{if(o.isMesh)tag(o,'Gast','guest',g)});guests.push(g);say('Ein neuer Gast ist unterwegs.')}
function remove(g){scene.remove(g.group);if(g.meal)scene.remove(g.meal.plate);guests.splice(guests.indexOf(g),1)}
function deliver(g){if(!g.order||g.stage!=='seated'||state.held!=='Burger')return false;
 kitchen.trigger('serve');state.held='';state.cash+=35;state.served++;g.stage='eat';g.timer=0;g.mood='happy';
 const dx=g.seat.x-g.table.x,dz=g.seat.z-g.table.z,l=Math.max(.001,Math.hypot(dx,dz));
 // Plate is anchored to the table top, toward the seated guest.
 const distance=.30/Math.max(Math.abs(dx/l),Math.abs(dz/l),.001);
 g.meal=makeBurger(scene);g.meal.plate.position.set(g.table.x+dx/l*distance,.975,g.table.z+dz/l*distance);
 // A second prop is used only while taking a bite; the plate stays on the table.
 const hand=g.rig.arms[0].fore;g.handFood=makeBurger(hand);g.handFood.plate.position.set(0,-.245,.04);g.handFood.plate.scale.setScalar(.68);g.handFood.plate.children[0].visible=false;g.handFood.plate.visible=false;
 save();say('Burger serviert! +35 € – der Gast isst jetzt.');return true}
function goOut(g,mood){g.stage='stand';g.timer=0;g.mood=mood;if(g.meal)g.meal.food.visible=false;if(g.handFood)g.handFood.plate.visible=false;}
function turnGuest(g,angle,dt){let a=g.group.rotation.y;let diff=Math.atan2(Math.sin(angle-a),Math.cos(angle-a));g.group.rotation.y=a+diff*Math.min(1,dt*10)}
function advanceGuest(g,dt){
 g.time+=dt;g.timer+=dt;let walk=0,sit=0,eat=0,bite=0;
 if(['walk','seated','sit'].includes(g.stage)){g.patience-=dt;if(g.patience<20)g.mood='upset';if(g.patience<=0){if(g.stage==='walk'){g.stage='leave';g.route=[{x:0,z:D()/2-.7},{x:0,z:D()/2+3}];g.routeIndex=0}else goOut(g,'upset');say('Ein Gast hat zu lange gewartet.')}}
 if(g.stage==='walk'||g.stage==='leave'){
 const p=g.route[g.routeIndex],dx=p.x-g.group.position.x,dz=p.z-g.group.position.z,l=Math.hypot(dx,dz);
 if(l<.09){g.routeIndex++;if(g.routeIndex===g.route.length){if(g.stage==='leave'){remove(g);return}g.stage='sit';g.timer=0}}
 else{walk=1;turnGuest(g,Math.atan2(dx,dz),dt);const step=Math.min(l,dt*1.35);g.group.position.x+=dx/l*step;g.group.position.z+=dz/l*step}
 }else if(g.stage==='sit'){turnGuest(g,g.angle,dt);sit=T.MathUtils.smoothstep(g.timer,0,.8);if(g.timer>=.8){g.stage='seated';g.timer=0}}
 else if(g.stage==='seated'){sit=1;turnGuest(g,g.angle,dt)}
 else if(g.stage==='eat'){sit=1;eat=1;turnGuest(g,g.angle,dt);bite=Math.max(0,Math.sin(g.timer*3.1));if(g.handFood)g.handFood.plate.visible=bite>.45;if(g.meal){g.meal.food.visible=bite<=.45;g.meal.food.scale.setScalar(Math.max(.26,1-g.timer/12))}if(g.timer>=12){goOut(g,'happy')}}
 else if(g.stage==='stand'){sit=1-T.MathUtils.smoothstep(g.timer,0,.8);if(g.timer>=.8){if(g.meal){scene.remove(g.meal.plate);g.meal=null}g.stage='leave';g.route=[{x:0,z:D()/2-.7},{x:0,z:D()/2+3}];g.routeIndex=0;g.timer=0}}
 poseGuest(g.rig,{time:g.time,walk,sit,eat,mood:g.mood,bite});
}
const ray=new T.Raycaster(),center=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),-.13),point=new T.Vector3();
const marker=new T.Mesh(new T.RingGeometry(.35,.47,24),new T.MeshBasicMaterial({color:0x9effa2,side:T.DoubleSide,depthTest:false}));marker.rotation.x=-Math.PI/2;marker.visible=false;marker.renderOrder=5;scene.add(marker);
function target(){ray.setFromCamera(center,camera);ray.far=4;const hits=ray.intersectObjects([shell,...guests.map(g=>g.group),...furniture.map(f=>f.group)],true);for(const h of hits){let o=h.object,visible=true;for(let p=o;p;p=p.parent)if(!p.visible){visible=false;break}if(visible&&!o.isSprite)return o.userData}return undefined}
function placement(allowInvalid=false){ray.setFromCamera(center,camera);if(!ray.ray.intersectPlane(plane,point)||camera.position.distanceTo(point)>5)return null;let x=Math.round(point.x*2)/2,z=Math.round(point.z*2)/2;
 const valid=Math.abs(x)<=W()/2-.7&&z>=-1.8&&z<=D()/2-.65&&Math.hypot(x-px,z-pz)>=.85&&!furniture.some(f=>Math.hypot(x-f.x,z-f.z)<(f.kind==='table'||state.selected==='table'?.90:.68))&&state.cash>=prices[state.selected];
 return valid||allowInvalid?{x,z,valid}:null}
function act(){if(menuOpen)return;if(buildMode&&!state.selected)return say('Wähle zuerst ein Möbelstück.');if(state.selected){const p=placement(),k=state.selected;if(!p)return say('Hier ist kein freier Platz. Ziele auf den Boden.');if(state.cash<prices[k])return say('Nicht genug Geld.');furnish(k,p.x,p.z,true,rotation);select('');save();say('Möbel gekauft.');return}
 let t=target();if(!t?.type)return say('Ziele auf einen Gast oder ein Küchengerät.');
 if(t.type==='guest'){let g=t.ref;if(g.stage==='eat')return say('Der Gast genießt sein Essen.');if(g.stage!=='seated')return say('Der Gast setzt sich zuerst hin.');if(!g.order){g.order=true;g.mood='happy';say('Bestellung: Burger. Zutaten aus dem Kühlschrank holen.')}else if(!deliver(g))say('Dieser Gast wartet auf einen Burger.');return}
 if(t.type==='furniture'&&t.ref.kind==='table'&&state.held==='Burger'){const g=guests.find(g=>g.table===t.ref&&g.stage==='seated'&&g.order);if(g&&deliver(g))return;say('An diesem Tisch wartet keine Burger-Bestellung.');return}
 if(t.type==='fridge'){if(state.held||state.cash<5)return say('Hände voll oder zu wenig Geld.');if(!guests.some(g=>g.order&&g.stage==='seated'))return say('Nimm zuerst eine Bestellung auf.');kitchen.trigger('fridge');state.cash-=5;state.held='Zutaten';save();say('Zutaten geholt. Gehe zum Grill.')}
 else if(t.type==='grill'){if(state.held==='Zutaten'&&!state.ready&&!state.cook){kitchen.trigger('grill');state.held='';state.cook=5;say('Burger wird gebraten…')}else if(state.ready&&!state.held){kitchen.trigger('pickup');state.held='Burger';state.ready=false;say('Burger fertig. Serviere ihn dem Gast.')}else say('Grill: Zutaten benötigt oder noch in Arbeit.')}
 else say('Serviere direkt beim Gast.');
}
function expand(){if(menuOpen||!buildMode)return;if(state.tier===4)return say('Größte Restaurantstufe erreicht.');const cost=state.tier*200;if(state.cash<cost)return say('Ausbau kostet '+cost+' €.');state.cash-=cost;state.tier++;rebuild();save();say('Restaurant erfolgreich erweitert!')}
function collision(x,z){if(Math.abs(x)>58||Math.abs(z)>58)return true;const r=.28;return [...walls,...restaurantWalls,...furniture.map(f=>({x:f.x,z:f.z,w:f.kind==='table'?1.08:.56,d:f.kind==='table'?1.08:.56}))].some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r)}
function move(dx,dz){if(!collision(px+dx,pz))px+=dx;if(!collision(px,pz+dz))pz+=dz}
const keys=new Set();let stick={x:0,y:0,id:null},look=null;

function setBuildMode(active,announce=true){
 buildMode=active;$('shop').hidden=!active;$('buildLabel').hidden=!active;$('expand').hidden=!active;
 $('buildMode').classList.toggle('active',active);$('buildMode').setAttribute('aria-pressed',String(active));
 if(!active){select('');marker.visible=false}else{$('use').textContent=state.selected?'Platzieren':'Möbel wählen';$('use').disabled=!state.selected}
 if(announce)say(active?'Baumodus aktiv. Wähle ein Möbelstück oder den Ausbau.':'Interaktionsmodus aktiv.');
}
function setControls(open){$('controlsPanel').hidden=!open;$('menuButtons').hidden=open;}
function resetInput(){keys.clear();if(stick.id!==null&&$('stick').hasPointerCapture(stick.id))$('stick').releasePointerCapture(stick.id);clearStick();if(look&&canvas.hasPointerCapture(look.id))canvas.releasePointerCapture(look.id);look=null}
function openMenu(){
 if(hasPlayed)save();resetInput();menuOpen=true;
 if(document.pointerLockElement===canvas)document.exitPointerLock?.();
 $('hud').hidden=true;$('mainMenu').hidden=false;setControls(false);
 $('menuPlay').textContent=hasPlayed||hasSave?'Fortsetzen':'Spielen';
 $('menuPlay').focus({preventScroll:true});
}
function resumeGame(){setControls(false);menuOpen=false;hasPlayed=true;$('mainMenu').hidden=true;$('hud').hidden=false;resetInput();last=performance.now();save();if(!touch)canvas.focus({preventScroll:true});}
function newGame(){
 if((hasPlayed||hasSave)&&!confirm('Den bisherigen Spielstand löschen und neu beginnen?'))return;
 try{localStorage.removeItem(storeKey)}catch(e){console.warn(e)}
 location.reload();
}
async function toggleFull(){
 try{if(!document.fullscreenElement){await document.documentElement.requestFullscreen();if(touch&&screen.orientation?.lock)try{await screen.orientation.lock('landscape')}catch(e){console.debug(e)}}else await document.exitFullscreen()}
 catch(e){if(!menuOpen)say('Vollbild wird vom Browser nicht unterstützt.');else $('menuFull').textContent='Vollbild nicht verfügbar';}
}
try{const old=JSON.parse(localStorage.getItem(storeKey));hasSave=old?.v===1&&Number.isFinite(old.cash)&&Array.isArray(old.furniture)}catch(e){}

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function turn(dx,dy){yaw-=dx*.0035;pitch=clamp(pitch-dy*.0035,-1.35,1.35)}
function stickAt(e){let r=$('stick').getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.37),y=(e.clientY-r.top-r.height/2)/(r.height*.37),l=Math.max(1,Math.hypot(x,y));stick.x=x/l;stick.y=y/l;$('knob').style.transform='translate(calc(-50% + '+stick.x*28+'px),calc(-50% + '+stick.y*28+'px))'}
$('stick').addEventListener('pointerdown',e=>{if(menuOpen||stick.id!==null)return;stick.id=e.pointerId;$('stick').setPointerCapture(e.pointerId);stickAt(e)});
$('stick').addEventListener('pointermove',e=>{if(e.pointerId===stick.id)stickAt(e)});
function clearStick(e){if(!e||e.pointerId===stick.id){stick={x:0,y:0,id:null};$('knob').style.transform='translate(-50%,-50%)'}}
for(const n of ['pointerup','pointercancel','lostpointercapture'])$('stick').addEventListener(n,clearStick);
canvas.addEventListener('pointerdown',e=>{if(menuOpen)return;if(e.pointerType==='mouse'){if(document.pointerLockElement!==canvas)canvas.requestPointerLock?.();else if(state.selected)act();return}if(!look){look={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}});
canvas.addEventListener('pointermove',e=>{if(look?.id===e.pointerId){turn(e.clientX-look.x,e.clientY-look.y);look.x=e.clientX;look.y=e.clientY}});
for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,e=>{if(look?.id===e.pointerId)look=null});
document.addEventListener('mousemove',e=>{if(!menuOpen&&document.pointerLockElement===canvas)turn(e.movementX,e.movementY)});
addEventListener('keydown',e=>{if(e.code==='Escape'&&!e.repeat){if(menuOpen){if(!$('controlsPanel').hidden)setControls(false);else if(hasPlayed)resumeGame()}else if(buildMode)setBuildMode(false);else openMenu();return}if(menuOpen)return;keys.add(e.code);if(e.repeat)return;if(e.code==='KeyE')act();if(e.code==='KeyB')setBuildMode(!buildMode);if(e.code==='KeyU')expand();if(e.code==='KeyR')rotateFurniture();if(e.code==='Digit1')select('table');if(e.code==='Digit2')select('chair');if(e.code==='Digit3')select('plant')});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();clearStick();look=null});document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();if(hasPlayed)save()}});
document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{if(!menuOpen&&buildMode)select(b.dataset.buy)});
$('use').onclick=act;$('rotateFurniture').onclick=rotateFurniture;$('expand').onclick=expand;
$('buildMode').onclick=()=>{if(!menuOpen)setBuildMode(!buildMode)};
$('pauseMenu').onclick=openMenu;$('menuPlay').onclick=resumeGame;$('menuNew').onclick=newGame;
$('menuControls').onclick=()=>setControls(true);$('closeControls').onclick=()=>setControls(false);
$('full').onclick=toggleFull;$('menuFull').onclick=toggleFull;

addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
let last=performance.now(),hud=0;
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
 if(document.hidden)return;
 if(touch&&innerHeight>innerWidth)return;
 if(menuOpen){renderer.render(scene,camera);return;}
 let side=stick.x+(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),forward=-stick.y+(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0);let n=Math.max(1,Math.hypot(side,forward));side/=n;forward/=n;
 move((Math.cos(yaw)*side-Math.sin(yaw)*forward)*3.6*dt,(-Math.sin(yaw)*side-Math.cos(yaw)*forward)*3.6*dt);
 camera.position.set(px,1.74,pz);camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld();
 if(state.cook>0){state.cook=Math.max(0,state.cook-dt);if(state.cook===0){state.ready=true;say('Burger fertig! Am Grill abholen.')}}
 arrival-=dt;if(arrival<=0){arrival=Math.max(3,14-state.decor*1.6);spawn()}
 for(const g of [...guests])advanceGuest(g,dt);
 const p=state.selected?placement(true):null;marker.visible=!!p;if(p){marker.position.set(p.x,.15,p.z);marker.material.color.setHex(p.valid?0x9effa2:0xff6a69)}
 if(preview){preview.visible=!!p;if(p){preview.position.set(p.x,.12,p.z);preview.rotation.y=rotation;ghostMat.color.setHex(p.valid?0x79ffa4:0xff5555)}}
 hud-=dt;if(hud<=0){hud=.15;const t=target();$('target').hidden=!t?.label;if(t?.label)$('target').textContent=t.label;$('cash').textContent=state.cash+' €';$('detail').textContent=['','Mini-Imbiss','Diner','Restaurant','Großrestaurant'][state.tier]+' · '+guests.length+' Gäste · '+state.served+' verkauft | Hand: '+(state.held||'leer')+(state.cook?' · Grill '+Math.ceil(state.cook)+'s':state.ready?' · Grill fertig':'')}
 city.tick(dt,px,pz);kitchen.tick(dt,state,Math.min(1,Math.hypot(side,forward)));
 renderer.render(scene,camera);kitchen.render(renderer,camera);
}
camera.position.set(px,1.74,pz);camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld();canvas.tabIndex=0;
say(state.notice);setBuildMode(false,false);openMenu();$('loading').hidden=true;requestAnimationFrame(frame);
