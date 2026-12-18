import { raiseSection } from "./raiseSection.js";
import { setCover } from "./sectionCover.js";
import { floorAt } from "./storeys.js";

function validRect(t) {
  return (
    Number.isFinite(t?.x) &&
    Number.isFinite(t.z) &&
    Number.isInteger(t.w) &&
    Number.isInteger(t.d) &&
    t.w > 0 &&
    t.d > 0
  );
}

// Snap relative to this roof, including translated and odd-width buildings.
// Both the starting and ending cell count, even in a reversed drag.
export function roofRect(t, start, end = start) {
  if (!validRect(t)) return null;
  const result = {};
  for (const [axis, size] of [
    ["x", "w"],
    ["z", "d"],
  ]) {
    if (!Number.isFinite(start?.[axis]) || !Number.isFinite(end?.[axis]))
      return null;
    const origin = t[axis] - t[size] / 2;
    const cell = (p) =>
      Math.max(0, Math.min(t[size] - 1, Math.floor(p[axis] - origin)));
    const a = cell(start),
      b = cell(end);
    result[axis] = origin + (a + b + 1) / 2;
    result[size] = Math.abs(a - b) + 1;
  }
  return result;
}

// Choose the closest two-cell door frontage on each room. If their
// spans overlap by two cells, both endpoints share that coordinate.
function walkAxis(a, b, axis, size) {
  const lo = (p) => p[axis] - p[size] / 2 + 1;
  const hi = (p) => p[axis] + p[size] / 2 - 1;
  const start = Math.max(lo(a), Math.min(hi(a), lo(b)));
  return [start, Math.max(lo(b), Math.min(hi(b), start))];
}

function raiseWithWalk(b, f, t, all) {
  const core = floorAt(b, f);
  if (Math.min(t.w, t.d, core.w, core.d) < 2) return null;
  const [x, u] = walkAxis(core, t, "x", "w");
  const [z, v] = walkAxis(core, t, "z", "d");
  // Try both elbows. setCover clips the walk to supported roof strips,
  // and raiseSection checks the resulting doors, route and building fit.
  for (const [row, col] of [
    [z, u],
    [v, x],
  ]) {
    const trial = { ...b };
    if (x !== u)
      setCover(
        trial,
        f,
        { x: (x + u) / 2, z: row, w: Math.abs(u - x) + 2, d: 2 },
        true,
      );
    if (z !== v)
      setCover(
        trial,
        f,
        { x: col, z: (z + v) / 2, w: 2, d: Math.abs(v - z) + 2 },
        true,
      );
    const result = raiseSection(trial, f, t, 1, all);
    if (result) return result;
    if (x === u || z === v) break;
  }
  return null;
}

export function roofArrowAction(b, patch, dir, all = [], onAddWalk) {
  if (!b || !patch || (dir !== 1 && dir !== -1)) return null;
  const { f, t, top } = patch;
  if (
    !validRect(t) ||
    !Number.isInteger(f) ||
    f < 1 ||
    f > b.floors ||
    Boolean(top) !== (f === b.floors)
  )
    return null;
  const base = floorAt(b, f - 1);
  for (const [axis, size] of [
    ["x", "w"],
    ["z", "d"],
  ]) {
    const offset = t[axis] - base[axis] + (base[size] - t[size]) / 2;
    if (Math.abs(offset - Math.round(offset)) > 1e-6) return null;
  }
  // The roof plane at f covers floor f-1; a downward step removes
  // occupied cells there, whereas an upward step adds cells at f.
  if (dir < 0) return raiseSection(b, f - 1, t, -1, all, false);
  const raised = raiseSection(b, f, t, 1, all, top);
  if (raised || top) return raised;
  const connected = raiseWithWalk(b, f, t, all);
  if (connected) onAddWalk?.();
  return connected;
}
