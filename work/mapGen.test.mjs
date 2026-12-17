import test from "node:test";
import assert from "node:assert/strict";
import { generateMap } from "./mapGen.js";
import { elevation } from "./terrainEdit.js";
import { flowWater } from "./hydrology.js";
import { canSpawn } from "./wildlife.js";

for (const kind of ["Plains", "Highlands", "Beach", "River"]) {
  test(kind + " terrain repeats for a seed and varies between seeds", () => {
    const m = generateMap(kind, 0);
    assert.deepEqual(m, generateMap(kind, 0));
    assert.notDeepEqual(m.heights, generateMap(kind, 1).heights);
  });
  test(
    kind + " keeps a level clearing, stable water and dry spawn sites",
    () => {
      for (let seed of [216, ...Array.from({ length: 32 }, (_, i) => i - 2)]) {
        const m = generateMap(kind, seed);
        for (let x = -4; x < 4; x++)
          for (let z = -4; z < 4; z++) assert.equal(elevation(m, x, z), 0);
        const heights = Object.values(m.heights);
        assert.equal(m.size, 140);
        assert.ok(heights.length < 7000);
        assert.ok(m.p.length < 350);
        assert.ok(m.water.length <= 3200);
        assert.equal(m.creatures.length, 12);
        assert.ok(m.creatures.some((p) => Math.hypot(p.x, p.z) < 17));
        assert.ok(m.creatures.some((p) => Math.hypot(p.x, p.z) > 45));
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) {
            assert.ok(m.p.some((p) => sx * p.x > 45 && sz * p.z > 45));
          }
        for (const p of [...m.p, ...m.water, ...m.creatures, ...m.sand]) {
          assert.ok(Math.max(Math.abs(p.x), Math.abs(p.z)) < 70);
        }
        assert.ok(Math.max(...heights) >= (kind === "Highlands" ? 9 : 2));
        if (kind === "Beach" || kind === "River")
          assert.ok(m.water.length > 500);
        if (kind === "Beach") assert.ok(m.sand.length > 300);
        const water = structuredClone(m.water);
        flowWater(m);
        assert.deepEqual(m.water, water);
        for (const t of water) assert.ok(elevation(m, t.x, t.z) < 0);
        assert.ok(
          m.p.length >= 160 && m.p.filter((p) => p.type === "rock").length >= 4,
        );
        for (const t of m.p) {
          assert.ok(elevation(m, t.x, t.z) >= 0);
          assert.ok(Math.max(Math.abs(t.x), Math.abs(t.z)) > 4);
        }
        assert.deepEqual(
          new Set(m.creatures.map((c) => c.type)),
          new Set(["bird", "hare"]),
        );
        for (const c of m.creatures) {
          assert.ok(
            canSpawn(
              { ...m, creatures: m.creatures.filter((p) => p !== c) },
              c.x,
              c.z,
              c.type,
            ),
          );
        }
      }
    },
  );
}
for (const kind of ["Plains", "Highlands", "Beach", "River"]) {
  test(
    kind + " supports zero settings and maximum density at both size limits",
    () => {
      for (const size of [44, 200]) {
        const blank = generateMap(kind, 97, {
          size,
          trees: 0,
          rocks: 0,
          hills: 0,
          water: 0,
          animals: 0,
        });
        assert.equal(blank.size, size);
        assert.deepEqual(blank.heights, {});
        for (const key of ["water", "sand", "p", "creatures"])
          assert.deepEqual(blank[key], []);
        const options = {
          size,
          trees: 200,
          rocks: 200,
          hills: 200,
          water: 200,
          animals: 24,
        };
        const m = generateMap(kind, 97, options);
        assert.equal(m.creatures.length, 24);
        assert.ok(
          m.water.length >
            generateMap(kind, 97, { ...options, water: 75 }).water.length,
        );
        for (const p of [...m.water, ...m.sand, ...m.creatures, ...m.p])
          assert.ok(Math.max(Math.abs(p.x), Math.abs(p.z)) < size / 2);
        for (const c of m.creatures)
          assert.ok(
            canSpawn(
              { ...m, creatures: m.creatures.filter((p) => p !== c) },
              c.x,
              c.z,
              c.type,
            ),
          );
      }
    },
  );
  test(kind + " independent controls keep unaffected features stable", () => {
    const m = generateMap(kind, 31);
    const noTrees = generateMap(kind, 31, { trees: 0 });
    assert.deepEqual(
      noTrees.p,
      m.p.filter((p) => p.type === "rock"),
    );
    assert.deepEqual(
      generateMap(kind, 31, { rocks: 0 }).p,
      m.p.filter((p) => p.type !== "rock"),
    );
    assert.deepEqual(noTrees.heights, m.heights);
    assert.deepEqual(generateMap(kind, 31, { hills: 0 }).p, m.p);
    assert.deepEqual(
      generateMap(kind, 31, { animals: 3 }).creatures,
      m.creatures.slice(0, 3),
    );
    assert.ok(generateMap(kind, 31, { trees: 200 }).p.length > m.p.length);
    assert.ok(generateMap(kind, 31, { rocks: 200 }).p.length > m.p.length);
  });
}
