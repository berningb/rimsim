const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const seed = {
  name: "Hydrology",
  b: [],
  p: [
    { id: "l", type: "lily", r: 0, x: -1.5, z: 0.5 },
    { id: "b", type: "bridge", r: 0, x: 2.5, z: 0.5 },
  ],
  mods: {},
  offsets: {},
  water: [],
  heights: { "4,0": -2, "5,0": -4, "6,1": -3 },
};
for (let x = -2; x <= 2; x++)
  for (let z = -2; z <= 2; z++) seed.water.push({ x: x + 0.5, z: z + 0.5 });
const viewport = { width: 1672, height: 1044 };
const point = (x, z = 0) => [970 + 36 * (x + 0.5), 522 + 36 * (z + 0.5)];
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({ viewport, reducedMotion: "reduce" });
    const { keyboard, mouse } = p,
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error" || /shader/i.test(m.text()))
        errors.push(m.text());
    });
    p.setDefaultTimeout(4500);
    await p.addInitScript((seed) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(seed));
    }, seed);
    await p.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    const map = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    const click = (t) => p.getByTitle(t, { exact: true }).click();
    const sample = async (x) => {
      await mouse.move(410, 350);
      const [cx, cy] = point(x);
      const png = (
        await p.screenshot({
          clip: { x: cx - 10, y: cy - 10, width: 20, height: 20 },
        })
      ).toString("base64");
      return p.evaluate(async (data) => {
        const frame = new Image();
        frame.src = "data:image/png;base64," + data;
        await frame.decode();
        const ctx = new OffscreenCanvas(20, 20).getContext("2d");
        ctx.drawImage(frame, 0, 0);
        const pixels = ctx.getImageData(0, 0, 20, 20).data;
        return [0, 1, 2].map((i) =>
          Math.round(
            pixels.filter((_, k) => k % 4 === i).reduce((a, b) => a + b, 0) /
              400,
          ),
        );
      }, png);
    };
    const ready = async () => {
      await p.waitForSelector("#terrainBtn");
      await keyboard.press("t");
      await p.waitForTimeout(400);
    };
    await ready();
    await click("Terrain");
    await click("Dig");
    await p.locator("#terrainStep").press("End");
    const shallow = await sample(0);
    await mouse.click(...point(0));
    await mouse.click(...point(0));
    const deep = await sample(0);
    console.log({ shallow, deep });
    assert.equal((await map()).heights["0,0"], -8);
    assert.ok(deep[1] + 15 < shallow[1], "deep water must darken");
    await mouse.click(...point(-2));
    await mouse.click(...point(2));
    assert.deepEqual((await map()).p, seed.p);
    assert.equal((await map()).heights["-2,0"], -4);
    assert.equal((await map()).heights["2,0"], -4);
    const dry = await sample(5);
    await mouse.click(...point(3));
    const flooded = await map();
    assert.equal(flooded.water.length, 28);
    assert.deepEqual(
      flooded.water.filter((t) => t.flow).map((t) => t.x),
      [3.5, 4.5, 5.5],
    );
    const wet = await sample(5);
    console.log({ dry, wet });
    assert.ok(wet[2] > wet[0] + 40);
    await click("Raise");
    await mouse.click(...point(3));
    assert.equal((await map()).water.length, 25);
    await mouse.click(...point(2));
    assert.equal((await map()).p.length, 2);
    await mouse.click(...point(2));
    assert.equal((await map()).water.length, 24);
    assert.equal((await map()).p.length, 1);
    for (let i = 0; i < 3; i++) await click("Undo");
    assert.deepEqual(await map(), flooded);
    await click("Redo");
    assert.equal((await map()).water.length, 25);
    await click("Undo");
    await p.reload();
    await ready();
    assert.deepEqual(await map(), flooded);
    assert.ok((await sample(5))[2] > wet[0] + 40);
    assert.deepEqual(errors, []);
    console.log(
      "Depth, submerged editing, connected flood, drainage, reclaimed shore, undo, redo and reload passed.",
    );
  } finally {
    await browser.close();
  }
})();
