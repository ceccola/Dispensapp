import { useIngredients } from "./useIngredients"
export function IngredientsDebug() {
  const ingredients = useIngredients()
  if (ingredients.status === 'loading') return <p>Caricamento...</p>
  if (ingredients.status === 'error') return <p>Errore: {ingredients.error.message}</p>
  return (
    <ul>
      {ingredients.list.map(({ id, info }) => (
        <li key={id}>{info.name} ({info.unit})</li>
      ))}
    </ul>
  )
}