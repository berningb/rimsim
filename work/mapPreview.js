import { parts } from "./shape.js";

const sprites = {
  villager: [" 111 ", "14441", " 444 ", "13331", " 333 ", " 1 1 "],
  tree: [
    "  1111  ",
    " 144331 ",
    "14433321",
    "14333221",
    "13332221",
    " 122221 ",
    "  1551  ",
    "   11   ",
  ],
  pine: [
    "   1   ",
    "  141  ",
    " 14331 ",
    "1433221",
    " 13321 ",
    "1433221",
    "1322221",
    " 11111 ",
    "   5   ",
  ],
  bush: [" 1111 ", "144321", "133221", " 1111 "],
  rock: ["  111 ", " 14431", "143321", "132221", " 1111 "],
  hare: [" 1 1   ", "14141  ", " 14411 ", "1414431", "1444334", " 13131 "],
  bird: ["11    111", "141  141 ", " 141141  ", "  1441   ", "   11    "],
};
const inks = {
  villager: ["633c26", "924611", "16897a", "ffbe80"],
  tree: ["294d36", "366836", "669630", "aed33e", "905932"],
  pine: ["203f39", "255e46", "368258", "78b956", "764329"],
  bush: ["426028", "639027", "9bbb32", "d3dd57"],
  rock: ["57564a", "737570", "ada999", "eadcc0"],
  hare: ["593e31", "985431", "cea275", "fff2cf"],
  bird: ["203957", "336090", "528ed1", "d2eeff"],
  hawk: ["47372d", "91462c", "b85c30", "fff6d7"],
};
sprites.hawk = sprites.bird;
export function previewMap(canvas, m) {
  canvas.width = 880;
  canvas.height = 660;
  const ctx = canvas.getContext("2d");
  const size = Number.isInteger(m.size)
    ? Math.min(200, Math.max(44, m.size))
    : 44;
  const large = size > 90;
  const step = Math.floor(632 / size);
  const cols = Math.ceil(canvas.width / (2 * step)),
    rows = Math.ceil(canvas.height / (2 * step));
  ctx.setTransform(step / 8, 0, 0, step / 8, 440, 330);
  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  const key = (x, z) => Math.floor(x) + "," + Math.floor(z);
  const tiles = (list) => new Set(list?.map((t) => key(t.x, t.z)));
  const water = tiles(m.water),
    sand = tiles(m.sand);
  const level = (x, z) => m.heights?.[key(x, z)] || 0;
  let state = (m.seed || 0) ^ 73856093;
  const random = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let z = -rows; z < rows; z++)
    for (let x = -cols; x < cols; x++) {
      const u = x * 8,
        v = z * 8,
        h = level(x, z),
        id = key(x, z);
      if (water.has(id)) {
        box(
          u,
          v,
          8,
          8,
          h < -7
            ? "#2c7791"
            : h < -4
              ? "#3395a6"
              : h < -2
                ? "#4bb1b6"
                : "#77cacc",
        );
        if (!water.has(key(x - 1, z))) box(u, v, 1, 8, "#d9f6d8");
        if (!water.has(key(x + 1, z))) box(u + 7, v, 1, 8, "#d9f6d8");
        if (!water.has(key(x, z - 1))) box(u, v, 8, 1, "#d9f6d8");
        if (!water.has(key(x, z + 1))) box(u, v + 7, 8, 1, "#d9f6d8");
        if (random() < 0.25) box(u + 2, v + 3, 4, 1, "#bef5ec88");
        continue;
      }
      const beach = sand.has(id);
      const tone =
        Math.sin(x * 0.42 + Math.sin(z * 0.46)) +
        Math.cos(z * 0.51 - x * 0.18) +
        random() * 0.45;
      box(
        u,
        v,
        8,
        8,
        beach
          ? "#edd08a"
          : h > 8
            ? "#d1cb78"
            : h > 4
              ? "#c1ca6a"
              : h > 0
                ? "#adbf5b"
                : tone > 1
                  ? "#98b955"
                  : tone < -0.8
                    ? "#89ae50"
                    : "#90b351",
      );
      for (let i = 0; i < 2; i++)
        box(
          u + Math.floor(random() * 7),
          v + Math.floor(random() * 8),
          2,
          1,
          i ? "#fff58d42" : "#54652b25",
        );
      if (h > 0) {
        if (level(x - 1, z) < h) box(u, v, 1, 8, "#dfdf8a");
        if (level(x, z - 1) < h) box(u, v, 8, 1, "#ede697");
        if (level(x + 1, z) < h) box(u + 6, v, 2, 8, "#828341");
        if (level(x, z + 1) < h) {
          box(u, v + 5, 8, 3, "#816037");
          box(u, v + 5, 7, 1, "#be9352");
        }
      }
    }
  for (const p of m.p)
    if (p.type === "path" || p.type === "bridge") {
      const w = (p.spanX || 2) * 8,
        d = (p.spanZ || 2) * 8;
      box(
        p.x * 8 - w / 2,
        p.z * 8 - d / 2,
        w,
        d,
        p.type === "path" ? "#dcb477" : "#996538",
      );
    }
  for (const b of m.b) {
    ctx.save();
    ctx.translate(b.x * 8, b.z * 8);
    if (b.diagonal) ctx.rotate(Math.PI / 4);
    for (const p of parts(b, 0)) {
      const x = (p.x - b.x - p.w / 2) * 8,
        y = (p.z - b.z - p.d / 2) * 8,
        w = p.w * 8,
        d = p.d * 8;
      box(x + 2, y + 3, w, d, "#493a3455");
      box(x, y, w, d, "#563d32");
      box(x + 1, y + 1, w - 2, d - 2, "#974631");
      box(x + 1, y + 1, w - 2, d / 2 - 1, "#d97443");
      box(x + 1, y + d / 2 - 1, w - 2, 2, "#ffbf6a");
      if (w > 12 && d > 12) box(x + w - 8, y + 3, 4, 5, "#6c473c");
    }
    ctx.restore();
  }
  for (const p of [...m.p, ...(m.creatures || []), ...(m.npcs || [])]) {
    const rows = sprites[p.type];
    if (!Array.isArray(rows) || p.parent) continue;
    const s = p.type === "bush" || p.type === "rock" ? 1.5 : large ? 3 : 2;
    const x = Math.round(p.x * 8),
      y = Math.round(p.z * 8);
    box(x - 4, y - 1, 12, 4, "#34442255");
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++)
        if (row[i] !== " ")
          box(
            x + (i - row.length / 2) * s,
            y + (j - rows.length + 1) * s,
            s,
            s,
            "#" + inks[p.type][row[i] - 1],
          );
    });
  }
}
