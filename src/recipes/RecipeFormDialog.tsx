import { useIngredients } from "@/ingredients/useIngredients";
import { useEffect, useRef, useState } from "react";
import { recipeErrorMessage, validateRecipe } from "./validateRecipe";
import { Dialog, DialogContent, DialogHeader, DialogTitle} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { createRecipe, RecipeServiceError, serviceErrorMessage, updateRecipe } from "./recipeService";
import { toast } from "sonner";
import type { Recipe } from "@/types/model";
import { InvalidRowsAlert } from "./InvalidRowsAlert";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox";

type FormRow = {key:string; ingredientId:string; qty:string}
export function RecipeFormDialog({groupId, recipe, onClose}:{groupId:string, recipe?:Recipe, onClose:()=>void}){
	const ingredients = useIngredients(); 

	const [name, setName] = useState(()=>recipe?.name ?? ''); 
	const [rows, setRows] = useState<FormRow[]>(recipe ? recipe.ingredients.map((row)=>({key:crypto.randomUUID(), ingredientId:row.ingredientId, qty:String(row.qty)})):[]); 
	const [error, setError] = useState<string | null>(null); 
	const [errorRow, setErrorRow] = useState<number | null>(null)

	const listRef = useRef<HTMLDivElement>(null)
	const shouldScroll = useRef(false)

	useEffect(()=>{
		if(shouldScroll.current){
			shouldScroll.current=false
			listRef.current?.scrollTo({top:listRef.current.scrollHeight, behavior:'smooth'})
		}
	}, [rows.length])

	if (ingredients.status !== 'ready') return null; 
	const selectable = ingredients.list.filter((i)=>(i.info.archived === undefined || !i.info.archived)); 

	const getName = (id:string)=>{
		const info = ingredients.get(id); 
		if(info.unknown) {
			return 'Ingrediente sconosciuto'
		} else {
			return info.name
		}
	}
	function addRow(){
		shouldScroll.current = true
		setRows((prev)=>[...prev, {key:crypto.randomUUID(), ingredientId:'', qty:''}])
		setError(null)
		setErrorRow(null)
	}
	function updateRow(key:string, patch:Partial<FormRow>){
		setRows((prev)=>prev.map((row)=>row.key === key? {...row, ...patch} : row)); 
		setError(null)
		setErrorRow(null)
	}
	function deleteRow(key:string){
		setRows((prev)=>prev.filter((row)=>row.key !== key));
		setError(null)
		setErrorRow(null)
	}
	

	async function handleSave(){
		const result = validateRecipe(name, rows); 
		if(!result.ok){
			setError(recipeErrorMessage(result.code)); 
			setErrorRow(result.rowIndex??null); 
			return; 
		} 
		onClose()
		try {
			await (recipe ? updateRecipe(groupId, recipe.id, result.value) : createRecipe(groupId, {...result.value}))
		} catch(err){
			toast.error(err instanceof RecipeServiceError ? serviceErrorMessage(err.code) : 'Errore sconosciuto')
		}
		
	}

	return  (
		<Dialog open onOpenChange={(o)=>{if (!o) onClose()}}>
			<DialogContent className="flex max-h-[90dvh] flex-col">
				<DialogHeader>
					<DialogTitle>{recipe ? 'Modifica ricetta' : 'Nuova ricetta'}</DialogTitle>
				</DialogHeader>
				<div className="flex min-h-0 flex-1 flex-col gap-4">
					{recipe && (recipe.invalidRows?.length ?? 0) > 0 && (
						<>
							<InvalidRowsAlert rows={recipe.invalidRows ?? []} getName={getName}/>
							<p className="text-sm text-muted-foreground">Salvando, le righe non valide verranno rimosse</p>
						</>
					)}
					<div className="space-y-1.5">
						<Label htmlFor="name">Nome</Label>
						<Input id="name" value={name} onChange={(e)=>setName(e.target.value)}/>
					</div>
					{selectable.length === 0 && <p className="text-sm text-muted-foreground">Non ci sono ingredienti disponibili</p>}
					<div className="space-y-3 min-h-0 flex-1 overflow-y-auto p-1" ref={listRef}>
						{rows.map((row, index)=>{
							const ingredient = ingredients.get(row.ingredientId);
							let unit = ''
							if(!ingredient.unknown) unit = ingredient.unit;
							const extraLabel = ingredient.unknown ? 'Ingrediente sconosciuto' : `${ingredient.name} (archiviato)`
							const inList = selectable.some((it)=>it.id === row.ingredientId)
							return (
								<div key={row.key} className="grid grid-cols-[minmax(0,1fr)_6rem_auto] items-end gap-x-2 gap-y-1.5">
									<Label htmlFor={`select-${row.key}`} className="col-start-1 row-start-1">Ingrediente</Label>
									<Label htmlFor={`qty-${row.key}`} className="col-start-2 row-start-1">Quantità {unit && ` (${unit})`}</Label>
									<div className="col-start-1 row-start-2 min-w-0">
									<Combobox 
										 items={[
											...selectable.map((i)=>i.id), 
											...(row.ingredientId && inList ? [row.ingredientId] : [])
										 ]}
										 value={row.ingredientId || null}
										 onValueChange={(value)=>updateRow(row.key, {ingredientId:value ?? ''})}
										 itemToStringLabel={(id)=>selectable.find((item)=>item.id === id)?.info.name ?? (id === row.ingredientId ? extraLabel : '')}
										 filter={(id, query)=>{
											const label = selectable.find((item)=>item.id === id)?.info.name ?? (id === row.ingredientId ? extraLabel : '')
											return label.toLocaleLowerCase().includes(query.toLocaleLowerCase())
										 }}
										>
											<ComboboxInput
											className="w-full"
											id={`select-${row.key}`}
											placeholder='Cerca un ingrediente'
											aria-invalid={errorRow === index}
											/>
											<ComboboxContent>
												<ComboboxEmpty>Nessun ingrediente trovato</ComboboxEmpty>
												<ComboboxList>
										 			{(id)=>{
														const label = 
														selectable.find((item)=>item.id === id)?.info.name ?? (id === row.ingredientId ? extraLabel :'')
														return (
															<ComboboxItem key={id} value={id}>
																{label}
															</ComboboxItem>
														)
													}}
												</ComboboxList>
											</ComboboxContent>							
										</Combobox>
									</div>
									<Input className="col-start-2 row-start-2" id={`qty-${row.key}`} inputMode="decimal" value={row.qty} onChange={(e)=>updateRow(row.key, {qty:e.target.value})} aria-invalid={errorRow === index}/>
									<Button type="button" variant="outline" className="col-start-3 row-start-2" onClick={()=>deleteRow(row.key)} aria-label="Rimuovi ingrediente">
										✕
									</Button>
								</div>
							)
						})}
					</div>
					<Button type="button" variant="outline" onClick={addRow} disabled={selectable.length === 0}>Aggiungi ingrediente</Button>
					{error && <p className="text-sm text-destructive">{error}</p>}
					<Button onClick={handleSave}>Salva</Button>
				</div>
			</DialogContent>
		</Dialog>
	)
}