import { useRecipes } from "@/recipes/useRecipes";
import { addDays, dateKey, formatShort, parseMealId } from "./dates";
import { useMeals } from "./useMeals";
import { useIngredients } from "@/ingredients/useIngredients";
import type { IngredientInfo, Meal } from "@/types/model";
import { useState } from "react";
import { consumedFromRecipe, pendingMeals } from "./confirm";
import {
  confirmMeal,
  confirmMealOffline,
  MealServiceError,
  mealServiceErrorMessage,
} from "./mealService";
import { Button } from "@/components/ui/button";
import { AlertCircle, CalendarDays, Check, CircleAlert, X } from "lucide-react";
import { usePantry } from "@/pantry/usePantry";
import { waitForPendingWrites } from "firebase/firestore";
import { db } from "@/firebase";

export function PendingMeals({
  groupId,
  uid,
}: {
  groupId: string;
  uid: string;
}) {
  //Stati per avvisi, errori e pasto in conferma
  const [notice, setNotice] = useState<{
    shortages: string[];
    pendingSync: boolean;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  //Calcolo delle date di riferimento per la schermata
  const today = dateKey(new Date());
  const from = addDays(today, -7);
  const toExclusive = addDays(today, 1);
  //Hook
  const meals = useMeals(groupId, from, toExclusive);
  const recipes = useRecipes();
  const ingredients = useIngredients();
  const pantry = usePantry();
  if (
    meals.status !== "ready" ||
    recipes.status !== "ready" ||
    ingredients.status !== "ready" ||
    pantry.status !== "ready"
  )
    return null;

  const ingredientsMap = new Map<string, IngredientInfo>(
    ingredients.list.map((i) => [i.id, i.info]),
  );
  const getRecipe = recipes.get;

  const pantryQty = new Map<string, number>(
    pantry.items.map((i) => [i.ingredientId, i.qty]),
  );

  const pending = pendingMeals(meals.items, today);
  const history = meals.items
    .filter((m) => m.status === "confirmed")
    .sort((a, b) => b.id.localeCompare(a.id));
  async function handleConfirm(meal: Meal) {
    setError(null);
    setNotice(null);
    setBusyId(meal.id);
    const recipe = getRecipe(meal.recipeId);
    if (!recipe) {
      setError("Ricetta non trovata");
      setBusyId(null);
      return;
    }
    const consumed = consumedFromRecipe(recipe);
    try {
      const { shortages } = await confirmMeal(groupId, uid, meal.id, consumed);
      const shortagesNames = shortages.map(
        (i) => ingredientsMap.get(i)?.name ?? "Ingrediente sconosciuto",
      );
      setNotice({ shortages: shortagesNames, pendingSync: false });
    } catch (err) {
      if (err instanceof MealServiceError && err.code === "offline") {
        const onReject = (e: MealServiceError) => {
          setError(mealServiceErrorMessage(e.code));
          setNotice(null);
        };
        const { shortages } = confirmMealOffline(
          groupId,
          uid,
          meal.id,
          consumed,
          pantryQty,
          onReject,
        );
        const shortagesNames = shortages.map(
          (i) => ingredientsMap.get(i)?.name ?? "Ingrediente sconosciuto",
        );
        setNotice({ shortages: shortagesNames, pendingSync: true });
        //Attende che la connessione torni per far sparire l'avviso di sincronizzazione
        waitForPendingWrites(db).then(() =>
          setNotice((prev) => prev && { ...prev, pendingSync: false }),
        ).catch((e)=>{console.warn(e)});
      } else if (err instanceof MealServiceError) {
        setError(mealServiceErrorMessage(err.code));
      } else {
        setError("Errore nella conferma");
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4 p-4">
      {notice && (notice.shortages.length > 0 || notice.pendingSync) && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border bg-card p-3.5 text-card-foreground shadow-sm"
        >
          <Button
            variant="ghost"
            size="icon-sm"
            className="-mr-1 -mt-1 text-muted-foreground"
            aria-label="Chiudi avviso scorte"
            onClick={() => setNotice(null)}
          >
            <X aria-hidden="true" />
          </Button>
          {notice.pendingSync && (
            <p className="mt-0.5 text-sm text-muted-foreground">
              Salvato sul dispositivo, si sincronizzerà col ritorno della
              connessione
            </p>
          )}
          {notice.shortages.length > 0 && (
            <>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <CircleAlert className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <h2 className="text-sm font-medium">Scorta insufficiente</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Quantità non disponibili per:
                  </p>
                </div>
                <ul className="divide-y rounded-lg border px-3">
                  {notice.shortages.map((name, index) => (
                    <li
                      key={`${name}-${index}`}
                      className="flex items-center gap-2 py-2 text-sm"
                    >
                      <span
                        className="size-1.5 shrink-0 rounded-full bg-primary/60"
                        aria-hidden="true"
                      />
                      <span>{name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p className="min-w-0 flex-1 font-medium">{error}</p>
          <Button
            variant="ghost"
            size="icon-sm"
            className="-mr-1 -mt-1 text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label="Chiudi avviso"
            onClick={() => setError(null)}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      )}
      <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <header className="flex items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
              <CalendarDays className="size-4" aria-hidden="true" />
            </span>
            <h1 className="text-sm font-medium">Pasti da confermare</h1>
          </div>
          {pending.length > 0 && (
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
              {pending.length}
            </span>
          )}
        </header>

        {pending.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
            <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Check className="size-5" aria-hidden="true" />
            </span>
            <p className="text-sm font-medium">Tutto confermato</p>
            <p className="text-sm text-muted-foreground">
              Non ci sono pasti da confermare.
            </p>
          </div>
        ) : (
          <ul className="divide-y px-4">
            {pending.map((meal) => {
              const parsed = parseMealId(meal.id);
              const recipe = recipes.get(meal.recipeId);

              return (
                <li
                  key={meal.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium capitalize text-primary">
                        {parsed!.slot}
                      </span>
                      <time
                        dateTime={parsed!.date}
                        className="text-xs text-muted-foreground"
                      >
                        {formatShort(parsed!.date)}
                      </time>
                    </div>
                    <p className="truncate text-sm font-medium">
                      {recipe?.name ?? "Ricetta sconosciuta"}
                    </p>
                  </div>
                  <Button
                    className="w-full sm:w-auto"
                    disabled={busyId !== null}
                    onClick={() => handleConfirm(meal)}
                  >
                    <Check aria-hidden="true" />
                    {busyId === meal.id ? "Salvataggio..." : "Conferma"}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {history.length > 0 && (
        <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
          <header className="flex items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Check className="size-4" aria-hidden="true" />
              </span>
              <h2 className="text-sm font-medium">Storico pasti confermati</h2>
            </div>
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
              {history.length}
            </span>
          </header>
          <ul className="divide-y px-4">
            {history.map((m) => {
              const parsed = parseMealId(m.id);
              const recipeName = recipes.get(m.recipeId)?.name;
              return (
                <li className="flex items-center gap-3 py-3" key={m.id}>
                  <time
                    dateTime={parsed!.date}
                    className="shrink-0 rounded-md bg-muted px-2.5 py-1.5 text-xs font-medium text-muted-foreground"
                  >
                    {formatShort(parsed!.date)}
                  </time>
                  <p className="min-w-0 flex-1 text-sm font-medium">
                    {recipeName ?? "Ricetta sconosciuta"}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
