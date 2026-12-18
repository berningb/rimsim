import test from "node:test";
import assert from "node:assert/strict";
import { initColony, tickColony, manualJob, advanceChop } from "./colonySim.js";

function setup(count = 1) {
  const m = {
    npcs: Array.from({ length: count }, (_, i) => ({
      id: "v" + i,
      type: "villager",
      x: 0,
      z: 0,
    })),
    p: [{ id: "t", type: "pine", x: 4, z: 0 }],
    creatures: [{ id: "h", type: "hare", x: 7, z: 0 }],
  };
  initColony(m);
  const ctx = {
    positions: new Map(),
    goals: new Map(),
    beds: [],
    chairs: [],
    controlled: null,
    changes: 0,
    changed() {
      ctx.changes++;
    },
  };
  const c = m.colony,
    n = m.npcs[0];
  c.store = { x: -5, z: 0 };
  const tick = (seconds = 0.1) => {
    for (let i = 0; i < Math.round(seconds * 10); i++) tickColony(m, 0.1, ctx);
    return ctx.goals.get(n.id)?.action;
  };
  return { m, c, n, s: n.sim, ctx, tick };
}

test("one worker per designated target, even after switching control", () => {
  const { m, c, n, ctx, tick } = setup(2);
  m.npcs[1].sim.inventory.axe = 1;
  assert.equal(tick(), undefined);
  c.chop.push("t");
  assert.equal(tick(), "chop");
  assert.equal(ctx.goals.size, 1);
  ctx.controlled = n.id;
  tick();
  assert.deepEqual([...ctx.goals.keys()], ["v1"]);
  m.npcs[1].stay = true;
  tick();
  assert.equal(ctx.goals.size, 0);
});

test("priority 1 beats nearer work, off and cancelled jobs are skipped", () => {
  const { c, s, tick } = setup();
  c.chop.push("t");
  c.hunt.push("h");
  s.priority = { chop: 4, hunt: 1, farm: 0, haul: 0 };
  assert.equal(tick(), "hunt");
  s.priority.hunt = 0;
  assert.equal(tick(), "chop");
  c.chop.length = 0;
  assert.equal(tick(), undefined);
});

test("wood stays in the bag until arrival and survives a save", () => {
  const { m, c, s, ctx, tick, n } = setup();
  const xp = s.skills.chop,
    stock = c.stock.wood;
  c.chop.push("t");
  tick(10);
  assert.equal(m.p.length, 1);
  ctx.positions.set(n.id, m.p[0]);
  assert.equal(tick(10), "haul");
  assert.equal(ctx.changes, 1);
  assert.equal(m.p.length, 0);
  assert.deepEqual(c.chop, []);
  assert.ok(s.skills.chop > xp && s.inventory.wood > 0);
  assert.equal(c.stock.wood, stock);
  const saved = JSON.parse(JSON.stringify(m));
  initColony(saved);
  assert.deepEqual(saved, m);
  ctx.positions.set(n.id, c.store);
  for (let i = 0; i < 30; i++) tickColony(saved, 0.1, ctx);
  assert.equal(saved.colony.stock.wood, stock + s.inventory.wood);
  assert.equal(saved.npcs[0].sim.inventory.wood, 0);
});

test("a planted plot ripens without a worker and yields grain once", () => {
  const { c, n, s, tick } = setup();
  const plot = { id: "f", x: 0, z: 0, growth: 0 };
  c.plots.push(plot);
  assert.equal(tick(), "plant");
  tick(6);
  assert.ok(plot.growth > 0 && plot.growth < 1);
  n.stay = true;
  tick(90);
  assert.equal(plot.growth, 1);
  n.stay = false;
  s.hunger = s.energy = 100;
  assert.equal(tick(), "harvest");
  tick(5);
  assert.ok(s.inventory.grain > 0);
  assert.ok(plot.growth < 1);
});

test("hunters track the current hare position and collect meat", () => {
  const { m, c, n, s, ctx, tick } = setup();
  c.hunt.push("h");
  tick(5);
  assert.equal(m.creatures.length, 1);
  ctx.positions.set("h", { x: 1, z: 0 });
  tick(7);
  assert.equal(m.creatures.length, 0);
  assert.ok(s.inventory.meat > 0);
  assert.equal(ctx.changes, 1);
});

test("a hungry worker eats one meal before walking to a bed", () => {
  const { c, n, s, ctx, tick } = setup();
  s.energy = s.hunger = 5;
  c.stock.grain = 1;
  c.stock.meat = 0;
  ctx.beds.push({ id: "b", x: 8, z: 0 });
  assert.equal(tick(), "eat");
  ctx.positions.set(n.id, c.store);
  assert.equal(tick(4), "rest");
  assert.equal(c.stock.grain, 0);
  assert.ok(s.hunger > 40 && s.energy <= 5);
  ctx.positions.set(n.id, ctx.beds[0]);
  tick(15);
  assert.ok(s.energy > 70);
});

test("manual prompt is read only and E uses range and the same inventory", () => {
  const { m, c, n, s, ctx } = setup();
  ctx.controlled = n.id;
  assert.equal(manualJob(m, n, ctx, true), null);
  ctx.positions.set(n.id, m.p[0]);
  const before = structuredClone(m);
  assert.match(manualJob(m, n, ctx), /chop/i);
  assert.deepEqual(m, before);
  manualJob(m, n, ctx, true);
  assert.equal(s.inventory.wood, 0);
  advanceChop(m, ctx, 2);
  assert.ok(s.inventory.wood > 0);
  const total = c.stock.wood + s.inventory.wood;
  ctx.positions.set(n.id, c.store);
  manualJob(m, n, ctx, true);
  assert.equal(c.stock.wood, total);
  assert.equal(s.inventory.wood, 0);
});

test("blocked targets are skipped and a bed requires entry", () => {
  const { n, s, ctx, tick, c } = setup();
  c.chop.push("t");
  ctx.blocked = (id, action, at) =>
    id === n.id && action === "chop" && at.x === 4;
  assert.equal(tick(), undefined);
  ctx.beds = [{ x: 0, z: 0, id: "bed", parent: "home" }];
  s.energy = 10;
  tick(12);
  assert.ok(s.energy < 10);
  assert.equal(ctx.goals.get(n.id).parent, "home");
  ctx.positions.set(n.id, { x: 0, z: 0, inside: "home" });
  tick(10);
  assert.ok(s.energy > 85);
});

test("a meal is carried to a chair before being eaten", () => {
  const { s, c, ctx, n, tick } = setup();
  ctx.chairs = [{ id: "chair", x: 9, z: 0, parent: "home" }];
  ctx.positions.set(n.id, c.store);
  s.hunger = 15;
  c.stock.grain = 1;
  assert.equal(tick(4), "eat");
  assert.equal(c.stock.grain, 0);
  assert.equal(s.inventory.grain, 1);
  assert.equal(ctx.goals.get(n.id).x, 9);
  ctx.positions.set(n.id, { x: 9, z: 0, inside: "home" });
  tick(3);
  assert.ok(s.hunger > 60);
  assert.equal(s.inventory.grain, 0);
});
