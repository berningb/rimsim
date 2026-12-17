const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const seed = {
  name: "Hillside",
  mods: {},
  offsets: {},
  p: [],
  b: [
    {
      id: "chalet",
      type: "cottage",
      x: 0,
      z: 0,
      r: 0,
      w: 14,
      d: 12,
      floors: 3,
      plans: [
        { w: 14, d: 12, dx: 0, dz: 0 },
        { w: 10, d: 9, dx: -1, dz: -0.5 },
        { w: 6, d: 6, dx: -2, dz: -1 },
      ],
    },
  ],
};
const add = (type, x, z, r = 0) =>
  seed.p.push({ type, x, z, r, id: "plot" + seed.p.length });
for (let i = 7; i <= 19; i += 2) add("path", 0, i);
for (const [x, z] of [
  [-9, 3],
  [9, -5],
  [9, -7],
  [-10, 1],
  [-9, -1],
  [11, 2],
  [-5, -9],
  [6, -9],
])
  add("pine", x, z);
for (const [x, z] of [
  [-5, 6.5],
  [-3.7, 6.5],
  [4, 6.5],
  [5.3, 6.5],
  [7.6, -1],
  [7.6, 2.5],
  [7.6, 3.8],
])
  add("bush", x, z);
for (let x of [-1.45, 1.45]) add("lamp", x, 7.5);
add("bench", -4, 7.5);
add("tree", -9, 6);
add("tree", 10, -2);
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await browser.newPage({
    viewport: { width: 1700, height: 1180 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.setDefaultTimeout(5000);
  const title = (t) => p.getByTitle(t, { exact: true }).click();
  const data = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")).b[0]);
  const ready = () => p.waitForSelector("#tiles button");
  const exposed = p.locator("#roofStyle"),
    top = p.locator("#crownStyle");
  const floor = (i) => p.locator('#floorUI [data-floor="' + i + '"]').click();
  const cover = (t) => p.locator('#floorUI [data-cover="' + t + '"]').click();
  const shot = async (label) => {
    await title("Reset view");
    await p.locator("#layers select").selectOption("6");
    await title("Zoom in");
    await title("Zoom in");
    await p.mouse.move(1400, 520);
    await p.mouse.down({ button: "middle" });
    await p.mouse.move(1400, 640);
    await p.mouse.up({ button: "middle" });
    await p.mouse.move(1555, 550);
    await p.screenshot({
      path: "roofcheck-" + label + ".png",
      clip: { x: 361, y: 84, width: 1170, height: 1012 },
    });
  };
  const select = async () => {
    await p.mouse.click(980, 570);
    await floor(2);
  };
  try {
    await p.addInitScript((value) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(value));
    }, seed);
    await p.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await ready();
    await shot("hip");
    await select();
    assert.equal(await top.inputValue(), "hip");
    assert.equal(await exposed.inputValue(), "hip");
    await exposed.selectOption("gable");
    assert.equal((await data()).roofStyles[2], "gable");
    await top.selectOption("gable");
    assert.equal((await data()).crown, "gable");
    await floor(1);
    assert.equal(await top.isVisible(), false);
    assert.equal(await exposed.inputValue(), "hip");
    await exposed.selectOption("gable");
    let gable = await data();
    assert.equal(gable.roofStyles[1], "gable");
    await shot("gable");
    await select();
    await top.selectOption("flat");
    await exposed.selectOption("flat");
    await floor(1);
    await exposed.selectOption("flat");
    const flat = await data();
    assert.equal(flat.roofStyles[1], "flat");
    assert.equal(flat.roofStyles[2], "flat");
    assert.equal(flat.crown, "flat");
    await cover("terrace");
    assert.equal(await exposed.isVisible(), false);
    await cover("roof");
    assert.equal(await exposed.inputValue(), "flat");
    await title("Undo");
    assert.equal((await data()).terraces[1], true);
    await title("Undo");
    assert.deepEqual(await data(), flat);
    await title("Undo");
    assert.equal((await data()).roofStyles[1], "gable");
    await title("Redo");
    assert.deepEqual(await data(), flat);
    await p.reload();
    await ready();
    assert.deepEqual(await data(), flat);
    await shot("flat");
    await select();
    assert.equal(await top.inputValue(), "flat");
    assert.equal(await exposed.inputValue(), "flat");
    assert.deepEqual(errors, []);
    console.log(
      "Roof selections, floor isolation, terrace toggle, undo/redo and reload passed.",
    );
  } catch (err) {
    await p.screenshot({ path: "roofcheck-error.png" });
    throw err;
  } finally {
    await browser.close();
  }
})();

