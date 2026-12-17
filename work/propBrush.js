import { sizes } from "./layout.js";

const footprints = {
  stakes: [1, 0],
  braced: [1, 0],
  fortgate: [3, 0],
  forttower: [3, 3],
  bastion: [3, 3],
  chest: [2, 1],
  path: [2, 2],
  bench: [2, 1],
  fence: [2, 0],
  well: [2, 2],
};

function cells(type, r, axis, item) {
  const dim = footprints[type] ?? sizes[type] ?? [1, 1];
  const index = (r + (axis === "z" ? 1 : 0)) & 1;
  return Math.round((index ? item?.spanZ : item?.spanX) ?? dim[index]);
}

export function footprintSize(type, r = 0) {
  return [Math.max(1, cells(type, r, "x")), Math.max(1, cells(type, r, "z"))];
}

// Narrow fences sit on grid lines. Odd spans center on half cells.
export function snapProp(p, axis, value) {
  const n = cells(p.type, p.r || 0, axis, p);
  return Math.round(value - n / 2) + n / 2;
}

// Each candidate is the midpoint of one shared tile edge.
export function nearestSeam(x, z) {
  const cx = Math.floor(x) + 0.5,
    cz = Math.floor(z) + 0.5;
  return Math.abs(x - cx) >= Math.abs(z - cz)
    ? { x: Math.round(x) || 0, z: cz }
    : { x: cx, z: Math.round(z) || 0 };
}

// Use the first placement as a local grid origin so a brush with an even
// span never shifts its phase between pointer samples. The initial dab
// includes its cell. Subsequent segments start at the first new cell.
// Share a Set for the stroke to suppress revisits during backtracking.
export function* strokePoints(type, r, anchor, from, to, seen) {
  const first = from == null;
  to ??= from ?? anchor;
  from ??= to;
  anchor ??= from;
  if (
    ![from, to, anchor].every(
      (p) => Number.isFinite(p?.x) && Number.isFinite(p?.z),
    )
  )
    return;
  const p = { type, r },
    ox = snapProp(p, "x", anchor.x),
    oz = snapProp(p, "z", anchor.z);
  const [w, d] = footprintSize(type, r);
  const x0 = (from.x - ox) / w,
    z0 = (from.z - oz) / d,
    x1 = (to.x - ox) / w,
    z1 = (to.z - oz) / d;
  let i = Math.round(x0),
    j = Math.round(z0);
  const endX = Math.round(x1),
    endZ = Math.round(z1);
  if (![i, j, endX, endZ].every(Number.isSafeInteger)) return;
  const dx = x1 - x0,
    dz = z1 - z0,
    sx = Math.sign(dx),
    sz = Math.sign(dz);
  let emit = first;
  while (true) {
    if (emit) {
      const x = ox + i * w,
        z = oz + j * d;
      const key = x + "," + z;
      if (!seen?.has(key)) {
        seen?.add(key);
        yield { x, z };
      }
    }
    if (i === endX && j === endZ) return;
    // Advance one axis at a time to keep diagonal paths connected.
    const tx = i === endX ? Infinity : (i + sx * 0.5 - x0) / dx;
    const tz = j === endZ ? Infinity : (j + sz * 0.5 - z0) / dz;
    if (Math.abs(tx - tz) < 1e-10 ? sx > 0 : tx < tz) i += sx;
    else j += sz;
    emit = true;
  }
}
