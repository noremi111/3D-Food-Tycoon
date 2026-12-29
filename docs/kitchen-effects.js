import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {makeBurger} from './guest-model.js?v=8.3';
const cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,12,8),cyl=new T.CylinderGeometry(1,1,1,14);
const materials=new Map();
function material(c){if(!materials.has(c))materials.set(c,new T.MeshLambertMaterial({color:c}));return materials.get(c)}
function part(p,x,y,z,w,h,d,c,geo=cube){const m=new T.Mesh(geo,material(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m}
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
// Hand and forearm meshes share a small number of ring geometries.
// Local -Z points toward the fingertips; +Y is the back of the hand.
const handMeshes=new Map(),handSkin=0xe6b28b,nailColor=0xeec4aa;
function ringMesh(key,rings,sides=8){
 if(handMeshes.has(key))return handMeshes.get(key);
 const vertices=[],indices=[];
 for(const [z,rx,ry,cx=0,cy=0] of rings)for(let i=0;i<sides;i++){
  const a=i*Math.PI*2/sides;vertices.push(cx+Math.cos(a)*rx,cy+Math.sin(a)*ry,z);
 }
 for(let r=0;r<rings.length-1;r++)for(let i=0;i<sides;i++){
  const a=r*sides+i,b=r*sides+(i+1)%sides,c=a+sides,d=b+sides;
  // Rings progress toward -Z, so wind each strip outward.
  indices.push(a,c,b,b,c,d);
 }
 for(let i=1;i<sides-1;i++){indices.push(0,i,i+1);const n=(rings.length-1)*sides;indices.push(n,n+i+1,n+i)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();handMeshes.set(key,geo);return geo;
}
function shaped(p,key,rings,color,sides=8){const mesh=new T.Mesh(ringMesh(key,rings,sides),material(color));p.add(mesh);return mesh}
function digit(p,index,sign,length,width,thumb=false){
 const base=group(p);
 const lengths=thumb?[length*.52,length*.48]:[length*.44,length*.32,length*.24];
 const joints=[];let parent=base;
 for(let j=0;j<lengths.length;j++){
  const len=lengths[j],r=width*(1-j*.15);
  const pivot=group(parent,0,0,j? -lengths[j-1]:0);
  // Overlapping beveled segments maintain a continuous silhouette at bends.
  shaped(pivot,'digit-'+index+'-'+j,[[.006,r*.83,r*.78],[0,r,r*.86],[-len*.64,r*.91,r*.80],[-len+.002,r*.75,r*.68],[-len-.003,r*.48,r*.46]],handSkin,8);
  if(j===lengths.length-1){
   const nail=part(pivot,0,r*.69,-len*.59,r*.59,.0017,len*.30,nailColor,ball);
   nail.rotation.x=.05;
  }
  joints.push(pivot);parent=pivot;
 }
 return {base,joints,thumb,sign};
}
function buildHand(parent,sign){
 const arm=group(parent,sign*.40,-.40,-.67);
 // Tapered fabric sleeve, folded cuff and exposed wrist.
 shaped(arm,'sleeve',[[.36,.108,.096],[.25,.100,.087],[.12,.084,.075],[.065,.070,.062]],0x516f75,10);
 shaped(arm,'cuff',[[.087,.076,.068],[.073,.078,.069],[.044,.070,.062],[.036,.068,.060]],0x38575e,10);
 shaped(arm,'forearm',[[.058,.061,.053],[.006,.052,.045],[-.045,.038,.033],[-.079,.034,.027]],handSkin,10);
 const wrist=group(arm,0,.0,-.076);
 // A flattened palm with narrower wrist and knuckles, rather than a sphere.
 shaped(wrist,'palm',[[.021,.030,.023],[.0,.037,.026],[-.033,.048,.027],[-.078,.049,.023],[-.102,.044,.020],[-.111,.036,.014]],handSkin,10);
 // A soft thumb pad is part of the silhouette on the inner edge.
 const pad=part(wrist,-sign*.030,-.014,-.040,.028,.021,.044,handSkin,ball);pad.rotation.y=-sign*.24;
 const fingers=[],lengths=[.085,.096,.089,.068],widths=[.0115,.0118,.011,.0095];
 for(let i=0;i<4;i++){
  const d=digit(wrist,i,sign,lengths[i],widths[i]);
  d.base.position.set(sign*(-.034+i*.022),-.001,-.102+(i===3?.010:i===0?.004:0));fingers.push(d);
 }
 const thumb=digit(wrist,4,sign,.067,.015,true);thumb.base.position.set(-sign*.040,-.009,-.038);fingers.push(thumb);
 return {arm,wrist,sign,fingers,grip:0,roll:0,reachBlend:0};
}
function poseHand(hand,dt,holding,interaction,movement,clock,i){
 const {sign,arm,wrist}=hand,blend=1-Math.exp(-dt*15);
 hand.grip=T.MathUtils.lerp(hand.grip,holding?1:interaction,blend);
 hand.reachBlend=T.MathUtils.lerp(hand.reachBlend,holding?1:0,blend);
 // Palm faces upward to support food; empty hands retain a relaxed pronation.
 hand.roll=T.MathUtils.lerp(hand.roll,holding?sign*2.88:sign*.18,blend);
 const grip=hand.grip,hold=hand.reachBlend,step=Math.sin(clock*9+i*Math.PI)*movement;
 arm.position.set(sign*T.MathUtils.lerp(.40,.285,hold),-.40+hold*.065+step*.012+interaction*.105,-.67-interaction*.21);
 arm.rotation.x=T.MathUtils.lerp(-.035,-.075,hold)+step*.027;
 arm.rotation.z=sign*T.MathUtils.lerp(.17,.10,hold);
 wrist.rotation.set(T.MathUtils.lerp(-.075,.06,hold),sign*T.MathUtils.lerp(.08,-.075,hold),hand.roll,'XYZ');
 for(let n=0;n<hand.fingers.length;n++){
  const d=hand.fingers[n];
  if(d.thumb){
   d.base.rotation.y=sign*(.72-.48*grip);
   d.base.rotation.z=sign*.09;
   d.joints[0].rotation.x=-.19-.26*grip;
   d.joints[1].rotation.x=-.18-.34*grip;
  }else{
   d.base.rotation.y=-sign*(n-1.5)*(.062-.038*grip);
   const curl=T.MathUtils.lerp(.13+.09*n+interaction*.57,.23+.09*n,hold);
   d.joints[0].rotation.x=-curl;
   d.joints[1].rotation.x=-curl*.85;
   d.joints[2].rotation.x=-curl*.62;
  }
 }
}
export function createKitchenEffects(scene){
 let root=null,door,patty,finished,steam=[],timerSprite,timerCanvas,timerTexture,timerKey='',doorTime=0,clock=0,reach=0,action='';
 const viewScene=new T.Scene(),viewCamera=new T.PerspectiveCamera(67,1,.025,10);
 viewScene.add(new T.HemisphereLight(0xfff1de,0x829c83,2.1));const light=new T.DirectionalLight(0xfff1d4,2);light.position.set(-1,3,2);viewScene.add(light);
 const hands=group(viewScene),arms=[buildHand(hands,-1),buildHand(hands,1)];
 // Keep held food attached to the palm but upright relative to the view camera.
 const food=makeBurger(arms[1].wrist);food.plate.children[0].visible=false;food.plate.position.set(0,-.038,-.078);food.plate.scale.setScalar(.97);food.plate.visible=false;
 const ingredients=group(arms[1].wrist,0,-.038,-.078);
 part(ingredients,0,.015,0,.16,.03,.13,0xe8c999);part(ingredients,-.035,.037,0,.057,.017,.057,0xa84c42,cyl);part(ingredients,.043,.039,0,.041,.019,.041,0x7db048,ball);ingredients.visible=false;
 const heldQuat=new T.Quaternion(),inverseQuat=new T.Quaternion();
 function attach(shell,layout={fridge:{x:-3.3,z:-3.35},grill:{x:-1.3,z:-3.35}}){
  if(root){root.traverse(o=>{if(o.isSprite){o.material.map.dispose();o.material.dispose()}else if(o.userData.ownedMaterial)o.material.dispose()});root.removeFromParent()}
  root=group(shell);steam=[];timerKey='';
  const fridge=group(root,layout.fridge.x,.11,layout.fridge.z);
  // Open-front cabinet with shelves; hinged door remains raycastable.
  part(fridge,0,1,-.48,1.25,2,.09,0xb4c7c9);
  for(const s of [-1,1])part(fridge,s*.585,1,0,.08,2,1.05,0xc1d0d0);
  for(const y of [.04,.54,1.02,1.48,1.96])part(fridge,0,y,0,1.15,.07,1.02,0xdbe5df);
  for(let i=0;i<4;i++){part(fridge,-.36+i*.22,.64,-.10,.08,.15,.08,i%2?0xf0cd75:0xd08b53,cyl);part(fridge,-.36+i*.22,1.1,-.06,.09,.04,.10,i%2?0x84aa54:0xbb6753,ball)}
  door=group(fridge,-.625,0,.54);
  part(door,.625,1,0,1.25,2,.085,0xb0c3c6);
  part(door,1.11,1.30,.075,.075,.37,.075,0x53676e);
  part(door,.625,1.42,.05,1.16,.025,.025,0x81999b);
  fridge.traverse(o=>{if(o.isMesh)o.userData={label:'Kühlschrank',type:'fridge'}});
  const grill=group(root,layout.grill.x,1.165,layout.grill.z);
  for(let i=0;i<7;i++)part(grill,-.58+i*.19,-.015,0,.022,.023,.90,0x596062);
  const control=group(grill,0,-.15,.56);for(let i=0;i<3;i++){const k=part(control,-.38+i*.38,0,0,.061,.055,.055,0xbbbdb3,cyl);k.rotation.x=Math.PI/2}
  const raw=group(grill,0,.015,0);patty=part(raw,0,.028,0,.12,.034,.12,0xb26954,cyl);
  const pattyMat=new T.MeshLambertMaterial({color:0xb26954});patty.material=pattyMat;patty.userData.ownedMaterial=true;
  finished=makeBurger(grill);finished.plate.position.y=.018;
  for(let i=0;i<5;i++){const m=new T.MeshBasicMaterial({color:0xfff3db,transparent:true,opacity:.2,depthWrite:false});const puff=new T.Mesh(ball,m);puff.userData.ownedMaterial=true;grill.add(puff);steam.push(puff)}
  grill.traverse(o=>{if(o.isMesh){o.userData={...o.userData,label:'Grill',type:'grill'}}});
  timerCanvas=document.createElement('canvas');timerCanvas.width=256;timerCanvas.height=96;timerTexture=new T.CanvasTexture(timerCanvas);timerTexture.colorSpace=T.SRGBColorSpace;
  timerSprite=new T.Sprite(new T.SpriteMaterial({map:timerTexture,transparent:true,depthTest:true,depthWrite:false}));timerSprite.position.set(0,.66,0);timerSprite.scale.set(.95,.36,1);grill.add(timerSprite);
  patty.visible=finished.plate.visible=timerSprite.visible=false;for(const puff of steam)puff.visible=false;
 }
 function trigger(kind){action=kind;reach=.55;if(kind==='fridge')doorTime=1.65}
 function tick(dt,state,movement){
  clock+=dt;doorTime=Math.max(0,doorTime-dt);reach=Math.max(0,reach-dt);
  if(door){const wanted=doorTime>0?-1.28:0;door.rotation.y=T.MathUtils.lerp(door.rotation.y,wanted,1-Math.exp(-dt*11))}
  if(patty){
   const cooking=state.cook>0;patty.visible=cooking;finished.plate.visible=state.ready;timerSprite.visible=cooking||state.ready;
   if(cooking){const progress=1-state.cook/5;patty.material.color.setHex(0xb26954).lerp(new T.Color(0x653722),T.MathUtils.clamp(progress,0,1));patty.position.y=.028+Math.sin(clock*20)*.003;patty.rotation.y+=dt*.32}
   for(let i=0;i<steam.length;i++){const p=steam[i],phase=(clock*.9+i/steam.length)%1;p.visible=cooking;if(cooking){p.position.set(Math.sin(phase*5+i)*.09,.075+phase*.40,Math.cos(i)*.07);p.scale.setScalar(.025+phase*.065);p.material.opacity=.24*(1-phase)}}
   const key=state.ready?'FERTIG':String(Math.ceil(state.cook));
   if(timerSprite.visible&&key!==timerKey){timerKey=key;const ctx=timerCanvas.getContext('2d');ctx.clearRect(0,0,256,96);ctx.fillStyle=state.ready?'#317d46':'#182c2c';ctx.beginPath();ctx.roundRect(3,5,250,86,22);ctx.fill();ctx.strokeStyle='#fff9e6';ctx.lineWidth=5;ctx.beginPath();ctx.arc(44,48,21,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(44,33);ctx.lineTo(44,48);ctx.lineTo(55,53);ctx.stroke();ctx.fillStyle='#fff9e6';ctx.font='bold 34px system-ui';ctx.textBaseline='middle';ctx.fillText(state.ready?'Fertig':key+' s',82,49);timerTexture.needsUpdate=true}
  }
  food.plate.visible=state.held==='Burger';ingredients.visible=state.held==='Zutaten';
  for(let i=0;i<arms.length;i++){
   const holding=i===1&&!!state.held;
   const anim=i===1&&reach>0?Math.sin(Math.PI*(1-reach/.55)):0;
   poseHand(arms[i],dt,holding,anim,movement,clock,i);
  }
  hands.updateMatrixWorld(true);
  arms[1].wrist.getWorldQuaternion(heldQuat);inverseQuat.copy(heldQuat).invert();
  food.plate.quaternion.copy(inverseQuat);ingredients.quaternion.copy(inverseQuat);
 }
 function render(renderer,camera){viewCamera.aspect=camera.aspect;viewCamera.fov=camera.fov;viewCamera.updateProjectionMatrix();renderer.autoClear=false;renderer.clearDepth();renderer.render(viewScene,viewCamera);renderer.autoClear=true}
 return {attach,trigger,tick,render};
}
