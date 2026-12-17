const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const label = process.argv[2] === "before" ? "before" : "after";
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await browser.newPage({
    viewport: { width: 1360, height: 820 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const mouse = p.mouse;
  const settle = () =>
    p.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        ),
    );
  const screen = async (key) => {
    await settle();
    const image = await p.screenshot({
      path: "orbit-" + label + "-" + key + ".png",
    });
    return await p.evaluate(async (data) => {
      const bitmap = await createImageBitmap(
        await (await fetch("data:image/png;base64," + data)).blob(),
      );
      const c = document.createElement("canvas");
      c.width = bitmap.width;
      c.height = bitmap.height;
      const a = c.getContext("2d");
      a.drawImage(bitmap, 0, 0);
      const values = [0.015, 0.15, 0.32, 0.55, 0.72, 0.86, 0.98].map((f) => {
        const row = a.getImageData(
          Math.floor(c.width * 0.35),
          Math.floor(c.height * f),
          Math.floor(c.width * 0.3),
          1,
        ).data;
        const green = Array.from(
          { length: row.length / 4 },
          (_, i) => row[i * 4 + 1],
        );
        return {
          y: f,
          range: Math.max(...green) - Math.min(...green),
          colors: new Set(green).size,
        };
      });
      return values;
    }, image.toString("base64"));
  };
  try {
    await p.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await p.waitForSelector("#tiles button");
    await mouse.move(814, 410);
    for (let i = 0; i < 9; i++) await mouse.wheel(0, 130);
    await settle();
    console.log("Zoom", await p.locator("#zoom").innerText());
    await mouse.down({ button: "middle" });
    await mouse.move(814, 310, { steps: 3 });
    await mouse.up({ button: "middle" });
    const low = await screen("low");
    console.log("Low pitch, row variation:", low);
    const turns = 24;
    await mouse.down({ button: "middle" });
    await p.evaluate(() => {
      window.orbitFrames = [];
      window.recordOrbit = true;
      function sample(t) {
        if (!window.recordOrbit) return;
        window.orbitFrames.push(t);
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    const start = performance.now();
    await mouse.move(1160, 310, { steps: turns / 2 });
    await mouse.move(814, 310, { steps: turns / 2 });
    await mouse.up({ button: "middle" });
    await settle();
    const elapsed = Math.round(performance.now() - start);
    const frames = await p.evaluate(() => {
      window.recordOrbit = false;
      return window.orbitFrames.length;
    });
    console.log({
      label,
      turns,
      elapsed,
      frames,
      msPerMove: Math.round(elapsed / turns),
    });
    await mouse.down({ button: "middle" });
    await mouse.move(995, 308, { steps: 2 });
    await mouse.up({ button: "middle" });
    const rotated = await screen("rotated");
    console.log("Rotated, row variation:", rotated);
    assert.deepEqual(errors, []);
    if (label === "after")
      for (const view of [low, rotated])
        for (const row of view.filter((v) => v.y < 0.06 || v.y > 0.85))
          assert.ok(row.colors > 1, "Terrain missing at " + row.y);
  } finally {
    await browser.close();
  }
})();
