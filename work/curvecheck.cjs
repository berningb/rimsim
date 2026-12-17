const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1672, height: 1044 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      localStorage.setItem(
        "hearth.map.v1",
        JSON.stringify({
          name: "Corner test",
          b: [
            {
              id: "house",
              type: "cottage",
              x: -3,
              z: -3,
              w: 6,
              d: 6,
              r: 0,
              floors: 1,
            },
          ],
          p: [],
          offsets: {},
          mods: {},
        }),
      );
    });
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button");
    await page.locator("#layers select").selectOption("0");
    const zoom = page.getByTitle("Zoom in", { exact: true });
    for (let i = 0; i < 8; ++i) await zoom.click();
    // Front cutaway corner at world (0,0), halfway up the low wall.
    const x = 970,
      y = Math.round(522 + 36 * 1.16 ** 8 * (2.4 - 0.47) * Math.cos(0.64));
    await page.mouse.click(x, y);
    await page.mouse.move(1450, 350);
    const images = [];
    for (const [index, shape] of [
      "square",
      "round",
      "chamfer",
      "square",
    ].entries()) {
      if (index) await page.keyboard.press("y");
      const label = await page.locator("#selection").innerText();
      const house = await page.evaluate(
        () => JSON.parse(localStorage.getItem("hearth.map.v1")).b[0],
      );
      const path = resolve(__dirname, "curve-" + index + "-" + shape + ".png");
      images.push(
        await page.screenshot({
          path,
          clip: { x: x - 205, y: y - 185, width: 410, height: 290 },
          animations: "disabled",
          style: "#dots { visibility:hidden !important; }",
        }),
      );
      console.log(path, label.replaceAll("\n", " "), house.cornerStyles);
      assert.match(label, /corner/i);
      assert.match(label, new RegExp(shape, "i"));
      assert.equal(house.wallTexture, undefined);
    }
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [0, 2],
    ]) {
      assert.ok(
        !images[a].equals(images[b]),
        "Identical corner crops at steps " + a + " and " + b,
      );
    }
    assert.deepEqual(errors, []);
    console.log("Cutaway corner cycle passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
