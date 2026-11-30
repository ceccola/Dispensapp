import { describe, expect, it } from "vitest";
import {
  applyTypicalPackFallback,
  buildReview,
  parseModelRows,
  toBaseUnit,
  type ModelRow,
  type ReceiptCatalogItem,
} from "../../src/receipt/review";

const catalog: ReceiptCatalogItem[] = [
  { id: "pollo", name: "Petto di pollo", unit: "g", typicalPack: 500 },
  { id: "latte", name: "Latte", unit: "ml" },
];

function row(overrides: Partial<ModelRow> = {}): ModelRow {
  return {
    id: "pollo",
    name: "petto di pollo",
    qty: null,
    unit: null,
    qtyEstimated: false,
    line: "POLLO",
    isFood: true,
    ...overrides,
  };
}

describe("receipt quantity normalization", () => {
  it("converts receipt quantities to the catalog base unit", () => {
    expect(toBaseUnit(1.5, "kg", "g")).toBe(1500);
    expect(toBaseUnit(0.75, "l", "ml")).toBe(750);
  });

  it("uses a typical pack only for a confidently matched catalog item", () => {
    const [estimated, unknown, noPack] = applyTypicalPackFallback(
      [
        row(),
        row({ id: null, name: "prodotto sconosciuto" }),
        row({ id: "latte" }),
      ],
      catalog,
    );

    expect(estimated).toMatchObject({ qty: 500, unit: "g", qtyEstimated: true });
    expect(unknown).toMatchObject({ qty: null, qtyEstimated: false });
    expect(noPack).toMatchObject({ qty: null, qtyEstimated: false });
  });

  it("preserves quantities read by the model without marking them estimated", () => {
    const [read] = applyTypicalPackFallback(
      [row({ qty: 1200, unit: "g" })],
      catalog,
    );

    expect(read).toMatchObject({ qty: 1200, unit: "g", qtyEstimated: false });
  });

  it("accepts older model responses without an estimation marker", () => {
    const parsed = parseModelRows([{
      id: "pollo",
      name: "petto di pollo",
      qty: 1000,
      unit: "g",
      line: "POLLO",
      isFood: true,
    }]);

    expect(parsed?.rows[0]).toMatchObject({ qty: 1000, qtyEstimated: false });
  });

  it("carries the estimate marker into manual review", () => {
    const [estimated] = applyTypicalPackFallback([row()], catalog);
    const review = buildReview([estimated], new Map([
      ["pollo", { unit: "g", typicalPack: 500 }],
    ]), new Map());

    expect(review.rows[0]).toMatchObject({
      kind: "matched",
      qty: 500,
      estimated: true,
    });
  });
});
