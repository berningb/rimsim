// The Sculta courses have a common origin at the center of the eaves.
// Each spans one sixth of the rise, with a small drip lip over the row below.
export function pitched(t, y, color, style, piece, box, isCrown = false) {
  const { x, z, w, d } = t;
  const gable = style === "gable";
  const turn = d > w ? 1 : 0;
  const overhang = isCrown ? 0.6 : 0;
  const span = Math.max(w, d) + overhang;
  const depth = Math.min(w, d) + overhang;
  const endAtWall = t.axis === (turn ? "z" : "x");
  const height = isCrown
    ? Math.min(4.6, depth * (t.type === "tower" ? 0.59 : 0.39))
    : Math.min(endAtWall ? 0.65 : 1.72, depth * 0.42);
  const base = y + 0.165;
  const wood = 0x71402d;
  box(wood, x, y + 0.07, z, span, 0.19, depth, turn);
  for (let i = 0; i < 6; i++) {
    const shade = color + (i % 2 ? 0x080504 : 0);
    if (gable) {
      // A true Sculta triangular prism keeps both ends planar. Each
      // overlapping course extends a little past the one underneath.
      const f = i / 6;
      piece(
        "gable",
        shade,
        x,
        base + height * f,
        z,
        depth * (1 - f),
        height * (1 - f) * (0.9 + 0.02 * i),
        span - (5 - i) * 0.012,
        turn + 1,
      );
    } else {
      piece("peaked" + i, shade, x, base, z, span, height, depth, turn);
    }
  }
  if (gable) {
    // Contrasting plaster and central timber on both gable ends.
    for (const side of [-1, 1]) {
      const dx = turn ? 0 : side,
        dz = turn ? side : 0;
      const edge = span / 2;
      piece(
        "gable",
        0xffe5b5,
        x + dx * (edge - 0.015),
        base,
        z + dz * (edge - 0.015),
        depth * 0.84,
        height * 0.84,
        0.09,
        turn + 1,
      );
      box(
        wood,
        x + dx * (edge + 0.035),
        base + height * 0.42,
        z + dz * (edge + 0.035),
        0.032,
        height * 0.84,
        Math.min(0.14, depth * 0.08),
        turn,
      );
    }
  }
  const cap = Math.min(0.22, depth * 0.115);
  piece(
    "crownbar",
    wood,
    x,
    base + height - cap * 0.05,
    z,
    span * (gable ? 1 : 0.55),
    cap * 0.8,
    cap,
    turn,
  );
}
