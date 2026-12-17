import { gridDelta } from "./grid.js";
import { doors } from "./layout.js";
export function floorAt(b, f) {
  const t = b.plans?.[f];
  return t ? { ...b, x: b.x + t.dx, z: b.z + t.dz, w: t.w, d: t.d } : b;
}
export function shared(b, f) {
  const a = floorAt(b, f),
    c = floorAt(b, f + 1);
  const l = Math.max(a.x - a.w / 2, c.x - c.w / 2),
    r = Math.min(a.x + a.w / 2, c.x + c.w / 2);
  const n = Math.max(a.z - a.d / 2, c.z - c.d / 2),
    s = Math.min(a.z + a.d / 2, c.z + c.d / 2);
  return { ...b, x: (l + r) / 2, z: (n + s) / 2, w: r - l, d: s - n };
}
export function resizeFloor(b, f, axis, dim, sign, delta) {
  const plans = Array.from({ length: b.floors }, (_, i) => {
    const t = floorAt(b, i);
    return { w: t.w, d: t.d, dx: t.x - b.x, dz: t.z - b.z };
  });
  const t = plans[f],
    n = Math.max(2, Math.min(32, t[dim] + sign * gridDelta(delta)));
  t["d" + axis] += (sign * (n - t[dim])) / 2;
  t[dim] = n;
  const { dx, dz, w, d } = plans[0];
  for (const plan of plans) {
    plan.dx -= dx;
    plan.dz -= dz;
  }
  return { ...b, x: b.x + dx, z: b.z + dz, w, d, plans };
}
export function rotated(b) {
  return {
    ...b,
    w: b.d,
    d: b.w,
    r: (b.r + 1) % 4,
    plans: b.plans?.map((t) => ({ w: t.d, d: t.w, dx: -t.dz, dz: t.dx })),
  };
}
// A setback leaves a roof or terrace at the next floor. A standalone
// open room has no top roof, so a neighboring overhang may cover it.
const roofed = new Set(["cottage", "bakery", "inn", "shop", "studio", "tower"]);
export function coversNextLevel(building, floor) {
  return floor + 1 < building.floors || roofed.has(building.type);
}
function intersects(a, c) {
  return (
    Math.abs(a.x - c.x) < (a.w + c.w) / 2 - 0.001 &&
    Math.abs(a.z - c.z) < (a.d + c.d) / 2 - 0.001
  );
}
export function fits(b, all) {
  if (!Number.isInteger(b.floors) || b.floors < 1 || b.floors > 6) return false;
  for (let i = 0; i < b.floors; i++) {
    let a = floorAt(b, i);
    if (
      ![a.x, a.z, a.w, a.d].every(Number.isFinite) ||
      a.w < 2 ||
      a.d < 2 ||
      a.w > 32 ||
      a.d > 32
    )
      return false;
    if (i) {
      const t = shared(b, i - 1);
      if (t.w < 2 || t.d < 2) return false;
    }
    for (const other of all) {
      if (other.id === b.id || other.floors < i) continue;
      if (other.floors > i && intersects(a, floorAt(other, i))) return false;
      // Check both directions so moving the lower building is equivalent
      // to moving the building with the projecting upper floor.
      if (
        i > 0 &&
        coversNextLevel(other, i - 1) &&
        intersects(a, floorAt(other, i - 1))
      )
        return false;
      if (
        other.floors > i + 1 &&
        coversNextLevel(b, i) &&
        intersects(a, floorAt(other, i + 1))
      )
        return false;
    }
  }
  return true;
}
export function perLevelDoors(all, offsets = {}) {
  const out = [];
  for (let f = 0; f < 6; f++) {
    let rooms = all.filter((b) => b.floors > f).map((b) => floorAt(b, f));
    const suffix = f ? ":floor" + f : "";
    for (const o of doors(rooms)) {
      const key = o.key + suffix;
      if (Number.isFinite(offsets[key]))
        o[o.axis] = Math.max(o.min, Math.min(o.max, offsets[key]));
      out.push({ ...o, key, f });
    }
  }
  return out;
}
// Split the uncovered footprint into disjoint strips, including L-shaped setbacks.
export function setback(b, f) {
  if (f < 1) return [];
  const a = floorAt(b, f - 1),
    c = floorAt(b, f),
    s = shared(b, f - 1);
  const strips = [];
  for (const [axis, size, other, dim] of [
    ["z", "d", "x", "w"],
    ["x", "w", "z", "d"],
  ]) {
    for (const sign of [-1, 1]) {
      const start = c[axis] + (sign * c[size]) / 2,
        end = a[axis] + (sign * a[size]) / 2;
      const depth = sign * (end - start);
      if (depth <= 0.001) continue;
      const base = axis === "z" ? a : s;
      strips.push({
        [axis]: (start + end) / 2,
        [size]: depth,
        [other]: base[other],
        [dim]: base[dim],
        axis,
        sign,
        depth,
        side: axis === "z" ? (sign > 0 ? 0 : 2) : sign > 0 ? 3 : 1,
        exit: s[other],
      });
    }
  }
  return strips;
}
export function inside(t, x, z, pad = 0) {
  return (
    Math.abs(x - t.x) <= t.w / 2 - pad && Math.abs(z - t.z) <= t.d / 2 - pad
  );
}
