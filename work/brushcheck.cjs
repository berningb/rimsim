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
  try {
    await page.addInitScript((s) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(s));
    }, seed);
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button");
    const house = () => mouse.click(...project(...wall));
    await house();
    for (const name of ["Timber", "Stone", "Clay", "Plaster"]) {
      await keyboard.press("y");
      assert.equal((await data()).b[0].wallTexture, name);
      await mouse.move(1400, 700);
      await page.screenshot({
        path: "material" + name + ".png",
        clip: { x: 802, y: 336, width: 340, height: 348 },
      });
    }
    await keyboard.press("p");
    const sw = page.locator("#paintUI [data-color]").nth(3);
    await sw.click();
    const c = parseInt((await sw.getAttribute("data-color")).slice(1), 16);
    await house();
    assert.equal((await data()).b[0].wallColor, c);
    await page.click("#paintUI [data-target=roof]");
    await mouse.click(...project(...roof));
    assert.equal((await data()).b[0].roofColor, c);
    await page.click("#paintUI [data-target=props]");
    await mouse.click(...project(7.5, 3.5, 0.45));
    assert.equal((await data()).p[0].paintColor, c);
    await page.click("#paintRestore");
    await mouse.click(...project(7.5, 3.5, 0.45));
    assert.equal((await data()).p[0].paintColor, undefined);
    await keyboard.press("Escape");
    await keyboard.press("Control+z");
    assert.equal((await data()).p[0].paintColor, c);
    await page.reload();
    await page.waitForSelector("#tiles button");
    assert.equal((await data()).b[0].wallColor, c);
    assert.deepEqual(errors, []);
    console.log(
      "Texture cycle, walls, roof, props, restore, undo, reload passed",
    );
  } finally {
    await browser.close();
  }
})();
