import { entrances } from "./entrances.js";
import { addEntry } from "./manualDoors.js";
import { addWindow, moveWindow, facadeWindows } from "./windows.js";
import { relocateDoor } from "./relocateDoor.js";
// Resolve against an isolated candidate building. The preview and click use
// the same collision and spacing rules, including automatic window spacing.
export function propose(m, specs, t, type, source, exits, key) {
  const { b, f, edge, along } = t;
  if (source && source.parent !== b.id) return null;
  const owner = { ...b, entries: b.entries?.map((o) => ({ ...o })) };
  const draft = { ...m, b: m.b.map((q) => (q === b ? owner : q)) };
  const { axis, side, at } = edge,
    normal = axis === "x" ? "z" : "x";
  let center, id;
  if (type === "window") {
    const doors = entrances(draft, specs).filter(
      (o) => o.f === f && (o.a === b.id || o.b === b.id) && o.axis === axis,
    );
    const gaps = [...doors, ...exits.filter((o) => o.side === side)]
      .filter(
        (o) =>
          Math.abs(o[normal] - at) < 0.01 &&
          o[axis] >= edge.min &&
          o[axis] <= edge.max,
      )
      .map((o) => o[axis]);
    const front = doors.some(
      (o) =>
        o.front &&
        Math.abs(o[normal] - at) < 0.01 &&
        Math.abs(o[axis] - (edge.min + edge.max) / 2) < 0.01,
    );
    const target = along;
    const slot = source
      ? moveWindow(owner, source, f, edge, target, gaps, front)
      : addWindow(owner, f, edge, target, gaps, front);
    if (!slot) return null;
    center = facadeWindows(owner, f, edge, gaps, front).find(
      (o) => o.id === slot,
    )?.along;
    id = b.id + ":pane:" + slot;
  } else {
    let o;
    if (source) o = relocateDoor(draft, specs, source, f, edge, along);
    else if (
      addEntry(
        owner,
        f,
        edge,
        Math.round(along * 2) / 2,
        key,
        entrances(draft, specs),
      )
    )
      o = entrances(draft, specs).find((o) => o.key === key);
    if (!o) return null;
    center = o[axis];
    id = o.id;
  }
  return Number.isFinite(center)
    ? { draft, id, [axis]: center, [normal]: at, r: side, f }
    : null;
}
