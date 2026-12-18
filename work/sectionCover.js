import { setback, complex } from "./footprint.js";
import { edges, parts } from "./shape.js";
import { railRuns } from "./shapeCoverage.js";
import { access } from "./access.js";

const EPS = 1e-6;
function interval(t, axis) {
  const h = (axis === "x" ? t.w : t.d) / 2;
  return [t[axis] - h, t[axis] + h];
}
function frontage(t, e) {
  const normal = e.axis === "x" ? "z" : "x";
  const edge = interval(t, normal)[e.side === 0 || e.side === 3 ? 0 : 1];
  if (Math.abs(edge - e.at) > EPS) return null;
  const [a, b] = interval(t, e.axis);
  const min = Math.max(a, e.min),
    max = Math.min(b, e.max);
  return max > min + EPS ? { min, max } : null;
}

// Local edge identity survives translation, and keeps the two arms of a
// rectangular L independent when its corner changes ownership on rotation.
function stripKey(b, f, t) {
  if (!t) return f + ":all";
  const r = (b.r || 0) & 3;
  const side = (s) => (s + 4 - r) % 4;
  if (!complex(b, f) && !complex(b, f - 1)) return f + ":side:" + side(t.side);
  // A wing can split one side into several exposed strips. Identify each by
  // the actual upper wall it meets, not the order of the generated strips.
  const x = t.x - b.x,
    z = t.z - b.z;
  const local = (dx, dz) =>
    [
      [dx, dz],
      [dz, -dx],
      [-dx, -dz],
      [-dz, dx],
    ][r];
  const key = (values) =>
    values.map((v) => Math.round(v * 1e5) / 1e5).join(":");
  let candidates = [];
  for (const e of edges(b, f)) {
    const span = frontage(t, e);
    if (!span) continue;
    const mid = (span.min + span.max) / 2;
    const [cx, cz] = local(
      (e.axis === "x" ? mid : e.at) - b.x,
      (e.axis === "z" ? mid : e.at) - b.z,
    );
    candidates.push(key([side(e.side), cx, cz, span.max - span.min]));
  }
  if (candidates.length) return f + ":wall:" + candidates.sort().join("|");
  return (
    f + ":patch:" + key([...local(x, z), r % 2 ? t.d : t.w, r % 2 ? t.w : t.d])
  );
}
function localRect(b, t) {
  const r = (b.r || 0) & 3,
    dx = t.x - b.x,
    dz = t.z - b.z;
  return {
    x: [dx, dz, -dx, -dz][r],
    z: [dz, -dx, -dz, dx][r],
    w: r % 2 ? t.d : t.w,
    d: r % 2 ? t.w : t.d,
  };
}
function worldRect(b, t) {
  const r = (b.r || 0) & 3;
  return {
    x: b.x + [t.x, -t.z, -t.x, t.z][r],
    z: b.z + [t.z, t.x, -t.z, -t.x][r],
    w: r % 2 ? t.d : t.w,
    d: r % 2 ? t.w : t.d,
  };
}
function encloses(a, t) {
  return (
    Math.abs(a.x - t.x) * 2 + t.w <= a.w + EPS &&
    Math.abs(a.z - t.z) * 2 + t.d <= a.d + EPS
  );
}
function same(a, t) {
  return encloses(a, t) && encloses(t, a);
}
export function intersection(a, t) {
  const x0 = Math.max(a.x - a.w / 2, t.x - t.w / 2),
    x1 = Math.min(a.x + a.w / 2, t.x + t.w / 2);
  const z0 = Math.max(a.z - a.d / 2, t.z - t.d / 2),
    z1 = Math.min(a.z + a.d / 2, t.z + t.d / 2);
  return x1 - x0 > EPS && z1 - z0 > EPS
    ? { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 }
    : null;
}
// Keep patches disjoint. A later brush stroke can split or erase an
// earlier one without mutating shared snapshots or growing a stroke log.
function subtract(a, t) {
  const cut = intersection(a, t);
  if (!cut) return [a];
  const out = [];
  for (const s of [-1, 1]) {
    const z0 = cut.z + (s * cut.d) / 2,
      z1 = a.z + (s * a.d) / 2,
      d = Math.abs(z1 - z0);
    if (d > EPS) out.push({ ...a, z: (z0 + z1) / 2, d });
    const x0 = cut.x + (s * cut.w) / 2,
      x1 = a.x + (s * a.w) / 2,
      w = Math.abs(x1 - x0);
    if (w > EPS) out.push({ ...a, z: cut.z, d: cut.d, x: (x0 + x1) / 2, w });
  }
  return out;
}
// A crown has no upper walls. Use the actual top footprint for selection
// and clipping, without inventing another storey.
function stripsAt(b, f) {
  return f === b.floors
    ? parts(b, f - 1).map((t) => ({
        ...t,
        axis: t.w >= t.d ? "z" : "x",
        side: 0,
        exit: t.w >= t.d ? t.x : t.z,
      }))
    : setback(b, f);
}
export function coverKey(b, f, t) {
  if (!t) return stripKey(b, f, t);
  const parent = f < b.floors && setback(b, f).find((a) => same(a, t));
  if (parent) return stripKey(b, f, parent);
  const p = localRect(b, t);
  return [f, "rect", p.x, p.z, p.w, p.d].join(":");
}
export function coverTiles(b, f) {
  if (f < 1 || f > b.floors) return [];
  const original = stripsAt(b, f),
    patches = b.sectionCovers?.[f]?.patches;
  if (!patches?.length) return original;
  const out = [];
  // Clip against today's uncovered footprint, so a raised room always
  // wins over saved paint and leaves only the exposed portions visible.
  for (const strip of original) {
    let remaining = [strip];
    const painted = [];
    for (const local of patches) {
      const cut = intersection(strip, worldRect(b, local));
      if (!cut) continue;
      remaining = remaining.flatMap((a) => subtract(a, cut));
      painted.push({ ...strip, ...cut });
    }
    for (const t of [...remaining, ...painted]) {
      const along = t.axis === "x" ? "z" : "x";
      const [lo, hi] = interval(t, along);
      out.push({
        ...t,
        depth: t.axis === "x" ? t.w : t.d,
        exit: Math.min(hi, Math.max(lo, t.exit)),
      });
    }
  }
  return out;
}
function override(b, f, t) {
  const sections = b.sectionCovers?.[f];
  if (!t || !sections) return undefined;
  const local = localRect(b, t);
  const match = sections.patches?.find((p) => encloses(p, local));
  if (match || f === b.floors) return match;
  const parent = setback(b, f).find((a) => encloses(a, t));
  return parent ? sections[stripKey(b, f, parent)] : undefined;
}
export function isDeck(b, f, t) {
  return override(b, f, t)?.terrace ?? (f < b.floors && !!b.terraces?.[f]);
}
export function coverStyle(b, f, t) {
  return (
    override(b, f, t)?.style ??
    (f === b.floors ? b.crown : b.roofStyles?.[f]) ??
    "hip"
  );
}
export function setCover(b, f, t, terrace, style) {
  const next = {
    terrace: terrace ?? isDeck(b, f, t),
    style: style ?? coverStyle(b, f, t),
  };
  if (!t) {
    b.terraces = { ...b.terraces, [f]: next.terrace };
    b.roofStyles = { ...b.roofStyles, [f]: next.style };
    if (b.sectionCovers) {
      b.sectionCovers = { ...b.sectionCovers };
      delete b.sectionCovers[f];
    }
  } else {
    if (![t.x, t.z, t.w, t.d].every(Number.isFinite) || t.w <= 0 || t.d <= 0)
      return;
    const strips = stripsAt(b, f);
    const active = strips.filter((a) => intersection(a, t));
    if (!active.length) return;
    const sections = { ...b.sectionCovers?.[f] };
    const local = localRect(b, t);
    const patches = (sections.patches ?? []).flatMap((p) => subtract(p, local));
    if (f < b.floors && active.length === 1 && same(active[0], t))
      sections[stripKey(b, f, active[0])] = next;
    else if (
      f !== b.floors ||
      next.terrace ||
      next.style !== (b.crown || "hip")
    )
      for (const a of active)
        patches.push({ ...localRect(b, intersection(a, t)), ...next });
    if (patches.length) sections.patches = patches;
    else delete sections.patches;
    b.sectionCovers = { ...b.sectionCovers, [f]: sections };
  }
}
function decks(b, f) {
  if (f < 1 || f > b.floors) return [];
  return coverTiles(b, f).filter((t) => isDeck(b, f, t));
}
export function terraceRails(b, f) {
  const [base, ...others] = decks(b, f);
  if (!base) return [];
  // A synthetic lower footprint makes railRuns cancel adjoining deck edges,
  // while retaining the real upper footprint for clipping against walls.
  const plans = {
    ...b.plans,
    [f - 1]: { dx: base.x - b.x, dz: base.z - b.z, w: base.w, d: base.d },
  };
  const wings = [
    ...(b.wings || []).filter((t) => t.f !== f - 1),
    ...others.map((t) => ({
      f: f - 1,
      dx: t.x - b.x,
      dz: t.z - b.z,
      w: t.w,
      d: t.d,
    })),
  ];
  return railRuns({ ...b, plans, wings }, f, f === b.floors ? [] : undefined);
}
function connected(a, b) {
  const dx = (a.w + b.w) / 2 - Math.abs(a.x - b.x),
    dz = (a.d + b.d) / 2 - Math.abs(a.z - b.z);
  return dx >= -EPS && dz >= -EPS && (dx > EPS || dz > EPS);
}
function components(strips) {
  const remaining = new Set(strips),
    out = [];
  for (const t of remaining) {
    const group = [t];
    remaining.delete(t);
    for (const a of group)
      for (const b of remaining)
        if (connected(a, b)) {
          group.push(b);
          remaining.delete(b);
        }
    out.push(group);
  }
  return out;
}
function candidateRuns(group, e) {
  const spans = group
    .map((t) => frontage(t, e))
    .filter(Boolean)
    .sort((a, b) => a.min - b.min);
  const runs = [];
  for (const span of spans) {
    const last = runs.at(-1);
    if (last && span.min <= last.max + EPS)
      last.max = Math.max(last.max, span.max);
    else runs.push(span);
  }
  return runs;
}

// A shared terrace needs a door for every separate room it reaches.
export function terraceAccess(b, f) {
  const rooms = components(parts(b, f));

  const groups = components(decks(b, f)),
    exits = [];
  if (!groups.length) return { exits, reachable: rooms.length === 1 };
  const walls = edges(b, f),
    blocks = [];
  for (let link = f - 1; link <= Math.min(f, b.floors - 2); link++) {
    const a = access(b, link);
    blocks.push(
      a.rect(a.stair ? -0.6 : 0, link < f ? a.len : a.stair ? 3.45 : 1, 0.05),
    );
  }
  const links = [];
  const wallsByRoom = rooms.map((room) =>
    walls.filter((e) =>
      room.some((p) => frontage(p, { ...e, side: (e.side + 2) % 4 })),
    ),
  );
  for (const group of groups) {
    const linked = [];
    for (const [index, roomWalls] of wallsByRoom.entries()) {
      let best,
        score = Infinity;
      for (const e of roomWalls)
        for (const run of candidateRuns(group, e)) {
          const length = run.max - run.min,
            center = (run.min + run.max) / 2;
          for (let offset = 0; offset <= length / 2 - 0.8 + EPS; offset += 0.25)
            for (const sign of offset ? [1, -1] : [1]) {
              const exit = {
                side: e.side,
                [e.axis === "x" ? "z" : "x"]: e.at,
                [e.axis]: center + sign * offset,
                u: 0.85,
                v: 0.85,
              };
              let cost = offset * 0.01 - Math.min(length, 5) * 0.001;
              for (const ob of blocks) {
                const dx = Math.max(0, ob.u + exit.u - Math.abs(exit.x - ob.x));
                const dz = Math.max(0, ob.v + exit.v - Math.abs(exit.z - ob.z));
                cost += dx * dz;
              }
              if (cost < score) {
                score = cost;
                best = exit;
              }
            }
        }
      if (best) {
        exits.push(best);
        linked.push(index);
      }
    }
    links.push(linked);
  }
  const reached = new Set([0]);
  for (const i of reached)
    for (const linked of links)
      if (linked.includes(i)) for (const j of linked) reached.add(j);
  return { exits, reachable: reached.size === rooms.length };
}
export function terraceExits(b, f) {
  return terraceAccess(b, f).exits;
}
