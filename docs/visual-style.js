import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';

// A shared, warm theme-park palette. Geometry is deliberately compact for mobile WebGL.
export const PAL={sky:0xbadbec,grass:0x89ae70,road:0x59666e,paving:0xc9c1b2,cream:0xf2e5c9,plaster:0xe6cba8,teal:0x488b87,petrol:0x345c60,coral:0xc96a50,wood:0xb38150,darkWood:0x805a3b,metal:0x657a7a,leaf:0x719b52};
const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,14,10),cyl=new T.CylinderGeometry(1,1,1,16),plane=new T.PlaneGeometry(1,1);
const materials=new Map();
export function mat(c,kind='matte'){
 const k=kind+':'+c;if(!materials.has(k)){
 const options={color:c};
 let m=kind==='glass'?new T.MeshPhongMaterial({...options,transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide,shininess:110,specular:0xeaf9ff}):kind==='metal'?new T.MeshPhongMaterial({...options,shininess:55,specular:0xbacaca}):new T.MeshLambertMaterial(options);
 materials.set(k,m)}return materials.get(k)
}
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function part(p,x,y,z,w,h,d,c,geo=cube,kind='matte'){const m=new T.Mesh(geo,mat(c,kind));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m}
function glass(p,x,y,z,w,h,d){return part(p,x,y,z,w,h,d,0x89b6c4,cube,'glass')}
function orb(p,x,y,z,w,h,d,c){return part(p,x,y,z,w,h,d,c,sphere)}
let shadowMaterial;
export function contactShadow(p,x,z,w,d,y=.139){
 if(!shadowMaterial){const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const ctx=canvas.getContext('2d');const grad=ctx.createRadialGradient(32,32,1,32,32,31);grad.addColorStop(0,'rgba(49,45,36,.28)');grad.addColorStop(.48,'rgba(49,45,36,.17)');grad.addColorStop(1,'rgba(49,45,36,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);shadowMaterial=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})}
 const m=new T.Mesh(plane,shadowMaterial);m.position.set(x,y,z);m.rotation.x=-Math.PI/2;m.scale.set(w,d,1);m.raycast=()=>{};p.add(m);return m
}
function flowerbox(p,x,y,z,w=1.4){
 part(p,x,y,z,w,.20,.32,0xad6f4a);part(p,x,y+.095,z,w+.06,.06,.36,0xe0aa79);
 for(let i=0;i<5;i++){const xx=x-w*.40+i*w*.20;orb(p,xx,y+.19,z,.15,.13,.14,0x72954f);orb(p,xx+.025,y+.29,z,.067,.067,.067,[0xe5a951,0xf5df96,0xc96a62][i%3])}
}
function windowFrame(p,x,y,z,w,h,accent=PAL.teal,shutters=false){
 part(p,x,y,z,w+.18,h+.18,.13,PAL.cream);
 part(p,x,y,z+.08,w,h,.08,0x547e90,cube,'metal');
 part(p,x,y+.06,z+.13,w*.91,h*.80,.022,0x77a4b1);
 part(p,x,y,z+.16,.065,h,.075,PAL.cream);part(p,x,y-.08,z+.16,w,.055,.075,PAL.cream);
 part(p,x,y-h/2-.055,z+.16,w+.26,.12,.32,0xe4cfae);
 if(shutters)for(const s of [-1,1]){part(p,x+s*(w/2+.24),y,z+.035,.32,h+.05,.11,accent);for(let i=0;i<4;i++)part(p,x+s*(w/2+.24),y-h*.31+i*h*.21,z+.10,.25,.036,.035,PAL.cream)}
}
const roofShape=new T.Shape();roofShape.moveTo(-.5,0);roofShape.lineTo(.5,0);roofShape.lineTo(0,1);roofShape.closePath();
const gable=new T.ExtrudeGeometry(roofShape,{depth:1,bevelEnabled:false});gable.translate(0,0,-.5);
export function createHouse(world,x,z,i,block,rotation=null){
 const p=group(world,x,0,z);p.rotation.y=rotation??(z>0?Math.PI:0);
 const w=7.6,d=7.5,h=4.5+(i%3)*1.25,front=d/2;
 const colors=[0xe8c5a1,0xf0deb1,0xb6cbb3,0xd18c73,0xcfc6b7],accents=[0x648f8a,0x9b6552,0x527b86,0x708d57,0x63778c],roof=[0xa7604b,0x6a7478,0x886354][i%3],accent=accents[i%5];
 part(p,0,h/2,0,w,h,d,colors[i%5]);block(x,z,w,d);
 part(p,0,.24,0,w+.12,.48,d+.12,0xb5aa98);
 part(p,0,h-.14,0,w+.20,.22,d+.20,PAL.cream);
 if(i%3!==1){
  const rise=1.10+(i%2)*.35;part(p,0,h,0,w,rise,d,colors[i%5],gable);
  for(const s of [-1,1]){const a=part(p,s*w/4,h+rise/2,0,Math.hypot(w/2,rise)+.34,.16,d+.52,roof);a.rotation.z=-s*Math.atan2(rise,w/2);part(p,s*(w/2+.07),h-.015,0,.12,.16,d+.56,0x6d5f53)}
  part(p,0,h+rise+.07,0,.24,.15,d+.56,roof);
  part(p,w*.24,h+rise*.6,-d*.22,.55,1.30,.60,0xb38369);part(p,w*.24,h+rise*.6+.68,-d*.22,.67,.15,.70,PAL.cream);
 }else{part(p,0,h+.13,0,w+.45,.26,d+.45,roof);part(p,0,h+.42,front-.05,w,.44,.20,colors[i%5]);part(p,0,h+.66,front-.05,w+.16,.10,.27,PAL.cream)}
 for(const s of [-1,1])part(p,s*(w/2-.15),h/2,front+.04,.25,h,.15,PAL.cream);
 for(let f=0;f<Math.floor(h/2);f++)for(let k=-1;k<=1;k++){if(f===0&&k===0)continue;const yy=1.50+f*2.05;windowFrame(p,k*2.18,yy,front+.02,1.15,1.28,accent,i%2===0);if(f===1&&k!==0)flowerbox(p,k*2.18,yy-.82,front+.28,1.25)}
 part(p,0,1.03,front+.07,1.36,2.06,.14,PAL.cream);part(p,0,1.04,front+.16,1.12,1.88,.12,accent);part(p,0,1.53,front+.24,.73,.60,.04,0x7496a0);part(p,.40,.96,front+.25,.055,.12,.09,0xd5b16a,cube,'metal');
 part(p,0,.095,front+.30,1.65,.18,.62,0xc9bca6);
 for(let s of [-1,1]){part(p,s*.88,1.98,front+.16,.12,.22,.12,0x435b58);orb(p,s*.88,1.91,front+.28,.08,.115,.08,0xffdca2)}
 // Side-facing windows keep the building readable from more than one direction.
 for(const s of [-1,1]){const side=group(p,s*(w/2+.03),0,0);side.rotation.y=s*Math.PI/2;for(let f=0;f<Math.floor(h/2);f++)for(const xx of [-1.9,1.9])windowFrame(side,xx,1.5+f*2.05,0,1.06,1.24,accent,false)}
}
export function addShopTrim(p,w,h,front,accent){
 for(const s of [-1,1]){part(p,s*(w/2-.18),h*.5,front+.07,.27,h,.14,PAL.cream);part(p,s*(w/2-.18),.38,front+.15,.4,.20,.20,0xd5c4aa)}
 part(p,0,h-.25,front+.11,w+.15,.16,.28,PAL.cream);
 for(const x of [-3.1,3.1]){part(p,x,2.23,front+.16,1.95,.10,.23,PAL.cream);part(p,x,2.60,front+.16,.12,.25,.12,accent)}
}
export function makeTreeCrown(p,variant,scale){
 const t=group(p,0,.17,0);t.scale.setScalar(scale);const trunk=0x886647,greens=[[0x6c9b50,0x91b764,0x538347],[0x82a85c,0xa5c774,0x638d50],[0x568b67,0x79ab7c,0x417456],[0x8eaa58,0xb2c577,0x688b43]][variant%4];
 part(t,0,.90,0,.135,1.80,.135,trunk,cyl);part(t,0,.12,0,.20,.24,.20,trunk,cyl);
 for(const s of [-1,1]){const branch=part(t,s*.16,1.32,0,.075,.68,.075,trunk,cyl);branch.rotation.z=-s*.48}
 const shapes=[[[0,2.18,0,.86,1.02,.82],[-.43,1.89,.1,.59,.65,.58],[.45,2.03,-.11,.58,.72,.56]],[[0,2.36,0,.66,1.27,.65],[-.30,1.96,.14,.51,.73,.50],[.29,2.18,-.12,.52,.86,.48]],[[0,2.13,0,1.02,.79,.90],[-.64,1.93,.12,.59,.58,.62],[.63,2.00,-.05,.60,.63,.58],[0,2.49,.18,.64,.65,.58]],[[0,2.21,0,.80,.98,.79],[-.39,2.48,-.10,.55,.69,.52],[.42,1.97,.18,.61,.62,.62],[.16,2.65,.05,.43,.48,.42]]][variant%4];
 shapes.forEach((v,i)=>orb(t,...v,greens[i%3]));return t
}
export function paveStreet(world,crossings=[]){
 const skip=x=>crossings.some(c=>Math.abs(x-c)<4);
 // Instanced slabs: two paving strips and two segmented curbs, one draw call each.
 const m=new T.MeshLambertMaterial({color:0xffffff}),count=120*2*3,tiles=new T.InstancedMesh(cube,m,count),obj=new T.Object3D();let n=0;
 for(const z of [9.7,20.3])for(let row=0;row<3;row++)for(let i=0;i<120;i++){if(skip(-59.5+i))continue;obj.position.set(-59.5+i,.137,z-1+row);obj.scale.set(.975,.035,.975);obj.updateMatrix();tiles.setMatrixAt(n,obj.matrix);tiles.setColorAt(n++,new T.Color([0xd7d0c0,0xded7c7,0xcfc7b8,0xd4cbbc][(i*7+row*3)%4]))}
 tiles.count=n;tiles.instanceMatrix.needsUpdate=true;tiles.instanceColor.needsUpdate=true;tiles.computeBoundingSphere();world.add(tiles);
 const curb=new T.InstancedMesh(cube,mat(0xbcb4a6),240);n=0;for(const z of [11.27,18.73])for(let i=0;i<120;i++){if(skip(-59.5+i))continue;obj.position.set(-59.5+i,.075,z);obj.scale.set(.985,.15,.24);obj.updateMatrix();curb.setMatrixAt(n++,obj.matrix)}curb.count=n;curb.instanceMatrix.needsUpdate=true;curb.computeBoundingSphere();world.add(curb)
}
export function addStreetDetails(p,x,z,variant,block){
 const g=group(p,x,.15,z);
 if(variant%3===0){part(g,0,.30,0,.26,.60,.26,0x48615a,cyl);part(g,0,.63,0,.29,.12,.29,0x354e46,cyl);part(g,0,.61,.24,.20,.09,.04,0x283b36);block(x,z,.56,.56)}
 else if(variant%3===1){part(g,0,.24,0,.42,.48,.42,0xbc8260,cyl);part(g,0,.48,0,.46,.10,.46,0xd3a27c,cyl);for(let i=0;i<5;i++){let a=i*2.4;orb(g,Math.cos(a)*.24,.60,Math.sin(a)*.24,.18,.18,.17,0x759c57);orb(g,Math.cos(a)*.24,.76,Math.sin(a)*.24,.074,.074,.074,[0xf2c66a,0xde8b70,0xf5d99c][i%3])}block(x,z,.90,.90)}
 else{part(g,0,.38,0,.075,.76,.075,0x49615b,cyl);part(g,0,.82,0,.11,.14,.11,0xe5cc8b,cyl);part(g,0,.12,0,.14,.24,.14,0x65766c,cyl);block(x,z,.28,.28)}
}
function label(p,lines,x,y,z,w,h,bg,fg=0xfff0cc,rotation=0){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;const c=canvas.getContext('2d');
 c.fillStyle='#'+bg.toString(16).padStart(6,'0');c.fillRect(0,0,768,256);c.strokeStyle='#e7c68a';c.lineWidth=7;c.strokeRect(12,12,744,232);
 c.fillStyle='#'+fg.toString(16).padStart(6,'0');c.textAlign='center';c.textBaseline='middle';lines.forEach((line,i)=>{c.font=(i===0?'bold 57px':'500 33px')+' system-ui';c.fillText(line,384,lines.length===1?128:68+i*65,690)});
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);m.rotation.y=rotation;m.userData.ownedVisual=true;p.add(m);return m
}
export function disposeVisuals(root){root.traverse(o=>{if(o.userData.ownedVisual){o.material.map?.dispose();o.material.dispose();o.geometry.dispose()}if(o.userData.ownedTile){o.material.dispose();o.dispose()}})}
export function dinerArchitecture(shell,w,d,tier,block,kitchenLayout={grill:{x:-1.3,z:-3.35}}){
 const p=group(shell);const accent=[0,0xb95c42,0x478d89,0x547c63,0x3e6474][tier],front=d/2,back=-d/2,h=3.3;
 // Continuous floor and grouted, instanced tile surface. Original footprint is retained.
 part(p,0,.045,0,w,.13,d,0xa9a092);
 const n=w*d,tiles=new T.InstancedMesh(cube,new T.MeshLambertMaterial({color:0xffffff}),n);let i=0;const o=new T.Object3D();
 for(let x=0;x<w;x++)for(let z=0;z<d;z++){const zz=-d/2+z+.5;o.position.set(-w/2+x+.5,.117,zz);o.scale.set(.978,.018,.978);o.updateMatrix();tiles.setMatrixAt(i,o.matrix);tiles.setColorAt(i++,new T.Color(zz<-2?((x+z)%2?0xd4d8d1:0xe5e8df):((x+z)%2?0xe8dcc4:0xc5cfc4)))}
 tiles.computeBoundingSphere();tiles.instanceMatrix.needsUpdate=true;tiles.instanceColor.needsUpdate=true;tiles.userData.ownedTile=true;p.add(tiles);
 part(p,0,h/2,back,w,h,.22,PAL.cream);block(0,back,w,.22);
 part(p,0,.48,back+.12,w,.91,.035,0xaec3b6);
 for(const s of [-1,1]){
  const side=s*w/2;part(p,side,h/2,0,.22,h,d,PAL.cream);block(side,0,.22,d);
  part(p,side-s*.12,.48,0,.035,.91,d,0xaec3b6);part(p,side-s*.145,.96,0,.055,.08,d,accent);
  const f=(w-2.2)/2,xx=s*(f/2+1.1);block(xx,front,f,.22);
  part(p,xx,.39,front,f,.78,.22,accent);part(p,xx,2.90,front,f,.80,.22,PAL.cream);
  for(const edge of [xx-f/2+.11,xx+f/2-.11])part(p,edge,1.65,front,.22,1.78,.22,PAL.cream);
  glass(p,xx,1.64,front,f-.42,1.72,.035);
  part(p,xx,.82,front,f,.12,.40,PAL.cream);part(p,xx,2.51,front,f,.12,.32,PAL.cream);
  for(let k=1;k<Math.ceil(f/1.5);k++)part(p,xx-f/2+k*f/Math.ceil(f/1.5),1.65,front,.075,1.65,.14,PAL.cream);
  part(p,xx,.19,front+.13,f,.16,.07,0x8a6e58);
 }
 part(p,0,3.35,0,w+.38,.20,d+.40,0xb4a89a);
 part(p,0,3.52,0,w+.55,.16,d+.55,accent);part(p,0,3.66,front,w+.3,.18,.22,PAL.cream);
 for(const s of [-1,1])part(p,s*1.09,1.45,front,.16,2.90,.30,accent);
 part(p,0,2.63,front,2.2,.22,.30,accent);
 const title=['','FOOD TYCOON','FOOD TYCOON DINER','FOOD TYCOON RESTAURANT','FOOD TYCOON GRAND'][tier];
 label(p,[title,tier===1?'BURGER · IMBISS · TAKE AWAY':'KÜCHE · SERVICE · GENUSS'],0,3.05,front+.24,Math.min(w-1,5.9),.77,0x345c54);
 // Fabric awning, small entry mat, exterior menu. No props obstruct the entry or paid furniture area.
 const strips=Math.floor((w-.5)/.52);for(let i=0;i<strips;i++){const a=part(p,-(strips-1)*.26+i*.52,2.65,front+.59,.52,.09,1.08,i%2?PAL.cream:accent);a.rotation.x=.16;part(p,-(strips-1)*.26+i*.52,2.54,front+1.10,.52,.17,.07,i%2?PAL.cream:accent)}
 part(p,0,.027,front+.65,1.9,.05,.9,0x7d8c72);
 label(p,['BURGER','Frisch vom Grill','35 €'],Math.min(w/2-1.2,2.65),1.43,front+.15,1.30,1.03,0x395b50);
 // Ceiling lighting, kitchen backsplash and trim.
 for(const x of [-w*.26,w*.26])for(const z of [-d*.26,d*.23]){part(p,x,3.10,z,.045,.36,.045,0x697b72,cyl);part(p,x,2.94,z,.34,.19,.34,accent,cyl);orb(p,x,2.83,z,.22,.055,.22,0xffe6a8)}
 const light=new T.PointLight(0xffe5b6,9,10,2);light.position.set(0,2.65,-1);p.add(light);
 part(p,0,1.04,back+.15,w-.36,.09,.05,accent);
 // Wall signage is out of the walkable area; guest furniture remains entirely player-owned.
 label(p,['MENÜ','BURGER   35 €','Frisch zubereitet'],.15,2.59,back+.16,3.2,1.13,0x38594e);
 label(p,['GUTEN APPETIT'],w/2-.16,2.13,1.55,1.52,.62,accent,0xfff0cc,-Math.PI/2);
 label(p,['TAKE AWAY'], -w/2+.16,2.13,1.55,1.52,.62,0x537b70,0xfff0cc,Math.PI/2);
 // Extractor directly above the existing grill, fixed to kitchen side of room.
 part(p,kitchenLayout.grill.x,2.73,kitchenLayout.grill.z,1.70,.30,1.02,0xb2c1bd,cube,'metal');
 part(p,kitchenLayout.grill.x,2.97,kitchenLayout.grill.z-.06,.47,.30,.40,0x9eaeaa,cube,'metal');
 for(let i=0;i<5;i++)part(p,kitchenLayout.grill.x-.56+i*.28,2.555,kitchenLayout.grill.z,.18,.04,.67,0x657a76);
 // Simple wall-mounted storage stays behind equipment.
 part(p,2.65,2.0,back+.31,1.6,.085,.38,PAL.wood);
 for(let i=0;i<4;i++)part(p,2.10+i*.30,2.17,back+.31,.085,.25,.085,i%2?0xc4774c:0xe6c57f,cyl);
 return p
}
export function decorateCounter(p,x,z,tag){
 const front=z+.61;
 for(let i=0;i<6;i++)part(p,x-.70+i*.28,.56,front-.045,.09,.78,.08,PAL.teal);
 const register=part(p,x-.48,1.31,z+.10,.39,.16,.30,0x425653);tag(register,'Serviertheke','counter');
 const screen=part(p,x-.48,1.43,z+.04,.34,.11,.22,0x718f88);tag(screen,'Serviertheke','counter');
 for(const [offset,c] of [[.12,0xd66a48],[.35,0xe9bd54]]){const b=part(p,x+offset,1.34,z+.15,.078,.28,.078,c,cyl);tag(b,'Serviertheke','counter');part(p,x+offset,1.51,z+.15,.035,.07,.035,0xf1dfbc,cyl)}
 for(let i=0;i<4;i++)part(p,x+.65,1.22+i*.035,z+.03,.18,.035,.18,0xeee2ca,cyl);
}
