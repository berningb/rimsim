import { flowWater, occupiedWater } from "./hydrology.js";
export { waterTiles } from "./hydrology.js";
import { parts } from "./shape.js";
import { snapProp } from "./propBrush.js";

export function waterCell({ x, z }) {
  return { x: Math.floor(x) + 0.5, z: Math.floor(z) + 0.5 };
}
export function hasWater(m, point) {
  const { x, z } = waterCell(point);
  return !!m.water?.some((t) => t.x === x && t.z === z);
}
const key = (p) => p.x + "," + p.z;
const bedKey = (p) => Math.floor(p.x) + "," + Math.floor(p.z);
const aquatic = (p) => !p.parent && (p.type === "bridge" || p.type === "lily");

export function waterSpot(v, point) {
  if (v.type !== "bridge") return waterCell(point);
  return { x: snapProp(v, "x", point.x), z: snapProp(v, "z", point.z) };
}

export function freeWater(m, v) {
  const water = new Set((m.water || []).map(key));
  for (const p of m.p || [])
    if (aquatic(p) && (!v.id || p.id !== v.id))
      for (const t of occupiedWater(p)) water.delete(key(t));
  let any = false;
  for (const t of occupiedWater(v)) {
    if (!water.has(key(t))) return false;
    any = true;
  }
  return any;
}

// Visit crossed cells in order. At an exact corner choose one intervening
// cell consistently in both directions, keeping diagonal strokes connected.
function* cells(from, to) {
  let { x, z } = waterCell(from);
  const end = waterCell(to);
  const dx = to.x - from.x,
    dz = to.z - from.z,
    sx = Math.sign(dx),
    sz = Math.sign(dz);
  yield { x, z };
  while (x !== end.x || z !== end.z) {
    const tx = x === end.x ? Infinity : (x + sx * 0.5 - from.x) / dx;
    const tz = z === end.z ? Infinity : (z + sz * 0.5 - from.z) / dz;
    if (Math.abs(tx - tz) < 1e-10 ? sx > 0 : tx < tz) x += sx;
    else z += sz;
    yield { x, z };
  }
}

export function paintStroke(
  m,
  type,
  from,
  to,
  r = 0,
  uid = () => crypto.randomUUID(),
) {
  const explicitDab = from == null || to == null;
  from ??= to;
  to ??= from;
  if (
    !["water", "bridge", "lily", "erase"].includes(type) ||
    ![from?.x, from?.z, to?.x, to?.z].every(
      (n) => Number.isFinite(n) && Math.abs(n) < Number.MAX_SAFE_INTEGER / 2,
    )
  )
    return false;
  const wet = new Set((m.water || []).map(key));
  const flowing = new Map(
    (m.water || []).filter((t) => t.flow).map((t) => [key(t), t]),
  );
  const props = (m.p || []).filter(aquatic);
  if (type === "erase") {
    const removed = new Set();
    for (const t of cells(from, to)) removed.add(key(t));
    const keep = (t) => !removed.has(key(t));
    const water = (m.water || []).filter(keep);
    const dry = (m.dryWater || []).filter(keep);
    const remaining = (m.p || []).filter(
      (p) => !aquatic(p) || [...occupiedWater(p)].every(keep),
    );
    if (
      water.length === (m.water?.length || 0) &&
      dry.length === (m.dryWater?.length || 0) &&
      remaining.length === (m.p?.length || 0)
    )
      return false;
    for (const t of m.water || []) {
      if (!keep(t) && m.heights?.[bedKey(t)] < 0)
        (m.waterStops ??= {})[bedKey(t)] = true;
    }
    if (dry.length) m.dryWater = dry;
    else delete m.dryWater;
    m.water = water;
    m.p = remaining;
    flowWater(m);
    return true;
  }
  const ground = (m.b || []).flatMap((b) => parts(b, 0));
  const occupants = new Map();
  for (const p of props)
    for (const t of occupiedWater(p)) occupants.set(key(t), p);
  const turn = ((r % 4) + 4) % 4;
  let changed = false;
  for (const t of cells(from, to)) {
    const k = key(t);
    if (
      type === "water"
        ? (wet.has(k) && !flowing.has(k)) || m.heights?.[bedKey(t)] > 0
        : !wet.has(k)
    )
      continue;
    if (
      ground.some(
        (b) =>
          Math.abs(t.x - b.x) < (b.w + 1) / 2 &&
          Math.abs(t.z - b.z) < (b.d + 1) / 2,
      )
    )
      continue;
    if (type === "water") {
      if (m.waterStops) delete m.waterStops[bedKey(t)];
      if (flowing.has(k)) {
        delete flowing.get(k).flow;
        flowing.delete(k);
      } else (m.water ??= []).push(t);
      wet.add(k);
    } else {
      const old = occupants.get(k);
      if (
        old?.spanX ||
        old?.spanZ ||
        Number.isInteger(old?.x) ||
        Number.isInteger(old?.z)
      )
        continue;
      if (old && old.type !== type && !explicitDab) continue;
      if (old?.type === type && old.r === turn) continue;
      if (old) {
        old.type = type;
        old.r = turn;
      } else (m.p ??= []).push({ ...t, id: uid(), type, r: turn });
    }
    changed = true;
  }
  if (changed && type === "water") flowWater(m);
  return changed;
}
