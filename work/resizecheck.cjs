const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const assert = require("node:assert/strict");
const url = pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href;
const viewport = { width: 1672, height: 1044 };
const options = { viewport, reducedMotion: "reduce" };
const seed = {
  name: "Still life",
  b: [],
  mods: {},
  offsets: {},
  p: [{ id: "oak", type: "table", x: 0.5, z: 0.5, r: 0 }],
};
const project = (x, z) => [970 + 180 * x, 522 + 180 * z];
const near = (a, b) =>
  assert.ok(Math.abs(a - b) < 0.00001, a + " should be close to " + b);
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const errors = [];
  function watch(p) {
    p.setDefaultTimeout(4500);
    p.on("pageerror", (err) => {
      errors.push(err.message);
      console.error(err.message);
    });
  }
  const ready = (page) => page.waitForSelector("#tiles button");

  const page = await browser.newPage(options);
  watch(page);
  const { keyboard, mouse } = page;
  const data = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
  const click = (title) => page.getByTitle(title, { exact: true }).click();
  const pair = (map) => {
    const table = map.p.find((o) => o.id === "oak");
    const mug = map.p.find((o) => o.type === "mug");
    assert.equal(map.p.length, 2);
    assert.equal(mug.host, table.id);
    return { table, mug };
  };
  try {
    await page.addInitScript((s) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(s));
    }, seed);
    await page.goto(url);
    await ready(page);
    await keyboard.press("t");
    for (let i = 0; i < 11; i++) await click("Zoom in");
    await click("Props");
    await page.locator('#tiles [data-t="mug"]').click();
    await mouse.click(...project(0.5, 0.5));
    await keyboard.press("Escape");
    const before = await data();
    const original = pair(before);
    await mouse.click(...project(-0.035, 0.5));
    const edge = page.locator(".prop-edge[data-side='3']");
    await keyboard.down("Alt");
    await edge.hover();
    const rect = await edge.boundingBox();
    await mouse.down();
    await mouse.move(rect.x + rect.width / 2 + 180, rect.y + rect.height / 2, {
      steps: 8,
    });
    await mouse.up();
    await keyboard.up("Alt");
    await mouse.move(1450,800);
    await page.waitForTimeout(250);
    await page.screenshot({path:"resize-table.png",clip:{x:800,y:390,width:700,height:490}});
    const after = await data();
    const { table, mug } = pair(after);
    near(table.spanX, 2.35);
    near(table.x - table.spanX / 2, original.table.x - 1.35 / 2);
    near(table.z, original.table.z);
    assert.equal(mug.id, original.mug.id);
    for (const key of ["x", "z", "lift"]) near(mug[key], original.mug[key]);
    await click("Undo");
    assert.deepEqual(await data(), before);
    await click("Redo");
    assert.deepEqual(await data(), after);
    await page.reload();
    await ready(page);
    assert.deepEqual(await data(), after);
    assert.deepEqual(errors, []);
    console.log(
      "Alt-drag table width 1.35 to 2.35 with fixed left edge and mug, undo, redo and reload passed.",
    );
  } catch (e) {
    console.error(JSON.stringify(await data()));
    await page.screenshot({ path: "resize-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();

