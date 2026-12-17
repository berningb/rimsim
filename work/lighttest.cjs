const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1360, height: 820 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    await page.waitForSelector("#tiles button", { timeout: 6000 });
    const dusk = page.locator("#dusk");
    await dusk.click();
    await page.mouse.move(800, 400);
    await page.mouse.down({ button: "middle" });
    await page.mouse.move(585, 380, { steps: 6 });
    await page.mouse.up({ button: "middle" });
    await page.screenshot({ path: "night-town.png" });
    await dusk.click();
    for (const width of [1360, 1091, 960, 881, 800, 681, 390, 320]) {
      await page.setViewportSize({ width, height: 820 });
      const coords = await page.evaluate(() =>
        ["brand", "tools", "actions", "dusk"].map((id) => {
          const { left, right, top } = document
            .getElementById(id)
            .getBoundingClientRect();
          return [left, right, top];
        }),
      );
      const [a, b, c, d] = coords;
      if ((b[2] < 60 && (a[1] > b[0] || b[1] > c[0])) || d[1] > width)
        console.log("toolbar collision", width, coords);
    }
    assert.deepEqual(errors, []);
    console.log("Dusk and orbit OK");
  } finally {
    await browser.close();
  }
})();
