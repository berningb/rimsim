const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const seed = { name: "Elevation QA", b: [], p: [], mods: {}, offsets: {} };
const viewport = { width: 1672, height: 1044 },
  scale = 36;
const point = (x, z) => [970 + x * scale, 522 + z * scale];
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
    const { keyboard, mouse } = page,
      errors = [];
    page.setDefaultTimeout(5000);
    page.on("console", (m) => {
      if (m.type() === "error" || /shader/i.test(m.text())) {
        console.error(m.text());
        errors.push(m.text());
      }
    });
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    await page.addInitScript((seed) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(seed));
    }, seed);
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    const ready = () => page.waitForSelector("#terrainBtn");
    const heights = () =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem("hearth.map.v1")).heights || {},
      );
    const click = (title) => page.getByTitle(title, { exact: true }).click();
    const plan = async () => {
      await keyboard.press("t");
      await page.waitForTimeout(400);
    };
    const shot = async (name) => {
      await mouse.move(375, 350);
      await page.waitForTimeout(160);
      return page.screenshot({
        path: resolve(__dirname, "terrain-" + name + ".png"),
      });
    };
    const set = async (id, value) => {
      const range = page.locator("#terrain" + id);
      await range.press("Home");
      for (let i = 1; i < value; i++) await range.press("ArrowRight");
      assert.equal(await range.inputValue(), String(value));
    };
    await ready();
    await plan();
    await click("Terrain");
    await set("Size", 3);
    await set("Step", 4);
    await mouse.click(...point(-3.5, 0.5));
    const first = await heights();
    assert.equal(Object.keys(first).length, 9);
    for (let x = -5; x <= -3; x++)
      for (let z = -1; z <= 1; z++) assert.equal(first[x + "," + z], 4);
    await click("Dig");
    await set("Step", 2);
    await mouse.click(...point(3.5, 0.5));
    const both = await heights();
    assert.equal(Object.keys(both).length, 18);
    for (let x = 2; x <= 4; x++)
      for (let z = -1; z <= 1; z++) assert.equal(both[x + "," + z], -2);
    await set("Size", 1);
    await keyboard.down("Shift");
    await mouse.click(...point(-3.5, 0.5));
    await keyboard.up("Shift");
    assert.equal((await heights())["-4,0"], 6);
    await click("Dig");
    // A full-step dig must stop at the lower tiles even for a small bump.
    await set("Size", 3);
    await set("Step", 4);
    const bump = point(-3.5, 0.5);
    const changes = page.locator("#terrainPreview polygon[stroke-dasharray]");
    await mouse.move(...bump);
    assert.equal(await changes.count(), 1);
    await mouse.click(...bump);
    assert.deepEqual(await heights(), both);
    assert.equal(await changes.count(), 9);
    await mouse.click(...bump);
    assert.equal(Object.keys(await heights()).length, 9);
    await click("Undo");
    await click("Undo");
    assert.equal((await heights())["-4,0"], 6);
    await set("Size", 1);
    await set("Step", 2);
    await mouse.move(...point(-1.5, 3.5));
    await mouse.down();
    await mouse.move(...point(1.5, 3.5), { steps: 8 });
    await mouse.move(...point(-1.5, 3.5), { steps: 8 });
    await mouse.up();
    const sculpted = await heights();
    for (let x = -2; x <= 1; x++) assert.equal(sculpted[x + ",3"], -2);
    await click("Undo");
    assert.equal((await heights())["-2,3"], undefined);
    await click("Redo");
    assert.deepEqual(await heights(), sculpted);
    await click("Flatten");
    assert.ok(await page.locator("#terrainStep").isDisabled());
    await mouse.click(...point(3.5, 0.5));
    const flat = await heights();
    assert.equal(flat["3,0"], undefined);
    assert.equal(flat["2,0"], -2);
    await click("Undo");
    assert.deepEqual(await heights(), sculpted);
    await click("Redo");
    assert.deepEqual(await heights(), flat);
    await shot("controls");
    await click("Close terrain");
    const grid = await shot("plan");
    await click("Toggle grid");
    const noGrid = await shot("plan-no-grid");
    const counts = await page.evaluate(
      async (png) => {
        const images = await Promise.all(
          png.map(async (data) => {
            const img = new Image();
            img.src = "data:image/png;base64," + data;
            await img.decode();
            const ctx = new OffscreenCanvas(img.width, img.height).getContext(
              "2d",
            );
            ctx.drawImage(img, 0, 0);
            return ctx;
          }),
        );
        return [844, 1096].map((cx) => {
          const [a, b] = images.map(
            (c) => c.getImageData(cx - 49, 491, 98, 98).data,
          );
          let changed = 0;
          for (let i = 0; i < a.length; i += 4)
            if (Math.abs(a[i] - b[i]) > 2) changed++;
          return changed;
        });
      },
      [grid, noGrid].map((p) => p.toString("base64")),
    );
    console.log("Grid pixel changes in raised and dug areas", counts);
    assert.ok(
      counts.every((n) => n > 40),
      "Grid must be visible in each area",
    );
    await click("Toggle grid");
    await plan();
    await shot("iso");
    await page.reload();
    await ready();
    assert.deepEqual(await heights(), flat);
    await shot("reload");
    await click("Terrain");
    await mouse.move(...point(7, 0));
    const size = page.locator("#terrainSize");
    const zoom = page.getByTitle("Zoom to 100%", { exact: true });
    const preview = page.locator("#view + svg polygon").first();
    const original = await preview.getAttribute("points");
    assert.equal(await size.inputValue(), "1");
    await mouse.wheel(0, -120);
    await page.waitForFunction(
      () =>
        document.querySelector('[title="Zoom to 100%"]').textContent !== "100%",
    );
    const afterZoom = await zoom.innerText();
    assert.ok(parseInt(afterZoom) > 100);
    assert.equal(await size.inputValue(), "1");
    assert.notEqual(await preview.getAttribute("points"), original);
    await keyboard.down("Alt");
    await mouse.wheel(0, -120);
    await page.waitForFunction(
      () => document.querySelector("#terrainSize").value === "2",
    );
    await keyboard.up("Alt");
    assert.equal(await zoom.innerText(), afterZoom);
    await set("Step", 3);
    await mouse.move(...point(7, 0));
    const mode = () =>
      page.locator("#terrainUI .terrainModes [aria-pressed=true]").innerText();
    const raiseColor = await preview.getAttribute("fill");
    await keyboard.down("r");
    await keyboard.down("r");
    await keyboard.up("r");
    assert.equal(await mode(), "Dig");
    assert.notEqual(await preview.getAttribute("fill"), raiseColor);
    await keyboard.press("r");
    assert.equal(await mode(), "Raise");
    assert.equal(await preview.getAttribute("fill"), raiseColor);
    await click("Flatten");
    await keyboard.press("r");
    assert.equal(await mode(), "Raise");
    assert.equal(await size.inputValue(), "2");
    assert.equal(await page.locator("#terrainStep").inputValue(), "3");
    assert.deepEqual(await heights(), flat);
    assert.deepEqual(errors, []);
    console.log(
      "Terrain raise, dig, width, step, reverse, stroke, flatten, undo, redo, grid, reload, zoom, Alt-scroll and R toggle passed.",
    );
  } finally {
    await browser.close();
  }
})();
