const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const seed = {
  name: "Diagonal cottage",
  b: [{ id: "c", type: "cottage", x: 0, z: 0, w: 6, d: 4, r: 0, floors: 1 }],
  p: [{ id: "plant", type: "plant", parent: "c", x: 1.5, z: 0.5, r: 0, f: 0 }],
  mods: {},
  offsets: {},
};
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1672, height: 1044 },
      reducedMotion: "reduce",
    });
    const { keyboard, mouse } = page,
      errors = [];
    page.setDefaultTimeout(4500);
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    await page.addInitScript((seed) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(seed));
    }, seed);
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    const ready = () => page.waitForSelector("#tiles button");
    const data = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    const shot = async (name) => {
      await mouse.move(355, 350);
      await page.waitForTimeout(220);
      await page.screenshot({
        path: resolve(__dirname, "diagonal-" + name + ".png"),
      });
    };
    async function select() {
      await mouse.dblclick(970, 480);
      assert.match(await page.locator("#selection").innerText(), /Cottage/i);
    }
    await ready();
    await select();
    await keyboard.press("Alt+r");
    const diagonal = await data();
    assert.equal(diagonal.b[0].diagonal, true, JSON.stringify(diagonal.b));
    assert.equal(diagonal.b[0].r, 0);
    assert.deepEqual(diagonal.p, seed.p);
    await shot("45");
    await keyboard.press("Alt+r");
    const right = await data();
    const b = right.b[0];
    assert.deepEqual([!!b.diagonal, b.r, b.w, b.d], [false, 1, 4, 6]);
    assert.deepEqual(right.p, [{ ...seed.p[0], x: -0.5, z: 1.5, r: 1 }]);
    await shot("90");
    await keyboard.press("Control+z");
    assert.deepEqual(await data(), diagonal);
    await keyboard.press("Control+z");
    assert.deepEqual(await data(), seed);
    await page.getByTitle("Redo", { exact: true }).click();
    assert.deepEqual(await data(), diagonal);
    await page.reload();
    await ready();
    assert.deepEqual(await data(), diagonal);
    await select();
    await keyboard.press("t");
    await page.waitForTimeout(400);
    const c = Math.SQRT1_2;
    await mouse.click(970 + 36 * c, 522 + 36 * 2 * c);
    assert.match(await page.locator("#selection").innerText(), /Plant/i);
    await shot("interior");
    assert.deepEqual(errors, []);
    console.log(
      "Diagonal rotation, second quarter turn, undo, redo, reload and attached plant picking passed.",
    );
  } finally {
    await browser.close();
  }
})();
