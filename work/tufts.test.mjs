import { test } from "node:test";
import assert from "node:assert/strict";
import { Scene, OrthographicCamera, Matrix4, BufferGeometry } from "three";
import { scatter } from "./tufts.js";
test("grass stays visible during motion and invalidates only for changed ground or view", () => {
  const scene = new Scene(),
    camera = new OrthographicCamera(-8, 8, 8, -8, 0.1, 200);
  camera.position.set(0, 40, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const update = scatter(scene, [
    {
      geometry: new BufferGeometry(),
      name: "sedge_66aa33",
      matrix: new Matrix4(),
    },
  ]);
  const mesh = scene.children[0],
    m = { b: [], p: [] };
  const run = () => update(m, 0, 0, camera);
  run();
  const count = mesh.count,
    version = mesh.instanceMatrix.version;
  assert.ok(count > 0 && count < 2000);
  run();
  assert.equal(mesh.visible, true);
  run();
  assert.equal(mesh.visible, true);
  assert.equal(mesh.instanceMatrix.version, version);
  // Blades in the central disk remain in view throughout a full orbit.
  function center() {
    const points = [];
    for (let i = 0; i < mesh.count * 16; i += 16) {
      const a = mesh.instanceMatrix.array;
      if (Math.hypot(a[i + 12], a[i + 14]) < 5)
        points.push([a[i + 12], a[i + 14], a[i]]);
    }
    return points;
  }
  const original = center();
  assert.ok(original.length > 0);
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    camera.position.set(18 * Math.sin(angle), 30, 18 * Math.cos(angle));
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    run();
    assert.equal(mesh.visible, true);
    assert.deepEqual(center(), original);
  }
  camera.position.set(0, 40, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  m.b.push({ x: 0, z: 0, w: 24, d: 24, floors: 1 });
  run();
  assert.equal(mesh.count, 0);
  m.b = [];
  run();
  assert.equal(mesh.count, count);
  camera.zoom = 0.5;
  camera.updateProjectionMatrix();
  run();
  assert.ok(mesh.count > 0);
  assert.notEqual(mesh.count, count);
});
