const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 1360, height: 820 },
  });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const m = page.mouse,
    press = (k) => page.keyboard.press(k),
    click = (t) => page.getByTitle(t, { exact: true }).click();
  const data = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
  // Drag the actual snapped center, which can differ from the pointer by half a tile.
  function project({ x, z }, height) {
    const c = Math.cos(0.61),
      s = Math.sin(0.61);
    return [
      814 + 28 * (c * x - s * z),
      410 +
        28 *
          ((s * x + c * z) * Math.sin(0.64) + (2.4 - height) * Math.cos(0.64)),
    ];
  }
  async function preview(type, x, y) {
    const tile = page.locator('[data-t="' + type + '"]');
    await tile.scrollIntoViewIfNeeded();
    const r = await tile.boundingBox();
    await m.move(r.x + r.width / 2, r.y + r.height / 2);
    await m.down();
    await m.move(x - 25, y - 10, { steps: 4 });
    await press("r");
    await m.move(x, y, { steps: 2 });
    await m.up();
  }
  try {
    await page.goto(
      require("node:url").pathToFileURL(
        require("node:path").resolve(__dirname, "../outputs/Hearth.html"),
      ).href,
    );
    await page.waitForSelector("#tiles button");
    await click("Help and map files");
    await click("New map");
    await click("Props");
    await preview("bench", 814, 464);
    const placed = await data();
    console.log("Preview", placed.p);
    assert.equal(placed.p[0].r, 1);
    await m.move(...project(placed.p[0], 0.49));
    await m.down();
    await m.move(885, 488, { steps: 4 });
    await press("r");
    await m.move(933, 512, { steps: 3 });
    await m.up();
    const moved = await data();
    console.log("Dragged", moved.p);
    assert.equal(moved.p[0].r, 2);
    assert.notEqual(moved.p[0].x, placed.p[0].x);
    await press("Control+z");
    assert.deepEqual(await data(), placed);
    await press("Control+z");
    assert.equal((await data()).p.length, 0);
    await click("Redo");
    await click("Redo");
    assert.deepEqual(await data(), moved);
    await click("Buildings");
    await preview("cottage", 655, 392);
    const cottage = (await data()).b[0];
    assert.equal(cottage.r, 1);
    await m.click(...project(cottage, 4));
    await press("r");
    const after = await data();
    console.log("Building", after.b);
    assert.equal(after.b[0].r, 2);
    assert.equal(after.b[0].w, cottage.d);
    assert.equal(after.b[0].d, cottage.w);
    await m.move(655, 329);
    await page.locator("#name").focus();
    await page.locator("#name").fill("");
    await page.keyboard.type("rrRR");
    assert.equal(await page.locator("#name").inputValue(), "rrRR");
    await page.locator("#name").blur();
    const named = await data();
    assert.deepEqual(named.b, after.b);
    assert.deepEqual(named.p, after.p);
    await click("Help and map files");
    await click("New map");
    await click("Props");
    await preview("fence", 814, 464);
    assert.equal((await data()).p[0].r, 1);
    await m.move(...project((await data()).p[0], 0.55));
    await m.down();
    await press("r");
    await m.move(875, 482, { steps: 3 });
    await m.up();
    console.log("Fence dragged", (await data()).p);
    assert.equal((await data()).p[0].r, 2);
    await page.locator("[data-t=fence]").click();
    await press("r");
    await m.click(650, 540);
    assert.equal((await data()).p[1].r, 3);
    await page.locator("[data-t=fence]").click();
    await m.click(690, 610);
    assert.equal((await data()).p[2].r, 3);
    console.log(
      "Next fence orientation after previous R placement",
      (await data()).p[2].r,
    );
    await press("Control+z");
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(
      (await data()).p.map((o) => o.r),
      [2, 3],
    );
    await click("Help and map files");
    await click("New map");
    await click("Rooms");
    await page.locator("[data-t=bedroom]").click();
    await m.click(814, 464);
    await click("Props");
    await preview("shelf", 861, 483);
    const shelf = (await data()).p[0];
    console.log("Shelf", shelf);
    assert.equal(shelf.r, 1);
    assert.ok(shelf.parent);
    await press("r");
    assert.equal((await data()).p[0].r, 2);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.equal((await data()).p[0].r, 2);
    assert.deepEqual(errors, []);
    console.log("Rotation tests passed");
  } catch (e) {
    await page.screenshot({ path: "rotation-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();
