import { Color } from "three";
import { elevation } from "./terrainEdit.js";

// Clockwise quarter turns from the Sculta kit's front (+z) edge.
const sides = [
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 0],
];
const key = (x, z) => x + "," + z;

// Keep tiny details fixed in world space as a brush stroke grows or is undone.
function variation(x, z) {
  let n =
    Math.imul(Math.floor(x), 0x9e3779b1) ^
    Math.imul(Math.floor(z), 0x85ebca77) ^
    0x165667b1;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
}

// The shader reads three rows of depth samples from the existing linear
// instance colour. Each 4-bit value is a quarter metre, with 15 for dry land.
function waterDepths(wet, x, z) {
  const sample = (u, v) => wet.get(key(u, v)) ?? 15;
  const row = (v) =>
    (sample(x - 1, v) + 16 * sample(x, v) + 256 * sample(x + 1, v)) / 4095;
  return new Color(row(z - 1), row(z), row(z + 1));
}

export function drawWater(tiles, model, grid, map = {}) {
  if (!tiles?.length) return;
  const wet = new Map();
  for (const { x, z } of tiles)
    wet.set(key(x, z), Math.max(0, -4 * elevation(map, x, z)));
  for (const { x, z } of tiles) {
    const seed = variation(x, z);
    for (const [r, [dx, dz]] of sides.entries()) {
      const adjacent = wet.get(key(x + dx, z + dz));
      if (adjacent !== undefined) {
        // One line per internal boundary. The kit already offsets the line.
        if (grid && r < 2) {
          const depth = (wet.get(key(x, z)) + adjacent) / 2;
          model("watergrid", x, 0, z, r, 1, depth < 6 ? 0x246a81 : 0x4485a2);
        }
        continue;
      }
      const rocks = ((seed >>> (r * 4)) & 15) < 3;
      // Raise alternate axes slightly where two sand strips meet.
      model(
        rocks ? "pebbles" : "shore",
        x + 0.4575 * dx,
        (r % 2) * 0.0015,
        z + 0.4575 * dz,
        r,
      );
    }
    model("water", x, 0, z, 0, 1, waterDepths(wet, x, z));
    if (seed >>> 28 < 3) {
      const ox = ((seed >>> 16) & 31) / 80 - 0.2;
      const oz = ((seed >>> 21) & 31) / 65 - 0.24;
      model("ripple", x + ox, 0, z + oz, (seed >>> 25) & 2);
    }
  }
}
