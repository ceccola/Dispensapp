import {toast} from "sonner"
import { parseQty } from "./parseQty"
import type { IngredientInfo, PantryItem } from "../types/model"
import { useState } from "react"
import { deleteDoc, deleteField, doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { Dialog, DialogContent, DialogTitle, DialogHeader } from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import { Input } from "../components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "../components/ui/alert-dialog";
import { Button } from "../components/ui/button";
export type PantryRow = PantryItem & {info: IngredientInfo}
export  function EditPantryDialog({item, groupId, onClose}:{item:PantryRow, groupId:string, onClose:()=>void}){
	const [qty, setQty] = useState(String(item.qty)); 
	const [threshold, setThreshold] = useState(item.minThreshold !== undefined ? String(item.minThreshold) : ''); 
	const [error, setError] = useState<string | null>(null); 
	const ref = doc(db, 'groups', groupId, 'pantry', item.ingredientId); 

	async function handleSave(){
		//Parsa la quantità aggiornata e la valida
		const parsedQty = parseQty(qty); 
		if(parsedQty === null){
			setError('Quantità non valida');
			return
		}  
		//Se non viene inserito threashola, va rimosso, altrimenti viene persato e validato
		const removeThresh = threshold.trim() === '';
		const parsedThreshold = removeThresh ? null : parseQty(threshold); 
		if(!removeThresh && parsedThreshold === null){
			setError('Soglia non valida');
			return
		} 
		onClose()
		try {
			await updateDoc(ref, {qty:parsedQty, minThreshold:removeThresh ? deleteField() : parsedThreshold})
		} catch (err) {
			toast.error('Modifica non riuscita: ' + (err instanceof Error ? err.message : 'errore sconosciuto'));
		}
	}
	async function handleDelete(){
		onClose();
		try {
			await deleteDoc(ref); 
		} catch(err){
			toast.error('Cancellazione non riuscita: ' + (err instanceof Error ? err.message : 'errore sconosciuto'));
		}
	}

	return(
		<Dialog open onOpenChange={(open)=>{if (!open) onClose()}}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{item.info.name}</DialogTitle>
				</DialogHeader>
				<div className="space-y-4">
					<div className="space-y-1.5"> 
							<Label htmlFor='qty'>Quantità ({item.info.unit})</Label>
							<Input id='qty' inputMode='decimal' value={qty} onChange={(e)=>setQty(e.target.value)} />
						</div>
					<div className="space-y-1.5">
						<Label htmlFor="threshold">Soglia minima (facoltativo) ({item.info.unit})</Label>
						<Input id="threshold"inputMode="decimal" value={threshold} onChange={(e)=>setThreshold(e.target.value)}></Input>
					</div>
					{error && <p className="text-sm text-destructive">{error}</p>}
					<AlertDialog>
						<AlertDialogTrigger render={<Button variant="destructive">Elimina</Button>}/>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>Eliminare {item.info.name}?</AlertDialogTitle>
								<AlertDialogDescription>
									La voce sparisce dalla dispensa per tutto il gruppo
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel variant="outline" size="default">Annulla</AlertDialogCancel>
								<AlertDialogAction variant="destructive" onClick={handleDelete}>Elimina</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
					<Button onClick={handleSave}>Salva</Button>
				</div>
			</DialogContent>
		</Dialog>
	)
}