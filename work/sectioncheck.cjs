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

  const { isDeck } = await import("./sectionCover.js");
  const { setback } = await import("./footprint.js");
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
    await mouse.move(1450, 825);
    await page.waitForTimeout(200);
    await page.screenshot({
      path: "section-" + label + ".png",
      clip: { x: 690, y: 280, width: 560, height: 480 },
    });
  };
  function onlyEast(b) {
    const strips = setback(b, 1);
    const decks = strips.filter((t) => isDeck(b, 1, t));
    assert.deepEqual(
      decks.map(({ x, z, w, d }) => [x, z, w, d]),
      [[4.5, 0, 3, 6]],
    );
  }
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
    await shot("before");
    const arrow = (action) =>
      page.locator("#dots button[title='" + action + " section']").click();
    const rectangle = async (x, z, X, Z, label) => {
      const before = await data();
      await mouse.move(...point(x, z));
      await mouse.down();
      await mouse.move(...point(X, Z), { steps: 8 });
      await mouse.up();
      await shot(label);
      assert.deepEqual(
        await data(),
        before,
        "Drawing a roof selection must not change the building",
      );
    };
    function footprint(b, f, expected) {
      for (let z = -4.5; z < 5; z++)
        for (let x = -5.5; x < 6; x++)
          assert.equal(
            contains(b, f, x, z),
            expected(x, z),
            "Unexpected cell at " + [x, z] + " level " + f,
          );
    }
    const center = (x, z) => Math.abs(x) < 3 && Math.abs(z) < 3;
    await rectangle(-1.5, 3.5, 1.5, 4.5, "south-selection");
    await arrow("Raise");
    const partial = await data();
    assert.equal(partial.b[0].floors, 2);
    footprint(
      partial.b[0],
      1,
      (x, z) => center(x, z) || (z > 3 && Math.abs(x) < 2),
    );
    await shot("south-raised");
    await arrow("Lower");
    const lowered = await data();
    assert.equal(lowered.b[0].floors, 2);
    footprint(lowered.b[0], 0, () => true);
    footprint(lowered.b[0], 1, center);
    await title("Undo");
    assert.deepEqual(await data(), partial);
    await title("Undo");
    assert.deepEqual(await data(), seed);
    console.log(
      "4x2 south rectangle, floating raise/lower arrows and undo passed.",
    );
    await layer();
    await rectangle(-1.5, -1.5, 1.5, 1.5, "main-selection");
    await arrow("Raise");
    const crown = (await data()).b[0];
    assert.equal(crown.floors, 3);
    footprint(crown, 1, center);
    footprint(crown, 2, (x, z) => Math.abs(x) < 2 && Math.abs(z) < 2);
    await keyboard.press("Escape");
    await layer();
    await rectangle(-1.5, 1.5, 1.5, 1.5, "crown-selection");
    await keyboard.down("Alt");
    const [px, py] = point(-0.5, 1.5);
    await mouse.move(px, py);
    await mouse.down();
    await mouse.move(px, py + 40, { steps: 6 });
    await mouse.up();
    await keyboard.up("Alt");
    const trimmed = (await data()).b[0];
    assert.equal(trimmed.floors, 3);
    footprint(trimmed, 1, center);
    footprint(trimmed, 2, (x, z) => Math.abs(x) < 2 && z > -2 && z < 1);
    await shot("crown-trim");
    await title("Undo");
    assert.deepEqual((await data()).b[0], crown);
    console.log(
      "Alt drag down removed only the selected 4x1 strip on floor 3.",
    );
    await title("Undo");
    assert.deepEqual(await data(), seed);
    console.log("Main roof 4x4 drag raised a centered third floor.");
    await layer();
    await mouse.dblclick(...point(4.5, 0));
    await page.locator("#floorCover [data-cover=terrace]").click();
    const terraced = await data();
    assert.equal(setback(terraced.b[0], 1).length, 4);
    onlyEast(terraced.b[0]);
    await shot("terrace");
    await title("Undo");
    assert.deepEqual(await data(), seed);
    await title("Redo");
    assert.deepEqual(await data(), terraced);
    await layer();
    await mouse.dblclick(...point(0, 4));
    await arrow("Raise");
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
    onlyEast(b);
    await shot("raised");
    await title("Undo");
    assert.deepEqual(await data(), terraced);
    await title("Redo");
    assert.deepEqual(await data(), raised);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await data(), raised);
    assert.deepEqual(errors, []);
    console.log(
      "East terrace, south-only raised wing, undo/redo and reload passed.",
    );
  } catch (e) {
    console.error(JSON.stringify(await data()));
    await page.screenshot({ path: "section-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();
