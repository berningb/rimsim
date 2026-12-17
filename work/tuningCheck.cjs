const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({
      viewport: { width: 1350, height: 890 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e);
    });
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    const click = (t) => p.getByTitle(t, { exact: true }).click(),
      state = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    const change = (key, v) =>
      p.locator("#tune-" + key).evaluate((el, v) => {
        el.value = v;
        el.dispatchEvent(new Event("input"));
        el.dispatchEvent(new Event("change"));
      }, v);
    await p.waitForSelector("#tiles button");
    await click("Maps");
    await p.locator("#biomes button", { hasText: "River" }).click();
    const seed = async () =>
      (await p.textContent("#census")).match(/Seed \d+/)[0];
    const first = await seed();
    for (const [key, v] of Object.entries({
      size: 112,
      trees: 145,
      rocks: 75,
      hills: 135,
      water: 150,
      animals: 18,
    }))
      await change(key, v);
    assert.equal(first, await seed());
    await p.click("#roll");
    assert.notEqual(first, await seed());
    await p.screenshot({ path: "tuning.png" });
    await p.click("#defaults");
    assert.equal(await p.inputValue("#tune-size"), "140");
    for (const key of ["trees", "rocks", "hills", "water"])
      await change(key, 0);
    await change("size", 200);
    await change("animals", 24);
    await p.click("#play");
    let m = await state();
    assert.equal(m.size, 200);
    assert.equal(m.p.length, 0);
    assert.equal(m.water.length, 0);
    assert.equal(Object.keys(m.heights).length, 0);
    assert.equal(m.creatures.length, 24);
    await click("NPC");
    await click("Villager");
    await p.mouse.click(810, 505);
    m = await state();
    assert.equal(m.npcs.length, 1);
    await click("Find Villager 1");
    await p.mouse.move(330, 125);
    await p.waitForTimeout(1700);
    await p.screenshot({ path: "villager.png" });
    await p.reload();
    await click("NPC");
    await click("Remove Villager 1");
    assert.equal((await state()).npcs.length, 0);
    await click("Undo");
    assert.deepEqual((await state()).npcs, m.npcs);
    assert.equal(errors.length, 0);
    console.log(
      "PASS slider tuning, seed, reroll, reset, zero amounts, 24 animals, NPC placement, reload, deletion and undo",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
