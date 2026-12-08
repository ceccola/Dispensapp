import type { Meal, Recipe, RecipeIngredient } from "@/types/model";
import { parseMealId, SLOTS } from "./dates";

export function consumedFromRecipe(recipe: Recipe): RecipeIngredient[] {
	//Copia degli ingredienti della ricetta per non lavorare sugli stessi riferimenti
	return recipe.ingredients.map((r) => ({
		ingredientId: r.ingredientId,
		qty: r.qty,
	}));
}
export function compareMeals(a: Meal, b: Meal) {
	//Ordina i pasti in ordine cronologico (a pari data, prima il pranzo e poi la cena)
	const parsedA = parseMealId(a.id);
	const parsedB = parseMealId(b.id);
	return (
		parsedA!.date.localeCompare(parsedB!.date) ||
		SLOTS.indexOf(parsedA!.slot) - SLOTS.indexOf(parsedB!.slot)
	);
}

export function pendingMeals(meals: Meal[], today: string): Meal[] {
	//Data una lista di pasti, restituisce quelli da confermare ordinati cronologicamente
	const pending = meals.filter((m) => {
		const date = parseMealId(m.id)?.date ?? null;
		if (date === null) return false;
		return m.status === "planned" && date <= today;
	});
	return pending.sort(compareMeals);
}

export function applyConsumption(
	current: Map<string, number>, //Mappa id ingrediente -> quantità in dispensa (per quelli presenti)
	consumed: RecipeIngredient[],
): { updates: Map<string, number>; shortages: string[] } {
	//Data la dispensa attuale e una lista di consumi, ritorna le nuove quantità in dispensa ed eventuali carenze
	const shortages: string[] = [];
	const updates = new Map<string, number>(); //Mappa delle nuove quantità per ogni ingrediente
	const consumedMap = new Map<string, number>(); //Mappa che riassume i consumi

	for (const ingredient of consumed) {
		//Accorpa eventuali consumi di ingredienti ripetuti
		const id = ingredient.ingredientId;
		consumedMap.set(id, (consumedMap.get(id) ?? 0) + ingredient.qty);
	}

	//Per ogni ingrediente consumato, controlla se va aggiornato o segnalato e popola la relativa mappa/il relativo array
	for (const [id, consumedQty] of consumedMap) {
		const currentQty = current.get(id);
		//Un ingrediente non presente nella dispensa rientra negli shortages (in quanto mancante)
		if (currentQty === undefined) {
			shortages.push(id);
			continue;
		}
		if (currentQty < consumedQty) {
			shortages.push(id);
		}
		const newQty = Math.max(0, currentQty - consumedQty);
		if (newQty !== currentQty) {
			updates.set(id, newQty);
		}
	}
	return { updates, shortages };
}
