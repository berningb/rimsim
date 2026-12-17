export function local(b, x, z) {
  const u = x - b.x,
    v = z - b.z;
  return [
    [u, v],
    [v, -u],
    [-u, -v],
    [-v, u],
  ][b.r & 3];
}
function wallKey(b, f, run, along) {
  const u =
    run.min +
    Math.max(0, Math.min(run.max - run.min - 1, Math.floor(along - run.min))) +
    0.5;
  return [
    f,
    (run.side - (b.r || 0) + 4) % 4,
    ...local(b, ...(run.axis === "x" ? [u, run.at] : [run.at, u])),
  ].join(":");
}
export function wallCell(b, f, run, along) {
  return b.wallCells?.[wallKey(b, f, run, along)] ?? b.wallColor;
}
function put(b, name, key, color) {
  if ((b[name]?.[key] ?? null) === color) return false;
  const copy = { ...b[name] };
  if (color === null) delete copy[key];
  else copy[key] = color;
  if (Object.keys(copy).length) b[name] = copy;
  else delete b[name];
  return true;
}
export function paintWallCell(b, f, run, along, color, whole) {
  let changed = false;
  for (let a = whole ? run.min + 0.5 : along; ; a++) {
    changed = put(b, "wallCells", wallKey(b, f, run, a), color) || changed;
    if (!whole || a + 1 >= run.max) break;
  }
  return changed;
}
export function paintRoofCell(b, f, x, z, color) {
  return put(b, "roofCells", [f, ...local(b, x, z)].join(":"), color);
}
export function roofCells(b, f, cellsByKey = b.roofCells) {
  if (!cellsByKey) return;
  const cells = [];
  for (const [key, color] of Object.entries(cellsByKey)) {
    const [level, u, v] = key.split(":").map(Number);
    if (level !== f) continue;
    const [x, z] = [
      [u, v],
      [-v, u],
      [-u, -v],
      [v, -u],
    ][b.r & 3];
    cells.push({ x: b.x + x, z: b.z + z, color });
  }
  return cells.length ? cells : undefined;
}
export function paintBuilding(b, color) {
  let changed = !!(b.wallCells || b.roofCells);
  delete b.wallCells;
  delete b.roofCells;
  for (const k of ["wallColor", "roofColor"]) {
    changed ||= (b[k] ?? null) !== color;
    if (color === null) delete b[k];
    else b[k] = color;
  }
  return changed;
}
export function wallFinish(b, f, run, along) {
  return b.wallFinishes?.[wallKey(b, f, run, along)] ?? b.wallTexture;
}
export function setFinish(b, f, run, along, finish) {
  return put(b, "wallFinishes", wallKey(b, f, run, along), finish);
}
export function cycleSurface(b, f, t, interior) {
  const name = interior ? "floorCells" : "roofCells";
  const colors = interior
    ? [0x9d5938, 0x826e59, 0xebcd95, null]
    : [0x476a80, 0x408579, 0xc47637, 0x954634, null];
  const key = (x, z) => [f, ...local(b, x, z)].join(":");
  const x = t.x - t.w / 2 + 0.5,
    z = t.z - t.d / 2 + 0.5;
  const color =
    colors[(colors.indexOf(b[name]?.[key(x, z)] ?? null) + 1) % colors.length];
  return paintArea(b, f, t, color, name);
}
export function paintArea(b, f, t, color, name = "roofCells") {
  const x = t.x - t.w / 2 + 0.5,
    z = t.z - t.d / 2 + 0.5;
  let next;
  for (let i = 0; i < t.w; i++)
    for (let j = 0; j < t.d; j++) {
      const key = [f, ...local(b, x + i, z + j)].join(":");
      if ((b[name]?.[key] ?? null) === color) continue;
      next ??= { ...b[name] };
      if (color == null) delete next[key];
      else next[key] = color;
    }
  if (!next) return false;
  if (Object.keys(next).length) b[name] = next;
  else delete b[name];
  return true;
}

// A footprint edit may move the origin without moving the painted tiles.
export function rebaseFinishes(old, b) {
  if (old.x === b.x && old.z === b.z) return;
  const [dx, dz] = local(b, old.x, old.z);
  for (const field of [
    "wallCells",
    "wallFinishes",
    "roofCells",
    "floorCells",
    "floorFinishes",
    "roofFinishes",
    "cornerStyles",
  ]) {
    if (!old[field]) continue;
    const k = field === "cornerStyles" ? 1000 : 1;
    const shifted = {};
    for (const [key, value] of Object.entries(old[field])) {
      const parts = key.split(":"),
        i = parts.length - 2;
      parts[i] = Number(parts[i]) + dx * k;
      parts[i + 1] = Number(parts[i + 1]) + dz * k;
      shifted[parts.join(":")] = value;
    }
    b[field] = shifted;
  }
}
