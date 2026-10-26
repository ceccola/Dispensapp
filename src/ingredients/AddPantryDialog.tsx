import { useState } from "react";
import { usePantry } from "../pantry/usePantry";
import { useIngredients } from "./useIngredients";
import { parseQty } from "./parseQty"; 
import { doc, increment, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { Dialog, DialogContent, DialogHeader, DialogTrigger, DialogTitle } from "../components/ui/dialog";
import { Button } from "../components/ui/button";
import { Select, SelectContent, SelectTrigger, SelectValue, SelectItem } from "../components/ui/select";
import { Label } from "../components/ui/label";
import { Input } from "../components/ui/input";
import { toast } from "sonner";

export function AddPantryDialog({groupId}: {groupId:string}){
	const ingredients = useIngredients();
	const pantry = usePantry();
	
	const [open, setOpen] = useState(false); 
	const [ingredientId, setIngredientId] = useState(''); 
	const [qty, setQty] = useState(''); //l'input restituisce una stringa
	const [threshold, setTreshold] = useState(''); 
	const [error, setError] = useState <string | null>(null)

	if(ingredients.status !== 'ready' || pantry.status !== 'ready') return null; 

	const selectable = ingredients.list.filter((item)=>!(item.info.archived || pantry.get(item.id))); 
	const unit = ingredientId ? ingredients.get(ingredientId).unit : ''; 

	function resetFields(){
		setIngredientId(''); 
		setQty(''); 
		setTreshold('');
	}

	async function handleSave(){
		const id = ingredientId;
		if(id === '') {setError('Id vuoto');return null;}
		const parsedQty = parseQty(qty);
		const parsedThreshold = threshold !== ''? parseQty(threshold) : undefined;
		if(parsedQty === null){setError('Quantità non valida'); return}
		if(parsedThreshold === null){setError('Soglia minima non valida'); return}
		setError(null)
		setOpen(false); 
		resetFields(); 

		try {
			await setDoc(doc(db, 'groups', groupId, 'pantry', id), 
			{qty:increment(parsedQty), ...(parsedThreshold !== undefined && {minThreshold:parsedThreshold})},
			{merge:true});
		} catch (err){
			toast.error('Aggiunta non riuscita: ' + (err instanceof Error ? err.message : 'errore sconosciuto'));
		}
	}

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger render={<Button>Aggiungi</Button>} />
			<DialogContent>
				<DialogHeader>
					<DialogTitle>
						Aggiungi alla dispensa
					</DialogTitle>
				</DialogHeader>
				{selectable.length === 0 ? (
					<p>Nessun ingrediente disponibile</p>
				) : (
					<div className="space-y-4">
						<Select value={ingredientId} onValueChange={(value)=>setIngredientId(value??'')}>
							<SelectTrigger><SelectValue placeholder='Scegli un ingrediente' /></SelectTrigger>
							<SelectContent>
								{selectable.map((it)=>(
									<SelectItem key={it.id} value={it.id}>{it.info.name}</SelectItem> 
								))}
							</SelectContent>
						</Select>
						<div className="space-y-1.5"> 
							<Label htmlFor='qty'>Quantita {unit && `(${unit})`}</Label>
							<Input id='qty' inputMode='decimal' value={qty} onChange={(e)=>setQty(e.target.value)} />
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="threshold">Soglia minima (facoltativo) {unit && `(${unit})`}</Label>
							<Input id="threshold"inputMode="decimal" value={threshold} onChange={(e)=>setTreshold(e.target.value)}></Input>
						</div>
						{error && <p className="text-sm text-destructive">{error}</p>}
						<Button onClick={handleSave}>Salva</Button>
					</div>
				)}
			</DialogContent>
		</Dialog>
	)
}