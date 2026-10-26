
export const SLOTS = ['pranzo', 'cena'] as const //Ordine di visualizzazione
export type Slot = (typeof SLOTS)[number]
export function toDate(key:string):Date{
	//Decostruisce la striga rappresentante la data e costruisce un oggetto Date
	const [year, month, day] = key.split("-").map(Number);
  	const timestamp = Date.UTC(year, month - 1, day);
	return new Date(timestamp)
}
export function toKey(date:Date):string{
	return date.toISOString().slice(0,10)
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

export function weekDays(anchor: string): string[] {
  const date = toDate(anchor)
  //trova il giorno della settimana corrispondente al giorno anchor
  const dow = date.getUTCDay()
  //Trova il lunedì della settimana
  const back = (dow + 6)%7
  //Porta date al lunedì
  date.setUTCDate(date.getUTCDate()-back)
  //Mette nel risultato le stringhe formattare dei giorni della settimana di interesse
  const ids:string[] = []
  for(let i = 0; i<7; i++){
	ids.push(toKey(date))
	date.setUTCDate(date.getUTCDate()+1)
  }
  return ids
}

export function addDays(key:string, n:number):string{
	//Restituisce la stringa del giorno key + n giorni in avanti
	const date = (toDate(key))
	date.setUTCDate(date.getUTCDate() +n )
	return toKey(date)
}

