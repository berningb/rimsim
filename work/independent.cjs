const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 1360, height: 820 },
  });
  const errors = [];
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  page.setDefaultTimeout(4000);
  const inn = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem("hearth.map.v1")).b.find(
        (b) => b.type === "inn",
      ),
    );
  const choose = async (f) => {
    const button = page.locator("#floorUI [data-floor='" + f + "']");
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
  };
  const drag = async (idx, dx, dy) => {
    await page.keyboard.down("Alt");
    const rect = await page.locator("#dots .resize").nth(idx).boundingBox();
    const x = rect.x + rect.width / 2,
      y = rect.y + rect.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 4 });
    await page.mouse.up();
    await page.keyboard.up("Alt");
    assert.equal(await page.locator("#dots .resize").count(), 0);
  };
  const shot = (label) =>
    page.screenshot({ path: "independent-" + label + ".png" });
  const click = (title) => page.getByTitle(title, { exact: true }).click();
  try {
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button");
    await page.mouse.click(740, 150);
    await choose(1);
    await drag(2, -46, -19);
    await drag(3, 32, -28);
    const resized = await inn();
    console.log(resized);
    assert.deepEqual(resized.plans[0], { dx: 0, dz: 0, w: 8, d: 6 });
    assert.deepEqual(resized.plans[1], { dx: -1, dz: -1, w: 6, d: 4 });
    assert.equal(
      await page
        .locator("#floorUI [data-cover=roof]")
        .getAttribute("aria-pressed"),
      "true",
    );
    await shot("roof");
    await page.locator("#floorUI [data-cover=terrace]").click();
    const terrace = await inn();
    assert.equal(terrace.terraces[1], true);
    await shot("terrace");
    await choose(0);
    assert.match(await page.locator("#selection strong").innerText(), /8 × 6/);
    assert.deepEqual(await inn(), terrace);
    await shot("lower");
    await click("Undo");
    assert.deepEqual(await inn(), resized);
    await click("Undo");
    assert.equal((await inn()).plans[1].d, 6);
    await click("Redo");
    assert.deepEqual(await inn(), resized);
    await click("Redo");
    assert.deepEqual(await inn(), terrace);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await inn(), terrace);
    await shot("reload");
    assert.deepEqual(errors, []);
    console.log(
      "Independent resize, roof, terrace, undo, redo and reload passed.",
    );
  } catch (e) {
    await shot("error");
    throw e;
  } finally {
    await browser.close();
  }
})();

