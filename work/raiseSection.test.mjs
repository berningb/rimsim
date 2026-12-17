import { test } from "node:test";
import assert from "node:assert/strict";
import { raiseSection, roofSlice } from "./raiseSection.js";
import { setback, bounds } from "./footprint.js";
import { parts } from "./shape.js";
const base = {
  id: "a",
  type: "tower",
  r: 0,
  x: 0,
  z: 0,
  w: 6,
  d: 6,
  floors: 2,
  plans: [
    { w: 6, d: 6, dx: 0, dz: 0 },
    { w: 4, d: 4, dx: -1, dz: -1 },
  ],
};
test("raise only one strip of an L and lower it back", () => {
  const b = structuredClone(base);
  const strip = setback(b, 1)[0];
  const q = raiseSection(b, 1, strip, 1, [b]);
  assert.deepEqual(b, base);
  assert.deepEqual(parts(q, 0), parts(b, 0));
  assert.equal(bounds(q, 1).area, 28);
  assert.equal(setback(q, 1).length, 1);
  assert.deepEqual(parts(raiseSection(q, 1, strip, -1), 1), parts(b, 1));
});
test("merge full-width expansions, grow a taller room and lower both", () => {
  const b = { ...base, plans: [base.plans[0], { dx: 0, dz: -1, w: 6, d: 4 }] };
  const t = setback(b, 1)[0];
  const q = raiseSection(b, 1, t, 2);
  assert.equal(q.floors, 3);
  assert.equal(parts(q, 1).length, 1);
  assert.equal(bounds(q, 1).area, 36);
  assert.equal(bounds(q, 2).area, 12);
  const lowered = raiseSection(q, 2, t, -2);
  assert.equal(lowered.floors, 2);
  assert.deepEqual(parts(lowered, 1), parts(b, 1));
});
test("disallow stale patches, occupied space, unsupported levels and invalid drags", () => {
  const t = setback(base, 1)[0];
  assert.equal(raiseSection(base, 1, t, 1, [{ ...base, id: "other" }]), null);
  assert.equal(raiseSection(base, 1, { ...t, z: 100 }, 1), null);
  for (const n of [0, 1.3, 6, -2])
    assert.equal(raiseSection(base, 1, t, n), null);
  const q = raiseSection(base, 1, t, 1);
  assert.equal(raiseSection(q, 1, t, 1), null);
});

test("roof slices center on the pointer, snap and clamp without changing the source", () => {
  const [a, b] = setback(base, 1);
  assert.deepEqual(roofSlice(a, -10, 2, 2), { ...a, x: -2, w: 2 });
  assert.deepEqual(roofSlice(a, 10, 2, 2), { ...a, x: 2, w: 2 });
  assert.deepEqual(roofSlice(a, -0.8, 2, 3), { ...a, x: -0.5, w: 3 });
  assert.deepEqual(roofSlice(a, 0, 2, Infinity), a);
  assert.deepEqual(roofSlice(b, 2, -0.7, 0), { ...b, z: -0.5, d: 1 });
  assert.deepEqual(roofSlice(b, 2, -9, 2), { ...b, z: -2, d: 2 });
  assert.deepEqual(roofSlice(b, 2, 1, 99), b);
  assert.deepEqual([a, b], setback(base, 1));
});
test("partial roof patches can rise and return independently", () => {
  const [a] = setback(base, 1);
  const patch = roofSlice(a, -1, 2, 2);
  const raised = raiseSection(base, 1, patch, 1);
  assert.equal(bounds(raised, 1).area, 20);
  assert.deepEqual(parts(raised, 0), parts(base, 0));
  assert.deepEqual(
    parts(raiseSection(raised, 1, patch, -1), 1),
    parts(base, 1),
  );
  const inset = { x: -1, z: 1.5, w: 2, d: 1 };
  assert.equal(bounds(raiseSection(base, 1, inset, 1), 1).area, 18);
});
test("corner-only, detached, straddling and partly outside patches are rejected", () => {
  const [a] = setback(base, 1);
  for (const patch of [
    roofSlice(a, 2, 2, 2),
    roofSlice(a, 3, 2, 1),
    { x: -2, z: 2.5, w: 1, d: 1 },
    { x: 2, z: 1, w: 1, d: 2 },
    { x: -3, z: 2, w: 2, d: 2 },
  ])
    assert.equal(raiseSection(base, 1, patch, 1), null);
});
import { terraceExits, setCover, coverTiles, isDeck } from "./sectionCover.js";
const corner = { x: 3.5, z: 3.5, w: 3, d: 3 };
const house = () => ({
  ...base,
  w: 10,
  d: 10,
  plans: [
    { dx: 0, dz: 0, w: 10, d: 10 },
    { dx: -2, dz: -2, w: 4, d: 4 },
  ],
});
test("a supported corner across a terrace has its own entrance and lowers cleanly", () => {
  const b = house();
  b.terraces = { 1: true };
  const raised = raiseSection(b, 1, corner, 1);
  assert.ok(raised);
  assert.equal(bounds(raised, 1).area, 25);
  const exits = terraceExits(raised, 1);
  assert.equal(exits.length, 2);
  assert.ok(exits.some((e) => e.x >= 2 && e.z >= 2));
  assert.ok(exits.some((e) => e.x <= 0 && e.z <= 0));
  const lower = raiseSection(raised, 1, corner, -1);
  assert.deepEqual(parts(lower, 1), parts(b, 1));
  assert.equal(terraceExits(lower, 1).length, 1);
});
test("a painted terrace path survives a detached raise across two strips", () => {
  const b = house();
  setCover(b, 1, { x: 1.5, z: 1, w: 7, d: 2 }, true, "flat");
  const raised = raiseSection(b, 1, corner, 1);
  assert.ok(raised);
  assert.equal(terraceExits(raised, 1).length, 2);
  assert.ok(coverTiles(raised, 1).some((t) => isDeck(raised, 1, t)));
});
test("unsupported, undersized or unreachable separate rooms remain invalid", () => {
  const b = house();
  assert.equal(raiseSection(b, 1, corner, 1), null);
  setCover(b, 1, { x: 2.5, z: 1, w: 1, d: 2 }, true, "flat");
  assert.equal(raiseSection(b, 1, corner, 1), null);
  b.terraces = { 1: true };
  assert.equal(raiseSection(b, 1, { ...corner, w: 1 }, 1), null);
  assert.equal(raiseSection(b, 1, { ...corner, x: 4.5 }, 1), null);
});
