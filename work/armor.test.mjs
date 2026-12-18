import test from "node:test";
import assert from "node:assert/strict";
import {
  initColony,
  equip,
  moveItem,
  dropItem,
  manualJob,
} from "./colonySim.js";
import { slots } from "./quickbar.js";
import * as health from "./health.js";

const pieces = {
  helmet: ["head"],
  chest: ["torso", "armL", "armR"],
  legs: ["legL", "legR"],
  boots: ["footL", "footR"],
  gloves: ["handL", "handR"],
};

test("worn pieces persist outside the pack without displacing tools or slots", () => {
  const m = { npcs: [{}] };
  const { stock } = initColony(m);
  const s = m.npcs[0].sim;
  for (const key of Object.keys(pieces)) {
    assert.equal(equip(s, key), false);
    assert.ok(moveItem(stock, s.inventory, key));
    const before = [...slots(s)];
    assert.ok(before.includes(key));
    assert.ok(equip(s, key));
    assert.deepEqual(slots(s), before);
  }
  const loaded = JSON.parse(JSON.stringify(m));
  initColony(loaded);
  const saved = loaded.npcs[0].sim;
  assert.equal(saved.equipment, "axe");
  for (const key of Object.keys(pieces)) {
    assert.equal(loaded.colony.stock[key], 0);
    assert.equal(saved.inventory[key], 0);
    assert.equal(saved.armor[key], true);
    assert.ok(equip(saved, key));
    assert.equal(saved.inventory[key], 1);
    assert.equal(saved.armor[key], false);
  }
});

test("legacy stock gains no free armor", () => {
  const m = { colony: { stock: { wood: 3 } }, npcs: [{ sim: {} }] };
  assert.equal(initColony(m).stock.helmet, 0);
  assert.equal(m.npcs[0].sim.armor.helmet, false);
});

test("dropping worn armor preserves the tool and allows one pickup", () => {
  const n = { id: "v", x: 0, z: 0 },
    m = { npcs: [n] };
  const ctx = { positions: new Map(), changed() {} };
  initColony(m);
  const s = n.sim;
  s.armor = { boots: true };
  const drop = (id) =>
    dropItem(m, n, ctx, { key: "boots", held: true }, id, () => true);
  assert.ok(drop(1));
  assert.equal(drop(2), false);
  assert.equal(s.equipment, "axe");
  assert.equal(s.armor.boots, false);
  assert.ok(!slots(s).includes("boots"));
  manualJob(m, n, ctx, true);
  assert.equal(s.inventory.boots, 1);
  assert.equal(m.drops.length, 0);
});

test("each piece halves damage only on covered parts", () => {
  assert.equal(typeof health.damage, "function");
  for (const [key, covered] of Object.entries(pieces)) {
    const s = { armor: { [key]: true } };
    for (const part of health.parts) {
      assert.equal(
        health.protection(s, part),
        covered.includes(part) ? 0.5 : 0,
      );
      assert.equal(health.damage(s, part, 10), covered.includes(part) ? 5 : 10);
      assert.equal(s.health[part], covered.includes(part) ? 95 : 90);
    }
  }
});

test("boots soften landings without protecting legs", () => {
  const s = { armor: { boots: true } };
  health.land(s, 10.8);
  assert.equal(s.health.footL, 95);
  assert.equal(s.health.legR, 95);
});
