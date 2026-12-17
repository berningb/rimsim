import { edges } from "./shape.js";
import { cornerStyle } from "./cornerStyles.js";

const styles = new Set(["window", "casement", "curtains"]);
const gap = 1,
  doorGap = 1.35,
  eps = 1e-8;

// Walk the perimeter in the same direction after every quarter turn.
// Index distinct parallel wall segments in that local order.
function wall(b, f, run) {
  const { side, min, max, at } = run;
  const local = (side - (b.r || 0) + 4) % 4;
  const sign = side < 2 ? 1 : -1;
  const parallels = b.wings?.length
    ? edges(b, f).filter((e) => e.side === side)
    : [run];
  parallels.sort(
    (a, c) =>
      sign * (a.min + a.max - c.min - c.max) ||
      (side === 0 || side === 3 ? 1 : -1) * (a.at - c.at),
  );
  const index = parallels.findIndex(
    (e) => e.min === min && e.max === max && e.at === at,
  );
  if (index < 0) return;
  const length = max - min;
  const longest = parallels.reduce((best, e) =>
    e.max - e.min > best.max - best.min ? e : best,
  );
  const front = local === 0 && parallels[index] === longest;
  const count =
    length < 1.5
      ? 0
      : front && length >= 5
        ? 3
        : Math.max(1, Math.floor(length / 2));
  const start = sign === 1 ? min : max;
  return {
    count,
    length,
    sign,
    start,
    key: (i) => [f, local, index, i].join(":"),
  };
}

// Every closest legal center is either the target itself or the endpoint
// of the wall or one of the blocked intervals.
function nearest(target, min, max, blocked) {
  let best,
    dist = Infinity;
  function check(t) {
    if (t < min - eps || t > max + eps || Math.abs(target - t) >= dist) return;
    if (blocked.some(([center, radius]) => Math.abs(center - t) < radius - eps))
      return;
    best = t;
    dist = Math.abs(target - t);
  }
  check(target);
  if (best !== undefined) return best;
  check(min);
  check(max);
  for (const [c, r] of blocked) {
    check(c - r);
    check(c + r);
  }
  return best;
}

function tileBounds(b, f, run) {
  const trim = (p) => {
    const [x, z] = run.axis === "x" ? [p, run.at] : [run.at, p];
    return cornerStyle(b, f, x, z) === "square" ? 0 : 1;
  };
  return [run.min + trim(run.min) + 0.5, run.max - trim(run.max) - 0.5];
}

export function facadeWindows(b, f, run, gaps = [], entryAtCenter = false) {
  const w = wall(b, f, run);
  if (!w) return [];
  const [min, max] = tileBounds(b, f, run);
  if (min > max) return [];
  const middle = (run.min + run.max) / 2;
  const blocked = gaps
    .filter((c) => Number.isFinite(c) && c >= min + 0.19 && c <= max - 0.19)
    .map((c) => [c, doorGap]);
  if (entryAtCenter) blocked.push([middle, doorGap]);
  const slots = [],
    out = [];
  for (let i = 0; i < w.count; i++) {
    if (entryAtCenter && i === (w.count - 1) / 2) continue;
    const id = w.key(i),
      change = b.windows?.[id];
    if (change?.deleted) continue;
    const moved = Number.isFinite(change?.fraction);
    const target = moved
      ? w.start + w.sign * change.fraction * w.length
      : middle +
        (w.sign * (i - (w.count - 1) / 2) * (w.length - 0.7)) / w.count;
    if (!moved && (target < min - eps || target > max + eps)) continue;
    slots.push({
      id,
      target,
      moved,
      style: styles.has(change?.style) ? change.style : "window",
    });
  }
  // Relocated panes live outside the numbered automatic slots. A later
  // increase in the wall's default window count must not reuse their ids.
  const prefix = w.key("added");
  for (const [id, change] of Object.entries(b.windows || {})) {
    if (!id.startsWith(prefix) || !Number.isFinite(change.fraction)) continue;
    slots.push({
      id,
      target: w.start + w.sign * change.fraction * w.length,
      moved: true,
      style: change.style,
    });
  }
  // User positions take precedence over automatic spacing.
  slots.sort((a, c) => Number(c.moved) - Number(a.moved));
  for (const { id, target, style, moved } of slots) {
    let along;
    if (moved) {
      for (let i = 0; i < w.length; i++) {
        const t = w.start + w.sign * (i + (b.windows[id].between ? 1 : 0.5));
        if (
          t < min - eps ||
          t > max + eps ||
          blocked.some(([c, r]) => Math.abs(c - t) < r - eps)
        )
          continue;
        if (
          along === undefined ||
          Math.abs(t - target) < Math.abs(along - target) - eps
        )
          along = t;
      }
    } else along = nearest(target, min, max, blocked);
    if (along === undefined) continue;
    blocked.push([along, gap]);
    out.push({ id, along, style });
  }
  return out.sort((a, c) => w.sign * (a.along - c.along));
}

export function editWindow(b, f, run, id, patch) {
  const w = wall(b, f, run);
  if (!w) return false;
  const added = id.startsWith(w.key("added")) && b.windows?.[id];
  if (
    !added &&
    !Array.from({ length: w.count }, (_, i) => w.key(i)).includes(id)
  )
    return false;
  const change = { ...b.windows?.[id] };
  if ("between" in patch) {
    if (patch.between) change.between = true;
    else delete change.between;
  }
  if ("along" in patch) {
    if (!Number.isFinite(patch.along)) return false;
    change.fraction = Math.max(
      0,
      Math.min(1, (w.sign * (patch.along - w.start)) / w.length),
    );
  }
  if ("style" in patch) {
    if (!styles.has(patch.style)) return false;
    change.style = patch.style;
  }
  if ("deleted" in patch) change.deleted = !!patch.deleted;
  b.windows = { ...b.windows, [id]: change };
  if (added && change.deleted) delete b.windows[id];
  return true;
}

export function addWindow(b, f, run, along, gaps = [], entryAtCenter = false) {
  return moveWindow(b, null, f, run, along, gaps, entryAtCenter);
}

// A preview starts from the pre-drag building each time. Commit both sides
// together so an invalid destination never removes the source window.
export function moveWindow(
  b,
  original,
  f,
  run,
  along,
  gaps = [],
  entryAtCenter = false,
  between = false,
) {
  if (
    !run ||
    !Number.isFinite(along) ||
    !Number.isInteger(f) ||
    f < 0 ||
    f >= b.floors
  )
    return null;
  const w = wall(b, f, run);
  if (!w) return null;
  const [first, last] = tileBounds(b, f, run);
  const min = first + (between ? 0.5 : 0),
    max = last - (between ? 0.5 : 0);
  if (min > max) return null;
  along = Math.max(min, Math.min(max, min + Math.round(along - min)));
  const next = { ...b };
  const options = () => facadeWindows(next, f, run, gaps, entryAtCenter);
  const before = options();
  if (original?.slot.startsWith(w.key(""))) {
    if (!editWindow(next, f, run, original.slot, { along, between }))
      return null;
    const panes = options();
    const placed = panes.find((o) => o.id === original.slot);
    if (!placed || panes.length < before.length) return null;
    editWindow(next, f, run, original.slot, { along: placed.along });
    b.windows = next.windows;
    return original.slot;
  }
  if (!original) next.windows = { ...b.windows };
  if (
    original &&
    !editWindow(next, original.f, original.run, original.slot, {
      deleted: true,
    })
  )
    return null;
  let i = 0;
  while (next.windows[w.key("added" + i)]) i++;
  const id = w.key("added" + i);
  next.windows[id] = { style: original?.style || "window" };
  // If the requested point squeezes another pane out of the row, find the
  // closest slot that still accommodates all the existing visible windows.
  const candidates = Array.from(
    { length: Math.floor(max - min + eps) + 1 },
    (_, i) => min + i,
  );
  for (const p of candidates.sort(
    (a, c) => Math.abs(a - along) - Math.abs(c - along),
  )) {
    editWindow(next, f, run, id, { along: p, between });
    const after = options();
    if (
      after.length <= before.length ||
      !after.some((o) => o.id === id && Math.abs(o.along - p) < eps)
    )
      continue;
    b.windows = next.windows;
    return id;
  }
  return null;
}
