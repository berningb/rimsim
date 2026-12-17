const fs = require("fs"),
  { chromium } = require("playwright");
const scene = {
  name: "Woodbank",
  b: [
    {
      id: "home",
      x: -4,
      z: -4.5,
      type: "cottage",
      w: 6,
      d: 5,
      r: 0,
      floors: 1,
    },
  ],
  mods: {},
  offsets: {},
  p: [],
  water: [],
};
const add = (type, x, z, r = 0, details = {}) => {
  const p = { id: "bank-" + (100 + scene.p.length), type, x, z, r, ...details };
  scene.p.push(p);
  return p.id;
};
const bank = (z) => (z > 3 ? 4 : z > 0 ? 5 : z > -4 ? 4 : z > -7 ? 3 : 4);
for (let z = -21; z <= 21; z++) {
  let l = bank(z),
    w = z >= -2 && z < 2 ? 3 : 4;
  for (let x = l; x < l + w; x++) scene.water.push({ x: x + 0.5, z: z + 0.5 });
}
add("path", 3, -1);
for (let x = 4; x < 7; x++) add("bridge", x + 0.5, -0.5, 1);
for (const [x, z] of [
  [4, 3],
  [5, 4],
  [7, 2],
  [4, -4],
  [6, -6],
  [5, -5],
  [6, 6],
])
  add("lily", x + 0.5, z + 0.5);
for (let x of [-4, -2, 0, 2, 8, 10, 12, 14]) add("path", x, -1);
for (const [x, z] of [
  [-3.5, 2.5],
  [-2.5, 2.5],
])
  add("chair", x, z, 2);
const table = add("table", -3, 1.5);
add("bowl", -3, 1.5, 0, {
  host: table,
  u: 0,
  v: 0,
  lift: 0.8,
  rise: 0.8,
  spin: 0,
  f: 0,
});
for (const s of [-1, 1])
  add("mug", -3 + s * 0.4, 1.6, s + 1, {
    host: table,
    u: s * 0.4,
    v: 0.1,
    lift: 0.8,
    rise: 0.8,
    spin: s + 1,
    f: 0,
  });
add("vase", -2.6, 1.3, 0, {
  host: table,
  u: 0.4,
  v: -0.2,
  lift: 0.8,
  rise: 0.8,
  spin: 0,
  f: 0,
});
let base = add("crate", -6.5, -1.5);
add("crate", -6.5, -1.5, 0, {
  host: base,
  u: 0,
  v: 0,
  lift: 0.8,
  rise: 0.8,
  spin: 0,
  f: 0,
});
add("crate", -5.5, -1.5);
add("lamp", 3.5, -1.5, 0, { glow: "cyan" });
add("lamp", 7.5, -1.5);
add("bench", 1, -3, 0);
for (const x of [-6, -4, -2]) add("fence", x, 4);
for (const [x, z] of [
  [-8, -3],
  [-7, 2],
  [-9, 0],
  [-11, 3],
  [-5, -9],
  [0, -7],
  [1, -6],
  [1, -9],
  [-4, -10],
  [-8, -8],
  [-9, -6],
  [2, -5],
  [2, -8],
  [3, -10],
  [9, 1],
  [9, -4],
  [8, -6],
  [11, 3],
  [9, 5],
  [8, 7],
  [3, 7],
  [2, 8],
  [-7, 6],
  [-9, 5],
  [-2, 8],
  [-6, 9],
  [-10, 7],
  [-7, 10],
]) {
  add((x + 2 * z) % 3 ? "pine" : "tree", x + 0.5, z + 0.5);
  add("bush", x + 0.1, z + 0.93);
}
for (const [x, z] of [
  [-2, 0],
  [-5, 2],
  [-5, 3],
  [-7, 3],
  [-4, 3],
  [2, 0],
  [3, 0],
  [3, -3],
  [2, -4],
  [4, 2],
  [3, 4],
  [2, 4],
  [3, 5],
  [8, 3],
  [9, 0],
  [0, -4],
  [-1, -4],
  [-1, -3],
  [-7, 1],
  [-8, 0],
  [1, 6],
  [-2, 5],
  [-4, 6],
  [-6, 4],
  [-2, -2],
  [-8, -2],
])
  add("flowers", x + 0.5, z + 0.5);
fs.writeFileSync("../outputs/Woodbank.json", JSON.stringify(scene, null, 2));
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1672, height: 1044 },
      reducedMotion: "reduce",
    });
    p.on("pageerror", console.error);
    p.on("console", (m) => {
      if (m.type() === "error") console.error(m.text());
    });
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    const click = (t) => p.getByTitle(t, { exact: true }).click();
    await p.waitForSelector("#tiles button");
    await click("Help and map files");
    await p.locator("[type=file]").setInputFiles("../outputs/Woodbank.json");
    await p.waitForFunction(
      () => document.querySelector("#name").value === "Woodbank",
      null,
      { timeout: 3500 },
    );
    await p.locator("#layers select").selectOption("6");
    for (let i = 0; i < 4; i++) await click("Zoom in");
    await click("Toggle grid");
    const saved = () => p.evaluate(() => localStorage.getItem("hearth.map.v1"));
    const initial = await saved();
    await click("Toggle dusk lighting");
    await p.mouse.move(20, 300);
    await p.waitForTimeout(220);
    await p.screenshot({
      path: "../outputs/Dusk.png",
      clip: { x: 310, y: 85, width: 1320, height: 786 },
    });
    const assert = require("node:assert/strict");
    await p.mouse.click(1213, 565);
    const glow = p.locator("#propGlow");
    assert.equal(await glow.inputValue({ timeout: 2000 }), "cyan");
    await glow.selectOption("rose");
    assert.equal(
      JSON.parse(await saved()).p.find((v) => v.type === "lamp").glow,
      "rose",
    );
    await click("Undo");
    assert.equal(
      JSON.parse(await saved()).p.find((v) => v.type === "lamp").glow,
      "cyan",
    );
    await p.keyboard.press("Escape");
    await click("Toggle dusk lighting");
    require("node:assert/strict").equal(await saved(), initial);
    await click("Props");
    const btn = p.locator('[data-t="crate"]');
    await btn.hover();
    await p.mouse.down();
    await p.mouse.move(986, 733, { steps: 5 });
    await p.waitForTimeout(180);
    await p.screenshot({
      path: "../outputs/Woodbank.png",
      clip: { x: 310, y: 85, width: 1320, height: 786 },
    });
    await p.mouse.up();
  } finally {
    await browser.close();
  }
})();
