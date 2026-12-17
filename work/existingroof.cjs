const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1360, height: 820 },
      reducedMotion: "reduce",
    });
    const seed = {
      name: "Old keep",
      b: [
        {
          id: "keep",
          x: 0,
          z: 0,
          w: 6,
          d: 6,
          floors: 3,
          type: "bastion",
          crown: "flat",
          r: 0,
        },
      ],
      p: [],
      mods: {},
      offsets: {},
    };
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(
      (m) => localStorage.setItem("hearth.map.v1", JSON.stringify(m)),
      seed,
    );
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("../outputs/Hearth.html"),
      ).href,
    );
    await p.waitForSelector("#tiles button", { timeout: 5000 });
    const data = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    const { mouse, keyboard } = p;
    const y = 410 - 28 * (3.15 * 3 + 0.15 - 2.4) * Math.cos(0.64);
    await mouse.dblclick(814, y);
    await p.locator("#dots .roof-arrow").first().waitFor({ timeout: 2000 });
    await p.screenshot({
      path: "existing-roof.png",
      clip: { x: 560, y: 105, width: 525, height: 495 },
    });
    await keyboard.down("Alt");
    await mouse.move(814, y);
    await mouse.down();
    await mouse.move(814, y + 65, { steps: 7 });
    await mouse.up();
    await keyboard.up("Alt");
    assert.equal((await data()).b[0].floors, 2);
    await p.getByTitle("Undo", { exact: true }).click();
    assert.deepEqual(await data(), seed);
    assert.deepEqual(errors, []);
    console.log(
      "Pre-existing 3-storey stone keep lowered from oblique view, undo passed",
    );
  } finally {
    await browser.close();
  }
})();
