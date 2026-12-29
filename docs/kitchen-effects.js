import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {makeBurger} from './guest-model.js?v=4';
const cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,12,8),cyl=new T.CylinderGeometry(1,1,1,14);
const materials=new Map();
function material(c){if(!materials.has(c))materials.set(c,new T.MeshLambertMaterial({color:c}));return materials.get(c)}
function part(p,x,y,z,w,h,d,c,geo=cube){const m=new T.Mesh(geo,material(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m}
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
export function createKitchenEffects(scene){
 let root=null,door,patty,finished,steam=[],timerSprite,timerCanvas,timerTexture,timerKey='',doorTime=0,clock=0,reach=0,action='';
 const viewScene=new T.Scene(),viewCamera=new T.PerspectiveCamera(67,1,.025,10);
 viewScene.add(new T.HemisphereLight(0xfff1de,0x829c83,2.1));const light=new T.DirectionalLight(0xfff1d4,2);light.position.set(-1,3,2);viewScene.add(light);
 const hands=group(viewScene),skin=0xe6b088,sleeve=0x516f75,arms=[];
 for(const sign of [-1,1]){
  const arm=group(hands,sign*.40,-.40,-.67);arm.rotation.z=sign*.15;
  const wrist=group(arm,0,.03,-.08);
  part(arm,0,-.045,.22,.102,.105,.34,sleeve,ball);
  part(wrist,0,0,.105,.077,.072,.16,skin,ball);
  part(wrist,0,.015,-.03,.078,.051,.098,skin,ball);
  for(let i=0;i<4;i++){const finger=part(wrist,(i-1.5)*.032,.006,-.104,.020,.023,.052,skin,ball);finger.rotation.x=-.22}
  const thumb=part(wrist,-sign*.083,.006,-.014,.028,.032,.066,skin,ball);thumb.rotation.y=sign*.55;
  arms.push({arm,wrist,sign});
 }
 const food=makeBurger(arms[1].wrist);food.plate.children[0].visible=false;food.plate.position.set(-.04,.061,-.065);food.plate.scale.setScalar(1.05);food.plate.visible=false;
 const ingredients=group(arms[1].wrist,-.04,.04,-.07);
 part(ingredients,0,0,0,.20,.045,.18,0xe8c999);part(ingredients,-.04,.042,0,.069,.023,.069,0xa84c42,cyl);part(ingredients,.055,.04,0,.052,.025,.052,0x7db048,ball);ingredients.visible=false;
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
  for(let i=0;i<arms.length;i++){const a=arms[i],s=a.sign,holding=i===1&&!!state.held,anim=i===1&&reach>0?Math.sin(Math.PI*(1-reach/.55)):0;
   a.arm.position.set(s*(holding?.31:.40),-.40+(holding?.065:0)+Math.sin(clock*9+i*Math.PI)*.014*movement+anim*.13,-.67-anim*.22);a.arm.rotation.x=holding?-.10:-.03+Math.sin(clock*9+i*Math.PI)*.035*movement;a.arm.rotation.z=s*.15;
  }
 }
 function render(renderer,camera){viewCamera.aspect=camera.aspect;viewCamera.fov=camera.fov;viewCamera.updateProjectionMatrix();renderer.autoClear=false;renderer.clearDepth();renderer.render(viewScene,viewCamera);renderer.autoClear=true}
 return {attach,trigger,tick,render};
}
