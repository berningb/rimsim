const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

const viewport = { width: 1672, height: 1044 };
const clip = { x: 730, y: 110, width: 480, height: 610 };
const seed = {
  name: "Tower foundation",
  mods: {},
  offsets: {},
  b: [{ id: "tower", type: "tower", x: 0, z: 0, r: 0, w: 6, d: 6, floors: 2 }],
  p: [
    { id: "crate", type: "crate", parent: "tower", f: 1, x: 1.5, z: 1.5, r: 0 },
  ],
};
function project(x, z, y) {
  return [
    970 + 36 * (x * Math.cos(0.61) - z * Math.sin(0.61)),
    522 +
      36 *
        ((x * Math.sin(0.61) + z * Math.cos(0.61)) * Math.sin(0.64) +
          (2.4 - y) * Math.cos(0.64)),
  ];
}

// Compare vertical image displacement independently on the two visible faces.
async function checkLift(page, before, after, points) {
  const regions = points.map(([x, z, y, r]) => {
    const [u, v] = project(x, z, y);
    return [Math.round(u - clip.x), Math.round(v - clip.y), r];
  });
  const offsets = await page.evaluate(
    async ({ images, regions }) => {
      const [a, b] = await Promise.all(
        images.map(async (src) => {
          const img = new Image();
          img.src = src;
          await img.decode();
          const canvas = document.createElement("canvas");
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0);
          return ctx.getImageData(0, 0, img.width, img.height);
        }),
      );
      return regions.map(([x, y, r]) => {
        let best = Infinity,
          shift = 0;
        for (let dy = 0; dy <= 40; dy++) {
          let total = 0;
          for (let j = y - r; j <= y + r; j++)
            for (let i = x - r; i <= x + r; i++) {
              const k = (j * a.width + i) * 4;
              for (let c = 0; c < 3; c++)
                total += Math.abs(
                  a.data[k + c] - b.data[k + c - dy * 4 * a.width],
                );
            }
          if (total < best) {
            best = total;
            shift = dy;
          }
        }
        return shift;
      });
    },
    { images: [before, after], regions },
  );
  console.log("Measured lift in pixels", offsets);
  for (const dy of offsets)
    assert(
      Math.abs(dy - 36 * Math.cos(0.64)) < 2,
      "Expected a one metre vertical lift",
    );
}

(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
    const { mouse, keyboard } = page,
      errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    page.setDefaultTimeout(4500);
    await page.addInitScript((m) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(m));
    }, seed);
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    const ready = () => page.waitForSelector("#terrainBtn");
    const click = (title) => page.getByTitle(title, { exact: true }).click();
    const map = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    const level = (value) =>
      page.locator("#layers select").selectOption(String(value));
    async function shot(name) {
      await mouse.move(480, 640);
      const png = await page.screenshot({
        clip,
        path: name && resolve(__dirname, name + ".png"),
      });
      return "data:image/png;base64," + png.toString("base64");
    }
    await ready();
    await level(1);
    const interior = await shot();
    await level(6);
    const initial = await shot();
    await keyboard.press("t");
    await click("Terrain");
    await page.locator("#terrainSize").press("Home");
    await page.locator("#terrainStep").press("End");
    await mouse.click(970 - 1.5 * 36, 522 - 1.5 * 36);
    const raised = await map();
    assert.deepEqual(raised.heights, { "-2,-2": 4 });
    assert.deepEqual(raised.p, seed.p);
    await click("Close terrain");
    await keyboard.press("t");
    const foundation = await shot("terrain-foundation");
    await checkLift(page, initial, foundation, [
      [0, 3, 1.5, 28],
      [3, 0, 4.6, 36],
    ]);
    await click("Undo");
    assert.deepEqual(await map(), seed);
    await click("Redo");
    assert.deepEqual(await map(), raised);
    await page.reload();
    await ready();
    assert.deepEqual(await map(), raised);
    await level(6);
    await checkLift(page, initial, await shot(), [
      [0, 3, 1.5, 28],
      [3, 0, 4.6, 36],
    ]);
    await mouse.dblclick(...project(0, 3, 5.65));
    assert.match(await page.locator("#selection").innerText(), /Watchtower/);
    assert.equal(
      await page
        .locator('#floorNumbers [aria-pressed="true"]')
        .getAttribute("data-floor"),
      "1",
    );
    await keyboard.press("Escape");
    await level(1);
    await checkLift(page, interior, await shot("terrain-upper-floor"), [
      [1.5, 1.5, 3.8, 15],
    ]);
    await mouse.click(...project(1.5, 1.5, 4.8));
    assert.match(await page.locator("#selection").innerText(), /Crate/);
    assert.deepEqual(errors, []);
    console.log(
      "Partial tower foundation, upper-floor selection, attached crate, undo, redo and reload passed.",
    );
  } finally {
    await browser.close();
  }
})();
