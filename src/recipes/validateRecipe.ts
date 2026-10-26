import type { RecipeIngredient } from "@/types/model";
import { parseQty } from "@/ingredients/parseQty";

//Valoro coincidenti con i limiti delle rules di firestore 
export const MAX_NAME = 60
export const MAX_ROWS = 20

type RowInput = {ingredientId:string, qty:string}

export type RecipeErrorCode = 'empty-name' | 'name-too-long' | 'no-rows' | 'too-many-rows'
							 | 'incomplete-row' | 'invalid-qty' | 'duplicate-ingredient'

export type ValidatedRecipe = 
	| {ok:true; value:{name:string, ingredients: RecipeIngredient[]}}
	| {ok:false; code:RecipeErrorCode; rowIndex?:number}

export function validateRecipe(name:string, rows:RowInput[]):ValidatedRecipe{
	const ingredients:RecipeIngredient[]=[]
	const trimmed = name.trim(); 
	if(trimmed === '') return {ok:false, code:'empty-name'}
	if(trimmed.length > MAX_NAME) return {ok:false, code:'name-too-long'}
	if(rows.length === 0) return {ok:false, code:'no-rows'}
	if(rows.length > MAX_ROWS) return {ok:false, code:'too-many-rows'}
	const seen = new Set<string>()
	for(let i = 0; i<rows.length; i++){
		const row = rows[i]
		if(row.ingredientId==='') return {ok:false, code:'incomplete-row', rowIndex:i}
		const parsedQty = parseQty(row.qty);
		if(parsedQty === null || parsedQty <= 0) return {ok:false, code:'invalid-qty', rowIndex:i}
		if(seen.has(row.ingredientId)){ 
			return {ok:false, code:'duplicate-ingredient', rowIndex:i}
		} else {seen.add(row.ingredientId)}
		ingredients.push({ingredientId:row.ingredientId, qty:parsedQty}); 
	}
	return {ok:true, value:{name:trimmed, ingredients}}
}
export function recipeErrorMessage(code:RecipeErrorCode):string{
	const messages: Record<RecipeErrorCode, string> = {
		'empty-name': 'Inserisci un nome per la ricetta', 
		'duplicate-ingredient': 'Hai già inserito questo ingrediente', 
		'incomplete-row': "Scegli un ingrediente", 
		'invalid-qty': 'Inserisci una quantità valida', 
		'name-too-long': `Nome più lungo di ${MAX_NAME} caratteri`, 
		'no-rows': 'Inserisci ingredienti per la ricetta', 
		'too-many-rows': `La ricetta ha più di ${MAX_ROWS} ingredienti`
	}
	return messages[code];
}