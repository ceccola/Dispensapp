import { romeParts, Slot } from "./slots"

export type GroupInfo = {
	id:string, 
	shoppingDay:number | null, 
	mealStatus:'planned'|'confirmed'|null
}

export function mealIdFor(now:Date, slot:Exclude<Slot, 'spesa'>):string{
	const parts = romeParts(now)
	return `${parts.date}_${slot}`

}

export function shouldNotify(slot:Slot, now:Date, g:GroupInfo):boolean{
	const weekday = romeParts(now).weekday
	if(slot === 'spesa'){
		return weekday === g.shoppingDay
	}
	return g.mealStatus === 'planned'
}
