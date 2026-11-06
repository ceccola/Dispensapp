import { useIngredients } from "@/ingredients/useIngredients";
import { useShoppingList } from "./useShoppingList";
import { useState } from "react";
import type { Meal } from "@/types/model";
import { confirmShopping, generateShoppingList } from "./shoppingService";
import {
  ShoppingServiceError,
  ShoppingServiceErrorMessage,
} from "./computeShopping";
import { Checkbox } from "@/components/ui/checkbox";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/firebase";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ShoppingSkeleton } from "./ShoppingSkeleton";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";



export function ShoppingListView({
  groupId,
  uid,
  listId,
}: {
  groupId: string;
  uid: string;
  listId: string;
}) {
  const shopping = useShoppingList(groupId, listId);
  const ingredients = useIngredients();
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState<string[]>([]);
  const [skipped, setSkipped] = useState<Meal[]>([]);
  const [confirming, setConfirming] = useState(false);
  
  async function generate() {
    setGenerating(true);
    setError(null);
	  setInvalid([])
	  setSkipped([])
    try {
      const res = await generateShoppingList(groupId, uid, listId);
      if (res.invalidMealIds.length > 0) setInvalid(res.invalidMealIds);
      if (res.skippedMeals.length > 0) setSkipped(res.skippedMeals);
    } catch (e) {
      setError(
        e instanceof ShoppingServiceError
          ? ShoppingServiceErrorMessage(e.code)
          : "Errore sconosciuto, riprova",
      );
    } finally {
      setGenerating(false);
    }
  }
  function handleConfirm() {
    if (!(shopping.status === "ready")) {
      return
    }
    setConfirming(true);
    setError(null);
    try{
      confirmShopping(groupId, uid, listId, shopping.items)
      .catch(() => {toast.error('Conferma rifiutata: lista già confermata o permessi insufficienti')})
      .finally(()=>setConfirming(false))
    } catch(e){
      setConfirming(false)
      setError(e instanceof ShoppingServiceError ? ShoppingServiceErrorMessage(e.code) : 'Errore sconosciuto, riprova')
      }
  
  }
  if (shopping.status === "loading" || ingredients.status === "loading")
    return <ShoppingSkeleton />;
  if (shopping.status === "error" || ingredients.status === "error") {
    return (
      <p role="alert" className="text-destructive">
        Errore nel caricamento dei dati
      </p>
    );
  }
  if (shopping.status === "none") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3">
        <Button
          className="h-40 w-40 rounded-full text-lg"
          disabled={generating}
          onClick={generate}
        >
          {generating ? "Genero..." : "Genera spesa"}
        </Button>
        {error && <p role="alert" className="text-destructive">{error}</p>}
      </div>
    );
  }

  if (shopping.status === "ready" && ingredients.status === "ready") {
    const readonly = shopping.list.status === "confirmed";
    const anychecked = shopping.items.some((i) => i.checked);
    const checkedCount = shopping.items.filter((i)=>i.checked).length
    const rows = shopping.items
      .map((i) => ({ ...i, ingredient: ingredients.get(i.id) }))
      .sort((a, b) => {
        if (a.checked !== b.checked)
          return Number(a.checked) - Number(b.checked);
        return (a.ingredient?.name ?? "").localeCompare(
          b.ingredient?.name ?? "",
        );
      });
    return (
      <div className="space-y-2 p-3">
		<h1 className="font-bold">Lista della spesa</h1>
        {(invalid.length > 0 || skipped.length > 0) && (
          <div className="flex items-center justify-center flex-col gap-2">
            {invalid.length > 0 && (
              <>
                <h2>I seguenti pasti non sono validi:</h2>
                <ul>
                  {invalid.map((id) => (
                    <li key={id}>{id}</li>
                  ))}
                </ul>
              </>
            )}
            {skipped.length > 0 && (
              <>
                <h2>Ci sono pasti non considerati :</h2>
                <ul>
                  {skipped.map((m) => (
                    <li key={m.id}>{m.id}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
        {!readonly && <Button
          variant="outline"
          disabled={generating || anychecked}
          onClick={generate}
        >
          {anychecked ? 'Togli le spunte per rigenerare' : 'Rigenera'}
        </Button>}
        <div className="space-y-1.5 rounded-lg border-1 p-3">
          {rows.length == 0 && <p>Nessun ingrediente da comprare</p>}
          {rows.map((i) => {
            return (
              <div key={i.id} className="flex gap-2">
                <Checkbox
                  disabled={readonly}
                  id={i.id}
                  checked={i.checked}
                  onCheckedChange={(v) =>
                    updateDoc(
                      doc(
                        db,
                        "groups",
                        groupId,
                        "shoppingLists",
                        listId,
                        "items",
                        i.id,
                      ),
                      { checked: v === true },
                    ).catch(() =>
                      toast.error("Impossibile salvare la spunta, ritenta"),
                    )
                  }
                />
                <Label
                  htmlFor={i.id}
                  className={cn(
                    "transition-colors",
                    readonly && "text-muted-foreground line-through",
                  )}
                >{`${i.ingredient?.name ?? "Ingrediente sconosciuto"}: ${i.qty} ${i.ingredient?.unit ?? ''}`}</Label>
              </div>
            );
          })}
        </div>
		{error && <p role="alert">{error}</p>}
        {!readonly && (
          <AlertDialog>
            <AlertDialogTrigger render={<Button disabled={confirming || !anychecked}>{confirming ? 'confermando...' : 'Conferma'}</Button>}/>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confermare la spesa?</AlertDialogTitle>
                <AlertDialogDescription>
                  {`Righe spuntate:${checkedCount}, gli elementi non spuntati ricompariranno nella prossima lista se sono ancora necessari`}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Annulla</AlertDialogCancel>
                <AlertDialogAction onClick={handleConfirm}>Conferma</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    );
  }
  return null
}
