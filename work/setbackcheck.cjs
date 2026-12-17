const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

const cottage = {
  id: "house",
  type: "cottage",
  x: 0,
  z: 0,
  w: 8,
  d: 6,
  floors: 1,
  wings: [{ f: 0, dx: -1.5, dz: 4.5, w: 5, d: 3 }],
  r: 0,
};
const seed = {
  name: "Recessed wing test",
  b: [cottage],
  p: [],
  mods: {},
  offsets: {},
};
const zoomSteps = 5;
function project(x, y, z) {
  const scale = 28 * 1.16 ** zoomSteps,
    yaw = 0.61,
    pitch = 0.64;
  return [
    814 + scale * (x * Math.cos(yaw) - z * Math.sin(yaw)),
    410 +
      scale *
        ((x * Math.sin(yaw) + z * Math.cos(yaw)) * Math.sin(pitch) +
          (2.4 - y) * Math.cos(pitch)),
  ];
}
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 1360, height: 820 },
  });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  const click = (title) => page.getByTitle(title, { exact: true }).click();
  const state = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")).b[0]);
  async function drag(from, to) {
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(...to, { steps: 10 });
    await page.mouse.up();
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
    await page.locator("#layers select").selectOption("6");
    for (let i = 0; i < zoomSteps; i++) await click("Zoom in");
    const wing = project(-1.5, 1.15, 6.1);
    const recess = project(2.5, 1.15, 3.1);
    await drag(wing, recess);
    const moved = await state();
    console.log("Recessed wall", JSON.stringify(moved));
    const check = (s, x, z) => {
      const [door] = s.entries;
      assert.equal(s.entries.length, 1);
      assert.equal(door.side, 0);
      assert.equal(door.f, 0);
      assert.equal(door.z, z);
      assert.ok(Math.abs(door.x - x) <= 0.25);
      assert.ok(s.noEntry);
      assert.deepEqual(s.wings, cottage.wings);
    };
    check(moved, 2.5, 3);
    await drag(recess, wing);
    const back = await state();
    console.log("Wing wall", JSON.stringify(back));
    check(back, -1.5, 6);
    await click("Undo");
    assert.deepEqual(await state(), moved);
    await click("Undo");
    assert.deepEqual(await state(), cottage);
    await click("Redo");
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await state(), moved);
    assert.deepEqual(errors, []);
    console.log(
      "Passed parallel door relocation in both directions, undo, redo and reload.",
    );
  } catch (error) {
    console.error("Stored:", JSON.stringify(await state()));
    throw error;
  } finally {
    await browser.close();
  }
})();
