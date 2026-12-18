const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 890 } });
    p.setDefaultTimeout(7500);
    const errors = [];
    p.on("pageerror", (e) => {
      if (!errors.length) console.log(e.stack);
      errors.push(e);
    });
    const armor = ["helmet", "chest", "legs", "boots", "gloves"];
    const items = [...armor, "hoe", "bow"];
    const seed = {
      name: "Training",
      b: [],
      p: [],
      mods: {},
      offsets: {},
      npcs: [
        {
          id: "hero",
          type: "villager",
          x: 0.5,
          z: 0.5,
          stay: true,
          heading: 0,
        },
      ],
      drops: items.map((key, i) => ({
        key,
        id: key,
        x: 0.5 + [1, 0, -1, 0, 1, -1, 1][i],
        z: 0.5 + [0, -1, 0, 1, 1, -1, -1][i],
      })),
    };
    await p.addInitScript((m) => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem("hearth.map.v1", JSON.stringify(m));
    }, seed);
    const state = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    const sim = async () => (await state()).npcs[0].sim;
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    await p.getByTitle("NPC", { exact: true }).click();
    await p.locator("#creatureList button").first().click();
    await p.getByTitle("Control villager", { exact: true }).click();
    await p.waitForTimeout(530);
    const shot = (path) =>
      p.screenshot({
        path: path + ".png",
        clip: { x: 465, y: 226, width: 510, height: 430 },
      });
    await shot("equipmentGround");
    for (const key of items) {
      await p.keyboard.press("e");
      await p.waitForTimeout(110);
    }
    assert.equal((await state()).drops.length, 0);
    const sheet = p.locator("#characterSheet");
    const tab = () => p.keyboard.press("Tab");
    await tab();
    const drag = async (src, dst) => {
      const from = await sheet.locator(src).boundingBox(),
        to = await sheet.locator(dst).boundingBox();
      await p.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
      await p.mouse.down();
      await p.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
        steps: 5,
      });
      await p.mouse.up();
    };
    for (const key of armor) {
      await drag(
        ".cs-pack [data-key=" + key + "]",
        key === "chest" ? ".cs-portrait" : "[data-armor=" + key + "]",
      );
      assert.equal((await sim()).armor[key], true, key);
      assert.equal((await sim()).inventory[key], 0);
    }
    await sheet.screenshot({ path: "armored.png" });
    await drag("[data-armor=helmet]", ".cs-pack [data-index='1']");
    assert.equal((await sim()).armor.helmet, false);
    await drag(".cs-pack [data-key=helmet]", ".cs-portrait");
    assert.equal((await sim()).armor.helmet, true);
    await sheet.locator("[data-tab='1']").click();
    await p.waitForTimeout(450);
    await sheet.locator("[data-part=armL]").hover();
    await sheet.screenshot({ path: "armoredHealth.png" });
    assert.match(
      await sheet.locator(".anatomy .cs-divider").innerText(),
      /50%/,
    );
    await tab();
    await p.waitForTimeout(350);
    await shot("equippedAxe");
    for (const key of ["hoe", "bow"]) {
      await tab();
      await drag(".cs-pack [data-key=" + key + "]", ".cs-held");
      assert.equal((await sim()).equipment, key);
      await tab();
      await p.keyboard.down("s");
      await p.waitForTimeout(490);
      await shot("walking" + key);
      await p.keyboard.up("s");
    }
    await p.keyboard.press("k");
    await p.reload();
    await p.waitForSelector("#tiles button");
    assert.equal((await state()).drops.length, 0);
    assert.deepEqual(Object.values((await sim()).armor), Array(5).fill(true));
    assert.equal((await sim()).equipment, "bow");
    assert.equal(errors.length, 0);
    console.log(
      "PASS pickups, wear, stow, protection, walking tools, save and reload",
    );
  } finally {
    await b.close();
  }
})();
