const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  { resolve } = require("path"),
  { pathToFileURL } = require("url");
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({
      viewport: { width: 1360, height: 850 },
      reducedMotion: "no-preference",
    });
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error" && errors.length < 3) {
        console.error(m.text().slice(-600));
        errors.push(m.text());
      }
    });
    const town = {
      name: "Millbrook",
      b: [
        {
          id: "h",
          type: "cottage",
          x: -4,
          z: -1.5,
          w: 6,
          d: 5,
          r: 0,
          floors: 1,
          roofTexture: 4,
        },
        { id: "i", type: "inn", x: 2, z: -6, w: 6, d: 4, r: 0, floors: 2 },
      ],
      p: [],
      mods: {},
      offsets: {},
      water: [],
      heights: {},
    };
    for (let x = -5; x <= 7; x++)
      for (let z = 0; z < 9; z++) {
        let d = Math.hypot((x - 1.5) / 6.4, (z - 4.5) / 4.2);
        if (d < 1) {
          town.water.push({ x: x + 0.5, z: z + 0.5 });
          town.heights[x + "," + z] = -Math.round(7 * (1 - d));
        }
      }
    for (const [i, [x, z]] of [
      [-8, -4],
      [-9, -3],
      [-8, 0],
      [-9, 3],
      [6, -2],
      [7, -1],
      [8, 2],
      [9, 3],
      [-6, 4],
    ].entries())
      town.p.push({
        type: i % 2 ? "tree" : "pine",
        id: "t" + i,
        x: x + 0.5,
        z: z + 0.5,
        r: 0,
      });
    for (let x = -7; x < 1; x++)
      town.p.push({ type: "path", x: x + 0.5, z: 1.5, r: 0, id: "path" + x });
    await p.addInitScript(
      (t) => localStorage.setItem("hearth.map.v1", JSON.stringify(t)),
      town,
    );
    await p.goto(pathToFileURL(resolve("../outputs/Hearth.html")).href);
    await p.waitForSelector("#tiles button");
    await p.getByLabel("Visible floor").selectOption("6");
    for (let i = 0; i < 3; i++)
      await p.getByTitle("Zoom in", { exact: true }).click();
    await p.locator("#weatherBtn").click();

    const pick = (name) =>
      p.locator("#weatherPanel").getByTitle(name, { exact: true }).click();
    await pick("Downpour");
    await p.waitForTimeout(3000);
    await p.locator("#weatherBtn").click();
    await p.screenshot({ path: "rain-scene.png" });
    await p.mouse.move(818, 619);
    for (let i = 0; i < 6; i++) await p.mouse.wheel(0, -120);
    await p.waitForTimeout(850);
    await p.screenshot({
      path: "rain-pond.png",
      clip: { x: 415, y: 310, width: 730, height: 425 },
    });
    assert.equal(errors.length, 0);
    console.log("Downpour and water shader passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
