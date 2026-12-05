import { describe, expect, it } from "vitest";
import { slotForNow } from "../../notifier/slots";

describe("slot notifier", () => {
  it("ignora il trigger dell'offset non attivo e accetta quello corretto in inverno", () => {
    expect(slotForNow(new Date("2026-12-03T06:10:00Z"))).toBeNull();
    expect(slotForNow(new Date("2026-12-03T07:10:00Z"))).toBe("spesa");
  });

  it("ignora il trigger dell'offset non attivo e accetta quello corretto in estate", () => {
    expect(slotForNow(new Date("2026-07-12T05:10:00Z"))).toBeNull();
    expect(slotForNow(new Date("2026-07-12T06:10:00Z"))).toBe("spesa");
  });

  it("recupera un avvio in ritardo, ma non il successivo trigger dello stesso slot", () => {
    expect(slotForNow(new Date("2026-07-12T07:09:00Z"))).toBe("spesa");
    expect(slotForNow(new Date("2026-07-12T07:10:00Z"))).toBeNull();
  });

  it("riconosce gli slot dei pasti nell'ora locale configurata", () => {
    expect(slotForNow(new Date("2026-12-03T13:15:00Z"))).toBe("pranzo");
    expect(slotForNow(new Date("2026-12-03T20:30:00Z"))).toBe("cena");
  });
});
