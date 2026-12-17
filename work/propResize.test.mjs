import { test } from "node:test";
import assert from "node:assert/strict";
import { propSize, resizeProp, refitDecor } from "./propResize.js";
import { snapProp } from "./propBrush.js";
import { tabletopHit, tabletopPoint } from "./tabletop.js";
import { syncStack } from "./stacking.js";
const base = { id: "t", type: "table", x: 0.5, z: 1.5, r: 0 };
test("all sides preserve opposite world edge through every quarter turn", () => {
  for (const type of ["table", "desk", "counter", "bench"])
    for (let r = 0; r < 4; r++)
      for (let side = 0; side < 4; side++) {
        const p = { ...base, r, type },
          axis = side % 2 ? "x" : "z",
          sign = side === 0 || side === 3 ? 1 : -1;
        const q = resizeProp(p, side, 1.7);
        assert.equal(q[axis], p[axis] + sign);
        const dim = (r + 1 + side) % 2;
        assert.equal(propSize(q)[dim], propSize(p)[dim] + 2);
        assert.equal(propSize(q)[1 - dim], propSize(p)[1 - dim]);
        assert.equal(q.w, undefined);
        assert.deepEqual(propSize(resizeProp(q, side, -2)), propSize(p));
      }
});
test("snap parity tracks resized local spans", () => {
  const q = resizeProp(base, 3, 1);
  assert.equal(snapProp(q, "x", 1.2), 1);
  assert.equal(snapProp(q, "z", 1.2), 1.5);
});
test("rotated expanding tables preserve mug position and provide additional placement area", () => {
  const p = { ...base, r: 1 },
    q = resizeProp(p, 0, 2);
  const mug = {
    id: "m",
    type: "mug",
    host: "t",
    u: 0.2,
    v: 0,
    rise: 0.8,
    spin: 0,
    ...tabletopPoint(p, 0.2, 0),
  };
  assert.ok(refitDecor(p, q, [mug]));
  syncStack({ p: [q, mug] });
  assert.equal(mug.z, 1.7);
  const ray = {
    origin: { x: 0.5, y: 10, z: 3.7 },
    direction: { x: 0, y: -1, z: 0 },
  };
  assert.ok(tabletopHit(ray, [q], () => true, "mug"));
  assert.equal(
    tabletopHit(ray, [p], () => true, "mug"),
    null,
  );
});
test("shrinking clamps children and rejects collisions atomically", () => {
  const p = resizeProp(base, 3, 2);
  const a = { id: "a", type: "mug", host: "t", u: 1, v: 0, x: 2.5, z: 1.5 },
    b = { ...a, u: 0.5, id: "b", x: 2 };
  assert.equal(refitDecor(p, base, [a, b]), false);
  assert.equal(a.u, 1);
  assert.ok(refitDecor(p, base, [a]));
  assert.equal(a.u, 0.5);
  assert.equal(a.x, 1);
});
