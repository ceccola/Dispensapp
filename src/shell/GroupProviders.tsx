import { IngredientsProvider } from "@/ingredients/IngredientsProvider";
import { PantryProvider } from "@/pantry/PantryProvider";
import { RecipesProvider } from "@/recipes/RecipesProvider";
import type { ReactNode } from "react";

export function GroupProviders({groupId, children}:{groupId:string; children:ReactNode}) {
	return (
		<IngredientsProvider groupId={groupId}>
			<PantryProvider groupId={groupId}>
				<RecipesProvider groupId={groupId}>
					{children}
				</RecipesProvider>
			</PantryProvider>
		</IngredientsProvider>
	)
}