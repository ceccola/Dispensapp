import type { UnitMeasures } from "@/types/model";

export type ModelRow = {
  id: string | null; //id del catalogo
  name: string | null; //nome dell'item
  qty: number | null; //quantità
  unit: string | null; //unità di misura
  qtyEstimated: boolean; //true -> la quantità è stimata
  line: string; //Linea dallo scontrino
  isFood: boolean; //true->è un cibo
};

export type ReceiptCatalogItem = {
  id: string;
  name: string;
  unit: UnitMeasures;
  typicalPack?: number;
};

export type ReviewRow =
  | {
      kind: "matched";
      line: string;
      ingredientId: string;
      qty: number | null;
      source: "alias" | "model"; //indica se l'id è dedotto dagli alias o dall'IA
      estimated: boolean;
      printed: { qty: number | null; unit: string | null };
    }
  | {
      kind: "unknown";
      line: string;
      estimated: boolean;
      printed: { qty: number | null; unit: string | null };
    };

export type Review = { rows: ReviewRow[]; discardedCount: number };
const TAIL = /\s+(?:\d{1,2}[.,]\d{2}\s*%\s+)?\d+[.,]\d{2}\s*€?\s*$/;

export function normalizeLine(line: string): string {
  return line
    .replace(TAIL, "") //Elimina eventuali prezzi e
    .toLowerCase() //Tutte minuscole
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "") //Elimina lettere con accenti
    .replace(/[^\p{L}\p{N}%]/gu, " ") //Tutto ciò che non è una cifra, una lettera o un % diventa spazio
    .replace(/\s+/g, " ")
    .trim(); //Compatta spazi multipli e toglie spazi ai bordi
}
const FACTORS: Record<string, { base: UnitMeasures; factor: number }> = { //Fattori di conversione
  kg: { base: "g", factor: 1000 },
  kgs: { base: "g", factor: 1000 },
  g: { base: "g", factor: 1 },
  l: { base: "ml", factor: 1000 },
  lt: { base: "ml", factor: 1000 },
  ml: { base: "ml", factor: 1 },
  pz: { base: "pz", factor: 1 },
};

export function toBaseUnit(
  qty: number | null,
  unit: string | null,
  base: UnitMeasures,
): number | null {
  if (qty === null || !Number.isFinite(qty) || qty <= 0) return null;
  if (unit === null) return base === "pz" ? qty : null;
  const key = unit.toLowerCase().replace(/\s+/g, " ").trim().replace(/\.$/, "");
  const entry = FACTORS[key];

  if (entry === undefined || entry.base !== base) {
    return base === "pz" ? qty : null;
  }
  return Math.round(qty * entry.factor * 1e6) / 1e6;
}

export function applyTypicalPackFallback(
  rows: ModelRow[],
  catalog: ReceiptCatalogItem[],
): ModelRow[] {
  const catalogById = new Map(catalog.map((item) => [item.id, item]));
  return rows.map((row) => {
    if (row.qty !== null || row.id === null) return row;
    const item = catalogById.get(row.id);
    if (
      !item ||
      item.typicalPack === undefined ||
      !Number.isFinite(item.typicalPack) ||
      item.typicalPack <= 0
    ) {
      return row;
    }
    return {
      ...row,
      qty: item.typicalPack,
      unit: item.unit,
      qtyEstimated: true,
    };
  });
}
export function buildReview(
  rows: ModelRow[],
  catalog: Map<string, { unit: UnitMeasures; typicalPack?: number }>,
  aliases: Map<string, string>,
): Review { //Data la risposta del modello, costruisce gli oggetti da revisionare per l'utente
  const review: Review = { rows: [], discardedCount: 0 };
  for (const r of rows) {
    if (!r.isFood) { //Scarta ciò che non è cibo
      review.discardedCount++;
      continue;
    }

    const qty =r.qty !== null && Number.isFinite(r.qty) && r.qty > 0 ? r.qty : null;
	
	const aliasId = aliases.get(normalizeLine(r.line)); //Alias dell'ingrediente dalla riga
    const aliasIng = aliasId !== undefined ? catalog.get(aliasId) : undefined; //Ingrediente dall'alias
    const modelIng = r.id !== null ? catalog.get(r.id) : undefined; //Ingrediente dall'id del modello 

    if (aliasId !== undefined && aliasIng !== undefined) { //Se il match proviene dagli alias
      const estimatedQty = aliasIng.typicalPack; //Stima della quantità da confezione tipica del catalogo
      review.rows.push({
        kind: "matched",
        line: r.line,
        ingredientId: aliasId,
        source: "alias",
        qty: r.qtyEstimated
          ? estimatedQty !== undefined &&
            Number.isFinite(estimatedQty) &&
            estimatedQty > 0
            ? estimatedQty //Se la quantità è stata stimata ed è ben formata 
            : null //Se la quantità è stata stimata ma non ben formata
          : toBaseUnit(r.qty, r.unit, aliasIng.unit), //niente stima, solo conversione 
        estimated: r.qtyEstimated,
        printed: {
          qty: r.qtyEstimated ? null : qty,
          unit: r.qtyEstimated ? null : r.unit,
        },
      });
      continue;
    }

    if (r.id && modelIng !== undefined) { //Se il match proviene dall'IA
      review.rows.push({
        kind: "matched",
        line: r.line,
        ingredientId: r.id,
        source: "model",
        qty: toBaseUnit(r.qty, r.unit, modelIng.unit),
        estimated: r.qtyEstimated,
        printed: {
          qty: r.qtyEstimated ? null : qty,
          unit: r.qtyEstimated ? null : r.unit,
        },
      });
      continue;
    }
    review.rows.push({
      kind: "unknown",
      line: r.line,
      estimated: r.qtyEstimated,
      printed: {
        qty: r.qtyEstimated ? null : qty,
        unit: r.qtyEstimated ? null : r.unit,
      },
    });
  }
  return review;
}
type ParsedModelRow = Omit<ModelRow, "qtyEstimated"> & { //Riga del modello parsata
  qtyEstimated?: boolean;
};
function hasExpectedProps(e: unknown): e is ParsedModelRow { //Controlla che ua riga sia ben formata 
  return (
    e instanceof Object &&
    "line" in e &&
    typeof e.line === "string" &&
    normalizeLine(e.line) !== "" &&
    "id" in e &&
    (typeof e.id === "string" || e.id === null) &&
    "name" in e &&
    (typeof e.name === "string" || e.name === null) &&
    "unit" in e &&
    (typeof e.unit === "string" || e.unit === null) &&
    "qty" in e &&
    (Number.isFinite(e.qty) || e.qty === null) &&
    (!("qtyEstimated" in e) || typeof e.qtyEstimated === "boolean") &&
    "isFood" in e &&
    typeof e.isFood === "boolean"
  );
}
export function parseModelRows(
  data: unknown,
): { rows: ModelRow[]; malformed: number } | null {
  if (!Array.isArray(data)) return null;
  let malformed = 0;
  const rows: ModelRow[] = [];
  for (const e of data) {
    if (!hasExpectedProps(e)) {
      malformed++;
      continue;
    }
    rows.push({ ...e, qtyEstimated: e.qtyEstimated ?? false });
  }
  return { rows, malformed };
}
