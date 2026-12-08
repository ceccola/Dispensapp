import type { Meal, Recipe } from "@/types/model";
import { mealId, type Slot } from "./dates";
import {
	MealServiceError,
	mealServiceErrorMessage,
	removeMeal,
	setMealRecipe,
} from "./mealService";
import { toast } from "sonner";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RecipePickerDialog({
	groupId,
	day,
	slot,
	title,
	meal,
	recipes,
	onClose,
}: {
	groupId: string;
	day: string;
	slot: Slot;
	title: string;
	meal?: Meal;
	recipes: Recipe[];
	onClose: () => void;
}) {
	const active = recipes
		.filter((r) => !r.archived)
		.sort((a, b) => a.name.localeCompare(b.name));
	async function choose(recipeId: string) {
		//Se imposta la ricetta a quella già impostata ritorna subito
		if (meal?.recipeId === recipeId) {
			onClose();
			return;
		}
		onClose(); //Chiusura del dialog prima dell'await per prevenire attese
		try {
			await setMealRecipe(groupId, mealId(day, slot), recipeId);
		} catch (err) {
			toast.error(
				err instanceof MealServiceError
					? mealServiceErrorMessage(err.code)
					: "Errore sconosciuto",
			);
		}
	}
	async function remove() {
		onClose(); //Chiusura del dialog prima dell'await per prevenire attese
		try {
			await removeMeal(groupId, mealId(day, slot));
		} catch (err) {
			toast.error(
				err instanceof MealServiceError
					? mealServiceErrorMessage(err.code)
					: "Errore sconosciuto",
			);
		}
	}

	return (
		<Dialog
			open
			onOpenChange={(o) => {
				if (!o) onClose();
			}}
		>
			<DialogContent className="flex max-h-[90dvh] flex-col">
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
				</DialogHeader>

				{active.length === 0 && (
					<p className="text-sm text-muted-foreground">
						Crea prima una ricetta dall'apposita scheda
					</p>
				)}
				{active.length !== 0 && (
					<div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-1">
						{active.map((r) => (
							<button
								className={cn(
									"flex w-full items-center justify-between rounded-md border p-3 text-left",
									r.id === meal?.recipeId && "border-primary",
								)}
								type="button"
								key={r.id}
								onClick={() => choose(r.id)}
							>
								<span>{r.name}</span>
								{(r.invalidRows?.length ?? 0) > 0 && (
									<Badge variant="destructive">
										{r.invalidRows?.length ?? 0}
										{(r.invalidRows?.length ?? 0) === 1
											? " riga non valida"
											: " righe non valide"}
									</Badge>
								)}
								{r.id === meal?.recipeId && <Check />}
							</button>
						))}
					</div>
				)}
				<DialogFooter>
					{meal && (
						<Button variant="destructive" onClick={remove}>
							Rimuovi il pasto
						</Button>
					)}
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
