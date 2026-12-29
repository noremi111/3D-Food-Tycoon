import {TOWN} from './town-layout.js?v=13.1';
// Shared land and stand rules. Legacy businesses retain their original location.
export const LAND_PRICE=300,BUILD_PRICE=500;
// All lot front edges meet the outer sidewalk edge. Local +Z faces the street.
// Keep plot IDs stable so existing owners retain their land and investment.
export const PLOTS=Object.freeze(TOWN.plots.map(p=>Object.freeze({...p,price:LAND_PRICE})));
// Transform between a shop's local layout and town coordinates, including
// the two quarter-turns and the half-turn for south-facing lots.
const basis=rotation=>({c:Math.round(Math.cos(rotation||0)),s:Math.round(Math.sin(rotation||0))});
export function localToWorld(site,x,z){const {c,s}=basis(site.rotation);return {x:site.x+c*x+s*z,z:site.z-s*x+c*z}}
export function worldToLocal(site,x,z){const {c,s}=basis(site.rotation),dx=x-site.x,dz=z-site.z;return {x:c*dx-s*dz,z:s*dx+c*dz}}
export function worldBounds(site,x,z,w,d){const p=localToWorld(site,x,z),{c,s}=basis(site.rotation);return {...p,w:Math.abs(c)*w+Math.abs(s)*d,d:Math.abs(s)*w+Math.abs(c)*d}}
export const frontageDistance=site=>site?.frontDepth/2||9.5;
export const sidewalkPoint=site=>frontageDistance(site)+1.05;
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
