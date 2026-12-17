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
seed.b.push({
  id: "home",
  type: "cottage",
  x: 0,
  z: 0,
  w: 4,
  d: 4,
  r: 0,
  floors: 2,
  plans: [
    { dx: 0, dz: 0, w: 4, d: 4 },
    { dx: 0, dz: 0, w: 2, d: 2 },
  ],
  terraces: { 1: true },
});
seed.p.push({
  id: "leaf",
  type: "plant",
  x: 1.5,
  z: 1.5,
  r: 0,
  parent: "home",
  f: 1,
});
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

  const history = async (before, after) => {
    await page.getByTitle("Undo", { exact: true }).click();
    assert.deepEqual(await data(), before);
    await page.getByTitle("Redo", { exact: true }).click();
    assert.deepEqual(await data(), after);
  };
  const shot = (label) =>
    page.screenshot({
      path: "insert-" + label + ".png",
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

    const { coverTiles, isDeck } = await import("./sectionCover.js");
    const { floorAt } = await import("./storeys.js");
    const { conflict } = await import("./access.js");
    const floor = (f) => page.locator('#floorUI [data-floor="' + f + '"]');
    await mouse.click(...point(1.65, 0.65));
    await floor(0).click();
    assert.equal(await floor(0).getAttribute("aria-pressed"), "true");
    await page.getByTitle("Add floor", { exact: true }).click();
    const after = await data(),
      b = after.b[0];
    assert.equal(b.floors, 3);
    assert.deepEqual(
      [0, 1, 2].map((f) => {
        const { x, z, w, d } = floorAt(b, f);
        return [x, z, w, d];
      }),
      [
        [0, 0, 4, 4],
        [0, 0, 4, 4],
        [0, 0, 2, 2],
      ],
    );
    assert.equal(conflict(b), false, "Ladders must be usable");
    assert.equal(coverTiles(b, 1).length, 0);
    const top = coverTiles(b, 2);
    assert.equal(
      top.reduce((a, t) => a + t.w * t.d, 0),
      12,
    );
    assert.ok(top.every((t) => isDeck(b, 2, t)));
    assert.deepEqual(after.p, [{ ...seed.p[0], f: 2 }]);
    await floor(2).click();
    assert.equal(
      await page
        .locator("#floorCover [data-cover=terrace]")
        .getAttribute("aria-pressed"),
      "true",
    );
    await shot("terrace");
    await history(seed, after);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await data(), after);
    assert.deepEqual(errors, []);
    console.log(
      "Inserted 4x4 floor beneath 2x2 top, retained terrace and plant, clear ladders, undo/redo and reload.",
    );
  } catch (e) {
    console.error(JSON.stringify(await data()));
    await page.screenshot({ path: "insert-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();
