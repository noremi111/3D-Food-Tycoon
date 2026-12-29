import {TOWN,seeded} from './town-layout.js?v=13.1';
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
const cube=new T.BoxGeometry(1,1,1),mats=new Map();
function material(c){if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));return mats.get(c)}
function box(p,x,y,z,w,h,d,c){const m=new T.Mesh(cube,material(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m}
function group(p,x,y,z){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function noise(x,z){return Math.sin(x*.087+Math.cos(z*.10)*1.5)*.49+Math.cos(z*.10-x*.055)*.29+Math.sin(x*.19+z*.13)*.13}
function hill(p,x,z,w,d,height,color){
 const geo=new T.PlaneGeometry(w,d,24,16);geo.rotateX(-Math.PI/2);const a=geo.attributes.position;
 for(let i=0;i<a.count;i++){const xx=a.getX(i),zz=a.getZ(i),rad=Math.hypot(xx/(w*.5),zz/(d*.5));const envelope=Math.max(0,1-rad*rad);a.setY(i,height*Math.pow(envelope,1.55)*(.75+.25*noise(xx+x,zz+z)))}
 geo.computeVertexNormals();const m=new T.Mesh(geo,material(color));m.position.set(x,-.1,z);p.add(m);
}
function tunnel(p,side,block,town){
 const root=group(p,side*(town.half+1),0,town.mainZ);root.rotation.y=-side*Math.PI/2;
 // Local +Z faces the street; the arch is open and the roadway continues inside.
 function archShape(outerRadius,innerRadius,outerSpring,innerSpring){
  const shape=new T.Shape();shape.moveTo(-outerRadius,0);shape.lineTo(-outerRadius,outerSpring);
  for(let i=0;i<=24;i++){const t=Math.PI-i*Math.PI/24;shape.lineTo(Math.cos(t)*outerRadius,outerSpring+Math.sin(t)*outerRadius)}
  shape.lineTo(outerRadius,0);shape.lineTo(innerRadius,0);shape.lineTo(innerRadius,innerSpring);
  for(let i=0;i<=24;i++){const t=i*Math.PI/24;shape.lineTo(Math.cos(t)*innerRadius,innerSpring+Math.sin(t)*innerRadius)}
  shape.lineTo(-innerRadius,0);shape.closePath();return shape;
 }
 const g=new T.ExtrudeGeometry(archShape(5.4,3.85,3,2.65),{depth:1.15,bevelEnabled:false});g.translate(0,0,-.7);
 const arch=new T.Mesh(g,material(0x9e9b8b));root.add(arch);
 const trim=new T.Mesh(new T.ExtrudeGeometry(archShape(4.25,3.85,2.65,2.65),{depth:.20,bevelEnabled:false}),material(0xd0c8b3));trim.position.z=.49;root.add(trim);
 box(root,0,.005,-6,7.7,.05,12,0x41484c);box(root,0,3.8,-11.2,8,7.6,.5,0x222a2b);
 for(const s of [-1,1]){box(root,s*4.05,2.4,-5.7,.45,4.8,11,0x505751);box(root,s*5.7,1.6,.05,1.2,3.2,1.2,0xa5a394);box(root,s*4.35,.20,.8,.33,.40,.65,0xd7b34d)}
 box(root,0,6.45,-5.7,8.5,.45,11,0x454b45);
 for(let i=0;i<4;i++){const l=box(root,0,5.9,-1.7-i*2.35,.8,.08,.28,0xffe6a3);l.material=new T.MeshBasicMaterial({color:0xffe6a3})}
 // Low rail only on sidewalks. Cars continue into the dark bore.
 for(const s of [-1,1]){box(root,s*4.65,.53,1.55,.09,1.0,.10,0x788681);box(root,s*5.35,.53,1.55,.09,1.0,.10,0x788681);box(root,s*5,.72,1.55,.85,.07,.07,0x788681)}
 const cn=document.createElement('canvas');cn.width=256;cn.height=128;const ctx=cn.getContext('2d');ctx.fillStyle='#374952';ctx.fillRect(0,0,256,128);ctx.fillStyle='#f6ead2';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 31px system-ui';ctx.fillText('TUNNEL',128,42);ctx.font='bold 18px system-ui';ctx.fillText('KEIN FUSSWEG',128,89);const tex=new T.CanvasTexture(cn);tex.colorSpace=T.SRGBColorSpace;const sign=new T.Mesh(new T.PlaneGeometry(2.4,1.05),new T.MeshBasicMaterial({map:tex}));sign.position.set(0,7.05,.73);root.add(sign);
 block(side*(town.half+.3),town.mainZ,.55,10.8);
}
export function addLandscape(scene,block,record=()=>{},town=TOWN){
 const p=group(scene,0,0,0),rng=seeded(town.seed^0x7f4a7c15);
 box(p,0,-.28,0,440,.30,360,0x829e68);
 for(let i=0;i<13;i++){
  const x=-166+i*28;
  hill(p,x,-94-rng()*15,70,54,24+rng()*18,[0x718f83,0x829b83,0x8ba18e][i%3]);
  hill(p,x,99+rng()*14,70,58,27+rng()*20,[0x80978e,0x739085,0x91a393][i%3]);
 }
 for(const s of [-1,1]){
  for(let i=0;i<6;i++)hill(p,s*(town.half+40+i%2*20),-65+i*27,62,56,24+rng()*15,0x799478);
  hill(p,s*(town.half+16),town.mainZ-10,30,18,16,0x789565);hill(p,s*(town.half+16),town.mainZ+10,30,18,17,0x789565);
  hill(p,s*(town.half+30),town.mainZ,28,33,18,0x789565);tunnel(p,s,block,town);
 }
 // Background skyline is also generated from the seed, beyond the playable area.
 const palette=[0xc9c0ad,0xb7c2b9,0xc3b3a5,0xaebbc1,0xd4c4a8];
 for(const row of [-66,66,79])for(let x=-town.half-8;x<town.half+15;){
  const w=6+rng()*3,h=5+rng()*10,z=row+(rng()-.5)*3;
  box(p,x,h/2,z,w,h,7,palette[Math.floor(rng()*palette.length)]);box(p,x,h+.13,z,w+.25,.26,7.25,0x7d8580);
  for(let floor=1;floor<h-1;floor+=2.1)for(const side of [-1,1])box(p,x,floor,z+side*3.53,w*.76,.65,.065,0x718b90);
  x+=w+2+rng()*2;
 }
 p.updateMatrixWorld(true);
 const buckets=new Map(),inv=p.matrixWorld.clone().invert();
 p.traverse(o=>{if(o.isMesh&&o.geometry===cube&&!o.material.map){const k=o.material.uuid;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o)}});
 for(const list of buckets.values()){if(list.length<3)continue;const inst=new T.InstancedMesh(cube,list[0].material,list.length);list.forEach((o,i)=>{inst.setMatrixAt(i,inv.clone().multiply(o.matrixWorld));o.removeFromParent()});inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();p.add(inst)}

}
