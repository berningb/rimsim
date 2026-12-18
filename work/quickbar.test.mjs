import { test } from "node:test";
import assert from "node:assert/strict";
import { equip } from "./colonySim.js";
import { slots, moveSlot } from "./quickbar.js";

test("a held tool keeps one stack and its slot across equipment changes", () => {
  const s = { inventory: { grain: 2, bow: 2, axe: 0 }, equipment: "axe" };
  assert.equal(slots(s).length, 20);
  assert.equal(s.slots[0], "axe");
  const before = [...s.slots];
  assert.ok(equip(s, "bow"));
  assert.deepEqual(slots(s), before);
  assert.ok(equip(s, "bow"));
  assert.deepEqual(slots(s), before);
});

test("moving onto a stack swaps both items and follows the selected supply", () => {
  const s = {
    inventory: { grain: 2, meat: 1 },
    slots: ["grain", "meat"],
    quickIndex: 0,
  };
  assert.ok(moveSlot(s, "grain", 1));
  assert.deepEqual(slots(s).slice(0, 2), ["meat", "grain"]);
  assert.equal(s.quickIndex, 1);
  assert.ok(moveSlot(s, "meat", 1));
  assert.equal(s.quickIndex, 0);
  assert.ok(moveSlot(s, "grain", 19));
  assert.equal(s.slots[0], null);
  assert.equal(s.quickIndex, -1);
  assert.equal(slots(JSON.parse(JSON.stringify(s)))[19], "grain");
  assert.equal(moveSlot(s, "grain", 20), false);
  assert.equal(moveSlot(s, "bow", 3), false);
  assert.equal(s.slots.length, 20);
});

test("empty slots refill without shifting other stacks or selecting replacement items", () => {
  const s = {
    inventory: { wood: 0, grain: 2, meat: 1 },
    slots: ["wood", null, "grain", "grain"],
    quickIndex: 0,
  };
  assert.deepEqual(slots(s).slice(0, 4), ["meat", null, "grain", null]);
  assert.equal(s.quickIndex, -1);
});
