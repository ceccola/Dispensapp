import type { UnitMeasures } from "@/types/model"

export type ModelRow = {
	id:string | null, name:string|null, qty:number | null,
	unit:UnitMeasures|null, line:string, isFood:boolean
}

export type ReviewRow = 
	| {kind:'matched',line:string, ingredientId:string, qty:number|null, source:'alias'|'model', printed:{qty:number | null, unit:UnitMeasures | null}}
	| {kind:'unknown', line:string, printed:{qty:number | null, unit:UnitMeasures | null}}

export type Review = {rows:ReviewRow[], discardedCount:number}
const TAIL = /\s+(?:\d{1,2}[.,]\d{2}\s*%\s+)?\d+[.,]\d{2}\s*€?\s*$/
export function normalizeLine(line:string):string{
	return line.replace(TAIL, '') //Elimina eventuali prezzi e 
			.toLowerCase() //Tutte minuscole
			.normalize('NFD').replace(/\p{Diacritic}/gu, '') //Elimina lettere con accenti 
			.replace(/[^\p{L}\p{N}%]/gu, ' ') //Tutto ciò che non è una cifra, una lettera o un % diventa spazio
			.replace(/\s+/g, ' ').trim() //Compata spazi multipli e toglie spazi ai bordi
}
const FACTORS: Record<string, {base:UnitMeasures, factor:number}> = {
	'kg':{base:'g', factor:1000},
	'kgs':{base:'g', factor:1000},
	'g':{base:'g', factor:1},
	'l':{base:'ml', factor:1000}, 
	'lt':{base:'ml', factor:1000}, 
	'ml':{base:'ml', factor:1}, 
	'pz':{base:'pz', factor:1}
}
export function toBaseUnit(qty:number|null,unit:string|null, base:UnitMeasures):number|null{
	if(qty === null || !Number.isFinite(qty) || qty <= 0) return null 
	if(unit === null) return base === 'pz' ? qty: null
	const key = unit.toLowerCase()
							.replace(/\s+/g, ' ').trim()
							.replace(/\.$/, '')
	const entry = FACTORS[key]

	if(entry === undefined || entry.base !== base){
		return base === 'pz'? qty : null
	}
	return Math.round(qty * entry.factor * 1e6)/1e6
}
export function buildReview(
	rows:ModelRow[], 
	catalog:Map<string, {unit:UnitMeasures}>, 
	aliases:Map<string, string>
):Review{
	const review:Review = {rows:[], discardedCount:0}
	for(const r of rows){
		if(r.isFood === false){
			review.discardedCount++
			continue
		}
		const aliasId =aliases.get( normalizeLine(r.line))
		const qty= r.qty!==null && Number.isFinite(r.qty)&& r.qty > 0 ?r.qty:null
		
		const printed = {qty, unit:r.unit}
		const aliasIng = aliasId !== undefined ? catalog.get(aliasId) : undefined
		const modelIng = r.id !== null? catalog.get(r.id) : undefined

		if(aliasId !== undefined && aliasIng !== undefined){
			review.rows.push({
				kind:'matched', line:r.line, ingredientId:aliasId, source:'alias', 
				qty:toBaseUnit(r.qty, r.unit, aliasIng.unit), printed
			})
			continue
		}
		if(r.id && modelIng !== undefined){
			review.rows.push({
				kind:'matched', line:r.line, ingredientId:r.id, source:'model', 
				qty:toBaseUnit(r.qty, r.unit, modelIng.unit), printed
			})
			continue
		}
		review.rows.push({kind:'unknown', line:r.line, printed})
	}
	return review
}
function hasExpectedProps(e:unknown): e is ModelRow{
	return (
		e instanceof Object &&
		'line' in e && typeof e.line === 'string' && normalizeLine(e.line) !== '' && 
		'id' in e && (typeof e.id === 'string' || e.id === null) && 
		'name' in e && (typeof e.name === 'string' || e.name === null) && 
		'unit' in e && (typeof e.unit === 'string' || e.unit === null) && 
		'qty' in e && (Number.isFinite(e.qty) || e.qty === null) && 
		'isFood' in e && typeof e.isFood === 'boolean'

	)
}
export function parseModelRows(data:unknown):{rows:ModelRow[], malformed:number} | null{
	if(!Array.isArray(data)) return null 
	let malformed = 0
	const rows:ModelRow[] = []
	for(const e of data){
		if(!hasExpectedProps(e)){
			malformed++
			continue
		}
		rows.push(e)
	}
	return {rows, malformed}
}