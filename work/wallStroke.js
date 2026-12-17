// The initial grid line stays fixed while the cursor determines the run.
export function wallStroke(start, end = start, r = 0) {
  if (![start?.x, start?.z, end?.x, end?.z].every(Number.isFinite)) return [];
  const dx = Math.abs(end.x - start.x),
    dz = Math.abs(end.z - start.z);
  const click = Math.max(dx, dz) < 0.08;
  const vertical = click || dx === dz ? r & 1 : Number(dz > dx);
  const along = vertical ? "z" : "x";
  const fixed = Math.round(start[vertical ? "x" : "z"]) || 0;
  const a = start[along],
    b = click ? a : end[along];
  // An endpoint exactly on a grid line finishes the segment before it.
  const low = Math.floor(Math.min(a, b));
  const high = Math.ceil(Math.max(a, b));
  const pieces = [];
  for (let i = low; i < Math.max(low + 1, high); i++) {
    pieces.push(
      vertical
        ? { x: fixed, z: i + 0.5, r: 1 }
        : { x: i + 0.5, z: fixed, r: 0 },
    );
  }
  return a > b ? pieces.reverse() : pieces;
}
