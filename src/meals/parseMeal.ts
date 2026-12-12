import { isRecipeIngredient } from "@/recipes/guards";
import type { Meal, MealStatus, RecipeIngredient } from "@/types/model";
import { Timestamp } from "firebase/firestore";

function isMealStatus(status: string): status is MealStatus {
	return status === "planned" || status === "confirmed";
}
export function parseMeal(id: string, data: unknown): Meal | null {
	//Dato l'id di un pasto restituisce i suoi dati (null->ci sono campi malformati)
	if (!data) return null;
	if (typeof data !== "object") return null;
	if (
		!("recipeId" in data) ||
		typeof data.recipeId !== "string" ||
		data.recipeId.trim() === ""
	)
		return null;
	if (
		!("status" in data) ||
		typeof data.status !== "string" ||
		!isMealStatus(data.status)
	)
		return null;

	switch (data.status) {
		case "planned": {
			return { id, recipeId: data.recipeId, status: data.status };
		}
		case "confirmed": {
			//Se il pasto è confermato ritorna anche i suoi consumi (validi e non)
			if (!("consumed" in data) || !Array.isArray(data.consumed))
				return null;
			const validConsumed: RecipeIngredient[] = [];
			const invalidConsumed: unknown[] = [];
			for (const item of data.consumed) {
				if (isRecipeIngredient(item)) {
					validConsumed.push(item);
				} else {
					invalidConsumed.push(item);
				}
			}
			const confirmedBy =
				"confirmedBy" in data && typeof data.confirmedBy === "string"
					? data.confirmedBy
					: undefined;
			const confirmedAt =
				"confirmedAt" in data && data.confirmedAt instanceof Timestamp
					? data.confirmedAt
					: undefined;
			return {
				id,
				status: data.status,
				recipeId: data.recipeId,
				consumed: validConsumed,
				invalidConsumed,
				confirmedBy,
				confirmedAt,
			};
		}
	}
}
