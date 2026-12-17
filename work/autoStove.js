import { parts, contains } from "./shape.js";
import { propSize } from "./propResize.js";
import { floorAt } from "./storeys.js";

// Furnish last so an existing room never rearranges itself for the stove.
export function autoStove(b, items, exclusions) {
  const blocks = Array.from({ length: b.floors }, (_, f) => [...exclusions(f)]);
  for (const p of items) {
    if (p.parent !== b.id) continue;
    if (p.type === "woodstove") return null;
    if (p.host) continue;
    const [w, d] = propSize(p),
      half = (p.diagonal ? (w + d) * Math.SQRT1_2 : 0) / 2;
    blocks[p.f ?? 0]?.push({
      x: p.x,
      z: p.z,
      u: half || (p.r % 2 ? d : w) / 2,
      v: half || (p.r % 2 ? w : d) / 2,
    });
  }
  const roof = floorAt(b, b.floors - 1),
    c = [1, 0, -1, 0],
    s = [0, 1, 0, -1];
  const u = -0.28 * ((b.r % 2 ? roof.d : roof.w) + 0.8),
    v = -0.17 * ((b.r % 2 ? roof.w : roof.d) + 0.8);
  const targetX = roof.x + c[b.r] * u - s[b.r] * v,
    targetZ = roof.z + s[b.r] * u + c[b.r] * v;
  function clear(f, x, z, pad) {
    return !blocks[f].some(
      (p) =>
        Math.abs(x - p.x) < (p.u ?? 0.85) + pad &&
        Math.abs(z - p.z) < (p.v ?? 0.85) + pad,
    );
  }
  for (let f = 0; f < b.floors; f++) {
    let best,
      score = Infinity;
    for (const t of parts(b, f)) {
      for (let i = 0; i < 4; i++) {
        const r = (i + b.r) % 4,
          span = (r % 2 ? t.d : t.w) / 2 - 0.73,
          depth = (r % 2 ? t.w : t.d) / 2 - 0.71;
        if (span < 0 || depth < 0) continue;
        const steps = Math.max(1, Math.ceil(span * 8));
        for (let j = 0; j <= steps; j++) {
          const offset = span * ((2 * j) / steps - 1);
          const x = t.x + c[r] * offset + s[r] * depth,
            z = t.z + s[r] * offset - c[r] * depth;
          const px = x + s[r] * 0.2,
            pz = z - c[r] * 0.2;
          const distance = (px - targetX) ** 2 + (pz - targetZ) ** 2;
          if (distance >= score || !clear(f, x, z, 0.51)) continue;
          let free = true;
          for (let k = f + 1; k < b.floors; k++) {
            if (!contains(b, k, px, pz, 0.37) || !clear(k, px, pz, 0.135)) {
              free = false;
              break;
            }
          }
          if (!free) continue;
          score = distance;
          best = {
            id: b.id + ":woodstove",
            type: "woodstove",
            parent: b.id,
            f,
            x,
            z,
            r,
            auto: true,
            smoke: b.smoke,
          };
        }
      }
    }
    if (best) return best;
  }
  return null;
}
