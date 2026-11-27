import type { ShoppingItem, UnitMeasures } from "@/types/model";
import { useMemo, useState } from "react";
import { toBaseUnit, type ReviewRow } from "./review";
import { confirmReceipt } from "./receiptAI";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/ui/combobox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";




type EditRow = {
  key: number; //Indice della lista iniziale
  line: string;
  ingredientId: string | null; //null ==> da scegliere
  qty: number | null; //Quantità nell'unità base dell'ingrediente
  printed: { qty: number | null; unit: string | null };
  chosenByUser: boolean;
  removed: boolean;
};
function toEditRows(rows: ReviewRow[]): EditRow[] {
  return rows.map((r, i) => {
    if (r.kind === "matched") {
      return {
        key: i,
        line: r.line,
        ingredientId: r.ingredientId,
        qty: r.qty,
        printed: r.printed,
        chosenByUser: false, //È stato scelto dall'app
        removed: false,
      };
    } else {
      return {
        key: i,
        line: r.line,
        ingredientId: null, //Da scegliere
        qty: null,
        printed: r.printed,
        chosenByUser: false,
        removed: false,
      };
    }
  });
}
export function ReceiptReviewScreen({
  groupId, 
  uid, 
  listId,
  rows,
  malformed,
  discardedCount,
  catalog,
  listItems,
  onDone,
  onCancel,
}: {
  groupId:string, 
  uid:string, 
  listId:string,
  rows: ReviewRow[];
  malformed: number;
  discardedCount: number;
  catalog: Map<string, { name: string; unit: UnitMeasures }>;
  listItems: ShoppingItem[];
  onDone: () => void;
  onCancel: () => void;
}) {
  const [edit, setEdit] = useState<EditRow[]>(() => toEditRows(rows));

  const ids = useMemo(
	()=>[...catalog].sort(([,a], [,b])=>a.name.localeCompare(b.name)).map(([id])=>id),
	[catalog]
  )
  const labelOf = (id:string)=>catalog.get(id)?.name ?? ''

  const active = edit.filter((r)=>!r.removed)
  const valid = edit.filter((r)=>(!r.removed && r.ingredientId !== null && r.qty !== null && r.qty > 0))
  const canConfirm = valid.length > 0 && valid.length === active.length
  
  function updateRow(key:number, patch:Partial<EditRow>){
	setEdit((prev)=>prev.map((r)=>(r.key === key?{...r, ...patch}:r)))
  }
  function changeIngredient(key:number, id:string){
	const row = edit.find((r)=>r.key === key)
	const ing = catalog.get(id)
	if(!row || !ing) return 
	updateRow(key, {ingredientId:id, chosenByUser:true, qty: toBaseUnit(row.printed.qty, row.printed.unit, ing.unit)})
  }
  function changeQty(key:number, n:string){
	const newQty = Number(n)
	updateRow(key, {qty: n.trim() !== '' && Number.isFinite(newQty) && newQty>0 ? newQty : null})
  }
  function handleConfirm(){
	const payload = valid.filter(
		(r):r is EditRow & {ingredientId:string, qty:number} =>
			!r.removed && 
			r.ingredientId !== null && 
			r.qty !== null && 
			Number.isFinite(r.qty) && 
			r.qty > 0
	)
	confirmReceipt(groupId, uid, listId, payload, listItems)
		.then(()=>toast.success('Spesa con scontrino registrata'))
		.catch(()=>toast.error('Conferma rifiutata: lista già confermata o permessi insufficienti'))
		.finally(()=>onDone())
	
	}

	return (
		<div className="space-y-3 p-3">
			<h1 className="font-bold">Revisione scontrino</h1>
			{malformed>0 && <p role="alert">{malformed} righe non lette: controlla di non aver perso acquisti</p>}
			{discardedCount > 0 && <p>{discardedCount} righe non alimentari scartate</p>}
			{active.length === 0 && <p>Nessuna riga riconosciuta</p>}

			{active.map((r)=>{
				const unit = r.ingredientId?catalog.get(r.ingredientId)?.unit : undefined 
				return (
					<div key={r.key} className="space-y-2 rounded-lg border p-2">
						<p className="text-sm text-muted-foreground">{r.line}</p>

						<Label htmlFor={`select-${r.key}`}>Ingrediente</Label>
						<Combobox 
						  items={ids}
						  value={r.ingredientId}
						  onValueChange={(value)=>{if(value !== null) changeIngredient(r.key, value)}}
						  itemToStringLabel={labelOf}
						  filter={(id,query)=> labelOf(id).toLocaleLowerCase().includes(query.toLocaleLowerCase())}
						>
							<ComboboxInput id={`select-${r.key}`} placeholder="Cerca un ingrediente" aria-invalid={r.ingredientId === null}/>
							<ComboboxContent>
								<ComboboxEmpty>Nessun ingrediente trovato</ComboboxEmpty>
								<ComboboxList>
									{(id:string)=><ComboboxItem key={id} value={id}>{labelOf(id)}</ComboboxItem>}
								</ComboboxList>
							</ComboboxContent>
						</Combobox>
						<div className="space-y-1.5">
							<Label htmlFor={`qty-${r.key}`}>Quantità {unit ?` (${unit})`:''}</Label>
							<Input 
							id={`qty-${r.key}`} 
							key={`${r.key}-${r.ingredientId}`} 
							type="number" step='any' min='0' inputMode="decimal"
							placeholder="Inserisci la quantità" 
							defaultValue={r.qty ?? ''}
							aria-invalid={r.qty === null}
							onChange={(e)=>changeQty(r.key, e.target.value)}
							/>
							{(r.qty === null && r.printed.qty !== null) && <p>{`Stampato: ${r.printed.qty} ${r.printed.unit}`}</p>}
							<Button variant="outline" onClick={()=>updateRow(r.key, {removed:true})}>Elimina</Button>
						</div>
					</div>
				)
			})}
			<div className="flex gap-2">
				{(active.length > valid.length) && <p role="alert">{active.length-valid.length === 1 ? '1 riga ' : `${active.length-valid.length} righe`} da completare: scegli l'ingrediente e la quantità oppure eliminale</p>}
				<Button variant='outline' onClick={onCancel}>Annulla</Button>
				<Button disabled={!canConfirm} onClick={handleConfirm}>Conferma spesa</Button>
			</div>
		</div>
	)
}
