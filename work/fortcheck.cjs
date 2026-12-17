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
      path: "fort-" + label + ".png",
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

    await tab("Defense");
    async function paint(type, x, z, end) {
      await tile(type);
      await mouse.move(...point(x, z));
      await mouse.down();
      if (end !== undefined) await mouse.move(...point(end, z), { steps: 5 });
      await mouse.up();
      await keyboard.press("Escape");
      return data();
    }

    const click = (title) => page.getByTitle(title, { exact: true }).click();
    async function drag(x, z, dx, dz) {
      await mouse.move(...point(x, z));
      await mouse.down();
      await mouse.move(...point(x + dx, z + dz), { steps: 6 });
      await mouse.up();
    }
    const initial = await paint("forttower", 0.5, 0.5);
    assert.equal(initial.b[0].floors, 2);
    const row = await paint("stakes", -4, 0, 5);
    assert.deepEqual(
      row.p
        .filter((p) => p.type === "stakes")
        .map((p) => p.x)
        .sort((a, b) => a - b),
      [-3.5, -2.5, -1.5, 2.5, 3.5, 4.5],
    );
    await history(initial, row);
    await click("Undo");
    console.log("Palisade skips interior of tower");
    await mouse.click(...point(1.6, 1.6));
    await click("Add floor");
    const tall = await data();
    assert.equal(tall.b[0].floors, 3);
    await history(initial, tall);
    await page.locator("#layers select").selectOption("0");
    await page.waitForTimeout(300);
    // Add floor recenters the plan on the tower.
    await drag(-0.66, -0.65, 0.5, 0.25);
    const moved = await data();
    const flights = moved.b[0].flights;
    assert.notDeepEqual(flights,tall.b[0].flights);
    assert.ok(flights?.[0]);
    assert.deepEqual(flights[0], flights[1]);
    await history(tall, moved);
    console.log("Added floor and moved aligned ladders");
    await mouse.click(...point(1.1, 1.1));
    await keyboard.down("Alt");
    const handle = page.locator("#dots .resize").nth(2);
    await handle.hover();
    const rect = await handle.boundingBox();
    await mouse.down();
    await mouse.move(rect.x + rect.width / 2 + 36, rect.y + rect.height / 2, {
      steps: 4,
    });
    await mouse.up();
    await keyboard.up("Alt");
    const wider = await data();
    assert.equal(wider.b[0].w, 4);
    assert.equal(wider.b[0].plans[1].w, 3);
    await history(moved, wider);
    console.log("Ground floor resized independently");
    const old = {
      ...seed,
      name: "Legacy",
      p: [
        { id: "wood", type: "forttower", r: 1, x: -3.5, z: 0.5 },
        { id: "stone", type: "bastion", r: 2, x: 3.5, z: 0.5 },
        { id: "wall", type: "stakes", r: 0, x: 0.5, z: 0 },
      ],
    };
    await page
      .locator("[type=file]")
      .setInputFiles({
        name: "Legacy.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(old)),
      });
    await page.waitForFunction(
      () => JSON.parse(localStorage.getItem("hearth.map.v1")).name === "Legacy",
    );
    const converted = await data();
    assert.equal(converted.b.length, 2);
    assert.deepEqual(
      converted.p.map((p) => p.id),
      ["wall"],
    );
    for (const { id, type, x, z, r } of old.p.slice(0, 2)) {
      const b = converted.b.find((q) => q.id === id);
      assert.deepEqual(
        [b.type, b.x, b.z, b.r, b.w, b.d, b.floors],
        [type, x, z, r, 3, 3, 2],
      );
    }
    await history(wider, converted);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await data(), converted);
    await shot("migration");
    assert.deepEqual(errors, []);
    console.log("Legacy fort imports, undo/redo and reload passed");
  } catch (e) {
    console.error(JSON.stringify(await data()));
    await page.screenshot({ path: "fort-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();

