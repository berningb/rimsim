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

  const { contains } = await import("./shape.js");
  seed.b.push({
    id: "house",
    type: "cottage",
    x: 0,
    z: 0,
    r: 0,
    w: 12,
    d: 10,
    floors: 2,
    plans: [
      { w: 12, d: 10, dx: 0, dz: 0 },
      { w: 6, d: 6, dx: 0, dz: 0 },
    ],
  });
  const title = (t) => page.getByTitle(t, { exact: true }).click();
  const layer = () => page.locator("#layers select").selectOption("6");
  const shot = async (label) => {
    await page.waitForTimeout(200);
    await page.screenshot({
      path: "roofspan-" + label + ".png",
      clip: { x: 690, y: 280, width: 560, height: 480 },
    });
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
    await keyboard.press("t");
    await layer();

    const hud = page.locator("#roofDrag");
    const expectSpan = async (w) => {
      await hud.waitFor({ state: "visible" });
      await page.waitForFunction(
        (width) =>
          new RegExp("(^|\\D)" + width + "\\s*×\\s*" + Math.min(width,2) + "(?!\\d)").test(
            document.querySelector("#roofDrag").textContent,
          ),
        w,
      );
      await shot(String(w));
      assert.deepEqual(await data(), seed, "Preview must not persist changes");
    };
    const [x, y] = point(0, 4);
    await keyboard.down("Alt");
    await mouse.move(x, y);
    await expectSpan(1);
    await mouse.wheel(0, -100);
    await expectSpan(2);
    await keyboard.down("Shift");
    await expectSpan(12);
    await mouse.down();
    await mouse.move(x, y - 60, { steps: 8 });
    await mouse.up();
    await keyboard.up("Shift");
    await keyboard.up("Alt");
    const raised = await data(),
      b = raised.b[0];
    assert.equal(b.floors, 2);
    assert.ok(b.wings?.some((t) => t.f === 1));
    for (let z = -4.5; z < 5; z++)
      for (let x = -5.5; x < 6; x++) {
        assert.ok(contains(b, 0, x, z));
        assert.equal(
          contains(b, 1, x, z),
          z > 3 || (Math.abs(x) < 3 && Math.abs(z) < 3),
          "Unexpected raised area at " + [x, z],
        );
      }

    await shot("raised");
    await title("Undo");
    assert.deepEqual(await data(), seed);
    await title("Redo");
    assert.deepEqual(await data(), raised);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await data(), raised);
    assert.deepEqual(errors, []);
    console.log(
      "Alt hover, wheel, Shift full-span raise, undo/redo and reload passed.",
    );
  } catch (e) {
    console.error(
      JSON.stringify(await data()),
      await page.locator("#roofDrag").allTextContents(),
    );
    await page.screenshot({ path: "roofspan-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();
