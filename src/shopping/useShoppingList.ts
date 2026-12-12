import type {
	ShoppingItem,
	ShoppingList,
	ShoppingListDoc,
} from "@/types/model";

import { useEffect, useState } from "react";
import { db } from "@/firebase";
import { collection, doc, onSnapshot } from "firebase/firestore";

export type ShoppingListValue =
	| { status: "none" }
	| { status: "loading" }
	| { status: "error"; error: Error }
	| { status: "ready"; list: ShoppingList; items: ShoppingItem[] };

export function useShoppingList(
	groupId: string,
	listId: string,
): ShoppingListValue {
	const [list, setList] = useState<ShoppingList | null | undefined>(
		undefined,
	);
	const [items, setItems] = useState<ShoppingItem[] | undefined>(undefined);
	const [error, setError] = useState<Error | null>(null);

	useEffect(() => {
		setList(undefined);
		setItems(undefined);
		setError(null);

		const listRef = doc(db, "groups", groupId, "shoppingLists", listId);

		const unsubList = onSnapshot( //Observer sul documento della lista 
			listRef,
			(snap) => {
				if (snap.exists()) {
					const data = snap.data() as ShoppingListDoc;
					setList({ ...data, id: snap.id });
				} else {
					setList(null);
				}
			},
			(err) => setError(err),
		);
		const unsubItems = onSnapshot( //Observer sul doucumeno degli ingredienti in lista 
			collection(listRef, "items"),
			(snap) => {
				setItems(
					snap.docs.map((d) => ({
						...(d.data() as ShoppingItem),
						id: d.id,
					})),
				);
			},
			(err) => setError(err),
		);

		return () => {
			unsubList();
			unsubItems();
		};
	}, [groupId, listId]);

	if (error) return { status: "error", error };
	if (list === undefined || items === undefined) return { status: "loading" };
	if (list === null) return { status: "none" };
	return { status: "ready", list, items };
}

export type ShoppingListDocState =
	| { status: "loading" }
	| { status: "error" }
	| { status: "none" }
	| { status: "ready"; list: ShoppingList };

//Hook 'ristretto' per controllare lo stato delle liste
export function useShoppingListDoc(groupId: string, listId: string) {
	const [state, setState] = useState<ShoppingListDocState>({
		status: "loading",
	});
	useEffect(() => {
		setState({ status: "loading" });
		const unsub = onSnapshot(
			doc(db, "groups", groupId, "shoppingLists", listId),
			(snap) => {
				if (snap.exists()) {
					const data = snap.data() as ShoppingListDoc;
					setState({
						status: "ready",
						list: { ...data, id: snap.id },
					});
				} else {
					setState({ status: "none" });
				}
			},
			(err) => {
				setState({ status: "error" });
				console.log(err); //Per Eventuale debug
			},
		);
		return unsub;
	}, [groupId, listId]);
	return state;
}
