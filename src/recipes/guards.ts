import type { RecipeIngredient } from "@/types/model";
export function isRecipeIngredient(x:unknown): x is RecipeIngredient{
	//Controlla che un oggetto rispetti il formaro RecipeINgredient
	if(typeof x !== 'object' || x === null) return false;
	const r  = x as Record<string, unknown>
	return typeof r.ingredientId === 'string' && typeof r.qty === 'number' && r.qty>0 && Number.isFinite(r.qty)
}
