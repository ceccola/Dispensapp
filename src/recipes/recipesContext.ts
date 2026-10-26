import type { Recipe } from "@/types/model";
import { createContext } from "react";

export type RecipesValue = {status:'loading'}
	| {status:'error'; error:Error}
	| {status:'ready'; items:Recipe[], get:(id:string)=>Recipe | undefined}

export const RecipesContext = createContext<RecipesValue | null>(null); 