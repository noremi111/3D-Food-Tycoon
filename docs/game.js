import {npcName,attachName,updateName,disposeName} from './npc-names.js?v=15';
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {makeGuest,poseGuest,makeBurger} from './guest-model.js?v=15';
import {createKitchenEffects} from './kitchen-effects.js?v=15';
import {createCityLife} from './city-life.js?v=15';
import {PAL,createHouse,dinerArchitecture,decorateCounter,disposeVisuals,contactShadow,mat as styleMat} from './visual-style.js?v=15';
import {addLandscape} from './landscape.js?v=15';
import {RULES,arrivalSeconds,expandCost,dimensions,CROSSINGS,createCompetition,reputation,review} from './competition.js?v=16';
import {sideStreets,createRivalBuildings,makeTownMap} from './town-network.js?v=16';
import {createRivalActors,saleEffect,updateSale} from './rival-actors.js?v=16';
import {PLOTS,STAND,LAND_PRICE,BUILD_PRICE,createLand,standEatingSpots,localToWorld,worldToLocal,worldBounds,sidewalkPoint} from './land-plots.js?v=13.1';
import {standShell,createPlotWorld} from './stand-world.js?v=15';
import {createCivicWorld,createPowerGame} from './civic-power.js?v=16';
import {INGREDIENT_PRICE,fridgeCapacity,restoreIngredients,maxPurchase,purchaseIngredients,takeIngredients} from './supplies.js?v=12';
import {TOWN,parseSeed,randomSeed} from './town-layout.js?v=13.1';
import {createSaveStore,ACTIVE_KEY,freshSave} from './save-system.js?v=16';
import {createLoop,availableFood,canAccept,canInvest,nextGoal,totals,DAY_SECONDS,OPERATING_RESERVE} from './business-loop.js?v=16';
const $=id=>document.getElementById(id),GAME_VERSION='0.16.0',DEBUG_KEY='food-tycoon-debug-mode';
let debugMode=false,normalNotice='',noticeUntil=0;
try{debugMode=localStorage.getItem(DEBUG_KEY)==='1'}catch(e){}

const saves=createSaveStore({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),removeItem:k=>localStorage.removeItem(k)});
let playedSeconds=0,lastSavedAt=0,saveError='',savePanelOpen=false;
let leavingForNewGame=false,menuOpen=true,hasPlayed=false,buildMode=false,hasSave=false,mapOpen=false,mapBoard=null,mapOverlay=null,marketOpen=false,marketOverlay=null;
const touch=navigator.maxTouchPoints>0;document.body.classList.toggle('touch',touch);
const renderer=new T.WebGLRenderer({antialias:!touch,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,touch?1.25:1.75));renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.10;
document.body.prepend(renderer.domElement);
const canvas=renderer.domElement,scene=new T.Scene();scene.background=new T.Color(PAL.sky);scene.fog=new T.Fog(PAL.sky,55,210);
const camera=new T.PerspectiveCamera(67,innerWidth/innerHeight,.08,250);camera.rotation.order='YXZ';
scene.add(new T.HemisphereLight(0xfff2d8,0x8ba18b,1.75));const sun=new T.DirectionalLight(0xffe2b9,2.25);sun.position.set(-18,28,20);scene.add(sun);
const mats=new Map(), cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,14,10),cyl=new T.CylinderGeometry(1,1,1,16);
function mat(c){if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));return mats.get(c)}
let walls=[],furniture=[],guests=[],stations=[],shell=new T.Group();const playerLot=new T.Group();scene.add(playerLot);playerLot.add(shell);
const world=new T.Group();scene.add(world);
playerLot.position.set(TOWN.starts.player.x,0,TOWN.starts.player.z);playerLot.rotation.y=TOWN.starts.player.rotation;
function mesh(parent,x,y,z,w,h,d,c,geo=cube){const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m}
const box=(p,x,y,z,w,h,d,c)=>mesh(p,x,y,z,w,h,d,c);
function block(x,z,w,d){walls.push({x,z,w,d})}
const townBuildings=[];const record=(x,z,w,d,name='Wohnhaus')=>townBuildings.push({x,z,w,d,name});
function house(x,z,i){createHouse(world,x,z,i,block);record(x,z,7.6,7.5)}
const mainZ=TOWN.mainZ,roadHalf=TOWN.roadHalf;
box(world,0,-.17,0,roadHalf*2+10,.3,126,PAL.grass);
box(world,0,.005,mainZ,roadHalf*2,.045,7.5,PAL.road);
const sidewalkSegments=[[-roadHalf,CROSSINGS[0]-3.85],[CROSSINGS[0]+3.85,CROSSINGS[1]-3.85],[CROSSINGS[1]+3.85,roadHalf]];
for(const z of [mainZ-5.3,mainZ+5.3])for(const [a,b] of sidewalkSegments)box(world,(a+b)/2,.06,z,b-a,.14,3,PAL.paving);
for(let x=-roadHalf+4;x<roadHalf-3;x+=8)if(!CROSSINGS.some(c=>Math.abs(x-c)<5))box(world,x,.033,mainZ,3,.015,.1,0xf4e6ad);
sideStreets(world,block,record,TOWN);
const city=createCityLife(scene,world,block,house,touch,CROSSINGS,record,TOWN);
addLandscape(scene,block,record,TOWN);
let initialSave=null;try{initialSave=saves.readActive()}catch(e){saveError='Speicher nicht verfügbar.'}
const land=createLand(initialSave?.land),competition=createCompetition(initialSave?.rivals,land),rivalBuildings=createRivalBuildings(world,competition.rivals),rivalActors=createRivalActors(scene,competition.rivals);
const kitchen=createKitchenEffects(scene);
const business=createLoop(initialSave?.business,initialSave?.tier||0);let bookOpen=false;
const state={id:'player',name:'Dein Roadside Stand',cash:RULES.startCash,tier:0,plotId:null,served:0,reputation:RULES.startReputation,ingredients:0,held:'',cook:0,ready:false,decor:0,selected:'',notice:'Starte am Roadside Stand: Kaufe zuerst Burger-Zutaten im Supermarkt an der Hauptstraße (5 $ pro Portion).'};
const plots=createPlotWorld(world,land,id=>id==='player'?state:competition.rivals.find(a=>a.id===id));
const firstPosition=localToWorld(TOWN.starts.player,-.65,-2.30);
let yaw=TOWN.starts.player.rotation,pitch=0,px=firstPosition.x,pz=firstPosition.z,arrival=3;
const W=()=>dimensions(state.tier).w,D=()=>dimensions(state.tier).d;
const playerSite=()=>({x:playerLot.position.x,z:playerLot.position.z,rotation:playerLot.rotation.y});
function relocatePlayer(p){playerLot.position.set(p.x,0,p.z);playerLot.rotation.y=p.rotation;const start=localToWorld(p,2.15,2.8);px=start.x;pz=start.z;yaw=p.rotation;pitch=0;playerLot.updateMatrixWorld(true)}
const allShops=[state,...competition.rivals],shopLocation=a=>a.id==='player'?playerSite():a;
const civic=createCivicWorld(world,block,record,tag,allShops,shopLocation);
const power=createPowerGame(allShops,civic,shopLocation,collision,initialSave?.power,say,save,city.market.point);
const guestEntry=()=>sidewalkPoint(state.tier>0&&land.owned('player')?land.owned('player'):TOWN.starts.player);
let restaurantWalls=[],colliders=[],storedFood=[],foodRack=null;
const COUNTER={x:0,z:-1.30,w:2.9,d:.80},RACK={x:2.13,z:-1.30,w:1.15,d:.85};
// Back-wall positions follow the expanded restaurant dimensions, including animated props.
const kitchenLayout=()=>state.tier===0?{stand:true,fridge:STAND.fridge,grill:STAND.grill}:({fridge:{x:-3.9,z:-D()/2+.70,w:1.25,d:1.05},grill:{x:-2.25,z:-D()/2+.70,w:1.5,d:1.10}});
const queueSlot=i=>({x:0,z:-.18+i*.95});
function isReserved(x,z,r=.48){return (Math.abs(x)<.72+r&&z>-.95-r&&z<D()/2+.1)||(Math.abs(x+1.9)<.38+r&&z>-.95-r&&z<D()/2+.1)||(Math.abs(x-COUNTER.x)<COUNTER.w/2+r&&Math.abs(z-COUNTER.z)<COUNTER.d/2+r)||(Math.abs(x-RACK.x)<RACK.w/2+r&&Math.abs(z-RACK.z)<RACK.d/2+r)}
function solid(parent,x,y,z,w,h,d,c){const m=box(parent,x,y,z,w,h,d,c);restaurantWalls.push({x,z,w,d});return m}
function tag(m,label,type,ref){m.userData={label,type,ref};return m}
function station(x,z,w,h,d,label,type,c){const b=solid(shell,x,h/2+.11,z,w,h,d,c);tag(b,label,type);stations.push(b);return b}
function rebuild(){
 disposeVisuals(shell);for(const o of [...shell.children])shell.remove(o);
 restaurantWalls=[];stations=[];let w=W(),d=D();
 const layout=kitchenLayout();
 const architecture=state.tier===0?shell:dinerArchitecture(shell,w,d,state.tier,(x,z,w,d)=>restaurantWalls.push({x,z,w,d}),layout);
 if(state.tier===0)standShell(shell,'MAIN STREET',PAL.teal,(x,z,w,d)=>restaurantWalls.push({x,z,w,d}));
 restaurantWalls.push({...layout.fridge});
 station(layout.grill.x,layout.grill.z,layout.grill.w,.96,layout.grill.d,'Grill','grill',0x687976);
 tag(box(shell,layout.grill.x,1.11,layout.grill.z,layout.grill.w,.1,layout.grill.d,0x303d3d),'Grill','grill');
 station(COUNTER.x,COUNTER.z,COUNTER.w,1.0,COUNTER.d,'Bedienungstheke','counter',PAL.darkWood);
 tag(box(shell,COUNTER.x,1.16,COUNTER.z,COUNTER.w+.08,.15,COUNTER.d+.08,0xffeed0),'Bedienungstheke','counter');
 if(state.tier>0)decorateCounter(architecture,COUNTER.x,COUNTER.z,tag);
 for(let i=0;i<5;i++){const m=box(shell,-1.15+i*.55,.56,COUNTER.z+.415,.09,.78,.045,PAL.teal);tag(m,'Bedienungstheke','counter')}
 station(RACK.x,RACK.z,RACK.w,.88,RACK.d,'Burger-Ablage','rack',0x647873);
 tag(box(shell,RACK.x,1.03,RACK.z,RACK.w+.08,.10,RACK.d+.08,0xc0cfcb),'Burger-Ablage','rack');
 foodRack=new T.Group();foodRack.position.set(RACK.x,1.085,RACK.z);shell.add(foodRack);refreshRack();
 for(let i=0;i<4;i++){const q=queueSlot(i);const m=box(shell,q.x,.133,q.z,.58,.008,.075,0xd3ac68);m.raycast=()=>{};}
 // Sink rotated 90 degrees, aligned with the right-hand preparation area.
 // Its working face points left into the aisle; the tap is on the wall side.
 if(state.tier>0){const sink={x:3.85,z:-3.55,w:.95,d:1.45};
 station(sink.x,sink.z,sink.w,1.0,sink.d,'Spüle','counter',0xa4b6b3);
 const sinkTop=tag(box(shell,sink.x,1.13,sink.z,sink.w+.04,.08,sink.d+.04,0xc0cfcb),'Spüle','counter');
 sinkTop.material=styleMat(0xc0cfcb,'metal');
 tag(box(shell,sink.x-.06,1.178,sink.z,.66,.025,.82,0x536a6f),'Spüle','counter');
 const faucet=mesh(shell,sink.x+.35,1.32,sink.z,.038,.31,.038,0xa6b8b8,cyl);faucet.material=styleMat(0xa6b8b8,'metal');
 tag(faucet,'Spüle','counter');
 const spout=tag(box(shell,sink.x+.22,1.475,sink.z,.28,.06,.07,0xa6b8b8),'Spüle','counter');spout.material=styleMat(0xa6b8b8,'metal');
 tag(box(shell,sink.x+.085,1.43,sink.z,.055,.10,.055,0xa6b8b8),'Spüle','counter');
 }
 kitchen.attach(shell,layout);
 civic.sync();
 plots.sync();
}
rebuild();
function refreshRack(){if(!foodRack)return;foodRack.clear();for(let i=0;i<storedFood.length;i++){const meal=makeBurger(foodRack);meal.plate.position.set((i-1)*.34,0,0);meal.plate.traverse(o=>{if(o.isMesh)tag(o,'Burger-Ablage','rack')})}}
// Routine simulation chatter is debug-only. Normal messages are brief,
 // expire automatically, and are not overwritten by unrelated background events.
function say(s,short=s){
 state.notice=s;
 if(short!==null){normalNotice=short;noticeUntil=performance.now()+2600}
 renderNotice();
}
function renderNotice(){
 const n=$('notice'),active=debugMode?state.notice:performance.now()<noticeUntil?normalNotice:'';
 if(n.textContent!==(active||''))n.textContent=active||'';n.hidden=!active;
}
function renderStats(){
 $('cash').textContent=state.cash+' $';
 $('detail').textContent=debugMode?(['Roadside Stand','Roadside Diner','Family Diner','Highway Diner','Grand Diner'][state.tier]+' · ★ '+Math.round(state.reputation)+'/100 · '+guests.length+' Gäste / '+queue().length+' Schlange / '+guests.filter(g=>['waiting','walkWait'].includes(g.stage)).length+' warten · '+state.served+' verkauft · Zutaten '+state.ingredients+'/'+fridgeCapacity(state.tier)+' · '+(state.powered===false?'⚠ Strom AUS':'Strom AN')+(power.hasKit()?' · Ausrüstung':'')+' | Hand: '+(state.held||'leer')+(state.cook?' · Grill '+Math.ceil(state.cook)+'s':state.ready?' · Grill fertig':''))+' · Pos '+px.toFixed(1)+', '+pz.toFixed(1):'★ '+Math.round(state.reputation)+' · Zutaten '+state.ingredients+'/'+fridgeCapacity(state.tier)+(state.powered===false?' · ⚠ Kein Strom':'');
 renderNotice();renderBusiness();
}
function setDebugMode(enabled,persist=true){
 debugMode=!!enabled;document.body.classList.toggle('debug-mode',debugMode);
 $('debugMode').checked=debugMode;
 $('help').hidden=!debugMode;
 if(persist){try{localStorage.setItem(DEBUG_KEY,debugMode?'1':'0')}catch(e){}}
 // Do not surface an old routine message when switching back to normal play.
 if(!debugMode){normalNotice='';noticeUntil=0}
 renderStats();
}
function normalTarget(t){
 if(!t?.type)return '';
 if(t.type==='fridge')return 'Kühlschrank '+state.ingredients+'/'+fridgeCapacity(state.tier);
 if(t.type==='grill')return state.ready?'Burger abholen':state.cook?'Grill':'Grill';
 if(t.type==='counter'){if(t.label==='Spüle')return 'Spüle';const g=queueFront();return g?(g.order?'Burger ausgeben':'Bestellung'):'Theke'}
 if(t.type==='guest')return t.ref?.stage==='queue'?(t.ref.order?'Burger':'Bestellung'):'';
 if(t.type==='rack')return 'Ablage '+storedFood.length+'/3';
 if(t.type==='map')return 'Stadtplan';
 if(t.type==='market')return 'Zutaten kaufen';
 if(t.type==='powerSocket')return t.label?.split(' · ')[0]||'Stromanschluss';
 if(t.type==='sabotageCrate')return 'Ausrüstung';
 if(t.type==='plot'){const owner=land.owner(t.ref);return owner===null?'Grundstück · '+LAND_PRICE+' $':owner==='player'?(state.tier===0?'Diner bauen · '+BUILD_PRICE+' $':'Dein Grundstück'):'Besetzt'}
 if(t.type==='furniture')return '';
 return t.label||'';
}
const prices={table:RULES.table,chair:RULES.chair,plant:RULES.plant},names={table:'Tisch',chair:'Stuhl',plant:'Pflanze'};
function furnitureModel(kind){let group=new T.Group();
 if(kind==='table'){
   const edge=box(group,0,.80,0,1.08,.095,1.08,0xc3ced0);edge.material=styleMat(0xc3ced0,'metal');
   box(group,0,.854,0,1.045,.025,1.045,0xffeed0);
   const stem=mesh(group,0,.39,0,.095,.73,.095,0xbecbcc,cyl);stem.material=styleMat(0xbecbcc,'metal');
   const foot=mesh(group,0,.065,0,.34,.10,.34,0xaab7b9,cyl);foot.material=styleMat(0xaab7b9,'metal');
   // Classic diner tabletop condiments in the middle, away from food placement.
   mesh(group,-.09,.97,0,.035,.20,.035,0xc84239,cyl);mesh(group,.01,.97,0,.035,.20,.035,0xf0bf50,cyl);
   box(group,.11,.93,0,.095,.125,.095,0xc3ced0);box(group,.11,.99,0,.067,.018,.07,0xfff4df);
 }
 if(kind==='chair'){
   box(group,0,.44,0,.56,.095,.56,0xc1cccd).material=styleMat(0xc1cccd,'metal');
   mesh(group,0,.50,0,.275,.065,.265,0xb9413b,sphere);
   for(const a of [-1,1])for(const b of [-1,1])mesh(group,a*.205,.21,b*.205,.035,.42,.035,0xbac7c8,cyl).material=styleMat(0xbac7c8,'metal');
   for(const a of [-1,1])mesh(group,a*.21,.74,.25,.036,.60,.036,0xc6d1d1,cyl).material=styleMat(0xc6d1d1,'metal');
   box(group,0,.90,.25,.51,.26,.10,0xb9413b);box(group,0,.90,.193,.44,.17,.025,0xffeed0);
 }
 if(kind==='plant'){mesh(group,0,.23,0,.28,.46,.28,0xbd8160,cyl);mesh(group,0,.46,0,.30,.09,.30,0xd49d77,cyl);for(let i=0;i<5;i++){let a=i*2.4;const leaf=mesh(group,Math.cos(a)*.16,.65+(i%2)*.12,Math.sin(a)*.16,.13,.29,.12,[0x54894f,0x79a65e,0x92b86f][i%3],sphere);leaf.rotation.z=Math.sin(a)*.55;leaf.rotation.x=Math.cos(a)*.55}}
 return group;
}
function furnish(kind,x,z,charge=true,rot=0){if(charge){state.cash-=prices[kind];business.record('investment',prices[kind])}const group=furnitureModel(kind);group.position.set(x,.12,z);group.rotation.y=rot;playerLot.add(group);const f={kind,x,z,group,rot};furniture.push(f);if(kind==='plant')state.decor++;group.traverse(o=>{if(o.isMesh)tag(o,names[kind],'furniture',f)});contactShadow(group,0,0,kind==='table'?1.65:.85,kind==='table'?1.65:.85,.019);return f;}
let preview=null,rotation=0;const ghostMat=new T.MeshBasicMaterial({color:0x79ffa4,transparent:true,opacity:.43,depthWrite:false});
function rebuildGhost(kind){if(preview)playerLot.remove(preview);preview=kind?furnitureModel(kind):null;if(preview){preview.traverse(o=>{if(o.isMesh)o.material=ghostMat});preview.visible=false;playerLot.add(preview)}}
function rotateFurniture(){if(menuOpen||!buildMode||!state.selected)return;rotation=(rotation+Math.PI/4)%(Math.PI*2);say('Ausrichtung: '+Math.round(rotation*180/Math.PI)+'°');}
const storeKey=ACTIVE_KEY;
try{const saved=initialSave;if(saved&&saved.v===1&&Number.isFinite(saved.cash)&&[0,1,2,3,4].includes(saved.tier)&&Array.isArray(saved.furniture)){playedSeconds=saved.playedSeconds||0;lastSavedAt=saved.savedAt||0;state.cash=Math.max(0,saved.cash);state.tier=saved.tier;state.ingredients=restoreIngredients(saved.ingredients,state.tier);state.held=['Zutaten','Burger'].includes(saved.held)?saved.held:'';state.cook=Math.max(0,Math.min(RULES.cookSeconds,Number(saved.cook)||0));state.ready=state.cook===0&&saved.ready===true;const owned=land.owned('player');state.plotId=owned?.id||null;if(owned&&state.tier>0){relocatePlayer(owned)}else if(state.tier>0){relocatePlayer(TOWN.starts.player)}state.served=saved.served||0;state.reputation=reputation(saved.reputation);storedFood=Array(Math.min(3,Math.max(0,Math.floor(Number(saved.storedFood)||0)))).fill('Burger');rebuild();for(const f of saved.furniture)if(prices[f.kind]&&Number.isFinite(f.x)&&Number.isFinite(f.z)){let x=f.x,z=f.z;const radius=f.kind==='table'?.55:.35;const free=(a,b)=>Math.abs(a)<=W()/2-.7&&b>=-1.8&&b<=D()/2-.65&&!isReserved(a,b,radius)&&!furniture.some(o=>Math.hypot(a-o.x,b-o.z)<(o.kind==='table'||f.kind==='table'?.90:.68));if(!free(x,z)){let best=null;for(let a=-W()/2+1;a<=W()/2-1;a+=.5)for(let b=-1.5;b<=D()/2-.65;b+=.5)if(free(a,b)&&(!best||Math.hypot(a-x,b-z)<best.dist))best={a,b,dist:Math.hypot(a-x,b-z)};if(!best){state.cash+=prices[f.kind];continue}x=best.a;z=best.b}furnish(f.kind,x,z,false,Number.isFinite(f.rot)?f.rot:0)}if(saved.position&&!collision(saved.position.x,saved.position.z)){px=saved.position.x;pz=saved.position.z;yaw=saved.position.yaw;pitch=saved.position.pitch}}}catch(e){console.warn(e)}
mapBoard=makeTownMap(civic.mapMount,0,0,townBuildings,competition.rivals,()=>state.tier,tag,()=>state.reputation,land,playerSite,true,()=>state.powered!==false);
function captureSave(){
 return {v:1,townSeed:TOWN.seed,gameVersion:GAME_VERSION,savedAt:Date.now(),playedSeconds,business:business.snapshot(),position:{x:px,z:pz,yaw,pitch},power:power.snapshot(),cash:state.cash,tier:state.tier,ingredients:state.ingredients,held:state.held,cook:state.cook,ready:state.ready,served:state.served,reputation:state.reputation,storedFood:storedFood.length,land:land.snapshot(),rivals:competition.snapshot(),furniture:furniture.map(({kind,x,z,rot})=>({kind,x,z,rot}))}
}
function save(){
 if(leavingForNewGame||(!hasPlayed&&!hasSave))return false;
 try{const data=saves.writeActive(captureSave());lastSavedAt=data.savedAt;hasSave=true;saveError='';$('saveWarning').hidden=true;return true}
 catch(e){saveError='Speichern fehlgeschlagen: '+(e.message||'Speicher voll oder gesperrt.');$('saveWarning').textContent=saveError;$('saveWarning').hidden=false;return false}
}

function select(k){if(k&&!buildMode)setBuildMode(true,false);state.selected=k;rotation=0;rebuildGhost(k);$('rotateFurniture').hidden=!k;document.querySelectorAll('[data-buy]').forEach(b=>b.classList.toggle('active',!!k&&b.dataset.buy===k));$('use').textContent=k?'Platzieren':buildMode?'Möbel wählen':'Benutzen';$('use').disabled=buildMode&&!k;if(k)say(names[k]+' auswählen: Ziele auf den Boden im Gästebereich.',null)}
let guestSerial=0,paidSerial=0;
function tableFor(c){return furniture.filter(t=>t.kind==='table'&&Math.hypot(t.x-c.x,t.z-c.z)<1.9).sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z))[0]}
const queue=()=>guests.filter(g=>g.stage==='queue');
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function spawn(){if(queue().length>=RULES.queue||guests.length>=RULES.guests)return;const id=guestSerial++,rig=makeGuest(id),group=rig.root,name=npcName(TOWN.seed,'player-guest:'+id);
 const g={group,rig,name,nameTag:attachName(rig,name),seat:null,table:null,angle:0,stage:'queue',order:false,paid:false,patience:RULES.patience,wait:0,sale:0,cashIcon:null,timer:0,time:0,mood:'neutral',meal:null,handFood:null,entered:false,route:[],routeIndex:0,waitSpot:null,retry:0};
 group.position.set(0,.12,guestEntry());playerLot.add(group);group.traverse(o=>{if(o.isMesh)tag(o,name,'guest',g)});g.cashIcon=saleEffect(group);guests.push(g);say('Ein neuer Gast stellt sich an der Theke an.',null)}
function queueFront(){const g=queue()[0];if(!g||!g.entered)return null;return distance(g.group.position,queueSlot(0))<.32?g:null}
function navFree(x,z,seat=null){
 return Math.abs(x)<W()/2-.38&&z>=-1.5&&z<=D()/2-.36&&!restaurantWalls.some(b=>Math.abs(x-b.x)<b.w/2+.24&&Math.abs(z-b.z)<b.d/2+.24)&&!furniture.some(f=>f!==seat&&Math.abs(x-f.x)<(f.kind==='table'?.54:.28)+.23&&Math.abs(z-f.z)<(f.kind==='table'?.54:.28)+.23);
}
function findPath(g,goal,seat=null){
 const step=.5,snap=v=>Math.round(v/step)*step,key=(x,z)=>x+','+z,origin=g.group.position;
 const start={x:snap(origin.x),z:snap(origin.z)},end={x:snap(goal.x),z:snap(goal.z)};
 if(!navFree(end.x,end.z,seat))return null;
 const open=[{...start,c:0,rank:0}],seen=new Map([[key(start.x,start.z),0]]),parents=new Map();let found=null;
 for(let count=0;open.length&&count<1800;count++){
  open.sort((a,b)=>a.rank-b.rank);const cur=open.shift(),k=key(cur.x,cur.z);
  if(k===key(end.x,end.z)){found=cur;break}
  for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){
   const x=cur.x+dx,z=cur.z+dz,nk=key(x,z);if(!navFree(x,z,seat))continue;
   // Prefer paths away from standing customers without making a busy aisle impassable.
   const crowd=guests.some(o=>o!==g&&o.stage!=='leave'&&distance(o.group.position,{x,z})<.65)?2.5:0;
   const c=cur.c+1+crowd;if(seen.has(nk)&&seen.get(nk)<=c)continue;
   seen.set(nk,c);parents.set(nk,cur);open.push({x,z,c,rank:c+Math.abs(x-end.x)/step+Math.abs(z-end.z)/step});
  }
 }
 if(!found)return null;const route=[];
 for(let p=found;key(p.x,p.z)!==key(start.x,start.z);p=parents.get(key(p.x,p.z)))route.unshift({x:p.x,z:p.z});
 if(!route.length||distance(route[route.length-1],goal)>.03)route.push({x:goal.x,z:goal.z});return route;
}
function seatPlan(g){
 const seats=furniture.filter(c=>c.kind==='chair'&&tableFor(c)&&!guests.some(o=>o!==g&&o.seat===c)).sort((a,b)=>distance(a,g.group.position)-distance(b,g.group.position));
 for(const seat of seats){const path=findPath(g,seat,seat);if(path)return {seat,table:tableFor(seat),path}}
 return null;
}
function waitPlan(g){
 const tables=furniture.filter(f=>f.kind==='table'),candidates=[];
 for(let x=Math.ceil((-W()/2+.65)*2)/2;x<=W()/2-.65;x+=.5)for(let z=.5;z<=D()/2-.7;z+=.5){
  const p={x,z};if(Math.abs(x)<1.05||Math.abs(x+1.9)<.65||!navFree(x,z))continue;
  if(guests.some(o=>o!==g&&((o.waitSpot&&distance(o.waitSpot,p)<1.10)||distance(o.group.position,p)<.85)))continue;
  // Leave seats accessible and avoid standing in front of chairs.
  if(furniture.some(f=>f.kind==='chair'&&distance(f,p)<.90))continue;
  const nearest=tables.length?Math.min(...tables.map(t=>distance(t,p))):2.4;
  const crowd=guests.filter(o=>o!==g&&o.waitSpot).reduce((n,o)=>n+Math.max(0,2.1-distance(o.waitSpot,p))*2,0);
  candidates.push({p,score:Math.abs(nearest-1.35)*1.5+crowd+distance(g.group.position,p)*.25});
 }
 candidates.sort((a,b)=>a.score-b.score);
 for(const {p} of candidates.slice(0,36)){const path=findPath(g,p);if(path)return {p,path}}
 return null;
}
function assignSeat(g,plan){g.waitSpot=null;g.seat=plan.seat;g.table=plan.table;g.angle=Math.atan2(g.table.x-g.seat.x,g.table.z-g.seat.z);g.stage='walk';g.timer=0;g.route=plan.path;g.routeIndex=0;}
function assignWait(g,plan){g.seat=g.table=null;g.waitSpot=plan.p;g.stage='walkWait';g.timer=0;g.route=plan.path;g.routeIndex=0;}
function takeOrder(g){if(g.order)return;kitchen.trigger('order');g.order=true;g.mood='happy';g.patience=RULES.patience;say('Bestellung: Burger. Bitte an der Theke ausgeben.','1 × Burger')}
function counterAction(){
 if(state.powered===false)return say('Stromausfall! Gehe zum Generator und stecke dein Kabel ein.','Kein Strom – zum Generator!');
 const g=queueFront();if(!g)return say('Warte, bis der nächste Gast an der Theke steht.','Warte auf den Gast.');if(!g.order){takeOrder(g);return}
 if(state.held!=='Burger')return say('Dieser Gast wartet auf einen Burger.','Burger benötigt.');
 // Reserve a reachable seat or a separate standing position before charging.
 const older=guests.some(o=>o.paid&&['walkWait','waiting'].includes(o.stage));
 const standingOnly=state.tier===0||!furniture.some(c=>c.kind==='chair'&&tableFor(c));
 const plan=state.tier===0||older?null:seatPlan(g),standSpot=state.tier===0?standEatingSpots().find(p=>!guests.some(o=>o!==g&&o.waitSpot&&distance(o.waitSpot,p)<.65)):null;
 const wait=state.tier===0?(standSpot?{p:standSpot,path:[{x:0,z:standSpot.z},standSpot]}:null):plan?null:waitPlan(g);
 if(!plan&&!wait)return say('Gästebereich voll. Warte auf einen freien Platz.','Gästebereich voll.');
 state.held='';state.cash+=RULES.burger;state.served++;business.record('sale',RULES.burger);kitchen.trigger('serve');g.paid=true;g.paidAt=paidSerial++;g.mood='happy';g.sale=2.2;
 const hand=g.rig.arms[0].fore;g.handFood=makeBurger(hand);g.handFood.plate.position.set(0,-.245,.04);g.handFood.plate.scale.setScalar(.85);g.handFood.plate.rotation.x=1.52;
 if(plan)assignSeat(g,plan);else{assignWait(g,wait);if(standingOnly)g.stage='walkStand'}
 save();if(state.tier===0)return say('Burger verkauft! +35 $ – der Gast isst am Stand.',null);say(plan?'Burger verkauft! +35 $ – der Gast sucht seinen Sitzplatz.':'Burger verkauft! +35 $ – der Gast wartet auf einen freien Tisch.',null);
}
function startEating(g){
 if(!g.paid||!g.table)return;g.stage='eat';g.timer=0;g.mood='happy';
 const dx=g.seat.x-g.table.x,dz=g.seat.z-g.table.z,l=Math.max(.001,Math.hypot(dx,dz)),offset=.30/Math.max(Math.abs(dx/l),Math.abs(dz/l),.001);
 g.meal=makeBurger(playerLot);g.meal.plate.position.set(g.table.x+dx/l*offset,.975,g.table.z+dz/l*offset);
 if(g.handFood){g.handFood.plate.rotation.x=0;g.handFood.plate.scale.setScalar(.68);g.handFood.plate.children[0].visible=false;g.handFood.plate.visible=false}
}
function remove(g){disposeName(g.nameTag);if(g.cashIcon)g.cashIcon.material.dispose();playerLot.remove(g.group);if(g.meal)playerLot.remove(g.meal.plate);guests.splice(guests.indexOf(g),1)}
function beginLeave(g){
 const path=findPath(g,{x:0,z:D()/2-.5},g.seat);
 g.seat=g.table=null;g.waitSpot=null;g.stage='leave';g.timer=0;
 g.route=[...(path||[{x:-1.9,z:D()/2-.7},{x:0,z:D()/2-.5}]),{x:0,z:guestEntry()+.15}];g.routeIndex=0;
}
function goOut(g){g.stage='stand';g.timer=0;g.mood='happy';if(g.meal)g.meal.food.visible=false;if(g.handFood)g.handFood.plate.visible=false;}
function turnGuest(g,angle,dt){let a=g.group.rotation.y;let diff=Math.atan2(Math.sin(angle-a),Math.cos(angle-a));g.group.rotation.y=a+diff*Math.min(1,dt*10)}
function walkToward(g,p,dt){
 const dx=p.x-g.group.position.x,dz=p.z-g.group.position.z,l=Math.hypot(dx,dz);if(l<.09)return false;
 turnGuest(g,Math.atan2(dx,dz),dt);const step=Math.min(l,dt*1.35);g.group.position.x+=dx/l*step;g.group.position.z+=dz/l*step;return true;
}
let waitClock=0;
function updateWaiting(dt){
 waitClock-=dt;if(waitClock>0)return;waitClock=.9;
 const waiting=guests.filter(g=>g.paid&&['walkWait','waiting'].includes(g.stage)).sort((a,b)=>a.paidAt-b.paidAt);
 for(const g of waiting){const plan=seatPlan(g);if(plan){assignSeat(g,plan);say('Ein wartender Gast hat einen Sitzplatz gefunden.',null);}else if(g.stage==='waiting'&&g.wait>=90){g.stage='eatStand';g.timer=0}}
}
function advanceGuest(g,dt){
 g.time+=dt;g.timer+=dt;g.sale=Math.max(0,g.sale-dt);if(g.cashIcon)updateSale(g.cashIcon,g.sale);if(['queue','waiting','walkWait'].includes(g.stage))g.wait+=dt;let walk=0,sit=0,eat=0,bite=0;
 // Only unpaid guests can abandon their order. Paid customers stay until they have eaten.
 if(g.stage==='queue'){g.patience-=dt;if(g.patience<20)g.mood='upset';if(g.patience<=0){business.record('lost');review(state,'lost');beginLeave(g);save();say('Ein Gast hat zu lange gewartet. Ansehen −2,5.',null)}}
 if(g.stage==='queue'){
 const index=queue().indexOf(g),q=queueSlot(index),p=g.entered?q:{x:0,z:D()/2-.35};
 const prev=queue()[index-1];const blocked=prev&&distance(prev.group.position,g.group.position)<.77&&prev.group.position.z<g.group.position.z;
 if(!blocked&&walkToward(g,p,dt))walk=1;else if(distance(g.group.position,p)<.10){g.entered=true;turnGuest(g,Math.PI,dt)}
 }else if(['walk','walkWait','walkStand','leave'].includes(g.stage)){
 const p=g.route[g.routeIndex];if(p&&walkToward(g,p,dt))walk=1;else{
  g.routeIndex++;if(g.routeIndex>=g.route.length){if(g.stage==='leave'){remove(g);return}if(g.stage==='walkWait'){g.stage='waiting';g.timer=0}else if(g.stage==='walkStand'){g.stage='eatStand';g.timer=0}else{g.stage='sit';g.timer=0}}
 }
 }else if(g.stage==='waiting'){
  const t=furniture.filter(f=>f.kind==='table').sort((a,b)=>distance(a,g.group.position)-distance(b,g.group.position))[0];
  if(t)turnGuest(g,Math.atan2(t.x-g.group.position.x,t.z-g.group.position.z),dt);
 }else if(g.stage==='eatStand'){eat=1;turnGuest(g,Math.atan2(-g.group.position.x,1-g.group.position.z),dt);bite=Math.max(0,Math.sin(g.timer*3.1));if(g.handFood){g.handFood.plate.rotation.x=0;g.handFood.plate.children[0].visible=false;g.handFood.plate.visible=true;g.handFood.food.scale.setScalar(Math.max(.26,1-g.timer/RULES.eatSeconds))}if(g.timer>=RULES.eatSeconds){review(state,'meal',g.wait);if(g.handFood)g.handFood.plate.visible=false;beginLeave(g);save()}
 }else if(g.stage==='sit'){turnGuest(g,g.angle,dt);sit=T.MathUtils.smoothstep(g.timer,0,.8);if(g.timer>=.8){sit=1;startEating(g)}}
 else if(g.stage==='eat'){sit=1;eat=1;turnGuest(g,g.angle,dt);bite=Math.max(0,Math.sin(g.timer*3.1));if(g.handFood)g.handFood.plate.visible=bite>.45;if(g.meal){g.meal.food.visible=bite<=.45;g.meal.food.scale.setScalar(Math.max(.26,1-g.timer/RULES.eatSeconds))}if(g.timer>=RULES.eatSeconds){const delta=review(state,'meal',g.wait);goOut(g);save();say('Gast fertig. Ansehen '+(delta>=0?'+':'')+delta.toFixed(1),null);}}
 else if(g.stage==='stand'){sit=1-T.MathUtils.smoothstep(g.timer,0,.8);if(g.timer>=.8){if(g.meal){playerLot.remove(g.meal.plate);g.meal=null}beginLeave(g)}}
 const carry=g.paid&&['walk','walkWait','walkStand','waiting','sit'].includes(g.stage)?1:0;
 if(carry&&g.handFood)g.handFood.plate.visible=true;
 poseGuest(g.rig,{time:g.time,walk,sit,eat,mood:g.mood,bite,carry});updateName(g.nameTag,px,pz,debugMode);
}
const ray=new T.Raycaster(),center=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),-.13),point=new T.Vector3();
const marker=new T.Mesh(new T.RingGeometry(.35,.47,24),new T.MeshBasicMaterial({color:0x9effa2,side:T.DoubleSide,depthTest:false}));marker.rotation.x=-Math.PI/2;marker.visible=false;marker.renderOrder=5;playerLot.add(marker);
function target(){ray.setFromCamera(center,camera);ray.far=4;const hits=ray.intersectObjects([shell,plots.root,civic.root,city.market.root,...guests.map(g=>g.group),...furniture.map(f=>f.group)],true);for(const h of hits){let o=h.object,visible=true;for(let p=o;p;p=p.parent)if(!p.visible){visible=false;break}if(visible&&!o.isSprite)return o.userData}return undefined}
function placement(allowInvalid=false){ray.setFromCamera(center,camera);if(!ray.ray.intersectPlane(plane,point)||camera.position.distanceTo(point)>5)return null;const local=worldToLocal(playerSite(),point.x,point.z);let x=Math.round(local.x*2)/2,z=Math.round(local.z*2)/2;const playerLocal=worldToLocal(playerSite(),px,pz);
 const valid=state.tier>0&&Math.abs(x)<=W()/2-.7&&z>=-1.8&&z<=D()/2-.65&&!isReserved(x,z,state.selected==='table'?.55:.35)&&Math.hypot(x-playerLocal.x,z-playerLocal.z)>=.85&&!guests.some(g=>distance(g.group.position,{x,z})<.85||(g.waitSpot&&distance(g.waitSpot,{x,z})<.85))&&!furniture.some(f=>Math.hypot(x-f.x,z-f.z)<(f.kind==='table'||state.selected==='table'?.90:.68))&&state.cash>=prices[state.selected];
 return valid||allowInvalid?{x,z,valid}:null}
function act(){if(menuOpen)return;if(buildMode&&!state.selected)return say('Wähle zuerst ein Möbelstück.','Möbel wählen.');if(state.selected){if(state.tier===0)return say('Möbel kannst du nach dem Bau deines Diners platzieren.','Erst Diner bauen.');const p=placement(),k=state.selected;if(!p)return say('Hier ist kein freier Platz. Ziele auf den Boden.','Kein freier Platz.');if(!canInvest(state.cash,prices[k]))return say('Preis + 20 $ Betriebsreserve nötig.','Betriebsreserve behalten.');furnish(k,p.x,p.z,true,rotation);select('');save();say('Möbel gekauft.',null);return}
 let t=target();if(!t?.type)return say('Ziele auf einen Gast, ein Gerät, ein Kaufschild oder eine öffentliche Station.',null);
 if(t.type==='plot')return plotAction(t.ref);
 if(t.type==='map')return openTownMap();
 if(t.type==='market')return openMarketMenu();
 if(t.type==='sabotageCrate')return power.takeKit();
 if(t.type==='powerSocket')return power.socket(t.ref);
 if(state.powered===false&&['fridge','grill','counter','guest'].includes(t.type))return say('Stromausfall! Gehe zum Generator und stecke dein Kabel ein.','Kein Strom – zum Generator!');
 if(t.type==='rack'){if(state.held==='Burger'&&storedFood.length<RULES.rack){storedFood.push('Burger');state.held='';kitchen.trigger('serve');refreshRack();save();return say('Burger abgelegt. '+storedFood.length+'/3',null)}if(!state.held&&storedFood.length){storedFood.pop();state.held='Burger';kitchen.trigger('pickup');refreshRack();save();return say('Burger von der Ablage aufgenommen.',null)}return say(state.held==='Zutaten'?'Hier können nur fertige Burger abgelegt werden.':storedFood.length===3?'Ablage voll.':'Ablage: '+storedFood.length+'/3 Burger.',state.held==='Zutaten'?'Nur fertige Burger.':storedFood.length===3?'Ablage voll.':null)}
 if(t.type==='counter'&&['Bedienungstheke','Serviertheke'].includes(t.label))return counterAction();
 if(t.type==='guest'){let g=t.ref;if(g.stage==='queue'){if(g!==queueFront())return say('Bediene zuerst den vordersten Gast.','Vordersten Gast bedienen.');return counterAction()}if(g.stage==='eat')return say('Der Gast genießt sein Essen.',null);if(['walkWait','waiting'].includes(g.stage))return say('Der Gast wartet mit seinem Burger auf einen Sitzplatz.',null);return say('Dieser Gast hat bereits bezahlt.',null);}
 if(t.type==='furniture'&&t.ref.kind==='table')return say('Die Gäste bringen ihre Burger selbst zum Tisch.',null);
 if(t.type==='fridge'){if(state.held)return say('Deine Hände sind voll.');if(!takeIngredients(state))return say('Kühlschrank leer! Kaufe Zutaten im Supermarkt.','Leer – Zutaten kaufen.');kitchen.trigger('fridge');state.held='Zutaten';save();say('Zutaten geholt. Noch '+state.ingredients+'/'+fridgeCapacity(state.tier)+' im Kühlschrank. Gehe zum Grill.',null)}
 else if(t.type==='grill'){if(state.held==='Zutaten'&&!state.ready&&!state.cook){kitchen.trigger('grill');state.held='';state.cook=RULES.cookSeconds;save();say('Burger wird gebraten…',null)}else if(state.ready&&!state.held){kitchen.trigger('pickup');state.held='Burger';state.ready=false;save();say('Burger fertig. Gib ihn an der Theke aus.',null)}else say('Grill: Zutaten benötigt oder noch in Arbeit.',state.cook?'Grill läuft.':state.ready?'Hände frei machen.':'Zutaten benötigt.')}
 else say('Gib Burger an der Bedienungstheke aus.',null);
}
function plotAction(id){const p=PLOTS.find(p=>p.id===id);if(!p)return;const owner=land.owner(p);if(owner&&owner!=='player')return say('Dieses Grundstück ist bereits vergeben.');if(state.tier>0)return say('Du hast bereits einen festen Diner. Weitere Filialen folgen später.','Diner vorhanden.');if(!owner){if(land.owned('player'))return say('Du besitzt bereits einen Bauplatz.');if(!canInvest(state.cash,LAND_PRICE))return say('Grundstück: 300 $ + 20 $ Reserve.');if(!confirm('Grundstück '+id.slice(1)+' für '+LAND_PRICE+' $ kaufen?'))return;if(land.buy(id,state)){business.record('investment',LAND_PRICE);plots.sync();mapBoard.draw();save();say('Grundstück gekauft! Spare '+BUILD_PRICE+' $ für den Diner.','Grundstück gekauft.')}return}if(!canInvest(state.cash,BUILD_PRICE))return say('Dinerbau: 500 $ + 20 $ Reserve.');if(guests.some(g=>g.paid&&g.stage!=='leave'))return say('Warte, bis die zahlenden Gäste gegessen haben.','Gäste noch am Essen.');if(!confirm('Für '+BUILD_PRICE+' $ einen Diner bauen und den Stand umziehen?'))return;const built=land.build(state);if(!built)return;business.record('investment',BUILD_PRICE);for(const g of [...guests])remove(g);relocatePlayer(built);rebuild();plots.sync();save();say('Dein eigener Diner ist eröffnet! Jetzt Tische und Stühle kaufen.','Diner eröffnet!')}
function expand(){if(menuOpen||!buildMode)return;if(state.tier===0)return say('Kaufe zuerst ein freies Grundstück am Schild (300 $) und errichte dort einen Diner (500 $).','Grundstück & Diner nötig.');if(state.tier===RULES.maxTier)return say('Größte Restaurantstufe erreicht.');const cost=expandCost(state.tier);if(!canInvest(state.cash,cost))return say('Ausbau: '+cost+' $ + 20 $ Reserve.');state.cash-=cost;business.record('investment',cost);state.tier++;rebuild();for(const g of guests)if(g.stage==='queue')g.entered=true;save();say('Restaurant erfolgreich erweitert!','Ausbau fertig.')}
function collision(x,z){if(Math.abs(x)>TOWN.half||Math.abs(z)>58)return true;const r=.28;return [...walls,...rivalBuildings.bounds(),...[...restaurantWalls,...furniture.map(f=>({x:f.x,z:f.z,w:f.kind==='table'?1.08:.56,d:f.kind==='table'?1.08:.56}))].map(b=>worldBounds(playerSite(),b.x,b.z,b.w,b.d))].some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r)}
function move(dx,dz){if(!collision(px+dx,pz))px+=dx;if(!collision(px,pz+dz))pz+=dz}
const keys=new Set();let stick={x:0,y:0,id:null},look=null;

function setBuildMode(active,announce=true){
 buildMode=active;$('shop').hidden=!active;$('buildLabel').hidden=!active;$('expand').hidden=!active;
 $('buildMode').classList.toggle('active',active);$('buildMode').setAttribute('aria-pressed',String(active));
 if(!active){select('');marker.visible=false}else{$('use').textContent=state.selected?'Platzieren':'Möbel wählen';$('use').disabled=!state.selected}
 if(announce)say(active?'Baumodus aktiv. Wähle ein Möbelstück oder den Ausbau.':'Interaktionsmodus aktiv.',null);
}
function openMarketMenu(){
 if(marketOpen||menuOpen)return;
 resetInput();marketOpen=true;menuOpen=true;
 if(document.pointerLockElement===canvas)document.exitPointerLock?.();
 if(!marketOverlay){marketOverlay=document.createElement('div');marketOverlay.id='marketOverlay';marketOverlay.className='marketOverlay';document.body.appendChild(marketOverlay)}
 marketOverlay.hidden=false;
 marketOverlay.innerHTML='<section class="marketCard" role="dialog" aria-modal="true" aria-labelledby="marketTitle"><div class="marketHeading"><div><small>GROCERY STORE · MAIN STREET</small><h2 id="marketTitle">Burger-Zutaten</h2></div><strong>5 $ / Portion</strong></div><div class="marketStats"><span id="marketStorage"></span><span id="marketCash"></span></div><div class="marketBar"><div id="marketFill"></div></div><p id="marketHint"></p><div class="marketQuantity"><button id="marketMinus" aria-label="Eine Portion weniger">−</button><output id="marketQuantity" aria-live="polite">0</output><button id="marketPlus" aria-label="Eine Portion mehr">+</button><button id="marketMax">Max.</button></div><div class="marketFooter"><button id="marketClose">Zurück</button><button class="primary" id="marketBuy">Kaufen</button></div></section>';
 let qty=maxPurchase(state)>0?1:0;
 const draw=()=>{const cap=fridgeCapacity(state.tier),max=maxPurchase(state);qty=Math.max(max>0?1:0,Math.min(max,qty));
  $('marketStorage').textContent='Kühlschrank: '+state.ingredients+' / '+cap;
  $('marketCash').textContent='Guthaben: '+state.cash+' $';
  $('marketFill').style.width=(state.ingredients/cap*100)+'%';
  $('marketHint').textContent=max?'Wähle die Anzahl der Burger-Portionen. Freie Plätze: '+(cap-state.ingredients):state.ingredients>=cap?'Dein Kühlschrank ist voll.':'Nicht genug Geld für Zutaten.';
  $('marketQuantity').textContent=qty;
  $('marketMinus').disabled=qty<=1;$('marketPlus').disabled=qty>=max;$('marketMax').disabled=max===0||qty===max;
  $('marketBuy').disabled=qty===0;$('marketBuy').textContent=qty?'Kaufen · '+(qty*INGREDIENT_PRICE)+' $':'Kaufen';
 };
 $('marketMinus').onclick=()=>{qty--;draw()};$('marketPlus').onclick=()=>{qty++;draw()};$('marketMax').onclick=()=>{qty=maxPurchase(state);draw()};
 $('marketClose').onclick=closeMarketMenu;
 $('marketBuy').onclick=()=>{if(!purchaseIngredients(state,qty)){draw();return}const bought=qty;business.record('supplies',bought*INGREDIENT_PRICE);save();closeMarketMenu();say(bought+' Portion(en) gekauft. Kühlschrank '+state.ingredients+'/'+fridgeCapacity(state.tier)+'.',null)};
 draw();
}
function closeMarketMenu(){if(!marketOpen)return;marketOpen=false;menuOpen=false;marketOverlay.hidden=true;marketOverlay.replaceChildren();resetInput();last=performance.now()}
function openTownMap(){
 if(!mapBoard||mapOpen)return;
 resetInput();mapOpen=true;menuOpen=true;
 if(document.pointerLockElement===canvas)document.exitPointerLock?.();
 if(!mapOverlay){
  mapOverlay=document.createElement('div');mapOverlay.id='townMapOverlay';mapOverlay.style.cssText='position:fixed;inset:0;z-index:20;background:#142725ed;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:6px;padding:8px;touch-action:manipulation;';
  document.body.appendChild(mapOverlay);
 }
 mapOverlay.replaceChildren();mapBoard.draw();mapBoard.canvas.style.cssText='position:static;max-width:96vw;max-height:calc(100dvh - 60px);width:auto;height:auto;object-fit:contain;display:block;border-radius:6px;';
 mapOverlay.appendChild(mapBoard.canvas);
 const close=document.createElement('button');close.textContent='Zurück zum Spiel';close.style.cssText='min-height:36px;padding:6px 20px;font-weight:bold;background:#e8d6ac;color:#243b38;border:0;border-radius:8px;';close.onclick=closeTownMap;mapOverlay.appendChild(close);mapOverlay.hidden=false;
}
function closeTownMap(){if(!mapOpen)return;mapOpen=false;menuOpen=false;mapOverlay.hidden=true;mapOverlay.replaceChildren();resetInput();last=performance.now()}
function setControls(open){$('controlsPanel').hidden=!open;$('menuButtons').hidden=open;closeSavePanel(false);}
function resetInput(){keys.clear();if(stick.id!==null&&$('stick').hasPointerCapture(stick.id))$('stick').releasePointerCapture(stick.id);clearStick();if(look&&canvas.hasPointerCapture(look.id))canvas.releasePointerCapture(look.id);look=null}
function openMenu(){
 if(hasPlayed)save();resetInput();menuOpen=true;
 if(document.pointerLockElement===canvas)document.exitPointerLock?.();
 $('hud').hidden=true;$('mainMenu').hidden=false;setControls(false);
 $('menuPlay').textContent=hasPlayed||hasSave?'Fortsetzen':'Spielen';
 $('activeSeed').textContent=(hasPlayed||hasSave?'Aktive Welt: ':'Vorschau: ')+TOWN.seed;
 $('seedHint').textContent=hasPlayed||hasSave?'Der eingegebene Seed gilt nur für ein neues Spiel.':'Wähle einen Seed für deine neue Stadt.';
 seedValue();
 $('menuPlay').focus({preventScroll:true});
}
function resumeGame(){setControls(false);menuOpen=false;hasPlayed=true;$('mainMenu').hidden=true;$('hud').hidden=false;resetInput();last=performance.now();renderStats();save();if(!touch)canvas.focus({preventScroll:true});}
// Save management uses textContent, never imported HTML.
function setSaveMessage(message,error=false){
 const el=$('saveMessage');el.textContent=message;el.classList.toggle('saveError',error);
 if(error&&!savePanelOpen){$('saveWarning').textContent=message;$('saveWarning').hidden=false}
}
function closeSavePanel(showButtons=true){
 savePanelOpen=false;$('savePanel').hidden=true;
 if(showButtons)$('menuButtons').hidden=false
}
function formatSave(data){
 const date=data.savedAt?new Date(data.savedAt).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'}):'Älterer Spielstand';
 const minutes=Math.floor((data.playedSeconds||0)/60),time=Math.floor(minutes/60)+' h '+(minutes%60)+' min';
 return ['Roadside Stand','Roadside Diner','Family Diner','Highway Diner','Grand Diner'][data.tier]+' · '+data.cash.toLocaleString('de-DE')+' $ · '+data.served+' Verkäufe · Seed '+data.townSeed+' · '+time+' · '+date
}
function downloadSave(entry){
 try{const blob=new Blob([saves.exportEntry(entry)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='food-tycoon-'+entry.data.townSeed+'-'+Date.now()+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);setSaveMessage('Sicherungsdatei exportiert.')}
 catch(e){setSaveMessage(e.message,true)}
}
function drawSaveList(){
 const list=$('saveList');list.replaceChildren();
 function row(title,entry,i=null,active=false){
  const card=document.createElement('article');card.className='saveEntry';if(i!==null)card.dataset.slot=String(i);
  const titleEl=document.createElement('strong');titleEl.textContent=entry&&!entry.damaged?title+' · '+entry.name:title;card.appendChild(titleEl);
  const meta=document.createElement('div');meta.className='saveMeta';meta.textContent=entry?.damaged?'Beschädigt':entry?formatSave(entry.data):'Leer';card.appendChild(meta);
  const actions=document.createElement('div');actions.className='saveActions';card.appendChild(actions);
  function button(text,action,disabled=false,id=null){const b=document.createElement('button');b.textContent=text;b.disabled=disabled;if(id)b.id=id;b.onclick=action;actions.appendChild(b)}
  if(i!==null){
   button('Speichern',()=>{
    if(entry&&!confirm('Speicherplatz '+i+' überschreiben?'))return;
    const name=prompt('Name des Spielstands',entry&&!entry.damaged?entry.name:'Spielstand '+i);if(name===null)return;
    try{const data=captureSave();saves.writeSlot(i,data,name);setSaveMessage('Spielstand '+i+' gespeichert.');drawSaveList()}catch(e){setSaveMessage('Speichern fehlgeschlagen: '+e.message,true)}
   },!hasPlayed&&!hasSave,'saveSlot'+i);
   if(entry)button('Löschen',()=>{if(confirm('Speicherplatz '+i+' wirklich löschen?'))try{saves.eraseSlot(i);drawSaveList();setSaveMessage('Speicherplatz gelöscht.')}catch(e){setSaveMessage(e.message,true)}},false,'deleteSlot'+i);
  }
  if(entry&&!entry.damaged){
   if(!active)button('Laden',()=>{if(confirm('Diesen Spielstand laden? Die aktuelle Sitzung wird vorher gesichert.'))launchSave(entry.data)},false,i===null?'loadPrevious':'loadSlot'+i);
   button('Export',()=>downloadSave(entry),false,i===null?null:'exportSlot'+i)
  }
  list.appendChild(card)
 }
 try{
  const auto=saves.readActive();row('Autosave',auto?{name:'Aktuelle Sitzung',data:auto}:null,null,true);
  row('Letzte Sitzung',saves.readPrevious());
  for(const {slot,entry} of saves.entries())row('Speicherplatz '+slot,entry,slot);
  $('saveNow').disabled=!hasPlayed&&!hasSave;
 }catch(e){setSaveMessage('Speicher nicht verfügbar: '+e.message,true)}
}
function openSavePanel(){
 if(hasPlayed)save();savePanelOpen=true;$('controlsPanel').hidden=true;$('menuButtons').hidden=true;$('savePanel').hidden=false;
 setSaveMessage(saveError||'Autosave alle 15 Sekunden und bei wichtigen Aktionen.',!!saveError);drawSaveList()
}
function setupSaveMenu(){
 $('menuSaves').onclick=openSavePanel;$('closeSaves').onclick=()=>closeSavePanel();
 $('saveNow').onclick=()=>{if(save()){setSaveMessage('Aktueller Spielstand gesichert.');drawSaveList()}else setSaveMessage(saveError||'Kein aktives Spiel.',true)};
 $('importSave').onclick=()=>$('saveFile').click();
 $('saveFile').addEventListener('change',async e=>{
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  try{if(file.size>512000)throw Error('Datei zu groß.');const item=saves.importEntry(await file.text());const empty=saves.entries().find(x=>!x.entry);if(!empty)throw Error('Alle 5 Speicherplätze belegt. Bitte zuerst einen Platz freigeben.');saves.writeSlot(empty.slot,item.data,item.name);drawSaveList();setSaveMessage('Importiert in Speicherplatz '+empty.slot+'. Zum Laden bitte auswählen.')}catch(err){setSaveMessage('Import fehlgeschlagen: '+err.message,true)}
 });
 const recovery=globalThis.foodSaveRecovery;
 if(recovery==='recovered'||recovery==='damaged'||recovery==='unavailable'){
  $('saveWarning').textContent=recovery==='recovered'?'Autosave aus Sicherung wiederhergestellt.':recovery==='damaged'?'Autosave beschädigt. Lade einen manuellen Spielstand.':'Browserspeicher nicht verfügbar.';
  $('saveWarning').hidden=false
 }
}
function currentGoal(){
 const owned=land.owned('player');
 return nextGoal(state,{owned:!!owned,tables:furniture.filter(f=>f.kind==='table').length,seats:furniture.filter(f=>f.kind==='chair'&&tableFor(f)).length,decor:state.decor,rack:storedFood.length,landPrice:LAND_PRICE,buildPrice:BUILD_PRICE,expandPrice:expandCost(state.tier),open:business.data.open})
}
function renderBusiness(){
 const d=business.data,g=currentGoal(),status=state.powered===false?'Kein Strom':!d.open?'Geschlossen':availableFood(state,storedFood.length)===0?'Kein Vorrat':'Geöffnet';
 $('businessStatus').textContent=status;$('businessStatus').classList.toggle('open',status==='Geöffnet');
 $('businessToggle').textContent=d.open?'Schließen':'Öffnen';$('businessToggle').setAttribute('aria-pressed',String(d.open));
 $('goalText').textContent=g.text+(g.max!==null?' · '+Math.min(g.progress,g.max)+'/'+g.max:'');
 const progress=$('goalProgress');progress.hidden=g.max===null;if(g.max!==null){progress.max=g.max;progress.value=Math.max(0,Math.min(g.progress,g.max))}
 $('businessDay').textContent='Tag '+d.day+' · '+d.today.sold+'/'+d.today.target+' Burger';
 let destination=null;
 if(g.dest==='market')destination=city.market.point;
 if(g.dest==='home')destination=localToWorld(playerSite(),0,D()/2+.8);
 if(g.dest==='generator')destination=civic.socketPoint('player');
 if(g.dest==='plot'){const site=land.owned('player')||PLOTS.filter(p=>!land.owner(p)).sort((a,b)=>Math.hypot(a.x-px,a.z-pz)-Math.hypot(b.x-px,b.z-pz))[0];if(site)destination=localToWorld(site,-site.frontWidth/2+1.15,site.frontDepth/2+.8)}
 const local=worldToLocal(playerSite(),px,pz),atHome=Math.abs(local.x)<W()/2+1&&Math.abs(local.z)<D()/2+1.5;
 const nav=$('goalNav');const distance=destination?Math.hypot(destination.x-px,destination.z-pz):0;nav.hidden=!destination||distance<4||(g.dest==='home'&&atHome);
 let action='';
 if(atHome&&d.open&&state.powered!==false&&g.dest!=='plot'&&availableFood(state,storedFood.length)>0){
  const guest=queueFront();
  action=guest&&!guest.order?'Bestellung aufnehmen':state.held==='Burger'?(guest?'Burger ausgeben':'Auf Gast warten / Ablage'):state.held==='Zutaten'?'Zutaten grillen':state.ready?'Burger vom Grill nehmen':state.cook>0?'Grill läuft · '+Math.ceil(state.cook)+' s':storedFood.length?'Burger von der Ablage nehmen':state.ingredients>0?'Zutaten aus Kühlschrank holen':'';
 }
 $('goalAction').textContent=action;$('goalAction').hidden=!action;
 if(!nav.hidden){const angle=Math.atan2(-(destination.x-px),-(destination.z-pz))-yaw;$('goalArrow').style.transform='rotate('+(-angle*180/Math.PI)+'deg)';$('goalDistance').textContent=Math.round(distance)+' m'}
}
function reportCard(c,title){
 const card=document.createElement('article');card.className='ledgerCard';
 const h=document.createElement('strong');h.textContent=title;card.appendChild(h);
 const metrics=[['Burger verkauft',c.sold+' / '+c.target],['Umsatz',c.revenue+' $'],['Wareneinkauf','−'+c.supplies+' $'],['Investitionen','−'+c.investment+' $'],['Cashflow',totals(c).cashflow+' $'],['Deckungsbeitrag¹',totals(c).margin+' $'],['Verlorene Gäste',c.lost]];
 for(const [label,value] of metrics){const r=document.createElement('div'),a=document.createElement('span'),b=document.createElement('b');a.textContent=label;b.textContent=value;r.append(a,b);card.appendChild(r)}
 return card
}
function openBusinessBook(){
 if(menuOpen)return;resetInput();menuOpen=true;bookOpen=true;
 if(document.pointerLockElement===canvas)document.exitPointerLock?.();
 const d=business.data,list=$('ledgerList');list.replaceChildren(reportCard(d.today,'Tag '+d.day+' · laufend'),...d.history.map(x=>reportCard(x,'Tag '+x.day+' · abgeschlossen')));
 $('ledgerGoal').textContent=currentGoal().text;$('ledgerTime').textContent='Tageswechsel in '+Math.ceil((DAY_SECONDS-d.elapsed)/60)+' min · 5 Minuten aktive Spielzeit pro Tag';
 const ranking=$('ledgerCompetition');ranking.replaceChildren();
 for(const a of [state,...competition.rivals].sort((a,b)=>b.served-a.served)){const row=document.createElement('div'),name=document.createElement('span'),score=document.createElement('b');name.textContent=a.id==='player'?'Dein Diner':a.name;score.textContent=a.served+' Verkäufe · ★ '+Math.round(a.reputation);row.append(name,score);ranking.append(row)}
 $('ledgerOverlay').hidden=false;save()
}
function closeBusinessBook(){bookOpen=false;menuOpen=false;$('ledgerOverlay').hidden=true;resetInput();last=performance.now()}
function setupBusinessUI(){
 $('businessToggle').onclick=()=>{
  if(menuOpen)return;business.setOpen(!business.data.open);
  if(!business.data.open){for(const g of [...queue()]){if(!g.paid){if(!g.entered){remove(g)}else beginLeave(g)}}}
  renderBusiness();save();say(business.data.open?'Verkauf geöffnet.':'Verkauf geschlossen.',null)
 };
 $('businessBook').onclick=openBusinessBook;$('ledgerClose').onclick=closeBusinessBook
}
function seedValue(){
 const seed=parseSeed($('seedInput').value);
 const valid=seed!==null;
 $('seedInput').setAttribute('aria-invalid',String(!valid));
 $('seedError').hidden=valid;
 $('menuNew').disabled=!valid;
 if(!hasPlayed&&!hasSave)$('menuPlay').disabled=!valid;
 else $('menuPlay').disabled=false;
 return seed
}
function launchSave(data){
 if(leavingForNewGame)return;
 // Save the current session first, then replace only the active copy. Manual
 // slots remain untouched and the previous active session is archived.
 if(hasPlayed&&!save()){setSaveMessage(saveError,true);return}
 leavingForNewGame=true;menuOpen=true;resetInput();
 try{saves.switchActive(data)}catch(e){leavingForNewGame=false;setSaveMessage('Weltwechsel fehlgeschlagen: '+e.message,true);return}
 const url=new URL(location.href);url.searchParams.set('seed',String(data.townSeed));url.searchParams.set('start','1');url.searchParams.set('load','1');location.replace(url.href)
}
function newGame(){
 if(leavingForNewGame)return;
 const seed=seedValue();if(seed===null){$('seedInput').focus();return}
 if((hasPlayed||hasSave)&&!confirm('Neue Welt mit Seed '+seed+' starten? Der aktuelle Stand wird als vorherige Sitzung gesichert. Manuelle Spielstände bleiben erhalten.'))return;
 if(!hasPlayed&&!hasSave&&seed===TOWN.seed){resumeGame();return}
 launchSave(freshSave(seed))
}
function playSelected(){if(hasPlayed||hasSave)resumeGame();else newGame()}
function setupSeedMenu(){
 $('debugMode').addEventListener('change',e=>setDebugMode(e.target.checked));setDebugMode(debugMode,false);
 setupSaveMenu();setupBusinessUI();
 $('seedInput').value=String(TOWN.seed);
 $('worldStamp').textContent='v'+GAME_VERSION+' · Seed '+TOWN.seed;
 $('menuVersion').textContent='Browser Edition · v'+GAME_VERSION;
 $('seedInput').addEventListener('input',()=>{ $('seedError').textContent='Bitte eine ganze Zahl von 0 bis 4294967295 eingeben.';seedValue()});
 $('seedInput').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();newGame()}});
 $('randomSeed').onclick=()=>{$('seedInput').value=String(randomSeed(parseSeed($('seedInput').value)));seedValue()};
 seedValue();
}
async function toggleFull(){
 try{if(!document.fullscreenElement){await document.documentElement.requestFullscreen();if(touch&&screen.orientation?.lock)try{await screen.orientation.lock('landscape')}catch(e){console.debug(e)}}else await document.exitFullscreen()}
 catch(e){if(!menuOpen)say('Vollbild wird vom Browser nicht unterstützt.','Vollbild nicht verfügbar.');else $('menuFull').textContent='Vollbild nicht verfügbar';}
}
hasSave=!!initialSave;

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
addEventListener('keydown',e=>{if(e.code==='Escape'&&!e.repeat){if(bookOpen){closeBusinessBook();return}if(marketOpen){closeMarketMenu();return}if(mapOpen){closeTownMap();return}if(menuOpen){if(savePanelOpen){closeSavePanel();return}if(!$('controlsPanel').hidden)setControls(false);else if(hasPlayed)resumeGame()}else if(buildMode)setBuildMode(false);else openMenu();return}if(menuOpen)return;keys.add(e.code);if(e.repeat)return;if(e.code==='KeyE')act();if(e.code==='KeyB')setBuildMode(!buildMode);if(e.code==='KeyU')expand();if(e.code==='KeyR')rotateFurniture();if(e.code==='Digit1')select('table');if(e.code==='Digit2')select('chair');if(e.code==='Digit3')select('plant')});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();clearStick();look=null});document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();if(hasPlayed&&!leavingForNewGame)save()}});
document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{if(!menuOpen&&buildMode)select(b.dataset.buy)});
$('use').onclick=act;$('rotateFurniture').onclick=rotateFurniture;$('expand').onclick=expand;
$('buildMode').onclick=()=>{if(!menuOpen)setBuildMode(!buildMode)};
$('pauseMenu').onclick=openMenu;$('menuPlay').onclick=playSelected;$('menuNew').onclick=newGame;
$('menuControls').onclick=()=>setControls(true);$('closeControls').onclick=()=>setControls(false);
$('full').onclick=toggleFull;$('menuFull').onclick=toggleFull;

addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
let last=performance.now(),hud=0,cityClock=0,autoSaveClock=0;
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
 if(document.hidden)return;
 if(touch&&innerHeight>innerWidth)return;
 if(menuOpen){renderer.render(scene,camera);return;}
 playedSeconds+=dt;
 if(business.tick(dt,state.tier)){save();say('Tagesabrechnung verfügbar – Geschäftsbuch öffnen.','Tag '+business.data.day+' · neuer Geschäftstag')}
 let side=stick.x+(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0),forward=-stick.y+(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0);let n=Math.max(1,Math.hypot(side,forward));side/=n;forward/=n;
 move((Math.cos(yaw)*side-Math.sin(yaw)*forward)*3.6*dt,(-Math.sin(yaw)*side-Math.cos(yaw)*forward)*3.6*dt);
 camera.position.set(px,1.74,pz);camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld();
 if(state.powered!==false&&state.cook>0){state.cook=Math.max(0,state.cook-dt);if(state.cook===0){state.ready=true;save();say('Burger fertig! Am Grill abholen.',null)}}
 competition.tick(dt);power.tick(dt);
 arrival-=dt;if(arrival<=0){arrival=competition.interval(state);const selected=competition.choose(state,canAccept(state,storedFood.length,business.data.open)&&queue().length<Math.min(RULES.queue,availableFood(state,storedFood.length))&&guests.length<RULES.guests);if(selected==='player')spawn();else{const rival=competition.rivals.find(a=>a.id===selected);if(rival)competition.arrive(rival)}}
 cityClock-=dt;if(cityClock<=0){cityClock=1.5;rivalBuildings.sync();plots.sync();civic.sync();mapBoard?.draw()}
 autoSaveClock+=dt;if(autoSaveClock>=15){autoSaveClock=0;save()}
 updateWaiting(dt);for(const g of [...guests])advanceGuest(g,dt);
 const p=state.selected?placement(true):null;marker.visible=!!p;if(p){marker.position.set(p.x,.15,p.z);marker.material.color.setHex(p.valid?0x9effa2:0xff6a69)}
 if(preview){preview.visible=!!p;if(p){preview.position.set(p.x,.12,p.z);preview.rotation.y=rotation;ghostMat.color.setHex(p.valid?0x79ffa4:0xff5555)}}
 hud-=dt;if(hud<=0){hud=.15;const t=target(),label=debugMode?(t?.type==='fridge'?'Kühlschrank · '+state.ingredients+'/'+fridgeCapacity(state.tier)+' Zutaten':t?.label):normalTarget(t);
 $('target').hidden=!label;if(label)$('target').textContent=label;
 renderStats();
 }
 city.tick(dt,px,pz,debugMode);rivalActors.tick(dt,px,pz,debugMode);kitchen.tick(dt,state,Math.min(1,Math.hypot(side,forward)));
 renderer.render(scene,camera);kitchen.render(renderer,camera);
}
if(collision(px,pz)){let p=localToWorld(playerSite(),-2,-2.15);px=p.x;pz=p.z;if(collision(px,pz)){p=localToWorld(playerSite(),0,D()/2+1.1);px=p.x;pz=p.z}}
camera.position.set(px,1.74,pz);camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld();canvas.tabIndex=0;
say(state.notice,null);setBuildMode(false,false);setupSeedMenu();openMenu();$('loading').hidden=true;
 // Consume the explicit new-world request once; regular reloads keep the save.
 const launchURL=new URL(location.href);
 if(launchURL.searchParams.get('start')==='1'){
  if((!hasSave||launchURL.searchParams.get('load')==='1')&&parseSeed(launchURL.searchParams.get('seed'))===TOWN.seed)resumeGame();
  else console.warn('New world launch skipped:',{hasSave,requested:launchURL.searchParams.get('seed'),actual:TOWN.seed});
  launchURL.searchParams.delete('start');launchURL.searchParams.delete('load');try{history.replaceState(null,'',launchURL.href)}catch(e){}
 }
 requestAnimationFrame(frame);
