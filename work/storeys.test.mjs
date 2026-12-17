import test from "node:test";
import assert from "node:assert/strict";
import {
  floorAt,
  shared,
  resizeFloor,
  rotated,
  fits,
  perLevelDoors,
  setback,
  inside,
} from "./storeys.js";
import { access, relocate, conflict } from "./access.js";

const home = { id: "a", x: 3, z: -4, w: 8, d: 6, r: 0, floors: 2 };
const neighbor = { ...home, id: "b", x: 11 };
const footprint = ({ x, z, w, d }) => [x, z, w, d];
const area = (t) => t.w * t.d;
const collide = (a, b) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 &&
  Math.abs(a.z - b.z) < (a.d + b.d) / 2;

test("ground-floor and middle-floor edits leave the other storeys in place", () => {
  const b = { ...home, floors: 3 };
  const m = resizeFloor(b, 1, "x", "w", -1, 2);
  const g = resizeFloor(m, 0, "z", "d", 1, 2);
  assert.deepEqual(
    [0, 1, 2].map((f) => footprint(floorAt(g, f))),
    [
      [3, -3, 8, 8],
      [4, -4, 6, 6],
      [3, -4, 8, 6],
    ],
  );
  assert.deepEqual(footprint(floorAt(m, 0)), footprint(b));
  assert.equal(b.plans, undefined);
});

test("3 by 3 base with 2 by 2 upper floor makes an L-shaped roof and single-tile hatch", () => {
  let b = { ...home, w: 3, d: 3 };
  b = resizeFloor(resizeFloor(b, 1, "x", "w", 1, -10), 1, "z", "d", 1, -10);
  assert.ok(fits(b, []));
  assert.deepEqual(footprint(floorAt(b, 1)), [2.5, -4.5, 2, 2]);
  assert.deepEqual(setback(b, 1).map(area).sort(), [2, 3]);
  const a = access(b, 0);
  assert.equal(a.type, "ladder");
  assert.equal(a.len * a.wide, 1);
  assert.ok(!fits({ ...home, w: 1 }, []));
});

test("exposed strips cover only the lower floor minus the overlap at any angle", () => {
  for (const dx of [-4, -1, 0, 1, 3])
    for (const dz of [-2, 0, 3]) {
      let b = resizeFloor(
        resizeFloor(home, 1, "x", "w", 1, dx),
        1,
        "z",
        "d",
        1,
        dz,
      );
      for (let i = 0; i < 4; i++, b = rotated(b)) {
        const strips = setback(b, 1),
          base = floorAt(b, 0),
          upper = floorAt(b, 1);
        assert.equal(
          strips.reduce((sum, t) => sum + area(t), 0) + area(shared(b, 0)),
          area(base),
        );
        for (const [j, t] of strips.entries()) {
          assert.ok(!collide(t, upper));
          assert.ok(!strips.slice(j + 1).some((q) => collide(t, q)));
          for (const sx of [-1, 1])
            for (const sz of [-1, 1])
              assert.ok(
                inside(base, t.x + (sx * t.w) / 2, t.z + (sz * t.d) / 2),
              );
        }
      }
    }
});

test("rotating an offset floor preserves the stair anchor and local wall distances", () => {
  let b = resizeFloor({ ...home, d: 9 }, 1, "x", "w", -1, 2);
  assert.ok(relocate(b, 0, 5, -3, 0));
  for (let turn = 0; turn < 4; turn++) {
    const a = access(b, 0),
      c = rotated(b),
      next = access(c, 0);
    assert.equal(a.type, "stairs");
    assert.equal(next.x, b.x - (a.z - b.z));
    assert.equal(next.z, b.z + (a.x - b.x));
    assert.equal(next.r, (a.r + 1) % 4);
    b = c;
  }
  assert.deepEqual(footprint(floorAt(b, 1)), [4, -4, 6, 9]);
});

test("hatches and stair runs stay inside both footprints even after extreme drags", () => {
  for (const w of [2, 4, 6, 7])
    for (const d of [2, 5, 6]) {
      const b = resizeFloor(
        resizeFloor(home, 1, "x", "w", -1, 8 - w),
        1,
        "z",
        "d",
        1,
        d - 6,
      );
      for (let r = 0; r < 4; r++) {
        assert.ok(relocate(b, 0, 999, -999, r));
        const a = access(b, 0),
          bounds = a.rect(0, a.stair ? 3.42 : 1);
        assert.equal(a.type, w >= 6 && d >= 6 ? "stairs" : "ladder");
        for (const f of [0, 1])
          for (const sx of [-1, 1])
            for (const sz of [-1, 1]) {
              assert.ok(
                inside(
                  floorAt(b, f),
                  bounds.x + sx * bounds.u,
                  bounds.z + sz * bounds.v,
                  0.2,
                ),
              );
            }
      }
    }
});

test("a flight cannot start in an opening on the same landing", () => {
  const b = { ...home, floors: 3 };
  assert.ok(!conflict(b));
  const a = access(b, 0);
  assert.equal(relocate(b, 1, a.x, a.z, a.r), false);
  assert.ok(!conflict(b));
});

test("overlap checks use neighboring storeys and require room for a landing", () => {
  const b = resizeFloor(home, 1, "x", "w", 1, 1);
  assert.ok(fits(home, [neighbor]));
  assert.ok(!fits(b, [neighbor]));
  assert.ok(fits(b, [{ ...neighbor, floors: 1 }]));
  const offset = resizeFloor(
    resizeFloor(home, 1, "x", "w", 1, 3),
    1,
    "x",
    "w",
    -1,
    7,
  );
  assert.ok(!fits(offset, []));
});

test("only matching shared walls get doors and each level has its own offset", () => {
  const all = [home, neighbor],
    ds = perLevelDoors(all, {});
  assert.deepEqual(
    ds.map((o) => o.f),
    [0, 1],
  );
  const [a, b] = ds;
  assert.notEqual(a.key, b.key);
  const first = perLevelDoors(all, { [a.key]: a.min });
  assert.equal(first[1].z, b.z);
  const second = perLevelDoors(all, { [a.key]: a.min, [b.key]: 999 });
  assert.deepEqual(
    second.map((o) => o.z),
    [a.min, b.max],
  );
  const inset = resizeFloor(home, 1, "x", "w", 1, -1);
  assert.deepEqual(
    perLevelDoors([inset, neighbor], {}).map((o) => o.f),
    [0],
  );
});
