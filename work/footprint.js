import { snapRotation } from "./grid.js";
import { plotsOverlap } from "./diagonal.js";
import {
  floorAt,
  setback as rectangularCover,
  fits as fitsCore,
  rotated as rotateCore,
  resizeFloor as resizeCore,
  perLevelDoors as coreDoors,
} from "./storeys.js";
import { parts, edges, pull, contains } from "./shape.js";
import { coveredStrips } from "./shapeCoverage.js";
export const complex = (b, f) => b.wings?.some((w) => w.f === f);
export const setback = (b, f) =>
  f <= 0
    ? []
    : complex(b, f) || complex(b, f - 1)
      ? coveredStrips(b, f)
      : rectangularCover(b, f);
export function rotated(b) {
  return snapRotation({
    ...rotateCore(b),
    wings: b.wings?.map((t) => ({ ...t, dx: -t.dz, dz: t.dx, w: t.d, d: t.w })),
  });
}
export function resizeFloor(b, f, axis, dim, sign, delta) {
  const t = resizeCore(b, f, axis, dim, sign, delta);
  if (b.wings)
    t.wings = b.wings.map((w) => ({
      ...w,
      dx: w.dx + b.x - t.x,
      dz: w.dz + b.z - t.z,
    }));
  return t;
}
export function bounds(b, f) {
  const rects = parts(b, f);
  const x1 = Math.min(...rects.map((t) => t.x - t.w / 2)),
    x2 = Math.max(...rects.map((t) => t.x + t.w / 2));
  const z1 = Math.min(...rects.map((t) => t.z - t.d / 2)),
    z2 = Math.max(...rects.map((t) => t.z + t.d / 2));
  return {
    x: (x1 + x2) / 2,
    z: (z1 + z2) / 2,
    w: x2 - x1,
    d: z2 - z1,
    area: rects.reduce((a, t) => a + t.w * t.d, 0),
  };
}
export function fits(b, all) {
  if (b?.diagonal || all.some(p => p.diagonal)) {
    if (!axisFits(b, b?.diagonal ? [] : all.filter(p => !p.diagonal))) return false;
    return all.every(p => p.id === b.id || (!b.diagonal && !p.diagonal) ||
      (axisFits(p, []) && !plotsOverlap(b, p)));
  }
  return axisFits(b, all);
}
function axisFits(b, all) {
  if (!b || !fitsCore(b, all)) return false;
  if (!b.wings?.length && !all.some((p) => p.wings?.length)) return true;
  for (const q of [b, ...all.filter((q) => q.id !== b.id)]) {
    if (!q.wings?.length) continue;
    if (!Array.isArray(q.wings) || q.wings.length > 1024) return false;
    for (const w of q.wings) {
      if (
        ![w.dx, w.dz, w.w, w.d, w.f].every(Number.isFinite) ||
        w.w < 1 ||
        w.d < 1 ||
        w.f < 0 ||
        w.f >= q.floors
      )
        return false;
      const span = bounds(q, w.f);
      if (span.w > 32 || span.d > 32) return false;
      const others = q.id === b.id ? all : [b];
      for (const other of others) {
        if (other.id === q.id) continue;
        for (
          let i = Math.max(0, w.f - 1);
          i <= Math.min(other.floors - 1, w.f + 1);
          i++
        )
          for (const t of parts(other, i)) {
            if (
              Math.abs(t.x - q.x - w.dx) < (t.w + w.w) / 2 - 0.001 &&
              Math.abs(t.z - q.z - w.dz) < (t.d + w.d) / 2 - 0.001
            )
              return false;
          }
      }
    }
  }
  return true;
}
export function perLevelDoors(all, offsets) {
  const out = coreDoors(all, offsets).filter(
    (o) => !all.some((b) => (o.a === b.id || o.b === b.id) && complex(b, o.f)),
  );
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      let a = all[i],
        b = all[j];
      if (!a.wings?.length && !b.wings?.length) continue;
      for (let f = 0; f < Math.min(a.floors, b.floors); f++) {
        if (!complex(a, f) && !complex(b, f)) continue;
        let best;
        for (let p of edges(a, f))
          for (let q of edges(b, f)) {
            if (
              Math.abs(p.side - q.side) !== 2 ||
              Math.abs(p.at - q.at) > 0.001
            )
              continue;
            let min = Math.max(p.min, q.min) + 0.7,
              max = Math.min(p.max, q.max) - 0.7;
            if (min > max || (best && best.max - best.min >= max - min))
              continue;
            const axis = p.axis,
              key =
                [a.id, b.id].sort().join(":") +
                ":" +
                axis +
                (f ? ":floor" + f : "");
            best = {
              min,
              max,
              key,
              axis,
              f,
              a: a.id,
              b: b.id,
              [axis]: Math.min(
                max,
                Math.max(min, offsets[key] ?? (min + max) / 2),
              ),
              [axis === "x" ? "z" : "x"]: p.at,
            };
          }
        if (best) out.push(best);
      }
    }
  return out;
}
export function rectAt(b, f, x, z) {
  const list = parts(b, f);
  return (
    list.find(
      (t) =>
        Math.abs(t.x - x) < t.w / 2 + 0.001 &&
        Math.abs(t.z - z) < t.d / 2 + 0.001,
    ) || list[0]
  );
}
