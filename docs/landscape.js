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
function tunnel(p,side,block){
 const root=group(p,side*54.5,0,15);root.rotation.y=-side*Math.PI/2;
 // Local +Z faces the street; the arch is open and the roadway continues inside.
 const outer=new T.Shape();outer.moveTo(-5.4,0);outer.lineTo(5.4,0);outer.lineTo(5.4,3.0);outer.absarc(0,3.0,5.4,0,Math.PI,false);outer.lineTo(-5.4,0);outer.closePath();
 const hole=new T.Path();hole.moveTo(-3.85,-.06);hole.lineTo(-3.85,2.65);hole.absarc(0,2.65,3.85,Math.PI,0,true);hole.lineTo(3.85,-.06);hole.lineTo(-3.85,-.06);hole.closePath();outer.holes.push(hole);
 const g=new T.ExtrudeGeometry(outer,{depth:1.15,bevelEnabled:false});g.translate(0,0,-.7);
 const arch=new T.Mesh(g,material(0x9e9b8b));root.add(arch);
 const trimShape=new T.Shape();trimShape.moveTo(-4.25,0);trimShape.lineTo(4.25,0);trimShape.lineTo(4.25,2.65);trimShape.absarc(0,2.65,4.25,0,Math.PI,false);trimShape.lineTo(-4.25,0);trimShape.closePath();
 const cut=new T.Path();cut.moveTo(-3.85,-.06);cut.lineTo(-3.85,2.65);cut.absarc(0,2.65,3.85,Math.PI,0,true);cut.lineTo(3.85,-.06);cut.closePath();trimShape.holes.push(cut);
 const trim=new T.Mesh(new T.ExtrudeGeometry(trimShape,{depth:.20,bevelEnabled:false}),material(0xd0c8b3));trim.position.z=.49;root.add(trim);
 box(root,0,.005,-6,7.7,.05,12,0x41484c);box(root,0,3.8,-11.2,8,7.6,.5,0x222a2b);
 for(const s of [-1,1]){box(root,s*4.05,2.4,-5.7,.45,4.8,11,0x505751);box(root,s*5.7,1.6,.05,1.2,3.2,1.2,0xa5a394);box(root,s*4.35,.20,.8,.33,.40,.65,0xd7b34d)}
 box(root,0,6.45,-5.7,8.5,.45,11,0x454b45);
 for(let i=0;i<4;i++){const l=box(root,0,5.9,-1.7-i*2.35,.8,.08,.28,0xffe6a3);l.material=new T.MeshBasicMaterial({color:0xffe6a3})}
 // Low rail only on sidewalks. Cars continue into the dark bore.
 for(const s of [-1,1]){box(root,s*4.65,.53,1.55,.09,1.0,.10,0x788681);box(root,s*5.35,.53,1.55,.09,1.0,.10,0x788681);box(root,s*5,.72,1.55,.85,.07,.07,0x788681)}
 block(side*53.8,15,.55,10.8);
}
export function addLandscape(scene,block){
 const p=group(scene,0,0,0);
 box(p,0,-.28,0,340,.30,340,0x829e68);
 for(let i=0;i<11;i++){const x=-130+i*26;hill(p,x,-92-(i%3)*12,66,54,24+(i*7%16),[0x718f83,0x829b83,0x8ba18e][i%3]);hill(p,x,99+(i%4)*8,66,58,27+(i*11%21),[0x80978e,0x739085,0x91a393][i%3])}
 for(let i=0;i<6;i++)for(const s of [-1,1])hill(p,s*(95+i%2*20),-65+i*27,62,56,24+(i*5%17),0x799478);
 for(const s of [-1,1]){hill(p,s*68,15,28,31,16,0x789565);tunnel(p,s,block)}
 // Distant city blocks, with varied roofs and strips of windows, outside playable area.
 const palette=[0xc9c0ad,0xb7c2b9,0xc3b3a5,0xaebbc1,0xd4c4a8];
 for(const z of [-51,49,66])for(let i=0;i<13;i++){
 const x=(i-6)*10.2+(z===66?4:0),h=5+(i*13+Math.abs(z))%10,w=6+(i%3);
 box(p,x,h/2,z,w,h,7,palette[(i+Math.abs(z))%5]);box(p,x,h+.13,z,w+.25,.26,7.25,0x7d8580);
 for(let floor=1;floor<h-1;floor+=2.1)for(const side of [-1,1])box(p,x,floor,z+side*3.53,w*.76,.65,.065,0x718b90);
 }
}
