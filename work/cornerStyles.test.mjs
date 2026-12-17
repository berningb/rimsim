import { test } from "node:test";
import assert from "node:assert/strict";
import { rotated } from "./footprint.js";
import { cornerStyle, cycleCorner } from "./cornerStyles.js";

const house = () => ({
  id: "a",
  type: "cottage",
  x: 1,
  z: 3.5,
  w: 6,
  d: 5,
  r: 0,
  floors: 3,
});
test("cycles just the chosen corner and clears stock overrides", () => {
  const b = house();
  for (const style of ["round", "chamfer", "square"]) {
    assert.equal(cycleCorner(b, 1, 4, 6), style);
    assert.equal(cornerStyle(b, 1, 4, 6), style);
    assert.equal(cornerStyle(b, 0, 4, 6), "square");
    assert.equal(cornerStyle(b, 1, -2, 6), "square");
  }
  assert.deepEqual(b, house());
});
test("mixed-parity turns, translation and save retain local corner identity", () => {
  let b = house(),
    dx = 3,
    dz = -2.5;
  cycleCorner(b, null, b.x + dx, b.z + dz);
  cycleCorner(b, 2, b.x + dx, b.z + dz);
  for (let i = 0; i < 4; i++) {
    b = rotated({ ...structuredClone(b), x: b.x + 2, z: b.z - 3 });
    [dx, dz] = [-dz, dx];
    assert.equal(cornerStyle(b, 0, b.x + dx, b.z + dz), "round");
    assert.equal(cornerStyle(b, 2, b.x + dx, b.z + dz), "chamfer");
    assert.equal(cornerStyle(b, 2, b.x - dx, b.z - dz), "square");
  }
});
