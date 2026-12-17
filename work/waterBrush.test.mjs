import test from "node:test";
import assert from "node:assert/strict";
import { paintStroke, waterCell, hasWater } from "./waterBrush.js";
const pt = (x, z) => ({ x, z });

test("dabs snap on both sides of the origin and repeated paint is a no-op", () => {
  const m = {};
  assert.deepEqual(waterCell(pt(-0.01, -1)), pt(-0.5, -0.5));
  assert.ok(paintStroke(m, "water", null, pt(-0.01, -1)));
  assert.ok(hasWater(m, pt(-0.7, -0.3)));
  assert.equal(paintStroke(m, "water", pt(-0.7, -0.3), pt(-0.01, -1)), false);
  assert.deepEqual(m.water, [pt(-0.5, -0.5)]);
});

test("diagonal, horizontal and vertical sweeps stay connected and reverse exactly", () => {
  for (const [from, to] of [
    [pt(-5, -5), pt(5, 5)],
    [pt(-0.5, 3.5), pt(4.5, -1.5)],
    [pt(0.1, 0.3), pt(-9, -2)],
    [pt(0.2, 2), pt(0.2, 7)],
    [pt(-4, 7), pt(5, 7)],
  ]) {
    const a = {},
      b = {};
    paintStroke(a, "water", from, to);
    paintStroke(b, "water", to, from);
    assert.deepEqual(a.water, b.water.reverse());
    for (let i = 1; i < a.water.length; i++) {
      const p = a.water[i - 1],
        q = a.water[i];
      assert.equal(Math.abs(q.x - p.x) + Math.abs(q.z - p.z), 1);
    }
  }
});

test("block ground footprint and wings, retain neighboring water", () => {
  const m = {
    b: [
      {
        x: 0,
        z: 0,
        w: 2,
        d: 2,
        floors: 1,
        wings: [{ dx: 2, dz: 0, w: 2, d: 2, f: 0 }],
      },
    ],
  };
  paintStroke(m, "water", pt(-2, 0), pt(3, 0));
  assert.deepEqual(m.water, [pt(-1.5, 0.5), pt(3.5, 0.5)]);
});

test("water props require water and erasing preserves unrelated props", () => {
  const m = { p: [{ type: "plant", x: 0.5, z: 0.5 }] };
  let n = 0;
  const brush = (type, r = 0) =>
    paintStroke(m, type, pt(-1, 0), pt(2, 0), r, () => String(++n));
  assert.equal(brush("bridge"), false);
  paintStroke(m, "water", pt(0, 0), pt(1, 0));
  assert.ok(brush("bridge", 1));
  assert.equal(brush("bridge", 1), false);
  assert.equal(n, 2);
  assert.deepEqual(m.p[1], { id: "1", type: "bridge", r: 1, x: 0.5, z: 0.5 });
  assert.ok(paintStroke(m, "lily", null, pt(0.5, 0.5), -1));
  assert.equal(m.p.length, 3);
  assert.equal(m.p[1].r, 3);
  assert.equal(m.p[1].type, "lily");
  assert.ok(brush("erase"));
  assert.deepEqual(m.water, []);
  assert.deepEqual(m.p, [{ type: "plant", x: 0.5, z: 0.5 }]);
  assert.equal(brush("erase"), false);
});
test("bridge sweeps change direction and preserve lilies", () => {
  const m = {
    water: [pt(0.5, 0.5), pt(1.5, 0.5)],
    p: [
      { type: "lily", x: 0.5, z: 0.5, r: 0 },
      { type: "bridge", x: 1.5, z: 0.5, r: 0 },
    ],
  };
  assert.ok(paintStroke(m, "bridge", pt(0, 0), pt(2, 0), 1));
  assert.equal(m.p[0].type, "lily");
  assert.equal(m.p[1].r, 1);
  assert.equal(paintStroke(m, "lily", pt(0, 0), pt(2, 0), 0), false);
  assert.equal(m.p[1].type, "bridge");
});
