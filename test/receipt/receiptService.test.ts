import { describe, expect, it } from "vitest";
import {
  receiptConfirmationErrorMessage,
  receiptServiceErrorMessage,
} from "../../src/receipt/receiptService";

describe("receipt service error messages", () => {
  it("explains receipt reading failures", () => {
    expect(receiptServiceErrorMessage("offline")).toContain("offline");
    expect(receiptServiceErrorMessage("ai-error")).toContain("leggere lo scontrino");
  });

  it("explains permission failures during confirmation", () => {
    expect(
      receiptConfirmationErrorMessage({ code: "permission-denied" }),
    ).toContain("permessi");
  });

  it("explains network failures during confirmation", () => {
    expect(
      receiptConfirmationErrorMessage({ code: "unavailable" }),
    ).toContain("Connessione");
  });

  it("provides an actionable fallback for unknown errors", () => {
    expect(receiptConfirmationErrorMessage(new Error("unknown"))).toContain(
      "riprova",
    );
  });
});
