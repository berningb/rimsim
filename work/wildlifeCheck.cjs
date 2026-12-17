const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({
      viewport: { width: 1150, height: 765 },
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
    await p.addInitScript(() => {
      if (!localStorage.getItem("hearth.map.v1"))
        localStorage.setItem(
          "hearth.map.v1",
          JSON.stringify({
            name: "Meadow",
            b: [],
            p: [],
            mods: {},
            offsets: {},
          }),
        );
    });
    const click = (t) => p.getByTitle(t, { exact: true }).click();
    const check = async (n) =>
      assert.equal(
        await p.evaluate(
          () =>
            JSON.parse(localStorage.getItem("hearth.map.v1")).creatures
              ?.length || 0,
        ),
        n,
      );
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    await click("Creatures");
    await click("Rabbit");
    await p.mouse.move(700, 410);
    await p.mouse.click(700, 410);
    await check(1);
    await p.mouse.click(700, 410);
    await check(1);
    const r = await p.getByTitle("Swallow", { exact: true }).boundingBox();
    await p.mouse.move(r.x + 20, r.y + 20);
    await p.mouse.down();
    await p.mouse.move(750, 460, { steps: 5 });
    await p.mouse.up();
    await check(2);
    await click("Find Rabbit 1");
    await p.mouse.move(400, 120);
    await p.waitForTimeout(400);
    await p.screenshot({ path: "creatures.png" });
    await click("Remove Rabbit 1");
    await check(1);
    await click("Undo");
    await check(2);
    await p.reload();
    await click("Creatures");
    await p.getByTitle("Find Swallow 2").waitFor();
    await check(2);
    assert.equal(errors.length, 0);
    console.log(
      "Creature placement, duplicate prevention, drag spawn, find, removal, undo and reload passed",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
