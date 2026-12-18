import { navigation } from "./indoor.js";
import { elevation } from "./terrainEdit.js";
import { edges, parts } from "./shape.js";
import { toLocal, toWorld } from "./diagonal.js";
import { footprintSize } from "./propBrush.js";
const { abs, hypot } = Math;
export function interactions(m, doors, items, panes, baseY, dusk) {
  const nav = navigation(m, baseY);
  const floors = [];
  const targets = [],
    open = (id) => m.switches?.[id];
  const add = (o, b, type, initial = false) => {
    const p = toWorld(b, o);
    targets.push({
      id: o.id,
      type,
      x: p.x,
      z: p.z,
      initial,
      parent: b?.id,
      axis: o.axis,
      f: o.f || 0,
      base: b
        ? baseY(b) + 0.24 + (o.f || 0) * 3.15
        : elevation(m, o.x, o.z) + 0.03,
      local: o,
      b,
    });
  };
  for (let f = 0; f < Math.max(1, ...m.b.map((b) => b.floors || 1)); f++) {
    const layer = new Map();
    floors.push(layer);
    for (const b of m.b) {
      if (f >= (b.floors || 1)) continue;
      const holes = doors.filter(
        (o) => (o.f || 0) === f && (o.a === b.id || o.b === b.id),
      );
      const walls = edges(b, f).map((e) => {
        const normal = e.axis === "x" ? "z" : "x";
        return {
          ...e,
          normal,
          holes: holes.filter(
            (o) =>
              o.axis === e.axis &&
              abs(o[normal] - e.at) < 0.01 &&
              o[e.axis] >= e.min + 0.69 &&
              o[e.axis] <= e.max - 0.69,
          ),
        };
      });
      layer.set(b.id, {
        b,
        walls,
        base: baseY(b) + 0.24 + f * 3.15,
        parts: parts(b, f),
        props: [],
      });
      for (const o of holes) if (!o.b) add(o, b, "door");
    }
  }
  const known = new Set();
  function registerWindows() {
    for (const o of panes.values()) {
      if (known.has(o.id)) continue;
      known.add(o.id);
      add(
        o,
        floors[o.f || 0]?.get(o.parent)?.b,
        "window",
        o.style === "casement",
      );
    }
  }
  registerWindows();
  for (const v of items) {
    const owner = floors[v.f || 0]?.get(v.parent),
      b = owner?.b;
    if (nav.isSeat(v.type)) add(v, b, v.type);
    if (v.type === "lamp" || v.type === "lantern")
      add(v, b, v.type, v.type === "lantern" || !!v.glow || dusk);
    if (v.type === "wall" && v.fitting) add(v, b, v.fitting);
    if (
      owner &&
      !v.host &&
      !["rug", "flowers", "mug", "bowl"].includes(v.type)
    ) {
      const [w, d] = footprintSize(v.type, v.r || 0);
      owner.props.push({ v, w, d });
    }
  }
  const inside = (x, z, f = nav.floor) => {
    for (const entry of floors[f].values()) {
      const p = toLocal(entry.b, { x, z });
      if (
        entry.parts.some(
          (t) => abs(p.x - t.x) <= t.w / 2 && abs(p.z - t.z) <= t.d / 2,
        )
      )
        return entry;
    }
  };
  const physics = {
    indoorHeight: (x, z) => inside(x, z)?.base,
    above: () => nav.floor > 0,
    traverse(a, dt, dx, dz) {
      const valid = (b, f, pt) =>
        inside(pt.x, pt.z, f)?.b.id === b.id &&
        physics.canWalkBuilding(b, pt.x, pt.z, 0.21, f, true);
      return nav.special(a, dt, dx, dz, inside(a.x, a.z)?.b.id, valid);
    },
    canWalkObject: (o, x, z) =>
      o.type === "fortgate"
        ? abs(o.w > o.d ? x - o.x : z - o.z) < 0.68
        : o.type === "wall" && o.fitting === "door" && open(o.id),
    canWalkBuilding(
      b,
      x,
      z,
      r,
      f = nav.floor,
      landing = false,
      planning = false,
    ) {
      const entry = floors[f].get(b.id),
        p = toLocal(b, { x, z });
      if (!entry) return true;
      if (!landing && nav.blocked(b, { x, z })) return false;
      for (const e of entry.walls) {
        const u = p[e.axis];
        if (abs(p[e.normal] - e.at) > r + 0.1 || u < e.min - r || u > e.max + r)
          continue;
        if (
          !e.holes.some(
            (o) => (planning || o.b || open(o.id)) && abs(u - o[e.axis]) < 0.42,
          )
        )
          return false;
      }
      for (const { v, w, d } of entry.props) {
        if (
          v.type === "wall" &&
          v.fitting === "door" &&
          (planning || open(v.id))
        )
          continue;
        if (
          abs(p.x - v.x) < w * 0.42 + 0.18 &&
          abs(p.z - v.z) < d * 0.42 + 0.18
        )
          return false;
      }
      return true;
    },
  };
  function nearby(a, reverse = false) {
    if (nav.seat) return { type: "stand", label: "Stand up" };
    if (nav.route) return null;
    let best,
      score = 1.95;
    const room = inside(a.x, a.z)?.b.id;
    const ladder = nav.ladder(a, room, reverse);
    for (const q of targets) {
      if (q.f !== nav.floor) continue;
      if (nav.isSeat(q.type) && room !== q.parent) continue;
      if ((q.type === "lamp" || q.type === "lantern") && room !== q.parent)
        continue;
      const distance = hypot(q.x - a.x, q.z - a.z);
      if (distance >= 1.95 || (q.type === "chair" && distance > 1.24)) continue;
      const facing =
        Number.isFinite(a.heading) && distance > 0
          ? ((q.x - a.x) * Math.sin(a.heading) +
              (q.z - a.z) * Math.cos(a.heading)) /
            distance
          : 0;
      const weight =
        distance +
        (q.type === "window" ? 0.12 : 0) -
        (q.type === "door" ? 0.24 : 0.22 * facing);
      if (weight >= score) continue;
      score = weight;
      const active = open(q.id) ?? q.initial;
      const verb =
        q.type === "lamp" || q.type === "lantern"
          ? active
            ? "Extinguish"
            : "Light"
          : active
            ? "Close"
            : "Open";
      best = {
        ...q,
        active,
        label: nav.isSeat(q.type) ? "Sit on " + q.type : verb + " " + q.type,
        distance,
      };
    }
    return ladder && (!best || ladder.distance <= best.distance + 0.14)
      ? ladder
      : best;
  }
  function use(a, reverse = false) {
    const q = nearby(a, reverse);
    if (!q) return false;
    if (nav.use(a, q)) return true;
    if (q.type === "door" && q.active && q.distance < 0.53) return false;
    (m.switches ??= {})[q.id] = !q.active;
    return true;
  }
  return {
    targets,
    registerWindows,
    restore(a, level, rest) {
      // Recompute the height from the current footprint after terrain or floor edits.
      let f =
        Number.isInteger(level) && level >= 0 && level < floors.length
          ? level
          : 0;
      while (f && !inside(a.x, a.z, f)) f--;
      nav.restore(f);
      const base = physics.indoorHeight(a.x, a.z);
      if (base != null) a.base = base;
      if (rest) {
        const q = targets.find(
          (q) => q.id === rest.id && nav.isSeat(q.type) && q.f === f,
        );
        if (
          q &&
          Number.isFinite(rest.x) &&
          Number.isFinite(rest.z) &&
          Math.hypot(q.x - rest.x, q.z - rest.z) < 2
        ) {
          nav.use({ ...a, x: rest.x, z: rest.z }, q);
          nav.park(a);
        }
      }
    },
    nav,
    physics,
    nearby,
    use,
    inside: (x, z) => inside(x, z)?.b.id,
  };
}
