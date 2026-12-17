const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

const seed = {
  name: "Pinebank",
  b: [
    { id: "house", type: "cottage", x: 0, z: 0, w: 6, d: 6, r: 0, floors: 1 },
  ],
  p: [{ id: "green", type: "bush", auto: false, f: 0, x: 7.5, z: 3.5, r: 1 }],
  mods: {},
  offsets: {},
};
const viewport = { width: 1672, height: 1044 };
function project(x, z, y = 0) {
  const cos = Math.cos(0.61),
    sin = Math.sin(0.61),
    s = Math.min((viewport.width - 268) / 39, viewport.height / 29);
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
  const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const data = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
  const { mouse, keyboard } = page;
  const title = (t) => page.getByTitle(t, { exact: true }).click();

  const wall = [-1.25, 3, 0.53];
  const roof = [0, 1.6, 4.75];
  const failures = [];
  async function check(label, from, kind, dx, dz, select = false) {
    await page.reload();
    await page.waitForSelector("#tiles button");
    try {
      if (select) {
        await mouse.click(...project(...wall));
        await page.locator("#floorUI").waitFor({ state: "visible" });
      }
      const [x, z, y] = from;
      await mouse.move(...project(x, z, y));
      await page.waitForTimeout(220);
      const hover = await page.locator("#view").getAttribute("data-hover");
      console.log(label, project(x, z, y), hover);
      assert.equal(hover, kind === "b" ? "building" : "prop");
      if (label === "wall") {
        assert.equal(await page.locator("#hoverOutline polygon").count(), 0);
        await keyboard.down("Alt");
        await page.locator("#edgeUI [data-span]").waitFor({ state: "visible" });
        const face = page.locator("#edgeUI [data-span]");
        const one = await face.boundingBox();
        assert.ok(one.height > 75);
        assert.match(await page.locator("#edgeUI span").innerText(), /1 m/);
        await keyboard.down("Shift");
        assert.match(await page.locator("#edgeUI span").innerText(), /6 m/);
        assert.ok((await face.boundingBox()).width > one.width * 5);
        await keyboard.up("Shift");
        assert.match(await page.locator("#edgeUI span").innerText(), /1 m/);
        await keyboard.up("Alt");
        assert.equal(await page.locator("#edgeUI").isVisible(), false);
      }
      if (label === "bush") {
        assert.equal(await page.locator("#hoverOutline polygon").count(), 1);
      }
      await mouse.down();
      await mouse.move(...project(x + dx, z + dz, y), { steps: 8 });
      await mouse.up();
      const after = await data();
      const expected = structuredClone(seed);
      expected[kind][0].x += dx;
      expected[kind][0].z += dz;
      assert.deepEqual(after, expected);
      await title("Undo");
      assert.deepEqual(await data(), seed);
      console.log(label, "plain drag, exact displacement and undo passed");
    } catch (e) {
      await mouse.up();
      await page.screenshot({ path: "plainmove-" + label + ".png" });
      failures.push(label);
      console.error(label, e.message);
    }
  }
  try {
    await page.addInitScript(
      (s) => localStorage.setItem("hearth.map.v1", JSON.stringify(s)),
      seed,
    );
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await check("wall", wall, "b", -4, 2);
    await check("selected-roof", roof, "b", 2, -3, true);
    await check("bush", [7.5, 3.5, 0.45], "p", 2, 1);
    assert.deepEqual(errors, []);
    assert.deepEqual(failures, []);
  } finally {
    await browser.close();
  }
})();
