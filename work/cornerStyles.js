const styles = ["square", "round", "chamfer"];

// Invert the building's quarter turns before keying the corner. Rounding
// absorbs small projection errors without merging distinct inset posts.
function key(b, f, x, z) {
  const dx = x - b.x,
    dz = z - b.z;
  const [u, v] = [
    [dx, dz],
    [dz, -dx],
    [-dx, -dz],
    [-dz, dx],
  ][b.r & 3];
  return [f ?? "*", Math.round(u * 1000), Math.round(v * 1000)].join(":");
}

export function cornerStyle(b, f, x, z) {
  const overrides = b.cornerStyles;
  const value = overrides?.[key(b, f, x, z)] ?? overrides?.[key(b, null, x, z)];
  return styles.includes(value)
    ? value
    : ["oak", "stone", "iron"].includes(value)
      ? "round"
      : "square";
}

export function cycleCorner(b, f, x, z) {
  const next =
    styles[(styles.indexOf(cornerStyle(b, f, x, z)) + 1) % styles.length];
  const overrides = { ...b.cornerStyles },
    id = key(b, f, x, z);
  const inherited = f == null ? "square" : cornerStyle(b, null, x, z);
  if (next === inherited) delete overrides[id];
  else overrides[id] = next;
  if (Object.keys(overrides).length) b.cornerStyles = overrides;
  else delete b.cornerStyles;
  return next;
}
