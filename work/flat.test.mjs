import test from "node:test";
import assert from "node:assert/strict";
import { roofPlacement } from "./flat.js";
import { coveredStrips } from "./shapeCoverage.js";
const b = {
  x: 0,
  z: 0,
  w: 6,
  d: 6,
  floors: 2,
  plans: [null, { dx: -1, dz: -1, w: 4, d: 4 }],
  roofStyles: { 1: "flat" },
};
const tiles = coveredStrips(b, 1);
const place = (x, z, type, r = 0) => roofPlacement(b, 1, tiles, x, z, type, r);
test("only exposed flat roof areas accept props", () => {
  for (const variant of [
    { roofStyles: { 1: "hip" } },
    { roofStyles: {} },
    { terraces: { 1: true } },
  ])
    assert.equal(
      roofPlacement({ ...b, ...variant }, 1, tiles, 2, 2, "lamp"),
      null,
    );
  assert.equal(place(0, 0, "plant"), null);
  assert.equal(place(4, 3, "tree"), null);
});
test("fences align with nearest exposed outside edge and stop at corners", () => {
  assert.deepEqual(place(0, 2.9, "fence"), { x: 0, z: 2.83, r: 0 });
  assert.deepEqual(place(2.9, 0, "fence"), { x: 2.83, z: 0, r: 1 });
  assert.deepEqual(place(2.7, 2.9, "fence"), { x: 2, z: 2.83, r: 0 });
});
test("snap at half metres and keep rotated props inside across seams", () => {
  assert.deepEqual(place(2.9, 0.34, "lamp", 2), { x: 2.5, z: 0.5, r: 2 });
  assert.deepEqual(place(2, 1, "desk", 1), { x: 2, z: 1, r: 1 });
  assert.deepEqual(place(2.99, 0, "table", 1), { x: 2, z: 0, r: 1 });
});
const locked = (x, z, r) => roofPlacement(b, 1, tiles, x, z, "fence", r, true);
test("manually rotated fences preserve facing when snapping to parallel edges", () => {
  assert.deepEqual(locked(0, 2.9, 2), { x: 0, z: 2.83, r: 2 });
  assert.deepEqual(locked(2.9, 0, 3), { x: 2.83, z: 0, r: 3 });
});
test("locked fences are free to run perpendicular to an edge on a supported deck", () => {
  assert.deepEqual(locked(0, 2.83, 1), { x: 0, z: 2, r: 1 });
  assert.deepEqual(locked(2.83, 0, 2), { x: 2, z: 0, r: 2 });
  assert.deepEqual(locked(1, 2, 2), { x: 1, z: 2, r: 2 });
});
test("an unsupported manual fence never silently turns to fit", () => {
  const narrow = { ...b, plans: [null, { dx: 0, dz: -0.5, w: 6, d: 5 }] };
  assert.equal(
    roofPlacement(
      narrow,
      1,
      coveredStrips(narrow, 1),
      0,
      2.8,
      "fence",
      1,
      true,
    ),
    null,
  );
});
