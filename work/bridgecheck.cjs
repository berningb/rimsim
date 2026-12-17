const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const { resolve } = require("node:path"),
  { pathToFileURL } = require("node:url");
const viewport = { width: 1672, height: 1044 };
const point = (x, z) => [970 + 36 * x, 522 + 36 * z];
const seed = {
  name: "Bridge",
  b: [],
  p: [{ type: "bridge", id: "wood", x: 0.5, z: 0.5, r: 0 }],
  mods: {},
  offsets: {},
  water: Array.from({ length: 121 }, (_, i) => ({
    x: (i % 11) - 4.5,
    z: Math.floor(i / 11) - 4.5,
  })),
};
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
    const { mouse, keyboard } = page,
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(
      (value) => localStorage.setItem("hearth.map.v1", JSON.stringify(value)),
      seed,
    );
    const data = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")).p);
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button", { timeout: 6000 });
    await keyboard.press("t");
    await page.waitForTimeout(450);
    async function stretch(x, z, dx, dz) {
      await mouse.move(...point(x, z));
      await keyboard.down("Alt");
      await mouse.down();
      await mouse.move(...point(x + dx, z + dz), { steps: 6 });
      await mouse.up();
      await keyboard.up("Alt");
    }
    await stretch(0.85, 0.5, 2, 0);
    const [first] = await data();
    assert.deepEqual([first.x, first.z, first.spanX], [1.5, 0.5, 3]);
    await keyboard.press("r");
    const [rotated] = await data();
    assert.equal(rotated.r, 1);
    await stretch(1.5, 1.8, 0, 2);
    const [long] = await data();
    assert.deepEqual([long.x, long.z, long.spanX], [1.5, 1.5, 5]);
    await keyboard.down("Shift");
    await mouse.move(...point(1.5, 1.5));
    await mouse.down();
    await mouse.move(...point(-2.5, 1.5), { steps: 6 });
    await mouse.up();
    await keyboard.up("Shift");
    const all = await data();
    assert.equal(all.length, 2);
    assert.equal(all[1].spanX, 5);
    await keyboard.press("Control+z");
    assert.deepEqual(await data(), [long]);
    assert.deepEqual(errors, []);
    console.log(
      "Bridge Alt resize, rotate, resize, Shift clone and undo passed.",
    );
  } finally {
    await browser.close();
  }
})();
