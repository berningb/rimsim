import { toWorld } from "./diagonal.js";
import { Matrix4, Vector3 } from "three";

// Batches.flush returns a fresh pickables array even when it reuses meshes.
// Keep only the last roof's world-space samples. Camera motion only needs
// to project them again, and extending a selection reuses existing cells.
let last;
function surface(pickables, { id, f, top }, H, lift) {
  if (
    last &&
    last.pickables === pickables &&
    last.id === id &&
    last.f === f &&
    last.top === top &&
    last.H === H
  )
    return last;

  const triangles = [];
  const matrix = new Matrix4();
  for (const mesh of pickables) {
    const { ids, roofs, finish } = mesh.userData;
    if (finish !== "shingle") continue;
    const g = mesh.geometry;
    // The roof courses and gables have normalized local bounds. Dormers
    // share the shingle finish but retain full-size, offset geometry.
    if (!g.boundingBox) g.computeBoundingBox();
    if (g.boundingBox.max.y > 1.001) continue;
    const pos = g.attributes.position;
    for (let i = 0; i < mesh.count; i++) {
      if (ids[i] !== id || (top ? roofs[i] !== true : roofs[i]?.f !== f))
        continue;
      mesh.getMatrixAt(i, matrix);
      matrix.premultiply(mesh.matrixWorld);
      const vertices = Array.from({ length: pos.count }, (_, j) =>
        new Vector3().fromBufferAttribute(pos, j).applyMatrix4(matrix),
      );
      const vertex = (j) => vertices[g.index ? g.index.getX(j) : j];
      // Precompute barycentric weights in XZ for vertical height queries.
      for (let j = 0; j < (g.index?.count ?? pos.count); j += 3) {
        const a = vertex(j),
          b = vertex(j + 1),
          c = vertex(j + 2);
        const dx = b.x - a.x,
          dz = b.z - a.z;
        const ex = c.x - a.x,
          ez = c.z - a.z;
        const det = dx * ez - dz * ex;
        if (Math.abs(det) < 1e-9) continue;
        triangles.push({
          a,
          ux: ez / det,
          uz: -ex / det,
          vx: -dz / det,
          vz: dx / det,
          dy: b.y - a.y,
          ey: c.y - a.y,
          left: Math.min(a.x, b.x, c.x) - 1e-5,
          right: Math.max(a.x, b.x, c.x) + 1e-5,
          back: Math.min(a.z, b.z, c.z) - 1e-5,
          front: Math.max(a.z, b.z, c.z) + 1e-5,
        });
      }
    }
  }
  const heights = new Map();
  function height(x, z) {
    const base = lift + f * H + 0.24;
    if (!triangles.length) return base;
    const key = x + "," + z;
    if (heights.has(key)) return heights.get(key);
    let y = base;
    for (const t of triangles) {
      if (x < t.left || x > t.right || z < t.back || z > t.front) continue;
      const dx = x - t.a.x,
        dz = z - t.a.z;
      const u = dx * t.ux + dz * t.uz,
        v = dx * t.vx + dz * t.vz;
      if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001)
        y = Math.max(y, t.a.y + u * t.dy + v * t.ey + 0.035);
    }
    heights.set(key, y);
    return y;
  }
  return (last = {
    pickables,
    id,
    f,
    top,
    H,
    height,
    pitched: !!triangles.length,
  });
}

export function roofOutline(pickables, patch, H, project, b, lift = 0) {
  const { height, pitched } = patch.interior
    ? { height: () => lift + patch.f * H + 0.245, pitched: false }
    : surface(pickables, patch, H, lift);
  const { x, z, w, d } = patch.t;
  const left = x - w / 2,
    back = z - d / 2;
  function point(i, j) {
    const u = left + i,
      v = back + j;
    const a = toWorld(b, { x: u, z: v });
    const p = project(a.x, height(a.x, a.z), a.z);
    return p.x.toFixed(1) + "," + p.y.toFixed(1);
  }
  function line(i, j, dx, dz) {
    const steps = pitched
      ? Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) * 4)
      : 1;
    const row = [];
    for (let k = 0; k <= steps; k++)
      row.push(point(i + (dx * k) / steps, j + (dz * k) / steps));
    return row;
  }
  const points = [
    line(0, 0, w, 0),
    line(w, 0, 0, d),
    line(w, d, -w, 0),
    line(0, d, 0, -d),
  ]
    .map((row) => row.slice(0, -1).join(" "))
    .join(" ");
  let grid = "";
  for (let i = 1; i < w; i++) grid += "M" + line(i, 0, 0, d).join(" ");
  for (let j = 1; j < d; j++) grid += "M" + line(0, j, w, 0).join(" ");
  return { points, grid };
}
