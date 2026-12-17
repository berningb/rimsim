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
      b: [
        "Plaster",
        "Timber",
        "Stone",
        "Clay",
        "Tudor",
        "Log Cabin",
        "Castle Ashlar",
        "Herringbone",
        "Painted Frieze",
        "Board and Batten",
        "River Rock",
        "Diamond Bond",
      ].map((wallTexture, i) => ({
        id: "demo" + i,
        type: "cottage",
        x: -12 + 8 * (i % 4),
        z: (Math.floor(i / 4) - 1) * 10,
        w: 6,
        d: 4,
        r: 0,
        floors: 1,
        ...(i ? { wallTexture } : {}),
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
    await page.mouse.move(765, 517, { steps: 3 });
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
    const prefix = process.argv[2] || "wallpaper";
    async function snap(name, width, height) {
      await page.screenshot({
        path: prefix + name + ".png",
        clip: { x: 1400 - width / 2, y: 575 - height / 2, width, height },
      });
    }
    await snap("", 1310, 935);
    assert.deepEqual(errors, []);
    console.log("All 12 finishes rendered.");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
