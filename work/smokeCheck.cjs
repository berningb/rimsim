const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const cottage = (id, x, z) => ({
  id,
  type: "cottage",
  x,
  z,
  w: 6,
  d: 5,
  r: 0,
  floors: 1,
});
const town = {
  name: "Chimney check",
  b: [cottage("c", -2, 0.5), cottage("default", 6, -1.5)],
  p: [
    {
      id: "fire",
      type: "woodstove",
      x: -1.5,
      z: -1.5,
      parent: "c",
      f: 0,
      r: 0,
    },
    { id: "outdoor", type: "woodstove", x: 2.5, z: 4.5, r: 0 },
  ],
  mods: {},
  offsets: {},
};

(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "no-preference",
    });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    page.setDefaultTimeout(9000);
    await page.addInitScript(
      (town) =>
        localStorage.getItem("hearth.map.v1") ||
        localStorage.setItem("hearth.map.v1", JSON.stringify(town)),
      town,
    );
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button");
    await page.getByTitle("Props", { exact: true }).click();
    const prop = page.locator("#tiles [data-t=woodstove]");
    assert.equal(await prop.count(), 1, "Expected wood stove in Props");
    await prop.scrollIntoViewIfNeeded();
    assert.ok(await prop.isVisible());
    console.log("Props:", await prop.innerText());
    const smoke = page.locator("#chimneySmoke");
    await smoke.waitFor({ state: "attached" });
    async function check(view, count) {
      await page.waitForTimeout(600);
      const n = await smoke.getAttribute("data-count");
      const first = await smoke.evaluate((c) => c.toDataURL());
      await page.waitForTimeout(700);
      const moving = await smoke.evaluate(
        (c, first) => c.toDataURL() !== first,
        first,
      );
      await page.screenshot({
        path: resolve(__dirname, "smoke-" + view + ".png"),
      });
      console.log(view, { count: n, moving });
      assert.equal(n, String(count), view + " source count");
      assert.ok(moving, view + " smoke should animate");
    }
    await check("exterior", 3);
    // This cottage is from a saved town with no stove prop.
    await page.mouse.dblclick(1010, 460);
    await page.getByTitle("Show wood stove").click();
    assert.equal(await page.getByLabel("Visible floor").inputValue(), "0");
    await page.getByLabel("Chimney smoke").selectOption("Heavy");
    assert.equal(await page.getByLabel("Chimney smoke").inputValue(), "Heavy");
    await page.screenshot({ path: resolve(__dirname, "stove-retrofit.png") });
    await page.reload();
    await page.waitForSelector("#tiles button");
    await page.waitForFunction(
      () => document.querySelector("#chimneySmoke")?.dataset.count === "3",
    );
    await page.mouse.click(836, 584);
    const control = page.getByLabel("Chimney smoke");
    for (const mode of ["Off", "Heavy", "Light", "Auto"]) {
      await control.selectOption(mode);
      assert.equal(
        await smoke.getAttribute("data-count"),
        mode === "Off" ? "2" : "3",
      );
    }
    await page.keyboard.press("Escape");
    await page.getByLabel("Visible floor").selectOption("0");
    await check("interior", 1);
    await page.getByLabel("Visible floor").selectOption("6");
    await page.waitForFunction(
      () => document.querySelector("#chimneySmoke")?.dataset.count === "3",
    );
    await page.getByTitle("Toggle plan view (T)", { exact: true }).click();
    await page.waitForFunction(
      () => document.querySelector("#chimneySmoke").dataset.count === "0",
    );
    assert.deepEqual(errors, []);
    console.log("Smoke tests passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
