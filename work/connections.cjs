const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    let p = await browser.newPage({ viewport: { width: 1360, height: 820 } });
    p.setDefaultTimeout(3500);
    let errors = [];
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e.message);
    });
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    let click = (t) => p.getByTitle(t, { exact: true }).click(),
      mouse = p.mouse;
    let data = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")).b);
    let drag = async (x, y, dx, dy) => {
      await mouse.move(x, y);
      await mouse.down();
      await mouse.move(x + dx, y + dy, { steps: 3 });
      await mouse.up();
    };
    let shot = (n) =>
      p.screenshot({
        path: n + ".png",
        clip: { x: 500, y: 80, width: 660, height: 710 },
      });
    await p.waitForSelector("#tiles button");
    await mouse.click(740, 150);
    await click("Look inside");
    await click("Go downstairs");
    await drag(684, 245, 110, 60);
    let orig = (await data())[0].flights[0];
    console.log(orig);
    await p.keyboard.press("r");
    let rotated = (await data())[0].flights[0];
    assert.equal(rotated.turn, 1);
    await click("Inspect other end");
    await shot("landing");
    await drag(795, 384, 40, 23);
    let shifted = (await data())[0].flights[0];
    assert.notDeepEqual(shifted, rotated);
    await click("Undo");
    assert.deepEqual((await data())[0].flights[0], rotated);
    await click("Undo");
    assert.deepEqual((await data())[0].flights[0], orig);
    await click("Redo");
    assert.deepEqual((await data())[0].flights[0], rotated);
    await click("Reset view");
    await mouse.click(413, 110);
    await click("Look inside");
    await click("Go downstairs");
    await click("Go downstairs");
    await shot("ladderbefore");
    await drag(786, 343, 42, 25);
    await shot("ladderdrag");
    console.log((await data())[4].flights);
    await click("Rotate (R)");
    await click("Inspect other end");
    await shot("ladderend");
    await click("Select building");
    for (let i = 0; i < 3; i++) await click("Add floor");
    assert.equal((await data())[4].floors, 6);
    await click("Remove top floor");
    assert.equal((await data())[4].floors, 5);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();

