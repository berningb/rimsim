const key = (p) => p.x + "," + p.z;
const aquatic = (p) => !p.parent && (p.type === "bridge" || p.type === "lily");

// Local column identifies the two outer railings even after a quarter turn.
export function* waterTiles(v) {
  const w = v.spanX ?? 1,
    d = v.spanZ ?? 1;
  if (![w, d].every((n) => Number.isSafeInteger(n) && n > 0 && n <= 256))
    return;
  const cs = [1, 0, -1, 0][v.r & 3],
    sn = [0, 1, 0, -1][v.r & 3];
  for (let i = 0; i < w; i++)
    for (let j = 0; j < d; j++) {
      const x = i - (w - 1) / 2,
        z = j - (d - 1) / 2;
      yield {
        x: v.x + x * cs - z * sn,
        z: v.z + x * sn + z * cs,
        left: i === 0,
        right: i === w - 1,
      };
    }
}

// A seam-centered plank still draws once, but needs water on both sides.
export function* occupiedWater(v) {
  for (const t of waterTiles(v)) {
    if (!Number.isInteger(t.x) && !Number.isInteger(t.z)) {
      yield t;
      continue;
    }
    const dx = Number.isInteger(t.x) ? 0.5 : 0;
    const dz = Number.isInteger(t.z) ? 0.5 : 0;
    for (const x of dx ? [t.x - dx, t.x + dx] : [t.x])
      for (const z of dz ? [t.z - dz, t.z + dz] : [t.z]) yield { x, z };
  }
}

// Painted sources survive burial. Recompute derived water on every change
// so severing a channel drains only the branch with no other source.
const bedKey = (x, z) => Math.floor(x) + "," + Math.floor(z);
const steps = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
export function flowWater(m) {
  if (!m.water?.length && !m.dryWater?.length) return;
  const queue = [],
    dry = [],
    wet = new Set(),
    painted = new Set();
  for (const source of [...(m.water || []), ...(m.dryWater || [])]) {
    if (source.flow || painted.has(key(source))) continue;
    painted.add(key(source));
    if (m.heights?.[bedKey(source.x, source.z)] > 0) dry.push(source);
    else {
      queue.push(source);
      wet.add(key(source));
    }
  }
  if (m.heights)
    for (let i = 0; i < queue.length; i++) {
      const t = queue[i];
      for (const [dx, dz] of steps) {
        const x = t.x + dx,
          z = t.z + dz,
          id = bedKey(x, z);
        if (!(m.heights[id] < 0) || m.waterStops?.[id] || wet.has(x + "," + z))
          continue;
        wet.add(x + "," + z);
        queue.push({ x, z, flow: true });
      }
    }
  m.water = queue;
  if (dry.length) m.dryWater = dry;
  else delete m.dryWater;
  if (m.p)
    m.p = m.p.filter(
      (p) => !aquatic(p) || [...occupiedWater(p)].every((t) => wet.has(key(t))),
    );
}
