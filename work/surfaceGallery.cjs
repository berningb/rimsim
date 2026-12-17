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
      name: "Masons' Row",
      b: Array.from({ length: 9 }, (_, i) => ({
        id: "surface" + i,
        type: "cottage",
        x: ((i % 3) - 1) * 8,
        z: (Math.floor(i / 3) - 1) * 8,
        w: 6,
        d: 6,
        r: 0,
        floors: 1,
        roofTexture: i + 1,
        floorTexture: i + 10,
        smoke: "Off",
      })),
      p: [],
      mods: {},
      offsets: {},
    };
    await page.addInitScript(
      (t) => localStorage.setItem("hearth.map.v1", JSON.stringify(t)),
      town,
    );
    await page.goto(pathToFileURL(resolve("../outputs/Hearth.html")).href);
    await page.waitForSelector("#tiles button", { timeout: 12000 });
    await page.getByLabel("Visible floor").selectOption("6");
    await page.mouse.move(700, 500);
    await page.mouse.down({ button: "middle" });
    await page.mouse.move(756, 559, { steps: 3 });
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
        clip: { x: 1400 - width / 2, y: 575 - height / 2, width, height },
      });
    }
    await snap("-roofs", 1024, 910);
    await page.evaluate(() => {
      const select = document.querySelector('[aria-label="Visible floor"]');
      select.value = "0";
      select.dispatchEvent(new Event("change"));
    });
    await page.mouse.move(700, 500);
    await page.mouse.down({ button: "middle" });
    await page.mouse.move(708, 563);
    await page.mouse.up({ button: "middle" });
    await page.waitForTimeout(300);
    await snap("-floors", 1024, 970);
    assert.deepEqual(errors, []);
    console.log("All 18 finishes rendered.");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
