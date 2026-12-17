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
  name: "Window test",
  b: [cottage],
  p: [],
  mods: {},
  offsets: {},
};
const zoomSteps = 5;
function front(x) {
  const scale = 28 * 1.16 ** zoomSteps,
    yaw = 0.61,
    pitch = 0.64;
  return [
    814 + scale * (x * Math.cos(yaw) - 3.1 * Math.sin(yaw)),
    410 +
      scale *
        ((x * Math.sin(yaw) + 3.1 * Math.cos(yaw)) * Math.sin(pitch) +
          (2.4 - 1.58) * Math.cos(pitch)),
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
  async function setup() {
    await page.waitForSelector("#tiles button");
    await page.locator("#layers select").selectOption("6");
    for (let i = 0; i < zoomSteps; i++) await click("Zoom in");
  }
  async function change(title, previous) {
    await click(title);
    const current = await state();
    assert.notDeepEqual(
      current.windows,
      previous.windows,
      title + " should change the selected window",
    );
    console.log(title, JSON.stringify(current.windows));
    return current;
  }
  try {
    await page.addInitScript((seed) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(seed));
    }, seed);
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await setup();
    const m = page.mouse;
    await m.move(...front(-2.43));
    await m.down();
    await m.move(...front(-1.84), { steps: 6 });
    await m.up();
    const moved = await state();
    console.log("Dragged", JSON.stringify(moved));
    assert.ok(
      moved.windows && Object.keys(moved.windows).length,
      "Expected a window position override",
    );
    for (const key of ["id", "x", "z", "w", "d", "r", "floors"])
      assert.equal(
        moved[key],
        cottage[key],
        "Dragging the window changed " + key,
      );
    const opened = await change("Open window", moved);
    const curtains = await change("Curtains", opened);
    const closed = await change("Closed window", curtains);
    const [left] = Object.keys(moved.windows);
    const fraction = moved.windows[left].fraction;
    assert.equal(fraction * 8 - 4, -1.5);
    for (const [map, style] of [
      [opened, "casement"],
      [curtains, "curtains"],
      [closed, "window"],
    ]) {
      assert.equal(map.windows[left].style, style);
      assert.equal(map.windows[left].fraction, fraction);
    }
    await click("Undo");
    assert.deepEqual(await state(), curtains);
    await click("Redo");
    assert.deepEqual(await state(), closed);
    await page.reload();
    await setup();
    assert.deepEqual(await state(), closed);
    await m.click(...front(2.43));
    const both = await change("Open window", closed);
    assert.deepEqual(both.windows[left], closed.windows[left]);
    assert.ok(
      Object.keys(both.windows).length >= 2,
      "Expected two independent overrides",
    );
    await click("Undo");
    assert.deepEqual(await state(), closed);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await state(), closed);
    await setup();
    await m.move(...front(-1.5));
    await page.keyboard.down("Alt");
    await m.down();
    await m.move(...front(-2.1), { steps: 6 });
    await m.up();
    await page.keyboard.up("Alt");
    const between = await state();
    assert.equal(between.windows[left].between, true);
    assert.equal(between.windows[left].fraction * 8 - 4, -2);
    assert.equal(between.w, 8);
    const styled = await change("Curtains", between);
    await page.reload();
    await setup();
    assert.deepEqual(await state(), styled);
    await m.move(...front(-2));
    assert.equal(
      await page.locator("#view").getAttribute("data-hover"),
      "window",
    );
    await m.down();
    await m.move(...front(-2.5), { steps: 5 });
    await m.up();
    const regular = await state();
    assert.equal(regular.windows[left].between, undefined);
    assert.equal(regular.windows[left].fraction * 8 - 4, -2.5);
    await page.keyboard.down("Alt");
    await m.click(...front(-2.5));
    await page.keyboard.up("Alt");
    assert.deepEqual(await state(), regular);
    assert.match(await page.locator("#selection").innerText(), /wall/i);
    assert.deepEqual(errors, []);
    console.log(
      "Passed drag, modes, undo, redo, reload and second-window independence.",
    );
  } catch (error) {
    console.error("Selection:", await page.locator("#selection").innerText());
    console.error("Stored:", JSON.stringify(await state()));
    throw error;
  } finally {
    await browser.close();
  }
})();
