import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';

// Seeded identities do not depend on rendering distance or creation order.
const first=["Alice","Betty","Carol","Doris","Evelyn","Florence","Gloria","Helen","Irene","Joan","Judith","Linda","Margaret","Nancy","Patricia","Ruth","Shirley","Susan","Barbara","Mary","Donna","Janet","Martha","Peggy","Virginia","Rose","Norma","Dorothy","Frances","Ann","Connie","Jean","James","John","Robert","William","Richard","Charles","Thomas","Donald","George","Kenneth","Paul","Edward","Frank","Henry","Jack","Walter","Raymond","Joseph","Arthur","David","Roy","Ralph","Roger","Carl","Howard","Louis","Earl","Harold","Lawrence","Anthony","Albert","Samuel"];
const last=["Anderson","Baker","Bennett","Brown","Campbell","Carter","Clark","Collins","Cooper","Davis","Edwards","Evans","Fisher","Foster","Garcia","Gray","Green","Hall","Harris","Hayes","Hill","Howard","Jackson","James","Johnson","Jones","Kelly","King","Lee","Lewis","Martin","Miller","Mitchell","Moore","Morgan","Morris","Murphy","Nelson","Parker","Patterson","Perez","Phillips","Powell","Reed","Richards","Roberts","Robinson","Rogers","Ross","Russell","Scott","Smith","Stewart","Taylor","Thomas","Thompson","Turner","Walker","Ward","Watson","White","Williams","Wilson","Wright"];
function hash(seed,key){
 let h=(seed>>>0)^0x811c9dc5;
 for(const c of String(key)){h=Math.imul(h^c.charCodeAt(0),0x01000193)}
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return (h^(h>>>16))>>>0
}
export function npcName(seed,key){const h=hash(seed,key);return first[h&63]+' '+last[(h>>>6)&63]}

// A head-parented billboard tracks the actual animated head, also when seated.
// Name tags are small, occluded by world geometry and fade with distance.
export function attachName(rig,name,owner=false){
 const canvas=document.createElement('canvas'),height=96;
 const ctx=canvas.getContext('2d');ctx.font='600 40px system-ui, sans-serif';
 canvas.width=Math.ceil(Math.max(100,ctx.measureText(name).width+44));canvas.height=height;
 ctx.font='600 40px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle=owner?'#244a3cc9':'#162c2799';ctx.beginPath();ctx.roundRect(2,7,canvas.width-4,82,16);ctx.fill();
 ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#0009';ctx.strokeText(name,canvas.width/2,height/2);
 ctx.fillStyle='#fff9e9';ctx.fillText(name,canvas.width/2,height/2);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 const material=new T.SpriteMaterial({map:texture,transparent:true,depthTest:true,depthWrite:false,toneMapped:false});
 const sprite=new T.Sprite(material);const h=.235;
 sprite.scale.set(Math.min(1.75,h*canvas.width/height),h,1);
 sprite.position.set(0,owner?.73:.60,0);
 sprite.name='NPC: '+name;sprite.userData.npcName=name;
 rig.head.add(sprite);rig.root.userData.npcName=name;
 return sprite
}
const worldPosition=new T.Vector3();
export function updateName(sprite,px,pz,debug=false){
 if(!sprite)return;
 sprite.getWorldPosition(worldPosition);
 const d=Math.hypot(worldPosition.x-px,worldPosition.z-pz),range=debug?23:15;
 sprite.visible=d<range;
 sprite.material.opacity=Math.max(0,Math.min(1,(range-d)/4));
}
export function disposeName(sprite){
 if(!sprite)return;sprite.removeFromParent();sprite.material.map.dispose();sprite.material.dispose()
}
