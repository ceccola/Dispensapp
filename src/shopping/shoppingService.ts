
import { db } from "@/firebase";
import { addDays, dateKey, localDateFromKey } from "@/meals/dates";
import { parseMeal } from "@/meals/parseMeal";
import type { Meal, Recipe, RecipeDoc, ShoppingItem, ShoppingItemDoc, weekDay } from "@/types/model";
import {
  collection,
  doc,
  documentId,
  DocumentReference,
  getDocFromServer,
  getDocsFromServer,
  increment,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  boughtFromShopping,
  computeShopping,
  needsFromMeals,
  plannedInRange,
  projectPantry,
  ShoppingServiceError,
  type Need,
} from "./computeShopping";
import { isRecipeIngredient } from "@/recipes/guards";

export type PantryEntry = { qty: number; minThreshold?: number };

export type ShoppingPeriod = {
  projectUntil:string, //Scorta proiettata fino a questa data inclusa
  needsFrom: string, //Primo giorno di fabbisogno
  needsTo:string
}

export function periodFor(listId:string, today:string):ShoppingPeriod{
  const projectUntil = listId > today ? listId : today
  const needsFrom = addDays(projectUntil, 1)
  const needsTo = addDays(listId, 7)
  return {projectUntil, needsFrom, needsTo}
}

export async function generateShoppingList(
  groupId: string,
  uid: string,
  shoppingDate: string, //Data della prossima spesa
): Promise<{
  skippedMeals: Meal[];
  invalidMealIds: string[];
  itemsCount: number;
}> {
  const listRef = doc(db, "groups", groupId, "shoppingLists", shoppingDate);
  const today = dateKey(new Date())
  const period = periodFor(shoppingDate, today)
  const from = addDays(today, -7);
  const toExclusive = period.needsTo;
  const g = (name: string) => collection(db, "groups", groupId, name);
  
  
  //Legge dal server i pasti, la dispensa, le ricette, la lista e i suoi item 
  let mealsSnap, pantrySnap, recipesSnap, listSnap, itemsSnap;
  try {
    [mealsSnap, pantrySnap, recipesSnap, listSnap, itemsSnap] =
      await Promise.all([
        getDocsFromServer(
          query(
            g("meals"),
            where(documentId(), ">=", from),
            where(documentId(), "<", addDays(toExclusive, 1)),
          ),
        ),
        getDocsFromServer(g("pantry")),
        getDocsFromServer(g("recipes")),
        getDocFromServer(listRef),
        getDocsFromServer(collection(listRef, "items")),
      ]);
  } catch (e) {
    throw new ShoppingServiceError("offline", e);
  }

  //Controlla che la lista della spesa sia aperta e che non abbia elementi già spuntati
  if (listSnap.exists() && listSnap.data().status !== "open")
    throw new ShoppingServiceError("already-completed");
  if (itemsSnap.docs.some((d) => d.data().checked === true))
    throw new ShoppingServiceError("has-checked");

  //Parsing dei pasti nel lasso di tempo
  const meals: Meal[] = [];
  const invalidMealIds: string[] = [];
  for (const d of mealsSnap.docs) {
    const parsed = parseMeal(d.id, d.data());
    if (parsed === null) invalidMealIds.push(d.id);
    else meals.push(parsed);
  }

  //Parsing degli ingredienti in dispensa
  const pantry = new Map<string, PantryEntry>();
  for (const d of pantrySnap.docs) {
    const { qty, minThreshold } = d.data();
    if (typeof qty !== 'number' || !Number.isFinite(qty) || qty < 0)
      throw new ShoppingServiceError("invalid-pantry"); 
    pantry.set(d.id, { qty, minThreshold });
  }
  

  //Parsing delle ricette 
  const recipes = new Map<string, Recipe>();
  for (const d of recipesSnap.docs) {
	const data = d.data() as RecipeDoc
	const ok = Array.isArray(data.ingredients) && data.ingredients.every(
		(i)=>isRecipeIngredient(i)
	)
	if(!ok) {continue}
    recipes.set(d.id, {...data, id:d.id});
  }
  
  //Calcolo
  const consumed = needsFromMeals(
     //Ingredienti consumati fino alla sera del giorno della spesa
    plannedInRange(meals, null, period.projectUntil),
    recipes,
  );
  
  const required = needsFromMeals( 
    //Ingredienti necessari fino al prossimo giorno della spesa
    plannedInRange(meals, period.needsFrom,period.needsTo),
    recipes,
  );

  const rows = computeShopping(
    required.needs,
    projectPantry(pantry, consumed.needs),
  );

  //Aggiornamento firestore
  const newById = new Map(rows.map((r)=>[r.ingredientId, r.qty])) //Ingredienti della lista nuova
  const oldById = new Map(itemsSnap.docs.map((d)=>[d.id, d])) //Ingredienti attualmente in lista
  const toDelete:DocumentReference[] = [] //Documenti da cancellare
  const toCreate:Need[] = [] //Nuovi documenti della lista

  for(const d of itemsSnap.docs){ //Elementi della vecchia lista ma non nella nuova -> elimina
    if(!newById.has(d.id)) toDelete.push(d.ref)
  }

  for (const r of rows){
    const old = oldById.get(r.ingredientId)
    
    if(old === undefined){ //Elementi nella nuova lista ma non nella vecchia -> crea
      toCreate.push(r)
      continue
    }
    const oldQty = old.data().qty
    if(typeof oldQty !== "number" || !Number.isFinite(oldQty) || r.qty !== oldQty){ //Se è cambiata la quantità -> elimina e ricrea
      toDelete.push(old.ref)
      toCreate.push(r)
    } 
  }

  //Controlla se c'è almeno un id in comune tra cancellazioni e creazioni
  const deletedIds = new Set(toDelete.map((r)=>r.id))
  const recreated = toCreate.some((c)=>deletedIds.has(c.ingredientId))
  if(!recreated){ //Se non ci sono elementi in comune vanno solo creati elementi
    const batch = writeBatch(db)
    if(!listSnap.exists()) batch.set(listRef, {status:'open', createdBy:uid, createdAt:serverTimestamp()})
    for(const d of toDelete){
    batch.delete(d)
    }
    for(const c of toCreate){
    batch.set(doc(listRef, 'items', c.ingredientId), {qty:c.qty, checked:false} satisfies ShoppingItemDoc)
    }
    await batch.commit().catch((e)=>{throw new ShoppingServiceError('write-failed', e)}
    )
  } else { //Se ci sono elementi in comune, prima elimina e poi crea
    const batch1 = writeBatch(db)
    if(!listSnap.exists()) batch1.set(listRef, {status:'open', createdBy:uid, createdAt:serverTimestamp()})
    for(const d of toDelete){
      batch1.delete(d)
    }
    await batch1.commit().catch((e)=>{throw new ShoppingServiceError('write-failed', e)})
    const batch2 = writeBatch(db)
    for(const c of toCreate){
      batch2.set(
        doc(listRef, 'items', c.ingredientId), 
        {qty:c.qty, checked:false} satisfies ShoppingItemDoc
      )
    }
    await batch2.commit().catch((e)=>{throw new ShoppingServiceError('write-failed', e)})
  }
  return {
    skippedMeals:[...consumed.skippedMeals, ...required.skippedMeals], 
    invalidMealIds,
    itemsCount:rows.length
  }
}

export function nextShoppingDate(
  today: string, //yyyy-mm-dd
  shoppingDay: weekDay,
): string { //Restituisce la data della spesa più vicina
  const date = localDateFromKey(today);
  const dow = date.getDay();
  //Numero di giorni che mancano allo shoppingDay
  const delta = (shoppingDay - dow + 7) % 7;
  return addDays(today, delta);
}

export function confirmShopping(
	groupId:string, 
	uid:string, 
	listId:string, 
	items:ShoppingItem[]
):Promise<void>{
	const batch = writeBatch(db)
	const bought = boughtFromShopping(items)
  const totals = new Map<string, number>()
  if(bought.length === 0) throw new ShoppingServiceError('bought-empty')
  
  //Valida e accorpa le quantità degli ingredienti comprati
	for (const i of bought){
		if(i.ingredientId.trim() === '' || !Number.isFinite(i.qty) || i.qty <= 0){
      throw new ShoppingServiceError('invalid-item')
    }
    totals.set(i.ingredientId, (totals.get(i.ingredientId) ?? 0)+i.qty)
	}
  if(totals.size + 1  > 500){
    throw new ShoppingServiceError('too-many-items')
  }
  for(const [id, qty] of totals){ //Incrementa le quantità della dispensa
    batch.set(
      doc(db, 'groups', groupId, 'pantry', id), 
      {qty:increment(qty)}, 
      {merge:true}
    )
  }
  //Chiude la lisa della spesa 
	batch.update(doc(db, 'groups', groupId, 'shoppingLists', listId), {status:'confirmed', confirmedBy:uid, confirmedAt:serverTimestamp()})
	return batch.commit()
}

