import { createContext } from "react";
import type { IngredientInfo} from "../types/model";

export type IngredientsValue = {status:'loading'} 
	| {status:'error', error:Error} 
	| {status:'ready'; get: (id:string) => IngredientInfo, list:{id:string, info:IngredientInfo}[], catalog:Map<string, IngredientInfo>}

export const IngredientsContext = createContext<IngredientsValue | null> (null); 