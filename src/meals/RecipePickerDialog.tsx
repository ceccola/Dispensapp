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

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
} from "@/components/ui/combobox";
import { useState } from "react";
import { Label } from "@/components/ui/label";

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
	const [selected, setSelected] = useState<string | null>(null);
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
						<Label htmlFor="recipe">Ricetta</Label>
						<Combobox
							items={active.map((r) => r.id)}
							value={selected || null}
							onValueChange={(v) => {
								if (v !== null) {
									setSelected(v);
									choose(v);
								}
							}}
							itemToStringLabel={(id) =>
								active.find((recipe) => recipe.id === id)
									?.name ?? ""
							}
							filter={(id, query) =>
								active
									.find((recipe) => recipe.id === id)
									?.name.toLocaleLowerCase()
									.includes(
										query.toLocaleLowerCase().trim(),
									) ?? false
							}
						>
							<ComboboxInput
								id="recipe"
								placeholder="Cerca una ricetta"
							/>
							<ComboboxContent>
								<ComboboxEmpty>
									Nessuna ricetta corrisponde alla ricerca
								</ComboboxEmpty>
								<ComboboxList>
									{(id) => {
										const recipe = active.find((r)=>r.id === id); 
										if(!recipe) return null; 
										const invalidCount = recipe.invalidRows?.length ?? 0
										return (
											<ComboboxItem key={id} value={id}>
												{recipe.name}
												{invalidCount > 0 && <Badge variant="destructive">
													{invalidCount}{invalidCount > 1 ? 'elemento non valido' : 'elementi non validi'}
												</Badge>}
												{recipe.id === meal?.recipeId && <Check/>}
											</ComboboxItem>
										);
									}}
								</ComboboxList>
							</ComboboxContent>
						</Combobox>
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
