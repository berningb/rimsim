const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const seed = { name: "Alder", mods: {}, offsets: {}, b: [], p: [] };
const viewport = { width: 1650, height: 1060 };
function project(x, z, y = 0) {
  const s = Math.min((viewport.width - 268) / 39, viewport.height / 29);
  const cos = Math.cos(0.61),
    sin = Math.sin(0.61);
  return [
    Math.round(viewport.width / 2 + 134 + s * (x * cos - z * sin)),
    Math.round(
      viewport.height / 2 +
        s * ((x * sin + z * cos) * Math.sin(0.64) + (2.4 - y) * Math.cos(0.64)),
    ),
  ];
}
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await browser.newPage({ viewport, reducedMotion: "reduce" });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const data = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
  const click = (t) => p.getByTitle(t, { exact: true }).click();
  const { keyboard, mouse } = p;
  const brush = async (type, x1, x2, z) => {
    await p.locator('[data-t="' + type + '"]').click();
    await mouse.move(...project(x1, z));
    await mouse.down();
    // Skip cells between events, then backtrack over the same tiles.
    await mouse.move(...project(x2, z), { steps: 2 });
    await mouse.move(...project((x2 + x1) / 2, z));
    await mouse.move(...project(x2, z));
    await mouse.up();
    await keyboard.press("Escape");
    const result = await data();
    await mouse.click(...project(7.5, 4.5));
    assert.deepEqual(await data(), result, "Escape stops painting");
    return result;
  };
  const checkLine = (m, type, start, z, step, n) => {
    const tiles = m.p.filter((t) => t.type === type).sort((a, b) => a.x - b.x);
    assert.deepEqual(
      tiles.map((t) => [t.x, t.z]),
      Array.from({ length: n }, (_, i) => [start + i * step, z]),
      type + " brush spacing",
    );
    assert.equal(new Set(tiles.map((t) => t.id)).size, n);
  };
  const checkHistory = async (before, after) => {
    await click("Undo");
    assert.deepEqual(await data(), before);
    await click("Redo");
    assert.deepEqual(await data(), after);
  };
  try {
    await p.addInitScript((value) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(value));
    }, seed);
    await p.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await click("Props");
    const paved = await brush("path", -4, 4, -2);
    checkLine(paved, "path", -4, -2, 2, 5);
    await checkHistory(seed, paved);
    const planted = await brush("bush", -4.5, 4.5, 2.5);
    checkLine(planted, "bush", -4.5, 2.5, 1, 10);
    checkLine(planted, "path", -4, -2, 2, 5);
    await checkHistory(paved, planted);
    console.log(
      "Path and bush painting passed, including sparse events, backtracking, Esc and single-step undo/redo.",
    );
    await mouse.click(...project(0.5, 2.5, 0.42));
    assert.match(await p.locator("#selection").innerText(), /Bush/i);
    const name = p.locator("#name");
    await name.focus();
    await keyboard.press("End");
    await keyboard.press("x");
    assert.equal(await name.inputValue(), "Alderx");
    await name.blur();
    const renamed = await data();
    assert.deepEqual(
      renamed.p,
      planted.p,
      "Typing x in map name must preserve the selection",
    );
    assert.equal(renamed.name, "Alderx");
    await mouse.move(...project(8, 4));
    await keyboard.press("x");
    const removed = await data();
    assert.deepEqual(
      removed.p,
      planted.p.filter(
        (t) => !(t.type === "bush" && t.x === 0.5 && t.z === 2.5),
      ),
    );
    await checkHistory(renamed, removed);
    await p.reload();
    await p.waitForSelector("#tiles button");
    assert.deepEqual(await data(), removed);
    assert.deepEqual(errors, []);
    console.log("Name field safety, X deletion, undo/redo and reload passed.");
  } catch (e) {
    await p.screenshot({ path: "paint-error.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();
