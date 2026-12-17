const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const seed = {
  name: "Fixed ladder",
  b: [{ id: "a", type: "tower", x: 0, z: 0, w: 4, d: 4, r: 0, floors: 3 }],
  p: [
    { id: "plant", type: "plant", parent: "a", f: 0, x: 1.25, z: 1.25, r: 0 },
  ],
  mods: {},
  offsets: {},
};
const viewport = { width: 1672, height: 1044 },
  scale = 36;
const point = (x, z) => [970 + x * scale, 522 + z * scale];
const clip = { x: 898, y: 450, width: 144, height: 144 };
(async () => {
  const { access } = await import("./access.js");
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
    const { keyboard, mouse } = page,
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(4000);
    await page.addInitScript(
      (seed) => localStorage.setItem("hearth.map.v1", JSON.stringify(seed)),
      seed,
    );
    await page.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await page.waitForSelector("#tiles button");
    await keyboard.press("t");
    await page.waitForTimeout(450);
    const source = access(seed.b[0], 0);
    await mouse.click(...point(source.x, source.z - 0.3));
    assert.match(await page.locator("#selection").innerText(), /ladder/i);

    const shot = async () => {
      await page.waitForTimeout(280);
      return (
        await page.screenshot({ clip, style: "#dots{visibility:hidden}" })
      ).toString("base64");
    };
    await mouse.move(...point(6, 6));
    const first = await shot();
    for (let n = 1; n <= 4; n++) {
      await mouse.move(...point(1.25, 1.25));
      await keyboard.press("r");
      await mouse.move(...point(6, 6));
      const image = await shot();
      const map = await page.evaluate(() =>
        JSON.parse(localStorage.getItem("hearth.map.v1")),
      );
      assert.deepEqual(map.p, seed.p);
      const b = map.b[0];
      assert.equal(b.r, 0);
      for (let f = 0; f < 2; f++) {
        const ladder = access(b, f);
        assert.equal(ladder.r, n % 4);
        assert.ok(
          Math.hypot(ladder.x - source.x, ladder.z - source.z) < 1e-6,
          "shaft moved " + JSON.stringify(b.flights),
        );
      }
      const counts = await page.evaluate(
        async ({ first, image, cx, cy, scale }) => {
          const pixels = async (base64) => {
            const img = new Image();
            img.src = "data:image/png;base64," + base64;
            await img.decode();
            const c = new OffscreenCanvas(img.width, img.height).getContext(
              "2d",
            );
            c.drawImage(img, 0, 0);
            return c.getImageData(0, 0, img.width, img.height).data;
          };
          const a = await pixels(first),
            b = await pixels(image);
          let inside = 0,
            outside = 0;
          for (let i = 0; i < a.length; i += 4) {
            if (
              Math.max(...[0, 1, 2].map((k) => Math.abs(a[i + k] - b[i + k]))) <
              30
            )
              continue;
            const x = (i / 4) % 144,
              y = Math.floor(i / 4 / 144);
            if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) < scale * 0.78)
              inside++;
            else outside++;
          }
          return { inside, outside };
        },
        {
          first,
          image,
          cx: (source.x + 2) * scale,
          cy: (source.z + 2) * scale,
          scale,
        },
      );
      console.log("Turn", n, counts);
      assert.ok(
        counts.outside < 25,
        "Floor or decor changed outside the ladder",
      );
      if (n % 2) assert.ok(counts.inside > 10, "Ladder should visibly turn");
      if (n === 4) assert.ok(counts.inside < 10);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
