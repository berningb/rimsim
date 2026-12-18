const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 890 } });
    p.setDefaultTimeout(5000);
    let errors = [];
    p.on("pageerror", (e) => {
      if (!errors.length) console.log(e.stack);
      errors.push(e);
    });
    await p.addInitScript(() => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem(
          "hearth.map.v1",
          JSON.stringify({
            name: "Forest",
            b: [],
            p: [{ id: "tree", type: "pine", x: -0.5, z: 0.5, r: 0 }],
            mods: {},
            offsets: {},
            npcs: [
              {
                id: "worker",
                type: "villager",
                x: 0.75,
                z: 0.5,
                stay: true,
                r: 0,
              },
            ],
          }),
        );
    });
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    const data = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    const click = (t) => p.getByTitle(t, { exact: true }).click();
    await click("Items");
    await click("Place Bow");
    await p.mouse.click(883, 527);
    console.log("placed", (await data()).drops);
    assert.equal((await data()).drops?.length, 1);
    await p.screenshot({ path: "placed.png" });
    await p.keyboard.press("Escape");
    await click("NPC");
    await p.locator("#creatureList button").first().click();
    await p.keyboard.press("Tab");
    await p.waitForSelector('[data-do="equip:bow"]');
    assert.equal(await p.locator('[data-do="equip:bow"]').isDisabled(), true);
    await p.keyboard.press("Tab");
    await click("Control villager");
    await p.waitForTimeout(400);
    console.log(await p.locator("#useLabel").textContent());
    await p.keyboard.press("e");
    await p.waitForTimeout(400);
    assert.equal((await data()).drops.length, 0);
    await p.keyboard.press("Tab");
    await p.locator('[data-do="equip:bow"]').click();
    assert.equal((await data()).npcs[0].sim.inventory.axe, 1);
    await p.keyboard.press("Tab");
    await p.waitForTimeout(350);
    console.log("prompt", await p.locator("#useLabel").textContent());
    await p.keyboard.press("e");
    await p.waitForTimeout(750);
    await p.screenshot({
      path: "chop-test.png",
      clip: { x: 465, y: 200, width: 520, height: 450 },
    });
    await p.waitForTimeout(2900);
    const m = await data();
    console.log(m.npcs[0].sim.inventory, m.p.length);
    assert.equal(m.npcs[0].sim.inventory.wood, 4);
    assert.equal(m.p.length, 0);
    assert.equal(m.npcs[0].sim.inventory.bow, 1);
    assert.equal(errors.length, 0);
  } finally {
    await b.close();
  }
})();
