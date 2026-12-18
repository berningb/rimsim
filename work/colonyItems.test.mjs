import { test } from "node:test";
import assert from "node:assert/strict";
import {
  initColony,
  initPerson,
  moveItem,
  equip,
  manualJob,
  advanceChop,
  tickColony,
} from "./colonySim.js";

function fixture() {
  const n = { id: "v", x: 0, z: 0 },
    tree = { id: "tree", type: "maple", x: 0, z: 1 },
    m = { npcs: [n], p: [tree] };
  const felled = [];
  const ctx = {
    positions: new Map([[n.id, n]]),
    goals: new Map(),
    controlled: n.id,
    changed() {},
    onFell(t) {
      assert.ok(m.p.includes(t));
      felled.push(t);
    },
  };
  const s = initPerson(m, n);
  return { n, m, tree, ctx, s, felled };
}

test("legacy saves retain equipment, stock and pack counts migrate once", () => {
  const { m, s } = fixture();
  m.colony = { stock: { wood: 2, grain: 3, meat: 4 } };
  s.inventory = { wood: 1, grain: 0, meat: 0 };
  s.equipment = "bow";
  const c = initColony(m);
  assert.equal(c.stock.bow, 1);
  assert.equal(s.inventory.bow, 0);
  assert.equal(s.equipment, "bow");
  for (const key of ["wood", "grain", "meat", "axe", "hoe", "bow"]) {
    assert.ok(moveItem(c.stock, s.inventory, key));
    assert.ok(moveItem(s.inventory, c.stock, key));
  }
  assert.ok(moveItem(c.stock, s.inventory, "axe"));
  assert.equal(moveItem(c.stock, s.inventory, "axe"), false);
  assert.equal(initColony(m).stock.axe, 0);
  assert.equal(c.stock.wood, 2);
  assert.equal(s.inventory.wood, 1);
  assert.equal(moveItem(null, s.inventory, "__proto__"), false);
});

test("a spawned villager swaps owned tools and can stow one outside a colony", () => {
  const { s, m } = fixture();
  assert.equal(equip(s, "hoe"), false);
  assert.equal(s.equipment, "axe");
  assert.ok(moveItem(null, s.inventory, "hoe"));
  assert.ok(equip(s, "hoe"));
  assert.equal(s.inventory.axe, 1);
  assert.equal(s.inventory.hoe, 0);
  assert.ok(equip(s, "hoe"));
  assert.equal(s.equipment, null);
  assert.equal(s.inventory.hoe, 1);
  assert.equal(m.colony, undefined);
});

test("manual chopping needs an axe, cancels out of range and only grants wood after completion", () => {
  const { n, m, ctx, s, felled, tree } = fixture();
  equip(s, "axe");
  s.inventory.axe = 0;
  assert.equal(manualJob(m, n, ctx, true), null);
  moveItem(null, s.inventory, "axe");
  assert.equal(manualJob(m, n, ctx, true), "Chop tree");
  assert.equal(s.equipment, "axe");
  assert.ok(advanceChop(m, ctx, 1));
  n.x = 8;
  assert.equal(advanceChop(m, ctx, 1), false);
  assert.equal(s.inventory.wood, 0);
  n.x = 0;
  manualJob(m, n, ctx, true);
  advanceChop(m, ctx, 2);
  advanceChop(m, ctx, 2);
  assert.deepEqual(felled, [tree]);
  assert.equal(s.inventory.wood, 4);
  assert.equal(m.p.length, 0);
});

test("workers need a personal axe and auto-equip it before felling", () => {
  const { n, m, ctx, s, felled, tree } = fixture();
  const c = initColony(m);
  c.chop.push(tree.id);
  ctx.controlled = null;
  equip(s, "axe");
  moveItem(s.inventory, c.stock, "axe");
  tickColony(m, 3, ctx);
  assert.equal(ctx.goals.has(n.id), false);
  assert.equal(felled.length, 0);
  moveItem(c.stock, s.inventory, "axe");
  tickColony(m, 2, ctx);
  assert.equal(s.equipment, "axe");
  assert.deepEqual(felled, [tree]);
  assert.equal(s.inventory.wood, 4);
});

test("manual pickup works without a colony, requires range and removes exactly one item", () => {
  const { m, n, s, ctx } = fixture();
  m.drops = [
    { id: "a", x: 5, z: 0, key: "hoe" },
    { id: "b", x: 6, z: 0, key: "grain" },
  ];
  n.x = 2;
  assert.equal(manualJob(m, n, ctx, true), null);
  n.x = 5;
  assert.equal(manualJob(m, n, ctx), "Pick up hoe");
  assert.equal(m.drops.length, 2);
  assert.equal(manualJob(m, n, ctx, true), "Pick up hoe");
  assert.equal(s.inventory.hoe, 1);
  assert.equal(m.drops.length, 1);
  assert.equal(manualJob(m, n, ctx, true), "Pick up grain");
  assert.equal(s.inventory.grain, 1);
  assert.equal(manualJob(m, n, ctx, true), null);
  assert.equal(m.drops.length, 0);
  assert.equal(m.colony, undefined);
});

test("hauling prefers missing tools, respects priority and only deposits supplies", () => {
  const { m, n, s, ctx } = fixture();
  const c = initColony(m);
  ctx.controlled = null;
  m.drops = [
    { id: "a", x: 0, z: 0, key: "wood" },
    { id: "b", x: 1, z: 0, key: "hoe" },
  ];
  s.priority.haul = 0;
  tickColony(m, 1, ctx);
  assert.equal(m.drops.length, 2);
  s.priority.haul = 1;
  tickColony(m, 0.1, ctx);
  assert.equal(s.job.id, "b");
  assert.equal(m.drops.length, 2);
  tickColony(m, 0.5, ctx);
  assert.equal(s.inventory.hoe, 1);
  tickColony(m, 1, ctx);
  tickColony(m, 1, ctx);
  assert.equal(c.stock.wood, 1);
  assert.equal(s.inventory.hoe, 1);
  assert.equal(m.drops.length, 0);
});

test("two workers and a pilot cannot duplicate a single pickup", () => {
  const { m, n, s, ctx } = fixture();
  m.npcs.push({ id: "v2", x: 0, z: 0 }, { id: "v3", x: 0, z: 0 });
  m.drops = [{ id: "a", x: 0, z: 0, key: "bow" }];
  tickColony(m, 0.1, ctx);
  assert.equal(ctx.goals.size, 1);
  assert.equal(manualJob(m, n, ctx, true), "Pick up bow");
  tickColony(m, 1, ctx);
  assert.equal(
    m.npcs.reduce((total, p) => total + p.sim.inventory.bow, 0),
    1,
  );
  assert.equal(s.inventory.bow, 1);
  assert.equal(m.drops.length, 0);
});
