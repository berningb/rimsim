import test from "node:test";
import assert from "node:assert/strict";
import { startPlayer } from "./player.js";
function create({
  p = [],
  water = [],
  heights = {},
  objects = [],
  b = [],
  ...hooks
} = {}) {
  const actor = { x: 0.5, z: 0.5, base: 0, heading: 0 };
  const env = {
    m: { p, b, heights },
    ...hooks,
    water: new Set(water),
    objects,
    clear: () => true,
  };
  return startPlayer(actor, env);
}
test("WASD is camera relative and diagonal speed is normalized", () => {
  for (const yaw of [0, Math.PI * 0.5, Math.PI]) {
    const p = create();
    let frame;
    for (let i = 0; i < 60; i++) frame = p.step(1 / 60, 0, 1, yaw, false, []);
    assert.ok(Math.abs(frame.speed - 2.85) < 0.01);
    assert.ok(Math.abs(frame.x - 0.5 + 2.735 * Math.sin(yaw)) < 0.04);
    assert.ok(Math.abs(frame.z - 0.5 + 2.735 * Math.cos(yaw)) < 0.04);
  }
  const p = create();
  assert.ok(p.step(1, 1, 1, 0, false, []).speed <= 2.85);
});
test("jump rises, peaks and lands at multiple frame rates", () => {
  for (const fps of [15, 30, 60, 120]) {
    const p = create();
    let peak = 0,
      f;
    for (let i = 0; i < fps; i++) {
      f = p.step(1 / fps, 0, 0, 0, i === 0 || i === Math.floor(fps / 4), []);
      peak = Math.max(peak, f.height);
    }
    assert.ok(peak > 1.13 && peak < 1.3);
    assert.equal(f.height, 0);
    assert.equal(f.vy, 0);
  }
});
test("walk up a step, jump up a ledge, block solid props, cross a bridge", () => {
  const go = (p, jump = false) => p.step(0.5, 1, 0, 0, jump, []);
  assert.ok(go(create({ heights: { "1,0": 1 } })).x > 1);
  const ledge = create({ heights: { "1,0": 4, "2,0": 4 } });
  assert.ok(go(ledge).x < 1);
  assert.ok(go(ledge, true).x > 1);
  assert.ok(go(create({ objects: [{ x: 2, z: 0.5, w: 1, d: 1 }] })).x < 1.25);

  assert.ok(
    go(
      create({ water: ["1,0"], p: [{ type: "bridge", x: 1.5, z: 0.5, r: 0 }] }),
    ).base === 0.12,
  );
});
const walk = (p, t, right = 1, jump = false, sprint = false, guard = false) =>
  p.step(t, right, 0, 0, jump, [], sprint, guard);
function pool(depth, length = 50) {
  const water = Array.from({ length }, (_, i) => i + 1 + ",0");
  return create({
    water,
    heights: depth ? Object.fromEntries(water.map((k) => [k, -depth])) : {},
  });
}
test("sprint and guard set distinct land speeds and guard takes priority", () => {
  for (const [sprint, guard, target] of [
    [true, false, 5.1],
    [false, true, 1.6],
    [true, true, 1.6],
  ]) {
    const p = create();
    walk(p, 1, 1, false, sprint, guard);
    assert.ok(
      Math.abs(walk(p, 0.1, 1, false, sprint, guard).speed - target) < 0.01,
    );
  }
});
test("wading is slower than walking, deep water supports swimming without jumping or sprinting", () => {
  for (const depth of [0, 3, 4, 12]) {
    const p = pool(depth);
    walk(p, 1);
    const f = walk(p, 0.3, 1, true, true);
    assert.equal(f.wet, true);
    assert.equal(f.base, Math.max(-1.02, -depth / 4) || 0);
    assert.equal(f.height, 0);
    assert.ok(f.speed > 0 && f.speed < 2.85);
    assert.ok(depth >= 4 ? f.swim > 0.95 : f.swim === 0);
    assert.ok(depth >= 4 ? f.stamina < 1 : f.stamina === 1);
    assert.deepEqual(p.landing(), { x: 0.5, z: 0.5 });
  }
});
test("exhaustion slows swimming but never strands the player, recovery works afloat and ashore", () => {
  const p = pool(10);
  const normal = walk(p, 1);
  walk(p, 15);
  const tired = walk(p, 0.25);
  assert.ok(tired.speed > 0 && tired.speed < normal.speed);
  assert.ok(tired.stamina < 0.1);
  assert.ok(walk(p, 1, 0).stamina > tired.stamina);
  const shore = walk(p, 60);
  assert.equal(shore.wet, false);
  assert.equal(shore.stamina, 1);
  assert.ok(p.landing().x > 51);
});
test("can exit onto a bridge and return to dry land", () => {
  const p = create({
    water: ["1,0", "2,0"],
    heights: { "1,0": -10, "2,0": -10 },
    p: [{ type: "bridge", x: 2.5, z: 0.5 }],
  });
  const f = walk(p, 1.05);
  assert.equal(f.base, 0.12);
  assert.equal(f.wet, false);
  assert.ok(walk(p, 1).x > 3);
});
test("dynamic building, floor and gate checks override static collisions", () => {
  let open = false;
  const p = create({
    b: [{ x: 1.5, z: 0.5, w: 1, d: 1 }],
    water: ["1,0"],
    objects: [{ x: 2.5, z: 0.5, w: 1, d: 1 }],
    canWalkBuilding: (b, x, z, r) => open || x < 1 - r,
    canWalkObject: () => open,
    indoorHeight: (x, z) => (x >= 1 && x < 2 ? 0.25 : null),
  });
  assert.ok(walk(p, 0.5).x < 0.7);
  open = true;
  const f = walk(p, 0.4);
  assert.equal(f.base, 0.25);
  assert.equal(f.wet, false);
  assert.ok(walk(p, 1).x > 3);
});
