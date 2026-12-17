import { test } from "node:test";
import assert from "node:assert/strict";
import { snapshot, instantiate, commitCopy } from "./clipboard.js";
import { rotated } from "./storeys.js";

function setup() {
  let serial = 0;
  const uid = () => "copy" + ++serial;
  const b = {
    id: "b",
    type: "inn",
    x: 4,
    z: 7,
    w: 6,
    d: 8,
    r: 3,
    floors: 2,
    plans: [
      { dx: 0, dz: 0, w: 6, d: 8 },
      { dx: -1, dz: 0, w: 4, d: 8 },
    ],
    flights: { 0: { u: 1, v: 2, turn: 2 } },
    terraces: { 1: true },
    roofStyles: { 1: "flat" },
    crown: "gable",
  };
  const edited = {
    id: "b:0:seat",
    type: "chair",
    parent: "b",
    f: 0,
    x: 6,
    z: 6,
    r: 3,
    auto: false,
  };
  const deck = {
    id: "tree",
    type: "plant",
    parent: "b",
    f: 1,
    x: 6.5,
    z: 9,
    r: 0,
  };
  const m = {
    b: [b],
    p: [
      edited,
      deck,
      { id: "outside", type: "tree", x: 5, z: 5 },
      { id: "other", parent: "bb" },
    ],
    mods: { "b:0:seat": true, "b:1:bed": true, "bb:0:desk": true },
    offsets: { "b:bb:x": 4 },
  };
  return { uid, m, b };
}

test("copy transports edited furniture, terrace props and deletion flags only from its source", () => {
  const { uid, m, b } = setup();
  const original = structuredClone(m);
  const snap = snapshot(m, b);
  const v = instantiate(snap, uid);
  v.x = -4;
  v.z = 12;
  commitCopy(m, snap, v, uid);
  assert.deepEqual(m.b, [original.b[0], v]);
  assert.deepEqual(m.p.slice(0, 4), original.p);
  assert.deepEqual(m.p.slice(4), [
    { ...original.p[0], id: "copy2", parent: "copy1", x: -2, z: 11 },
    { ...original.p[1], id: "copy3", parent: "copy1", x: -1.5, z: 14 },
  ]);
  assert.deepEqual(m.mods, {
    ...original.mods,
    "copy1:0:seat": true,
    "copy1:1:bed": true,
  });
  assert.deepEqual(m.offsets, original.offsets);
});

test("a single clipboard can be reused after source edits, placement edits and deletion", () => {
  const { uid, m, b } = setup();
  const snap = snapshot(m, b);
  b.flights[0].turn = 1;
  m.mods["b:0:seat"] = false;
  m.p.length = m.b.length = 0;
  const first = instantiate(snap, uid);
  first.plans[1].dx = 10;
  first.terraces[1] = false;
  commitCopy(m, snap, first, uid);
  m.p[0].x = 100;
  const next = instantiate(snap, uid);
  commitCopy(m, snap, next, uid);
  assert.equal(next.flights[0].turn, 2);
  assert.equal(next.plans[1].dx, -1);
  assert.equal(next.terraces[1], true);
  assert.equal(m.p[2].x, 6);
  assert.equal(m.mods[next.id + ":0:seat"], true);
  assert.equal(new Set([...m.b, ...m.p].map((v) => v.id)).size, 6);
});

test("paste applies the same clockwise quarter turns to building and contents", () => {
  const { uid, m, b } = setup();
  const snap = snapshot(m, b);
  const copy = rotated(instantiate(snap, uid));
  copy.x = 15;
  copy.z = -4;
  commitCopy(m, snap, copy, uid);
  assert.deepEqual(
    m.p.slice(-2).map((p) => [p.x, p.z, p.r]),
    [
      [16, -2, 0],
      [13, -1.5, 1],
    ],
  );
  assert.deepEqual(copy.plans[1], { dx: -0, dz: -1, w: 8, d: 4 });
});

test("copying an automatic prop creates only a new manual prop at the destination", () => {
  const { uid, m } = setup();
  const before = structuredClone(m);
  const prop = { ...m.p[0], id: "b:1:desk", type: "desk", auto: true };
  const snap = snapshot(m, prop);
  const v = instantiate(snap, uid);
  Object.assign(v, { parent: "bb", f: 0, x: 20, z: -10 });
  commitCopy(m, snap, v, uid);
  assert.equal("auto" in v, false);
  assert.equal(prop.auto, true);
  assert.equal(v.id, "copy1");
  assert.deepEqual(m, { ...before, p: [...before.p, v] });
});

test("stairs and ladders cannot be copied independently", () => {
  const { m } = setup();
  assert.equal(snapshot(m, null), null);
  assert.equal(snapshot(m, { flight: true, parent: "b" }), null);
});
test("copies nested objects with their new host, independent of array order", () => {
  for (const building of [true, false]) {
    const { m, b, uid } = setup();
    const box = {
      id: "box",
      x: 4,
      z: 7,
      r: 0,
      parent: b.id,
      f: 0,
      type: "crate",
    };
    const top = { ...box, id: "top", host: "box", u: 0, v: 0, lift: 0.8 };
    const cup = {
      ...top,
      id: "cup",
      host: "top",
      type: "mug",
      lift: 1.6,
      u: 0.25,
      x: 4.25,
    };
    m.p.push(cup, top, box);
    const snap = snapshot(m, building ? b : box);
    const copy = instantiate(snap, uid);
    Object.assign(copy, { r: (copy.r + 1) % 4, x: 8, z: 9 });
    if (!building) Object.assign(copy, { parent: undefined, f: undefined });
    commitCopy(m, snap, copy, uid);
    const [c, t, h] = building ? m.p.slice(-3) : [...m.p.slice(-2), copy];
    assert.equal(c.host, t.id);
    assert.equal(t.host, h.id);
    assert.equal(c.parent, building ? copy.id : undefined);
    assert.equal(c.f, building ? 0 : undefined);
    assert.deepEqual([c.x, c.z, c.r, c.u, c.v], [8, 9.25, 1, 0.25, 0]);
  }
});
