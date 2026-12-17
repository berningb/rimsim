const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({
      viewport: { width: 1200, height: 810 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(7000);
    const errors = [];
    p.on("pageerror", (e) => {
      if (errors.length < 2) console.log(e.message, e.stack?.slice(0, 250));
      errors.push(e);
    });
    p.on("console", (m) => {
      if (m.type() === "error" && errors.length < 2)
        console.log(m.text().slice(-300));
    });
    await p.addInitScript(() =>
      localStorage.setItem(
        "hearth.map.v1",
        JSON.stringify({
          name: "Green",
          b: [
            {
              id: "c",
              x: -5,
              z: -3,
              r: 0,
              w: 6,
              d: 5,
              type: "cottage",
              floors: 1,
            },
          ],
          p: [{ id: "tree", type: "tree", x: 4.5, z: -2.5, r: 0 }],
          npcs: [{ type: "villager", id: "n", x: 0.5, z: 0.5 }],
          mods: {},
          offsets: {},
        }),
      ),
    );
    const click = (t) => p.getByTitle(t, { exact: true }).click(),
      state = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    await click("NPC");
    await click("Find Villager 1");
    await p.mouse.click(734, 405);
    await p.waitForSelector('button[title="Control villager"]');
    await p.screenshot({ path: "selectedNpc.png" });
    await click("Control villager");
    await p.waitForSelector("#pilotHud");
    await p.waitForTimeout(300);
    await p.screenshot({ path: "playing.png" });
    await p.keyboard.down("d");
    await p.waitForTimeout(420);
    await p.keyboard.press("Space");
    await p.waitForTimeout(370);
    await p.screenshot({ path: "jumping.png" });
    await p.keyboard.up("d");
    await p.waitForTimeout(670);
    await p.keyboard.press("k");
    await p.waitForSelector("#pilotHud", { state: "hidden" });
    const n = (await state()).npcs[0];
    console.log(n);
    assert.ok(n.x > 0.6 && n.z < 0.5);
    await p.keyboard.press("x");
    assert.equal((await state()).npcs.length, 0);
    await click("Undo");
    assert.equal((await state()).npcs.length, 1);
    await click("Control Villager 1");
    await p.waitForSelector("#pilotHud");
    await p.click("#leaveNpc");
    await p.waitForSelector("#pilotHud", { state: "hidden" });
    await click("Delete villager");
    assert.equal((await state()).npcs.length, 0);
    assert.equal(errors.length, 0);
    console.log(
      "PASS selection, control, movement, Space, K, deletion, undo, library and return",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
