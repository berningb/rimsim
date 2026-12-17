import { railRuns } from "./shapeCoverage.js";
import { sizes } from "./layout.js";

// Strips are disjoint. A prop can cross their internal seams, but its base
// must stay on the deck, including around concave corners.
function supported(tiles, x, z, w, d) {
  let area = 0;
  for (const t of tiles) {
    const a =
      Math.min(t.x + t.w / 2, x + w / 2) - Math.max(t.x - t.w / 2, x - w / 2);
    const b =
      Math.min(t.z + t.d / 2, z + d / 2) - Math.max(t.z - t.d / 2, z - d / 2);
    if (a > 0 && b > 0) area += a * b;
  }
  return area >= w * d - 1e-6;
}

export function roofPlacement(b, f, tiles, x, z, type, r = 0, locked = false) {
  if (f < 1 || f >= b.floors || b.roofStyles?.[f] !== "flat" || b.terraces?.[f])
    return null;
  if (
    !tiles.some(
      (t) => Math.abs(x - t.x) <= t.w / 2 && Math.abs(z - t.z) <= t.d / 2,
    )
  )
    return null;
  let nearest = null,
    best = Infinity;
  function tryAt(px, pz, turn, w, d) {
    const distance = (px - x) ** 2 + (pz - z) ** 2;
    if (distance >= best || !supported(tiles, px, pz, w, d)) return;
    nearest = { x: px, z: pz, r: turn };
    best = distance;
  }
  if (type === "fence") {
    for (const e of railRuns(b, f)) {
      if (e.max - e.min < 2) continue;
      const inset = e.at + (e.side === 0 || e.side === 3 ? -0.17 : 0.17);
      const horizontal = e.axis === "x";
      if (locked && r % 2 !== (horizontal ? 0 : 1)) continue;
      const along = Math.round((horizontal ? x : z) * 2) / 2;
      const mid = Math.max(e.min + 1, Math.min(e.max - 1, along));
      if (horizontal) tryAt(mid, inset, locked ? r : 0, 2, 0.2);
      else tryAt(inset, mid, locked ? r : 1, 0.2, 2);
    }
    // Explicit rotation allows free placement in the interior. Keep snapping
    // to a compatible rail only when it is within easy reach of the cursor.
    if (!locked || best <= 0.55 ** 2) return nearest;
    nearest = null;
    best = Infinity;
  }

  const size = type === "fence" ? [2, 0.2] : (sizes[type] ?? [0.82, 0.82]);
  const w = size[r % 2],
    d = size[1 - (r % 2)];
  const sx = Math.round(x * 2) / 2,
    sz = Math.round(z * 2) / 2;
  tryAt(sx, sz, r, w, d);
  if (nearest) return nearest;
  // Check nearby half-metre points, never jumping to a distant strip.
  for (let dx = -Math.ceil(w); dx <= Math.ceil(w); dx++)
    for (let dz = -Math.ceil(d); dz <= Math.ceil(d); dz++)
      tryAt(sx + dx / 2, sz + dz / 2, r, w, d);
  return nearest;
}
