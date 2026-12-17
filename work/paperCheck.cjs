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

    const button = (name) => page.locator('[data-finish="' + name + '"]');
    const data = () =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem("hearth.map.v1")).b[0],
      );
    await page.locator("#paperOpen").click();
    assert.equal(await page.locator("#wallpaper [data-finish]").count(), 12);
    await button("Tudor").click();
    await page.mouse.click(732, 387);
    assert.equal((await data()).wallTexture, "Tudor");
    await page.locator("#library").screenshot({ path: "paper-panel.png" });
    for (const name of await page
      .locator("#wallpaper [data-finish]")
      .evaluateAll((els) => els.map((b) => b.dataset.finish))) {
      await button(name).click();
      assert.equal((await data()).wallTexture, name);
      assert.equal(await button(name).getAttribute("aria-pressed"), "true");
    }
    await page.keyboard.press("Control+z");
    assert.equal((await data()).wallTexture, "Herringbone");
    await page.locator("#paperBack").click();
    await page.keyboard.press("Escape");
    await page.mouse.move(828, 495);
    await page.keyboard.down("Alt");
    await page.mouse.click(828, 495);
    await page.keyboard.up("Alt");
    await page.locator("#selection [title='Open wallpaper']").click();
    console.log(await page.locator("#paperStatus").innerText());
    await button("River Rock").click();
    assert.deepEqual(Object.values((await data()).wallFinishes), [
      "River Rock",
    ]);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(Object.values((await data()).wallFinishes), [
      "River Rock",
    ]);
    console.log(
      "12 swatches, armed placement, whole walls, undo, single tile, reload passed",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
