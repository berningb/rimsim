import { test } from "node:test";
import assert from "node:assert/strict";
import { roofArrowAction } from "./roofSelect.js";
import { bounds } from "./footprint.js";
import { coverTiles, isDeck, setCover, terraceAccess } from "./sectionCover.js";

const b = {
  id: "house",
  type: "tower",
  floors: 2,
  x: 0,
  z: 0,
  r: 0,
  w: 20,
  d: 20,
  plans: [
    { dx: 0, dz: 0, w: 20, d: 20 },
    { dx: -7.5, dz: -7.5, w: 5, d: 5 },
  ],
};
const t = { x: 8, z: 7.5, w: 4, d: 5 };
setCover(b, 1, t, true, "hip");

test("raising the opposite corner terrace adds only a narrow connecting walk", () => {
  const before = structuredClone(b);
  let added = 0;
  const q = roofArrowAction(b, { f: 1, t }, 1, [], () => added++);
  assert.ok(q);
  assert.equal(added, 1);
  assert.equal(bounds(q, 1).area, 45);
  const route = terraceAccess(q, 1);
  assert.ok(route.reachable);
  assert.equal(route.exits.length, 2);
  const area = coverTiles(q, 1)
    .filter((p) => isDeck(q, 1, p))
    .reduce((sum, p) => sum + p.w * p.d, 0);
  assert.equal(area, 46);
  assert.deepEqual(b, before);
});

test("an existing accessible terrace needs no new path", () => {
  const deck = { ...b };
  setCover(deck, 1, null, true, "hip");
  const q = roofArrowAction(deck, { f: 1, t }, 1, [], () => assert.fail());
  assert.ok(terraceAccess(q, 1).reachable);
});

test("a path cannot bypass occupied, unsupported or undersized space", () => {
  const blocker = { ...b, id: "other" };
  const raise = (t, all = []) =>
    roofArrowAction(b, { f: 1, t }, 1, all, () => assert.fail());
  assert.equal(raise(t, [blocker]), null);
  assert.equal(raise({ ...t, x: 9 }), null);
  assert.equal(raise({ ...t, w: 1, x: 9.5 }), null);
});

test("only the chosen top tiles become deck, including after moving the house", () => {
  const house = { ...b, floors: 1, plans: [b.plans[0]], sectionCovers: {} };
  const area = () =>
    coverTiles(house, 1)
      .filter((r) => isDeck(house, 1, r))
      .reduce((sum, r) => sum + r.w * r.d, 0);
  setCover(house, 1, t, true);
  assert.equal(area(), 20);
  house.x += 9;
  house.z -= 2;
  assert.equal(area(), 20);
  setCover(house, 1, { x: 16.5, z: 5.5, w: 1, d: 1 }, false);
  assert.equal(area(), 19);
  setCover(house, 1, { ...t, x: 17, z: 5.5 }, false);
  assert.equal(area(), 0);
});
