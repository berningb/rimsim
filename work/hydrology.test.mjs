import test from "node:test";
import assert from "node:assert/strict";
import { flowWater } from "./hydrology.js";
import { paintStroke, hasWater } from "./waterBrush.js";
import { sculpt } from "./terrainEdit.js";
const pt = (x, z = 0) => ({ x: x + 0.5, z: z + 0.5 });
const dab = (m, x, step, z = 0) => sculpt(m, pt(x, z), 1, step);
const paint = (m, type, x = 0) => paintStroke(m, type, null, pt(x));
test("water reaches only connected lower cells, recedes when cut, and resumes across a reopened channel", () => {
  const m = { heights: { "1,0": -2, "2,0": -3, "3,1": -4, "0,1": 1 } };
  assert.ok(paint(m, "water"));
  assert.deepEqual(m.water, [
    pt(0),
    { ...pt(1), flow: true },
    { ...pt(2), flow: true },
  ]);
  assert.ok(dab(m, 1, 1));
  assert.ok(hasWater(m, pt(2)));
  assert.ok(dab(m, 1, 1));
  assert.deepEqual(m.water, [pt(0)]);
  assert.ok(dab(m, 1, -1));
  assert.equal(m.water.length, 3);
  const restored = JSON.parse(JSON.stringify(m));
  flowWater(restored);
  assert.deepEqual(restored, m);
});
test("raising and digging a painted pond restores sources, never dry props", () => {
  const m = {
    water: [pt(0), pt(1), pt(2)],
    p: [
      { type: "bridge", x: 1, z: 0.5, spanX: 2 },
      { type: "lily", ...pt(2) },
    ],
  };
  for (let x = 0; x < 3; x++) assert.equal(dab(m, x, -2), 1);
  assert.equal(m.p.length, 2);
  dab(m, 1, 3);
  assert.equal(m.p.length, 1);
  assert.equal(hasWater(m, pt(1)), false);
  dab(m, 2, 3);
  assert.deepEqual(m.p, []);
  dab(m, 1, -1);
  assert.ok(hasWater(m, pt(1)));
  assert.ok(paint(m, "erase", 2));
  dab(m, 2, -1);
  assert.equal(hasWater(m, pt(2)), false);
});
test("erasing a wet channel persists across reload; repaint creates independent source", () => {
  const m = { water: [pt(0)], heights: { "1,0": -2, "2,0": -3 } };
  flowWater(m);
  assert.ok(paint(m, "erase", 1));
  assert.deepEqual(m.water, [pt(0)]);
  flowWater(m);
  assert.deepEqual(m.water, [pt(0)]);
  assert.ok(paint(m, "water", 1));
  assert.equal(m.water.length, 3);
  assert.ok(paint(m, "erase", 0));
  assert.equal(m.water.length, 2);
  assert.ok(paint(m, "erase", 1));
  assert.deepEqual(m.water, []);
});
test("flowing tile can become a source, high terrain cannot hold painted water", () => {
  const m = { water: [pt(0)], heights: { "1,0": -2, "2,0": 3 } };
  flowWater(m);
  assert.ok(paint(m, "water", 1));
  assert.equal(paint(m, "water", 2), false);
  paint(m, "erase", 0);
  assert.deepEqual(m.water, [pt(1)]);
});
