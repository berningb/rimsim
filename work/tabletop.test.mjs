import { test } from "node:test";
import assert from "node:assert/strict";
import { tabletopHit, tabletopPoint } from "./tabletop.js";
import { attach, syncStack } from "./stacking.js";
const ray = (x, z) => ({
  origin: { x, y: 10, z },
  direction: { x: 0, y: -1, z: 0 },
});
const host = { type: "table", x: 1, z: 2, r: 1, id: "h" };
const visible = () => true;
test("diagonal table turns keep decorations anchored in local space", () => {
  const table = { ...host, r: 0 };
  const mug = { id: "m", type: "mug", r: 0 };
  const m = { p: [table, mug] };
  assert(attach(mug, ray(1.4, 2), [table], visible));
  for (let i = 1; i <= 8; i++) {
    table.r = Math.floor(i / 2) % 4;
    table.diagonal = !!(i % 2);
    syncStack(m);
    assert.equal(mug.r, table.r);
    assert.equal(!!mug.diagonal, table.diagonal);
    const hit = tabletopHit(ray(mug.x, mug.z), [table], visible, "mug");
    assert.deepEqual([hit.u, hit.v], [0.4, 0]);
  }
  assert.deepEqual([mug.x,mug.z], [1.4,2]);
});
test("rotated surfaces snap locally and reject off-edge hits", () => {
  const hit = tabletopHit(ray(1.09, 2.41), [host], visible, "mug");
  assert.deepEqual(hit, {
    host: "h",
    x: 1.1,
    z: 2.4,
    u: 0.4,
    v: -0.1,
    lift: 0.8,
  });
  assert.deepEqual(tabletopPoint({ ...host, r: 2 }, hit.u, hit.v), {
    x: 0.6,
    z: 2.1,
  });
  assert.equal(tabletopHit(ray(1.51, 2), [host], visible, "mug"), null);
  assert.equal(tabletopHit(ray(1, 2), [host], visible, "crate"), null);
});
test("nearest visible surface wins at the true floor elevation", () => {
  const shelf = { ...host, id: "s", type: "shelf", parent: "b", f: 1 };
  const counter = { ...host, x: 1.425, type: "counter" };
  const r = ray(1 - 0.1 * (10 - 3.15 - 0.24 - 1.86), 2);
  r.direction.x = 0.1;
  assert.equal(tabletopHit(r, [counter, shelf], visible, "vase").lift, 1.86);
  assert.equal(
    tabletopHit(r, [counter, shelf], (p) => p !== shelf, "bowl").lift,
    0.97,
  );
});
test("crate stacks align at center, add accumulated height and allow small props", () => {
  const crate = { ...host, type: "crate", lift: 0.8 };
  const a = tabletopHit(ray(1.3, 2.1), [crate], visible, "crate");
  assert.deepEqual(a, { host: "h", x: 1, z: 2, lift: 1.6, u: 0, v: 0 });
  assert.equal(tabletopHit(ray(1, 2), [crate], visible, "mug").lift, 1.6);
});
