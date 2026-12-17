import { contains } from "./shape.js";
import { fortStroke } from "./fortSnap.js";
const stake = (p) => p.type === "stakes" || p.type === "braced";
const key = (p) => p.x + "," + p.z;
const steps = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];
export function tips(p) {
  const [x, z] = steps[(p.r & 1) * 2 + Number(!!p.diag)];
  return [-0.5, 0.5].map((k) => ({ x: p.x + x * k, z: p.z + z * k }));
}
function ends(props) {
  const points = new Map();
  for (const p of props)
    if (stake(p))
      for (const t of tips(p)) {
        const k = key(t);
        points.set(k, points.has(k) ? null : t);
      }
  return [...points.values()].filter(Boolean);
}
function piece(a, i, turn) {
  const [x, z] = steps[i];
  return {
    x: a.x + x / 2,
    z: a.z + z / 2,
    r: ((i >> 1) & 1) + (turn & 2),
    ...(i % 2 ? { diag: true } : {}),
  };
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const free = (buildings, p) =>
  !buildings.some(
    (b) =>
      (b.type === "forttower" || b.type === "bastion") &&
      contains(b, 0, p.x, p.z),
  );
export function joinPanel(buildings, props, point, turn = 0, diagonal = false) {
  const occupied = new Set(props.filter(stake).map(key));
  const open = ends(props);
  const openKeys = new Set(open.map(key));
  let best = null,
    score = 0.81;
  for (const t of open) {
    if (distance(t, point) > 1.55) continue;
    for (let i = 0; i < 8; i++) {
      const p = piece(t, i, turn);
      const d = distance(p, point);
      if (d > 0.8 || occupied.has(key(p)) || !free(buildings, p)) continue;
      const [dx, dz] = steps[i];
      const closes = openKeys.has(key({ x: t.x + dx, z: t.z + dz }));
      const rank =
        d -
        (closes ? 0.23 : 0) +
        (i % 4 === (turn & 1) * 2 + Number(diagonal) ? -0.035 : 0);
      if (rank < score) {
        score = rank;
        best = p;
      }
    }
  }
  if (best) return best;
  if (diagonal) {
    const p = {
      x: Math.floor(point.x) + 0.5,
      z: Math.floor(point.z) + 0.5,
      r: turn,
      diag: true,
    };
    return free(buildings, p) ? p : null;
  }
  const p = fortStroke(buildings, point, point, turn)[0];
  return p ? { ...p, r: p.r + (turn & 2) } : null;
}
export function panelRun(
  buildings,
  props,
  start,
  end,
  turn = 0,
  diagonal = false,
) {
  if (distance(start, end) < 0.28) {
    const p = joinPanel(buildings, props, start, turn, diagonal);
    return p ? [p] : [];
  }
  const open = ends(props);
  function magnet(q, exclude) {
    let nearest = null,
      d = 0.79;
    for (const t of open)
      if (t !== exclude && distance(t, q) < d) {
        nearest = t;
        d = distance(t, q);
      }
    return nearest;
  }
  const a = magnet(start),
    b = magnet(end, a);
  const u = a || start,
    v = b || end,
    dx = v.x - u.x,
    dz = v.z - u.z;
  const i = (Math.round((Math.atan2(dz, dx) * 4) / Math.PI) + 8) % 8;
  if (i % 2 === 0) {
    const row = fortStroke(buildings, u, v, turn);
    return row.map((p) => ({ ...p, r: p.r + (turn & 2) }));
  }
  const [sx, sz] = steps[i];
  const count = Math.max(1, Math.round((Math.abs(dx) + Math.abs(dz)) / 2));
  const origin =
    a ||
    (b
      ? { x: b.x - count * sx, z: b.z - count * sz }
      : { x: Math.round(u.x), z: Math.round(u.z) });
  return Array.from({ length: count }, (_, k) =>
    piece({ x: origin.x + k * sx, z: origin.z + k * sz }, i, turn),
  ).filter((p) => free(buildings, p));
}

// When the clipboard is a straight, continuous run, aim its midpoint at
// the pointer and latch the nearer end. Mixed groups keep their layout.
export function aimRun(group, props, point, allowed) {
  const panels = group.snaps.map((s) => s.v);
  if (
    !panels.length ||
    !panels.every(
      (p) =>
        stake(p) &&
        !p.parent &&
        !!p.diag === !!panels[0].diag &&
        (p.r & 1) === (panels[0].r & 1),
    ) ||
    ends(panels).length !== 2
  )
    return null;
  const n = panels.length,
    taken = new Set(props.filter(stake).map(key));
  const sorted = group.snaps
    .slice()
    .sort((a, b) => a.v.x - b.v.x || a.v.z - b.v.z);
  let best = null,
    score = 0.82;
  for (const a of ends(props)) {
    if (distance(a, point) > n * 0.71 + 1) continue;
    for (let i = 0; i < 8; i++) {
      const [dx, dz] = steps[i],
        mid = { x: a.x + (n * dx) / 2, z: a.z + (n * dz) / 2 },
        d = distance(mid, point);
      if (d >= score) continue;
      const snaps = sorted.map((s, k) => {
        const q = piece({ x: a.x + dx * k, z: a.z + dz * k }, i, s.v.r);
        return { ...s, v: { ...s.v, diag: false, ...q } };
      });
      if (snaps.some((s) => taken.has(key(s.v)) || !allowed(s.v))) continue;
      best = { ...group, ...mid, snaps };
      score = d;
    }
  }
  return best;
}
