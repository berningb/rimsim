import { test } from "node:test";
import assert from "node:assert/strict";
import { insertFloor } from "./insertFloor.js";
import { access, conflict } from "./access.js";
import { parts } from "./shape.js";
import { setback } from "./footprint.js";
import { furnish } from "./layout.js";
import { setCover, isDeck } from "./sectionCover.js";
const tower = () => ({
  id: "a",
  type: "tower",
  x: 0,
  z: 0,
  w: 5,
  d: 5,
  floors: 3,
  r: 0,
});
const map = (b) => ({ b: [b], p: [], mods: {}, offsets: {} });
test("insert copies only the selected shape, moves roof overrides and preserves furnishings", () => {
  const b = {
    ...tower(),
    plans: [
      { dx: 0, dz: 0, w: 5, d: 5 },
      { dx: -0.5, dz: 0, w: 4, d: 5 },
      { dx: -0.5, dz: 0, w: 4, d: 5 },
    ],
    wings: [{ f: 0, dx: -3, dz: 0, w: 1, d: 3 }],
    terraces: { 1: true },
    roofStyles: { 1: "flat" },
    windows: { "1:2:0:0": { deleted: true } },
    entries: [{ id: "entry", f: 1, x: 1.5, z: 0, side: 3 }],
  };
  const m = map(b);
  setCover(b, 1, setback(b, 1)[0], true, "flat");
  const before = structuredClone(b);
  const room = furnish(b, 1).map((p) => p.type);
  assert.ok(insertFloor(m, b, 0));
  assert.equal(m.b[0], b);
  assert.equal(b.floors, 4);
  assert.deepEqual(
    parts(b, 1).map(({ index, ...p }) => p),
    parts(before, 0).map(({ index, ...p }) => p),
  );
  assert.deepEqual(b.terraces, { 2: true });
  assert.equal(b.roofStyles[2], "flat");
  assert.ok(isDeck(b, 2, setback(b, 2)[0]));
  assert.ok(Object.keys(b.sectionCovers[2]).some((k) => k.startsWith("2:")));
  assert.ok(b.windows["2:2:0:0"].deleted);
  assert.equal(b.entries[0].f, 2);
  assert.deepEqual(
    furnish(b, 2).map((p) => p.type),
    room,
  );
});
test("shift promoted host ids, nested children, deleted decor and shared door overrides", () => {
  const b = tower(),
    m = map(b);
  m.p = [
    { id: "a:1:desk", parent: "a", type: "desk", x: 1, z: 1, r: 0, f: 1 },
    { id: "mug", host: "a:1:desk", parent: "a", type: "mug", f: 1 },
    { id: "other", parent: "ab", f: 1 },
  ];
  m.mods = { "a:1:desk": true, "a:2:bed": true, "ab:1:desk": true };
  m.offsets = { "a:z:x:floor1": 3, "bb:cc:x:floor1": 0, "a:z:x": 1 };
  m.hiddenDoors = { "a:z:z:floor2": true };
  assert.ok(insertFloor(m, b, 0));
  assert.equal(m.p[0].id, "a:2:desk");
  assert.equal(m.p[1].host, m.p[0].id);
  assert.deepEqual(
    m.p.map((p) => p.f),
    [2, 2, 1],
  );
  assert.deepEqual(m.mods, {
    "a:2:desk": true,
    "a:3:bed": true,
    "ab:1:desk": true,
  });
  assert.deepEqual(m.offsets, {
    "a:z:x:floor2": 3,
    "bb:cc:x:floor1": 0,
    "a:z:x": 1,
  });
  assert.deepEqual(m.hiddenDoors, { "a:z:z:floor3": true });
});
test("continuous ladder poses and separately positioned stairs persist", () => {
  for (const n of [3, 6, 8]) {
    const b = { ...tower(), w: n, d: n };
    if (n === 3)
      b.flights = { 0: { turn: 1, u: 0, v: 0 }, 1: { turn: 1, u: 0, v: 0 } };
    const saved = access(b, 1);
    assert.ok(insertFloor(map(b), b, 1));
    assert.equal(conflict(b), false);
    assert.deepEqual(access(b, 2).pose, saved.pose);
    if (n === 3) assert.deepEqual(access(b, 1).pose, saved.pose);
  }
});
test("reject invalid indices, height cap, collisions and full landings without partial edits", () => {
  for (const f of [-1, 3, 1.5, 0]) {
    const b = tower(),
      m = map(b);
    m.p.push({
      id: "rug",
      type: "table",
      parent: b.id,
      f: 0,
      r: 0,
      x: 0,
      z: 0,
      spanX: 6,
      spanZ: 6,
    });
    const before = structuredClone(m);
    assert.equal(insertFloor(m, b, f), false);
    assert.deepEqual(m, before);
  }
  const b = { ...tower(), floors: 6 },
    m = map(b);
  assert.equal(insertFloor(m, b, 1), false);
  b.floors = 3;
  m.b.push({ ...b, id: "z" });
  const before = structuredClone(m);
  assert.equal(insertFloor(m, b, 0), false);
  assert.deepEqual(m, before);
});
test("inserting at the bottom continues an existing moved ladder", () => {
  const b = { ...tower(), flights: { 0: { u: -1, v: -1, turn: 2 } } };
  const old = access(b, 0);
  assert.ok(insertFloor(map(b), b, 0));
  assert.deepEqual(access(b, 0).pose, old.pose);
  assert.deepEqual(access(b, 1).pose, old.pose);
});

import { removeFloor } from "./insertFloor.js";
test("a middle insertion and removal preserves upper paint, plans and children", () => {
  const b = {
    ...tower(),
    wallCells: { "1:0:0:0": 123 },
    wallFinishes: { "1:3:1:2": "brick" },
    floorCells: { "2:1:1": 345 },
    roofCells: { "3:1:1": 222 },
    cornerStyles: { "1:0:0": "round" },
    windows: { "2:1:0:added0": { between: true, fraction: 0.5 } },
    entries: [{ id: "door", f: 1, x: 0, z: 2.5 }],
  };
  const m = map(b);
  m.p = [
    { type: "desk", id: "a:1:desk", parent: b.id, f: 1, x: 0, z: 0 },
    { id: "p", host: "a:1:desk", f: 1, parent: b.id },
  ];
  const before = structuredClone(m);
  assert.ok(insertFloor(m, b, 0));
  assert.equal(b.wallCells["2:0:0:0"], 123);
  assert.equal(b.roofCells["4:1:1"], 222);
  m.p.push({ type: "plant", id: "gone", parent: b.id, f: 1, x: 0, z: 0 });
  assert.ok(removeFloor(m, b, 1));
  assert.deepEqual(m.p, before.p);
  for (const k of Object.keys(before.b[0]))
    assert.deepEqual(b[k], before.b[0][k], k);
  assert.equal(conflict(b), false);
});
test("remove ground reanchors retained floors without moving their tiles", () => {
  const b = {
    ...tower(),
    floors: 2,
    plans: [
      { dx: 0, dz: 0, w: 5, d: 5 },
      { dx: 0.5, dz: 0, w: 4, d: 5 },
    ],
    floorCells: { "1:1:1": 444 },
    entries: [{ id: "entry", f: 1, x: 1, z: 2.5 }],
  };
  const m = map(b);
  const before = parts(b, 1);
  assert.ok(removeFloor(m, b, 0));
  assert.deepEqual(parts(b, 0), before);
  assert.equal(b.floorCells["0:0.5:1"], 444);
  assert.equal(b.entries[0].x, 0.5);
  assert.equal(removeFloor(m, b, 0), false);
});
test("removing a connecting level cannot strand the upper floor", () => {
  const b = {
    ...tower(),
    plans: [
      { dx: 0, dz: 0, w: 5, d: 5 },
      { dx: 3, dz: 0, w: 5, d: 5 },
      { dx: 6, dz: 0, w: 5, d: 5 },
    ],
  };
  const m = map(b),
    before = structuredClone(m);
  assert.equal(removeFloor(m, b, 1), false);
  assert.deepEqual(m, before);
});
