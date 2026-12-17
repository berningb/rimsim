const { chromium } = require("playwright");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const viewport = { width: 1650, height: 1060 };
const seed = {
  name: "Maple",
  b: [{ id: "home", type: "tower", x: 0, z: 0, w: 4, d: 4, floors: 3, r: 0 }],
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

  const shot = (label) =>
    page.screenshot({ path: "ladder-stack-" + label + ".png" });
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
    const stack = async (turn) => {
      const b = (await data()).b[0];
      assert.equal(b.type, "tower");
      assert.equal(b.floors, 3);
      assert.equal(b.flights?.[0]?.turn, turn, JSON.stringify(b));
      assert.deepEqual(
        b.flights[0],
        b.flights[1],
        "Both ladder poses must match",
      );
      return b.flights;
    };
    await mouse.move(...project(-1.16, -1.15));
    await mouse.down();
    await mouse.move(...project(-0.16, -0.65), { steps: 5 });
    await mouse.up();
    const moved = await stack(0);
    assert.ok(
      Math.abs(moved[0].u + 0.16) < 0.01 && Math.abs(moved[0].v + 0.35) < 0.01,
    );
    await keyboard.press("r");
    const rotated = await stack(1);
    assert.ok(
      Math.abs(rotated[0].u - moved[0].v) < 0.01 &&
        Math.abs(rotated[0].v + moved[0].u) < 0.01,
    );
    await click("Undo");
    assert.deepEqual(await stack(0), moved);
    await click("Undo");
    assert.ok(!(await data()).b[0].flights);
    await click("Redo");
    assert.deepEqual(await stack(0), moved);
    await click("Redo");
    assert.deepEqual(await stack(1), rotated);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await stack(1), rotated);
    await toggle();
    await mouse.click(...project(0.14, -0.35));
    await click("Inspect other end");
    await shot("middle");
    await page.locator("#layers select").selectOption("2");
    await page.waitForTimeout(350);
    await mouse.move(...project(-0.16, -0.35));
    await mouse.down();
    await mouse.move(...project(-0.16, 0.4), { steps: 4 });
    await mouse.up();
    const fromTop = await stack(1);
    assert.ok(
      Math.abs(fromTop[0].u - rotated[0].u - 0.75) < 0.01,
      JSON.stringify(fromTop),
    );
    await click("Undo");
    assert.deepEqual(await stack(1), rotated);
    assert.deepEqual(errors, []);
    console.log(
      "Watchtower aligned drag, rotation, undo/redo, reload and middle level passed",
    );
  } catch (err) {
    await shot("error");
    throw err;
  } finally {
    await browser.close();
  }
})();
