import { useState, useEffect, type ReactNode, useMemo } from "react";
import { onSnapshot, collection } from "firebase/firestore";
import type { PantryDoc, PantryItem } from "../types/model";
import { db } from "../firebase";
import { PantryContext, type PantryValue } from "./pantryContext";

export function PantryProvider({children, groupId}:{children:ReactNode, groupId:string}){
	const [pantry, setPantry] = useState<PantryItem[] | null>(null); 
	const [error, setError] = useState<Error | null>(null); 

	useEffect(()=>{
		const unsubscribe = onSnapshot(
			collection(db, 'groups',groupId, 'pantry'), 
			(snap)=>{
				setError(null); 
				setPantry(snap.docs.map((d)=>({ingredientId:d.id, ...(d.data() as PantryDoc)})));
			},
			(err)=>setError(err)
		)
		return unsubscribe; 
	}, [groupId]);

	const value: PantryValue = useMemo(()=>{
		if(error){
			return {status:'error', error};
		} else if (pantry ===  null) {
			return {status:'loading'}
		} else {
			const byId = new Map(pantry.map((i)=>[i.ingredientId, i])); 
			return {status:'ready', items:pantry, get:(id:string) => byId.get(id)}
		}	
	}, [pantry, error]); 

	return (
		<PantryContext.Provider value={value}>
			{children}
		</PantryContext.Provider>
	)
}