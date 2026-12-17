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
  r: 0,
};
const seed = {
  name: "Cross-wall test",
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
    const front = project(2.43, 1.58, 3.1);
    await page.mouse.click(...front);
    await click("Curtains");
    const styled = await state();
    await drag(front, project(4.05, 1.58, 1));
    const moved = await state();
    console.log("Window", JSON.stringify(moved));
    assert.ok(
      moved.windows["0:0:0:2"].deleted,
      "Source front window still exists",
    );
    const relocated = Object.entries(moved.windows).find(
      ([id, pane]) => id.startsWith("0:3:0:") && !pane.deleted,
    );
    assert.ok(relocated, "Missing right-side window");
    assert.equal(relocated[1].style, "curtains");
    assert.ok(
      Math.abs(3 - relocated[1].fraction * 6 - 1) < 0.6,
      "Window too far from drop",
    );
    await click("Undo");
    assert.deepEqual(await state(), styled);
    await click("Redo");
    assert.deepEqual(await state(), moved);
    await drag(project(0, 1.15, 3.1), project(4.05, 1.15, -1.3));
    const result = await state();
    console.log("Door", JSON.stringify(result));
    const door = result.entries?.find((o) => o.side === 3 && o.f === 0);
    assert.ok(door, "Missing perpendicular door");
    assert.equal(door.x, 4);
    assert.ok(Math.abs(door.z + 1.3) < 0.55);
    assert.ok(result.noEntry, "Default entrance not removed");
    assert.deepEqual(result.windows, moved.windows);
    for (const k of ["x", "z", "w", "d", "r", "floors"])
      assert.equal(result[k], cottage[k]);
    await click("Undo");
    assert.deepEqual(await state(), moved);
    await click("Redo");
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await state(), result);
    assert.deepEqual(errors, []);
    console.log("Perpendicular moves, style, undo, redo and reload passed.");
  } catch (error) {
    console.error("Stored:", JSON.stringify(await state()));
    throw error;
  } finally {
    await browser.close();
  }
})();
