import { fits, setback } from "./footprint.js";
import { parts } from "./shape.js";
import {
  terraceAccess,
  coverTiles,
  intersection,
  setCover,
  isDeck,
  coverStyle,
} from "./sectionCover.js";
import { conflict } from "./access.js";
const area = (p) => p.w * p.d;
const left = (p) => p.x - p.w / 2,
  right = (p) => p.x + p.w / 2,
  back = (p) => p.z - p.d / 2,
  front = (p) => p.z + p.d / 2;
function minus(p, t) {
  const x1 = Math.max(left(p), left(t)),
    x2 = Math.min(right(p), right(t)),
    z1 = Math.max(back(p), back(t)),
    z2 = Math.min(front(p), front(t));
  if (x1 >= x2 || z1 >= z2) return [p];
  const pieces = [];
  function add(a, b, c, d) {
    if (a < b && c < d)
      pieces.push({ x: (a + b) / 2, z: (c + d) / 2, w: b - a, d: d - c });
  }
  add(left(p), right(p), back(p), z1);
  add(left(p), right(p), z2, front(p));
  add(left(p), x1, z1, z2);
  add(x2, right(p), z1, z2);
  return pieces;
}
function simplify(list) {
  // Rejoin adjoining pieces when their union is a rectangle.
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    for (let j = i + 1; j < list.length; j++) {
      const q = list[j],
        x1 = Math.min(left(p), left(q)),
        x2 = Math.max(right(p), right(q)),
        z1 = Math.min(back(p), back(q)),
        z2 = Math.max(front(p), front(q));
      if ((x2 - x1) * (z2 - z1) !== area(p) + area(q)) continue;
      list[i] = { x: (x1 + x2) / 2, z: (z1 + z2) / 2, w: x2 - x1, d: z2 - z1 };
      list.splice(j, 1);
      return simplify(list);
    }
  }
  return list;
}
function connected(list) {
  const seen = new Set([list[0]]);
  for (const p of seen)
    for (const q of list) {
      const w = (p.w + q.w) / 2 - Math.abs(p.x - q.x),
        d = (p.d + q.d) / 2 - Math.abs(p.z - q.z);
      if (w >= 0 && d >= 0 && w + d > 0) seen.add(q);
    }
  return seen.size === list.length;
}
// Round the start edge relative to the strip, allowing odd cell counts to
// have half-cell centers and old saves to use translated grid origins.
export function roofSlice(t, x, z, count = 1) {
  const alongX = t.w >= t.d;
  const axis = alongX ? "x" : "z",
    span = alongX ? "w" : "d";
  const size = Math.min(t[span], Math.max(1, Math.round(count) || 1));
  if (size === t[span]) return { ...t };
  const start = t[axis] - t[span] / 2;
  const cursor = alongX ? x : z;
  const offset = Math.round(
    (Number.isFinite(cursor) ? cursor : t[axis]) - start - size / 2,
  );
  const center =
    start + Math.max(0, Math.min(t[span] - size, offset)) + size / 2;
  return { ...t, [axis]: center, [span]: size };
}
// A horizontal cut can leave several one-cell fragments that together
// contain a complete stair landing. Search across their internal seams.
function* cores(pieces) {
  const span = pieces.filter((p) => p.w >= 2 && p.d >= 2);
  yield* span;
  const x0 = Math.min(...pieces.map(left)),
    z0 = Math.min(...pieces.map(back));
  const w = Math.max(...pieces.map(right)) - x0,
    d = Math.max(...pieces.map(front)) - z0;
  if (!Number.isInteger(w) || !Number.isInteger(d) || w > 32 || d > 32) return;
  const grid = Array.from({ length: d }, () => new Uint8Array(w));
  for (const p of pieces) {
    if (![left(p) - x0, back(p) - z0, p.w, p.d].every(Number.isInteger)) return;
    for (let j = back(p) - z0; j < front(p) - z0; j++)
      grid[j].fill(1, left(p) - x0, right(p) - x0);
  }
  const options = [];
  for (let j = 0; j < d; j++) {
    const row = grid[j].slice();
    for (let k = j + 1; k < d; k++) {
      for (let i = 0; i < w; i++) row[i] &= grid[k][i];
      for (let i = 0; i < w;) {
        if (!row[i]) {
          i++;
          continue;
        }
        const start = i;
        while (row[i]) i++;
        if (i - start >= 2)
          options.push({
            x: x0 + (start + i) / 2,
            z: z0 + (j + k + 1) / 2,
            w: i - start,
            d: k - j + 1,
          });
      }
    }
  }
  yield* options.sort((a, b) => area(b) - area(a));
}

function rebase(next) {
  const { dx, dz, w, d } = next.plans[0];
  const shift = (p) => ({ ...p, dx: p.dx - dx, dz: p.dz - dz });
  return {
    ...next,
    x: next.x + dx,
    z: next.z + dz,
    w,
    d,
    plans: next.plans.map(shift),
    wings: next.wings.map(shift),
  };
}
// Changing from rectangular to wing geometry changes strip keys. Preserve
// the painted world areas before testing the new terrace route.
function terraceRoute(before, after, f) {
  if (before.sectionCovers?.[f]) {
    after.sectionCovers = { ...after.sectionCovers };
    delete after.sectionCovers[f];
    const strips = setback(after, f);
    for (const old of coverTiles(before, f))
      for (const strip of strips) {
        const patch = intersection(strip, old);
        if (patch)
          setCover(
            after,
            f,
            patch,
            isDeck(before, f, old),
            coverStyle(before, f, old),
          );
      }
  }
  return terraceAccess(after, f).reachable;
}
export function raiseSection(b, f, t, steps, all = [], top = false) {
  if (
    !t ||
    ![t.x, t.z, t.w, t.d].every(Number.isFinite) ||
    t.w < 1 ||
    t.d < 1 ||
    !Number.isInteger(f) ||
    f < 0 ||
    (f === 0 && steps !== -1) ||
    (top ? f !== b.floors || steps < 1 : f >= b.floors) ||
    !Number.isInteger(steps) ||
    !steps ||
    f + steps > 6 ||
    f + steps < (f === 0 ? -1 : 0)
  )
    return null;
  if (steps > 0) {
    let uncovered = [t];
    for (const p of top ? parts(b, f - 1) : setback(b, f))
      uncovered = uncovered.flatMap((q) => minus(q, p));
    if (uncovered.length) return null;
  }
  if (steps < 0 && f > 0) {
    // Lowering an overhang into empty space cannot create a roof.
    let unsupported = [t];
    for (const p of parts(b, f + steps))
      unsupported = unsupported.flatMap((q) => minus(q, p));
    if (unsupported.length) return null;
  }
  const next = { ...b, plans: [], wings: [...(b.wings || [])] };
  const local = (p) => ({ dx: p.x - b.x, dz: p.z - b.z, w: p.w, d: p.d });
  for (let i = 0; i < b.floors; i++) next.plans.push(local(parts(b, i)[0]));
  for (let j = 0; j < Math.abs(steps); j++) {
    const i = f + j * Math.sign(steps);
    const old = i < b.floors ? parts(b, i) : [];
    let pieces;
    if (steps > 0) {
      // Only add uncovered portions if an upper projection already exists.
      let extra = [t];
      for (const p of old) extra = extra.flatMap((q) => minus(q, p));
      pieces = [...old, ...extra];
    } else {
      pieces = old.flatMap((p) => minus(p, t));
      if (
        old.reduce((n, p) => n + area(p), 0) -
          pieces.reduce((n, p) => n + area(p), 0) !==
        area(t)
      )
        return null;
      for (let upper = i + 1; upper < next.floors; upper++)
        if (parts(next, upper).some((p) => minus(p, t)[0] !== p)) return null;
    }
    next.wings = next.wings.filter((w) => w.f !== i);
    if (!pieces.length) {
      if (i === 0 || i !== next.floors - 1) return null;
      next.plans.pop();
      next.floors--;
      if (next.flights) {
        next.flights = { ...next.flights };
        delete next.flights[i - 1];
      }
      continue;
    }
    simplify(pieces);
    const detached = !connected(pieces);
    if (detached && (!i || (steps > 0 ? t.w < 2 || t.d < 2 : connected(old))))
      return null;
    if (steps < 0 && j === Math.abs(steps) - 1) {
      for (const core of cores(pieces)) {
        const trial = {
          ...next,
          plans: [...next.plans],
          wings: [...next.wings],
        };
        trial.plans[i] = local(core);
        for (const p of simplify(pieces.flatMap((p) => minus(p, core))))
          trial.wings.push({ f: i, ...local(p) });
        const result = i === 0 ? rebase(trial) : trial;
        if (
          fits(result, all) &&
          !conflict(result) &&
          (!detached || terraceRoute(b, result, i))
        )
          return result;
      }
      return null;
    }
    const core = pieces.find((p) => p.w >= 2 && p.d >= 2);
    if (!core) return null;
    next.plans[i] = local(core);
    next.floors = Math.max(next.floors, i + 1);
    for (const p of pieces)
      if (p !== core) next.wings.push({ f: i, ...local(p) });
    if (detached && !terraceRoute(b, next, i)) return null;
  }
  if (next.floors < b.floors && b.flights)
    next.flights = Object.fromEntries(
      Object.entries(b.flights).filter(([i]) => Number(i) < next.floors - 1),
    );
  return fits(next, all) && !conflict(next) ? next : null;
}
