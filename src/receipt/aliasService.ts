import { db } from "@/firebase";
import { collection, getDocs } from "firebase/firestore";

export async function loadAliases(
	groupId: string,
): Promise<Map<string, string>> {
	//Carica gli alias del gruppo da firestore
	let snapshot = null;
	try {
		snapshot = await getDocs(collection(db, "groups", groupId, "aliases"));
	} catch (e) {
		console.log("Errore nella lettura degli alias: ", e);
	}
	if (snapshot === null) return new Map();

	//Costruisce una mappa linea scontrino -> id ingrediente
	const aliases: Map<string, string> = new Map();
	for (const d of snapshot.docs) {
		const { line, ingredientId } = d.data();
		if (typeof line !== "string" || line.length === 0) continue;
		if (typeof ingredientId !== "string" || ingredientId.length === 0)
			continue;
		aliases.set(line, ingredientId);
	}
	return aliases;
}
