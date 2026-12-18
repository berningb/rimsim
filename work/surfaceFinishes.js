import { local, paintArea, roofCells } from "./tilePaint.js";
import { parts } from "./shape.js";
import { coverTiles, isDeck } from "./sectionCover.js";
import { patterns } from "./surfaceCatalog.js";

export function finishAt(b, kind, f, x, z) {
  return (
    b[kind + "Finishes"]?.[[f, ...local(b, x, z)].join(":")] ??
    b[kind + "Texture"] ??
    0
  );
}

function eachCell(rect, visit) {
  for (let i = 0; i < rect.w; i++)
    for (let j = 0; j < rect.d; j++)
      visit(rect.x - rect.w / 2 + i + 0.5, rect.z - rect.d / 2 + j + 0.5);
}

export function selectedPattern(b, kind, selection) {
  if (!selection)
    return Object.keys(b[kind + "Finishes"] || {}).length
      ? -1
      : (b[kind + "Texture"] ?? 0);
  let first;
  for (const t of selection.tiles)
    eachCell(t, (x, z) => {
      const n = finishAt(b, kind, selection.f, x, z);
      first = first === undefined || first === n ? n : -1;
    });
  return first ?? 0;
}

export function applyPattern(b, kind, selection, id) {
  const field = kind + "Finishes",
    key = kind + "Texture";
  if (!selection) {
    delete b[field];
    if (id) b[key] = id;
    else delete b[key];
  } else
    for (const t of selection.tiles)
      paintArea(b, selection.f, t, id === (b[key] ?? 0) ? null : id, field);
}

// Add the texture index to the existing sparse tint grid. The extra border
// covers overhanging shingles and never replaces a real tile.
export function surfacePaint(b, f, kind) {
  const roof = kind === "roof",
    colors = b[kind + "Cells"];
  const plain = colors ? roofCells(b, f, colors) : undefined;
  if (!b[kind + "Texture"] && !b[kind + "Finishes"] && !(roof && plain))
    return plain;
  const source = roof
    ? f === b.floors && !b.sectionCovers?.[f]?.patches?.length
      ? parts(b, f - 1)
      : coverTiles(b, f)
    : parts(b, f);
  const grid = new Map(),
    border = new Map();
  for (const t of source) {
    const terrace = roof && isDeck(b, f, t);
    eachCell(t, (x, z) => {
      const key = x + ":" + z,
        texture = finishAt(b, kind, f, x, z);
      const entry = patterns[texture];
      const cell = { x, z };
      if (texture && entry && (!terrace || texture > 9)) {
        cell.texture = texture;
        cell.color =
          roof && texture <= 9 ? (b.roofColor ?? entry[1]) : entry[1];
      }
      const tint = colors?.[[f, ...local(b, x, z)].join(":")];
      if (tint != null) cell.color = tint;
      // Extend the final color and finish into the overhang only. An
      // unpainted edge also owns its eave, ahead of diagonal neighbors.
      if (roof && !terrace) {
        for (let dx = -1; dx <= 1; dx++)
          for (let dz = -1; dz <= 1; dz++) {
            if (!dx && !dz) continue;
            const k = x + dx + ":" + (z + dz);
            if (dx && dz && border.has(k)) continue;
            border.set(k, { ...cell, x: x + dx, z: z + dz });
          }
      }
      grid.set(key, cell);
    });
  }
  for (const [key, cell] of border) if (!grid.has(key)) grid.set(key, cell);
  const result = Array.from(grid.values()).filter((t) => t.color != null);
  return result.length ? result : undefined;
}
