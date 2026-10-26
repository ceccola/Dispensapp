import { useIngredients } from "../ingredients/useIngredients";
import { usePantry } from "./usePantry";

// Componente provvisorio: va montato DENTRO IngredientsProvider e PantryProvider.
// Da cancellare quando c'è la schermata dispensa.
export function PantryDebug() {
  const ingredients = useIngredients();
  const pantry = usePantry();

  if (ingredients.status === "error") return <p>Errore ingredienti: {ingredients.error.message}</p>;
  if (pantry.status === "error") return <p>Errore dispensa: {pantry.error.message}</p>;
  if (ingredients.status === "loading" || pantry.status === "loading") return <p>Caricamento...</p>;

  if (pantry.items.length === 0) return <p>Dispensa vuota</p>;

  return (
    <ul>
      {pantry.items.map((item) => {
        const info = ingredients.get(item.ingredientId);
        return (
          <li key={item.ingredientId}>
            {info.unknown ? `${item.ingredientId} (ingrediente sconosciuto)` : info.name}
            : {item.qty} {info.unknown ? "" : info.unit}
            {item.minThreshold !== undefined && ` (soglia ${item.minThreshold})`}
          </li>
        );
      })}
    </ul>
  );
}