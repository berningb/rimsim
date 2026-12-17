import { edges } from "./shape.js";

const half = 0.7,
  eps = 1e-7;
const normal = (e) => (e.axis === "x" ? "z" : "x");
const clamp = (a, min, max) => Math.min(max, Math.max(min, a));
const world = (b, o) => ({ x: b.x + o.x, z: b.z + o.z });
const validFloor = (b, f) => Number.isInteger(f) && f >= 0 && f < b.floors;
const wide = (e) => e.max - e.min >= 2 * half - eps;
const center = (e, t) => clamp(t, e.min + half, e.max - half);
function local(b, f, e, along, id) {
  const q = { [e.axis]: along, [normal(e)]: e.at };
  return { id, f, x: q.x - b.x, z: q.z - b.z, side: e.side };
}
function wall(b, o) {
  if (!validFloor(b, o.f)) return;
  const p = world(b, o);
  return edges(b, o.f).find(
    (e) =>
      e.side === o.side &&
      wide(e) &&
      Math.abs(e.at - p[normal(e)]) < eps &&
      Math.abs(center(e, p[e.axis]) - p[e.axis]) < eps,
  );
}
function free(p, f, others, key) {
  return !others.some(
    (o) =>
      o.key !== key &&
      o.f === f &&
      Math.hypot(p.x - o.x, p.z - o.z) < 1.5 - eps,
  );
}

// Divide the wall into exterior and shared spans. A door belongs entirely
// to one span, including when only part of the wall touches a neighbor.
function span(buildings, b, f, e, t) {
  let min = e.min,
    max = e.max,
    other = null;
  for (const c of buildings) {
    if (c.id === b.id || c.floors <= f) continue;
    for (const v of edges(c, f)) {
      if (v.side !== (e.side + 2) % 4 || Math.abs(v.at - e.at) > eps) continue;
      if (v.max <= t) min = Math.max(min, v.max);
      else if (v.min >= t) max = Math.min(max, v.min);
      else {
        min = Math.max(min, v.min);
        max = Math.min(max, v.max);
        other = c.id;
      }
    }
  }
  min += half;
  max -= half;
  if (t < min - eps || t > max + eps) return null;
  return { min, max, b: other };
}
export function resolveDoors(buildings, automatic = []) {
  const result = automatic.slice();
  for (const b of buildings)
    for (const o of b.entries || []) {
      const e = wall(b, o);
      if (!e) continue;
      const p = world(b, o);
      if (!free(p, o.f, result, o.id)) continue;
      const s = span(buildings, b, o.f, e, p[e.axis]);
      if (!s) continue;
      result.push({
        ...p,
        ...s,
        a: b.id,
        f: o.f,
        axis: e.axis,
        manual: true,
        owner: b.id,
        key: o.id,
      });
    }
  return result;
}
function clear(b, o, openings) {
  const p = world(b, o);
  return (
    free(p, o.f, openings, o.id) &&
    free(
      p,
      o.f,
      (b.entries || []).map((v) => ({ ...world(b, v), key: v.id, f: v.f })),
      o.id,
    )
  );
}
export function addEntry(b, f, edge, along, id, openings = []) {
  if (
    !validFloor(b, f) ||
    !edge ||
    !Number.isFinite(along) ||
    b.entries?.some((o) => o.id === id)
  )
    return false;
  const e = edges(b, f).find(
    (e) =>
      wide(e) &&
      e.side === edge.side &&
      e.at === edge.at &&
      e.min === edge.min &&
      e.max === edge.max,
  );
  if (!e) return false;
  const o = local(b, f, e, center(e, along), id);
  if (!clear(b, o, openings)) return false;
  b.entries = [...(b.entries || []), o];
  return true;
}
export function moveEntry(b, key, along, openings = []) {
  const old = b.entries?.find((o) => o.id === key);
  if (!old || !Number.isFinite(along)) return false;
  const e = wall(b, old);
  if (!e) return false;
  const span = openings.find((o) => o.key === key && o.manual);
  const t = span ? clamp(along, span.min, span.max) : center(e, along);
  const o = local(b, old.f, e, t, key);
  if (!clear(b, o, openings)) return false;
  b.entries = b.entries.map((v) => (v === old ? o : v));
  return true;
}
export function removeEntry(b, key) {
  if (!b.entries?.some((o) => o.id === key)) return false;
  b.entries = b.entries.filter((o) => o.id !== key);
  return true;
}
export function refitEntries(old, b) {
  if (!old.entries) return;
  b.entries = old.entries
    .filter((o) => validFloor(b, o.f))
    .map((o) => {
      const p = world(old, o);
      let nearest = null,
        distance = Infinity;
      for (const e of edges(b, o.f)) {
        if (e.side !== o.side || !wide(e)) continue;
        const t = center(e, p[e.axis]);
        const d = Math.hypot(t - p[e.axis], e.at - p[normal(e)]);
        if (d < distance) {
          distance = d;
          nearest = local(b, o.f, e, t, o.id);
        }
      }
      return nearest || { ...o, x: p.x - b.x, z: p.z - b.z };
    });
}
export function turnEntries(b) {
  if (b.entries)
    b.entries = b.entries.map((o) => ({
      ...o,
      x: -o.z,
      z: o.x,
      side: (o.side + 1) % 4,
    }));
}
