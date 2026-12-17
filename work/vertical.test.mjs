import test from "node:test";
import assert from "node:assert/strict";
import { access } from "./access.js";
import { interactions } from "./interact.js";
import { startPlayer } from "./player.js";
import { toWorld } from "./diagonal.js";
function setup(w, r = 0, diagonal = false, items = []) {
  const b = {
      id: "c",
      type: "cottage",
      x: 0,
      z: 0,
      w,
      d: w,
      r,
      diagonal,
      floors: w < 6 ? 3 : 2,
    },
    m = { b: [b], p: [] };
  const q = access(b),
    [x, z] = q.point(q.left + q.wide / 2, q.back + (q.stair ? 3.48 : 0.6));
  const a = { ...toWorld(b, { x, z }), base: 0.24, heading: 0 };
  const actions = interactions(m, [], items, new Map(), () => 0, false);
  const p = startPlayer(a, {
    m,
    objects: [],
    water: new Set(),
    clear: () => false,
    ...actions.physics,
  });
  function run(n, forward = 0) {
    for (let i = 0; i < n; i++)
      p.step(
        1 / 60,
        0,
        forward,
        (-r * Math.PI) / 2 - (diagonal ? Math.PI / 4 : 0),
        false,
        [],
      );
  }
  return { actions, a, run };
}
for (let r = 0; r < 4; r++)
  for (let diag of [true, false])
    test("stairs " + r + " diagonal " + diag, () => {
      const { a, actions, run } = setup(6, r, diag);
      run(1, 1);
      run(95);
      assert.equal(actions.nav.floor, 1);
      assert.ok(Math.abs(a.base - 3.39) < 0.01);
      run(14, -1);
      run(95);
      assert.equal(actions.nav.floor, 0);
      assert.ok(Math.abs(a.base - 0.24) < 0.01);
    });
test("stacked ladder", () => {
  const { a, actions, run } = setup(4);
  for (const f of [1, 2, 1, 0]) {
    assert.equal(actions.use(a, f < actions.nav.floor), true);
    run(125);
    assert.equal(actions.nav.floor, f);
  }
});
test("seat and stand", () => {
  const { a, actions, run } = setup(6, 0, false, [
    { id: "seat", x: -1, z: 1.9, type: "chair", r: 0, parent: "c", f: 0 },
  ]);
  assert.equal(actions.nearby(a).type, "chair");
  actions.use(a);
  run(20);
  assert.equal(a.base, 0.74);
  actions.use(a);
  run(20);
  assert.equal(a.base, 0.24);
});
