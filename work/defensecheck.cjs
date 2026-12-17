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
      path: "defense-" + label + ".png",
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
    const line = await paint("stakes", -4, 0, 5);
    const xs = Array.from({ length: 9 }, (_, i) => i - 3.5);
    const positions = (state, type) =>
      state.p
        .filter((p) => p.type === type)
        .map((p) => [p.x, p.z])
        .sort((a, b) => a[0] - b[0]);
    assert.deepEqual(
      positions(line, "stakes"),
      xs.map((x) => [x, 0]),
    );
    await history(seed, line);
    const strong = await paint("braced", -2, 0, 3);
    assert.deepEqual(
      positions(strong, "braced"),
      xs.slice(2, 7).map((x) => [x, 0]),
    );
    assert.equal(strong.p.length, 9);
    await history(line, strong);
    const gate = await paint("fortgate", 0.5, 0);
    assert.deepEqual(positions(gate, "fortgate"), [[0.5, 0]]);
    assert.deepEqual(positions(gate, "braced"), [
      [-1.5, 0],
      [2.5, 0],
    ]);
    assert.equal(gate.p.length, 7);
    await history(strong, gate);
    const tower = await paint("forttower", 6.5, 0.5);
    const forts = (state) =>
      state.b.map(({ type, x, z, w, d, floors }) => [type, x, z, w, d, floors]);
    assert.deepEqual(forts(tower), [["forttower", 6.5, 0.5, 3, 3, 2]]);
    assert.deepEqual(tower.p, gate.p);
    await history(gate, tower);
    const keep = await paint("bastion", -5.5, 0.5);
    assert.deepEqual(forts(keep), [
      ...forts(tower),
      ["bastion", -5.5, 0.5, 3, 3, 2],
    ]);
    assert.deepEqual(keep.p, gate.p);
    await history(tower, keep);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.deepEqual(await data(), keep);
    await shot("reload");
    assert.deepEqual(errors, []);
    console.log(
      "Defense stroke, overwrite, gate replacement, tower placement, undo/redo and reload passed.",
    );
  } catch (e) {
    console.error(JSON.stringify(await data()));
    await page.screenshot({ path: "defense-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();
