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
  const { coverTiles } = await import("./sectionCover.js");
  const { contains } = await import("./shape.js");
  seed.b.push({
    id: "house",
    type: "cottage",
    x: 0,
    z: 0,
    r: 0,
    w: 12,
    d: 10,
    floors: 3,
    terraces: { 1: true },
    plans: [
      { w: 12, d: 10, dx: 0, dz: 0 },
      { w: 8, d: 6, dx: 0, dz: 0 },
      { w: 6, d: 4, dx: 0, dz: 0 },
    ],
  });

  const project = (x, y, z) =>
    point(
      x * Math.cos(0.61) - z * Math.sin(0.61),
      (x * Math.sin(0.61) + z * Math.cos(0.61)) * Math.sin(0.64) -
        (y - 2.4) * Math.cos(0.64),
    ).map(Math.round);
  const drag = async (a, b, alt = false) => {
    console.log("drag", a, b, alt ? "Alt" : "left");
    if (alt) await keyboard.down("Alt");
    await mouse.move(...a);
    await page.waitForTimeout(200);
    if (alt) console.log("HUD", await page.locator("#roofDrag").innerText());
    await mouse.down();
    await mouse.move(...b, { steps: 8 });
    await mouse.up();
    if (alt) await keyboard.up("Alt");
    await page.waitForTimeout(200);
  };
  const shot = (label) =>
    page.screenshot({
      path: "gesture-" + label + ".png",
      clip: { x: 625, y: 125, width: 695, height: 685 },
    });
  const run = async (label, test) => {
    await page.evaluate(
      (v) => localStorage.setItem("hearth.map.v1", JSON.stringify(v)),
      seed,
    );
    await page.reload();
    await page.waitForSelector("#tiles button");
    await page.locator("#layers select").selectOption("6");
    await page.waitForTimeout(300);
    try {
      await test();
      console.log(label, "PASS");
    } catch (e) {
      console.error(label, e.message, JSON.stringify((await data()).b[0]));
      errors.push(label);
    }
    await shot(label);
  };
  const dims = async (label) => {
    const badge = await page.locator("#dots").innerText();
    console.log(label, JSON.stringify(badge));
    await shot(label + "-selected");
    return badge;
  };
  try {
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await run("trim-terrace", async () => {
      const plank = (x) => project(x, 3.38, 4.5);
      await drag(plank(-1.5), plank(1.5));
      assert.match(await dims("trim-terrace"), /4 × 1/);
      const [x, y] = plank(0.5);
      await drag([x, y], [x, y + 72], true);
      const b = (await data()).b[0];
      assert.equal(b.floors, 3);
      for (let z = -4.5; z < 5; z++)
        for (let x = -5.5; x < 6; x++) {
          assert.equal(
            contains(b, 0, x, z),
            !(z === 4.5 && Math.abs(x) < 2),
            "Ground " + [x, z],
          );
          for (const f of [1, 2])
            assert.equal(
              contains(b, f, x, z),
              contains(seed.b[0], f, x, z),
              "Changed upper level " + [x, z, f],
            );
        }
      await shot("trimmed");
      await keyboard.press("Control+z");
      assert.deepEqual(await data(), seed);
    });
    await run("single-double", async () => {
      await keyboard.press("t");
      await page.locator("#layers select").selectOption("6");
      await page.waitForTimeout(300);
      for (const [name, coords, span] of [
        ["deck", point(0.5, 4.5), /12 × 2/],
        ["roof", point(0.5, 1.5), /6 × 4/],
      ]) {
        await mouse.click(...coords);
        assert.match(await dims(name + "-cell"), /1 × 1/);
        await mouse.dblclick(...coords);
        assert.match(await dims(name + "-all"), span);
        await keyboard.press("Escape");
      }
      assert.deepEqual(await data(), seed);
    });
    await run("pan-control", async () => {
      await keyboard.press("t");
      await page.locator("#layers select").selectOption("6");
      await page.waitForTimeout(300);
      await drag(point(-15, 8), point(-7, 8));
      await mouse.click(...point(0.5, 4.5));
      assert.match(await dims("fixed"), /1 × 1/);
      assert.deepEqual(await data(), seed);
      await keyboard.press("Escape");
      await keyboard.down("Control");
      await drag(point(0.5, 1.5), point(3.5, 2.5));
      await keyboard.up("Control");
      const moved = await data();
      assert.equal(moved.b.length, 1);
      assert.deepEqual([moved.b[0].x, moved.b[0].z], [3, 1]);
      assert.deepEqual(moved.b[0].plans, seed.b[0].plans);
      await keyboard.press("Control+z");
      assert.deepEqual(await data(), seed);
    });
    for (const plan of [true, false])
      await run(plan ? "terrace-plan" : "terrace-angle", async () => {
        if (plan) {
          await keyboard.press("t");
          await page.locator("#layers select").selectOption("6");
          await page.waitForTimeout(300);
        }
        const plank = (x) => (plan ? point(x, 4.5) : project(x, 3.38, 4.5));
        await drag(plank(-1.5), plank(1.5));
        const badge = await dims(plan ? "terrace-plan" : "terrace-angle");
        assert.deepEqual(await data(), seed);
        assert.match(badge, /4 × 1/);
        await page.locator("#floorCover [data-cover=roof]").click();
        const b = (await data()).b[0];
        const tiles = coverTiles(b, 1);
        const roofs = tiles.filter((t) => !isDeck(b, 1, t));
        assert.deepEqual(
          roofs.map((t) => [t.x, t.z, t.w, t.d]),
          [[0, 4.5, 4, 1]],
        );
      });
    const south = (x) => project(x, 10.25, 1.5);
    for (const selected of [false, true, "endpoint"])
      await run(
        selected === "endpoint"
          ? "crown-endpoint"
          : selected
            ? "crown-selected"
            : "crown-direct",
        async () => {
          if (selected) {
            await drag(south(-1.5), south(1.5));
            const badge = await dims("crown");
            assert.match(badge, /4 × 1/);
          }
          const a = south(selected === "endpoint" ? 1.5 : 0.5);
          await drag(a, [a[0], a[1] + 76], true);
          const b = (await data()).b[0];
          assert.equal(
            b.floors,
            3,
            "Expected local lowering, not floor removal",
          );
          const removed = [];
          for (let z = -1.5; z < 2; z++)
            for (let x = -2.5; x < 3; x++)
              if (!contains(b, 2, x, z)) removed.push([x, z]);
          console.log("Removed", removed);
          if (selected)
            assert.deepEqual(
              removed,
              [-1.5, -0.5, 0.5, 1.5].map((x) => [x, 1.5]),
            );
          else assert.equal(removed.length, 1);
        },
      );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
