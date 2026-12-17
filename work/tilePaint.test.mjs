import { test } from "node:test";
import assert from "node:assert/strict";
import {
  paintWallCell,
  wallCell,
  paintRoofCell,
  roofCells,
  paintBuilding,
  rebaseFinishes,
  setFinish,
  wallFinish,
} from "./tilePaint.js";
const run = { axis: "x", side: 0, at: 3, min: -3, max: 3 };
test("Painted cells remain on the same story through move, turn and resize", () => {
  const b = { x: 0, z: 0, r: 0 };
  paintWallCell(b, 0, run, -0.5, 123, false);
  setFinish(b, 0, run, -0.5, "Clay");
  paintRoofCell(b, 1, -0.5, 2.5, 321);
  const moved = { ...b, x: 1, z: 1, r: 1 },
    edge = { axis: "z", side: 1, at: -2, min: -2, max: 4 };
  assert.equal(wallCell(moved, 0, edge, 0.5), 123);
  assert.equal(wallCell(moved, 1, edge, 0.5), undefined);
  assert.deepEqual(roofCells(moved, 1), [{ x: -1.5, z: 0.5, color: 321 }]);
  const next = { ...moved, z: 1.5 };
  rebaseFinishes(moved, next);
  assert.equal(wallFinish(next, 0, edge, 0.5), "Clay");
  assert.deepEqual(roofCells(next, 1), roofCells(moved, 1));
});
test("Whole-wall paint stays on one side and bucket clears per-tile tints", () => {
  const b = { x: 0, z: 0, r: 0 };
  paintWallCell(b, 0, run, 1, 123, true);
  assert.equal(Object.keys(b.wallCells).length, 6);
  assert.equal(wallCell(b, 0, { ...run, at: -3, side: 2 }, 1), undefined);
  paintRoofCell(b, 1, 0.5, 0.5, 123);
  paintBuilding(b, 111);
  assert.equal(b.wallColor, 111);
  assert.equal(b.roofColor, 111);
  assert.equal(b.wallCells, undefined);
  assert.equal(b.roofCells, undefined);
});
