import { test } from "node:test";
import assert from "node:assert/strict";
import { footprintSize, nearestSeam, snapProp, strokePoints } from "./propBrush.js";
const pt = (x, z) => ({ x, z });
test("Alt moves to the nearest shared edge midpoint, never a grid corner", () => {
  assert.deepEqual(nearestSeam(1.98, 2.47), pt(2, 2.5));
  assert.deepEqual(nearestSeam(-0.35, -0.02), pt(-0.5, 0));
  assert.deepEqual(nearestSeam(-3, -2), pt(-3, -1.5));
});
const sweep = (type, r, a, b) => [
  ...strokePoints(type, r, a, null, a),
  ...strokePoints(type, r, a, a, b),
];
test("prop grid centers rotate with each footprint", () => {
  for (const [type, r, x, z] of [
    ["path", 0, 0, 0],
    ["bench", 0, 0, 0.5],
    ["bench", 1, 0.5, 0],
    ["lamp", 2, 0.5, 0.5],
    ["fence", 1, 0, 0],
    ["well", 3, 0, 0],
    ["bed", 1, 0, 0],
  ]) {
    const p = { type, r };
    assert.equal(snapProp(p, "x", 0.12), x);
    assert.equal(snapProp(p, "z", 0.12), z);
  }
});
test("path keeps the first tile's odd phase across pointer updates", () => {
  const a = pt(-3.1, 0.8),
    b = pt(0.4, 1.1),
    c = pt(5.4, 1.2);
  const points = [
    ...strokePoints("path", 0, a, null, a),
    ...strokePoints("path", 0, a, a, b),
    ...strokePoints("path", 0, a, b, c),
  ];
  assert.deepEqual(
    points,
    [-3, -1, 1, 3, 5].map((x) => pt(x, 1)),
  );
  assert.deepEqual(points, sweep("path", 0, a, c));
});
test("rotated benches and thin fences use the correct axis spacing", () => {
  assert.deepEqual(
    sweep("bench", 1, pt(0.5, 0), pt(0.5, 6)),
    [0, 2, 4, 6].map((z) => pt(0.5, z)),
  );
  assert.deepEqual(
    sweep("fence", 0, pt(0, 0), pt(0, 3)),
    [0, 1, 2, 3].map((z) => pt(0, z)),
  );
  assert.deepEqual(
    sweep("fence", 1, pt(0, 0), pt(0, 4)),
    [0, 2, 4].map((z) => pt(0, z)),
  );
});
test("fast diagonal strokes remain edge-connected and reversible", () => {
  const a = pt(-4, -6),
    b = pt(12, 10);
  const pts = sweep("path", 0, a, b);
  assert.equal(pts.length, 17);
  assert.deepEqual(pts, sweep("path", 0, b, a).reverse());
  for (let i = 1; i < pts.length; i++)
    assert.equal(
      Math.abs(pts[i].x - pts[i - 1].x) + Math.abs(pts[i].z - pts[i - 1].z),
      2,
    );
});
test("stationary samples and retracing do not stamp duplicates", () => {
  const a = pt(0.1, 0.1),
    b = pt(3, 0.1),
    seen = new Set();
  const draw = (from, to) => [...strokePoints("chair", 0, a, from, to, seen)];
  assert.deepEqual(draw(null, a), [pt(0.5, 0.5)]);
  assert.deepEqual(draw(a, a), []);
  assert.equal(draw(a, b).length, 3);
  assert.deepEqual(draw(b, a), []);
  assert.deepEqual(draw(null, a), []);
});

test("outlines and spacing agree including thin props", () => {
  assert.deepEqual(footprintSize("fence", 1), [1, 2]);
  assert.deepEqual(footprintSize("bench", 2), [2, 1]);
  assert.deepEqual(footprintSize("path", 3), [2, 2]);
  assert.deepEqual(footprintSize("tree"), [1, 1]);
});
