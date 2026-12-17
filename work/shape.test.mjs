import test from "node:test";
import assert from "node:assert/strict";
import { parts, edges, contains, pull } from "./shape.js";

const room = { id: "home", x: 0, z: 0, w: 6, d: 6, r: 0, floors: 2 };
const side = (b, s, at, f = 0) =>
  edges(b, f).find((e) => e.side === s && e.at === at);
const area = (b, f = 0) => parts(b, f).reduce((a, p) => a + p.w * p.d, 0);
const perimeter = (b, f = 0) =>
  edges(b, f).reduce((a, p) => a + p.max - p.min, 0);

test("partial pulls on every side add the requested area and omit internal seams", () => {
  for (let i = 0; i < 4; i++) {
    const sign = i === 0 || i === 3 ? 1 : -1;
    const b = pull(room, 0, side(room, i, sign * 3), -3, 0, 2);
    assert.equal(area(b), 42);
    assert.equal(area(b, 1), 36);
    assert.equal(perimeter(b), 28);
    assert.equal(edges(b, 0).length, 6);
    assert.ok(side(b, i, sign * 5));
    const c = pull(b, 0, side(b, i, sign * 5), 0, -3, -2);
    assert.deepEqual(parts(c, 0), parts(room, 0));
  }
});

test("seam-spanning pads are inside but pads crossing a concavity are not", () => {
  const b = pull(room, 0, side(room, 0, 3), -3, 0, 2);
  assert.equal(contains(b, 0, -1, 3, 0.4), true);
  assert.equal(contains(b, 0, 0, 3, 0.4), false);
  assert.equal(contains(b, 0, 0, 3), true);
  assert.equal(contains(b, 0, 1, 4), false);
});

test("fill a setback to restore one rectangular floor", () => {
  const b = pull(room, 0, side(room, 0, 3), -3, 0, -2);
  assert.equal(area(b), 30);
  assert.equal(perimeter(b), 24);
  const c = pull(b, 0, side(b, 0, 1), -3, 0, 2);
  assert.deepEqual(parts(c, 0), parts(room, 0));
  assert.equal(c.wings.length, 0);
});

test("moving ground anchor preserves other floors and their extensions", () => {
  const b = pull(room, 1, side(room, 0, 3, 1), 1, 3, 2);
  const c = pull(b, 0, side(b, 1, -3), -3, 3, -2);
  assert.equal(c.x, 1);
  assert.equal(c.w, 4);
  assert.deepEqual(parts(c, 1), parts(b, 1));
  assert.equal(room.wings, undefined);
});

test("reject disconnect, insufficient core or floor overlap, oversized and stale pulls", () => {
  assert.equal(pull(room, 0, side(room, 0, 3), -1, 1, -6), null);
  assert.equal(pull(room, 0, side(room, 0, 3), -3, 3, -5), null);
  assert.equal(pull(room, 0, side(room, 0, 3), -3, 3, 27), null);
  const compact = {
    ...room,
    plans: [
      { dx: 0, dz: 0, w: 6, d: 6 },
      { dx: 0, dz: 2, w: 2, d: 2 },
    ],
  };
  assert.equal(pull(compact, 0, side(compact, 0, 3), -3, 3, -1), null);
  const b = pull(room, 0, side(room, 0, 3), -3, 3, 1);
  assert.equal(pull(b, 0, side(room, 0, 3), -3, 3, -1), null);
});

test("half-positioned buildings retain their floor grid through repeated pulls", () => {
  const home = { ...room, x: 1.5, z: -1.5, w: 6, d: 5 };
  const b = pull(home, 0, side(home, 0, 1), -1.5, 0.5, 2);
  const c = pull(b, 0, side(b, 0, 3), -1.5, 0.5, 1);
  assert.equal(area(c), 36);
  assert.equal(contains(c, 0, -1, 3.5), true);
  const d = pull(c, 0, side(c, 0, 4), -1.5, 0.5, -3);
  assert.deepEqual(parts(d, 0), parts(home, 0));
});
test("4×4 lower window trims keep the upstairs room and a valid ladder landing", async () => {
  const { fits } = await import("./footprint.js");
  const { access, conflict } = await import("./access.js");
  const b = { ...room, w: 4, d: 4, type: "cottage" };
  for (const edge of edges(b, 0)) {
    for (let from = -2; from < 2; from++)
      for (let to = from + 1; to <= 2; to++)
        for (const depth of [1, 2]) {
          const trimmed = pull(b, 0, edge, from, to, -depth);
          assert.ok(trimmed && fits(trimmed, [b]) && !conflict(trimmed));
          assert.equal(area(trimmed), 16 - depth * (to - from));
          assert.deepEqual(parts(trimmed, 1), parts(b, 1));
          const ladder = access(trimmed, 0);
          assert.equal(ladder.type, "ladder");
          for (const f of [0, 1])
            assert.ok(contains(trimmed, f, ladder.x, ladder.z, 0.5));
        }
  }
});
