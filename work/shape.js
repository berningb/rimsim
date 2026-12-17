import { gridDelta } from "./grid.js";
import { floorAt } from "./storeys.js";

export function parts(b, f) {
  const { x, z, w, d } = floorAt(b, f);
  const out = [{ x, z, w, d, index: -1 }];
  b.wings?.forEach((t, index) => {
    if (t.f === f)
      out.push({ x: b.x + t.dx, z: b.z + t.dz, w: t.w, d: t.d, index });
  });
  return out;
}

const overlap = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));

// A square may straddle a seam between two pieces. Count its covered area
// across all non-overlapping pieces, not just the one under the pointer.
export function contains(b, f, x, z, pad = 0) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  let area = 0;
  for (const p of parts(b, f)) {
    if (pad <= 0) {
      if (Math.abs(x - p.x) <= p.w / 2 && Math.abs(z - p.z) <= p.d / 2)
        return true;
    } else {
      area +=
        overlap(x - pad, x + pad, p.x - p.w / 2, p.x + p.w / 2) *
        overlap(z - pad, z + pad, p.z - p.d / 2, p.z + p.d / 2);
    }
  }
  return pad > 0 && area >= 4 * pad * pad - 1e-9;
}

// Opposing segments on the same line cancel. Adjacent segments with the
// same normal form a single run even when they belong to different pieces.
export function edges(b, f) {
  const out = [];
  for (const [axis, size, normal, depth, positive, negative] of [
    ["x", "w", "z", "d", 0, 2],
    ["z", "d", "x", "w", 3, 1],
  ]) {
    const lines = new Map();
    for (const p of parts(b, f))
      for (const sign of [-1, 1]) {
        const at = p[normal] + (sign * p[depth]) / 2;
        if (!lines.has(at)) lines.set(at, new Map());
        const marks = lines.get(at);
        for (const dir of [-1, 1]) {
          const pos = p[axis] + (dir * p[size]) / 2;
          marks.set(pos, (marks.get(pos) || 0) - dir * sign);
        }
      }
    for (const [at, marks] of lines) {
      let min,
        active = 0;
      for (const [max, change] of [...marks].sort(([a], [b]) => a - b)) {
        if (!change) continue;
        if (active)
          out.push({
            axis,
            min,
            max,
            at,
            side: active > 0 ? positive : negative,
          });
        active += change;
        min = max;
      }
    }
  }
  return out;
}

function connected(grid, count) {
  if (!count) return false;
  const w = grid[0].length,
    seen = new Set(),
    queue = [];
  function visit(x, z) {
    if (!grid[z]?.[x]) return;
    const id = z * w + x;
    if (!seen.has(id)) {
      seen.add(id);
      queue.push([x, z]);
    }
  }
  const z = grid.findIndex((row) => row.includes(1));
  visit(grid[z].indexOf(1), z);
  while (queue.length) {
    const [x, z] = queue.pop();
    visit(x - 1, z);
    visit(x + 1, z);
    visit(x, z - 1);
    visit(x, z + 1);
  }
  return seen.size === count;
}

function covers(a, b) {
  return (
    Math.abs(a.x - b.x) + b.w / 2 <= a.w / 2 &&
    Math.abs(a.z - b.z) + b.d / 2 <= a.d / 2
  );
}

// Consider maximal horizontal spans for every pair of rows. Keep the original
// core when extending it, so a long decorative wing cannot shift the stairs.
function partition(grid, left, back, original, neighbors, count) {
  const rects = [];
  while (count) {
    let best = null,
      score = 0;
    const core = rects.length === 0;
    for (let z = 0; z < grid.length; z++) {
      const span = grid[z].slice();
      for (let end = z; end < grid.length; end++) {
        const d = end - z + 1;
        if (end !== z)
          for (let i = 0; i < span.length; i++) span[i] &= grid[end][i];
        if (core && d < 2) continue;
        for (let i = 0; i < span.length;) {
          if (!span[i]) {
            i++;
            continue;
          }
          const x = i;
          while (span[i]) i++;
          const w = i - x;
          if (core && w < 2) continue;
          const p = { x: left + x + w / 2, z: back + z + d / 2, w, d };
          if (
            core &&
            neighbors.some(
              (q) =>
                Math.min(
                  (q.w + w) / 2 - Math.abs(q.x - p.x),
                  (q.d + d) / 2 - Math.abs(q.z - p.z),
                ) < 2,
            )
          )
            continue;
          const rank = w * d + (core && covers(p, original) ? 1025 : 0);
          if (rank > score) {
            score = rank;
            best = p;
          }
        }
      }
    }
    if (!best) return null;
    rects.push(best);
    const x = best.x - left - best.w / 2,
      z = best.z - back - best.d / 2;
    for (let j = z; j < z + best.d; j++) grid[j].fill(0, x, x + best.w);
    count -= best.w * best.d;
  }
  return rects;
}

export function pull(b, f, edge, start, end, delta) {
  if (
    !edge ||
    !Number.isInteger(f) ||
    f < 0 ||
    f >= b.floors ||
    ![start, end, delta].every(Number.isFinite)
  )
    return null;
  const { axis, side, at, min, max } = edge;
  if (
    !edges(b, f).some(
      (e) =>
        e.axis === axis &&
        e.side === side &&
        e.at === at &&
        e.min === min &&
        e.max === max,
    )
  )
    return null;
  const snap = (v) => Math.max(min, Math.min(max, min + Math.round(v - min)));
  const lo = snap(Math.min(start, end)),
    hi = snap(Math.max(start, end));
  delta = gridDelta(delta);
  if (lo >= hi || !delta || Math.abs(delta) > 32) return null;
  const target = at + (side === 0 || side === 3 ? delta : -delta);
  const along = (lo + hi) / 2,
    normal = (at + target) / 2;
  const patch =
    axis === "x"
      ? { x: along, z: normal, w: hi - lo, d: Math.abs(delta) }
      : { z: along, x: normal, d: hi - lo, w: Math.abs(delta) };
  const old = parts(b, f),
    all = [...old, patch];
  const left = Math.min(...all.map((p) => p.x - p.w / 2)),
    back = Math.min(...all.map((p) => p.z - p.d / 2));
  const width = Math.max(...all.map((p) => p.x + p.w / 2)) - left,
    depth = Math.max(...all.map((p) => p.z + p.d / 2)) - back;
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(depth) ||
    width > 32 ||
    depth > 32
  )
    return null;
  const grid = Array.from({ length: depth }, () => new Uint8Array(width));
  let count = 0;
  for (const p of all) {
    const x = p.x - p.w / 2 - left,
      z = p.z - p.d / 2 - back;
    if (![x, z, p.w, p.d].every(Number.isInteger)) return null;
    for (let j = z; j < z + p.d; j++)
      for (let i = x; i < x + p.w; i++) {
        if (p === patch && delta < 0) {
          // Don't tunnel through empty space into a second wall.
          if (!grid[j][i]) return null;
          grid[j][i] = 0;
          count--;
        } else if (!grid[j][i]) {
          grid[j][i] = 1;
          count++;
        }
      }
  }
  if (!connected(grid, count)) return null;
  const floors = Array.from({ length: b.floors }, (_, i) => floorAt(b, i));
  const rects = partition(
    grid,
    left,
    back,
    old[0],
    [floors[f - 1], floors[f + 1]].filter(Boolean),
    count,
  );
  if (!rects) return null;
  floors[f] = rects[0];
  const { x, z, w, d } = floors[0];
  const relative = (t) => ({ dx: t.x - x, dz: t.z - z, w: t.w, d: t.d });
  const wings = (b.wings || [])
    .filter((t) => t.f !== f)
    .map((t) => ({ ...t, dx: t.dx + b.x - x, dz: t.dz + b.z - z }));
  for (const t of rects.slice(1)) wings.push({ f, ...relative(t) });
  return { ...b, x, z, w, d, plans: floors.map(relative), wings };
}
