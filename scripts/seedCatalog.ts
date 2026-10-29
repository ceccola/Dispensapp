import { readFileSync } from "node:fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import dotenv from "dotenv";

dotenv.config({path:'.env.local'})
//Sceglie in base alla variabile FIRESTORE_EMULATOR_HOST se scrivere su emulatore o su firestore
if(process.env.FIRESTORE_EMULATOR_HOST){ 
	initializeApp({projectId:"dispensapp-5cfb9"});
} else {
	const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS; 
	if(!keyPath){
		throw new Error("Imposta GOOGLE_APPLICATION_CREDENTIALS con il percorso del service account");
	}
	initializeApp({credential:cert(keyPath)});
}
const db = getFirestore()

const units = ['g', 'ml', 'pz'] as const //unità permesse
type Unit = (typeof units)[number]
const categories = [ 
  'Ortofrutta',
  'Carne',
  'Pesce',
  'Salumi e formaggi',
  'Latticini e uova',
  'Panetteria',
  'Pasta, riso e cereali',
  'Conserve e legumi',
  'Condimenti e spezie',
  'Dolci e colazione',
  'Bevande',
  'Surgelati',
] as const
type Category = (typeof categories)[number]
type CatalogItem = {
	id: string
	name: string
	unit: Unit
	category: Category
	typicalPack?: number
}

//Legge il catalogo degli item da catalog.json
const items: CatalogItem[] = JSON.parse(readFileSync('scripts/catalog.json', 'utf8'))

//Chiavi permesse in un item del catalogo
const ALLOWED = ['id', 'name', 'unit', 'category', 'typicalPack']
console.log(ALLOWED.slice(0, -1))
//Regex per controllo id
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
//Id inseriti nel catalogo
const seen = new Set<string>()
const seenNames = new Set<string>()
const counters: Record<Category, number> = {
  'Ortofrutta':0,
  'Carne':0,
  'Pesce':0,
  'Salumi e formaggi':0,
  'Latticini e uova':0,
  'Panetteria':0,
  'Pasta, riso e cereali':0,
  'Conserve e legumi':0,
  'Condimenti e spezie':0,
  'Dolci e colazione':0,
  'Bevande':0,
  'Surgelati':0
}
let nItems = 0
for(const item of items){
	//test sulle chiavi dell'oggetto
	const keys = Object.keys(item)
	if(!keys.every((key)=>ALLOWED.includes(key))) throw new Error(`L'item ${JSON.stringify(item)} ha chiavi non permesse`);
	if(!ALLOWED.slice(0, -1).every((k)=>keys.includes(k))) throw new Error(`L'item ${JSON.stringify(item)} non possiede le chiavi obbligatorie`);

	//Verifica dell'id ben formato e non duplicato
	if(!(typeof item.id === 'string')|| !SLUG.test(item.id)) throw new Error(`L'item ${JSON.stringify(item)} ha id malformato`);
	if(seen.has(item.id)) {
		throw new Error(`L'item ${JSON.stringify(item)} è duplicato`);
	} else {
		seen.add(item.id)
	}

	//verifica del nome non vuoto e non duplicato
	if(item.name.trim() === '') throw new Error(`L'item ${JSON.stringify(item)} Ha nome vuoto`);
	const lowercaseName = item.name.toLowerCase()
	if(seenNames.has(lowercaseName)) {
		throw new Error(`L'item ${JSON.stringify(item)} ha nome duplicato`);
	} else {
		seenNames.add(lowercaseName)
	}
	//Verifica della correttezza dell'unità
	if(!units.includes(item.unit)) throw new Error(`L'item ${JSON.stringify(item)} ha unità non valida`);
	//verifica della correttezza della categorie
	if(!categories.includes(item.category)) throw new Error(`L'item ${JSON.stringify(item)} ha categoria non valida`);
	//verifica della correttezza della confezione tipica nel caso in cui sia settata
	if(item.typicalPack !== undefined && (!Number.isFinite(item.typicalPack) || item.typicalPack <= 0)) {
		throw new Error(`L'item ${JSON.stringify(item)} ha una confezione tipica non valida`);
	}
	//Aggiornamento dei contatori
	counters[item.category]++
	nItems++
}
//Scrive sulla console il riepilogo
console.log(`${nItems} voci pronte alla scrittura`)
console.log(`Numero voci per categoria: ${counters}`)

//Variabile per controllare la scrittura su emulatore
const isEmulator = !!process.env.FIRESTORE_EMULATOR_HOST
//Scrive in batch da 400 voci su firestore
console.log(process.env.FIRESTORE_EMULATOR_HOST? "EMULATORE" : "PRODUZIONE"); 
if(!isEmulator && !process.argv.includes('--prod')){
	console.log('Produzione: rilancia con --prod per scrivere'); 
	process.exit()
}
for (let i = 0; i < items.length; i += 400) {
  const batch = db.batch()
  for (const { id, ...data } of items.slice(i, i + 400)) {
    batch.set(db.collection('catalog').doc(id), data)
  }
  await batch.commit()
}
console.log(counters)