import test from "node:test";
import assert from "node:assert/strict";
import { snapshotGroup, pasteGroup } from "./groupCopy.js";
const house = (id, x) => ({
  id,
  x,
  z: 0,
  type: "tower",
  floors: 2,
  w: 4,
  d: 4,
  r: 0,
});
const a = house("a", 0),
  b = house("b", 4);
const table = {
  id: "a:1:table",
  parent: "a",
  f: 1,
  x: 0,
  z: 0.5,
  r: 0,
  type: "table",
};
const cup = {
  id: "c",
  parent: "a",
  host: table.id,
  f: 1,
  x: 0.2,
  z: 0.5,
  r: 0,
  type: "mug",
  u: 0.2,
  v: 0,
  spin: 0,
  lift: 0.8,
  rise: 0.8,
};
const map = () =>
  structuredClone({
    b: [a, b],
    p: [table, cup],
    mods: { "a:1:table": true },
    offsets: { "a:b:z": 0.2, "b:c:x": 3 },
    hiddenDoors: { "a:b:z:floor1": true },
  });
const ids = () => {
  let i = 0;
  return () => "id" + ++i;
};
test("drag a mixed selection over its own old plot, retaining IDs and attachments", () => {
  const m = map();
  m.b[0].entries = [{ id: "door", f: 1, x: 1, z: 2 }];
  m.p.push(
    { id: "fence", type: "stake", x: -2.5, z: 0 },
    { id: "road", type: "path", x: 1, z: 1 },
  );
  const g = snapshotGroup(m, [...m.b, ...m.p]);
  const before = structuredClone(m);
  const target = { x: g.x + 1, z: g.z + 1 };
  assert.equal(pasteGroup(m, g, target, ids(), undefined, true), null);
  assert.deepEqual(m, before);
  assert.deepEqual(pasteGroup(m, g, target, null, undefined, true, true), [
    "a",
    "b",
    "fence",
    "road",
  ]);
  assert.equal(m.b[0].entries[0].id, "door");
  assert.equal(m.p[1].host, table.id);
  assert.equal(m.offsets["a:b:z"], 1.2);
  assert.deepEqual(
    [...m.b, ...m.p].map((v) => [v.id, v.x, v.z]),
    [...before.b, ...before.p].map((v) => [v.id, v.x + 1, v.z + 1]),
  );
});
test("blocked move leaves every original in place", () => {
  const m = map();
  const g = snapshotGroup(m, [a]);
  const before = structuredClone(m);
  assert.equal(
    pasteGroup(m, g, { x: g.x + 1, z: g.z }, ids(), undefined, true, true),
    null,
  );
  assert.deepEqual(m, before);
});
test("copies only roots, rekeys stacked contents and shared wall edits", () => {
  const m = map();
  m.b[0].entries = [{ id: "door", f: 1, x: 1, z: 2 }];
  const g = snapshotGroup(m, [cup, b, m.b[0], table, b, { flight: true }]);
  assert.equal(g.snaps.length, 2);
  const result = pasteGroup(m, g, { x: 12, z: 10 }, ids());
  assert.deepEqual(result, ["id1", "id2"]);
  const [q, p] = m.b.slice(2);
  assert.deepEqual([q.x, q.z, p.x, p.z], [14, 10, 10, 10]);
  assert.notEqual(p.entries[0].id, "door");
  assert.equal(m.p.length, 4);
  assert.equal(m.p[3].host, m.p[2].id);
  assert.equal(m.p[2].parent, p.id);
  assert.equal(m.mods[p.id + ":1:table"], true);
  assert.equal(m.offsets["id1:id2:z"], 10.2);
  assert.equal(m.hiddenDoors["id1:id2:z:floor1"], true);
  assert.equal(Object.keys(m.offsets).length, 3);
});
test("occupied destination moves the entire selection to the nearest free plot", () => {
  const m = map();
  const g = snapshotGroup(m, m.b);
  const uid = ids();
  for (let i = 0; i < 2; i++) {
    const newIds = pasteGroup(m, g, g, uid);
    assert.equal(newIds.length, 2);
    const [p, q] = m.b.slice(-2);
    assert.equal(q.x - p.x, 4);
    assert.equal(q.z, p.z);
    assert.equal(Math.hypot(p.x, p.z), 4);
  }
});
test("prop-only groups transfer between floors and loose children detach", () => {
  const m = map();
  const g = snapshotGroup(m, [cup, table]);
  assert.equal(g.snaps.length, 1);
  const uid = ids();
  pasteGroup(m, g, { x: 4, z: 0.5, parent: "b", f: 0 }, uid);
  assert.equal(m.p[2].parent, "b");
  assert.equal(m.p[3].f, 0);
  assert.equal(m.p[3].host, m.p[2].id);
  pasteGroup(m, snapshotGroup(m, [cup]), { x: 10, z: 10 }, uid);
  assert.equal(m.p.at(-1).host, undefined);
  assert.equal(m.p.at(-1).lift, undefined);
});
test("atomic rejection on blocked mixed groups and invalid destination", () => {
  const m = map();
  const before = structuredClone(m);
  const g = snapshotGroup(m, [
    a,
    { type: "lily", id: "l", x: 8.5, z: 0.5, r: 0 },
  ]);
  assert.equal(
    pasteGroup(m, g, { x: 10, z: 0 }, ids(), () => false),
    null,
  );
  assert.equal(
    pasteGroup(
      m,
      snapshotGroup(m, [table]),
      { x: 0, z: 0, parent: "missing" },
      ids(),
    ),
    null,
  );
  assert.deepEqual(m, before);
  assert.equal(
    snapshotGroup(m, [{ flight: true }, { window: true }, { door: true }]),
    null,
  );
});
