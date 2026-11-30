import { useIngredients } from "@/ingredients/useIngredients";
import { useShoppingList } from "./useShoppingList";
import { useMemo, useRef, useState } from "react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingSkeleton } from "./ShoppingSkeleton";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useReceiptFlow } from "@/receipt/useReceiptFlow";
import { ReceiptReviewScreen } from "@/receipt/ReceiptReviewScreen";
import { receiptServiceErrorMessage } from "@/receipt/receiptService";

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

  const catalog = useMemo(
    () =>
      ingredients.status === "ready"
        ? new Map(
            [...ingredients.catalog].map(([i, info]) => [
              i,
              { name: info.name, unit: info.unit, typicalPack: info.typicalPack },
            ]),
          )
        : new Map(),
    [ingredients],
  );
  const receipt = useReceiptFlow(groupId, catalog);
  const fileRef = useRef<HTMLInputElement>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);
  function pick(f: File) {
    setLastFile(f);
    receipt.start(f);
  }

  async function generate() {
    setGenerating(true);
    setError(null);
    setInvalid([]);
    setSkipped([]);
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
      return;
    }
    setConfirming(true);
    setError(null);
    try {
      confirmShopping(groupId, uid, listId, shopping.items)
        .catch(() => {
          toast.error(
            "Conferma rifiutata: lista già confermata o permessi insufficienti",
          );
        })
        .finally(() => setConfirming(false));
    } catch (e) {
      setConfirming(false);
      setError(
        e instanceof ShoppingServiceError
          ? ShoppingServiceErrorMessage(e.code)
          : "Errore sconosciuto, riprova",
      );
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
      <div className="flex min-h-[calc(100dvh-5rem)] flex-col items-center justify-center gap-3">
        <Button
          className="h-40 w-40 rounded-full text-lg"
          disabled={generating}
          onClick={generate}
        >
          {generating ? "Genero..." : "Genera spesa"}
        </Button>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
      </div>
    );
  }

  if (shopping.status === "ready" && ingredients.status === "ready") {
    const readonly = shopping.list.status === "confirmed";
    const anychecked = shopping.items.some((i) => i.checked);
    const checkedCount = shopping.items.filter((i) => i.checked).length;
    const rows = shopping.items
      .map((i) => ({ ...i, ingredient: ingredients.get(i.id) }))
      .sort((a, b) => {
        if (a.checked !== b.checked)
          return Number(a.checked) - Number(b.checked);
        return (a.ingredient?.name ?? "").localeCompare(
          b.ingredient?.name ?? "",
        );
      });
    const st = receipt.state 
    if(st.status === 'review'){
      return (
        <ReceiptReviewScreen
         groupId={groupId} uid={uid} listId={listId}
         rows={st.rows} malformed={st.malformed} discardedCount={st.discardedCount}
         catalog={catalog}
         listItems={shopping.items}
         onDone={receipt.cancel} onCancel={receipt.cancel}
        />

      )
    }
    if(st.status === 'reading'){
      return (
        <div className="space-y-3 p-3" role="status" aria-live="polite" aria-busy="true">
          <span className="sr-only">Lettura dello scontrino in corso</span>
          <Skeleton className="h-6 w-40" aria-hidden="true" />
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="space-y-3 rounded-lg border p-3" aria-hidden="true">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
          <Button onClick={receipt.cancel}>Annulla</Button>
        </div>
      )
    }
    if(st.status === 'error'){
      const message = st.code === 'unknown' ? 'Errore sconosciuto, ritenta' : receiptServiceErrorMessage(st.code)

      return(
        <div className="space-y-3 p-3">
          <p role="alert" className="text-destructive">{message}</p>
          <div className="flex gap-2">
            {lastFile && st.code !== 'invalid-image' && (
              <Button onClick={()=>receipt.start(lastFile)}>Riprova</Button>
            )}
            <Button variant='outline' onClick={receipt.cancel}>Chiudi</Button>
          </div>
          <p className="text-sm text-muted-foreground">Puoi anche spuntare gli articoli a mano nella lista</p>
        </div>
      )
      
    }
    return (
      <div className="space-y-2 p-3">
        <h1 className="text-2xl font-bold">Lista della spesa</h1>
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
        {!readonly && (
          <Button
            variant="outline"
            disabled={generating || anychecked}
            onClick={generate}
          >
            {anychecked ? "Togli le spunte per rigenerare" : "Rigenera"}
          </Button>
        )}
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
                >{`${i.ingredient?.name ?? "Ingrediente sconosciuto"}: ${i.qty} ${i.ingredient?.unit ?? ""}`}</Label>
              </div>
            );
          })}
        </div>
        {error && <p role="alert">{error}</p>}
        {!readonly && (
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type='file'
              accept='image/*'
              
              hidden 
              onChange={(e)=>{
                const f = e.target.files?.[0]
                e.target.value = ''
                if(f) pick(f)
              }}
            />
            <Button variant='outline' onClick={()=>fileRef.current?.click()}>
              Scatta lo scontrino 
            </Button>
          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button disabled={confirming || !anychecked}>
                  {confirming ? "confermando..." : "Conferma"}
                </Button>
              }
            />
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confermare la spesa?</AlertDialogTitle>
                <AlertDialogDescription>
                  {`Righe spuntate:${checkedCount}, gli elementi non spuntati ricompariranno nella prossima lista se sono ancora necessari`}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Annulla</AlertDialogCancel>
                <AlertDialogAction onClick={handleConfirm}>
                  Conferma
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        )}
      </div>
    );
  }
  return null;
}
