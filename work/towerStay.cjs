const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({
      viewport: { width: 1150, height: 765 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => {
      if (errors.length < 2) console.log(e.message, e.stack?.slice(0, 250));
      errors.push(e);
    });
    p.on("console", (m) => {
      if (m.type() === "error" && errors.length < 2) {
        console.log(m.text().slice(-600));
        errors.push(m.text());
      }
    });
    const town = {
      name: "Green",
      b: [{ id: "c", x: 0, z: -2, r: 0, w: 4, d: 4, type: "tower", floors: 3 }],
      p: [],
      npcs: [{ type: "villager", id: "n", x: -1, z: -2.8, f: 0, stay: true }],
      mods: {},
      offsets: {},
      heights: {},
      water: [],
    };
    for (let x = 5; x < 16; x++)
      for (let z = -13; z <= 8; z++) {
        town.heights[x + "," + z] = x === 2 ? -1 : x === 3 ? -2 : -6;
        town.water.push({ x: x + 0.5, z: z + 0.5 });
      }
    await p.addInitScript(
      (m) =>
        localStorage.getItem("hearth.map.v1") ||
        localStorage.setItem("hearth.map.v1", JSON.stringify(m)),
      town,
    );
    const click = (t) => p.getByTitle(t, { exact: true }).click(),
      key = (k) => p.keyboard.press(k),
      shot = async (n) => p.screenshot({ path: n + ".png" });
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    await click("NPC");
    await click("Control Villager 1");

    const floor = (n) =>
      p.waitForSelector(
        '#pilotHud[data-floor="' + n + '"][data-action="walk"]',
        { timeout: 18000 },
      );
    const data = () =>
      p.evaluate(
        () => JSON.parse(localStorage.getItem("hearth.map.v1")).npcs[0],
      );
    await floor(1);
    await key("e");
    await floor(2);
    await key("e");
    await floor(3);
    await key("k");
    const saved = await data();
    assert.equal(saved.f, 2);
    assert.ok(saved.stay);
    await p.reload();
    await click("NPC");
    await click("Find Villager 1");
    await p.waitForTimeout(450);
    await click("Control Villager 1");
    await floor(3);
    await key("k");
    assert.deepEqual(await data(), saved);
    await click("Resume roaming");
    assert.ok(!(await data()).stay);
    assert.equal(errors.length, 0);
    console.log(
      "PASS tower climb, park, reload, find, re-enter, resume roaming",
    );
  } finally {
    await b.close();
  }
})();
