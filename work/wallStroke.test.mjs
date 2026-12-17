import test from "node:test";
import assert from "node:assert/strict";
import { wallStroke } from "./wallStroke.js";

test("clicks snap to a single grid segment in the chosen orientation", () => {
  const p = { x: -1.2, z: 3.9 };
  assert.deepEqual(wallStroke(p, p, 2), [{ x: -1.5, z: 4, r: 0 }]);
  assert.deepEqual(wallStroke(p, p, 3), [{ x: -1, z: 3.5, r: 1 }]);
});
test("dominant axis wins and exact grid endpoints are symmetric", () => {
  const a = { x: -1, z: 2 },
    b = { x: 2, z: 2.1 };
  const row = [-0.5, 0.5, 1.5].map((x) => ({ x, z: 2, r: 0 }));
  assert.deepEqual(wallStroke(a, b, 1), row);
  assert.deepEqual(wallStroke(b, a, 1), row.reverse());
});
test("vertical strokes lock to the starting grid line and include both cells", () => {
  const a = { x: 1.6, z: 1.1 },
    b = { x: 1.3, z: -0.2 };
  assert.deepEqual(
    wallStroke(a, b, 0),
    [1.5, 0.5, -0.5].map((z) => ({ x: 2, z, r: 1 })),
  );
});
