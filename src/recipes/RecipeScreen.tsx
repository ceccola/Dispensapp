import { useIngredients } from "@/ingredients/useIngredients";
import { useRecipes } from "./useRecipes";
import { RecipesSkeleton } from "./RecipesSkeleton";
import { useState } from "react";
import { type Recipe } from "@/types/model";
import { Badge } from "@/components/ui/badge";
import { RecipeDetailDialog } from "./RecipeDetailDialog";
import { RecipeFormDialog } from "./RecipeFormDialog";
import { Button } from "@/components/ui/button";
import { archiveRecipe, RecipeServiceError, serviceErrorMessage } from "./recipeService";
import { toast } from "sonner";
type Mode = 
	| {kind:'create'}
	| {kind:'detail'; id:string}
	| {kind:'edit'; id:string}
export default function RecipeScreen({groupId}:{groupId:string}){
	const ingredients = useIngredients(); 
	const recipes = useRecipes(); 
	const [mode, setMode] = useState<Mode | null>(null)

	if(ingredients.status === 'error') return <p>Errore Ingredienti: {ingredients.error.message}</p>
	if(recipes.status === 'error') return <p>Errore ricette: {recipes.error.message}</p>

	if(ingredients.status === "loading" || recipes.status === 'loading') return <RecipesSkeleton/>

	const getInfo = (id:string)=>ingredients.get(id);
	const active:Recipe[] = recipes.items.filter((item)=>!item.archived).sort((a,b)=>a.name.localeCompare(b.name)); 
	
	const current = mode && mode.kind !== 'create' ? recipes.get(mode.id): undefined; 
	
	const onArchive = async (id:string)=>{
		setMode(null); 
		try {
			await (archiveRecipe(groupId, id))
		}catch (err){
			toast.error(err instanceof RecipeServiceError? serviceErrorMessage(err.code) : 'Errore sconosciuto')
		}
	}
	return(
		<div className="space-y-4 p-4">
			<Button onClick={()=>setMode({kind:'create'})}>Nuova ricetta</Button>
			{active.length === 0 && (
				<div className="p-2 rounded-md border ">
					<p> Nessuna ricetta creata</p>
				</div>
			)}
			<div className="space-y-2">
				{active.map((r)=>(
					<button 
					  key={r.id}
					  type="button"
					  onClick={()=>setMode({kind:'detail', id:r.id})}
					  className="flex w-full items-center justify-between rounded-md border p-3 text-left"
					>
						<span>{r.name}</span>
						{(r.invalidRows?.length ?? 0) > 0 && (
							<Badge variant='destructive'>
								{r.invalidRows?.length ?? 0}{(r.invalidRows?.length ?? 0) === 1 ? ' riga non valida' : ' righe non valide'}
							</Badge>
						)}
					</button>
				))}
			</div>
			{mode?.kind === 'create' &&  <RecipeFormDialog groupId={groupId} onClose={()=>setMode(null)}/>}
			{mode?.kind === 'edit' && current && (<RecipeFormDialog key={current.id} recipe={current} groupId={groupId} onClose={()=>setMode(null)}/>)}
			{mode?.kind === 'detail' && current && (<RecipeDetailDialog key={current.id} 
														recipe={current} getInfo={getInfo} 
														onClose={()=>setMode(null)} 
														onEdit={()=>{setMode({kind:'edit', id:current.id})}}
														onArchive={()=>onArchive(current.id)}/>
													)}	
		</div>
	)
} 