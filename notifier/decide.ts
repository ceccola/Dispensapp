import { romeParts, Slot } from "./slots"

export type GroupInfo = {
	id:string, 
	shoppingDay:number | null, 
	mealStatus:'planned'|'confirmed'|null
}

// I documenti dei pasti sono identificati da data locale e tipo di pasto.
export function mealIdFor(now:Date, slot:Exclude<Slot, 'spesa'>):string{
	const parts = romeParts(now)
	return `${parts.date}_${slot}`

}

// La spesa segue il giorno scelto dal gruppo; i promemoria pasto servono solo se pianificato.
export function shouldNotify(slot:Slot, now:Date, g:GroupInfo):boolean{
	const weekday = romeParts(now).weekday
	if(slot === 'spesa'){
		return weekday === g.shoppingDay
	}
	return g.mealStatus === 'planned'
}
