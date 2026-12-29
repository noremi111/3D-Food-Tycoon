// Shared inventory and purchase rules for the player and rival restaurants.
export const INGREDIENT_PRICE=5;
export const fridgeCapacity=tier=>tier===0?4:15;
export function restoreIngredients(value,tier){return Number.isFinite(value)?Math.min(fridgeCapacity(tier),Math.max(0,Math.floor(value))):0}
export function maxPurchase(shop){return Math.max(0,Math.min(fridgeCapacity(shop.tier)-restoreIngredients(shop.ingredients,shop.tier),Math.floor(Math.max(0,Number(shop.cash)||0)/INGREDIENT_PRICE)))}
export function purchaseIngredients(shop,quantity){
 if(!Number.isInteger(quantity)||quantity<1||quantity>maxPurchase(shop))return false;
 shop.cash-=quantity*INGREDIENT_PRICE;shop.ingredients=restoreIngredients(shop.ingredients,shop.tier)+quantity;return true
}
export function takeIngredients(shop){if(!(shop.ingredients>0))return false;shop.ingredients--;return true}
