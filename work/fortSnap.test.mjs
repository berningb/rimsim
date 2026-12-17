import { test } from "node:test";
import assert from "node:assert/strict";
import { fortStroke, snapPanel, refitPanels } from "./fortSnap.js";
import { wallStroke } from "./wallStroke.js";
const tower = { type: "forttower", x: 0, z: 0, w: 4, d: 4, floors: 2 };
const pt = (x, z = 0) => ({ x, z });
const run = (x, z = 0, r = 0) => ({ x, z, r });
test("free strokes stay unchanged away from fortifications", () => {
  const a = pt(-3, 9),
    b = pt(8, 11);
  assert.deepEqual(fortStroke([tower], a, b, 1), wallStroke(a, b, 1));
  assert.deepEqual(
    fortStroke([{ ...tower, type: "inn" }], pt(0), pt(3), 1),
    wallStroke(pt(0), pt(3), 1),
  );
});
test("close a one-panel gap at both ends and respect drag order", () => {
  const towers = [tower, { ...tower, x: 9, type: "bastion" }];
  const row = [2.5, 3.5, 4.5, 5.5, 6.5].map((x) => run(x));
  assert.deepEqual(fortStroke(towers, pt(3.1), pt(5.8), 0), row);
  assert.deepEqual(fortStroke(towers, pt(5.8), pt(3.1), 0), row.reverse());
});
test("trim crossings and use the exposed face of a recessed floor", () => {
  const b = { ...tower, wings: [{ f: 0, dx: 3, dz: -1, w: 2, d: 2 }] };
  assert.deepEqual(
    fortStroke([b], pt(-4, -1), pt(5, -1), 0),
    [-3.5, -2.5, 4.5].map((x) => run(x, -1)),
  );
  assert.deepEqual(
    fortStroke([b], pt(1.9, 1), pt(5, 1), 0),
    [2.5, 3.5, 4.5].map((x) => run(x, 1)),
  );
  assert.deepEqual(
    fortStroke([b], pt(3, 0), pt(3, 3), 1),
    [0.5, 1.5, 2.5].map((z) => run(3, z, 1)),
  );
});
test("click and move target the same face, reject deep interior", () => {
  const p = run(1.5, 0, 2);
  assert.equal(snapPanel([tower], p), true);
  assert.deepEqual(p, run(2.5, 0, 2));
  assert.deepEqual(fortStroke([tower], pt(1.8), pt(1.8), 2), [run(2.5)]);
  assert.equal(snapPanel([tower], run(0.5)), false);
});
test("resizing restores contact without disturbing other decorations", () => {
  const post = { ...run(2.5), id: "a", type: "braced" },
    tree = { type: "tree", ...pt(0) };
  const smaller = { ...tower, w: 2 };
  const out = refitPanels(tower, smaller, [tree, post], () => "new");
  assert.deepEqual(out, [tree, post, { ...post, x: 1.5, id: "new" }]);
  assert.deepEqual(
    refitPanels(smaller, tower, out, () => "new"),
    [tree, post],
  );
});
