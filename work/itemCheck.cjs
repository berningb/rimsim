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
    await p.waitForSelector("#characterSheet .cs-held");
    assert.equal(
      await p.locator("#characterSheet .cs-pack [data-key=bow]").count(),
      0,
    );
    const sheet = p.locator("#characterSheet");
    const drag = async (from, to) => {
      const source = sheet.locator(from);
      const a = await source.boundingBox();
      const b = to
        ? await sheet.locator(to).first().boundingBox()
        : { x: 18, y: 415, width: 0, height: 0 };
      await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
      await p.mouse.down();
      await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
      await p.mouse.up();
    };
    await sheet.screenshot({ path: "sheet-test.png" });
    await drag(".cs-held", ".cs-pack [data-index='3']");
    assert.equal((await data()).npcs[0].sim.slots[3], "axe");
    assert.equal((await data()).npcs[0].sim.equipment, null);
    await drag(".cs-pack [data-key=axe]", ".cs-held");
    assert.equal((await data()).npcs[0].sim.equipment, "axe");
    await sheet.locator("[data-tab='1']").click();
    assert.equal(await sheet.locator(".cs-pack").isVisible(), false);
    await p.waitForTimeout(500);
    const actor = sheet.locator(".anatomy canvas");
    const rect = await actor.boundingBox();
    await p.mouse.move(rect.x + rect.width * 0.5, rect.y + rect.height * 0.25);
    await p.waitForTimeout(300);
    await sheet.screenshot({ path: "anatomyPreview.png" });
    await p.mouse.down();
    await p.mouse.move(
      rect.x + rect.width * 0.85,
      rect.y + rect.height * 0.25,
      { steps: 4 },
    );
    await p.mouse.up();
    assert.equal(await sheet.locator("[data-part]").count(), 10);
    await sheet.locator("[data-tab='2']").click();
    await sheet.locator("[data-hour='8']").click();
    assert.notEqual((await data()).npcs[0].sim.schedule[8], "any");
    await sheet.locator("[data-tab='3']").click();
    await sheet.locator("[data-job='farm']").click();
    assert.notEqual((await data()).npcs[0].sim.priority.farm, 3);
    await p.keyboard.press("Tab");
    await p.locator("#quickbar").waitFor();
    assert.equal(
      await p.locator("#quickbar button").nth(3).getAttribute("data-key"),
      "axe",
    );
    await click("Control villager");
    await p.waitForTimeout(400);
    console.log(await p.locator("#useLabel").textContent());
    await p.keyboard.press("e");
    await p.waitForTimeout(400);
    assert.equal((await data()).drops.length, 0);
    await p.keyboard.press("Tab");
    await drag(".cs-pack [data-key=bow]", ".cs-held");
    assert.equal((await data()).npcs[0].sim.inventory.axe, 1);
    await p.keyboard.press("Tab");
    await p.waitForTimeout(350);
    await p.locator("#quickbar [data-key=bow]").waitFor();
    const roll = async () => {
      await p.mouse.move(700, 430);
      await p.keyboard.down("Alt");
      await p.mouse.wheel(0, 100);
      await p.keyboard.up("Alt");
      await p.waitForTimeout(250);
    };
    await roll();
    assert.equal((await data()).npcs[0].sim.equipment, "axe");
    await roll();
    assert.equal((await data()).npcs[0].sim.equipment, "bow");
    assert.equal(await p.locator("#quickbar [aria-pressed=true]").count(), 1);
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
    await p.locator("#quickbar").screenshot({ path: "quickPreview.png" });
    await p.keyboard.press("Tab");
    await sheet.screenshot({ path: "samplePack.png" });
    await drag(".cs-pack [data-key=bow]", ".cs-portrait");
    assert.equal((await data()).npcs[0].sim.equipment, "bow");
    await drag(".cs-held", null);
    assert.equal((await data()).npcs[0].sim.equipment, null);
    await drag(".cs-pack [data-key=wood]", null);
    const final = await data();
    assert.equal(final.npcs[0].sim.inventory.wood, 3);
    assert.deepEqual(
      final.drops.map((d) => d.key),
      ["bow", "wood"],
    );
    await p.keyboard.press("Escape");
    assert.ok(await p.locator("#pilotHud").isVisible());
    await p.screenshot({
      path: "pickup3d.png",
      clip: { x: 492, y: 295, width: 490, height: 340 },
    });
    await p.reload();
    await p.waitForSelector("#tiles button");
    const reloaded = await data();
    assert.deepEqual(reloaded.drops, final.drops);
    assert.deepEqual(
      reloaded.npcs[0].sim.inventory,
      final.npcs[0].sim.inventory,
    );
    assert.equal(
      reloaded.npcs[0].sim.schedule[8],
      final.npcs[0].sim.schedule[8],
    );
    assert.equal(
      reloaded.npcs[0].sim.priority.farm,
      final.npcs[0].sim.priority.farm,
    );
    assert.equal(errors.length, 0);
    console.log(
      "PASS pack drag, tabs, priorities, pickup, equipment, drops and reload",
    );
  } finally {
    await b.close();
  }
})();
