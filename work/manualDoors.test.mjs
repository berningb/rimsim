import test from "node:test";
import assert from "node:assert/strict";
import { edges, pull } from "./shape.js";
import { rotated, resizeFloor } from "./storeys.js";
import {
  resolveDoors,
  addEntry,
  moveEntry,
  removeEntry,
  turnEntries,
  refitEntries,
} from "./manualDoors.js";
const make = () => ({ x: 2, z: 4, id: "home", r: 0, w: 8, d: 6, floors: 2 });
const front = (b) => edges(b, 0).find((e) => e.side === 0);
test("exterior door movement, limits and deletion", () => {
  const b = make();
  assert.ok(addEntry(b, 0, front(b), 3, "a"));
  const [a] = resolveDoors([b]);
  assert.deepEqual(a, {
    x: 3,
    z: 7,
    a: "home",
    b: null,
    manual: true,
    owner: "home",
    key: "a",
    f: 0,
    axis: "x",
    min: -1.3,
    max: 5.3,
  });
  assert.ok(moveEntry(b, "a", 10, [a]));
  assert.equal(resolveDoors([b])[0].x, 5.3);
  assert.ok(removeEntry(b, "a"));
  assert.deepEqual(resolveDoors([b]), []);
});
test("automatic and manual doors reserve clearance only on the same floor", () => {
  const b = make(),
    automatic = [{ x: 1, z: 7, f: 0, key: "auto" }];
  assert.ok(!addEntry(b, 0, front(b), 0, "a", automatic));
  assert.ok(addEntry(b, 0, front(b), 2.5, "a", automatic));
  assert.ok(!addEntry(b, 0, front(b), 3, "b"));
  assert.ok(addEntry(b, 1, front(b), 2.5, "c", automatic));
  assert.ok(!moveEntry(b, "a", 2, automatic));
  assert.equal(resolveDoors([b], automatic).length, 3);
  assert.equal(automatic.length, 1);
});
test("shared span, exterior span and neighbor corner", () => {
  const b = make(),
    n = { ...make(), id: "next", w: 4, x: 0, z: 10 };
  assert.ok(addEntry(b, 0, front(b), 0, "a"));
  assert.ok(addEntry(b, 0, front(b), 2, "corner"));
  assert.ok(addEntry(b, 0, front(b), 4, "c"));
  const ds = resolveDoors([b, n]);
  assert.deepEqual(
    ds.map((o) => o.b),
    ["next", null],
  );
  assert.equal(ds[0].max, 1.3);
  assert.equal(ds[1].min, 2.7);
});
test("refit tracks pulled wall, rebases other floors and rotates clockwise", () => {
  const b = make();
  addEntry(b, 0, front(b), 0, "a");
  addEntry(b, 1, front(b), 0, "b");
  const c = resizeFloor(b, 0, "z", "d", 1, 2);
  refitEntries(b, c);
  assert.deepEqual(
    resolveDoors([c]).map((o) => o.z),
    [9, 7],
  );
  assert.deepEqual(
    resolveDoors([b]).map((o) => o.z),
    [7, 7],
  );
  const d = rotated(c);
  turnEntries(d);
  assert.deepEqual(
    resolveDoors([d]).map((o) => [o.x, o.z]),
    [
      [-2, 3],
      [0, 3],
    ],
  );
});
test("reject narrow side runs and hide a door on a removed edge", () => {
  const b = make();
  addEntry(b, 0, front(b), 0, "a");
  const c = pull(b, 0, front(b), -2, 2, 1);
  assert.equal(resolveDoors([c]).length, 0);
  const side = edges(c, 0).find((e) => e.max - e.min === 1);
  assert.ok(!addEntry(c, 0, side, 7.5, "tooSmall"));
});
