import { fits } from "./footprint.js";
import { access, conflict, overlaps } from "./access.js";
import { propSize } from "./propResize.js";
import { entrances } from "./entrances.js";
import { rebaseFinishes } from "./tilePaint.js";
import { shared } from "./storeys.js";

const floorFields = [
  "windows",
  "cornerStyles",
  "wallCells",
  "wallFinishes",
  "floorCells",
  "floorFinishes",
];

const remap = (obj, key) =>
  Object.fromEntries(Object.entries(obj).map(([k, v]) => [key(k), v]));

// Freeze the old automatic poses before their link indices change. Find a
// clear connection through the new level without moving existing flights.
function connect(m, b, next, f) {
  next.flights = {};
  for (let i = 0; i < b.floors - 1; i++)
    next.flights[i + (i >= f ? 1 : 0)] = b.flights?.[i] ?? access(b, i).pose;
  return placeConnection(m, b, next, f);
}
function placeConnection(m, b, next, f) {
  const obstacles = [];
  for (const p of m.p || []) {
    if (p.parent !== b.id || (p.f ?? 0) !== f || p.host) continue;
    const size = propSize(p),
      r = p.r & 1;
    obstacles.push({ ...p, u: size[r] / 2, v: size[1 - r] / 2 });
  }
  const front = [
    "cottage",
    "shop",
    "bakery",
    "inn",
    "tower",
    "studio",
    "bastion",
    "forttower",
  ].includes(b.type);
  for (const o of entrances(
    { ...m, p: m.p || [] },
    { [b.type]: [0, 0, 0, front] },
  )) {
    if (o.f === f && (o.a === b.id || o.b === b.id))
      obstacles.push({ ...o, u: 0.82, v: 0.82 });
  }
  function tryFlight(a) {
    const run = a.rect(0, a.stair ? 3.42 : 1.06);
    if (obstacles.some((o) => overlaps(o, run))) return false;
    next.flights[f] = a.pose;
    return !conflict(next);
  }
  const first = access(next, f);
  const base = shared(next, f);
  // Prefer connecting to the existing ladder above, even on an offset plan.
  if (!first.stair && f + 1 < next.floors - 1) {
    const upper = access(next, f + 1);
    const dx = upper.x - base.x,
      dz = upper.z - base.z;
    const [u, v] = [
      [dx, dz],
      [dz, -dx],
      [-dx, -dz],
      [-dz, dx],
    ][upper.r];
    if (
      !upper.stair &&
      tryFlight(access(next, f, { turn: upper.pose.turn, u, v }))
    )
      return true;
  }
  if (tryFlight(first)) return true;
  for (const offset of [0, 2, 1, 3]) {
    const turn = (first.pose.turn + offset) % 4;
    const a = access(next, f, { turn, u: -100, v: -100 });
    const c = access(next, f, { turn, u: 100, v: 100 });
    for (let u = a.pose.u; u < c.pose.u + 0.25; u += 0.25)
      for (let v = a.pose.v; v < c.pose.v + 0.25; v += 0.25)
        if (tryFlight(access(next, f, { turn, u, v }))) return true;
  }
  return false;
}

export function insertFloor(m, b, f) {
  if (
    !m?.b?.includes(b) ||
    !Number.isInteger(f) ||
    f < 0 ||
    f >= b.floors ||
    b.floors >= 6
  )
    return false;
  const shift = (i) => (i > f ? +i + 1 : +i);
  const key = (k) => k.replace(/^\d+(?=:|$)/, shift);
  const next = { ...b, floors: b.floors + 1 };
  next.plans = Array.from({ length: b.floors }, (_, i) => ({
    ...(b.plans?.[i] ?? { dx: 0, dz: 0, w: b.w, d: b.d }),
  }));
  next.plans.splice(f + 1, 0, { ...next.plans[f] });
  if (b.wings)
    next.wings = b.wings.flatMap((p) =>
      p.f === f ? [p, { ...p, f: f + 1 }] : [{ ...p, f: shift(p.f) }],
    );
  if (!fits(next, m.b)) return false;
  if (b.entries) next.entries = b.entries.map((p) => ({ ...p, f: shift(p.f) }));
  for (const field of [
    "terraces",
    "roofStyles",
    "roofCells",
    "roofFinishes",
    ...floorFields,
  ])
    if (b[field]) next[field] = remap(b[field], key);
  if (b.sectionCovers)
    next.sectionCovers = Object.fromEntries(
      Object.entries(b.sectionCovers).map(([i, c]) => [
        shift(i),
        remap(c, key),
      ]),
    );
  next.roomLevels = { ...b.roomLevels };
  for (let i = f + 1; i < b.floors; i++)
    next.roomLevels[i + 1] = b.roomLevels?.[i] ?? i;
  delete next.roomLevels[f + 1];
  if (!connect(m, b, next, f)) return false;

  const prefix = b.id + ":";
  const propKey = (id) =>
    id?.startsWith(prefix) ? prefix + key(id.slice(prefix.length)) : id;
  const doorKey = (id) =>
    id.replace(/^([^:]+):([^:]+):([xz]):floor(\d+)$/, (s, a, c, axis, i) =>
      a === b.id || c === b.id ? [a, c, axis, "floor" + shift(i)].join(":") : s,
    );
  const props = (m.p || []).map((p) => {
    if (p.parent !== b.id || !(p.f > f)) return p;
    const q = { ...p, f: p.f + 1, id: propKey(p.id) };
    if (q.host) q.host = propKey(q.host);
    return q;
  });
  const updates = { p: props };
  if (m.mods) updates.mods = remap(m.mods, propKey);
  for (const field of ["offsets", "hiddenDoors"])
    if (m[field]) updates[field] = remap(m[field], doorKey);
  Object.assign(b, next);
  Object.assign(m, updates);
  return true;
}

// Keep all retained storeys in world space. If floor zero is removed,
// the new base may have a different size and origin.
export function removeFloor(m, b, f) {
  if (
    !m?.b?.includes(b) ||
    b.floors <= 1 ||
    !Number.isInteger(f) ||
    f < 0 ||
    f >= b.floors
  )
    return false;
  const shift = (i) => (+i > f ? +i - 1 : +i);
  const key = (k) => k.replace(/^\d+(?=:|$)/, shift);
  const plans = Array.from(
    { length: b.floors },
    (_, i) => b.plans?.[i] ?? { dx: 0, dz: 0, w: b.w, d: b.d },
  );
  plans.splice(f, 1);
  const { dx, dz, w, d } = plans[0];
  const next = {
    ...b,
    x: b.x + dx,
    z: b.z + dz,
    w,
    d,
    floors: b.floors - 1,
    plans: plans.map((q) => ({ ...q, dx: q.dx - dx, dz: q.dz - dz })),
    flights: {},
    roomLevels: {},
  };
  for (const field of ["entries", "wings"])
    if (b[field])
      next[field] = b[field]
        .filter((q) => q.f !== f)
        .map((q) => ({
          ...q,
          f: shift(q.f),
          ...(field === "entries"
            ? { x: q.x - dx, z: q.z - dz }
            : { dx: q.dx - dx, dz: q.dz - dz }),
        }));
  if (!fits(next, m.b)) return false;
  for (let i = 0; i < b.floors; i++) {
    if (i !== f) next.roomLevels[shift(i)] = b.roomLevels?.[i] ?? i;
    if (i < b.floors - 1 && i !== f && i !== f - 1)
      next.flights[shift(i)] = b.flights?.[i] ?? access(b, i).pose;
  }
  const retain = (obj, index) =>
    Object.fromEntries(
      Object.entries(obj).filter(([k]) => Number(k.split(":")[0]) !== index),
    );
  for (const field of floorFields)
    if (b[field]) next[field] = remap(retain(b[field], f), key);
  const roofIndex = f === 0 || f === next.floors ? f + 1 : f;
  for (const field of ["terraces", "roofStyles", "roofCells", "roofFinishes"])
    if (b[field]) next[field] = remap(retain(b[field], roofIndex), key);
  if (b.sectionCovers) {
    const [u, v] = [
      [dx, dz],
      [dz, -dx],
      [-dx, -dz],
      [-dz, dx],
    ][b.r & 3];
    next.sectionCovers = {};
    for (const [i, c] of Object.entries(retain(b.sectionCovers, roofIndex))) {
      const t = remap(c, key);
      if (t.patches)
        t.patches = t.patches.map((p) => ({ ...p, x: p.x - u, z: p.z - v }));
      next.sectionCovers[shift(i)] = t;
    }
  }
  rebaseFinishes({ ...next, x: b.x, z: b.z }, next);
  const prefix = b.id + ":";
  const propKey = (id) =>
    id?.startsWith(prefix) ? prefix + key(id.slice(prefix.length)) : id;
  const updates = {
    p: (m.p || [])
      .filter((p) => p.parent !== b.id || (p.f ?? 0) !== f)
      .map((p) => {
        if (p.parent !== b.id || !(p.f > f)) return p;
        const q = { ...p, id: propKey(p.id), f: p.f - 1 };
        if (q.host) q.host = propKey(q.host);
        return q;
      }),
  };
  if (m.mods)
    updates.mods = remap(
      Object.fromEntries(
        Object.entries(m.mods).filter(([k]) => !k.startsWith(prefix + f + ":")),
      ),
      propKey,
    );
  for (const field of ["offsets", "hiddenDoors"])
    if (m[field]) {
      updates[field] = {};
      for (let [k, val] of Object.entries(m[field])) {
        const match = /^([^:]+):([^:]+):([xz])(?::floor(\d+))?$/.exec(k);
        if (match && (match[1] === b.id || match[2] === b.id)) {
          const i = Number(match[4] || 0);
          if (i === f) continue;
          k =
            match.slice(1, 4).join(":") + (shift(i) ? ":floor" + shift(i) : "");
        }
        updates[field][k] = val;
      }
    }
  if (f > 0 && f < next.floors) {
    const draft = { ...m, ...updates, b: m.b.map((q) => (q === b ? next : q)) };
    next.flights[f - 1] = access(b, f - 1).pose;
    if (!placeConnection(draft, next, next, f - 1)) return false;
  }
  if (conflict(next)) return false;
  Object.assign(b, next);
  Object.assign(m, updates);
  return true;
}
