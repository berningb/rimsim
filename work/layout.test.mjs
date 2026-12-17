import test from "node:test";
import assert from "node:assert/strict";
import { valid, furnish, doors, sizes } from "./layout.js";

const home = {
  id: 1,
  x: 0,
  z: 0,
  w: 6,
  d: 8,
  r: 0,
  type: "cottage",
  floors: 2,
};
const neighbor = { ...home, id: 2, x: 6, z: 4 };

test("touch allowed, overlap rejected, can move in own bounds", () => {
  assert.ok(valid(neighbor, [home]));
  assert.ok(!valid({ ...neighbor, x: 5.99 }, [home]));
  assert.ok(valid({ ...home, x: 1 }, [home]));
  assert.ok(!valid({ ...home, w: 3 }, []));
});

test("door follows shared span, clamps after resize and survives reorder", () => {
  const rooms = [home, neighbor];
  const [d] = doors(rooms);
  assert.deepEqual([d.axis, d.x, d.z, d.min, d.max], ["z", 3, 2, 0.7, 3.3]);
  assert.equal(doors(rooms.toReversed(), { [d.key]: 1 })[0].z, 1);
  assert.equal(doors(rooms, { [d.key]: 8 })[0].z, 3.3);
  assert.equal(doors([home, { ...neighbor, z: 6 }], { [d.key]: 1 })[0].z, 2.7);
  assert.equal(doors([home, { ...neighbor, z: 7 }]).length, 0);
  assert.equal(doors([home, { ...neighbor, x: 7 }]).length, 0);
});

test("multiple adjacent rooms have independent openings", () => {
  const [a, b, c] = doors([home, neighbor, { ...neighbor, z: -4, id: 3 }]);
  assert.equal(a.z, 2);
  assert.equal(b.z, -2);
  assert.deepEqual([c.axis, c.x, c.z], ["x", 6, 0]);
});

test("furnish rotates and translates in world, preserves ids", () => {
  const props = furnish(home);
  assert.deepEqual(
    furnish({ ...home, w: home.d, d: home.w, r: 1, x: 10, z: -3 }),
    props.map((p) => ({ ...p, x: 10 - p.z, z: -3 + p.x, r: (p.r + 1) % 4 })),
  );
  assert.ok(props.some((p) => p.type === "sofa"));
  assert.ok(furnish(home, 1).some((p) => p.type === "bed"));
});

test("layouts scale with area, always interior and deterministic", () => {
  for (const type of [
    "cottage",
    "bakery",
    "inn",
    "shop",
    "studio",
    "tower",
    "bedroom",
    "kitchen",
    "lounge",
    "library",
  ]) {
    const small = furnish({ ...home, type, w: 4, d: 4 });
    assert.ok(
      small.length &&
        small.length < furnish({ ...home, type, w: 10, d: 10 }).length,
    );
    for (let w = 4; w <= 16; w++)
      for (let d = 4; d <= 16; d++) {
        const room = { ...home, type, w, d };
        const props = furnish(room);
        assert.deepEqual(props, furnish(room));
        assert.equal(new Set(props.map((p) => p.id)).size, props.length);
        for (const p of props) {
          assert.ok(
            Math.abs(p.x) + sizes[p.type][p.r % 2] / 2 <= w / 2 - 0.24 + 1e-6 &&
              Math.abs(p.z) + sizes[p.type][1 - (p.r % 2)] / 2 <=
                d / 2 - 0.24 + 1e-6,
          );
          assert.ok(Number.isInteger(p.r) && p.r >= 0 && p.r < 4);
        }
      }
  }
});

test("long rooms keep furniture backs against the wall at every rotation", () => {
  for (let r = 0; r < 4; r++)
    for (let [type, item] of [
      ["studio", "desk"],
      ["bedroom", "bed"],
      ["lounge", "sofa"],
    ]) {
      const room = { ...home, w: 12, d: 12, r, type };
      const p = furnish(room).find((q) => q.type === item);
      const dist = 6 - [-p.z, p.x, p.z, -p.x][r] - sizes[item][1] / 2;
      assert.ok(Math.abs(dist - 0.24) < 1e-6);
    }
});
test("a door on the back wall displaces the bed sideways", () => {
  let bed = furnish({ ...home, type: "bedroom", w: 9 }, 0, [
    { x: 0, z: -4, u: 0.8, v: 1.05 },
  ]).find((p) => p.type === "bed");
  assert.ok(Math.abs(bed.x) >= 1.575);
});
