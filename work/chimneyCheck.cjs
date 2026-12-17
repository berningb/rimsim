const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const map = {
  name: "Standalone chimney check",
  b: [
    { id: "inn", type: "inn", x: -4, z: 1, w: 8, d: 6, r: 0, floors: 3 },
    { id: "c", type: "cottage", x: 5, z: -1.5, w: 6, d: 5, r: 0, floors: 1 },
  ],
  p: [
    {
      id: "innFlue",
      type: "chimney",
      parent: "inn",
      f: 1,
      x: -1.5,
      z: 2.5,
      r: 0,
    },
    { id: "cFlue", type: "chimney", parent: "c", f: 0, x: 6.5, z: -0.5, r: 0 },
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
    page.setDefaultTimeout(10000);
    await page.addInitScript(
      (town) =>
        localStorage.getItem("hearth.map.v1") ||
        localStorage.setItem("hearth.map.v1", JSON.stringify(town)),
      map,
    );
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button");
    await page.getByTitle("Props", { exact: true }).click();
    const prop = page.locator("#tiles [data-t=chimney]");
    assert.equal(await prop.count(), 1);
    await prop.scrollIntoViewIfNeeded();
    assert.ok(await prop.isVisible());
    assert.match(await prop.innerText(), /chimney/i);
    const smoke = page.locator("#chimneySmoke");
    const floor = page.getByLabel("Visible floor");
    const shot = async (view, value, expected) => {
      if (value) await floor.selectOption(value);
      await page.waitForTimeout(400);
      const before = await smoke.evaluate((c) => c.toDataURL());
      await page.waitForTimeout(480);
      const animated = await smoke.evaluate(
        (c, before) => c.toDataURL() !== before,
        before,
      );
      const count = Number(await smoke.getAttribute("data-count"));
      await page.screenshot({
        path: resolve(__dirname, "chimney-" + view + ".png"),
      });
      console.log(view, { count, animated });
      assert.equal(count, expected);
      assert.equal(animated, Boolean(expected));
    };
    await shot("exterior", null, 2);
    await shot("upper", "2", 0);
    await shot("second", "1", 0);
    await shot("ground", "0", 0);
    await page.reload();
    await page.waitForSelector("#tiles button");
    await page.waitForFunction(
      () => document.querySelector("#chimneySmoke").dataset.count === "2",
    );
    const props = await page.evaluate(
      () => JSON.parse(localStorage.getItem("hearth.map.v1")).p,
    );
    assert.deepEqual(
      props.map((v) => [v.parent, v.f]),
      [
        ["inn", 1],
        ["c", 0],
      ],
    );
    await page.getByTitle("Props", { exact: true }).click();
    async function dragChimney(x, y, f) {
      await prop.scrollIntoViewIfNeeded();
      const r = await prop.boundingBox();
      const count = await page.evaluate(
        () => JSON.parse(localStorage.getItem("hearth.map.v1")).p.length,
      );
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
      await page.mouse.down();
      await page.mouse.move(x, y, { steps: 5 });
      await page.mouse.up();
      const saved = await page.evaluate(
        () => JSON.parse(localStorage.getItem("hearth.map.v1")).p,
      );
      const item = saved.at(-1);
      console.log("Drag", f, item);
      await page.screenshot({
        path: resolve(__dirname, "chimney-drag-" + f + ".png"),
      });
      assert.equal(saved.length, count + 1);
      assert.deepEqual([item.type, item.parent, item.f], ["chimney", "inn", f]);
      await page.keyboard.press("Escape");
    }
    await dragChimney(660, 232, 2);
    await floor.selectOption("1");
    await dragChimney(715, 416, 1);
    assert.deepEqual(errors, []);
    console.log("Chimney tests passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
