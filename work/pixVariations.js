// Run with Node 22+ from the Hearth source folder. The files contain linear
// multipliers, not display colours. The renderer repeats each map every six tiles.
import { crc32, deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
const out = process.argv[2] || "pix-test/variants";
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
// Limewash base. Large quiet fields make the oak and pigments readable.
function wash() {
  stamp(0, 0, N, N, 132, 0);
  for (let i = 0; i < 300; i++) {
    const x = roll(256),
      y = roll(256),
      v = roll(3) ? 107 + roll(18) : 146,
      w = 4 + roll(18);
    stamp(x, y, w, 4, v, 3);
    stamp(x + 3, y - 2, w - 1, 3, v, 4);
    stamp(x - 2, y + 3, w - 2, 2, v + 5, 2);
  }
}
function tudor() {
  wash();
  for (let y = 0; y < N; y += 128) {
    for (let x = 0; x < N; x += 64) {
      for (let j = 0; j < 84; j++) {
        const u =
          x +
          ((x + y / 2) % 128
            ? 63 - Math.floor(j * 0.75)
            : Math.floor(j * 0.75));
        stamp(u - 7, y + j, 16, 1, 23, 8, -6);
        stamp(u - 5, y + j, 11, 1, 44, 21, -14);
        stamp(u - 5, y + j, 2, 1, 66, 24, -13);
        if (j % 18 > 5) stamp(u + 1, y + j, 2, 1, 31, 16, -12);
      }
      for (let j = 0; j < 26; j++) {
        const width = 26 - j;
        stamp(x - width, y + 88 + j, 2 * width, 1, 32, 16, -9);
        stamp(x - width, y + 88 + j, 2, 1, 54, 19, -12);
      }
    }
    for (const b of [y, y + 82]) {
      stamp(0, b - 5, N, 13, 19, 7, -5);
      stamp(0, b - 4, N, 9, 39, 18, -13);
      stamp(0, b - 4, N, 2, 56, 22, -13);
      for (let i = 0; i < 15; i++)
        stamp(roll(N), b - 1 + roll(5), 6 + roll(22), 1, 28, 10, -8);
    }
  }
  for (let x = 0; x < N; x += 64) {
    stamp(x - 6, 0, 14, N, 21, 8, -7);
    stamp(x - 5, 0, 10, N, 42, 20, -13);
    stamp(x - 5, 0, 2, N, 59, 22, -12);
    for (let i = 0; i < 21; i++)
      stamp(x - 2 + roll(6), roll(N), 1, 7 + roll(20), 29, 13, -10);
    for (let y of [0, 82, 128, 210]) {
      stamp(x - 2, y - 2, 5, 5, 14);
      stamp(x - 2, y - 2, 4, 3, 68, 4);
    }
  }
}
// Painted Frieze ? ochre borders, blue lozenges and small four-petal rosettes.
function frieze() {
  wash();
  for (let b = 0; b < N; b += 128) {
    for (let y of [b + 18, b + 93]) {
      stamp(0, y - 14, N, 29, 87, 44, -36);
      stamp(0, y - 10, N, 21, 158, 6, -6);
      for (let s of [-1, 1]) stamp(0, y + s * 17, N, 2, 95, 43, -31);
      for (let x = 0; x < N; x += 32) {
        for (let j = -12; j <= 12; j++) {
          let w = 12 - Math.abs(j);
          stamp(x - w, y + j, 2 * w + 1, 1, 63, -44, -8);
          if (w > 3) stamp(x - w + 3, y + j, 2 * w - 5, 1, 126, 29, -16);
          if (w > 7) stamp(x - w + 7, y + j, 2 * w - 13, 1, 86, 57, -42);
        }
        for (let s of [-1, 1]) {
          stamp(x + 14, y + s * 5 - 2, 4, 5, 76, 50, -37);
          stamp(x + 14 + s * 4, y - 1, 4, 3, 76, 50, -37);
        }
      }
    }
    for (let i = 0; i < 32; i++)
      stamp(
        roll(N),
        b + (roll(2) ? 13 : 87) + roll(14),
        2 + roll(4),
        2,
        123,
        8,
      );
  }
}
function logs() {
  const curve = [
    47, 76, 115, 157, 183, 194, 182, 167, 155, 151, 132, 115, 99, 80, 55, 28,
  ];
  for (let y = 0; y < N; y += 32) {
    const v = roll(44) - 19;
    for (let j = 0; j < 16; j++) stamp(0, y + 2 * j, N, 2, curve[j] + v, 4);
    for (let i = 0; i < 39; i++) {
      const x = roll(N),
        j = 2 + roll(12),
        ink = curve[j] + v + (roll(2) ? 32 : -40),
        w = 10 + roll(42);
      stamp(x, y + j * 2, w, 1, ink);
      stamp(x + w, y + j * 2 + 1, 7, 1, ink);
    }
    for (let x = 0; x < N; x += 128) {
      let u = x + 19 + roll(86),
        b = y + 12 + roll(7);
      for (let j = -5; j <= 5; j++) {
        const w = [13, 10, 8, 6, 4, 2][Math.abs(j)];
        stamp(u - w, b + j, w * 2, 1, Math.abs(j) > 3 ? 191 : 88);
        if (Math.abs(j) <= 2) stamp(u - w + 4, b + j, w - 2, 1, 42, -6);
      }
    }
    const end = y % 64 ? 72 : 200;
    stamp(end - 3, y + 1, 6, 29, 25, -3);
    stamp(end + 2, y + 3, 2, 25, 175);
    for (let u of [end - 10, end + 11]) {
      stamp(u - 3, y + 12, 7, 7, 32, -5);
      stamp(u - 2, y + 12, 5, 3, 95, -12);
    }
  }
}
function battens() {
  for (let x = 0; x < N; x += 32) {
    const tone = 103 + roll(77);
    stamp(x, 0, 32, N, tone, 7);
    for (let n = 0; n < 45; n++) {
      const u = x + roll(28),
        y = roll(N),
        h = 8 + roll(45),
        v = tone + (roll(2) ? 31 : -37);
      stamp(u, y, 2, h, v);
      stamp(u + 1, y + h, 2, 6, v);
    }
    for (let y = 0; y < N; y += 82) {
      const u = x + 11 + roll(10),
        b = y + roll(58);
      stamp(u - 3, b - 8, 7, 16, tone - 41);
      stamp(u - 2, b - 6, 4, 10, 54);
      stamp(u - 1, b - 14, 2, 6, tone - 36);
    }
  }
  for (let x = 0; x < N; x += 32) {
    stamp(x - 4, 0, 12, N, 39, -4);
    stamp(x - 4, 0, 8, N, 191, 2);
    stamp(x - 2, 0, 6, N, 107, 5);
    for (let y = 0; y < N; y += 64) {
      stamp(x - 2, y, 5, 5, 36, -6);
      stamp(x - 2, y, 4, 2, 138, -22);
      stamp(x, y + 14 + roll(12), 2, 21, 78, -1);
    }
  }
}
function ashlar() {
  stamp(0, 0, N, N, 39, -4);
  for (let y = 0; y < N; y += 32)
    for (let x = y % 64; x < N; x += 64) {
      const v = 121 + roll(56),
        t = roll(15) - 11;
      stamp(x + 1, y + 1, 62, 30, v - 60, t);
      stamp(x + 1, y + 1, 61, 3, v + 45, t);
      stamp(x + 1, y + 3, 3, 25, v + 21, t);
      stamp(x + 4, y + 4, 55, 23, v - 22, t);
      for (let j = 0; j < 17; j++) {
        let a = Math.max(0, 4 - j, j - 12);
        stamp(
          x + 7 + a,
          y + 6 + j,
          49 - 2 * a,
          1,
          j < 2 ? v + 31 : j > 14 ? v - 27 : v,
          t,
        );
      }
      for (let n = 0; n < 7; n++) {
        let u = x + 10 + roll(37),
          b = y + 9 + roll(11),
          d = roll(2) ? v + 18 : v - 24;
        stamp(u, b, 3 + roll(6), 2, d, t);
        stamp(u + 2, b - 1, 3, 1, d, t);
      }
      const origin = x + 10 + roll(36),
        dir = roll(2) ? 1 : -1,
        depth = 8 + roll(10);
      if (!roll(3))
        for (let j = 0; j < depth; j++) {
          const u =
            origin + dir * (j < 5 ? j : j < 10 ? 7 - Math.floor(j / 2) : j - 8);
          stamp(u, y + 1 + j, 2, 1, v - 80);
          stamp(u + 2, y + 1 + j, 2, 1, v + 25);
        }
    }
}
// Rounded river rock. Wrap the nearest two stone centres across the seam.
function river() {
  const sites = [];
  for (let j = 0; j < 13; j++)
    for (let i = 0; i < 9; i++) {
      sites.push({
        x: Math.floor(((i + 0.5 * (j % 2)) * N) / 9) + roll(13),
        y: Math.floor((j * N) / 13) + roll(10),
        v: 84 + roll(96),
        t: roll(62) - 36,
      });
    }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let best = 1e6,
        next = 1e6,
        rock,
        u,
        b;
      for (let s of sites) {
        let dx = ((x - s.x + 128) & 255) - 128,
          dy = ((y - s.y + 128) & 255) - 128;
        const r = dx * dx + dy * dy * 1.7;
        if (r < best) {
          next = best;
          best = r;
          rock = s;
          u = dx;
          b = dy;
        } else if (r < next) next = r;
      }
      const rim = Math.sqrt(next) - Math.sqrt(best),
        r = Math.sqrt(best);
      if (rim < 2 || r > 17) {
        stamp(x, y, 1, 1, 58, -5, 6);
        continue;
      }
      const bevel = rim < 6 || r > 13;
      const v = rock.v + (bevel ? (u + b * 2 < 0 ? 40 : -50) : b > 3 ? -23 : 0);
      stamp(x, y, 1, 1, v, rock.t);
    }
  for (let { x, y, v, t } of sites) {
    stamp(x - 5, y - 3, 6, 2, v + 33, t);
    stamp(x - 3, y - 4, 5, 1, v + 33, t);
    if (roll(2)) stamp(x + 1, y + 1, 4, 2, v - 27, t);
  }
}
function fired(x, y, u, v, w, h, brick, blue = false) {
  let edge = Math.min(u, v),
    side = Math.min(w - 1 - u, h - 1 - v);
  if (edge === 0) {
    stamp(x, y, 1, 1, 182, -70, 61);
    return;
  }
  const tint = blue ? -27 : 18;
  let tone =
    brick + (side === 0 ? -38 : edge === 1 ? 47 : side === 1 ? -17 : 0);
  if (v > 3 && v < 7 && u > 5 + (brick % 11) && u < 12 + (brick % 11))
    tone += 21;
  stamp(x, y, 1, 1, tone, tint, blue ? 1 : -7);
}
function herringbone() {
  const values = Array.from({ length: 256 }, () => 73 + roll(92));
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
      fired(x, y, u, v, 32, 16, values[col + row * 16]);
    }
}
function diamond() {
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 8; i++) {
      const p = 2 * i + (j % 2),
        dx = Math.abs((p % 8) - 4),
        dy = Math.abs((j % 8) - 4);
      const blue = dx + dy === 4,
        brick = blue ? 26 + roll(25) : 105 + roll(72);
      for (let v = 0; v < 16; v++)
        for (let u = 0; u < 32; u++)
          fired(p * 16 + u, j * 16 + v, u, v, 32, 16, brick, blue);
    }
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
for (const [kind, paint] of Object.entries({
  Timber2: logs,
  Timber3: battens,
  Stone2: ashlar,
  Stone3: river,
  Clay2: herringbone,
  Clay3: diamond,
  Plaster2: tudor,
  Plaster3: frieze,
})) {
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
    out + "/wall" + kind + ".png",
    Buffer.concat([
      Buffer.from("89504e470d0a1a0a", "hex"),
      chunk("IHDR", header),
      chunk("IDAT", deflateSync(lines)),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}
