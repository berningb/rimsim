const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

(async () => {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1360, height: 820 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.setDefaultTimeout(4500);
    const seed = {
      name: "Paint check",
      mods: {},
      offsets: {},
      b: [
        { type: "cottage", id: "c", x: 0, z: 0.5, w: 6, d: 5, r: 0, floors: 1 },
      ],
      p: [{ type: "bush", id: "p", x: 5.5, z: 2.5, r: 0, f: 0 }],
    };
    await p.addInitScript(
      (m) => localStorage.setItem("hearth.map.v1", JSON.stringify(m)),
      seed,
    );
    await p.goto(
      pathToFileURL(resolve(__dirname, "../outputs/Hearth.html")).href,
    );
    await p.waitForSelector("#tiles button");
    const data = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("hearth.map.v1")));
    const target = (name) => p.locator('[data-target="' + name + '"]').click();
    const color = (name) =>
      p.locator('#paintUI [title="' + name + '"]').click();
    const { mouse, keyboard } = p;

    const zoom = () => p.locator("#zoom").innerText();
    const before = await zoom(),
      wall = [828, 495],
      roof = [732, 387];
    await p.locator("#paintBtn").click();
    await color("Pine");
    const wheel = async (point, n) => {
      await mouse.move(...point);
      await mouse.wheel(0, n);
      await p.waitForTimeout(70);
      assert.equal(await zoom(), before);
    };
    await wheel(wall, -100);
    await mouse.click(...wall);
    assert.equal(Object.keys((await data()).b[0].wallCells).length, 2);
    await target("roof");
    await wheel(roof, -100);
    await mouse.click(...roof);
    assert.equal(Object.keys((await data()).b[0].roofCells).length, 9);
    await wheel(roof, 100);
    await target("bucket");
    await color("Rose");
    await keyboard.down("Shift");
    await mouse.click(...wall);
    await keyboard.up("Shift");
    const b = (await data()).b[0];
    assert.equal(Object.keys(b.wallCells).length, 6);
    assert.equal(b.wallColor, undefined);
    assert.equal(Object.keys(b.roofCells).length, 9);
    await mouse.click(...wall);
    assert.equal((await data()).b[0].wallColor, 0xd99292);
    assert.deepEqual(errors, []);
    console.log(
      "Brush width, zoom lock, Shift bucket wall fill and full building fill passed.",
    );
  } finally {
    await browser.close();
  }
})();
