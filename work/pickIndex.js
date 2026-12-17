import { Mesh, InstancedMesh, Matrix4, Sphere } from "three";

const cached = new WeakMap();
const local = new Matrix4(),
  sphere = new Sphere(),
  probe = new Mesh();

// Cache the same world spheres Mesh.raycast uses. Pooled batches only
// bump instanceMatrix.version when a transform actually changed.
function spheres(mesh) {
  const { geometry, instanceMatrix, matrixWorld, count } = mesh;
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  const bound = geometry.boundingSphere;
  let entry = cached.get(mesh);
  if (
    entry &&
    entry.attribute === instanceMatrix &&
    entry.version === instanceMatrix.version &&
    entry.count === count &&
    entry.world.equals(matrixWorld) &&
    entry.bound.equals(bound)
  )
    return entry.data;
  const data =
    entry?.data.length >= 4 * count ? entry.data : new Float64Array(count * 4);
  for (let i = 0; i < count; i++) {
    mesh.getMatrixAt(i, local);
    probe.matrixWorld.multiplyMatrices(matrixWorld, local);
    sphere.copy(bound).applyMatrix4(probe.matrixWorld);
    const j = i * 4;
    data[j] = sphere.center.x;
    data[j + 1] = sphere.center.y;
    data[j + 2] = sphere.center.z;
    data[j + 3] = (sphere.radius + 1e-7) ** 2;
  }
  cached.set(mesh, {
    attribute: instanceMatrix,
    version: instanceMatrix.version,
    count,
    world: matrixWorld.clone(),
    bound: bound.clone(),
    data,
  });
  return data;
}

// Preserve native instance and triangle order. Only the rejection test
// differs from InstancedMesh.raycast; surviving meshes use exact picking.
export function pickIndex(caster, objects) {
  const hits = [];
  const { origin, direction } = caster.ray;
  for (const mesh of objects) {
    if (!mesh.layers.test(caster.layers)) continue;
    if (mesh.count < 24 || mesh.raycast !== InstancedMesh.prototype.raycast) {
      mesh.raycast(caster, hits);
      continue;
    }
    if (!mesh.boundingSphere) mesh.computeBoundingSphere();
    sphere.copy(mesh.boundingSphere).applyMatrix4(mesh.matrixWorld);
    if (!caster.ray.intersectsSphere(sphere)) continue;
    const data = spheres(mesh);
    probe.geometry = mesh.geometry;
    probe.material = mesh.material;
    for (let i = 0; i < mesh.count; i++) {
      const j = i * 4;
      const x = data[j] - origin.x,
        y = data[j + 1] - origin.y,
        z = data[j + 2] - origin.z;
      const t = Math.max(
        0,
        x * direction.x + y * direction.y + z * direction.z,
      );
      const dx = x - t * direction.x,
        dy = y - t * direction.y,
        dz = z - t * direction.z;
      if (dx * dx + dy * dy + dz * dz > data[j + 3]) continue;
      mesh.getMatrixAt(i, local);
      probe.matrixWorld.multiplyMatrices(mesh.matrixWorld, local);
      const start = hits.length;
      probe.raycast(caster, hits);
      for (let k = start; k < hits.length; k++) {
        hits[k].object = mesh;
        hits[k].instanceId = i;
      }
    }
  }
  return hits.sort((a, b) => a.distance - b.distance);
}
