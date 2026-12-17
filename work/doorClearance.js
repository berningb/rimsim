import { edges } from "./shape.js";
import { sizes } from "./layout.js";
import { access } from "./access.js";
import { resolveDoors } from "./manualDoors.js";

const eps = 1e-7;
const normal = (axis) => (axis === "x" ? "z" : "x");
const pair = (a, b, f) => JSON.stringify([f, ...[a, b].sort()]);
const extent = (p, axis) => (axis === "x" ? p.u : p.v);

// Match actual exposed segments, not the bounding box or a seam inside an L.
function sharedRuns(buildings) {
  const lines = new Map(),
    groups = new Map();
  for (const b of buildings)
    for (let f = 0; f < b.floors; f++) {
      for (const e of edges(b, f)) {
        const key = [f, e.axis, e.at].join(":");
        if (!lines.has(key)) lines.set(key, []);
        const row = lines.get(key);
        for (const { id, edge } of row) {
          if (id === b.id || edge.side !== (e.side + 2) % 4) continue;
          const min = Math.max(e.min, edge.min) + 0.7,
            max = Math.min(e.max, edge.max) - 0.7;
          if (min > max + eps) continue;
          const k = pair(id, b.id, f);
          if (!groups.has(k)) groups.set(k, []);
          groups
            .get(k)
            .push({ a: id, b: b.id, f, axis: e.axis, at: e.at, min, max });
        }
        row.push({ id: b.id, edge: e });
      }
    }
  return groups;
}

function obstacles(m, b, f) {
  const out = [];
  for (let i = Math.max(0, f - 1); i <= Math.min(b.floors - 2, f); i++) {
    const a = access(b, i);
    out.push(
      a.rect(
        a.stair ? -0.75 : 0,
        i === f ? (a.stair ? 3.8 : 1.25) : a.len + 0.12,
        0.08,
      ),
    );
  }
  for (const p of m.p || []) {
    if (p.parent !== b.id || (p.f ?? 0) !== f || p.type === "rug") continue;
    const dim = sizes[p.type] || [0.85, 0.85],
      turn = (p.r || 0) % 2;
    out.push({ x: p.x, z: p.z, u: dim[turn] / 2, v: dim[1 - turn] / 2 });
  }
  return out;
}

// Project both rooms' approach zones onto the wall. The nearest clear center
// is the desired point or an endpoint of one of the excluded intervals.
function choose(run, target, blocks, doors) {
  const { axis, at, min, max, f } = run,
    across = normal(axis);
  const intervals = [];
  for (const p of blocks) {
    if (Math.abs(p[across] - at) < extent(p, across) + 1.05 - eps) {
      const radius = extent(p, axis) + 0.8;
      intervals.push([p[axis] - radius, p[axis] + radius]);
    }
  }
  for (const d of doors) {
    if (d.f !== f) continue;
    const dist = Math.abs(d[across] - at);
    if (dist >= 1.5) continue;
    const radius = Math.sqrt(1.5 ** 2 - dist ** 2);
    intervals.push([d[axis] - radius, d[axis] + radius]);
  }
  const candidates = [target, min, max, ...intervals.flat()];
  let best,
    score = Infinity;
  for (const c of candidates) {
    if (c < min - eps || c > max + eps || Math.abs(c - target) >= score)
      continue;
    if (intervals.some(([l, r]) => c > l + eps && c < r - eps)) continue;
    best = c;
    score = Math.abs(c - target);
  }
  return best;
}

export function autoClear(m, automatic) {
  const groups = sharedRuns(m.b);
  const buildings = new Map(m.b.map((b) => [b.id, b]));
  const manuals = resolveDoors(m.b, []);
  const result = [];
  function add(o, runs) {
    if (!runs?.length || m.hiddenDoors?.[o.key]) return;
    const { a, b, f, axis, key } = o,
      across = normal(axis);
    const blocks = [
      ...obstacles(m, buildings.get(a), f),
      ...obstacles(m, buildings.get(b), f),
    ];
    const desired = Number.isFinite(m.offsets?.[key])
      ? m.offsets[key]
      : o[axis];
    let best,
      score = Infinity;
    for (const run of runs) {
      if (run.axis !== axis) continue;
      const c = choose(run, desired, blocks, [...manuals, ...result]);
      if (c === undefined) continue;
      const dist = Math.abs(run.at - o[across]) * 64 + Math.abs(c - desired);
      if (dist < score) {
        score = dist;
        best = {
          ...o,
          min: run.min,
          max: run.max,
          [axis]: c,
          [across]: run.at,
        };
      }
    }
    if (best) result.push(best);
  }
  for (const o of automatic) {
    const k = pair(o.a, o.b, o.f);
    add(o, groups.get(k));
    groups.delete(k);
  }
  // A wing may touch another building even though the base rectangles don't.
  for (const runs of groups.values()) {
    const run = runs.sort((a, b) => b.max - b.min - (a.max - a.min))[0];
    const { a, b, f, axis, at, min, max } = run;
    if (!buildings.get(a).wings?.length && !buildings.get(b).wings?.length)
      continue;
    const key = [a, b].sort().join(":") + ":" + axis + (f ? ":floor" + f : "");
    add(
      {
        a,
        b,
        f,
        axis,
        key,
        min,
        max,
        [axis]: (min + max) / 2,
        [normal(axis)]: at,
      },
      runs,
    );
  }
  return result;
}
