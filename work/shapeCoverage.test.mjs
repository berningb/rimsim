import test from "node:test";
import assert from "node:assert/strict";
import { coveredStrips, railRuns, deckExits } from "./shapeCoverage.js";
import { contains, edges } from "./shape.js";
const base = {
  id: "a",
  x: 4,
  z: -3,
  w: 6,
  d: 6,
  floors: 2,
  r: 0,
  terraces: { 1: true },
};
const wing = { f: 0, dx: 4, dz: -1, w: 2, d: 4 };
const single = { ...base, wings: [wing] };
const length = (runs) => runs.reduce((sum, t) => sum + t.max - t.min, 0);
const area = (strips) => strips.reduce((sum, t) => sum + t.w * t.d, 0);
test("an exposed wing receives full cover, three rail runs and a clear exit", () => {
  const t = coveredStrips(single, 1);
  assert.equal(t.length, 1);
  assert.equal(area(t), 8);
  assert.equal(t[0].side, 3);
  assert.equal(t[0].axis, "x");
  const rails = railRuns(single, 1);
  assert.equal(length(rails), 8);
  assert.ok(rails.every((r) => r.side !== 1));
  const [door] = deckExits(single, 1);
  assert.equal(door.side, 3);
  assert.equal(door.x, 7);
  assert.equal(deckExits({ ...single, terraces: {} }, 1).length, 0);
});
test("identical L footprints leave no roof, deck, rail or exit", () => {
  const b = { ...single, wings: [wing, { ...wing, f: 1 }] };
  for (const fn of [coveredStrips, railRuns, deckExits])
    for (const f of [0, 1, 2]) assert.deepEqual(fn(b, f), []);
});
test("disconnected decks require independent access", () => {
  const b = { ...single, wings: [wing, { ...wing, dx: -4 }] };
  assert.equal(area(coveredStrips(b, 1)), 16);
  assert.deepEqual(
    deckExits(b, 1)
      .map((t) => t.side)
      .sort(),
    [1, 3],
  );
});
test("partially covered wings resolve exact visible area and perimeter", () => {
  for (let offset = -2; offset <= 2; offset++) {
    const b = { ...single, wings: [wing, { ...wing, f: 1, d: 2, dz: offset }] };
    const strips = coveredStrips(b, 1),
      runs = railRuns(b, 1);
    for (let x = 0.25; x < 10; x += 0.5)
      for (let z = -7.75; z < 1; z += 0.5) {
        const count = strips.filter(
          (t) => Math.abs(t.x - x) < t.w / 2 && Math.abs(t.z - z) < t.d / 2,
        ).length;
        assert.equal(
          count,
          Number(contains(b, 0, x, z) && !contains(b, 1, x, z)),
        );
      }
    for (const e of edges(b, 0))
      for (let k = e.min + 0.25; k < e.max; k += 0.5) {
        const [x, z] = e.axis === "x" ? [k, e.at] : [e.at, k];
        assert.equal(
          runs.some(
            (r) => r.side === e.side && r.at === e.at && r.min < k && r.max > k,
          ),
          !contains(b, 1, x, z),
        );
      }
  }
});
