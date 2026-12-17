const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  let b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    let p = await b.newPage({ viewport: { width: 1360, height: 820 } });
    p.setDefaultTimeout(3500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    let click = (t) => p.getByTitle(t, { exact: true }).click();
    await p.waitForSelector("#tiles button");
    await p.mouse.click(413, 110);
    await click("Look inside");
    await click("Go downstairs");
    let shot = async (n) =>
      p.screenshot({
        path: n + ".png",
        clip: { x: 525, y: 0, width: 600, height: 710 },
      });
    await shot("mid");
    await click("Go downstairs");
    await shot("base");
    await click("Go upstairs");
    await click("Go upstairs");
    await shot("top");
    await p.mouse.move(1200, 410);
    await p.mouse.down({ button: "middle" });
    await p.mouse.move(1020, 430);
    await p.mouse.up({ button: "middle" });
    let edge = async () => {
      await p.keyboard.down("Alt");
      const box = await p.locator(".resize").first().boundingBox();
      await p.keyboard.up("Alt");
      return box;
    };
    for (let k of "wsad") {
      let a = await edge();
      await p.keyboard.down(k);
      await p.waitForTimeout(320);
      await p.keyboard.up(k);
      let c = await edge(),
        dx = c.x - a.x,
        dy = c.y - a.y;
      console.log(k, dx, dy);
      assert.ok({ w: dy, s: -dy, a: dx, d: -dx }[k] > 10);
    }
    await p.locator("#name").fill("wasd");
    assert.equal(await p.locator("#name").inputValue(), "wasd");
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();

