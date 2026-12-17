const { chromium } = require("playwright"),
  { resolve } = require("path"),
  { pathToFileURL } = require("url"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 2800, height: 1150 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const town = {
      name: "Millpond",
      b: [],
      p: [],
      water: [],
      heights: {},
      mods: {},
      offsets: {},
    };
    for (let x = -9; x < 9; x++)
      for (let z = -6; z < 6; z++) {
        const d = Math.hypot((x + 0.5) / 9, (z + 0.5) / 6);
        if (d > 1) continue;
        town.water.push({ x: x + 0.5, z: z + 0.5 });
        const depth = Math.round(
          12 * Math.max(0, 0.88 - d) * Math.max(0.2, 1 + x / 6),
        );
        if (depth) town.heights[x + "," + z] = -Math.min(12, depth);
      }
    for (const [i, [x, z]] of [
      [-5, 2],
      [-4, 2.5],
      [4, -3],
      [5, -3],
      [5, -2],
      [1, 4],
    ].entries())
      town.p.push({
        type: "lily",
        id: "l" + i,
        x: x + 0.5,
        z: Math.floor(z) + 0.5,
        r: i % 4,
      });
    town.p.push({
      id: "bridge",
      type: "bridge",
      x: -2.5,
      z: 0,
      r: 0,
      spanZ: 12,
      spanX: 1,
    });
    await page.addInitScript(
      (t) => localStorage.setItem("hearth.map.v1", JSON.stringify(t)),
      town,
    );
    await page.goto(pathToFileURL(resolve("../outputs/Hearth.html")).href);
    await page.waitForSelector("#tiles button", { timeout: 12000 });
    await page.getByLabel("Visible floor").selectOption("6");
    await page.mouse.move(700, 500);
    await page.mouse.down({ button: "middle" });
    await page.mouse.move(730, 536, { steps: 3 });
    await page.mouse.up({ button: "middle" });
    await page.addStyleTag({
      content:
        "body > :not(canvas) { visibility:hidden!important; } section {display:none!important}",
    });
    await page.evaluate(() => {
      document.querySelector("section").hidden = true;
      window.dispatchEvent(new Event("resize"));
    });
    await page.waitForTimeout(250);
    const prefix = process.argv[2] || "surfaces";
    async function snap(name, width, height) {
      await page.screenshot({
        path: prefix + name + ".png",
        clip: { x: 1400 - width / 2, y: 677 - height / 2, width, height },
      });
    }
    await page.evaluate(() => {
      for (let i = 0; i < 3; i++)
        document.querySelector('[title="Zoom in"]').click();
    });
    await page.mouse.move(2500, 100);
    await page.waitForTimeout(400);
    await snap("-pond", 1260, 900);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
