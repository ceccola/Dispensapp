const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/; 
export const SLOTS = ["pranzo", "cena"] as const; //Ordine di visualizzazione
export type Slot = (typeof SLOTS)[number]; 
export const dayFormat = new Intl.DateTimeFormat("it-IT", { //Data formattata
	timeZone: "UTC",
	weekday: "long",
	day: "numeric",
	month: "long",
});
export const shortFormat = new Intl.DateTimeFormat("it-IT", { //Formato breve per le date
	timeZone: "UTC",
	day: "numeric",
	month: "short",
});

//Funzioni di formattazione delle date
export const formatDay = (key: string) => dayFormat.format(toDate(key));
export const formatShort = (key: string) => shortFormat.format(toDate(key));

export function toDate(key: string): Date {
	//Decostruisce la striga rappresentante la data e costruisce un oggetto Date
	const [year, month, day] = key.split("-").map(Number);
	const timestamp = Date.UTC(year, month - 1, day);
	return new Date(timestamp);
}

function toKey(date: Date): string { 
	return date.toISOString().slice(0, 10);
}
export function dateKey(d: Date): string {
	//Formatta una data nel formato yyyy-mm-dd rispetto al calendario di Roma
	const formatter = new Intl.DateTimeFormat("it-IT", {
		timeZone: "Europe/Rome",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	});
	const parts = formatter.formatToParts(d);
	const values = Object.fromEntries(
		parts
			.filter((part) => ["year", "month", "day"].includes(part.type))
			.map(({ type, value }) => [type, value]),
	);
	return `${values.year}-${values.month}-${values.day}`;
}

export function mealId(date: string, slot: Slot): string {
	//Compone e ritorna gli ID dei documenti dei pasti
	return `${date}_${slot}`;
}
export function parseMealId(id: string): { date: string; slot: Slot } | null {
	const parts = id.split("_");
	//Controlla che l'id passato sia composto di 2 parti
	if (parts.length !== 2) return null;
	//Controlla corretto formato dello slot e della data
	if (!SLOTS.includes(parts[1] as Slot) || !DATE_FORMAT.test(parts[0]))
		return null;
	return { date: parts[0], slot: parts[1] as Slot };
}

export function weekDays(anchor: string): string[] { //Restituisce i giorni della settimana che contiene la data passata 
	const date = toDate(anchor);
	//trova il giorno della settimana corrispondente al giorno anchor
	const dow = date.getUTCDay();
	//Trova il lunedì della settimana
	const back = (dow + 6) % 7;
	//Porta date al lunedì
	date.setUTCDate(date.getUTCDate() - back);
	//Mette nel risultato le stringhe formattate dei giorni della settimana di interesse
	const ids: string[] = [];
	for (let i = 0; i < 7; i++) {
		ids.push(toKey(date));
		date.setUTCDate(date.getUTCDate() + 1);
	}
	return ids;
}

export function addDays(key: string, n: number): string {
	//Restituisce la stringa del giorno key + n giorni in avanti
	const date = toDate(key);
	date.setUTCDate(date.getUTCDate() + n);
	return toKey(date);
}

//Funzioni helper per la data selezionata dal calendario popup (lavorano col calendario locale)
export function keyFromLocalDate(date: Date): string {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, "0");
	const d = String(date.getDate()).padStart(2, "0");
	return `${y}-${m}-${d}`;
}
export function localDateFromKey(key: string) {
	const parts = key.split("-");
	return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}
