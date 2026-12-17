import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { pickIndex } from "./pickIndex.js";

function batch() {
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    128,
  );
  for (let i = 0; i < 128; i++) {
    const m = new T.Matrix4()
      .makeRotationY(i * 0.23)
      .scale(new T.Vector3(1 + (i % 4), 0.2 + (i % 3), 0.5))
      .setPosition((i % 8) - 4, i % 2, Math.floor(i / 8) - 8);
    mesh.setMatrixAt(i, m);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}
function compare(ray, objects) {
  const slow = ray.intersectObjects(objects, false);
  const fast = pickIndex(ray, objects);
  assert.deepEqual(fast, slow);
}
test("exact distance, triangles, UV, instance identity and stable ties match Three", () => {
  const meshes = [
    batch(),
    batch(),
    new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial()),
  ];
  for (let i = 0; i < 160; i++) {
    const origin = new T.Vector3((i % 13) - 6, 8, (i % 21) - 10);
    compare(
      new T.Raycaster(origin, new T.Vector3(0.13, -1, 0.32).normalize(), 1, 13),
      meshes,
    );
  }
});
test("pooled transforms, count, world matrix and layer changes invalidate stale picks", () => {
  const b = batch();
  const ray = new T.Raycaster(
    new T.Vector3(0.1, 8, 0.2),
    new T.Vector3(0, -1, 0),
  );
  compare(ray, [b]);
  b.setMatrixAt(0, new T.Matrix4().setPosition(0, 6, 0));
  b.instanceMatrix.needsUpdate = true;
  b.boundingSphere = null;
  compare(ray, [b]);
  b.count = 58;
  compare(ray, [b]);
  b.position.x = 0.5;
  b.rotation.z = 0.2;
  b.updateMatrixWorld();
  compare(ray, [b]);
  b.layers.set(1);
  compare(ray, [b]);
  b.layers.set(0);
  b.count = 4;
  compare(ray, [b]);
});
