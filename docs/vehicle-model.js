import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';

// Original, faceted road vehicles. +Z is the front, +Y is up.
// Opaque details are baked into a single vertex-coloured mesh per car.
// Fictional American designs inspired by model years 1953–1959.
// Keep the original type IDs so the seeded traffic system remains compatible.
export const VEHICLES=Object.freeze({
 compact:{length:4.85,width:1.88,belt:1.04,r:.34,axle:1.40,roof:1.58,rearBase:-1.55,rearTop:-.92,frontTop:.42,frontBase:1.18,style:'coupe'},
 sedan:{length:5.25,width:1.96,belt:1.04,r:.35,axle:1.53,roof:1.62,rearBase:-1.77,rearTop:-1.12,frontTop:.50,frontBase:1.24,style:'fins'},
 wagon:{length:5.05,width:1.91,belt:1.02,r:.34,axle:1.48,roof:1.74,rearBase:-2.27,rearTop:-2.13,frontTop:.48,frontBase:1.21,style:'wagon'},
 van:{length:4.86,width:1.87,belt:1.08,r:.36,axle:1.44,roof:1.91,rearBase:-.40,rearTop:-.33,frontTop:.74,frontBase:1.38,style:'pickup'}
});
const trim=0x30383b,rubber=0x24292c,glass=0x415e70,windowEdge=0x28363d,chrome=0xe0e5e3;
const bodyMat=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:30,specular:0x303537});
const wheelMat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
const box=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,16,1);
const wheelCache=new Map(),bodyCache=new Map();
const color=c=>new T.Color(c);
const shade=(c,k)=>color(c).multiplyScalar(k);
function builder(){
 const pos=[],col=[];
 function tri(a,b,c,paint){const v=paint?.isColor?paint:color(paint);for(const p of [a,b,c]){pos.push(...p);col.push(v.r,v.g,v.b)}}
 function quad(a,b,c,d,paint){tri(a,b,c,paint);tri(a,c,d,paint)}
 function shape(geo,x,y,z,w,h,d,paint,rx=0,ry=0,rz=0){
  const q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),m=new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,d)),v=new T.Vector3(),a=geo.attributes.position,ix=geo.index;
  for(let i=0;i<(ix?ix.count:a.count);i+=3){const p=[];for(let j=0;j<3;j++){v.fromBufferAttribute(a,ix?ix.getX(i+j):i+j).applyMatrix4(m);p.push(v.toArray())}tri(...p,paint)}
 }
 function cub(x,y,z,w,h,d,paint,rx=0,ry=0,rz=0){shape(box,x,y,z,w,h,d,paint,rx,ry,rz)}
 function mesh(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g}
 return {tri,quad,shape,cub,mesh}
}
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function inset(a,b,c,d,u,v){return lerp(lerp(a,b,u),lerp(d,c,u),v)}
function pane(B,a,b,c,d,out,paint=glass,u=.075,v=.10){
 const offset=p=>p.map((n,i)=>n+out[i]);
 const p=[inset(a,b,c,d,u,v),inset(a,b,c,d,1-u,v),inset(a,b,c,d,1-u,1-v),inset(a,b,c,d,u,1-v)].map(offset);
 B.quad(...p,windowEdge);
 const inner=[inset(...p,.025,.055),inset(...p,.975,.055),inset(...p,.975,.945),inset(...p,.025,.945)].map(v=>v.map((n,i)=>n+out[i]*.32));
 B.quad(...inner,paint);
 // One restrained highlight along the upper edge of the glass.
 B.quad(lerp(inner[3],inner[0],.025),lerp(inner[2],inner[1],.025),lerp(inner[2],inner[1],.14),lerp(inner[3],inner[0],.14),0x6a8796)
}
function buildBody(spec,paint){
 const B=builder(),{length:L,width:W,belt:Y,r,axle,roof,rearBase,rearTop,frontTop,frontBase,style}=spec,half=W/2,end=L/2;
 const arch=r+.075,centerY=r+.015;
 const sections=new Set([-end,-end+.10,-end+.27,-end+.46,rearBase,frontBase,end-.46,end-.27,end-.10,end]);
 for(const a of [-axle,axle])for(let i=0;i<=12;i++)sections.add(a-arch+2*arch*i/12);
 const zs=[...sections].filter(z=>z>=-end&&z<=end).sort((a,b)=>a-b).filter((z,i,a)=>i===0||z-a[i-1]>.002);
 const ring=z=>{
  const tip=Math.max(0,1-(end-Math.abs(z))/.42),w=half-.115*tip;
  const frontDrop=z>frontBase?.15*Math.max(0,(z-frontBase)/(end-frontBase)):0;
  const rearDrop=z<rearBase?.085*Math.max(0,(rearBase-z)/(end+rearBase)):0;
  const y=Y-frontDrop-rearDrop;
  const delta=Math.min(Math.abs(z-axle),Math.abs(z+axle));
  const lower=delta<arch?Math.max(.24,centerY+Math.sqrt(arch*arch-delta*delta)):.24;
  return [[-w*.73,.24,z],[-w,lower,z],[-w,y-.075,z],[-w*.88,y,z],[w*.88,y,z],[w,y-.075,z],[w,lower,z],[w*.73,.24,z]]
 };
 const rings=zs.map(ring);
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<8;j++){
  const k=(j+1)%8,p=j===7?trim:j===0||j===6?shade(paint,.66):j===3?shade(paint,1.05):paint;
  B.quad(rings[i][j],rings[i+1][j],rings[i+1][k],rings[i][k],p)
 }
 for(let j=1;j<7;j++){B.tri(rings[0][0],rings[0][j],rings[0][j+1],paint);const f=rings.at(-1);B.tri(f[0],f[j+1],f[j],paint)}
 // Closed passenger cabin, sloping windscreens, real pillars and separated panes.
 const baseW=half*.90,roofW=half*(style==='pickup'?.82:.77),by=Y-.005,ty=roof-.065;
 for(const s of [-1,1]){
  const corners=[[-baseW,by,rearBase],[-roofW,ty,rearTop],[-roofW,ty,frontTop],[-baseW,by,frontBase]].map(p=>[Math.abs(p[0])*s,p[1],p[2]]);
  let [a,b,c,d]=corners;
  // Winding differs on opposite sides, while the window strips follow the same profile.
  if(s<0)B.quad(d,c,b,a,paint);else B.quad(a,b,c,d,paint);
  const cuts=style==='coupe'?[0,.55,1]:style==='pickup'?[0,1]:[0,.33,.68,1];
  for(let j=0;j<cuts.length-1;j++){
   const l=cuts[j],h=cuts[j+1],p=[lerp(a,d,l),lerp(a,d,h),lerp(b,c,h),lerp(b,c,l)];
   // On +X the bottom edge points +Z and is followed by +Y: normal -X.
   const ordered=s<0?p:[p[1],p[0],p[3],p[2]];
   pane(B,...ordered,[s*.012,0,0],j===cuts.length-2?0x4c6979:glass,.06,.10)
  }
  for(const z of style==='coupe'||style==='pickup'?[.30]:[.30,-.78]){
   B.cub(s*(half+.014),Y-.155,z,.035,.038,.15,chrome);
   B.cub(s*(half+.003),Y-.29,z-.20,.016,.018,.55,shade(paint,.67))
  }
  // Body-colour door mirrors, black mount and reflective back.
  B.cub(s*(half+.055),Y+.09,frontBase-.18,.16,.055,.10,trim);
  B.cub(s*(half+.15),Y+.11,frontBase-.18,.18,.12,.19,paint,0,s*.12,0);
  B.cub(s*(half+.15),Y+.11,frontBase-.28,.145,.085,.014,0x8097a0);
  for(const z of style==='coupe'||style==='pickup'?[-.25]:[-.45,.65]){if(Math.abs(z)<axle-arch-.07)B.cub(s*(half+.003),Y-.28,z,.012,.34,.018,shade(paint,.66))}
  // Side skirts lie between the wheel arches, never across the wheel openings.
  B.cub(s*(half-.035),.265,0,.09,.08,2*(axle-arch-.045),shade(paint,.58));
 }
 // Front and rear windscreen panels are tilted with the roof silhouette.
 const windshield=[[-baseW,by,frontBase],[baseW,by,frontBase],[roofW,ty,frontTop],[-roofW,ty,frontTop]];
 B.quad(...windshield,paint);pane(B,...windshield,[0,.008,.013],0x526f80,.055,.085);
 const rear=[[baseW,by,rearBase],[-baseW,by,rearBase],[-roofW,ty,rearTop],[roofW,ty,rearTop]];
 B.quad(...rear,paint);pane(B,...rear,[0,.008,-.013],0x415b6b,.065,.09);
 // Roof is a shallow bevelled shell rather than a rectangular glass box.
 const roofRing=(y,w,a,b)=>[[-w,y,a],[-w,y,b],[w,y,b],[w,y,a]];
 const lo=roofRing(ty,roofW,rearTop,frontTop),hi=roofRing(roof,roofW-.035,rearTop+.045,frontTop-.045);
 B.quad(...hi,0xffefd5);for(let i=0;i<4;i++){const j=(i+1)%4;B.quad(lo[i],lo[j],hi[j],hi[i],0xffefd5)}
 // Wide chrome side moulding, two-tone paint and distinctive rear fins.
 for(const s of [-1,1]){
  const x=s*(half-.01);B.cub(x,Y-.14,0,.026,.045,L-.65,chrome);
  if(style!=='pickup')B.cub(x,Y-.235,-.28,.032,.13,L*.54,0xffefd5);
  if(style==='fins'||style==='coupe'){
   const h=style==='fins'?.38:.23,z=-end+.13,zz=-end+1.35;
   const a=[x,Y-.03,zz],b=[x,Y-.08,z],c=[x,Y+h,z],ai=[x-s*.18,Y-.03,zz],bi=[x-s*.18,Y-.08,z],ci=[x-s*.18,Y+h,z];
   B.tri(a,b,c,paint);B.tri(c,b,a,paint);B.tri(ai,ci,bi,paint);B.tri(ai,bi,ci,paint);B.quad(a,c,ci,ai,chrome);B.quad(b,bi,ci,c,paint);
   B.cub(x-s*.06,Y+h-.12,z-.04,.11,.14,.08,0xa52428);
  }
  if(style==='pickup')B.cub(s*(half-.105),Y+.09,-1.34,.16,.19,1.85,paint);
 }
 if(style==='pickup'){B.cub(0,Y+.005,-1.35,W*.78,.035,1.82,0x715547);for(let i=0;i<5;i++)B.cub(-.55+i*.275,Y+.027,-1.35,.025,.02,1.80,chrome);B.cub(0,Y+.10,-end+.10,W*.88,.2,.13,paint)}
 const nose=end-.015,tail=-end+.015;
 B.cub(0,.39,nose, W*.94,.20,.18,chrome);B.cub(0,.40,tail,W*.94,.20,.18,chrome);
 B.cub(0,.54,nose+.062,W*.70,.22,.04,0x263336);
 for(let i=0;i<4;i++)B.cub(0,.454+i*.054,nose+.086,W*.67,.025,.024,chrome);
 for(const s of [-1,1]){
  B.shape(cylinder,s*W*.37,.72,nose+.005,.135,.11,.135,chrome,Math.PI/2);
  B.shape(cylinder,s*W*.37,.72,nose+.067,.107,.04,.107,0xffefca,Math.PI/2);
  B.cub(s*W*.32,.49,nose+.095,.13,.10,.05,0xe5a34b);
  B.cub(s*W*.34,.67,tail-.038,W*.24,.15,.075,0x8e3231);
  B.cub(s*W*.34,.704,tail-.079,W*.215,.06,.014,0xe1574a);
  B.cub(s*W*.27,.631,tail-.079,.12,.046,.014,0xece7c7);
 }
 for(const s of [-1,1]){
  const z=s*(end+.066);
  B.cub(0,.36,z,.44,.125,.015,0x202c2e);B.cub(0,.36,z+s*.012,.39,.092,.01,0xe6e5d6);
  for(let i=0;i<5;i++)B.cub(-.128+i*.062,.36,z+s*.019,.026,.037,.006,0x3f4544);
 }
 B.cub(0,.29,tail-.033,.095,.07,.13,0x596363);
 return B.mesh()
}
function buildWheel(r){
 if(wheelCache.has(r))return wheelCache.get(r);
 const B=builder(),w=.205;
 B.shape(cylinder,0,0,0,r,w,r,rubber,0,0,Math.PI/2);
 // Sidewall, recessed hub, six visible spokes and centre cap on either face.
 for(const s of [-1,1]){
  B.shape(cylinder,s*(w/2+.006),0,0,r*.83,.018,r*.83,0xf3ebd5,0,0,Math.PI/2);
  B.shape(cylinder,s*(w/2+.018),0,0,r*.59,.018,r*.59,0xadb9bd,0,0,Math.PI/2);
  B.shape(cylinder,s*(w/2+.035),0,0,r*.43,.045,r*.43,chrome,0,0,Math.PI/2);
  B.shape(cylinder,s*(w/2+.046),0,0,r*.18,.032,r*.18,0x4e5e62,0,0,Math.PI/2);
 }
 const g=B.mesh();wheelCache.set(r,g);return g
}
export function createVehicle(parent,type='compact',paint=0x4c7ea2){
 const spec=VEHICLES[type]||VEHICLES.compact,key=type+':'+paint,g=new T.Group();g.name='Traffic '+type;parent.add(g);
 if(!bodyCache.has(key))bodyCache.set(key,buildBody(spec,paint));
 g.add(new T.Mesh(bodyCache.get(key),bodyMat));
 const wheels=[],wheelGeo=buildWheel(spec.r);
 for(const s of [-1,1])for(const a of [-1,1]){
  const pivot=new T.Group();pivot.position.set(s*(spec.width/2-.055),spec.r+.015,a*spec.axle);g.add(pivot);
  pivot.add(new T.Mesh(wheelGeo,wheelMat));wheels.push(pivot)
 }
 // Brake light lenses get a dedicated emissive material; no real light sources.
 const brakeMat=new T.MeshBasicMaterial({color:0x9b3735}),brakeGeo=new T.BoxGeometry(spec.width*.215,.06,.018);
 for(const s of [-1,1]){const lens=new T.Mesh(brakeGeo,brakeMat);lens.position.set(s*spec.width*.34,.704,-spec.length/2-.083);g.add(lens)}
 let braking=false;
 function advance(distance,stop=false){
  if(Number.isFinite(distance))for(const w of wheels)w.rotation.x=(w.rotation.x+distance/spec.r)%(Math.PI*2);
  if(braking!==stop){braking=stop;brakeMat.color.setHex(stop?0xff5845:0x9b3735)}
 }
 return {g,wheels,spec,type,advance}
}
