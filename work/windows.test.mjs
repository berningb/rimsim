import test from "node:test";
import assert from "node:assert/strict";
import { facadeWindows, editWindow, addWindow, moveWindow } from "./windows.js";
import { edges, pull } from "./shape.js";
import { rotated, resizeFloor } from "./storeys.js";
const home = () => ({ x: 3, z: 1, w: 8, d: 6, r: 0, floors: 2 });
const front = (b) => edges(b, 0).find((e) => e.side === b.r);

test("new windows rearrange automatic slots, can move to another floor and be removed", () => {
  const b = home(),
    run = front(b);
  const slot = addWindow(b, 0, run, 3);
  assert.ok(slot);
  assert.equal(facadeWindows(b, 0, run).length, 4);
  assert.deepEqual(
    facadeWindows(b, 0, run).find((o) => o.id === slot),
    { id: slot, along: 3.5, style: "window" },
  );
  const next = moveWindow(b, { slot, f: 0, run }, 1, run, 3);
  assert.ok(next);
  assert.equal(facadeWindows(b, 0, run).length, 3);
  assert.equal(facadeWindows(b, 1, run).length, 4);
  assert.ok(editWindow(b, 1, run, next, { deleted: true }));
  assert.equal(facadeWindows(b, 1, run).length, 3);
});

test("adding windows respects doors and leaves a full wall untouched", () => {
  const b = home(),
    run = front(b);
  const slot = addWindow(b, 0, run, 3, [1], true);
  assert.ok(slot);
  const { along } = facadeWindows(b, 0, run, [1], true).find(
    (o) => o.id === slot,
  );
  assert.ok(
    Math.abs(along - 1) >= 1.35 - 1e-8 && Math.abs(along - 3) >= 1.35 - 1e-8,
  );
  const small = { ...home(), w: 2 };
  assert.ok(addWindow(small, 0, front(small), 3));
  const full = structuredClone(small.windows);
  assert.equal(addWindow(small, 0, front(small), 3), null);
  assert.deepEqual(small.windows, full);
});

test("defaults match three front slots and original other wall spacing", () => {
  const b = home(),
    run = front(b);
  assert.deepEqual(
    facadeWindows(b, 0, run).map((o) => o.along),
    [3 - 7.3 / 3, 3, 3 + 7.3 / 3],
  );
  assert.equal(facadeWindows(b, 0, run, [], true).length, 2);
  const rear = edges(b, 0).find((e) => e.side === 2);
  assert.equal(facadeWindows(b, 0, rear).length, 4);
});

test("moves and style changes follow each rotation, translation and proportional resize", () => {
  let b = home();
  const { id } = facadeWindows(b, 0, front(b))[0];
  assert.ok(editWindow(b, 0, front(b), id, { along: 1 }));
  assert.ok(editWindow(b, 0, front(b), id, { style: "curtains" }));
  b.x += 10;
  for (const expected of [10.5, -1.5, 15.5, 3.5]) {
    const o = facadeWindows(b, 0, front(b)).find((q) => q.id === id);
    assert.deepEqual(o, { id, along: expected, style: "curtains" });
    b = rotated(b);
  }
  b = resizeFloor(b, 0, "x", "w", 1, 4);
  assert.equal(facadeWindows(b, 0, front(b))[0].along, 11.5);
});

test("window edits persist independently on floors and wings", () => {
  let b = home();
  b = pull(b, 0, front(b), 2, 4, 3);
  const ids = new Set();
  for (const f of [0, 1])
    for (const run of edges(b, f))
      for (const { id } of facadeWindows(b, f, run)) {
        assert.ok(!ids.has(id));
        ids.add(id);
        assert.ok(editWindow(b, f, run, id, { style: "casement" }));
      }
  assert.equal(ids.size, Object.keys(b.windows).length);
  const run = front(b),
    { id } = facadeWindows(b, 0, run)[0];
  assert.ok(editWindow(b, 0, run, id, { deleted: true }));
  assert.ok(!facadeWindows(b, 0, run).some((q) => q.id === id));
  assert.ok(!editWindow(b, 1, run, id, { style: "window" }));
  assert.ok(!editWindow(b, 0, run, id, { style: "invalid" }));
});

test("automatic and manually dragged windows respect jambs, doors and each other", () => {
  for (let len = 1; len <= 32; len++) {
    const b = { ...home(), w: len },
      run = front(b);
    const gaps = [3 - len / 4, 3 + len / 4];
    for (const { id } of facadeWindows(b, 0, run))
      editWindow(b, 0, run, id, { along: -100 });
    const slots = facadeWindows(b, 0, run, gaps, true);
    for (const [i, w] of slots.entries()) {
      assert.ok(
        w.along >= run.min + 0.5 - 1e-8 && w.along <= run.max - 0.5 + 1e-8,
      );
      for (const door of [...gaps, 3])
        assert.ok(Math.abs(door - w.along) >= 1.35 - 1e-8);
      if (i) assert.ok(w.along - slots[i - 1].along >= 1 - 1e-8);
    }
  }
});

test("straight tiles between round corners accept adjacent panes without using a corner", () => {
  for (const deleted of [false, true]) {
    const b = {
      ...home(),
      x: 0,
      z: 0,
      w: 4,
      cornerStyles: { "0:-2000:3000": "round", "0:2000:3000": "round" },
    };
    const run = front(b);
    if (deleted)
      b.windows = {
        "0:0:0:0": { deleted: true },
        "0:0:0:1": { deleted: true },
      };
    assert.deepEqual(facadeWindows(b, 0, run), []);
    const left = addWindow(b, 0, run, -0.12),
      right = addWindow(b, 0, run, 0.73);
    assert.ok(left && right);
    assert.deepEqual(
      facadeWindows(b, 0, run).map((p) => p.along),
      [-0.5, 0.5],
    );
    assert.equal(addWindow(b, 0, run, 1.5), null);
    editWindow(b, 0, run, left, { deleted: true });
    assert.equal(
      moveWindow(b, { slot: right, run, f: 0 }, 0, run, -0.9),
      right,
    );
    assert.equal(facadeWindows(b, 0, run)[0].along, -0.5);
  }
});
test("Alt-drag snaps to a shared tile boundary, ordinary drag restores tile centers", () => {
  let b = home();
  const run = front(b),
    slot = addWindow(b, 0, run, 1.51);
  const old = { slot, run, f: 0 };
  assert.equal(moveWindow(b, old, 0, run, 2.1, [], false, true), slot);
  assert.equal(b.windows[slot].between, true);
  editWindow(b, 0, run, slot, { style: "curtains" });
  b = JSON.parse(JSON.stringify(b));
  const position = () =>
    facadeWindows(b, 0, front(b)).find((p) => p.id === slot).along;
  assert.equal(position(), 2);
  b.x += 5;
  assert.equal(position(), 7);
  b = rotated(b);
  assert.equal(position(), 0);
  assert.equal(
    moveWindow(b, { ...old, run: front(b) }, 0, front(b), 0.2),
    slot,
  );
  assert.equal(position(), 0.5);
  assert.equal(b.windows[slot].between, undefined);
});
test("seam placement uses both neighboring straight tiles and never a curved tile", () => {
  const b = {
    ...home(),
    x: 0,
    z: 0,
    w: 4,
    cornerStyles: { "0:-2000:3000": "round", "0:2000:3000": "round" },
  };
  const run = front(b),
    slot = addWindow(b, 0, run, 0.6);
  assert.equal(
    moveWindow(b, { slot, run, f: 0 }, 0, run, 1.4, [], false, true),
    slot,
  );
  assert.equal(facadeWindows(b, 0, run)[0].along, 0);
  assert.equal(addWindow(b, 0, run, 0.5), null);
  const rear = edges(b, 0).find((e) => e.side === 2);
  const moved = moveWindow(
    b,
    { slot, run, f: 0 },
    0,
    rear,
    0.8,
    [],
    false,
    true,
  );
  assert.equal(facadeWindows(b, 0, rear).find((o) => o.id === moved).along, 1);
});
