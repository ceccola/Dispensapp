import { useState } from "react";
import { usePantry } from "../pantry/usePantry";
import { useIngredients } from "./useIngredients";
import { parseQty } from "./parseQty";
import { doc, increment, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTrigger,
	DialogTitle,
} from "../components/ui/dialog";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import { Input } from "../components/ui/input";
import { toast } from "sonner";
import {
	Combobox,
	ComboboxContent,
	ComboboxInput,
	ComboboxEmpty,
	ComboboxList,
	ComboboxItem,
} from "@/components/ui/combobox";

export function AddPantryDialog({ groupId }: { groupId: string }) {
	const ingredients = useIngredients();
	const pantry = usePantry();

	const [open, setOpen] = useState(false);
	const [ingredientId, setIngredientId] = useState("");
	const [qty, setQty] = useState(""); //l'input restituisce una stringa
	const [threshold, setTreshold] = useState("");
	const [error, setError] = useState<string | null>(null);
	if (ingredients.status !== "ready" || pantry.status !== "ready")
		return null;

	const selectable = ingredients.list.filter(
		(item) => !(item.info.archived || pantry.get(item.id)),
	);
	const unit = ingredientId ? ingredients.get(ingredientId).unit : "";

	function resetFields() {
		setIngredientId("");
		setQty("");
		setTreshold("");
	}

	async function handleSave() {
		const id = ingredientId;
		if (id === "") {
			setError("Id vuoto");
			return null;
		}
		const parsedQty = parseQty(qty);
		const parsedThreshold =
			threshold !== "" ? parseQty(threshold) : undefined;
		if (parsedQty === null) {
			setError("Quantità non valida");
			return;
		}
		if (parsedThreshold === null) {
			setError("Soglia minima non valida");
			return;
		}
		setError(null);
		setOpen(false);
		resetFields();

		try {
			await setDoc(
				doc(db, "groups", groupId, "pantry", id),
				{
					qty: increment(parsedQty),
					...(parsedThreshold !== undefined && {
						minThreshold: parsedThreshold,
					}),
				},
				{ merge: true },
			);
		} catch (err) {
			toast.error(
				"Aggiunta non riuscita: " +
					(err instanceof Error ? err.message : "errore sconosciuto"),
			);
		}
	}

	return (
		<Dialog
			open={open}
			onOpenChange={(o) => {
				setOpen(o);
				if (!o) {
					resetFields();
					setError(null);
				}
			}}
		>
			<DialogTrigger render={<Button>Aggiungi</Button>} />
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Aggiungi alla dispensa</DialogTitle>
				</DialogHeader>
				{selectable.length === 0 ? (
					<p>Nessun ingrediente disponibile</p>
				) : (
					<div className="space-y-4">
						<div className="space-y-1.5">
							<Label htmlFor="ingredient">Ingrediente</Label>
							<Combobox
								items={selectable.map((item) => item.id)}
								value={ingredientId || null}
								onValueChange={(value) =>
									setIngredientId(value ?? "")
								}
								itemToStringLabel={(id) =>
									selectable.find((item) => item.id === id)
										?.info.name ?? ""
								}
								filter={(id, query) =>
									selectable
										.find((item) => item.id === id)
										?.info.name.toLocaleLowerCase()
										.includes(query.toLocaleLowerCase()) ??
									false
								}
							>
								<ComboboxInput
									id="ingredient"
									placeholder="Cerca un ingrediente"
								/>
								<ComboboxContent>
									<ComboboxEmpty>
										Nessun ingrediente trovato
									</ComboboxEmpty>
									<ComboboxList>
										{(id) => (
											<ComboboxItem key={id} value={id}>
												{
													selectable.find(
														(item) =>
															item.id === id,
													)?.info.name
												}
											</ComboboxItem>
										)}
									</ComboboxList>
								</ComboboxContent>
							</Combobox>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="qty">
								Quantita {unit && `(${unit})`}
							</Label>
							<Input
								id="qty"
								inputMode="decimal"
								value={qty}
								onChange={(e) => setQty(e.target.value)}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="threshold">
								Soglia minima (facoltativo){" "}
								{unit && `(${unit})`}
							</Label>
							<Input
								id="threshold"
								inputMode="decimal"
								value={threshold}
								onChange={(e) => setTreshold(e.target.value)}
							></Input>
						</div>
						{error && (
							<p className="text-sm text-destructive">{error}</p>
						)}
						<Button onClick={handleSave}>Salva</Button>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}
