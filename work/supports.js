import { edges, parts } from "./shape.js";

const inset = 0.24;
const eps = 1e-6;

function covers(rects, x, z, margin = 0) {
  return rects.some(
    (p) =>
      Math.abs(x - p.x) <= p.w / 2 + margin &&
      Math.abs(z - p.z) <= p.d / 2 + margin,
  );
}

export function supportPoints(b, f) {
  if (!Number.isInteger(f) || f < 1 || f >= b.floors) return [];
  const levels = Array.from({ length: f + 1 }, (_, i) => parts(b, i));
  const points = [];
  for (const e of edges(b, f)) {
    // Each corner belongs to exactly one horizontal run. Use only its
    // original endpoints, never intermediate positions or lower-wall seams.
    if (e.axis !== "x") continue;
    const z = e.at + (e.side === 0 ? -inset : inset);
    for (const sign of [-1, 1]) {
      const end = sign < 0 ? e.min : e.max;
      // At an inside corner the slab continues beyond the end of this wall.
      if (covers(levels[f], end + sign * eps, z)) continue;
      const x = end - sign * inset;
      let base = f;
      while (base > 0 && !covers(levels[base - 1], x, z, inset - eps)) base--;
      if (base < f) points.push({ x, z, base });
    }
  }
  return points;
}
