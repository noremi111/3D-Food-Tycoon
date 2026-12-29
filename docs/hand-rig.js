import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';

// Original, welded hand topology. One skinned surface per hand, with four
// connected fingers and a thumb branch. No external model or asset required.
// Coordinates: fingertips face -Z, dorsum +Y, right thumb on -X.
const skin=new T.MeshStandardMaterial({color:0xe6b28b,roughness:.88,metalness:0});
const cloth=new T.MeshStandardMaterial({color:0x516f75,roughness:1});
const cuffMat=new T.MeshStandardMaterial({color:0x3e5a62,roughness:.95});
const nailMat=new T.MeshStandardMaterial({color:0xe9bda4,roughness:.78});
const nailGeo=new T.SphereGeometry(1,8,5);
const V=(x,y,z)=>new T.Vector3(x,y,z);
function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
function sleeveGeo(rings){
 const v=[],idx=[],N=12;
 for(const [z,rx,ry] of rings)for(let i=0;i<N;i++){const a=i*2*Math.PI/N;v.push(Math.cos(a)*rx,Math.sin(a)*ry,z)}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N,c=a+N,d=b+N;idx.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();return g
}
const sleeve=sleeveGeo([[.41,.10,.087],[.28,.092,.080],[.16,.078,.068],[.075,.063,.055]]);
const cuff=sleeveGeo([[.091,.066,.059],[.075,.069,.061],[.050,.064,.057],[.042,.059,.053]]);
const lengths=[.078,.092,.085,.064],radii=[.0108,.0114,.0106,.0092];
function buildRig(){
 const pos=[],indices=[],weights=[],skinIndices=[],bones=[];
 const root=new T.Bone();bones.push(root);
 function vertex(x,y,z,ids=[0],ws=[1]){
  const n=pos.length/3;pos.push(x,y,z);
  for(let i=0;i<4;i++){skinIndices.push(ids[i]??0);weights.push(ws[i]??0)}return n
 }
 function strip(a,b){for(let i=0;i<a.length;i++){const j=(i+1)%a.length;indices.push(a[i],a[j],b[i],a[j],b[j],b[i])}}
 function cap(r,reverse=false){const center=[0,0,0];for(const k of r)for(let j=0;j<3;j++)center[j]+=pos[k*3+j]/r.length;const k=r[0],ids=skinIndices.slice(k*4,k*4+4),ws=weights.slice(k*4,k*4+4),c=vertex(...center,ids,ws);for(let i=0;i<r.length;i++){const j=(i+1)%r.length;indices.push(c,r[reverse?j:i],r[reverse?i:j])}}
 function palmRing(z,width,thick,shape=0){
  const top=[],bottom=[];
  for(let i=0;i<9;i++){
   const t=i/8*2-1,x=t*width;
   const arch=Math.sqrt(Math.max(.12,1-t*t*.86));
   const ridge=shape&&i%2===0&&i!==0&&i!==8?.72:1;
   top.push(vertex(x,thick*arch*ridge,z));
   bottom.push(vertex(x,-thick*arch*(shape?.79:1)*ridge,z));
  }
  return {top,bottom,right:vertex(width,0,z),left:vertex(-width,0,z)};
 }
 const pal=[
  palmRing(.135,.057,.048),palmRing(.073,.051,.041),
  palmRing(.015,.033,.026),palmRing(-.016,.037,.026),
  palmRing(-.040,.047,.027),palmRing(-.066,.049,.024),
  palmRing(-.095,.046,.017,1)
 ];
 const ring=p=>[...p.top,p.right,...p.bottom.slice().reverse(),p.left];
 // Omit two side strips, then weld the thumb to the resulting opening.
 for(let k=0;k<pal.length-1;k++){
  const a=ring(pal[k]),b=ring(pal[k+1]);
  for(let i=0;i<a.length;i++){if((k===3||k===4)&&(i===18||i===19))continue;const j=(i+1)%a.length;indices.push(a[i],a[j],b[i],a[j],b[j],b[i])}
 }
 cap(ring(pal[0]),true);
 const end=pal[pal.length-1],sides=[end.left,vertex(-.023,0,-.095),vertex(0,0,-.095),vertex(.023,0,-.095),end.right];
 const fingers=[];
 function chain(origin,rotation,len,count){
  const base=new T.Bone();base.position.copy(origin);base.rotation.y=rotation;root.add(base);bones.push(base);
  const seg=count===2?[len*.54,len*.46]:[len*.45,len*.32,len*.23];
  const joints=[base],ids=[bones.length-1];
  for(let j=1;j<count;j++){const b=new T.Bone();b.position.z=-seg[j-1];joints[j-1].add(b);bones.push(b);ids.push(bones.length-1);joints.push(b)}
  return {joints,ids,seg,origin,rotation};
 }
 function skinAt(d,s){
  let k=0,edge=0;
  while(k<d.seg.length-1&&s>edge+d.seg[k]){edge+=d.seg[k];k++}
  const blend=.008;
  if(k===0&&s<blend){const t=T.MathUtils.clamp(s/blend,0,1);return [[0,d.ids[0]],[1-t,t]]}
  if(k>0&&s-edge<blend){const t=.5+.5*(s-edge)/blend;return [[d.ids[k-1],d.ids[k]],[1-t,t]]}
  if(k<d.seg.length-1&&edge+d.seg[k]-s<blend){const t=.5*(1-(edge+d.seg[k]-s)/blend);return [[d.ids[k],d.ids[k+1]],[1-t,t]]}
  return [[d.ids[k]],[1]]
 }
 function tube(d,baseRing,len,r,thumb=false){
  let previous=baseRing;
  const samples=[.007];let s=0;
  for(const seg of d.seg){samples.push(s+seg*.52,s+seg);s+=seg}
  samples.push(len+.003);
  const axis=V(-Math.sin(d.rotation),0,-Math.cos(d.rotation)),right=V(Math.cos(d.rotation),0,-Math.sin(d.rotation));
  // Root outline uses the exact shared palm indices. Each following ring
  // has eight vertices with smooth joint weighting.
  for(const dist of [...new Set(samples)].sort((a,b)=>a-b)){
   const tip=dist>=len,scale=tip?(dist>len?.31:.57):1-.27*dist/len;
   const rad=r*scale,ry=rad*.84;
   const pattern=thumb?[[-.72,-.72],[-1,0],[-.72,.72],[0,1],[.72,.72],[1,0],[.72,-.72],[0,-1]]:[[-.72,.72],[0,1],[.72,.72],[1,0],[.72,-.72],[0,-1],[-.72,-.72],[-1,0]];
   const center=d.origin.clone().addScaledVector(axis,dist),[ids,ws]=skinAt(d,Math.min(dist,len));
   const next=pattern.map(([u,v])=>vertex(center.x+right.x*u*rad,center.y+v*ry,center.z+right.z*u*rad,ids,ws));
   strip(previous,next);previous=next;
  }
  cap(previous); 
 }
 for(let i=0;i<4;i++){
  const x=-.0345+i*.023,d=chain(V(x,0,-.095),0,lengths[i],3);
  const b=i*2,base=[end.top[b],end.top[b+1],end.top[b+2],sides[i+1],end.bottom[b+2],end.bottom[b+1],end.bottom[b],sides[i]];
  tube(d,base,lengths[i],radii[i]);fingers.push(d)
 }
 const thumb=chain(V(-.044,-.001,-.043),.91,.067,2);
 const a=pal[3],b=pal[4],c=pal[5];
 const thumbBase=[a.bottom[0],a.left,a.top[0],b.top[0],c.top[0],c.left,c.bottom[0],b.bottom[0]];
 tube(thumb,thumbBase,.067,.014,true);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndices,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
 const mesh=new T.SkinnedMesh(geo,skin);mesh.add(root);mesh.bind(new T.Skeleton(bones));mesh.frustumCulled=false;
 // Nails are subtle rigid accents on the distal bones, not separate finger pieces.
 for(const d of [...fingers,thumb]){const n=new T.Mesh(nailGeo,nailMat),j=d.joints[d.joints.length-1],l=d.seg[d.seg.length-1];n.position.set(0,.0065,-l*.55);n.scale.set(.0055,.0012,l*.30);j.add(n)}
 return {mesh,fingers,thumb,bones,triangles:indices.length/3};
}
export function buildHand(parent,sign){
 const arm=group(parent,sign*.40,-.40,-.67);arm.add(new T.Mesh(sleeve,cloth),new T.Mesh(cuff,cuffMat));
 const wrist=group(arm,0,0,-.076),mirror=group(wrist);mirror.scale.x=sign;
 const rig=buildRig();mirror.add(rig.mesh);
 return {arm,wrist,sign,rig,grip:0,hold:0,roll:0};
}
export function poseHand(h,dt,held,reach,movement,clock,i,action){
 const {sign,arm,wrist,rig}=h,blend=1-Math.exp(-dt*13),holding=!!held;
 h.hold=T.MathUtils.lerp(h.hold,holding?1:0,blend);
 h.grip=T.MathUtils.lerp(h.grip,holding?1:reach*(action==='fridge'?.9:.55),blend);
 h.roll=T.MathUtils.lerp(h.roll,holding?sign*2.88:sign*.26,blend);
 const t=h.hold,g=h.grip,bob=Math.sin(clock*8.5+i*Math.PI)*movement;
 const narrow=held==='Burger'?.275:.30;
 arm.position.set(sign*T.MathUtils.lerp(.39,narrow,t),-.41+t*.082+bob*.012+reach*.11,-.66-reach*.19);
 arm.rotation.x=T.MathUtils.lerp(-.04,-.09,t)+bob*.025;arm.rotation.z=sign*T.MathUtils.lerp(.16,.095,t);
 wrist.rotation.set(T.MathUtils.lerp(-.07,.08,t),sign*T.MathUtils.lerp(.08,-.09,t),h.roll,'XYZ');
 for(let i=0;i<4;i++){
  const d=rig.fingers[i],j=d.joints,base=.13+i*.065,curve=held==='Burger'?.30+i*.085:.43+i*.08;
  j[0].rotation.set(-T.MathUtils.lerp(base+reach*.48,curve,t),-(i-1.5)*(.055-.032*g),0);
  j[1].rotation.x=-T.MathUtils.lerp(base*.85+reach*.58,curve*.80,t);
  j[2].rotation.x=-T.MathUtils.lerp(base*.6+reach*.36,curve*.57,t);
 }
 rig.thumb.joints[0].rotation.set(-.12-.32*g,.91-.30*g,-.09-.12*g);
 rig.thumb.joints[1].rotation.x=-.14-.35*g;
}
