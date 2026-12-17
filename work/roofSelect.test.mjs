import { test } from "node:test";
import assert from "node:assert/strict";
import { roofRect, roofArrowAction } from "./roofSelect.js";
import { bounds, setback } from "./footprint.js";
const b = {
  id: "house",
  type: "tower",
  floors: 1,
  x: 0,
  z: 0,
  r: 0,
  w: 6,
  d: 6,
};
const point = (x, z) => ({ x, z });
const patch = { f: 1, top: true, t: { x: -1, z: 1, w: 4, d: 4 } };

test("rectangle includes both pointer cells independent of drag order", () => {
  const a = point(-2.99, 0.1),
    c = point(0, 2.2);
  const t = { x: -1, z: 1.5, w: 4, d: 3 };
  assert.deepEqual(roofRect(b, a, c), t);
  assert.deepEqual(roofRect(b, c, a), t);
  assert.deepEqual(roofRect(b, point(-50, 50), point(4, -3)), {
    x: 0,
    z: 0,
    w: 6,
    d: 6,
  });
});
test("single clicks clamp at translated footprint edges", () => {
  const t = { x: 2, z: -1, w: 3, d: 3 };
  assert.deepEqual(roofRect(t, point(3.5, -2.5)), { x: 3, z: -2, w: 1, d: 1 });
  assert.equal(roofRect(t, point(NaN, 2)), null);
});
test("raise a top rectangle then remove just its new floor", () => {
  const raised = roofArrowAction(b, patch, 1);
  assert.equal(raised.floors, 2);
  assert.equal(bounds(raised, 1).area, 16);
  assert.equal(bounds(raised, 0).area, 36);
  const lower = roofArrowAction(raised, { ...patch, f: 2 }, -1);
  assert.equal(lower.floors, 1);
  assert.deepEqual(bounds(lower, 0), bounds(b, 0));
});
test("a partial setback extension is reversible", () => {
  const raised = roofArrowAction(b, patch, 1);
  const t = roofRect(
    setback(raised, 1)[0],
    point(-2.6, -1.1),
    point(-1.5, -1.1),
  );
  const next = roofArrowAction(raised, { f: 1, t, top: false }, 1);
  assert.equal(bounds(next, 1).area, 18);
  const lower = roofArrowAction(next, { f: 2, t, top: true }, -1);
  assert.equal(bounds(lower, 1).area, 16);
});
test("invalid commands, ground removal, sub-grid selections and stale roofs are rejected", () => {
  assert.equal(roofArrowAction(b, { ...patch, t: b }, -1), null);
  assert.equal(roofArrowAction(b, patch, 0), null);
  assert.equal(
    roofArrowAction(b, { ...patch, t: { ...patch.t, x: -0.25 } }, 1),
    null,
  );
  assert.equal(roofArrowAction(b, { ...patch, top: false }, 1), null);
  assert.equal(roofArrowAction(b, null, 1), null);
});
test("all edge cells and outer rows of a keep lower symmetrically", () => {
  const keep = { ...b, type: "bastion", w: 3, d: 3, floors: 3 };
  for (const x of [-1, 0, 1])
    for (const z of [-1, 0, 1]) {
      if (!x && !z) continue;
      for (const t of [
        { x, z, w: 1, d: 1 },
        { x, z, w: x ? 1 : 3, d: z ? 1 : 3 },
      ]) {
        const q = roofArrowAction(keep, { f: 3, t, top: true }, -1);
        assert.ok(q, JSON.stringify(t));
        assert.equal(bounds(q, 2).area, 9 - t.w * t.d);
        assert.equal(bounds(q, 1).area, 9);
        const again = roofArrowAction(q, { f: 2, t, top: false }, 1);
        assert.equal(bounds(again, 2).area, 9);
      }
    }
});
test("existing setbacks preserve access on the side that still connects upstairs", () => {
  const keep = {
    ...b,
    floors: 3,
    plans: [
      { dx: 0, dz: 0, w: 6, d: 6 },
      { dx: 0, dz: 0, w: 6, d: 6 },
      { dx: 0, dz: 2, w: 6, d: 2 },
    ],
  };
  const t = { x: 0, z: -0.5, w: 2, d: 1 };
  const q = roofArrowAction(keep, { f: 2, t, top: false }, -1);
  assert.ok(q);
  assert.equal(bounds(q, 1).area, 34);
  assert.equal(bounds(q, 2).area, 12);
});
test("a center notch with a valid landing across a seam is allowed, disconnected halves are not", () => {
  const keep = { ...b, w: 5, d: 3, floors: 2 };
  const t = { x: 0, z: 0, w: 1, d: 1 };
  const lower = (t) => roofArrowAction(keep, { f: 2, t, top: true }, -1);
  assert.equal(bounds(lower(t), 1).area, 14);
  assert.equal(lower({ ...t, d: 3 }), null);
  assert.equal(lower({ ...t, w: 5 }), null);
  assert.equal(
    roofArrowAction({ ...keep, w: 3 }, { f: 2, t, top: true }, -1),
    null,
  );
});
test("ground trims rebase the core without moving wings or upper storeys", () => {
  const keep = {
    ...b,
    floors: 2,
    plans: [
      { dx: 0, dz: 0, w: 6, d: 6 },
      { dx: 1, dz: 0, w: 4, d: 6 },
    ],
    wings: [{ f: 1, dx: 4, dz: 0, w: 2, d: 2 }],
  };
  const t = { x: -2.5, z: 0, w: 1, d: 6 };
  const q = roofArrowAction(keep, { f: 1, t, top: false }, -1);
  assert.deepEqual(q.plans[0], { dx: 0, dz: 0, w: 5, d: 6 });
  assert.equal(q.x, 0.5);
  assert.equal(q.w, 5);
  assert.deepEqual(bounds(q, 1), bounds(keep, 1));
  assert.equal(
    roofArrowAction(keep, { f: 1, t: { ...t, x: 1.5 }, top: false }, -1),
    null,
  );
  assert.equal(roofArrowAction(b, { f: 1, t: b, top: true }, -1), null);
});
test("a roof selection may span attached rectangles", () => {
  const keep = { ...b, wings: [{ f: 0, dx: 4, dz: 0, w: 2, d: 2 }] };
  const t = { x: 3, z: 0, w: 4, d: 2 };
  const q = roofArrowAction(keep, { f: 1, t, top: true }, 1);
  assert.ok(q);
  assert.equal(bounds(q, 1).area, 8);
});
