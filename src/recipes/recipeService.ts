import { db } from "@/firebase";
import type { RecipeIngredient } from "@/types/model";
import { collection, doc, setDoc, updateDoc } from "firebase/firestore";

type RecipeInput = {name:string; ingredients:RecipeIngredient[]}
export type RecipeServiceErrorCode = 'create-failed' | 'update-failed' | 'archive-failed'
export class RecipeServiceError extends Error {
	code:RecipeServiceErrorCode
	constructor(code:RecipeServiceErrorCode, cause:unknown){
		super(code, {cause})
		this.code = code
	}
}
export function serviceErrorMessage(code:RecipeServiceErrorCode):string{
	const messages: Record<RecipeServiceErrorCode, string> = {
		'create-failed': 'Impossibile creare la ricetta, ritenta',
		'archive-failed': 'Impossibile archiviare la ricetta, ritenta',
		'update-failed': 'Impossibile aggiornare la ricetta, ritenta'
	}
	return messages[code];
}
export async function createRecipe(groupId:string, input:RecipeInput){
	try {
		await setDoc(doc(collection(db, 'groups', groupId, 'recipes')), {name:input.name, ingredients:input.ingredients, archived:false});
	} catch (err){
		throw new RecipeServiceError('create-failed', err)
	}
}
export async function updateRecipe(groupId:string, id:string, input:RecipeInput){
	try {
		await updateDoc(doc(db, 'groups', groupId, 'recipes', id), {name:input.name, ingredients:input.ingredients}); 
	} catch (err){
		throw new RecipeServiceError('update-failed', err)
	}
}
export async function archiveRecipe(groupId:string, id:string){
	try {
		await updateDoc(doc(db, 'groups', groupId, 'recipes', id), {archived:true})
	} catch (err){
		throw new RecipeServiceError('archive-failed', err)
	}
}

