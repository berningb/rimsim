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
  id: "room",
  type: "shop",
  x: 0,
  z: 0,
  w: 12,
  d: 10,
  r: 0,
  floors: 1,
});
seed.p.push(
  ...[-1.5, 0.5].map((x, i) => ({
    id: "stool" + i,
    type: "chair",
    parent: "room",
    f: 0,
    x,
    z: -1.5,
    r: 1,
  })),
);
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
      path: "group-" + label + ".png",
      clip: { x: 412, y: 240, width: 1108, height: 585 },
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

    await mouse.dblclick(...point(-2.4, -2.3));
    assert.equal(
      await page.locator("#floorNumbers [aria-pressed=true]").innerText(),
      "1",
    );
    assert.equal(
      await page.getByTitle("Add floor", { exact: true }).count(),
      1,
    );
    await mouse.click(...point(-2.4, -2.3));
    assert.match(await page.locator("#dots").innerText(), /1 × 1/);
    await mouse.move(...point(-2.4, -2.3));
    await mouse.down();
    await mouse.move(...point(1.25, -0.8), { steps: 6 });
    await mouse.up();
    console.log(await page.locator("#selection").innerText());
    assert.match(await page.locator("#dots").innerText(), /5 × 3/);
    await keyboard.press("Escape");
    await keyboard.down("Shift");
    await mouse.move(...point(-2.4, -2.3));
    await mouse.down();
    await mouse.move(...point(1.25, -0.8), { steps: 5 });
    await mouse.up();
    await keyboard.up("Shift");
    await shot("furniture");
    console.log(await page.locator("#selection").innerText());
    await keyboard.press("Control+c");
    await mouse.move(...point(-0.5, 1.5));
    await keyboard.press("Control+v");
    const after = await data();
    assert.equal(after.b.length, 1);
    assert.equal(after.p.length, 4);
    assert.deepEqual(
      after.p
        .slice(2)
        .map((o) => [o.x, o.z, o.parent, o.f])
        .sort(),
      [
        [-1.5, 1.5, "room", 0],
        [0.5, 1.5, "room", 0],
      ].sort(),
    );
    await history(seed, after);
    assert.deepEqual(errors, []);
    console.log("Interior group passed");
  } catch (e) {
    console.error(JSON.stringify(await data()));
    await page.screenshot({ path: "furniture-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();
