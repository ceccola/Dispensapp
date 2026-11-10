export type Slot = 'pranzo' | 'cena' | 'spesa'

const SLOT_HOURS: Record<number, Slot> = {8:'spesa', 14:'pranzo', 21:'cena'}
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function romeParts(now:Date):{date:string, hour:number, weekday:number}{
	const parts = new Intl.DateTimeFormat('en-CA', {
		timeZone:'Europe/Rome', 
		year:'numeric', month:'2-digit', day:'2-digit', 
		hour:'2-digit', hourCycle:'h23', weekday:'short'
	}).formatToParts(now)

	const partsMap:Map<string, string> = new Map(parts
					.map(({type, value})=>[type, value]))
	function get(type:string):string{
		const v = partsMap.get(type)
		if(v===undefined) throw new Error(`Intl: manca la parte ${type}`)
		return v
	}
	const date = `${get('year')}-${get('month')}-${get('day')}`
	const hour = Number(get('hour'))
	const weekday = WEEKDAYS.indexOf(get('weekday'))
	return {date, hour, weekday}
}

export function slotForNow(now:Date):Slot|null{
	const {hour} = romeParts(now)
	return SLOT_HOURS[hour] ?? null
}