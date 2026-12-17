import assert from "node:assert/strict";
import test from "node:test";
import { furnish, sizes } from "./layout.js";

const types = [
  "cottage",
  "tower",
  "inn",
  "bakery",
  "shop",
  "bedroom",
  "kitchen",
  "lounge",
  "studio",
  "library",
];
const room = { id: 17, x: 10, z: -5, w: 6, d: 5, r: 0 };
function bounds(p) {
  return {
    x: p.x,
    z: p.z,
    u: sizes[p.type][p.r % 2] / 2,
    v: sizes[p.type][1 - (p.r % 2)] / 2,
  };
}
function overlaps(a, b) {
  return (
    Math.abs(a.x - b.x) < a.u + b.u - 1e-6 &&
    Math.abs(a.z - b.z) < a.v + b.v - 1e-6
  );
}

test("each chair faces a nearby surface, including around blocked approaches", () => {
  for (const type of types)
    for (let r = 0; r < 4; r++)
      for (let w = 2; w <= 12; w++)
        for (let d = 2; d <= 12; d++) {
          const blocks = [
            { x: 10, z: -5 - d / 2, u: 0.8, v: 1.05 },
            { x: 10 + w / 2, z: -5, u: 1.45, v: 0.75 },
          ];
          const items = furnish({ ...room, type, r, w, d }, 0, blocks);
          for (const single of ["desk", "plant", "rug"])
            assert.ok(items.filter((p) => p.type === single).length <= 1);
          const occupied = [...blocks];
          for (const p of items) {
            const b = bounds(p);
            assert.ok(Math.abs(p.x - room.x) + b.u <= w / 2 - 0.24 + 1e-6);
            assert.ok(Math.abs(p.z - room.z) + b.v <= d / 2 - 0.24 + 1e-6);
            if (p.type === "rug") {
              assert.ok(!blocks.some((o) => overlaps(o, b)));
              continue;
            }
            assert.ok(!occupied.some((o) => overlaps(o, b)));
            occupied.push(b);
            if (p.type !== "chair") continue;
            const x = p.x + [0, -1, 0, 1][p.r],
              z = p.z + [1, 0, -1, 0][p.r];
            assert.ok(
              items.some(
                (q) =>
                  ["desk", "table"].includes(q.type) &&
                  Math.hypot(q.x - x, q.z - z) < 0.16,
              ),
            );
          }
        }
});
test("minimum rooms stay usable, fully blocked ones stay empty", () => {
  for (const type of types) {
    const tiny = { ...room, w: 2, d: 2, type };
    assert.ok(furnish(tiny).length <= 1);
    assert.deepEqual(furnish(tiny, 0, [{ ...room, u: 1, v: 1 }]), []);
  }
});
test("desk shifts with chair to avoid a blocked seat", () => {
  const items = furnish({ ...room, type: "studio" }, 0, [
    { x: 10, z: -6, u: 0.6, v: 0.3 },
  ]);
  const desk = items.find((p) => p.type === "desk");
  const chair = items.find((p) => p.type === "chair");
  assert.ok(desk.x !== room.x);
  assert.equal(desk.x, chair.x);
});
