import { readFileSync } from "node:fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

function normalizeId(id:string){ //Helper per normalizzare gli id
	return id.trim().toLowerCase();
}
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

//Legge il catalogo degli item da catalog.json
const items = JSON.parse(readFileSync('scripts/catalog.json', 'utf8'))

//Valida ogni voce (unit, category, confezioneTipica obbligatoria e > 0, id unico)
const units = ['g', 'ml', 'pz']; 
const categories = ['Surgelati', 'Dispensa', 'Frigo']; 
const seen = new Set <string>()
for(const item of items){
	if (typeof item.id !== 'string' || item.id.trim()==='') throw new Error(`La voce ${JSON.stringify(item)} non ha id valido`); 
	const normalizedId = normalizeId(item.id); 
	if (seen.has(normalizedId)) throw new Error(`La Voce ${item.id} ha id duplicato`); 
	seen.add(normalizedId);

	if(typeof item.name !== 'string' || item.name.trim() === '') throw new Error(`La voce ${item.id} ha nome vuoto`);

	if(!units.includes(item.unit)) throw new Error(`La voce ${item.name} ha unità errata`); 

	if(!categories.includes(item.category)) throw new Error(`La voce ${item.name} ha categoria non valida`);

	if(!(item.typicalPack!= null && typeof item.typicalPack === 'number' && item.typicalPack > 0)){
		throw new Error(`La voce ${item.name} ha confezione tipica errata`);
	} 
	
}
//Scrive in batch da 400 voci su firestore
console.log(process.env.FIRESTORE_EMULATOR_HOST? "EMULATORE" : "PRODUZIONE"); 
for (let i = 0; i < items.length; i += 400) {
  const batch = db.batch()
  for (const { id, ...data } of items.slice(i, i + 400)) {
    batch.set(db.collection('catalog').doc(normalizeId(id)), data)
  }
  await batch.commit()
}