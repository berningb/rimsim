const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  let b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    let p = await b.newPage({ viewport: { width: 1360, height: 820 } });
    p.setDefaultTimeout(3000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    await p.waitForSelector("#tiles button");
    let mouse = p.mouse,
      click = (t) => p.getByTitle(t, { exact: true }).click(),
      count = () =>
        p.evaluate(
          () => JSON.parse(localStorage.getItem("hearth.map.v1")).b[2].floors,
        );
    let handle = p.locator("#dots .height");
    async function drag(d, esc = false) {
      await p.keyboard.down("Alt");
      let a = await handle.boundingBox(),
        x = a.x + a.width / 2,
        y = a.y + a.height / 2;
      await mouse.move(x, y);
      await mouse.down();
      await mouse.move(x, y + d, { steps: 4 });
      console.log("preview", await handle.innerText());
      if (esc) await p.keyboard.press("Escape");
      await mouse.up();
      await p.keyboard.up("Alt");
      assert.equal(await handle.count(), 0);
    }
    await mouse.dblclick(590, 468);
    await p.locator('#floorNumbers [data-floor="0"]').click();
    console.log(await p.locator("#selection").innerText());
    await drag(-145);
    assert.equal(await count(), 3);
    await p.screenshot({ path: "raised.png" });
    await drag(78);
    assert.equal(await count(), 2);
    await drag(80, true);
    assert.equal(await count(), 2);
    await click("Undo");
    assert.equal(await count(), 3);
    await click("Undo");
    assert.equal(await count(), 1);
    await click("Redo");
    assert.equal(await count(), 3);
    await click("Reset view");
    await mouse.dblclick(590, 468);
    await click("Look inside");
    await drag(142);
    assert.equal(await count(), 1);
    await drag(-70);
    assert.equal(await count(), 2);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
