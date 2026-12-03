import assert from "node:assert/strict";
import test from "node:test";
import { slotForNow } from "./slots";

test("accepts a scheduled slot during the four-hour recovery window", () => {
  assert.equal(slotForNow(new Date("2026-12-03T10:44:00Z")), "spesa");
});

test("does not recover a slot after the four-hour window expires", () => {
  assert.equal(slotForNow(new Date("2026-12-03T11:01:00Z")), null);
});

test("matches slots using Rome local time during daylight saving time", () => {
  assert.equal(slotForNow(new Date("2026-07-12T09:10:00Z")), "spesa");
});

test("recovers meal slots at their configured Rome-local times", () => {
  assert.equal(slotForNow(new Date("2026-12-03T13:15:00Z")), "pranzo");
  assert.equal(slotForNow(new Date("2026-12-03T20:30:00Z")), "cena");
});
