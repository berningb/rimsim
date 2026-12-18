import test from "node:test";
import assert from "node:assert/strict";
import { startPlayer } from "./player.js";
import { bodyHealth, land, recover, mobility } from "./health.js";
test("hard drops damage lower limbs and rest restores movement; regular jumps are safe", () => {
  const s = {},
    hp = bodyHealth(s);
  assert.equal(Object.keys(hp).length, 10);
  const run = (ledge, jump) => {
    const a = { x: 0.5, z: 0.5, base: 0, heading: 0, home: { sim: s } };
    const p = startPlayer(a, {
      m: { b: [], p: [] },
      objects: [],
      water: new Set(),
      clear: () => true,
      indoorHeight: (x) => (x < 1 ? 0 : -ledge),
    });
    let hits = 0;
    for (let i = 0; i < 120; i++) {
      const f = p.step(1 / 60, 1, 0, 0, jump && i === 0, []);
      if (land(s, f.impact)) hits++;
    }
    return hits;
  };
  assert.equal(run(0, true), 0);
  assert.equal(run(3, false), 1);
  assert.ok(hp.footL < 100 && hp.legR < 100);
  assert.equal(hp.head, 100);
  const slowdown = mobility(hp);
  assert.ok(slowdown < 1);
  recover(s);
  assert.ok(mobility(hp) > slowdown);
});
