import {TOWN} from './town-layout.js?v=13.1';
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {CROSSINGS,dimensions,RULES,tablePosition,seatPosition,plantPosition,grillPosition,reputation} from './competition.js?v=13.1';
import {createHouse,makeTreeCrown,mat,PAL,retroDinerTrim,retroWallbox,disposeVisuals} from './visual-style.js?v=15';
import {PLOTS,STAND,overlapsPlot,LAND_PRICE,BUILD_PRICE,worldBounds} from './land-plots.js?v=13.1';
import {standShell} from './stand-world.js?v=13.1';
const cube=new T.BoxGeometry(1,1,1);
function part(p,x,y,z,w,h,d,c,kind='matte'){const m=new T.Mesh(cube,mat(c,kind));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m}
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function label(p,lines,x,y,z,w,h,bg){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;const c=canvas.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,768,192);c.strokeStyle='#e7d2ab';c.lineWidth=7;c.strokeRect(8,8,752,176);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff3d4';
 lines.forEach((s,i)=>{c.font=(i===0?'bold 57px':'500 30px')+' system-ui';c.fillText(s,384,lines.length===1?96:62+i*71,710)});
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);p.add(m);m.userData.ownedSign=true;return m
}
export function sideStreets(world,block,record,town=TOWN){
 const p=group(world),{mainZ:m,crossings,minZ,maxZ}=town;
 for(const x of crossings){
  part(p,x,.010,(minZ+maxZ)/2,7.5,.045,maxZ-minZ,PAL.road);
  for(const s of [-1,1])for(const [a,b] of [[minZ,m-3.75],[m+3.75,maxZ]]){
   part(p,x+s*4.85,.055,(a+b)/2,2.2,.13,b-a,PAL.paving);
   part(p,x+s*3.86,.078,(a+b)/2,.22,.15,b-a,0xbcb4a6);
  }
  for(let z=minZ+2;z<maxZ-1;z+=5)if(Math.abs(z-m)>5)part(p,x,.041,z,.095,.012,2.0,0xf5e7af);
  for(const s of [-1,1])for(let i=0;i<7;i++){
   part(p,x-3+i,.043,m+s*4.8,.46,.012,1.15,0xf5e7d2);
   part(p,x+s*4.8,.043,m-3+i,1.15,.012,.46,0xf5e7d2);
  }
  for(const z of [minZ,maxZ]){part(p,x,.013,z,10.5,.05,4.0,0x69767b);for(const s of [-1,1])part(p,x+s*4.9,.13,z,.22,.25,3.8,0xbcb4a6)}
 }
 for(const [i,h] of town.homes.entries()){
  createHouse(p,h.x,h.z,i+2,(x,z,w,d)=>{const b=worldBounds(h,0,0,w,d);block(b.x,b.z,b.w,b.d)},h.rotation);
  record(h.x,h.z,h.w,h.d,'Wohnhaus');
 }
 // Approach paths are placed before buildings and use the exact same entrance axis.
 for(const site of town.sites.filter(s=>s.kind==='start'||s.kind==='service'||s.kind==='home')){
  const g=group(p,site.x,0,site.z);g.rotation.y=site.rotation;
  const length=site.kind==='start'?site.frontDepth/2+.18:1.55;
  const z=site.kind==='start'?length/2:site.frontDepth/2+.12;
  part(g,0,.043,z,2.3,.04,length,0xc1beb1).raycast=()=>{};
 }
 return p
}
export function createRivalBuildings(world,rivals){
 const roots=rivals.map(a=>{const root=group(world,a.x,0,a.z);root.rotation.y=a.rotation;return {a,root,tier:0,stamp:''}});
 function rebuild(o){
  const {a,root}=o;root.traverse(m=>{if(m.userData.ownedSign){m.material.map.dispose();m.material.dispose();m.geometry.dispose()}});disposeVisuals(root);root.clear();
  root.position.set(a.x,0,a.z);root.rotation.y=a.rotation;
  const {w,d}=dimensions(a.tier),front=d/2,h=3.45;
  if(a.tier===0){standShell(root,a.name,a.color,()=>{});part(root,0,.65,-1.30,2.9,1.05,.8,0xe2d6c3);part(root,0,1.22,-1.30,3.0,.10,.9,0xffeed0);const gp=STAND.grill,fp=STAND.fridge;part(root,gp.x,.58,gp.z,.95,.94,.70,0xe2d6c3);part(root,gp.x,1.105,gp.z,.95,.13,.70,0x303d3d);part(root,fp.x,.72,fp.z,.78,1.20,.7,0xb4c7c9);part(root,fp.x,.78,fp.z+.36,.10,.35,.08,0x53676e);part(root,2.13,.65,-1.30,1.15,1.05,.85,0x647873);o.stamp=[a.tier,a.tables,a.seats,a.decor].join(':');return}
  part(root,0,.06,0,w,.12,d,0xfff3dc);
  const tiles=new T.InstancedMesh(cube,new T.MeshLambertMaterial({color:0xffffff}),w*d);const tile=new T.Object3D();let index=0;
  for(let i=0;i<w;i++)for(let j=0;j<d;j++){tile.position.set(-w/2+i+.5,.123,-d/2+j+.5);tile.scale.set(.978,.018,.978);tile.updateMatrix();tiles.setMatrixAt(index,tile.matrix);tiles.setColorAt(index++,new T.Color((i+j)%2?0x2f3438:0xfff3dc))}tiles.instanceMatrix.needsUpdate=true;tiles.instanceColor.needsUpdate=true;tiles.computeBoundingSphere();tiles.userData.ownedTile=true;root.add(tiles);
  part(root,0,h/2,-d/2,w,h,.25,0xe7d7b8);
  for(const s of [-1,1]){part(root,s*w/2,h/2,0,.25,h,d,0xe7d7b8);const f=(w-2.0)/2,xx=s*(f/2+1);
   part(root,xx,.42,front,f,.84,.22,a.color);part(root,xx,2.94,front,f,.95,.25,0xe7d7b8);
   part(root,xx,1.65,front,f-.3,1.63,.045,0x78a9b5,'glass');
   for(let j=0;j<=Math.ceil(f/1.5);j++)part(root,xx-f/2+j*f/Math.ceil(f/1.5),1.65,front,.075,1.7,.16,0xf2e5c9);
  }
  part(root,0,h+.1,0,w+.4,.22,d+.4,a.color);part(root,0,3.15,front,w+.2,.43,.22,a.color);
  part(root,0,2.60,front+.55,w+.18,.13,1.08,0xffefd4);part(root,0,2.59,front+1.10,w+.24,.20,.09,a.color);
  retroDinerTrim(root,w,d,a.color,a.name.toUpperCase());retroWallbox(root,w,d);
  part(root,0,.035,front+.6,1.8,.07,1.05,0x9b8e73);
  // Interior silhouettes and paid-for furniture, visible through the shop windows.
  part(root,0,.65,-1.25,3.0,1.05,.8,0xe2d6c3);part(root,0,1.22,-1.25,3.1,.10,.9,0xffeed0);
  const gp=grillPosition(a.tier);part(root,gp.x,.61,gp.z,1.5,.96,1.1,0x687976);part(root,gp.x,1.11,gp.z,1.5,.10,1.1,0x303d3d);for(let i=0;i<7;i++)part(root,gp.x-.58+i*.19,1.17,gp.z,.025,.025,.9,0x929d9e);
  part(root,-3.9,1.11,gp.z,1.25,2,1.05,0xb4c7c9);part(root,-3.9,1.42,gp.z+.54,.11,.44,.10,0x53676e);
  part(root,2.13,.56,-1.25,1.15,.88,.85,0x647873);part(root,2.13,1.04,-1.25,1.23,.10,.93,0xc0cfcb);
  for(let i=0;i<a.tables;i++){const {x,z}=tablePosition(i);part(root,x,.89,z,1.05,.10,1.05,0xe2d6c3);part(root,x,.47,z,.12,.8,.12,0xbac7c8)}
  for(let i=0;i<a.seats;i++){const {x,z}=seatPosition(i);part(root,x,.52,z,.50,.11,.50,a.color);part(root,x,.29,z,.09,.43,.09,0xbac7c8)}
  for(let i=0;i<a.decor;i++){const {x,z}=plantPosition(i,a.tier);part(root,x,.32,z,.40,.42,.40,0xb77854);const g=group(root,x,.32,z);makeTreeCrown(g,i%4,.28)}
  o.tier=a.tier;o.stamp=[a.tier,a.tables,a.seats,a.decor].join(':');
 }
 function sync(){for(const o of roots)if(o.stamp!==[o.a.tier,o.a.tables,o.a.seats,o.a.decor].join(':'))rebuild(o)}
 function bounds(){return rivals.flatMap(a=>{const {w,d}=dimensions(a.tier);
  const local=(x,z,lw,ld)=>worldBounds(a,x,z,lw,ld);
  if(a.tier===0)return [local(0,-1.30,2.9,.8),local(2.13,-1.30,1.15,.85),local(STAND.fridge.x,STAND.fridge.z,.78,.70),local(STAND.grill.x,STAND.grill.z,.95,.70),...[-2.4,2.4].flatMap(x=>[-3.65,-.70].map(z=>local(x,z,.14,.14)))];
  const f=(w-2)/2,xx=f/2+1,gp=grillPosition(a.tier);
  const b=[local(0,-d/2,w,.25),local(-w/2,0,.25,d),local(w/2,0,.25,d),local(-xx,d/2,f,.25),local(xx,d/2,f,.25),local(0,-1.25,3,.8),local(2.13,-1.25,1.15,.85),local(gp.x,gp.z,1.5,1.1),local(-3.9,gp.z,1.25,1.05)];
  for(let i=0;i<a.tables;i++){const p=tablePosition(i);b.push(local(p.x,p.z,1.05,1.05))}
  for(let i=0;i<a.seats;i++){const p=seatPosition(i);b.push(local(p.x,p.z,.5,.5))}
  for(let i=0;i<a.decor;i++){const p=plantPosition(i,a.tier);b.push(local(p.x,p.z,.40,.40))}
  return b})}
 sync();return {sync,bounds}
}
export function makeTownMap(shell,w,d,buildings,rivals,playerTier,tag,playerReputation=()=>50,land=null,playerLocation=()=>({x:0,z:0}),publicBoard=false,playerPowered=()=>true){
 const p=publicBoard?group(shell,0,1.75,0):group(shell,w/2-.17,1.88,playerTier()===0?-.05:2.15);p.rotation.y=publicBoard?0:-Math.PI/2;
 if(!publicBoard&&playerTier()===0){p.scale.setScalar(.68);for(const x of [-1.4,1.4])part(p,x,-1.34,-.10,.12,2.68,.14,0x795b3e)}
 part(p,0,0,-.045,3.25,2.48,.10,0x795b3e);
 const canvas=document.createElement('canvas');canvas.width=1120;canvas.height=830;
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const board=new T.Mesh(new T.PlaneGeometry(3.13,2.35),new T.MeshBasicMaterial({map:tex}));
 board.position.z=.016;p.add(board);board.userData.ownedVisual=true;tag(board,'Stadtplan & Konkurrenz','map');board.userData.ownedVisual=true;
 function draw(){
  const c=canvas.getContext('2d');c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle='#f0e5cd';c.fillRect(0,0,1120,830);
  c.fillStyle='#345c60';c.fillRect(0,0,1120,76);c.fillStyle='#fff4d8';c.font='bold 34px system-ui';c.fillText('STADTPLAN  |  FOOD TYCOON',30,49);
  const x0=50,scale=660/(TOWN.roadHalf*2),y0=120+(638-116*scale)/2,X=x=>x0+(x+TOWN.roadHalf)*scale,Z=z=>y0+(z+58)*scale;
  c.fillStyle='#c1cfad';c.fillRect(x0,120,660,638);
  function rect(x,z,w,d,fill,stroke){c.fillStyle=fill;c.fillRect(X(x-w/2),Z(z-d/2),w*scale,d*scale);if(stroke){c.lineWidth=4;c.strokeStyle=stroke;c.strokeRect(X(x-w/2),Z(z-d/2),w*scale,d*scale)}}
  rect(0,TOWN.mainZ,TOWN.roadHalf*2,13.6,'#ddd4bf');rect(0,TOWN.mainZ,TOWN.roadHalf*2,7.5,'#667579');for(const x of CROSSINGS){rect(x,0,11.9,TOWN.maxZ-TOWN.minZ,'#ddd4bf');rect(x,0,7.5,TOWN.maxZ-TOWN.minZ,'#667579')}
  c.strokeStyle='#f3e5b3';c.lineWidth=1.5;c.setLineDash([6,6]);c.beginPath();c.moveTo(X(-TOWN.roadHalf),Z(TOWN.mainZ));c.lineTo(X(TOWN.roadHalf),Z(TOWN.mainZ));for(const x of CROSSINGS){c.moveTo(X(x),Z(TOWN.minZ));c.lineTo(X(x),Z(TOWN.maxZ))}c.stroke();c.setLineDash([]);
  for(const b of buildings)rect(b.x,b.z,b.w,b.d,b.name==='Wohnhaus'?'#c5b49b':'#9dabad');
  c.textAlign='center';c.font='bold 11px system-ui';c.fillStyle='#384c4a';for(const b of buildings){const names={bank:'Bank',market:'Markt',cinema:'Kino',rental:'Autoverleih',hall:'Gemeindehaus',generator:'Generator'};if(names[b.name])c.fillText(names[b.name],X(b.x),Z(b.z)+4)}
  for(const t of TOWN.trees)rect(t.x,t.z,1.8,1.8,'#748e65');for(const x of [-TOWN.half-1,TOWN.half+1])rect(x,TOWN.mainZ,3,10.8,'#454e50');
  if(land)for(const p of PLOTS){const owner=land.owner(p);rect(p.x,p.z,p.w,p.d,'#a9b98b',owner==='player'?'#278b50':owner?'#bd433e':'#8c805b');c.fillStyle='#44513b';c.font='bold 11px system-ui';c.textAlign='center';c.fillText(p.id.toUpperCase()+(owner?'':' · 300 €'),X(p.x),Z(p.z)+p.d*scale/2-5)}
  const pd=dimensions(playerTier()),pl=playerLocation(),pb=worldBounds(pl,0,0,pd.w,pd.d);rect(pb.x,pb.z,pb.w,pb.d,'#e8dcc5','#278b50');
  for(const a of rivals){const s=dimensions(a.tier),b=worldBounds(a,0,0,s.w,s.d);rect(b.x,b.z,b.w,b.d,'#f1d5bc','#bd433e')}
  c.font='bold 11px system-ui';c.fillStyle='#1f7542';c.textAlign='center';c.fillText(playerTier()===0?'DEIN STAND':'DEIN IMBISS',X(pl.x),Z(pl.z-pb.d/2)-9);
  c.fillStyle='#9e342c';for(const a of rivals)c.fillText(a.name,X(a.x),Z(a.z-worldBounds(a,0,0,dimensions(a.tier).w,dimensions(a.tier).d).d/2)-9);
  c.fillStyle='#53615c';c.font='bold 15px system-ui';c.fillText('Hauptstraße',X(0),Z(TOWN.mainZ)+5);
  for(const [i,x] of CROSSINGS.entries()){const name=i?'Oststraße':'Weststraße';{c.save();c.translate(X(x),Z(-25));c.rotate(-Math.PI/2);c.fillText(name,0,5);c.restore()}}
  c.textAlign='left';c.fillStyle='#345c60';c.font='bold 21px system-ui';c.fillText('N ↑',x0+12,y0+28);
  c.fillStyle='#344d4a';c.font='bold 25px system-ui';c.fillText('KONKURRENZ',745,139);
  c.font='bold 20px system-ui';c.fillStyle='#278b50';c.fillText('Dein Ansehen: '+Math.round(playerReputation())+'/100 · Strom '+(playerPowered()?'AN':'AUS'),745,105);
  let y=182;for(const a of rivals){
   c.fillStyle='#bd433e';c.fillRect(745,y-19,13,22);c.fillStyle='#5e3530';c.font='bold 24px system-ui';c.fillText(a.name,767,y);
   c.font='19px system-ui';c.fillStyle='#344d4a';for(const line of [(a.tier===0?'Stand':'Stufe '+a.tier)+'  ·  '+a.cash+' €','Ansehen: '+Math.round(reputation(a.reputation))+'/100','Verkäufe: '+a.served,'Sitzplätze: '+a.seats+'  ·  Deko: '+a.decor,'Strom: '+(a.powered===false?'AUS':'AN')+' · Zutaten: '+(a.ingredients||0)+'/'+(a.tier===0?4:15)]){y+=31;c.fillText(line,745,y)}y+=40
  }
  c.fillStyle='#278b50';c.fillRect(745,620,15,15);c.fillStyle='#344d4a';c.font='19px system-ui';c.fillText('Eigener Imbiss',770,634);c.fillStyle='#bd433e';c.fillRect(745,655,15,15);c.fillStyle='#344d4a';c.fillText('Konkurrenz',770,669);
  c.fillStyle='#59665d';c.font='17px system-ui';c.fillText('Benutzen: Karte vergrößern',745,727);
  tex.needsUpdate=true
 }
 draw();return {draw,canvas}
}
