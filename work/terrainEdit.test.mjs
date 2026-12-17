import { test } from "node:test";
import assert from "node:assert/strict";
import {
  brushCells,
  sculpt,
  elevation,
  cells,
  blockedTiles,
  brushTargets,
  baseHeight,
  foundationTiles,
} from "./terrainEdit.js";
const origin = { x: 0, z: 0 };
test("Dig caps peaks at each pass and waits for another stroke before lowering a level brush", () => {
  const m = { heights: { "-1,-1": 8, "0,-1": 7, "-1,0": 3, "0,0": 1 } };
  const tiles = brushCells(origin, 2),
    blocked = blockedTiles(m, tiles, 2);
  assert.deepEqual(
    brushTargets(m, tiles, blocked, -3),
    [1.25, 1.25, 0.75, 0.25],
  );
  assert.equal(sculpt(m, origin, 2, -3), 2);
  assert.equal(sculpt(m, origin, 2, -10), 3);
  assert.deepEqual(
    brushTargets(m, tiles, blocked, -3),
    [-0.5, -0.5, -0.5, -0.5],
  );
  assert.equal(sculpt(m, origin, 2, -3), 4);
});
test("Dig protects unchanged cells during overlapping dabs and includes already seen tiles in the cap", () => {
  const m = { heights: { "0,-1": 8 } },
    seen = new Set();
  assert.equal(sculpt(m, origin, 2, -2, seen), 1);
  assert.equal(seen.size, 4);
  assert.equal(sculpt(m, { x: 1, z: 0 }, 2, -2, seen), 0);
  assert.equal(sculpt(m, { x: -0.5, z: -0.5 }, 1, -2, seen), 0);
  assert.deepEqual(m.heights, { "0,-1": 6 });
});
test("blocked highs and lows are excluded and unchanged in previews", () => {
  const m = { heights: { "-1,-1": 12, "0,-1": -12, "-1,0": -1, "0,0": -3 } };
  const tiles = brushCells(origin, 2),
    blocked = [1, 1, 0, 0];
  assert.deepEqual(brushTargets(m, tiles, blocked, -4), [3, -3, -0.75, -0.75]);
  assert.deepEqual(brushTargets(m, tiles, blocked, 2), [3, -3, 0.25, -0.25]);
  assert.deepEqual(brushTargets(m, tiles, blocked, 0), [3, -3, 0, 0]);
  assert.deepEqual(
    brushTargets(m, tiles, [1, 1, 1, 1], -1),
    [3, -3, -0.25, -0.75],
  );
});
test("45-degree foundations include edge slivers and wings but exclude old corners", () => {
  const b = {
    id: "house",
    x: 0,
    z: 0,
    w: 6,
    d: 2,
    floors: 1,
    diagonal: true,
    wings: [{ f: 0, dx: 4, dz: 0, w: 2, d: 2 }],
  };
  const m = { b: [b], p: [{ parent: b.id, x: 4.5, z: 0.5, type: "plant" }] };
  assert.equal(sculpt(m, { x: 4.5, z: 0.5 }, 1, 9), 1);
  assert.equal(baseHeight(m, b), 0);
  assert.equal(sculpt(m, { x: 3.5, z: 3.5 }, 1, 4), 1);
  assert.equal(baseHeight(m, b), 1);
  const support = foundationTiles(m, b);
  const ids = new Set(support.map((p) => [p.x, p.z].join()));
  assert.equal(ids.size, support.length);
  assert.ok(ids.has("-2.5,-2.5"));
  assert.ok(ids.has("0.5,-1.5"));
  assert.ok(!ids.has("2.5,-0.5"));
  assert.ok(!ids.has("3.5,3.5"));
  assert.ok(!ids.has("2.5,-2.5"));
});
test("foundations use the highest ground tile even below sea level, excluding upper wings", () => {
  const b = {
    id: "b",
    x: 0,
    z: 0,
    w: 2,
    d: 2,
    floors: 2,
    wings: [{ f: 1, dx: 1.5, dz: 0.5, w: 1, d: 1 }],
  };
  const m = { b: [b], p: [{ parent: "b", type: "bench", x: 0, z: 0.5 }] };
  assert.equal(baseHeight(m, b), 0);
  assert.deepEqual(foundationTiles(m, b), []);
  assert.equal(sculpt(m, origin, 2, -4), 4);
  assert.equal(baseHeight(m, b), -1);
  assert.deepEqual(foundationTiles(m, b), []);
  sculpt(m, origin, 1, -2);
  assert.deepEqual(foundationTiles(m, b), [{ x: 0.5, z: 0.5, y: -1.5 }]);
  sculpt(m, { x: 1.5, z: 0.5 }, 1, 8);
  assert.equal(baseHeight(m, b), -1);
  sculpt(m, origin, 1, 6);
  assert.equal(baseHeight(m, b), 0);
  assert.equal(foundationTiles(m, b).length, 3);
});
test("flatten and preview share protected tiles for negative and positive heights", () => {
  const m = {
    p: [{ type: "plant", x: 0.5, z: -0.5 }],
    heights: { "-1,-1": -2, "0,-1": 4, "0,0": 3 },
  };
  const tiles = brushCells(origin, 2);
  assert.deepEqual(blockedTiles(m, tiles, 2), new Uint8Array([0, 1, 0, 0]));
  assert.equal(sculpt(m, origin, 2, 0), 2);
  assert.deepEqual(m.heights, { "0,-1": 4 });
  assert.equal(sculpt(m, origin, 2, 0), 0);
  assert.deepEqual(blockedTiles(m, [], 0), new Uint8Array());
});
test("odd brushes center on a tile, even on a crossing, including negative coordinates", () => {
  assert.deepEqual(brushCells({ x: -0.04, z: -1 }, 1), [{ x: -0.5, z: -0.5 }]);
  assert.deepEqual(brushCells(origin, 2), [
    { x: -0.5, z: -0.5 },
    { x: 0.5, z: -0.5 },
    { x: -0.5, z: 0.5 },
    { x: 0.5, z: 0.5 },
  ]);
  assert.equal(brushCells(origin, 3).length, 9);
  assert.deepEqual(brushCells(origin, 0), []);
});
test("quarter steps, overlapping brush passes, persistence, saturation and sparse cleanup", () => {
  const m = {},
    seen = new Set();
  assert.equal(sculpt(m, origin, 2, 1, seen), 4);
  assert.equal(sculpt(m, { x: 1, z: 0 }, 2, 1, seen), 2);
  assert.equal(m.heights["-1,-1"], 1);
  assert.equal(elevation(m, -0.01, -0.1), 0.25);
  assert.equal(elevation(m, 2, -0.1), 0);
  assert.equal(sculpt(m, origin, 1, -30, new Set()), 1);
  assert.equal(sculpt(m, origin, 1, -1, new Set()), 0);
  assert.equal(elevation(m, 0.5, 0.5), -3);
  assert.equal(sculpt(m, origin, 1, 30, new Set()), 1);
  assert.equal(elevation(m, 0.5, 0.5), 3);
  assert.ok(
    cells(JSON.parse(JSON.stringify(m))).some(
      (p) => p.y === 3 && p.x === 0.5 && p.z === 0.5,
    ),
  );
  assert.equal(sculpt(m, origin, 1, -12, new Set()), 1);
  assert.equal(m.heights["0,0"], undefined);
  assert.equal(cells(m).length, 5);
});
test("sculpt under buildings, overhangs and water while protecting free props", () => {
  const m = {
    b: [
      {
        x: 1,
        z: 1,
        w: 2,
        d: 2,
        floors: 2,
        plans: [
          { dx: 0, dz: 0, w: 2, d: 2 },
          { dx: 1, dz: 0, w: 4, d: 2 },
        ],
        wings: [{ f: 1, dx: 3.5, dz: -0.5, w: 1, d: 1 }],
      },
    ],
    water: [{ x: -1.5, z: -1.5 }],
    p: [
      { type: "path", x: -1, z: 1 },
      { type: "bridge", x: 0.5, z: -1.5, r: 1, spanX: 3 },
      { type: "bench", x: 1.5, z: -1, r: 1 },
      { type: "plant", x: 2.5, z: -0.5 },
    ],
  };
  assert.equal(sculpt(m, origin, 11, -1, new Set()), 121 - 4 - 2 - 1);
  for (const [x, z] of [
    [-1, 1],
    [1, -2],
    [2, -1],
  ])
    assert.equal(elevation(m, x, z), 0);
  for (const [x, z] of [
    [0, 0],
    [-2, -2],
    [0, -3],
    [3, 1],
    [4, 0],
    [4, 1],
    [-3, -2],
    [1, -3],
    [2, -2],
  ])
    assert.equal(elevation(m, x, z), -0.25);
});
test("blocked and invalid edits leave the map intact", () => {
  const m = { p: [{ type: "plant", x: 0.5, z: 0.5 }] };
  assert.equal(sculpt(m, origin, 1, 1), 0);
  assert.equal(sculpt(m, origin, 3, 0.2), 0);
  assert.equal(sculpt(m, { x: NaN, z: 0 }, 3, 1), 0);
  assert.equal(m.heights, undefined);
  assert.deepEqual(cells(m), []);
});
