import { describe, expect, it } from "vitest";
import { slotForNow } from "../../notifier/slots";

describe("slot notifier", () => {
  it("accetta uno slot schedulato durante la finestra di 4 ore", () => {
    expect(slotForNow(new Date("2026-12-03T10:44:00Z"))).toBe("spesa");
  });

  it("non accetta uno slot oltre la finestra delle 4 ore", () => {
    expect(slotForNow(new Date("2026-12-03T11:01:00Z"))).toBeNull();
  });

  it("calcola l'ora di Roma anche durante l'ora legale", () => {
    expect(slotForNow(new Date("2026-07-12T09:10:00Z"))).toBe("spesa");
  });

  it("ignora il trigger UTC dell'offset stagionale non corrente", () => {
    const winterRun = new Date("2026-12-03T07:10:00Z");
    const summerRun = new Date("2026-07-12T06:10:00Z");

    expect(slotForNow(winterRun, "10 6 * * *")).toBeNull();
    expect(slotForNow(winterRun, "10 7 * * *")).toBe("spesa");
    expect(slotForNow(summerRun, "10 6 * * *")).toBe("spesa");
    expect(slotForNow(summerRun, "10 7 * * *")).toBeNull();
  });

  it("mantiene la tolleranza per il trigger UTC corretto, senza accettare l'altro", () => {
    const delayedSummerRun = new Date("2026-07-12T09:10:00Z");

    expect(slotForNow(delayedSummerRun, "10 6 * * *")).toBe("spesa");
    expect(slotForNow(delayedSummerRun, "10 7 * * *")).toBeNull();
  });

  it("riconosce gli slot dei pasti nell'ora locale configurata", () => {
    expect(slotForNow(new Date("2026-12-03T13:15:00Z"))).toBe("pranzo");
    expect(slotForNow(new Date("2026-12-03T20:30:00Z"))).toBe("cena");
  });
});
