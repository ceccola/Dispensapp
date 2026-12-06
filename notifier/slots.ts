export type Slot = 'pranzo' | 'cena' | 'spesa'

// Gli slot sono espressi nell'ora locale di Roma; il cron copre entrambi gli offset stagionali.
const SLOT_HOURS: Record<number, Slot> = {8:'spesa', 14:'pranzo', 21:'cena'}
// Il cron parte al minuto :10. 69 minuti dall'ora slot consentono fino a 59 minuti
// di ritardo, ma escludono il trigger dell'altro offset UTC, che arriva a +70 minuti.
const SLOT_MAX_ELAPSED_MINUTES = 69
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// I runner possono essere in UTC: centralizza qui la conversione all'ora di Roma.
export function romeParts(now:Date):{date:string, hour:number, minute:number, weekday:number}{
	const parts = new Intl.DateTimeFormat('en-CA', {
		timeZone:'Europe/Rome', 
		year:'numeric', month:'2-digit', day:'2-digit', 
		hour:'2-digit', minute:'2-digit', hourCycle:'h23', weekday:'short'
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
	const minute = Number(get('minute'))
	const weekday = WEEKDAYS.indexOf(get('weekday'))
	return {date, hour, minute, weekday}
}

// Restituisce lo slot più recente, se l'esecuzione rientra nella finestra di tolleranza.
export function slotForNow(now:Date):Slot|null{
	const {date, hour, minute} = romeParts(now)
	const localMinutes = hour * 60 + minute

	for (const [slotHour, slot] of Object.entries(SLOT_HOURS)) {
		const elapsedMinutes = localMinutes - Number(slotHour) * 60
		if (elapsedMinutes >= 0 && elapsedMinutes <= SLOT_MAX_ELAPSED_MINUTES) return slot
	}
	return null
}