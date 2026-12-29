import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {PLOTS,STAND,LAND_PRICE,BUILD_PRICE} from './land-plots.js?v=10';
import {mat,PAL} from './visual-style.js?v=9';
const cube=new T.BoxGeometry(1,1,1);
function part(p,x,y,z,w,h,d,c){const m=new T.Mesh(cube,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m}
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function sign(p,x,y,z,w,h,lines,bg){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=320;const ctx=canvas.getContext('2d');
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));m.position.set(x,y,z);p.add(m);m.userData.ownedSign=true;
 function draw(lines,bg){ctx.fillStyle=bg;ctx.fillRect(0,0,768,320);ctx.strokeStyle='#f0dfb8';ctx.lineWidth=9;ctx.strokeRect(12,12,744,296);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff4d8';lines.forEach((s,i)=>{ctx.font=(i===0?'bold 49px':'bold 35px')+' system-ui';ctx.fillText(s,384,70+i*81,700)});tex.needsUpdate=true}
 draw(lines,bg);return {m,draw}
}
export function standShell(root,name,color,block){
 part(root,0,.045,0,6,.13,8,0xc0ad95);
 // Open-sided striped stall, with a compact timber service area.
 part(root,0,.18,-2.05,4.9,.26,3.55,0xb09d80);
 for(const x of [-2.4,2.4])for(const z of [-3.65,-.70]){part(root,x,1.42,z,.14,2.68,.14,0x77553b);block(x,z,.14,.14)}
 for(let i=0;i<10;i++){const m=part(root,-2.25+i*.5,2.76,-2.15,.51,.10,3.7,i%2?0xf3e3bb:color);m.rotation.x=-.07}
 part(root,0,2.63,-.23,5.05,.24,.14,color);
 sign(root,0,2.55,-.12,3.25,.68,[name,'FRISCHE BURGER'],'#345c60');
 // Standing area markings keep four takeaway guests clear of the queue.
 for(const x of [-2.1,2.15])for(const z of [1.25,2.6])part(root,x,.116,z,.60,.015,.60,0xd7c8aa).raycast=()=>{};
 for(let i=0;i<4;i++)part(root,0,.116,-.18+i*.95,.58,.012,.075,0xd3ac68).raycast=()=>{};
}
export function createPlotWorld(world,land,getShop){
 const root=group(world),signs=[];
 for(const p of PLOTS){
  const g=group(root,p.x,0,p.z);
  part(g,0,.012,0,p.w,.055,p.d,0xa9b98b);
  for(const s of [-1,1]){part(g,s*(p.w/2-.13),.08,0,.20,.14,p.d,0xc8b483);part(g,0,.08,s*(p.d/2-.13),p.w,.14,.20,0xc8b483)}
  // Sign at front corner, outside the maximum restaurant footprint.
  const x=-p.w/2+.70,z=p.d/2+.65;
  for(const side of [-1,1])part(g,x+side*.66,.74,z,.095,1.48,.10,0x73543c);
  const a=sign(g,x,1.43,z+.075,1.75,1.02,['GRUNDSTÜCK '+p.id.slice(1),'FREI · '+LAND_PRICE+' €','Benutzen zum Kaufen'],'#5e7551');
  a.m.userData={label:'Grundstück '+p.id.slice(1),type:'plot',ref:p.id};
  signs.push({p,a,stamp:''});
  // Gravel access around the plot to the neighboring side street or main road.
  const edge=p.x===0?0:Math.sign(p.x)*29.0,from=p.x===0?0:p.x-Math.sign(p.x)*p.w/2;
  if(p.x!==0)part(root,(edge+from)/2,.035,p.z+p.d/2+.65,Math.abs(edge-from)+.6,.07,1.65,0xc1beb1);
  else{const start=p.z<0?p.z+p.d/2+.65:21.9,end=p.z<0?-5.2:p.z-p.d/2;part(root,0,.035,(start+end)/2,1.8,.07,Math.abs(end-start),0xc1beb1)}
 }
 function sync(){for(const o of signs){const owner=land.owner(o.p),shop=owner?getShop(owner):null,built=shop?.tier>0,stamp=[owner,built].join(':');if(stamp===o.stamp)continue;o.stamp=stamp;const name=owner==='player'?'Dein Grundstück':shop?.name||owner;
  o.a.draw(owner?[name,built?'IMBISS ERRICHTET':'BAUPLATZ · '+BUILD_PRICE+' €',built?'BESETZT':'Benutzen zum Bauen']:['GRUNDSTÜCK '+o.p.id.slice(1),'FREI · '+LAND_PRICE+' €','Benutzen zum Kaufen'],owner?(owner==='player'?'#31774a':'#90463e'):'#5e7551');o.a.m.userData.label=owner?(name+(built?' · bebaut':' · Imbiss bauen')):'Grundstück '+o.p.id.slice(1)+' · '+LAND_PRICE+' €';}}
 sync();return {root,sync}
}
