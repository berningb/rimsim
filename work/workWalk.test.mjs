import test from "node:test";
import assert from "node:assert/strict";
import { workWalk } from "./workWalk.js";
import { interactions } from "./interact.js";
import { initColony, tickColony } from "./colonySim.js";

test("a hungry, tired farmer gets food, enters a house to sit, sleeps, then goes back out to plant", () => {
  const home = { type: "villager", id: "worker", x: 0, z: 2 };
  const m = {
    npcs: [home],
    b: [{ id: "house", x: 0, z: -3, w: 6, d: 6, r: 0, floors: 1 }],
    p: [],
  };
  const c = initColony(m);
  c.store = { x: 0, z: 2 };
  c.plots.push({ x: 3, z: 3, growth: 0, id: "plot" });
  const bed = {
    type: "bed",
    id: "bed",
    r: 0,
    f: 0,
    x: 1.5,
    z: -4,
    parent: "house",
  };
  const chair = {
    type: "chair",
    id: "chair",
    r: 0,
    f: 0,
    x: -1.5,
    z: -3,
    parent: "house",
  };
  const actions = interactions(
    m,
    [{ a: "house", axis: "x", id: "door", x: 0, z: 0 }],
    [bed, chair],
    new Map(),
    () => 0,
    false,
  );
  const a = { x: 0, z: 2, base: 0, heading: 0, home };
  const ctx = {
    positions: new Map(),
    goals: new Map(),
    beds: [bed],
    chairs: [chair],
  };
  const walk = workWalk(
    a,
    { m, objects: [], water: new Set(), clear: () => true },
    actions,
    () => {},
  );
  home.sim.hunger = home.sim.energy = 5;
  const reached = new Set();
  for (let i = 0; i < 1000; i++) {
    ctx.positions.set(home.id, {
      x: a.x,
      z: a.z,
      inside: actions.inside(a.x, a.z),
    });
    tickColony(m, 0.05, ctx);
    const frame = walk(0.05, [], ctx.goals.get(home.id), () =>
      assert.fail("Unreachable " + home.sim.task),
    );
    if (frame?.working && actions.inside(a.x, a.z))
      reached.add(frame.working.action);
    if (c.plots[0].growth) break;
  }
  assert.deepEqual([...reached], ["eat", "rest"]);
  assert.ok(c.plots[0].growth > 0);
  assert.equal(c.stock.grain, 7);
  assert.equal(m.switches.door, false);
});
