import { raiseSection } from "./raiseSection.js";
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

export function roofArrowAction(b, patch, dir, all = []) {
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
  return raiseSection(b, f, t, 1, all, top);
}
