import test from "node:test";
import assert from "node:assert/strict";
import { interactions } from "./interact.js";
import { toWorld } from "./diagonal.js";
import { createRoamer } from "./roam.js";

function visit(size, diagonal, floors, resume = false, open = false) {
  const b = {
    id: "home",
    x: 0,
    z: -size / 2,
    r: 0,
    w: size,
    d: size,
    floors,
    diagonal,
  };
  const m = { b: [b], p: [], switches: { front: open } };
  const door = { id: "front", a: b.id, axis: "x", x: 0, z: 0 };
  const actions = interactions(m, [door], [], new Map(), () => 0, false);
  const env = {
    m,
    objects: [],
    water: new Set(),
    clear: (x, z) => !actions.inside(x, z),
  };
  const a = {
    ...toWorld(b, { x: 0, z: resume ? -2 : 2 }),
    heading: 0,
    base: resume ? 3.39 : 0,
    seed: 0,
  };
  if (resume) actions.nav.restore(1);
  const switches = [],
    levels = [actions.nav.floor];
  const roam = createRoamer(a, env, actions, () =>
    switches.push(m.switches.front),
  );
  let climbing = false,
    exited = false;
  for (let i = 0; i < 1200; i++) {
    const prev = { ...a };
    const frame = roam(0.05, []);
    if (frame?.ladder != null) climbing = true;
    assert.ok(Math.hypot(a.x - prev.x, a.z - prev.z, a.base - prev.base) < 0.4);
    if (actions.nav.floor !== levels.at(-1)) levels.push(actions.nav.floor);
    if (!frame && levels.length > 1 && !actions.inside(a.x, a.z)) {
      exited = true;
      break;
    }
  }
  assert.deepEqual(
    levels,
    resume ? [1, 0] : floors === 3 ? [0, 1, 2, 1, 0] : [0, 1, 0],
  );
  assert.equal(climbing, size < 6);
  assert.ok(exited);
  assert.deepEqual(
    switches,
    open ? [] : resume ? [true, false] : [true, false, true, false],
  );
}

test("opens and closes a door and climbs a stacked ladder both ways", () =>
  visit(4, false, 3));
test("navigates rotated stairs both ways", () => visit(6, true, 2));
test("resuming upstairs returns the villager to the street", () =>
  visit(4, false, 2, true));

test("leaves an already open door open", () => visit(4, true, 2, false, true));
