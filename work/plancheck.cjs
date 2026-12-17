const { chromium } = require("playwright");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const viewport = { width: 1650, height: 1060 };
const seed = {
  name: "Maple",
  b: [
    { id: "home", type: "cottage", x: 0, z: 0, w: 10, d: 8, floors: 2, r: 0 },
  ],
  p: [],
  mods: {},
  offsets: {},
};
const scale = Math.min((viewport.width - 268) / 39, viewport.height / 29);
const project = (x, z) => [
  Math.round(viewport.width / 2 + 134 + x * scale),
  Math.round(viewport.height / 2 + z * scale),
];
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const { mouse, keyboard } = page;
  const data = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
  const click = (t) => page.getByTitle(t, { exact: true }).click();
  const tile = page.locator('#tiles [data-t="door"]');
  const shot = (label) => page.screenshot({ path: "plan-" + label + ".png" });
  const toggle = async () => {
    await keyboard.press("t");
    await page.waitForTimeout(450);
  };
  try {
    await page.addInitScript((value) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(value));
    }, seed);
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button");
    await toggle();
    await page.getByRole("button", { name: "Doors", exact: true }).click();
    await tile.click();
    await mouse.click(...project(2.5, 3.89));
    const first = await data();
    assert.equal(
      first.b[0].entries?.length,
      1,
      "Clicking the Door tile and front wall creates one opening",
    );
    const front = first.b[0].entries[0];
    assert.equal(front.f, 0);
    assert.equal(front.side, 0);
    assert.equal(front.z, 4);
    assert.ok(Math.abs(front.x - 2.5) < 0.27);
    await tile.hover();
    await mouse.down();
    await mouse.move(...project(4.89, -1.5), { steps: 8 });
    await mouse.up();
    const both = await data();
    assert.equal(
      both.b[0].entries?.length,
      2,
      "Dragging a second door onto a perpendicular wall creates one more opening",
    );
    const right = both.b[0].entries.find((d) => d.id !== front.id);
    assert.equal(right.f, 0);
    assert.equal(right.side, 3);
    assert.equal(right.x, 5);
    assert.ok(Math.abs(right.z + 1.5) < 0.27);
    await mouse.move(1390, 580);
    await shot("doors");
    await click("Undo");
    assert.deepEqual(await data(), first);
    await click("Redo");
    assert.deepEqual(await data(), both);
    await toggle();
    await shot("orbit");
    await toggle();
    await shot("return");
    assert.deepEqual(await data(), both);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await data(), both);
    assert.deepEqual(errors, []);
    console.log(
      "Plan view, click and drag door placement on perpendicular ground walls, undo/redo, view switching and reload passed.",
      both.b[0].entries,
    );
  } catch (e) {
    await shot("error");
    throw e;
  } finally {
    await browser.close();
  }
})();
