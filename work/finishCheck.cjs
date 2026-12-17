const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  { resolve } = require("node:path"),
  { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1360, height: 820 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(6500);
    const town = {
      name: "Finish check",
      mods: {},
      offsets: {},
      b: [
        { type: "cottage", id: "c", x: 0, z: 0.5, w: 6, d: 5, r: 0, floors: 1 },
      ],
      p: [],
    };
    await page.addInitScript((m) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(m));
    }, town);
    await page.goto(pathToFileURL(resolve("../outputs/Hearth.html")).href);
    await page.waitForSelector("#tiles button");
    const menu = page.locator("#buildingFinish");
    await page.mouse.dblclick(732, 387);
    assert.equal(await menu.inputValue(), "Plaster");
    for (const name of ["Timber", "Stone", "Clay", "Plaster"]) {
      await menu.selectOption(name);
      assert.equal(
        await page.evaluate(
          () =>
            JSON.parse(localStorage.getItem("hearth.map.v1")).b[0].wallTexture,
        ),
        name,
      );
    }
    await page.keyboard.press("y");
    assert.equal(await menu.inputValue(), "Timber");
    await page.reload();
    await page.waitForSelector("#tiles button");
    await page.mouse.dblclick(732, 387);
    assert.equal(await menu.inputValue(), "Timber");
    console.log("Finish menu, Y, and reload passed.");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
