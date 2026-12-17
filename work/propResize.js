import { sizes } from "./layout.js";
import { clampAnchor } from "./tabletop.js";
import { canRest } from "./stacking.js";

const types = new Set(["table", "desk", "counter", "bench", "bridge"]);
export function propSize(v) {
  const [w, d] = v.type === "bench" ? [2, 1] : (sizes[v.type] ?? [1, 1]);
  return [v.spanX ?? w, v.spanZ ?? d];
}

export function resizeProp(original, side, delta) {
  const next = { ...original };
  if (!types.has(original.type) || !Number.isFinite(delta)) return next;
  const axis = side % 2 ? "x" : "z";
  const index = ((original.r || 0) + side + 1) % 2;
  const field = index ? "spanZ" : "spanX";
  const base = propSize({ type: original.type })[index];
  const steps = Math.round(propSize(original)[index] - base);
  // Integer steps retain the fractional clearance of each stock model.
  const count = Math.max(Math.ceil(0.5 - base), steps + Math.round(delta));
  if (count === 0) delete next[field];
  else next[field] = base + count;
  next[axis] += ((side === 0 || side === 3 ? 1 : -1) * (count - steps)) / 2;
  return next;
}

// Return false without changing any children if the edge would crush them together.
export function refitDecor(original, resized, items) {
  if (original.id == null) return true;
  const children = items.filter((p) => p.host === original.id);
  const moved = [];
  for (const p of children) {
    const pose = clampAnchor(resized, p);
    if (!pose) return false;
    const q = { ...p, ...pose };
    if (!canRest(q, moved)) return false;
    moved.push(q);
  }
  children.forEach((p, i) => Object.assign(p, moved[i]));
  return true;
}
