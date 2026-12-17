import { flowWater } from "./hydrology.js";
import { parts } from "./shape.js";
import { toWorld, toLocal } from "./diagonal.js";
import { footprintSize } from "./propBrush.js";

const key = (x, z) => x + "," + z;
const clamp = (n) => Math.max(-12, Math.min(12, n));
const read = (n) => (Number.isInteger(n) ? clamp(n) : 0);

export function elevation(m, x, z) {
  return read(m.heights?.[key(Math.floor(x), Math.floor(z))]) / 4;
}

export function cells(m) {
  const out = [];
  for (const [id, n] of Object.entries(m.heights || {})) {
    const [x, z] = id.split(",").map(Number);
    const y = read(n) / 4;
    if (
      y &&
      Number.isSafeInteger(x) &&
      Number.isSafeInteger(z) &&
      key(x, z) === id
    )
      out.push({ x: x + 0.5, z: z + 0.5, y });
  }
  return out;
}

export function brushCells(center, size) {
  if (
    !Number.isSafeInteger(size) ||
    size < 1 ||
    !Number.isFinite(center?.x) ||
    !Number.isFinite(center?.z)
  )
    return [];
  const left = Math.round(center.x - size / 2),
    back = Math.round(center.z - size / 2);
  if (!Number.isSafeInteger(left) || !Number.isSafeInteger(back)) return [];
  const out = [];
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++)
      out.push({ x: left + i + 0.5, z: back + j + 0.5 });
  return out;
}

// Scan only the ground plan. For diagonal rectangles the bounding box
// tests world X/Z and the local projections test the other two axes.
function scanGround(m, b, support) {
  if (!m.heights) return 0;
  let high = -Infinity;
  for (const part of parts(b, 0)) {
    const center = toWorld(b, part);
    const half = ((part.w + part.d) * Math.SQRT1_2) / 2;
    const w = b.diagonal ? half : part.w / 2,
      d = b.diagonal ? half : part.d / 2;
    const x0 = Math.floor(center.x - w + 1e-8),
      x1 = Math.ceil(center.x + w - 1e-8);
    const z0 = Math.floor(center.z - d + 1e-8),
      z1 = Math.ceil(center.z + d - 1e-8);
    if (![x0, x1, z0, z1].every(Number.isSafeInteger)) continue;
    for (let j = z0; j < z1; j++)
      for (let i = x0; i < x1; i++) {
        const x = i + 0.5,
          z = j + 0.5;
        if (b.diagonal) {
          const local = toLocal(b, { x, z });
          if (
            Math.abs(local.x - part.x) >= part.w / 2 + Math.SQRT1_2 - 1e-8 ||
            Math.abs(local.z - part.z) >= part.d / 2 + Math.SQRT1_2 - 1e-8
          )
            continue;
        }
        const id = key(i, j),
          y = read(m.heights[id]) / 4;
        high = Math.max(high, y);
        if (support) support.set(id, { x, z, y });
        else if (high === 3) return high;
      }
  }
  return high === -Infinity ? 0 : high;
}

export function baseHeight(m, b) {
  return scanGround(m, b);
}

export function foundationTiles(m, b) {
  // Adjacent rotated wings may intersect the same world tile.
  const support = new Map();
  const high = scanGround(m, b, support);
  return [...support.values()].filter((t) => t.y < high);
}

// Scan occupied footprints once per dab, rasterizing only the part inside
// the brush. Edge-mounted fences protect tiles on both sides of the seam.
export function blockedTiles(m, tiles, size) {
  if (!tiles.length) return new Uint8Array();
  const left = tiles[0].x - 0.5,
    back = tiles[0].z - 0.5;
  const blocked = new Uint8Array(tiles.length);
  function mask(x, z, w, d) {
    const x0 = Math.max(0, Math.floor(x - w / 2) - left),
      x1 = Math.min(size, Math.ceil(x + w / 2) - left);
    if (x0 >= x1) return;
    const z0 = Math.max(0, Math.floor(z - d / 2) - back),
      z1 = Math.min(size, Math.ceil(z + d / 2) - back);
    for (let j = z0; j < z1; j++) blocked.fill(1, j * size + x0, j * size + x1);
  }
  for (const p of m.p || []) {
    if (p.parent || p.type === "bridge" || p.type === "lily") continue;
    const [w, d] = footprintSize(p.type),
      r = p.r & 1;
    const width = Math.max(1, Math.round(p.spanX ?? w)),
      depth = Math.max(1, Math.round(p.spanZ ?? d));
    mask(p.x, p.z, r ? depth : width, r ? width : depth);
  }
  return blocked;
}

export function brushTargets(m, tiles, blocked, step) {
  // Compute the cut plane before writing any cells, including the heights
  // of earlier dabs so the order of a stroke cannot deepen its low spots.
  let low = Infinity,
    high = -Infinity;
  const levels = tiles.map(({ x, z }, i) => {
    const n = elevation(m, x, z) * 4;
    if (!blocked[i]) {
      low = Math.min(low, n);
      high = Math.max(high, n);
    }
    return n;
  });
  const cap = step < 0 && high > low ? Math.max(low, high + step) : null;
  return levels.map((n, i) => {
    if (blocked[i]) return n / 4;
    if (step === 0) return 0;
    return (cap === null ? clamp(n + step) : Math.min(n, cap)) / 4;
  });
}

export function sculpt(m, center, size, step, seen = new Set()) {
  if (!Number.isInteger(step)) return 0;
  const tiles = brushCells(center, size);
  const blocked = blockedTiles(m, tiles, size);
  const targets = brushTargets(m, tiles, blocked, step);
  let count = 0;
  for (const [i, p] of tiles.entries()) {
    if (blocked[i]) continue;
    const id = key(p.x - 0.5, p.z - 0.5);
    if (seen.has(id)) continue;
    seen.add(id);
    const n = read(m.heights?.[id]),
      next = targets[i] * 4;
    if (n === next) continue;
    if (next) (m.heights ??= {})[id] = next;
    else delete m.heights[id];
    if (m.waterStops) delete m.waterStops[id];
    count++;
  }
  if (count) flowWater(m);
  return count;
}
