import { db } from "@/firebase"
import { deleteDoc, doc, setDoc } from "firebase/firestore"

export type MealServiceErrorCode = 'set-failed' | 'remove-failed'

export class MealServiceError extends Error {
	code: MealServiceErrorCode
	constructor(code: MealServiceErrorCode, cause: unknown){
		super(code, {cause})
		this.code = code
	}
}
export function mealServiceErrorMessage(code:MealServiceErrorCode):string{
	const messages: Record<MealServiceErrorCode, string> = {
		'set-failed': 'Impossibile impostare il pasto',
		'remove-failed': 'Impossibile rimuovere il pasto'
	}
	return messages[code]; 
}
export async function setMealRecipe(groupId:string, id:string, recipeId:string){
	try {
		await setDoc(doc(db, 'groups', groupId, 'meals', id), {recipeId: recipeId, status:'planned'})
	} catch (err){
		throw new MealServiceError('set-failed', err)
	}
}
export async function removeMeal (groupId:string, id:string){
	try {
		await deleteDoc(doc(db, 'groups', groupId, 'meals', id))
	} catch (err){
		throw new MealServiceError('remove-failed', err)
	}
}

