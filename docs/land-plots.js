// Shared land and stand rules. Legacy businesses retain their original location.
export const LAND_PRICE=300,BUILD_PRICE=500;
export const PLOTS=Object.freeze([-33,37].flatMap((z,row)=>[-41,0,41].map((x,col)=>({id:'p'+(row*3+col+1),x,z,w:22,d:19,price:LAND_PRICE}))));
export const STAND=Object.freeze({w:6,d:8,fridge:{x:-1.55,z:-3.05,w:.78,d:.70},grill:{x:.15,z:-3.05,w:.95,d:.70},counter:{x:0,z:-1.30,w:2.9,d:.80},rack:{x:2.13,z:-1.30,w:1.15,d:.85}});
export const plotById=id=>PLOTS.find(p=>p.id===id);
export function overlapsPlot(x,z,w,d,margin=.2){return PLOTS.some(p=>Math.abs(p.x-x)<(p.w+w)/2+margin&&Math.abs(p.z-z)<(p.d+d)/2+margin)}
export function createLand(saved){
 const claims={};for(const p of PLOTS){const owner=saved?.[p.id];if(['player','dock','express'].includes(owner)&&!Object.values(claims).includes(owner))claims[p.id]=owner}
 const owner=p=>claims[typeof p==='string'?p:p.id]||null;
 const owned=id=>PLOTS.find(p=>owner(p)===id)||null;
 function buy(id,shop){const p=plotById(id);if(!p||owner(p)||owned(shop.id)||shop.tier!==0||shop.cash<LAND_PRICE)return false;shop.cash-=LAND_PRICE;claims[id]=shop.id;shop.plotId=id;return true}
 function build(shop){const p=owned(shop.id);if(!p||shop.tier!==0||shop.cash<BUILD_PRICE)return null;shop.cash-=BUILD_PRICE;shop.tier=1;shop.plotId=p.id;return p}
 return {owner,owned,buy,build,snapshot:()=>({...claims})}
}
export const standEatingSpots=()=>[{x:-2.1,z:1.25},{x:2.15,z:1.25},{x:-2.1,z:2.6},{x:2.15,z:2.6}];
