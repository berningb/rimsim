// Sixteen painted pixels per metre. Wrap both the noise lattice and the
// brush marks so that all four edges meet when the meadow repeats.
export function paintMeadow(canvas, grid) {
  const size = 256;
  const tile = document.createElement("canvas");
  tile.width = tile.height = size;
  const ctx = tile.getContext("2d", { alpha: false });
  let seed = 23491;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = (n) => Math.floor(rand() * n);
  const wrap = (x) => (x + size) % size;
  const ease = (t) => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;
  function field(n) {
    const values = Array.from({ length: n * n }, () => rand() - 0.5);
    const sample = (i, j) => values[((j + n) % n) * n + ((i + n) % n)];
    return (x, y) => {
      const u = (x * n) / size,
        v = (y * n) / size;
      const i = Math.floor(u),
        j = Math.floor(v),
        t = ease(u - i);
      return mix(
        mix(sample(i, j), sample(i + 1, j), t),
        mix(sample(i, j + 1), sample(i + 1, j + 1), t),
        ease(v - j),
      );
    };
  }
  // Bend low-frequency patches in two independent directions, with a
  // second, finer scale of distortion breaking up their contours.
  const canopy = field(5),
    clover = field(10),
    driftX = field(7),
    driftY = field(8),
    scrub = field(32),
    grain = field(63);
  const grass = [
    "#225853",
    "#307460",
    "#42865e",
    "#52955c",
    "#65a35b",
    "#7ab05a",
    "#94bf60",
    "#b6cf66",
    "#d7dc78",
  ];
  const tones = new Uint8Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const edge = scrub(x, y),
        fleck = grain(x, y),
        u = x + 32 * driftX(x, y) + 7 * edge + 5 * fleck,
        v = y + 24 * driftY(x, y) + 4 * fleck - 9 * edge;
      const tone =
        4.08 +
        4.9 * canopy(u, v) +
        2.8 * clover(u, v) +
        1.35 * edge +
        0.7 * fleck +
        (rand() - 0.5) * 0.21;
      tones[y * size + x] = Math.max(
        0,
        Math.min(grass.length - 1, Math.round(tone)),
      );
    }
  for (let y = 0; y < size; y++) {
    let start = 0;
    while (start < size) {
      const shade = tones[y * size + start];
      let end = start + 1;
      while (end < size && tones[y * size + end] === shade) end++;
      ctx.fillStyle = grass[shade];
      ctx.fillRect(start, y, end - start, 1);
      start = end;
    }
  }

  function dab(x, y, color, w = 1, h = 1) {
    ctx.fillStyle = color;
    for (let row = 0; row < h; row++)
      for (let i = 0; i < w; i++)
        ctx.fillRect(wrap(x + i), wrap(y + row), 1, 1);
  }
  const toneAt = (x, y) => tones[wrap(y) * size + wrap(x)];
  const green = (n) => grass[Math.max(0, Math.min(8, n))];
  // Short, broken strokes follow the same diagonal as the leaf fans.
  for (let i = 0; i < 370; i++) {
    const x = pick(size),
      y = pick(size),
      delta = rand() < 0.5 ? -1 : 1;
    for (let n = pick(5) + 2; n > 0; n--) {
      const u = x + pick(13),
        v = y + pick(8),
        c = green(toneAt(u, v) + delta);
      dab(u, v, c, 2 + pick(4));
      if (rand() < 0.56) dab(u + 2, v - 1, c, 2);
    }
  }
  function sprig(x, y, pattern, palette) {
    const d = rand() < 0.5 ? -1 : 1;
    pattern.forEach((row, j) =>
      [...row].forEach((k, i) => {
        if (k !== ".") dab(x + i * d, y + j, palette[Number(k)]);
      }),
    );
  }
  const fans = [
    ["....3..", "2..32.3", ".212.2.", ".01110.", "..00..."],
    ["..3..", "..2.3", "2.12.", ".010."],
    ["...32.", ".3.2.3", ".2122.", "..110."],
    ["3..3..", "22.2.2", ".1122.", "..01.."],
    ["..3.", ".2.2", ".11."],
  ];
  for (let i = 0; i < 113; i++) {
    const x = pick(size),
      y = pick(size);
    for (let j = 0, n = 1 + pick(4); j < n; j++) {
      const u = x + j * 5 + pick(4),
        v = y + pick(11),
        t = toneAt(u, v);
      sprig(u, v, fans[pick(fans.length)], [
        green(t - 3),
        green(t - 2),
        green(t + 1),
        green(t + 3),
      ]);
    }
  }
  // Daisies, coral poppies and little clusters of broad clover.
  for (let i = 0; i < 22; i++) {
    const x = pick(size),
      y = pick(size);
    const petals = [
      ["#fb996a", "#d95754"],
      ["#fff6ca", "#ffc350"],
      ["#ffe98c", "#ed974b"],
    ][pick(3)];
    for (let j = 0, n = 2 + pick(4); j < n; j++) {
      const u = x + pick(14),
        v = y + pick(12);
      sprig(
        u,
        v,
        [".32..23.", "122.22..", ".0101...", ".21.23..", "32...2.."],
        [grass[0], grass[1], grass[4], grass[6]],
      );
      if (j % 2 === 0)
        sprig(
          u,
          v - 3,
          [".3.", "323", ".31", "01."],
          [grass[1], grass[2], petals[1], petals[0]],
        );
    }
  }
  const out = canvas.getContext("2d");
  out.save();
  out.resetTransform();
  out.imageSmoothingEnabled = false;
  out.drawImage(tile, 0, 0, canvas.width, canvas.height);
  if (grid) {
    out.fillStyle = "#3c67466b";
    for (let i = 0; i <= 16; i++) {
      out.fillRect((i * canvas.width) / 16 - 1, 0, 2, canvas.height);
      out.fillRect(0, (i * canvas.height) / 16 - 1, canvas.width, 2);
    }
  }
  out.restore();
}
