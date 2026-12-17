// Run with Node 22+ from the Hearth source folder. The files contain linear
// multipliers, not display colours. The renderer repeats each map every six tiles.
import { crc32, deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
const out = process.argv[2] || "pix-test/surfaces";
mkdirSync(out, { recursive: true });
const N = 256,
  rgb = Buffer.alloc(N * N * 3);
let state;
function roll(n) {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return Math.floor((state * n) / 4294967296);
}
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
function stamp(x, y, w, h, v, t = 0, g = 0) {
  const r = clamp(v + t),
    green = clamp(v + g),
    b = clamp(v - t);
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) {
      let k = ((j & 255) * N + (i & 255)) * 3;
      rgb[k] = r;
      rgb[k + 1] = green;
      rgb[k + 2] = b;
    }
}
// Rows follow gravity from ridge to eave. In a curved course each column
// starts exactly where the previous tile lip ends, including at the wrap.
const pixel = (x, y, v, t = 0, g = 0) => stamp(x, y, 1, 1, v, t, g);
function each(w, h, offset, paint) {
  for (let y = 0; y < N; y += h)
    for (let x = 0; x < N; x += w)
      paint(x + ((y / h) % 2 ? offset : 0), y, w, h);
}
function chips(x, y, w, h, v, t, n = 3) {
  for (let a = 0; a < n; a++) {
    const u = x + 3 + roll(w - 11),
      b = y + 3 + roll(h - 7),
      shade = v + (roll(2) ? 22 : -28);
    stamp(u, b, 4 + roll(4), 2, shade, t);
    stamp(u + 2, b - 1, 3, 1, shade, t);
  }
}
function barrel() {
  const profile = [
    52, 80, 106, 132, 165, 195, 211, 202, 174, 161, 142, 117, 87, 60, 41, 36,
    46, 70, 92, 115, 131, 149, 155, 154, 154, 151, 150, 139, 129, 117, 79, 45,
  ];
  each(32, 32, 0, (x, y) => {
    const shade = roll(37) - 18;
    for (let i = 0; i < 32; i++) {
      const lip =
        i < 16
          ? 4 - Math.floor(Math.abs(i - 7) * 0.62)
          : Math.floor(Math.abs(i - 23) * 0.45);
      for (let j = 0; j < 32; j++) {
        const v =
          profile[i] +
          shade +
          (j < 3 ? -64 : j < 6 ? -21 : j === 28 ? 43 : j > 28 ? -51 : 0);
        pixel(x + i, y + j + lip, v, 6);
      }
    }
    stamp(x + 5, y + 9 + roll(5), 2, 7 + roll(8), 219 + shade, 9);
    chips(x + 16, y + 6, 16, 21, 137 + shade, 6, 2);
  });
}
function scallop() {
  // Fish-scale tiles, with an exposed crescent below the lap above.
  for (let row = 15; row >= -1; row--) {
    for (let col = 0; col < 8; col++) {
      const x = 32 * col + (row & 1) * 16,
        y = 16 * row - 9;
      const v = 97 + ((col * 41 + (row & 15) * 71) % 78),
        t = (col % 3) * 8;
      for (let j = row < 0 ? 16 : 0; j < 26; j++) {
        const inset =
          j < 13 ? 0 : [0, 0, 0, 1, 1, 2, 2, 3, 4, 5, 6, 8, 11][j - 13];
        const d = 32 - 2 * inset;
        stamp(x + inset, y + j, d, 1, 41, 0);
        if (j < 24) {
          stamp(
            x + inset + 1,
            y + j,
            d - 3,
            1,
            j < 9 ? v - 43 : j < 13 ? v - 18 : v,
            t,
          );
          stamp(x + inset + 1, y + j, 2, 1, v + 23, t);
          if (j > 15)
            stamp(x + inset + 3, y + j, d - 6, 1, j === 23 ? v + 27 : v - 7, t);
        }
      }
      stamp(x + 7, y + 16, 3, 3, v + 31, t);
      stamp(x + 10, y + 19, 4, 2, v + 31, t);
      stamp(x + 18, y + 17, 6, 2, v - 18, t);
    }
  }
}
function ridge() {
  each(32, 16, 16, (x, y) => {
    const v = 104 + roll(74),
      t = roll(23) - 4;
    stamp(x, y, 32, 16, 42, 1);
    stamp(x + 1, y + 1, 30, 12, v, t);
    stamp(x + 1, y + 1, 30, 2, v - 40, t);
    stamp(x + 2, y + 3, 4, 10, v - 38, t);
    stamp(x + 25, y + 3, 5, 10, v - 46, t);
    stamp(x + 6, y + 3, 2, 9, v + 54, t);
    stamp(x + 23, y + 3, 2, 9, v + 37, t);
    stamp(x + 6, y + 12, 19, 2, v + 21, t);
    stamp(x + 7, y + 14, 17, 1, v - 41, t);
    chips(x + 6, y + 2, 18, 10, v, t, 1);
  });
}
function slate(x, y, w, h, base, t) {
  stamp(x, y, w, h, 34, -5);
  stamp(x + 1, y + 1, w - 2, h - 3, base, t);
  stamp(x + 1, y + 1, w - 2, 3, base - 43, t);
  stamp(x + 1, y + 4, 2, h - 6, base + 22, t);
  stamp(x + 3, y + h - 4, w - 6, 2, base + 39, t);
  stamp(x + w - 4, y + 3, 3, h - 7, base - 22, t);
  const chip = 3 + roll(w - 10);
  stamp(x + chip, y + h - 3, 5, 2, base - 35, t);
  stamp(x + chip + 1, y + h - 4, 3, 1, base + 24, t);
  chips(x + 1, y, w - 4, h - 2, base, t, 2);
}
function welsh() {
  for (let y = 0; y < 256; y += 16) {
    const start = roll(24);
    for (let x = start; x < start + 256; x += 64) {
      const w = 21 + roll(21);
      slate(x, y, w, 16, 90 + roll(90), roll(29) - 16);
      slate(x + w, y, 64 - w, 16, 90 + roll(90), roll(29) - 16);
    }
  }
}
function diamond() {
  const shades = Array.from({ length: 64 }, () => 96 + roll(79));
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const a = (x + y) & 255,
        b = (y - x) & 255,
        u = a % 32,
        v = b % 32;
      const base = shades[(a >> 5) + (b >> 5) * 8];
      let ink =
        Math.min(u, v) < 2
          ? 36
          : Math.min(u, v) < 6
            ? base - 42
            : Math.max(u, v) > 28
              ? base + 46
              : base;
      if (u > 6 && u < 10 && v > 10 && v < 23) ink += 21;
      if (u > 22 && v > 22) ink -= 41;
      pixel(x, y, ink, (base % 23) - 9);
    }
}
function banded() {
  each(32, 16, 16, (x, y) => {
    const a = y % 64;
    slate(
      x,
      y,
      32,
      16,
      (a === 16 ? 179 : a === 32 ? 83 : 124) + roll(30),
      a === 16 ? 23 : -14,
    );
    if (a === 16)
      for (let j = 0; j < 6; j++) {
        stamp(x + 15 - j, y + 3 + j, 2 * j + 2, 1, 69, -12);
        stamp(x + 15 - j, y + 13 - j, 2 * j + 2, 1, 69, -12);
      }
  });
}
function thatch() {
  each(32, 32, 16, (x, y) => {
    const base = 109 + roll(44);
    for (let i = 0; i < 32; i += 2) {
      const v = base + roll(67) - 26,
        h = 24 + roll(8);
      stamp(x + i, y, 2, 32, 53, 6);
      stamp(x + i, y, 2, h, v, 5);
      stamp(x + i, y, 2, 5 + roll(7), v - 49);
      stamp(x + i, y + 11 + roll(5), 1, 9, v + 49, 8);
      stamp(x + i, y + h - 5, 2, 3, v + 27);
    }
    stamp(x, y, 4, 26, 68);
    stamp(x + 4, y + 2, 2, 21, 98);
    stamp(x, y + 6, 32, 4, 63);
    stamp(x, y + 6, 32, 2, 163, 10);
    stamp(x + 9, y + 5, 3, 6, 101);
    stamp(x + 11, y + 5, 2, 6, 198);
  });
}
function cedar() {
  for (let y = 0; y < 256; y += 32) {
    let x = roll(16);
    for (let i = 0; i < 8; i++) {
      const a = 12 + roll(9);
      for (const w of [a, 32 - a]) {
        const v = 103 + roll(89),
          h = 27 + roll(5);
        stamp(x, y, w, 32, 36, -3);
        stamp(x + 1, y, w - 2, h, v, 4);
        stamp(x + 1, y, w - 2, 6, v - 54);
        stamp(x + 2, y + h - 3, w - 4, 2, v + 39);
        for (let j = 0; j < 4; j++)
          stamp(
            x + 2 + roll(w - 5),
            y + 4 + roll(7),
            2,
            7 + roll(9),
            v + (j % 2 ? 24 : -38),
          );
        if (!roll(3)) stamp(x + 4, y + h - 8, 2, 8, 41);
        x += w;
      }
    }
  }
}
function turf() {
  each(32, 32, 16, (x, y) => {
    const v = 103 + roll(55);
    stamp(x, y, 32, 32, 52, 29, -26);
    stamp(x, y + 26, 32, 2, 95, 54, -35);
    for (let i = 0; i < 32; i += 4) {
      const h = 19 + roll(8),
        u = x + i;
      stamp(u, y, 4, h, v, 7);
      stamp(u, y, 4, 4 + roll(5), v - 51, -10);
      stamp(u, y + h - 5, 4, 5, v + 41, 24);
      stamp(u + 1, y + h - 7, 2, 3, v + 35, 17);
    }
    for (let i = 0; i < 7; i++) {
      const u = x + roll(27),
        b = y + 9 + roll(7);
      stamp(u, b, 5, 2, v - 36, -17);
      stamp(u + 2, b - 2, 3, 2, v + 33, 21);
    }
    if (!roll(3)) stamp(x + 12, y + 11, 4, 3, 221, 31);
  });
}
// Floorboards, woven woodblocks and alternating parquet panels.
function planks() {
  each(128, 16, 64, (x, y) => {
    const v = 104 + roll(77),
      t = roll(19) - 8;
    stamp(x, y, 128, 16, 44, -6);
    stamp(x + 2, y + 1, 126, 14, v, t);
    stamp(x + 2, y + 1, 125, 1, v + 38, t);
    stamp(x + 2, y + 13, 126, 2, v - 39, t);
    for (let i = 0; i < 12; i++) {
      const u = x + 5 + roll(89),
        b = y + 3 + roll(9),
        d = v + (i % 2 ? -27 : 27);
      stamp(u, b, 12 + roll(19), 1, d, t);
      stamp(u - 3, b + 1, 6, 1, d, t);
    }
    const u = x + 24 + roll(80);
    stamp(u - 9, y + 7, 19, 3, v - 37);
    stamp(u - 5, y + 6, 10, 5, v - 40);
    stamp(u - 4, y + 7, 7, 3, 63);
    stamp(u - 5, y + 5, 10, 1, v + 28);
    for (let end of [x + 5, x + 122]) {
      stamp(end, y + 6, 3, 4, 35, -5);
      stamp(end, y + 6, 2, 1, 109, -14);
    }
  });
}
function herringbone() {
  const values = Array.from({ length: 256 }, () => 89 + roll(95));
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const a = (x + y) & 255,
        b = (y - x) & 255,
        i = a >> 4,
        j = b >> 4,
        phase = (i - j) & 3;
      const vertical = phase >= 2;
      const col = (i - (phase === 1 ? 1 : 0)) & 15,
        row = (j - (phase === 2 ? 1 : 0)) & 15;
      const u = vertical ? (b - row * 16) & 255 : (a - col * 16) & 255,
        v = vertical ? a % 16 : b % 16;
      const tone = values[col + row * 16];
      const grain = (v === 6 || v === 11) && u > tone % 11 && u < 26 ? -29 : 0;
      pixel(
        x,
        y,
        Math.min(u, v) < 2 ? 46 : v === 2 ? tone + 39 : tone + grain,
        vertical ? 12 : -7,
      );
    }
}
function parquet() {
  each(64, 64, 0, (x, y) => {
    const flip = ((x + y) / 64) % 2 === 1;
    stamp(x, y, 64, 64, 36);
    stamp(x + 1, y + 1, 62, 62, 85);
    stamp(x + 3, y + 3, 58, 58, 179);
    stamp(x + 5, y + 5, 54, 54, 51);
    for (let i = 0; i < 4; i++) {
      const v = 106 + roll(77);
      function bar(u, b, w, h, d) {
        if (flip) stamp(x + b, y + u, h, w, d);
        else stamp(x + u, y + b, w, h, d);
      }
      const b = 6 + i * 13;
      bar(6, b, 52, 12, v);
      bar(6, b, 52, 2, v + 25);
      for (let n = 0; n < 5; n++)
        bar(
          7 + roll(24),
          b + 3 + roll(8),
          9 + roll(18),
          1,
          v + (n % 2 ? 24 : -26),
        );
    }
    stamp(x - 4, y - 4, 9, 9, 46);
    stamp(x - 2, y - 2, 5, 5, 193);
  });
}
function slab(x, y, w, h, v, t) {
  const k = 2 + roll(4);
  for (let i = 1; i < h; i++) {
    const s = Math.max(0, k - i, k + i - h);
    stamp(
      x + s + 1,
      y + i,
      w - 2 * s - 2,
      1,
      i < 3 ? v + 33 : i >= h - 3 ? v - 46 : v,
      t,
    );
    if (i >= 3 && i < h - 3) {
      stamp(x + s + 1, y + i, 2, 1, v + 21, t);
      stamp(x + w - s - 3, y + i, 2, 1, v - 27, t);
    }
  }
  chips(x + 2, y + 1, w - 4, h - 3, v, t, Math.ceil((w * h) / 390));
}
function flagstone() {
  stamp(0, 0, N, N, 51, -6);
  each(64, 64, 32, (x, y) => {
    const a = 21 + roll(23),
      b = 24 + roll(16);
    for (let [u, j, w, h] of [
      [0, 0, a, 64],
      [a, 0, 64 - a, b],
      [a, b, 64 - a, 64 - b],
    ])
      slab(x + u, y + j, w, h, 92 + roll(83), roll(32) - 16);
  });
}
function cobble() {
  stamp(0, 0, N, N, 48, -3);
  each(64, 16, 31, (x, y) => {
    const a = 18 + roll(6),
      b = 19 + roll(5);
    for (let w of [a, b, 64 - a - b]) {
      const v = 92 + roll(88),
        t = roll(33) - 17;
      for (let j = 1; j < 15; j++) {
        const k = [0, 5, 3, 2, 2, 1, 1, 1, 1, 1, 1, 2, 2, 3, 5][j];
        stamp(
          x + k,
          y + j,
          w - 2 * k,
          1,
          j < 4 ? v + 29 : j > 11 ? v - 34 : v,
          t,
        );
      }
      chips(x + 1, y + 1, w - 2, 13, v, t, 1);
      x += w;
    }
  });
}
function checker() {
  stamp(0, 0, N, N, 75, -3);
  each(32, 32, 0, (x, y) => {
    const light = (x + y) % 64 === 0,
      v = (light ? 143 : 36) + roll(22);
    slab(x, y, 32, 32, v, light ? 6 : -12);
    const drift = roll(2) ? 1 : -1,
      start = 7 + roll(6);
    if (roll(2))
      for (let i = 0; i < 12; i++) {
        const u = x + start + i,
          b = y + 14 + drift * (i >> 1);
        stamp(u, b, 2, 1, v + 16, light ? 5 : -9);
      }
  });
}
function terracotta() {
  stamp(0, 0, N, N, 177, -27, 34);
  each(32, 32, 0, (x, y) => {
    let v = 84 + roll(77),
      t = roll(21) + 5;
    slab(x, y, 32, 32, v, t);
    stamp(x + 6, y + 5, 20, 1, v + 26, t);
    stamp(x + 5, y + 6, 1, 20, v + 26, t);
  });
}
function cloister() {
  stamp(0, 0, N, N, 69, -7);
  each(32, 32, 0, (x, y) => {
    const v = 132 + roll(48);
    for (let j = 1; j < 31; j++) {
      const k = Math.max(1, 9 - j, j - 22);
      stamp(
        x + k,
        y + j,
        32 - 2 * k,
        1,
        j < 3 ? v + 31 : j > 28 ? v - 32 : v,
        3,
      );
      stamp(x + k, y + j, 1, 1, v + 22);
      stamp(x + 31 - k, y + j, 1, 1, v - 26);
    }
    chips(x + 3, y + 3, 26, 26, v, 2);
    for (let j = -6; j <= 6; j++) {
      const r = 6 - Math.abs(j);
      stamp(x - r, y + j, 2 * r + 1, 1, 53, -35);
      if (r >= 3) stamp(x - r + 3, y + j, 2 * r - 5, 1, 159, 36);
    }
  });
}
// Eight-point encaustic medallions. The two squares share one centre.
function star() {
  each(64, 64, 0, (x, y) => {
    const base = 133 + roll(28);
    for (let j = -32; j < 32; j++)
      for (let i = -32; i < 32; i++) {
        const a = Math.abs(i),
          b = Math.abs(j),
          m = Math.max(a, b),
          d = a + b;
        const r = Math.min(m * 1.4, d);
        let c = [base, 18];
        if (d > 47) c = [89, 57, -32];
        if (m === 32 || d === 48) c = [52, -7];
        if (r < 29) c = [59, -21];
        if (r < 26) c = [176, 39];
        if (r < 23) c = [64, -47, 7];
        if (d < 13 || m < 9) c = [183, 38];
        if (d < 8) c = [94, 67, -39];
        if (d < 4) c = [202, 9];
        if ((a < 2 || b < 2) && r > 14 && r < 20) c = [128, 9];
        pixel(x + i, y + j, ...c);
      }
  });
}
function uint(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(key, data) {
  const body = Buffer.concat([Buffer.from(key), data]);
  return Buffer.concat([uint(data.length), body, uint(crc32(body))]);
}
for (const [index, paint] of [
  barrel,
  scallop,
  ridge,
  welsh,
  diamond,
  banded,
  thatch,
  cedar,
  turf,
  planks,
  herringbone,
  parquet,
  flagstone,
  cobble,
  checker,
  terracotta,
  cloister,
  star,
].entries()) {
  const kind = (index < 9 ? "roof" : "floor") + ((index % 9) + 1);
  stamp(0, 0, N, N, 128);
  state = 7919;
  paint();
  const lines = Buffer.alloc((3 * N + 1) * N);
  for (let j = 0; j < N; j++)
    rgb.copy(lines, j * (3 * N + 1) + 1, j * 3 * N, (j + 1) * 3 * N);
  const header = Buffer.concat([
    uint(N),
    uint(N),
    Buffer.from([8, 2, 0, 0, 0]),
  ]);
  writeFileSync(
    out + "/" + kind + ".png",
    Buffer.concat([
      Buffer.from("89504e470d0a1a0a", "hex"),
      chunk("IHDR", header),
      chunk("IDAT", deflateSync(lines)),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}
