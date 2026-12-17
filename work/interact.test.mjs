import test from "node:test";
import assert from "node:assert/strict";
import { interactions } from "./interact.js";
import { toWorld } from "./diagonal.js";
for (const diagonal of [false, true])
  test("Door collision follows open state, diagonal " + diagonal, () => {
    const b = { id: "house", x: 0, z: -3, w: 6, d: 6, floors: 1, diagonal };
    const m = { b: [b] },
      d = { a: b.id, id: "front", axis: "x", x: 0, z: 0, f: 0 };
    const { use, nearby, physics, inside } = interactions(
      m,
      [d],
      [],
      new Map(),
      () => 0,
      false,
    );
    const free = (x, z) => {
      const p = toWorld(b, { x, z });
      return physics.canWalkBuilding(b, p.x, p.z, 0.31);
    };
    const outside = toWorld(b, { x: 0, z: 1 }),
      inner = toWorld(b, { x: 0, z: -1 });
    assert.ok(!free(0, 0));
    assert.equal(nearby(outside).label, "Open door");
    assert.ok(use(outside));
    assert.ok(free(0, 0));
    assert.ok(!free(1.5, 0));
    assert.equal(inside(inner.x, inner.z), b.id);
    assert.equal(nearby(inner).label, "Close door");
    assert.ok(use(inner));
    assert.ok(!free(0, 0));
  });
test("Nearby lights and window state change on interaction", () => {
  const b = { id: "h", x: 0, z: -3, w: 6, d: 6, floors: 1 },
    m = { b: [b] };
  const { use, nearby } = interactions(
    m,
    [],
    [
      { id: "l", type: "lamp", x: 5, z: 2 },
      { id: "n", type: "lantern", x: -6, z: 2 },
    ],
    new Map([["p", { id: "p", parent: "h", x: 0, z: 0 }]]),
    () => 0,
    false,
  );
  for (const [x, z, before, after] of [
    [0, 1, "Open window", "Close window"],
    [5, 1, "Light lamp", "Extinguish lamp"],
    [-6, 1, "Extinguish lantern", "Light lantern"],
  ]) {
    assert.equal(nearby({ x, z }).label, before);
    use({ x, z });
    assert.equal(nearby({ x, z }).label, after);
  }
  assert.equal(use({ x: 14, z: 10 }), false);
});
