import { edges, contains } from "./shape.js";
import { wallStroke } from "./wallStroke.js";

const fort = (b) => b.type === "forttower" || b.type === "bastion";
const footprint = (b) => (b.w ? b : { ...b, w: 3, d: 3 });
const panel = (p) => p.type === "stakes" || p.type === "braced";
const outside = (towers, p) => !towers.some((b) => contains(b, 0, p.x, p.z));
const normal = (e) => (e.axis === "x" ? "z" : "x");
const sign = (e) => (e.side === 0 || e.side === 3 ? 1 : -1);
const meets = (e, p) => p[e.axis] >= e.min && p[e.axis] <= e.max;
const facePanel = (e, p) => ({
  [normal(e)]: e.at + sign(e) * 0.5,
  [e.axis]: p[e.axis],
  r: e.axis === "x" ? 1 : 0,
});

// A stake runs perpendicular to its attachment face. Preserve the turn
// that controls which side the braces face.
export function snapPanel(buildings, item) {
  const towers = buildings.filter(fort).map(footprint);
  let best = null,
    distance = 1.001;
  for (const b of towers)
    for (const e of edges(b, 0)) {
      if (!meets(e, item)) continue;
      const p = facePanel(e, item);
      if (p.r !== (item.r & 1)) continue;
      const d = Math.abs(item[normal(e)] - p[normal(e)]);
      if (d < distance && outside(towers, p)) {
        distance = d;
        best = p;
      }
    }
  if (best) Object.assign(item, best, { r: best.r + (item.r & 2) });
  return Boolean(best) || outside(towers, item);
}

export function fortStroke(buildings, start, end = start, turn = 0) {
  const row = wallStroke(start, end, turn);
  const towers = buildings.filter(fort).map(footprint);
  if (!row.length || !towers.length) return row;
  if (Math.max(Math.abs(start.x - end.x), Math.abs(start.z - end.z)) < 0.08)
    return snapPanel(towers, row[0]) ? row : [];
  const axis = row[0].r ? "z" : "x";
  const dir = Math.sign(end[axis] - start[axis]);
  const faces = towers.flatMap((b) => edges(b, 0));
  // Bridge a single missing cell at either endpoint. A stroke already
  // entering a tower is trimmed against its real ground-floor footprint.
  for (const side of [-1, 1]) {
    const tip = row.at(side === 1 ? -1 : 0);
    for (const e of faces) {
      if (normal(e) !== axis || !meets(e, tip) || sign(e) !== -side * dir)
        continue;
      const p = facePanel(e, tip);
      if (p[axis] - tip[axis] !== side * dir || !outside(towers, p)) continue;
      if (side < 0) row.unshift(p);
      else row.push(p);
      break;
    }
  }
  return row.filter((p) => outside(towers, p));
}

// During a resize, clip covered stakes and continue any previously
// connected runs across the gap left by a retreating face.
export function refitPanels(before, after, props, uid) {
  if (!fort(before) || !fort(after)) return props;
  const old = edges(footprint(before), 0),
    next = footprint(after),
    faces = edges(next, 0);
  const kept = props.filter((p) => !panel(p) || outside([next], p));
  const key = (p) => [p.x, p.z, p.r & 1].join(":");
  const occupied = new Set(kept.filter(panel).map(key));
  for (const gate of kept) {
    if (gate.type !== "fortgate") continue;
    const axis = gate.r & 1 ? "z" : "x";
    for (const offset of [-1, 0, 1])
      occupied.add(key({ ...gate, [axis]: gate[axis] + offset }));
  }
  for (const p of props) {
    if (!panel(p)) continue;
    for (const e of old) {
      if (!meets(e, p) || key(facePanel(e, p)) !== key(p)) continue;
      const axis = normal(e);
      const targets = faces.filter(
        (t) => t.side === e.side && meets(t, p) && sign(e) * (e.at - t.at) > 0,
      );
      const length = Math.min(...targets.map((t) => Math.abs(e.at - t.at)));
      if (!Number.isFinite(length)) continue;
      for (let i = 1; i <= length; i++) {
        const q = { ...p, [axis]: p[axis] - i * sign(e) };
        if (!outside([next], q) || occupied.has(key(q))) break;
        kept.push({ ...q, id: uid() });
        occupied.add(key(q));
      }
    }
  }
  return kept;
}
