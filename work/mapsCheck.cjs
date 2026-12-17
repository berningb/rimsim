const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({
      viewport: { width: 1350, height: 890 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(9000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e.message);
      errors.push(e);
    });
    p.on("console", (m) => {
      if (m.type() === "error") {
        console.log(m.text().slice(-400));
        errors.push(m);
      }
    });
    const click = (t) => p.getByTitle(t, { exact: true }).click();
    const state = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    await p.waitForSelector("#tiles button");
    for (const t of ["Buildings", "Props", "Water", "Creatures"]) {
      await click(t);
      await p.waitForTimeout(100);
      await p.screenshot({
        path: "check" + t + ".png",
        clip: { x: 20, y: 250, width: 264, height: 320 },
      });
    }
    await click("Maps");
    await p.fill("#townName", "Birch Hill");
    await p.click("#saveTown");
    const old = await state();
    assert.equal(old.name, "Birch Hill");
    for (const type of ["Plains", "Highlands", "River", "Beach"]) {
      await p.locator("#biomes button", { hasText: type }).click();
      const first = await p.textContent("#census");
      await p.click("#roll");
      assert.notEqual(first, await p.textContent("#census"));
      assert.deepEqual(old, await state());
    }
    await p.fill("#newName", "Sandbar");
    await p.screenshot({ path: "atlas.png" });
    await p.click("#play");
    let town = await state();
    assert.equal(town.name, "Sandbar");
    assert.equal(town.size, 140);
    await click("Map overview");
    await p.waitForTimeout(250);
    await p.screenshot({ path: "overview.png" });
    await click("Reset view");
    assert.ok(town.sand.length && town.creatures.length);
    await click("Buildings");
    await p.waitForTimeout(300);
    await p.screenshot({ path: "beachTown.png" });
    await p.reload();
    await p.waitForSelector("#tiles button");
    await click("Maps");
    await p.click('#slots button[title="Birch Hill"]');
    await p.click("#play");
    assert.deepEqual((await state()).creatures, old.creatures);
    assert.equal((await state()).b.length, old.b.length);
    await click("Maps");
    await p.click('#slots button[title="Sandbar"]');
    await p.click("#play");
    assert.deepEqual((await state()).creatures, town.creatures);
    await click("Creatures");
    await click("Hawk");
    await p.mouse.click(810, 490);
    assert.equal((await state()).creatures.at(-1).type, "hawk");
    await p.locator('button[title^="Find Hawk"]').first().click();
    await p.waitForTimeout(300);
    await p.screenshot({ path: "hawkShot.png" });
    assert.equal(errors.length, 0);
    console.log("PASS maps, all tabs, rerolls, saved creatures, reload, hawk");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
