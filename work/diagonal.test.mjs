import test from "node:test";
import assert from "node:assert/strict";
import { Matrix4, Vector3 } from "three";
import { plotsOverlap, toLocal, toWorld, transformRows } from "./diagonal.js";

import { fits as diagonalFits } from "./footprint.js";
const house = {
  id: "h",
  x: -4,
  z: 8,
  w: 6,
  d: 2,
  r: 1,
  floors: 1,
  diagonal: true,
};
const other = (dx, dz) => ({
  id: "o",
  x: house.x + dx,
  z: house.z + dz,
  w: 2,
  d: 2,
  r: 0,
  floors: 1,
});
test("clockwise points and inverse picking respect an offset pivot", () => {
  const p = new Vector3(-2, 3, 8);
  const q = toWorld(house, p);
  assert.ok(
    q.distanceTo(new Vector3(-4 + Math.SQRT2, 3, 8 + Math.SQRT2)) < 1e-10,
  );
  assert.ok(toLocal(house, q).distanceTo(p) < 1e-10);
  assert.deepEqual(p.toArray(), [-2, 3, 8]);
  assert.deepEqual(toWorld(house, { x: -4, z: 8 }), { x: -4, z: 8 });
  assert.deepEqual(toLocal({}, p), p);
});

test("all rows in the building slice rotate together without changing local scale", () => {
  const rows = [-8, -4, -2].map((x) => ({
    mat: new Matrix4().makeScale(2, 1, 3).setPosition(x, 5, 8),
  }));
  const before = rows[0].mat.clone();
  transformRows(house, rows, 1);
  assert.deepEqual(rows[0].mat, before);
  for (let i = 1; i < rows.length; i++) {
    const p = new Vector3(1, 2, 3).applyMatrix4(rows[i].mat);
    const expected = toWorld(house, new Vector3(-4 + 2 * i, 7, 17));
    assert.ok(p.distanceTo(expected) < 1e-10);
  }
});

test("SAT rejects clipped corners and permits clear space inside the bounding box", () => {
  for (const [dx, dz, overlap] of [
    [2.5, 2.5, true],
    [3, -1, false],
    [0, 0, true],
    [5, 0, false],
  ]) {
    const b = other(dx, dz);
    assert.equal(plotsOverlap(house, b), overlap);
    assert.equal(diagonalFits(house, [b]), !overlap);
    assert.equal(diagonalFits(b, [house]), !overlap);
  }
  const touching = { ...other(-Math.SQRT2, Math.SQRT2), diagonal: true };
  assert.equal(plotsOverlap(house, touching), false);
  assert.equal(diagonalFits(house, [house]), true);
  assert.equal(diagonalFits({ ...house, w: 1 }, []), false);
});

test("offset upper floors and wings rotate about the base, preserving roof clearance", () => {
  const b = {
    ...house,
    floors: 2,
    plans: [null, { dx: 3, dz: 0, w: 6, d: 2 }],
  };
  const neighbor = other(4, 4);
  assert.ok(diagonalFits(b, [neighbor]));
  assert.equal(diagonalFits(b, [{ ...neighbor, type: "tower" }]), false);
  assert.equal(diagonalFits(b, [{ ...neighbor, floors: 2 }]), false);
  const wing = { ...house, wings: [{ f: 0, dx: 5, dz: 0, w: 4, d: 2 }] };
  assert.equal(diagonalFits(wing, [neighbor]), false);
});

test("vegetation follows the rotated footprint and paint keeps its local pivot", async () => {
  const { clearPlot } = await import("./plot.js");
  const former = { ...house, diagonal: false };
  const plants = [other(2, 2), other(2, 0)].map(({ x, z }) => ({
    type: "tree",
    x,
    z,
  }));
  const map = { b: [house], p: plants };
  clearPlot(map, { b: [former] });
  assert.deepEqual(map.p, [plants[1]]);
  const row = { mat: new Matrix4(), roofPaint: [{ x: 0.5, z: 0.5, color: 1 }] };
  transformRows(house, [row]);
  assert.equal(row.paintPivot, house);
  assert.equal(row.roofPaint[0].x, 0.5);
});
