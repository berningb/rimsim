import test from "node:test";
import assert from "node:assert/strict";
import { setback, rotated } from "./footprint.js";
import {
  coverKey,
  coverTiles,
  coverStyle,
  isDeck,
  setCover,
  terraceRails,
  terraceExits,
} from "./sectionCover.js";
const room = () => ({
  id: "a",
  x: 0,
  z: 0,
  r: 0,
  w: 8,
  d: 6,
  floors: 2,
  plans: [
    { w: 8, d: 6, dx: 0, dz: 0 },
    { w: 6, d: 4, dx: -1, dz: -1 },
  ],
});
function size(runs) {
  return runs.reduce((n, e) => n + e.max - e.min, 0);
}
test("independent L strips rotate and translate with the building", () => {
  let b = room(),
    [a, c] = setback(b, 1);
  setCover(b, 1, a, true, "flat");
  setCover(b, 1, c, false, "gable");
  const id = coverKey(b, 1, a);
  for (let i = 0; i < 4; i++) {
    b = rotated({ ...b, x: b.x + 3, z: b.z - 7 });
    const strips = setback(b, 1),
      selected = strips.find((t) => coverKey(b, 1, t) === id);
    assert.ok(selected);
    assert.ok(isDeck(b, 1, selected));
    assert.equal(
      coverStyle(
        b,
        1,
        strips.find((t) => t !== selected),
      ),
      "gable",
    );
  }
});
test("rail borders roof but never cuts across adjoining terraces", () => {
  let b = room(),
    [south, east] = setback(b, 1);
  setCover(b, 1, east, true, "flat");
  assert.equal(size(terraceRails(b, 1)), 8);
  assert.equal(terraceExits(b, 1)[0].side, 3);
  setCover(b, 1, south, true, "flat");
  assert.equal(size(terraceRails(b, 1)), 18);
  assert.equal(terraceExits(b, 1).length, 1);
  setCover(b, 1, null, false, "gable");
  assert.deepEqual(terraceRails(b, 1), []);
  assert.deepEqual(terraceExits(b, 1), []);
  assert.equal(coverStyle(b, 1, east), "gable");
});
test("individual settings preserve legacy defaults", () => {
  const b = room(),
    [s, e] = setback(b, 1);
  b.terraces = { 1: true };
  b.roofStyles = { 1: "gable" };
  setCover(b, 1, s, false, "hip");
  assert.equal(isDeck(b, 1, e), true);
  assert.equal(coverStyle(b, 1, e), "gable");
  assert.equal(isDeck(b, 1, s), false);
  assert.equal(coverStyle(b, 1, s), "hip");
});
test("two wing terraces on the same wall remain independent", () => {
  const b = {
    id: "a",
    w: 8,
    d: 8,
    floors: 2,
    x: 0,
    z: 0,
    r: 0,
    wings: [-2, 2].map((dz) => ({ f: 0, dx: 5, dz, w: 2, d: 2 })),
  };
  const [a, c] = setback(b, 1);
  assert.notEqual(coverKey(b, 1, a), coverKey(b, 1, c));
  setCover(b, 1, a, true, "flat");
  assert.equal(terraceExits(b, 1).length, 1);
  assert.equal(size(terraceRails(b, 1)), 6);
  setCover(b, 1, c, true, "flat");
  assert.equal(terraceExits(b, 1).length, 2);
  const spin = rotated(b);
  assert.ok(setback(spin, 1).every((t) => isDeck(spin, 1, t)));
});

const deckArea = (b) =>
  coverTiles(b, 1).reduce(
    (sum, t) => sum + (isDeck(b, 1, t) ? t.w * t.d : 0),
    0,
  );
const patch = { x: -1, z: 1.5, w: 2, d: 1 };
test("partial deck adjoins the upper wall without painting the rest", () => {
  const b = room();
  setCover(b, 1, patch, true, "flat");
  const tiles = coverTiles(b, 1);
  assert.equal(deckArea(b), 2);
  assert.equal(
    tiles.reduce((s, t) => s + t.w * t.d, 0),
    24,
  );
  assert.equal(new Set(tiles.map((t) => coverKey(b, 1, t))).size, tiles.length);
  assert.equal(size(terraceRails(b, 1)), 4);
  assert.equal(terraceExits(b, 1).length, 1);
  assert.equal(coverStyle(b, 1, patch), "flat");
  assert.equal(coverStyle(b, 1, { ...patch, x: 2 }), "hip");
});
test("rotate and translate a saved subrectangle", () => {
  const b = room();
  setCover(b, 1, patch, true, "flat");
  const q = rotated({ ...JSON.parse(JSON.stringify(b)), x: 7, z: 2 });
  assert.equal(deckArea(q), 2);
  const t = coverTiles(q, 1).find((t) => isDeck(q, 1, t));
  assert.equal(coverKey(q, 1, t), coverKey(b, 1, patch));
  assert.equal(t.x, 5.5);
  assert.equal(t.z, 1);
});
test("repaint clips older strokes, resets and respects raised floor", () => {
  const b = room();
  setCover(b, 1, { ...patch, z: 2, d: 2 }, true, "flat");
  setCover(b, 1, { ...patch, x: 0 }, false, "gable");
  assert.equal(deckArea(b), 3);
  const expanded = {
    ...b,
    plans: [b.plans[0], { dx: -1, dz: -0.5, w: 6, d: 5 }],
  };
  assert.equal(deckArea(expanded), 2);
  assert.equal(
    coverTiles(expanded, 1).reduce((s, t) => s + t.w * t.d, 0),
    18,
  );
  setCover(b, 1, setback(b, 1)[0], false, "hip");
  assert.equal(deckArea(b), 0);
  assert.equal(coverTiles(b, 1).length, 2);
});
test("joining partial decks remove shared rails", () => {
  const b = room();
  setCover(b, 1, patch, true, "flat");
  setCover(b, 1, { ...patch, x: 1 }, true, "flat");
  assert.equal(size(terraceRails(b, 1)), 6);
  assert.equal(terraceExits(b, 1).length, 1);
});
