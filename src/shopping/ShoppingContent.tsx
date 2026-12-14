import { addDays, dateKey } from "@/meals/dates";
import type { weekDay } from "@/types/model";
import { nextShoppingDate } from "./shoppingService";
import { useShoppingListDoc } from "./useShoppingList";
import { ShoppingListView } from "./ShoppingListView";
import { ShoppingSkeleton } from "./ShoppingSkeleton";

export function ShoppingContent({
	groupId,
	uid,
	shoppingDay,
}: {
	groupId: string;
	uid: string;
	shoppingDay: weekDay;
}) {
	const today = dateKey(new Date());
	const nextD = nextShoppingDate(today, shoppingDay);
	const prevD = addDays(nextD, -7); //Scorso giorno della spesa
	const prev = useShoppingListDoc(groupId, prevD);

	if (nextD === today) {
		return (
			<ShoppingListView
				key={nextD}
				groupId={groupId}
				uid={uid}
				listId={nextD}
			/>
		);
	}
	let listId: string;
	switch (prev.status) {
		case "loading": {
			return <ShoppingSkeleton />;
		}
		case "error": {
			return (
				<p role="alert" className="text-destructive">
					Errore nel caricamento della lista
				</p>
			);
		}
		case "none": {
			listId = nextD;
			break;
		}
		case "ready": {
			listId = prev.list.status === "open" ? prevD : nextD;
		}
	}
	return (
		<ShoppingListView
			key={listId}
			groupId={groupId}
			uid={uid}
			listId={listId}
		/>
	);
}
