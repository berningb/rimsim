import { parts } from "./shape.js";
import { toLocal } from "./diagonal.js";

const vegetation = new Set(["tree", "pine", "bush", "flowers", "plant"]);
export function groundCover(buildings) {
  const plots = buildings.map(b => ({ b, pieces: parts(b, 0) }));
  return (p) =>
    !p.parent &&
    !p.host &&
    vegetation.has(p.type) &&
    plots.some(({ b, pieces }) => {
      const point = toLocal(b, p);
      return pieces.some(t =>
        Math.abs(point.x - t.x) <= t.w / 2 && Math.abs(point.z - t.z) <= t.d / 2);
    });
}

// Preview only hides plants. Commit once, against the final footprint, so
// dragging across a garden and dropping elsewhere leaves the garden intact.
export function clearPlot(map, previous) {
  const old = new Map(previous.b.map((b) => [b.id, b]));
  const changed = map.b.filter((b) => {
    const prior = old.get(b.id);
    return (
      !prior || !!prior.diagonal !== !!b.diagonal ||
      JSON.stringify(parts(prior, 0)) !== JSON.stringify(parts(b, 0))
    );
  });
  if (!changed.length) return;
  const covered = groundCover(changed);
  map.p = map.p.filter((p) => !covered(p));
}
