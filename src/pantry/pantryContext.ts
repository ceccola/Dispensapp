import { createContext } from "react";
import type { PantryItem } from "../types/model";

export type PantryValue = {status:'loading'}
	| {status:'error', error: Error}
	| {status:'ready', items: PantryItem[], get:(id:string)=>PantryItem | undefined}

export const PantryContext = createContext<PantryValue | null> (null); 