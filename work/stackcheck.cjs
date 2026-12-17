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
  assert.ok(Math.abs(a - b) < 0.03, a + " should be close to " + b);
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
  const demo = await browser.newPage(options);
  try {
    watch(demo);
    await demo.goto(url);
    await ready(demo);
    await demo.screenshot({ path: "stack-town.png" });
    await demo.close();
    const p = await browser.newPage(options);
    watch(p);
    const { mouse, keyboard } = p;
    const data = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    const shot = (label) =>
      p.screenshot({
        path: "stack-" + label + ".png",
        clip: { x: 785, y: 366, width: 550, height: 490 },
      });
    const click = (t) => p.getByTitle(t, { exact: true }).click();
    function pair(map) {
      const table = map.p.find((o) => o.id === "oak"),
        child = map.p.find((o) => o.type === "bowl");
      assert.equal(map.p.length, 2);
      assert.ok(table && child);
      assert.equal(child.host, table.id);
      near(child.x, table.x);
      near(child.z, table.z);
      return { table, child };
    }
    try {
      await p.addInitScript((s) => {
        if (!localStorage.getItem("hearth.map.v1"))
          localStorage.setItem("hearth.map.v1", JSON.stringify(s));
      }, seed);
      await p.goto(url);
      await ready(p);
      await keyboard.press("t");
      for (let i = 0; i < 11; i++) await click("Zoom in");
      await click("Props");
      await p.locator('#tiles [data-t="bowl"]').click();
      await mouse.move(...project(0.5, 0.5));
      await p.waitForTimeout(240);
      await shot("glow");
      assert.deepEqual(
        await data(),
        seed,
        "Hovering must not persist the preview",
      );
      await mouse.click(...project(0.5, 0.5));
      await keyboard.press("Escape");
      await mouse.move(1500, 690);
      const placed = pair(await data());
      await shot("placed");
      await keyboard.press("t");
      await p.waitForTimeout(220);
      await p.screenshot({
        path: "stack-angle.png",
        clip: { x: 710, y: 555, width: 570, height: 438 },
      });
      await keyboard.press("t");
      await p.waitForTimeout(220);
      await mouse.move(...project(-0.035, 0.5));
      await mouse.down();
      await mouse.move(...project(-2.035, -0.5), { steps: 5 });
      await mouse.up();
      const moved = pair(await data());
      assert.equal(moved.table.x, -1.5);
      assert.equal(moved.table.z, -0.5);
      assert.equal(moved.child.id, placed.child.id);
      await mouse.move(1460, 640);
      await keyboard.press("r");
      const turned = await data();
      const rotated = pair(turned);
      assert.equal(rotated.table.r, 1);
      assert.equal(rotated.child.r, ((moved.child.r || 0) + 1) % 4);
      await keyboard.press("Delete");
      assert.deepEqual(
        (await data()).p,
        [],
        "Deleting table removes its dependent bowl",
      );
      await click("Undo");
      assert.deepEqual(await data(), turned);
      await p.reload();
      await ready(p);
      assert.deepEqual(await data(), turned);
      assert.deepEqual(errors, []);
      console.log(
        "Tabletop placement, translation, rotation, cascade delete, undo and reload passed.",
      );
    } catch (e) {
      console.error(await data());
      await p.screenshot({ path: "stack-error.png" });
      throw e;
    }
  } finally {
    await browser.close();
  }
})();

