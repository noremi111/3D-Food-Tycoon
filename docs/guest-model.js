import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';

// Shared low-poly geometries and materials keep draw-call overhead predictable.
const ball=new T.SphereGeometry(1,12,9),cyl=new T.CylinderGeometry(1,1,1,12),boxGeo=new T.BoxGeometry(1,1,1),torus=new T.TorusGeometry(1,.23,6,14);
const materials=new Map();
function material(c){if(!materials.has(c))materials.set(c,new T.MeshLambertMaterial({color:c}));return materials.get(c)}
function part(p,x,y,z,w,h,d,c,geo=ball){const m=new T.Mesh(geo,material(c));m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m}
function joint(p,x,y,z){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
export function makeBurger(parent){
 const plate=joint(parent,0,0,0);
 part(plate,0,.012,0,.155,.018,.155,0xf4f3e7,cyl);
 const food=joint(plate,0,.025,0);
 part(food,0,.025,0,.095,.044,.095,0xc17b35);
 part(food,0,.052,0,.10,.018,.10,0x563222,cyl);
 part(food,0,.067,0,.105,.009,.105,0x66a535);
 const cheese=part(food,0,.076,0,.142,.009,.142,0xf9cb43,boxGeo);cheese.rotation.y=.35;
 part(food,0,.085,0,.091,.012,.091,0xd94e35,cyl);
 part(food,0,.108,0,.099,.056,.099,0xe3a252);
 for(let i=0;i<5;i++){const a=i*2.4;part(food,Math.cos(a)*.048,.153,Math.sin(a)*.048,.011,.003,.005,0xffe6b1)}
 return {plate,food};
}
export function makeGuest(index,staff=false){
 const root=new T.Group(),body=joint(root,0,0,0);
 const skin=[0xf1c39b,0xc98d61,0x93603d,0xe0aa80][index%4],hair=[0x4a2d24,0x362a24,0xc68a42,0x282320,0x985434][index%5],shirt=staff?0xf9eed7:[0xb3d4d7,0xd58477,0x9eae80,0xe1c48f,0x446a81,0xd8d0b1][index%6],pants=[0x3e4650,0x51443b,0x77705a][index%3];
 const look=staff?0:index%5;
 const waist=joint(body,0,.91,0),torso=joint(waist,0,0,0);
 part(torso,0,.19,0,.23,.30,.15,shirt);
 part(torso,0,-.015,0,.18,.12,.13,pants);
 part(torso,0,.435,0,.081,.09,.079,skin,cyl);
 // Folded collars, neckties, high waistlines, knitwear and jacket lapels.
 for(const side of [-1,1]){const collar=part(torso,side*.052,.36,.125,.082,.095,.028,0xffefd7,boxGeo);collar.rotation.z=side*.42}
 if(look===1||look===3){part(torso,0,.29,.154,.038,.17,.025,0x933d36,boxGeo);part(torso,0,.37,.154,.044,.045,.032,0x933d36,boxGeo)}
 if(look===2){for(const side of [-1,1]){const lapel=part(torso,side*.10,.24,.14,.074,.24,.026,0x876f53,boxGeo);lapel.rotation.z=-side*.16}}
 part(torso,0,.005,.12,.32,.045,.035,0x60493c,boxGeo);part(torso,0,.005,.146,.065,.048,.025,0xc5ac78,boxGeo);
 for(let i=0;i<3;i++)part(torso,0,.095+i*.075,.151,.012,.012,.011,0xefe1c7);
 const head=joint(torso,0,.49,0);
 part(head,0,.205,0,.219,.245,.196,skin);
 for(const s of [-1,1])part(head,s*.213,.19,0,.045,.068,.039,skin);
 part(head,0,.35,-.035,.225,.124,.198,hair);
 part(head,-.095,.335,.12,.13,.07,.095,hair);
 if(index%3===0)part(head,0,.14,-.16,.19,.22,.11,hair);
 if(index%3===1)part(head,.12,.39,.025,.13,.092,.13,hair);
 if(!staff&&look===1){ // Felt fedora
  part(head,0,.397,0,.29,.025,.25,0x827362,cyl);part(head,0,.49,-.015,.176,.09,.17,0x827362,cyl);part(head,0,.428,-.015,.18,.025,.174,0x483e35,cyl)
 }else if(!staff&&look===3){ // Pompadour / side part
  part(head,-.045,.425,.09,.17,.095,.145,hair);part(head,.065,.38,.14,.11,.06,.10,hair)
 }else if(!staff&&look===4){ // curled bob and period headscarf
  for(const side of [-1,1])part(head,side*.19,.20,-.065,.085,.15,.13,hair);
  part(head,0,.39,-.06,.22,.036,.16,0xc64e45);part(head,.17,.42,-.01,.07,.045,.045,0xc64e45)
 }
 const eyes=[],brows=[];
 for(const s of [-1,1]){
  const eye=joint(head,s*.085,.222,.169);eyes.push(eye);
  part(eye,0,0,0,.054,.064,.03,0xfffdf3);part(eye,0,0,.025,.024,.036,.014,index%2?0x503b28:0x426b78);
  part(eye,0,0,.035,.013,.022,.008,0x202527);part(eye,-.006,.011,.042,.006,.007,.004,0xffffff);
  const brow=part(head,s*.085,.30,.176,.057,.014,.017,hair);brows.push(brow);
 }
 part(head,0,.17,.19,.042,.05,.058,skin);
 const smile=part(head,0,.103,.179,.062,.015,.013,0x733e36);
 const mouth=part(head,0,.103,.18,.045,.027,.014,0x5b302c);mouth.visible=false;
 const cheeks=[];for(const s of [-1,1])cheeks.push(part(head,s*.13,.142,.16,.036,.019,.012,0xd98b75));
 if(index%5===2){for(const s of [-1,1]){const frame=part(head,s*.085,.222,.205,.065,.065,.014,0x3c3934,torus);frame.scale.z=.012}part(head,0,.23,.205,.028,.009,.009,0x3c3934,boxGeo)}
 const arms=[],legs=[];
 for(const s of [-1,1]){
  const upper=joint(torso,s*.225,.33,0);part(upper,0,-.10,0,.092,.16,.09,shirt);if(look===2||look===1)part(upper,0,-.19,0,.093,.027,.093,0xeee2ca,cyl);
  const fore=joint(upper,0,-.23,0);part(fore,0,-.105,0,.064,.13,.065,skin);part(fore,0,-.23,.006,.077,.089,.065,skin);arms.push({upper,fore,s});
  const thigh=joint(waist,s*.107,-.045,0);part(thigh,0,-.19,0,.10,.23,.105,pants);
  const shin=joint(thigh,0,-.40,0);part(shin,0,-.15,0,.082,.19,.085,pants);part(shin,0,-.36,.055,.10,.079,.157,0x3b342e);legs.push({thigh,shin});
 }
 // A segmented A-line skirt follows the articulated thighs without locking the seated pose.
 if(!staff&&look===4){for(const leg of legs){part(leg.thigh,0,-.14,0,.155,.19,.15,shirt);part(leg.thigh,0,-.31,0,.15,.085,.16,shirt)}}
 return {root,body,waist,torso,head,eyes,brows,smile,mouth,cheeks,arms,legs,phase:index*1.71};
}
const lerp=T.MathUtils.lerp;
export function poseGuest(r,{time,walk=0,sit=0,eat=0,mood='neutral',bite=0,carry=0}){
 const cycle=time*8+r.phase, swing=Math.sin(cycle)*.58*walk;
 r.waist.position.y=lerp(.91,.55,sit)+Math.abs(Math.sin(cycle))*.035*walk;
 r.torso.rotation.x=.07*walk-.10*sit;
 r.torso.rotation.z=Math.sin(cycle)*.035*walk;
 r.head.rotation.z=Math.sin(time*1.8+r.phase)*.045;
 r.head.rotation.x=.12*sit+.10*eat*bite;
 for(let i=0;i<2;i++){
  const sign=i===0?1:-1,l=r.legs[i],a=r.arms[i];
  l.thigh.rotation.x=lerp(sign*swing,-Math.PI/2,sit);
  l.shin.rotation.x=lerp(Math.max(0,-sign*swing)*.8,Math.PI/2,sit);
  a.upper.rotation.x=lerp(-sign*swing,-.44,sit)-eat*bite*(i===0?.85:.30);if(i===0&&carry)a.upper.rotation.x=lerp(a.upper.rotation.x,-.42,carry);
  a.upper.rotation.z=a.s*.10;
  a.fore.rotation.x=-.10-.45*sit-eat*bite*(i===0?1.40:.55);if(i===0&&carry)a.fore.rotation.x=lerp(a.fore.rotation.x,-1.10,carry);
 }
 const blink=(time+r.phase)%4.7;const openness=blink<.13?.12:1;
 for(const e of r.eyes)e.scale.y=openness;
 r.smile.visible=!eat||bite<.65;r.mouth.visible=!!eat&&bite>=.65;
 r.smile.scale.y=mood==='happy'?.026:mood==='upset'?.010:.015;
 r.smile.rotation.z=mood==='upset'?-.14:0;
 for(let i=0;i<2;i++){r.brows[i].rotation.z=(i===0?1:-1)*(mood==='upset'?.30:mood==='happy'?-.17:0);r.brows[i].position.y=mood==='happy'?.315:.30}
 for(const cheek of r.cheeks)cheek.visible=mood==='happy';
}
