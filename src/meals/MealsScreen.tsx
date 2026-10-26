import { useState } from "react";
import { addDays, dateKey, mealId, SLOTS, toDate, weekDays, type Slot } from "./dates";
import { useMeals } from "./useMeals";
import { MealSkeleton } from "./MealSkeleton";
import { Button } from "@/components/ui/button";
import { Badge, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "cn";
import { useRecipes } from "@/recipes/useRecipes";
import { RecipePickerDialog } from "./RecipePickerDialog";


type Picking = {day:string; slot:Slot} | null

const dayFormat = new Intl.DateTimeFormat('it-IT', {timeZone:'UTC', weekday:'long', day:'numeric', month:'long' })
const shortFormat = new Intl.DateTimeFormat('it-IT', {timeZone:'UTC', day:'numeric', month:'short'})
const formatDay = (key:string)=>dayFormat.format(toDate(key))
const formatShort = (key:string)=>shortFormat.format(toDate(key))
const capitalize = (s:string)=>{
	return `${s.charAt(0).toUpperCase()}${s.slice(1)}`
}
export function MealsScreen({groupId}:{groupId:string}){
	const [anchor, setAnchor] = useState(()=>dateKey(new Date()))
	const days = weekDays(anchor)
	const from = days[0]
	const toExclusive = addDays(days[6], 1)
	const meals = useMeals(groupId, from, toExclusive)
	const recipes = useRecipes()
	const [picking, setPicking] = useState<Picking>(null)

	if(meals.status === 'error') return <p>Errore pasti: {meals.error.message}</p>
	if(recipes.status === 'error') return <p>Errore ricette: {recipes.error.message}</p>
	if(meals.status === 'loading' || recipes.status === 'loading') return <MealSkeleton/>

	const today = dateKey(new Date()); 
	const isCurrentWeek = days.includes(today)

	const n = meals.invalidIds.length
	return(
		<div className="space-y-4 p-4">
			<div className="flex items-center justify-between gap-2">
				<Button variant='outline' size='icon' aria-label='Settimana precedente'
						onClick={()=>setAnchor(addDays(anchor, -7))}>
					<ChevronLeft/>
				</Button>
				<div className="text-center">
					<p className="text-sm font-medium">{`${formatShort(days[0])} - ${formatShort(days[6])}`}</p>
					<Button variant='ghost' size='sm' disabled={isCurrentWeek} onClick={()=>setAnchor(today)}>Oggi</Button>
				</div>
				<Button variant='outline' size='icon' aria-label='Settimana successiva'
						onClick={()=>setAnchor(addDays(anchor, 7))}>
					<ChevronRight/>
				</Button>
			</div>
			{meals.invalidIds.length > 0 && <p>{n === 1 ? 'Pasto non leggibile, lo slot può sembrare vuoto' : 'Pasti non leggibili, gli slot possono sembrare vuoti'} </p>}
			<div className="space-y-3">
				{days.map((day)=>(
					<section key={day} className={cn('space-y-2 rounded-md border p-3', day === today && 'border-2 border-primary ')}>
						<h2 className="text-sm font-medium capitalize">{formatDay(day)}</h2>
						{SLOTS.map((slot)=>{
							const meal = meals.get(mealId(day,slot))
							const recipe = meal ? recipes.get(meal.recipeId) : undefined
							const label = meal && recipe ? recipe.name : meal? 'Ricetta sconosciuta' : 'Aggiungi'

							return (
								<button 
									key={slot}
									type="button"
									disabled={meal?.status === 'confirmed'}
									onClick={()=>setPicking({day, slot})}
									className='flex w-full items-center justify-between rounded-md border p-3 text-left disabled:opacity-60'
								>
									<span className="capitalize">{slot}</span>
									<span>{label}</span>
									{meal?.status === 'confirmed' && <Badge>Confermato</Badge>}
								</button>
							)
						})}
					</section>
				))}
			</div>
			{picking && <RecipePickerDialog 
							key={`${picking.day}-${picking.slot}`}
							groupId={groupId}
							day={picking.day}
							slot={picking.slot}
							title={`${capitalize(picking.slot)} · ${formatDay(picking.day)}`}
							meal={meals.get(mealId(picking.day, picking.slot))}
							recipes={recipes.items}
							onClose={()=>setPicking(null)}
							/>}
		</div>
	)
}