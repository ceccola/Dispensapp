import { db } from "@/firebase";
import type { Meal } from "@/types/model";
import {
	collection,
	documentId,
	onSnapshot,
	query,
	where,
} from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { parseMeal } from "./parseMeal";

export type MealsValue =
	| { status: "loading" }
	| { status: "error"; error: Error }
	| {
		status: "ready";
		items: Meal[];
		get: (id: string) => Meal | undefined;
		invalidIds: string[];
	  };

type Loaded =
	| { key: string; meals: Meal[]; invalidIds: string[] }
	| { key: string; error: Error };

export function useMeals(
	groupId: string,
	from: string,
	toExclusive: string,
): MealsValue {
	const key = `${groupId}|${from}|${toExclusive}`;
	const [state, setState] = useState<Loaded | null>(null);

	useEffect(() => { //Sincronizza il componente con firestore
		//Query dei pasti della settimana
		const q = query(
			collection(db, "groups", groupId, "meals"),
			where(documentId(), ">=", from),
			where(documentId(), "<", toExclusive),
		);

		const unsubscribe = onSnapshot(
			q,
			(snap) => {
				//Parsa i pasti ottenuti dalla query costruendo invalidIds e meals
				const meals: Meal[] = [];
				const invalidIds: string[] = []; //Id dei documenti malformati
				for (const d of snap.docs) {
					const parsed = parseMeal(d.id, d.data());
					if (parsed === null) {
						invalidIds.push(d.id);
					} else {
						meals.push(parsed);
					}
				}
				setState({ key, meals, invalidIds });
			},
			(err) => setState({ key, error: err }),
		);
		return unsubscribe;
	}, [key, groupId, from, toExclusive]);

	return useMemo<MealsValue>(() => {
		//Elabora lo stato per restituire il MealsValue
		if (state === null || state.key !== key) return { status: "loading" };
		if ("error" in state) return { status: "error", error: state.error };
		const byId = new Map(state.meals.map((it) => [it.id, it]));
		return {
			status: "ready",
			items: state.meals,
			get: (id: string) => byId.get(id),
			invalidIds: state.invalidIds,
		};
	}, [state, key]);
}
