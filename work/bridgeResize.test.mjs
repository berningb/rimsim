import test from "node:test";
import assert from "node:assert/strict";
import { resizeProp } from "./propResize.js";
import { waterSpot, waterTiles, freeWater, paintStroke } from "./waterBrush.js";
import { snapshot, instantiate, commitCopy } from "./clipboard.js";
const bridge = { x: 0.5, z: 0.5, id: "a", r: 0, type: "bridge" };
test("a seam bridge uses both neighboring cells without adding planks", () => {
  const v = { ...bridge, x: 1 };
  const m = { water: [{x:0.5,z:0.5}], p:[v] };
  assert.equal(freeWater(m, v), false);
  m.water.push({x:1.5,z:0.5});
  assert.equal(freeWater(m, v), true);
  assert.equal([...waterTiles(v)].length, 1);
  for (const t of m.water) assert.equal(freeWater(m, {...bridge, ...t, id:"other"}), false);
  paintStroke(m, "erase", null, m.water[1]);
  assert.deepEqual(m.p, []);
});
const wet = () =>
  Array.from({ length: 36 }, (_, i) => ({
    x: (i % 6) + 0.5,
    z: Math.floor(i / 6) + 0.5,
  }));
test("bridge edges extend from the stationary side in all orientations", () => {
  for (let r = 0; r < 4; r++)
    for (const side of [0, 1, 2, 3]) {
      const p = resizeProp({ ...bridge, r }, side, 2);
      const tiles = [...waterTiles(p)];
      assert.equal(tiles.length, 3);
      assert.ok(tiles.some((t) => t.x === 0.5 && t.z === 0.5));
      assert.ok(
        tiles.some(
          (t) =>
            t.x === [0.5, -1.5, 0.5, 2.5][side] &&
            t.z === [2.5, 0.5, -1.5, 0.5][side],
        ),
      );
      assert.deepEqual(resizeProp(p, side, -2), { ...bridge, r });
    }
});
test("rotation and paste retain grid phase, footprint, identity and collision checks", () => {
  const a = resizeProp(resizeProp(bridge, 3, 1), 0, 2);
  const m = { p: [a], water: wet() };
  assert.ok(freeWater(m, a));
  const snap = snapshot(m, a),
    copy = instantiate(snap, () => "b");
  assert.equal(freeWater(m, copy), false);
  copy.r = 1;
  Object.assign(copy, waterSpot(copy, { x: 4.1, z: 2.1 }));
  assert.deepEqual([copy.x, copy.z], [4.5, 2]);
  assert.ok(freeWater(m, copy));
  commitCopy(m, snap, copy, () => "c");
  assert.equal([...waterTiles(m.p[1])].length, 6);
  assert.equal(freeWater(m, { ...copy, x: 5.5 }), false);
  assert.equal(freeWater(m, { type: "lily", x: 3.5, z: 1.5 }), false);
});
test("water brush notices every cell of a resized bridge", () => {
  const a = resizeProp(bridge, 3, 2);
  const m = { p: [a], water: wet() };
  const end = { x: 2.5, z: 0.5 };
  assert.equal(paintStroke(m, "lily", null, end), false);
  assert.ok(paintStroke(m, "erase", null, end));
  assert.equal(m.p.length, 0);
  assert.equal(m.water.length, 35);
});
