import test from "node:test";
import assert from "node:assert/strict";
import * as sim from "./colonySim.js";

function setup() {
  const n = { id: "villager", x: 0, z: 0 };
  const m = { npcs: [n], drops: [{ id: "wood", key: "wood", x: 1.5, z: 0.5 }] };
  const c = sim.initColony(m);
  const ctx = { positions: new Map(), goals: new Map() };
  const tick = () => {
    sim.tickColony(m, 0.1, ctx);
    return n.sim.job?.action;
  };
  return { m, c, n, s: n.sim, ctx, tick };
}

test("old saves receive an unrestricted schedule and retain edited hours", () => {
  const { m, s } = setup();
  delete s.schedule;
  sim.initColony(m);
  assert.deepEqual(s.schedule, Array(24).fill("any"));
  s.schedule[12] = "free";
  sim.initColony(m);
  assert.equal(s.schedule[12], "free");
});

test("hour changes interrupt work and repeat each day", () => {
  const { c, s, tick } = setup();
  s.schedule = Array(24).fill("any");
  s.schedule[9] = "free";
  s.schedule[10] = "sleep";
  assert.equal(tick(), "pickup");
  c.minutes = 540;
  assert.equal(tick(), undefined);
  c.minutes = 1440 + 600;
  assert.equal(tick(), "rest");
});

test("work postpones mild needs but preserves priorities and emergencies", () => {
  const { s, tick } = setup();
  s.schedule = Array(24).fill("work");
  s.hunger = 25;
  s.energy = 18;
  assert.equal(tick(), "pickup");
  s.priority.haul = 0;
  assert.equal(tick(), undefined);
  s.energy = 5;
  assert.equal(tick(), "rest");
  s.hunger = 5;
  assert.equal(tick(), "eat");
});

test("manual pickup remains possible during sleep hours", () => {
  const { m, n, s, ctx, tick } = setup();
  s.schedule = Array(24).fill("sleep");
  ctx.controlled = n.id;
  ctx.positions.set(n.id, { x: 1, z: 0 });
  assert.equal(tick(), undefined);
  assert.equal(sim.manualJob(m, n, ctx), "Pick up wood");
});

test("dropping transfers one item from the indicated source near the live actor", () => {
  const { m, n, s, ctx } = setup();
  ctx.positions.set(n.id, { x: 4.3, z: 3.6 });
  s.inventory.axe = 2;
  const drop = (held, id) =>
    sim.dropItem(m, n, ctx, { key: "axe", held }, id, (x) => x < 4);
  assert.ok(drop(true, "a"));
  assert.equal(s.equipment, null);
  assert.deepEqual(m.drops.at(-1), { id: "a", x: 3.5, z: 3.5, key: "axe" });
  assert.equal(drop(true, "b"), false);
  assert.equal(drop(false, "a"), false);
  assert.ok(drop(false, "b"));
  assert.equal(s.inventory.axe, 1);
  assert.equal(m.drops.length, 3);
});

test("a drop prefers an adjacent tile to the villager's feet", () => {
  const { m, n, ctx } = setup();
  ctx.positions.set(n.id, { x: 0.5, z: 0.5 });
  assert.ok(
    sim.dropItem(m, n, ctx, { key: "axe", held: true }, "tool", () => true),
  );
  const item = m.drops.at(-1);
  assert.equal(Math.hypot(item.x - 0.5, item.z - 0.5), 1);
});
test("blocked, distant and indoor drops preserve the inventory", () => {
  const { m, n, s, ctx } = setup();
  s.inventory.meat = 1;
  const drop = (clear) => sim.dropItem(m, n, ctx, { key: "meat" }, "d", clear);
  assert.equal(
    drop(() => false),
    false,
  );
  assert.equal(
    drop((x) => x > 1.45),
    false,
  );
  ctx.positions.set(n.id, { x: 1, z: 1, inside: "home" });
  assert.equal(
    drop(() => true),
    false,
  );
  assert.equal(s.inventory.meat, 1);
  assert.equal(m.drops.length, 1);
});
