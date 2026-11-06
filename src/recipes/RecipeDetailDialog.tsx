import type { Recipe, IngredientInfo} from "@/types/model";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { InvalidRowsAlert } from "./InvalidRowsAlert";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogAction } from "@/components/ui/alert-dialog";


export function RecipeDetailDialog({recipe, getInfo, onClose, onEdit, onArchive}:{
	recipe:Recipe
	getInfo:(id:string)=>IngredientInfo
	onClose: ()=>void
	onEdit: ()=>void 
	onArchive: ()=>void
}) {
	const [confirming, setConfirming] = useState(false); 
	const getName = (id:string)=>{
		const info = getInfo(id); 
		if(info.unknown) {
			return 'Ingrediente sconosciuto'
		} else {
			return info.name
		}
	}

	return (
		<>
			<Dialog open onOpenChange={(open)=>{if(!open)onClose()}}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>{recipe.name}</DialogTitle>
					</DialogHeader>

					<div className="space-y-4">
						<InvalidRowsAlert rows={recipe.invalidRows ?? []} getName={getName}/>
						{recipe.ingredients.length === 0 && <p>Nessun ingrediente valido</p>}
						<ul className="space-y-2">
							{recipe.ingredients.map((row, i)=>{
								const info = getInfo(row.ingredientId); 
								return (
									<li key={`${row.ingredientId}-${i}`} className="flex items-center justify-between">
										<span>{info.unknown ? 'Ingrediente sconosciuto': info.name}</span>
										<span>{row.qty}{info.unknown? '' : ` ${info.unit}`}</span>
									</li>
								)
							})}
						</ul>
					</div>
					<DialogFooter>
						<Button onClick={onEdit}>Modifica</Button>
						<Button variant="destructive" onClick={()=>setConfirming(true)}>Archivia</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
			<AlertDialog open={confirming} onOpenChange={setConfirming}>
				<AlertDialogContent>
					<AlertDialogHeader>
							<AlertDialogTitle>{`Archiviare ${recipe.name}?`}</AlertDialogTitle>
							<AlertDialogDescription>Non comparirà più nell'elenco</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Annulla</AlertDialogCancel>
						<AlertDialogAction variant="destructive" onClick={()=>onArchive()}>Archivia</AlertDialogAction>
					</AlertDialogFooter>

				</AlertDialogContent>
				
				
				
			</AlertDialog>
		</>
		
	)
}