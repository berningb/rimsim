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
    for (const label of ["Windy", "Downpour", "Snow", "Blizzard", "Clear"]) {
      const btn = p.locator("#weatherPanel").getByTitle(label, { exact: true });
      await btn.click();
      await p.waitForTimeout(490);
      assert.equal(await btn.getAttribute("aria-pressed"), "true");
      if (label !== "Clear") {
        const overlay = p.locator("#weatherFX");
        const prev = await overlay.evaluate((c) => c.toDataURL());
        await p.waitForTimeout(320);
        assert.ok(await overlay.evaluate((c, x) => x !== c.toDataURL(), prev));
      }
      await p.screenshot({ path: "weather-" + label + ".png", timeout: 12000 });
      console.log(label);
    }
    const pond = () =>
      p.screenshot({ clip: { x: 690, y: 579, width: 146, height: 78 } });
    const first = await pond();
    await p.waitForTimeout(620);
    assert.ok(!first.equals(await pond()), "Ripples animate on clear water");
    await p.locator("#weatherMotion").uncheck();
    const still = await pond();
    await p.waitForTimeout(540);
    assert.ok(still.equals(await pond()), "Motion off freezes water");
    await p.getByLabel("Rain intensity").fill("45");
    const temp = p.getByLabel("Temperature"),
      report = p.locator("#precipitation");
    assert.match(await report.innerText(), /^Rain ·/);
    await temp.fill("0");
    assert.match(await report.innerText(), /Rain and snow/);
    await temp.fill("-7");
    assert.match(await report.innerText(), /^Snow ·/);
    assert.equal(await p.getByLabel("Rain intensity").inputValue(), "45");
    const flakes = () =>
      p.locator("#weatherFX").evaluate(
        (c) =>
          c
            .getContext("2d")
            .getImageData(0, 0, c.width, c.height)
            .data.filter((x, i) => i % 4 === 3 && x > 0).length,
      );
    const light = await flakes();
    await p.getByLabel("Rain intensity").fill("95");
    assert.ok(light > 0 && (await flakes()) > light);
    await p.locator("#weatherPanel").screenshot({ path: "Temperature.png" });
    await p.reload();
    await p.waitForSelector("#tiles button");
    assert.equal(await p.getByLabel("Temperature").inputValue(), "-7");
    assert.equal(await p.locator("#weatherMotion").isChecked(), false);
    console.log("Water animation, still mode, intensity and reload passed");

    await p.locator("#weatherBtn").click();
    assert.equal(errors.length, 0);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
