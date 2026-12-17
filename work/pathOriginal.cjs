const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  { resolve } = require("node:path"),
  { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
        viewport: { width: 1360, height: 820 },
        reducedMotion: "reduce",
      }),
      errors = [];
    p.setDefaultTimeout(4000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() =>
      localStorage.setItem(
        "hearth.map.v1",
        JSON.stringify({
          name: "Colors",
          b: [],
          p: [-2, 1].map((x) => ({
            type: "path",
            id: "path" + x,
            x,
            z: 0,
            r: 0,
          })),
          mods: {},
          offsets: {},
        }),
      ),
    );
    await p.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await p.waitForSelector("#tiles button");
    await p.keyboard.press("t");
    const { mouse } = p;
    const paths = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")).p);
    const shot = async () => {
      await mouse.move(460, 540);
      return p.screenshot({ clip: { x: 739, y: 391, width: 38, height: 38 } });
    };
    await p.locator("#paintBtn").click();
    await p.locator('[data-target="props"]').click();
    const original = await shot();
    await p.locator('#paintUI [title="Brick"]').click();
    await mouse.click(758, 410);
    assert.equal((await paths())[0].paintColor, 0xad473e);
    const red = await shot();
    assert(!red.equals(original), "red tint must render");
    await mouse.click(842, 410, { button: "middle" });
    assert.equal(
      await p.locator("#paintRestore").getAttribute("aria-pressed"),
      "true",
    );
    await mouse.click(758, 410);
    assert.equal((await paths())[0].paintColor, undefined);
    assert(
      (await shot()).equals(original),
      "native color and texture restored",
    );
    await p.keyboard.press("Control+z");
    assert.equal((await paths())[0].paintColor, 0xad473e);
    await mouse.click(758, 410, { button: "middle" });
    await mouse.click(842, 410);
    assert.equal((await paths())[1].paintColor, 0xad473e);
    await p.locator("#paintRestore").click();
    await mouse.click(758, 410);
    assert((await shot()).equals(original), "manual restore");
    assert.deepEqual(errors, []);
    console.log(
      "Path color sampling, original pixels, undo and manual restore passed.",
    );
  } finally {
    await browser.close();
  }
})();
