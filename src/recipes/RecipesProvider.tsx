import { db } from "@/firebase";
import { type Recipe, type RecipeDoc} from "@/types/model";
import { collection, onSnapshot } from "firebase/firestore";
import { useState, useEffect, useMemo, type ReactNode} from "react";
import { RecipesContext, type RecipesValue } from "./recipesContext";
import { isRecipeIngredient } from "./guards";
export function RecipesProvider({groupId, children}:{groupId:string, children:ReactNode}){
	const [recipes, setRecipes] = useState<Recipe[] | null>(null); 
	const [error, setError] = useState<Error | null>(null); 

	useEffect(()=>{
		const unsubscribe = onSnapshot(
			collection(db, 'groups', groupId, 'recipes'),
			(snap)=>{
				
				setError(null);
				setRecipes(snap.docs.map((d)=>{
					const data = d.data() as RecipeDoc; 
					const raw:unknown[] = Array.isArray(data.ingredients) ? data.ingredients : []; 
					const ingredients = raw.filter(isRecipeIngredient); 
					const invalidRows = raw.filter((x)=>!isRecipeIngredient(x));
					return {...data, id:d.id, ingredients, invalidRows}
				})); 
			},
			(err)=>setError(err)
		)
		return unsubscribe; 
	}, [groupId]);

	const value:RecipesValue = useMemo(()=>{
		if(error){
			return {status:'error', error}
		} else if(recipes === null){
			return {status:'loading'}
		} else {
			const byId = new Map(recipes.map((i)=>[i.id, i])); 
			return {status:'ready', items: recipes, get:(id:string) => byId.get(id)}
		}
	}, [recipes, error]);

	return (
		<RecipesContext.Provider value={value}>
			{children}
		</RecipesContext.Provider>
	)

}