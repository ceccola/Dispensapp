import { getAI, getGenerativeModel, GoogleAIBackend, SchemaType} from "firebase/ai";
import { app, db } from "@/firebase";
import { resizeImage } from "./resizeImage";
import { fileToGenerativePart } from "./fileToGenerativePart";
import { normalizeLine, parseModelRows, type ModelRow } from "./review";
import { ReceiptError } from "./receiptService";
import { boughtFromShopping, shouldCloseShoppingListAfterReceipt, ShoppingServiceError, type BoughtItem } from "@/shopping/computeShopping";
import { doc, increment, serverTimestamp, writeBatch } from "firebase/firestore";
import type { ShoppingItem } from "@/types/model";

export const schema = {
  type: SchemaType.ARRAY, 
  items: {
    type: SchemaType.OBJECT, 
    properties: {
      id:{type: SchemaType.STRING, nullable:true, description:"Id dell'oggetto secondo il catalogo passato, null se non c'è nel catalogo"},
      name: {type: SchemaType.STRING, description:"Nome semplice dell'oggetto senza marche o attributi"},
      qty: {type: SchemaType.NUMBER, nullable:true, description: "Quantità acquistata se deducibile dallo scontrino, null se non è leggibile"}, 
      unit: {type: SchemaType.STRING, nullable:true, description: "Unità di misura con cui si quantifica l'oggetto, null se non è leggibile"},
      line: {type: SchemaType.STRING, description:"Linea dello scontrino corrispondente all'oggetto, riportata così come sta scritta sullo scontrino"},
      isFood: {type: SchemaType.BOOLEAN, description:"true se l'oggetto appartiene alla categoria del cibo, false altrimenti"}
    },
    required: ["id", "name", "qty", "unit", "line", "isFood"],
  }
}
// Initialize the Gemini Developer API backend service.
const ai = getAI(app, { backend: new GoogleAIBackend() });
export const model = getGenerativeModel(ai, { model: "gemini-3.5-flash-lite", generationConfig:{
                                                                          thinkingConfig:{thinkingLevel:"MEDIUM"},
                                                                          temperature: 0, 
                                                                          responseMimeType:"application/json", 
                                                                          responseSchema: schema}}, {timeout: 300_000});

export type ReceiptReading = {
	rows:ModelRow[], 
	malformed:number, //Righe della risposta bocciate dalla validazione
	ms:number, //Tempo della risposta in ms 
	tokens:{input?:number, output?:number, total?:number} //Token usati 
	raw:string //Risposta grezza
}

export function buildPrompt(catalog:{id:string, name:string}[]){
	return `Leggi il catalogo ${JSON.stringify(catalog)} e lo scontrino e restituisci un array di oggetti così come specificato nello 
    schema a te passato, nota bene che il campo ID deve avere il valore corrispondente a quello del catalogo se l'oggetto è contenuto 
    in esso, null altrimenti o in caso di ambiguità. Nota anche che in alcuni scontrini la quantità acquistata di alcuni prodotti 
    può comparire nella riga subito prima della voce relativa, non sempre nella riga successiva alla voce del prodotto. 
    Includi tutte le righe tranne quelle relative a sconti, totale, sacchetti e carte fedeltà.`
}
export async function readReceipt(
	file:File, 
	catalog:{id:string, name:string}[]
):Promise<ReceiptReading>{
	if(!navigator.onLine) throw new ReceiptError('offline')
	const prompt = buildPrompt(catalog)
    let imagePart
	try {
		imagePart = await fileToGenerativePart(await resizeImage(file))
	} catch(e){
		throw new ReceiptError('invalid-image', e)
	}

	const before = performance.now()
	let text:string 
	let usage
	try{
		const result = await model.generateContent([prompt, imagePart])
		text = result.response.text()
		usage = result.response.usageMetadata
	} catch (e){
		throw new ReceiptError('ai-error', e)
	}

	const ms = performance.now() - before

	let data:unknown 
	try {
		data = JSON.parse(text)
	} catch(e){
		throw new ReceiptError('invalid-json', e)
	}

	const parsed = parseModelRows(data)
	if(parsed === null) throw new ReceiptError('invalid-response')
	return ({
		rows:parsed.rows, 
		malformed:parsed.malformed, 
		ms, 
		tokens:{input:usage?.promptTokenCount, output:usage?.candidatesTokenCount, total:usage?.totalTokenCount},
		raw:text
	})
}

export type AliasWrite = {key:string, ingredientId:string, line:string} //Key = hash della riga normalizzata 
export function commitBought(
	groupId:string, uid:string, listId:string, 
	bought:BoughtItem[],
	toCheck:string[], //Id delle righe della liste da spuntare
	aliasWrites:AliasWrite[],
	confirmList = true,
):Promise<void>{
	if(bought.length === 0) throw new ShoppingServiceError('bought-empty')
	const totals = new Map<string, number>()
	for (const i of bought){
		if(i.ingredientId.trim() === '' || !Number.isFinite(i.qty) || i.qty <= 0){
		throw new ShoppingServiceError('invalid-item')
	}
	totals.set(i.ingredientId, (totals.get(i.ingredientId) ?? 0)+i.qty)
	}
	if(totals.size + toCheck.length + aliasWrites.length + Number(confirmList) > 500){
		throw new ShoppingServiceError('too-many-items');
	}
	const batch = writeBatch(db)
	for(const id of toCheck){
		batch.update(
			doc(db, 'groups', groupId, 'shoppingLists', listId, 'items', id), 
			{checked:true}
		)
	}
	for(const [id, qty] of totals){
		batch.set(
			doc(db, 'groups', groupId, 'pantry', id),
			{qty:increment(qty)}, 
			{merge:true}
		)
	}
	for(const w of aliasWrites){
		batch.set(
			doc(db, 'groups',groupId, 'aliases', w.key), 
			{line: w.line, ingredientId:w.ingredientId}
		)
	}
	if(confirmList){
		batch.update(
			doc(db, 'groups', groupId, 'shoppingLists', listId),
			{status:'confirmed', confirmedBy:uid, confirmedAt:serverTimestamp()}
		)
	}

	return batch.commit()
}
export function confirmShopping(groupId:string, uid:string, listId:string, items:ShoppingItem[]){
	return commitBought(groupId, uid, listId, boughtFromShopping(items) ,[], [])
}

export async function sha256Hex(text:string):Promise<string>{
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
	return Array.from(new Uint8Array(digest)) 
		.map((b)=>b.toString(16).padStart(2,'0'))
		.join('')
}

export async function confirmReceipt(
	groupId:string, uid:string, listId:string, 
	rows:{ingredientId:string, qty:number, line:string, chosenByUser:boolean}[], 
	listItems:ShoppingItem[]
):Promise<void>{
	const bought:BoughtItem[] = rows.map((r)=>({ingredientId:r.ingredientId, qty:r.qty}))
	const listItemIds = new Set(listItems.map((item)=>item.id))
	const toCheck = [...new Set(bought.filter((i)=>listItemIds.has(i.ingredientId)).map((i)=>i.ingredientId))]
	const listIsComplete = shouldCloseShoppingListAfterReceipt(listItems, new Set(bought.map((item)=>item.ingredientId)))
	const chosen = rows.filter((r)=>r.chosenByUser)
	const aliases:AliasWrite[] = []
	for(const r of chosen){
		const normalized = normalizeLine(r.line)
		const key = await sha256Hex(normalized)
		aliases.push({key, ingredientId:r.ingredientId,line:normalized})
	}	
	return commitBought(groupId, uid, listId, bought, toCheck, aliases, listIsComplete)
}
