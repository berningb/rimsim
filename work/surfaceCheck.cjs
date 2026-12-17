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

    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const swatch = (n) => page.locator('[data-finish="' + n + '"]').click(),
      tab = (k) => page.locator('[data-surface="' + k + '"]').click(),
      data = () =>
        page.evaluate(
          () => JSON.parse(localStorage.getItem("hearth.map.v1")).b[0],
        );
    const { mouse, keyboard } = page;
    await mouse.dblclick(732, 387);
    await page.locator("#paperOpen").click();
    await tab("roof");
    for (let i = 1; i <= 9; i++) {
      await swatch(i);
      assert.equal((await data()).roofTexture, i);
    }
    await page.locator("#library").screenshot({ path: "roof-panel.png" });
    await tab("floor");
    for (let i = 10; i <= 18; i++) {
      await swatch(i);
      assert.equal((await data()).floorTexture, i);
    }
    await page.locator("#library").screenshot({ path: "floor-panel.png" });
    await keyboard.press("Escape");
    await keyboard.press("Escape");
    await mouse.click(732, 387);
    console.log(await page.locator("#selection").innerText());
    await page.getByTitle("Roof textures").click();
    await swatch(4);
    assert.deepEqual(Object.values((await data()).roofFinishes), [4]);
    await keyboard.press("Escape");
    await keyboard.press("Escape");
    await page.getByLabel("Visible floor").selectOption("0");
    await keyboard.press("t");
    for (const [x, y] of [
      [842, 436],
      [773, 452],
      [792, 455],
      [855, 420],
      [815, 441],
      [839, 410],
    ]) {
      await mouse.click(x, y);
      if (await page.getByTitle("Floor textures").count()) break;
    }
    console.log(await page.locator("#selection").innerText());
    await page.getByTitle("Floor textures").click();
    await swatch(12);
    assert.deepEqual(Object.values((await data()).floorFinishes), [12]);
    await swatch(0);
    assert.deepEqual(Object.values((await data()).floorFinishes), [0]);
    await keyboard.press("Control+z");
    assert.deepEqual(Object.values((await data()).floorFinishes), [12]);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.equal((await data()).floorTexture, 18);
    assert.equal((await data()).roofTexture, 9);
    assert.deepEqual(errors, []);
    console.log("All surface checks passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
