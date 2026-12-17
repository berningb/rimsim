import { Matrix4 } from "three";
import { parts } from "./shape.js";
import { coversNextLevel } from "./storeys.js";

// Quarter turns are already baked into floor plans. Only the residual
// eighth-turn lives in the render transform, around the building's anchor.
const c = Math.SQRT1_2;
function turn(b, p, sign) {
  if (!b?.diagonal) return p;
  const x = p.x - b.x,
    z = p.z - b.z;
  const result = p.isVector3 ? p.clone() : { ...p };
  result.x = b.x + (x - sign * z) * c;
  result.z = b.z + (sign * x + z) * c;
  return result;
}
export const toWorld = (b, point) => turn(b, point, 1);
export const toLocal = (b, point) => turn(b, point, -1);

export function transformRows(b, cache, start = 0) {
  if (!b.diagonal) return;
  const rotation = new Matrix4().makeRotationY(-Math.PI / 4);
  rotation.setPosition(b.x - c * (b.x - b.z), 0, b.z - c * (b.x + b.z));
  for (let i = start; i < cache.length; i++) {
    const row = cache[i];
    row.mat.premultiply(rotation);
    if (row.roofPaint) row.paintPivot = b;
  }
}

// Test separating axes in each rectangle's basis. In the mixed case the
// other rectangle projects to the same span on both axes at 45 degrees.
function separated(x, z, a, b, diagonal, mixed) {
  const u = diagonal ? (x + z) * c : x;
  const v = diagonal ? (z - x) * c : z;
  const span = (b.w + b.d) * c;
  return (
    Math.abs(u) >= (a.w + (mixed ? span : b.w)) / 2 - 0.001 ||
    Math.abs(v) >= (a.d + (mixed ? span : b.d)) / 2 - 0.001
  );
}

export function plotsOverlap(a, b) {
  const mixed = !!a.diagonal !== !!b.diagonal;
  const floors = Array.from({ length: b.floors }, (_, f) =>
    parts(b, f).map((p) => toWorld(b, p)),
  );
  for (let f = 0; f < a.floors; f++) {
    for (const part of parts(a, f)) {
      const p = toWorld(a, part);
      for (
        let g = Math.max(0, f - 1);
        g <= Math.min(b.floors - 1, f + 1);
        g++
      ) {
        for (const q of floors[g]) {
          // Wings always reserve the level above, just as in footprint.fits.
          if (
            p.index < 0 &&
            q.index < 0 &&
            f !== g &&
            !(f < g ? coversNextLevel(a, f) : coversNextLevel(b, g))
          )
            continue;
          const dx = p.x - q.x,
            dz = p.z - q.z;
          if (separated(dx, dz, p, q, a.diagonal, mixed)) continue;
          if (!mixed || !separated(dx, dz, q, p, b.diagonal, true)) return true;
        }
      }
    }
  }
  return false;
}
