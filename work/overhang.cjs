const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

const house = {
  id: "house",
  type: "cottage",
  x: -4,
  z: 0,
  w: 6,
  d: 6,
  floors: 2,
  r: 0,
  plans: [
    { dx: 0, dz: 0, w: 6, d: 6 },
    { dx: 4, dz: 0, w: 14, d: 6 },
  ],
};
const seed = { name: "Overhang", b: [house], p: [], mods: {}, offsets: {} };
const viewport = { width: 1360, height: 980 };
const scale = 28;
function roofPoint(floors) {
  // Interior of the visible front slope, clear of the central height badge.
  const yaw = 0.61,
    pitch = 0.64,
    x = 3.4,
    z = 1.2,
    y = floors * 3.15 + 1.1;
  return [
    814 + scale * (x * Math.cos(yaw) - z * Math.sin(yaw)),
    viewport.height / 2 +
      scale *
        ((x * Math.sin(yaw) + z * Math.cos(yaw)) * Math.sin(pitch) +
          (2.4 - y) * Math.cos(pitch)),
  ];
}
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  const click = (title) => page.getByTitle(title, { exact: true }).click();
  const state = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")).b[0]);
  const shot = (label) =>
    page.screenshot({ path: resolve(__dirname, "overhang-" + label + ".png") });
  async function lift(floors, dy) {
    const [x, y] = roofPoint(floors);
    await page.mouse.move(x, y);
    await page.keyboard.down("Alt");
    await page.waitForTimeout(100);
    assert.equal(
      await page.evaluate(
        ([x, y]) => document.elementFromPoint(x, y)?.id,
        [x, y],
      ),
      "view",
      "Must drag roof itself",
    );
    await page.mouse.down();
    await page.mouse.move(x, y + dy, { steps: 10 });
    await page.mouse.up();
    await page.keyboard.up("Alt");
    const result = await state();
    console.log(floors, "to", result.floors);
    assert.deepEqual(result.plans[0], house.plans[0]);
    for (const plan of result.plans.slice(1))
      assert.deepEqual(plan, house.plans[1]);
    return result;
  }
  try {
    await page.addInitScript((seed) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(seed));
    }, seed);
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button");
    await shot("supports");
    await page.mouse.click(...roofPoint(2));
    await click("Hide corner columns");
    assert.equal((await state()).noPosts, true);
    await click("Show corner columns");
    assert.equal((await state()).noPosts, false);
    await click("Undo");
    await click("Undo");
    await click("Props");
    await page.locator('[data-t="support"]').click();
    await page.mouse.click(857, 602);
    const column = await page.evaluate(
      () => JSON.parse(localStorage.getItem("hearth.map.v1")).p[0],
    );
    assert.equal(column.type, "support");
    assert.equal(column.x % 1, 0.5);
    await page.keyboard.press("Delete");
    assert.equal(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem("hearth.map.v1")).p.length,
      ),
      0,
    );
    console.log("Column toggle, placement and delete passed");
    const raised = await lift(2, -204);
    await shot("raised");
    assert.ok(raised.floors >= 4, "Expected several added floors");
    const lower = await lift(raised.floors, 204);
    assert.ok(
      lower.floors <= raised.floors - 2,
      "Expected several removed floors",
    );
    await click("Undo");
    assert.deepEqual(await state(), raised);
    await click("Undo");
    assert.deepEqual(await state(), house);
    await click("Redo");
    assert.deepEqual(await state(), raised);
    assert.deepEqual(errors, []);
    console.log("Direct roof drags, floor plans, undo and redo passed.");
  } catch (error) {
    await shot("error");
    console.error("Stored:", JSON.stringify(await state()));
    throw error;
  } finally {
    await browser.close();
  }
})();
