export type Slot = 'pranzo' | 'cena' | 'spesa'

// Gli slot sono espressi nell'ora locale di Roma; il cron copre entrambi gli offset stagionali.
const SLOT_HOURS: Record<number, Slot> = {8:'spesa', 14:'pranzo', 21:'cena'}
// Recupera le run GitHub in ritardo, ma solo per uno slot dello stesso giorno locale.
const SLOT_GRACE_MINUTES = 4 * 60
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

// Restituisce lo slot già iniziato più recente, se rientra nella finestra di recupero.
export function slotForNow(now:Date, scheduledCron?:string):Slot|null{
	const {date, hour, minute} = romeParts(now)
	const localMinutes = hour * 60 + minute

	let utcOffsetMinutes: number | undefined
	if (scheduledCron !== undefined) {
		const [year, month, day] = date.split('-').map(Number)
		const localAsUtc = Date.UTC(year, month - 1, day, hour, minute)
		const utcMinute = Math.floor(now.getTime() / 60_000) * 60_000
		utcOffsetMinutes = Math.round((localAsUtc - utcMinute) / 60_000)
	}

	for (const [slotHour, slot] of Object.entries(SLOT_HOURS)) {
		if (utcOffsetMinutes !== undefined) {
			const expectedUtcHour = (Number(slotHour) - utcOffsetMinutes / 60 + 24) % 24
			if (scheduledCron !== `10 ${expectedUtcHour} * * *`) continue
		}
		const elapsedMinutes = localMinutes - Number(slotHour) * 60
		if (elapsedMinutes >= 0 && elapsedMinutes <= SLOT_GRACE_MINUTES) return slot
	}
	return null
}