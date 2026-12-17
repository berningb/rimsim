const { chromium } = require("playwright");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
// Exactly 36 CSS pixels per metre makes integer grid endpoints unambiguous.
const viewport = { width: 1672, height: 1044 };
const point = (x, z) => [
  viewport.width / 2 + 134 + 36 * x,
  viewport.height / 2 + 36 * z,
];
const seed = { name: "Studio", b: [], p: [], mods: {}, offsets: {} };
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
  const tab = (t) => page.getByRole("button", { name: t, exact: true }).click();
  const tile = (t) => page.locator('#tiles [data-t="' + t + '"]').click();
  const history = async (before, after) => {
    await page.getByTitle("Undo", { exact: true }).click();
    assert.deepEqual(await data(), before);
    await page.getByTitle("Redo", { exact: true }).click();
    assert.deepEqual(await data(), after);
  };
  const shot = (label) =>
    page.screenshot({
      path: "wall-" + label + ".png",
      clip: { x: 740, y: 345, width: 460, height: 350 },
    });
  try {
    await page.addInitScript((value) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(value));
    }, seed);
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button");
    await keyboard.press("t");
    await page.waitForTimeout(450);
    await tab("Props");
    await tile("wall");
    await mouse.move(...point(-3, 0));
    await mouse.down();
    await mouse.move(...point(3, 0), { steps: 4 });
    await mouse.up();
    await keyboard.press("Escape");
    const row = await data();
    const pieces = row.p.filter((t) => t.type === "wall");
    assert.equal(
      pieces.length,
      6,
      "One six-metre stroke makes six wall segments",
    );
    assert.deepEqual(
      pieces.map((t) => [t.x, t.z]).sort((a, b) => a[0] - b[0]),
      [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((x) => [x, 0]),
    );
    await history(seed, row);
    console.log("Six contiguous wall segments, single undo and redo passed.");
    await tab("Doors");
    await tile("door");
    const center = point(0.5, 0);
    await mouse.move(...center);
    await page.waitForTimeout(240);
    await shot("preview");
    assert.deepEqual(await data(), row, "Hover must not save a fitting");
    await mouse.click(...center);
    const fitted = await data();
    const walls = fitted.p.filter((t) => t.type === "wall");
    assert.equal(walls.length, 6);
    const doors = walls.filter((t) => t.fitting === "door");
    assert.equal(
      doors.length,
      1,
      "One manual wall segment must contain a door",
    );
    assert.deepEqual([doors[0].x, doors[0].z], [0.5, 0]);
    await keyboard.press("Escape");
    await mouse.move(...point(5, 3));
    await shot("placed");
    await history(row, fitted);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await data(), fitted);
    await keyboard.press("t");
    await mouse.click(...point(-1.5, 0));
    await keyboard.press("r");
    const turned = (await data()).p.find((q) => q.id === pieces[1].id);
    assert.equal(turned.r, 1);
    await keyboard.press("x");
    assert.equal((await data()).p.length, 5);
    await keyboard.press("Control+z");
    assert.equal((await data()).p.length, 6);
    await keyboard.press("Escape");
    await tab("Doors");
    await tile("window");
    await mouse.move(...point(1.5, 0));
    await mouse.click(...point(1.5, 0));
    assert.equal(
      (await data()).p.filter((q) => q.fitting === "window").length,
      1,
    );
    await keyboard.press("Escape");
    await keyboard.press("t");
    await shot("perspective");
    assert.deepEqual(errors, []);
    console.log(
      "Door preview, fitting at (0.5,0), undo, redo and reload passed.",
    );
  } catch (e) {
    console.error(JSON.stringify(await data()));
    await page.screenshot({ path: "wall-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();
