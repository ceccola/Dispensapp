import { useContext } from "react";
import { IngredientsContext } from "./ingredientsContext";

export function useIngredients(){
	const ctx = useContext(IngredientsContext); 
	if (ctx === null){
		throw new Error("useIngredients deve essere usato dentro un IngredientsProvider")
	}
	return ctx;
}