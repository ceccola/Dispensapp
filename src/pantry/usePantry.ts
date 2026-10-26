import { useContext } from "react";
import { PantryContext } from "./pantryContext";

export function usePantry(){
	const ctx = useContext(PantryContext); 
	if(ctx === null) throw new Error("usePantry va usato dentro un PantryProvider");
	return ctx; 
}