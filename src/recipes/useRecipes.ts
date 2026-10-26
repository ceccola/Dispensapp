import { useContext } from "react";
import { RecipesContext } from "./recipesContext";

export function useRecipes(){
	const ctx = useContext(RecipesContext); 
	if(ctx === null) throw new Error('useRecipes va usato dentro un RecipesProvider'); 
	return ctx; 
}