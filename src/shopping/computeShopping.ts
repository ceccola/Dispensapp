import { parseMealId } from "@/meals/dates";
import type { Meal, Recipe, ShoppingItem } from "@/types/model";
import type { PantryEntry } from "./shoppingService";
export type ShoppingServiceErrorCode =
	| "already-completed"
	| "has-checked"
	| "offline"
	| "invalid-pantry"
	| "write-failed"
	| "bought-empty"
	| "invalid-item"
	| "too-many-items";

export class ShoppingServiceError extends Error {
	code: ShoppingServiceErrorCode;
	cause?: unknown;
	constructor(code: ShoppingServiceErrorCode, cause?: unknown) {
		super(code);
		this.code = code;
		this.cause = cause;
	}
}

export type Need = { ingredientId: string; qty: number }; //Bisogno di un ingrediente

export type BoughtItem = { ingredientId: string; qty: number }; //Ingrediente comprato

export function ShoppingServiceErrorMessage(code: ShoppingServiceErrorCode) {
	const messages: Record<ShoppingServiceErrorCode, string> = {
		"already-completed": "Lista già completata",
		"has-checked": "Completa la lista esistente o rimuovi le spunte",
		"invalid-pantry": "Dispensa non trovata",
		offline: "Attendi la connessione per generare la lista",
		"write-failed": "Salvataggio della lista fallito, ritenta",
		"bought-empty": "Non ci sono elementi acquistati",
		"invalid-item": "Ci sono elementi malformati nella lista",
		"too-many-items": "Troppi item nella lista",
	};
	return messages[code];
}

export function computeShopping(
	needs: Need[], //Somma dei consumi dei pasti pianificati
	pantry: Map<string, { qty: number; minThreshold?: number }>,
): Need[] {
	//Dati i consumi dei pasti e le threshold in dispensa, calcola cosa comprare (con reltiva quantità)
	//Accorpa eventuali bisogni duplicati in una mappa
	const needMap = new Map<string, number>();
	for (const n of needs) {
		const id = n.ingredientId;
		needMap.set(id, (needMap.get(id) ?? 0) + n.qty);
	}

	const keySet = new Set([...needMap.keys(), ...pantry.keys()]);
	const result: Need[] = [];
	//Per ogni ingrediente, calcola il fabbisogno effettivo
	for (const id of keySet) {
		const needQty = needMap.get(id) ?? 0;
		const thresh = pantry.get(id)?.minThreshold ?? 0;
		const currentQty = pantry.get(id)?.qty ?? 0;

		const actualNeed = Math.max(
			0,
			Number((needQty + thresh - currentQty).toFixed(0)),
		);
		if (actualNeed <= 0) continue;
		result.push({ ingredientId: id, qty: actualNeed });
	}
	return result;
}

//Funzione per calcolare la proiezione delle scorte al momento della spesa
export function projectPantry(
	pantry: Map<string, PantryEntry>,
	consumptions: Need[], //Consumi dei pasti planned nel periodo di interesse
): Map<string, PantryEntry> {
	//Accorpa i duplicati
	const consumptionMap: Map<string, number> = new Map();
	for (const c of consumptions) {
		consumptionMap.set(
			c.ingredientId,
			(consumptionMap.get(c.ingredientId) ?? 0) + c.qty,
		);
	}
	//Per ogni entry della dispensa, calcola la proiezione delle scorte fino al giorno della spesa
	const result: Map<string, PantryEntry> = new Map(pantry);
	for (const id of consumptionMap.keys()) {
		if (!result.has(id)) {
			result.set(id, { qty: 0 });
		}
	}
	for (const [id, entry] of result) {
		const consumption = consumptionMap.get(id) ?? 0;
		const qty = entry.qty;
		result.set(id, { ...entry, qty: qty - consumption });
	}

	return result;
}

export function plannedInRange(
	meals: Meal[],
	from: string | null,
	to: string,
): Meal[] {
	//Data una lista di pasti e un lasso di tempo, restituisce i pasti planned in quel lasso di tempo
	const inRange = meals.filter((m) => {
		const date = parseMealId(m.id)?.date ?? null;
		if (!date) return false;
		return (!from || date >= from) && date <= to && m.status === "planned";
	});
	return inRange;
}

export function needsFromMeals(
	meals: Meal[],
	recipes: Map<string, Recipe>,
): { needs: Need[]; skippedMeals: Meal[] } {
	//Calcola la lista di ingredienti necessari per preparare una serie di pasti
	const needs: Need[] = [];
	const skippedMeals: Meal[] = [];
	for (const m of meals) {
		const recipe = recipes.get(m.recipeId);
		if (recipe) {
			needs.push(...recipe.ingredients);
		} else {
			skippedMeals.push(m);
		}
	}
	return { needs, skippedMeals };
}

export function boughtFromShopping(items: ShoppingItem[]): BoughtItem[] {
	const result: BoughtItem[] = [];
	for (const i of items) {
		if (i.checked) {
			result.push({ ingredientId: i.id, qty: i.qty });
		}
	}
	return result;
}

export function shouldCloseShoppingListAfterReceipt(
	items: ShoppingItem[],
	receiptItemIds: Set<string>,
): boolean {
	//Elementi da comprare che compaiono nello scontrino
	const matchedIds = new Set(
		items
			.filter((item) => receiptItemIds.has(item.id))
			.map((item) => item.id),
	);
	//Se ogni elemento della lista è già spuntato o è presente nello scontrino può essere chiusa
	return (
		matchedIds.size > 0 &&
		items.length > 0 &&
		items.every((item) => item.checked || matchedIds.has(item.id))
	);
}
