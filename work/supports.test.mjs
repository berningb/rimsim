import test from "node:test";
import assert from "node:assert/strict";
import { supportPoints } from "./supports.js";

const b = {
  x: 0,
  z: 0,
  w: 6,
  d: 6,
  floors: 2,
  plans: [null, { dx: 4, dz: 0, w: 14, d: 6 }],
};

test("eight-metre overhang keeps only the two outer ends", () => {
  assert.deepEqual(supportPoints(b, 1), [
    { x: 10.76, z: -2.76, base: 0 },
    { x: 10.76, z: 2.76, base: 0 },
  ]);
});

test("all four exposed corners stay clear of long intermediate spans", () => {
  const plan = { dx: 0, dz: 0, w: 28, d: 28 };
  const posts = supportPoints({ ...b, plans: [null, plan] }, 1);
  assert.equal(posts.length, 4);
  for (const x of [-13.76, 13.76])
    for (const z of [-13.76, 13.76])
      assert.ok(posts.some((p) => p.x === x && p.z === z && p.base === 0));
});

test("a stepped wing has no inside corner or seam columns", () => {
  const wings = [{ f: 1, dx: 0, dz: 7, w: 2, d: 8 }];
  assert.deepEqual(supportPoints({ ...b, plans: [], wings }, 1), [
    { x: -0.76, z: 10.76, base: 0 },
    { x: 0.76, z: 10.76, base: 0 },
  ]);
});

test("a lower wing supports a corner and the lower roof sets the other base", () => {
  const upper = { dx: 4, dz: 0, w: 14, d: 6 };
  const house = {
    ...b,
    floors: 3,
    plans: [upper, null, upper],
    wings: [{ f: 1, dx: 7, dz: -2, w: 8, d: 2 }],
  };
  assert.deepEqual(supportPoints(house, 2), [{ x: 10.76, z: 2.76, base: 1 }]);
  assert.deepEqual(supportPoints(house, 1), []);
  assert.deepEqual(supportPoints(house, 0), []);
});

