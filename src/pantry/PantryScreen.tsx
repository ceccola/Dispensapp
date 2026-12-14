import { useIngredients } from "../ingredients/useIngredients";
import { usePantry } from "./usePantry";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { PantrySkeleton } from "./PantrySkeleton";
import { AddPantryDialog } from "../ingredients/AddPantryDialog";
import { useState } from "react";
import { EditPantryDialog, type PantryRow } from "../ingredients/EditPantryDialog";
import { Button } from "../components/ui/button";
export default function PantryScreen({groupId}:{groupId:string}){
	const ingredients = useIngredients(); 
	const pantry = usePantry(); 
	const [selected, setSelected] = useState<PantryRow | null>(null)
	if(ingredients.status === 'error'){
		return <p> Errore ingredienti: {ingredients.error.message}</p>
	}
	if (pantry.status === 'error'){
		return <p>Errore dispensa: {pantry.error.message}</p>
	}
	if(pantry.status === 'loading' || ingredients.status === 'loading'){
		return <PantrySkeleton/>
	}
	

	const rows = pantry.items.map((it)=>({...it, info:ingredients.get(it.ingredientId)})).sort((a,b)=>a.info.name.localeCompare(b.info.name));
	
	const groups = {
		'Ortofrutta': [] as typeof rows, 
		'Carne': [] as typeof rows,
		'Pesce': [] as typeof rows,
		'Salumi e formaggi': [] as typeof rows,
		'Latticini e uova': [] as typeof rows,
		'Panetteria': [] as typeof rows,
		'Pasta, riso e cereali': [] as typeof rows,
		'Conserve e legumi': [] as typeof rows,
		'Condimenti e spezie': [] as typeof rows,
		'Dolci e colazione': [] as typeof rows,
		'Bevande': [] as typeof rows,
		'Surgelati': [] as typeof rows,
		'Altro': [] as typeof rows
	}; 
	for(const item of rows){
		if(item.info.unknown) {groups['Altro'].push(item);continue; }
		groups[item.info.category].push(item);
	}
	const order = [ 
  		'Ortofrutta',
		'Carne',
		'Pesce',
		'Salumi e formaggi',
		'Latticini e uova',
		'Panetteria',
		'Pasta, riso e cereali',
		'Conserve e legumi',
		'Condimenti e spezie',
		'Dolci e colazione',
		'Bevande',
		'Surgelati',
	] as const
	return(
		<div className="space-y-4 p-4">
			<AddPantryDialog groupId={groupId}/>
			{pantry.items.length === 0 && (
				<div className="p-2 rounded-md border ">
					<p> Nessun ingrediente aggiunto</p>
				</div>
			)}
			{
				order.map((cat)=>
					groups[cat].length === 0? null: (
						<Card key={cat}>
							<CardHeader>
								<CardTitle>{cat}</CardTitle>
							</CardHeader>
							<CardContent className='space-y-2'>
								{groups[cat].map((it)=> (
									<Button type="button" 
										key={it.ingredientId} 
										onClick={()=>{setSelected(it)}} 
										className="flex w-full items-center justify-between text-left"
									>
										<span>{it.info.name}</span>
										<span className="flex items-center gap-2">
											{it.qty}{it.info.unit}
											{it.qty < (it.minThreshold ?? 0) && (<Badge variant="destructive">sotto soglia</Badge>)}
										</span>
									</Button>
								))}
							</CardContent>
						</Card>
					))
			}
			{
				groups['Altro'].length === 0 ? null: (
					<Card key='Altro'>
						<CardHeader>
							<CardTitle>Altro</CardTitle>
						</CardHeader>
						<CardContent className='space-y-2'>
							{groups['Altro'].map((it)=>(
								<Button type="button" 
										key={it.ingredientId} 
										onClick={()=>{setSelected(it)}} 
										className="flex w-full items-center justify-between text-left"
									>
									<span>{it.ingredientId}</span>
									<span className="flex items-center gap-2">
										{it.qty}
										{it.qty < (it.minThreshold ?? 0) && (<Badge variant="destructive">sotto soglia</Badge>)}
									</span>
								</Button>
							))}
						</CardContent>
					</Card>
				)
			}
			{selected && (
				<EditPantryDialog 
				 key={selected.ingredientId}
				 item={selected}
				 groupId={groupId}
				 onClose={()=>setSelected(null)}/>
				) 
			}
		</div>
	)
}