import { edges } from "./shape.js";
import { resolveDoors } from "./manualDoors.js";
import { autoClear } from "./doorClearance.js";
import { perLevelDoors } from "./footprint.js";

export function sharedSide(buildings, b, f, wall) {
  return buildings.some(
    (c) =>
      c.id !== b.id &&
      f < c.floors &&
      edges(c, f).some(
        (e) =>
          e.side === (wall.side + 2) % 4 &&
          Math.abs(e.at - wall.at) < 0.001 &&
          Math.min(wall.max, e.max) > Math.max(wall.min, e.min),
      ),
  );
}
export function entrances(m, specs) {
  const shared = autoClear(m, perLevelDoors(m.b, m.offsets));
  const list = resolveDoors(m.b, shared);
  for (const b of m.b) {
    if (!specs[b.type]?.[3] || b.noEntry) continue;
    const e = edges(b, 0)
      .filter((e) => e.side === b.r && e.max - e.min >= 1.5)
      .sort((a, b) => b.max - b.min - (a.max - a.min))[0];
    if (!e || sharedSide(m.b, b, 0, e)) continue;
    const { axis, at, min, max } = e,
      normal = axis === "x" ? "z" : "x";
    if (
      list.some(
        (o) =>
          (o.a === b.id || o.b === b.id) &&
          !o.f &&
          o.axis === axis &&
          Math.abs(o[normal] - at) < 0.01 &&
          o[axis] >= min &&
          o[axis] <= max,
      )
    )
      continue;
    const sign = b.r < 2 ? 1 : -1;
    const center = (min + max) / 2;
    const along = Math.min(
      max - 0.72,
      Math.max(min + 0.72, center + (b.entryOffset || 0) * sign),
    );
    list.push({
      key: b.id + ":front",
      front: true,
      axis,
      a: b.id,
      b: null,
      owner: b.id,
      min: min + 0.72,
      max: max - 0.72,
      f: 0,
      center,
      sign,
      [axis]: along,
      [normal]: at,
    });
  }
  return list.map((o) => ({
    ...o,
    id: "door:" + o.key,
    door: true,
    parent: o.a,
    type: "door",
  }));
}
