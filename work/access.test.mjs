import test from "node:test";
import assert from "node:assert/strict";
import { access, conflict, relocate, turnLadder } from "./access.js";
const tower = { id: "t", x: 0, z: 0, r: 0, w: 5, d: 5, floors: 4 };
const anchor = (b, f) => {
  const { x, z, r } = access(b, f);
  return [x, z, r];
};
test("a quarter-turn preserves every hatch and clearance at the edge of a stack", () => {
  const b = { ...tower, w: 4, d: 5, flights: { 0: { turn: 0, u: -1.22, v: 1.5 } } };
  const { x, z } = access(b);
  const box = { x, z, u: 0.58, v: 0.58 };
  for (let n = 1; n <= 4; n++) {
    assert.ok(turnLadder(b, 1));
    for (let f = 0; f < 3; f++) {
      assert.deepEqual(anchor(b, f), [x, z, n % 4]);
      assert.deepEqual(access(b, f).rect(-0.05, 1.45, 0.08), box);
    }
    assert.equal(conflict(b), false);
  }
});
test("a ladder turn leaves separate flights and stairs untouched", () => {
  const b = { ...tower, floors: 3, flights: {
    0: { turn: 0, u: -1, v: -1 }, 1: { turn: 2, u: -1, v: -1 },
  }};
  const other = anchor(b, 1);
  assert.ok(turnLadder(b, 0));
  assert.deepEqual(anchor(b, 0), [-1, -1, 1]);
  assert.deepEqual(anchor(b, 1), other);
  const stairs = { ...tower, w: 8, d: 8 };
  assert.equal(turnLadder(stairs, 0), false);
  assert.equal(stairs.flights, undefined);
});
test("tower hatches form a continuous shaft and any landing moves the entire stack", () => {
  const b = { ...tower, floors: 6 };
  for (let f = 1; f < 5; f++) assert.deepEqual(anchor(b, f), anchor(b, 0));
  assert.equal(conflict(b), false);
  assert.ok(relocate(b, 2, 0, 0, 1));
  for (let f = 0; f < 5; f++) assert.deepEqual(anchor(b, f), [0, 0, 1]);
  assert.equal(
    relocate(b, 1, 1, 1, 1, [{ x: 1, z: 1, u: 0.3, v: 0.3, f: 5 }]),
    false,
  );
  assert.deepEqual(anchor(b, 0), [0, 0, 1]);
});
test("legacy alternate ladders snap to the existing facing and retain one shared opening", () => {
  const b = {
    ...tower,
    floors: 3,
    flights: { 0: { turn: 0, u: -1, v: -1 }, 1: { turn: 2, u: -1, v: -1 } },
  };
  assert.equal(relocate(b, 1, -0.25, -1, 2), false);
  assert.ok(relocate(b, 1, -0.87, -0.94, 2));
  assert.deepEqual(anchor(b, 1), [-1, -1, 0]);
  assert.ok(relocate(b, 0, 0.5, 0.5, 3));
  assert.deepEqual(anchor(b, 1), [0.5, 0.5, 3]);
});
test("offset floors store each connection relative to its own overlap", () => {
  const b = {
    ...tower,
    floors: 3,
    plans: [0, 1, 2].map((dx) => ({ dx, dz: 0, w: 5, d: 5 })),
  };
  assert.ok(relocate(b, 0, 1, 0, 0));
  assert.ok(relocate(b, 1, 1, 0, 0));
  assert.deepEqual(anchor(b, 0), anchor(b, 1));
  assert.ok(relocate(b, 1, 1, 0.5, 1));
  assert.deepEqual(anchor(b, 0), anchor(b, 1));
});
