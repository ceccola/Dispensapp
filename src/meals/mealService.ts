import { db } from "@/firebase";
import type { RecipeIngredient } from "@/types/model";
import {
	deleteDoc,
	doc,
	DocumentReference,
	increment,
	runTransaction,
	serverTimestamp,
	setDoc,
	writeBatch,
} from "firebase/firestore";
import { applyConsumption } from "./confirm";
import { FirebaseError } from "firebase/app";

export type MealServiceErrorCode =
	| "set-failed"
	| "remove-failed"
	| "confirm-failed"
	| "already-confirmed"
	| "meal-not-found"
	| "invalid-consumed"
	| "offline"
	| "permission-denied";

export class MealServiceError extends Error {
	code: MealServiceErrorCode;
	constructor(code: MealServiceErrorCode, cause: unknown) {
		super(code, { cause });
		this.code = code;
	}
}
export function mealServiceErrorMessage(code: MealServiceErrorCode): string {
	const messages: Record<MealServiceErrorCode, string> = {
		"set-failed": "Impossibile impostare il pasto",
		"remove-failed": "Impossibile rimuovere il pasto",
		"confirm-failed": "Errore nella conferma, ritenta",
		"already-confirmed": "Un altro membro ha già confermato il pasto",
		"meal-not-found": "Impossibile trovare il pasto",
		"invalid-consumed": "Il numero di ingredienti non è valido",
		offline: "Sei offline",
		"permission-denied": "Pasto già confermato o scorta insufficiente",
	};
	return messages[code];
}
export async function setMealRecipe(
	groupId: string,
	id: string,
	recipeId: string,
) { //Scrive su firestore una nuova ricetta
	try {
		await setDoc(doc(db, "groups", groupId, "meals", id), {
			recipeId: recipeId,
			status: "planned",
		});
	} catch (err) {
		throw new MealServiceError("set-failed", err);
	}
}
export async function removeMeal(groupId: string, id: string) {
	//Cancella una ricetta da firestore
	try {
		await deleteDoc(doc(db, "groups", groupId, "meals", id));
	} catch (err) {
		throw new MealServiceError("remove-failed", err);
	}
}

export async function confirmMeal(
	groupId: string,
	uid: string,
	id: string,
	consumed: RecipeIngredient[],
): Promise<{ shortages: string[] }> {
	if (consumed.length === 0 || consumed.length > 20)
		throw new MealServiceError("invalid-consumed", null);
	const mealRef = doc(db, "groups", groupId, "meals", id);
	try {
		return await runTransaction(db, async (tx) => {
			const mealSnap = await tx.get(mealRef);
			//Se il pasto non esiste o è già stato confermato lancia gli errori corrispondenti
			if (!mealSnap.exists())
				throw new MealServiceError("meal-not-found", null);
			if (mealSnap.data().status !== "planned")
				throw new MealServiceError("already-confirmed", null);
			//Estrapola gli id degli ingredienti consumati
			const ids = new Set<string>(consumed.map((c) => c.ingredientId));
			//Costruisce l'array di riferimenti ai documenti degli ingredienti consumati
			const refs: DocumentReference[] = [];
			for (const ingredientId of ids) {
				refs.push(doc(db, "groups", groupId, "pantry", ingredientId));
			}
			//Legge tutti i riferimenti e costruisce la mappa delle quantità correnti
			const snaps = await Promise.all(refs.map((r) => tx.get(r)));
			const current = new Map<string, number>(
				snaps
					.filter(
						(s) => s.exists() && typeof s.data().qty === "number",
					)
					.map((s) => [s.id, s.data()!.qty as number] as const),
			);
			//Scala dalla scorta le quantità utilizzate
			const { updates, shortages } = applyConsumption(current, consumed);
			tx.update(mealRef, { //Spunta il pasto come confermato
				status: "confirmed",
				consumed,
				confirmedBy: uid,
				confirmedAt: serverTimestamp(),
			});
			for (const [ingredientId, qty] of updates) { //Aggiorna le quantità della dispensa su firestore
				tx.update(doc(db, "groups", groupId, "pantry", ingredientId), {
					qty,
				});
			}
			return { shortages }; //Ritorna gli ingredienti non sufficienti da notificare all'utente
		});
	} catch (err) {
		if (err instanceof MealServiceError) {
			throw err;
		} else if (err instanceof FirebaseError && err.code === "unavailable") {
			throw new MealServiceError("offline", err);
		} else {
			throw new MealServiceError("confirm-failed", err);
		}
	}
}

export function confirmMealOffline(
	groupId: string,
	uid: string,
	mealId: string,
	consumed: RecipeIngredient[],
	pantry: Map<string, number>,
	onRejected: (e: MealServiceError) => void,
): { shortages: string[] } {
	const { updates, shortages } = applyConsumption(pantry, consumed);
	const batch = writeBatch(db);
	batch.update(doc(db, "groups", groupId, "meals", mealId), {
		status: "confirmed",
		consumed,
		confirmedBy: uid,
		confirmedAt: serverTimestamp(),
	});
	for (const [ingredientId, newQty] of updates) {
		const oldQty = pantry.get(ingredientId);
		if (oldQty === undefined || oldQty === 0) continue;
		batch.update(doc(db, "groups", groupId, "pantry", ingredientId), {
			qty: increment(newQty - oldQty),
		});
	}
	batch
		.commit()
		.catch((e) =>
			onRejected(
				new MealServiceError(
					e instanceof FirebaseError
						? "permission-denied"
						: "confirm-failed",
					e,
				),
			),
		); //Niente await perchè non c'è connessione
	return { shortages };
}
