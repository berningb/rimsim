// Link n connects floor n to n + 1. Its anchor is the center of the opening.
// Store coordinates relative to the building, in the direction of travel.
import { shared } from "./storeys.js";
export const flightId = (b, i) => b.id + ":flight:" + i;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function access(b, link = 0, pose = b.flights?.[link]) {
  const base = shared(b, link);
  // Extend a tower from the real landing below, even if it was moved.
  if (!pose && link > 0 && (base.w < 6 || base.d < 6)) {
    const lower = access(b, link - 1);
    if (!lower.stair) {
      const next = at(b, link, lower.x, lower.z, lower.r);
      if (aligned(lower, next)) return next;
    }
  }
  b = base;
  const r = (b.r + (pose?.turn ?? 2 * link)) % 4;
  const w = r % 2 ? b.d : b.w,
    d = r % 2 ? b.w : b.d;
  const stair = w >= 6 && d >= 6,
    wide = stair ? 1.36 : 1,
    len = stair ? 2.45 : 1;
  const cs = [1, 0, -1, 0][r],
    sn = [0, 1, 0, -1][r];
  const point = (u, v) => [b.x + u * cs - v * sn, b.z + u * sn + v * cs];
  const left = clamp(
    pose ? pose.u - wide / 2 : -w / 2 + 0.34,
    -w / 2 + 0.28,
    w / 2 - wide - 0.28,
  );
  const back = clamp(
    pose ? pose.v - len / 2 : -d / 2 + (stair ? 1.28 : 0.65),
    -d / 2 + (stair ? 1.06 : 0.28),
    d / 2 - (stair ? 4.13 : len + 0.28),
  );
  const [x, z] = point(left + wide / 2, back + len / 2);
  const rect = (from, to, pad = 0) => {
    // Only stairs have a directional approach. Furniture, door clearances,
    // picking and adjacent floors all share the same square ladder hatch.
    if (!stair) return { x, z, u: wide / 2 + pad, v: len / 2 + pad };
    const [cx, cz] = point(left + wide / 2, back + (from + to) / 2),
      u = wide / 2 + pad,
      v = (to - from) / 2;
    return { x: cx, z: cz, u: r % 2 ? v : u, v: r % 2 ? u : v };
  };
  return {
    id: flightId(b, link),
    flight: true,
    parent: b.id,
    f: link,
    type: stair ? "stairs" : "ladder",
    x,
    z,
    r,
    wLocal: w,
    dLocal: d,
    wide,
    len,
    stair,
    left,
    back,
    point,
    rect,
    pose: { turn: (r - b.r + 4) % 4, u: left + wide / 2, v: back + len / 2 },
  };
}
export function overlaps(a, b) {
  return (
    Math.abs(a.x - b.x) < a.u + b.u - 0.001 &&
    Math.abs(a.z - b.z) < a.v + b.v - 0.001
  );
}
function aligned(a, c) {
  return (
    !a.stair &&
    !c.stair &&
    a.r === c.r &&
    Math.abs(a.x - c.x) < 1e-6 &&
    Math.abs(a.z - c.z) < 1e-6
  );
}

export function ladderRange(b, link) {
  const current = access(b, link);
  let first = link,
    last = link;
  while (first > 0 && aligned(current, access(b, first - 1))) first--;
  while (last < b.floors - 2 && aligned(current, access(b, last + 1))) last++;
  return [first, last];
}

export function conflict(b) {
  if (b.floors < 3) return false;
  for (let j = 0; j < b.floors - 2; j++) {
    const a = access(b, j),
      c = access(b, j + 1);
    if (
      !aligned(a, c) &&
      overlaps(
        a.rect(a.stair ? -0.68 : 0, a.len, 0.07),
        c.rect(0, c.stair ? 3.55 : 1.1, 0.07),
      )
    )
      return true;
  }
  return false;
}
function at(b, link, x, z, r) {
  const base = shared(b, link);
  const dx = x - base.x,
    dz = z - base.z,
    cs = [1, 0, -1, 0][r],
    sn = [0, 1, 0, -1][r];
  const pose = {
    turn: (r - b.r + 4) % 4,
    u: cs * dx + sn * dz,
    v: cs * dz - sn * dx,
  };
  return access(b, link, pose);
}
// Rotate each local coordinate frame around its existing hatch center.
// Never run drag snapping or the empty-space search for a ladder turn.
export function turnLadder(b, link) {
  if (access(b, link).stair) return false;
  const [first, last] = ladderRange(b, link);
  const flights = { ...b.flights };
  for (let i = first; i <= last; i++) {
    const { turn, u, v } = access(b, i).pose;
    flights[i] = { turn: (turn + 1) % 4, u: v, v: -u };
  }
  if (last + 1 < b.floors - 1 && !flights[last + 1])
    flights[last + 1] = access(b, last + 1).pose;
  b.flights = flights;
  return true;
}
export function relocate(b, link, x, z, r, obstacles = []) {
  const [first, last] = ladderRange(b, link);
  const current = access(b, link);
  if (!current.stair) {
    // A quarter-grid drag can miss the exact center of legacy landings.
    for (const i of [first - 1, last + 1]) {
      if (i < 0 || i >= b.floors - 1) continue;
      const neighbor = access(b, i);
      if (
        !neighbor.stair &&
        Math.hypot(neighbor.x - x, neighbor.z - z) <= 0.36
      ) {
        ({ x, z, r } = neighbor);
        break;
      }
    }
    // Clamp once to the intersection of all legal centers. Clamping each
    // floor independently would split the shaft on a setback or rotation.
    for (let i = first; i <= last; i++) {
      ({ x, z } = at(b, i, x, z, r));
    }
  }
  const flights = { ...b.flights };
  const target = at(b, link, x, z, r);
  for (let i = first; i <= last; i++) {
    const a = at(b, i, x, z, r);
    if (!a.stair && !aligned(a, target)) return false;
    for (const o of obstacles) {
      if (o.f !== i && o.f !== i + 1) continue;
      const area =
        o.f === i ? a.rect(0, a.stair ? 3.42 : 1.06) : a.rect(0, a.len);
      if (overlaps(area, o)) return false;
    }
    flights[i] = a.pose;
  }
  // Keep an unconnected ladder independent of its previous default.
  if (last + 1 < b.floors - 1 && !flights[last + 1])
    flights[last + 1] = access(b, last + 1).pose;
  if (conflict({ ...b, flights })) return false;
  b.flights = flights;
  return true;
}
