import test from "node:test";
import assert from "node:assert/strict";
import { autoStove } from "./autoStove.js";
import { furnish } from "./layout.js";
import { access } from "./access.js";
import { floorAt } from "./storeys.js";
import { contains } from "./shape.js";
for (const [type, w, d, floors] of [
  ["cottage", 6, 5, 1],
  ["inn", 8, 6, 2],
  ["bakery", 6, 5, 1],
  ["shop", 6, 5, 2],
  ["tower", 4, 4, 3],
  ["studio", 5, 5, 1],
]) {
  test(type + " finds a stove without changing the automatic layout", () => {
    for (let r = 0; r < 4; r++) {
      const b = {
        id: "b",
        x: 0,
        z: 0,
        r,
        type,
        w: r % 2 ? d : w,
        d: r % 2 ? w : d,
        floors,
        smoke: "Light",
      };
      const blocked = (f) => {
        const out = f
          ? []
          : [
              {
                x: ([0, -1, 0, 1][r] * d) / 2,
                z: ([1, 0, -1, 0][r] * d) / 2,
                u: r % 2 ? 1.05 : 0.8,
                v: r % 2 ? 0.8 : 1.05,
              },
            ];
        for (let i = Math.max(0, f - 1); i <= Math.min(f, floors - 2); i++) {
          const a = access(b, i);
          out.push(
            a.rect(
              a.stair ? -0.85 : -0.05,
              i === f ? (a.stair ? 3.93 : 1.45) : a.len + 0.12,
              0.08,
            ),
          );
        }
        return out;
      };
      const items = Array.from({ length: floors }, (_, f) =>
        furnish(floorAt(b, f), f, blocked(f)).map((p) => ({
          ...p,
          parent: b.id,
          f,
        })),
      ).flat();
      const before = structuredClone(items);
      const stove = autoStove(b, items, blocked);
      assert.ok(stove, JSON.stringify({ b, items }));
      assert.equal(stove.id, "b:woodstove");
      assert.equal(stove.smoke, "Light");
      assert.equal(stove.auto, true);
      assert.deepEqual(items, before);
      assert.ok(contains(b, stove.f, stove.x, stove.z, 0.48));
      assert.equal(
        autoStove(b, [...items, { ...stove, auto: false }], blocked),
        null,
      );
    }
  });
}
test("a blocked lower floor falls back to an upper floor, a fully blocked house gets no stove", () => {
  const b = { id: "b", type: "tower", x: 0, z: 0, w: 4, d: 4, floors: 2, r: 0 };
  const block = [{ x: 0, z: 0, u: 4, v: 4 }];
  assert.equal(autoStove(b, [], (f) => (f ? [] : block)).f, 1);
  assert.equal(
    autoStove(b, [], () => block),
    null,
  );
});
