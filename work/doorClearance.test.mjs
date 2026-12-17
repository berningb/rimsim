import test from "node:test";
import assert from "node:assert/strict";
import { autoClear } from "./doorClearance.js";
import { perLevelDoors } from "./storeys.js";
import { access, overlaps } from "./access.js";
import { edges } from "./shape.js";

function scene(floors = 1) {
  const a = { id: "a", x: 0, z: 0, w: 8, d: 8, r: 0, floors };
  return { b: [a, { ...a, id: "b", x: 8 }], offsets: {}, p: [] };
}
function doors(m) {
  return autoClear(m, perLevelDoors(m.b, m.offsets));
}
test("unblocked centers and saved positions remain unchanged by clearance", () => {
  const m = scene(2);
  m.b[1].r = 2;
  const original = perLevelDoors(m.b);
  assert.deepEqual(
    doors(m).filter((o) => o.f === 0),
    original.slice(0, 1),
  );
  m.offsets[original[0].key] = 2.6;
  assert.equal(doors(m)[0].z, 2.6);
  m.hiddenDoors = { [original[0].key]: true };
  assert.equal(
    doors(m).some((o) => !o.f),
    false,
  );
});
test("stairs and landing openings on either side displace obstructed centers", () => {
  for (const side of [0, 1]) {
    const m = scene(2);
    m.b[1 - side].floors = 1;
    m.b[side].r = side ? 0 : 2;
    const a = access(m.b[side], 0);
    const [o] = doors(m);
    assert.ok(o && Math.abs(o.z) > 1);
    assert.equal(
      overlaps(a.rect(0, 3.42), { x: o.x, z: o.z, u: 1.05, v: 0.8 }),
      false,
    );
    m.b[1 - side].floors = 2;
    m.b[1 - side].r = m.b[side].r;
    const upper = doors(m).find((o) => o.f === 1);
    assert.ok(upper);
    assert.equal(
      overlaps(a.rect(0, a.len), { x: upper.x, z: upper.z, u: 1.05, v: 0.8 }),
      false,
    );
  }
});
test("manual furnishings in both rooms leave a clear passage, rugs are walkable", () => {
  const m = scene();
  m.p = [
    { parent: "a", f: 0, x: 3.5, z: 0, type: "shelf", r: 1 },
    { parent: "b", f: 0, x: 4.6, z: -1.55, type: "plant", r: 0 },
  ];
  const [o] = doors(m);
  assert.equal(o.z, 1.55);
  m.p = [{ ...m.p[0], type: "rug" }];
  assert.equal(doors(m)[0].z, 0);
});
test("no door is cut through a fully blocked span", () => {
  const m = scene();
  m.b[1].d = 2;
  m.p = [{ parent: "b", x: 4.5, z: 0, type: "desk", r: 1, f: 0 }];
  assert.deepEqual(doors(m), []);
});
test("wing contact creates a draggable opening in two matching wall edges", () => {
  const m = scene();
  m.b[1].x = 11;
  m.b[0].wings = [{ dx: 5.5, dz: -2, w: 3, d: 4, f: 0 }];
  const [o] = doors(m);
  assert.equal(o.x, 7);
  assert.equal(o.z, -2);
  m.offsets[o.key] = -100;
  const [shifted] = doors(m);
  assert.equal(shifted.z, -3.3);
  for (const b of m.b)
    assert.ok(
      edges(b, 0).some(
        (e) =>
          e.axis === "z" &&
          e.at === shifted.x &&
          shifted.z >= e.min + 0.7 &&
          shifted.z <= e.max - 0.7,
      ),
    );
  m.hiddenDoors = { [o.key]: true };
  assert.deepEqual(doors(m), []);
});
test("corner-limited spans and neighboring automatic doors do not collide", () => {
  const m = scene();
  m.b[1] = { ...m.b[1], d: 2, z: -1 };
  m.b.push({ ...m.b[1], id: "c", z: 1 });
  const ds = doors(m);
  for (const o of ds)
    for (const q of ds)
      if (o !== q) assert.ok(Math.hypot(o.x - q.x, o.z - q.z) >= 1.5 - 1e-7);
});

