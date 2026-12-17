// Run with Node 22+ from the Hearth source folder. The files contain linear
// multipliers, not display colours. The renderer repeats each map every six tiles.
import { crc32, deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
const out = process.argv[2] || "pix-test/walls";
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
function timber() {
  stamp(0, 0, N, N, 53, -6);
  let y = 0;
  for (const h of [
    14, 18, 16, 12, 15, 21, 16, 16, 19, 13, 14, 18, 17, 15, 16, 16,
  ]) {
    const half = 97 + roll(62);
    let x = roll(128);
    for (const w of [half, 256 - half]) {
      const v = 139 + roll(68),
        t = roll(22) - 10;
      stamp(x + 2, y + 1, w - 2, h - 2, v, t);
      stamp(x + 2, y + 1, w - 3, 1, v + 36, t + 6);
      stamp(x + 2, y + h - 3, w - 2, 2, v - 30, t - 4);
      stamp(x + 2, y + 2, 2, h - 5, v - 32, t - 4);
      stamp(x + w - 2, y + 2, 2, h - 5, v + 15, t);
      // Growth lines bend around an eye of darker heartwood.
      const knot = roll(4) !== 0,
        cx = x + 28 + roll(w - 55),
        cy = y + (h >> 1) + roll(3) - 1;
      for (let row = y + 3; row < y + h - 3; row += 2 + roll(2)) {
        let a = x + 4 + roll(12);
        while (a < x + w - 8) {
          const end = Math.min(x + w - 3, a + 9 + roll(32));
          const ink = roll(2) ? v - 31 - roll(20) : v + 16 + roll(14);
          const step = a + roll(end - a),
            drift = roll(3) - 1;
          for (let i = a; i < end; i++) {
            let j = row + (i > step ? drift : 0);
            if (knot) {
              const bend = Math.max(0, 3 - Math.floor(Math.abs(i - cx) / 5));
              j += Math.sign(row - cy) * bend;
            }
            if (j > y + 1 && j < y + h - 2) stamp(i, j, 1, 1, ink, t);
          }
          a = end + 3 + roll(14);
        }
      }
      if (knot) {
        for (const [dy, r, ink] of [
          [-3, 5, 29],
          [-2, 7, -29],
          [-1, 10, -17],
          [0, 8, -24],
          [1, 6, -38],
          [2, 4, -25],
        ]) {
          stamp(cx - r, cy + dy, r * 2, 1, v + ink, t);
        }
        stamp(cx - 4, cy - 1, 8, 2, v - 98, -4);
        stamp(cx - 2, cy - 2, 5, 1, v - 49, t);
        stamp(cx - 9, cy + 2, 5, 1, v + 28, t);
      }
      for (const dir of [-1, 1]) {
        const start = dir > 0 ? x + 2 : x + w - 1;
        const j = y + 3 + roll(h - 6);
        for (let i = 0, n = 6 + roll(17); i < n; i++)
          stamp(start + dir * i, j + (i > n / 2 ? 1 : 0), 1, 1, v - 53, t);
        const u = dir > 0 ? x + 6 : x + w - 7,
          b = y + (h >> 1);
        stamp(u, b - 1, 3, 3, 48, -8);
        stamp(u, b - 1, 2, 1, 107, -11);
        stamp(u, b + 2, 3, 1, v + 29, t);
      }
      x += w;
    }
    y += h;
  }
  if (y !== N) throw Error("plank height");
  // Oak braces run behind the upright timbers and end on the sill.
  for (let y = 0; y < 256; y += 128) {
    for (let x = 0; x < 256; x += 64) {
      const sign = (x + y / 2) % 128 ? -1 : 1;
      for (let j = 0; j < 51; j++) {
        const u = x + sign * (j + 3),
          v = y + 7 + j;
        stamp(u - 6, v, 14, 1, 28, -6);
        stamp(u - 5, v, 10, 1, 64, 3);
        stamp(u - 4, v, 2, 1, 100, 2);
        if (j % 19 < 11) stamp(u + 2, v, 2, 1, 42, -6);
      }
    }
    stamp(0, y + 56, 256, 7, 27, -4);
    stamp(0, y + 57, 256, 4, 70, 0);
    stamp(0, y + 57, 256, 1, 107, -2);
    stamp(0, y - 4, 256, 12, 23, -3);
    stamp(0, y - 3, 256, 8, 59, 1);
    stamp(0, y - 3, 256, 1, 101, -2);
    for (let n = 0; n < 14; n++)
      stamp(roll(256), y - 1 + roll(5), 7 + roll(23), 1, 39, -4);
  }
  for (let x = 0; x < 256; x += 64) {
    stamp(x - 6, 0, 13, 256, 25, -5);
    stamp(x - 5, 0, 10, 256, 57, -2);
    stamp(x - 5, 0, 2, 256, 87, -2);
    for (let i = 0; i < 15; i++)
      stamp(
        x - 3 + roll(7),
        roll(256),
        1,
        10 + roll(24),
        roll(2) ? 40 : 77,
        -3,
      );
    for (let j = 0; j < 256; j += 64) {
      stamp(x - 3, j - 2, 6, 6, 22, -10);
      stamp(x - 2, j - 1, 4, 4, 96, -12);
      stamp(x - 2, j - 1, 3, 1, 176, -9);
    }
  }
}
function ashlar(x, y, w, h, clay) {
  const v = clay ? 66 + roll(95) : 84 + roll(88);
  const t = clay ? roll(32) + 5 : roll(27) - 40;
  const chips = Array.from({ length: 4 }, () => (clay ? roll(3) : 2 + roll(6)));
  const salt = roll(5);
  for (let j = 2; j < h; j++) {
    const a = Math.max(0, chips[0] - j + 1, chips[1] - (h - j));
    const b = Math.max(0, chips[2] - j + 1, chips[3] - (h - j));
    const lo = x + 2 + a,
      hi = x + w - 1 - b;
    const level =
      j === 2 ? 56 : j === h - 1 ? -52 : j === h - 2 ? -34 : j === 3 ? 19 : 0;
    stamp(lo, y + j, hi - lo + 1, 1, v + level, t + (j === 2 ? 4 : 0));
    if (j > 2 && j < h - 1) {
      stamp(lo, y + j, 1 + a, 1, v + 26, t + 6);
      stamp(hi - b, y + j, b + 1, 1, v - 36, t - 5);
    }
  }
  for (let i = 0; i < (clay ? 2 : 3); i++) {
    const u = x + 4 + roll(w - 14),
      b = y + 4 + roll(h - 8);
    const tone = v + (roll(2) ? -28 : 26);
    stamp(u, b, 4 + roll(6), 2, tone, t - 3);
    stamp(u + 2, b - 1, 3 + roll(4), 1, tone, t - 3);
  }
  if (clay) return;
  const a = x + 5 + roll(w - 17);
  if (salt < 2) {
    for (let i = 0; i < Math.min(h - 5, 11); i++) {
      const u = a + (i < 4 ? i : i < 8 ? 7 - i : 10 - i);
      stamp(u, y + 2 + i, 2, 1, v - 59, t - 6);
      stamp(u + 2, y + 2 + i, 1, 1, v + 23, t);
    }
  }
  if (salt === 2 || salt === 3) {
    const u = x + w - 6 - roll(8),
      b = y + h;
    stamp(u - 8, b - 1, 15, 3, 43, 10, 24);
    stamp(u - 5, b - 3, 7, 6, 60, 22, 51);
    stamp(u, b - 4, 6, 4, 55, 18, 39);
    stamp(u - 4, b - 4, 5, 2, 95, 38, 65);
    stamp(u + 3, b - 5, 4, 2, 85, 30, 39);
    stamp(u - 10, b - 2, 5, 2, 70, 28, 44);
  }
}
function masonry(clay) {
  stamp(0, 0, N, N, clay ? 192 : 37, clay ? -63 : -12, clay ? 48 : 0);
  if (clay) {
    let y = 0;
    for (let row = 0; row < 22; row++) {
      const h = row % 11 < 2 ? 10 : 12;
      const start = (row % 2 ? 16 : 0) + roll(4);
      for (let x = start; x < start + 256; x += 64) {
        const a = 29 + roll(7);
        ashlar(x, y, a, h, true);
        ashlar(x + a, y, 64 - a, h, true);
      }
      y += h;
    }
  } else {
    let y = 0;
    for (const h of [24, 18, 27, 20, 16, 23, 24, 20, 21, 25, 17, 21]) {
      let x = roll(48);
      for (let j = 0; j < 4; j++) {
        const w = 21 + roll(23);
        ashlar(x, y, w, h, false);
        if (h >= 20 && roll(3) === 0) {
          const mid = h >> 1;
          ashlar(x + w, y, 64 - w, mid, false);
          ashlar(x + w, y + mid, 64 - w, h - mid, false);
        } else ashlar(x + w, y, 64 - w, h, false);
        x += 64;
      }
      y += h;
    }
    if (y !== N) throw Error("course height");
  }
}
function plaster() {
  stamp(0, 0, N, N, 129, -2);
  for (let i = 0; i < 180; i++) {
    const x = roll(N),
      y = roll(N),
      w = 9 + roll(25),
      h = 5 + roll(8),
      v = roll(3) ? 108 + roll(13) : 144;
    stamp(x + 2, y, w - 4, h, v, 2);
    stamp(x - 3, y + 2, w + 6, h - 4, v, 2);
    stamp(x + 4, y - 2, w >> 1, 2, v, 2);
    stamp(x + roll(6), y + h, 4 + roll(6), 1, v + 16, 1);
  }
  // Stagger the holes so even small sections show broken plaster.
  for (let row = 0; row < 6; row++)
    for (let col = 0; col < 5; col++) {
      const x = col * 51 + roll(24) + (row % 2) * 21,
        y = row * 43 + roll(30);
      const w = 18 + roll(27),
        h = 10 + roll(16);
      let px = x + roll(w),
        py = y + 4;
      for (let j = 0; j < 7 + roll(4); j++) {
        const d = roll(3) ? -1 : 1;
        stamp(px, py, 2, 3, 69, 10);
        stamp(px + 2, py, 1, 3, 157, 0);
        if (j === 4) stamp(px + 2, py, 5, 1, 75, 8);
        px += d * (1 + roll(2));
        py -= 2;
      }
      let l = roll(7),
        r = roll(7);
      for (let j = 0; j < h; j++) {
        if (j % 3 === 0) {
          l = roll(8);
          r = roll(8);
        }
        const a = x + l + Math.max(0, 5 - j, j - h + 6) * 2;
        const b = x + w - r - Math.max(0, 4 - j, j - h + 5) * 2;
        if (b <= a) continue;
        stamp(a - 3, y + j, b - a + 6, 1, 97, 9);
        stamp(a - 1, y + j, b - a + 2, 1, 71, 8);
        stamp(b + 1, y + j, 2, 1, 152, 1);
        for (let k = a; k < b; k++) {
          const u = (k - x + (j % 16 < 8 ? 0 : 8)) % 17;
          if (u < 2 || j % 8 === 0) {
            stamp(k, y + j, 1, 1, 95, 9);
            continue;
          }
          const v =
            (j % 8 === 1 ? 92 : j % 8 === 7 ? 39 : 57) + (u > 10 ? 6 : 0);
          stamp(k, y + j, 1, 1, v, Math.min(55, v - 5), -20);
        }
      }
      stamp(x - 6, y + 7, 4, 3, 75, 11);
      stamp(x - 8, y + 5, 3, 2, 103, 5);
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
  Timber: timber,
  Stone: () => masonry(false),
  Clay: () => masonry(true),
  Plaster: plaster,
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
