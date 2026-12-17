import { snapshot, instantiate, commitCopy } from "./clipboard.js";
import { fits, bounds } from "./footprint.js";
import { contains } from "./shape.js";
import { inside } from "./storeys.js";
import { coverTiles, isDeck } from "./sectionCover.js";
import { fields } from "./stacking.js";
import { propSize } from "./propResize.js";

const door = /^([^:]+):([^:]+):([xz])(:floor\d+)?$/;
function extent(v) {
  if (v.w) return Array.from({ length: v.floors }, (_, f) => bounds(v, f));
  const size = propSize(v),
    r = v.r & 1;
  return [{ x: v.x, z: v.z, w: size[r], d: size[1 - r] }];
}

export function snapshotGroup(m, objects) {
  const chosen = new Map();
  for (const v of objects)
    if (v?.id && !v.flight && !v.door && !v.window) chosen.set(v.id, v);
  const parents = new Map(m.p.map((p) => [p.id, p.host]));
  function included(v) {
    if (chosen.has(v.parent)) return true;
    for (
      let id = v.host, n = 0;
      id && n <= parents.size;
      n++, id = parents.get(id)
    )
      if (chosen.has(id)) return true;
    return false;
  }
  const roots = [...chosen.values()].filter((v) => !included(v));
  if (!roots.length) return null;
  const snaps = roots.map((v) => snapshot({ ...m, mods: m.mods || {} }, v));
  const boxes = roots.flatMap(extent);
  function center(axis, span) {
    return (
      (Math.min(...boxes.map((p) => p[axis] - p[span] / 2)) +
        Math.max(...boxes.map((p) => p[axis] + p[span] / 2))) /
      2
    );
  }
  const houses = new Set(roots.filter((v) => v.w).map((v) => v.id));
  function shared(data) {
    return Object.fromEntries(
      Object.entries(data || {}).filter(([key]) => {
        const match = door.exec(key);
        return match && houses.has(match[1]) && houses.has(match[2]);
      }),
    );
  }
  return {
    snaps,
    x: center("x", "w"),
    z: center("z", "d"),
    offsets: shared(m.offsets),
    hiddenDoors: shared(m.hiddenDoors),
  };
}

// Move the complete selection by one integral vector so mixed odd/even
// footprint sizes retain grid alignment and shared walls stay together.
function nearest(x, z, free) {
  const ox = Math.round(x),
    oz = Math.round(z);
  if (free(ox, oz)) return { x: ox, z: oz };
  let score = Infinity,
    best = null;
  function check(dx, dz) {
    const a = ox + dx,
      b = oz + dz,
      d = Math.hypot(a - x, b - z);
    if (d < score && free(a, b)) {
      best = { x: a, z: b };
      score = d;
    }
  }
  for (let r = 1; r <= 32 && r - 0.5 < score; r++) {
    for (let k = -r; k < r; k++) {
      check(r, k);
      check(-r, -k);
      check(k, -r);
      check(-k, r);
    }
  }
  return best;
}

export function pasteGroup(
  m,
  group,
  point,
  uid,
  allowed = () => true,
  exact = false,
  moving = false,
) {
  if (
    !group?.snaps?.length ||
    ![point?.x, point?.z, group.x, group.z].every(Number.isFinite)
  )
    return null;
  const roots = group.snaps.map((s) =>
    instantiate(s, moving ? () => s.v.id : uid),
  );
  // A short move can overlap the original selection. Its previous footprint
  // is vacant only for this validation pass, never for a Shift-copy.
  let fixed = m;
  if (moving) {
    const ids = new Set(
      group.snaps.flatMap((s) => [s.v.id, ...s.children.map((p) => p.id)]),
    );
    fixed = {
      ...m,
      b: m.b.filter((v) => !ids.has(v.id)),
      p: m.p.filter((v) => !ids.has(v.id)),
    };
  }
  const houses = roots.filter((v) => v.w);
  const parent =
    !houses.length && point.parent
      ? m.b.find((v) => v.id === point.parent)
      : null;
  const f = parent ? (point.f ?? 0) : 0;
  if (
    !houses.length &&
    point.parent &&
    (!parent || !Number.isInteger(f) || f < 0 || f >= parent.floors)
  )
    return null;
  const decks = parent
    ? coverTiles(parent, f).filter((t) => isDeck(parent, f, t))
    : [];
  for (const v of roots) {
    if (v.w) {
      if (!moving && v.entries)
        v.entries = v.entries.map((e) => ({ ...e, id: uid() }));
      continue;
    }
    for (const field of fields) delete v[field];
    v.parent = parent?.id;
    v.f = f;
  }
  const free = (dx, dz) => {
    for (const [i, v] of roots.entries()) {
      v.x = group.snaps[i].v.x + dx;
      v.z = group.snaps[i].v.z + dz;
      if (v.w) continue;
      if (!allowed(v, fixed)) return false;
      if (
        parent &&
        !contains(parent, f, v.x, v.z) &&
        !decks.some((t) => inside(t, v.x, v.z))
      )
        return false;
      if (!parent && fixed.b.some((b) => contains(b, 0, v.x, v.z, 0.01)))
        return false;
      if (
        fixed.p.some(
          (p) =>
            !p.host &&
            p.parent === v.parent &&
            (p.f || 0) === f &&
            Math.hypot(p.x - v.x, p.z - v.z) < 0.45,
        )
      )
        return false;
    }
    return houses.every((v) => fits(v, fixed.b));
  };
  const x = Math.round(point.x - group.x),
    z = Math.round(point.z - group.z);
  const shift = exact
    ? free(x, z)
      ? { x, z }
      : null
    : nearest(point.x - group.x, point.z - group.z, free);
  if (!shift) return null;
  const staged = { b: [], p: [], mods: {} };
  const ids = new Map();
  for (const [i, v] of roots.entries()) {
    const s = group.snaps[i];
    v.x = s.v.x + shift.x;
    v.z = s.v.z + shift.z;
    ids.set(s.v.id, v.id);
    let child = 0;
    commitCopy(staged, s, v, moving ? () => s.children[child++].id : uid);
    if (moving && s.v.auto) staged.mods[v.id] = true;
  }
  // Offsets are absolute coordinates along the wall. Hidden-door flags
  // are keyed by the same pair, but have no coordinate to translate.
  for (const field of ["offsets", "hiddenDoors"]) {
    for (const [key, value] of Object.entries(group[field])) {
      const [, a, b, axis, suffix = ""] = door.exec(key);
      const newKey =
        [ids.get(a), ids.get(b)].sort().join(":") + ":" + axis + suffix;
      (m[field] ??= {})[newKey] =
        field === "offsets" ? value + shift[axis] : value;
    }
  }
  for (const key of ["b", "p"]) {
    if (!moving) m[key].push(...staged[key]);
    else {
      const updates = new Map(staged[key].map((v) => [v.id, v]));
      m[key] = m[key].map((v) => {
        const next = updates.get(v.id);
        updates.delete(v.id);
        return next || v;
      });
      m[key].push(...updates.values());
    }
  }
  Object.assign((m.mods ??= {}), staged.mods);
  return roots.map((v) => v.id);
}
