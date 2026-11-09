import { type ReactNode, useState, useEffect, useMemo } from "react";
import type { IngredientInfo} from "../types/model";
import { onSnapshot, collection } from "firebase/firestore";
import { db } from "../firebase";
import type { IngredientsValue } from "./ingredientsContext";
import { IngredientsContext } from "./ingredientsContext";

export function IngredientsProvider({groupId, children}:{groupId:string,children:ReactNode}){
	const [catalog, setCatalog] = useState<Map<string, IngredientInfo> | null>(null);
	const [catalogError, setCatalogError] = useState<Error | null>(null); 
	const [groupError, setGroupError] = useState<Error | null>(null); 
	const [groupIngredients, setGroupIngredients] = useState<Map<string, IngredientInfo> | null>(null);
	useEffect(()=>{
		const unsubscribe = onSnapshot(
			collection(db, 'catalog'), 
				(snap)=> {
					setCatalogError(null)
					const entries = snap.docs.map((d): [string, IngredientInfo]=>[d.id, d.data() as IngredientInfo])
					setCatalog(new Map<string, IngredientInfo>(entries));
					},
				(err)=>setCatalogError(err)
			); 
			return unsubscribe;
	}, []);

	useEffect(()=>{
		const unsub = onSnapshot(
			collection(db, 'groups', groupId, 'ingredients'),
			(snap)=> {
				setGroupError(null)
				const groupEntries = snap.docs.map((d): [string, IngredientInfo]=>[d.id, d.data() as IngredientInfo]); 
				setGroupIngredients(new Map<string, IngredientInfo>(groupEntries));
			}, 
			(err)=> setGroupError(err)
		)
		return unsub;
	}, [groupId]);

	const value: IngredientsValue = useMemo(()=>{
		const error = catalogError ?? groupError;
		if(error !== null){
			return {status:'error', error}
		} else if(catalog === null || groupIngredients === null) {
			return {status:'loading'}
		} else {
			const merged = new Map([...catalog, ...groupIngredients]);
			const get = (id:string): IngredientInfo => {
				const item = merged.get(id); 
				return item ?? {name:'Ingrediente sconosciuto',unit:'g', category:'Panetteria', unknown:true}
			}
			const list = [...merged].map(([id, info])=>({id, info}))
			return {status:'ready', get, list, catalog:merged}
		}
	}, [catalog, groupIngredients, catalogError, groupError])

	return (
    <IngredientsContext.Provider value={value}>
      {children}
    </IngredientsContext.Provider>
  )
}