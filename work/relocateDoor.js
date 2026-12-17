import { entrances } from "./entrances.js";
import { edges } from "./shape.js";
import { addEntry, removeEntry } from "./manualDoors.js";

// The caller restores the original map before each drag update. Stage this
// move separately so an invalid destination cannot delete the source door.
export function relocateDoor(m, specs, o, f, edge, along) {
  if (!o || !edge || !Number.isFinite(along) || !Number.isInteger(f) || f < 0)
    return null;
  const target = m.b.find(
    (b) =>
      (b.id === o.a || b.id === o.b) &&
      f < b.floors &&
      edges(b, f).some(
        (e) =>
          e.side === edge.side &&
          e.at === edge.at &&
          e.min === edge.min &&
          e.max === edge.max &&
          e.axis === edge.axis,
      ),
  );
  if (!target || edge.max - edge.min < 1.4) return null;
  const axis = edge.axis,
    normal = axis === "x" ? "z" : "x";
  const same =
    f === o.f &&
    axis === o.axis &&
    edge.at === o[normal] &&
    o[axis] >= edge.min &&
    o[axis] <= edge.max;
  const trial = {
    ...m,
    b: m.b.map((b) => ({ ...b })),
    offsets: { ...m.offsets },
  };
  const owner = trial.b.find((b) => b.id === (o.owner ?? o.a));
  if (!owner) return null;
  const candidate = trial.b.find((b) => b.id === target.id);
  const point = Math.round(along * 4) / 4;
  let key = o.key;
  if (
    same &&
    !o.manual &&
    (o.front || (point >= o.min - 0.7 && point <= o.max + 0.7))
  ) {
    const c = Math.max(o.min, Math.min(o.max, point));
    if (o.front) owner.entryOffset = (c - o.center) * o.sign;
    else trial.offsets[key] = c;
  } else {
    if (o.manual) {
      if (!removeEntry(owner, key)) return null;
    } else {
      if (o.front) owner.noEntry = true;
      else trial.hiddenDoors = { ...m.hiddenDoors, [key]: true };
      key = "moved:" + key;
    }
    const others = entrances(trial, specs);
    // A manual entrance on the facade suppresses its default front door.
    // Keep that existing opening as a manual door if both fit.
    const front = others.find(
      (d) =>
        d.front &&
        d.a === candidate.id &&
        d.f === f &&
        d.axis === axis &&
        d[normal] === edge.at &&
        d[axis] >= edge.min &&
        d[axis] <= edge.max,
    );
    if (front && !entrances(m, specs).some((d) => d.key === front.key)) {
      candidate.noEntry = true;
    } else if (front) {
      candidate.noEntry = true;
      if (!addEntry(candidate, f, edge, front[axis], front.key, others))
        return null;
    }
    if (!addEntry(candidate, f, edge, point, key, others)) return null;
  }
  const resolved = entrances(trial, specs);
  const moved = resolved.find((d) => d.key === key);
  if (
    !moved ||
    moved.f !== f ||
    moved.axis !== axis ||
    moved[normal] !== edge.at ||
    moved[axis] < edge.min + 0.7 - 1e-6 ||
    moved[axis] > edge.max - 0.7 + 1e-6
  )
    return null;
  if (
    resolved.some(
      (d) =>
        d.key !== key &&
        d.f === f &&
        Math.hypot(d.x - moved.x, d.z - moved.z) < 1.5 - 1e-7,
    )
  )
    return null;
  // Moving onto an occupied facade must not silently suppress a different entrance.
  if (
    entrances(m, specs).some(
      (d) => d.key !== o.key && !resolved.some((q) => q.key === d.key),
    )
  )
    return null;
  Object.assign(m, trial);
  return moved;
}
