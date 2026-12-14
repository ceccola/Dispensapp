import {
	getAI,
	getGenerativeModel,
	GoogleAIBackend,
	SchemaType,
} from "firebase/ai";
import { app, db } from "@/firebase";
import { resizeImage } from "./resizeImage";
import { fileToGenerativePart } from "./fileToGenerativePart";
import {
	applyTypicalPackFallback,
	normalizeLine,
	parseModelRows,
	type ModelRow,
	type ReceiptCatalogItem,
} from "./review";
import { ReceiptError } from "./receiptService";
import {
	boughtFromShopping,
	shouldCloseShoppingListAfterReceipt,
	ShoppingServiceError,
	type BoughtItem,
} from "@/shopping/computeShopping";
import {
	doc,
	increment,
	serverTimestamp,
	writeBatch,
} from "firebase/firestore";
import type { ShoppingItem } from "@/types/model";

export const schema = {
	//Schema delle risposte dell'IA
	type: SchemaType.ARRAY,
	items: {
		type: SchemaType.OBJECT,
		properties: {
			id: {
				type: SchemaType.STRING,
				nullable: true,
				description:
					"Id dell'oggetto secondo il catalogo passato, null se non c'è nel catalogo",
			},
			name: {
				type: SchemaType.STRING,
				description:
					"Nome semplice dell'oggetto senza marche o attributi",
			},
			qty: {
				type: SchemaType.NUMBER,
				nullable: true,
				description:
					"Quantità acquistata nell'unità dell'ingrediente del catalogo quando id è valorizzato; altrimenti quantità letta",
			},
			unit: {
				type: SchemaType.STRING,
				nullable: true,
				description:
					"Unità di qty: unità dell'ingrediente del catalogo quando id è valorizzato; altrimenti unità letta",
			},
			qtyEstimated: {
				type: SchemaType.BOOLEAN,
				description:
					"true se qty deriva da typicalPack invece che da una quantità leggibile sullo scontrino",
			},
			line: {
				type: SchemaType.STRING,
				description:
					"Linea dello scontrino corrispondente all'oggetto, riportata così come sta scritta sullo scontrino",
			},
			isFood: {
				type: SchemaType.BOOLEAN,
				description:
					"true se l'oggetto appartiene alla categoria del cibo, false altrimenti",
			},
		},
		required: [
			"id",
			"name",
			"qty",
			"unit",
			"qtyEstimated",
			"line",
			"isFood",
		],
	},
};
//Inizializzazione dell'API backend di gemini
const ai = getAI(app, { backend: new GoogleAIBackend() });
export const model = getGenerativeModel(
	ai,
	{
		model: "gemini-3.5-flash-lite",
		generationConfig: {
			thinkingConfig: { thinkingLevel: "MEDIUM" },
			temperature: 0,
			responseMimeType: "application/json",
			responseSchema: schema,
		},
	},
	{ timeout: 300_000 },
);

export type ReceiptReading = {
	rows: ModelRow[];
	malformed: number; //Righe della risposta bocciate dalla validazione
	ms: number; //Tempo della risposta in ms
	tokens: { input?: number; output?: number; total?: number }; //Token usati
	raw: string; //Risposta grezza
};

export function buildPrompt(catalog: ReceiptCatalogItem[]) {
	//Accorpa il catalogo serializzato al prompt per l'IA
	return `Leggi il catalogo ${JSON.stringify(catalog)} e lo scontrino e restituisci un array conforme allo schema.
		Per ogni riga alimentare:
		- Imposta id solo se l'abbinamento a un elemento del catalogo è sicuro; usa null se l'elemento non è presente o è ambiguo.
		- Se id corrisponde a un elemento del catalogo, restituisci qty nell'unità unit indicata da quell'elemento. Converti le quantità dello scontrino (per esempio 1,5 kg in 1500 g, 0,75 l in 750 ml) e calcola la quantità totale acquistata quando sono indicate più confezioni.
		- Se id è null, restituisci la quantità e l'unità leggibili senza inventare conversioni.
		- Cerca la quantità anche nella riga immediatamente precedente o successiva alla descrizione del prodotto.
		- Se la quantità non è leggibile, usa typicalPack soltanto quando id identifica con sicurezza un elemento del catalogo e typicalPack è presente e positivo. Imposta qty a typicalPack, unit all'unità del catalogo e qtyEstimated a true.
		- Se usi una quantità letta o calcolata dallo scontrino, imposta qtyEstimated a false. Se non puoi determinare una quantità e non esiste un typicalPack applicabile, imposta qty e unit a null e qtyEstimated a false.
		Escludi sconti, totale, sacchetti e carte fedeltà.`;
}

export async function readReceipt(
	file: File,
	catalog: ReceiptCatalogItem[],
): Promise<ReceiptReading> {
	if (!navigator.onLine) throw new ReceiptError("offline");

	//Costruisce il prompt e ritaglia l'immagine
	const prompt = buildPrompt(catalog);
	let imagePart;
	try {
		imagePart = await fileToGenerativePart(await resizeImage(file));
	} catch (e) {
		throw new ReceiptError("invalid-image", e);
	}

	const before = performance.now();
	let text: string;
	let usage;
	try {
		const result = await model.generateContent([prompt, imagePart]); //Invia la richiesta al modello AI
		text = result.response.text();
		usage = result.response.usageMetadata;
	} catch (e) {
		throw new ReceiptError("ai-error", e);
	}

	const ms = performance.now() - before;

	let data: unknown;
	try {
		data = JSON.parse(text); //Serializza il testo della risposta
	} catch (e) {
		throw new ReceiptError("invalid-json", e);
	}

	const parsed = parseModelRows(data); //Parsing degli elementi individuati dall'IA
	if (parsed === null) throw new ReceiptError("invalid-response");
	return {
		rows: applyTypicalPackFallback(parsed.rows, catalog),
		malformed: parsed.malformed,
		ms,
		tokens: {
			input: usage?.promptTokenCount,
			output: usage?.candidatesTokenCount,
			total: usage?.totalTokenCount,
		},
		raw: text,
	};
}

export type AliasWrite = { key: string; ingredientId: string; line: string }; //Key = hash della riga normalizzata

export function commitBought(
	groupId: string,
	uid: string,
	listId: string,
	bought: BoughtItem[],
	toCheck: string[], //Id delle righe della liste da spuntare
	aliasWrites: AliasWrite[],
	confirmList = true, //true-> la lista va segnata come confermata (chiusa)
): Promise<void> {
	if (bought.length === 0) throw new ShoppingServiceError("bought-empty");

	//Accorpa eventuali elementi duplicati nella lista
	const totals = new Map<string, number>();
	for (const i of bought) {
		if (
			i.ingredientId.trim() === "" ||
			!Number.isFinite(i.qty) ||
			i.qty <= 0
		) {
			throw new ShoppingServiceError("invalid-item");
		}
		totals.set(i.ingredientId, (totals.get(i.ingredientId) ?? 0) + i.qty);
	}

	if (
		totals.size +
			toCheck.length +
			aliasWrites.length +
			Number(confirmList) >
		500
	) {
		//Se il numero di operazioni da effettuare è maggiore del massimo per un batch lo segnala
		throw new ShoppingServiceError("too-many-items");
	}

	const batch = writeBatch(db);
	for (const id of toCheck) {
		//Update degli elementi da spuntare
		batch.update(
			doc(db, "groups", groupId, "shoppingLists", listId, "items", id),
			{ checked: true },
		);
	}
	for (const [id, qty] of totals) {
		//Incremento delle quantità degli elementi acquistati
		batch.set(
			doc(db, "groups", groupId, "pantry", id),
			{ qty: increment(qty) },
			{ merge: true },
		);
	}
	for (const w of aliasWrites) {
		//Aggiornamento degli alias
		batch.set(doc(db, "groups", groupId, "aliases", w.key), {
			line: w.line,
			ingredientId: w.ingredientId,
		});
	}
	if (confirmList) {
		//Conferma della lista
		batch.update(doc(db, "groups", groupId, "shoppingLists", listId), {
			status: "confirmed",
			confirmedBy: uid,
			confirmedAt: serverTimestamp(),
		});
	}
	return batch.commit();
}

export function confirmShopping(
	groupId: string,
	uid: string,
	listId: string,
	items: ShoppingItem[],
) {
	return commitBought(
		groupId,
		uid,
		listId,
		boughtFromShopping(items),
		[],
		[],
	);
}

export async function sha256Hex(text: string): Promise<string> {
	//Funzione di hash per gli alias
	const digest = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(text),
	);
	return Array.from(new Uint8Array(digest))
		.map((b) => b.toString(16).padStart(2, "0"))
		.join("");
}

export async function confirmReceipt(
	groupId: string,
	uid: string,
	listId: string,
	rows: {
		ingredientId: string;
		qty: number;
		line: string;
		chosenByUser: boolean;
	}[],
	listItems: ShoppingItem[],
): Promise<void> {
	const bought: BoughtItem[] = rows.map((r) => ({
		ingredientId: r.ingredientId,
		qty: r.qty,
	}));
	const listItemIds = new Set(listItems.map((item) => item.id));
	const toCheck = [
		...new Set(
			bought
				.filter((i) => listItemIds.has(i.ingredientId))
				.map((i) => i.ingredientId),
		),
	];
	const listIsComplete = shouldCloseShoppingListAfterReceipt(
		listItems,
		new Set(bought.map((item) => item.ingredientId)),
	);
	const chosen = rows.filter((r) => r.chosenByUser);
	const aliases: AliasWrite[] = [];
	for (const r of chosen) {
		//Registra gli alias derivati da scelte dell'utente
		const normalized = normalizeLine(r.line);
		const key = await sha256Hex(normalized);
		aliases.push({ key, ingredientId: r.ingredientId, line: normalized });
	}
	return commitBought(
		groupId,
		uid,
		listId,
		bought,
		toCheck,
		aliases,
		listIsComplete,
	);
}
