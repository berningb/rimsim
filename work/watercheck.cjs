const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const viewport = { width: 1650, height: 1060 };
const seed = { name: "Willow Pond", b: [], p: [], offsets: {}, mods: {} };
const s = Math.min((viewport.width - 268) / 39, viewport.height / 29);
function cell(i, j) {
  const x = i - 5.5,
    z = j - 5.5,
    c = Math.cos(0.61),
    a = Math.sin(0.61);
  return [
    Math.round(viewport.width / 2 + 134 + s * (x * c - z * a)),
    Math.round(
      viewport.height / 2 +
        s * ((x * a + z * c) * Math.sin(0.64) + 2.4 * Math.cos(0.64)),
    ),
  ];
}
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await browser.newPage({ viewport, reducedMotion: "reduce" });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.setDefaultTimeout(4500);
  const click = (t) => p.getByTitle(t, { exact: true }).click();
  const data = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
  const brush = (t) => p.locator('[data-t="' + t + '"]').click();
  const stop = () => p.keyboard.press("Escape");
  const stroke = async (from, to) => {
    await p.mouse.move(...cell(...from));
    await p.mouse.down();
    await p.mouse.move(...cell(...to), { steps: 3 });
    await p.mouse.up();
  };
  try {
    await p.addInitScript((value) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(value));
    }, seed);
    await p.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await click("Water");
    await brush("water");
    // A single serpentine stroke tests interpolation over sparse mouse events.
    await p.mouse.move(...cell(0, 0));
    await p.mouse.down();
    for (let row = 0; row < 6; row++) {
      const x = row % 2 ? 0 : 7;
      await p.mouse.move(...cell(x, row));
      if (row < 5) await p.mouse.move(...cell(x, row + 1));
    }
    await p.mouse.up();
    const pond = await data();
    assert.equal(pond.water.length, 48);
    assert.equal(new Set(pond.water.map((t) => t.x + "," + t.z)).size, 48);
    for (const t of pond.water)
      assert.ok(t.x >= -5.5 && t.x <= 1.5 && t.z >= -5.5 && t.z <= -0.5);
    await stop();
    await p.mouse.click(...cell(9, 3));
    assert.deepEqual(await data(), pond, "Escape must stop painting");
    await click("Undo");
    assert.deepEqual(await data(), seed);
    await click("Redo");
    assert.deepEqual(await data(), pond);
    console.log("8x6 continuous brush, Escape and one-step undo passed");
    await brush("bridge");
    await stroke([0, 2], [7, 3]);
    const across = (await data()).p;
    assert.equal(across.length, 8);
    assert.ok(
      across.every((t) => t.type === "bridge" && t.r % 2 === 1 && t.z === -3.5),
    );
    await stop();
    await click("Undo");
    await brush("bridge");
    await stroke([4, 0], [3, 5]);
    const along = (await data()).p;
    assert.equal(along.length, 6);
    assert.ok(
      along.every((t) => t.type === "bridge" && t.r % 2 === 0 && t.x === -1.5),
    );
    await stop();
    console.log("Both bridge orientations follow the dominant drag axis");
    await brush("lily");
    for (const pair of [
      [1, 1],
      [2, 1],
      [1, 2],
      [6, 4],
      [6, 3],
      [2, 4],
    ])
      await p.mouse.click(...cell(...pair));
    await stop();
    const planted = await data();
    assert.equal(planted.p.filter((t) => t.type === "lily").length, 6);
    await brush("erase");
    await stroke([1, 1], [4, 1]);
    await stop();
    const erased = await data();
    assert.equal(erased.water.length, 44);
    assert.equal(erased.p.filter((t) => t.type === "bridge").length, 5);
    assert.equal(erased.p.filter((t) => t.type === "lily").length, 4);
    await click("Undo");
    assert.deepEqual(await data(), planted);
    await p.reload();
    await p.waitForSelector("#tiles button");
    assert.deepEqual(await data(), planted);
    await click("Toggle grid");
    for (let i = 0; i < 7; i++) await click("Zoom in");
    await p.mouse.move(1450, 140);
    await p.screenshot({
      path: "water-pond.png",
      clip: { x: 325, y: 116, width: 1270, height: 798 },
    });
    assert.deepEqual(errors, []);
    console.log("Lily placement, dependent erasure, undo and reload passed");
  } catch (e) {
    await p.screenshot({ path: "water-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();
