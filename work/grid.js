// Snap the footprint edges, not its center. Odd spans therefore have
// half-cell centers. Keep the same translation for every floor and wing.
export function snapBuilding(b, x = b.x, z = b.z) {
  return {
    ...b,
    x: Math.round(x - b.w / 2) + b.w / 2,
    z: Math.round(z - b.d / 2) + b.d / 2,
  };
}

// Mixed-parity footprints need a half-cell shift each time axes swap.
// Alternate direction so four turns always return to the starting cell.
export function snapRotation(turned) {
  const bias = turned.r % 2 ? 1 : -1;
  function axis(center, span) {
    const edge = center - span / 2;
    return (bias > 0 ? Math.round(edge) : -Math.round(-edge)) + span / 2;
  }
  return {
    ...turned,
    x: axis(turned.x, turned.w),
    z: axis(turned.z, turned.d),
  };
}

export const gridDelta = (d) => Math.sign(d) * Math.round(Math.abs(d));
