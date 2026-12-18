import { parts, edges, contains } from "./shape.js";
import { access } from "./access.js";

const eps = 1e-6;
function bounds(rect, axis) {
  const half = (axis === "x" ? rect.w : rect.d) / 2;
  return [rect[axis] - half, rect[axis] + half];
}
function cuts(rects, axis) {
  return [...new Set(rects.flatMap((t) => bounds(t, axis)))].sort(
    (a, b) => a - b,
  );
}
const normal = (side) => (side % 2 ? "x" : "z");
const outward = (side) => (side === 0 || side === 3 ? 1 : -1);

// Clip an upper wall against a strip immediately outside it.
function frontage(t, e) {
  const [a, b] = bounds(t, normal(e.side));
  if (Math.abs((outward(e.side) === 1 ? a : b) - e.at) > eps) return null;
  const [x, z] = bounds(t, e.axis);
  const min = Math.max(x, e.min),
    max = Math.min(z, e.max);
  return max - min > eps ? { min, max } : null;
}
function describe(t, walls) {
  let side = t.d > t.w ? 3 : 0,
    exit = t.d > t.w ? t.z : t.x,
    longest = 0;
  for (const e of walls) {
    const span = frontage(t, e);
    if (span && span.max - span.min > longest) {
      longest = span.max - span.min;
      side = e.side;
      exit = (span.min + span.max) / 2;
    }
  }
  const axis = normal(side);
  return {
    ...t,
    side,
    axis,
    sign: outward(side),
    exit,
    depth: axis === "x" ? t.w : t.d,
  };
}

// Subdivide only where either footprint changes. Reunite horizontal runs
// across rows with identical ends so internal base/wing seams disappear.
export function coveredStrips(b, f) {
  if (f < 1 || f >= b.floors) return [];
  const rects = [...parts(b, f - 1), ...parts(b, f)];
  const xs = cuts(rects, "x"),
    zs = cuts(rects, "z"),
    walls = edges(b, f);
  const out = [];
  let previous = new Map();
  for (let j = 1; j < zs.length; j++) {
    const z = (zs[j - 1] + zs[j]) / 2;
    let start = null;
    const current = new Map();
    for (let i = 1; i <= xs.length; i++) {
      const x = (xs[i - 1] + xs[i]) / 2;
      const exposed =
        i < xs.length && contains(b, f - 1, x, z) && !contains(b, f, x, z);
      if (exposed && start === null) start = xs[i - 1];
      if (!exposed && start !== null) {
        const end = xs[i - 1],
          key = start + ":" + end;
        let strip = previous.get(key);
        if (!strip) {
          strip = { x: (start + end) / 2, w: end - start, lo: zs[j - 1] };
          out.push(strip);
        }
        strip.hi = zs[j];
        current.set(key, strip);
        start = null;
      }
    }
    previous = current;
  }
  return out.map(({ x, w, hi, lo }) =>
    describe({ x, w, z: (hi + lo) / 2, d: hi - lo }, walls),
  );
}

export function railRuns(b, f, upper = undefined) {
  if (f < 1 || (f >= b.floors && !upper)) return [];
  upper ??= parts(b, f);
  const runs = [];
  for (const e of edges(b, f - 1)) {
    let start = e.min;
    const blocked = [];
    for (const t of upper) {
      const [lo, hi] = bounds(t, normal(e.side));
      if (e.at < lo - eps || e.at > hi + eps) continue;
      const [a, c] = bounds(t, e.axis);
      if (c > e.min && a < e.max)
        blocked.push([Math.max(e.min, a), Math.min(e.max, c)]);
    }
    for (const [lo, hi] of blocked.sort((a, b) => a[0] - b[0])) {
      if (lo > start + eps) runs.push({ ...e, min: start, max: lo });
      start = Math.max(start, hi);
    }
    if (start < e.max - eps) runs.push({ ...e, min: start });
  }
  return runs;
}
function connected(a, b) {
  const dx = (a.w + b.w) / 2 - Math.abs(a.x - b.x),
    dz = (a.d + b.d) / 2 - Math.abs(a.z - b.z);
  return dx >= -eps && dz >= -eps && (dx > eps || dz > eps);
}
function components(strips) {
  const remaining = new Set(strips),
    out = [];
  for (const t of remaining) {
    const group = [t];
    remaining.delete(t);
    for (const a of group)
      for (const b of remaining)
        if (connected(a, b)) {
          group.push(b);
          remaining.delete(b);
        }
    out.push(group);
  }
  return out;
}
function candidateRuns(group, e) {
  const spans = group
    .map((t) => frontage(t, e))
    .filter(Boolean)
    .sort((a, b) => a.min - b.min);
  const runs = [];
  for (const span of spans) {
    const last = runs.at(-1);
    if (last && span.min <= last.max + eps)
      last.max = Math.max(last.max, span.max);
    else runs.push(span);
  }
  return runs;
}

// Keep a clear doorway for each disconnected terrace with sufficient wall.
export function deckExits(b, f) {
  if (!b.terraces?.[f]) return [];
  const groups = components(coveredStrips(b, f)),
    exits = [];
  if (!groups.length) return [];
  const walls = edges(b, f),
    blocks = [];
  for (let link = f - 1; link <= Math.min(f, b.floors - 2); link++) {
    const a = access(b, link);
    blocks.push(
      a.rect(a.stair ? -0.6 : 0, link < f ? a.len : a.stair ? 3.45 : 1, 0.05),
    );
  }
  for (const group of groups) {
    let best,
      score = Infinity;
    for (const e of walls)
      for (const run of candidateRuns(group, e)) {
        const length = run.max - run.min,
          center = (run.min + run.max) / 2;
        for (let offset = 0; offset <= length / 2 - 0.8 + eps; offset += 0.25)
          for (const sign of offset ? [1, -1] : [1]) {
            const exit = {
              side: e.side,
              [normal(e.side)]: e.at,
              [e.axis]: center + sign * offset,
              u: 0.85,
              v: 0.85,
            };
            let cost = offset * 0.01 - Math.min(length, 5) * 0.001;
            for (const ob of blocks) {
              const dx = Math.max(0, ob.u + exit.u - Math.abs(exit.x - ob.x));
              const dz = Math.max(0, ob.v + exit.v - Math.abs(exit.z - ob.z));
              cost += dx * dz;
            }
            if (cost < score) {
              score = cost;
              best = exit;
            }
          }
      }
    if (best) exits.push(best);
  }
  return exits;
}
