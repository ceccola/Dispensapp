import { describe, expect, it } from "vitest";
import { shouldCloseShoppingListAfterReceipt } from "../../src/shopping/computeShopping";
import type { ShoppingItem } from "../../src/types/model";

const items: ShoppingItem[] = [
  { id: "pasta", qty: 1, checked: false },
  { id: "latte", qty: 2, checked: false },
];

describe("shouldCloseShoppingListAfterReceipt", () => {
  it("keeps a non-empty list open when the receipt matches no items", () => {
    expect(shouldCloseShoppingListAfterReceipt(items, new Set(["olio"]))).toBe(false);
  });

  it("keeps the list open when some items remain unchecked", () => {
    expect(shouldCloseShoppingListAfterReceipt(items, new Set(["pasta"]))).toBe(false);
  });

  it("completes the list when all items were already checked or match the receipt", () => {
    const partiallyChecked = [{ ...items[0], checked: true }, items[1]];
    expect(shouldCloseShoppingListAfterReceipt(partiallyChecked, new Set(["latte"]))).toBe(true);
  });

  it("keeps the list open when no items match, even if all were already checked", () => {
    const alreadyChecked = items.map((item)=>({...item, checked:true}));
    expect(shouldCloseShoppingListAfterReceipt(alreadyChecked, new Set(["olio"]))).toBe(false);
  });

  it("does not complete an empty list", () => {
    expect(shouldCloseShoppingListAfterReceipt([], new Set())).toBe(false);
  });
});
