import { interactions } from "./interact.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Scene } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createWildlife } from "./wildlife.js";
test("wildlife stays on its map, relocates on obstruction, and survives repeated spawn and delete", async () => {
  const scene = new Scene(),
    world = new Scene();
  for (const f of ["wildlife.glb", "hawk.glb", "villager.glb"]) {
    const data = await readFile(f);
    const { scene: asset } = await new GLTFLoader().parseAsync(
      data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
      "",
    );
    scene.add(...[...asset.children]);
  }
  const w = createWildlife(world, scene);
  assert.equal(world.children[0].visible, false);
  for (const t of ["bird", "hawk", "hare", "villager"]) {
    const thumb = w.thumbnail(t);
    assert.ok(
      thumb.children.length &&
        thumb.children.every((m) => m.name.startsWith(t + "_")),
    );
  }
  const m = {
    b: [],
    p: [],
    creatures: ["hare", "bird", "hawk"].map((type, i) => ({
      id: type,
      type,
      x: 5 * i + 0.5,
      z: 0.5,
    })),
  };
  let time = 0;
  const step = () =>
    w.draw(m, { cx: time * 100, cz: -time * 90, plan: null }, (time += 1 / 30));
  step();
  const start = w.positions();
  assert.equal(start.length, 3);
  let high = 0;
  for (let i = 0; i < 600; i++) {
    step();
    const a = w.positions();
    assert.equal(a.length, 3);
    high = Math.max(high, a[2].y);
    assert.ok(Math.hypot(a[0].x - 0.5, a[0].z - 0.5) < 2.7);
    assert.ok(a.every((p) => Number.isFinite(p.x + p.y + p.z)));
  }
  assert.ok(high > 4);
  m.water = [{ x: 5.5, z: 0.5 }];
  w.invalidate();
  step();
  assert.ok(
    Math.abs(w.positions()[1].x - 5.5) + Math.abs(w.positions()[1].z - 0.5) > 0,
  );
  for (let i = 0; i < 6; i++) {
    m.creatures = Array.from({ length: 24 }, (_, j) => ({
      id: i + "-" + j,
      type: ["hare", "bird", "hawk"][i % 3],
      x: 4 * j + 0.5,
      z: 12.5,
    }));
    step();
    assert.equal(w.positions().length, 24);
    m.creatures = [];
    step();
    assert.equal(w.positions().length, 0);
  }

  m.npcs = [{ type: "villager", id: "n1", x: 0.5, z: 0.5 }];
  m.water = [{ x: 1.5, z: 0.5 }];
  m.p = [{ type: "rock", x: -0.5, z: 0.5, r: 0 }];
  w.invalidate();
  step();
  let previous = w.positions()[0],
    distance = 0;
  for (let i = 0; i < 1200; i++) {
    step();
    const p = w.positions()[0];
    const d = Math.hypot(p.x - previous.x, p.z - previous.z);
    assert.ok(d < 0.1);
    assert.ok(Math.hypot(p.x - 0.5, p.z - 0.5) <= 5.81);
    for (const prop of [...m.p, ...m.water])
      assert.ok(
        Math.max(Math.abs(prop.x - p.x), Math.abs(prop.z - p.z)) >= 0.88,
      );
    previous = p;
    distance += d;
  }
  assert.ok(distance > 4);
  m.npcs = Array.from({ length: 12 }, (_, i) => ({
    id: "npc" + i,
    type: "villager",
    x: i * 3 + 0.5,
    z: 20.5,
  }));
  m.creatures = Array.from({ length: 24 }, (_, i) => ({
    id: "a" + i,
    type: "hawk",
    x: i * 3 + 0.5,
    z: 30.5,
  }));
  step();
  assert.equal(w.positions().length, 36);
});

test("K parks a villager on a tower landing across reloads and returns control on the same floor", async () => {
  const data = await readFile("villager.glb");
  const { scene } = await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
    "",
  );
  const b = { id: "t", type: "tower", floors: 3, x: 0, z: 0, r: 0, w: 4, d: 4 };
  let m = {
    b: [b],
    p: [],
    npcs: [{ id: "n", type: "villager", x: -1, z: -0.75, stay: true }],
  };
  const actions = () => interactions(m, [], [], new Map(), () => 1, false);
  const w = createWildlife(new Scene(), scene, actions);
  let clock = 0;
  const tick = () => w.draw(m, { plan: null }, (clock += 0.05));
  tick();
  let q = actions(),
    a = w.control("n", q);
  for (let f = 1; f <= 2; f++) {
    assert.ok(q.use(a));
    for (let i = 0; i < 45; i++) w.drive(0.05, 0, 0, 0, false);
    assert.equal(q.nav.floor, f);
  }
  const { x, z } = a;
  Object.assign(m.npcs[0], w.release());
  assert.equal(m.npcs[0].f, 2);
  w.invalidateRoutes();
  w.invalidate();
  for (let i = 0; i < 200; i++) tick();
  m = JSON.parse(JSON.stringify(m));
  for (let i = 0; i < 200; i++) tick();
  assert.equal(w.positions()[0].f, 2);
  q = actions();
  a = w.control("n", q);
  assert.equal(q.nav.floor, 2);
  assert.equal(a.x, x);
  assert.equal(a.z, z);
  assert.ok(Math.abs(a.base - 7.54) < 0.001);
  assert.ok(q.use(a, true));
  for (let i = 0; i < 45; i++) w.drive(0.05, 0, 0, 0, false);
  assert.equal(w.release().f, 1);
});
